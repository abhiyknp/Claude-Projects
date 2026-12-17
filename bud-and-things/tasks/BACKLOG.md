# BUD & THINGS backlog

Taken from `../../audit/legal/TODO.md`, `../../audit/26_MASTER_FINDINGS_REGISTER.md` and
`../../audit/28_CLOSEOUT_STATUS.md` (state as of 2026-11-05). Add new requests at the top of "Claude can do".

## Claude can do (code or docs)
| ID | Task | Source | Notes |
|---|---|---|---|
| T-014 | **Speed: festive images and photo sizes.** The festive art in `prototype/assets/festive` is 3.5 MB, more than the whole app script; re-save it smaller or serve it from Cloudinary with `f_auto,q_auto` and a width. Check every product photo is asked for at the size it is shown, check how many fonts load, and measure on an emulated slow phone before and after. Needs the Cloudinary host allowed for the session, or a PageSpeed report from the owner | speed, owner request 2026-12-13 | Claude, to do |
| T-016 | **UX/CX audit, 16 Dec 2026 (phone walk of the live shop, a full local run, and one live test order).** Built in the UX/CX fixes pull request: welcome gift no longer covers the cart, checkout or sign-in; checkout opens on UPI QR; the payment step waits for the courier price (no estimated total, the amount shown is the amount charged); the agree tick-box error sits under the box; account page says when an order waits for payment; 44 px touch areas and a 13 px label floor on phones; festive pictures no longer use blocked inline handlers; checkout steps stay on one line on phones; the spotlight no longer repeats a Most loved piece; "How it arrives" is hidden until packaging photos exist. Still open and needs the Owner: (1) guest checkout (sign-in is required before paying; biggest conversion risk; needs a database change); (2) the 7 pieces with no photo show a room picture marked "Photo coming soon" (hide them or use a plain placeholder); (3) tall phone versions of the posters; (4) the first phone screen has no product on it (offer strip, garland, poster); (5) check the order emails (order received, payment confirmed, shipped) and the live test order BT-1047-E17643 (cancel it); (6) test the Razorpay path in test mode. | UX/CX audit | Claude |
| T-015 | **All images from Cloudinary.** 48 of 55 pieces have a Cloudinary photo; the other 7 (jt-003, diy-001, st-001 to st-005) fall back to repo copies and need photos uploaded in Owner view. The design images (festive, placeholders, silk, pack box and pouch, patterns, about 5 MB) are still served from the site; move them to Cloudinary, point the site at them, then remove the repo copies in `catalogue/img` and `prototype/assets/catalogue` once nothing uses them | owner request 2026-12-13 | Claude (code), owner (upload) |
| T-012 | **Festival dates table:** the page works out Christmas, New Year, Valentine's, Women's Day, Mother's Day and Eid by itself every year. Hindu festivals (Holi now; Diwali, Rakhi, Navratri and the rest in Round 2) follow a lunar calendar, so their dates sit in `FEST_TABLE` in `prototype/index.html`. Add each new year's dates from a panchang once a year (Holi 2028 is missing). Until a year is added the page says "date to be confirmed". | Owner request 2026-12-05 | Claude, once a year |
| T-011 | **Owner to supply photos:** real photos of each ready-made pair (candle + object together) for the home "Ready-to-give pairs" section. It is hidden for now; when the photos are in, switch it on in Owner view → Settings → Home. | Owner request 2026-12-05 | Owner |
| T-013 | **Reminder set for 1 April 2027 (Owner owns):** Father's Day page (about May), Round 2 occasion pages (about June), yearly Hindu festival dates table (T-012). Do not start without the Owner's word. | Owner 2026-12-06 | Owner |
| T-010 | **Owner to supply photos:** real packaging photos (box, hang tag, care card, wax seal, wrapped gift) for the home page "How it arrives" section and the product page. Until they are uploaded in Owner view → Photos & videos (role Packaging) the section stays hidden. Also: a better photo for Cocoa Bites (replace the indoor one), and a photo of its own for each journal story. | Owner request 2026-12-05 | Owner | 
| T-008 | **Priority next:** staging environment: build and test every change on a staging site first (own test database and Razorpay test mode), then publish to budandthings.com only after the owner approves. Plan and owner steps: `active/T-008-staging-environment.md` | owner request 2026-12-04 | Start once launch week has settled |
| T-009 | Gifting pages for every occasion and festival: 26 pages in two rounds. Round 1 (about 20 Dec 2026 to 20 Jun 2027, 15 pages): Christmas, New Year, Valentine's, Women's Day, Holi, Eid, Mother's Day, Father's Day and the all-year life moments. Round 2 (the six months after): Rakhi, Friendship Day, Ganesh Chaturthi, Teacher's Day, Navratri and Dussehra, Karwa Chauth, Dhanteras, Diwali, Bhai Dooj, Halloween, Thanksgiving. Plan: `active/T-009-occasion-pages.md` | owner request 2026-12-04 | Design approved; build next |
| T-001 | Mobile load time fix for the live home page. 2026-11-18: measured on an emulated slow phone, first screen was about 3.7 s because the Coming soon screen was drawn by the 510 KB app script. Fix 1 done in `tools/prerender-soon.js` (draws that screen into the built page: about 1.5 s, same look); fix 2 (load Owner-view code only on `#admin`) **dropped 2026-12-13**: the Owner code is about 134 KB of the 744 KB app script (18%), uses 110 shared names and touches every Owner tab, and saves only about 0.15 to 0.25 s on a slow phone, so it is not worth the risk | F-19 | Needs the owner's phone Lighthouse result to confirm on a real phone |
| T-002 | Update policies and Pack details after the CA answers | F-14, legal TODO | Waiting on the CA |
| T-005 | Add lint and a vendor CVE check to CI | F-10, F-17 | |
| T-006 | Sitemap lists products after launch | F-20 | When Coming soon is turned off |
| T-007 | Independent audit re-run: done 2026-12-06, see `audit/AUDIT_2026-12-06.md` (one bug found and fixed; the rest waits on the CA and the owner). Re-run again after the CA replies. | audit | Claude, later |

## Needs the owner
| ID | Task | Source |
|---|---|---|
| O-001 | Send the CA email with the review pack | legal TODO |
| O-002 | Send the licence enquiries (labour, Greater Noida Authority, fire, RWA) | legal TODO |
| O-003 | Live shop test rows 13 (Shiprocket label), 16 (policy details filled) and 17 (turn off Coming soon) | F-21, owner-pack/03 |
| O-004 | Turn on owner two-step and set a new preview code | F-07, F-08 |
| O-005 | Weekly backup export until Supabase Pro (at about 50 orders or launch day) | F-12 |
| O-006 | Burn tests per product, plus the safety, cost and batch records | owner-pack/templates |
| O-007 | Raise HSTS to 6 months after a week with no problems | F-06/F-18 |
| O-008 | Fragrance SDS and IFRA certificate, product liability insurance quote, trademark | legal TODO |
| O-009 | Final product photos to replace the temporary sheet images; original logo files | README |
