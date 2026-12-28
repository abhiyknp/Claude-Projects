-- Feedback from visitors (the "Tell us how we did" form on the Help page, and the one-tap stars after an order).
-- Run this once in Supabase → SQL Editor. Visitors can only add a row; only the owner can read, change or delete rows.
-- Each message is emailed to the shop inbox (the notify function needs the new "feedback" email: deploy `notify` again).
create table if not exists feedback (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  topic text not null default 'Other' check (topic in ('Product', 'Website', 'Delivery', 'Other')),
  rating int check (rating between 1 and 5), message text not null default '', email text not null default '', page text not null default '',
  status text not null default 'New' check (status in ('New', 'Done')), note text not null default '', updated_at timestamptz not null default now(),
  check (rating is not null or length(message) >= 5));
create index if not exists feedback_status on feedback (status, created_at desc);
alter table feedback enable row level security;
drop policy if exists "owner" on feedback; drop policy if exists "visitor" on feedback;
create policy "owner" on feedback for all using (is_owner()) with check (is_owner());
create policy "visitor" on feedback for insert with check (status = 'New' and note = '' and length(message) <= 2000 and length(email) <= 120 and length(page) <= 60);
create or replace function feedback_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare me text := client_key();
begin
  if is_owner() then return new; end if;
  new.id := gen_random_uuid(); new.created_at := now(); new.updated_at := now(); new.status := 'New'; new.note := '';
  new.message := trim(new.message); new.email := lower(trim(new.email)); new.page := trim(new.page);
  if new.email <> '' and new.email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'bad_contact'; end if;
  perform hit('feedback', me, 5, '1 hour'); perform hit('feedback', 'site', 200, '1 hour');
  return new;
end $$;
drop trigger if exists feedback_guard on feedback;
create trigger feedback_guard before insert on feedback for each row execute function feedback_guard();
create or replace function feedback_in() returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- a one-tap high rating with no words is not worth an email; everything else is
  if new.message <> '' or coalesce(new.rating, 0) <= 3 then
    perform queue_note('feedback', 'email', shop_inbox(), 'feedback:' || new.id, null, jsonb_build_object('topic', new.topic, 'rating', new.rating, 'message', new.message, 'email', new.email, 'page', new.page));
  end if;
  return new;
end $$;
drop trigger if exists feedback_in on feedback;
create trigger feedback_in after insert on feedback for each row execute function feedback_in();
