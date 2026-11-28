import assert from 'node:assert/strict'
import test from 'node:test'
import { ApiError, createApiClient } from '../src/apiClient.js'

function createSession(token = 'session-token') {
  const values = new Map(token ? [['nexora_access_token', token]] : [])
  return {
    values,
    getItem: (key) => values.get(key) || null,
    removeItem: (key) => values.delete(key),
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

test('content analysis, trends, experiments and Instagram use authenticated backend contracts', async () => {
  const requests = []
  const client = createApiClient('https://api.example.test/api/', {
    sessionStore: createSession(),
    windowRef: { dispatchEvent() {} },
    fetchImpl: async (url, options) => {
      requests.push({ url, options })
      return jsonResponse({ result: true })
    },
  })

  await client.contentAnalysis()
  await client.topicTrends()
  await client.contentExperiments()
  await client.createContentExperiment({
    title: 'CTA test',
    theme: 'poupança',
    format: 'reels',
    journey_stage: 'awareness',
    variants: [{ caption: 'A' }, { caption: 'B' }],
  })
  await client.recordContentExperimentResults(42, {
    is_simulated: false,
    variants: [
      { variant_key: 'A', impressions: 100, clicks: 10, downloads: 5, signups: 3, active_users: 1 },
      { variant_key: 'B', impressions: 100, clicks: 12, downloads: 6, signups: 4, active_users: 2 },
    ],
  })
  await client.syncInstagramMetrics(84)

  assert.deepEqual(requests.map(({ url, options }) => [url, options.method]), [
    ['https://api.example.test/api/analysis/content', 'GET'],
    ['https://api.example.test/api/analysis/topic-trends', 'GET'],
    ['https://api.example.test/api/content/experiments', 'GET'],
    ['https://api.example.test/api/content/experiments', 'POST'],
    ['https://api.example.test/api/content/experiments/42/results', 'PUT'],
    ['https://api.example.test/api/publications/84/instagram-sync', 'POST'],
  ])
  for (const { options } of requests) {
    assert.equal(options.headers.get('Authorization'), 'Bearer session-token')
  }
  assert.deepEqual(JSON.parse(requests[3].options.body), {
    title: 'CTA test',
    theme: 'poupança',
    format: 'reels',
    journey_stage: 'awareness',
    variants: [{ caption: 'A' }, { caption: 'B' }],
  })
  assert.deepEqual(JSON.parse(requests[4].options.body).variants[1], {
    variant_key: 'B',
    impressions: 100,
    clicks: 12,
    downloads: 6,
    signups: 4,
    active_users: 2,
  })
})

test('API errors are surfaced and 401 clears the session and dispatches the auth event', async () => {
  const session = createSession()
  const events = []
  const client = createApiClient('https://api.example.test/api', {
    sessionStore: session,
    windowRef: { dispatchEvent: (event) => events.push(event.type) },
    fetchImpl: async () => jsonResponse({ error: 'invalid_input', message: 'Contagens incompatíveis.' }, 400),
  })

  await assert.rejects(client.contentAnalysis(), (error) => {
    assert.ok(error instanceof ApiError)
    assert.equal(error.status, 400)
    assert.equal(error.message, 'Contagens incompatíveis.')
    assert.deepEqual(error.data, { error: 'invalid_input', message: 'Contagens incompatíveis.' })
    return true
  })

  const unauthorizedClient = createApiClient('https://api.example.test/api', {
    sessionStore: session,
    windowRef: { dispatchEvent: (event) => events.push(event.type) },
    fetchImpl: async () => jsonResponse({ message: 'Sessão expirada.' }, 401),
  })
  await assert.rejects(unauthorizedClient.topicTrends(), { status: 401, message: 'Sessão expirada.' })
  assert.equal(session.getItem('nexora_access_token'), null)
  assert.deepEqual(events, ['nexora:unauthorized'])
})

test('assistant request transmits only the question, not publication data', async () => {
  let captured
  const client = createApiClient('https://api.example.test/api', {
    sessionStore: createSession(),
    windowRef: { dispatchEvent() {} },
    fetchImpl: async (url, options) => {
      captured = { url, options }
      return jsonResponse({ answer: 'Dados agregados.' })
    },
  })

  await client.assistantChat('Compare os formatos')
  assert.equal(captured.url, 'https://api.example.test/api/assistant/chat')
  assert.deepEqual(JSON.parse(captured.options.body), { message: 'Compare os formatos' })
})
