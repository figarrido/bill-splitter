
  create table "public"."bills" (
    "bill_id" uuid not null default gen_random_uuid(),
    "name" text not null,
    "share_token" uuid not null default gen_random_uuid(),
    "created_at" timestamp with time zone not null default now()
      );


alter table "public"."bills" enable row level security;


  create table "public"."item_people" (
    "item_id" uuid not null,
    "person_id" uuid not null
      );


alter table "public"."item_people" enable row level security;


  create table "public"."items" (
    "item_id" uuid not null default gen_random_uuid(),
    "bill_id" uuid not null,
    "name" text not null,
    "price_cents" integer not null default 0,
    "created_at" timestamp with time zone not null default now()
      );


alter table "public"."items" enable row level security;


  create table "public"."people" (
    "person_id" uuid not null default gen_random_uuid(),
    "bill_id" uuid not null,
    "name" text not null,
    "created_at" timestamp with time zone not null default now()
      );


alter table "public"."people" enable row level security;

CREATE UNIQUE INDEX bills_pkey ON public.bills USING btree (bill_id);

CREATE UNIQUE INDEX bills_share_token_key ON public.bills USING btree (share_token);

CREATE INDEX item_people_item_id_idx ON public.item_people USING btree (item_id);

CREATE INDEX item_people_person_id_idx ON public.item_people USING btree (person_id);

CREATE UNIQUE INDEX item_people_pkey ON public.item_people USING btree (item_id, person_id);

CREATE INDEX items_bill_id_idx ON public.items USING btree (bill_id);

CREATE UNIQUE INDEX items_pkey ON public.items USING btree (item_id);

CREATE INDEX people_bill_id_idx ON public.people USING btree (bill_id);

CREATE UNIQUE INDEX people_bill_id_name_key ON public.people USING btree (bill_id, name);

CREATE UNIQUE INDEX people_pkey ON public.people USING btree (person_id);

alter table "public"."bills" add constraint "bills_pkey" PRIMARY KEY using index "bills_pkey";

alter table "public"."item_people" add constraint "item_people_pkey" PRIMARY KEY using index "item_people_pkey";

alter table "public"."items" add constraint "items_pkey" PRIMARY KEY using index "items_pkey";

alter table "public"."people" add constraint "people_pkey" PRIMARY KEY using index "people_pkey";

alter table "public"."item_people" add constraint "item_people_item_id_fkey" FOREIGN KEY (item_id) REFERENCES public.items(item_id) ON DELETE CASCADE not valid;

alter table "public"."item_people" validate constraint "item_people_item_id_fkey";

alter table "public"."item_people" add constraint "item_people_person_id_fkey" FOREIGN KEY (person_id) REFERENCES public.people(person_id) ON DELETE CASCADE not valid;

alter table "public"."item_people" validate constraint "item_people_person_id_fkey";

alter table "public"."items" add constraint "items_bill_id_fkey" FOREIGN KEY (bill_id) REFERENCES public.bills(bill_id) ON DELETE CASCADE not valid;

alter table "public"."items" validate constraint "items_bill_id_fkey";

alter table "public"."items" add constraint "items_price_cents_nonneg" CHECK ((price_cents >= 0)) not valid;

alter table "public"."items" validate constraint "items_price_cents_nonneg";

alter table "public"."people" add constraint "people_bill_id_fkey" FOREIGN KEY (bill_id) REFERENCES public.bills(bill_id) ON DELETE CASCADE not valid;

alter table "public"."people" validate constraint "people_bill_id_fkey";

grant delete on table "public"."bills" to "anon";

grant insert on table "public"."bills" to "anon";

grant references on table "public"."bills" to "anon";

grant select on table "public"."bills" to "anon";

grant trigger on table "public"."bills" to "anon";

grant truncate on table "public"."bills" to "anon";

grant update on table "public"."bills" to "anon";

grant delete on table "public"."bills" to "authenticated";

grant insert on table "public"."bills" to "authenticated";

grant references on table "public"."bills" to "authenticated";

grant select on table "public"."bills" to "authenticated";

grant trigger on table "public"."bills" to "authenticated";

grant truncate on table "public"."bills" to "authenticated";

grant update on table "public"."bills" to "authenticated";

grant delete on table "public"."bills" to "service_role";

grant insert on table "public"."bills" to "service_role";

grant references on table "public"."bills" to "service_role";

grant select on table "public"."bills" to "service_role";

grant trigger on table "public"."bills" to "service_role";

grant truncate on table "public"."bills" to "service_role";

grant update on table "public"."bills" to "service_role";

grant delete on table "public"."item_people" to "anon";

