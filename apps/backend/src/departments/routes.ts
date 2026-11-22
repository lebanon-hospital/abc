import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi'
import { validationHook } from '../lib/validation-hook'
import { MEDICAL_ICONS } from '../lib/medical-icons'
import { asc, desc, eq, and, ne, inArray, or } from 'drizzle-orm'
import { db } from '../db/client'
import { doctorDepartmentMap } from '../doctors/departments'
import { doctorDepartments, departments, doctorSchedules, doctors } from '../db/schema'
import { authGuard } from '../auth/middleware'
import { recordAudit } from '../lib/audit'
import { slugSchema, slugify, uniqueSlug } from '../lib/slug'

type AuthEnv = {
  Variables: { user: { id: string; username: string; role: 'admin' | 'call_center' | 'marketer' } }
}

const departmentsRouter = new OpenAPIHono<AuthEnv>({ defaultHook: validationHook })

const localeSchema = z.object({
  locale: z.enum(['ar', 'en']).default('ar'),
})

const publicDepartmentSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  content: z.string().nullable(),
  imageUrl: z.string().nullable(),
  icon: z.string().nullable(),
  kind: z.enum(['medical', 'facility']),
})

const kindSchema = z.enum(['medical', 'facility'])

/* ---------------------------------- public --------------------------------- */

const listPublicRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['departments'],
  summary: 'List published departments (public)',
  request: { query: localeSchema.extend({ kind: kindSchema.default('medical') }) },
  responses: {
    200: {
      content: { 'application/json': { schema: z.object({ data: z.array(publicDepartmentSchema) }) } },
      description: 'Published departments in the requested locale',
    },
  },
})

departmentsRouter.openapi(listPublicRoute, async (c) => {
  const { locale, kind } = c.req.valid('query')
  const isAr = locale === 'ar'

  const rows = await db
    .select()
    .from(departments)
    .where(and(eq(departments.status, 'published'), eq(departments.kind, kind)))
    .orderBy(asc(departments.sortOrder), asc(departments.nameEn))

  return c.json({
    data: rows.map((d) => ({
      id: d.id,
      slug: d.slug,
      name: isAr ? d.nameAr : d.nameEn,
      description: isAr ? d.descriptionAr : d.descriptionEn,
      content: isAr ? d.contentAr : d.contentEn,
      imageUrl: d.imageUrl,
      icon: d.icon,
      kind: d.kind as 'medical' | 'facility',
    })),
  })
})

const getPublicRoute = createRoute({
  method: 'get',
  path: '/:slug',
  tags: ['departments'],
  summary: 'Department by slug with its doctors (public)',
  request: {
    params: z.object({ slug: z.string() }),
    query: localeSchema,
  },
  responses: {
    200: { description: 'Department + doctors' },
    404: { description: 'Not found' },
  },
})

departmentsRouter.openapi(getPublicRoute, async (c) => {
  const { slug } = c.req.valid('param')
  const { locale } = c.req.valid('query')
  const isAr = locale === 'ar'

  const [dept] = await db
    .select()
    .from(departments)
    .where(and(eq(departments.slug, slug), eq(departments.status, 'published')))
    .limit(1)
  if (!dept) return c.json({ error: 'Not found' }, 404)

  const docs = await db
    .select()
    .from(doctors)
    .where(and(or(eq(doctors.departmentId, dept.id), inArray(doctors.id, db.select({ id:doctorDepartments.doctorId }).from(doctorDepartments).where(eq(doctorDepartments.departmentId, dept.id)))), eq(doctors.status, 'published')))
    .orderBy(asc(doctors.sortOrder), asc(doctors.nameEn))

  return c.json({
    data: {
      id: dept.id,
      slug: dept.slug,
      name: isAr ? dept.nameAr : dept.nameEn,
      description: isAr ? dept.descriptionAr : dept.descriptionEn,
      content: isAr ? dept.contentAr : dept.contentEn,
      imageUrl: dept.imageUrl,
      icon: dept.icon,
      kind: dept.kind,
      doctors: docs.map((doc) => ({
        id: doc.id,
        slug: doc.slug,
        name: isAr ? doc.nameAr : doc.nameEn,
        title: isAr ? doc.titleAr : doc.titleEn,
        photoUrl: doc.photoUrl,
      })),
    },
  })
})

/* ---------------------------------- admin ---------------------------------- */

departmentsRouter.use('/admin/*', authGuard)

