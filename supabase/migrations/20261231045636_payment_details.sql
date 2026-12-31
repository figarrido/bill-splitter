SET local check_function_bodies = off;

ALTER TABLE "public"."participants"
  ADD COLUMN "payment_link" text;

ALTER TABLE "public"."participants"
  ADD COLUMN "transfer_name" text;

ALTER TABLE "public"."participants"
  ADD COLUMN "transfer_rut" text;

ALTER TABLE "public"."participants"
  ADD COLUMN "transfer_bank" text;

ALTER TABLE "public"."participants"
  ADD COLUMN "transfer_account_type" text;

ALTER TABLE "public"."participants"
  ADD COLUMN "transfer_account_number" text;

ALTER TABLE "public"."participants"
  ADD COLUMN "transfer_email" text;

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
    -- How to pay them back: null without a payer, and never anybody else's
    'payment', (
      select jsonb_build_object(
        'payment_link', p.payment_link, 'transfer_name', p.transfer_name, 'transfer_rut', p.transfer_rut, 'transfer_bank', p.transfer_bank,
        'transfer_account_type', p.transfer_account_type, 'transfer_account_number', p.transfer_account_number, 'transfer_email', p.transfer_email)
      from public.participants p where p.bill_id = b.bill_id and p.participant_id = b.payer_id
    ),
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

ALTER TABLE "public"."participants"
  ADD CONSTRAINT "participants_payment_link_https" CHECK (((length(payment_link) <= 500) AND (payment_link ~ '^https://[^/?#@\\[:space:]]+([/?#][^[:space:]]*)?$'::text)));

ALTER TABLE "public"."participants"
  ADD CONSTRAINT "participants_transfer_account_number_digits" CHECK ((transfer_account_number ~ '^[0-9]{1,20}$'::text));

ALTER TABLE "public"."participants"
  ADD CONSTRAINT "participants_transfer_account_type_known" CHECK ((transfer_account_type = ANY (ARRAY['checking'::text, 'sight'::text, 'rut'::text, 'savings'::text])));

ALTER TABLE "public"."participants"
  ADD CONSTRAINT "participants_transfer_bank_line" CHECK ((((length(transfer_bank) >= 1) AND (length(transfer_bank) <= 60)) AND (transfer_bank !~ '[[:cntrl:]]'::text)));

ALTER TABLE "public"."participants"
  ADD CONSTRAINT "participants_transfer_email_shape" CHECK (((length(transfer_email) <= 254) AND (transfer_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::text)));

ALTER TABLE "public"."participants"
  ADD CONSTRAINT "participants_transfer_name_line" CHECK ((((length(transfer_name) >= 1) AND (length(transfer_name) <= 100)) AND (transfer_name !~ '[[:cntrl:]]'::text)));

ALTER TABLE "public"."participants"
  ADD CONSTRAINT "participants_transfer_rut_valid"
    CHECK
    (((transfer_rut ~ '^[1-9][0-9]{5,7}-[0-9K]$'::text) AND ("right"(transfer_rut, 1) = substr('0K987654321'::text, (1 + (((((((((3 * (substr(lpad(transfer_rut, 10, '0'::text), 1,
    1))::integer) + (2 * (substr(lpad(transfer_rut, 10, '0'::text), 2, 1))::integer)) + (7 * (substr(lpad(transfer_rut, 10, '0'::text), 3, 1))::integer)) +
    (6 * (substr(lpad(transfer_rut, 10, '0'::text), 4, 1))::integer)) + (5 * (substr(lpad(transfer_rut, 10, '0'::text), 5, 1))::integer)) +
    (4 * (substr(lpad(transfer_rut, 10, '0'::text), 6, 1))::integer)) + (3 * (substr(lpad(transfer_rut, 10, '0'::text), 7, 1))::integer)) +
    (2 * (substr(lpad(transfer_rut, 10, '0'::text), 8, 1))::integer)) % 11)), 1))));
