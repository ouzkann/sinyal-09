// Derinlik katmanı. Oda boyamaları arka duvar düzleminde durur; bu dosya önlerine
// tek kaçış noktalı (ekran ortası) bir perspektif kurar:
//   - zemin ek yerleri kameraya doğru açılır, zeminin altındaki taşıyıcılar önde olduğu için
//     daha hızlı kayar (paralaks),
//   - odalar arasında ve kat uçlarında kalın yan duvarlar durur; odalar arası geçiş bu yan
//     duvarlardaki kapılardan yürünerek yapılır. Duvarın hangi yüzü görünür, kamera nereye
//     baktığına göre her karede hesaplanır.
// Yalnızca çizim yapar; kapının açık/kilitli olduğunu mantıktan (World.doors) okur.
(function (S9) {
  'use strict';
  const P = S9.PAL,
    p = S9.paint;

  const D = (S9.Depth = {
    VPX: 256,
    VPY: 120, // kaçış noktası (ekran)
    KF: 1.5, // ön düzlemin (zeminin ön kenarı) arka duvara göre büyüklüğü
    CEIL: 37,
    FLOOR: 200, // arka duvarın tavan ve zemin çizgisi
    T: 16, // yan duvar kalınlığı (arka düzlemde)
    U0: 0.3,
    U1: 0.9, // kapı açıklığının derinlik aralığı (0 arka, 1 ön)
    DTOP: 104, // kapının üst kenarı (arka düzlem ölçüsünde)
    CAM_EXTRA: 100, // kamera oda kenarını bu kadar aşabilir: yan duvar ve kapı görünsün
  });

  // Oda geometrisi: üretilmiş görselli odaların zemin çizgisi farklıdır (room.depth).
  const BASE = { CEIL: 37, FLOOR: 200, KF: 1.5 };
  D.use = function (R) {
    Object.assign(D, BASE, (R && R.depth) || {});
  };
  // ayağı y'de duran bir karakterin derinliğe göre büyüklüğü (yürüme bandının ortası = 1)
  D.actorScale = function (R, y) {
    const yFoot = y;
    // iç derinlikli oda (R.inner, ör. yemek odası): zeminin ön kısmı düz ölçekli (flatY'den önü büyümez)
    if (R && R.inner && R.inner.flatY) y = Math.max(y, R.inner.flatY);
    D.use(R);
    const front = D.VPY + (D.FLOOR - D.VPY) * D.KF;
    const u = S9.clamp((y - D.FLOOR) / (front - D.FLOOR), 0, 1);
    const mid = ((S9.FLOOR_BACK + S9.FLOOR_FRONT) / 2 - D.FLOOR) / (front - D.FLOOR);
    // actorBase: üretilmiş görselli odalarda insan boyu görselin ölçeğine uyar (referansta ~100 birim)
    const s = (D.k(u) / D.k(mid)) * ((R && R.actorBase) || 1);
    // arka duvar çizgisinin gerisine (odanın içerisine) yürüyen karakter, odanın kendi kaçış
    // noktasına (inner.vpY) göre küçülür; en fazla %60'a iner
    const back =
      R && R.inner && yFoot < D.FLOOR ? Math.max(0.6, (yFoot - R.inner.vpY) / (D.FLOOR - R.inner.vpY)) : 1;
    D.use(null);
    return s * back;
  };
  D.front = (xb) => D.VPX + (xb - D.VPX) * D.KF;
  D.k = (u) => 1 + (D.KF - 1) * u;
  D.y = (yb, u) => D.VPY + (yb - D.VPY) * D.k(u);

  // ---------------------------------------------------------------- zemin ve taşıyıcılar
  // Arka plana (ışıktan önce) çizilir; oda ışığı bunları da aydınlatır.
  D.drawFloorLines = function (g, list, camX) {
    for (const R of list) {
      const ox = R.x0 - camX;
      if (R.image || ox > S9.W + 200 || ox + R.w < -200) continue; // üretilmiş görselin kendi zemini var
      for (let lx = 0; lx <= R.w; lx += 64) {
        const xb = ox + lx,
          xf = D.front(xb);
        if (Math.max(xb, xf) < -2 || Math.min(xb, xf) > S9.W + 2) continue;
        g.globalAlpha = 0.55;
        p.line(g, xb, D.FLOOR, xf, 240, 1, P.ink);
        g.globalAlpha = 1;
        // perçinler ek yerinin hemen yanında, derinlikle aralanır
        for (const u of [0.12, 0.36, 0.6, 0.84]) {
          const x = xb + (xf - xb) * u + 3 * D.k(u),
            y = D.y(D.FLOOR, u);
          p.px(g, Math.round(x), Math.round(y), '#4a5668');
        }
      }
    }
  };

  // Zeminin altındaki taşıyıcı yapı: ön düzlemde, 1,5 kat hızlı kayar.
  D.drawUnderframe = function (g, list, camX) {
    const first = list[0],
      last = list[list.length - 1];
    const step = 120;
    for (let xw = first.x0 - 240 + 30; xw < last.x0 + last.w + 240; xw += step) {
      const x = Math.round(D.front(xw - camX));
      if (x < -120 || x > S9.W + 120) continue;
      const w = 21;
      p.rect(g, x, 252, w, 36, P.steel1);
      p.rect(g, x, 252, 1, 36, P.steel3);
      p.rect(g, x + w - 1, 252, 1, 36, P.ink);
      p.line(g, x + w, 258, x + w + 69, 300, 2, P.night);
      p.line(g, x, 258, x - 69, 300, 2, P.night);
    }
  };

  // ---------------------------------------------------------------- yan duvarlar
  // Duvar listesi: oda sınırlarındaki kapılar + her katın iki ucu.
  D.walls = function (W) {
    const out = [];
    for (const d of W.doors) if (d.strip === W.strip) out.push({ X: d.X, door: d });
    const L = W.list[W.strip],
      first = L[0],
      last = L[L.length - 1];
    out.push({ X: first.x0, end: 'L' });
    out.push({ X: last.x0 + last.w, end: 'R' });
    return out;
  };

  // Bir sütunun rengi: derinliğe göre hafif açılır (ön taraf odaya daha yakın, daha aydınlık).
  function faceCol(u) {
    return S9.shade(P.steel2, 0.78 + 0.42 * u);
  }

  // ---------------------------------------------------------------- kapı
  // Ağır sürgülü çift kanat. Kanat dokusu kanadın kendi koordinatına (lu) bağlı: kanat açılırken
  // nervürler, pencere ve ikaz şeridi kanatla birlikte kayar. yb: arka düzlem ölçüsünde yükseklik.
  const HAZ_Y = '#d6a53a',
    HAZ_K = '#17161a';
  function leafColor(lu, yb, u, sh) {
    const D0 = D.DTOP;
    if (lu > 0.965) return '#0b0d12'; // birleşme contası
    if (lu > 0.84) return Math.floor(yb * 0.5 + lu * 18) % 4 < 2 ? HAZ_Y : HAZ_K; // ikaz şeridi
    if (lu < 0.05) return S9.shade(P.steel2, sh * 0.8); // dış kenar
    if (yb > D.FLOOR - 12) {
      // tekme sacı
      if (yb > D.FLOOR - 12 && yb < D.FLOOR - 11) return S9.shade(P.steel6, sh);
      if (Math.abs(lu - 0.15) < 0.03 || Math.abs(lu - 0.7) < 0.03)
        return Math.round(yb) % 6 === 0 ? S9.shade(P.steel6, sh) : S9.shade(P.steel2, sh);
      return S9.shade(P.steel2, sh * 0.95);
    }
    if (lu > 0.28 && lu < 0.74 && yb > D0 + 15 && yb < D0 + 33) {
      // pencere
      if (yb < D0 + 16.5 || yb > D0 + 31.5 || lu < 0.3 || lu > 0.72) return S9.shade(P.steel1, sh);
      const diag = ((yb - D0) * 0.06 + lu) % 0.5;
      return diag < 0.05 ? '#5d7a94' : S9.shade('#1d2b3a', 0.9 + 0.2 * (lu - 0.28));
    }
    for (const r of [D0 + 9, D0 + 44, D0 + 66]) {
      // yatay nervürler
      if (yb >= r && yb < r + 1.2) return S9.shade(P.steel5, sh * 1.05);
      if (yb >= r + 1.2 && yb < r + 2.6) return S9.shade(P.steel1, sh);
    }
    if (Math.abs(lu - 0.1) < 0.025 && Math.round(yb) % 11 === 0) return S9.shade(P.steel6, sh); // perçin
    return S9.shade(P.steel4, sh * (0.9 + 0.12 * Math.sin(lu * 3.1)));
  }
  function drawDoorColumn(g, x, u, dTop, bot, door) {
    const t = S9.World.t || 0,
      k = D.k(u);
    const o = S9.smooth(door.open || 0),
      mid = (D.U0 + D.U1) / 2,
      half = (D.U1 - D.U0) / 2;
    // aralık: karanlık geçit, karşı odanın soğuk ışığı açıklıkla artar
    const lit = o * 0.55;
    for (let y = dTop; y < bot; y++) {
      const yb = D.VPY + (y - D.VPY) / k,
        fl = yb > D.FLOOR - 14 ? (yb - (D.FLOOR - 14)) / 14 : 0;
      p.px(g, x, y, S9.mix('#080b10', '#6fa9bd', S9.clamp(lit * (0.35 + 0.65 * fl) + lit * 0.18, 0, 0.75)));
    }
    let lu = -1;
    if (u < mid && u < D.U0 + half * (1 - o)) lu = (u - (D.U0 - half * o)) / half;
    else if (u >= mid && u > D.U1 - half * (1 - o)) lu = (D.U1 + half * o - u) / half;
    if (lu < 0) return;
    const shake = door.moving && Math.floor(t * 26) % 2 ? 1 : 0; // ağır kanat titreşimi
    const sh = 1.05 + 0.4 * u;
    for (let y = dTop; y < bot; y++) {
      const yb = D.VPY + (y - D.VPY) / k + shake * 0.6;
      p.px(g, x, y, leafColor(S9.clamp(lu, 0, 1), yb, u, sh));
    }
  }
  function drawDoorFrame(g, xb, span, door, st, label) {
    const t = S9.World.t || 0;
    const X = (u) => xb + span * u;
    // dikmeler: kalın, iç kenarı koyu (gövde hissi)
    for (const [ua, ub] of [
      [D.U0 - 0.045, D.U0],
      [D.U1, D.U1 + 0.045],
    ]) {
      const x0 = Math.round(Math.min(X(ua), X(ub))),
        x1 = Math.round(Math.max(X(ua), X(ub)));
      for (let x = x0; x <= x1; x++) {
        const u = span ? S9.clamp((x - xb) / span, 0, 1) : ua;
        const yt = Math.round(D.y(D.DTOP - 5, u)),
          yf = Math.round(D.y(D.FLOOR, u));
        const inner = ua < D.U0 ? x === (span > 0 ? x1 : x0) : x === (span > 0 ? x0 : x1);
        p.rect(g, x, yt, 1, yf - yt, inner ? P.ink : S9.shade(P.steel5, 0.85 + 0.3 * u));
        p.px(g, x, yt, P.steel6);
      }
    }
    // lento: ikaz şeritli kiriş
    const xa = Math.round(X(D.U0 - 0.045)),
      xc = Math.round(X(D.U1 + 0.045));
    for (let x = Math.min(xa, xc); x <= Math.max(xa, xc); x++) {
      const u = span ? S9.clamp((x - xb) / span, 0, 1) : 0.5;
      const y0 = Math.round(D.y(D.DTOP - 6, u)),
        y1 = Math.round(D.y(D.DTOP, u));
      for (let y = y0; y < y1; y++)
        p.px(g, x, y, y === y0 ? P.steel6 : Math.floor(x * 0.5 + y) % 4 < 2 ? HAZ_Y : HAZ_K);
      p.px(g, x, y1, P.ink);
    }
    // durum lambası kutusu: lentonun üstünde, duvara yapışık; duvarla birlikte derinliğe doğru daralır
    const um = (D.U0 + D.U1) / 2;
    // Lamba yanıp sönmez: kilit açılırken ve kapanırken amber yumuşak bir dalgayla (1,2 sn'de bir) koyulaşıp
    // açılır; yanan lambanın halesi 4 sn'lik yavaş bir ışık dalgasıyla hafifçe soluklaşıp güçlenir.
    // Görsel efektleri azalt: dalga yok, sabit.
    const s = door.state || 'idle',
      reduced = S9.View && S9.View.settings && S9.View.settings.reduced,
      wave = reduced ? 1 : 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 1.2),
      slow = reduced ? 1 : 0.82 + 0.18 * Math.sin((2 * Math.PI * t) / 4 + (door.x || 0) * 0.01);
    const lamp =
      s === 'locked'
        ? '#d8483a'
        : s === 'unlock' || s === 'closing'
          ? S9.mix('#8a5a1c', '#ffb347', 0.35 + 0.65 * wave)
          : s === 'opening' || s === 'open'
            ? '#56e08f'
            : '#c48a2e';
    const haloK = (s === 'unlock' || s === 'closing' ? 0.35 + 0.65 * wave : 1) * slow;
    const halo = s !== 'idle';
    const hw = Math.min(0.22, (11 * 0.6) / Math.max(1, Math.abs(span))),
      la = um - hw,
      lb = um + hw;
    const lxs = Math.round(Math.min(X(la), X(lb))),
      lxe = Math.round(Math.max(X(la), X(lb)));
    for (let x = lxs; x < lxe; x++) {
      const u = (x + 0.5 - xb) / span,
        tt = (u - la) / (lb - la);
      const y0 = Math.round(D.y(D.DTOP - 13, u)),
        y1 = Math.round(D.y(D.DTOP - 6, u)),
        hh = y1 - y0;
      if (halo) {
        g.globalAlpha = 0.16 * haloK;
        p.rect(g, x, y0 - 3, 1, hh + 6, lamp);
        g.globalAlpha = 0.22 * haloK;
        p.rect(g, x, y0 - 1, 1, hh + 2, lamp);
        g.globalAlpha = 1;
      }
      p.rect(g, x, y0, 1, hh, P.steel1);
      p.px(g, x, y0, P.steel5);
      p.px(g, x, y1 - 1, P.ink);
      if (tt > 0.18 && tt < 0.82 && hh >= 4) {
        const a = y0 + Math.round(hh * 0.3),
          b = y0 + Math.round(hh * 0.72);
        p.rect(g, x, a, 1, Math.max(1, b - a), lamp);
        if (tt < 0.36) p.px(g, x, a, S9.mix(lamp, '#ffffff', 0.6));
      }
    }
    if (halo) {
      // halenin duvarın üstüne vuran ince parıltısı (ön kenara doğru)
      const xe = Math.round(X(lb + hw * 1.6)),
        xs2 = Math.round(X(lb));
      for (let x = Math.min(xs2, xe); x < Math.max(xs2, xe); x++) {
        const u = (x + 0.5 - xb) / span,
          k = 1 - Math.abs((u - lb) / (hw * 1.6));
        g.globalAlpha = 0.12 * haloK * S9.clamp(k, 0, 1);
        p.rect(
          g,
          x,
          Math.round(D.y(D.DTOP - 14, u)),
          1,
          Math.round(D.y(D.DTOP - 5, u) - D.y(D.DTOP - 14, u)),
          lamp,
        );
      }
      g.globalAlpha = 1;
    }
    // açıkken eşikten odaya sızan soğuk ışık (zeminde, kameraya doğru açılan yelpaze)
    const oo = S9.smooth(door.open || 0);
    if (oo > 0.02) {
      const ax = X(D.U0),
        bx = X(D.U1),
        ay = D.y(D.FLOOR, D.U0),
        by = D.y(D.FLOOR, D.U1),
        dir = Math.sign(span || 1);
      for (let i = 0; i < 4; i++) {
        const k = (i + 1) / 4;
        g.globalAlpha = oo * 0.13 * (1 - k * 0.6);
        g.fillStyle = '#8fd0e6';
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(bx, by);
        g.lineTo(bx - dir * 28 * k, by + 14 * k);
        g.lineTo(ax - dir * 18 * k, ay + 12 * k);
        g.closePath();
        g.fill();
      }
      g.globalAlpha = 1;
    }
    // eşik
    for (
      let x = Math.min(Math.round(X(D.U0)), Math.round(X(D.U1)));
      x <= Math.max(Math.round(X(D.U0)), Math.round(X(D.U1)));
      x++
    ) {
      const u = span ? S9.clamp((x - xb) / span, 0, 1) : 0.5;
      p.px(g, x, Math.round(D.y(D.FLOOR, u)) - 1, P.steel6);
    }
    // açılırken eşikten kalkan toz
    if (door.dust > 0) {
      for (let i = 0; i < 14; i++) {
        const f = (i * 0.618) % 1,
          life = 1 - door.dust;
        const u = D.U0 + (D.U1 - D.U0) * f,
          x = Math.round(X(u) + (f - 0.5) * 10 * life * Math.sign(span || 1));
        const y = Math.round(D.y(D.FLOOR - 2 - life * (6 + 8 * ((i * 0.37) % 1)), u));
        g.globalAlpha = door.dust * 0.55;
        p.px(g, x, y, '#b9c3cf');
        g.globalAlpha = 1;
      }
    }
    // tabela: duvar düzleminde, perspektifle kısalır (karşıya dönük değil)
    if (label) drawWallSign(g, xb, span, label, um);
  }
  const signCache = {};
  function drawWallSign(g, xb, span, label, um) {
    let sc = signCache[label];
    if (!sc) {
      const w = p.textWidth(label) + 6,
        c = S9.canvas(w, 11);
      c.ctx.imageSmoothingEnabled = false;
      p.sign(c.ctx, 0, 0, label, { bg: P.steel1, fg: P.frost });
      sc = signCache[label] = { c: c.c, w };
    }
    const du = Math.min(0.85, (sc.w * 1.2) / Math.max(1, Math.abs(span))),
      ua = um - du / 2,
      ub = um + du / 2; // tabelanın duvar boyunca kapladığı derinlik
    const xa = xb + span * ua,
      xc = xb + span * ub,
      xs = Math.round(Math.min(xa, xc)),
      xe = Math.round(Math.max(xa, xc));
    if (xe < 0 || xs > S9.W || xe === xs) return;
    for (let x = xs; x < xe; x++) {
      const u = (x + 0.5 - xb) / span;
      let t = (u - ua) / (ub - ua);
      if (span < 0) t = 1 - t;
      const col = S9.clamp(Math.floor(t * sc.w), 0, sc.w - 1);
      const y0 = Math.round(D.y(D.DTOP - 27, u)),
        y1 = Math.round(D.y(D.DTOP - 16, u));
      g.drawImage(sc.c, col, 0, 1, 11, x, y0, 1, Math.max(1, y1 - y0));
    }
  }

  // Görünen yan yüz: arka kenarı xb (ekran) olan düzlem. door: kapı nesnesi ya da null.
  function drawFace(g, xb, door, st, label) {
    const xf = D.front(xb),
      span = xf - xb;
    if (Math.abs(span) < 1) return;
    const dir = span > 0 ? 1 : -1;
    const x0 = Math.round(xb),
      x1 = Math.round(xf);
    let prevU = -1;
    for (let x = x0; dir > 0 ? x <= x1 : x >= x1; x += dir) {
      if (x < 0 || x >= S9.W) {
        prevU = (x - xb) / span;
        continue;
      }
      const u = S9.clamp((x - xb) / span, 0, 1);
      const top = Math.floor(D.y(D.CEIL, u)),
        bot = Math.ceil(D.y(D.FLOOR, u));
      const inDoor = door && u >= D.U0 && u <= D.U1;
      const dTop = Math.round(D.y(D.DTOP, u));
      const col = faceCol(u);
      if (inDoor) {
        p.rect(g, x, top, 1, dTop - top, col);
        drawDoorColumn(g, x, u, dTop, bot, door);
      } else {
        p.rect(g, x, top, 1, bot - top, col);
        // doku: sütun başına sabit (titremesin), duvar boyamasındaki kumlanmaya benzer
        const ci = Math.round(u * 120); // duvar üzerindeki sütun kimliği: kamera kayınca doku yerinde kalır
        for (let yy = top + ((ci * 7) & 7); yy < bot; yy += 9 + ((ci * 13 + yy) % 5))
          p.px(g, x, yy, (ci + yy) & 1 ? S9.shade(col, 0.86) : S9.shade(col, 1.08));
        // süpürgelik ve korkuluk bandı
        const sk = Math.round(D.y(D.FLOOR - 8, u));
        p.rect(g, x, sk, 1, bot - sk, S9.shade(P.steel1, 0.9 + 0.2 * u));
        p.px(g, x, Math.round(D.y(150, u)), S9.shade(P.steel4, 0.9 + 0.2 * u));
        p.px(g, x, Math.round(D.y(70, u)), S9.shade(P.steel1, 1));
      }
      // tavan birleşimi
      p.px(g, x, top, P.ink);
      // dikey panel ek yerleri
      for (const s of [0.12, 0.95])
        if (prevU >= 0 && (prevU - s) * (u - s) <= 0)
          p.rect(g, x, top, 1, (inDoor ? dTop : bot) - top, S9.shade(P.steel1, 0.8));
      prevU = u;
    }
    if (door) drawDoorFrame(g, xb, span, door, st, label);
  }

  // Duvarın kamera önündeki kesiti: tavan çizgisinden zeminin ön kenarına kadar koyu, taralı.
  function drawCap(g, xa, xb) {
    const x0 = Math.round(Math.min(xa, xb)),
      x1 = Math.round(Math.max(xa, xb));
    if (x1 < 0 || x0 > S9.W) return;
    p.rect(g, x0, 0, x1 - x0, 247, P.steel0);
    for (let y = -40; y < 247; y += 5) p.line(g, x0, y, x1, y + (x1 - x0), 1, P.deep);
    p.rect(g, x0, 0, 1, 247, P.steel3);
    p.rect(g, x1 - 1, 0, 1, 247, P.ink);
  }

  // Bir duvarın ekran düzlemleri ve kameraya dönük yüzü.
  D.geom = function (wl, camX) {
    const T = D.T;
    // uç duvarlar oda dışında durur; ara duvarlar sınırın iki yanına taşar
    const xL = (wl.end === 'L' ? wl.X - T * 3 : wl.end === 'R' ? wl.X : wl.X - T / 2) - camX;
    const xR = (wl.end === 'L' ? wl.X : wl.end === 'R' ? wl.X + T * 3 : wl.X + T / 2) - camX;
    const side = xL > D.VPX ? 'left' : xR < D.VPX ? 'right' : 'none';
    const onScreen = !(Math.max(D.front(xR), xR) < -4 || Math.min(D.front(xL), xL) > S9.W + 4);
    return { xL, xR, side, onScreen };
  };

  // Duvar, baktığı odanın ışığıyla aydınlanır (sınırın öbür yanındaki odanınkiyle değil).
  D.facingRoom = function (wl, W, camX) {
    const L = W.list[W.strip];
    if (wl.end === 'L') return L[0];
    if (wl.end === 'R') return L[L.length - 1];
    const gm = D.geom(wl, camX);
    return W.rooms[gm.side === 'right' ? wl.door.to : wl.door.from];
  };

  // Geçilmemiş kapının ötesi: oyuncunun bulunduğu odadan bakınca duvarın öbür yanı karanlıkta kalır.
  // [{x0,x1,room}] ekran aralıkları döner; açıklık (reveal) oyuncu geçince yumuşakça açılır.
  D.beyond = function (W, camX, cur) {
    const out = [];
    D.use(cur);
    for (const wl of D.walls(W)) {
      if (!wl.door) continue;
      const { xL, xR } = D.geom(wl, camX);
      if (cur.id === wl.door.from)
        out.push({ x0: Math.round(Math.min(D.front(xL), xL)), x1: S9.W, room: wl.door.to }); // duvarın arka kenarından itibaren: altı ve üstü de dahil
      else if (cur.id === wl.door.to)
        out.push({ x0: 0, x1: Math.round(Math.max(D.front(xR), xR)), room: wl.door.from });
    }
    D.use(null);
    return out.filter((r) => r.x1 > r.x0 && r.x1 > 0 && r.x0 < S9.W);
  };

  // Yan duvarlar düz ışıkla aydınlanan ön katmana çizilir, böylece arkalarındaki odanın
  // kabartması üzerlerine basılmaz.
  D.drawWall = function (g, wl, camX, st, room) {
    const { xL, xR, side, onScreen } = D.geom(wl, camX);
    if (!onScreen) return;
    D.use(room);
    // tabela, bakılan taraftan gidilecek odanın adını gösterir
    if (side === 'left') drawFace(g, xL, wl.door, st, wl.door && wl.door.labelTo);
    else if (side === 'right') drawFace(g, xR, wl.door, st, wl.door && wl.door.labelFrom);
    else {
      // kaçış noktası duvarın içinde: yalnızca duvar ucu ve kapı ağzı görünür
      p.rect(g, Math.round(xL), D.CEIL, Math.round(xR - xL), D.FLOOR - D.CEIL, P.steel1);
      if (wl.door) p.rect(g, Math.round(xL), D.DTOP, Math.round(xR - xL), D.FLOOR - D.DTOP, '#0b0f15');
    }
    drawCap(g, D.front(xL), D.front(xR));
    // kat ucu: duvarın ötesi dışarısıdır, ekranın o kenarına kadar koyu kalır
    if (wl.end === 'L') {
      const e = Math.round(Math.min(D.front(xL), xL));
      if (e > 0) p.rect(g, 0, 0, e, S9.H, P.ink);
    }
    if (wl.end === 'R') {
      const e = Math.round(Math.max(D.front(xR), xR));
      if (e < S9.W) p.rect(g, e, 0, S9.W - e, S9.H, P.ink);
    }
    D.use(null);
  };
})(window.S9);
