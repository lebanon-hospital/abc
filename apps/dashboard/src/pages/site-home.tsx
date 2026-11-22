import { Link } from 'react-router-dom'
import { Images } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { emptyL, siteUrl, useSiteSection, type HighlightItem } from '@/lib/site-settings'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BilingualField, EditorSection, EditorShell, IconSelect, ListEditor, SiteImageInput } from '@/components/site-editor/editor'
import { IMAGE_SPECS } from '@/lib/image-specs'

/** Homepage sections below the hero slider. */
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
        { id: 'hero', label: t('siteHome.hero') },
        { id: 'about', label: t('siteHome.about'), hidden: d ? !d.about.visible : false },
        { id: 'departments', label: t('siteHome.departments'), hidden: d ? !d.departments.visible : false },
        { id: 'doctors', label: t('siteHome.doctors'), hidden: d ? !d.doctors.visible : false },
      ]}
      state={s}
    >
      {d && (
        <>
          <EditorSection id="hero" title={t('siteHome.hero')} description={t('siteHome.heroHint')}>
            <Link to="/hero-slides" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
              <Images className="h-4 w-4" />
              {t('siteHome.manageSlides')}
            </Link>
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
