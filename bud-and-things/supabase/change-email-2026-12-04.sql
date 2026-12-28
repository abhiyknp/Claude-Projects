-- Lets a customer change their sign-in email in My account (run once in Supabase → SQL editor; safe to run again).
-- Also needs, in Supabase → Authentication: Providers → Email → "Secure email change" OFF, and the "Change email address" template to show the code: {{ .Token }}. See README.md.

-- A customer changes the email they sign in with. Supabase first sends a code to the NEW address (Auth → Providers → Email:
-- "Secure email change" off, and the "Change email address" template shows {{ .Token }}); only when that code is entered does
-- auth.users.email change, and this trigger then moves everything the shop keeps under the old address to the new one: orders,
-- Bud Points, saved details, review marks, referral link and owner notes. Invoices and bills are legal records of what was
-- issued, so they keep the address printed on them. Marketing sign-ups are what the person typed and are left alone.
create or replace function move_customer_email() returns trigger language plpgsql security definer set search_path = public as $$
declare o text := lower(old.email); n text := lower(new.email);
begin
  if o is null or n is null or o = n or new.email_confirmed_at is null then return new; end if;
  update orders set data = jsonb_set(data, '{email}', to_jsonb(n)) || case when data ? 'contact' then jsonb_build_object('contact', (data -> 'contact') || jsonb_build_object('email', n)) else '{}'::jsonb end
    where lower(data ->> 'email') = o;
  update points_log set email = n where lower(email) = o;
  update review_authors set email = n where lower(email) = o;
  delete from profiles where email = n and exists (select 1 from profiles where email = o);
  update profiles set email = n where email = o;
  update referrers set contact = n where lower(contact) = o and not exists (select 1 from referrers where contact = n);
  update customer_meta set contact = n where lower(contact) = o and not exists (select 1 from customer_meta where contact = n);
  update reminders set contact = n where lower(contact) = o;
  return new;
end $$;
drop trigger if exists move_customer_email on auth.users;
create trigger move_customer_email after update of email on auth.users for each row when (old.email is distinct from new.email) execute function move_customer_email();
