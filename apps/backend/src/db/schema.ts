import { boolean, index, integer, jsonb, pgEnum, primaryKey, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

export const roleEnum = pgEnum('role', ['admin', 'call_center', 'marketer'])

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: roleEnum('role').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  phone: text('phone'),
  email: text('email'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
    actorUsername: text('actor_username'),
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
    ip: text('ip'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('audit_logs_created_at_idx').on(table.createdAt),
    index('audit_logs_actor_id_idx').on(table.actorId),
    index('audit_logs_entity_idx').on(table.entity),
  ],
)

export type AuditLog = typeof auditLogs.$inferSelect
export type NewAuditLog = typeof auditLogs.$inferInsert

export const media = pgTable('media', {
  id: uuid('id').defaultRandom().primaryKey(),
  key: text('key').notNull().unique(),
  thumbKey: text('thumb_key'),
  filename: text('filename').notNull(),
  mimeType: text('mime_type').notNull(),
  size: integer('size').notNull(),
  width: integer('width'),
  height: integer('height'),
  uploadedBy: uuid('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export type Media = typeof media.$inferSelect
export type NewMedia = typeof media.$inferInsert

export const contactSubmissions = pgTable(
  'contact_submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    phone: text('phone').notNull(), // E.164
    email: text('email'),
    type: text('type'), // general | appointment | complaint | insurance | other
    otherType: text('other_type'),
    message: text('message').notNull(),
    status: text('status').default('new').notNull(), // new | read | archived
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('contact_submissions_created_at_idx').on(table.createdAt)],
)

export type ContactSubmission = typeof contactSubmissions.$inferSelect
export type NewContactSubmission = typeof contactSubmissions.$inferInsert

export const faqs = pgTable(
  'faqs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    page: text('page').notNull().default('contact'), // which public page it appears on
    questionAr: text('question_ar').notNull(),
    questionEn: text('question_en').notNull(),
    answerAr: text('answer_ar').notNull(),
    answerEn: text('answer_en').notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('faqs_page_idx').on(table.page)],
)

export type Faq = typeof faqs.$inferSelect
export type NewFaq = typeof faqs.$inferInsert

export const departments = pgTable(
  'departments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(), // shared across locales: /ar/departments/{slug}
    nameAr: text('name_ar').notNull(),
    nameEn: text('name_en').notNull(),
    descriptionAr: text('description_ar'), // short teaser
    descriptionEn: text('description_en'),
    contentAr: text('content_ar'), // rich HTML from the TipTap editor
    contentEn: text('content_en'),
    imageUrl: text('image_url'),
    /** Key from lib/medical-icons.ts; NULL → generic stethoscope. */
    icon: text('icon'),
    /** 'medical' = specialty (Departments page, booking, doctor filters); 'facility' = hospital unit (Hospital Units page). */
    kind: text('kind').default('medical').notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    status: text('status').default('published').notNull(), // draft | published | archived
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('departments_sort_idx').on(table.sortOrder), index('departments_kind_idx').on(table.kind, table.sortOrder)],
)

export type Department = typeof departments.$inferSelect
export type NewDepartment = typeof departments.$inferInsert

export const doctors = pgTable(
  'doctors',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    nameAr: text('name_ar').notNull(),
    nameEn: text('name_en').notNull(),
    titleAr: text('title_ar'), // e.g. استشاري أمراض القلب
    titleEn: text('title_en'),
    contentAr: text('content_ar'), // rich HTML bio from the TipTap editor
    contentEn: text('content_en'),
    photoUrl: text('photo_url'),
    departmentId: uuid('department_id').references(() => departments.id, {
      onDelete: 'set null',
    }),
    sortOrder: integer('sort_order').default(0).notNull(),
    status: text('status').default('published').notNull(), // draft | published | archived
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('doctors_department_idx').on(table.departmentId)],
)

// A doctor can practice in multiple departments. departmentId remains the primary
// specialty for existing integrations; memberships are stored relationally here.
export const doctorDepartments = pgTable('doctor_departments', {
  doctorId: uuid('doctor_id').notNull().references(() => doctors.id, { onDelete: 'cascade' }),
  departmentId: uuid('department_id').notNull().references(() => departments.id, { onDelete: 'cascade' }),
}, table => [primaryKey({ columns: [table.doctorId, table.departmentId] }), index('doctor_departments_department_idx').on(table.departmentId)])

export type Doctor = typeof doctors.$inferSelect
export type NewDoctor = typeof doctors.$inferInsert

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    // patient contact
    patientName: text('patient_name').notNull(),
    phone: text('phone').notNull(), // E.164
    requestStage: text('request_stage').default('complete').notNull(), // draft | complete
    requestKeyHash: text('request_key_hash').unique(),
    // original request
    source: text('source').default('website').notNull(), // website | walk_in | phone
    departmentId: uuid('department_id').references(() => departments.id, { onDelete: 'set null' }),
    doctorId: uuid('doctor_id').references(() => doctors.id, { onDelete: 'set null' }),
    preferredDate: text('preferred_date'), // free-text/date from the patient
    patientNotes: text('patient_notes'),
    paymentType: text('payment_type').default('cash').notNull(), // cash | insurance
    insuranceCompany: text('insurance_company'),
    // lifecycle: new → contacted → confirmed → completed (or declined/cancelled)
    status: text('status').default('new').notNull(), // new | contacted | confirmed | declined | cancelled | completed
    // agreed appointment (filled by staff)
    appointmentDate: text('appointment_date'), // YYYY-MM-DD
    appointmentTime: text('appointment_time'), // HH:mm
    assignedTo: uuid('assigned_to').references(() => users.id, { onDelete: 'set null' }),
    staffNotes: text('staff_notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('bookings_created_at_idx').on(table.createdAt),
    index('bookings_status_idx').on(table.status),
  ],
)

