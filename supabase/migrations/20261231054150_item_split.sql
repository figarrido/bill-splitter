SET local check_function_bodies = off;

DROP FUNCTION "public"."set_item_participants"(uuid, uuid[], integer[]);

ALTER TABLE "public"."item_participants"
  ADD COLUMN "portions" integer[];

ALTER TABLE "public"."items"
  ADD COLUMN "split" text NOT NULL DEFAULT 'equal'::text;

CREATE OR REPLACE FUNCTION public.set_item_participants (
  item            uuid,
  participant_ids uuid[],
  units           integer[],
  split           text      DEFAULT NULL::text,
  portions        jsonb     DEFAULT '{}'::jsonb
)
  RETURNS void
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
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
$function$;

REVOKE ALL ON FUNCTION "public"."set_item_participants"(uuid, uuid[], integer[], text, jsonb) FROM PUBLIC, "anon";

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

ALTER TABLE "public"."item_participants"
  ADD CONSTRAINT "item_participants_portions_positive"
    CHECK (((cardinality(portions) > 0) AND (1 <= ALL (portions)) AND (999 >= ALL (portions)) AND (array_position(portions, NULL::integer) IS NULL)));

ALTER TABLE "public"."items"
  ADD CONSTRAINT "items_quantity_range" CHECK (((quantity >= 1) AND (quantity <= 999)));

ALTER TABLE "public"."items"
  ADD CONSTRAINT "items_split_known" CHECK ((split = ANY (ARRAY['equal'::text, 'units'::text, 'portions'::text])));

GRANT EXECUTE ON FUNCTION "public"."set_item_participants"(uuid, uuid[], integer[], text, jsonb) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."set_item_participants"(uuid, uuid[], integer[], text, jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_item_participants"(uuid, uuid[], integer[], text, jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_item_participants"(uuid, uuid[], integer[], text, jsonb) TO "service_role";


-- Written by hand: until now, units other than one were the only way to say an item was not split equally
update public.items i set split = 'units'
where exists (select 1 from public.item_participants ip where ip.item_id = i.item_id and ip.units <> 1);
