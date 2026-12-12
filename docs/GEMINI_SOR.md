# Gemini Sor: asking and auditing Gemini from cloud threads

(English since 2026-12-12; mode names, flags and workflow inputs stay Turkish because they are the real identifiers.)

The local `gemini` MCP server (gemini-bridge) cannot be reached from cloud threads. The useful part of it was moved to Actions as
`.github/workflows/gemini_sor.yml` + `tools/gemini_sor.mjs`. No dependencies (Node built-ins only), `package.json` unchanged.
Key: `GEMINI_API_KEY` (repo secret, shared with `gemini_denetim.yml`).

The diff audit that runs automatically on every PR/push is separate: `gemini_denetim.yml`. This flow is triggered **by hand**, when needed.

## Modes (all 7 tools of the MCP + gemini_kod)
| Local tool | `mod=` | Notes |
| --- | --- | --- |
| `ask_gemini` | `sor` | `prompt`, `model`, `thinking_level`, `google_search`, `urls`, `max_output_tokens`, `rubric` |
| `analyze_documents` | `sor` + `dosyalar` | Text/code/csv/json/html in the repo, PDF, images; **Office files (.docx/.xlsx/.pptx) are converted to text inside the flow** (mammoth/xlsx/jszip installed to a temp dir, `package.json` unchanged). At most 10 files, 20 MB. No `.doc/.ppt` |
| `generate_or_edit_image` | `gorsel` | Below |
| `process_audio` | `ses` | `dosyalar` = one audio file (mp3/wav/m4a/ogg/flac/aac/webm); with an empty `prompt` it transcribes + summarises |
| `generate_speech` | `tts` | `prompt` = text, `ses` = voice name (Kore), or `konusmacilar="Name1=Voice1,Name2=Voice2"` (use `Name1: ...` labels in the text). Output is WAV, written to a branch like images |
| `list_gemini_models` | `modeller` | |
| `get_gemini_usage` | `kullanim` | Run count of the last 7 days and today's limits. Tokens/USD are not measured |
| (new) | `gemini_kod` | Below |

**Free quota only.** No card is attached. If a call returns 429/402 (quota used up or the model is paid, e.g. some image models have a free limit of 0) the flow stops, writes the reason to the summary and **does not retry**. For another free model run `mod=modeller`, then start a new run.

**HTTP 503 ("high demand") policy** (`tools/gemini_yeniden.mjs`, used by `gemini_sor.mjs` and `gemini_denetim.mjs`; unit test `tests/gemini_yeniden_test.mjs`, part of `npm test`):
1. On 503 retry the same model up to 3 times, waiting 5 s, 10 s, 20 s.
2. If the 3rd retry is still 503, switch to the next model of the fallback list (`GEMINI_FALLBACK_MODELS`, comma separated, default `gemini-3.5-flash,gemini-3.1-flash-lite`) and apply the same policy there. On a fallback model the `thinkingConfig` is dropped (another model family may use a different thinking setting). A fallback that answers 404 (name not available to this key) is skipped.
3. 402/429 keep the old behaviour: stop, report, no retry, no model switch.
4. Every retry, model switch and "answered by fallback model" line is written to the step summary (and the job log). Check the names with `mod=modeller` and adjust `GEMINI_FALLBACK_MODELS` if a fallback is missing.

Default model when empty: `gemini-3.5-flash-lite` (2.5 models are closed to new users). The `gemini-2.5-pro/flash` names in the rule file do not apply here; list the reachable names with `mod=modeller` first. On a 404 list the same way.

The maker-checker system instruction and the `RUBRIC_CODE` / `RUBRIC_PLAN` / `RUBRIC_DOC` templates are identical to the text in the rule file; with a rubric the temperature is 0.1 and the output is `[PASS|FAIL] ...` + `GENEL KARAR`.

## Triggering from a thread
```bash
# question / audit (files must be in the repo on the branch you work on; --ref is the branch name)
gh workflow run gemini_sor.yml --ref claude/my-branch \
  -f mod=sor -f rubric=RUBRIC_CODE -f thinking_level=medium \
  -f dosyalar="tools/gemini_sor.mjs,docs/GEMINI_SOR.md" \
  -f prompt="Audit this change; scope: ..."

# list reachable models
gh workflow run gemini_sor.yml -f mod=modeller

# find the run, follow it, download the output
gh run list --workflow=gemini_sor.yml --limit 1
gh run watch <run_id>
gh run download <run_id> -n gemini-sor-sonuc -D cikti/gemini_sor
cat cikti/gemini_sor/sonuc.md      # sonuc.json: decision, token usage

# artifact download is blocked by the proxy in a cloud session (blob.core.windows.net); the result is also in the job log:
gh run view <run_id> --log | grep "Gemini'ye sor" | sed 's/^[^\t]*\t[^\t]*\t//'
```
The result is also on the run's **Summary** page and in the `gemini-sor-sonuc` artifact (14 days). In cloud sessions the proxy may block the Actions path of `gh`; then ask Oğuzkan to trigger it from the GitHub UI: *Actions -> Gemini Sor -> Run workflow*.

