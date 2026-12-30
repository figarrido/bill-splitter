-- Enable Row-Level Security on all tables
alter table public.bills enable row level security;
alter table public.items enable row level security;
alter table public.participants enable row level security;
alter table public.item_participants enable row level security;

-- Bills: anyone can read any bill (public read via share_token in app layer)
-- Write operations are unrestricted in MVP (no auth)
create policy "bills_select" on public.bills for select using (true);
create policy "bills_insert" on public.bills for insert with check (true);
create policy "bills_update" on public.bills for update using (true);
create policy "bills_delete" on public.bills for delete using (true);

-- Items: same open policy — app layer enforces share_token access
create policy "items_select" on public.items for select using (true);
create policy "items_insert" on public.items for insert with check (true);
create policy "items_update" on public.items for update using (true);
create policy "items_delete" on public.items for delete using (true);

-- Participants
create policy "participants_select" on public.participants for select using (true);
create policy "participants_insert" on public.participants for insert with check (true);
create policy "participants_update" on public.participants for update using (true);
create policy "participants_delete" on public.participants for delete using (true);

-- Item-participants
create policy "item_participants_select" on public.item_participants for select using (true);
create policy "item_participants_insert" on public.item_participants for insert with check (true);
create policy "item_participants_delete" on public.item_participants for delete using (true);
