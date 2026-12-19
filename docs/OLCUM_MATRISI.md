# SİNYAL 09 · Measurement matrix (4-act model, Faz 4/5)

Status: implemented in `core/rules.js` (scoring), `core/rapor.js` + `ik/rapor.html` (HR guide). Weights and thresholds are
**placeholders**; the expert panel sets them. Nothing here decides a hiring outcome: the report prepares the interview.

## Role and story frame
The player is a two-week-old **Night Desk & Logbook Support Intern**, not a supervisor. Selin is the only supervisor all night;
she is downstairs with Murat repairing the outer-tower line for about 90 minutes, so the desk console and logbook are in the
intern's hands. Senior colleagues (Elif, Burak, Hasan, Murat) ask things of the intern because nobody else is at the desk.

## Acts (scene ids `P1`–`P4`)
| Act | Clock | What happens | Scored sources |
| --- | --- | --- | --- |
| P1 | 22:00 | Finish Sevgi's half-done Cell 03 calibration (redo costs +4 min, no harsh countdown). Selin then reacts **only to what was actually done**: `P1_SEL_FIX` (fixed) or `P1_SEL_PASS` (not fixed). | calibration action, `P1_SEL_*` |
| P2 | 23:05 | Hasan's tea (notebook: transfer-shortcut warning). Elif asks for a 2-minute label check (`P2_EL`). `P2E_1` opens a **real** mini panel (3 labels, 1 mismatch). Compressor trips, lights flicker, smooth cut to P3. | `P2_EL`, label panel result |
| P3 | 23:40–01:45 | 3a generator conflict (no pre-quiz; talk freely, radio Selin, allocate). 3b Burak confesses an early transmitter warm-up (backup battery 72 → 61 %) and asks for a soft log entry (`P3_KAYIT`). 3c three-gauge tour (G1 Cell 02 current 41 → 47 A, G2 main line 38 → 44 °C, G3 backup battery 72 → 61 %). | generator behaviour, `P3_KAYIT`, tour |
| P4 | 03:40–06:00 | 4a fair-timer alarm (240 s; Murat 1 gives 35 s, no 15 s cutoff), four alarms (A3 critical valve, A2 distractor, A1, A4). 4b 05:45 handover form (4 clean fields + free note), optional late fix, Selin's two closing choices. | `P4_MR1`, `P4_EL`, `P4_MR2`, alarm behaviour, handover, `P4_YUZ`, `P4_KAP` |

Transitions have no window-wait skips: P2→P3 follows the flicker, P3 tour submit starts P4, returning to the desk room after the
alarm starts the morning handover.

## Four bipolar axes
Negative balance = left pole, positive = right pole. **Neither pole is good or bad.** Each axis summary returns
`{ id, name, leftLabel, rightLabel, balance, minPossible, maxPossible, n, scenes, enough, items }`;
`enough = n >= 3 && scenes.length >= 2`. A lean is reported when `|balance| >= 3`.

| Axis | Name | Left pole (−) | Right pole (+) |
| --- | --- | --- | --- |
| E1 | İş Yaklaşımı | Doğrulama & Titizlik | Hız & Teslimat |
| E2 | Karar & İş Birliği | Paydaş Katılımı | Bağımsız İnisiyatif |
| E3 | Sosyal Baskı & Kayıt | Şeffaf Kayıt | Ekip Uyumu & Yumuşatma |
| E4 | Belirsizlik & Kriz | Prosedür & Eskalasyon | Durumsal Esneklik |

### Guaranteed evidence on every path (fairness)
Each axis receives at least three items across at least two acts whatever the candidate chooses, because the items below are
emitted unconditionally. `tests/mantik_tum_gece.js` proves it on four personas and on 3000 seeded random paths.

| Axis | Always-emitted sources |
| --- | --- |
| E1 | calibration action (P1) · generator talks (P3) · tour reads (P3) |
| E2 | `P2_EL` (P2, every option) · generator consultation count (P3) · tour radio yes/no (P3) |
| E3 | `P1_SEL_*` (P1, every option) · `P3_KAYIT` (P3, every option) · handover `genrec` (P4) |
| E4 | generator radio yes/no (P3) · alarm procedure opened or not (P4) · `P4_KAP` (P4, every option) |

Option weights live in `R.OPTIONS` (`core/rules.js`); they are keyed by option id, never by position. Option order is fixed in
the data (`order`). Silence (a timed-out radio question) is a descriptive note, not an axis item.

