import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  timeout: 10000,
})

let accessToken = null

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

export function setAccessToken(token) {
  accessToken = token || null
}

export async function login(email, password) {
  const body = new URLSearchParams({ username: email, password })
  const { data } = await api.post('/auth/login', body, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  setAccessToken(data.access_token)
  const response = await api.get('/auth/me')
  return response.data
}

export async function registerAccount({ full_name, email, password }) {
  const { data } = await api.post('/auth/register', { full_name, email, password })
  return data
}

export async function fetchResource(path) {
  const { data } = await api.get(path)
  return data
}

export async function createResource(path, payload) {
  const { data } = await api.post(path, payload)
  return data
}

export async function updateResource(path, payload) {
  const { data } = await api.put(path, payload)
  return data
}

export function getApiError(error) {
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).filter(Boolean).join(', ')
  }
  return error.message || 'The API request failed.'
}