const adminDepartmentSchema = z.object({
  slug: slugSchema,
  nameAr: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  descriptionAr: z.string().trim().max(600).optional(),
  descriptionEn: z.string().trim().max(600).optional(),
  contentAr: z.string().optional(),
  contentEn: z.string().optional(),
  imageUrl: z.string().trim().url().optional().or(z.literal('')),
  icon: z.enum(MEDICAL_ICONS).nullable().optional(),
  kind: kindSchema.default('medical'),
  sortOrder: z.coerce.number().int().default(0),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
})

const listAdminRoute = createRoute({
  method: 'get',
  path: '/admin/',
  tags: ['departments'],
  summary: 'List all departments (admin)',
  security: [{ Bearer: [] }],
  responses: {
    200: { description: 'All departments with doctor counts' },
  },
})

departmentsRouter.openapi(listAdminRoute, async (c) => {
  const rows = await db
    .select()
    .from(departments)
    .orderBy(asc(departments.sortOrder), asc(departments.nameEn))

  const docs = await db.select().from(doctors)
  const memberships = await doctorDepartmentMap()
  return c.json({
    data: rows.map((d) => ({
      ...d,
      doctorsCount: docs.filter((doc) => (memberships.get(doc.id)?.map(item => item.id) ?? [doc.departmentId]).includes(d.id)).length,
    })),
  })
})

const createRouteDef = createRoute({
  method: 'post',
  path: '/admin/',
  tags: ['departments'],
  summary: 'Create a department (admin)',
  security: [{ Bearer: [] }],
  request: { body: { content: { 'application/json': { schema: adminDepartmentSchema } } } },
  responses: { 201: { description: 'Created' }, 409: { description: 'Slug taken' } },
})

departmentsRouter.openapi(createRouteDef, async (c) => {
  const body = c.req.valid('json')
  const user = c.get('user')

  const departments_slug = body.slug?.trim() ? body.slug : await uniqueSlug(
    slugify(body.nameEn || body.nameAr),
    async (candidate) => (await db.select({ id: departments.id }).from(departments).where(eq(departments.slug, candidate)).limit(1)).length > 0,
  )

  const existing = await db
    .select({ id: departments.id })
    .from(departments)
    .where(eq(departments.slug, departments_slug))
    .limit(1)
  if (existing.length > 0) return c.json({ error: 'Slug already exists' }, 409)

  const [row] = await db
    .insert(departments)
    .values({ ...body, slug: departments_slug, imageUrl: body.imageUrl || null })
    .returning()

  await recordAudit({
    actorId: user.id,
    actorUsername: user.username,
    action: 'create',
    entity: 'department',
    entityId: row.id,
    metadata: { slug: row.slug },
  })
  return c.json(row, 201)
})

const updateRouteDef = createRoute({
  method: 'patch',
  path: '/admin/:id',
  tags: ['departments'],
  summary: 'Update a department (admin)',
  security: [{ Bearer: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: { content: { 'application/json': { schema: adminDepartmentSchema.partial() } } },
  },
  responses: { 200: { description: 'Updated' }, 404: { description: 'Not found' }, 409: { description: 'Slug taken' } },
})

departmentsRouter.openapi(updateRouteDef, async (c) => {
  const { id } = c.req.valid('param')
  const body = c.req.valid('json')
  const user = c.get('user')

  if (body.slug === '') delete body.slug // empty slug = keep current
  if (body.slug) {
    const clash = await db
      .select({ id: departments.id })
      .from(departments)
      .where(and(eq(departments.slug, body.slug), ne(departments.id, id)))
      .limit(1)
    if (clash.length > 0) return c.json({ error: 'Slug already exists' }, 409)
  }

  const [row] = await db
    .update(departments)
    .set({
      ...body,
      ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl || null } : {}),
      updatedAt: new Date(),
    })
    .where(eq(departments.id, id))
    .returning()
  if (!row) return c.json({ error: 'Not found' }, 404)

  await recordAudit({
    actorId: user.id,
    actorUsername: user.username,
    action: 'update',
    entity: 'department',
    entityId: id,
    metadata: body,
  })
  return c.json(row)
})

