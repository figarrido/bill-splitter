begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');

set local role authenticated;
-- CI's database starts without the auth service, whose newer auth.uid() reads request.jwt.claims
set local request.jwt.claims to '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
set local request.jwt.claim.sub to '11111111-1111-1111-1111-111111111111';
insert into public.bills (bill_id, name) values ('22222222-2222-2222-2222-222222222222', 'Signed in');
reset role;
select is(
  (select organizer_id from public.bills where bill_id = '22222222-2222-2222-2222-222222222222'),
  '11111111-1111-1111-1111-111111111111'::uuid,
  'a new bill records the signed-in user as its organizer'
);

set local request.jwt.claims to '';
set local request.jwt.claim.sub to '';
insert into public.bills (bill_id, name) values ('33333333-3333-3333-3333-333333333333', 'No session');
select is(
  (select organizer_id from public.bills where bill_id = '33333333-3333-3333-3333-333333333333'),
  null,
  'a bill created with no session has no organizer'
);

delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select results_eq(
  $$select organizer_id from public.bills where bill_id = '22222222-2222-2222-2222-222222222222'$$,
  $$values (null::uuid)$$,
  'deleting the organizer keeps the bill, so its view link still opens'
);

select * from finish();
rollback;
