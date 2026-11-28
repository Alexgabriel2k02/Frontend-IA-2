import { createApiClient } from './apiClient.js'

const configuredApiUrl = import.meta.env.VITE_API_URL
const API_URL = configuredApiUrl || (import.meta.env.DEV ? 'http://localhost:5000/api' : '')

export { ApiError } from './apiClient.js'
export const api = createApiClient(API_URL)
