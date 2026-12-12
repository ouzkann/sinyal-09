---
name: piksel-oyun-yapimi
description: Use when building or changing a browser-based, side-view pixel-art game (especially an assessment/measurement game). Architecture, visual production pipeline, light/depth, test and release lessons. Learned on SİNYAL 09. (Body in English since 2026-12-12; game text and identifiers stay Turkish.)
---

# Building a pixel-art browser game

These techniques were tried on SİNYAL 09 (an intern-candidate assessment game) from the vertical slice up to the "first night" releases. Detailed visual recipes: `docs/GORSEL_TEKNIKLER.md`. This file is the summary and the rules.

## 1. Architecture: logic does not know the view

- `data/` is data only (lines, choices, objects, triggers, condition language). No code; it must convert 1:1 to JSON.
- `core/`: state (`State`), command bus (`Cmd`), stage directions (`Stage`), director (`Director`), scoring (`rules`), event log (`EventLog`).
- `view/`: drawing, light, sound, UI. It **reads state, never writes it**. It only sends commands to the logic (`interact`, `zones`, `advance`, `choose`, `panel`).
- The logic says "what happens" with directions (`goto`, `engage`, `pose`, `travel`, `timeskip`); the view does the "how" and resolves a Promise when done. With no view a direction ends at once, so the logic can be tested without a browser.
- The view layer can be replaced entirely (2D -> isometric) while the logic stays. Never make a change that breaks this separation.

## 2. Rules of a measurement game (if it is an assessment game)

- One choice never yields a verdict: the same trait is weighed in different scenes in different ways. At least 3 independent evidence items per trait, over 2 scenes.
- Options have equal visual weight. The order is fixed in the data (`order`): shuffled on screen but **the same for everyone**. The score is tied to the option id, not to the screen position.
- A story branch cannot remove a measurement opportunity. Missing data comes only from quitting midway or a technical error.
- Optional opportunities (curiosity) are offered with equal visibility to everyone and logged as "opportunity shown".
- Time cost is tied only to decision/dialogue actions, never to walking speed.
- Every rule is tied to an event id. Scoring reads the log; the logic never reads from the log.
- Accessibility settings ("reduce visual effects") are never written to the log. Colour alone carries no information: icon + word. No blinking: pulse period >= 3 s, far below 3 peaks per second.
- Line text in a readable font. The pixel font only for titles and name labels.

## 3. Visual pipeline (summary)

- **One grid:** everything is 1 pixel = 1 game unit (512x288), upscaling by nearest neighbour. The grid is shared, not the palette. (Screen canvas is `S9.RES` x the grid; RES=2 since 2026-12-12.)
- **Room:** erase the people from a reference image (single generation) or generate with Figma/Seedream -> 512x288 with PixelOE -> measure the geometry (`depth FLOOR/CEIL/KF`, `actorBase`) -> place the lights on the lamps of the image -> hand-draw stateful parts on a separate layer.
- **Character:** green-screen sheet (8 frames) -> `kareler.py` -> height matching -> selective outline. Do not generate a new NPC, **derive it by region painting** (`turet.py`, zero cost). Since 2026-12-12 the permanent set comes from ready-made GIFs: `tools/gif_karakter.py`.
- **Hand drawing:** a 6-7 tone ramp per material; darks shift to blue, lights to yellow; light from top-left, dark at bottom-right; a 2 px contact shadow.
- **Outline:** not flat black, about 40% of the neighbouring colours, shifted slightly to blue (sel-out).
- **Liveliness:** snow only in the glass mask, dust in the lamp cone, rare blinking, wet floor reflection, rim light (alpha <= 0.42).
- **Back/front views** are hand-drawn in code (or from the GIF back-walk); the stair is not modelled, the character sinks with the back turned.

## 3b. Character pipeline lessons (visual round, 2026-12-07)

Commands and detail are not here: `docs/GORSEL_TEKNIKLER.md` §15 and the `CLAUDE.md` command table. Only what was learned is here.

- **The screen colour is never pure.** Even when #00FF00 is requested the model gives #13FC04, #3BD61A, and in JPEG/jfif output colour sub-sampling leaks the screen 3-4 pixels into the dark outline. Measure the screen colour from the edge of the sheet, never hard-code it.
- **The ratio rule deletes yellow-green clothing.** The "if green dominates it is screen" rule removed 89% of a lime jacket. Use distance to the screen colour; for a green-clothed character pick a lilac screen.
- **Do not fill holes with closing.** It also closes real 2-4 pixel gaps (arm-torso, between the legs, under a strap). Fill only holes not connected to the outer screen; a closed hole with clean screen showing through is a real opening. The outer silhouette must be the same before/after.
- **Verify the frame count.** The model may give a different number of frames than asked (10 instead of 8). If the count does not match the pipeline must stop, not continue silently.
- **Pick out broken frames by eye.** Seen defects: a half-transparent "ghost" frame (half the height of the others), a screen frame around the hand, a work pose with the panel baked in (the panel became part of the sprite), legs left at step width instead of the stance pose. If the filled pixels exceed 1% of the frame area the frame is probably broken.
- **Walk cycle and walk speed are tied.** Step length x cycle frequency must equal the in-game speed, otherwise the foot slides on the floor. When the frame count or fps changes, measure the foot slide (10 frames @ 15 fps: 0.14 units/frame; old 6 frames @ 9: 0.25).
- **Bench first, room second.** Before a new strip enters the game check every animation on the character bench in three lights, at 1x and 3x.
- **Keep colours and speeds in data** (`sprite_meta.json`): character look and animation speed are tuned without changing code.
- **Bake big strips at build time, not at runtime.** Source strips are 480 px tall but the game draws them at ~130 px; `tools/gorsel/serit_pisir.py` bakes them to 240 px when embedding (images.js 42.9 -> 13.6 MB). Quantise the per-height frame cache (4-unit steps) so depth walking does not rebuild frames every pixel; no crossfade between poses in pixel art.

## 4. Working loop (the user's expectation)

1. Think of the room as part of the game, not as an image. Every added piece must match the room, not look pasted on.
2. **Look -> fix -> look again:** after every visual change open the game in a real browser, take a screenshot, look at the whole scene. Repeat until it matches.
3. **Scale check:** with every new image compare the character height with furniture/door height. The user notices this at once.
4. Before paid generation (an image model) show the price and get explicit approval. If possible draw by hand or derive from `assets/kaynak/`.
5. Ask first before a change that would spoil something liked (e.g. the dining room, the section behind the door).

## 5. Tests

- Logic test without a browser (Node): synthetic candidates play start to end + a combination scan (is there evidence in every combination).
- Browser test (Playwright): the whole night with real keyboard/clicks, a screenshot at every screen, zero page errors, panels fit without scrolling.
- When the scenario flow changes (new scene, room) update both tests in the same commit. Never say "done" before they pass. Read the output of a failing CI step (a `bash -e` script that swallows the failing step's output hides the root cause).

## 6. Release lessons (learned the expensive way)

- **Push at the end of every session.** 7 commits stayed only in a temporary workspace and were lost; readable code had to be recovered from the minified release.
- **If you ship a minified file the source must also be in the repo.** The minifier deletes local names; getting back is painful.
- Keep images in separate files (`assets/gorseller/`) and generate the embedded `images.js` with a script. Never edit base64 by hand.
- Deliver a web site (images as separate webp, content-hashed file names); the single base64 file is only an offline backup. Base64 makes images ~33% bigger and they are not cached. Leave dev-only assets (old strips) out of the release.
- Do not hesitate to delete old versions: git history and the archive branch keep them. Only what is used should stay in the working tree.
