begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

-- Signs in as this user. Both settings: CI's database starts without the auth service, and its older auth.uid()
-- reads only request.jwt.claim.sub
create function pg_temp.sign_in(id text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', id)::text, true);
  perform set_config('request.jwt.claim.sub', id, true);
  perform set_config('role', 'authenticated', true);
end $$;

insert into auth.users (id) values ('a0000000-0000-0000-0000-000000000000'), ('b0000000-0000-0000-0000-000000000000');
insert into public.bills (bill_id, name, share_token, organizer_id) values
  ('a1000000-0000-0000-0000-000000000000', 'Ana''s', 'a9000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000'),
  ('a1100000-0000-0000-0000-000000000000', 'Ana''s other one', 'a9100000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000');
insert into public.participants (participant_id, bill_id, name) values
  ('a3000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Caro'),
  ('a4000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Dani'),
  ('a5000000-0000-0000-0000-000000000000', 'a1100000-0000-0000-0000-000000000000', 'Eva');
create function pg_temp.payer() returns uuid language sql security definer as $$
  select payer_id from public.bills where bill_id = 'a1000000-0000-0000-0000-000000000000'
$$;

select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
select is(pg_temp.payer(), null, 'a bill has no payer until somebody picks one');
select lives_ok($$update public.bills set payer_id = 'a3000000-0000-0000-0000-000000000000' where bill_id = 'a1000000-0000-0000-0000-000000000000'$$, 'the organizer picks a participant');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')->>'payer_id', 'a3000000-0000-0000-0000-000000000000', 'the view link shows who');
select throws_ok($$update public.bills set payer_id = 'a5000000-0000-0000-0000-000000000000' where bill_id = 'a1000000-0000-0000-0000-000000000000'$$, '23503', null, 'not a participant of another bill, even of the same organizer');
select throws_ok($$update public.bills set payer_id = 'a6000000-0000-0000-0000-000000000000' where bill_id = 'a1000000-0000-0000-0000-000000000000'$$, '23503', null, 'nor nobody');
select lives_ok($$delete from public.participants where participant_id = 'a4000000-0000-0000-0000-000000000000'$$, 'another participant is removed');
select is(pg_temp.payer(), 'a3000000-0000-0000-0000-000000000000', 'and the payer stays');
select lives_ok($$delete from public.participants where participant_id = 'a3000000-0000-0000-0000-000000000000'$$, 'the payer is removed');
select is(pg_temp.payer(), null, 'and the bill has no payer');
select is((select name from public.bills where bill_id = 'a1000000-0000-0000-0000-000000000000'), 'Ana''s', 'but is still there');

update public.bills set payer_id = 'a5000000-0000-0000-0000-000000000000' where bill_id = 'a1100000-0000-0000-0000-000000000000';
select pg_temp.sign_in('b0000000-0000-0000-0000-000000000000');
select is_empty('update public.bills set payer_id = null returning 1', 'nobody else changes the payer');
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
select lives_ok($$delete from public.bills where bill_id = 'a1100000-0000-0000-0000-000000000000'$$, 'a bill with a payer can be deleted');
select is_empty($$select 1 from public.participants where participant_id = 'a5000000-0000-0000-0000-000000000000'$$, 'with its participants');

select * from finish();
rollback;
