import { contentFetch } from './content-fetch'
import { site } from './site'

/**
 * Dashboard-editable site content (GET /v1/site-settings).
 * Source of truth for shapes and defaults: apps/backend/src/site-settings/content.ts
 */
export type L = { ar: string; en: string }
export type IconName = 'award' | 'heart-pulse' | 'users' | 'stethoscope' | 'microscope' | 'shield-check' | 'syringe' | 'building-2'
type Heading = { eyebrow: L; title: L }

export type GeneralSettings = {
  name: L
  hotline: string
  emergency: string
  phone: string
  whatsapp: string
  email: string
  address: L
  social: { facebook: string; instagram: string; linkedin: string; youtube: string }
  seo: { description: L }
  branding: { logo: string; favicon: string }
  blogPromo: { image: string; eyebrow: L; title: L }
}

export type HeroSettings = {
  eyebrow: L
  title: L
  titleAccent: L
  description: L
  cta: L
  booking: { title: L; intro: L; submit: L; note: L }
  tagline: L
  location: L
}

export type HomeSettings = {
  hero: HeroSettings
  about: Heading & { visible: boolean; body: L; marks: { icon: IconName; label: L }[]; image: string; badge: L }
  departments: Heading & { visible: boolean; count: number }
  doctors: Heading & { visible: boolean; count: number }
  posts: { visible: boolean }
  faq: { visible: boolean }
  order: HomeSection[]
}

export const HOME_SECTIONS = ['about', 'departments', 'doctors', 'posts', 'faq'] as const
export type HomeSection = (typeof HOME_SECTIONS)[number]

/** Saved order with unknown entries dropped and any missing sections appended. */
export function homeOrder(order: string[] | undefined): HomeSection[] {
  const known = (order ?? []).filter((k, i, all): k is HomeSection => (HOME_SECTIONS as readonly string[]).includes(k) && all.indexOf(k) === i)
  return [...known, ...HOME_SECTIONS.filter((k) => !known.includes(k))]
}

export type NavLink = { label: L; href: string }
export type NavigationSettings = { header: NavLink[]; footer: { about: L; links: NavLink[] } }

