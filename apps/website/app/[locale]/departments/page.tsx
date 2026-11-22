import type { Metadata } from 'next'
import type { Locale } from '@/lib/i18n'
import { DepartmentDirectory, departmentCopy } from '../components/directory/department-directory'

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params
  return { title: departmentCopy('medical', locale).title }
}

export default async function DepartmentsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params
  return <DepartmentDirectory locale={locale} kind="medical" />
}
