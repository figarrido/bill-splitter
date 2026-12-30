SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.new_bill_code()
  RETURNS text
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  code text := '';
  byte integer;
begin
  while length(code) < 12 loop
    byte := get_byte(uuid_send(gen_random_uuid()), 0);
    -- 228 is 4 x 57 characters: a higher byte would make the first ones likelier
    if byte < 228 then
      code := code || substr(alphabet, byte % 57 + 1, 1);
    end if;
  end loop;
  return code;
end
$function$;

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
        'assignee_ids', coalesce((select jsonb_agg(ip.participant_id) from public.item_participants ip where ip.item_id = i.item_id), '[]')
      ) order by i.created_at, i.item_id)
      from public.items i where i.bill_id = b.bill_id
    ), '[]')
  )
  from public.bills b
  where b.share_token = token
$function$;

CREATE OR REPLACE FUNCTION public.view_bill_by_code (
  bill_code text
)
  RETURNS jsonb
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  select public.view_bill(b.share_token) from public.bills b where b.code = bill_code
$function$;

REVOKE ALL ON FUNCTION "public"."new_bill_code"() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."new_bill_code"() TO "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."new_bill_code"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."new_bill_code"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."new_bill_code"() TO "service_role";

REVOKE ALL ON FUNCTION "public"."view_bill_by_code"(text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."view_bill_by_code"(text) TO "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."view_bill_by_code"(text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."view_bill_by_code"(text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."view_bill_by_code"(text) TO "service_role";

ALTER TABLE "public"."bills"
  ADD COLUMN "code" text NOT NULL DEFAULT public.new_bill_code();

CREATE UNIQUE INDEX bills_code_key ON public.bills USING btree (code);
