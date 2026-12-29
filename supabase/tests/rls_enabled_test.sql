begin;
create extension if not exists pgtap with schema extensions;
select plan(2);

-- Tables come from the catalog, so a new one is covered without editing this file
create temporary view public_tables as
select relname, relrowsecurity
from pg_class
where relnamespace = 'public'::regnamespace
  and relkind in ('r', 'p');

select isnt_empty(
  'select relname from public_tables',
  'the migrations created tables in public'
);

select is_empty(
  'select relname from public_tables where not relrowsecurity',
  'row-level security is enabled on every public table'
);

select * from finish();
rollback;
