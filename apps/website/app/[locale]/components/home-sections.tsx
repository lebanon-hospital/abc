import { BookingButton } from './booking-provider'
import { contentFetch } from '@/lib/content-fetch'
import Link from 'next/link'
import { ArrowUpRight, Stethoscope } from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { getSiteSettings } from '@/lib/site-settings'
import { SiteIcon } from './site-icon'
import { DoctorCard } from './directory/doctor-card'

type Dept = { id: string; slug: string; name: string; description: string | null; imageUrl: string | null }
type DoctorCardData = {
  id: string; slug: string; name: string; title: string | null
  photoUrl: string | null; departmentName?: string | null; departmentSlug?: string | null
}

async function getHomeData(locale: Locale) {
  const api = process.env.API_URL ?? 'http://localhost:3000/v1'
  const empty = { departments: [] as Dept[], doctors: [] as DoctorCardData[] }
  try {
    const [deptRes, docRes] = await Promise.all([
      contentFetch(`${api}/departments?locale=${locale}`, { next: { revalidate: 120 } }),
      contentFetch(`${api}/doctors?locale=${locale}`, { next: { revalidate: 120 } }),
    ])
    if (!deptRes.ok || !docRes.ok) return empty
    const [depts, docs] = await Promise.all([deptRes.json(), docRes.json()])
    return {
      departments: (depts.data ?? []) as Dept[],
      doctors: (docs.data ?? []) as DoctorCardData[],
    }
  } catch {
    return empty
  }
}

/** Home page sections: about strip, departments, doctors. Matches the hospital design system. */
export async function HomeSections({ locale }: { locale: Locale }) {
  const ar = locale === 'ar'
  const [{ departments, doctors }, { home }] = await Promise.all([getHomeData(locale), getSiteSettings()])
  if (!home) return null
  const pick = (v: { ar: string; en: string }) => (ar ? v.ar : v.en)
  const { about } = home
  const featuredDepartments = home.departments.visible ? departments.slice(0, home.departments.count) : []
  const featuredDoctors = home.doctors.visible ? doctors.slice(0, home.doctors.count) : []

  return (
    <>
      {/* About strip */}
      {about.visible && (
      <section className="hospital-container home-about">
        <div className="home-about-copy" data-aos="fade-up">
          {pick(about.eyebrow) && <p className="hospital-eyebrow">{pick(about.eyebrow)}</p>}
          <h2>{pick(about.title)}</h2>
          {pick(about.body) && <p>{pick(about.body)}</p>}
          {about.marks.length > 0 && (
            <ul className="home-about-marks">
              {about.marks.map((mark, i) => (
                <li key={i}><SiteIcon name={mark.icon} size={18} /><span>{pick(mark.label)}</span></li>
              ))}
            </ul>
          )}
          <div className="home-about-actions">
            <Link href={`/${locale}/departments`} className="home-about-cta">
              {ar ? 'استكشف أقسامنا' : 'Explore departments'}
              <ArrowUpRight size={18} className="rtl:-rotate-90" />
            </Link>
            <BookingButton locale={locale} className="home-about-phone" />
          </div>
        </div>
        {about.image && (
          <div className="home-about-media" data-aos="fade-up" data-aos-delay="120">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={about.image} alt={pick(about.title)} loading="lazy" />
            {pick(about.badge) && (
              <span className="home-about-badge">
                <Stethoscope size={16} />
                {pick(about.badge)}
              </span>
            )}
          </div>
        )}
      </section>
      )}

      {/* Departments */}
      {featuredDepartments.length > 0 && (
        <section className="hospital-container home-departments">
          <div className="hospital-section-title" data-aos="fade-up">
            <div>
              <p className="hospital-eyebrow">{pick(home.departments.eyebrow)}</p>
              <h2>{pick(home.departments.title)}</h2>
            </div>
            <Link href={`/${locale}/departments`}>{ar ? 'كل الأقسام' : 'All departments'}</Link>
          </div>
          <div className="hospital-department-grid">
            {featuredDepartments.map((dept) => (
              <Link
                key={dept.id}
                href={`/${locale}/departments/${dept.slug}`}
                className="hospital-department-card"
                data-aos="fade-up"
              >
                <div className="hospital-department-image">
                  {dept.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={dept.imageUrl} alt="" loading="lazy" />
                  ) : (
                    <Stethoscope size={40} strokeWidth={1.3} />
                  )}
                </div>
                <div className="hospital-department-body">
                  <h2>{dept.name}</h2>
                  {dept.description && <p>{dept.description}</p>}
                  <span className="hospital-department-action">
                    {ar ? 'تعرف على القسم' : 'Explore department'}
                    <ArrowUpRight size={17} className="rtl:-rotate-90" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Doctors */}
      {featuredDoctors.length > 0 && (
        <section className="hospital-container home-doctors">
          <div className="hospital-section-title" data-aos="fade-up">
            <div>
              <p className="hospital-eyebrow">{pick(home.doctors.eyebrow)}</p>
              <h2>{pick(home.doctors.title)}</h2>
            </div>
            <Link href={`/${locale}/doctors`}>{ar ? 'كل الأطباء' : 'All doctors'}</Link>
          </div>
          <div className="hospital-doctor-grid">
            {featuredDoctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