grant insert on table "public"."item_people" to "anon";

grant references on table "public"."item_people" to "anon";

grant select on table "public"."item_people" to "anon";

grant trigger on table "public"."item_people" to "anon";

grant truncate on table "public"."item_people" to "anon";

grant update on table "public"."item_people" to "anon";

grant delete on table "public"."item_people" to "authenticated";

grant insert on table "public"."item_people" to "authenticated";

grant references on table "public"."item_people" to "authenticated";

grant select on table "public"."item_people" to "authenticated";

grant trigger on table "public"."item_people" to "authenticated";

grant truncate on table "public"."item_people" to "authenticated";

grant update on table "public"."item_people" to "authenticated";

grant delete on table "public"."item_people" to "service_role";

grant insert on table "public"."item_people" to "service_role";

grant references on table "public"."item_people" to "service_role";

grant select on table "public"."item_people" to "service_role";

grant trigger on table "public"."item_people" to "service_role";

grant truncate on table "public"."item_people" to "service_role";

grant update on table "public"."item_people" to "service_role";

grant delete on table "public"."items" to "anon";

grant insert on table "public"."items" to "anon";

grant references on table "public"."items" to "anon";

grant select on table "public"."items" to "anon";

grant trigger on table "public"."items" to "anon";

grant truncate on table "public"."items" to "anon";

grant update on table "public"."items" to "anon";

grant delete on table "public"."items" to "authenticated";

grant insert on table "public"."items" to "authenticated";

grant references on table "public"."items" to "authenticated";

grant select on table "public"."items" to "authenticated";

grant trigger on table "public"."items" to "authenticated";

grant truncate on table "public"."items" to "authenticated";

grant update on table "public"."items" to "authenticated";

grant delete on table "public"."items" to "service_role";

grant insert on table "public"."items" to "service_role";

grant references on table "public"."items" to "service_role";

grant select on table "public"."items" to "service_role";

grant trigger on table "public"."items" to "service_role";

grant truncate on table "public"."items" to "service_role";

grant update on table "public"."items" to "service_role";

grant delete on table "public"."people" to "anon";

grant insert on table "public"."people" to "anon";

grant references on table "public"."people" to "anon";

grant select on table "public"."people" to "anon";

grant trigger on table "public"."people" to "anon";

grant truncate on table "public"."people" to "anon";

grant update on table "public"."people" to "anon";

grant delete on table "public"."people" to "authenticated";

grant insert on table "public"."people" to "authenticated";

grant references on table "public"."people" to "authenticated";

grant select on table "public"."people" to "authenticated";

grant trigger on table "public"."people" to "authenticated";

grant truncate on table "public"."people" to "authenticated";

grant update on table "public"."people" to "authenticated";

grant delete on table "public"."people" to "service_role";

grant insert on table "public"."people" to "service_role";

grant references on table "public"."people" to "service_role";

grant select on table "public"."people" to "service_role";

grant trigger on table "public"."people" to "service_role";

grant truncate on table "public"."people" to "service_role";

grant update on table "public"."people" to "service_role";


  create policy "bills_delete"
  on "public"."bills"
  as permissive
  for delete
  to public
using (true);



  create policy "bills_insert"
  on "public"."bills"
  as permissive
  for insert
  to public
with check (true);



  create policy "bills_select"
  on "public"."bills"
  as permissive
  for select
  to public
using (true);



  create policy "bills_update"
  on "public"."bills"
  as permissive
  for update
  to public
using (true);



  create policy "item_people_delete"
  on "public"."item_people"
  as permissive
  for delete
  to public
using (true);



  create policy "item_people_insert"
  on "public"."item_people"
  as permissive
  for insert
  to public
with check (true);



  create policy "item_people_select"
  on "public"."item_people"
  as permissive
  for select
  to public
using (true);



  create policy "items_delete"
  on "public"."items"
  as permissive
  for delete
  to public
using (true);



  create policy "items_insert"
  on "public"."items"
  as permissive
  for insert
  to public
with check (true);



  create policy "items_select"
  on "public"."items"
  as permissive
  for select
  to public
using (true);



  create policy "items_update"
  on "public"."items"
  as permissive
  for update
  to public
using (true);



  create policy "people_delete"
  on "public"."people"
  as permissive
  for delete
  to public
using (true);



  create policy "people_insert"
  on "public"."people"
  as permissive
  for insert
  to public
with check (true);



  create policy "people_select"
  on "public"."people"
  as permissive
  for select
  to public
using (true);



  create policy "people_update"
  on "public"."people"
  as permissive
  for update
  to public
using (true);



