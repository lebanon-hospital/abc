import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans } from 'next/font/google'
import { dir, getDictionary, isLocale, locales, type Locale } from '@/lib/i18n'
import { BookingProvider } from './components/booking-provider'
import { MobileBottomNav } from './components/mobile-bottom-nav'
import { SiteHeader } from './components/site-header'
import { Topbar } from './components/topbar'
import { SiteFooter } from './components/site-footer'
import { WhatsappButton } from './components/whatsapp-button'
import { SiteProvider } from './components/site-context'
import { getSiteSettings } from '@/lib/site-settings'
import '../globals.css'

// Modern, rounded healthcare typography (Andalusia-style):
// Plus Jakarta Sans for Latin, IBM Plex Sans Arabic for Arabic
const latin = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-latin', display: 'swap' })
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
})

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await props.params
  const isAr = locale === 'ar'
  const { general } = await getSiteSettings()
  const name = (isAr ? general.name.ar : general.name.en) || (isAr ? 'مستشفى ABC' : 'ABC Hospital')
  const description = isAr ? general.seo.description.ar : general.seo.description.en
  return {
    title: {
      default: name,
      template: `%s | ${name}`,
    },
    description: description || undefined,
    icons: { icon: general.branding.favicon || '/favicon.svg' },
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()
  const locale = raw as Locale
  const [t, settings] = await Promise.all([getDictionary(locale), getSiteSettings()])

  return (
    <html
      lang={locale}
      dir={dir(locale)}
      className={`${latin.variable} ${arabic.variable}`}
    >
      <body className="bg-background text-foreground antialiased">
        <SiteProvider value={{ ...settings.general, navigation: settings.navigation }}>
        <BookingProvider locale={locale}>
        <div className="flex min-h-svh flex-col">
          <Topbar locale={locale} t={t} />
          <SiteHeader locale={locale} t={t} />
          <main className="flex-1">{children}</main>
          <SiteFooter locale={locale} t={t} />
        </div>
        <MobileBottomNav locale={locale} />
        <WhatsappButton label={t.footer.whatsapp} />
        </BookingProvider>
        </SiteProvider>
      </body>
    </html>
  )
}
