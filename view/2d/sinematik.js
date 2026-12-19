// SİNYAL 09 — opening cinematic (view only).
// Plays once after "Başla", before the night starts (Director.start), so it never touches State, the log or scoring.
// Texts live in data/scenario.js (ui.sinematik); images in assets/gorseller/sin_*.webp (Magnific, sources in
// assets/kaynak/sinematik/). Every viewer sees the same shots in the same order; it can be advanced (Space/Enter/click)
// or skipped whole (Esc / "Geç"). "Görsel efektleri azalt" turns off camera drift, snow and the beacon pulse.
// A resumed session (view/2d/devam.js) does not pass through here.
(function (S9) {
  'use strict';
  const W = 1024, H = 576;   // canvas pixels (= game canvas at RES 2)

  // Shot staging, keyed by the shot id in the data. pan: [x0, y0, x1, y1] image offset in canvas pixels.
  // beacon: light position in image pixels (slow pulse). wind: snow drift per second.
  const PLAN = {
    dag: { img: 'sin_dag', pan: [0, 0, 128, 0], snow: 1, wind: -22 },
    istasyon: { img: 'sin_istasyon', pan: [64, 36, 8, 18], snow: 0.8, wind: -14, glow: true, ust: true },   // text at the top: the building fills the lower half
    // interiors: empty panoramas baked from the game (tools/gorsel/sinematik_kareler.py), camera pans over them and
    // the crew is drawn from their own strips at the size the game draws them there (ODA). act: who does what.
    vardiya: { img: 'sin_vardiya', pan: [96, 0, 0, 0], toz: true, tint: 'rgba(24,36,64,0.30)', oda: 'vardiya',
      act: [{ id: 'burak', anim: 'talk', face: 1 }, { id: 'selin', walkFrom: -300, face: 1, sonra: 'idle' }] },
    hucre: { img: 'sin_hucre', pan: [0, 0, 96, 0], toz: true, tint: 'rgba(16,58,64,0.26)', oda: 'hucre',
      act: [{ id: 'elif', walkFrom: 330, face: -1, sonra: 'glance' }] },
    yemek: { img: 'sin_yemek', pan: [96, 0, 20, 0], toz: true, tint: 'rgba(84,44,16,0.20)', oda: 'yemek',
      act: [{ id: 'hasan', anim: 'idle', face: -1, cay: true }] },
    kule: { img: 'sin_kule', pan: [0, 30, 64, 6], snow: 1.2, wind: -34, beacon: [736, 85] },
    // the two walking up to the tower in the storm: silhouettes from the walk strips, headlamps, footprints
    firtina: { img: 'sin_kule', pan: [16, 34, 40, 22], snow: 3, wind: -260, beacon: [736, 85], storm: true, ust: true,
      walkers: [{ id: 'burak', x: 96, y: 552, h: 124 }, { id: 'player', x: 170, y: 542, h: 118 }], walkSpeed: 20 },
    sen: { img: null },
  };
  const BAR = 40;   // letterbox bar height
  // where the game draws each crew member in the baked panoramas (assets/sinematik_oda.json, same baker)
  const ODA = {"vardiya":{"w":1120,"kisiler":{"selin":{"ayakX":440,"ayakY":441,"boy":211},"burak":{"ayakX":576,"ayakY":389,"boy":160}}},"hucre":{"w":1120,"kisiler":{"elif":{"ayakX":792,"ayakY":429,"boy":199}}},"yemek":{"w":1120,"kisiler":{"hasan":{"ayakX":648,"ayakY":400,"boy":194}}}};

  const Sin = {};
  let el, cv, g, txt, btn, run = null;

  function ensureDom() {
    if (el) return;
    el = document.getElementById('sinematik');
    cv = document.getElementById('sin-cv'); cv.width = W; cv.height = H;
    g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    txt = document.getElementById('sin-metin');
    btn = document.getElementById('sin-gec');
  }

  const ease = (u) => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
  const readMs = (s) => Math.max(2800, 900 + s.length * 55);   // reading time per line

  function makeSnow(n) {
    const a = [];
    for (let i = 0; i < n; i++) a.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() < 0.25 ? 4 : 2, v: 18 + Math.random() * 40, ph: Math.random() * 6.28 });
    return a;
  }

  function draw(r, now) {
    const p = r.plans[r.i], st = PLAN[p.id] || {}, t = Math.max(0, now - r.t0), reduced = r.reduced;   // rAF time can be a little behind performance.now()
    const dur = r.dur, u = reduced ? 0.5 : ease(t / dur);
    g.fillStyle = '#05070b'; g.fillRect(0, 0, W, H);
    const im = st.img && S9.IMG && S9.IMG[st.img];
    let ox = 0, oy = 0;
    if (im) {
      const P = st.pan;
      ox = Math.round(P[0] + (P[2] - P[0]) * u); oy = Math.round(P[1] + (P[3] - P[1]) * u);
      g.drawImage(im, -ox, -oy);
      if (st.glow) {   // warm spill from the lit windows, very slow breathing (no flicker)
        const k = reduced ? 0.5 : 0.5 + 0.12 * Math.sin(now / 1900);
        const gr = g.createRadialGradient(590 - ox, 450 - oy, 10, 590 - ox, 450 - oy, 260);
        gr.addColorStop(0, 'rgba(255,190,90,' + (0.16 * k) + ')'); gr.addColorStop(1, 'rgba(255,190,90,0)');
        g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      }
      if (st.beacon) {   // tower light: 2.6 s soft pulse, never fully off
        const k = reduced ? 0.7 : 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(now / 2600 * 6.283));
        const bx = st.beacon[0] - ox, by = st.beacon[1] - oy;
        const gr = g.createRadialGradient(bx, by, 1, bx, by, 46);
        gr.addColorStop(0, 'rgba(255,70,60,' + (0.85 * k) + ')'); gr.addColorStop(0.25, 'rgba(255,40,40,' + (0.32 * k) + ')'); gr.addColorStop(1, 'rgba(255,40,40,0)');
        g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(bx - 50, by - 50, 100, 100); g.globalCompositeOperation = 'source-over';
      }
      if (st.storm) {   // darker, wind-whitened air; slow gusts (smooth, no flicker)
        g.fillStyle = 'rgba(8,12,22,0.42)'; g.fillRect(0, 0, W, H);
        const k = reduced ? 0.06 : 0.05 + 0.08 * Math.max(0, Math.sin(now / 1700));
        g.fillStyle = 'rgba(200,212,232,' + k + ')'; g.fillRect(0, 0, W, H);
      }
      if (st.walkers) drawWalkers(r, st, t, ox, oy, reduced);
      if (st.act) drawCrew(st, t, ox, oy, reduced, now);
      if (st.toz && !reduced) {   // a few slow motes in the lamp light
        g.fillStyle = 'rgba(255,226,170,0.22)';
        for (const f of r.snow.slice(0, 40)) {
          const x = (f.x + now * 0.004 * f.v / 10) % W, y = (f.y + Math.sin(now / 2400 + f.ph) * 14 + H) % H;
          g.fillRect(Math.round(x), Math.round(y), 2, 2);
        }
      }
      if (st.snow && !reduced) {
        const dt = Math.min(0.05, (now - (r.last || now)) / 1000);
        g.fillStyle = 'rgba(225,232,245,0.75)';
        for (const f of r.snow) {
          f.y += f.v * st.snow * dt; f.x += (st.wind + Math.sin(now / 900 + f.ph) * 8) * dt * (f.s / 3);
          if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
          if (f.x < -4) f.x += W + 8; else if (f.x > W + 4) f.x -= W + 8;
          if (st.storm) g.fillRect(Math.round(f.x), Math.round(f.y), f.s * 3, Math.max(1, f.s / 2)); else g.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
        }
      }
      // shade behind the text (bottom, or top for shots with st.ust) so it stays readable
      const sh = st.ust ? g.createLinearGradient(0, 210, 0, 0) : g.createLinearGradient(0, H - 210, 0, H);
      sh.addColorStop(0, 'rgba(5,7,11,0)'); sh.addColorStop(1, 'rgba(5,7,11,0.85)');
      g.fillStyle = sh; g.fillRect(0, st.ust ? 0 : H - 210, W, 210);
    }
    r.last = now;
    // letterbox
    g.fillStyle = '#05070b'; g.fillRect(0, 0, W, BAR); g.fillRect(0, H - BAR, W, BAR);
    // shot fade in/out
    const F = reduced ? 300 : 900;
    const a = Math.max(t < F ? 1 - t / F : 0, r.leaving ? Math.min(1, (now - r.leaving) / F) : 0);
    if (a > 0) { g.fillStyle = 'rgba(5,7,11,' + a + ')'; g.fillRect(0, 0, W, H); }
  }

  // dark silhouette frames of a character's walk cycle (cached per character)
  const sil = {};
  function silFrames(id) {
    if (sil[id]) return sil[id];
    const img = S9.IMG && S9.IMG[id], M = S9.SPRITE_META && S9.SPRITE_META[id];
    if (!img || !M || !M.anims || !M.anims.walk) return (sil[id] = []);
    return (sil[id] = M.anims.walk.map((i) => {
      const c = document.createElement('canvas'); c.width = M.w; c.height = M.h;
      const x = c.getContext('2d'); x.drawImage(img, i * M.w, 0, M.w, M.h, 0, 0, M.w, M.h);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0a0e17'; x.fillRect(0, 0, M.w, M.h);
      return { c, px: M.pivotX, w: M.w, h: M.h };
    }));
  }
  function drawWalkers(r, st, t, ox, oy, reduced) {
    const walk = reduced ? 4000 : t;
    st.walkers.forEach((wk, n) => {
      const F = silFrames(wk.id); if (!F.length) return;
      const k = wk.h / F[0].h, fx = wk.x + (walk / 1000) * st.walkSpeed - ox, fy = wk.y - oy;
      // footprints behind, fading into the blown snow
      g.fillStyle = 'rgba(40,52,78,0.5)';
      for (let d = 14; d < 240; d += 14) { const a = 1 - d / 240; g.globalAlpha = a * 0.7; g.fillRect(Math.round(fx - d), Math.round(fy + ((d / 14) % 2 ? 1 : -1)), 4, 2); }
      g.globalAlpha = 1;
      const fr = F[reduced ? 0 : Math.floor(walk / 1000 * 10 + n * 3) % F.length];
      g.drawImage(fr.c, Math.round(fx - fr.px * k), Math.round(fy - fr.h * k), Math.round(fr.w * k), Math.round(fr.h * k));
      // headlamp: warm point at the forehead and a soft beam ahead into the snow
      const hx = fx + wk.h * 0.13, hy = fy - wk.h * 0.86;   // forehead (the strips face right)
      const gr = g.createRadialGradient(hx, hy, 0, hx, hy, 9);
      gr.addColorStop(0, 'rgba(255,236,180,0.95)'); gr.addColorStop(1, 'rgba(255,236,180,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(hx - 10, hy - 10, 20, 20);
      const bm = g.createLinearGradient(hx, hy, hx + 170, hy);
      bm.addColorStop(0, 'rgba(255,230,170,0.22)'); bm.addColorStop(1, 'rgba(255,230,170,0)');
      g.fillStyle = bm; g.beginPath(); g.moveTo(hx, hy - 2); g.lineTo(hx + 170, hy - 34); g.lineTo(hx + 170, hy + 40); g.closePath(); g.fill();
      g.globalCompositeOperation = 'source-over';
    });
  }

  // ---- crew in the interior shots: strips scaled to the in-game size, tinted to the room light
  const kirp = {};   // per character: visible rows of the idle frame (height reference)
  function boyRef(id, M, img) {
    if (kirp[id]) return kirp[id];
    const c = document.createElement('canvas'); c.width = M.w; c.height = M.h;
    const x = c.getContext('2d', { willReadFrequently: true }); const f = M.anims.idle[0];
    x.drawImage(img, f * M.w, 0, M.w, M.h, 0, 0, M.w, M.h);
    const d = x.getImageData(0, 0, M.w, M.h).data; let top = M.h, bot = 0;
    for (let y = 0; y < M.h; y++) for (let i = 0; i < M.w; i++) if (d[(y * M.w + i) * 4 + 3] > 128) { if (y < top) top = y; if (y > bot) bot = y; }
    return (kirp[id] = { top, bot });
  }
  let tmp = null;
  function crewFrame(id, f, face, tint, k, M, img) {
    const w = Math.ceil(M.w * k), h = Math.ceil(M.h * k);
    if (!tmp) tmp = document.createElement('canvas');
    if (tmp.width < w || tmp.height < h) { tmp.width = Math.max(tmp.width, w); tmp.height = Math.max(tmp.height, h); }
    const x = tmp.getContext('2d'); x.clearRect(0, 0, tmp.width, tmp.height); x.imageSmoothingEnabled = false;
    x.save(); if (face < 0) { x.translate(w, 0); x.scale(-1, 1); }
    x.drawImage(img, f * M.w, 0, M.w, M.h, 0, 0, w, h); x.restore();
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = tint; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
    return { c: tmp, w, h };
  }
  function drawCrew(st, t, ox, oy, reduced, now) {
    const O = ODA[st.oda]; if (!O) return;
    const sec = t / 1000;
    for (const a of st.act) {
      const img = S9.IMG && S9.IMG[a.id], M = S9.SPRITE_META && S9.SPRITE_META[a.id], P = O.kisiler[a.id];
      if (!img || !M || !P) continue;
      const B = boyRef(a.id, M, img), k = P.boy / Math.max(1, B.bot - B.top);
      const fps = (M.animFps && M.animFps.walk) || 16, spd = 108;   // px/s = NPC speed 54 u/s at RES 2; the strip's walk fps is tuned to it (npm run test:ayak)
      let x = P.ayakX, anim = a.anim || 'idle', fr;
      if (a.walkFrom && !reduced) {
        const dur = Math.abs(a.walkFrom) / spd, u = Math.min(1, sec / dur);
        x = P.ayakX + a.walkFrom * (1 - u);
        anim = u < 1 ? 'walk' : a.sonra || 'idle';
      } else if (a.walkFrom) anim = a.sonra || 'idle';
      const L = (M.anims[anim] && M.anims[anim].length ? M.anims[anim] : M.anims.idle);
      const rate = anim === 'walk' ? fps : anim === 'talk' ? 5 : 2.2;
      fr = L[reduced ? 0 : Math.floor(sec * rate) % L.length];
      const S = crewFrame(a.id, fr, a.face, st.tint, k, M, img);
      // pivot: feet at P.ayakX (mirrored strips keep the pivot on the same side of the body)
      const px = a.face < 0 ? (M.w - M.pivotX) * k : M.pivotX * k;
      const dx = Math.round(x - ox - px), dy = Math.round(P.ayakY - oy - B.bot * k);
      // soft contact shadow
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(x - ox, P.ayakY - oy + 2, 26 * k * 2, 5, 0, 0, 6.283); g.fill();
      g.drawImage(S.c, 0, 0, S.w, S.h, dx, dy, S.w, S.h);
      if (a.cay) drawTea(dx, dy, S, k, a.face, M, now, reduced);
    }
  }
  // Hasan stirs his tea: the spoon tip circles in the glass, steam rises (glass at 0.733/0.385 of his idle frame)
  function drawTea(dx, dy, S, k, face, M, now, reduced) {
    const gx = dx + (face < 0 ? 1 - 0.733 : 0.733) * S.w, gy = dy + 0.385 * S.h;
    const a = reduced ? 0 : now / 260;
    g.fillStyle = 'rgba(225,225,215,0.9)';
    g.fillRect(Math.round(gx + Math.cos(a) * 3 * k * 2), Math.round(gy - 6 * k + Math.sin(a) * 1.2), 2, 2);
    if (reduced) return;
    for (let i = 0; i < 3; i++) {   // three slow wisps, each 2.4 s, offset in phase
      const u = ((now / 2400) + i / 3) % 1, y = gy - 8 - u * 50, x = gx + Math.sin(u * 6 + i) * 5;
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(150,140,125,' + (0.6 * Math.sin(u * 3.14)).toFixed(3) + ')';
      g.fillRect(Math.round(x), Math.round(y), 4, 6); g.fillRect(Math.round(x) + 1, Math.round(y) - 3, 2, 3);
      g.globalCompositeOperation = 'source-over';
    }
  }

  function showLines(r) {
    const p = r.plans[r.i];
    txt.className = p.id === 'sen' ? 'orta' : PLAN[p.id].ust ? 'ust' : '';
    txt.innerHTML = p.satirlar.slice(0, r.j + 1).map((s, k) => '<p' + (k === r.j ? ' class="yeni"' : '') + '>' + esc(s) + '</p>').join('');
    if (S9.audio && S9.audio.tts) { r.speaking = true; S9.audio.speak(p.satirlar[r.j]).then(() => { r.speaking = false; }); }
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function startPlan(r, i, now) {
    r.i = i; r.j = 0; r.t0 = now; r.leaving = 0; r.last = 0;
    const p = r.plans[i];
    r.lineAt = now + (r.reduced ? 300 : 700);
    r.dur = 1400 + p.satirlar.reduce((s, x) => s + readMs(x), 0) + 1200;   // for the camera drift
    txt.innerHTML = ''; r.shown = false;
    if (S9.audio && S9.audio.setBed) {
      const out = !!PLAN[p.id].img;
      S9.audio.setBed('disari', PLAN[p.id].storm ? 1 : PLAN[p.id].toz ? 0.12 : out ? 0.75 : 0.15, 0.8);
      if (PLAN[p.id].toz) S9.audio.setBed(p.id, 0.5, 0.8); ['vardiya', 'hucre', 'yemek'].forEach((b) => { if (b !== p.id) S9.audio.setBed(b, 0, 0.6); });
    }
    if (p.id === 'firtina' && S9.audio && S9.audio.squelch) r.squelchAt = now + 3200;
  }

  // the input: next line, next shot, or (Esc / Geç) skip everything
  function next(r, now) {
    if (r.leaving) return;
    const p = r.plans[r.i];
    if (!r.shown) { r.shown = true; showLines(r); r.lineAt = now; return; }
    if (r.j < p.satirlar.length - 1) { r.j++; showLines(r); r.lineAt = now; return; }
    r.leaving = now;
  }

  function step(now) {
    const r = run; if (!r) return;
    if (r.ending) return finishClock(r, now);
    const p = r.plans[r.i];
    if (!r.shown && now >= r.lineAt) { r.shown = true; showLines(r); r.lineAt = now; }
    else if (r.shown && !r.leaving && !r.speaking && now - r.lineAt >= readMs(p.satirlar[r.j])) next(r, now);
    if (r.squelchAt && now >= r.squelchAt) { r.squelchAt = 0; S9.audio.squelch(true); setTimeout(() => S9.audio.squelch(false), 700); }
    draw(r, now);
    const F = r.reduced ? 300 : 900;
    if (r.leaving && now - r.leaving >= F) {
      if (S9.audio && S9.audio.stopSpeak) S9.audio.stopSpeak();
      r.speaking = false;
      if (r.i + 1 < r.plans.length) startPlan(r, r.i + 1, now);
      else { r.ending = now; txt.className = 'saat'; txt.innerHTML = '<div class="s-saat">' + esc(r.data.saat) + '</div><p>' + esc(r.data.alt) + '</p>'; }
    }
    requestAnimationFrame(step);
  }

  // closing card: clock, then hand over to the game's own door intro (curtain stays black, no flash of the room)
  function finishClock(r, now) {
    g.fillStyle = '#05070b'; g.fillRect(0, 0, W, H);
    if (now - r.ending >= (r.reduced ? 1200 : 2400)) return end(r);
    requestAnimationFrame(step);
  }

  function end(r) {
    if (run !== r) return;
    run = null;
    window.removeEventListener('keydown', r.onKey, true);
    el.removeEventListener('pointerdown', r.onClick);
    btn.onclick = null;
    if (S9.audio && S9.audio.stopSpeak) S9.audio.stopSpeak();
    if (S9.audio && S9.audio.setBed) ['disari', 'vardiya', 'hucre', 'yemek'].forEach((b) => S9.audio.setBed(b, 0, 0.6));
    const c = document.getElementById('curtain');
    c.style.transition = 'none'; c.style.opacity = 1; c.classList.remove('hidden');
    if (r.tekrar) {   // watched again from the Esc menu: no door intro follows, lift the curtain here
      void c.offsetWidth; c.style.transition = 'opacity .8s ease-out'; c.style.opacity = 0;
      setTimeout(() => { if (!run) c.classList.add('hidden'); }, 850);
    }
    el.classList.add('hidden'); txt.innerHTML = '';
    Sin.son = { izlendi: !r.atlandi };
    r.done();
  }

  // Plays the cinematic; resolves when it ends or is skipped. settings: { reduced }
  Sin.oynat = function (settings, opts) {
    const data = window.S9DATA && window.S9DATA.ui && window.S9DATA.ui.sinematik;
    ensureDom();
    if (!data || !el) return Promise.resolve();
    return new Promise((done) => {
      const r = run = { data, plans: data.planlar.filter((p) => PLAN[p.id]), reduced: !!(settings && settings.reduced), snow: makeSnow(150), done, tekrar: !!(opts && opts.tekrar) };
      r.onKey = (e) => {
        if (e.key === 'Escape') { r.atlandi = true; end(r); }
        else if (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') next(r, performance.now());
        else return;
        e.preventDefault(); e.stopPropagation();
      };
      r.onClick = (e) => { if (e.target === btn) return; next(r, performance.now()); };
      window.addEventListener('keydown', r.onKey, true);
      el.addEventListener('pointerdown', r.onClick);
      btn.onclick = () => { r.atlandi = true; end(r); };
      el.classList.remove('hidden');
      startPlan(r, 0, performance.now());
      requestAnimationFrame(step);
      btn.focus({ preventScroll: true });
    });
  };
  Sin.aktif = () => !!run;
  Sin.atla = () => { if (run) { run.atlandi = true; end(run); } };   // tests and resume use this

  S9.Sinematik = Sin;
})(window.S9);
