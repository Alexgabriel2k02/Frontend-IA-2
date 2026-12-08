const API_CONNECTION_ERROR = 'Não foi possível conectar à API. Confira se ela está ativa, se VITE_API_URL aponta para o endereço correto e se o CORS permite a origem deste frontend.'
const API_CONFIGURATION_ERROR = 'A API não está configurada. Defina VITE_API_URL com a URL pública HTTPS da API, incluindo /api, e gere uma nova publicação.'
const API_TIMEOUT_ERROR = 'A API demorou para responder. Tente novamente.'

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export function createApiClient(baseUrl, {
  fetchImpl = globalThis.fetch,
  sessionStore = globalThis.sessionStorage,
  windowRef = globalThis.window,
} = {}) {
  const apiUrl = (baseUrl || '').replace(/\/+$/, '')

  async function fetchApi(url, options, timeoutMs = 15000) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), timeoutMs)
    try {
      return await fetchImpl(url, {
        ...options,
        signal: options.signal || controller.signal,
      })
    } catch (issue) {
      if (issue.name === 'AbortError' && !options.signal?.aborted) {
        throw new ApiError(API_TIMEOUT_ERROR, 0)
      }
      if (issue instanceof TypeError) {
        throw new ApiError(API_CONNECTION_ERROR, 0)
      }
      throw issue
    } finally {
      clearTimeout(timeout)
    }
  }

  async function request(path, {
    method = 'GET',
    body,
    authenticated = true,
    timeoutMs,
    ...options
  } = {}) {
    if (!apiUrl) throw new ApiError(API_CONFIGURATION_ERROR, 0)

    const headers = new Headers(options.headers || {})
    if (body !== undefined) headers.set('Content-Type', 'application/json')
    if (authenticated) {
      const token = sessionStore.getItem('nexora_access_token')
      if (token) headers.set('Authorization', `Bearer ${token}`)
    }

    const response = await fetchApi(`${apiUrl}${path}`, {
      ...options,
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }, timeoutMs)

    if (response.status === 401 && authenticated) {
      sessionStore.removeItem('nexora_access_token')
      windowRef.dispatchEvent(new Event('nexora:unauthorized'))
    }

    const contentType = response.headers.get('content-type') || ''
    const data = contentType.includes('application/json') ? await response.json() : null
    if (!response.ok) {
      throw new ApiError(
        data?.message || data?.error || `Falha na solicitação (${response.status}).`,
        response.status,
        data,
      )
    }
    return data
  }

  return {
    login: (credentials) => request('/auth/login', {
      method: 'POST',
      body: credentials,
      authenticated: false,
    }),
    register: (details) => request('/auth/register', {
      method: 'POST',
      body: details,
      authenticated: false,
    }),
    me: () => request('/auth/me'),
    dashboard: () => request('/dashboard'),
    publications: (filters = {}) => {
      const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value))
      return request(`/publications${query.size ? `?${query}` : ''}`)
    },
    campaigns: () => request('/campaigns'),
    createCampaign: (data) => request('/campaigns', { method: 'POST', body: data }),
    campaign: (id) => request(`/campaigns/${id}`),
    updateCampaign: (id, data) => request(`/campaigns/${id}`, { method: 'PUT', body: data }),
    deleteCampaign: (id) => request(`/campaigns/${id}`, { method: 'DELETE' }),
    campaignPublications: (id) => request(`/campaigns/${id}/publications`),
    createPublication: (campaignId, data) => request(
      `/campaigns/${campaignId}/publications`,
      { method: 'POST', body: data },
    ),
    updatePublication: (id, data) => request(`/publications/${id}`, {
      method: 'PUT',
      body: data,
    }),
    deletePublication: (id) => request(`/publications/${id}`, { method: 'DELETE' }),
    updateMetrics: (id, data) => request(`/publications/${id}/metrics`, {
      method: 'PUT',
      body: data,
    }),
    updateConversions: (id, data) => request(`/publications/${id}/conversions`, {
      method: 'PUT',
      body: data,
    }),
    syncInstagramMetrics: (id) => request(`/publications/${id}/instagram-sync`, {
      method: 'POST',
    }),
    conversion: () => request('/analysis/conversion'),
    breakdown: (by) => request(`/analysis/breakdown?by=${encodeURIComponent(by)}`),
    contentAnalysis: () => request('/analysis/content'),
    topicTrends: () => request('/analysis/topic-trends', { timeoutMs: 30000 }),
    contentExperiments: () => request('/content/experiments'),
    createContentExperiment: (data) => request('/content/experiments', {
      method: 'POST',
      body: data,
    }),
    recordContentExperimentResults: (id, data) => request(
      `/content/experiments/${id}/results`,
      { method: 'PUT', body: data },
    ),
    generateContentVariations: (data) => request('/content/variations', {
      method: 'POST',
      body: data,
    }),
    recommendations: () => request('/recommendations'),
    assistantChat: (message) => request('/assistant/chat', {
      method: 'POST',
      body: { message },
      timeoutMs: 30000,
    }),
    async downloadCsv() {
      if (!apiUrl) throw new ApiError(API_CONFIGURATION_ERROR, 0)

      const token = sessionStore.getItem('nexora_access_token')
      const response = await fetchApi(`${apiUrl}/reports/publications.csv`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (response.status === 401) {
        sessionStore.removeItem('nexora_access_token')
        windowRef.dispatchEvent(new Event('nexora:unauthorized'))
      }
      if (!response.ok) {
        const contentType = response.headers.get('content-type') || ''
        const error = contentType.includes('application/json') ? await response.json() : null
        throw new ApiError(
          error?.message || error?.error || `Falha ao exportar (${response.status}).`,
          response.status,
          error,
        )
      }
      return response.blob()
    },
  }
}
