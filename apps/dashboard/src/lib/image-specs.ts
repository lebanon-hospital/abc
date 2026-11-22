/**
 * How each image slot is displayed on the public website, so editors upload
 * the right size. Ratios come from the website CSS (apps/website/app/globals.css);
 * update both together when a layout changes.
 *
 * Uploads are converted to WebP and capped at 1920px on the longest side.
 */
export type ImageSpec = {
  width: number
  height: number
  /** e.g. "16:9" */
  ratio: string
  /** cover = cropped to fill the frame; contain = shown whole (logos) */
  fit: 'cover' | 'contain'
  note: { ar: string; en: string }
}

const spec = (width: number, height: number, ratio: string, note: ImageSpec['note'], fit: ImageSpec['fit'] = 'cover'): ImageSpec =>
  ({ width, height, ratio, fit, note })

export const IMAGE_SPECS = {
  heroDesktop: spec(1920, 1080, '16:9', {
    ar: 'صورة عرضية لشاشات الكمبيوتر — خلي العنصر المهم في المنتصف لأن نموذج الحجز بيغطي جزء من الجنب.',
    en: 'Landscape, for desktop screens — keep the subject centered; the booking form covers part of one side.',
  }),
  heroMobile: spec(1080, 1920, '9:16', {
    ar: 'صورة طولية للموبايل — لو مفيش، بتتقص صورة الكمبيوتر من المنتصف.',
    en: 'Portrait, for phones — if empty, the desktop image is cropped from the center.',
  }),
  doctorPhoto: spec(800, 800, '1:1', {
    ar: 'صورة مربعة بخلفية فاتحة — الوجه في الثلث العلوي لأن الصورة بتتقص من تحت على الشاشات الصغيرة.',
    en: 'Square, light background — face in the upper third; small screens crop from the bottom.',
  }),
  department: spec(1600, 840, '1.9:1', {
    ar: 'صورة عرضية أعلى صفحة القسم. لو مفيش صورة بتظهر أيقونة القسم بدلها.',
    en: 'Wide banner at the top of the department page. Without one, the department icon is shown.',
  }),
  postCover: spec(1600, 1000, '16:10', {
    ar: 'غلاف المقال في القوائم وأعلى المقال — تجنب الكتابة على الصورة لأنها بتتقص على الأطراف.',
    en: 'Article cover in lists and on the article — avoid text in the image; edges can be cropped.',
  }),
  partnerLogo: spec(400, 200, '2:1', {
    ar: 'شعار بخلفية شفافة (PNG أو WebP) — بيظهر كامل بدون قص بارتفاع حتى 80 بكسل.',
    en: 'Logo on a transparent background (PNG or WebP) — shown whole, up to 80px tall.',
  }, 'contain'),
  homeAbout: spec(1200, 1040, '1.15:1', {
    ar: 'بجانب نبذة المستشفى في الصفحة الرئيسية — على الموبايل بتبقى أعرض (3:2)، فخلي العنصر المهم في المنتصف.',
    en: 'Beside the About strip on the home page — becomes wider (3:2) on phones, so keep the subject centered.',
  }),
  aboutStory: spec(1200, 1040, '1.15:1', {
    ar: 'بجانب "قصتنا" في صفحة من نحن — على الموبايل بتبقى أعرض (3:2).',
    en: 'Beside "Our story" on the About page — becomes wider (3:2) on phones.',
  }),
  milestone: spec(1200, 700, '1.7:1', {
    ar: 'صورة المحطة في الخط الزمني — بتتقص من المنتصف.',
    en: 'Timeline milestone photo — cropped from the center.',
  }),
  blogPromo: spec(900, 600, '3:2', {
    ar: 'الصورة الجانبية في صفحات المقالات والأخبار فوق زر الحجز.',
    en: 'Sidebar picture on the blog and news pages, above the booking button.',
  }),
  logo: spec(480, 480, 'any', {
    ar: 'شعار بخلفية شفافة (PNG أو WebP)، ارتفاع 160 بكسل على الأقل — بيظهر بارتفاع 40–56 بكسل في الهيدر والفوتر.',
    en: 'Logo on a transparent background (PNG or WebP), at least 160px tall — shown 40–56px tall in the header and footer.',
  }, 'contain'),
  favicon: spec(512, 512, '1:1', {
    ar: 'أيقونة تبويب المتصفح — مربعة 512×512 بكسل وبسيطة لأنها بتظهر صغيرة جدًا.',
    en: 'Browser-tab icon — square 512×512px and simple, it is shown very small.',
  }, 'contain'),
} satisfies Record<string, ImageSpec>

export type ImageSpecKey = keyof typeof IMAGE_SPECS

/** Numeric ratio of a spec, or null for "any". */
export function specRatio(s: ImageSpec): number | null {
  return s.ratio === 'any' ? null : s.width / s.height
}
