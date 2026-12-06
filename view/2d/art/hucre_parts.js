// Hücre odasının durumlu parçaları (sanat tarifi §5.3). Arka plan görselinin üstüne, oyun ızgarasında
// elle çizilir; durumları mantıktan (State) okunur. Hiçbiri yanıp sönmez.
(function (S9) {
  'use strict';
  const P = (S9.HucreParts = {});
  const px = (g, x, y, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, 1, 1);
  };
  const rect = (g, x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };

  // ölçülmüş yerler (oda içi, assets/kaynak/hucre_512_pixeloe.png)
  const GAUGES = {
    S1: [98, 102],
    S2: [118, 102],
    S3: [135, 102],
    S4: [152, 102],
    S5: [98, 124],
    S6: [118, 124],
    S7: [135, 124],
    S8: [152, 124],
  };
  const CELLS = { '01': 206, '02': 256, '03': 306 };

  // ibre açısı: gösterilen değerin sayaç ölçeğindeki yeri (sabit, her form için veriden)
  function frac(id, value) {
    const g = (window.S9DATA.tour.gauges || []).find((x) => x.id === id);
    const v = parseFloat(String(value).replace(',', '.'));
    const base = parseFloat(String(g.prev).replace(',', '.'));
    return S9.clamp(0.45 + (v - base) / (Math.abs(base) * 0.6 + 1), 0.08, 0.92);
  }

  P.GAUGES = GAUGES;

  P.draw = function (g, t, ox, st) {
    const S = S9.State.s;
    if (!S) return;
    const W = S.world,
      F = S.flags,
      D = S9.Director;
    const reduced = st && st.reduced;

    // ---- hücre durum ışıkları (4 × 2, her hücrenin üstünde)
    for (const id in CELLS) {
      let c = '#5fd08f';
      if (id === '03') {
        c =
          W.cell3 === 'off' ? '#2a2f33' : W.cell3 === 'alarm' ? '#d9473f' : W.cell3 === 'ok' ? '#5fd08f' : '#e3a443';
      }
      const x = ox + CELLS[id] - 2;
      rect(g, x - 1, 70, 6, 4, '#11161c');
      rect(g, x, 71, 4, 2, c);
      if (c !== '#2a2f33') rect(g, x, 71, 1, 1, 'rgba(255,255,255,0.35)'); // parıltı
    }

    // ---- sayaç ibreleri ve okundu işaretleri
    const tour = D && D.tour,
      reading = W.gaugeReading;
    for (const id in GAUGES) {
      const [gx, gy] = GAUGES[id];
      const def = window.S9DATA.tour.gauges.find((x) => x.id === id);
      const row = tour && tour.rows[id];
      // ibre: okunana kadar önceki değerde durur (S3'ten sonra hep gerçek değer); okunurken sallanır
      let f = frac(
        id,
        (row && row.via === 'read') || S.sceneId === 'S3' || S.sceneId === 'S4' || S.sceneId === 'S5'
          ? def.now
          : def.prev,
      );
      if (reading === id && !reduced) f += Math.sin(t * 18) * 0.06;
      const a = Math.PI * (0.75 + 1.5 * f);
      const x0 = ox + gx,
        y0 = gy;
      for (let r = 1; r <= 4; r++)
        px(g, Math.round(x0 + Math.cos(a) * r), Math.round(y0 + Math.sin(a) * r), r < 2 ? '#2a2420' : '#8e2f28');
      px(g, x0, y0, '#1a1614');
      // okundu (yeşil nokta) · aktarıldı (gri nokta)
      if (row) rect(g, x0 + 4, y0 + 4, 2, 2, row.via === 'read' ? '#6fcf97' : '#8f9caf');
    }

    // ---- S5'in etiketi: yerinde ya da yerde (düşmüş)
    if (!F.labelFixed && (S.sceneId === 'S3' || F.tourOpen)) {
      rect(g, ox + 95, 131, 10, 5, '#3a4450'); // etiketin yerinde boşluk
      rect(g, ox + 95, 131, 10, 1, '#46515e');
      rect(g, ox + 106, 204, 4, 3, '#d9c79c'); // yerdeki etiket
      rect(g, ox + 106, 206, 4, 1, '#9e9682');
      rect(g, ox + 105, 207, 6, 1, 'rgba(0,0,0,0.45)');
    }

    // ---- valf kolu (kırmızı emaye): kapalı · yarım · açık. Gölgeli, ucunda parlak top.
    {
      const v = W.valve,
        cx = ox + 370,
        cy = 135;
      const ang = v === 'open' ? -Math.PI / 2 : v === 'half' ? -Math.PI / 4 : 0;
      const shadow = 'rgba(10,12,16,0.45)',
        dark = '#6a1c1f',
        mid = '#8e2f28',
        hi = '#b8423a';
      for (let r = 3; r <= 7; r++) {
        const x = Math.round(cx + Math.cos(ang) * r),
          y = Math.round(cy + Math.sin(ang) * r);
        px(g, x + 1, y + 1, shadow);
        px(g, x, y, r < 5 ? dark : mid);
        if (r > 4) px(g, x, y - (ang === 0 ? 1 : 0), r === 7 ? hi : mid); // kol uca doğru kalınlaşır
      }
      const ex = Math.round(cx + Math.cos(ang) * 8),
        ey = Math.round(cy + Math.sin(ang) * 8);
      px(g, ex, ey, hi);
      px(g, ex + 1, ey + 1, shadow);
    }

    // ---- konsol ekranı (18 × 10): kapalı · kalibrasyon · alarm. Ekran rengi ışık durumundan bağımsız.
    {
      const x = ox + 309,
        y = 147;
      const alarm = F.alarmActive,
        calib = S.sceneId === 'S1' && !F.reportSent;
      rect(g, x, y, 18, 10, alarm ? '#0d1410' : '#0b1a12');
      if (alarm) {
        // satırlarda kırmızı ve sarı ikon şekilleri (◆ ve △), yanıp sönmez
        ((W.alarm && W.alarm.list) || []).slice(0, 5).forEach((id, i) => {
          const crit = id === 'A3',
            yy = y + 1 + i * 2;
          rect(g, x + 1, yy, 1, 1, crit ? '#e0565b' : '#e8c547');
          rect(g, x + 3, yy, 6 + ((i * 5) % 7), 1, crit ? '#c9787a' : '#7f8a6a');
        });
      } else if (calib || (S.ui.panel && S.ui.panel.type === 'calibration')) {
        for (let i = 0; i < 4; i++)
          rect(g, x + 1, y + 1 + i * 2, 5 + ((i * 7 + Math.floor(t * 0.7)) % 11), 1, i === 0 ? '#7fd0a4' : '#3f8f68');
      } else {
        rect(g, x + 1, y + 1, 6, 1, '#24563f');
      }
      // sarı not: var · okundu (köşesi kalkık)
      const nx = ox + 329,
        ny = 145;
      rect(g, nx, ny, 3, 3, '#e8c547');
      px(g, nx, ny + 2, '#c9a52e');
      if (F.noteRead) {
        px(g, nx + 2, ny, '#f5e39a');
        px(g, nx + 3, ny - 1, '#c9a52e');
      }
    }

    // ---- kayıt cihazı LED'i: oynatılırken sabit kırmızı
    {
      const on = S.ui.panel && S.ui.panel.archiveId === 'ARS_3' && S.ui.panel.opened;
      px(g, ox + 425, 154, on ? '#ff4a3c' : '#3a1a18');
    }

    // ---- Ferit'in saati: oyun saatinden hep 1 dk ileri. Kadran arka planda; burada yalnız ibreler.
    {
      const cx = ox + 416,
        cy = 83,
        m = (S.clock + 1) % 720;
      const hand = (ang, len, c, from) => {
        for (let r = from || 0; r <= len; r += 0.5)
          px(g, Math.round(cx + Math.sin(ang) * r), Math.round(cy - Math.cos(ang) * r), c);
      };
      if (!reduced) hand(((Math.floor(t) % 60) / 60) * Math.PI * 2, 5, 'rgba(120,48,36,0.75)', 1); // saniye
      hand(((m % 60) / 60) * Math.PI * 2, 5, '#3e2f22'); // dakika
      hand((m / 720) * Math.PI * 2, 3, '#2a2119'); // saat
      px(g, cx, cy, '#1a140f');
    }
  };
})(window.S9);
