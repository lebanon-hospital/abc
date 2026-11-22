import Link from 'next/link'
import { Stethoscope } from 'lucide-react'
import { contentFetch } from '@/lib/content-fetch'
import type { Locale } from '@/lib/i18n'
import { DirectoryHeader } from './directory-header'
import { DepartmentTiles, type DepartmentTile } from './department-tiles'

export type DepartmentKind = 'medical' | 'facility'

export async function getDepartmentTiles(locale: Locale, kind: DepartmentKind): Promise<DepartmentTile[]> {
  const api = process.env.API_URL ?? 'http://localhost:3000/v1'
  try {
    const res = await contentFetch(`${api}/departments?locale=${locale}&kind=${kind}`, { next: { revalidate: 60, tags: ['departments'] } })
    if (!res.ok) return []
    return ((await res.json()) as { data: DepartmentTile[] }).data
  } catch {
    return []
  }
}

const copy = {
  medical: {
    ar: { label: 'تخصصاتنا الطبية', title: 'الأقسام الطبية', description: 'استكشف أقسامنا الطبية وتعرّف على خدمات كل تخصص والأطباء الذين يقدمون لك الرعاية.', heading: 'ابحث عن الرعاية المناسبة', unit: 'قسم طبي' },
    en: { label: 'CARE FOR YOUR NEEDS', title: 'Medical Departments', description: 'Explore our medical departments, learn about each specialty, and meet the doctors who provide your care.', heading: 'Find the care you need', unit: 'departments' },
  },
  facility: {
    ar: { label: 'داخل المستشفى', title: 'أقسام المستشفى', description: 'تعرّف على أقسام المستشفى التي تدعم رحلة علاجك: الإقامة والعمليات والأشعة والمعمل والقسطرة.', heading: 'أقسام المستشفى', unit: 'قسم' },
    en: { label: 'INSIDE THE HOSPITAL', title: 'Hospital Units', description: 'The hospital units that support your care: inpatient stay, operating rooms, radiology, laboratory and cath lab.', heading: 'Hospital units', unit: 'units' },
  },
} as const

export function departmentCopy(kind: DepartmentKind, locale: Locale) {
  return copy[kind][locale]
}

/** Shared listing for /departments (medical specialties) and /hospital-units (facilities). */
export async function DepartmentDirectory({ locale, kind }: { locale: Locale; kind: DepartmentKind }) {
  const items = await getDepartmentTiles(locale, kind)
  const c = departmentCopy(kind, locale)
  const ar = locale === 'ar'
  return <div className="hospital-directory">
    <DirectoryHeader locale={locale} title={c.title} label={c.label} description={c.description} />
    <section className="hospital-container hospital-directory-content">
      <div className="hospital-section-title"><h2>{c.heading}</h2><span>{items.length} {c.unit}</span></div>
      <DepartmentTiles items={items} locale={locale} basePath={kind === 'facility' ? 'hospital-units' : 'departments'} />
      {items.length === 0 && <div className="hospital-directory-empty"><Stethoscope size={36} /><h3>{ar ? 'معلومات الأقسام غير متاحة حالياً' : 'Department information is currently unavailable'}</h3><p>{ar ? 'تواصل مع فريقنا للاستفسار عن التخصص المناسب.' : 'Please contact our team for help finding the right specialty.'}</p><Link href={`/${locale}/contact`}>{ar ? 'تواصل معنا' : 'Contact our team'}</Link></div>}
    </section>
  </div>
}
