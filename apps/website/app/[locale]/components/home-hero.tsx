'use client'

import Link from 'next/link'
import { BookingButton } from './booking-provider'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Phone, CheckCircle2 } from 'lucide-react'
import { site } from '@/lib/site'
import type { Locale } from '@/lib/i18n'
import { fallbackHero, type HeroSettings } from '@/lib/site-settings'
import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js'
import { Sheet, SheetContent, SheetTitle, SheetDescription } from './ui/sheet'
import { PaymentFields } from './ui/payment-fields'
import { useBookingDraft } from '@/lib/hooks/use-booking-draft'
import { DraftStatus } from './ui/draft-status'
import { PhoneInput } from './ui/phone-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

// Temporary photography reused from the Astro prototype; shown until slides are
// uploaded from the dashboard (hero_slides table, managed at /hero-slides in the dashboard).
const defaultSlides = [
  'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=2000&q=80',
  'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=2000&q=80',
  'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=2000&q=80',
]

type DeptOption = { slug: string; name: string }
type DoctorOption = { slug: string; name: string; departmentSlug: string | null; departmentSlugs?: string[] }
export type HeroSlide = { titleAr: string; titleEn: string; desktopUrl: string; mobileUrl: string | null }

export function HomeHero({ locale, content, departments = [], doctors = [], slides = [] }: { locale: Locale; content: HeroSettings; departments?: DeptOption[]; doctors?: DoctorOption[]; slides?: HeroSlide[] }) {
  const ar = locale === 'ar'
  // Dashboard text (Home Page → Hero). Blank optional lines are hidden; the heading and submit button always need a label.
  const heading = content.title[locale] || content.titleAccent[locale] ? content : fallbackHero
  const submitLabel = content.booking.submit[locale] || fallbackHero.booking.submit[locale]
  const bookingNote = content.booking.note[locale]
  const items = slides.length > 0
    ? slides.map((s) => ({ src: s.desktopUrl, mobileSrc: s.mobileUrl ?? '', alt: ar ? s.titleAr : s.titleEn }))
    : defaultSlides.map((src) => ({ src, mobileSrc: '', alt: '' }))
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(true)
  const [mobile, setMobile] = useState(true)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [department, setDepartment] = useState('')
  const [doctor, setDoctor] = useState('')
  const [country, setCountry] = useState<CountryCode>('EG')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [paymentType, setPaymentType] = useState('cash')
  const [insuranceCompany, setInsuranceCompany] = useState('')
  const [phoneError, setPhoneError] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [serverError, setServerError] = useState(false)
  const draft = useBookingDraft({name,phone,country,enabled:mobile && !sent})
  // clamp so a shrinking slide list (e.g. default 3 → 1 uploaded) never points out of range
  const current = items.length ? active % items.length : 0

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobileQuery = window.matchMedia('(max-width: 800px)')
    const update = () => {
      setReducedMotion(query.matches)
      setMobile(mobileQuery.matches)
    }
    update()
    query.addEventListener('change', update)
    mobileQuery.addEventListener('change', update)
    return () => {
      query.removeEventListener('change', update)
      mobileQuery.removeEventListener('change', update)
    }
  }, [])

  useEffect(() => {
    if (paused || reducedMotion || mobile) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setActive((current) => (current + 1) % items.length)
    }, 6500)
    return () => window.clearInterval(timer)
  }, [paused, reducedMotion, mobile, items.length])

  function selectSlide(index: number) {
    setActive((index + items.length) % items.length)
    setPaused(true)
  }

  async function submit(event: FormEvent<HTMLFormElement>, confirm = false) {
    event.preventDefault()
    setServerError(false)
    const parsed = parsePhoneNumberFromString(phone, country)
    const valid = Boolean(parsed?.isValid())
    setPhoneError(!valid)
    if (!valid || name.trim().length < 2 || submitting) return
    if (mobile && !confirm) {
      setSent(false)
      setSheetOpen(true)
      return
    }
    if (paymentType === 'insurance' && !insuranceCompany.trim()) return

    setSubmitting(true)
    try {
      const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/v1'
      const res = await draft.complete({
          patientName: name.trim(),
          phone: parsed?.number ?? phone,
          departmentSlug: department || undefined,
          doctorSlug: doctor || undefined,
          paymentType,
          insuranceCompany: paymentType === 'insurance' ? insuranceCompany.trim() : undefined,
        })
      if (!res.ok) throw new Error('request failed')
      setSent(true)
      setSheetOpen(false)
      setName('')
      setPhone('')
      setDoctor('')
      setPaymentType('cash')
      setInsuranceCompany('')
    } catch {
      setServerError(true)
    } finally {
      setSubmitting(false)
    }
  }

  function bookingOptions(includePayment = true, prefix = 'hero') {
    return <>
              <div className="hero-field"><label htmlFor={`${prefix}-department`}>{ar ? 'التخصص' : 'Department'}</label><Select value={department || 'any'} onValueChange={(value) => { setDepartment(value === 'any' ? '' : value); setDoctor('') }} dir={ar ? 'rtl' : 'ltr'}><SelectTrigger id={`${prefix}-department`} className="hero-select"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="any">{ar ? 'ساعدني في الاختيار' : 'Help me choose'}</SelectItem>{departments.map((item) => <SelectItem value={item.slug} key={item.slug}>{item.name}</SelectItem>)}</SelectContent></Select></div>
              <div className="hero-field"><label htmlFor={`${prefix}-doctor`}>{ar ? 'الطبيب' : 'Doctor'}</label><Select value={doctor || 'any'} onValueChange={(value) => setDoctor(value === 'any' ? '' : value)} disabled={!department} dir={ar ? 'rtl' : 'ltr'}><SelectTrigger id={`${prefix}-doctor`} className="hero-select"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="any">{ar ? 'أي طبيب مناسب' : 'Any suitable doctor'}</SelectItem>{doctors.filter((d) => (d.departmentSlugs ?? [d.departmentSlug]).includes(department)).map((d) => <SelectItem value={d.slug} key={d.slug}>{d.name}</SelectItem>)}</SelectContent></Select></div>
              {includePayment && <PaymentFields locale={locale} paymentType={paymentType} insuranceCompany={insuranceCompany} onPaymentChange={setPaymentType} onCompanyChange={setInsuranceCompany} />}
    </>
  }

  return (
    <section className="home-hero" aria-labelledby="home-hero-heading">
      <div className="home-hero-images" aria-hidden="true">
        {items.map((item, index) => (
          // Uploaded slides may include a portrait mobile variant; the browser picks via the media query.
          // External prototype images intentionally use native loading, without a remote optimizer dependency.
          // eslint-disable-next-line @next/next/no-img-element
          <picture key={item.src}>
            {item.mobileSrc && <source media="(max-width: 800px)" srcSet={item.mobileSrc} />}
            <img src={item.src} alt={item.alt} className={current === index ? 'is-active' : ''} fetchPriority={index === 0 ? 'high' : 'low'} decoding="async" />
          </picture>
        ))}
      </div>
      <div className="home-hero-shade" />
      <div className="home-hero-inner">
        <div className="home-hero-copy">
          {content.eyebrow[locale] && <p className="home-hero-eyebrow"><span />{content.eyebrow[locale]}</p>}
          <h1 id="home-hero-heading">{heading.title[locale]}{heading.title[locale] && heading.titleAccent[locale] && <br />}{heading.titleAccent[locale] && <span>{heading.titleAccent[locale]}</span>}</h1>
          {content.description[locale] && <p className="home-hero-description">{content.description[locale]}</p>}
          {content.cta[locale] && <BookingButton locale={locale} className="home-hero-call"><span>{content.cta[locale]}</span><ArrowUpRight size={20} className="rtl:-rotate-90" /></BookingButton>}
          <div className="home-hero-carousel" role="group" aria-label={ar ? 'صور الخلفية' : 'Background slideshow'}>
            <span className="home-hero-slide-number" aria-live="off">0{current + 1}<span> / {String(items.length).padStart(2, '0')}</span></span>
            <div className="home-hero-dots">{items.map((_, index) => <button type="button" key={index} onClick={() => selectSlide(index)} aria-label={ar ? `عرض الصورة ${index + 1}` : `Show image ${index + 1}`} aria-pressed={current === index}><span className={current === index ? 'is-active' : ''} /></button>)}</div>
            <button type="button" className="home-hero-control" onClick={() => selectSlide(active - 1)} aria-label={ar ? 'الصورة السابقة' : 'Previous image'}><ChevronLeft size={17} /></button>
            <button type="button" className="home-hero-control" onClick={() => selectSlide(active + 1)} aria-label={ar ? 'الصورة التالية' : 'Next image'}><ChevronRight size={17} /></button>
          </div>
        </div>

        <div className="hero-booking" onFocusCapture={() => setPaused(true)}>
          {content.booking.title[locale] && <h2>{content.booking.title[locale]}</h2>}
          {content.booking.intro[locale] && <p className="hero-booking-intro">{content.booking.intro[locale]}</p>}
          <form onSubmit={(event) => submit(event)} className="hero-booking-form">
            <div className="hero-booking-fields">
              <fieldset className="hero-desktop-options" disabled={mobile}>{bookingOptions(false)}</fieldset>
              <label htmlFor="hero-name">{ar ? 'الاسم' : 'Your name'} <span aria-hidden="true">*</span><input id="hero-name" name="name" autoComplete="name" required minLength={2} pattern=".*\S.*" maxLength={100} placeholder={ar ? 'اسمك بالكامل' : 'Full name'} value={name} onChange={(e) => setName(e.target.value)} /></label>
              <div className="hero-phone-field"><label htmlFor="hero-phone">{ar ? 'رقم الموبايل' : 'Mobile number'} <span aria-hidden="true">*</span></label><PhoneInput id="hero-phone" locale={locale} country={country} onCountryChange={setCountry} value={phone} onChange={setPhone} invalid={phoneError} required />{phoneError && <p role="alert" className="mt-2 text-xs text-destructive">{ar ? 'أدخل رقم هاتف صحيح.' : 'Enter a valid phone number.'}</p>}</div>
              <fieldset className="hero-desktop-options" disabled={mobile}><PaymentFields locale={locale} paymentType={paymentType} insuranceCompany={insuranceCompany} onPaymentChange={setPaymentType} onCompanyChange={setInsuranceCompany} /></fieldset>
            </div>
            {mobile && <DraftStatus state={draft.state} locale={locale} />}
            <button className="hero-booking-submit" type="submit" disabled={submitting}>{submitting ? (ar ? 'جارٍ الإرسال…' : 'Sending…') : submitLabel}<ArrowUpRight size={19} className="rtl:-rotate-90" /></button>
            {bookingNote && <p className="hero-booking-note hero-desktop-note">{bookingNote}</p>}
            <p className="hero-booking-terms hero-mobile-terms"><Link href={`/${locale}/terms`}>{ar ? 'تطبق الشروط والأحكام' : 'Terms and conditions apply'}</Link></p>
            {sent && <div className="hero-booking-feedback" role="status"><CheckCircle2 size={19} /><span>{ar ? 'تم استلام طلبك — سيتواصل معك فريقنا لتأكيد الموعد.' : 'Request received — our team will call you to confirm.'}</span></div>}
            {serverError && <div className="hero-booking-feedback" role="alert"><span>{ar ? 'حدث خطأ — حاول مرة أخرى.' : 'Something went wrong — please try again.'}</span></div>}
          </form>
        </div>
      </div>
      <Sheet open={mobile && sheetOpen} onOpenChange={(open) => { if (!submitting) setSheetOpen(open) }}>
        <SheetContent dir={ar ? 'rtl' : 'ltr'} closeLabel={ar ? 'إغلاق' : 'Close'} onInteractOutside={(event) => { if (submitting) event.preventDefault() }}>
          <div className="px-6 pb-4 pt-5">
            <SheetTitle className="font-heading text-2xl font-bold">{ar ? 'أكمل البيانات' : 'Complete your details'}</SheetTitle>
            <SheetDescription className="mt-2 text-sm text-muted-foreground">{ar ? 'اختر تفاصيل زيارتك لإرسال طلب الموعد. سنتواصل معك لتأكيده.' : 'Choose your visit details to send your request. We’ll call to confirm.'}</SheetDescription>
          </div>
          <form onSubmit={(event) => submit(event, true)} className="min-h-0 overflow-y-auto px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]" data-lenis-prevent>
            <div className="hero-booking-fields booking-sheet-fields">{mobile && bookingOptions(true, 'sheet')}</div>
            {serverError && <p role="alert" className="mt-4 text-sm text-destructive">{ar ? 'حدث خطأ — حاول مرة أخرى.' : 'Something went wrong — please try again.'}</p>}
            <button type="submit" className="hero-booking-submit" disabled={submitting || (paymentType === 'insurance' && !insuranceCompany.trim())}>{submitting ? (ar ? 'جارٍ الإرسال…' : 'Sending…') : (ar ? 'تأكيد الموعد' : 'Confirm appointment')}<ArrowUpRight size={19} className="rtl:-rotate-90" /></button>
            {bookingNote && <p className="hero-booking-note">{bookingNote}</p>}
            <p className="hero-booking-terms"><Link href={`/${locale}/terms`}>{ar ? 'تطبق الشروط والأحكام' : 'Terms and conditions apply'}</Link></p>
          </form>
        </SheetContent>
      </Sheet>
      <div className="home-hero-bottom"><span>{content.tagline[locale]}</span><span>{content.location[locale]}</span></div>
    </section>
  )
}
