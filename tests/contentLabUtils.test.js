import assert from 'node:assert/strict'
import test from 'node:test'
import {
  dashboardSourceCounts,
  dataSourceCountsLabel,
  dataSourceLabel,
  experimentResultsPayload,
  formatCount,
  formatRate,
} from '../src/contentLabUtils.js'

test('null rates and unavailable counts stay visibly unavailable', () => {
  assert.equal(formatRate(null), '—')
  assert.equal(formatRate(undefined), '—')
  assert.equal(formatRate(0), '0%')
  assert.equal(formatRate(0.125), '12,5%')
  assert.equal(formatCount(null), '—')
  assert.equal(formatCount(0), '0')
})

test('dashboard source counts preserve API values and do not invent missing counts', () => {
  assert.deepEqual(dashboardSourceCounts({
    data_sources: {
      simulated_publications: 4,
      recorded_publications: 8,
      unmeasured_publications: 2,
    },
  }).map(({ value }) => value), [4, 8, 2])
  assert.deepEqual(dashboardSourceCounts({ data_sources: {} }).map(({ value }) => value), [
    null,
    null,
    null,
  ])
})

test('source labels distinguish demo, measured and unmeasured records', () => {
  assert.equal(dataSourceLabel('simulated'), 'Demonstrativa')
  assert.equal(dataSourceLabel('recorded'), 'Registrada')
  assert.equal(dataSourceLabel('unmeasured'), 'Ainda não medida')
  assert.equal(dataSourceLabel(null, true), 'Fontes mistas')
  assert.equal(dataSourceCountsLabel({ simulated: 2, recorded: 3, unmeasured: 1 }), 'Demonstrativa: 2 · Registrada: 3 · Ainda não medida: 1')
  assert.equal(dataSourceCountsLabel({ simulated: 0, recorded: 0, unmeasured: 0 }), 'Origem não informada')
})

test('experiment results payload sends only backend fields as numeric counts and source flag', () => {
  const values = new Map([
    ['A_impressions', '100'],
    ['A_clicks', '10'],
    ['A_downloads', '8'],
    ['A_signups', '4'],
    ['A_active_users', '2'],
    ['B_impressions', '90'],
    ['B_clicks', '9'],
    ['B_downloads', '7'],
    ['B_signups', '3'],
    ['B_active_users', '1'],
    ['is_simulated', 'on'],
  ])
  const payload = experimentResultsPayload({ get: (name) => values.get(name) })

  assert.deepEqual(payload, {
    variants: [
      { variant_key: 'A', impressions: 100, clicks: 10, downloads: 8, signups: 4, active_users: 2 },
      { variant_key: 'B', impressions: 90, clicks: 9, downloads: 7, signups: 3, active_users: 1 },
    ],
    is_simulated: true,
  })
  assert.equal('caption' in payload, false)
})
