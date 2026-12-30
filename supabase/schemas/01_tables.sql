-- Bills: top-level bill entity, accessed via share_token
create table if not exists public.bills (
  bill_id        uuid primary key default gen_random_uuid(),
  name           text not null,
  share_token    uuid not null default gen_random_uuid(),
  tip_percentage integer not null default 10,
  created_at     timestamptz not null default now()
);

-- Items: line items belonging to a bill, price in the smallest unit of the currency (for CLP, the peso)
create table if not exists public.items (
  item_id     uuid primary key default gen_random_uuid(),
  bill_id     uuid not null references public.bills(bill_id) on delete cascade,
  name        text not null,
  price integer not null default 0,
  quantity    integer not null default 1,
  created_at  timestamptz not null default now()
);

-- Participants: who was at the outing, known only by name
create table if not exists public.participants (
  participant_id  uuid primary key default gen_random_uuid(),
  bill_id    uuid not null references public.bills(bill_id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now()
);

-- Item-participants junction: which participants share an item
create table if not exists public.item_participants (
  item_id   uuid not null references public.items(item_id) on delete cascade,
  participant_id uuid not null references public.participants(participant_id) on delete cascade,
  primary key (item_id, participant_id)
);