/** "/about" → "/ar/about"; external URLs untouched. */
export function navHref(href: string, locale: 'ar' | 'en') {
  if (/^https?:\/\//.test(href)) return href
  return href === '/' ? `/${locale}` : `/${locale}${href}`
}
export const isExternal = (href: string) => /^https?:\/\//.test(href)

export type AboutSettings = {
  hero: { title: L; description: L }
  story: Heading & { body: L; image: string }
  accreditation: { visible: boolean; title: L; body: L }
  milestones: Heading & { visible: boolean; items: { year: string; image: string; title: L; body: L }[] }
  facilities: Heading & { visible: boolean; items: { icon: IconName; text: L }[] }
  cta: { visible: boolean; title: L; body: L }
}

export type ContactSettings = {
  masthead: { eyebrow: L; title: L; titleAccent: L; lead: L }
  quickLinks: { call: L; whatsapp: L; visit: L; visitValue: L }
  help: Heading & { body: L; urgent: L }
  location: Heading & { visible: boolean; directions: L; caption: L; mapUrl: string; mapQuery: string }
  faq: { eyebrow: L; body: L; cta: L; emptyTitle: L; emptyBody: L; emptyCta: L }
}

export type SiteSettings = { general: GeneralSettings; home: HomeSettings | null; about: AboutSettings | null; contact: ContactSettings | null; navigation: NavigationSettings }

/** Used only when the API is unreachable (e.g. a build without network). */
const fallbackGeneral: GeneralSettings = {
  ...site,
  name: { ...site.name },
  address: { ...site.address },
  social: { ...site.social },
  seo: { description: { ar: '', en: '' } },
  branding: { logo: '/abc-logo.webp', favicon: '/favicon.svg' },
  blogPromo: { image: '', eyebrow: { ar: '', en: '' }, title: { ar: '', en: '' } },
}

/** Hero text used when the API is unreachable or predates the hero fields, and for required texts left blank. */
export const fallbackHero: HeroSettings = {
  eyebrow: { ar: 'مستشفى ABC · المهندسين', en: 'ABC HOSPITAL · MOHANDESEEN' },
  title: { ar: 'صحتك أولاً.', en: 'Your health.' },
  titleAccent: { ar: 'ورعايتك اهتمامنا.', en: 'Our personal commitment.' },
  description: {
    ar: 'رعاية تبدأ بالاستماع إليك. اختر التخصص المناسب، ودعنا نساعدك في الخطوة التالية للاطمئنان على صحتك.',
    en: 'Care that starts with listening. Find the right specialty, and let us help you take the next step toward feeling better.',
  },
  cta: { ar: 'احجز موعد', en: 'Book an appointment' },
  booking: {
    title: { ar: 'احجز بسهولة', en: 'Book with ease.' },
    intro: { ar: 'اترك بياناتك وسنتواصل معك لتأكيد الموعد.', en: 'Leave your details. We’ll call to confirm your appointment.' },
    submit: { ar: 'احجز بسهولة', en: 'Book with ease' },
    note: { ar: 'الموعد يتم تأكيده باتصال من فريقنا.', en: 'Your appointment is confirmed by a call from our team.' },
  },
  tagline: { ar: 'رعاية أقرب إليك', en: 'CARE, CLOSER TO YOU' },
  location: { ar: 'المهندسين، الجيزة', en: 'MOHANDESEEN, GIZA' },
}

const L = (ar: string, en: string): L => ({ ar, en })
/** Used only when the API is unreachable; the live menu is edited in the dashboard. */
export const fallbackNavigation: NavigationSettings = {
  header: [
    { label: L('الرئيسية', 'Home'), href: '/' },
    { label: L('الأقسام الطبية', 'Medical Departments'), href: '/departments' },
    { label: L('أقسام المستشفى', 'Hospital Units'), href: '/hospital-units' },
    { label: L('الأطباء', 'Doctors'), href: '/doctors' },
    { label: L('من نحن', 'About'), href: '/about' },
    { label: L('المدونة', 'Blog'), href: '/blog' },
    { label: L('الأخبار', 'News'), href: '/news' },
    { label: L('تواصل معنا', 'Contact'), href: '/contact' },
  ],
  footer: { about: L('', ''), links: [{ label: L('الرئيسية', 'Home'), href: '/' }, { label: L('تواصل معنا', 'Contact'), href: '/contact' }] },
}

// During `next build` every prerendered page asks for the settings; keep one copy per
// build worker so the build does not trip the API rate limit. At runtime this is off,
// so on-demand revalidation and the 60s cache behave normally.
const isBuild = process.env.NEXT_PHASE === 'phase-production-build'
let buildCopy: Promise<SiteSettings> | null = null

/** Fetched per request and deduped by Next; refreshed at most every 60s. */
export async function getSiteSettings(): Promise<SiteSettings> {
  if (isBuild) return (buildCopy ??= fetchSiteSettings())
  return fetchSiteSettings()
}

async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const res = await contentFetch(`${process.env.API_URL ?? 'http://localhost:3000/v1'}/site-settings`, {
      next: { revalidate: 60, tags: ['site-settings'] },
    })
    if (!res.ok) throw new Error(String(res.status))
    const body = (await res.json()) as { data: { general: GeneralSettings; home: HomeSettings; about: AboutSettings; contact: ContactSettings; navigation?: NavigationSettings } }
    // merge over the fallback so a cached response from an older API (missing newer fields) never crashes the site
    return { ...body.data, general: { ...fallbackGeneral, ...body.data.general }, navigation: body.data.navigation ?? fallbackNavigation }
  } catch {
    return { general: fallbackGeneral, home: null, about: null, contact: null, navigation: fallbackNavigation }
  }
}

/** `wa.me` wants digits only. */
export function waLink(number: string) {
  return `https://wa.me/${number.replace(/[^0-9]/g, '')}`
}

/** Split a multi-paragraph textarea value on blank lines. */
export function paragraphs(text: string) {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
}
