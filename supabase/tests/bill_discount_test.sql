begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- Signs in as this user. Both settings: CI's database starts without the auth service, and its older auth.uid()
-- reads only request.jwt.claim.sub
create function pg_temp.sign_in(id text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', id)::text, true);
  perform set_config('request.jwt.claim.sub', id, true);
  perform set_config('role', 'authenticated', true);
end $$;

insert into auth.users (id) values ('a0000000-0000-0000-0000-000000000000'), ('b0000000-0000-0000-0000-000000000000');

select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
-- As the app before discounts creates one
insert into public.bills (name, share_token) values ('Ana''s', 'a9000000-0000-0000-0000-000000000000');
select results_eq('select discount_percentage, discount_amount, discount_cap from public.bills', 'values (null::integer, null::integer, null::integer)', 'a bill has no discount unless stated');

select lives_ok('update public.bills set discount_percentage = 100', 'a percentage can be 100');
select throws_ok('update public.bills set discount_percentage = 101', '23514', null, 'not more');
select throws_ok('update public.bills set discount_percentage = -1', '23514', null, 'nor less than 0');
select throws_ok('update public.bills set discount_amount = 500', '23514', null, 'a bill has one discount: a percentage or an amount');
select lives_ok('update public.bills set discount_percentage = 30, discount_cap = 10000', 'a percentage can have a cap');
select throws_ok('update public.bills set discount_cap = -1', '23514', null, 'which is not negative');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')->'discount_percentage', '30'::jsonb, 'the view link shows the percentage');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')->'discount_cap', '10000'::jsonb, 'and its cap');
select throws_ok('update public.bills set discount_percentage = null, discount_amount = 5000', '23514', null, 'an amount has no cap');
select lives_ok('update public.bills set discount_percentage = null, discount_amount = 5000, discount_cap = null', 'an amount can replace the percentage and its cap');
select throws_ok('update public.bills set discount_amount = -1', '23514', null, 'an amount is not negative');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')->'discount_amount', '5000'::jsonb, 'the view link shows the amount');

select pg_temp.sign_in('b0000000-0000-0000-0000-000000000000');
select is_empty('update public.bills set discount_amount = 1 returning 1', 'nobody else sets one');
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
select lives_ok('update public.bills set discount_amount = null', 'the organizer clears it');

select * from finish();
rollback;
