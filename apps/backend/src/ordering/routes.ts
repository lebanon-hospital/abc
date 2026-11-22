import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi'
import { and, asc, desc, eq, inArray, type SQL } from 'drizzle-orm'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import { validationHook } from '../lib/validation-hook'
import { db } from '../db/client'
import { departments, doctors, faqs, insurancePartners, postCategories, posts } from '../db/schema'
import { authGuard, requireRoles } from '../auth/middleware'
import { recordAudit } from '../lib/audit'
import type { UserRole } from '../env'

type Env = { Variables: { user: { id: string; username: string; role: UserRole } } }
const router = new OpenAPIHono<Env>({ defaultHook: validationHook })

/**
 * One place to read and save the manual order of public lists. Each entry
 * mirrors how the public endpoint sorts (sort_order first, then the same
 * tiebreaker), so the dashboard shows exactly what the website will show.
 * Saving writes positions 1..n; new rows default to 0 and so appear first.
 */
type Entity = {
  table: PgTable & { id: PgColumn; sortOrder: PgColumn }
  roles: UserRole[]
  /** Column that splits the list into independently ordered groups (FAQ page, post type, …). */
  group?: PgColumn
  tiebreak: SQL[]
  select: Record<string, PgColumn>
  map: (row: Record<string, unknown>) => { labelAr: string; labelEn: string; image?: string | null; icon?: string | null; badge?: string | null }
}

const ALL: UserRole[] = ['admin', 'call_center', 'marketer']
const CONTENT: UserRole[] = ['admin', 'marketer']

const entities = {
  departments: {
    table: departments, roles: ALL, group: departments.kind, tiebreak: [asc(departments.nameEn)],
    select: { nameAr: departments.nameAr, nameEn: departments.nameEn, imageUrl: departments.imageUrl, icon: departments.icon, status: departments.status },
    map: (r) => ({ labelAr: r.nameAr as string, labelEn: r.nameEn as string, image: r.imageUrl as string | null, icon: r.icon as string | null, badge: r.status as string }),
  },
  doctors: {
    table: doctors, roles: ALL, tiebreak: [asc(doctors.nameEn)],
    select: { nameAr: doctors.nameAr, nameEn: doctors.nameEn, photoUrl: doctors.photoUrl, status: doctors.status },
    map: (r) => ({ labelAr: r.nameAr as string, labelEn: r.nameEn as string, image: r.photoUrl as string | null, badge: r.status as string }),
  },
  faqs: {
    table: faqs, roles: ALL, group: faqs.page, tiebreak: [asc(faqs.createdAt)],
    select: { questionAr: faqs.questionAr, questionEn: faqs.questionEn, isActive: faqs.isActive },
    map: (r) => ({ labelAr: r.questionAr as string, labelEn: r.questionEn as string, badge: r.isActive ? null : 'hidden' }),
  },
  partners: {
    table: insurancePartners, roles: ALL, group: insurancePartners.category, tiebreak: [asc(insurancePartners.nameEn)],
    select: { nameAr: insurancePartners.nameAr, nameEn: insurancePartners.nameEn, logoUrl: insurancePartners.logoUrl, isActive: insurancePartners.isActive },
    map: (r) => ({ labelAr: r.nameAr as string, labelEn: r.nameEn as string, image: r.logoUrl as string | null, badge: r.isActive ? null : 'hidden' }),
  },
  'post-categories': {
    table: postCategories, roles: CONTENT, tiebreak: [asc(postCategories.nameAr)],
    select: { nameAr: postCategories.nameAr, nameEn: postCategories.nameEn },
    map: (r) => ({ labelAr: r.nameAr as string, labelEn: r.nameEn as string }),
  },
  posts: {
    table: posts, roles: CONTENT, group: posts.type, tiebreak: [desc(posts.publishedAt), desc(posts.id)],
    select: { titleAr: posts.titleAr, titleEn: posts.titleEn, coverUrl: posts.coverUrl, status: posts.status },
    map: (r) => ({ labelAr: r.titleAr as string, labelEn: r.titleEn as string, image: r.coverUrl as string | null, badge: r.status as string }),
  },
} satisfies Record<string, Entity>

type EntityKey = keyof typeof entities
const entityParam = z.object({ entity: z.enum(Object.keys(entities) as [EntityKey, ...EntityKey[]]) })
const groupQuery = z.object({ group: z.string().trim().min(1).max(40).optional() })

router.use('/*', authGuard)
router.use('/:entity', async (c, next) => {
  const entity = entities[c.req.param('entity') as EntityKey] as Entity | undefined
  if (!entity) return next() // the param validator answers with a readable 400
  return requireRoles(entity.roles)(c, next)
})

router.openapi(createRoute({
  method: 'get', path: '/:entity', tags: ['ordering'],
  summary: 'Items of a list in their public display order',
  security: [{ Bearer: [] }],
  request: { params: entityParam, query: groupQuery },
  responses: { 200: { description: 'Ordered items' } },
}), async (c) => {
  const { entity: key } = c.req.valid('param')
  const { group } = c.req.valid('query')
  const e = entities[key] as Entity
  const rows = await db.select({ id: e.table.id, ...e.select, ...(e.group ? { group: e.group } : {}) }).from(e.table)
    .where(e.group && group ? eq(e.group, group) : undefined)
    .orderBy(asc(e.table.sortOrder), ...e.tiebreak)
  return c.json({ data: rows.map((r) => ({ id: r.id as string, group: (r as { group?: string }).group ?? null, ...e.map(r) })) })
})

router.openapi(createRoute({
  method: 'put', path: '/:entity', tags: ['ordering'],
  summary: 'Save a new order: ids in display order (positions 1..n)',
  security: [{ Bearer: [] }],
  request: {
    params: entityParam,
    body: { content: { 'application/json': { schema: z.object({ ids: z.array(z.string().uuid()).min(1).max(1000), group: z.string().trim().max(40).optional() }) } } },
  },
  responses: { 200: { description: 'Saved' }, 400: { description: 'Invalid input' } },
}), async (c) => {
  const { entity: key } = c.req.valid('param')
  const { ids, group } = c.req.valid('json')
  if (new Set(ids).size !== ids.length) return c.json({ error: 'ids: duplicates are not allowed' }, 400)
  const e = entities[key] as Entity
  const user = c.get('user')

  const existing = await db.select({ id: e.table.id }).from(e.table)
    .where(and(inArray(e.table.id, ids), e.group && group ? eq(e.group, group) : undefined))
  if (existing.length !== ids.length) return c.json({ error: 'ids: some items do not exist (the list may have changed — reload and try again)' }, 400)

  await db.transaction(async (tx) => {
    for (const [i, id] of ids.entries()) {
      await tx.update(e.table).set({ sortOrder: i + 1 }).where(eq(e.table.id, id))
    }
  })
  await recordAudit({ actorId: user.id, actorUsername: user.username, action: 'reorder', entity: key, metadata: { group, count: ids.length } })
  return c.json({ ok: true })
})

export default router
