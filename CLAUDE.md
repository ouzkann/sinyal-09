# SİNYAL 09 · Claude Code working guide

A browser-based, side-view pixel-art assessment game that measures behaviour patterns of internship candidates. The result report goes to HR only; the game never makes a hiring decision alone, it supports the interview.

## Who, and how we work
- **Oğuzkan** is the project owner and makes the decisions. Talk to him in Turkish, relaxed and natural, no formality. He wants his ideas questioned. He has no tolerance for "done" that does not meet the expectation: before saying done, have showable proof (test output, screenshot).
- **Everything except direct replies to Oğuzkan is English** (his rule, 2026-12-12; it saves credits): thread messages, commit messages, docs, notes, prompts to Gemini, code comments. Player-facing game text (dialogue, UI, trait names) stays Turkish. Files that sessions re-read should be kept in English.
- **Advisor (Claude, claude.ai Project chat)** holds the plan and decisions; Oğuzkan relays Code's reports to the advisor. At the end of each task write a short **report** he can forward: what was done, evidence, what is open, questions.
- Oğuzkan does not know Git: you do commit and push, and say what you did in one sentence.
- Ask Oğuzkan about decisions that are his (story, look, paid generation, deletion); make code-technical decisions yourself and put the reasoning in the report.

## Project rules (non-negotiable)
1. **Logic does not know the view.** `data/` is data only, `core/` is logic/scoring/log, `view/` is drawing and UI. The view reads state, never writes it; it only sends commands to the logic. For visual work do not touch `core/` or `core/rules.js` (scoring).
2. **Measurement fairness:** option order is fixed in the data (`order`), the same for everyone. A story branch cannot remove a measurement opportunity. Accessibility settings are not written to the log. No flicker. Walking/animation runs on real time (presenter sub-stepping); device slowness and tab hiding are logged (`frame_stats`, `substep_cap`, `tab_hidden/visible`).
3. **Push at the end of every session.** Once 7 commits stayed local and were lost; the code was recovered from the minified published file.
4. **Both tests must pass before saying done** (see below). When the scenario flow changes, update the tests in the same commit.
5. **Visual changes: look → fix → look.** Open in the browser, take a screenshot, look at the whole scene. Compare character height with furniture/door height (Oğuzkan is very careful about scale).
6. **Paid generation** (ElevenLabs/Seedream, Figma image generation etc.): show the price and get Oğuzkan's explicit approval first. First try deriving from `assets/kaynak/` or drawing by hand.
7. `assets/images.js` is **never edited by hand**: images live in `assets/gorseller/`, generated with `python tools/gorselleri_gom.py`.

## Commands
| Task | Command |
| --- | --- |
| Open the game | Open `index.html` in a browser (no server needed). Developer panel: F9 or `?dev=1` |
| Logic test (no browser, 3 synthetic candidates + 720 combinations + Gemini retry unit test) | `npm test` |
| Browser test (Playwright, whole night, screenshots in `cikti/ekran/gece/`) | `npm run test:tarayici` |
| Visual regression (4 rooms, seeded, reference `tests/referans/`; use `--guncelle` when the change is intended) | `npm run test:gorsel` |
| Accessibility (axe; HTML UI, report `cikti/erisilebilirlik.json`) | `npm run test:erisim` |
| Embed images | `npm run gom` |
| Refresh a character from the new walk + pose sheets (key-colour distance extraction, fills closed holes; `--anahtar #FF00FF`, `--yontem oran` old rule, `--delik-yok`, `--deneme` to try without touching the game; stops if frame counts mismatch `--yurume-kare`/`--poz-kare`, `--zorla` overrides) | `npm run karakter -- <ad> <yurume.png> <poz.png>` |
| Key extraction + hole fill test (synthetic lemon-jacket Burak frame; outer silhouette diff must be 0) | `npm run test:dolgu` |
| Walk foot sliding (step length → cycle-matched speed; ≤1 unit per frame; before/after `--git HEAD`) | `npm run test:ayak -- [ad]` |
| Character bench (all animations, light on/off/alarm, 1× and 3×) | open `tools/karakter_tezgahi.html` in a browser |
| Cost of liveliness effects (on/off, `--yavas 4` slow CPU) | `python tools/canli_olc.py` |
| Motor test scene | `?kurgu=motor_test`, `npm run test:motor` |
| Web site build (`cikti/site/`: separate webp + one js; served from a server). Candidate package: no `rules.js`, no `measures`/`trap`, F9 off; leak check at the end ("dürüstlük", "alçakgönüllülük", "öğrenme açıklığı", "sakinlik", "tuzak" must be 0 or the build fails) | `npm run site` |
| Single file, offline backup (`cikti/sinyal09.html`, needs terser). **HR-internal only, never given to candidates:** contains scoring rules and the F9 panel | `npm run build` |

## Working in the cloud
- claude.ai/code cloud sessions (Linux) are supported: first `bash tools/kurulum_bulut.sh` (npm ci, pip, Chromium; falls back to system Chrome), then `export PATH=$HOME/.local/bin:$PATH`. Details in `docs/BULUT_CALISMA.md`.
- Tests open the browser via `tests/tarayici_ac.py` (Windows and Linux; force with `SINYAL_CHROME=/path`). Visual regression references are one set, not split by platform.
- Clean Linux validation: `gh workflow run linux_dogrulama.yml` (manual). Merge to main only when it is green on the branch.
- Gemini flows (code writing, review): see `docs/GEMINI_SOR.md`. Big multi-line code changes go to `gemini_kod`; few-line fixes are done by hand.
- Not done in the cloud: `wrangler login`/publishing, paid generation, windowed/GPU measurement (home only).

Needs: Node 18+, Python 3.11+ (`pip install playwright pillow numpy scipy` + `python -m playwright install chromium`), `npm i` (terser, prettier).

## Folders
```
index.html            dev entry: loads modules in order (add new modules here too)
data/scenario.js      scenario: scenes, lines, choices, objects, triggers (no code)
core/                 runtime (State/Cmd/Stage/cond), director (flow), rules (scoring), eventlog
input/                keyboard/mouse → commands
view/2d/              presenter, layout (room connection graph), ui/ui_screens, art/, world/, engine/
assets/gorseller/     final in-game images (webp)   assets/sprite_meta.json  character strip info
assets/images.js      GENERATED (gorselleri_gom.py)  assets/kaynak/  paid-generation originals (do not delete, derive from here)
tools/build.py        build (site / single file)    tools/gorsel/  image pipeline scripts
tests/                mantik_tum_gece.js, tarayici_tum_gece.py, ...
docs/                 DURUM.md (state now + next), GORSEL_TEKNIKLER.md (visual methods), GEMINI_SOR.md
.claude/skills/       piksel-oyun-yapimi (techniques learned in this project)
cikti/                build and test output (not in git)
```

## Naming
- File/folder names are Turkish, lowercase, ASCII, underscores: `tarayici_tum_gece.py`, `sirt_kesigi_3_kalca.py`. The old English core names (`core/`, `view/`, `director.js`) are part of the architecture contract and stay as they are.
- IDs live in the data: scene `S0…S5, ARA`; line `S2_BRK_1`; choice `S1_SK` + option `SK1`; object `kapi_yemek`; anchor `vardiya.doorL`.

## Read first
`docs/DURUM.md` → then by task `docs/GORSEL_TEKNIKLER.md` and `.claude/skills/piksel-oyun-yapimi/SKILL.md`.
