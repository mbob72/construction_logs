CREATE EXTENSION IF NOT EXISTS pgcrypto;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "demo_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" varchar(255) NOT NULL,
	"role" varchar(64) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "demo_users_full_name_non_empty" CHECK (length(trim("demo_users"."full_name")) > 0),
	CONSTRAINT "demo_users_role_non_empty" CHECK (length(trim("demo_users"."role")) > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "work_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"default_unit" varchar(32) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "work_types_name_non_empty" CHECK (length(trim("work_types"."name")) > 0),
	CONSTRAINT "work_types_default_unit_non_empty" CHECK (length(trim("work_types"."default_unit")) > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "work_log_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"work_date" date NOT NULL,
	"work_type_id" uuid NOT NULL,
	"volume" numeric(12, 3) NOT NULL,
	"unit" varchar(32) NOT NULL,
	"executor_full_name" varchar(255) NOT NULL,
	"notes" text,
	"created_by_user_id" uuid NOT NULL,
	"updated_by_user_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "work_log_entries_volume_positive" CHECK ("work_log_entries"."volume" > 0),
	CONSTRAINT "work_log_entries_version_positive" CHECK ("work_log_entries"."version" > 0),
	CONSTRAINT "work_log_entries_unit_non_empty" CHECK (length(trim("work_log_entries"."unit")) > 0),
	CONSTRAINT "work_log_entries_executor_non_empty" CHECK (length(trim("work_log_entries"."executor_full_name")) > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "journal_state" (
	"scope" varchar(64) PRIMARY KEY NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "work_log_entries" ADD CONSTRAINT "work_log_entries_work_type_id_work_types_id_fk" FOREIGN KEY ("work_type_id") REFERENCES "public"."work_types"("id") ON DELETE restrict ON UPDATE cascade;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "work_log_entries" ADD CONSTRAINT "work_log_entries_created_by_user_id_demo_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."demo_users"("id") ON DELETE restrict ON UPDATE cascade;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "work_log_entries" ADD CONSTRAINT "work_log_entries_updated_by_user_id_demo_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."demo_users"("id") ON DELETE restrict ON UPDATE cascade;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "demo_users_is_active_idx" ON "demo_users" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "demo_users_lower_full_name_idx" ON "demo_users" USING btree (lower("full_name"));--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "work_types_lower_name_uidx" ON "work_types" USING btree (lower("name"));--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "work_types_is_active_idx" ON "work_types" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "work_log_entries_work_date_created_at_idx" ON "work_log_entries" USING btree ("work_date","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "work_log_entries_work_type_id_idx" ON "work_log_entries" USING btree ("work_type_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "work_log_entries_created_by_user_id_idx" ON "work_log_entries" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "work_log_entries_updated_by_user_id_idx" ON "work_log_entries" USING btree ("updated_by_user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "work_log_entries_executor_full_name_idx" ON "work_log_entries" USING btree ("executor_full_name");
