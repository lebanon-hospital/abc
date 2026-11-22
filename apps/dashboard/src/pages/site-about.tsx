import { useI18n } from '@/lib/i18n'
import { emptyL, siteUrl, useSiteSection, type FacilityItem, type MilestoneItem } from '@/lib/site-settings'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BilingualField, EditorSection, EditorShell, IconSelect, ListEditor, SiteImageInput } from '@/components/site-editor/editor'
import { IMAGE_SPECS } from '@/lib/image-specs'

/** The public "About us" page, section by section. */
export function SiteAboutPage() {
  const { t, locale } = useI18n()
  const s = useSiteSection('about')
  const d = s.draft
  const pick = (v: { ar: string; en: string }) => (locale === 'ar' ? v.ar || v.en : v.en || v.ar)

  return (
    <EditorShell
      title={t('siteAbout.title')}
      subtitle={t('siteAbout.subtitle')}
      viewUrl={siteUrl('/about', locale)}
      sections={[
        { id: 'hero', label: t('siteAbout.hero') },
        { id: 'story', label: t('siteAbout.story') },
        { id: 'accreditation', label: t('siteAbout.accreditation'), hidden: d ? !d.accreditation.visible : false },
        { id: 'milestones', label: t('siteAbout.milestones'), hidden: d ? !d.milestones.visible : false },
        { id: 'facilities', label: t('siteAbout.facilities'), hidden: d ? !d.facilities.visible : false },
        { id: 'cta', label: t('siteAbout.cta'), hidden: d ? !d.cta.visible : false },
      ]}
      state={s}
    >
      {d && (
        <>
          <EditorSection id="hero" title={t('siteAbout.hero')} description={t('siteAbout.heroHint')}>
            <BilingualField label={t('siteEditor.heading')} value={d.hero.title} onChange={(title) => s.patchIn('hero', { title })} />
            <BilingualField label={t('siteEditor.body')} multiline rows={2} value={d.hero.description} onChange={(description) => s.patchIn('hero', { description })} />
          </EditorSection>

          <EditorSection id="story" title={t('siteAbout.story')}>
            <BilingualField label={t('siteEditor.eyebrow')} hint={t('siteEditor.eyebrowHint')} value={d.story.eyebrow} onChange={(eyebrow) => s.patchIn('story', { eyebrow })} />
            <BilingualField label={t('siteEditor.heading')} value={d.story.title} onChange={(title) => s.patchIn('story', { title })} />
            <BilingualField label={t('siteEditor.body')} hint={t('siteEditor.paragraphsHint')} multiline rows={8} value={d.story.body} onChange={(body) => s.patchIn('story', { body })} />
            <div className="max-w-md space-y-1.5">
              <Label>{t('siteEditor.image')}</Label>
              <SiteImageInput spec={IMAGE_SPECS.aboutStory} value={d.story.image} onChange={(image) => s.patchIn('story', { image })} />
            </div>
          </EditorSection>

          <EditorSection
            id="accreditation" title={t('siteAbout.accreditation')}
            visible={d.accreditation.visible} onVisibleChange={(visible) => s.patchIn('accreditation', { visible })}
          >
            <BilingualField label={t('siteEditor.heading')} value={d.accreditation.title} onChange={(title) => s.patchIn('accreditation', { title })} />
            <BilingualField label={t('siteEditor.body')} multiline rows={4} value={d.accreditation.body} onChange={(body) => s.patchIn('accreditation', { body })} />
          </EditorSection>

          <EditorSection
            id="milestones" title={t('siteAbout.milestones')} description={t('siteAbout.milestonesHint')}
            visible={d.milestones.visible} onVisibleChange={(visible) => s.patchIn('milestones', { visible })}
          >
            <BilingualField label={t('siteEditor.eyebrow')} value={d.milestones.eyebrow} onChange={(eyebrow) => s.patchIn('milestones', { eyebrow })} />
            <BilingualField label={t('siteEditor.heading')} value={d.milestones.title} onChange={(title) => s.patchIn('milestones', { title })} />
            <ListEditor<MilestoneItem>
              items={d.milestones.items}
              onChange={(items) => s.patchIn('milestones', { items })}
              create={() => ({ year: String(new Date().getFullYear()), image: '', title: emptyL(), body: emptyL() })}
              itemLabel={(m) => [m.year, pick(m.title)].filter(Boolean).join(' — ')}
              addLabel={t('siteAbout.addMilestone')}
              max={30}
              render={(m, update) => (
                <div className="grid gap-4 md:grid-cols-[14rem_minmax(0,1fr)]">
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label>{t('siteAbout.year')}</Label>
                      <Input dir="ltr" maxLength={10} value={m.year} onChange={(e) => update({ year: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('siteEditor.image')}</Label>
                      <SiteImageInput spec={IMAGE_SPECS.milestone} value={m.image} onChange={(image) => update({ image })} />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <BilingualField label={t('siteEditor.heading')} value={m.title} onChange={(title) => update({ title })} />
                    <BilingualField label={t('siteEditor.body')} multiline rows={4} value={m.body} onChange={(body) => update({ body })} />
                  </div>
                </div>
              )}
            />
          </EditorSection>

          <EditorSection
            id="facilities" title={t('siteAbout.facilities')}
            visible={d.facilities.visible} onVisibleChange={(visible) => s.patchIn('facilities', { visible })}
          >
            <BilingualField label={t('siteEditor.eyebrow')} value={d.facilities.eyebrow} onChange={(eyebrow) => s.patchIn('facilities', { eyebrow })} />
            <BilingualField label={t('siteEditor.heading')} value={d.facilities.title} onChange={(title) => s.patchIn('facilities', { title })} />
            <ListEditor<FacilityItem>
              compact
              items={d.facilities.items}
              onChange={(items) => s.patchIn('facilities', { items })}
              create={() => ({ icon: 'stethoscope', text: emptyL() })}
              itemLabel={(f) => pick(f.text)}
              addLabel={t('siteAbout.addFacility')}
              max={24}
              render={(f, update) => (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                  <IconSelect value={f.icon} onChange={(icon) => update({ icon })} />
                  <div className="flex-1">
                    <BilingualField label="" value={f.text} onChange={(text) => update({ text })} />
                  </div>
                </div>
              )}
            />
          </EditorSection>

          <EditorSection
            id="cta" title={t('siteAbout.cta')} description={t('siteAbout.ctaHint')}
            visible={d.cta.visible} onVisibleChange={(visible) => s.patchIn('cta', { visible })}
          >
            <BilingualField label={t('siteEditor.heading')} value={d.cta.title} onChange={(title) => s.patchIn('cta', { title })} />
            <BilingualField label={t('siteEditor.body')} multiline rows={2} value={d.cta.body} onChange={(body) => s.patchIn('cta', { body })} />
          </EditorSection>
        </>
      )}
    </EditorShell>
  )
}
