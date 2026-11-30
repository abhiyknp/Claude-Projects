# Cinematic brief: "Meet me in the moonlight"

Director's treatment and production plan for BUD & THINGS by Ashi. The goal: a brand film that feels like a short film, not a product ad, built so that **every product shot is real** and AI is used only where it adds atmosphere, with a label.

## 1. What I can do, what needs a generator, what needs a camera

| Layer | Who | Notes |
|---|---|---|
| Edit, speed ramps, true slow motion from 60 fps footage | **I do it now** | `video/cinematic.js`. Berry Blast was shot at 60 fps, so 0.6x slow motion is real, not interpolated |
| Colour grade, highlight bloom, vignette, film grain, dip-to-black transitions | **I do it now** | Warm maroon-gold grade, never teal |
| Crop that removes burned-in captions, titles in brand fonts, end card, Reel, Story, Short and pin cut-downs | **I do it now** | Texts are in the script, one place |
| Prompts, shot list, sound cue sheet, shoot-day plan | **I do it now** (this file) | |
| AI camera moves (dolly, orbit, crane), AI atmosphere B-roll | **You or the team**, in Higgsfield, Veo, Runway or Kling | I cannot run these from here. Prompts are in section 5 |
| Real macro shots, match strike, chain-lighting, hands | **Your phone** | Shot list in section 4. This is what carries the "immersive" feeling |
| Music and sound design | **You**, in Instagram's library or a licensed library | I cannot listen to audio, so I will not ship audio I cannot judge. Cue sheet in section 6 |

**Honest ceiling:** the current clips are phone footage. A Higgsfield-level look comes from three things stacked: very good light, slow deliberate camera movement, and sound. The first two are on set, the third is in the edit. Software alone cannot make a flat-lit clip cinematic.

## 2. Concept

**Logline:** One flame in a dark room. Everything small starts there.

**Story in 25 seconds:** black. A match flares. A single flame grows in a dark room until it fills the frame. We pull back to find a berry candle, a book, a quiet night. Cut to morning and a ribbon being untied: *something small is beginning to grow.* A row of tealights. The brand.

**Mood:** quiet, warm, a little romantic, unhurried. The opposite of a sale.

**Title lines (already in the cut):** "Meet me in the moonlight." · "Hand-poured · Small batch" · "Something small is beginning to grow."

## 3. Visual language

- **Light:** one real flame is the key light. Keep everything else dark. A small warm LED (2700 to 3200 K) at very low power, off-camera, to lift shadows. A black card opposite to keep contrast.
- **Palette:** deep maroon shadows, ember orange highlights, gold accents. Cream only in the daylight shots.
- **Lens and movement:** slow push-ins and slow pull-backs, 3 to 6 seconds each. Macro for the flame, wax and ice or berry details. No fast whip pans or shaky handheld.
- **Speed:** film at 60 fps (240 fps for the match strike if your phone allows 1080p240), play at 0.5x to 0.6x.
- **Grade:** lift blacks slightly, push shadows toward maroon, warm highlights, bloom on the flame, vignette, light film grain (about 8 to 12%).
- **Type:** Playfair Display italic for feeling, Montserrat caps for facts. Fade in and out slowly. One line at a time.
- **Format:** shoot 9:16 vertical natively. A letterbox would waste the phone screen.

## 4. Shot list (about 25 s master; R = real, A = AI-assisted)

| # | Shot | R/A | Notes |
|---|---|---|---|
| 1 | Black. Match strike, macro, the flare lights the frame | **R** | 240 fps if possible. The sound of the strike is the hook. Keep the match tip out of the product |
| 2 | Wick catches, flame grows, a wax pool forms | **R** | Macro, tripod. 60 fps |
| 3 | **Berry Blast push-in to the tall flame** | **R (have it)** | Already in the cut at 0.6x |
| 4 | Slow dolly through a dark room, dust motes, warm bokeh. No product | **A** | Atmosphere only. Prompt A below |
| 5 | Hands trim the wick to 5 mm | **R** | Shows the care message |
| 6 | Jesmonite pigment swirl, demould, a hand sands the edge | **R** | Macro. Gold or rose pigment catches light |
| 7 | **Chain-lighting:** a row of 8 to 10 tealights lit one after another, left to right | **R** | The signature shot. Shoot at 60 fps in near-dark, from low and slightly above |
| 8 | Slow orbit around a lit candle on a windowsill at night | **A** (image to video, from a real photo) | Prompt B. Label it. Optional |
| 9 | **Ribbon untie reveal** | **R (have it)** | In the cut. Re-shoot at 1080p with the live shop on screen once it is open |
| 10 | Hand-written note, pen moving (no name) | **R** | Close, shallow depth of field |
| 11 | Parcel handed over, hands only | **R** | A gift moment |
| 12 | End card: logo, "Made with thought. Given with feeling." | Graphic | Already built |

