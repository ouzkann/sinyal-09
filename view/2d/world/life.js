// Canlılık katmanı: üretilmiş (durağan) arka planları yaşayan bir yere çevirir.
//   - kar: yalnızca pencere camının parlak kısmına düşer (çerçeve ve kayıtlara değil)
//   - toz: lamba ışığında yavaşça süzülen zerreler
//   - buhar: çaydanlık/bardak üstünde kıvrılarak yükselen soluk tüy
//   - titreme: lamba ve fener ışığında hafif, ara sıra belirgin dalgalanma
//   - kırpışma: arızalı floresanın ara sıra kısa, düzensiz sönüp yanması (yanıp sönme değil, tek seferlik)
//   - yansıma: ıslak zeminde karakterlerin soluk ters görüntüsü
//   - kenar ışığı: güçlü bir ışığa yakın karakterin o ışığa bakan kenarı aydınlanır
//   - ekran parıltısı: ekranlarda yavaş soluyan ışık ve ağır kayan tarama çizgisi (L.ekran)
//   - hüzme tozu: pencereden zemine inen ışık hüzmesinde süzülen zerreler (L.huzme)
// "Görsel efektleri azalt" ayarı açıksa titreme, kırpışma, toz, buhar, tarama ve hüzme tozu durur, kar yavaşlar.
(function (S9) {
  'use strict';
  const L = (S9.Life = {});

  // 0..1 arası pürüzsüz gürültü + ara sıra kısa düşüş
  L.flicker = function (t, seed, depth) {
    if (S9.View && S9.View.vs && S9.View.vs.reduced) return 0.92;
    const n =
      0.5 * Math.sin(t * 2.1 + seed) +
      0.3 * Math.sin(t * 5.3 + seed * 2.7) +
      0.2 * Math.sin(t * 11.7 + seed * 0.3);
    const dip = Math.sin(t * 0.37 + seed * 5) > 0.985 ? 0.35 : 0;
    return S9.clamp(1 - depth * (0.5 + 0.5 * n) - dip, 0.4, 1);
  };

  // kırpışma: her `period` saniyede bir, rastgele bir anda ~0,36 sn süren düzensiz sönme dizisi.
  // Dönem içindeki an tohumdan (seed) gelir, her dönem farklıdır. 1 = tam yanık.
  L.blink = function (t, seed, period, st) {
    if ((st && st.reduced) || (S9.View && S9.View.vs && S9.View.vs.reduced)) return 1;
    const cycle = Math.floor(t / period),
      local = t - cycle * period;
    const h = Math.sin((cycle + 1) * 12.9898 + seed * 78.233) * 43758.5453; // dönem başına sözde rastgele
    const u = local - (h - Math.floor(h)) * (period - 0.7);
    return u < 0 || u > 0.36 ? 1 : u < 0.07 ? 0.18 : u < 0.15 ? 0.92 : u < 0.23 ? 0.28 : u < 0.3 ? 0.8 : 0.95;
  };

  // kırpışmanın görüntüsü: lambanın düştüğü dikey şeridi parlaklık kadar karartır
  L.blinkDim = function (g, x, w, k, depth) {
    if (k >= 0.999) return;
    g.fillStyle = 'rgba(4,8,16,' + ((1 - k) * (depth || 0.3)).toFixed(3) + ')';
    g.fillRect(Math.max(0, x), 0, w, S9.H);
  };

  // pencere camı maskesi: arka planın o bölgedeki parlak, mavimsi pikselleri
  function glassMask(R, G, i) {
    R._glass = R._glass || {};
    if (R._glass[i]) return R._glass[i];
    const d = R.layer.ctx.getImageData(G.x, G.y, G.w, G.h).data,
      m = new Uint8Array(G.w * G.h);
    for (let k = 0; k < m.length; k++) {
      const r = d[k * 4],
        g = d[k * 4 + 1],
        b = d[k * 4 + 2];
      if (G.circle) {   // yuvarlak lombar: elips içi
        const x = ((k % G.w) + 0.5) / G.w * 2 - 1, y = (((k / G.w) | 0) + 0.5) / G.h * 2 - 1;
        m[k] = x * x + y * y < 0.92 ? 1 : 0;
      } else m[k] = r * 0.3 + g * 0.59 + b * 0.11 > (G.thr || 92) && b >= r ? 1 : 0;
    }
    return (R._glass[i] = m);
  }

  // Pencere manzarası: dört katman (gök, uzak dağ, orta dağ, yakın kar) kamera kayınca farklı hızda kayar (paralaks).
  // Katmanlar camın panolarına (glassMask) sığdırılır; çerçeve, buz saçağı ve parlak kar boyadaki gibi kalır.
  // Yalnız görüntü: oyun mantığına ve günlüğe girmez. Kaynak: assets/gorseller/manzara_N.webp (Magnific, perdeden ayıklanmış).
  const MZ_F = [0.04, 0.1, 0.22, 0.4], MZ_DRIFT = [0.5, 0.2, 0, 0];
  L.manzara = function (g, R, t, ox, st) {
    const G = R.glass, im = [1, 2, 3, 4].map((i) => S9.IMG && S9.IMG['manzara_' + i]);
    if (!G || !im[0] || !im[3]) return;
    if (!R._mz) {
      R._mz = { c: S9.canvas(G.w, G.h) };
      const d = R.layer.ctx.getImageData(G.x, G.y, G.w, G.h).data, m = new Uint8Array(G.w * G.h);
      for (let k = 0; k < m.length; k++) {
        const lum = d[k * 4] * 0.3 + d[k * 4 + 1] * 0.59 + d[k * 4 + 2] * 0.11;
        m[k] = lum > 92 && lum < 184 && d[k * 4 + 2] >= d[k * 4] ? 1 : 0;
      }
      R._mz.m = m;
    }
    const Z = R._mz, c = Z.c.ctx, W = im[0].width, Hh = im[0].height;
    c.clearRect(0, 0, G.w, G.h);
    c.imageSmoothingEnabled = false;
    for (let i = 0; i < 4; i++) {
      if (!im[i]) continue;
      const sx = (((ox * MZ_F[i] + (st && st.reduced ? 0 : t * MZ_DRIFT[i])) % W) + W) % W;
      for (let k = -1; k <= Math.ceil(G.w / W); k++) c.drawImage(im[i], Math.round(k * W - sx), G.h - Hh);
    }
    // camın loş ışığına çek: manzara odanın kar ışığından parlak durmasın
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(52,66,92,0.46)';
    c.fillRect(0, 0, G.w, G.h);
    c.globalCompositeOperation = 'source-over';
    const id = c.getImageData(0, 0, G.w, G.h), q = id.data;
    for (let k = 0; k < Z.m.length; k++) if (!Z.m[k]) q[k * 4 + 3] = 0;
    c.putImageData(id, 0, 0);
    g.drawImage(Z.c.c, ox + G.x, G.y);
  };

  const flakes = [];
  for (let i = 0; i < 150; i++)
    flakes.push({
      x: Math.random(),
      y: Math.random(),
      s: 0.35 + Math.random() * 0.9,
      ph: Math.random() * 6.28,
      big: Math.random() < 0.18,
    });

  L.snow = function (g, R, t, ox, st) {
    if (!R.glass || !R.layer) return;
    const list = Array.isArray(R.glass) ? R.glass : [R.glass],
      sp = st && st.reduced ? 0.4 : 1;
    list.forEach((G, gi) => {
      const m = glassMask(R, G, gi),
        n = Math.round(flakes.length * (G.dens || 1) * (S9.Mood.cur ? S9.Mood.cur.snow : 1));
      for (let i = 0; i < n; i++) {
        const f = flakes[(i + gi * 37) % flakes.length];
        const y = ((f.y + t * 0.09 * f.s * sp) % 1) * G.h;
        const x = ((((f.x + t * 0.03 * sp + Math.sin(t * 0.9 * f.s + f.ph) * 0.012) % 1) + 1) % 1) * G.w;
        const ix = x | 0,
          iy = y | 0;
        if (!m[iy * G.w + ix]) continue;
        g.fillStyle = f.big ? 'rgba(240,246,255,0.9)' : 'rgba(225,234,248,0.6)';
        g.fillRect(ox + G.x + ix, G.y + iy, f.big ? 2 : 1, 1);
      }
    });
  };

  const motes = [];
  for (let i = 0; i < 18; i++)
    motes.push({
      x: Math.random() * 2 - 1,
      y: Math.random(),
      ph: Math.random() * 6.28,
      s: 0.4 + Math.random() * 0.6,
    });

  // lamba konisi içinde (tepe: cx,cy; aşağı doğru genişler).
  // phase: aynı odada birden çok koni varsa zerreler aynı anda hareket etmesin; rgb: ışığın rengi
  // boru damlası (fx_damla: pixelfx water/drip, 48 kare 8×6 ızgara, 72×88): bir damla 1,6 sn, sonra rastgele boşluk.
  // x,y0: karenin sol-üst köşesi; damla borunun ucunda (kare içinde y≈19) belirir, birikinti y≈78'de.
  // Azaltılmış harekette tek durağan kare. Günlüğe yazılmaz, yalnız görüntü.
  L.damla = function (g, t, x, y0, st, tohum) {
    const im = S9.IMG && S9.IMG.fx_damla;
    if (!im) return;
    let kare = 0;
    if (!(st && st.reduced)) {
      const bos = 1.5 + 1.4 * (0.5 + 0.5 * Math.sin((tohum || 1) * 12.9898)), tur = 1.6 + bos;
      const ph = (t + (tohum || 1) * 1.7) % tur;
      kare = ph < 1.6 ? Math.min(47, Math.floor(ph * 30)) : 0;
    }
    g.save();
    g.globalAlpha = 0.72;
    const sx = (kare % 8) * 72, sy = ((kare / 8) | 0) * 88, X = Math.round(x), Y = Math.round(y0);
    g.drawImage(im, sx, sy, 72, 62, X, Y, 72, 62);
    g.restore();
    // birikinti: zemin perspektifinde yassı, ışığa göre parlayan ıslak leke (sprite'taki düz gri elips yerine)
    const cx = X + 36, cy = Y + 78, RX = 12, RY = 2.6;
    for (let dy = -3; dy <= 3; dy++) {
      const u = dy / RY; if (Math.abs(u) > 1) continue;
      const hw = Math.round(RX * Math.sqrt(1 - u * u));
      g.fillStyle = dy === 3 || dy === -3 ? 'rgba(10,16,24,0.35)' : 'rgba(7,12,19,0.62)';
      g.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1);
      // ıslak yüzey: üst satırlar tavan ve lambayı yansıtır; soğuk lamba solda (güçlü), sıcak lamba sağda (zayıf)
      if (dy <= 0 && hw > 3) {
        for (let x = -hw + 1; x < hw; x += 1) {
          const k = (x + hw) / (hw * 2), cold = Math.max(0, 1 - k * 1.5) * (dy === -1 || dy === -2 ? 0.38 : 0.2), warm = Math.max(0, k - 0.6) * (dy === 0 ? 0.55 : 0.2);
          if (cold > 0.05) { g.fillStyle = 'rgba(132,205,228,' + cold.toFixed(2) + ')'; g.fillRect(cx + x, cy + dy, 1, 1); }
          if (warm > 0.05) { g.fillStyle = 'rgba(236,176,112,' + warm.toFixed(2) + ')'; g.fillRect(cx + x, cy + dy, 1, 1); }
        }
      }
    }
    if (kare >= 33) {
      // damla düşünce halka: yassı elips, büyürken solar
      const r = (kare - 33) / 14;
      for (let a = 0; a < 40; a++) {
        const ang = a / 40 * Math.PI * 2, rx = 1.5 + r * 10.5, ry = rx * 0.22;
        g.fillStyle = 'rgba(190,225,240,' + ((1 - r) * 0.55).toFixed(2) + ')';
        g.fillRect(Math.round(cx + Math.cos(ang) * rx), Math.round(cy + Math.sin(ang) * ry), 1, 1);
      }
    }
  };

  L.dust = function (g, t, cx, cy, st, phase, rgb) {
    if (st && st.reduced) return;
    t += (phase || 0) * 37.1;
    const k = S9.Mood.cur ? S9.Mood.cur.dust * S9.Mood.cur.lamp : 1; // S3'te yavaşlar, alarmda yok
    if (k < 0.05) return;
    t *= 0.4 + 0.6 * k;
    for (const m of motes) {
      const v = (m.y + t * 0.012 * m.s) % 1,
        y = cy + 6 + v * 90;
      const x = cx + m.x * (8 + v * 34) + Math.sin(t * 0.6 * m.s + m.ph) * 3;
      const a = 0.35 * k * Math.sin(v * Math.PI) * (0.6 + 0.4 * Math.sin(t * 1.7 + m.ph));
      if (a <= 0.02) continue;
      g.fillStyle = 'rgba(' + (rgb || '255,214,150') + ',' + a.toFixed(3) + ')';
      g.fillRect(Math.round(x + (phase || 0) * 3), Math.round(y), 1, 1);
    }
  };

  // buhar: (x,y) noktasından yükselen n tüy; yükseldikçe genişler ve kıvrılır, ortada en belirgin
  L.steam = function (g, t, x, y, st, n) {
    if (st && st.reduced) return;
    for (let i = 0; i < (n || 7); i++) {
      const v = (t * 0.28 + i / (n || 7)) % 1;
      const py = y - v * 22;
      const sx = x + Math.sin(t * 1.1 + i * 2.3 + v * 5) * (1.5 + v * 4);
      const a = 0.32 * Math.sin(v * Math.PI);
      if (a < 0.03) continue;
      g.fillStyle = 'rgba(226,236,246,' + a.toFixed(3) + ')';
      g.fillRect(Math.round(sx), Math.round(py), v > 0.5 ? 2 : 1, 1);
    }
  };

  // Ekran parıltısı: ekranın üstünde çok yavaş soluyan ışık (5 sn) ve yukarıdan aşağı ağır kayan soluk bir
  // tarama çizgisi (6 sn'de bir tur). Yanıp sönme yok. Işık durumuna göre (Mood.k('screen')) güçlenir.
  // Görsel efektleri azalt: sabit, hareketsiz parıltı.
  // bu turda eklenen oda efektleri (ekran parıltısı, hüzme tozu) tek düğmeyle kapanır: ?canli=0 ya da F9
  L.yeni = !/[?&]canli=0\b/.test((window.location && window.location.search) || '');
  L.ekran = function (g, t, x, y, w, h, rgb, st, seed) {
    if (!L.yeni) return;
    const k = S9.Mood.k('screen'),
      red = st && st.reduced;
    if (k < 0.05) return;
    seed = seed || 0;
    const a = (red ? 0.07 : 0.05 + 0.04 * (0.5 + 0.5 * Math.sin((2 * Math.PI * t) / 5 + seed))) * k;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = 'rgba(' + rgb + ',' + a.toFixed(3) + ')';
    g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(' + rgb + ',' + (a * 0.4).toFixed(3) + ')'; // ekran kenarından taşan soluk hale
    g.fillRect(x - 1, y - 1, w + 2, 1);
    g.fillRect(x - 1, y + h, w + 2, 1);
    g.fillRect(x - 1, y, 1, h);
    g.fillRect(x + w, y, 1, h);
    if (!red) {
      const v = (t / 6 + seed * 0.13) % 1,
        ly = y + Math.floor(v * h);
      g.fillStyle = 'rgba(' + rgb + ',' + (0.12 * k * Math.sin(v * Math.PI)).toFixed(3) + ')';
      g.fillRect(x, ly, w, 1);
    }
    g.restore();
  };

  // Işık hüzmesinde toz: pencereden zemine inen eğik hüzmenin içinde ağır süzülen zerreler.
  // H: { x0, x1: hüzmenin üst kenarı (pencere altı), y0: üst, y1: zemin, kay: zeminde yatay kayma, n, rgb }
  // Işık durumuna göre (pencere: Mood.k('window')) seyrekleşir; alarmda ve azaltılmışta yok.
  const huzmeZerre = [];
  for (let i = 0; i < 26; i++)
    huzmeZerre.push({
      u: Math.random(),
      v: Math.random(),
      ph: Math.random() * 6.28,
      s: 0.5 + Math.random() * 0.5,
    });
  L.huzme = function (g, t, ox, H, st) {
    if (!L.yeni) return;
    if (st && st.reduced) return;
    const k = S9.Mood.k(H.rol || 'window') * (S9.Mood.cur ? S9.Mood.cur.dust : 1);
    if (k < 0.08) return;
    const n = Math.min(huzmeZerre.length, H.n || 18);
    for (let i = 0; i < n; i++) {
      const z = huzmeZerre[i],
        v = (z.v + t * 0.01 * z.s) % 1, // aşağı çok ağır
        u = (z.u + Math.sin(t * 0.25 * z.s + z.ph) * 0.04 + 1) % 1,
        y = H.y0 + v * (H.y1 - H.y0),
        x = H.x0 + u * (H.x1 - H.x0) + v * H.kay,
        a = 0.3 * k * Math.sin(v * Math.PI) * (0.55 + 0.45 * Math.sin(t * 0.9 + z.ph));
      if (a <= 0.02) continue;
      g.fillStyle = 'rgba(' + (H.rgb || '200,214,240') + ',' + a.toFixed(3) + ')';
      g.fillRect(Math.round(ox + x), Math.round(y), 1, 1);
    }
  };

  // ıslak zemin: karakterleri ayak çizgisinden aşağı ters çevirip soluk çizer
  L.reflections = function (g, W, actors, camX) {
    const L0 = W.list[W.strip];
    for (const R of L0) {
      if (!R.wetFloor) continue;
      const ox = R.x0 - camX;
      if (ox > S9.W || ox + R.w < 0) continue;
      g.save();
      g.beginPath();
      g.rect(
        Math.max(0, ox),
        R.wetFloor.y0,
        Math.min(S9.W, ox + R.w) - Math.max(0, ox),
        R.wetFloor.y1 - R.wetFloor.y0,
      );
      g.clip();
      g.globalAlpha = 0.2;
      for (const a of actors) {
        if (a.x < R.x0 - 40 || a.x > R.x0 + R.w + 40) continue;
        if (a.sink > 0) continue; // merdivenden inip çıkan karakterin yansıması olmaz
        a.drawMirrored(g, camX);
      }
      g.restore();
    }
  };

  // Kenar ışığı: odadaki en güçlü yakın ışığa göre (yalnızca görsel karakterlerde).
  // Önceden bütün kenarlar bütün karakterlerin üstüne basılıyordu: arkada kalan karakterin kenar
  // çizgisi öndekinin gövdesinde "hayalet iz" gibi görünüyordu. Şimdi kenarlar ayrı bir katmanda
  // derinlik sırasıyla toplanır; her karakter çizilmeden önce kendi silüeti, gerisinde kalanların
  // kenar ışığını o katmandan siler.
  L.rims = function (g, W, actors, camX) {
    if (!L.rimBuf) {
      L.rimBuf = S9.canvas(S9.W * S9.RES, S9.H * S9.RES);
      L.rimBuf.ctx.setTransform(S9.RES, 0, 0, S9.RES, 0, 0);
      L.rimBuf.ctx.imageSmoothingEnabled = false;
    }
    const r = L.rimBuf.ctx;
    r.clearRect(0, 0, S9.W, S9.H);
    let any = false;
    for (const a of actors) {
      // actors: arkadan öne sıralı
      if (any) {
        r.globalCompositeOperation = 'destination-out';
        a.draw(r, camX);
      }
      if (!a.sprite || !a.sprite.drawRim) continue;
      const R = W.roomAt(a.x, a.strip);
      if (!R || !R.lights) continue;
      // en güçlü iki ışık: asıl kenar ışığı en güçlüsünden; karşı taraftaki ikincisi (canli.js kenar açıkken)
      // daha soluk bir karşı kenar verir, karakter karanlık zeminden iki yanından da ayrılır
      const aday = [];
      const chest = a.y - 40;
      for (const Lt of S9.Mood.rimLights(R)) {
        const lx = R.x0 + Lt.x,
          d = Math.hypot(lx - a.x, (Lt.y - chest) * 0.6);
        const w = (Lt.int || 1) * Math.max(0, 1 - d / (Lt.r * 0.9));
        if (w > 0.02 && Math.abs(lx - a.x) > 6)
          aday.push({ x: lx, color: Lt.color, max: Lt.rimMax || 0.42, w, alt: Lt.rimMin || 0 });
      }
      aday.sort((p, q) => q.w - p.w);
      const best = aday[0];
      if (!best || (best.w < 0.08 && !best.alt)) continue;
      const yon = best.x > a.x ? 1 : -1;
      r.globalCompositeOperation = 'lighter';
      a.drawRim(r, camX, yon, best.color, S9.clamp(Math.max(best.w * 0.7, best.alt), 0, best.max));
      any = true;
      const C = S9.Canli;
      if (C && C.ayar.kenar) {
        const karsi = aday.find((q) => (q.x > a.x ? 1 : -1) !== yon && q.w > 0.06);
        if (karsi)
          a.drawRim(r, camX, -yon, karsi.color, S9.clamp(karsi.w * 0.45, 0, Math.min(0.22, karsi.max)));
      }
    }
    r.globalCompositeOperation = 'source-over';
    if (!any) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.drawImage(L.rimBuf.c, 0, 0, S9.W, S9.H);
    g.restore();
  };
})(window.S9);
