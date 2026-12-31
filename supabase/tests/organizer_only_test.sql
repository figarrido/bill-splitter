begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

-- Signs in as this user, or as a visitor with no session. Both settings: CI's database starts without the auth
-- service, and its older auth.uid() reads only request.jwt.claim.sub
create function pg_temp.sign_in(id text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when id is null then '' else json_build_object('sub', id)::text end, true);
  perform set_config('request.jwt.claim.sub', coalesce(id, ''), true);
  perform set_config('role', case when id is null then 'anon' else 'authenticated' end, true);
end $$;
-- How many rows a write reaches: a policy hides a row, it raises no error
create function pg_temp.touched(statement text) returns bigint language plpgsql as $$
declare n bigint;
begin
  execute statement;
  get diagnostics n = row_count;
  return n;
end $$;

-- Ana's and Beto's bills, one item and one participant each
insert into auth.users (id) values ('a0000000-0000-0000-0000-000000000000'), ('b0000000-0000-0000-0000-000000000000');
insert into public.bills (bill_id, name, share_token, code, organizer_id) values
  ('a1000000-0000-0000-0000-000000000000', 'Ana''s', 'a9000000-0000-0000-0000-000000000000', 'AnaCode23456', 'a0000000-0000-0000-0000-000000000000'),
  ('b1000000-0000-0000-0000-000000000000', 'Beto''s', 'b9000000-0000-0000-0000-000000000000', 'BetoCode2345', 'b0000000-0000-0000-0000-000000000000');
insert into public.items (item_id, bill_id, name, price, quantity) values
  ('a2000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Schop', 4000, 2),
  ('b2000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'Agua', 1500, 1);
insert into public.participants (participant_id, bill_id, name) values
  ('a3000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Caro'),
  ('b3000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'Dani');
insert into public.item_participants values
  ('a2000000-0000-0000-0000-000000000000', 'a3000000-0000-0000-0000-000000000000'),
  ('b2000000-0000-0000-0000-000000000000', 'b3000000-0000-0000-0000-000000000000');

-- The organizer: their own bill, and nothing else
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
select results_eq('select name from public.bills', $$values ('Ana''s')$$, 'an organizer reads only their bills');
select results_eq('select name from public.items', $$values ('Schop')$$, 'and only their items');
select results_eq('select name from public.participants', $$values ('Caro')$$, 'and only their participants');
select is((select count(*) from public.item_participants), 1::bigint, 'and only their assignments');
select is(pg_temp.touched($$update public.bills set name = 'x'$$), 1::bigint, 'an update reaches only their bills');
select is(pg_temp.touched($$update public.items set price = 1$$), 1::bigint, 'and only their items');
select lives_ok($$insert into public.items (bill_id, name) values ('a1000000-0000-0000-0000-000000000000', 'Tabla')$$, 'they add items to their bill');
select lives_ok($$insert into public.participants (bill_id, name) values ('a1000000-0000-0000-0000-000000000000', 'Eva')$$, 'and participants');
select throws_ok($$insert into public.items (bill_id, name) values ('b1000000-0000-0000-0000-000000000000', 'x')$$, '42501', null, 'not items to somebody else''s');
select throws_ok($$insert into public.participants (bill_id, name) values ('b1000000-0000-0000-0000-000000000000', 'x')$$, '42501', null, 'nor participants');
select throws_ok($$insert into public.item_participants values ('a2000000-0000-0000-0000-000000000000', 'b3000000-0000-0000-0000-000000000000')$$, '42501', null, 'nor assign their item to a participant of another bill');
select throws_ok($$insert into public.bills (name, organizer_id) values ('x', 'b0000000-0000-0000-0000-000000000000')$$, '42501', null, 'nor create a bill in somebody else''s name');
select throws_ok($$update public.bills set organizer_id = 'b0000000-0000-0000-0000-000000000000'$$, '42501', null, 'nor give theirs away');

-- A visitor with no session
select pg_temp.sign_in(null);
select is((select count(*) from public.bills) + (select count(*) from public.items) + (select count(*) from public.participants)
  + (select count(*) from public.item_participants), 0::bigint, 'a visitor reads no table');
select is(pg_temp.touched('delete from public.bills') + pg_temp.touched('delete from public.items')
  + pg_temp.touched('delete from public.participants') + pg_temp.touched('delete from public.item_participants'), 0::bigint, 'and deletes nothing');
select throws_ok($$insert into public.bills (name) values ('x')$$, '42501', null, 'nor creates a bill');

-- The view link
select is(public.view_bill('b9000000-0000-0000-0000-000000000000')->>'name', 'Beto''s', 'with the token, a visitor sees the bill');
select is((public.view_bill('b9000000-0000-0000-0000-000000000000')->>'created_at')::timestamptz, now(), 'and when it was made');
select is(public.view_bill('b9000000-0000-0000-0000-000000000000')#>>'{items,0,assignee_ids,0}', 'b3000000-0000-0000-0000-000000000000', 'and who had each item');
select is(public.view_bill('b9000000-0000-0000-0000-000000000000')->>'is_organizer', 'false', 'without being its organizer');
select ok(public.view_bill('b9000000-0000-0000-0000-000000000000')::text not like '%b0000000-%', 'nor learning who is');
select is(public.view_bill('b9000000-0000-0000-0000-00000000000f'), null, 'an unknown token gives nothing');
select is(public.view_bill('b9000000-0000-0000-0000-000000000000')->>'code', 'BetoCode2345', 'an old token leads to the code');
select is(public.view_bill_by_code('BetoCode2345'), public.view_bill('b9000000-0000-0000-0000-000000000000'), 'and the code shows the same bill');
select is(public.view_bill_by_code('BetoCode2345')->>'is_organizer', 'false', 'without being its organizer');
select ok(public.view_bill_by_code('BetoCode2345')::text not like '%b0000000-%', 'nor learning who is');
select is(public.view_bill_by_code('BetoCode2346'), null, 'an unknown code gives nothing');
select is(public.view_bill_by_code('betocode2345'), null, 'nor does the code in another case');
select pg_temp.sign_in('b0000000-0000-0000-0000-000000000000');
select is(public.view_bill('b9000000-0000-0000-0000-000000000000')->>'is_organizer', 'true', 'the organizer is told so');
select is(public.view_bill_by_code('BetoCode2345')->>'is_organizer', 'true', 'by the code too');
select is_empty($$select 1 from public.bills where code = 'AnaCode23456'$$, 'but another''s code gives them no table row');

reset role;
select is((select provolatile from pg_proc where oid = 'public.view_bill(uuid)'::regprocedure), 's', 'the function is stable, so Postgres refuses any write in it');
select is((select provolatile from pg_proc where oid = 'public.view_bill_by_code(text)'::regprocedure), 's', 'and so is the one that takes a code');

select * from finish();
rollback;
