begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

-- Signs in as this user, or as a visitor with no session. Both settings: CI's database starts without the auth
-- service, and its older auth.uid() reads only request.jwt.claim.sub
create function pg_temp.sign_in(id text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when id is null then '' else json_build_object('sub', id)::text end, true);
  perform set_config('request.jwt.claim.sub', coalesce(id, ''), true);
  perform set_config('role', case when id is null then 'anon' else 'authenticated' end, true);
end $$;

insert into auth.users (id) values ('a0000000-0000-0000-0000-000000000000'), ('b0000000-0000-0000-0000-000000000000');
insert into public.bills (bill_id, name, share_token, organizer_id) values
  ('a1000000-0000-0000-0000-000000000000', 'Ana''s', 'a9000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000');
insert into public.participants (participant_id, bill_id, name) values
  ('a3000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Caro');
create function pg_temp.settled() returns integer language sql security definer as $$
  select settled_amount from public.participants where participant_id = 'a3000000-0000-0000-0000-000000000000'
$$;

select is(pg_temp.settled(), null, 'nobody is settled until the organizer says so');

select pg_temp.sign_in('b0000000-0000-0000-0000-000000000000');
select is_empty('update public.participants set settled_amount = 5000 returning 1', 'another organizer does not settle them');
select pg_temp.sign_in(null);
select is_empty('update public.participants set settled_amount = 5000 returning 1', 'nor does whoever has only the view link');
select is(pg_temp.settled(), null, 'and nothing changed');

select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
select isnt_empty('update public.participants set settled_amount = 5000 returning 1', 'the organizer does');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')#>>'{participants,0,settled_amount}', '5000', 'the view link shows it');
select throws_ok('update public.participants set settled_amount = -1', '23514', null, 'an amount is never negative');
select lives_ok($$insert into public.participants (participant_id, bill_id, name) values ('a3000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Caro')
  on conflict (participant_id) do update set name = excluded.name$$, 'the edit screen saves the participant again');
select is(pg_temp.settled(), 5000, 'and they are still settled');

select pg_temp.sign_in(null);
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')#>>'{participants,0,settled_amount}', '5000', 'a visitor sees it too');
select is_empty('update public.participants set settled_amount = null returning 1', 'but does not take it back');
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
select isnt_empty('update public.participants set settled_amount = null returning 1', 'the organizer does');

select * from finish();
rollback;