export type Booking = typeof bookings.$inferSelect
export type NewBooking = typeof bookings.$inferInsert

export const doctorSchedules = pgTable(
  'doctor_schedules',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    doctorId: uuid('doctor_id')
      .notNull()
      .references(() => doctors.id, { onDelete: 'cascade' }),
    weekday: integer('weekday').notNull(), // 0=Sunday … 6=Saturday
    startTime: text('start_time').notNull(), // HH:MM
    endTime: text('end_time').notNull(), // HH:MM
    slotMinutes: integer('slot_minutes').default(30).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('doctor_schedules_doctor_idx').on(table.doctorId)],
)

export type DoctorSchedule = typeof doctorSchedules.$inferSelect
export type NewDoctorSchedule = typeof doctorSchedules.$inferInsert

export const insurancePartners = pgTable(
  'insurance_partners',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    nameAr: text('name_ar').notNull(),
    nameEn: text('name_en').notNull(),
    contentAr: text('content_ar'), // rich HTML about the agreement (TipTap)
    contentEn: text('content_en'),
    category: text('category').default('insurance').notNull(), // insurance | company | authority
    logoUrl: text('logo_url'),
    websiteUrl: text('website_url'),
    sortOrder: integer('sort_order').default(0).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('insurance_partners_sort_idx').on(table.sortOrder)],
)

export type InsurancePartner = typeof insurancePartners.$inferSelect
export type NewInsurancePartner = typeof insurancePartners.$inferInsert

export const heroSlides = pgTable(
  'hero_slides',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    titleAr: text('title_ar').default('').notNull(), // alt text / dashboard label
    titleEn: text('title_en').default('').notNull(),
    desktopUrl: text('desktop_url').notNull(), // recommended 1920×1080 (16:9)
    mobileUrl: text('mobile_url'), // recommended 1080×1920 (9:16); NULL → reuse desktop image
    sortOrder: integer('sort_order').default(0).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('hero_slides_sort_idx').on(table.sortOrder)],
)

export type HeroSlide = typeof heroSlides.$inferSelect
export type NewHeroSlide = typeof heroSlides.$inferInsert

export const pages = pgTable('pages', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(), // e.g. privacy, appointment-policy
  titleAr: text('title_ar').notNull(),
  titleEn: text('title_en').notNull(),
  contentAr: text('content_ar'), // rich HTML from the TipTap editor
  contentEn: text('content_en'),
  isPublished: boolean('is_published').default(true).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export type Page = typeof pages.$inferSelect
export type NewPage = typeof pages.$inferInsert

export const postCategories = pgTable('post_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export type PostCategory = typeof postCategories.$inferSelect
export type NewPostCategory = typeof postCategories.$inferInsert

export const posts = pgTable('posts', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  type: text('type').notNull().default('article'),
  titleAr: text('title_ar').notNull(),
  titleEn: text('title_en').notNull(),
  excerptAr: text('excerpt_ar').notNull().default(''),
  excerptEn: text('excerpt_en').notNull().default(''),
  contentAr: text('content_ar').notNull().default(''),
  contentEn: text('content_en').notNull().default(''),
  categoryAr: text('category_ar').notNull().default(''), // legacy text, superseded by categoryId
  categoryEn: text('category_en').notNull().default(''), // legacy text, superseded by categoryId
  categoryId: uuid('category_id').references(() => postCategories.id, { onDelete: 'set null' }),
  authorAr: text('author_ar').notNull().default(''),
  authorEn: text('author_en').notNull().default(''),
  seoTitleAr: text('seo_title_ar').notNull().default(''),
  seoTitleEn: text('seo_title_en').notNull().default(''),
  seoDescriptionAr: text('seo_description_ar').notNull().default(''),
  seoDescriptionEn: text('seo_description_en').notNull().default(''),
  coverUrl: text('cover_url'),
  isFeatured: boolean('is_featured').notNull().default(false),
  /** Manual position set from the dashboard; 0 = unsorted (newest first, above sorted items). */
  sortOrder: integer('sort_order').notNull().default(0),
  status: text('status').notNull().default('draft'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index('posts_publication_idx').on(table.status, table.type, table.publishedAt), index('posts_sort_idx').on(table.type, table.sortOrder)])


/**
 * Editable site content, one JSON document per section key
 * ('general' | 'home' | 'about'). Shapes and defaults live in
 * src/site-settings/content.ts; a missing row means "use the defaults".
 */
export const siteSettings = pgTable('site_settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull(),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export type SiteSetting = typeof siteSettings.$inferSelect
