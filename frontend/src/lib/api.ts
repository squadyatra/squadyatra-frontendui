import { config } from './config'

interface ApiOptions extends RequestInit {
  authenticated?: boolean
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { authenticated = true, ...requestOptions } = options
  const accessToken = authenticated
    ? sessionStorage.getItem('squadyatra_access_token') ?? ''
    : ''
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  headers.set('X-Correlation-Id', crypto.randomUUID())
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(`${config.gatewayUrl}${path}`, {
      ...requestOptions,
      headers,
      signal: controller.signal,
    })
    if (!response.ok) {
      const error = (await response.json().catch(() => null)) as { message?: string; detail?: string } | null
      throw new Error(
        error?.message ?? error?.detail ??
          (response.status === 401
            ? 'Please sign in to continue.'
            : response.status === 403
              ? 'You do not have access to this resource.'
              : `Request failed (${response.status}). Please try again.`),
      )
    }
    return response.status === 204 ? (undefined as T) : (response.json() as Promise<T>)
  } finally {
    window.clearTimeout(timeout)
  }
}
