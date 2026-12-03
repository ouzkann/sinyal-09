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
  const P = S9.PAL, p = S9.paint;

  const D = S9.Depth = {
    VPX: 256, VPY: 120,   // kaçış noktası (ekran)
    KF: 1.5,              // ön düzlemin (zeminin ön kenarı) arka duvara göre büyüklüğü
    CEIL: 37, FLOOR: 200, // arka duvarın tavan ve zemin çizgisi
    T: 16,                // yan duvar kalınlığı (arka düzlemde)
    U0: 0.3, U1: 0.9,     // kapı açıklığının derinlik aralığı (0 arka, 1 ön)
    DTOP: 104,            // kapının üst kenarı (arka düzlem ölçüsünde)
    CAM_EXTRA: 100,       // kamera oda kenarını bu kadar aşabilir: yan duvar ve kapı görünsün
  };

  // Oda geometrisi: üretilmiş görselli odaların zemin çizgisi farklıdır (room.depth).
  const BASE = { CEIL: 37, FLOOR: 200, KF: 1.5 };
  D.use = function (R) { Object.assign(D, BASE, (R && R.depth) || {}); };
  // ayağı y'de duran bir karakterin derinliğe göre büyüklüğü (yürüme bandının ortası = 1)
  D.actorScale = function (R, y) {
    D.use(R);
    const front = D.VPY + (D.FLOOR - D.VPY) * D.KF;
    const u = S9.clamp((y - D.FLOOR) / (front - D.FLOOR), 0, 1);
    const mid = ((S9.FLOOR_BACK + S9.FLOOR_FRONT) / 2 - D.FLOOR) / (front - D.FLOOR);
    // actorBase: üretilmiş görselli odalarda insan boyu görselin ölçeğine uyar (referansta ~100 birim)
    const s = D.k(u) / D.k(mid) * ((R && R.actorBase) || 1);
    D.use(null);
    return s;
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
        const xb = ox + lx, xf = D.front(xb);
        if (Math.max(xb, xf) < -2 || Math.min(xb, xf) > S9.W + 2) continue;
        g.globalAlpha = 0.55;
        p.line(g, xb, D.FLOOR, xf, 240, 1, P.ink);
        g.globalAlpha = 1;
        // perçinler ek yerinin hemen yanında, derinlikle aralanır
        for (const u of [0.12, 0.36, 0.6, 0.84]) {
          const x = xb + (xf - xb) * u + 3 * D.k(u), y = D.y(D.FLOOR, u);
          p.px(g, Math.round(x), Math.round(y), '#4a5668');
        }
      }
    }
  };

  // Zeminin altındaki taşıyıcı yapı: ön düzlemde, 1,5 kat hızlı kayar.
  D.drawUnderframe = function (g, list, camX) {
    const first = list[0], last = list[list.length - 1];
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
    const L = W.list[W.strip], first = L[0], last = L[L.length - 1];
    out.push({ X: first.x0, end: 'L' });
    out.push({ X: last.x0 + last.w, end: 'R' });
    return out;
  };

  // Bir sütunun rengi: derinliğe göre hafif açılır (ön taraf odaya daha yakın, daha aydınlık).
  function faceCol(u) { return S9.shade(P.steel2, 0.78 + 0.42 * u); }

  // Görünen yan yüz: arka kenarı xb (ekran) olan düzlem. door: kapı nesnesi ya da null.
  function drawFace(g, xb, door, st, label) {
    const xf = D.front(xb), span = xf - xb;
    if (Math.abs(span) < 1) return;
    const dir = span > 0 ? 1 : -1;
    const x0 = Math.round(xb), x1 = Math.round(xf);
    let prevU = -1;
    for (let x = x0; dir > 0 ? x <= x1 : x >= x1; x += dir) {
      if (x < 0 || x >= S9.W) { prevU = (x - xb) / span; continue; }
      const u = S9.clamp((x - xb) / span, 0, 1);
      const top = Math.floor(D.y(D.CEIL, u)), bot = Math.ceil(D.y(D.FLOOR, u));
      const inDoor = door && u >= D.U0 && u <= D.U1;
      const dTop = Math.round(D.y(D.DTOP, u));
      const col = faceCol(u);
      if (inDoor) {
        p.rect(g, x, top, 1, dTop - top, col);
        // kapı kanatları: ortadan iki yana kayar
        const o = S9.smooth(door.open || 0), mid = (D.U0 + D.U1) / 2, half = (D.U1 - D.U0) / 2;
        const leafL = u < mid && u < D.U0 + half * (1 - o);
        const leafR = u >= mid && u > D.U1 - half * (1 - o);
        if (leafL || leafR) {
          const lc = S9.shade(P.steel4, 0.85 + 0.3 * u);
          p.rect(g, x, dTop, 1, bot - dTop, lc);
          // kanat penceresi ve tehlike şeridi
          const wy0 = Math.round(D.y(D.DTOP + 20, u)), wy1 = Math.round(D.y(D.DTOP + 38, u));
          p.rect(g, x, wy0, 1, wy1 - wy0, '#24313f');
          const sy = Math.round(D.y(D.FLOOR - 6, u));
          p.rect(g, x, sy, 1, bot - sy, (Math.floor(u * 40) % 2) ? P.ink : P.warm1);
        }
      } else {
        p.rect(g, x, top, 1, bot - top, col);
        // doku: sütun başına sabit (titremesin), duvar boyamasındaki kumlanmaya benzer
        const ci = Math.round(u * 120); // duvar üzerindeki sütun kimliği: kamera kayınca doku yerinde kalır
        for (let yy = top + ((ci * 7) & 7); yy < bot; yy += 9 + ((ci * 13 + yy) % 5)) p.px(g, x, yy, ((ci + yy) & 1) ? S9.shade(col, 0.86) : S9.shade(col, 1.08));
        // süpürgelik ve korkuluk bandı
        const sk = Math.round(D.y(D.FLOOR - 8, u));
        p.rect(g, x, sk, 1, bot - sk, S9.shade(P.steel1, 0.9 + 0.2 * u));
        p.px(g, x, Math.round(D.y(150, u)), S9.shade(P.steel4, 0.9 + 0.2 * u));
        p.px(g, x, Math.round(D.y(70, u)), S9.shade(P.steel1, 1));
      }
      // tavan birleşimi
      p.px(g, x, top, P.ink);
      // dikey panel ek yerleri
      for (const s of [0.12, 0.95]) if (prevU >= 0 && (prevU - s) * (u - s) <= 0) p.rect(g, x, top, 1, (inDoor ? dTop : bot) - top, S9.shade(P.steel1, 0.8));
      prevU = u;
    }
    if (door) {
      // kapı kasası: iki dikme ve üst lento
      const ua = D.U0, ub = D.U1;
      const xa = Math.round(xb + span * ua), xc = Math.round(xb + span * ub);
      const xs = Math.min(xa, xc), xe = Math.max(xa, xc);
      p.line(g, xa, Math.round(D.y(D.DTOP, ua)), xa, Math.round(D.y(D.FLOOR, ua)), 2, P.steel5);
      p.line(g, xc, Math.round(D.y(D.DTOP, ub)), xc, Math.round(D.y(D.FLOOR, ub)), 2, P.steel5);
      p.line(g, xa, Math.round(D.y(D.DTOP, ua)), xc, Math.round(D.y(D.DTOP, ub)), 2, P.steel6);
      // durum lambası (kilitli kırmızı, açık yeşil) kapının ön tarafında
      const locked = door.locked(st);
      const ul = Math.min(1, D.U1 + 0.04), xl = Math.round(xb + span * ul), yl = Math.round(D.y(D.DTOP + 10, ul));
      p.rect(g, xl - 2, yl, 5, 7, P.steel1);
      p.rect(g, xl - 1, yl + 1, 3, 3, locked ? P.red2 : '#3fbf7f');
      // tabela: kapının üstünde
      if (label && xe > 0 && xs < S9.W) {
        const um = (ua + ub) / 2, xm = xb + span * um, ym = Math.round(D.y(D.DTOP - 16, um));
        const tw = p.textWidth(label) + 6;
        p.sign(g, Math.round(xm - tw / 2), ym, label, { bg: P.steel1, fg: P.frost });
      }
    }
  }

  // Duvarın kamera önündeki kesiti: tavan çizgisinden zeminin ön kenarına kadar koyu, taralı.
  function drawCap(g, xa, xb) {
    const x0 = Math.round(Math.min(xa, xb)), x1 = Math.round(Math.max(xa, xb));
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
    if (wl.end === 'L') { const e = Math.round(Math.min(D.front(xL), xL)); if (e > 0) p.rect(g, 0, 0, e, S9.H, P.ink); }
    if (wl.end === 'R') { const e = Math.round(Math.max(D.front(xR), xR)); if (e < S9.W) p.rect(g, e, 0, S9.W - e, S9.H, P.ink); }
    D.use(null);
  };
})(window.S9);
