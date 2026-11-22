-- The Terms page moves from code into the CMS (editable under Static Pages). Keeps the previous text.
INSERT INTO "pages" ("slug", "title_ar", "title_en", "content_ar", "content_en", "is_published") VALUES (
  'terms',
  'الشروط والأحكام',
  'Terms and conditions',
  '<h2>طلبات حجز المواعيد</h2><p>إرسال طلب الموعد عبر الموقع لا يعني تأكيد الحجز. الموعد يتم تأكيده باتصال من فريقنا.</p><p>لمعرفة تفاصيل الحجز والتواصل مع المستشفى، راجع <a href="/ar/appointment-policy">سياسة المواعيد</a>. ولمعرفة كيفية التعامل مع بياناتك، راجع <a href="/ar/privacy">سياسة الخصوصية</a>.</p><p><a href="/ar/contact">تواصل معنا</a></p>',
  '<h2>Appointment requests</h2><p>Submitting an appointment request through the website does not confirm a booking. Our team will call to confirm your appointment.</p><p>For booking and hospital contact details, see the <a href="/en/appointment-policy">appointment policy</a>. For information about how your data is handled, see the <a href="/en/privacy">privacy policy</a>.</p><p><a href="/en/contact">Contact us</a></p>',
  true
) ON CONFLICT ("slug") DO NOTHING;
