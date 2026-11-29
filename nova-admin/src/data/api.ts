import type { AdminState } from './store'

export const API_BASE =
  (import.meta.env.VITE_ADMIN_API as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:3001'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  })
  if (!response.ok) {
    throw new Error(`Admin API ${response.status}: ${await response.text()}`)
  }
  return response.json() as Promise<T>
}

export const fetchState = () => request<AdminState>('/api/state')

export const mutateState = (path: string, method: string, body?: unknown) =>
  request<unknown>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
