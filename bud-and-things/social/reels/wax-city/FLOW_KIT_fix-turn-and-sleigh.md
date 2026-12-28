# Wax City: Flow kit to fix the turn and the sleigh

I cannot run Flow. These are the exact steps for you. Each clip: Frames to Video, 9:16, 4 s, Veo 3.1.
Rule that worked before: prompt = camera move only, never re-describe the figures.

## Step A - new sky without the sleigh (image, ChatGPT or Flow image)
Upload `frames/clip1b-first-frame-dark-with-figures.png` and ask:
"Edit this image. Remove the Santa sleigh and reindeer from the sky completely and fill the area with
the dark night sky and the same stars. Keep the moon, the city, the tree, the bridge and the two small
figures exactly as they are. Change nothing else."
Check: no sleigh, same figures. Save as `frames/clip1-first-frame-no-sleigh.png`.

## Step B - clip 1 (lights come on)
First frame: the image from Step A.
Prompt: "Slow cinematic macro push forward over the cream wax city at night. Camera move only. The warm
window lights and string lights switch on in a gentle wave from the foreground to the tree. The two small
figures already on the bridge stay still and keep their size. Empty night sky, no sleigh, no new characters.
Soft shallow depth of field. No text."

## Step C - clip 2 (fly towards the tree)
First frame: the LAST frame of the clip 1 you pick (export it from Flow).
Prompt: "Continue the same slow forward camera move, gliding past the bridge and rising slightly towards the
tall green wax Christmas tree. Camera move only. The two small figures already on the bridge stay small
and stay where they are. Empty night sky. No new characters. No text."

## Step D - the turn (this replaces the blur cheat)
First frame: the LAST frame of the clip 2 you pick.
Prompt: "Camera move only. One smooth continuous orbit around the two small figures on the bridge, travelling
over their shoulder until the camera sits behind them looking at the tall wax Christmas tree. No cuts,
no dissolve, no blur, no new characters. The figures keep their size and stay seated together."
Make 3 takes. Pick the one where the figures never double or morph. If the filter blocks it, use a wider frame
(the figures small), not a close-up.

## Then
Upload the picked clips (and the new clip 1/2/3 files) and I re-cut: matched joins, deflicker, grade, score, renders.
