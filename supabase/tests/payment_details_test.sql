begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

-- Signs in as this user. Both settings: CI's database starts without the auth service, and its older auth.uid()
-- reads only request.jwt.claim.sub
create function pg_temp.sign_in(id text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', id)::text, true);
  perform set_config('request.jwt.claim.sub', id, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.shown() returns jsonb language sql as $$
  select public.view_bill('a9000000-0000-0000-0000-000000000000')->'payment'
$$;

insert into auth.users (id) values ('a0000000-0000-0000-0000-000000000000'), ('b0000000-0000-0000-0000-000000000000');
insert into public.bills (bill_id, name, share_token, organizer_id) values
  ('a1000000-0000-0000-0000-000000000000', 'Ana''s', 'a9000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000');
insert into public.participants (participant_id, bill_id, name) values
  ('a3000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Caro'),
  ('a4000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Dani');

select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
select lives_ok($$update public.participants set payment_link = 'https://pay.example.com/caro?x=1', transfer_name = 'Carolina Soto', transfer_rut = '12345678-5',
  transfer_bank = 'Banco de Chile', transfer_account_type = 'checking', transfer_account_number = '0012345678', transfer_email = 'caro@example.com'
  where name = 'Caro'$$, 'the organizer writes how to pay a participant');

-- Who sees them
select is(pg_temp.shown(), 'null', 'the view link shows nothing without a payer');
update public.bills set payer_id = 'a4000000-0000-0000-0000-000000000000';
select is(pg_temp.shown()->>'transfer_rut', null, 'nor another participant''s details under the payer''s name');
select ok(public.view_bill('a9000000-0000-0000-0000-000000000000')::text !~ '12345678|caro@|pay\.example', 'nor anywhere else in what it returns');
update public.bills set payer_id = 'a3000000-0000-0000-0000-000000000000';
select set_config('role', 'anon', true);
select is(pg_temp.shown(), '{"payment_link": "https://pay.example.com/caro?x=1", "transfer_name": "Carolina Soto", "transfer_rut": "12345678-5", "transfer_bank": "Banco de Chile",
  "transfer_account_type": "checking", "transfer_account_number": "0012345678", "transfer_email": "caro@example.com"}', 'whoever has the link sees the payer''s');
select is_empty('select transfer_rut from public.participants', 'but reads no table');
select is_empty($$update public.participants set transfer_rut = null returning 1$$, 'nor changes one');
select pg_temp.sign_in('b0000000-0000-0000-0000-000000000000');
select is_empty('select transfer_rut from public.participants', 'another organizer reads none');
select is_empty($$update public.participants set transfer_account_number = '666' returning 1$$, 'nor changes any');

-- What fits in each
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000000');
create function pg_temp.sets(field text, value text) returns text language sql as $$
  select format('update public.participants set %I = %L where name = ''Dani''', field, value)
$$;
select lives_ok(pg_temp.sets('transfer_rut', rut), 'the RUT ' || rut) from unnest(array['11111111-1', '10000013-K', '7654321-6', '999999-K', '10000004-0']) rut;
select throws_ok(pg_temp.sets('transfer_rut', rut), '23514', null, 'not the RUT "' || rut || '"')
  from unnest(array['12345678-4', '10000013-1', '10000013-k', '12.345.678-5', '123456785', '012345678-5', '']) rut;
select lives_ok(pg_temp.sets('payment_link', link), 'the link ' || link) from unnest(array['https://fintoc.com', 'https://a.cl:8443/x@y']) link;
select throws_ok(pg_temp.sets('payment_link', link), '23514', null, 'not the link ' || left(link, 40))
  from unnest(array['http://fintoc.com', 'javascript:alert(1)', 'https://ana:key@fintoc.com', 'https://fintoc.com\@evil.com', 'https://', 'https://a.cl/ x', 'https://a.cl/' || repeat('x', 500)]) link;
select throws_ok(pg_temp.sets('transfer_account_number', number), '23514', null, 'not the account number "' || number || '"') from unnest(array['12-34', '', repeat('1', 21)]) number;
select throws_ok(pg_temp.sets('transfer_name', E'Ana\nRUT: 1-9'), '23514', null, 'a name is one line');
select throws_ok(pg_temp.sets('transfer_bank', E'BCI\nRUT: 1-9'), '23514', null, 'and so is a bank');
select throws_ok(pg_temp.sets('transfer_account_type', 'other'), '23514', null, 'an account is of a known type');
select throws_ok(pg_temp.sets('transfer_email', 'caro@example'), '23514', null, 'an email has a domain');

-- When they go
select lives_ok($$delete from public.participants where name = 'Caro'$$, 'the payer is removed');
select is(pg_temp.shown(), 'null', 'and their details with them');
update public.bills set payer_id = 'a4000000-0000-0000-0000-000000000000';
select is(pg_temp.shown()->>'transfer_name', null, 'the next payer has none of theirs');
select is((select count(*)::integer from public.participants where transfer_name is not null), 0, 'they are nowhere');

select * from finish();
rollback;
