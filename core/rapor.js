// HR report builder. Pure logic, no DOM: input is an exported session log ({session, events}, or the F9 export
// {log:{session,events}}), output is a plain object the HR viewer (ik/rapor.html) draws. Needs core/rules.js.
// Never loaded by the candidate builds (tools/build.py PAKET_DISI); the report is HR-only and never decides alone.
(function (root) {
  'use strict';
  const S9 = (root.S9 = root.S9 || {});
  const Rp = {};

  // Order of the scored traits in the report; the descriptive ones (merak, sakinlik) come after, marked as such.
  Rp.SIRA = ['sorumluluk', 'dürüstlük-alçakgönüllülük', 'iş birliği', 'öğrenme açıklığı'];

  Rp.normalize = function (obj) {
    const log = obj && obj.log ? obj.log : obj;
    if (!log || !Array.isArray(log.events)) throw new Error('Not a session log: "events" list missing');
    return { session: log.session || {}, events: log.events, etiket: obj.etiket || (log.session && log.session.etiket) || null, geri: obj.geri || null };
  };

  // Decode a pasted session code (S9K1: gzip+base64, S9K0: plain base64; see view/2d/pilot.js). Returns the parsed object.
  Rp.decode = async function (kod) {
    const m = /S9K([01]):([A-Za-z0-9+/=\s]+)/.exec(kod || ''); if (!m) throw new Error('Not a session code (S9K…)');
    const bin = atob(m[2].replace(/\s+/g, '')), u8 = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const ham = m[1] === '1' ? new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : u8;
    return JSON.parse(new TextDecoder().decode(ham));
  };

  const dir = (score) => (score > 0 ? 'olumlu eğilim' : score < 0 ? 'olumsuz eğilim' : 'belirsiz');

  Rp.build = function (obj) {
    const R = S9.Rules; if (!R) throw new Error('S9.Rules not loaded');
    const L = Rp.normalize(obj), ev = L.events;
    const kanit = R.evaluate(ev), ozet = R.summarize(kanit);
    const by = Object.fromEntries(ozet.map((o) => [o.trait, o]));
    const ozellikler = Rp.SIRA.map((t) => {
      const o = by[t];
      if (!o) return { trait: t, yok: true, score: 0, side: 0, n: 0, scenes: [], flags: [], enough: false, yon: 'belirsiz' };
      return { trait: t, score: o.score, side: o.side, n: o.n, scenes: o.scenes, flags: o.flags, enough: o.enough, yon: dir(o.score) };
    });
    const betimleyici = kanit.filter((k) => k.role === 'betimleyici').map((k) => ({ trait: k.trait, rule: k.rule, scene: k.scene }));
    const orguntu = kanit.filter((k) => k.role === 'örüntü').map((k) => k.rule);
    const sayi = (kind) => ev.filter((e) => e.kind === kind).length;
    const son = ev.length ? ev[ev.length - 1] : null;
    const bitti = ev.some((e) => e.kind === 'session_end');
    const sahneler = [...new Set(ev.filter((e) => e.kind === 'scene_start').map((e) => e.eventId))];
    const cihaz = {
      sayfaYenilendi: sayi('sayfa_yenilendi'), sekmeGizlendi: sayi('tab_hidden'),
      altAdimSiniri: sayi('substep_cap'), kareOzeti: sayi('frame_stats'), betikHatasi: sayi('script_error'),
    };
    const uyari = [];
    if (!bitti) uyari.push('Oturum bitmemiş (session_end yok): sonuçlar kısmi.');
    if (cihaz.sayfaYenilendi) uyari.push('Sayfa ' + cihaz.sayfaYenilendi + ' kez yenilendi' + (kanit.some((k) => k.guven === 'düşük') ? '; baskı sahnesi kanıtlarında güven düşük.' : '.'));
    if (cihaz.altAdimSiniri) uyari.push('Cihaz yavaştı (' + cihaz.altAdimSiniri + ' kare sınırı aşıldı): zamanlı kanıtlar dikkatle okunmalı.');
    if (cihaz.betikHatasi) uyari.push(cihaz.betikHatasi + ' betik hatası: oyun hatası olabilir, adaya yüklenmemeli.');
    return {
      id: L.session.id || null, etiket: L.etiket, baslangic: L.session.started || null, form: (ev[0] && ev[0].data && ev[0].data.form) || null,
      sureDk: son ? Math.round(son.t / 6000) / 10 : 0, olaySayisi: ev.length, bitti, sahneler,
      ozellikler, orguntu, betimleyici, kanit, cihaz, uyari, geri: L.geri,
    };
  };

  // Flat CSV for comparing sessions in a spreadsheet (one row per session).
  Rp.csv = function (raporlar) {
    const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const bas = ['etiket', 'oturum', 'bitti', 'sure_dk', 'olay'];
    for (const t of Rp.SIRA) bas.push(t + ' puan', t + ' kanıt', t + ' yeterli');
    bas.push('uyarılar');
    const satir = raporlar.map((r) => {
      const c = [r.etiket, r.id, r.bitti ? 'evet' : 'hayır', r.sureDk, r.olaySayisi];
      for (const o of r.ozellikler) c.push(o.score, o.n, o.enough ? 'evet' : 'hayır');
      c.push(r.uyari.join(' | '));
      return c.map(q).join(',');
    });
    return [bas.map(q).join(','), ...satir].join('\n');
  };

  S9.Rapor = Rp;
})(typeof window !== 'undefined' ? window : globalThis);
