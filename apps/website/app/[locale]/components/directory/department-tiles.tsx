import Link from 'next/link'
import { MedicalIcon } from '@/lib/medical-icons'
import type { Locale } from '@/lib/i18n'

export type DepartmentTile = { id: string; slug: string; name: string; icon: string | null }

/**
 * Compact icon grid for departments / hospital units: 5 per row on desktop
 * (15 specialties = 3 rows), stepping down to 2 per row on phones.
 */
export function DepartmentTiles({ items, locale, basePath = 'departments' }: {
  items: DepartmentTile[]
  locale: Locale
  basePath?: 'departments' | 'hospital-units'
}) {
  return (
    <ul className="dept-tiles">
      {items.map((d, i) => (
        <li key={d.id} data-aos="fade-up" data-aos-delay={String((i % 5) * 50)}>
          <Link href={`/${locale}/${basePath}/${d.slug}`} className="dept-tile">
            <span className="dept-tile-icon"><MedicalIcon name={d.icon} size={44} /></span>
            <span className="dept-tile-name">{d.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
