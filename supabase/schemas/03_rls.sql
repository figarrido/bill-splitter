-- Row-level security: a bill and everything under it belong to its organizer (docs/adr/0001).
-- Nobody else reads or changes a table directly; the view link goes through view_bill (04_functions.sql).
alter table public.bills enable row level security;
alter table public.items enable row level security;
alter table public.participants enable row level security;
alter table public.item_participants enable row level security;

create policy "bills_organizer" on public.bills for all to authenticated
  using (organizer_id = (select auth.uid()))
  with check (organizer_id = (select auth.uid()));

create policy "items_organizer" on public.items for all to authenticated
  using (exists (select 1 from public.bills b where b.bill_id = items.bill_id and b.organizer_id = (select auth.uid())))
  with check (exists (select 1 from public.bills b where b.bill_id = items.bill_id and b.organizer_id = (select auth.uid())));

create policy "participants_organizer" on public.participants for all to authenticated
  using (exists (select 1 from public.bills b where b.bill_id = participants.bill_id and b.organizer_id = (select auth.uid())))
  with check (exists (select 1 from public.bills b where b.bill_id = participants.bill_id and b.organizer_id = (select auth.uid())));

-- The item and the participant are of the same bill
create policy "item_participants_organizer" on public.item_participants for all to authenticated
  using (exists (
    select 1 from public.items i
    join public.participants p on p.bill_id = i.bill_id
    join public.bills b on b.bill_id = i.bill_id
    where i.item_id = item_participants.item_id and p.participant_id = item_participants.participant_id
      and b.organizer_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.items i
    join public.participants p on p.bill_id = i.bill_id
    join public.bills b on b.bill_id = i.bill_id
    where i.item_id = item_participants.item_id and p.participant_id = item_participants.participant_id
      and b.organizer_id = (select auth.uid())
  ));
