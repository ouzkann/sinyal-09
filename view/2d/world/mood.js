// Işık durumları (sanat tarifi §3). Mantık yalnız durumun adını yazar (State.world.mood);
// görüntü bu tabloyu okuyup odaların ışığını yumuşakça değiştirir. Geçişler 1,5 sn; alarmın
// sönüşü 0,5 sn tek yumuşak iniş. Kesik kesik yanıp sönme yok.
//
// Uygulama (üretilmiş arka planlarda oda ışığı görselin içinde):
//   grade(): bütün kareye çarpım "renk notu" = ortam / odanın temel ortamı; ayrıca söndürülen
//            lambaların (tavan, köşe, pencere) etki alanı yerel olarak koyulaşır.
//   add():   duruma özgü eklemeli ışıklar: şafak, kırmızı nabız, ekranlar, hücre camı.
//   k(role): lamba çekirdeği ve kenar ışığı gibi dinamik ışıkların çarpanı.
(function (S9) {
  'use strict';
  const M = S9.Mood = {};

  // tarif §3 tablosu. cell3: hücre 03 iç ışığına amber karışım oranı.
  M.STATES = {
    GECE:        { ambient: '#7c88a2', window: '#8aa0c4', wInt: 0.60, lamp: 1.00, alcove: 1.00, screens: 1.00, snow: 1.0, dust: 1, cell3: 0.25, emergency: 0, flicker: true },
    GECE_JEN:    { ambient: '#7c88a2', window: '#7a8fb6', wInt: 0.55, lamp: 1.00, alcove: 1.00, screens: 1.00, snow: 0.8, dust: 1, cell3: 0.35, emergency: 0, flicker: true },
    GECE_GEC:    { ambient: '#5e6880', window: '#5d6f92', wInt: 0.45, lamp: 0.75, alcove: 0.85, screens: 1.00, snow: 0.5, dust: 0.5, cell3: 0.50, emergency: 0, flicker: true },
    ALARM:       { ambient: '#464e66', window: '#3e4a66', wInt: 0.30, lamp: 0.00, alcove: 0.00, screens: 1.10, snow: 0.0, dust: 0, cell3: 0.80, cellInt: 0.2, emergency: 1, flicker: false, fast: true },
    ALARM_SONRA: { ambient: '#4e5670', window: '#3e4a66', wInt: 0.35, lamp: 0.85, alcove: 0.85, screens: 1.00, snow: 0.0, dust: 0, cell3: 0.50, emergency: 0, flicker: false },
    SAFAK:       { ambient: '#8a8290', window: '#e8c7a0', wInt: 0.80, lamp: 0.60, alcove: 0.40, screens: 0.80, snow: 0.0, dust: 0, cell3: 0.50, emergency: 0, flicker: false, dawn: true },
  };
  const BASE = S9.hex('#7c88a2');
  const KEYS = ['wInt', 'lamp', 'alcove', 'screens', 'snow', 'dust', 'cell3', 'cellInt', 'emergency', 'dawnK'];

  M.name = 'GECE';
  M.cur = null;
  M.t = 0;

  function target(name, st) {
    const S = M.STATES[name] || M.STATES.GECE;
    const o = Object.assign({ cellInt: 1 }, S);
    o.amb = S9.hex(S.ambient); o.win = S9.hex(S.window);
    o.dawnK = 0;
    if (S.dawn && st) {   // 05.45 → 06.00: pencere soğuk maviden (#6b7fa8) şafağa geçer
      const m = (st.clock % 1440) - (5 * 60 + 45);
      // pencere şafağı sahne başında başlar: saatten bağımsız, ilk 45 sn'de de yükselir (gece 06.00'ya varmadan bitebiliyor)
      o.dawnK = Math.max(S9.clamp(m / 15, 0, 1), S9.clamp((M.since || 0) / 45, 0, 1));
      o.win = S9.hex('#6b7fa8').map((c, i) => S9.lerp(c, o.win[i], o.dawnK));
    }
    // hücre 03 dalı: düzeldiyse normal, kesildiyse sönük
    if (st && st.world.cell3 === 'off') { o.cell3 = 0; o.cellInt = 0; }
    if (st && st.world.cell3 === 'ok') o.cell3 = 0;
    return o;
  }

  // Görüntü her karede çağırır. Yumuşak geçiş: alarmın sönüşü 0,5 sn, diğerleri 1,5 sn.
  M.update = function (dt, st, reduced) {
    M.t += dt;
    const name = (st && st.world.mood) || 'GECE';
    const T = target(name, st);
    if (!M.cur) { M.cur = Object.assign({}, T); M.name = name; return; }
    if (name !== M.name) { M.prev = M.name; M.name = name; M.since = 0; }
    M.since = (M.since || 0) + dt;
    const dur = T.fast ? 0.5 : 1.5;
    const a = reduced ? 1 : Math.min(1, dt / dur * 2.2);   // yaklaşık dur saniyede oturur
    const c = M.cur;
    for (const k of KEYS) c[k] = S9.lerp(c[k] == null ? T[k] : c[k], T[k], a);
    c.amb = c.amb.map((v, i) => S9.lerp(v, T.amb[i], a));
    c.win = c.win.map((v, i) => S9.lerp(v, T.win[i], a));
    c.flicker = T.flicker; c.dawn = T.dawn;
    // kırmızı nabız (yalnız acil lamba havuzları ve hafif ton): k(t) = 0,35 + 0,55 · (0,5 − 0,5·cos(2πt/6)); 6 sn'de bir yumuşak soluma
    // (WCAG 2.3.1: saniyede 3 yanıp sönmenin çok altında). Azaltılmışta sabit 0,5, hiç nabız yok.
    c.pulse = reduced ? 0.5 : 0.35 + 0.55 * (0.5 - 0.5 * Math.cos(2 * Math.PI * M.t / 6));
    c.red = c.emergency * c.pulse;
  };

  // ---------------------------------------------------------------- birleştirici renk notu + kenar kararması (Faz 3)
  // Farklı kaynaklardan gelen odaları ve karakterleri tek bir "saha terminali" renk dünyasında toplar. Dünya çiziminin
  // en sonunda (karakterler, ışıklar ve parıltıdan sonra, DOM arayüzünün altında) bir kez çalışır.
  // Ucuz ve durağan: vinyet 128x72'lik bir kez üretilen gradyan (ölçeklenerek çizilir), tint tek fillRect.
  // Yanıp sönme yok; "görsel efektleri azalt" açıkken M.cur geçişsiz oturduğu için renk de geçişsizdir.
  const TINT = { night: S9.hex('#0a1628'), dawn: S9.hex('#2a1d14') };
  let vig = null;
  M.finish = function (g) {
    const c = M.cur; if (!c) return;
    const k = c.dawnK || 0;                              // 0 gece → 1 şafak
    const a = S9.lerp(c.emergency > 0.5 ? 0.04 : 0.055, 0.05, k);   // %4–7 arası, şafakta %5
    const kq = Math.round(k * 100);   // renk dizgisi yalnız değişince yeniden kurulur (kare başına çöp üretme)
    if (kq !== M._tintK) { M._tintK = kq; const col = TINT.night.map((v, i) => Math.round(S9.lerp(v, TINT.dawn[i], kq / 100))); M._tint = 'rgb(' + col[0] + ',' + col[1] + ',' + col[2] + ')'; }
    if (!vig) {
      vig = S9.canvas(128, 72);
      const v = vig.ctx, gr = v.createRadialGradient(64, 36, 22, 64, 36, 78);
      gr.addColorStop(0, 'rgba(5,7,11,0)'); gr.addColorStop(0.55, 'rgba(5,7,11,0.10)'); gr.addColorStop(1, 'rgba(5,7,11,0.42)');
      v.fillStyle = gr; v.fillRect(0, 0, 128, 72);
    }
    g.save();
    g.globalAlpha = a; g.fillStyle = M._tint; g.fillRect(0, 0, S9.W, S9.H);
    g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.drawImage(vig.c, 0, 0, S9.W, S9.H);
    g.restore();
  };

  // dinamik ışık rolleri için çarpan
  M.k = function (role) {
    const c = M.cur; if (!c) return 1;
    if (role === 'lamp') return c.lamp;
    if (role === 'alcove') return c.alcove;
    if (role === 'window') return c.wInt / 0.6;
    if (role === 'screen') return c.screens;
    return 1;
  };
  M.flickerOn = () => !M.cur || M.cur.flicker;

  // ---------------------------------------------------------------- renk notu (çarpım)
  let buf = null;
  M.grade = function (g, R, camX, x0, x1) {
    const c = M.cur; if (!c) return;
    if (!buf) buf = S9.canvas(S9.W, S9.H);
    const b = buf.ctx, base = R.ambient ? S9.hex(R.ambient) : BASE;
    let ratio = c.amb.map((v, i) => S9.clamp(v / base[i], 0, 1));
    // alarm: oda okunur kalır (soğuk, kısık endüstriyel ışık); kırmızı yalnız hafif bir ton kayması, asıl kırmızı acil lamba havuzlarından gelir.
    if (c.red > 0.004) ratio = ratio.map((v, i) => S9.clamp(v + [0.20, -0.07, -0.07][i] * c.red, 0, 1));
    if (ratio.every(v => v > 0.995) && c.lamp > 0.995 && c.alcove > 0.995 && c.wInt > 0.595) return;
    b.globalCompositeOperation = 'source-over';
    b.fillStyle = S9.rgb(ratio.map(v => v * 255)); b.fillRect(0, 0, S9.W, S9.H);
    // söndürülen ışıkların etki alanı: yerel karartma (ışık ne kadar kısılırsa o kadar)
    for (const L of R.lights || []) {
      const k = L.role === 'lamp' ? c.lamp : L.role === 'alcove' ? c.alcove : L.role === 'window' ? c.wInt / 0.6 : 1;
      if (k >= 0.995) continue;
      const lx = R.x0 + L.x - camX, ly = L.y + (L.type === 'cone' ? L.r * 0.45 : 0);
      const gr = b.createRadialGradient(lx, ly, 0, lx, ly, L.r * 0.85);
      const a = S9.clamp((1 - k) * (L.dim || 0.55) * (L.int || 1) / 1.2, 0, 0.8);
      gr.addColorStop(0, 'rgba(0,0,0,' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      b.fillStyle = gr; b.fillRect(lx - L.r, ly - L.r, L.r * 2, L.r * 2);
    }
    g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, S9.H); g.clip();
    g.globalCompositeOperation = 'multiply';
    g.drawImage(buf.c, 0, 0);
    g.restore();
  };

  // ---------------------------------------------------------------- eklemeli ışıklar
  function radial(g, x, y, r, rgb, a, squash) {
    if (a <= 0.004) return;
    g.save();
    if (squash) { g.translate(x, y); g.scale(1, squash); g.translate(-x, -y); }
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(' + rgb.map(v => v | 0).join(',') + ',' + a.toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(' + rgb.map(v => v | 0).join(',') + ',0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.restore();
  }
  M.add = function (g, R, camX, x0, x1) {
    const c = M.cur; if (!c) return;
    g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, S9.H); g.clip();
    g.globalCompositeOperation = 'lighter';
    // şafak / pencere rengi: pencere soğuktan sıcağa dönerken camdan oda içine sızan ışık
    const W = (R.lights || []).find(L => L.role === 'window');
    if (W && c.dawn) {
      const wx = R.x0 + W.x - camX;
      radial(g, wx, W.y, W.r * 1.1, c.win, 0.22 * c.dawnK + 0.05, 0.8);
      radial(g, wx + 30, 222, 120, c.win, 0.10 * c.dawnK, 0.25);   // zemine düşen sabah ışığı
      // cam: ufuk turuncuya, üst pembe-mora döner (camın bulunduğu odada); yumuşak, kar manzarası aydınlanır
      const G = R.glass && !Array.isArray(R.glass) ? R.glass : null;
      if (G && c.dawnK > 0.01) {
        const k = c.dawnK, gx = R.x0 + G.x - camX;
        const lg = g.createLinearGradient(0, G.y, 0, G.y + G.h);
        lg.addColorStop(0, 'rgba(150,120,170,' + (0.12 * k).toFixed(3) + ')');
        lg.addColorStop(0.7, 'rgba(240,150,90,' + (0.30 * k).toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(255,190,120,' + (0.10 * k).toFixed(3) + ')');
        g.fillStyle = lg; g.fillRect(gx, G.y, G.w + 12, G.h);
      }
    }
    // kırmızı acil ışık: yalnızca odaya vurur (arayüz DOM'da, etkilenmez)
    if (c.red > 0.004) {
      for (const E of R.emergency || []) radial(g, R.x0 + E.x - camX, E.y, (E.r || 260) * 0.5, [214, 58, 52], c.red * (E.int || 0.42) * 0.9);   // lamba çevresinde kırmızı havuz, oda geneli değil
    }
    // ekranlar: ana ışık yokken ekranlar ve hücre camı ana kaynak olur
    const dark = 1 - Math.min(1, c.lamp);
    if (dark > 0.02) {
      for (const L of R.lights || []) if (L.role === 'screen') radial(g, R.x0 + L.x - camX, L.y, L.r * 1.3, S9.hex(L.color), 0.25 * dark * c.screens);
    }
    g.restore();
  };

  // kenar ışığı kaynakları: alarmda kırmızı (alfa en fazla 0,35), diğerlerinde odanın ışıkları × durum
  M.rimLights = function (R) {
    const c = M.cur;
    const out = [];
    for (const L of R.lights || []) {
      const k = L.role ? M.k(L.role) : 1;
      if (k > 0.05) out.push(Object.assign({}, L, { int: (L.int || 1) * k }));
    }
    // alarm: kırmızı kenar nabızla sıfıra inmez (rimMin), karakter kırmızı karanlıkta duvara gömülmez.
    // Nabız aynı ağır 6 sn'lik dalga; yanıp sönme yok. canli.js kenar kapalıysa eski değerler.
    const guclu = S9.Canli && S9.Canli.ayar.kenar;
    if (c && c.emergency > 0.05 && (guclu || c.red > 0.05))
      for (const E of R.emergency || [])
        out.push(guclu
          ? { x: E.x, y: E.y, r: E.r || 260, color: '#e0444a', int: c.emergency * (0.45 + 0.5 * c.pulse), rimMax: 0.55, rimMin: 0.3 * c.emergency }
          : { x: E.x, y: E.y, r: E.r || 260, color: '#c8343a', int: c.red * 0.8, rimMax: 0.35 });
    return out;
  };
})(window.S9);
