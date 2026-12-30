begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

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
  ('a1000000-0000-0000-0000-000000000000', 'Ana''s', 'a9000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000');

select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
-- As the app before discounts adds one
insert into public.items (item_id, bill_id, name, price) values ('a2000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Papas', 4000);
select results_eq('select discount_percentage, discount_amount from public.items', 'values (null::integer, null::integer)', 'an item has no discount unless stated');

select lives_ok('update public.items set discount_percentage = 0', 'a percentage can be 0');
select lives_ok('update public.items set discount_percentage = 100', 'and 100');
select throws_ok('update public.items set discount_percentage = 101', '23514', null, 'not more');
select throws_ok('update public.items set discount_percentage = -1', '23514', null, 'nor less than 0');
select throws_ok('update public.items set discount_amount = 500', '23514', null, 'an item has one discount: a percentage or an amount');
select lives_ok('update public.items set discount_percentage = null, discount_amount = 5000', 'an amount can be more than the item costs');
select throws_ok('update public.items set discount_amount = -1', '23514', null, 'but not negative');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')#>'{items,0,discount_amount}', '5000'::jsonb, 'the view link shows the amount');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')#>'{items,0,discount_percentage}', 'null'::jsonb, 'and the percentage, here none');

select pg_temp.sign_in('b0000000-0000-0000-0000-000000000000');
select is_empty('update public.items set discount_amount = 1 returning 1', 'nobody else sets one');
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
select lives_ok('update public.items set discount_amount = null', 'the organizer clears it');

select * from finish();
rollback;
