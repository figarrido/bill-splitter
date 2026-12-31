-- What the view link shows: whoever has the token reads the bill, with no session. Null for an unknown token.
-- It runs with its owner's rights, past the policies, so it returns only what a participant may see.
create or replace function public.view_bill(token uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'code', b.code,
    'name', b.name,
    'created_at', b.created_at,
    'tip_percentage', b.tip_percentage,
    'discount_percentage', b.discount_percentage, 'discount_amount', b.discount_amount, 'discount_cap', b.discount_cap,
    'payer_id', b.payer_id,
    -- How to pay them back: null without a payer, and never anybody else's
    'payment', (
      select jsonb_build_object(
        'payment_link', p.payment_link, 'transfer_name', p.transfer_name, 'transfer_rut', p.transfer_rut, 'transfer_bank', p.transfer_bank,
        'transfer_account_type', p.transfer_account_type, 'transfer_account_number', p.transfer_account_number, 'transfer_email', p.transfer_email)
      from public.participants p where p.bill_id = b.bill_id and p.participant_id = b.payer_id
    ),
    'is_organizer', coalesce(b.organizer_id = (select auth.uid()), false),
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object('participant_id', p.participant_id, 'name', p.name, 'settled_amount', p.settled_amount) order by p.created_at, p.participant_id)
      from public.participants p where p.bill_id = b.bill_id
    ), '[]'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'item_id', i.item_id, 'name', i.name, 'price', i.price, 'quantity', i.quantity,
        'discount_percentage', i.discount_percentage, 'discount_amount', i.discount_amount,
        'assignee_ids', coalesce((select jsonb_agg(ip.participant_id) from public.item_participants ip where ip.item_id = i.item_id), '[]'),
        -- Only of those who had other than one
        'units', coalesce((select jsonb_object_agg(ip.participant_id, ip.units) from public.item_participants ip where ip.item_id = i.item_id and ip.units <> 1), '{}'),
        'split', i.split,
        'portions', coalesce((select jsonb_object_agg(ip.participant_id, ip.portions) from public.item_participants ip where ip.item_id = i.item_id and ip.portions is not null), '{}')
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

-- Replaces how an item is split and who had it, all or nothing: units goes with participant_ids, one each;
-- portions says which ones each shared, by participant id. It runs with the caller's rights: the policies let only the
-- organizer. Anyone else gets an error, not a silent nothing.
-- With no split, as the app before it calls, units other than one say it.
create or replace function public.set_item_participants(
  item uuid, participant_ids uuid[], units integer[], split text default null, portions jsonb default '{}'
) returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  -- This locks the item too, so that two saves of it go one after the other
  update public.items i
    set split = coalesce(set_item_participants.split, case when 1 <> any (set_item_participants.units) then 'units' else 'equal' end)
    where i.item_id = item;
  if not found then
    raise exception 'no such item among your bills' using errcode = 'insufficient_privilege';
  end if;
  delete from public.item_participants ip where ip.item_id = item;
  insert into public.item_participants (item_id, participant_id, units, portions)
    select item, had.participant_id, had.units,
      (select array_agg(n::integer) from jsonb_array_elements_text(set_item_participants.portions -> had.participant_id::text) n)
    from unnest(participant_ids, set_item_participants.units) as had(participant_id, units);
end
$$;

revoke execute on function public.set_item_participants(uuid, uuid[], integer[], text, jsonb) from public, anon;
grant execute on function public.set_item_participants(uuid, uuid[], integer[], text, jsonb) to authenticated;
