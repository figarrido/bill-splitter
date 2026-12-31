SET local check_function_bodies = off;

ALTER TABLE "public"."participants"
  ADD COLUMN "settled_amount" integer;

CREATE OR REPLACE FUNCTION public.view_bill (
  token uuid
)
  RETURNS jsonb
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

ALTER TABLE "public"."participants"
  ADD CONSTRAINT "participants_settled_amount_nonneg" CHECK ((settled_amount >= 0));
