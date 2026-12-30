SET local check_function_bodies = off;

ALTER TABLE "public"."bills"
  ADD COLUMN "payer_id" uuid;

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
    'tip_percentage', b.tip_percentage,
    'discount_percentage', b.discount_percentage, 'discount_amount', b.discount_amount, 'discount_cap', b.discount_cap,
    'payer_id', b.payer_id,
    'is_organizer', coalesce(b.organizer_id = (select auth.uid()), false),
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object('participant_id', p.participant_id, 'name', p.name) order by p.created_at, p.participant_id)
      from public.participants p where p.bill_id = b.bill_id
    ), '[]'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'item_id', i.item_id, 'name', i.name, 'price', i.price, 'quantity', i.quantity,
        'discount_percentage', i.discount_percentage, 'discount_amount', i.discount_amount,
        'assignee_ids', coalesce((select jsonb_agg(ip.participant_id) from public.item_participants ip where ip.item_id = i.item_id), '[]'),
        -- Only of those who had other than one
        'units', coalesce((select jsonb_object_agg(ip.participant_id, ip.units) from public.item_participants ip where ip.item_id = i.item_id and ip.units <> 1), '{}')
      ) order by i.created_at, i.item_id)
      from public.items i where i.bill_id = b.bill_id
    ), '[]')
  )
  from public.bills b
  where b.share_token = token
$function$;

CREATE UNIQUE INDEX participants_bill_id_participant_id_key ON public.participants USING btree (bill_id, participant_id);

ALTER TABLE "public"."bills"
  ADD CONSTRAINT "bills_payer_id_fkey" FOREIGN KEY (bill_id, payer_id) REFERENCES public.participants(bill_id, participant_id) ON DELETE SET NULL (payer_id);
