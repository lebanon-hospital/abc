import { z } from '@hono/zod-openapi'

/**
 * Editable site content. Each top-level key is one row in `site_settings`.
 * The defaults reproduce what the website hardcoded before this module
 * existed, so a fresh database renders the site unchanged.
 *
 * Mirrors (keep in sync when adding fields):
 *   - apps/website/app/lib/site-settings.ts   (types + fetch)
 *   - apps/dashboard/src/lib/site-settings.ts (types for the editors)
 */

/** Bilingual text. Both sides may be blank; the website shows what it has. */
const text = (max = 500) => z.object({ ar: z.string().trim().max(max), en: z.string().trim().max(max) })

/** Absolute http(s) URL or a site-relative path like `/about/opening.jpg`; '' = none. */
const imageUrl = z.string().trim().max(2000)
  .refine((v) => v === '' || v.startsWith('/') || /^https?:\/\//.test(v), 'Must be a URL or a path starting with /')

const linkUrl = z.string().trim().max(500)
  .refine((v) => v === '' || /^https?:\/\//.test(v), 'Must start with http:// or https://')

/** Phone-ish: digits, spaces, +, -, parentheses. */
const phone = z.string().trim().max(30).regex(/^[0-9+\-() ]*$/, 'Only digits, spaces and + - ( )')

/** Icons the website knows how to render (lucide names). */
export const ICONS = ['award', 'heart-pulse', 'users', 'stethoscope', 'microscope', 'shield-check', 'syringe', 'building-2'] as const
const icon = z.enum(ICONS)

const sectionHeading = { eyebrow: text(80), title: text(200) }

export const HOME_SECTIONS = ['about', 'departments', 'doctors', 'posts', 'faq'] as const

/** Internal path ("/about", "/departments") — the website adds the locale — or a full external URL. */
const navHref = z.string().trim().min(1).max(500)
  .refine((v) => (v.startsWith('/') && !v.startsWith('//')) || /^https?:\/\//.test(v), 'Must start with / (site page) or https:// (external link)')
const navLink = z.object({ label: text(60), href: navHref })

export const navigationSchema = z.object({
  header: z.array(navLink).min(1).max(10),
  footer: z.object({ about: text(300), links: z.array(navLink).max(20) }),
})

export const generalSchema = z.object({
  name: text(120),
  hotline: phone,
  emergency: phone,
  phone,
  whatsapp: phone,
  email: z.string().trim().max(200).email().or(z.literal('')),
  address: text(300),
  social: z.object({ facebook: linkUrl, instagram: linkUrl, linkedin: linkUrl, youtube: linkUrl }),
  seo: z.object({ description: text(300) }),
  // added later: defaults keep previously saved rows valid
  branding: z.object({ logo: imageUrl, favicon: imageUrl }).default({ logo: '/abc-logo.webp', favicon: '/favicon.svg' }),
  blogPromo: z.object({ image: imageUrl, eyebrow: text(80), title: text(120) }).default({
    image: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=700&q=80&auto=format&fit=crop',
    eyebrow: { ar: 'فريقنا جاهز لمساعدتك', en: 'OUR TEAM IS HERE FOR YOU' },
    title: { ar: 'احجز موعدك بسهولة', en: 'Book your visit with ease' },
  }),
})

/** Hero text (the background images live in hero_slides). Form field labels stay in the website code. */
const heroSchema = z.object({
  eyebrow: text(80),
  title: text(120),
  /** Second, gold line of the heading. */
  titleAccent: text(120),
  description: text(400),
  cta: text(60),
  booking: z.object({ title: text(80), intro: text(200), submit: text(60), note: text(200) }),
  tagline: text(80),
  location: text(80),
})
const heroDefaults: z.infer<typeof heroSchema> = {
  eyebrow: { ar: 'مستشفى ABC · المهندسين', en: 'ABC HOSPITAL · MOHANDESEEN' },
  title: { ar: 'صحتك أولاً.', en: 'Your health.' },
  titleAccent: { ar: 'ورعايتك اهتمامنا.', en: 'Our personal commitment.' },
  description: {
    ar: 'رعاية تبدأ بالاستماع إليك. اختر التخصص المناسب، ودعنا نساعدك في الخطوة التالية للاطمئنان على صحتك.',
    en: 'Care that starts with listening. Find the right specialty, and let us help you take the next step toward feeling better.',
  },
  cta: { ar: 'احجز موعد', en: 'Book an appointment' },
  booking: {
    title: { ar: 'احجز بسهولة', en: 'Book with ease.' },
    intro: { ar: 'اترك بياناتك وسنتواصل معك لتأكيد الموعد.', en: 'Leave your details. We’ll call to confirm your appointment.' },
    submit: { ar: 'احجز بسهولة', en: 'Book with ease' },
    note: { ar: 'الموعد يتم تأكيده باتصال من فريقنا.', en: 'Your appointment is confirmed by a call from our team.' },
  },
  tagline: { ar: 'رعاية أقرب إليك', en: 'CARE, CLOSER TO YOU' },
  location: { ar: 'المهندسين، الجيزة', en: 'MOHANDESEEN, GIZA' },
}

export const homeSchema = z.object({
  // added later: the default keeps previously saved rows valid
  hero: heroSchema.default(heroDefaults),
  about: z.object({
    visible: z.boolean(),
    ...sectionHeading,
    body: text(2000),
    marks: z.array(z.object({ icon, label: text(120) })).max(6),
    image: imageUrl,
    badge: text(80),
  }),
  departments: z.object({ visible: z.boolean(), ...sectionHeading, count: z.number().int().min(1).max(20) }),
  doctors: z.object({ visible: z.boolean(), ...sectionHeading, count: z.number().int().min(1).max(20) }),
  // added later: defaults keep previously saved rows valid
  posts: z.object({ visible: z.boolean() }).default({ visible: true }),
  faq: z.object({ visible: z.boolean() }).default({ visible: true }),
  /** Order of the sections below the hero slider. */
  order: z.array(z.enum(HOME_SECTIONS)).max(HOME_SECTIONS.length).default([...HOME_SECTIONS]),
})

export const aboutSchema = z.object({
  hero: z.object({ title: text(200), description: text(500) }),
  story: z.object({
    ...sectionHeading,
    /** Paragraphs separated by a blank line. */
    body: text(5000),
    image: imageUrl,
  }),
  accreditation: z.object({ visible: z.boolean(), title: text(200), body: text(2000) }),
  milestones: z.object({
    visible: z.boolean(),
    ...sectionHeading,
    items: z.array(z.object({ year: z.string().trim().max(10), image: imageUrl, title: text(200), body: text(2000) })).max(30),
  }),
  facilities: z.object({
    visible: z.boolean(),
    ...sectionHeading,
    items: z.array(z.object({ icon, text: text(300) })).max(24),
  }),
  cta: z.object({ visible: z.boolean(), title: text(200), body: text(500) }),
})

export const contactSchema = z.object({
  masthead: z.object({ eyebrow: text(80), title: text(120), titleAccent: text(120), lead: text(500) }),
  quickLinks: z.object({ call: text(60), whatsapp: text(60), visit: text(60), visitValue: text(80) }),
  help: z.object({ ...sectionHeading, body: text(500), urgent: text(300) }),
  location: z.object({
    visible: z.boolean(),
    ...sectionHeading,
    directions: text(60),
    caption: text(120),
    /** Google Maps link pasted in the dashboard; also used for "Get directions". */
    mapUrl: z.string().trim().url().max(2000),
    /** Derived on save from mapUrl ("lat,lng" or place name) — what the embedded map shows. */
    mapQuery: z.string().trim().max(300).default(''),
  }),
  faq: z.object({ eyebrow: text(80), body: text(300), cta: text(60), emptyTitle: text(120), emptyBody: text(300), emptyCta: text(60) }),
})

export const settingSchemas = { general: generalSchema, home: homeSchema, about: aboutSchema, contact: contactSchema, navigation: navigationSchema } as const
export type SettingKey = keyof typeof settingSchemas
export const SETTING_KEYS = Object.keys(settingSchemas) as SettingKey[]
export type SiteSettingsValue = { [K in SettingKey]: z.infer<(typeof settingSchemas)[K]> }

export const defaults: SiteSettingsValue = {
  general: {
    name: { ar: 'مستشفى ABC', en: 'ABC Hospital' },
    hotline: '2322',
    emergency: '2322',
    phone: '+201274666618',
    whatsapp: '+201149364443',
    email: 'info@abchospitaleg.com',
    address: { ar: '15 شارع عمرو، من شارع سوريا، المهندسين', en: '15 Amr St, from Syria St, Mohandeseen' },
    social: {
      facebook: 'https://www.facebook.com/ABChospitaleg/',
      instagram: 'https://www.instagram.com/abchospitaleg',
      linkedin: 'https://eg.linkedin.com/company/abchospital',
      youtube: 'https://www.youtube.com/@abchospitaleg',
    },
    seo: {
      description: {
        ar: 'مستشفى ABC — رعاية طبية متكاملة بأحدث التقنيات وأفضل الأطباء.',
        en: 'ABC Hospital — comprehensive medical care with the latest technology and top doctors.',
      },
    },
    branding: { logo: '/abc-logo.webp', favicon: '/favicon.svg' },
    blogPromo: {
      image: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=700&q=80&auto=format&fit=crop',
      eyebrow: { ar: 'فريقنا جاهز لمساعدتك', en: 'OUR TEAM IS HERE FOR YOU' },
      title: { ar: 'احجز موعدك بسهولة', en: 'Book your visit with ease' },
    },
  },
  home: {
    hero: heroDefaults,
    about: {
      visible: true,
      eyebrow: { ar: 'من نحن', en: 'ABOUT ABC HOSPITAL' },
      title: {
        ar: 'أول مستشفى مستقل معتمد دوليًا في الجراحات العامة وجراحات السمنة والتجميل في مصر والشرق الأوسط وأفريقيا',
        en: 'The first stand-alone internationally accredited hospital specialized in general, bariatric and plastic surgery in Egypt, the Middle East and Africa',
      },
      body: {
        ar: 'منذ ٢٠١٩ ونحن نقدم رعاية جراحية بمعايير عالمية، بفريق من الاستشاريين وأحدث المعامل وغرف العمليات — مع إدارة تمريض ورعاية منزلية عبر برنامج B-Home.',
        en: 'Since 2019 we have delivered surgical care to international standards, with a team of consultants, modern labs and operating theaters — plus home nursing care through B-Home.',
      },
      marks: [
        { icon: 'award', label: { ar: 'اعتماد أمريكي SRC', en: 'SRC accreditation' } },
        { icon: 'heart-pulse', label: { ar: 'معمل قسطرة حديث', en: 'Modern cath lab' } },
        { icon: 'users', label: { ar: 'استشاريون بخبرات عالمية', en: 'Internationally experienced consultants' } },
      ],
      image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1000&q=80&auto=format&fit=crop',
      badge: { ar: 'المهندسين — الجيزة', en: 'MOHANDESEEN — GIZA' },
    },
    departments: {
      visible: true,
      eyebrow: { ar: 'تخصصاتنا', en: 'OUR SPECIALTIES' },
      title: { ar: 'الأقسام الطبية', en: 'Medical departments' },
      count: 10,
    },
    doctors: {
      visible: true,
      eyebrow: { ar: 'فريقنا الطبي', en: 'OUR MEDICAL TEAM' },
      title: { ar: 'نخبة من الأطباء', en: 'Leading doctors' },
      count: 3,
    },
    posts: { visible: true },
    faq: { visible: true },
    order: [...HOME_SECTIONS],
  },
  navigation: {
    header: [
      { label: { ar: 'الرئيسية', en: 'Home' }, href: '/' },
      { label: { ar: 'الأقسام الطبية', en: 'Medical Departments' }, href: '/departments' },
      { label: { ar: 'أقسام المستشفى', en: 'Hospital Units' }, href: '/hospital-units' },
      { label: { ar: 'الأطباء', en: 'Doctors' }, href: '/doctors' },
      { label: { ar: 'من نحن', en: 'About' }, href: '/about' },
      { label: { ar: 'المدونة', en: 'Blog' }, href: '/blog' },
      { label: { ar: 'الأخبار', en: 'News' }, href: '/news' },
      { label: { ar: 'تواصل معنا', en: 'Contact' }, href: '/contact' },
    ],
    footer: {
      about: { ar: 'مستشفى ABC — رعاية طبية متكاملة بأحدث التقنيات وأفضل الأطباء.', en: 'ABC Hospital — comprehensive medical care with the latest technology and top doctors.' },
      links: [
        { label: { ar: 'الرئيسية', en: 'Home' }, href: '/' },
        { label: { ar: 'الأقسام الطبية', en: 'Medical Departments' }, href: '/departments' },
        { label: { ar: 'أقسام المستشفى', en: 'Hospital Units' }, href: '/hospital-units' },
        { label: { ar: 'الأطباء', en: 'Doctors' }, href: '/doctors' },
        { label: { ar: 'التعاقدات', en: 'Insurance & Agreements' }, href: '/insurance' },
        { label: { ar: 'تواصل معنا', en: 'Contact' }, href: '/contact' },
        { label: { ar: 'B-Home — الرعاية المنزلية', en: 'B-Home' }, href: '/b-home' },
        { label: { ar: 'B-Lite — الغذاء الصحي', en: 'B-Lite' }, href: '/b-lite' },
        { label: { ar: 'الشروط والأحكام', en: 'Terms and conditions' }, href: '/terms' },
        { label: { ar: 'سياسة الخصوصية', en: 'Privacy' }, href: '/privacy' },
        { label: { ar: 'سياسة المواعيد', en: 'Appointment policy' }, href: '/appointment-policy' },
      ],
    },
  },
  contact: {
    masthead: {
      eyebrow: { ar: 'نحن هنا من أجلك', en: 'LET’S TALK ABOUT YOUR CARE' },
      title: { ar: 'تواصل معنا.', en: 'A conversation.' },
      titleAccent: { ar: 'نحن هنا لنساعدك.', en: 'A little reassurance.' },
      lead: {
        ar: 'لديك سؤال أو تحتاج مساعدة في ترتيب زيارتك؟ اختر الطريقة الأنسب لك للتواصل مع فريق مستشفى ABC.',
        en: 'A question on your mind, or a visit to arrange? Choose the way that works for you to reach the ABC Hospital team.',
      },
    },
    quickLinks: {
      call: { ar: 'اتصل بنا', en: 'Give us a call' },
      whatsapp: { ar: 'تواصل عبر واتساب', en: 'Message our team' },
      visit: { ar: 'خطط لزيارتك', en: 'Find your way here' },
      visitValue: { ar: 'المهندسين، الجيزة', en: 'Mohandeseen, Giza' },
    },
    help: {
      eyebrow: { ar: 'لنبدأ بالتواصل', en: 'HERE TO HELP' },
      title: { ar: 'كل سؤال يستحق اهتمامنا.', en: 'Every question deserves our attention.' },
      body: { ar: 'استفسار عام، حجز موعد أو مشاركة رأيك — أخبرنا كيف يمكننا مساعدتك.', en: 'An inquiry, an appointment, or feedback about your experience. Tell us how we can help.' },
      urgent: { ar: 'للمساعدة العاجلة، يرجى الاتصال مباشرة بدلاً من انتظار الرد على الرسالة.', en: 'For urgent assistance, please call directly rather than wait for a message response.' },
    },
    location: {
      visible: true,
      eyebrow: { ar: 'نتطلع لاستقبالك', en: 'COME SAY HELLO' },
      title: { ar: 'رعاية قريبة منك.', en: 'Good care. Close to home.' },
      directions: { ar: 'احصل على الاتجاهات', en: 'Get directions' },
      caption: { ar: 'مستشفى ABC · المهندسين', en: 'ABC Hospital · Mohandeseen' },
      mapUrl: 'https://www.google.com/maps/search/?api=1&query=30.053688,31.20023',
      mapQuery: '30.053688,31.20023',
    },
    faq: {
      eyebrow: { ar: 'معلومات تساعدك', en: 'A FEW HELPFUL ANSWERS' },
      body: { ar: 'هل لديك سؤال آخر؟ يسعد فريقنا بمساعدتك.', en: 'Still have something on your mind? Our team is happy to help.' },
      cta: { ar: 'تحدث مع فريقنا', en: 'Speak with our team' },
      emptyTitle: { ar: 'سؤالك مهم لنا', en: 'Your question matters.' },
      emptyBody: { ar: 'تواصل معنا للاستفسار عن زيارتك أو الخدمات المتاحة.', en: 'Get in touch for help with your visit or the services available.' },
      emptyCta: { ar: 'أرسل لنا سؤالك', en: 'Send us your question' },
    },
  },
  about: {
    hero: {
      title: { ar: 'من نحن', en: 'About ABC Hospital' },
      description: {
        ar: 'أول مستشفى مستقل معتمد دوليًا في الجراحات العامة وجراحات السمنة والتجميل في مصر والشرق الأوسط وأفريقيا.',
        en: 'The first stand-alone internationally accredited hospital specialized in general, bariatric and plastic surgery in Egypt, the Middle East and Africa.',
      },
    },
    story: {
      eyebrow: { ar: 'قصتنا', en: 'OUR STORY' },
      title: { ar: 'بدأنا بفكرة واحدة: الجراحة بمعايير عالمية في مصر', en: 'We started with one idea: world-class surgery in Egypt' },
      body: {
        ar: 'بدأت رحلتنا في ٢٠١٩ بافتتاح تجريبي، وتوالت المحطات: اعتماد دولي كمركز تميز في جراحة السمنة، ثم الافتتاح الرسمي برئاسة رئيس الاتحاد الدولي لجراحة السمنة IFSO — لنكون أول مستشفى مستقل متخصص في الجراحات العامة وجراحات السمنة والتجميل في مصر والشرق الأوسط وأفريقيا.\n\nاليوم نخدم آلاف المرضى سنويًا عبر أقسام جراحية متخصصة ومعامل حديثة، ويمتد أثرنا خارج أسوار المستشفى عبر برنامج B-Home للرعاية المنزلية وبرنامج B-Lite للتغذية الصحية.',
        en: 'Our journey began in 2019 with a soft opening, followed in quick succession by international accreditation as a Bariatric Center of Excellence and a grand opening headed by the president of IFSO — making us the first stand-alone hospital specialized in general, bariatric and plastic surgery in Egypt, the Middle East and Africa.\n\nToday we serve thousands of patients a year through specialized surgical departments and modern labs, and our reach extends beyond the hospital walls through the B-Home home-care program and the B-Lite nutrition system.',
      },
      image: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=1000&q=80&auto=format&fit=crop',
    },
    accreditation: {
      visible: true,
      title: { ar: 'معتمدون دوليًا من SRC', en: 'Internationally accredited by SRC' },
      body: {
        ar: 'أول مستشفى في مصر وأفريقيا يحصل على اعتماد Surgical Review Corporation الأمريكي كمركز تميز في جراحة السمنة — وحصلنا عليه للمرة الثانية على التوالي في ٢٠٢٢، اعترافًا عالميًا بجودة برامجنا الجراحية ومعايير سلامة المرضى.',
        en: 'The first hospital in Egypt and Africa accredited by the American Surgical Review Corporation as a Bariatric Center of Excellence — renewed for the second consecutive time in 2022, global recognition of our surgical programs and patient-safety standards.',
      },
    },
    milestones: {
      visible: true,
      eyebrow: { ar: 'محطاتنا', en: 'MILESTONES' },
      title: { ar: 'رحلة مستمرة من التميز', en: 'A continuing journey' },
      items: [
        {
          year: '2019',
          image: '/about/soft-opening.jpg',
          title: { ar: 'الافتتاح التجريبي', en: 'Soft opening!' },
          body: {
            ar: 'بدأ العمل الكامل بالمستشفى هذا اليوم؛ عيادات الخارجية والعمليات وغرف الإقامة الداخلية بدأت في خدمة مرضانا، ومعنا فريق رائع من الاستشاريين والأطباء والممرضين. ترقبوا الافتتاح الرسمي الكبير هذا الصيف.',
            en: 'ABC Hospital is fully functional today; our outpatient clinics, operating theater and inpatient rooms started serving our patients, with a great team of consultants, doctors, and nurses. Stay tuned for our grand opening this summer.',
          },
        },
        {
          year: '2019',
          image: '/about/accredited.jpg',
          title: { ar: 'معتمدون دوليًا', en: 'Internationally accredited!' },
          body: {
            ar: 'أتم مستشفى ABC زيارة لجنة اعتماد SRC بجولة كاملة داخل المستشفى وتقييم شامل، ووافقت اللجنة على اعتماد مستشفى ABC كمركز تميز في جراحة السمنة، ليصبح أول مستشفى مستقل معتمد دوليًا في جراحات السمنة.',
            en: 'ABC Hospital completed the SRC accreditation site review with a full tour and rating; the committee approved ABC as a Bariatric Center of Excellence — the first internationally accredited stand-alone bariatric hospital.',
          },
        },
        {
          year: '2019',
          image: '/about/opening.jpg',
          title: { ar: 'الافتتاح الرسمي!', en: 'Grand opening!' },
          body: {
            ar: 'أقيم الافتتاح الرسمي الكبير برئاسة الدكتور كلفن هيجا رئيس الاتحاد الدولي لجراحة السمنة (IFSO)، والدكتور هيثم الفوال رئيس فرع الشرق الأوسط وأفريقيا، وبحضور صفوة الجراحين وأعز الأصدقاء، وقد شرف الافتتاح حضور شخصيات مصرية عريقة.',
            en: 'The grand opening was headed by Dr. Kelvin Higa, head of IFSO, and Dr. Hayssam El Fawal, head of the IFSO MENA chapter, with Egypt’s best surgeons and dearest friends — honored by the presence of Egypt’s most esteemed figures.',
          },
        },
        {
          year: '2022',
          image: '/about/src-renewal.jpg',
          title: { ar: 'الاعتماد الأمريكي SRC', en: 'The American Accreditation (SRC)' },
          body: {
            ar: 'حصل المستشفى على الاعتماد الأمريكي من SRC للمرة الثانية على التوالي — أول مستشفى في مصر وأفريقيا يحصل على اعتماد SRC، تقديرًا لالتزامنا بأعلى معايير الجودة والسلامة.',
            en: 'The hospital obtained the American SRC accreditation for the second time in a row — the first hospital in Egypt and Africa to be accredited by SRC, in recognition of our commitment to the highest quality and safety standards.',
          },
        },
      ],
    },
    facilities: {
      visible: true,
      eyebrow: { ar: 'مرافقنا', en: 'OUR FACILITIES' },
      title: { ar: 'بنية تحتية بمعايير عالمية', en: 'Infrastructure to international standards' },
      items: [
        { icon: 'microscope', text: { ar: 'معامل وغرف عمليات مجهزة بأحدث الأجهزة', en: 'Labs and operating theaters equipped with the latest systems' } },
        { icon: 'heart-pulse', text: { ar: 'معمل قسطرة القلب للتدخلات الحرجة', en: 'Cardiac catheterization lab for critical interventions' } },
        { icon: 'shield-check', text: { ar: 'وحدة عناية مركزة بإشراف ٢٤/٧', en: 'Intensive care unit supervised 24/7' } },
        { icon: 'syringe', text: { ar: 'أسطول تمريض منزلي (B-Home) في القاهرة والجيزة', en: 'B-Home nursing fleet across Cairo and Giza' } },
        { icon: 'building-2', text: { ar: 'موقع مركزي في المهندسين — الجيزة', en: 'Central location in Mohandeseen, Giza' } },
        { icon: 'users', text: { ar: 'فريق استشاري بخبرات دولية', en: 'Consultant team with international experience' } },
      ],
    },
    cta: {
      visible: true,
      title: { ar: 'جاهزون لرعايتك', en: 'Ready to care for you' },
      body: { ar: 'اطلب موعدك وسيتواصل معك فريقنا لتأكيد الزيارة.', en: 'Request an appointment and our team will call you to confirm your visit.' },
    },
  },
}

/** Stored value if it still matches the current schema, otherwise the default. */
export function resolveSetting<K extends SettingKey>(key: K, stored: unknown): SiteSettingsValue[K] {
  if (stored === undefined || stored === null) return defaults[key]
  const parsed = settingSchemas[key].safeParse(stored)
  return parsed.success ? (parsed.data as SiteSettingsValue[K]) : defaults[key]
}
