import type { MiddlewareHandler } from 'hono'

/**
 * After a dashboard change to public content, ask the website to drop its
 * cached pages (POST {WEBSITE_URL}/api/revalidate) so edits show up on the
 * next visit instead of after the 60–300s fetch cache. Optional: without
 * WEBSITE_URL + REVALIDATE_SECRET the website simply refreshes on its timer.
 */
const PUBLIC_CONTENT = ['/site-settings', '/ordering', '/departments', '/doctors', '/posts', '/post-categories', '/hero-slides', '/content', '/contact/admin/faqs']

let timer: ReturnType<typeof setTimeout> | undefined

function schedule() {
  const base = process.env.WEBSITE_URL?.replace(/\/$/, '')
  const secret = process.env.REVALIDATE_SECRET
  if (!base || !secret) return
  clearTimeout(timer)
  // debounce: a reorder or a burst of saves triggers one refresh
  timer = setTimeout(() => {
    fetch(`${base}/api/revalidate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(10_000),
    }).then((res) => {
      if (!res.ok) console.warn(`[revalidate] website answered ${res.status}`)
    }).catch((err) => console.warn('[revalidate] website unreachable:', (err as Error).message))
  }, 1500)
}

export const revalidateWebsite: MiddlewareHandler = async (c, next) => {
  await next()
  if (c.req.method === 'GET' || c.res.status >= 400) return
  const path = c.req.path.replace(/^\/v1/, '')
  if (PUBLIC_CONTENT.some((p) => path.startsWith(p))) schedule()
}
