-- One-off (#14): gives every bill without an organizer to one user, so somebody can change them again.
-- Run it in the Supabase SQL editor, in two steps.
--
-- 1. Find the user id. In the browser that should own the bills, create a bill with a name nobody else uses,
--    put that name here and run only this query. It must return one row.
select organizer_id, name, created_at from public.bills where name = 'PUT THE NAME HERE';

-- 2. Put the id here and run only this statement. It returns the bills it assigned; a second run finds none.
--    An id that is not a user is refused by the foreign key.
update public.bills set organizer_id = 'PUT THE USER ID HERE' where organizer_id is null returning bill_id, name;
