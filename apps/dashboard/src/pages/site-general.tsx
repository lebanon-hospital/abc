import { useI18n } from '@/lib/i18n'
import { siteUrl, useSiteSection } from '@/lib/site-settings'
import { BilingualField, EditorSection, EditorShell, SiteImageInput, TextField } from '@/components/site-editor/editor'
import { IMAGE_SPECS } from '@/lib/image-specs'
import { Label } from '@/components/ui/label'

/** Site-wide identity, contact details, social links and SEO defaults. */
export function SiteGeneralPage() {
  const { t, locale } = useI18n()
  const s = useSiteSection('general')
  const d = s.draft

  return (
    <EditorShell
      title={t('siteGeneral.title')}
      subtitle={t('siteGeneral.subtitle')}
      viewUrl={siteUrl('/contact', locale)}
      sections={[
        { id: 'identity', label: t('siteGeneral.identity') },
        { id: 'branding', label: t('siteGeneral.branding') },
        { id: 'contact', label: t('siteGeneral.contact') },
        { id: 'social', label: t('siteGeneral.social') },
        { id: 'seo', label: t('siteGeneral.seo') },
        { id: 'blog-promo', label: t('siteGeneral.blogPromo') },
      ]}
      state={s}
    >
      {d && (
        <>
          <EditorSection id="identity" title={t('siteGeneral.identity')} description={t('siteGeneral.identityHint')}>
            <BilingualField label={t('siteGeneral.name')} value={d.name} onChange={(name) => s.patch({ name })} />
          </EditorSection>

          <EditorSection id="branding" title={t('siteGeneral.branding')} description={t('siteGeneral.brandingHint')}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t('siteGeneral.logo')}</Label>
                <SiteImageInput spec={IMAGE_SPECS.logo} value={d.branding.logo} onChange={(logo) => s.patchIn('branding', { logo })} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('siteGeneral.favicon')}</Label>
                <SiteImageInput spec={IMAGE_SPECS.favicon} value={d.branding.favicon} onChange={(favicon) => s.patchIn('branding', { favicon })} />
              </div>
            </div>
          </EditorSection>

          <EditorSection id="contact" title={t('siteGeneral.contact')} description={t('siteGeneral.contactHint')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label={t('siteGeneral.hotline')} hint={t('siteGeneral.hotlineHint')} value={d.hotline} onChange={(hotline) => s.patch({ hotline })} type="tel" />
              <TextField label={t('siteGeneral.emergency')} hint={t('siteGeneral.emergencyHint')} value={d.emergency} onChange={(emergency) => s.patch({ emergency })} type="tel" />
              <TextField label={t('siteGeneral.phone')} value={d.phone} onChange={(phone) => s.patch({ phone })} type="tel" placeholder="+20…" />
              <TextField label={t('siteGeneral.whatsapp')} hint={t('siteGeneral.whatsappHint')} value={d.whatsapp} onChange={(whatsapp) => s.patch({ whatsapp })} type="tel" placeholder="+20…" />
              <TextField label={t('siteGeneral.email')} value={d.email} onChange={(email) => s.patch({ email })} type="email" />
            </div>
            <BilingualField label={t('siteGeneral.address')} value={d.address} onChange={(address) => s.patch({ address })} />
          </EditorSection>

          <EditorSection id="social" title={t('siteGeneral.social')} description={t('siteGeneral.socialHint')}>
            <div className="grid gap-4 sm:grid-cols-2">
              {(['facebook', 'instagram', 'linkedin', 'youtube'] as const).map((net) => (
                <TextField
                  key={net}
                  label={net[0].toUpperCase() + net.slice(1)}
                  type="url"
                  placeholder="https://"
                  value={d.social[net]}
                  onChange={(v) => s.patchIn('social', { [net]: v })}
                />
              ))}
            </div>
          </EditorSection>

          <EditorSection id="seo" title={t('siteGeneral.seo')} description={t('siteGeneral.seoHint')}>
            <BilingualField
              label={t('siteGeneral.seoDescription')}
              hint={t('siteGeneral.seoDescriptionHint')}
              multiline rows={2}
              value={d.seo.description}
              onChange={(description) => s.patchIn('seo', { description })}
            />
          </EditorSection>

          <EditorSection id="blog-promo" title={t('siteGeneral.blogPromo')} description={t('siteGeneral.blogPromoHint')}>
            <div className="max-w-md space-y-1.5">
              <Label>{t('siteEditor.image')}</Label>
              <SiteImageInput spec={IMAGE_SPECS.blogPromo} value={d.blogPromo.image} onChange={(image) => s.patchIn('blogPromo', { image })} />
            </div>
            <BilingualField label={t('siteEditor.eyebrow')} value={d.blogPromo.eyebrow} onChange={(eyebrow) => s.patchIn('blogPromo', { eyebrow })} />
            <BilingualField label={t('siteEditor.heading')} value={d.blogPromo.title} onChange={(title) => s.patchIn('blogPromo', { title })} />
          </EditorSection>
        </>
      )}
    </EditorShell>
  )
}
