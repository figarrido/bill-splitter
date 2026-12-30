-- What the view link shows: whoever has the token reads the bill, with no session. Null for an unknown token.
-- It runs with its owner's rights, past the policies, so it returns only what a participant may see.
create or replace function public.view_bill(token uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'code', b.code,
    'name', b.name,
    'tip_percentage', b.tip_percentage,
    'is_organizer', coalesce(b.organizer_id = (select auth.uid()), false),
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object('participant_id', p.participant_id, 'name', p.name) order by p.created_at, p.participant_id)
      from public.participants p where p.bill_id = b.bill_id
    ), '[]'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'item_id', i.item_id, 'name', i.name, 'price', i.price, 'quantity', i.quantity,
        'assignee_ids', coalesce((select jsonb_agg(ip.participant_id) from public.item_participants ip where ip.item_id = i.item_id), '[]')
      ) order by i.created_at, i.item_id)
      from public.items i where i.bill_id = b.bill_id
    ), '[]')
  )
  from public.bills b
  where b.share_token = token
$$;

revoke execute on function public.view_bill(uuid) from public;
grant execute on function public.view_bill(uuid) to anon, authenticated;

-- The same by code, which is what the view link carries now
create or replace function public.view_bill_by_code(bill_code text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select public.view_bill(b.share_token) from public.bills b where b.code = bill_code
$$;

revoke execute on function public.view_bill_by_code(text) from public;
grant execute on function public.view_bill_by_code(text) to anon, authenticated;
