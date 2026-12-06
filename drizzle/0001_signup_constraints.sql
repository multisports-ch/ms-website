-- Remove duplicate signups (same member or guest twice on one event), keeping the earliest,
-- so the unique indexes below can be created.
DELETE FROM "event_signups" a USING "event_signups" b
WHERE a."event_id" = b."event_id" AND a."user_id" = b."user_id"
  AND (a."signed_up_at", a."id") > (b."signed_up_at", b."id");--> statement-breakpoint
DELETE FROM "event_signups" a USING "event_signups" b
WHERE a."event_id" = b."event_id" AND a."guest_id" = b."guest_id"
  AND (a."signed_up_at", a."id") > (b."signed_up_at", b."id");--> statement-breakpoint
CREATE UNIQUE INDEX "event_signups_event_user_unique" ON "event_signups" USING btree ("event_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "event_signups_event_guest_unique" ON "event_signups" USING btree ("event_id","guest_id");--> statement-breakpoint
ALTER TABLE "event_results" ADD CONSTRAINT "event_results_member_or_guest" CHECK (num_nonnulls("event_results"."user_id", "event_results"."guest_id") = 1);--> statement-breakpoint
ALTER TABLE "event_signups" ADD CONSTRAINT "event_signups_member_or_guest" CHECK (num_nonnulls("event_signups"."user_id", "event_signups"."guest_id") = 1);