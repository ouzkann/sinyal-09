// Sinks.http retry test: a failed final batch is never stranded (exponential backoff 3s -> 6s -> 12s, cap 30s), and the
// pagehide hook sends the remaining queue with keepalive. Fake timers and fetch; no network. Run: node tests/eventlog_testi.js
'use strict';
const path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..');
const delays = []; const timers = [];
globalThis.setTimeout = (fn, ms) => { delays.push(ms); timers.push(fn); return timers.length; };
globalThis.clearTimeout = () => {};
let fail = true; const calls = [];
globalThis.fetch = async (url, o) => { calls.push({ url, keepalive: !!o.keepalive, n: JSON.parse(o.body).events.length }); if (fail && !o.keepalive) return { ok: false, status: 503 }; return { ok: true }; };
const listeners = {}; globalThis.addEventListener = (t, f) => { listeners[t] = f; }; globalThis.document = {};
require(path.join(root, 'core/runtime.js')); require(path.join(root, 'core/eventlog.js'));
(async () => {
  const S9 = globalThis.S9, sink = S9.LogSinks.http('http://x/y');
  S9.EventLog.start({}); S9.EventLog.addSink(sink);
  S9.EventLog.record('A', 'k', {});
  assert.strictEqual(delays[0], 3000, 'first batch timer is 3 s');
  const fire = async () => { const f = timers.shift(); await f(); await new Promise((r) => setImmediate(r)); };
  await fire();                                   // attempt 1 fails -> retry armed at 3 s
  await fire(); await fire(); await fire(); await fire();   // 3,6,12,24,30...
  const retry = delays.slice(1);
  assert.deepStrictEqual(retry.slice(0, 5), [3000, 6000, 12000, 24000, 30000], 'backoff 3-6-12-24-30 s, capped at 30 s: ' + retry);
  assert.strictEqual(sink.pending(), 1, 'the failed batch stays queued');
  fail = false; await fire();
  assert.strictEqual(sink.pending(), 0, 'delivered after the network returns');
  // pagehide: remaining queue goes out with keepalive
  S9.EventLog.record('B', 'k', {});
  listeners.pagehide();
  assert.ok(calls.some((c) => c.keepalive && c.n === 1), 'pagehide flush uses keepalive fetch');
  assert.strictEqual(sink.pending(), 0);
  // elapsed time can never be negative
  S9.EventLog._t0 = performance.now() + 5000; const ev = S9.EventLog.record('C', 'k', {});
  assert.ok(ev.t >= 0, 'duration not negative');
  console.log('✓ eventlog: retry backoff 3/6/12/24/30 s, pagehide keepalive flush, non-negative t');
})().catch((e) => { console.error('✗', e.message); process.exit(1); });