## 5. AI plan (Higgsfield, Veo, Runway, Kling)

**Rules (non-negotiable):**
1. **Never use AI to show the product.** Hero shots (candle, tray, tealights) must be real footage. AI makes atmosphere, backgrounds and camera movement only.
2. If the reference is a **real photo of the real piece**, an image-to-video move (dolly, orbit) is acceptable *only if* the result matches the real product (colour, size, shape, flame, wick). Compare it frame by frame. If it differs at all, do not use it.
3. **Label it.** Turn on Instagram's "AI info" label where the app offers it, and write "AI-assisted visuals" in the caption.
4. Do not remove the generator's own watermark to hide that it is AI.
5. Never use AI footage to suggest how a candle burns or how safe it is.
6. Check every output for invented text, logos, extra fingers and melting glass. Keep the prompt and file for your records.

If your tool offers camera presets such as dolly in, dolly out, crane, orbit or crash zoom, use the slowest option. Use 9:16, 4K if available, 5 to 8 seconds.

**Prompt A: dark room atmosphere (no product)**
```text
Slow dolly forward through a dark, quiet room at night. Warm candlelight glow far in the background, soft orange bokeh, drifting dust motes in the air, a dark wooden table edge in the foreground. Deep maroon and ember tones, shallow depth of field, anamorphic lens feel, fine film grain. No people, no text, no logos, no candle in focus. Smooth, slow camera, 6 seconds, vertical 9:16.
```
**Prompt B: orbit around a real candle photo (use your own photo as the reference image)**
```text
Keep the object exactly as in the reference image: same shape, colours, size and flame. Slow, smooth 40-degree orbit around it, camera at table height, warm window light, gentle flame flicker, softly blurred background, fine film grain. Do not change, add or remove any detail on the object. No text, no logos, no extra objects. 6 seconds, vertical 9:16.
```
**Prompt C: warm dawn transition (no product)**
```text
Locked-off shot of a window at dawn, pale gold light slowly spreading across a cream wall, curtains moving slightly, dust motes in the light. Calm, quiet, soft contrast, fine grain. No people, no text. 5 seconds, vertical 9:16.
```

## 6. Sound cue sheet (build in Instagram's editor or a video editor)

| Time | Sound |
|---|---|
| 0.0 | Silence, then a match strike (record it for real, close to the phone) |
| 0.5 to 10 | Low, warm pad or ambient piano. 60 to 70 BPM. A very soft flame crackle under it |
| ~5 | A single three-note motif, then space |
| ~10.5 | Soft riser into the cut, then a quiet "breath" at the ribbon untie |
| ~19 | A small chime on the end card |

**Music direction:** warm ambient piano or strings, no vocals, no drums. In Instagram's library, search "cinematic", "ambient", "warm piano". A business account can only use the royalty-free library. Mix music about 6 dB below the match strike.

## 7. Shoot day (about 3 hours, 1 person)

1. **Set** (30 min): dark room, heatproof surface, black card, one low warm LED. Fire safety first: a bowl of water or a wet cloth nearby, nothing dry or flammable within arm's reach (**no dried grass or paper near flames**), never leave a lit candle alone.
2. **Lock** the phone: manual exposure, focus lock on the wick, white balance about 3200 to 3600 K, 4K at 60 fps (1080p at 240 fps for the match).
3. **Shoot order:** shots 1, 2, 5, 7, 6, 10, 11. Shoot each three times: a static take, a slow push-in, a slow pull-back (a stack of books and a smooth hand, or a small slider).
4. **Clean** glass and trays before every take. Trim wicks to about 5 mm.
5. **Name** files `shot-07-chain-light-take2.mp4` and share by link.

## 8. Deliverables to build from one shoot

- **Master:** 22 to 25 s, 9:16, silent plus a separate music cue.
- **Cut-downs:** 6 s (flame and title), 9 s, 15 s, for Reels, Shorts and WhatsApp Status.
- **Stills:** 5 frames for posts, a Story and a Pinterest pin (the template pipeline already exists).
- **Teaser Story:** the chain-lighting shot with "Opening soon".

## 9. Timing

This film is meant for **after launch and after the first 1 to 2 Reels**. Build it with the default `--state open` ("Now open · Link in bio", and the ribbon scene reads "Something small began here", which is true because the laptop screen shows the old Coming soon page: it becomes the origin story). Only post it once the shop is really open. Use `--state soon` if you ever need the pre-launch wording.

## 10. What is in this commit

`video/cinematic.js` builds `cinematic-moonlight-and-ribbon.mp4` from the two real clips: a text-free crop of Berry Blast at 0.6x slow motion, the ribbon reveal at 0.85x, bloom, grain and grade, dip-to-black cuts, titles and the end card. It is silent by design, and it uses the Coming soon screen, so it must be re-cut if the shop is already open.
