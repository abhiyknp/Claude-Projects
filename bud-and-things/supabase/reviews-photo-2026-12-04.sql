-- Real reviews with the customer's photo and a note that they agreed (Owner view → Reviews → Add a review by hand).
-- Run once in Supabase → SQL editor; safe to run again.
alter table reviews add column if not exists photo text;
alter table reviews add column if not exists consent text;
-- visitors still cannot set a photo or the permission note; only the owner can
drop policy if exists "visitor" on reviews;
create policy "visitor" on reviews for insert with check (not published and photo is null and consent is null and length(name) between 1 and 60 and length(body) between 1 and 1500 and length(product_id) < 60);
