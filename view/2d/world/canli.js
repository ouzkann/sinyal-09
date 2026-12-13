// Karakter canlılığı (yalnız görüntü; mantığa ve günlüğe hiçbir şey yazmaz).
//   nefes:   durma pozlarında gövde (bel üstü) çok yavaş 1 piksel iner çıkar
//   ikincil: atkı ucu ve saç topuzu gövdeden bir an geç kalır (durunca, dönünce, yürürken hafif dalgalanır)
//   iz:      adım basışında zemine göre toz/kar/su zerresi ve kısa süre kalan soluk ayak izi
//   buhar:   soğuk odalarda (oda verisinde `soguk`) seyrek, soluk nefes buharı
//   mikro:   uzun süre duran NPC ara sıra başını oyuncuya (ekrana) çevirir ya da elini çeneye götürür (şerit karesi `glance`/`hand`)
//   golge:   ayak genişliğine göre katmanlı temas gölgesi (characters.js çizer)
//   kenar:   ikinci ışığın karşı kenar ışığı ve alarmda sönmeyen kenar ışığı (life.js L.rims)
// Hepsi S9.Canli.ayar ile tek tek kapanır; ?canli=0 hepsini kapatır; F9 panelinde düğmeler.
// "Görsel efektleri azalt" açıkken hareketli olanlar (nefes, ikincil, iz, buhar) durur; gölge ve kenar
// ışığı durağandır, kalır. Bu ayar günlüğe yazılmaz. Yanıp sönme yok: en hızlı değişim nefes
// (3,6 sn'de bir iniş çıkış).
(function (S9) {
  'use strict';
  const C = (S9.Canli = {});
  const kapali = /[?&]canli=0\b/.test((window.location && window.location.search) || '');
  C.ayar = { nefes: !kapali, ikincil: !kapali, iz: !kapali, buhar: !kapali, mikro: !kapali, golge: !kapali, kenar: !kapali };
  C.azaltilmis = null; // tezgah kendi ayarını verir; oyunda View.settings.reduced okunur
  const azalt = () =>
    C.azaltilmis != null ? C.azaltilmis : !!(S9.View && S9.View.settings && S9.View.settings.reduced);
  // hareketli efekt açık mı (azaltılmışta kapalı)
  C.acik = (k) => C.ayar[k] && !azalt();

  // ---------------------------------------------------------------- karakter başı durum
  // Her karede update'te tutulur (draw birden çok kez çağrılır: yansıma, kenar katmanı, asıl çizim)
  const DURUS = { idle: 1, cross: 1, hold: 1, talk: 1 };
  C.durum = function (a) {
    if (a.view && a.view !== 'side') return null;
    const o = { b: 0, dx: 0, dy: 0 };
    if (C.acik('nefes') && DURUS[a.anim]) {
      // 3,6 sn'lik döngünün %40'ında omuzlar 1 piksel iner (nefes verme)
      const ph = (a.t + (a._cnTohum || 0)) / 3.6;
      o.b = Math.sin(ph * 2 * Math.PI) > 0.3 ? 1 : 0;
    }
    if (C.acik('ikincil')) {
      if (a.anim === 'walk')
        o.dx = Math.sin(a.t * 2 * Math.PI * 1.4) > -0.35 ? -1 : 0; // yürürken geride dalgalanır
      else if ((a._cnDur || 0) < 0.45 && a._cnYurudu)
        o.dx = -1; // durunca bir an geç kalır
      else if ((a._cnDon || 0) > 0 && (a._cnDon || 0) < 0.3)
        o.dx = -1; // dönünce eski yönde (artık arkada) kalır
      else if (a.anim !== 'work') {
        // ara sıra hafif esinti (soğuk odada daha sık)
        const ph = ((a.t + (a._cnTohum || 0) * 3) % 7.3) / 7.3;
        if (ph > 0.86) o.dx = -1;
      }
    }
    return o.b || o.dx ? o : null;
  };

  // Boşta duran NPC'nin ara sıra kısa bakış / el kareleri. Yalnız görüntü: zamanı a.t ve karakter tohumundan okur,
  // duruma yazmaz. Önce en az 3 sn durmuş olmalı; kareler 11 sn'lik döngüde bir kez (bakış 1,3 sn, el 1,6 sn).
  // Karakterin şeridinde `glance`/`hand` yoksa (Aday, Hasan'da el) o kare atlanır.
  C.mikro = function (a) {
    if (a.anim !== 'idle' || (a.view && a.view !== 'side') || !C.acik('mikro')) return null;
    const A = a.sprite && a.sprite.anims;
    if (!A || !A.glance || (a._cnDur || 0) < 3) return null;
    const per = 11, ph = (a.t + (a._cnTohum || 0) * 5) % per;
    if (ph < 1.3) return 'glance';
    if (A.hand && ph >= 5.5 && ph < 7.1) return 'hand';
    return null;
  };

  // ---------------------------------------------------------------- parçacıklar
  // havuz: P toz / kar / su zerreleri ve nefes buharı (dünya koordinatı), IZ ayak izleri.
  // Oyunda tek havuz; tezgah her kart için ayrı havuz verir.
  const ANA = { P: [], IZ: [] };
  C.havuz = () => ({ P: [], IZ: [] });
  C.sifirla = function (H) {
    H = H || ANA;
    H.P.length = 0;
    H.IZ.length = 0;
  };
  // zemin türüne göre zerre rengi: oda verisinde `zemin`
  const ZERRE = {
    islak: { c: '170,190,214', a: 0.42, n: 2, iz: 'rgba(14,20,30,', izA: 0.28, izT: 7, ust: 2 },
    kar: { c: '232,240,250', a: 0.55, n: 3, iz: 'rgba(210,222,236,', izA: 0.3, izT: 16, ust: 3 },
    toz: { c: '150,150,146', a: 0.32, n: 2, iz: null, ust: 2 },
    ahsap: { c: '176,140,96', a: 0.3, n: 2, iz: null, ust: 2 },
  };
  function adim(a, R, s, P, IZ) {
    const Z = ZERRE[R.zemin || 'toz'];
    // basan ayak: yüz yönünde hafif önde
    const fx = a.x + a.face * 2 * s,
      fy = a.y;
    for (let i = 0; i < Z.n; i++)
      P.push({
        x: fx + (Math.random() - 0.5) * 4 * s,
        y: fy - Math.random(),
        vx: (Math.random() - 0.5) * 10 - a.face * 4,
        vy: -(4 + Math.random() * 6) * (Z.ust / 2),
        t: 0,
        max: 0.45 + Math.random() * 0.25,
        c: Z.c,
        a: Z.a,
        tur: 'zerre',
      });
    if (Z.iz) {
      IZ.push({ x: Math.round(fx), y: Math.round(fy), t: 0, max: Z.izT || 3.5, c: Z.iz, a: Z.izA, strip: a.strip });
      if (IZ.length > 90) IZ.shift();
    }
  }
  function buhar(a, P) {
    const f = a.sprite && a.sprite.agiz && a.sprite.agiz(a);
    if (!f) return;
    // ağız noktası karenin kendi ölçeğinde (derinlik ölçeği zaten içinde)
    const x = a.x + a.face * f.x,
      y = a.y + f.y;
    for (let i = 0; i < 4; i++)
      P.push({
        x: x + a.face * i * 0.6,
        y: y + (Math.random() - 0.5),
        vx: a.face * (5 + Math.random() * 4),
        vy: -2 - Math.random() * 2,
        t: -i * 0.06,
        max: 1.1 + Math.random() * 0.3,
        c: '214,224,236',
        a: 0.2,
        tur: 'buhar',
      });
  }

  // Görüntü her alt adımda çağırır (presenter V.update)
  C.update = function (dt, actors, W, H) {
    const P = (H || ANA).P,
      IZ = (H || ANA).IZ;
    for (const a of actors) {
      if (a._cnTohum == null) a._cnTohum = (a.id || 'x').length * 0.71 + (a.id === 'player' ? 0 : 1.9);
      // durunca / dönünce geç kalan atkı-saç için süreler
      if (a.anim === 'walk') {
        a._cnYurudu = true;
        a._cnDur = 0;
      } else a._cnDur = (a._cnDur || 0) + dt;
      if (a._cnYon != null && a._cnYon !== a.face) a._cnDon = 0.0001;
      else if (a._cnDon) a._cnDon += dt;
      a._cnYon = a.face;
      if (!a.visible || a.strip !== W.strip || (a.view && a.view !== 'side')) continue;
      const R = W.roomAt(a.x, a.strip);
      if (!R) continue;
      const s = S9.Depth.actorScale(R, a.y) * (a.zoom || 1);
      // adım: yürüme döngüsünde basış kareleri (anims.walk dizisinin 0. ve yarısı)
      if (a.anim === 'walk' && a.sprite && a.sprite.anims && !a.sink) {
        const A = a.sprite.anims.walk,
          k = Math.floor(a.t * a.sprite.fpsOf('walk')) % A.length;
        if (k !== a._cnAdim && (k === 0 || k === A.length >> 1) && C.acik('iz')) adim(a, R, s, P, IZ);
        a._cnAdim = k;
      } else a._cnAdim = -1;
      // nefes buharı: soğuk odada, karakter başına 4,5–6 sn'de bir
      if (R.soguk && C.acik('buhar') && a.anim !== 'walk') {
        const per = 4.5 + (a._cnTohum % 1.5),
          ph = (a.t + a._cnTohum * 2) % per,
          onceki = ph - dt;
        if (onceki < 0.2 && ph >= 0.2 && Math.random() < R.soguk) buhar(a, P);
      }
    }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.t += dt;
      if (p.t >= p.max) {
        P.splice(i, 1);
        continue;
      }
      if (p.t < 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - dt * (p.tur === 'buhar' ? 1.6 : 4);
      p.vy *= 1 - dt * (p.tur === 'buhar' ? 0.6 : 3);
      if (p.tur === 'zerre') p.vy += 14 * dt; // geri çöker
    }
    for (let i = IZ.length - 1; i >= 0; i--) if ((IZ[i].t += dt) >= IZ[i].max) IZ.splice(i, 1);
    if (!C.acik('iz')) IZ.length = 0;
  };

  // zemindeki izler: oda arka planından sonra, karakterlerden önce
  C.zemin = function (g, camX, strip, H) {
    const IZ = (H || ANA).IZ;
    for (const z of IZ) {
      if (z.strip !== strip) continue;
      const a = z.a * (1 - z.t / z.max);
      if (a < 0.02) continue;
      g.fillStyle = z.c + a.toFixed(3) + ')';
      g.fillRect(z.x - camX - 1, z.y, 3, 1);
    }
  };
  // zerreler ve buhar: karakterlerle aynı ışıklı katmanda (oda ışığıyla çarpılır)
  C.parcacik = function (g, camX, H) {
    const P = (H || ANA).P;
    for (const p of P) {
      if (p.t < 0) continue;
      const u = p.t / p.max,
        a = p.a * (p.tur === 'buhar' ? Math.sin(u * Math.PI) : 1 - u);
      if (a < 0.02) continue;
      g.fillStyle = 'rgba(' + p.c + ',' + a.toFixed(3) + ')';
      const w = p.tur === 'buhar' ? (u > 0.45 ? 2 : 1) : 1;
      g.fillRect(Math.round(p.x - camX), Math.round(p.y), w, 1);
    }
  };
  // Alarmda karakter ayrımı: kırmızı renk notu (Mood.grade) karakterleri duvarla aynı koyuluğa indiriyordu.
  // Işıklı karakter katmanı (World.frontLit: karakterler oda ışığıyla çarpılmış) kırmızıya boyanıp yarı
  // saydam üstüne konur: karakterler kırmızı ortamda kalır ama duvardan bir kademe açık durur.
  // Nabızla değişmez (sabit), yanıp sönme yok. Kenar ayarıyla birlikte kapanır.
  // Maliyet: yalnız karakterlerin kapladığı dikdörtgen işlenir (tam ekran üç birleştirme ~18 ms ekliyordu).
  let ayrimBuf = null;
  C.ayrim = function (g, kat, actors, camX) {
    const c = S9.Mood && S9.Mood.cur;
    if (!C.ayar.kenar || !c || !(c.emergency > 0.05) || !kat || !actors || !actors.length) return;
    // karakterlerin ekran kutusu (oyun birimi): ayak noktasından yukarı derinlik ölçeğiyle boy, yanlara pay
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (const a of actors) {
      if (!a.visible) continue;
      const R = S9.World.roomAt(a.x, a.strip),
        s = (R ? S9.Depth.actorScale(R, a.y) : 2) * (a.zoom || 1),
        h = 60 * s,
        sx = a.x - camX;
      x0 = Math.min(x0, sx - 0.45 * h);
      x1 = Math.max(x1, sx + 0.45 * h);
      y0 = Math.min(y0, a.y - h);
      y1 = Math.max(y1, a.y + 4);
    }
    const K = S9.RES,
      X0 = Math.max(0, Math.floor(x0 * K)),
      Y0 = Math.max(0, Math.floor(y0 * K)),
      X1 = Math.min(kat.width, Math.ceil(x1 * K)),
      Y1 = Math.min(kat.height, Math.ceil(y1 * K)),
      w = X1 - X0,
      h = Y1 - Y0;
    if (w <= 0 || h <= 0) return;
    if (!ayrimBuf || ayrimBuf.w < w || ayrimBuf.h < h)
      ayrimBuf = S9.canvas(Math.max(w, ayrimBuf ? ayrimBuf.w : 0), Math.max(h, ayrimBuf ? ayrimBuf.h : 0));
    const b = ayrimBuf.ctx;
    b.globalCompositeOperation = 'copy';
    b.drawImage(kat, X0, Y0, w, h, 0, 0, w, h);
    b.globalCompositeOperation = 'multiply';
    b.fillStyle = 'rgb(232,116,106)';
    b.fillRect(0, 0, w, h);
    b.globalCompositeOperation = 'destination-in';
    b.drawImage(kat, X0, Y0, w, h, 0, 0, w, h);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 0.46 * Math.min(1, c.emergency);
    g.drawImage(ayrimBuf.c, 0, 0, w, h, X0, Y0, w, h);
    g.restore();
  };
  C.say = () => ({ parcacik: ANA.P.length, iz: ANA.IZ.length });
})(window.S9);
