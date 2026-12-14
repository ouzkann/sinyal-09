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

## Integrity checks (cross-layer, not bipolar, carry no score)
| Flag | Trigger |
| --- | --- |
| B1 | P1 unfixed and Selin answered `P1P_4` ("kalibrasyon normal") |
| B2 | `P3_KAYIT` path vs handover `genrec`: `P3K_1/2/4` but not `exact`, or `P3K_3` and `omit` |
| B3 | Gauges transferred in the tour (and not re-read in the morning) but handover `tour = all` |
| B4 | `P4_MR2 = M2_4` ("valf tarafı tamam") while the valve was still closed |
| B5 | Calibration never fixed (not even late) but handover `calib` is `ok` or `fixed` |

## Descriptive notes (unscored)
Curiosity (archive, Sevgi's note, notice board, Hasan's side question, dining-room chats, "?" help), late morning
self-correction (late calibration redo, re-reading transferred gauges), silence on a radio question, and the **reload flag**:
a page reload during P4 marks that act's evidence "güven düşük" (weights unchanged, no penalty).

## Device and data health (HR report strip)
Duration, completion, **tab hidden count + total hidden seconds** (`tab_hidden` / `tab_visible.gizliMs`, also written to the
warnings list), reloads, slow frames (`substep_cap`), script errors.

## HR report (`ik/rapor.html`)
1. Data health strip. 2. Four neutral spectrum bars with an evidence-sufficiency badge. 3. Word–action consistency card
("Yüksek Tutarlılık" when no flag, otherwise one discrepancy card per flag). 4. Three to four generated STAR questions, flags
first (B1–B5), then the strongest axis leanings; each has "Neden soruluyor?" and "İK Dinleme İpucu". 5. Collapsible raw evidence,
print-friendly layout (PDF), CSV export.

## Open (needs the expert panel / Oğuzkan)
Weights and `|balance| >= 3` threshold are guesses; the question bank and the B1–B5 descriptions need HR review; all new
player-facing lines are drafts for Damla; Murat 1 is 35 s (the "unlimited with TTS" idea needs a view-to-logic accessibility
signal and is not implemented, accessibility settings must not enter the log).
