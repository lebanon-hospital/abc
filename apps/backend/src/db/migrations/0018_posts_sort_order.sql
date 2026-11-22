ALTER TABLE "posts" ADD COLUMN "sort_order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "posts_sort_idx" ON "posts" USING btree ("type","sort_order");