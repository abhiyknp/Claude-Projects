-- A customer's email change moves everything kept under the old address to the new one, and leaves invoices and others alone.
-- Run by tools/test-sql.sh after schema.sql. Any failed assert stops the run.
insert into auth.users (id, email, email_confirmed_at) values ('33333333-3333-3333-3333-333333333333', 'old@example.com', now()) on conflict do nothing;
insert into orders (id, data, status, phone, total) values
  ('BT-9001', '{"email":"old@example.com","contact":{"name":"Asha","phone":"+919876543210","email":"old@example.com"},"items":[]}', 'Placed', '+919876543210', 500),
  ('BT-9002', '{"email":"other@example.com","contact":{"name":"Other","email":"other@example.com"},"items":[]}', 'Placed', '+919800000000', 300)
  on conflict do nothing;
insert into points_log (email, delta, note) values ('old@example.com', 50, 'thank-you');
insert into profiles (email, name, phone) values ('old@example.com', 'Asha', '+919876543210'), ('new@example.com', 'Stale profile of the new address', '') on conflict do nothing;
insert into referrers (id, contact) values ('REF001', 'old@example.com') on conflict do nothing;
insert into customer_meta (contact, notes) values ('old@example.com', 'likes rose') on conflict do nothing;
insert into subscribers (contact, source) values ('old@example.com', 'footer') on conflict do nothing;
do $$ declare n int; begin
  -- an unconfirmed address moves nothing
  insert into auth.users (id, email, email_confirmed_at) values ('44444444-4444-4444-4444-444444444444', 'u1@example.com', null);
  insert into orders (id, data, status, phone, total) values ('BT-9003', '{"email":"u1@example.com","contact":{"email":"u1@example.com"},"items":[]}', 'Placed', '+919811111111', 100);
  update auth.users set email = 'u2@example.com' where id = '44444444-4444-4444-4444-444444444444';
  select count(*) into n from orders where data ->> 'email' = 'u1@example.com'; assert n = 1, 'an unconfirmed change moved the orders';
  -- the confirmed change
  update auth.users set email = 'New@Example.com' where id = '33333333-3333-3333-3333-333333333333';
  select count(*) into n from orders where data ->> 'email' = 'new@example.com' and data -> 'contact' ->> 'email' = 'new@example.com'; assert n = 1, 'the order did not move (email and contact email)';
  select count(*) into n from orders where data ->> 'email' = 'old@example.com'; assert n = 0, 'an order stayed under the old address';
  select count(*) into n from orders where data ->> 'email' = 'other@example.com'; assert n = 1, 'another customer''s order was touched';
  assert (select data -> 'contact' ->> 'name' from orders where id = 'BT-9001') = 'Asha', 'the rest of the order changed';
  select count(*) into n from points_log where email = 'new@example.com'; assert n = 1, 'Bud Points did not move';
  assert (select name from profiles where email = 'new@example.com') = 'Asha', 'the saved details did not move (or the stale profile won)';
  select count(*) into n from profiles where email = 'old@example.com'; assert n = 0, 'a profile stayed under the old address';
  select count(*) into n from referrers where contact = 'new@example.com'; assert n = 1, 'the referral link did not move';
  select count(*) into n from customer_meta where contact = 'new@example.com'; assert n = 1, 'the owner note did not move';
  select count(*) into n from subscribers where contact = 'old@example.com'; assert n = 1, 'a marketing sign-up was changed';
  -- the sign-in function now answers for the new address
  perform set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
  assert customer_email() = 'new@example.com', 'customer_email() does not give the new address';
end $$;
select 'change email checks passed';
