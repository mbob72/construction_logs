ALTER TABLE "work_log_entries"
  ALTER COLUMN "executor_full_name" TYPE varchar(20);
--> statement-breakpoint
ALTER TABLE "work_log_entries"
  ADD CONSTRAINT "work_log_entries_executor_max_len" CHECK (length(trim("work_log_entries"."executor_full_name")) <= 20);
--> statement-breakpoint
ALTER TABLE "work_log_entries"
  ADD CONSTRAINT "work_log_entries_notes_max_len" CHECK ("work_log_entries"."notes" is null or length(trim("work_log_entries"."notes")) <= 50);