const deleteRouteDef = createRoute({
  method: 'delete',
  path: '/admin/:id',
  tags: ['departments'],
  summary: 'Delete a department (admin)',
  security: [{ Bearer: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: { 204: { description: 'Deleted' }, 404: { description: 'Not found' } },
})

departmentsRouter.openapi(deleteRouteDef, async (c) => {
  const { id } = c.req.valid('param')
  const user = c.get('user')

  const [row] = await db.delete(departments).where(eq(departments.id, id)).returning()
  if (!row) return c.json({ error: 'Not found' }, 404)

  await recordAudit({
    actorId: user.id,
    actorUsername: user.username,
    action: 'delete',
    entity: 'department',
    entityId: id,
    metadata: { slug: row.slug },
  })
  return c.body(null, 204)
})

/* --------------------------- admin: doctors (minimal) -------------------------- */

const adminDoctorSchema = z.object({
  slug: slugSchema,
  nameAr: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  titleAr: z.string().trim().max(160).optional(),
  titleEn: z.string().trim().max(160).optional(),
  contentAr: z.string().optional(),
  contentEn: z.string().optional(),
  photoUrl: z.string().trim().url().optional().or(z.literal('')),
  departmentId: z.string().uuid().nullable().optional(),
  departmentIds: z.array(z.string().uuid()).max(50).optional(),
  sortOrder: z.coerce.number().int().default(0),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
})

const scheduleSchema = z.object({
  schedule: z
    .array(
      z.object({
        weekday: z.coerce.number().int().min(0).max(6),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/),
        slotMinutes: z.coerce.number().int().min(5).max(240).default(30),
      }),
    )
    .max(30),
})

const getScheduleRoute = createRoute({
  method: 'get',
  path: '/admin/doctors/:id/schedule',
  tags: ['departments'],
  summary: 'Get a doctor weekly schedule (admin)',
  security: [{ Bearer: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: { 200: { description: 'Schedule rules' } },
})

departmentsRouter.openapi(getScheduleRoute, async (c) => {
  const { id } = c.req.valid('param')
  const rows = await db
    .select()
    .from(doctorSchedules)
    .where(eq(doctorSchedules.doctorId, id))
    .orderBy(asc(doctorSchedules.weekday), asc(doctorSchedules.startTime))
  return c.json({ data: rows })
})

const putScheduleRoute = createRoute({
  method: 'put',
  path: '/admin/doctors/:id/schedule',
  tags: ['departments'],
  summary: 'Replace a doctor weekly schedule (admin)',
  security: [{ Bearer: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: { content: { 'application/json': { schema: scheduleSchema } } },
  },
  responses: { 200: { description: 'Replaced' } },
})

departmentsRouter.openapi(putScheduleRoute, async (c) => {
  const { id } = c.req.valid('param')
  const { schedule } = c.req.valid('json')
  const user = c.get('user')

  await db.delete(doctorSchedules).where(eq(doctorSchedules.doctorId, id))
  if (schedule.length > 0) {
    await db.insert(doctorSchedules).values(schedule.map((rule) => ({ ...rule, doctorId: id })))
  }

  await recordAudit({
    actorId: user.id,
    actorUsername: user.username,
    action: 'update',
    entity: 'doctor_schedule',
    entityId: id,
    metadata: { rules: schedule.length },
  })
  return c.json({ ok: true })
})

const listDoctorsRoute = createRoute({
  method: 'get',
  path: '/admin/doctors',
  tags: ['departments'],
  summary: 'List all doctors (admin)',
  security: [{ Bearer: [] }],
  responses: { 200: { description: 'All doctors' } },
})

departmentsRouter.openapi(listDoctorsRoute, async (c) => {
  const rows = await db
    .select()
    .from(doctors)
    .orderBy(asc(doctors.sortOrder), asc(doctors.nameEn))
  const depts = await db.select().from(departments)
  const memberships = await doctorDepartmentMap()
  return c.json({
    data: rows.map((doc) => ({
      ...doc,
      departmentIds: (memberships.get(doc.id) ?? depts.filter(d => d.id === doc.departmentId)).map(d => d.id),
      departments: (memberships.get(doc.id) ?? depts.filter(d => d.id === doc.departmentId)).map(d => ({ id:d.id, nameAr:d.nameAr, nameEn:d.nameEn })),
      departmentName: (memberships.get(doc.id) ?? depts.filter(d => d.id === doc.departmentId)).map(d => d.nameAr).join('، ') || null,
      legacyDepartmentName: depts.find((d) => d.id === doc.departmentId)?.nameAr ?? null,
    })),
  })
})

const createDoctorRoute = createRoute({
  method: 'post',
  path: '/admin/doctors',
  tags: ['departments'],
  summary: 'Create a doctor (admin)',
  security: [{ Bearer: [] }],
  request: {
    body: { content: { 'application/json': { schema: adminDoctorSchema } } },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: z.object({ id: z.string().uuid() }).passthrough() } },
      description: 'Created',
    },
    409: { description: 'Slug taken' },
  },
})

departmentsRouter.openapi(createDoctorRoute, async (c) => {
  const body = c.req.valid('json')
  const user = c.get('user')

  const doctors_slug = body.slug?.trim() ? body.slug : await uniqueSlug(
    slugify(body.nameEn || body.nameAr),
    async (candidate) => (await db.select({ id: doctors.id }).from(doctors).where(eq(doctors.slug, candidate)).limit(1)).length > 0,
  )

  const existing = await db
    .select({ id: doctors.id })
    .from(doctors)
    .where(eq(doctors.slug, doctors_slug))
    .limit(1)
  if (existing.length > 0) return c.json({ error: 'Slug already exists' }, 409)

  const { departmentIds, ...values } = body
  const assigned = [...new Set(departmentIds ?? (body.departmentId ? [body.departmentId] : []))]
  if (assigned.length && (await db.select({ id:departments.id }).from(departments).where(inArray(departments.id, assigned))).length !== assigned.length) return c.json({ error:'Invalid departments' }, 400)
  const row = await db.transaction(async tx => {
    const [created] = await tx.insert(doctors).values({ ...values, slug:doctors_slug, photoUrl:body.photoUrl || null, departmentId:assigned[0] ?? null }).returning()
    if (assigned.length) await tx.insert(doctorDepartments).values(assigned.map(departmentId => ({ doctorId:created.id, departmentId })))
    return { ...created, departmentIds:assigned }
  })

  await recordAudit({
    actorId: user.id,
    actorUsername: user.username,
    action: 'create',
    entity: 'doctor',
    entityId: row.id,
    metadata: { slug: row.slug },
  })
  return c.json(row, 201)
})

const updateDoctorRoute = createRoute({
  method: 'patch',
  path: '/admin/doctors/:id',
  tags: ['departments'],
  summary: 'Update a doctor (admin)',
  security: [{ Bearer: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: { content: { 'application/json': { schema: adminDoctorSchema.partial() } } },
  },
  responses: { 200: { description: 'Updated' }, 404: { description: 'Not found' }, 409: { description: 'Slug taken' } },
})

departmentsRouter.openapi(updateDoctorRoute, async (c) => {
  const { id } = c.req.valid('param')
  const body = c.req.valid('json')
  const user = c.get('user')

  if (body.slug === '') delete body.slug // empty slug = keep current
  if (body.slug) {
    const clash = await db
      .select({ id: doctors.id })
      .from(doctors)
      .where(and(eq(doctors.slug, body.slug), ne(doctors.id, id)))
      .limit(1)
    if (clash.length > 0) return c.json({ error: 'Slug already exists' }, 409)
  }

  const { departmentIds, ...values } = body
  const assigned = departmentIds !== undefined ? [...new Set(departmentIds)] : body.departmentId !== undefined ? (body.departmentId ? [body.departmentId] : []) : undefined
  if (assigned?.length && (await db.select({ id:departments.id }).from(departments).where(inArray(departments.id, assigned))).length !== assigned.length) return c.json({ error:'Invalid departments' }, 400)
  const row = await db.transaction(async tx => {
    const [updated] = await tx.update(doctors).set({ ...values,
      ...(body.photoUrl !== undefined ? { photoUrl:body.photoUrl || null } : {}),
      ...(assigned !== undefined ? { departmentId:assigned[0] ?? null } : {}), updatedAt:new Date(),
    }).where(eq(doctors.id,id)).returning()
    if (!updated) return null
    if (assigned !== undefined) {
      await tx.delete(doctorDepartments).where(eq(doctorDepartments.doctorId,id))
      if (assigned.length) await tx.insert(doctorDepartments).values(assigned.map(departmentId => ({ doctorId:id, departmentId })))
    }
    return { ...updated, ...(assigned !== undefined ? { departmentIds:assigned } : {}) }
  })
  if (!row) return c.json({ error:'Not found' }, 404)

  await recordAudit({
    actorId: user.id,
    actorUsername: user.username,
    action: 'update',
    entity: 'doctor',
    entityId: id,
    metadata: body,
  })
  return c.json(row)
})

const deleteDoctorRoute = createRoute({
  method: 'delete',
  path: '/admin/doctors/:id',
  tags: ['departments'],
  summary: 'Delete a doctor (admin)',
  security: [{ Bearer: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: { 204: { description: 'Deleted' }, 404: { description: 'Not found' } },
})

departmentsRouter.openapi(deleteDoctorRoute, async (c) => {
  const { id } = c.req.valid('param')
  const user = c.get('user')

  const [row] = await db.delete(doctors).where(eq(doctors.id, id)).returning()
  if (!row) return c.json({ error: 'Not found' }, 404)

  await recordAudit({
    actorId: user.id,
    actorUsername: user.username,
    action: 'delete',
    entity: 'doctor',
    entityId: id,
    metadata: { slug: row.slug },
  })
  return c.body(null, 204)
})

export default departmentsRouter
