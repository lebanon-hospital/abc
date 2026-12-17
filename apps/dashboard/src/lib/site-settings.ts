import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api } from '@/api/client'
import { useI18n } from '@/lib/i18n'

/**
 * Types for GET/PUT /site-settings/admin.
 * Source of truth for shapes and defaults: apps/backend/src/site-settings/content.ts
 */
export type L = { ar: string; en: string }
export const ICONS = ['award', 'heart-pulse', 'users', 'stethoscope', 'microscope', 'shield-check', 'syringe', 'building-2'] as const
export type IconName = (typeof ICONS)[number]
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
  about: Heading & { visible: boolean; body: L; marks: HighlightItem[]; image: string; badge: L }
  departments: Heading & { visible: boolean; count: number }
  doctors: Heading & { visible: boolean; count: number }
  posts: { visible: boolean }
  faq: { visible: boolean }
  order: HomeSection[]
}

export const HOME_SECTIONS = ['about', 'departments', 'doctors', 'posts', 'faq'] as const
export type HomeSection = (typeof HOME_SECTIONS)[number]

export type NavLink = { label: L; href: string }
export type NavigationSettings = { header: NavLink[]; footer: { about: L; links: NavLink[] } }

export type MilestoneItem = { year: string; image: string; title: L; body: L }
export type FacilityItem = { icon: IconName; text: L }
export type HighlightItem = { icon: IconName; label: L }

export type AboutSettings = {
  hero: { title: L; description: L }
  story: Heading & { body: L; image: string }
  accreditation: { visible: boolean; title: L; body: L }
  milestones: Heading & { visible: boolean; items: MilestoneItem[] }
  facilities: Heading & { visible: boolean; items: FacilityItem[] }
  cta: { visible: boolean; title: L; body: L }
}

export type ContactSettings = {
  masthead: { eyebrow: L; title: L; titleAccent: L; lead: L }
  quickLinks: { call: L; whatsapp: L; visit: L; visitValue: L }
  help: Heading & { body: L; urgent: L }
  location: Heading & { visible: boolean; directions: L; caption: L; mapUrl: string; mapQuery: string }
  faq: { eyebrow: L; body: L; cta: L; emptyTitle: L; emptyBody: L; emptyCta: L }
}

export type SiteSettings = { general: GeneralSettings; home: HomeSettings; about: AboutSettings; contact: ContactSettings; navigation: NavigationSettings }
export type SectionKey = keyof SiteSettings
type Meta = Record<SectionKey, { updatedAt: string | null; customized: boolean }>
type AdminResponse = { data: SiteSettings; meta: Meta; defaults: SiteSettings }

export const emptyL = (): L => ({ ar: '', en: '' })

const QUERY_KEY = ['site-settings']
const clone = <T,>(v: T): T => structuredClone(v)
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Local draft of one settings section with dirty tracking, save, discard and
 * reset-to-defaults. Warns before closing the tab with unsaved changes.
 */
export function useSiteSection<K extends SectionKey>(key: K) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => api<AdminResponse>('/site-settings/admin') })
  const server = query.data?.data[key]
  const [draft, setDraft] = useState<SiteSettings[K] | null>(null)

  useEffect(() => {
    if (server && draft === null) setDraft(clone(server))
  }, [server, draft])

  const dirty = useMemo(() => draft !== null && server !== undefined && !same(draft, server), [draft, server])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const applyServer = useCallback((value: SiteSettings[K], meta: Meta[K]) => {
    queryClient.setQueryData<AdminResponse>(QUERY_KEY, (old) =>
      old ? { ...old, data: { ...old.data, [key]: value }, meta: { ...old.meta, [key]: meta } } : old)
    setDraft(clone(value))
  }, [queryClient, key])

  const saveMutation = useMutation({
    mutationFn: (value: SiteSettings[K]) => api<{ data: SiteSettings[K]; updatedAt: string }>(`/site-settings/admin/${key}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value),
    }),
    onSuccess: (res) => {
      applyServer(res.data, { updatedAt: res.updatedAt, customized: true })
      toast.success(t('toast.saved'), { description: t('siteEditor.liveSoon') })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const resetMutation = useMutation({
    mutationFn: () => api<{ data: SiteSettings[K] }>(`/site-settings/admin/${key}`, { method: 'DELETE' }),
    onSuccess: (res) => {
      applyServer(res.data, { updatedAt: null, customized: false })
      toast.success(t('siteEditor.resetDone'))
    },
    onError: (e: Error) => toast.error(e.message),
  })

  /** Shallow-merge into the draft root. */
  const patch = useCallback((partial: Partial<SiteSettings[K]>) => {
    setDraft((d) => (d ? { ...d, ...partial } : d))
  }, [])

  /** Shallow-merge into one top-level section of the draft (e.g. `about.story`). */
  const patchIn = useCallback(<S extends keyof SiteSettings[K]>(section: S, partial: Partial<SiteSettings[K][S]>) => {
    setDraft((d) => (d ? { ...d, [section]: { ...d[section], ...partial } } : d))
  }, [])

  return {
    draft,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    meta: query.data?.meta[key],
    dirty,
    saving: saveMutation.isPending,
    resetting: resetMutation.isPending,
    patch,
    patchIn,
    save: () => draft && saveMutation.mutate(draft),
    discard: () => server && setDraft(clone(server)),
    resetToDefaults: () => resetMutation.mutate(),
  }
}

/** Public website URL for "View on site" links. */
export function siteUrl(path: string, locale: 'ar' | 'en' = 'ar') {
  const base = (import.meta.env.VITE_SITE_URL ?? '').replace(/\/$/, '')
  return `${base}/${locale}${path}`
}

/** Resolve website-relative asset paths (e.g. `/about/x.jpg`) for previews in the dashboard. */
export function siteAssetUrl(path: string) {
  if (!path.startsWith('/')) return path
  return `${(import.meta.env.VITE_SITE_URL ?? '').replace(/\/$/, '')}${path}`
}
