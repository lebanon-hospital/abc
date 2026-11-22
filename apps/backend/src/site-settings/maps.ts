/**
 * Turn a Google Maps link pasted in the dashboard into the query the website
 * embeds ("lat,lng" or a place name). Accepts full links (…/maps/place/…/@lat,lng…,
 * …?q=…, …?query=…) and short share links (maps.app.goo.gl/…, goo.gl/maps/…),
 * which are resolved by following their redirect. Only Google hosts are
 * fetched, so this cannot be pointed at arbitrary servers.
 */
const SHORT_HOSTS = new Set(['maps.app.goo.gl', 'goo.gl'])
const isGoogleMapsHost = (host: string) =>
  host === 'maps.google.com' || /^(www\.)?google\.[a-z.]{2,6}$/.test(host) || SHORT_HOSTS.has(host)

export function queryFromMapsUrl(raw: string): string | null {
  let url: URL
  try { url = new URL(raw) } catch { return null }
  const text = decodeURIComponent(url.pathname + url.search + url.hash)
  // exact pin of a place: !3d<lat>!4d<lng>
  const pin = text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)
  if (pin) return `${pin[1]},${pin[2]}`
  const q = url.searchParams.get('q') ?? url.searchParams.get('query') ?? url.searchParams.get('destination')
  if (q?.trim()) return q.trim()
  const at = text.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (at) return `${at[1]},${at[2]}`
  const place = url.pathname.match(/\/maps\/place\/([^/]+)/)
  if (place) return decodeURIComponent(place[1]).replace(/\+/g, ' ')
  return null
}

/** Resolve a pasted link to { url, query }; throws a readable message when it is not usable. */
export async function resolveMapsLink(raw: string): Promise<{ url: string; query: string }> {
  let url: URL
  try { url = new URL(raw.trim()) } catch { throw new Error('mapUrl: paste a Google Maps link (https://…)') }
  if (url.protocol !== 'https:' || !isGoogleMapsHost(url.hostname)) throw new Error('mapUrl: only Google Maps links are supported')

  let full = url.toString()
  if (SHORT_HOSTS.has(url.hostname)) {
    // follow up to 3 redirects manually so every hop stays on Google
    for (let hop = 0; hop < 3 && SHORT_HOSTS.has(new URL(full).hostname); hop++) {
      const res = await fetch(full, { redirect: 'manual', signal: AbortSignal.timeout(8000) }).catch(() => null)
      const next = res?.headers.get('location')
      await res?.body?.cancel()
      if (!next) throw new Error('mapUrl: could not open this share link — copy the full link from the browser address bar instead')
      full = new URL(next, full).toString()
      if (!isGoogleMapsHost(new URL(full).hostname)) throw new Error('mapUrl: only Google Maps links are supported')
    }
  }
  const query = queryFromMapsUrl(full)
  if (!query) throw new Error('mapUrl: could not find a location in this link — open the place in Google Maps and copy its link')
  return { url: raw.trim(), query }
}
