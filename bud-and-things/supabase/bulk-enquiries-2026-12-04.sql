-- The Bulk page saves each enquiry (Owner view → Enquiries) and emails it to the shop inbox, with a thank-you email to the sender.
-- Run once in Supabase → SQL editor; safe to run again. Then redeploy the notify function.

-- Bulk, wedding and corporate enquiries (the Bulk page form): saved here, emailed to the shop inbox, and a thank-you email goes to the sender.
create table if not exists enquiries (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  kind text not null default 'Corporate gifts', name text not null, company text not null default '', email text not null, phone text not null default '',
  qty int not null check (qty between 1 and 100000), budget int not null default 0, needed_by date, city text not null default '', pin text not null default '',
  card text not null default '', message text not null default '', status text not null default 'New' check (status in ('New', 'Quoted', 'Won', 'Lost')),
  note text not null default '', updated_at timestamptz not null default now());
create index if not exists enquiries_status on enquiries (status, created_at desc);
alter table enquiries enable row level security;
drop policy if exists "owner" on enquiries; drop policy if exists "visitor" on enquiries;
create policy "owner" on enquiries for all using (is_owner()) with check (is_owner());
create policy "visitor" on enquiries for insert with check (status = 'New' and note = '' and length(name) between 1 and 80 and length(email) between 5 and 120 and length(company) <= 120 and length(message) <= 2000 and length(city) <= 60 and length(pin) <= 10 and length(card) <= 60 and length(kind) <= 40);
create or replace function enquiry_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare me text := client_key();
begin
  if is_owner() then return new; end if;
  new.id := gen_random_uuid(); new.created_at := now(); new.updated_at := now(); new.status := 'New'; new.note := '';
  new.name := trim(new.name); new.company := trim(new.company); new.email := lower(trim(new.email)); new.message := trim(new.message);
  if new.email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'bad_contact'; end if;
  new.phone := coalesce(norm_phone(new.phone), '');
  if new.qty < cfg_num('bulkMin', 50) then raise exception 'bad_qty'; end if;
  perform hit('enquiry', me, 3, '1 hour'); perform hit('enquiry', 'site', 100, '1 hour');
  return new;
end $$;
drop trigger if exists enquiry_guard on enquiries;
create trigger enquiry_guard before insert on enquiries for each row execute function enquiry_guard();
create or replace function enquiry_in() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform queue_note('enquiry', 'email', shop_inbox(), 'enquiry:' || new.id, null, jsonb_build_object('name', new.name, 'company', new.company, 'email', new.email, 'phone', new.phone, 'kind', new.kind, 'qty', new.qty, 'budget', new.budget, 'needed_by', new.needed_by, 'city', new.city, 'pin', new.pin, 'card', new.card, 'message', left(new.message, 1500)));
  perform queue_note('enquiry_ack', 'email', new.email, 'enquiry_ack:' || new.id, null, jsonb_build_object('name', new.name, 'qty', new.qty, 'needed_by', new.needed_by));
  return new;
end $$;
drop trigger if exists enquiry_in on enquiries;
create trigger enquiry_in after insert on enquiries for each row execute function enquiry_in();
