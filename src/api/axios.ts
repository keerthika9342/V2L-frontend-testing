import axios from 'axios'
import { useAuthStore } from '../store/authStore'

const BASE_URL = '/api'
const AUTH_TIMEOUT = 15000
const PORTAL_HEADERS = {}
const SAFE_METHODS = ['get', 'head', 'options', 'trace']

function csrfToken() {
  const item = document.cookie.split('; ').find(cookie => cookie.startsWith('csrftoken='))
  return item ? decodeURIComponent(item.slice('csrftoken='.length)) : null
}

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json', ...PORTAL_HEADERS },
  withCredentials: true,
})
const wire = axios.create({ baseURL: BASE_URL, withCredentials: true, timeout: AUTH_TIMEOUT, headers: PORTAL_HEADERS })
let csrfPromise: Promise<string> | null = null
let refreshPromise: Promise<void> | null = null
let logoutPromise: Promise<void> | null = null
let sessionGeneration = 0
let refreshRevision = 0

// Only fetch a CSRF cookie when missing. Concurrent writes share one request.
async function ensureCsrf(): Promise<string> {
  const existing = csrfToken()
  if (existing) return existing
  if (!csrfPromise) {
    csrfPromise = (async () => {
      await wire.get('/auth/csrf/')
      const token = csrfToken()
      if (!token) throw new Error('Unable to initialize secure session. Please try again.')
      return token
    })().finally(() => { csrfPromise = null })
  }
  return csrfPromise
}

const pathOf = (url?: string) => (url ?? '').split(/[?#]/)[0].replace(/^\/?(?:api\/)?/, '/').replace(/\/+$/, '')
const noRefresh = new Set(['/auth/login', '/auth/logout', '/auth/token/refresh', '/auth/csrf', '/referrals/register', '/referrals/validate'])

// Clear legacy local-storage tokens once, not on every request.
localStorage.removeItem('access_token')
localStorage.removeItem('refresh_token')

api.interceptors.request.use(async (config) => {
  const tagged = config as typeof config & { _sessionGeneration?: number; _refreshRevision?: number }
  tagged._sessionGeneration ??= sessionGeneration
  tagged._refreshRevision ??= refreshRevision
  if (tagged._sessionGeneration !== sessionGeneration || logoutPromise) {
    throw new axios.CanceledError('Session changed')
  }
  if (!SAFE_METHODS.includes((config.method || 'get').toLowerCase())) {
    config.headers['X-CSRFToken'] = await ensureCsrf()
  }
  if (tagged._sessionGeneration !== sessionGeneration || logoutPromise) {
    throw new axios.CanceledError('Session changed')
  }
  return config
})

async function refreshAccessToken(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const token = await ensureCsrf()
      await wire.post('/auth/token/refresh/', {}, { headers: { 'X-CSRFToken': token } })
      refreshRevision += 1
    })().finally(() => { refreshPromise = null })
  }
  return refreshPromise
}

function expireSession(generation: number) {
  if (generation !== sessionGeneration || logoutPromise) return
  sessionGeneration += 1
  useAuthStore.getState().clearAuth()
  // Route guards handle navigation; no full page reload is necessary.
}

api.interceptors.response.use(
  response => response,
  async (error) => {
    const original = error.config
    const generation = original?._sessionGeneration
    if (error.response?.status !== 401 || !original || noRefresh.has(pathOf(original.url)) ||
        logoutPromise || generation !== sessionGeneration || !useAuthStore.getState().isAuthenticated) {
      return Promise.reject(error)
    }
    if (original._retry) {
      expireSession(generation)
      return Promise.reject(error)
    }
    original._retry = true
    // A delayed 401 may refer to a token already rotated by another request.
    if (original._refreshRevision < refreshRevision) return api(original)
    try {
      await refreshAccessToken()
    } catch (refreshError) {
      // A network/5xx/429 error is not proof the session expired.
      if (axios.isAxiosError(refreshError) && [400, 401].includes(refreshError.response?.status ?? 0)) {
        expireSession(generation)
      }
      return Promise.reject(refreshError)
    }
    if (logoutPromise || generation !== sessionGeneration) return Promise.reject(error)
    return api(original)
  }
)

export async function loginSession(email: string, password: string) {
  // Don't start a new login while old session cookies are being rotated/cleared.
  if (logoutPromise) await logoutPromise
  if (refreshPromise) await refreshPromise.catch(() => undefined)
  sessionGeneration += 1
  const token = await ensureCsrf()
  return wire.post('/auth/login/', { email: email.trim(), password }, { headers: { 'X-CSRFToken': token } })
}

export function logoutSession(): Promise<void> {
  if (!logoutPromise) {
    logoutPromise = (async () => {
      // Block new refreshes and let an already-started rotation finish before
      // blacklisting the latest refresh token. Never pretend a timeout is logout.
      if (refreshPromise) await refreshPromise.catch(() => undefined)
      const token = await ensureCsrf()
      await wire.post('/auth/logout/', {}, { headers: { 'X-CSRFToken': token } })
      sessionGeneration += 1
    })().finally(() => { logoutPromise = null })
  }
  return logoutPromise
}

export default api
