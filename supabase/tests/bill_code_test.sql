begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

create temporary table codes as select public.new_bill_code() as code from generate_series(1, 1000);
select is((select count(distinct code) from codes), 1000::bigint, 'a thousand codes are all different');
select is_empty('select code from codes where length(code) <> 12', 'each has 12 characters');
select is(
  (select string_agg(c, '' order by c collate "C") from (select distinct regexp_split_to_table(code, '') c from codes) used),
  '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz',
  'they use every letter and digit but the look-alikes 0, O, 1, l and I'
);

insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated;
-- CI's database starts without the auth service, whose newer auth.uid() reads request.jwt.claims
set local request.jwt.claims to '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
set local request.jwt.claim.sub to '11111111-1111-1111-1111-111111111111';
select lives_ok($$insert into public.bills (name) values ('One'), ('Two')$$, 'an organizer creates bills without giving a code');
select is(
  (select count(distinct code) from public.bills where length(code) = 12), 2::bigint,
  'and each gets its own'
);
select throws_ok(
  $$update public.bills set code = (select code from public.bills where name = 'One') where name = 'Two'$$,
  '23505', null, 'two bills never share a code'
);
select throws_ok($$update public.bills set code = null$$, '23502', null, 'and no bill goes without one');

select * from finish();
rollback;
