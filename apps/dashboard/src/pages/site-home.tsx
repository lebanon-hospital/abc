import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, Images } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n'
import { HOME_SECTIONS, emptyL, siteUrl, useSiteSection, type HighlightItem, type HomeSection, type HomeSettings } from '@/lib/site-settings'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BilingualField, EditorSection, EditorShell, IconSelect, ListEditor, SiteImageInput } from '@/components/site-editor/editor'
import { IMAGE_SPECS } from '@/lib/image-specs'

/** Homepage hero text and the sections below it. */
export function SiteHomePage() {
  const { t, locale } = useI18n()
  const s = useSiteSection('home')
  const d = s.draft

  return (
    <EditorShell
      title={t('siteHome.title')}
      subtitle={t('siteHome.subtitle')}
      viewUrl={siteUrl('', locale)}
      sections={[
        { id: 'order', label: t('siteHome.order') },
        { id: 'hero', label: t('siteHome.hero') },
        { id: 'about', label: t('siteHome.about'), hidden: d ? !d.about.visible : false },
        { id: 'departments', label: t('siteHome.departments'), hidden: d ? !d.departments.visible : false },
        { id: 'doctors', label: t('siteHome.doctors'), hidden: d ? !d.doctors.visible : false },
      ]}
      state={s}
    >
      {d && (
        <>
          <EditorSection id="order" title={t('siteHome.order')} description={t('siteHome.orderHint')}>
            <SectionOrder home={d} onChange={(patch) => s.patch(patch)} />
          </EditorSection>

          <EditorSection id="hero" title={t('siteHome.hero')} description={t('siteHome.heroHint')}>
            <Link to="/hero-slides" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
              <Images className="h-4 w-4" />
              {t('siteHome.manageSlides')}
            </Link>
            <BilingualField label={t('siteEditor.eyebrow')} hint={t('siteEditor.eyebrowHint')} value={d.hero.eyebrow} onChange={(eyebrow) => s.patchIn('hero', { eyebrow })} />
            <BilingualField label={t('siteHome.heroTitle')} value={d.hero.title} onChange={(title) => s.patchIn('hero', { title })} />
            <BilingualField label={t('siteHome.heroTitleAccent')} hint={t('siteHome.heroTitleHint')} value={d.hero.titleAccent} onChange={(titleAccent) => s.patchIn('hero', { titleAccent })} />
            <BilingualField label={t('siteEditor.body')} hint={t('siteHome.heroDesktopOnly')} multiline rows={3} value={d.hero.description} onChange={(description) => s.patchIn('hero', { description })} />
            <BilingualField label={t('siteHome.heroCta')} hint={t('siteHome.heroCtaHint')} value={d.hero.cta} onChange={(cta) => s.patchIn('hero', { cta })} />
            <div className="space-y-4 rounded-md border p-3">
              <h3 className="text-sm font-semibold">{t('siteHome.heroBooking')}</h3>
              <BilingualField label={t('siteEditor.heading')} value={d.hero.booking.title} onChange={(title) => s.patchIn('hero', { booking: { ...d.hero.booking, title } })} />
              <BilingualField label={t('siteEditor.body')} hint={t('siteHome.heroDesktopOnly')} value={d.hero.booking.intro} onChange={(intro) => s.patchIn('hero', { booking: { ...d.hero.booking, intro } })} />
              <BilingualField label={t('siteHome.heroSubmit')} hint={t('siteHome.heroSubmitHint')} value={d.hero.booking.submit} onChange={(submit) => s.patchIn('hero', { booking: { ...d.hero.booking, submit } })} />
              <BilingualField label={t('siteHome.heroNote')} hint={t('siteHome.heroNoteHint')} value={d.hero.booking.note} onChange={(note) => s.patchIn('hero', { booking: { ...d.hero.booking, note } })} />
            </div>
            <BilingualField label={t('siteHome.heroTagline')} hint={t('siteHome.heroDesktopOnly')} value={d.hero.tagline} onChange={(tagline) => s.patchIn('hero', { tagline })} />
            <BilingualField label={t('siteHome.heroLocation')} hint={t('siteHome.heroDesktopOnly')} value={d.hero.location} onChange={(location) => s.patchIn('hero', { location })} />
          </EditorSection>

          <EditorSection
            id="about" title={t('siteHome.about')} description={t('siteHome.aboutHint')}
            visible={d.about.visible} onVisibleChange={(visible) => s.patchIn('about', { visible })}
          >
            <BilingualField label={t('siteEditor.eyebrow')} hint={t('siteEditor.eyebrowHint')} value={d.about.eyebrow} onChange={(eyebrow) => s.patchIn('about', { eyebrow })} />
            <BilingualField label={t('siteEditor.heading')} multiline rows={2} value={d.about.title} onChange={(title) => s.patchIn('about', { title })} />
            <BilingualField label={t('siteEditor.body')} multiline rows={4} value={d.about.body} onChange={(body) => s.patchIn('about', { body })} />
            <div className="space-y-1.5">
              <Label>{t('siteHome.marks')}</Label>
              <ListEditor<HighlightItem>
                compact
                items={d.about.marks}
                onChange={(marks) => s.patchIn('about', { marks })}
                create={() => ({ icon: 'award', label: emptyL() })}
                itemLabel={(m) => (locale === 'ar' ? m.label.ar : m.label.en)}
                addLabel={t('siteHome.addMark')}
                max={6}
                render={(m, update) => (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                    <IconSelect value={m.icon} onChange={(icon) => update({ icon })} />
                    <div className="flex-1">
                      <BilingualField label="" value={m.label} onChange={(label) => update({ label })} />
                    </div>
                  </div>
                )}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t('siteEditor.image')}</Label>
                <SiteImageInput spec={IMAGE_SPECS.homeAbout} value={d.about.image} onChange={(image) => s.patchIn('about', { image })} />
              </div>
              <BilingualField label={t('siteHome.badge')} hint={t('siteHome.badgeHint')} value={d.about.badge} onChange={(badge) => s.patchIn('about', { badge })} />
            </div>
          </EditorSection>

          {(['departments', 'doctors'] as const).map((key) => (
            <EditorSection
              key={key} id={key} title={t(`siteHome.${key}`)} description={t(`siteHome.${key}Hint`)}
              visible={d[key].visible} onVisibleChange={(visible) => s.patchIn(key, { visible })}
            >
              <BilingualField label={t('siteEditor.eyebrow')} value={d[key].eyebrow} onChange={(eyebrow) => s.patchIn(key, { eyebrow })} />
              <BilingualField label={t('siteEditor.heading')} value={d[key].title} onChange={(title) => s.patchIn(key, { title })} />
              <div className="max-w-40 space-y-1.5">
                <Label htmlFor={`${key}-count`}>{t('siteHome.count')}</Label>
                <Input
                  id={`${key}-count`} type="number" min={1} max={20}
                  value={d[key].count}
                  onChange={(e) => s.patchIn(key, { count: Math.min(20, Math.max(1, Number(e.target.value) || 1)) })}
                />
              </div>
            </EditorSection>
          ))}
        </>
      )}
    </EditorShell>
  )
}

