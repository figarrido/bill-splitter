-- Written by hand: the schema differ reads a rename as a drop and a create, which would delete every bill's data.
-- Indexes, constraints and policies are renamed too, so the schema files and the database agree.

alter table public.items rename column price_cents to price;
alter table public.items rename constraint items_price_cents_nonneg to items_price_nonneg;

alter table public.people rename to participants;
alter table public.participants rename column person_id to participant_id;
alter table public.participants rename constraint people_pkey to participants_pkey;
alter table public.participants rename constraint people_bill_id_fkey to participants_bill_id_fkey;
alter index public.people_bill_id_idx rename to participants_bill_id_idx;
alter index public.people_bill_id_name_key rename to participants_bill_id_name_key;
alter policy people_select on public.participants rename to participants_select;
alter policy people_insert on public.participants rename to participants_insert;
alter policy people_update on public.participants rename to participants_update;
alter policy people_delete on public.participants rename to participants_delete;

alter table public.item_people rename to item_participants;
alter table public.item_participants rename column person_id to participant_id;
alter table public.item_participants rename constraint item_people_pkey to item_participants_pkey;
alter table public.item_participants rename constraint item_people_item_id_fkey to item_participants_item_id_fkey;
alter table public.item_participants rename constraint item_people_person_id_fkey to item_participants_participant_id_fkey;
alter index public.item_people_item_id_idx rename to item_participants_item_id_idx;
alter index public.item_people_person_id_idx rename to item_participants_participant_id_idx;
alter policy item_people_select on public.item_participants rename to item_participants_select;
alter policy item_people_insert on public.item_participants rename to item_participants_insert;
alter policy item_people_delete on public.item_participants rename to item_participants_delete;
