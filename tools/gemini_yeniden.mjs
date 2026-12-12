// Shared Gemini call policy (retry on 503, fall back to the next free-tier model).
//  - HTTP 503 (model overloaded): retry the same model up to 3 times, waiting 5 s, 10 s, 20 s.
//  - If the 3rd retry still returns 503: switch to the next model in the fallback list and apply the same policy there.
//  - HTTP 402/429 (quota / paid model): stop immediately, no retry, no model switch (existing behaviour).
//  - HTTP 404 on a fallback model (name not available to this key): skip to the next fallback.
//  - Every retry and model switch is reported through `log` (callers write it to the step summary).
// Fallback list: env GEMINI_FALLBACK_MODELS (comma separated); check names with `mod=modeller` first.
export const RETRY_WAITS_MS = [5000, 10000, 20000];
export const FALLBACK_MODELS = (process.env.GEMINI_FALLBACK_MODELS || 'gemini-3.5-flash,gemini-3.1-flash-lite')
  .split(',').map((s) => s.trim()).filter(Boolean);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Fallback models may belong to another thinking family (thinkingLevel vs thinkingBudget): drop the thinking config there.
function bodyFor(body, isFallback) {
  if (!isFallback || !body.generationConfig || !body.generationConfig.thinkingConfig) return body;
  const gc = { ...body.generationConfig };
  delete gc.thinkingConfig;
  return { ...body, generationConfig: gc };
}

export async function callGemini({ model, body, apiKey, log = () => {}, fetchImpl = fetch, sleep = wait, fallbacks = FALLBACK_MODELS, waits = RETRY_WAITS_MS }) {
  const models = [model, ...fallbacks.filter((m) => m !== model)];
  let lastErr;
  for (let mi = 0; mi < models.length; mi++) {
    const m = models[mi], isFallback = mi > 0;
    if (isFallback) log(`Model switch: ${models[mi - 1]} -> ${m}`);
    for (let attempt = 0; attempt <= waits.length; attempt++) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`;
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(bodyFor(body, isFallback)),
      });
      if (res.ok) return { data: await res.json(), model: m };
      const text = await res.text();
      const err = new Error(`Gemini API HTTP ${res.status} (${m}): ${text.slice(0, 600)}`);
      err.status = res.status; err.model = m;
      lastErr = err;
      if (res.status === 503 && attempt < waits.length) {
        log(`HTTP 503 from ${m}: retry ${attempt + 1}/${waits.length} in ${waits[attempt] / 1000} s`);
        await sleep(waits[attempt]);
        continue;
      }
      if (res.status === 503) break;                       // retries used up: next model
      if (res.status === 404 && isFallback) { log(`Model ${m} not available (404), skipping`); break; }
      throw err;                                            // 402/429 and everything else: stop, no retry
    }
  }
  throw lastErr;
}
