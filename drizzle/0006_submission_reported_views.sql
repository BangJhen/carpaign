ALTER TABLE "campaign_submissions" ADD COLUMN IF NOT EXISTS "reported_views" integer DEFAULT 0 NOT NULL;
