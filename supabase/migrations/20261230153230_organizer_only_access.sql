SET local check_function_bodies = off;

DROP POLICY "bills_delete" ON "public"."bills";

DROP POLICY "bills_insert" ON "public"."bills";

DROP POLICY "bills_select" ON "public"."bills";

DROP POLICY "bills_update" ON "public"."bills";

DROP POLICY "item_participants_delete" ON "public"."item_participants";

DROP POLICY "item_participants_insert" ON "public"."item_participants";

DROP POLICY "item_participants_select" ON "public"."item_participants";

DROP POLICY "items_delete" ON "public"."items";

DROP POLICY "items_insert" ON "public"."items";

DROP POLICY "items_select" ON "public"."items";

DROP POLICY "items_update" ON "public"."items";

DROP POLICY "participants_delete" ON "public"."participants";

DROP POLICY "participants_insert" ON "public"."participants";

DROP POLICY "participants_select" ON "public"."participants";

DROP POLICY "participants_update" ON "public"."participants";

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

CREATE POLICY "bills_organizer" ON "public"."bills"
  FOR ALL
  TO "authenticated"
  USING ((organizer_id = ( SELECT auth.uid() AS uid)))
  WITH CHECK ((organizer_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "item_participants_organizer" ON "public"."item_participants"
  FOR ALL
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM ((public.items i
     JOIN public.participants p ON ((p.bill_id = i.bill_id)))
     JOIN public.bills b ON ((b.bill_id = i.bill_id)))
  WHERE ((i.item_id = item_participants.item_id) AND (p.participant_id = item_participants.participant_id) AND (b.organizer_id = ( SELECT auth.uid() AS uid))))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM ((public.items i
     JOIN public.participants p ON ((p.bill_id = i.bill_id)))
     JOIN public.bills b ON ((b.bill_id = i.bill_id)))
  WHERE ((i.item_id = item_participants.item_id) AND (p.participant_id = item_participants.participant_id) AND (b.organizer_id = ( SELECT auth.uid() AS uid))))));

CREATE POLICY "items_organizer" ON "public"."items"
  FOR ALL
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.bills b
  WHERE ((b.bill_id = items.bill_id) AND (b.organizer_id = ( SELECT auth.uid() AS uid))))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.bills b
  WHERE ((b.bill_id = items.bill_id) AND (b.organizer_id = ( SELECT auth.uid() AS uid))))));

CREATE POLICY "participants_organizer" ON "public"."participants"
  FOR ALL
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.bills b
  WHERE ((b.bill_id = participants.bill_id) AND (b.organizer_id = ( SELECT auth.uid() AS uid))))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.bills b
  WHERE ((b.bill_id = participants.bill_id) AND (b.organizer_id = ( SELECT auth.uid() AS uid))))));

REVOKE ALL ON FUNCTION "public"."view_bill"(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."view_bill"(uuid) TO "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."view_bill"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."view_bill"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."view_bill"(uuid) TO "service_role";