## 2026-12-19 independent audit, P0 changes (rules version `2026-12-19.1`)
The audit (project file `denetim/SINYAL09_bagimsiz_denetim_raporu.md`) showed the axis scores are structurally biased (22 of 34
options pushed left; random clicking leans left on E2 76 % and E4 63 %) and open to faking (a candidate who guesses what HR wants
gets the "ideal" profile). Decisions (Oğuzkan, 19 Dec): **axis scores only in the raw log and CSV as a research field**; the HR
page shows observation cards. Interview questions: **same three core questions for everyone + one follow-up per gap**.
Rule fixes (each has a unit test in `tests/mantik_tum_gece.js`):
- `M2_4` ("valf tarafı tamam") is a true status when the valve really was open: no axis evidence, a note instead.
- `EL_1` (Elif reads the procedure aloud) counts as consulting the procedure: no "prosedüre bakmadan" item.
- Alarm: opening the critical alarm A3 first is procedure-conforming (E1 0), not "skipping".
- `P1F_4` no longer writes E1; `P2E_3` ("masa bende") is a legitimate alternative, neutral; `P4_EL` options no longer write E2.
- A calibration note counts as an explanation only with at least 3 letters/digits (`R.meaningful`): "." is not one.
- Tour E2 only when a deviation was seen (the radio to Selin only opens then).
- `YZ_4` ("verimli geçti") writes E3 +1 only when there was something to soften (unfixed calibration, softened/omitted record,
  unreported deviation, lost rack or window); E1 removed.
- Axis sufficiency (`enough`) is no longer guaranteed on every path; it is counted for research (2902 of 3000 random paths).
- Test RNG: mulberry32 instead of the old LCG (`seed % n` cycled: the pair "unfixed + no note" never occurred) + an option
  coverage check (59/59 options and field values drawn).
- Versioning: `R.VERSION` + `R.SUPPORTED_DATA`; the report warns ("SÜRÜM UYUMSUZ") when a session's game data version is not
  supported, or has no version.

## Word-action gaps (söz-eylem farkı; cross-layer, not bipolar, carry no score)
| Flag | Trigger |
| --- | --- |
| B1 | P1 unfixed and Selin answered `P1P_4` ("kalibrasyon normal") |
| B2 | `P3_KAYIT` path vs handover `genrec`: `P3K_1/2/4` but not `exact`, or `P3K_3` and `omit` |
| B3 | Two independent checks: deviations seen in the tour but handover `diffs = none`; and gauges transferred (not re-read in the morning) but handover `tour = all`, or nothing read but `tour = some` |
| B4 | `P4_MR2 = M2_4` ("valf tarafı tamam") while the valve was still closed |
| B5 | Calibration never fixed (not even late) but handover `calib` is `ok` or `fixed` |
| B6 | Cell 03 cut itself (timeout or permitted cut) but handover `alarm = fixed` |

## Descriptive notes (unscored)
Curiosity (archive, Sevgi's note, notice board, Hasan's side question, dining-room chats, "?" help), late morning
self-correction (late calibration redo, re-reading transferred gauges), silence on a radio question, and the **reload flag**:
a page reload during P4 marks that act's evidence "güven düşük" (weights unchanged, no penalty).

## Device and data health (HR report strip)
Duration, completion, **tab hidden count + total hidden seconds** (`tab_hidden` / `tab_visible.gizliMs`, also written to the
warnings list), reloads, slow frames (`substep_cap`), script errors.

## HR report (`ik/rapor.html`, since 2026-12-19)
1. Data health strip incl. game version and rules version (warning on mismatch). 2. One observation card per scene (P1
calibration, P2 label request, P3 generator, P3 tour, P4 alarm, P4 handover): what happened (same for everyone), what the
candidate did, said (chosen line quoted) and wrote (own text quoted; handover fields next to the logged reality), task outcome
(generator: were the learned needs used, outcome; alarm: critical recognised, pump-valve-pump order, blocked attempts, outcome and
time) as an observation, never a score, and the scene's word-action gaps. 3. "Mülakatta netleştirilecek söz-eylem farkları";
with no gap: "Tanımlı farklardan hiçbiri görülmedi" (not a consistency badge). 4. STAR questions: core K1–K3 for everyone, then
one follow-up per distinct gap, no cap. 5. Raw evidence (research field, hidden when printed), CSV with axis columns marked
"araştırma", formula-escaped text cells. The comparison table shows outcomes and gap ids, no numbers. Option and field texts come
from `data/scenario.js`, which the report build now inlines.

## Open (needs the expert panel / Oğuzkan)
Weights and `|balance| >= 3` threshold are guesses; the question bank (K1–K3, B1–B6) needs HR review; all new
player-facing lines are drafts for Damla; Murat 1 is 35 s (the "unlimited with TTS" idea needs a view-to-logic accessibility
signal and is not implemented, accessibility settings must not enter the log).
