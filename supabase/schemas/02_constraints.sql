-- Unique: share_token must be globally unique
create unique index if not exists bills_share_token_key on public.bills(share_token);

-- Unique: no two bills share an address
create unique index if not exists bills_code_key on public.bills(code);

-- Unique: participant names must be unique within a bill
create unique index if not exists participants_bill_id_name_key on public.participants(bill_id, name);

-- Constraint: price must be non-negative
alter table public.items
  add constraint items_price_nonneg check (price >= 0);

-- Constraint: an item's discount is a percentage or an amount, not both
alter table public.items
  add constraint items_discount_percentage_range check (discount_percentage between 0 and 100),
  add constraint items_discount_amount_nonneg check (discount_amount >= 0),
  add constraint items_discount_one_kind check (num_nonnulls(discount_percentage, discount_amount) <= 1);

-- Constraint: the same for a bill's; only a percentage has a cap
alter table public.bills
  add constraint bills_discount_percentage_range check (discount_percentage between 0 and 100),
  add constraint bills_discount_amount_nonneg check (discount_amount >= 0),
  add constraint bills_discount_one_kind check (num_nonnulls(discount_percentage, discount_amount) <= 1),
  add constraint bills_discount_cap_nonneg check (discount_cap >= 0),
  add constraint bills_discount_cap_of_percentage check (discount_cap is null or discount_percentage is not null);

-- Unique: what lets a bill's payer be one of its own participants
create unique index if not exists participants_bill_id_participant_id_key on public.participants(bill_id, participant_id);

-- Constraint: the payer is a participant of the same bill; removing them leaves the bill with no payer
alter table public.bills
  add constraint bills_payer_id_fkey foreign key (bill_id, payer_id)
  references public.participants(bill_id, participant_id) on delete set null (payer_id);

-- Constraint: whoever had an item had at least one unit
alter table public.item_participants
  add constraint item_participants_units_positive check (units >= 1);

-- Indexes for common query patterns
create index if not exists bills_organizer_id_idx on public.bills(organizer_id);
create index if not exists items_bill_id_idx on public.items(bill_id);
create index if not exists participants_bill_id_idx on public.participants(bill_id);
create index if not exists item_participants_item_id_idx on public.item_participants(item_id);
create index if not exists item_participants_participant_id_idx on public.item_participants(participant_id);
