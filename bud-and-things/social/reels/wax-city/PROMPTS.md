# "Wax City" — Christmas reel — prompts (ChatGPT frames, then Google Flow clips)

Locked 2026-12-09. Hero product: the green tiered Christmas tree candle (`refs/tree-candle-photo.webp`).
Story (about 12 s, one drone-style take, three 4 s clips):
1 The city wakes · 2 The flight (Buddy + Bindi) · 3 The reveal (tallest tower = the real candle).

## My calls (change if you disagree)
- **Look:** the city is a miniature of cream carved wax with tiny gold bulbs, shot like a macro/tabletop film (real-looking, shallow depth of field). Bindi keeps her approved 3D-sheet look (small, mid-distance). Buddy is photoreal. This is the tabletop-miniature style, so the two looks sit together.
- **Collar:** use `refs/buddy-master-sheet.webp` as Buddy master (burgundy collar, gold round tag with "BUD" and a paw). `buddy-sheet-simple.webp` is backup.
- **Shawl:** maroon, gold trim, one small embroidered leaf in gold and maroon thread (`refs/leaf-logo.webp`), near the lower corner, always the same.
- Gold light only. No flames, no sparklers. No readable text anywhere. One Buddy, one Bindi, one reindeer, one sleigh.

## STEP A — Bindi with the shawl (ChatGPT, one image)
Attach: `bindi-3d-sheet.webp`, `leaf-logo.webp`.
> Using the attached character sheet, keep Bindi exactly the same (face, braid with the maroon-and-gold silk leaf, jhumka earrings, maroon kurta, cream dupatta, gold trim), but replace the cream dupatta with a soft maroon winter shawl with a thin gold border. On the lower corner of the shawl, embroider ONE small leaf motif copied from the attached leaf logo, in gold and maroon thread (no text). Show three views on a warm cream background: full body front, 3/4 view holding a long string of warm gold fairy lights, and a close-up of the embroidered corner. Same Pixar-like style as the sheet. No other changes.

## STEP B — Wax City master (ChatGPT, one image)
Attach: `tree-candle-photo.webp`.
> A miniature night city made of cream carved wax, shot like a macro tabletop film with shallow depth of field. Tiered rooftops, gift-box buildings with ribbon-bow roofs, candy-cane lamp posts, a ribbon bridge, soft snow. One much taller central tower in the exact shape of the attached green tiered Christmas-tree candle (same tiers, green with white-tipped layers). Deep navy-maroon night sky with a big moon and gold bokeh. Warm tiny gold bulbs, no flames. Vertical 9:16. No text, no people.

## CLIP 1 (0–4 s): the city wakes
**Frame 1A (first)** — ChatGPT, attach Step B image:
> Same city, low aerial view over the rooftops, almost all lights off, deep blue night, a faint moon. Only one tiny gold light glowing. 9:16.

**Frame 1B (last)** — attach Step B image:
> Same city and same camera angle moving slightly forward: now many tiny gold lights are on across the rooftops and bridges, soft snow drifting, a tiny far-away Santa-and-sleigh silhouette crossing the moon, the tall green tree tower faintly visible in the distance. 9:16.

**Flow prompt** (Frames to Video, first = 1A, last = 1B, 4 s, 9:16):
> Smooth, slow drone glide forward over a miniature wax city at night. Tiny gold lights switch on one by one across the rooftops. Snow drifts gently. A tiny sleigh silhouette crosses the moon. Cinematic macro look, shallow depth of field, steady camera, no cuts, no flames, no text.

## CLIP 2 (4–8 s): the flight
**Frame 2A (first)** = Frame 1B.

**Frame 2B (last)** — attach Step B image, `buddy-master-sheet.webp`, Step A image:
> Same city, camera now low under a ribbon bridge looking forward. On the bridge: one small photoreal cream Labrador (Buddy, burgundy collar with gold "BUD" tag) trotting with a candy cane in his mouth, and one tiny Bindi in her maroon shawl with the small leaf embroidery, hanging a string of gold fairy lights from the bridge rail. One small wax reindeer with a gold bell stands further along. The tall green tree tower glows in the far distance. 9:16, no text.

**Flow prompt** (first = 2A, last = 2B, 4 s):
> The drone swoops forward between wax towers and under a ribbon bridge. A single adult cream Labrador trots across the bridge with a candy cane in his mouth. A small woman in a maroon shawl hangs gold fairy lights along the rail and the lights glow on. The tall green tree tower comes slowly into view ahead. Smooth steady motion, one dog, one woman, no flames, no text.

## CLIP 3 (8–12 s): the reveal
**Frame 3A (first)** = Frame 2B.

**Frame 3B (last)** — attach Step B image, `buddy-master-sheet.webp`, Step A image:
> The city has settled into a calm night. The tall green Christmas-tree tower stands centre frame in the exact shape of the attached candle. In front of it, small: Bindi in her maroon shawl holding a tiny gift with a maroon ribbon, and Buddy sitting beside her wearing a tiny red Santa hat with a little snow on his nose, looking at the camera. Gold dust and snow in the air, clean empty space in the upper third of the frame. 9:16, no text.

**Flow prompt** (first = 3A, last = 3B, 4 s):
> The camera rises smoothly and slowly pushes toward the tallest tower, the green tiered Christmas-tree tower. The city lights twinkle, gold dust floats. A small woman with a gift and a cream Labrador in a tiny Santa hat sit in front of it and look toward the camera. Calm, steady, no cuts, no flames, no text.

## After Flow (my job)
1. Join the three clips as one smooth take (aligned joins, matched colour, no dissolve if avoidable).
2. Last 1.5 s: smooth cross-over from the AI tower to the **real candle photo** (cut out, lit to match, gold dust on top). Keep clean space for the owner's logo and text.
3. Soft gold dust, beat-synced original score, plus a silent version for a trending sound.
4. Frame-by-frame check of every join before sending.

## Retry notes (from the earlier reel)
- If Flow adds a second dog or second woman: add "exactly one" to the prompt and re-run.
- If Flow ignores the last frame: re-run, or shorten the clip's motion in the prompt.
- If the AI tower does not match the real candle: tell me; I will place the real photo earlier.
