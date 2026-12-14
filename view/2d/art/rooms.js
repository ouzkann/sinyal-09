// Mekânlar. Her oda: statik boyama (bir kez), pişmiş ışıklar, kare başına çizilen hareketli
// ayrıntılar (ekranlar, LED'ler, saat, buhar, hücre sıvısı) ve odaya ait bağlantı noktaları (spots).
// Konumlar oda içi koordinattır; dünya koordinatı = oda.x0 + yerel x.
// Odalar ayrı şeritlerde durur (World.STRIPS); bağlantılar layout.js → graph.
(function (S9) {
  'use strict';
  const p = S9.paint;
  const R = {};

  // ===================== VARDİYA ODASI =====================
  // Üretilmiş arka plan (assets/gorseller → S9.IMAGES.vardiya). Görselin kendi ışığı, gölgesi ve
  // zemini var: oda yüzeyine ek ışık uygulanmaz; lights yalnızca karakterleri aydınlatır ve
  // görseldeki lambaların yerindedir. Arşiv terminali ve kahve makinesi geçici olarak kodla çizilir.
  R.vardiya = {
    name: 'Vardiya odası',
    zemin: 'islak', // adım zerresi ve iz (canli.js)
    soguk: 0.35, // nefes buharı olasılığı: büyük soğuk camlar
    w: 512,
    ambient: '#7c88a2',
    outside: true,
    image: 'vardiya',
    depth: { FLOOR: 207, CEIL: 40, KF: 1.34 }, // görselin zemin çizgisi ve ön kenarı
    camExtraL: 24, // kamera oyuncuyu izler; oda kenarını en çok 24 birim aşar (taşan kısım kenar aynalanarak dolar, world.js drawRoomsBack)
    camExtraR: 24,
    actorBase: 1.9, // görseldeki kapı ve masaya göre insan boyu
    spots: { window: 100, radio: 300, alcove: 470, terminal: 117, coffee: 156, doorR: 500 },
    // arşiv terminali ve kahve makinesi: oyun ızgarasında elle çizildi (assets/kaynak/vardiya_esyalar.png)
    props(g, r) {
      const im = S9.IMG.vardiya_esya;
      if (im) g.drawImage(im, 88, 128);
      // Duyuru panosu (lambanın altında, sıcak ışıkta): güncel ilanlar ve altta solmuş eski nöbet listesi
      const bx = 226,
        by = 110,
        bw = 32,
        bh = 21;
      p.rect(g, bx - 1, by - 1, bw + 2, bh + 2, '#2a2119');
      p.rect(g, bx - 1, by - 1, bw + 2, 1, '#5e4a36');
      p.rect(g, bx, by, bw, bh, '#6e5640');
      p.grain(g, r, bx, by, bw, bh, '#6e5640', 0.25);
      p.rect(g, bx - 1, by + bh + 1, bw + 2, 1, '#14100c'); // alt gölge
      const sheet = (x, y, w, h, c, lines, pin) => {
        p.rect(g, x + 1, y + 1, w, h, 'rgba(0,0,0,0.35)');
        p.rect(g, x, y, w, h, c);
        for (let ly = y + 2; ly < y + h - 1; ly += 2)
          p.rect(g, x + 1, ly, Math.max(1, w - 2 - r.int(0, Math.min(3, w - 3))), 1, S9.shade(c, lines));
        p.px(g, x + (w >> 1), y, pin);
      };
      sheet(bx + 12, by + 7, 13, 13, '#9e9682', 0.82, '#5d6a72'); // eski nöbet listesi (solmuş, altta)
      for (let i = 0; i < 6; i++) p.px(g, bx + 14 + i * 2, by + 18, '#7d7462');
      sheet(bx + 2, by + 2, 11, 9, '#e2cfa2', 0.7, '#c2402e'); // jeneratör duyurusu
      p.rect(g, bx + 3, by + 3, 9, 1, '#a8402c'); // kırmızı başlık
      sheet(bx + 19, by + 2, 10, 8, '#d9c79c', 0.72, '#3f7aa0');
      sheet(bx + 4, by + 13, 7, 6, '#e8d6a8', 0.75, '#c99a2e'); // küçük not
      p.px(g, bx + 21, by + 15, '#4a3c2c'); // eski listede küçük nota işareti
      p.px(g, bx + 22, by + 14, '#4a3c2c');
      // Sıcaklık çizelgesi (elektrik kutusunun altında, loş): çiviye asılı pano, kâğıt üstünde artan eğri
      const cx = 300,
        cy = 90,
        cw = 20,
        ch = 27;
      p.px(g, cx + 10, cy - 3, '#8a9096');
      p.line(g, cx + 10, cy - 2, cx + 4, cy, 1, '#3a3e44');
      p.line(g, cx + 10, cy - 2, cx + 16, cy, 1, '#3a3e44');
      p.rect(g, cx + 1, cy + 1, cw, ch, 'rgba(0,0,0,0.4)');
      p.rect(g, cx, cy, cw, ch, '#4a3d30');
      p.rect(g, cx, cy, cw, 1, '#6a5844');
      p.rect(g, cx + 7, cy - 1, 6, 3, '#6d737a'); // mandal
      p.px(g, cx + 7, cy - 1, '#9aa1a8');
      p.rect(g, cx + 2, cy + 3, cw - 4, ch - 5, '#8f918a');
      for (let gx = cx + 4; gx < cx + cw - 2; gx += 3) p.rect(g, gx, cy + 5, 1, ch - 9, '#81847e');
      for (let gy = cy + 5; gy < cy + ch - 3; gy += 3) p.rect(g, cx + 3, gy, cw - 6, 1, '#81847e');
      let py = cy + ch - 6;
      for (let gx = cx + 4; gx < cx + cw - 4; gx++) {
        const ny = py - (r.int(0, 2) === 0 ? 0 : 1);
        p.px(g, gx, ny, '#8e2f28');
        py = ny;
      }
      p.rect(g, cx + 3, cy + ch - 4, cw - 8, 1, '#5b5d58'); // son satır: kurşun kalem notu
    },
    lights: [
      { x: 100, y: 96, r: 190, color: '#8aa0c4', int: 0.6, squash: 0.8, role: 'window', dim: 0.35 }, // pencere
      { x: 228, y: 99, r: 150, color: '#ffbd68', int: 1.25, type: 'cone', spread: 1.2, role: 'lamp', dim: 0.75 }, // masa lambası
      { x: 456, y: 92, r: 110, color: '#ffa84e', int: 1.1, role: 'alcove', dim: 0.7 }, // dinlenme köşesi feneri
      { x: 116, y: 151, r: 40, color: '#76d2ab', int: 0.5, role: 'screen' }, // terminal ekranı
    ],
    // alarmda kırmızı nabız: tavandaki iki acil lamba hizası (oda içi)
    emergency: [
      { x: 150, y: 30, r: 280, int: 0.38 },
      { x: 400, y: 30, r: 260, int: 0.34 },
    ],
    glass: { x: 0, y: 49, w: 196, h: 89 }, // pencere camı (kar yalnızca camın parlak kısmına düşer)
    wetFloor: { y0: 208, y1: 237 }, // ıslak zemin: karakterlerin yansıması
    dyn(g, t, ox, st) {
      // arşiv terminali ekranı: yavaş akan satırlar ve yanıp sönen imleç
      for (let l = 0; l < 6; l++) {
        const len = 4 + ((l * 7 + Math.floor(t * 0.8)) % 15);
        p.rect(g, ox + 105, 145 + l * 2, len, 1, l === 5 ? '#7fd0a4' : '#3f8f68');
      }
      // imleç: yanıp sönmez, 2,2 sn'de bir yumuşakça soluklaşıp belirir (azaltılmışta sabit)
      g.save();
      g.globalAlpha = st && st.reduced ? 0.8 : 0.35 + 0.65 * (0.5 + 0.5 * Math.cos((2 * Math.PI * t) / 2.2));
      p.rect(g, ox + 105 + 4 + (Math.floor(t * 0.8) % 15), 155, 2, 1, '#bff5d6');
      g.restore();
      S9.Life.ekran(g, t, ox + 101, 141, 27, 19, '118,210,171', st, 0.4); // terminal ekranı parıltısı
      S9.Life.manzara(g, this, t, ox, st);
      S9.Life.snow(g, this, t, ox, st);
      S9.Life.dust(g, t, ox + 228, 106, st);
      S9.Life.huzme(g, t, ox, { x0: 24, x1: 186, y0: 132, y1: 206, kay: 34, n: 22, rgb: '196,212,240' }, st); // pencere hüzmesi
    },
    dynLights(st, t) {
      const M = S9.Mood,
        fl = M.flickerOn();
      return [
        // masa lambası ampulü (ara sıra kırpışır)
        {
          x: 228,
          y: 101,
          r: 46,
          color: '#ffc27a',
          int: 0.75,
          k: (fl ? S9.Life.flicker(t, 1.3, 0.1) : 0.95) * M.k('lamp') * S9.Life.blink(t, 1, 17, st),
          glow: 14,
          glowInt: 0.55,
        },
        // dinlenme köşesi feneri
        {
          x: 456,
          y: 94,
          r: 34,
          color: '#ff9a3c',
          int: 0.8,
          k: (fl ? S9.Life.flicker(t * 2.4, 7.1, 0.22) : 0.9) * M.k('alcove'),
          glow: 10,
          glowInt: 0.6,
        },
      ];
    },
  };

  // ===================== KAPI ARDI =====================
  // Kapı açılırken ardında görünen yer. Gidilen odanın görseli yoksa (ya da henüz yüklenmediyse)
  // basit bir koridor kesiti çizilir: tavan, iki yan duvar, arka duvar, zemin ve zeminde ışık.
  // tone: 'cool' (soğuk, mavimsi) ya da 'warm' (sıcak, lamba ışığı)
  S9.drawBeyond = function (g, x, y, w, h, tone) {
    const cool = tone === 'cool',
      bx0 = x + Math.round(w * 0.26), // arka duvarın sol ve sağ kenarı
      bx1 = x + w - Math.round(w * 0.26),
      by0 = y + Math.round(h * 0.2), // arka duvarın üst ve alt kenarı
      by1 = y + h - Math.round(h * 0.26),
      C = cool
        ? ['#111823', '#18212d', '#141c27', '#22303f', '#1d2531']
        : ['#0c1016', '#121821', '#0f141c', '#1a212b', '#1b2028']; // tavan, sol, sağ, arka, zemin
    g.fillStyle = C[0];
    g.fillRect(x, y, w, h);
    g.fillStyle = C[1]; // sol duvar
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(bx0, by0);
    g.lineTo(bx0, by1);
    g.lineTo(x, y + h);
    g.fill();
    g.fillStyle = C[2]; // sağ duvar
    g.beginPath();
    g.moveTo(x + w, y);
    g.lineTo(bx1, by0);
    g.lineTo(bx1, by1);
    g.lineTo(x + w, y + h);
    g.fill();
    g.fillStyle = C[3]; // arka duvar
    g.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
    g.fillStyle = cool ? 'rgba(150,180,215,0.28)' : 'rgba(190,210,225,0.22)'; // arka duvarda ışık çizgisi
    g.fillRect(bx0 + 1, by0 + 2, bx1 - bx0 - 2, 1);
    g.fillStyle = C[4]; // zemin
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(bx0, by1);
    g.lineTo(bx1, by1);
    g.lineTo(x + w, y + h);
    g.fill();
    // zemin ek yerleri: öne doğru genişler
    g.fillStyle = 'rgba(70,78,90,0.5)';
    for (const k of [0.25, 0.5, 0.75]) {
      const ly = Math.round(by1 + (y + h - by1) * k),
        lw = bx1 - bx0 + (w - (bx1 - bx0)) * k;
      g.fillRect(Math.round(x + (w - lw) / 2), ly, Math.round(lw), 1);
    }
    // arka duvar dibinde ışık havuzu
    const mx = (bx0 + bx1) / 2,
      gr = g.createRadialGradient(mx, by1, 0, mx, by1, w * 0.5);
    gr.addColorStop(0, cool ? 'rgba(138,160,196,0.25)' : 'rgba(255,190,110,0.22)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    // kasa gölgeleri
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fillRect(x + w - 2, y, 2, h);
    g.fillRect(x, y, 1, h);
  };

  // Kapı ardında gidilen odanın gerçek kesiti (GORSEL_TEKNIKLER §12): o odanın katmanından src
  // dilimi alınır (src.x sol kenar, src.y0..y1 yükseklik), kapı açıklığına oranı korunarak çizilir,
  // biraz karartılır ve kenarlara gölge düşer. Oda hazır değilse drawBeyond'a düşer.
  S9.drawBeyondRoom = function (g, x, y, w, h, roomId, src, tone) {
    const Rm = S9.World && S9.World.rooms && S9.World.rooms[roomId];
    if (!Rm || !Rm.layer) return S9.drawBeyond(g, x, y, w, h, tone);
    const sw = w / (h / (src.y1 - src.y0)); // kaynakta alınacak en (oran korunur)
    g.save();
    g.imageSmoothingEnabled = false;
    g.drawImage(Rm.layer.c, src.x, src.y0, sw, src.y1 - src.y0, x, y, w, h);
    g.fillStyle = 'rgba(6,9,14,0.38)';
    g.fillRect(x, y, w, h);
    const side = g.createLinearGradient(x, 0, x + w, 0);
    side.addColorStop(0, 'rgba(0,0,0,0.55)');
    side.addColorStop(0.12, 'rgba(0,0,0,0)');
    side.addColorStop(0.88, 'rgba(0,0,0,0)');
    side.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = side;
    g.fillRect(x, y, w, h);
    const topShade = g.createLinearGradient(0, y, 0, y + h * 0.25);
    topShade.addColorStop(0, 'rgba(0,0,0,0.5)');
    topShade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = topShade;
    g.fillRect(x, y, w, h * 0.25);
    g.restore();
  };

  // ===================== HÜCRE ODASI =====================
  // Üretilmiş arka plan (Seedream 5.5, vardiya odasından düzenleme; assets/kaynak/hucre_*). Vardiya
  // odasıyla aynı kamera ve derinlik: karakterler iki odada aynı boyda durur.
  // Ölçülen yerler (oda içi): sol kapı 35–60 · tablet 8–38 · sayaçlar 95–158 (2 sıra × 4) · cam 165–350 ·
  // hücreler 206 / 256 / 306 · konsol 300–340 · valf kolu 370,135 · raf 390–445 · saat 416,83 · sağ kapı 462–505.
  R.hucre = {
    name: 'Hücre odası',
    zemin: 'toz',
    w: 512,
    ambient: '#7c88a2',
    image: 'hucre',
    depth: { FLOOR: 207, CEIL: 40, KF: 1.34 },
    camExtraL: 24,
    camExtraR: 24,
    walk: [42, 468], // iki kapının önünde durulur
    actorBase: 1.9,
    doorL: { x: 36, y: 78, w: 18, h: 129 }, // sol kapı kanadı (koridora çıkış; açılınca sola kayar)
    props(g) {
      // kapı kanadını görselden kes: açılırken ayrı katman olarak kaydırılır
      {
        const D = this.doorL,
          c = S9.canvas(D.w, D.h);
        c.ctx.drawImage(g.canvas, D.x, D.y, D.w, D.h, 0, 0, D.w, D.h);
        this._slab = c;
      }
      // görselde yanık çıkan acil lambalar: normalde sönük (alarmda S9.Mood yakar)
      for (const [x, y] of [
        [111, 28],
        [424, 28],
      ]) {
        g.save();
        g.globalCompositeOperation = 'multiply';
        const gr = g.createRadialGradient(x, y, 0, x, y, 24);
        gr.addColorStop(0, 'rgb(46,44,52)');
        gr.addColorStop(0.3, 'rgb(70,72,84)');
        gr.addColorStop(0.6, 'rgb(150,160,175)');
        gr.addColorStop(1, 'rgb(255,255,255)');
        g.fillStyle = gr;
        g.fillRect(x - 25, y - 25, 50, 50);
        // halenin kırmızısını duvar rengine çek (doygunluğu düşür)
        g.globalCompositeOperation = 'saturation';
        g.fillStyle = 'rgba(128,128,128,0.6)';
        g.beginPath();
        g.arc(x, y, 22, 0, Math.PI * 2);
        g.fill();
        // kafesin sönük kırmızı camı (gövde seçilsin)
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = 'rgba(90,30,34,0.55)';
        g.fillRect(x - 2, y - 2, 5, 4);
        g.restore();
      }
    },
    lights: [
      { x: 256, y: 24, r: 240, color: '#dfe6ee', int: 1.0, type: 'cone', spread: 1.6, role: 'lamp', dim: 0.6 }, // floresan
      { x: 256, y: 130, r: 170, color: '#7fc6c0', int: 0.6, role: 'cells' }, // hücre camı arkası
      { x: 320, y: 150, r: 36, color: '#76d2ab', int: 0.6, role: 'screen' }, // konsol ekranı
      { x: 23, y: 140, r: 20, color: '#9fb8d0', int: 0.4, role: 'screen' }, // sayaç tableti
    ],
    emergency: [
      { x: 111, y: 28, r: 260, int: 0.42 },
      { x: 424, y: 28, r: 260, int: 0.42 },
    ],
    // tint: sıvının rengi (01-02 teal, 03 amber)
    cells: [
      { id: '01', x: 189, w: 36, tint: [200, 250, 235] },
      { id: '02', x: 238, w: 36, tint: [200, 250, 235] },
      { id: '03', x: 288, w: 36, tint: [255, 222, 160] },
    ],
    dyn(g, t, ox, st) {
      const M = S9.Mood.cur,
        W = S9.State.s.world,
        scene = S9.State.s.sceneId,
        reduced = st && st.reduced,
        blink = S9.Mood.k('lamp') > 0.3 ? S9.Life.blink(t, 2, 11, st) : 1; // floresan kırpışması
      S9.Life.blinkDim(g, ox, 512, blink, 0.28);
      S9.Life.dust(g, t, ox + 256, 30, st, 1, '200,240,235');
      S9.Life.ekran(g, t, ox + 309, 144, 21, 12, '118,210,171', st, 1.7); // konsol ekranı
      S9.Life.ekran(g, t, ox + 13, 129, 21, 20, '150,184,208', st, 3.1); // sayaç tableti
      // hücre iç ışığı: çok yavaş dalgalanma (12 sn, ±%4); alarmda kısılır
      const ci = M ? M.cellInt : 1,
        breathe = reduced ? 0 : 0.04 * Math.sin((t * 2 * Math.PI) / 12),
        live = this._live || (this._live = {}), // hücre başına sıvı seviyesi, baloncuk ve zerreler
        dt = Math.min(0.05, t - (this._lt == null ? t : this._lt));
      this._lt = t;
      for (const C of this.cells) {
        const x = ox + C.x,
          top = 95, // sıvı sütununun üstü ve dibi
          bot = 155,
          span = bot - top,
          L = live[C.id] || (live[C.id] = { level: 0.92, b: [] });
        // hedef seviye, baloncuk yoğunluğu (fizz) ve yüzey dalgası
        let target = 0.92,
          fizz = 1,
          wobble = 0;
        if (W.generator === 'aktif' && C.id !== '03') target = 0.78; // jeneratör çekerken diğerleri düşer
        if (C.id === '03') {
          fizz = 1.2 + 1.6 * (M ? M.cell3 : 0.25); // gece ilerledikçe 03 kaynar
          if (scene === 'P1' && W.consoleBusy) {
            target = 0.84 + 0.06 * Math.sin(t * 5); // kalibrasyon sırasında seviye oynar
            fizz = 1.2;
          }
          if (W.cell3 === 'alarm') {
            fizz = 3.2;
            wobble = 0.06;
            target = 0.8;
          }
          if (W.cell3 === 'ok') {
            fizz = 0.7;
            target = 0.92;
          }
          if (W.cell3 === 'off') {
            fizz = 0;
            target = 0.12; // boşaltıldı
          }
        }
        if (ci < 0.5) fizz *= 0.5;
        L.level += (target - L.level) * Math.min(1, dt * (W.cell3 === 'off' ? 0.5 : 1.2));
        const level = L.level + (reduced ? 0 : wobble * Math.sin(t * 3.1 + C.x)),
          surf = Math.round(bot - span * level); // sıvı yüzeyi (ekran y)
        // yüzeyin üstü boş: koyu
        if (surf > top) {
          g.fillStyle = 'rgba(8,14,18,0.55)';
          g.fillRect(x, top, C.w - 6, surf - top);
        }
        g.fillStyle = 'rgba(' + C.tint.join(',') + ',0.35)'; // yüzey çizgisi
        g.fillRect(x + 1, surf, C.w - 8, 1);
        // oda ışığı kısılınca hücre içi de kararır
        let a = S9.clamp((1 - ci) * 0.65 - breathe, 0, 0.8);
        if (C.id === '03' && W.cell3 === 'off') a = 0.7;
        if (a > 0.01) {
          g.fillStyle = 'rgba(6,10,14,' + a.toFixed(3) + ')';
          g.fillRect(x, Math.max(top, surf), C.w - 6, bot - Math.max(top, surf));
        }
        if (C.id === '03' && M && W.cell3 !== 'off') {
          // görselde 03 amber; gece başında teal'e yakın, gece ilerledikçe amber (atmosfer, ipucu değil)
          const teal = S9.clamp(0.55 - M.cell3 * 0.7, 0, 0.5);
          if (teal > 0.01) {
            g.save();
            g.globalCompositeOperation = 'color';
            g.fillStyle = 'rgba(127,198,192,' + teal.toFixed(3) + ')';
            g.fillRect(x, top, C.w, span);
            g.restore();
          }
        } else if (breathe > 0 && C.id !== '03') {
          g.fillStyle = 'rgba(127,198,192,' + (breathe * 0.6).toFixed(3) + ')';
          g.fillRect(x, top, C.w - 6, span);
        }
        // sıvının kendi parıltısı ve içinde kayan iki ışık şeridi
        if (!reduced && level > 0.2) {
          const iw = C.w - 8,
            ly = Math.max(top, surf + 1),
            lh = bot - ly;
          g.save();
          g.globalCompositeOperation = 'lighter';
          const glow = 0.05 + 0.04 * Math.sin(t * 1.3 + C.x * 0.7); // yavaş "nefes alan" parlama
          g.fillStyle =
            'rgba(' + (C.id === '03' && W.cell3 !== 'ok' ? '255,190,110' : '70,200,176') + ',' + glow.toFixed(3) + ')';
          g.fillRect(x + 1, ly, iw, lh);
          for (let i = 0; i < 2; i++) {
            const sx = ((t * (4 + i * 2.5) + C.x * 3 + i * 17) % (iw + 6)) - 3;
            g.fillStyle = 'rgba(190,255,240,' + (0.1 + 0.05 * Math.sin(t * 2 + i)).toFixed(3) + ')';
            g.fillRect(Math.round(x + 1 + sx), ly, 2, lh);
          }
          g.restore();
        }
        // baloncuklar (sık küçük + seyrek iri) ve süzülen zerreler (GORSEL_TEKNIKLER §14)
        if (!reduced) {
          L.acc = (L.acc || 0) + dt * fizz * 6;
          while (L.acc > 1) {
            L.acc -= 1;
            L.b.push({
              x: 3 + Math.random() * (C.w - 12),
              y: bot - 1 - Math.random() * 3,
              v: 12 + Math.random() * 16 * (0.6 + 0.3 * fizz),
              ph: Math.random() * 6,
              big: Math.random() < 0.28,
            });
          }
          const col = C.id === '03' && M && W.cell3 !== 'ok' ? C.tint : [200, 250, 235],
            hi = col.map((v) => Math.min(255, v + 45));
          L.b = L.b.filter((b) => {
            b.y -= b.v * dt;
            b.x += Math.sin(t * 4 + b.ph) * 0.12 * (1 + fizz * 0.5);
            if (b.y <= surf + 1) return false; // yüzeye çıktı: patlar
            const depth = (b.y - surf) / Math.max(1, bot - surf),
              bx = Math.round(x + b.x),
              by = Math.round(b.y);
            g.fillStyle = 'rgba(' + col.join(',') + ',' + (0.4 + 0.5 * depth).toFixed(2) + ')';
            g.fillRect(bx, by, 1, 1);
            if (b.big) {
              g.fillRect(bx + 1, by, 1, 1);
              g.fillRect(bx, by + 1, 2, 1);
              g.fillStyle = 'rgba(' + hi.join(',') + ',' + (0.55 + 0.4 * depth).toFixed(2) + ')';
              g.fillRect(bx, by, 1, 1);
            }
            return true;
          });
          L.m = L.m || [];
          while (L.m.length < 9 && surf < bot - 6)
            L.m.push({
              x: 2 + Math.random() * (C.w - 11),
              y: surf + 3 + Math.random() * (bot - surf - 6),
              v: 2 + Math.random() * 3,
              ph: Math.random() * 6,
            });
          for (const m of L.m) {
            m.y -= m.v * dt;
            m.x += Math.sin(t * 0.9 + m.ph) * 0.06;
            if (m.y < surf + 2) {
              m.y = bot - 3 - Math.random() * 6; // yüzeye varan zerre dipten yeniden başlar
              m.x = 2 + Math.random() * (C.w - 11);
            }
            g.fillStyle = 'rgba(' + hi.join(',') + ',' + (0.25 + 0.4 * (0.5 + 0.5 * Math.sin(t * 1.8 + m.ph))).toFixed(2) + ')';
            g.fillRect(Math.round(x + m.x), Math.round(m.y), 1, 1);
          }
        }
      }
      // konsol (ayrı görsel) ve durumlu parçalar
      const konsol = S9.World.img && S9.World.img('konsol');
      if (konsol) g.drawImage(konsol, ox + 294, 138);
      S9.HucreParts && S9.HucreParts.draw(g, t, ox, st);
      // sol kapı açılırken: ardında koridorun kesiti, kanat sola kayar
      const open = (S9.View && S9.View.doorOpen && S9.View.doorOpen['hucre.L']) || 0;
      if (open > 0.001 && this._slab) {
        const D = this.doorL,
          dx = ox + D.x;
        g.save();
        g.beginPath();
        const rr = 6; // kapı açıklığının üst köşeleri yuvarlak
        g.moveTo(dx, D.y + D.h);
        g.lineTo(dx, D.y + rr);
        g.quadraticCurveTo(dx, D.y, dx + rr, D.y);
        g.lineTo(dx + D.w - rr, D.y);
        g.quadraticCurveTo(dx + D.w, D.y, dx + D.w, D.y + rr);
        g.lineTo(dx + D.w, D.y + D.h);
        g.closePath();
        g.clip();
        S9.drawBeyondRoom(g, dx, D.y, D.w, D.h, 'koridor', { x: 279, y0: 62, y1: 208 }, 'warm');
        g.drawImage(this._slab.c, Math.round(dx - open * (D.w - 1)), D.y);
        g.fillStyle = 'rgba(0,0,0,0.35)'; // kanadın kenar gölgesi
        g.fillRect(Math.round(dx - open * (D.w - 1)) + D.w - 1, D.y, 1, D.h);
        g.restore();
      }
      // kilitli sağ kapı (kazan dairesi) denenince kilit lambası kısa bir an amber yanar ve söner
      const flash = S9.View && S9.View.lockFlash;
      if (flash && flash.door === 'hucre.R') {
        const k = S9.clamp(1 - (performance.now() - flash.at) / 1400, 0, 1);
        if (k > 0) {
          g.fillStyle = 'rgba(242,176,73,' + (k * 0.85).toFixed(2) + ')';
          g.fillRect(ox + 498, 128, 2, 3);
          g.fillStyle = 'rgba(242,176,73,' + (k * 0.25).toFixed(2) + ')';
          g.fillRect(ox + 496, 126, 6, 7);
        }
      }
    },
    dynLights(st, t) {
      const M = S9.Mood;
      return [
        // floresan (kırpışma blinkDim ile aynı tohumdan: oda ve ışık birlikte loşlaşır)
        {
          x: 256,
          y: 26,
          r: 60,
          color: '#e6ecf2',
          int: 0.5,
          k: (M.flickerOn() ? S9.Life.flicker(t * 0.7, 3.3, 0.04) : 1) * M.k('lamp') * S9.Life.blink(t, 2, 11, st),
          glow: 18,
          glowInt: 0.35,
        },
      ];
    },
  };

  // ===================== KORİDOR =====================
  // Vardiya ile hücre odası arasında. Sağda vardiyaya açılan çift kanatlı sürgü kapı, ortada hücre
  // odasına inen merdiven boşluğu (merdiven modellenmez: GORSEL_TEKNIKLER §13), solda soğuk kapı.
  R.koridor = {
    name: 'Koridor',
    zemin: 'kar', // soğuk kapıdan taşınan kar
    soguk: 0.9,
    w: 512,
    ambient: '#7c88a2',
    image: 'koridor',
    depth: { FLOOR: 207, CEIL: 40, KF: 1.34 },
    camExtraL: 24,
    camExtraR: 24,
    walk: [24, 492],
    actorBase: 1.9,
    doorR: { x: 418, y: 73, w: 94, h: 116, seam: 57 }, // sağ kapı: seam kanatların birleştiği x (kapı içi)
    // merdiven boşluğu: x0..x1 yatay aralık, top/lip/rim: basamak, ön kenar ve zemin çizgisi y'leri; entry: iniş noktası
    stairs: { x0: 208, x1: 331, top: 190, lip: 208, rim: 207, entry: [270, 211] },
    props(g) {
      const D = this.doorR,
        c = S9.canvas(D.w, D.h);
      c.ctx.drawImage(g.canvas, D.x, D.y, D.w, D.h, 0, 0, D.w, D.h);
      this._slab = c;
    },
    lights: [
      { x: 359, y: 88, r: 150, color: '#ffbd68', int: 1.0, role: 'lamp', dim: 0.7 }, // tavan lambası
      { x: 76, y: 64, r: 70, color: '#9dc4e8', int: 0.6, role: 'alcove' }, // soğuk kapının penceresi
      { x: 262, y: 200, r: 70, color: '#ffa84e', int: 0.4 }, // merdiven boşluğundan yükselen sıcak ışık
    ],
    emergency: [
      { x: 150, y: 28, r: 260, int: 0.4 },
      { x: 400, y: 28, r: 260, int: 0.4 },
    ],
    dyn(g, t, ox, st) {
      S9.Life.blinkDim(g, ox, 512, S9.Mood.k('lamp') > 0.3 ? S9.Life.blink(t, 3, 13, st) : 1, 0.22);
      S9.Life.dust(g, t, ox + 359, 92, st, 2);
      S9.Life.damla(g, t, ox + 156 - 36, 132, st, 2.3); // borunun kelepçesinden damlayan su, zeminde birikinti
      // sağ kapı açılırken: ardında vardiyanın kesiti, kanatlar iki yana kayar
      const open = (S9.View && S9.View.doorOpen && S9.View.doorOpen['koridor.R']) || 0;
      if (open > 0.001 && this._slab) {
        const D = this.doorR,
          dx = ox + D.x,
          lw = D.seam, // sol kanat eni
          rw = D.w - D.seam; // sağ kanat eni
        g.save();
        g.beginPath();
        g.rect(dx, D.y, D.w, D.h);
        g.clip();
        S9.drawBeyondRoom(g, dx, D.y, D.w, D.h, 'vardiya', { x: 2, y0: 58, y1: 214 }, 'cool');
        const shift = Math.round(open * (lw - 2));
        g.drawImage(this._slab.c, 0, 0, lw, D.h, dx - shift, D.y, lw, D.h);
        g.drawImage(this._slab.c, lw, 0, rw, D.h, dx + lw + Math.round(open * (rw - 1)), D.y, rw, D.h);
        g.restore();
      }
    },
    dynLights(st, t) {
      const M = S9.Mood,
        fl = M.flickerOn(),
        Lf = S9.Life;
      return [
        // tavan lambası
        {
          x: 359,
          y: 90,
          r: 40,
          color: '#ffc27a',
          int: 0.6,
          k: (fl ? Lf.flicker(t, 2.1, 0.08) : 0.95) * M.k('lamp') * Lf.blink(t, 3, 13, st),
          glow: 10,
          glowInt: 0.5,
        },
        // soğuk kapının penceresi (kendi kırpışma tohumu var)
        {
          x: 76,
          y: 64,
          r: 46,
          color: '#9dc4e8',
          int: 0.5,
          k: (fl ? Lf.flicker(t * 1.3, 5.2, 0.14) : 0.95) * M.k('alcove') * Lf.blink(t, 7, 9, st),
          glow: 9,
          glowInt: 0.5,
        },
        // merdiven boşluğu
        {
          x: 270,
          y: 202,
          r: 52,
          color: '#ffa84e',
          int: 0.38,
          k: (fl ? Lf.flicker(t * 0.6, 8.8, 0.3) : 0.9) * M.k('alcove'),
          glow: 12,
          glowInt: 0.35,
        },
      ];
    },
  };

  // ===================== YEMEK ODASI =====================
  // Figma ile üretildi (GORSEL_TEKNIKLER §12). Zemin odanın içine doğru derin: karakter arka duvar
  // çizgisinin gerisine yürüyebilir (inner). Hasan'ın çayı: çaydanlıktan buhar yükselir.
  R.yemek = {
    name: 'Yemek odası',
    zemin: 'ahsap',
    w: 512,
    ambient: '#7c88a2',
    image: 'yemek',
    depth: { FLOOR: 207, CEIL: 40, KF: 1.34 },
    camExtraL: 24,
    camExtraR: 24,
    walk: [24, 496],
    actorBase: 1.9,
    // iç derinlik: vpY odanın kendi kaçış noktası (ölçek), flatY'nin önünde ölçek sabit;
    // zones: [x0, x1, arka sınır y] (eşyaların önünde zemin farklı derinlikte biter)
    inner: {
      vpY: -800,
      flatY: 215,
      zones: [
        [106, 180, 193],
        [180, 460, 181],
        [460, 500, 192],
      ],
    },
    lights: [
      { x: 300, y: 57, r: 160, color: '#ffbd68', int: 1.1, role: 'lamp', dim: 0.7 }, // asma lamba
      { x: 291, y: 120, r: 40, color: '#ffb35a', int: 0.6, role: 'lamp', dim: 0.5 }, // masadaki fener
      { x: 395, y: 88, r: 45, color: '#8aa0c4', int: 0.5, role: 'window', dim: 0.3 }, // lombar
      { x: 45, y: 100, r: 70, color: '#9ccfe0', int: 0.4 }, // kapı aralığı: koridorun soğuk tavan lambası (iç mekan)
    ],
    emergency: [
      { x: 120, y: 28, r: 260, int: 0.4 },
      { x: 400, y: 28, r: 260, int: 0.4 },
    ],
    // pencereler: yalnız lombar (yuvarlak); kar yalnızca cam içinde yağar. Kapı aralığı koridoru gösterir (içeriden girilir), kar yok.
    glass: [{ x: 369, y: 60, w: 51, h: 52, circle: true, dens: 0.55 }],
    dyn(g, t, ox, st) {
      S9.Life.snow(g, this, t, ox, st);
      S9.Life.blinkDim(g, ox, 512, S9.Mood.k('lamp') > 0.3 ? S9.Life.blink(t, 4, 15, st) : 1, 0.22);
      S9.Life.dust(g, t, ox + 300, 62, st, 3);
      S9.Life.steam(g, t, ox + 128, 109, st, 7); // çaydanlık
      S9.Life.steam(g, t * 0.8 + 2.3, ox + 316, 120, st, 4); // masadaki kupa (daha ince, ağır)
      S9.Life.huzme(g, t, ox, { x0: 378, x1: 410, y0: 112, y1: 190, kay: -26, n: 9, rgb: '190,206,236' }, st); // lombar hüzmesi
    },
    dynLights(st, t) {
      const M = S9.Mood,
        fl = M.flickerOn();
      return [
        {
          x: 300,
          y: 60,
          r: 34,
          color: '#ffc27a',
          int: 0.7,
          k: (fl ? S9.Life.flicker(t * 1.6, 4.4, 0.12) : 0.95) * M.k('lamp') * S9.Life.blink(t, 4, 15, st),
          glow: 10,
          glowInt: 0.6,
        },
        {
          x: 291,
          y: 120,
          r: 16,
          color: '#ffb35a',
          int: 0.6,
          k: (fl ? S9.Life.flicker(t * 2.3, 1.7, 0.15) : 0.95) * M.k('lamp'),
          glow: 6,
          glowInt: 0.5,
        },
      ];
    },
  };

  S9.ROOMS = R;
})(window.S9);
