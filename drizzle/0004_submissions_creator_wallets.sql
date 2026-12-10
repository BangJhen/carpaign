CREATE TABLE IF NOT EXISTS "campaign_submissions" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL REFERENCES "campaigns"("id") ON DELETE cascade,
	"dealer_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
	"creator_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
	"platform" text DEFAULT 'TikTok' NOT NULL,
	"video_url" text NOT NULL,
	"caption" text,
	"notes" text,
	"compensation" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"dealer_feedback" text,
	"auto_approve_at" timestamp NOT NULL,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "campaign_submissions_dealer_status_idx" ON "campaign_submissions" USING btree ("dealer_id","status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "campaign_submissions_creator_created_idx" ON "campaign_submissions" USING btree ("creator_id","created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_wallets" (
	"creator_id" text PRIMARY KEY NOT NULL REFERENCES "user"("id") ON DELETE cascade,
	"available" integer DEFAULT 0 NOT NULL,
	"total_earned" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
	"submission_id" text REFERENCES "campaign_submissions"("id") ON DELETE set null,
	"campaign_id" text REFERENCES "campaigns"("id") ON DELETE set null,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"subtitle" text,
	"amount" integer NOT NULL,
	"fee" integer DEFAULT 0 NOT NULL,
	"net_amount" integer NOT NULL,
	"bank_name" text,
	"account_number" text,
	"account_holder_name" text,
	"status" text DEFAULT 'completed' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "creator_transactions_creator_created_idx" ON "creator_transactions" USING btree ("creator_id","created_at");
