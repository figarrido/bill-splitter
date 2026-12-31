begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

-- Signs in as this user, or as a visitor with no session. Both settings: CI's database starts without the auth
-- service, and its older auth.uid() reads only request.jwt.claim.sub
create function pg_temp.sign_in(id text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when id is null then '' else json_build_object('sub', id)::text end, true);
  perform set_config('request.jwt.claim.sub', coalesce(id, ''), true);
  perform set_config('role', case when id is null then 'anon' else 'authenticated' end, true);
end $$;
-- Who had the fries, past the policies
create function pg_temp.had() returns text language sql security definer as $$
  select string_agg(p.name || ' ' || ip.units, ', ' order by p.name)
  from public.item_participants ip join public.participants p using (participant_id)
  where ip.item_id = 'a2000000-0000-0000-0000-000000000000'
$$;

insert into auth.users (id) values ('a0000000-0000-0000-0000-000000000000'), ('b0000000-0000-0000-0000-000000000000');
insert into public.bills (bill_id, name, code, share_token, organizer_id) values
  ('a1000000-0000-0000-0000-000000000000', 'Ana''s', 'AnaCode23456', 'a9000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000'),
  ('b1000000-0000-0000-0000-000000000000', 'Beto''s', 'BetoCode2345', 'b9000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000000');
insert into public.items (item_id, bill_id, name, price, quantity) values
  ('a2000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Papas', 4000, 3);
insert into public.participants (participant_id, bill_id, name) values
  ('a3000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Caro'),
  ('a4000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Dani'),
  ('b3000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'Eva');

-- As the app before units assigns: one each
insert into public.item_participants (item_id, participant_id) values ('a2000000-0000-0000-0000-000000000000', 'a3000000-0000-0000-0000-000000000000');
select is(pg_temp.had(), 'Caro 1', 'one unit unless stated');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')#>'{items,0,units}', '{}'::jsonb, 'which the view link does not mention');

-- The organizer
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
select lives_ok($$select public.set_item_participants('a2000000-0000-0000-0000-000000000000',
  '{a3000000-0000-0000-0000-000000000000,a4000000-0000-0000-0000-000000000000}', '{2,1}')$$, 'the organizer says who had how many');
select is(pg_temp.had(), 'Caro 2, Dani 1', 'and it replaces what was there');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')#>'{items,0,units}', '{"a3000000-0000-0000-0000-000000000000": 2}'::jsonb, 'the view link shows who had other than one');
select is(jsonb_array_length(public.view_bill('a9000000-0000-0000-0000-000000000000')#>'{items,0,assignee_ids}'), 2, 'and still everyone who had it, as the app before units reads it');

-- A failure leaves what was there
select throws_ok($$select public.set_item_participants('a2000000-0000-0000-0000-000000000000',
  '{a4000000-0000-0000-0000-000000000000,b3000000-0000-0000-0000-000000000000}', '{5,1}')$$, '42501', null, 'a participant of another bill is refused');
select is(pg_temp.had(), 'Caro 2, Dani 1', 'and nothing of that save stays');
select throws_ok($$select public.set_item_participants('a2000000-0000-0000-0000-000000000000', '{a4000000-0000-0000-0000-000000000000}', '{0}')$$, '23514', null, 'nobody has zero units');
select throws_ok($$select public.set_item_participants('a2000000-0000-0000-0000-000000000000',
  '{a3000000-0000-0000-0000-000000000000,a4000000-0000-0000-0000-000000000000}', '{1}')$$, '23502', null, 'nor a number missing');
select is(pg_temp.had(), 'Caro 2, Dani 1', 'and nothing of those saves stays either');

-- Anyone else
select pg_temp.sign_in('b0000000-0000-0000-0000-000000000000');
select throws_ok($$select public.set_item_participants('a2000000-0000-0000-0000-000000000000', '{a4000000-0000-0000-0000-000000000000}', '{1}')$$, '42501', null, 'another organizer can''t assign');
select throws_ok($$select public.set_item_participants('a2000000-0000-0000-0000-000000000000', '{}', '{}')$$, '42501', null, 'nor clear, and is told so');
select pg_temp.sign_in(null);
select throws_ok($$select public.set_item_participants('a2000000-0000-0000-0000-000000000000', '{}', '{}')$$, '42501', null, 'nor can a visitor');
reset role;
select ok(not has_function_privilege('anon', 'public.set_item_participants(uuid, uuid[], integer[], text, jsonb)', 'execute'), 'who can''t even call it');
select is(pg_temp.had(), 'Caro 2, Dani 1', 'nothing changed');

select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
select public.set_item_participants('a2000000-0000-0000-0000-000000000000', '{}', '{}');
select is(pg_temp.had(), null, 'the organizer clears it');

select * from finish();
rollback;
