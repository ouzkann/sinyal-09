// Koddan üretilen sesler (Web Audio) ve tarayıcı konuşma sentezi.
// Ortam: oda uğultusu, pencereli odalarda rüzgâr, kazan dairesinde ateş, sessiz izde ince uğultu.
// Her sesin yazılı eşdeğeri ekranda bulunur; ses kapalıyken oyun aynı bilgiyi verir.
(function (S9) {
  'use strict';
  const A = { ctx: null, on: true, vol: 0.6, beds: {} };

  function noiseBuf(ctx, sec) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    return b;
  }

  A.init = function () {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = this.ctx = new C();
    this.master = ctx.createGain(); this.master.gain.value = this.vol; this.master.connect(ctx.destination);
    this.brown = noiseBuf(ctx, 4);
    // yataklar: sürekli çalan, seviyesi odaya göre değişen katmanlar
    const bed = (name, build) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(this.master); build(g); this.beds[name] = g; };
    bed('hum', g => { [55, 110.5, 165].forEach((f, i) => { const o = ctx.createOscillator(); o.frequency.value = f; const gg = ctx.createGain(); gg.gain.value = [0.05, 0.025, 0.01][i]; o.connect(gg); gg.connect(g); o.start(); }); });
    bed('wind', g => { const s = ctx.createBufferSource(); s.buffer = this.brown; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.6;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13; const lg = ctx.createGain(); lg.gain.value = 180; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      s.connect(f); f.connect(g); s.start(); });
    bed('fire', g => { const s = ctx.createBufferSource(); s.buffer = this.brown; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; s.connect(f); f.connect(g); s.start(); });
    bed('trace', g => { const o = ctx.createOscillator(); o.frequency.value = 118; const o2 = ctx.createOscillator(); o2.frequency.value = 121; const gg = ctx.createGain(); gg.gain.value = 0.03; o.connect(gg); o2.connect(gg); gg.connect(g); o.start(); o2.start(); });
    bed('radio', g => { const s = ctx.createBufferSource(); s.buffer = this.brown; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800; s.connect(f); f.connect(g); s.start(); });
    bed('motor', g => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 48; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; o.connect(f); f.connect(g); o.start(); });
  };

  A.setBed = function (name, level, rate) {
    if (!this.ctx || !this.beds[name]) return;
    this.beds[name].gain.setTargetAtTime(this.on ? level : 0, this.ctx.currentTime, rate || 0.4);
  };

  function blip(freq, dur, type, vol, slide) {
    if (!A.ctx || !A.on) return;
    const c = A.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + dur);
    g.gain.value = vol || 0.05; g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(A.master); o.start(); o.stop(c.currentTime + dur);
  }
  function burst(dur, freq, vol, q) {
    if (!A.ctx || !A.on) return;
    const c = A.ctx, s = c.createBufferSource(); s.buffer = A.brown;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    const g = c.createGain(); g.gain.value = vol; g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    s.connect(f); f.connect(g); g.connect(A.master); s.start(0, Math.random() * 3); s.stop(c.currentTime + dur);
  }

  A.step = () => burst(0.09, 900 + Math.random() * 300, 0.18, 2);
  A.door = () => { burst(0.5, 1400, 0.12, 0.7); blip(220, 0.25, 'sine', 0.03, 140); };
  A.ui = () => blip(880, 0.05, 'square', 0.025);
  A.type = () => blip(1400 + Math.random() * 300, 0.025, 'square', 0.015);
  A.confirm = () => { blip(660, 0.08, 'square', 0.03); setTimeout(() => blip(990, 0.1, 'square', 0.03), 70); };
  A.thunk = () => { burst(0.3, 120, 0.4, 1); };
  A.power = () => blip(90, 1.4, 'sawtooth', 0.05, 220);
  A.voiceTick = (pitch) => blip(pitch || 300, 0.03, 'triangle', 0.02);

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

