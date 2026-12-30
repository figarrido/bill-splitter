SET local check_function_bodies = off;

ALTER TABLE "public"."bills"
  ADD COLUMN "discount_percentage" integer;

ALTER TABLE "public"."bills"
  ADD COLUMN "discount_amount" integer;

ALTER TABLE "public"."bills"
  ADD COLUMN "discount_cap" integer;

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

ALTER TABLE "public"."bills"
  ADD CONSTRAINT "bills_discount_amount_nonneg" CHECK ((discount_amount >= 0));

ALTER TABLE "public"."bills"
  ADD CONSTRAINT "bills_discount_cap_nonneg" CHECK ((discount_cap >= 0));

ALTER TABLE "public"."bills"
  ADD CONSTRAINT "bills_discount_cap_of_percentage" CHECK (((discount_cap IS NULL) OR (discount_percentage IS NOT NULL)));

ALTER TABLE "public"."bills"
  ADD CONSTRAINT "bills_discount_one_kind" CHECK ((num_nonnulls(discount_percentage, discount_amount) <= 1));

ALTER TABLE "public"."bills"
  ADD CONSTRAINT "bills_discount_percentage_range" CHECK (((discount_percentage >= 0) AND (discount_percentage <= 100)));
