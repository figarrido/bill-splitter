-- The code in a bill's address: 12 letters and digits, without the look-alikes 0, O, 1, l and I.
-- Whoever has it sees the bill, so its bytes come from gen_random_uuid(): core Postgres, cryptographically secure.
create or replace function public.new_bill_code() returns text
language plpgsql volatile set search_path = ''
as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  code text := '';
  byte integer;
begin
  while length(code) < 12 loop
    byte := get_byte(uuid_send(gen_random_uuid()), 0);
    -- 228 is 4 x 57 characters: a higher byte would make the first ones likelier
    if byte < 228 then
      code := code || substr(alphabet, byte % 57 + 1, 1);
    end if;
  end loop;
  return code;
end
$$;

revoke execute on function public.new_bill_code() from public;
grant execute on function public.new_bill_code() to authenticated, service_role;

-- Bills: top-level bill entity
-- code: its address, /b/<code>
-- share_token: its address before the code, /bills/<share_token>; links already sent still use it
-- organizer_id: the signed-in user who created it; null for bills from before sign-in, or once that user is deleted
-- discount_percentage, with discount_cap as the most it takes off, or discount_amount, or none: off what the items cost after their own discounts
-- payer_id: the participant who paid the venue; null until somebody picks one
create table if not exists public.bills (
  bill_id        uuid primary key default gen_random_uuid(),
  name           text not null,
  share_token    uuid not null default gen_random_uuid(),
  tip_percentage integer not null default 10,
  organizer_id   uuid default auth.uid() references auth.users(id) on delete set null,
  created_at     timestamptz not null default now(),
  code           text not null default public.new_bill_code(),
  discount_percentage integer,
  discount_amount     integer,
  discount_cap        integer,
  payer_id            uuid
);

-- Items: line items belonging to a bill, price in the smallest unit of the currency (for CLP, the peso)
-- discount_percentage, discount_amount: one of them or none, off the whole line (price x quantity)
-- split: how it is split among whoever had it: 'equal'; by 'units', how many of its quantity each had; or by 'portions',
--   each one of its quantity split equally among its own people
create table if not exists public.items (
  item_id     uuid primary key default gen_random_uuid(),
  bill_id     uuid not null references public.bills(bill_id) on delete cascade,
  name        text not null,
  price integer not null default 0,
  quantity    integer not null default 1,
  created_at  timestamptz not null default now(),
  discount_percentage integer,
  discount_amount     integer,
  split               text not null default 'equal'
);

-- Participants: who was at the outing, known only by name
-- payment_link and transfer_*: how to pay this participant back, all optional. Personal data: view_bill gives only the payer's.
-- They are the participant's, not the bill's, so they never show under another payer's name, and go when the participant does.
-- transfer_rut: digits, a hyphen and the check digit; transfer_account_number: text, because its leading zeros matter
-- settled_amount: their share when the organizer marked them as settled; null for not settled
create table if not exists public.participants (
  participant_id  uuid primary key default gen_random_uuid(),
  bill_id    uuid not null references public.bills(bill_id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now(),
  payment_link            text,
  transfer_name           text,
  transfer_rut            text,
  transfer_bank           text,
  transfer_account_type   text,
  transfer_account_number text,
  transfer_email          text,
  settled_amount integer
);

-- Item-participants junction: which participants share an item, how many units each had (1 unless it is split by units)
-- and which of its portions, from 1, they shared (null unless it is split by portions)
create table if not exists public.item_participants (
  item_id   uuid not null references public.items(item_id) on delete cascade,
  participant_id uuid not null references public.participants(participant_id) on delete cascade,
  units integer not null default 1,
  portions integer[],
  primary key (item_id, participant_id)
);
