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

-- Constraint: how to pay a participant. The link is https, with no user or password in it.
-- The check digit is what the sum of the RUT's digits, times 3 2 7 6 5 4 3 2, leaves when divided by 11.
alter table public.participants
  add constraint participants_payment_link_https check (length(payment_link) <= 500 and payment_link ~ '^https://[^/?#@\\[:space:]]+([/?#][^[:space:]]*)?$'),
  add constraint participants_transfer_name_line check (length(transfer_name) between 1 and 100 and transfer_name !~ '[[:cntrl:]]'),
  add constraint participants_transfer_rut_valid check (
    transfer_rut ~ '^[1-9][0-9]{5,7}-[0-9K]$' and right(transfer_rut, 1) = substr('0K987654321', 1 + (
      3 * substr(lpad(transfer_rut, 10, '0'), 1, 1)::integer + 2 * substr(lpad(transfer_rut, 10, '0'), 2, 1)::integer
      + 7 * substr(lpad(transfer_rut, 10, '0'), 3, 1)::integer + 6 * substr(lpad(transfer_rut, 10, '0'), 4, 1)::integer
      + 5 * substr(lpad(transfer_rut, 10, '0'), 5, 1)::integer + 4 * substr(lpad(transfer_rut, 10, '0'), 6, 1)::integer
      + 3 * substr(lpad(transfer_rut, 10, '0'), 7, 1)::integer + 2 * substr(lpad(transfer_rut, 10, '0'), 8, 1)::integer
    ) % 11, 1)
  ),
  add constraint participants_transfer_bank_line check (length(transfer_bank) between 1 and 60 and transfer_bank !~ '[[:cntrl:]]'),
  add constraint participants_transfer_account_type_known check (transfer_account_type in ('checking', 'sight', 'rut', 'savings')),
  add constraint participants_transfer_account_number_digits check (transfer_account_number ~ '^[0-9]{1,20}$'),
  add constraint participants_transfer_email_shape check (length(transfer_email) <= 254 and transfer_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$');

-- Unique: what lets a bill's payer be one of its own participants
create unique index if not exists participants_bill_id_participant_id_key on public.participants(bill_id, participant_id);

-- Constraint: the payer is a participant of the same bill; removing them leaves the bill with no payer
alter table public.bills
  add constraint bills_payer_id_fkey foreign key (bill_id, payer_id)
  references public.participants(bill_id, participant_id) on delete set null (payer_id);

-- Constraint: what a participant paid back is never negative
alter table public.participants
  add constraint participants_settled_amount_nonneg check (settled_amount >= 0);

-- Constraint: whoever had an item had at least one unit
alter table public.item_participants
  add constraint item_participants_units_positive check (units >= 1);

-- Constraint: the three ways to split an item
alter table public.items
  add constraint items_split_known check (split in ('equal', 'units', 'portions')),
  -- What the quantity's field takes. A portion each: without a limit, one bill could take all of a page's memory
  add constraint items_quantity_range check (quantity between 1 and 999);

-- Constraint: whoever shared portions shared at least one, and they count from 1. Beyond the quantity is allowed:
-- lowering it keeps who had what
alter table public.item_participants
  add constraint item_participants_portions_positive
  check (cardinality(portions) > 0 and 1 <= all (portions) and 999 >= all (portions) and array_position(portions, null) is null);

-- Indexes for common query patterns
create index if not exists bills_organizer_id_idx on public.bills(organizer_id);
create index if not exists items_bill_id_idx on public.items(bill_id);
create index if not exists participants_bill_id_idx on public.participants(bill_id);
create index if not exists item_participants_item_id_idx on public.item_participants(item_id);
create index if not exists item_participants_participant_id_idx on public.item_participants(participant_id);
