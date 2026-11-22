import type { Metadata } from 'next'
import { staticSlugs } from '@/lib/static-content'
import type { Locale } from '@/lib/i18n'
import { DepartmentDetailView, getDepartment } from '../../components/directory/department-detail'

export async function generateMetadata(props: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await props.params
  return { title: (await getDepartment(slug, locale))?.name }
}

export default async function HospitalUnitDetailPage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params
  return <DepartmentDetailView locale={locale} slug={slug} kind="facility" />
}

export const revalidate = 300
export async function generateStaticParams({ params }: { params: { locale: string } }) {
  return staticSlugs('departments?kind=facility', params.locale)
}
