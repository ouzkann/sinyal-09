// Unit test for tools/gemini_yeniden.mjs (no network): 503 retry timing, model fallback, 402/429 stop, 404 skip.
import assert from 'node:assert/strict';
import { callGemini } from '../tools/gemini_yeniden.mjs';

const resp = (status, body = '{}') => ({ ok: status === 200, status, text: async () => body, json: async () => JSON.parse(body) });
function run(script) {   // script: array of statuses, consumed in order; records requested urls
  const urls = []; const waits = []; const logs = [];
  const fetchImpl = async (url) => { urls.push(url.split('/models/')[1].split(':')[0]); return resp(script.shift(), '{"ok":1}'); };
  const sleep = async (ms) => { waits.push(ms); };
  return { urls, waits, logs, args: { model: 'A', body: { generationConfig: { thinkingConfig: { x: 1 }, maxOutputTokens: 5 } }, apiKey: 'k', log: (m) => logs.push(m), fetchImpl, sleep, fallbacks: ['B', 'C'] } };
}

{ // 503, 503, 200: two retries on the same model, waits 5 s then 10 s
  const t = run([503, 503, 200]); const r = await callGemini(t.args);
  assert.deepEqual(t.urls, ['A', 'A', 'A']); assert.deepEqual(t.waits, [5000, 10000]); assert.equal(r.model, 'A'); assert.equal(t.logs.length, 2);
}
{ // 4x 503 on A (initial + 3 retries, waits 5/10/20), then fallback B answers
  const t = run([503, 503, 503, 503, 200]); const r = await callGemini(t.args);
  assert.deepEqual(t.urls, ['A', 'A', 'A', 'A', 'B']); assert.deepEqual(t.waits, [5000, 10000, 20000]); assert.equal(r.model, 'B');
  assert.ok(t.logs.some((l) => l.includes('Model switch: A -> B')));
}
{ // 429 stops at once: no retry, no switch
  const t = run([429]); await assert.rejects(() => callGemini(t.args), (e) => e.status === 429); assert.deepEqual(t.urls, ['A']); assert.deepEqual(t.waits, []);
}
{ // 402 stops at once
  const t = run([402]); await assert.rejects(() => callGemini(t.args), (e) => e.status === 402); assert.deepEqual(t.urls, ['A']);
}
{ // fallback B returns 404 (not available): skipped, C answers
  const t = run([503, 503, 503, 503, 404, 200]); const r = await callGemini(t.args);
  assert.deepEqual(t.urls, ['A', 'A', 'A', 'A', 'B', 'C']); assert.equal(r.model, 'C');
}
{ // all models 503: last error surfaces after 3 models x 4 tries
  const t = run(Array(12).fill(503)); await assert.rejects(() => callGemini(t.args), (e) => e.status === 503); assert.equal(t.urls.length, 12);
}
console.log('✓ gemini_yeniden: 503 retry 5/10/20 s, model fallback, 402/429 stop, 404 skip');
