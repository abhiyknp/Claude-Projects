# T-009: Gifting pages for every occasion and festival

- **Status:** active. Template, Owner view list and the first 14 pages (Christmas, New Year, Valentine's Day, Women's Day, Holi, Eid, Mother's Day and the seven life moments) are built and shown to the owner as a preview on 2026-12-05. They stay hidden from customers until the owner approves the words and switches each one on. Father's Day and Round 2 are not built.
- **Opened:** 2026-12-04
- **Area:** shop | owner view
- **Links:** `BACKLOG.md` T-009; design shown to and approved by the owner on 2026-12-04 (Diwali page: dark maroon opening with a gold button, six chosen pieces, three steps, a printed-note card, the occasion chips, a link to the Bulk page)

## Goal
Every occasion and festival below has its own page with the same premium design, its own words and its own chosen pieces. Pages stay open all year; the ones coming up in the next 6 weeks show first on the home page and the Gifting page. Contact on these pages is email and Instagram only (no WhatsApp).

## The final list (26 pages), built in two rounds
**Round 1, now (about 20 Dec 2026 to 20 Jun 2027), 15 pages:**
- Christmas · New Year · Valentine's Day · Women's Day · Holi · Eid · Mother's Day · Father's Day
- Life moments, all year: Wedding · Anniversary · Birthday · Housewarming · New baby · Get well · Thank you

**Round 2, for the following six months (about June to December 2027), 11 pages:**
- Raksha Bandhan (Rakhi) · Friendship Day · Ganesh Chaturthi · Teacher's Day · Navratri and Dussehra · Karwa Chauth · Dhanteras · Diwali · Bhai Dooj
- Seasonal, outside India's calendar: Halloween · Thanksgiving (shown only near their dates)

Dropped on request: Graduation, Retirement, and the regional festivals (Baisakhi, Guru Nanak Jayanti, Onam, Pongal, Lohri, Ugadi).

## How it works
- One list in the Owner view: name, link, season window (start and end date), headline, lead line, the pieces picked for it, and whether it is "seasonal only". Adding a festival later (global ones too) is one more row, no new code.
- Festival dates change every year. Claude fills the 2027 dates from reliable sources and shows the list to the owner to confirm; the owner can edit any date.
- The "Send it to someone else" parts already exist at checkout (their name and address, a note up to 200 characters, gift wrap, arrive-by date, and the choice to leave prices off the packing slip). The pages explain them and link to them.
- Wording: short, respectful lines; no invented traditions or religious claims; no burn-time, safety or "eco" claims. The owner approves a wording sheet before it goes on the site.

## Done when
- [ ] Round 1 (15 pages) is live with chosen pieces and approved wording; Round 2 follows in about June 2027
- [ ] The Owner view list works (add, edit, hide, reorder)
- [ ] Coming-up occasions appear first on the home page and the Gifting page
- [ ] Tests pass (name them); checked at 1280 px and 390 px

## Built so far (2026-12-05)
- Pages at `#occ-<name>` (for example `#occ-christmas`), one template: dark maroon opening with a gold button, six chosen pieces, three steps, a printed-note card, other occasions, Instagram and email (no WhatsApp).
- Owner view → Occasion pages: edit name, dates, headline, lead, the six pieces, the example note, and **Show on the website** (off by default, so nothing is public until approved). Saved in the `occList` setting; no SQL needed.
- Gifting page shows the occasions coming up in the next six weeks first, then every occasion; the home page "Moments" chips lead with them.
- Test: `tools/test-occasions.js` (in CI).
- Dates are worked out by the page each year (fixed days, 2nd Sunday of May, Eid from the Islamic calendar plus a day for India). Hindu lunar festivals come from `FEST_TABLE` (T-012). The owner can switch any occasion to dates set by hand.
- Owner to confirm: the words, the pieces chosen for each, and the dates. Holi 22 March 2027, Eid al-Fitr about 10 March 2027 and Eid al-Adha about 17 May 2027 (they follow the moon), Mother's Day 9 May 2027.

## Result
(To fill in when done.)
