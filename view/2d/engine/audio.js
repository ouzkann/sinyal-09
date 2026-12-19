// Koddan üretilen sesler (Web Audio) ve tarayıcı konuşma sentezi.
// Ortam, efekt ve alarm nabzı katmanları aşağıda.
// Her sesin yazılı eşdeğeri ekranda bulunur; ses kapalıyken oyun aynı bilgiyi verir.
(function (S9) {
  'use strict';
  const A = { ctx: null, vol: 0.6, beds: {} };

  // ---------------------------------------------------------------------------------------------
  // Üç katman, hepsi Web Audio ile üretilir (dış dosya yok; çevrimdışı tek dosya yapıda da çalışır):
  //   1) Oda ortamı: odaya göre yataklar, oda değişince 0,8 sn'de yumuşak geçiş
  //   2) Dokunsal efektler: röle tıkı, telsiz cızırtısı, boğuk adım, kapı/kilit/vana/pompa
  //   3) Alarm nabzı: alarm sürerken alçak, sert olmayan endüstriyel vuruş; çözülünce ya da sessize alınınca anında durur
  // Ses ancak bir kullanıcı hareketinden sonra açılır (init). #opt-sound ve sekmenin gizlenmesi sesi temiz keser.
  // ---------------------------------------------------------------------------------------------
  function noiseBuf(ctx, sec, kind) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w; else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }   // kahverengi gürültü
    }
    return b;
  }

  // `on`: ses açık mı. Yazılınca anında yumuşakça kısar/açar (kullanıcı ayarı, günlüğe yazılmaz).
  let onVal = true;
  Object.defineProperty(A, 'on', {
    get() { return onVal; },
    set(v) { onVal = !!v; A._apply(); },
  });
  A._apply = function () {
    if (!this.ctx) return;
    const c = this.ctx, live = onVal && !document.hidden;
    this.master.gain.cancelScheduledValues(c.currentTime);
    this.master.gain.setTargetAtTime(live ? this.vol : 0, c.currentTime, live ? 0.15 : 0.02);
    if (!live) { this.setAlarm(false); this._susp = setTimeout(() => { if (!(onVal && !document.hidden)) c.suspend && c.suspend(); }, 250); }
    else { clearTimeout(this._susp); c.resume && c.resume(); }
  };
  document.addEventListener('visibilitychange', () => A._apply());
  document.addEventListener('change', (e) => { if (e.target && e.target.id === 'opt-sound') A.on = e.target.checked; });

  // sürekli çalan kaynaklardan oda yatakları (kazançları 0'da başlar)
  function loop(ctx, buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 3); return s; }
  function osc(ctx, type, f, g, dest) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const gg = ctx.createGain(); gg.gain.value = g; o.connect(gg); gg.connect(dest); o.start(); return o; }
  function lfo(ctx, rate, depth, param) { const o = ctx.createOscillator(); o.frequency.value = rate; const g = ctx.createGain(); g.gain.value = depth; o.connect(g); g.connect(param); o.start(); }

  A.init = function () {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = this.ctx = new C();
    this.master = ctx.createGain(); this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;   // ani tepeleri sınırla
    this.master.connect(comp); comp.connect(ctx.destination);
    this.brown = noiseBuf(ctx, 4); this.white = noiseBuf(ctx, 2, 'white');
    this.beds = {}; this.room = null; this.prox = 0;
    const bed = (name, build) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(this.master); build(g); this.beds[name] = g; };
    // vardiya: yumuşak rüzgâr + zayıf telsiz gürültü tabanı
    bed('vardiya', g => {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.6; lfo(ctx, 0.13, 180, f.frequency);
      const w = ctx.createGain(); w.gain.value = 0.9; loop(ctx, this.brown).connect(f); f.connect(w); w.connect(g);
      const r = ctx.createBiquadFilter(); r.type = 'highpass'; r.frequency.value = 2200; const rg = ctx.createGain(); rg.gain.value = 0.035;
      loop(ctx, this.white).connect(r); r.connect(rg); rg.connect(g);
      osc(ctx, 'sine', 55, 0.05, g);
    });
    // koridor: soğuk, oyuk, alçak uğultu (iki hafif ayrık sinüs + dar rezonans)
    bed('koridor', g => {
      osc(ctx, 'sine', 48, 0.07, g); osc(ctx, 'sine', 48.7, 0.05, g); osc(ctx, 'sine', 96.5, 0.02, g);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 170; f.Q.value = 9; const fg = ctx.createGain(); fg.gain.value = 0.9;
      loop(ctx, this.brown).connect(f); f.connect(fg); fg.connect(g);
    });
    // hücre: derin, belli belirsiz 58 Hz elektrik/pompa uğultusu (yavaş genlik salınımı)
    bed('hucre', g => {
      const m = ctx.createGain(); m.gain.value = 0.8; m.connect(g); lfo(ctx, 0.7, 0.18, m.gain);
      osc(ctx, 'sine', 58, 0.10, m); osc(ctx, 'sine', 116, 0.03, m); osc(ctx, 'triangle', 174, 0.008, m);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240; const fg = ctx.createGain(); fg.gain.value = 0.5;
      loop(ctx, this.brown).connect(f); f.connect(fg); fg.connect(g);
    });
    // yemek: sessiz, daha sıcak oda tonu
    bed('yemek', g => {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; const fg = ctx.createGain(); fg.gain.value = 0.55;
      loop(ctx, this.brown).connect(f); f.connect(fg); fg.connect(g);
      osc(ctx, 'triangle', 110, 0.018, g); osc(ctx, 'sine', 55, 0.025, g);
    });
    // dışarı: opening cinematic only (view/2d/sinematik.js): open mountain wind, slow gusts, no room tone
    bed('disari', g => {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.8; lfo(ctx, 0.09, 260, f.frequency);
      const m = ctx.createGain(); m.gain.value = 0.9; lfo(ctx, 0.05, 0.35, m.gain);
      loop(ctx, this.brown).connect(f); f.connect(m); m.connect(g);
      const h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 1800; const hg = ctx.createGain(); hg.gain.value = 0.05;
      loop(ctx, this.white).connect(h); h.connect(hg); hg.connect(g);
    });
    // alarm nabzı için ayrı bara: anında kesilebilir
    this.alarmBus = ctx.createGain(); this.alarmBus.gain.value = 0; this.alarmBus.connect(this.master);
    this._apply();
  };

  // Oda ortamı: 0,8 sn'de yumuşak geçiş (zaman sabiti 0,27 sn ≈ %95 oturma 0,8 sn). prox: vardiyada telsiz masasına yakınlık (0..1)
  A.setRoom = function (id, prox) {
    if (!this.ctx || this.room === id) return;
    const t = this.ctx.currentTime, LV = { vardiya: 0.7, koridor: 0.7, hucre: 0.7, yemek: 0.55 };
    for (const name in this.beds) this.beds[name].gain.setTargetAtTime(name === id ? LV[name] : 0, t, 0.27);
    this.room = id;
  };
  A.setBed = function (name, level, rate) {   // eski arayüz: tek yatağı doğrudan ayarlar
    if (!this.ctx || !this.beds[name]) return;
    this.beds[name].gain.setTargetAtTime(this.on ? level : 0, this.ctx.currentTime, rate || 0.4);
  };

  // ---- kısa ses yapı taşları
  function blip(freq, dur, type, vol, slide, when) {
    if (!A.ctx || !A.on) return;
    const c = A.ctx, t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t + dur + 0.02);
  }
  function burst(dur, freq, vol, q, type, when, to) {
    if (!A.ctx || !A.on) return;
    const c = A.ctx, t = c.currentTime + (when || 0), s = c.createBufferSource(); s.buffer = type === 'white' ? A.white : A.brown;
    const f = c.createBiquadFilter(); f.type = type === 'white' ? 'bandpass' : 'bandpass'; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur); f.Q.value = q || 1;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(A.master); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02);
  }
  // endüstriyel röle tıkı: kısa yüksek geçiş darbesi + kısa alçak "tok"
  function relay(vol, when) {
    burst(0.012, 3200, 0.10 * vol, 1.2, 'white', when);
    blip(170, 0.035, 'square', 0.025 * vol, 90, when);
  }

  // ---- Katman 2: dokunsal efektler
  A.ui = () => relay(1);
  A.confirm = () => { relay(1); relay(0.8, 0.075); };
  A.step = () => burst(0.08, 230 + Math.random() * 90, 0.20, 1.4, 'brown');   // boğuk (alçak geçirimli) adım
  A.door = () => { burst(0.55, 420, 0.10, 0.8, 'brown', 0, 140); blip(120, 0.3, 'sine', 0.03, 70); relay(0.7, 0.04); };
  A.thunk = () => { burst(0.3, 120, 0.35, 1, 'brown'); blip(80, 0.16, 'sine', 0.05, 50); };
  A.locked = () => { blip(110, 0.09, 'square', 0.03, 90); blip(92, 0.14, 'square', 0.03, 70, 0.11); burst(0.22, 200, 0.22, 1, 'brown'); };
  A.voiceTick = (pitch) => blip(pitch || 300, 0.03, 'triangle', 0.02);
  // telsiz cızırtısı: açılış (kısa, parlak) ve kapanış (daha kısa, sönen kuyruk)
  A.squelch = (open) => {
    if (open) { burst(0.11, 1900, 0.10, 0.8, 'white', 0, 2600); blip(1400, 0.04, 'square', 0.012, 900, 0.07); }
    else { blip(1100, 0.035, 'square', 0.012, 700); burst(0.16, 2400, 0.08, 0.8, 'white', 0.02, 1300); }
  };
  // pompa durur/başlar: 58 Hz çevresinde süzülme; vana: ağır metalik gıcırtı + tok açılış
  A.pump = (down) => {
    if (!A.ctx || !A.on) return;
    const c = A.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(down ? 58 : 24, t); o.frequency.exponentialRampToValueAtTime(down ? 24 : 58, t + 1.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + (down ? 0.05 : 0.9)); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t + 1.6);
    burst(1.2, down ? 500 : 200, 0.05, 1, 'brown', 0, down ? 160 : 520);
  };
  A.valve = (stage) => {
    if (stage === 'half') { burst(0.6, 600, 0.07, 6, 'brown', 0, 340); blip(210, 0.5, 'sawtooth', 0.006, 150); }
    else { burst(0.35, 160, 0.30, 1, 'brown'); blip(70, 0.25, 'sine', 0.07, 45); burst(0.8, 2500, 0.03, 0.8, 'white', 0.1, 1500); }
  };

  // ---- Katman 3: alarm nabzı (iki vuruş, ~1,3 sn'de bir; ileri sürüm yalnız 0,3 sn önceden planlanır)
  A.setAlarm = function (on) {
    on = !!on;
    if (!this.ctx) { this._alarmWant = on; return; }
    if (on === !!this._alarmTimer) return;
    const c = this.ctx;
    if (!on) {
      clearInterval(this._alarmTimer); this._alarmTimer = null;
      this.alarmBus.gain.cancelScheduledValues(c.currentTime); this.alarmBus.gain.setTargetAtTime(0, c.currentTime, 0.015);   // anında sustur
      return;
    }
    if (!this.on || document.hidden) return;
    this.alarmBus.gain.cancelScheduledValues(c.currentTime); this.alarmBus.gain.setTargetAtTime(1, c.currentTime, 0.05);
    this._alarmNext = c.currentTime + 0.1;
    const plan = () => {
      while (this._alarmNext < c.currentTime + 0.3) { pulse(this._alarmNext); pulse(this._alarmNext + 0.28, 0.7); this._alarmNext += 1.3; }
    };
    plan(); this._alarmTimer = setInterval(plan, 100);
  };
  function pulse(t, k) {
    const c = A.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'triangle'; o.frequency.setValueAtTime(78, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.32);
    f.type = 'lowpass'; f.frequency.value = 220;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16 * (k || 1), t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(f); f.connect(g); g.connect(A.alarmBus); o.start(t); o.stop(t + 0.45);
  }

  // Tarayıcı konuşma sentezi (isteğe bağlı). Türkçe ses yoksa sessiz kalır; metin her zaman ekranda.
  A.speak = function (text, opts) {
    if (!this.tts || !('speechSynthesis' in window)) return Promise.resolve(false);
    return new Promise(res => {
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'tr-TR'; u.rate = (opts && opts.rate) || 0.95; u.pitch = (opts && opts.pitch) || 1;
        const v = speechSynthesis.getVoices().find(v => /^tr/i.test(v.lang));
        if (v) u.voice = v;
        u.onend = () => res(true); u.onerror = () => res(false);
        speechSynthesis.speak(u);
      } catch (e) { res(false); }
    });
  };
  A.stopSpeak = () => { try { speechSynthesis.cancel(); } catch (e) { /* yok */ } };

  S9.audio = A;
})(window.S9);

