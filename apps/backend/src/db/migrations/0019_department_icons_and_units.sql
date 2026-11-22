ALTER TABLE "departments" ADD COLUMN "icon" text;--> statement-breakpoint
ALTER TABLE "departments" ADD COLUMN "kind" text DEFAULT 'medical' NOT NULL;--> statement-breakpoint
CREATE INDEX "departments_kind_idx" ON "departments" USING btree ("kind","sort_order");--> statement-breakpoint
-- Give the existing specialties an icon (matched by slug; unknown slugs keep NULL → stethoscope).
UPDATE "departments" AS d SET "icon" = m.icon FROM (VALUES
  ('aesthetic-clinic', 'skin-layers'),
  ('cardiology', 'cardiology'),
  ('dermatology', 'dermatology'),
  ('gastroenterology', 'gastroenterology'),
  ('general-surgery', 'general-surgery'),
  ('internal-medicine-and-nephrology', 'nephrology'),
  ('internal-medicine-endocrinology-and-diabetes', 'endocrinology'),
  ('neurology', 'neurology'),
  ('neurosurgery-and-spine-surgery', 'neurosurgery'),
  ('orthopedics', 'orthopaedics'),
  ('physical-therapy', 'physical-therapy'),
  ('pulmonology', 'lungs'),
  ('urology', 'urology'),
  ('vascular-surgery', 'vascular-surgery'),
  ('pediatrics', 'pediatrics')
) AS m(slug, icon) WHERE d."slug" = m.slug AND d."icon" IS NULL;
--> statement-breakpoint
-- Hospital units shown on the new "Hospital units" page; texts/images are filled in from the dashboard.
INSERT INTO "departments" ("slug", "name_ar", "name_en", "icon", "kind", "sort_order", "status") VALUES
  ('inpatient', 'الإقامة', 'Inpatient care', 'inpatient', 'facility', 1, 'published'),
  ('operating-rooms', 'العمليات', 'Operating rooms', 'general-surgery', 'facility', 2, 'published'),
  ('radiology', 'الأشعة', 'Radiology', 'radiology', 'facility', 3, 'published'),
  ('laboratory', 'المعمل', 'Laboratory', 'biochemistry-laboratory', 'facility', 4, 'published'),
  ('cath-lab', 'القسطرة', 'Cath lab', 'stent', 'facility', 5, 'published')
ON CONFLICT ("slug") DO NOTHING;
--> statement-breakpoint
-- Requested: Prof. Dr. Mohamed Diaa listed first among doctors.
UPDATE "doctors" SET "sort_order" = (SELECT COALESCE(MIN("sort_order"), 0) - 1 FROM "doctors")
WHERE "slug" = 'prof-dr-mohamed-diaa';