/** Order + visibility of the homepage sections below the hero slider. */
function SectionOrder({ home, onChange }: { home: HomeSettings; onChange: (patch: Partial<HomeSettings>) => void }) {
  const { t, tLabel } = useI18n()
  const order: HomeSection[] = [...(home.order ?? []).filter((k, i, a) => HOME_SECTIONS.includes(k) && a.indexOf(k) === i)]
  for (const k of HOME_SECTIONS) if (!order.includes(k)) order.push(k)
  const visible = (k: HomeSection) => home[k]?.visible !== false
  const setVisible = (k: HomeSection, v: boolean) => onChange({ [k]: { ...home[k], visible: v } } as Partial<HomeSettings>)
  const move = (i: number, by: -1 | 1) => {
    const next = [...order]
    ;[next[i], next[i + by]] = [next[i + by], next[i]]
    onChange({ order: next })
  }
  return (
    <ol className="space-y-1.5">
      <li className="flex items-center gap-3 rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">
        <span className="w-5 text-center text-xs font-bold">—</span>{t('siteHome.hero')} <span className="text-xs">({t('siteHome.alwaysFirst')})</span>
      </li>
      {order.map((k, i) => (
        <li key={k} className="flex items-center gap-3 rounded-md border bg-background px-3 py-2">
          <span className="w-5 text-center text-xs font-bold tabular-nums text-muted-foreground">{i + 1}</span>
          <span className={visible(k) ? 'flex-1 text-sm font-medium' : 'flex-1 text-sm font-medium text-muted-foreground line-through'}>{tLabel(`siteHome.section.${k}`)}</span>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            {visible(k) ? t('siteEditor.shown') : t('siteEditor.hidden')}
            <Switch checked={visible(k)} onCheckedChange={(v) => setVisible(k, v)} />
          </label>
          <div className="flex">
            <Button type="button" variant="ghost" size="icon" className="size-7" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('siteEditor.moveUp')}><ArrowUp className="h-3.5 w-3.5" /></Button>
            <Button type="button" variant="ghost" size="icon" className="size-7" disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label={t('siteEditor.moveDown')}><ArrowDown className="h-3.5 w-3.5" /></Button>
          </div>
        </li>
      ))}
    </ol>
  )
}
