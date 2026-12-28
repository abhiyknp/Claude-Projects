# Bug register (Phase 1, 2026-12-20)
Only items with evidence. **Status column updated 2026-12-22** (checked against `main` at 175dcc2 and the live site). Owner column: A = Anuj (code), Ab = Abhishek (business), As = Ashi (brand/policy).
Severity: P0 critical, P1 high, P2 medium, P3 low (see master instruction, Part 8). Evidence: L = live read-only check, C = code reading, T = local test run.

| ID | Module | Title | Sev | Evidence | Expected | Actual | Suggested fix | Owner | Status |
|---|---|---|---|---|---|---|---|---|---|
| BT-001 | Delivery | Estimate ignores packing time and contradicts /shipping/ | P1 | L + C (index.html:5358) | One honest window (packing + transit) everywhere | PDP says 25–28 Dec on 20 Dec (today+5..+8); /shipping/ implies 5–10 days | Owner sets dispatch, transit, cutoffs; compute estimate from both; show last-order date on strap | Ab, A | Fixed (#205). Live 21 Dec: "packed the same day, 3 to 4 working days" |
| BT-002 | Policies | "Template… have it checked by a legal adviser" note live on 4 policy pages | P1 | L | Reviewed policies, no draft notice | Note visible on /shipping/, /privacy/, /terms/, /refunds/ | Owner clears `legal.note` when CA review is done (backlog T-002) | Ab, As | Fixed (#205). Note gone on live. Legal review by the CA is a separate owner item |
| BT-003 | Errors | Default GitHub 404 page | P2 | L | Branded 404 with menu/search | "Page not found · GitHub Pages" | Add `404.html` to the Pages build | A | Fixed (#206). Live 22 Dec: branded 404 |
| BT-004 | PDP | "Size 170 g" and "Weight 170 g" both shown | P3 | L + C (index.html:3065) | One line | Duplicate | Hide Size when equal to Weight | A | Fixed (#208) |
| BT-005 | Shop | Type chips duplicate category tabs | P3 | L | One set of chips | Two sets with near-same names | Decide: merge or relabel | Ab, A | Fixed (#209, Option A). Live 22 Dec |
| BT-006 | Performance | No width/height on images (54 of 54 on home) | P2 | L | Reserved space, no layout shift | None set | Add dimensions or aspect-ratio in image helper | A | Open. Needs Lighthouse with photos reachable (Anuj) |
| BT-007 | Performance | 13 hero slides | P3 | L | 3–5 slides (reporter); owner setting says up to 8 | 13 dots | Check what adds slides beyond 8; owner picks count | Ab, A | Open: 13 slides still on live. Owner decides the number |
| BT-008 | Header | No brand name/logo in the 360–390 px header | P3 | L | Brand visible | Icons only | Owner decision; add compact logo | As, A | Withdrawn as unproven: the logo is a Cloudinary picture my sandbox cannot load. Check on a real phone |
| BT-009 | SEO | PDP title has no category/scent word; /shipping/ meta description is the generic home text | P3 | L | Specific titles/descriptions | Generic | Owner edits in Search & links; default title pattern in build | Ab, A | Partly: descriptions handled in #208; product titles still have no category or scent word (owner, Search & links) |
| BT-010 | SEO | Occasion pages only at `/#occ-…`; not in sitemap | P2 | L | Real URLs for occasion pages | Hash URLs | Extend build-real-links.js (backlog T-009 covers occasion pages) | A | Open: occasion pages still on hash addresses |
| BT-011 | Content | "Photo coming soon" tiles on /gifting/ and 3 on /journal/; journal has no dates/authors | P2 | L | Real photos or hidden tile | Placeholder tiles | Owner supplies photos (T-010) or hide | Ab, As | Partly: /gifting/ tiles gone (#206); /journal/ still has 3 (owner photos) |
| BT-012 | Content | /story/ has no founder photo or words | P2 | L + C | Founder intro | Missing (placeholder text hidden) | Ashi supplies photo and words | As | Open (Ashi: photo and words) |
| BT-013 | Docs | CLAUDE.md says index.html ~5,300 lines; it is 6,752 | P3 | C | Accurate map | Stale | Update CLAUDE.md | A | Fixed (#208) |
| BT-014 | Infra | `/favicon.ico` is 404 at site root | P3 | L | Icon file at root | 404 (page links an icon, so tabs are fine) | Copy favicon.ico to root in the build | A | Fixed (#208). Live 22 Dec: 200 |

Not bugs (checked): 1 H1 per page; no missing alt on home; no low-contrast buttons found; no sideways scroll at 360/1280; Christmas card readable. Checkout friction items are facts for the owner, see `outside-audit-verification.md`.
Retest: live smoke script (12 pages at 360 and 1280 px) run 2026-12-22: no issues.

## Added in Phase 2 (2026-12-21)
| ID | Module | Title | Sev | Evidence | Status |
|---|---|---|---|---|---|
| BT-015 | Accessibility | "Why people buy" strip (`ul.why-grid`) flagged as a scrollable area that keyboard users cannot focus (axe, first run only) | P3 until confirmed | T (local) | Fixed (#208): strip can be reached by keyboard |
| BT-016 | Accessibility | `ul.bn-list` on home has non-list children (axe, first run only) | P3 until confirmed | T (local) | Fixed (#208): carousel markup |
| BT-017 | Accessibility | "Copy code" button contrast fail on journal page, 1 hit, not repeated | P3 until confirmed | T (local) | False alarm: caught during a fade-in; dark text on gold |
| BT-018 | SEO | Meta descriptions: 1 over 170 characters (/candles/custom-name-urli/), 8 under 50 (category pages, two mini-bubble pages) | P3 | L (crawl) | Fixed (#208). Live 22 Dec: category descriptions padded |
| BT-019 | Tests | `test-home-polish.js` and `test-pay-wait.js` fail if `mock-supabase.js` is running; CLAUDE.md suggests starting it for tests | P3 | T (local) | Documented in CLAUDE.md (#208) |

Also fixed on request, outside the numbered list: customer text no longer points to WhatsApp, and the WhatsApp tick-box is hidden until WhatsApp is set up (#208).
