import { contentFetch } from '@/lib/content-fetch'
import type { Metadata } from 'next'
import { ArrowUpRight, MapPin, Phone, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import { getDictionary, type Locale } from '@/lib/i18n'
import { getSiteSettings, waLink } from '@/lib/site-settings'
import { ContactForm } from '../components/contact/contact-form'
import { ContactInfo } from '../components/contact/contact-info'
import { FaqAccordion, type FaqItem } from '../components/faq-accordion'

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>
}): Promise<Metadata> {
  const { locale } = await props.params
  const t = await getDictionary(locale)
  return { title: t.contact.title }
}

async function getFaqs(locale: Locale): Promise<FaqItem[]> {
  const api = process.env.API_URL ?? 'http://localhost:3000/v1'
  try {
    const res = await contentFetch(`${api}/contact/faqs?page=contact&locale=${locale}`, {
      next: { revalidate: 60 },
    })
    if (!res.ok) return []
    const body = (await res.json()) as { data: FaqItem[] }
    return body.data
  } catch {
    return []
  }
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: Locale }>
}) {
  const { locale } = await params
  const t = await getDictionary(locale)
  const [faqs, { general: site, contact }] = await Promise.all([getFaqs(locale), getSiteSettings()])
  const ar = locale === 'ar'
  const pick = (v?: { ar: string; en: string }) => (v ? (ar ? v.ar : v.en) : '')
  const loc = contact?.location
  const mapQuery = loc?.mapQuery || '30.053688,31.20023'
  const mapEmbed = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=15&output=embed&hl=${locale}`
  const directions = loc?.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`

  return (
    <div className="contact-page">
      <section className="contact-masthead">
        <div className="contact-container">
          <nav className="contact-breadcrumb" aria-label={ar ? 'مسار الصفحة' : 'Breadcrumb'}><Link href={`/${locale}`}>{ar ? 'الرئيسية' : 'Home'}</Link><span>/</span><span>{t.contact.title}</span></nav>
          <div className="contact-masthead-grid">
            <div>{pick(contact?.masthead.eyebrow) && <p className="contact-eyebrow">{pick(contact?.masthead.eyebrow)}</p>}<h1>{pick(contact?.masthead.title) || t.contact.title}{pick(contact?.masthead.titleAccent) && <><br /><span>{pick(contact?.masthead.titleAccent)}</span></>}</h1></div>
            {pick(contact?.masthead.lead) && <p className="contact-lead">{pick(contact?.masthead.lead)}</p>}
          </div>
          <div className="contact-quick-links">
            <a href={`tel:${site.hotline}`}><Phone size={22} /><span><small>{pick(contact?.quickLinks.call) || t.actions.call}</small><strong dir="ltr">{site.hotline}</strong></span><ArrowUpRight className="contact-link-arrow" size={20} /></a>
            <a href={waLink(site.whatsapp)} target="_blank" rel="noopener noreferrer"><MessageCircle size={22} /><span><small>{pick(contact?.quickLinks.whatsapp)}</small><strong>{ar ? 'واتساب' : 'WhatsApp'}</strong></span><ArrowUpRight className="contact-link-arrow" size={20} /></a>
            {loc?.visible !== false && <a href="#location"><MapPin size={22} /><span><small>{pick(contact?.quickLinks.visit)}</small><strong>{pick(contact?.quickLinks.visitValue) || pick(site.address)}</strong></span><ArrowUpRight className="contact-link-arrow" size={20} /></a>}
          </div>
        </div>
      </section>

      <section className="contact-container contact-main-grid" aria-label={t.contact.title}>
        <aside className="contact-sidebar">
          {pick(contact?.help.eyebrow) && <p className="contact-eyebrow">{pick(contact?.help.eyebrow)}</p>}
          {pick(contact?.help.title) && <h2>{pick(contact?.help.title)}</h2>}
          {pick(contact?.help.body) && <p>{pick(contact?.help.body)}</p>}
          <ContactInfo locale={locale} t={t} />
          <div className="contact-urgent"><Phone size={18} /><p>{pick(contact?.help.urgent)}<a href={`tel:${site.emergency}`} dir="ltr">{site.emergency}</a></p></div>
        </aside>
        <ContactForm locale={locale} t={t} />
      </section>

      {loc?.visible !== false && (
        <section className="contact-container contact-location" id="location" aria-labelledby="location-title">
          <div className="contact-location-copy">{pick(loc?.eyebrow) && <p className="contact-eyebrow">{pick(loc?.eyebrow)}</p>}<h2 id="location-title">{pick(loc?.title) || t.contact.location}</h2><p>{pick(site.address)}</p><a href={directions} target="_blank" rel="noopener noreferrer" className="contact-directions">{pick(loc?.directions) || (ar ? 'احصل على الاتجاهات' : 'Get directions')}<ArrowUpRight size={19} /></a>{pick(loc?.caption) && <span className="contact-location-caption"><MapPin size={15} />{pick(loc?.caption)}</span>}</div>
          <iframe src={mapEmbed} title={t.contact.location} className="contact-map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </section>
      )}

      <section className="contact-container contact-faq" aria-labelledby="contact-faq-title">
        <div>{pick(contact?.faq.eyebrow) && <p className="contact-eyebrow">{pick(contact?.faq.eyebrow)}</p>}<h2 id="contact-faq-title">{t.contact.faq}</h2>{pick(contact?.faq.body) && <p>{pick(contact?.faq.body)}</p>}<a href={`tel:${site.hotline}`}>{pick(contact?.faq.cta) || t.actions.call}<ArrowUpRight size={17} /></a></div>
        <div>{faqs.length > 0 ? <FaqAccordion items={faqs} /> : <div className="contact-faq-empty"><MessageCircle size={27} /><h3>{pick(contact?.faq.emptyTitle)}</h3><p>{pick(contact?.faq.emptyBody)}</p><a href="#contact-name">{pick(contact?.faq.emptyCta)}<ArrowUpRight size={17} /></a></div>}</div>
      </section>
    </div>
  )
}
