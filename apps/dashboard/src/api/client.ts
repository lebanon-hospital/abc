import { useAuthStore } from '@/lib/auth'

/** Extract a readable message from any error body shape the API returns. */
function extractErrorMessage(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const error = (body as { error?: unknown }).error
    if (typeof error === 'string' && error) return error
    // zod validation: { success: false, error: { issues: [{ path, message }] } }
    if (error && typeof error === 'object') {
      const issues = (error as { issues?: Array<{ path?: PropertyKey[]; message?: string }> }).issues
      if (Array.isArray(issues) && issues.length > 0) {
        return issues
          .map((issue) => `${(issue.path ?? []).join('.')}: ${issue.message ?? 'invalid value'}`.replace(/^: /, ''))
          .join(' | ')
      }
    }
  }
  return `Request failed (${status})`
}

/** Typed JSON fetch against the backend API using the stored auth token. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await useAuthStore.getState().authFetch(path, init)
  if (!res.ok) {
    const body: unknown = await res.json().catch(() => null)
    throw new Error(extractErrorMessage(body, res.status))
  }
  if (res.status === 204) return undefined as T
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}
