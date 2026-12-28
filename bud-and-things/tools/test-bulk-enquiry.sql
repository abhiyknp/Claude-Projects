-- A visitor's bulk enquiry: cleaned up, held to the owner's minimum, rate limited, saved as New, and two emails are queued
-- (one to the shop inbox, a thank-you to the sender). Run by tools/test-sql.sh after schema.sql. Any failed assert stops the run.
grant insert on enquiries to anon;
insert into settings (key, value) values ('bulkMin', '50') on conflict (key) do update set value = excluded.value;
do $$ declare r record; n int; stopped boolean := false; begin
  perform set_config('request.headers', '{"x-real-ip":"10.1.1.1"}', true);
  set local role anon;
  -- too few pieces
  begin insert into enquiries (name, email, qty) values ('Asha', 'asha@example.com', 10); assert false, 'a small quantity was accepted'; exception when others then assert sqlerrm = 'bad_qty', 'wrong error for a small quantity: ' || sqlerrm; end;
  -- a bad email
  begin insert into enquiries (name, email, qty) values ('Asha', 'not-an-email', 60); assert false, 'a bad email was accepted'; exception when others then assert sqlerrm = 'bad_contact', 'wrong error for a bad email: ' || sqlerrm; end;
  -- a good one: tidied, set to New, and a visitor cannot choose the status or write a note
  insert into enquiries (name, company, email, phone, qty, budget, city, pin, kind, status, note) values ('  Asha Rao ', ' Rao & Co ', ' ASHA@Example.com ', '9876543210', 60, 499, 'Noida', '201318', 'Corporate gifts', 'Won', 'sneaky')
    ;
  reset role;
  select * into r from enquiries where email = 'asha@example.com';
  assert r.name = 'Asha Rao' and r.company = 'Rao & Co', 'the name and company were not trimmed';
  assert r.status = 'New' and r.note = '', 'a visitor set the status or the note (' || r.status || ')';
  assert r.phone = '+919876543210', 'the mobile number was not made +91: ' || r.phone;
  select count(*) into n from notifications where event = 'enquiry' and recipient = shop_inbox(); assert n = 1, 'the shop inbox was not told';
  select count(*) into n from notifications where event = 'enquiry_ack' and recipient = 'asha@example.com'; assert n = 1, 'the sender got no thank-you';
  -- the same connection is stopped after 3 an hour
  set local role anon;
  insert into enquiries (name, email, qty) values ('B', 'b@example.com', 60);
  insert into enquiries (name, email, qty) values ('C', 'c@example.com', 60);
  begin insert into enquiries (name, email, qty) values ('D', 'd@example.com', 60); exception when others then stopped := sqlerrm = 'too_many_requests'; end;
  reset role;
  assert stopped, 'a connection can send more than 3 enquiries an hour';
  -- visitors cannot read them
  grant select on enquiries to anon;
  set local role anon; select count(*) into n from enquiries; reset role; assert n = 0, 'a visitor can read the enquiries';
end $$;
select 'bulk enquiry checks passed';
