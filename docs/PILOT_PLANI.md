# SİNYAL 09 · Pilot plan (friends round, no server)

Owner: Oğuzkan. Written 2026-12-13. Language: English; the message to friends at the end is Turkish.

## What the pilot is
Oğuzkan and friends play the build once each (about 30-40 min). Nothing is sent anywhere automatically. At the end of the story the player enters a name, optionally answers five feedback questions, taps one button and gets a **session code** (copied to the clipboard), then pastes the code to Oğuzkan. Oğuzkan pastes the codes into the **HR report page** and reads the results. Players never see scores; the pilot build does not contain the scoring code.

This is a sanity check of the tool, not a validation study. With 6-10 friends nothing here proves the tool measures what it claims; it finds out whether it is broken, unfair or unreadable before a real trial.

## Pieces
| Piece | What | How to make it |
| --- | --- | --- |
| Pilot build | single HTML file, no scoring code, no F9 panel, save step on the end screen | `npm run pilot` -> `cikti/sinyal09_pilot.html` (published as the playable artifact) |
| HR report page | paste codes or drop `.json` files; comparison table, per-person detail, all evidence lines, feedback, CSV | `npm run rapor` -> `cikti/ik_rapor.html` (HR only, contains the scoring rules) |
| Checks | `npm test` (includes the report test), `python tests/pilot_kayit_testi.py` | local; GitHub Actions is off |

## Success criteria (proposal, Oğuzkan decides)
The pilot passes if all of these hold:
1. **Works.** At least 80% of players finish the night without help; 0 script errors in any session; 0 failed resumes.
2. **Runs fine on their devices.** No session shows the "device was slow" warning, or if it does, the player said it felt slow.
3. **Every trait can be seen.** For each of the four scored traits, at least 70% of finished sessions reach "evidence enough" (3+ items, 2+ scenes, one strong). The scoring summary had warned this was structurally hard for some traits.
4. **It separates people.** Each trait's scores are not all the same across friends (some spread), and no single option in a scored choice is picked by more than 90% or by fewer than 5%.
5. **Direction makes sense.** Before seeing any result, Oğuzkan rates each friend 1-5 on the four traits from what he knows of them. After the results, the order of friends per trait broadly agrees (look for obvious reversals; a rank correlation on 6-10 people is only a hint).
6. **Fair and understandable.** Nobody reports a moment where no option fit in a way that changes what the game says about them; nobody guesses the exact measured traits from the game alone (feedback question 2).

Failing 1 or 2 means fix the build before any other trial. Failing 3 or 4 means the scoring or story needs work (measurement thread). Failing 5 alone is not fatal with this few people: look at the individual reversals first.

## What to collect from each friend
1. The **session code** (from the end screen).
2. The five feedback answers (inside the code, all optional): where they got stuck; how they think the game measures them; any moment where no option fit; time, difficulty and smoothness; anything else.
3. Before the pilot, from Oğuzkan only: his blind 1-5 rating per friend per trait (private note, not shared with the friends).
4. Optional faking check with 2-3 friends: after the first play, a second play "as the person you think a company wants". Compare the two reports (the tool is not expected to be faking-proof; this shows how far scores move).

## How to compare
- Load all codes in the HR report page; the first table is the comparison (one row per friend, four traits, evidence enough or limited). Download the CSV for a spreadsheet.
- Open each person's detail: warnings (partial session, reloads, slow device), observed behaviours, the pattern line (night vs morning), descriptive notes, all evidence.
- Put Oğuzkan's blind ratings next to the CSV and check criterion 5.
- Criterion 4 needs a per-choice option count, which the page does not show yet; after the pilot, ask for a small addition (counts from the same codes).
- Read all feedback together and sort into: bug, unclear text, unfair option, too slow, other.

## Not in this pilot
No server, no HR notification (the start screen says nothing is sent automatically; the code step is a manual share and the message below says so), no weights or bands (scores use placeholder weights), no decisions about anyone. The privacy text on the start screen is still a placeholder.

## Message to friends (Turkish, copy and send)
> Selam! SİNYAL 09'u deniyorum, bir staj değerlendirme oyunu. Linke tıkla, rahat bir yerde yaklaşık 30-40 dakika ayır, tek seferde oyna (sayfayı yenileme, sekmeyi kapatma). Doğru ya da yanlış cevap yok; nasıl oynadıysan öyle. Bitince çıkan ekranda adını yaz, istersen birkaç soruyu cevapla, "Oturum kodunu üret ve kopyala"ya bas ve çıkan kodu bana yapıştır. Oyunu ve ne ölçtüğünü başkalarına anlatma, herkes ilk kez oynasın. Kodun içinde seçimlerin ve cevapların var, sadece bana gidiyor. Teşekkürler!
