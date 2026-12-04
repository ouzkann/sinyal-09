// Mekânlar. Her oda: statik boyama (bir kez), pişmiş ışıklar, kare başına çizilen hareketli
// ayrıntılar (ekranlar, LED'ler, saat, ateş, buhar) ve odaya ait bağlantı noktaları (spots).
// Konumlar oda içi koordinattır; dünya koordinatı = oda.x0 + yerel x.
(function (S9) {
  'use strict';
  const p = S9.paint;
  const R = {};

  // ===================== VARDİYA ODASI =====================
  // Üretilmiş arka plan (assets/images.js → S9.IMAGES.vardiya). Görselin kendi ışığı, gölgesi ve
  // zemini var: oda yüzeyine ek ışık uygulanmaz; lights yalnızca karakterleri aydınlatır ve
  // görseldeki lambaların yerindedir. Arşiv terminali ve kahve makinesi geçici olarak kodla çizilir.
  R.vardiya = {
    name: 'Vardiya odası', w: 512, ambient: '#7c88a2', outside: true,
    image: 'vardiya',
    depth: { FLOOR: 207, CEIL: 40, KF: 1.34 },   // görselin zemin çizgisi ve ön kenarı
    camExtraL: 0, camExtraR: 100,                 // sol uçta pencere kesilmesin; sağda kapı görünsün
    actorBase: 1.9,                               // görseldeki kapı ve masaya göre insan boyu
    spots: { window: 100, radio: 300, alcove: 470, terminal: 117, coffee: 156, doorR: 500 },
    // arşiv terminali ve kahve makinesi: oyun ızgarasında elle çizildi (assets/kaynak/vardiya_esyalar.png)
    props(g, r) {
      const im = S9.IMG.vardiya_esya; if (im) g.drawImage(im, 88, 128);
      // Duyuru panosu (lambanın altında, sıcak ışıkta): güncel ilanlar ve altta solmuş eski nöbet listesi
      const bx = 226, by = 110, bw = 32, bh = 21;
      p.rect(g, bx - 1, by - 1, bw + 2, bh + 2, '#2a2119'); p.rect(g, bx - 1, by - 1, bw + 2, 1, '#5e4a36');
      p.rect(g, bx, by, bw, bh, '#6e5640'); p.grain(g, r, bx, by, bw, bh, '#6e5640', 0.25);
      p.rect(g, bx - 1, by + bh + 1, bw + 2, 1, '#14100c');                       // alt gölge
      const sheet = (x, y, w, h, c, lines, pin) => {
        p.rect(g, x + 1, y + 1, w, h, 'rgba(0,0,0,0.35)'); p.rect(g, x, y, w, h, c);
        for (let ly = y + 2; ly < y + h - 1; ly += 2) p.rect(g, x + 1, ly, Math.max(1, w - 2 - r.int(0, Math.min(3, w - 3))), 1, S9.shade(c, lines));
        p.px(g, x + (w >> 1), y, pin);
      };
      sheet(bx + 12, by + 7, 13, 13, '#9e9682', 0.82, '#5d6a72');                  // eski nöbet listesi (solmuş, altta)
      for (let i = 0; i < 6; i++) p.px(g, bx + 14 + i * 2, by + 18, '#7d7462');
      sheet(bx + 2, by + 2, 11, 9, '#e2cfa2', 0.7, '#c2402e');                     // jeneratör duyurusu
      p.rect(g, bx + 3, by + 3, 9, 1, '#a8402c');                                   // kırmızı başlık
      sheet(bx + 19, by + 2, 10, 8, '#d9c79c', 0.72, '#3f7aa0');
      sheet(bx + 4, by + 13, 7, 6, '#e8d6a8', 0.75, '#c99a2e');                     // küçük not
      p.px(g, bx + 21, by + 15, '#4a3c2c'); p.px(g, bx + 22, by + 14, '#4a3c2c');  // eski listede küçük nota işareti
      // Sıcaklık çizelgesi (elektrik kutusunun altında, loş): çiviye asılı pano, kâğıt üstünde artan eğri
      const cx = 300, cy = 90, cw = 20, ch = 27;
      p.px(g, cx + 10, cy - 3, '#8a9096'); p.line(g, cx + 10, cy - 2, cx + 4, cy, 1, '#3a3e44'); p.line(g, cx + 10, cy - 2, cx + 16, cy, 1, '#3a3e44');
      p.rect(g, cx + 1, cy + 1, cw, ch, 'rgba(0,0,0,0.4)');
      p.rect(g, cx, cy, cw, ch, '#4a3d30'); p.rect(g, cx, cy, cw, 1, '#6a5844');
      p.rect(g, cx + 7, cy - 1, 6, 3, '#6d737a'); p.px(g, cx + 7, cy - 1, '#9aa1a8');  // mandal
      p.rect(g, cx + 2, cy + 3, cw - 4, ch - 5, '#8f918a');
      for (let gx = cx + 4; gx < cx + cw - 2; gx += 3) p.rect(g, gx, cy + 5, 1, ch - 9, '#81847e');
      for (let gy = cy + 5; gy < cy + ch - 3; gy += 3) p.rect(g, cx + 3, gy, cw - 6, 1, '#81847e');
      let py = cy + ch - 6;
      for (let gx = cx + 4; gx < cx + cw - 4; gx++) { const ny = py - (r.int(0, 2) === 0 ? 0 : 1); p.px(g, gx, ny, '#8e2f28'); py = ny; }
      p.rect(g, cx + 3, cy + ch - 4, cw - 8, 1, '#5b5d58');                       // son satır: kurşun kalem notu
    },
    lights: [
      { x: 100, y: 96, r: 190, color: '#8aa0c4', int: 0.6, squash: 0.8, role: 'window', dim: 0.35 },   // pencere
      { x: 228, y: 99, r: 150, color: '#ffbd68', int: 1.25, type: 'cone', spread: 1.2, role: 'lamp', dim: 0.75 }, // masa lambası
      { x: 456, y: 92, r: 110, color: '#ffa84e', int: 1.1, role: 'alcove', dim: 0.7 },                // dinlenme köşesi feneri
      { x: 116, y: 151, r: 40, color: '#76d2ab', int: 0.5, role: 'screen' },                          // terminal ekranı
    ],
    // alarmda kırmızı nabız: tavandaki iki acil lamba hizası (oda içi)
    emergency: [{ x: 150, y: 30, r: 280, int: 0.38 }, { x: 400, y: 30, r: 260, int: 0.34 }],
    glass: { x: 0, y: 49, w: 196, h: 89 },        // pencere camı (kar yalnızca camın parlak kısmına düşer)
    wetFloor: { y0: 208, y1: 237 },               // ıslak zemin: karakterlerin yansıması
    dyn(g, t, ox, st) {
      // arşiv terminali ekranı: yavaş akan satırlar ve yanıp sönen imleç
      for (let l = 0; l < 6; l++) {
        const len = 4 + ((l * 7 + Math.floor(t * 0.8)) % 15);
        p.rect(g, ox + 105, 145 + l * 2, len, 1, l === 5 ? '#7fd0a4' : '#3f8f68');
      }
      if (t % 1.1 < 0.55) p.rect(g, ox + 105 + 4 + (Math.floor(t * 0.8) % 15), 155, 2, 1, '#bff5d6');
      S9.Life.snow(g, this, t, ox, st);
      S9.Life.dust(g, t, ox + 228, 106, st);
    },
    dynLights(st, t) {
      const M = S9.Mood, fl = M.flickerOn();
      const lamp = (fl ? S9.Life.flicker(t, 1.3, 0.1) : 0.95) * M.k('lamp'), fire = (fl ? S9.Life.flicker(t * 2.4, 7.1, 0.22) : 0.9) * M.k('alcove');
      return [
        { x: 228, y: 101, r: 46, color: '#ffc27a', int: 0.75, k: lamp, glow: 14, glowInt: 0.55 },     // masa lambası ampulü
        { x: 456, y: 94, r: 34, color: '#ff9a3c', int: 0.8, k: fire, glow: 10, glowInt: 0.6 },        // dinlenme köşesi feneri
      ];
    },
  };

  // ===================== ÇIKIŞ (bölüm sonu) =====================
  // Kapının ötesi: içerik yok. Oyuncu eşiği geçince bölüm biter. Sonraki odalar vardiya odasının
  // tekniğiyle (üretilmiş arka plan + elle eşya + derinlik duvarı) yeniden yapılacak.
  R.son = {
    name: 'Çıkış', w: 160, ambient: '#0a0d12',
    depth: { FLOOR: 207, CEIL: 40, KF: 1.34 },
    paint(g, r, w) { g.fillStyle = '#05070b'; g.fillRect(0, 0, w, S9.H); },
    lights: [],
  };

  S9.ROOMS = R;
})(window.S9);

