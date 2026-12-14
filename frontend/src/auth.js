import { createClient } from '@supabase/supabase-js'

const apiBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000')
  .replace(/\/$/, '')
  .replace(/\/api$/, '')
const testSessionKey = 'elh-dev-session'
const liveSessionKey = 'elh-auth-session'
const verifierKey = 'elh-recovery-verifier'
let supabase

class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function liveClient() {
  if (!supabase) {
    const url = import.meta.env.VITE_SUPABASE_URL
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
    if (!url || !key) throw new Error('The browser Auth configuration is missing.')
    supabase = createClient(url, key, {
      auth: {
        detectSessionInUrl: false,
        storage: sessionStorage,
        storageKey: liveSessionKey,
        persistSession: true,
      },
    })
  }
  return supabase
}

async function requestApi(path, { body, token, method = 'POST', signal } = {}) {
  const headers = new Headers()
  if (body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const timeout = AbortSignal.timeout(20_000)
  let response
  try {
    response = await fetch(`${apiBase}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
  } catch {
    if (timeout.aborted) throw new ApiError(504, 'The hub took too long to respond. Try again.')
    throw new ApiError(503, 'The hub is unavailable. Check your connection and try again.')
  }
  if (response.status === 204) return
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(response.status, payload.detail || 'The request could not be completed.')
  }
  return payload
}

function request(path, options) {
  return requestApi(`/api/auth/${path}`, options)
}

export async function protectedRequest(path, options) {
  const token = await accessToken()
  try {
    return await requestApi(path, { method: 'GET', ...options, token })
  } catch (error) {
    if (error.status === 401) {
      clearBrowserSession()
      window.location.replace('/login')
    }
    throw error
  }
}

export function employeeRequest(path = '', options) {
  return protectedRequest(`/api/employees${path}`, options)
}

async function accessToken() {
  const testToken = sessionStorage.getItem(testSessionKey)
  if (testToken) return testToken
  if (!sessionStorage.getItem(liveSessionKey)) return null
  const { data, error } = await liveClient().auth.getSession()
  if (error?.status === 400 || error?.status === 401 || error?.status === 403) {
    clearBrowserSession()
    return null
  }
  if (error) throw new Error('The session could not be restored. Sign in again.')
  return data.session?.access_token ?? null
}

export function clearBrowserSession() {
  supabase?.auth.stopAutoRefresh()
  sessionStorage.removeItem(testSessionKey)
  sessionStorage.removeItem(liveSessionKey)
}

export async function signIn(email, password) {
  const tokens = await request('sign-in', { body: { email, password } })
  clearBrowserSession()
  if (tokens.mode === 'test') {
    sessionStorage.setItem(testSessionKey, tokens.access_token)
    return
  }
  const { error } = await liveClient().auth.setSession(tokens)
  if (error) throw new Error('The session could not be started. Try signing in again.')
  liveClient().auth.startAutoRefresh()
}

export async function currentProfile() {
  const token = await accessToken()
  if (!token) return null
  try {
    return await request('me', { method: 'GET', token })
  } catch (error) {
    if (error.status !== 401 && error.status !== 403) throw error
    clearBrowserSession()
    return null
  }
}

export async function signOut() {
  const token = await accessToken()
  try {
    if (token) await request('sign-out', { token })
  } catch (error) {
    if (error.status !== 401 && error.status !== 403) throw error
  }
  clearBrowserSession()
}

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export async function forgotPassword(email) {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  const result = await request('forgot-password', {
    body: { email, code_challenge: base64url(new Uint8Array(digest)) },
  })
  localStorage.setItem(verifierKey, JSON.stringify({ verifier, createdAt: Date.now() }))
  return result
}

export function readRecoveryLink() {
  const url = new URL(window.location.href)
  const code = url.searchParams.get('code')
  const tokenHash = new URLSearchParams(url.hash.slice(1)).get('token_hash')
  if (url.search || url.hash) window.history.replaceState(null, '', url.pathname)
  if (tokenHash) return { token_hash: tokenHash }
  if (code) {
    try {
      const saved = JSON.parse(localStorage.getItem(verifierKey))
      if (saved && Date.now() - saved.createdAt < 60 * 60 * 1000) {
        return { code, code_verifier: saved.verifier }
      }
    } catch {
      localStorage.removeItem(verifierKey)
    }
  }
  return null
}

export async function resetPassword(proof, newPassword) {
  await request('reset-password', { body: { ...proof, new_password: newPassword } })
  localStorage.removeItem(verifierKey)
  clearBrowserSession()
}

export async function changePassword(currentPassword, newPassword) {
  const token = await accessToken()
  await request('change-password', {
    token,
    body: { current_password: currentPassword, new_password: newPassword },
  })
  clearBrowserSession()
}
