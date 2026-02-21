-- Unique: share_token must be globally unique
create unique index if not exists bills_share_token_key on public.bills(share_token);

-- Unique: person names must be unique within a bill
create unique index if not exists people_bill_id_name_key on public.people(bill_id, name);

-- Constraint: price must be non-negative
alter table public.items
  add constraint items_price_cents_nonneg check (price_cents >= 0);

-- Indexes for common query patterns
create index if not exists items_bill_id_idx on public.items(bill_id);
create index if not exists people_bill_id_idx on public.people(bill_id);
create index if not exists item_people_item_id_idx on public.item_people(item_id);
create index if not exists item_people_person_id_idx on public.item_people(person_id);
