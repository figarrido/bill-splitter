SET local check_function_bodies = off;

ALTER TABLE "public"."item_participants"
  ADD COLUMN "units" integer NOT NULL DEFAULT 1;

CREATE OR REPLACE FUNCTION public.set_item_participants (
  item            uuid,
  participant_ids uuid[],
  units           integer[]
)
  RETURNS void
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
  -- Locked, so that two saves of one item go one after the other
  perform 1 from public.items i where i.item_id = item for update;
  if not found then
    raise exception 'no such item among your bills' using errcode = 'insufficient_privilege';
  end if;
  delete from public.item_participants ip where ip.item_id = item;
  insert into public.item_participants (item_id, participant_id, units)
    select item, had.participant_id, had.units from unnest(participant_ids, units) as had(participant_id, units);
end
$function$;

REVOKE ALL ON FUNCTION "public"."set_item_participants"(uuid, uuid[], integer[]) FROM PUBLIC, "anon";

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
    'is_organizer', coalesce(b.organizer_id = (select auth.uid()), false),
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object('participant_id', p.participant_id, 'name', p.name) order by p.created_at, p.participant_id)
      from public.participants p where p.bill_id = b.bill_id
    ), '[]'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'item_id', i.item_id, 'name', i.name, 'price', i.price, 'quantity', i.quantity,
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

ALTER TABLE "public"."item_participants"
  ADD CONSTRAINT "item_participants_units_positive" CHECK ((units >= 1));

GRANT EXECUTE ON FUNCTION "public"."set_item_participants"(uuid, uuid[], integer[]) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."set_item_participants"(uuid, uuid[], integer[]) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_item_participants"(uuid, uuid[], integer[]) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_item_participants"(uuid, uuid[], integer[]) TO "service_role";
