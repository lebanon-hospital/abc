import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { siteUrl, useSiteSection } from '@/lib/site-settings'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BilingualField, EditorSection, EditorShell } from '@/components/site-editor/editor'

/** Texts and map location of the public Contact page. Phone numbers & address live in General Settings. */
export function SiteContactPage() {
  const { t, locale } = useI18n()
  const s = useSiteSection('contact')
  const d = s.draft

  return (
    <EditorShell
      title={t('siteContact.title')}
      subtitle={t('siteContact.subtitle')}
      viewUrl={siteUrl('/contact', locale)}
      sections={[
        { id: 'masthead', label: t('siteContact.masthead') },
        { id: 'quick', label: t('siteContact.quickLinks') },
        { id: 'help', label: t('siteContact.help') },
        { id: 'location', label: t('siteContact.location'), hidden: d ? !d.location.visible : false },
        { id: 'faq', label: t('siteContact.faq') },
      ]}
      state={s}
    >
      {d && (
        <>
          <p className="rounded-md border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            {t('siteContact.numbersNote')}{' '}
            <Link to="/settings" className="font-semibold text-primary hover:underline">{t('nav.siteGeneral')}</Link>
          </p>

          <EditorSection id="masthead" title={t('siteContact.masthead')} description={t('siteContact.mastheadHint')}>
            <BilingualField label={t('siteEditor.eyebrow')} hint={t('siteEditor.eyebrowHint')} value={d.masthead.eyebrow} onChange={(eyebrow) => s.patchIn('masthead', { eyebrow })} />
            <BilingualField label={t('siteEditor.heading')} value={d.masthead.title} onChange={(title) => s.patchIn('masthead', { title })} />
            <BilingualField label={t('siteContact.titleAccent')} hint={t('siteContact.titleAccentHint')} value={d.masthead.titleAccent} onChange={(titleAccent) => s.patchIn('masthead', { titleAccent })} />
            <BilingualField label={t('siteEditor.body')} multiline rows={3} value={d.masthead.lead} onChange={(lead) => s.patchIn('masthead', { lead })} />
          </EditorSection>

          <EditorSection id="quick" title={t('siteContact.quickLinks')} description={t('siteContact.quickLinksHint')}>
            <BilingualField label={t('siteContact.callLabel')} value={d.quickLinks.call} onChange={(call) => s.patchIn('quickLinks', { call })} />
            <BilingualField label={t('siteContact.whatsappLabel')} value={d.quickLinks.whatsapp} onChange={(whatsapp) => s.patchIn('quickLinks', { whatsapp })} />
            <BilingualField label={t('siteContact.visitLabel')} value={d.quickLinks.visit} onChange={(visit) => s.patchIn('quickLinks', { visit })} />
            <BilingualField label={t('siteContact.visitValue')} value={d.quickLinks.visitValue} onChange={(visitValue) => s.patchIn('quickLinks', { visitValue })} />
          </EditorSection>

          <EditorSection id="help" title={t('siteContact.help')} description={t('siteContact.helpHint')}>
            <BilingualField label={t('siteEditor.eyebrow')} value={d.help.eyebrow} onChange={(eyebrow) => s.patchIn('help', { eyebrow })} />
            <BilingualField label={t('siteEditor.heading')} value={d.help.title} onChange={(title) => s.patchIn('help', { title })} />
            <BilingualField label={t('siteEditor.body')} multiline rows={2} value={d.help.body} onChange={(body) => s.patchIn('help', { body })} />
            <BilingualField label={t('siteContact.urgent')} multiline rows={2} value={d.help.urgent} onChange={(urgent) => s.patchIn('help', { urgent })} />
          </EditorSection>

          <EditorSection
            id="location" title={t('siteContact.location')} description={t('siteContact.locationHint')}
            visible={d.location.visible} onVisibleChange={(visible) => s.patchIn('location', { visible })}
          >
            <BilingualField label={t('siteEditor.eyebrow')} value={d.location.eyebrow} onChange={(eyebrow) => s.patchIn('location', { eyebrow })} />
            <BilingualField label={t('siteEditor.heading')} value={d.location.title} onChange={(title) => s.patchIn('location', { title })} />
            <BilingualField label={t('siteContact.directions')} value={d.location.directions} onChange={(directions) => s.patchIn('location', { directions })} />
            <BilingualField label={t('siteContact.caption')} value={d.location.caption} onChange={(caption) => s.patchIn('location', { caption })} />
            <div className="space-y-1.5">
              <Label htmlFor="map-url">{t('siteContact.mapUrl')}</Label>
              <Input id="map-url" dir="ltr" type="url" placeholder="https://maps.app.goo.gl/…" value={d.location.mapUrl}
                onChange={(e) => s.patchIn('location', { mapUrl: e.target.value })} />
              <p className="text-xs text-muted-foreground">{t('siteContact.mapUrlHint')}</p>
              {d.location.mapUrl && (
                <a className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline" target="_blank" rel="noreferrer" href={d.location.mapUrl}>
                  <MapPin className="h-3.5 w-3.5" />{t('siteContact.checkMap')}
                </a>
              )}
            </div>
          </EditorSection>

          <EditorSection id="faq" title={t('siteContact.faq')} description={t('siteContact.faqHint')}>
            <BilingualField label={t('siteEditor.eyebrow')} value={d.faq.eyebrow} onChange={(eyebrow) => s.patchIn('faq', { eyebrow })} />
            <BilingualField label={t('siteEditor.body')} value={d.faq.body} onChange={(body) => s.patchIn('faq', { body })} />
            <BilingualField label={t('siteContact.faqCta')} value={d.faq.cta} onChange={(cta) => s.patchIn('faq', { cta })} />
            <BilingualField label={t('siteContact.emptyTitle')} value={d.faq.emptyTitle} onChange={(emptyTitle) => s.patchIn('faq', { emptyTitle })} />
            <BilingualField label={t('siteContact.emptyBody')} value={d.faq.emptyBody} onChange={(emptyBody) => s.patchIn('faq', { emptyBody })} />
            <BilingualField label={t('siteContact.emptyCta')} value={d.faq.emptyCta} onChange={(emptyCta) => s.patchIn('faq', { emptyCta })} />
          </EditorSection>
        </>
      )}
    </EditorShell>
  )
}
