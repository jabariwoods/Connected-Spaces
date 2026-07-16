-- ponytail: per-venue free/pricing mode
ALTER TABLE "venues" ADD COLUMN "info_required" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email" text;