Note: a `workflow_dispatch` flow cannot be triggered unless it exists on the default branch (main) (404); this flow is on main. If another branch is given with `--ref`, `dosyalar` is read from that branch.

## Image generation and editing (`mod=gorsel`)
```bash
# generate from text
gh workflow run gemini_sor.yml -f mod=gorsel -f gorsel_adi=hasan_deneme \
  -f prompt="Side view pixel art, master with a red beanie, flat blue background"
# edit with references from the repo (at most 4 images: png/jpg/webp)
gh workflow run gemini_sor.yml -f mod=gorsel -f gorsel_adi=hasan_v2 \
  -f dosyalar="assets/gorseller/hasan.webp" -f prompt="Same character, standing, from behind"
```
- The output is written to the repo as a new **branch**: `gemini-gorsel/<date>-<run no>` (folder `gorsel_cikti/`, no shared history with the main branch). To fetch: `git fetch origin gemini-gorsel/<...> && git checkout FETCH_HEAD -- gorsel_cikti` or `gh api repos/ouzkann/sinyal-09/contents/gorsel_cikti/<name>_1.png?ref=<branch>`. The branch name is in the run Summary and the job log. To copy into the project folder use `/mnt/project-files/gorsel/gemini/`.
- Default model when empty: `gemini-3.1-flash-image`. The flow first validates the model with a 0-quota call; if it is unreachable the error lists the reachable image models (image models can also be closed to new users; check `mod=modeller` first).
- **Daily image limit 15** (number of `gemini-gorsel/<today>-*` branches written that day, changeable with `GEMINI_GORSEL_GUNLUK_SINIR`). When full no call is made; do not retry.
- **At most 2 revisions for the same image.** Write the prompt complete in one go (style, framing, colour, background, exclusions). If it still does not work after 2 revisions ask Oğuzkan or move to Magnific.
- The paid-generation rule applies: Gemini images are billed to the API account; ask Oğuzkan before bulk/repeated generation.
- A generated image is taken into `assets/kaynak/` or `assets/gorseller/` only with Oğuzkan's approval; `assets/images.js` is never edited by hand (`npm run gom`).
- Cleaning up old branches is Oğuzkan's decision.

## Let Gemini write the code (`mod=gemini_kod`)
```bash
gh workflow run gemini_sor.yml --ref main -f mod=gemini_kod -f dal=main \
  -f dosyalar="core/example.js,tests/mantik_tum_gece.js" \
  -f prompt="Add this function: ... (acceptance criterion: ...)"
```
Flow: the files go to Gemini -> Gemini returns **SEARCH/REPLACE blocks** (the `ARA`/`DEĞİŞTİR` markers; asking for a unified diff was tried: the model could not hit line ranges and broke `git apply`; blocks are matched against the file text exactly, then the flow produces the real unified diff with `git diff` and saves it as `kod.diff`) -> applied -> `npm test` (logic test, no browser). If a block does not match or the test is red, the error goes back to Gemini; **at most 2 repair rounds** (3 attempts in total). On green the change is committed to the branch `claude/gemini-<run no>` and pushed, and `gemini_denetim` and `linux_dogrulama` are started on it with `gh workflow run` (a `GITHUB_TOKEN` push does not trigger jobs by itself). If it stays red no branch is opened; the diff is the `kod.diff` artifact and the summary log. The new branch always starts from main, even if `dal=` names another branch.

Claude's job: read the Linux validation and audit results (`gh run list --branch claude/gemini-...`), open a PR/merge if green, and if red run `gemini_kod` up to 2 more rounds or fix by hand. For visual/game-logic changes the `CLAUDE.md` rules (do not touch `core/rules.js` for visual work, screenshot for visual changes) apply as they are; write the task accordingly. `gemini_kod` does not run the browser tests; Linux validation does. Large multi-line code jobs go to `gemini_kod`; a few-line fix is cheaper to do by hand than to describe.

## Cost and quota rules (from the rule file)
1. **Context hygiene:** send only the relevant diff, summary, file path, not the whole project.
2. **At most 2 calls for the same task**, loop at most **2 rounds**. Maker-checker: all PASS -> present; still FAIL in round 2 -> stop, summarise the disagreement and ask Oğuzkan. On FAIL do not rewrite the whole output, patch only the failing part.
3. **Daily limit:** the flow counts the runs of that day (default **30**, changeable with `GEMINI_GUNLUK_SINIR`). Over the limit no call is made and the run ends red: **do not retry**, continue without Gemini or tell Oğuzkan. The counter is only a run count, not a USD/token budget; token use is printed under each result.
4. **No retry with the same parameters after an error.** 404 -> `mod=modeller`; 429/402 -> quota, do not retry; size/format error -> fix the file. (503 is the exception, see the policy above: it is retried automatically.)
5. Use costly settings (`thinking_level=high`, big PDFs) only for critical risk; if unsure start with `low`. Do not start several runs at once, run them in sequence.
6. `google_search` only for current info/price/version checks; `urls` only public https addresses.

## Local trial (no key)
```bash
SOR_KURU=true SOR_PROMPT="hello" SOR_RUBRIC=RUBRIC_CODE SOR_DOSYALAR="package.json" node tools/gemini_sor.mjs
```
Writes the request body, does not call the API.
