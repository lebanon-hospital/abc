import { useQuery } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { api } from '@/api/client'
import { useI18n } from '@/lib/i18n'
import { emptyL, siteUrl, useSiteSection, type NavLink } from '@/lib/site-settings'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BilingualField, EditorSection, EditorShell, ListEditor } from '@/components/site-editor/editor'

const SITE_PAGES: { href: string; ar: string; en: string }[] = [
  { href: '/', ar: 'الرئيسية', en: 'Home' },
  { href: '/departments', ar: 'الأقسام الطبية', en: 'Medical departments' },
  { href: '/hospital-units', ar: 'أقسام المستشفى', en: 'Hospital units' },
  { href: '/doctors', ar: 'الأطباء', en: 'Doctors' },
  { href: '/about', ar: 'من نحن', en: 'About' },
  { href: '/blog', ar: 'المدونة', en: 'Blog' },
  { href: '/news', ar: 'الأخبار', en: 'News' },
  { href: '/insurance', ar: 'التعاقدات', en: 'Insurance & agreements' },
  { href: '/contact', ar: 'تواصل معنا', en: 'Contact' },
]

/** Link field with suggestions: site pages + CMS static pages; any /path or https:// URL is allowed. */
function LinkField({ value, onChange, listId }: { value: string; onChange: (v: string) => void; listId: string }) {
  const { t } = useI18n()
  return (
    <div className="space-y-1.5">
      <Label>{t('siteNav.link')}</Label>
      <Input dir="ltr" list={listId} placeholder="/about  ·  https://…" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

/** Header and footer menus of the public website. */
export function SiteNavigationPage() {
  const { t, locale } = useI18n()
  const s = useSiteSection('navigation')
  const d = s.draft
  const pages = useQuery({
    queryKey: ['cms-pages'],
    queryFn: () => api<{ data: { slug: string; titleAr: string; titleEn: string }[] }>('/content/admin/pages'),
  })
  const suggestions = [
    ...SITE_PAGES,
    ...(pages.data?.data ?? []).map((p) => ({ href: `/${p.slug}`, ar: p.titleAr, en: p.titleEn })),
  ]
  const pick = (l: { ar: string; en: string }) => (locale === 'ar' ? l.ar || l.en : l.en || l.ar)
  const linkLabel = (l: NavLink) => [pick(l.label), l.href].filter(Boolean).join('  →  ')
  const renderLink = (listId: string) => (l: NavLink, update: (p: Partial<NavLink>) => void) => (
    <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <BilingualField label={t('siteNav.label')} value={l.label} onChange={(label) => update({ label })} />
      <LinkField listId={listId} value={l.href} onChange={(href) => {
        // picking a known page fills empty labels for you
        const known = suggestions.find((x) => x.href === href)
        update(known && !l.label.ar && !l.label.en ? { href, label: { ar: known.ar, en: known.en } } : { href })
      }} />
    </div>
  )

  return (
    <EditorShell
      title={t('siteNav.title')}
      subtitle={t('siteNav.subtitle')}
      viewUrl={siteUrl('', locale)}
      sections={[{ id: 'header', label: t('siteNav.header') }, { id: 'footer', label: t('siteNav.footer') }]}
      state={s}
    >
      <datalist id="site-pages">
        {suggestions.map((p) => <option key={p.href} value={p.href}>{locale === 'ar' ? p.ar : p.en}</option>)}
      </datalist>
      {d && (
        <>
          <p className="flex items-start gap-1.5 rounded-md border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t('siteNav.linkHint')}
          </p>
          <EditorSection id="header" title={t('siteNav.header')} description={t('siteNav.headerHint')}>
            <ListEditor<NavLink>
              items={d.header}
              onChange={(header) => s.patch({ header })}
              create={() => ({ label: emptyL(), href: '' })}
              itemLabel={linkLabel}
              render={renderLink('site-pages')}
              addLabel={t('siteNav.addLink')}
              max={10}
            />
          </EditorSection>
          <EditorSection id="footer" title={t('siteNav.footer')} description={t('siteNav.footerHint')}>
            <BilingualField label={t('siteNav.footerAbout')} multiline rows={2} value={d.footer.about} onChange={(about) => s.patchIn('footer', { about })} />
            <ListEditor<NavLink>
              items={d.footer.links}
              onChange={(links) => s.patchIn('footer', { links })}
              create={() => ({ label: emptyL(), href: '' })}
              itemLabel={linkLabel}
              render={renderLink('site-pages')}
              addLabel={t('siteNav.addLink')}
              max={20}
            />
          </EditorSection>
        </>
      )}
    </EditorShell>
  )
}
