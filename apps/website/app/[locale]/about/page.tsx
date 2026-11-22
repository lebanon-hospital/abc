import { BookingButton } from '../components/booking-provider'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, Award, Stethoscope } from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { getSiteSettings, paragraphs } from '@/lib/site-settings'
import { SiteIcon } from '../components/site-icon'
import { PageHero } from '../components/page-hero'

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>
}): Promise<Metadata> {
  const { locale } = await props.params
  const { about } = await getSiteSettings()
  const fallback = locale === 'ar' ? 'من نحن' : 'About Us'
  return { title: (about && (locale === 'ar' ? about.hero.title.ar : about.hero.title.en)) || fallback }
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: Locale }>
}) {
  const { locale } = await params
  const ar = locale === 'ar'
  const pick = (v: { ar: string; en: string }) => (ar ? v.ar : v.en)
  const { about, general } = await getSiteSettings()
  if (!about) return <PageHero title={ar ? 'من نحن' : 'About Us'} />
  const { hero, story, accreditation, milestones, facilities, cta } = about

  return (
    <>
      <PageHero title={pick(hero.title)} description={pick(hero.description) || undefined} />

      {/* Story + image */}
      <section className="hospital-container about-story">
        <div className="about-story-copy" data-aos="fade-up">
          {pick(story.eyebrow) && <p className="hospital-eyebrow">{pick(story.eyebrow)}</p>}
          <h2>{pick(story.title)}</h2>
          <div className="hospital-detail-prose">
            {paragraphs(pick(story.body)).map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </div>
        {story.image && (
          <div className="about-story-media" data-aos="fade-up" data-aos-delay="120">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={story.image} alt={pick(general.name)} />
          </div>
        )}
      </section>

      {/* Accreditation highlight */}
      {accreditation.visible && (
        <section className="about-accreditation" data-aos="fade-up">
          <div className="hospital-container about-accreditation-inner">
            <Award className="about-accreditation-icon" size={44} strokeWidth={1.5} />
            <div>
              <h2>{pick(accreditation.title)}</h2>
              <p>{pick(accreditation.body)}</p>
            </div>
          </div>
        </section>
      )}

      {/* Milestones */}
      {milestones.visible && milestones.items.length > 0 && (
        <section className="hospital-container about-timeline">
          {pick(milestones.eyebrow) && <p className="hospital-eyebrow" data-aos="fade-up">{pick(milestones.eyebrow)}</p>}
          <h2 className="about-timeline-title" data-aos="fade-up">{pick(milestones.title)}</h2>
          <ol className="about-milestones">
            {milestones.items.map((item, i) => (
              <li key={i} data-aos="fade-up" data-aos-delay={String((i % 2) * 100)}>
                <div className="about-milestone-image">
                  {item.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt={pick(item.title)} loading="lazy" />
                  )}
                  {item.year && <span className="about-milestone-year" dir="ltr">{item.year}</span>}
                </div>
                <div className="about-milestone-copy">
                  <h3>{pick(item.title)}</h3>
                  <p>{pick(item.body)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Facilities */}
      {facilities.visible && facilities.items.length > 0 && (
        <section className="hospital-container about-facilities">
          <div className="hospital-section-title" data-aos="fade-up">
            <div>
              {pick(facilities.eyebrow) && <p className="hospital-eyebrow">{pick(facilities.eyebrow)}</p>}
              <h2>{pick(facilities.title)}</h2>
            </div>
          </div>
          <div className="about-facilities-grid">
            {facilities.items.map((f, i) => (
              <div key={i} className="about-facility" data-aos="fade-up" data-aos-delay={String((i % 3) * 80)}>
                <span className="about-facility-icon"><SiteIcon name={f.icon} size={22} strokeWidth={1.6} /></span>
                <p>{pick(f.text)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      {cta.visible && (
        <section className="hospital-container about-cta" data-aos="fade-up">
          <Stethoscope size={34} className="about-cta-icon" />
          <h2>{pick(cta.title)}</h2>
          {pick(cta.body) && <p>{pick(cta.body)}</p>}
          <div className="about-cta-actions">
            <BookingButton locale={locale} className="home-about-cta" />
            <Link href={`/${locale}/doctors`} className="about-cta-secondary">
              {ar ? 'تعرف على أطبائنا' : 'Meet our doctors'}
              <ArrowUpRight size={17} className="rtl:-rotate-90" />
            </Link>
          </div>
        </section>
      )}
    </>
  )
}
