# The First Light — Runway run sheet (image-to-video)

Settings for every clip: Image to Video · aspect 9:16 (vertical) · duration as below (use the nearest the model allows) · audio OFF (Claude adds sound in the edit) · make a cheap/low-res test first.
Model: Seedance if your plan shows it, otherwise Runway's latest Gen model.
Upload order per clip: the frame named below as the **start image**. In the prompt box type `@` and pick the image so it turns into a chip ("@Image 1"); check the chip appears.
Rule for image-to-video: the image already sets faces, outfit, room and light, so the prompt describes **motion and camera only**.

## Clip 1 — Night (start image: Frame A) · 5 s
```
@Image 1 is the opening frame. Photorealistic cinematic live action, anamorphic lens, soft film grain, keep everything exactly as in the image. Slow push-in at rug level. The Labrador lifts his head a little higher, ears rising, and keeps looking at the glowing bud on the table; the bud's soft golden glow slowly grows brighter and pulses once. Moonlight stays cool blue. Near the end, warm light from a doorway falls across the floor from the left. Camera moves smoothly, no cuts. The dog has exactly four legs; do not change his face, fur or collar. No people appear, no text, no logos, no candles, no flames.
```

## Clip 2 — The Light (start image: Frame B) · 8 s
```
@Image 1 is the opening frame. Photorealistic cinematic live action, anamorphic lens, soft film grain, keep the woman, the dog, the room and the light exactly as in the image. Slow half-orbit around her, opening in slow motion. Ribbons of glowing gold light swirl around her in wide spirals; maroon and gold satin ribbons float and drift through the air; the gift boxes on the shelves glow softly one by one. She turns slowly in place with a calm, joyful smile, her cream dupatta lifting and flowing. The Labrador sits beside her, looking up at her, tail sweeping gently on the rug. Smooth continuous camera, no cuts. Keep her face identical throughout; she has exactly two arms; the dog has exactly four legs. No text, no logos, no candles, no flames.
```

## Clip 3 — Together (start image: Frame C) · 6 s
```
@Image 1 is the opening frame. Photorealistic cinematic live action, anamorphic lens, soft film grain, keep the woman, the dog, the room and the light exactly as in the image. Locked-off camera with a very slow push-in. She stays resting her forehead against the dog's forehead, breathing slowly, a soft smile; her hand gently strokes his cheek once. The dog leans into her and closes his eyes contentedly. The small maroon-and-gold leaf clip in her plait glows softly once, then dims. Warm golden dust drifts in the light. Calm and tender, no cuts. Keep both faces identical; the dog has exactly four legs. No text, no logos, no candles, no flames.
```

## Optional bridge clip — Bud opens (start image: a close-up crop of the bud from Frame A) · 3 s
Use only if you want the bud-opening macro between clips 1 and 2.
```
@Image 1 is the opening frame. Photorealistic macro close-up, shallow depth of field, slow motion. The closed maroon bud with gold edges slowly opens into exactly three pointed maroon leaves with gold edges, releasing a soft stream of glowing gold light that flows upward and out of frame. Camera still. No text, no logos, no candles, no flames.
```

## Order in the edit (Claude does this)
Clip 1 (5 s) → [bridge 3 s] → silence 0.5 s → **drop** → Clip 2 (8 s) → Clip 3 (6 s) → leaf-to-flame end card with real logo (2 s). About 21–24 s.

## Before generating
Fix the frames first if you can: leaf clip (three maroon-gold leaves) in B and C, remove the small lit candle on B's left shelf, plain tag in C.
## Check each test
Same faces, dog has 4 legs, no flames, no text, no morphing at the end (Claude trims the last second if needed).
