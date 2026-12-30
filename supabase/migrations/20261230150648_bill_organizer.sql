ALTER TABLE "public"."bills"
  ADD COLUMN "organizer_id" uuid DEFAULT auth.uid();

ALTER TABLE "public"."bills"
  ADD CONSTRAINT "bills_organizer_id_fkey" FOREIGN KEY (organizer_id) REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX bills_organizer_id_idx ON public.bills USING btree (organizer_id);
