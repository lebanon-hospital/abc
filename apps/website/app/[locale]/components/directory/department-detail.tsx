import Image from 'next/image'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { CalendarDays, ArrowUpRight } from 'lucide-react'
import { contentFetch } from '@/lib/content-fetch'
import { getDictionary, type Locale } from '@/lib/i18n'
import { MedicalIcon } from '@/lib/medical-icons'
import { BookingButton } from '../booking-provider'
import { DirectoryHeader } from './directory-header'
import { DoctorCard } from './doctor-card'
import type { DepartmentKind } from './department-directory'

type DoctorPreview = { id: string; slug: string; name: string; title: string | null; photoUrl: string | null }

export type DepartmentDetail = {
  id: string
  slug: string
  name: string
  description: string | null
  content: string | null
  imageUrl: string | null
  icon: string | null
  kind: DepartmentKind
  doctors: DoctorPreview[]
}

export async function getDepartment(slug: string, locale: Locale): Promise<DepartmentDetail | null> {
  const api = process.env.API_URL ?? 'http://localhost:3000/v1'
  try {
    const res = await contentFetch(`${api}/departments/${slug}?locale=${locale}`, { next: { revalidate: 60, tags: ['departments'] } })
    if (!res.ok) return null
    return ((await res.json()) as { data: DepartmentDetail }).data
  } catch {
    return null
  }
}

const basePath = (kind: DepartmentKind) => (kind === 'facility' ? 'hospital-units' : 'departments')

/** Detail page shared by /departments/[slug] and /hospital-units/[slug]. */
export async function DepartmentDetailView({ locale, slug, kind }: { locale: Locale; slug: string; kind: DepartmentKind }) {
  const [t, dept] = await Promise.all([getDictionary(locale), getDepartment(slug, locale)])
  if (!dept) notFound()
  // A unit opened under /departments (or vice versa) moves to its own section.
  if ((dept.kind ?? 'medical') !== kind) redirect(`/${locale}/${basePath(dept.kind)}/${slug}`)

  const ar = locale === 'ar'
  const facility = kind === 'facility'
  const sectionLabel = facility ? (ar ? 'أقسام المستشفى' : 'HOSPITAL UNITS') : (ar ? 'الأقسام الطبية' : 'MEDICAL DEPARTMENTS')
  const backLabel = facility ? (ar ? 'جميع أقسام المستشفى' : 'All hospital units') : (ar ? 'جميع الأقسام الطبية' : 'All medical departments')

  return <div className="hospital-directory">
    <DirectoryHeader locale={locale} title={dept.name} label={sectionLabel} description={dept.description ?? (ar ? 'تعرّف على القسم وفريق الأطباء.' : 'Discover our department and its medical team.')} />
    <section className="hospital-container hospital-department-detail">
      <div>
        <Link className="hospital-back-link" href={`/${locale}/${basePath(kind)}`}>{backLabel}</Link>
        {dept.imageUrl
          ? <div className="hospital-detail-image"><Image src={dept.imageUrl} alt={dept.name} fill sizes="(max-width: 800px) 100vw, 65vw" /></div>
          : <div className="dept-detail-icon"><MedicalIcon name={dept.icon} size={72} /></div>}
        {dept.content && <article className="prose-hospital hospital-detail-prose" dangerouslySetInnerHTML={{ __html: dept.content }} />}
      </div>
      <aside className="hospital-visit-panel"><CalendarDays size={28} /><h2>{ar ? 'دعنا نساعدك في ترتيب زيارتك' : 'Let us help arrange your visit'}</h2><p>{ar ? 'تواصل مع فريقنا للاستفسار عن أطباء القسم ومواعيد العيادات.' : 'Talk to our team about the department’s doctors and clinic schedules.'}</p><BookingButton locale={locale} departmentSlug={facility ? undefined : slug} className="booking-cta" /><Link href={`/${locale}/contact`}>{ar ? 'أرسل استفسارك' : 'Send an inquiry'}<ArrowUpRight size={17} /></Link></aside>
    </section>
    {!(facility && dept.doctors.length === 0) && (
      <section className="hospital-container hospital-department-team"><div className="hospital-section-title"><h2>{t.departments.doctorsIn}</h2>{!facility && <Link href={`/${locale}/doctors?dept=${encodeURIComponent(slug)}`}>{ar ? 'عرض أطباء القسم' : 'View department doctors'}</Link>}</div>{dept.doctors.length === 0 ? <p className="hospital-directory-empty">{t.departments.noDoctors}</p> : <div className="hospital-doctor-grid">{dept.doctors.map((doc) => <DoctorCard key={doc.id} doctor={{ ...doc, departmentName: dept.name }} locale={locale} />)}</div>}</section>
    )}
  </div>
}
