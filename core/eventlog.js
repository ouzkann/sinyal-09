// Olay günlüğü. Hiçbir çizim, DOM ya da oyun modülüne bağlı değildir.
// Her kayıt: seq, ts (ISO zaman damgası), t (oturum başından ms), eventId, sceneId, kind, data.
// Çıktı "sink" (hedef) ile değişir: bellek, JSON indirme (görüntü katmanında), HTTP (İK sunucusu).
(function (root) {
  'use strict';
  const S9 = root.S9 = root.S9 || {};
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  const EventLog = {
    session: null,
    events: [],
    sinks: [],
    context: () => ({ sceneId: null }),   // çekirdek bağlar: o anki sahne kimliği
    _t0: 0,

    start(meta) {
      this._t0 = now();
      this.events = [];
      this.session = Object.assign({ id: 'oturum-' + Date.now().toString(36), started: new Date().toISOString(), schema: 1 }, meta || {});
      return this.session;
    },

    record(eventId, kind, data) {
      const ctx = this.context() || {};
      const ev = {
        seq: this.events.length + 1,
        ts: new Date().toISOString(),
        t: Math.round(now() - this._t0),
        eventId,
        sceneId: ctx.sceneId || null,
        kind,
        data: data || {},
      };
      if (ctx.clock != null) ev.gameClock = ctx.clock;
      this.events.push(ev);
      for (const s of this.sinks) { try { s.write && s.write(ev, this); } catch (e) { /* bir hedefin hatası kaydı durdurmaz */ } }
      return ev;
    },

    // Mantığın üretmediği olaylar (görüntü: frame_stats, tab_hidden…; kayıt: sayfa_yenilendi) bununla yazılır.
    // Kayıt/devam (core/kayit.js) bunları günceye alır; yeniden oynatmada aynı sırada yeniden yazılır.
    external: null,
    recordExternal(eventId, kind, data) {
      if (this.external && this.external(eventId, kind, data || {}) === false) return null;   // yeniden oynatma sürerken yazılmaz
      return this.record(eventId, kind, data);
    },

    addSink(s) { this.sinks.push(s); return s; },
    removeSink(s) { this.sinks = this.sinks.filter(x => x !== s); },
    export() { return { session: this.session, events: this.events.slice() }; },
    async flush() { for (const s of this.sinks) if (s.flush) await s.flush(this); },
  };

  // Hazır hedefler ------------------------------------------------------------
  const Sinks = {};

  // İK sunucusuna toplu gönderim. Ağ hatasında kayıtlar bekletilir, sonra yeniden denenir.
  Sinks.http = function (url, opts) {
    opts = opts || {};
    const queue = [];
    let timer = null;
    const sink = {
      write(ev) { queue.push(ev); if (!timer) timer = setTimeout(() => { timer = null; sink.flush(); }, opts.batchMs || 3000); },
      async flush(log) {
        if (!queue.length || typeof fetch === 'undefined') return;
        const batch = queue.splice(0, queue.length);
        try {
          const res = await fetch(url, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {}),
            body: JSON.stringify({ session: (log || EventLog).session, events: batch }) });
          if (!res.ok) throw new Error('HTTP ' + res.status);
        } catch (e) { queue.unshift.apply(queue, batch); }
      },
      pending: () => queue.length,
    };
    return sink;
  };

  // Konsola yazan hedef (geliştirme için).
  Sinks.console = () => ({ write(ev) { console.log('[olay]', ev.seq, ev.sceneId, ev.kind, ev.eventId, JSON.stringify(ev.data)); } });

  S9.EventLog = EventLog;
  S9.LogSinks = Sinks;
})(typeof window !== 'undefined' ? window : globalThis);

