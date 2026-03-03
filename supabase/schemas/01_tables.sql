-- Bills: top-level bill entity, accessed via share_token
create table if not exists public.bills (
  bill_id        uuid primary key default gen_random_uuid(),
  name           text not null,
  share_token    uuid not null default gen_random_uuid(),
  tip_percentage integer not null default 10,
  created_at     timestamptz not null default now()
);

-- Items: line items belonging to a bill, price stored in cents
create table if not exists public.items (
  item_id     uuid primary key default gen_random_uuid(),
  bill_id     uuid not null references public.bills(bill_id) on delete cascade,
  name        text not null,
  price_cents integer not null default 0,
  quantity    integer not null default 1,
  created_at  timestamptz not null default now()
);

-- People: participants in a bill
create table if not exists public.people (
  person_id  uuid primary key default gen_random_uuid(),
  bill_id    uuid not null references public.bills(bill_id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now()
);

-- Item-people junction: which people share an item
create table if not exists public.item_people (
  item_id   uuid not null references public.items(item_id) on delete cascade,
  person_id uuid not null references public.people(person_id) on delete cascade,
  primary key (item_id, person_id)
);
