begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

-- Signs in as this user, or as a visitor with no session. Both settings: CI's database starts without the auth
-- service, and its older auth.uid() reads only request.jwt.claim.sub
create function pg_temp.sign_in(id text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when id is null then '' else json_build_object('sub', id)::text end, true);
  perform set_config('request.jwt.claim.sub', coalesce(id, ''), true);
  perform set_config('role', case when id is null then 'anon' else 'authenticated' end, true);
end $$;
-- How the fries are split and who had them, past the policies
create function pg_temp.had() returns text language sql security definer as $$
  select i.split || ': ' || coalesce(string_agg(p.name || ' ' || coalesce(ip.portions::text, ip.units::text), ', ' order by p.name), 'nobody')
  from public.items i left join public.item_participants ip using (item_id) left join public.participants p using (participant_id)
  where i.item_id = 'a2000000-0000-0000-0000-000000000000' group by i.split
$$;
-- Saves them, with Caro and Dani
create function pg_temp.save(units integer[], split text, portions jsonb) returns void language sql as $$
  select public.set_item_participants('a2000000-0000-0000-0000-000000000000',
    '{a3000000-0000-0000-0000-000000000000,a4000000-0000-0000-0000-000000000000}', units, split, portions)
$$;

insert into auth.users (id) values ('a0000000-0000-0000-0000-000000000000'), ('b0000000-0000-0000-0000-000000000000');
insert into public.bills (bill_id, name, share_token, organizer_id) values
  ('a1000000-0000-0000-0000-000000000000', 'Ana''s', 'a9000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000');
insert into public.items (item_id, bill_id, name, price, quantity) values
  ('a2000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Papas', 6000, 2);
insert into public.participants (participant_id, bill_id, name) values
  ('a3000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Caro'),
  ('a4000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Dani');
select is(pg_temp.had(), 'equal: nobody', 'an item is split equally unless stated');

select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
select pg_temp.save('{1,1}', 'units', '{}');
select is(pg_temp.had(), 'units: Caro 1, Dani 1', 'one each of its quantity is not the same as equally');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')#>>'{items,0,split}', 'units', 'and the view link says so');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')#>'{items,0,portions}', '{}'::jsonb, 'with no portions');

select pg_temp.save('{1,1}', 'portions', '{"a3000000-0000-0000-0000-000000000000": [1, 2], "a4000000-0000-0000-0000-000000000000": [2]}');
select is(pg_temp.had(), 'portions: Caro {1,2}, Dani {2}', 'somebody can share more than one portion');
select is(public.view_bill('a9000000-0000-0000-0000-000000000000')#>'{items,0,portions}',
  '{"a3000000-0000-0000-0000-000000000000": [1, 2], "a4000000-0000-0000-0000-000000000000": [2]}'::jsonb, 'the view link shows which');
select is(jsonb_array_length(public.view_bill('a9000000-0000-0000-0000-000000000000')#>'{items,0,assignee_ids}'), 2, 'and names each one once, as the app before portions reads it');

-- The quantity changes later
update public.items set quantity = 1;
select is(pg_temp.had(), 'portions: Caro {1,2}, Dani {2}', 'a lower quantity keeps who had what');

-- A failure leaves what was there
select throws_ok($$select pg_temp.save('{1,1}', 'thirds', '{}')$$, '23514', null, 'an unknown way is refused');
select throws_ok($$select pg_temp.save('{1,1}', 'portions', '{"a3000000-0000-0000-0000-000000000000": [0]}')$$, '23514', null, 'so is a portion before the first');
select throws_ok($$select pg_temp.save('{1,1}', 'portions', '{"a3000000-0000-0000-0000-000000000000": [1000]}')$$, '23514', null, 'and one after the most there can be');
select throws_ok($$update public.items set quantity = 1000 where item_id = 'a2000000-0000-0000-0000-000000000000'$$, '23514', null, 'nor can the quantity be more than its field takes');
select throws_ok($$select pg_temp.save('{1,0}', 'equal', '{}')$$, '23514', null, 'and nobody with zero units');
select throws_ok($$select pg_temp.save('{1}', 'units', '{}')$$, '23502', null, 'nor a number missing');
select throws_ok($$insert into public.item_participants (item_id, participant_id, portions) values ('a2000000-0000-0000-0000-000000000000', 'a3000000-0000-0000-0000-000000000000', '{null}')$$, '23514', null, 'nor a portion with no number');
select is(pg_temp.had(), 'portions: Caro {1,2}, Dani {2}', 'and nothing of those saves stays, the way included');

-- The app before this one, for as long as a deploy takes: it says no way
select public.set_item_participants(item => 'a2000000-0000-0000-0000-000000000000', participant_ids => '{a3000000-0000-0000-0000-000000000000,a4000000-0000-0000-0000-000000000000}', units => '{2,1}');
select is(pg_temp.had(), 'units: Caro 2, Dani 1', 'the app before ways: uneven units say it');
select public.set_item_participants(item => 'a2000000-0000-0000-0000-000000000000', participant_ids => '{a3000000-0000-0000-0000-000000000000}', units => '{1}');
select is(pg_temp.had(), 'equal: Caro 1', 'and one each is equally');

-- Anyone else
select pg_temp.sign_in('b0000000-0000-0000-0000-000000000000');
select throws_ok($$select pg_temp.save('{1,1}', 'units', '{}')$$, '42501', null, 'another organizer can''t change how it is split');
select pg_temp.sign_in(null);
select throws_ok($$select pg_temp.save('{1,1}', 'units', '{}')$$, '42501', null, 'nor can a visitor');
reset role;
select ok(not has_function_privilege('anon', 'public.set_item_participants(uuid, uuid[], integer[], text, jsonb)', 'execute'), 'who can''t even call it');
select is(pg_temp.had(), 'equal: Caro 1', 'nothing changed');

select * from finish();
rollback;
