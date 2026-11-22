import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi'
import { validationHook } from '../lib/validation-hook'
import { eq } from 'drizzle-orm'
import { db } from '../db/client'
import { siteSettings } from '../db/schema'
import { authGuard, requireRoles } from '../auth/middleware'
import { recordAudit } from '../lib/audit'
import { resolveMapsLink } from './maps'
import { SETTING_KEYS, defaults, resolveSetting, settingSchemas, type SettingKey, type SiteSettingsValue } from './content'

type Env = { Variables: { user: { id: string; username: string; role: 'admin' | 'call_center' | 'marketer' } } }
const router = new OpenAPIHono<Env>({ defaultHook: validationHook })

const keyParam = z.object({ key: z.enum(SETTING_KEYS as [SettingKey, ...SettingKey[]]) })

async function loadAll() {
  const rows = await db.select().from(siteSettings)
  const byKey = new Map(rows.map((r) => [r.key, r]))
  const data = Object.fromEntries(
    SETTING_KEYS.map((key) => [key, resolveSetting(key, byKey.get(key)?.value)]),
  ) as SiteSettingsValue
  const meta = Object.fromEntries(
    SETTING_KEYS.map((key) => [key, { updatedAt: byKey.get(key)?.updatedAt ?? null, customized: byKey.has(key) }]),
  )
  return { data, meta }
}

/* ---------------------------------- public --------------------------------- */

router.openapi(createRoute({
  method: 'get', path: '/', tags: ['site-settings'],
  summary: 'All editable site content (public). Unedited sections return their defaults.',
  responses: { 200: { description: 'Site settings by section key' } },
}), async (c) => {
  const { data } = await loadAll()
  return c.json({ data })
})

/* ---------------------------------- admin ---------------------------------- */

router.use('/admin/*', authGuard, requireRoles(['admin', 'marketer']))

router.openapi(createRoute({
  method: 'get', path: '/admin', tags: ['site-settings'],
  summary: 'Site settings with per-section metadata and defaults (for the editors)',
  security: [{ Bearer: [] }],
  responses: { 200: { description: 'Settings, metadata and defaults' } },
}), async (c) => {
  const { data, meta } = await loadAll()
  return c.json({ data, meta, defaults })
})

router.openapi(createRoute({
  method: 'put', path: '/admin/:key', tags: ['site-settings'],
  summary: 'Replace one section (general | home | about). Body is validated against that section\'s schema.',
  security: [{ Bearer: [] }],
  request: {
    params: keyParam,
    body: { content: { 'application/json': { schema: z.record(z.unknown()) } } },
  },
  responses: { 200: { description: 'Saved' }, 400: { description: 'Invalid input' } },
}), async (c) => {
  const { key } = c.req.valid('param')
  const parsed = settingSchemas[key].safeParse(c.req.valid('json'))
  if (!parsed.success) {
    const error = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(' | ')
    return c.json({ error }, 400)
  }
  const user = c.get('user')
  const value = parsed.data as Record<string, unknown>
  if (key === 'contact') {
    const location = (value as SiteSettingsValue['contact']).location
    const [stored] = await db.select().from(siteSettings).where(eq(siteSettings.key, 'contact')).limit(1)
    const prev = resolveSetting('contact', stored?.value).location
    if (location.mapUrl === prev.mapUrl && prev.mapQuery) {
      location.mapQuery = prev.mapQuery
    } else {
      try {
        location.mapQuery = (await resolveMapsLink(location.mapUrl)).query
      } catch (e) {
        return c.json({ error: (e as Error).message }, 400)
      }
    }
  }
  const [row] = await db.insert(siteSettings)
    .values({ key, value, updatedBy: user.id, updatedAt: new Date() })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedBy: user.id, updatedAt: new Date() } })
    .returning()
  await recordAudit({ actorId: user.id, actorUsername: user.username, action: 'update', entity: 'site_settings', entityId: key })
  return c.json({ data: value, updatedAt: row.updatedAt })
})

router.openapi(createRoute({
  method: 'delete', path: '/admin/:key', tags: ['site-settings'],
  summary: 'Reset one section to its defaults',
  security: [{ Bearer: [] }],
  request: { params: keyParam },
  responses: { 200: { description: 'Reset' } },
}), async (c) => {
  const { key } = c.req.valid('param')
  const user = c.get('user')
  await db.delete(siteSettings).where(eq(siteSettings.key, key))
  await recordAudit({ actorId: user.id, actorUsername: user.username, action: 'reset', entity: 'site_settings', entityId: key })
  return c.json({ data: defaults[key] })
})

export default router
