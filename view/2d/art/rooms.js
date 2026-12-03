// Mekânlar. Her oda: statik boyama (bir kez), pişmiş ışıklar, kare başına çizilen hareketli
// ayrıntılar (ekranlar, LED'ler, saat, ateş, buhar) ve odaya ait bağlantı noktaları (spots).
// Konumlar oda içi koordinattır; dünya koordinatı = oda.x0 + yerel x.
(function (S9) {
  'use strict';
  const P = S9.PAL, p = S9.paint, K = S9.KIT;
  const R = {};

  // ===================== VARDİYA ODASI =====================
  R.vardiya = {
    name: 'Vardiya odası', w: 800, ambient: '#7884a0', outside: true,
    spots: { board: 328, alcove: 420, radio: 552, locker: 643, terminal: 690, coffee: 730, window: 150, doorR: 776 },
    paint(g, r, w) {
      K.ceiling(g, r, w);
      K.wall(g, r, w, { base: '#303b4a', columns: [292, 474] });
      K.floor(g, r, w);
      K.edgeWall(g, r, 0, 'L');
      this.windows = [K.window(g, r, 28, 50, 252, 98, { panes: 3 })];
      K.radiator(g, r, 54, 158, 10);
      // vardiya panosu + saat
      p.sign(g, 306, 78, 'VARDİYA');
      K.noticeBoard(g, r, 304, 94, 48, 46);
      K.clockFace(g, 328, 62);
      // dinlenme köşesi (nişin içi daha derin, sıcak)
      p.rect(g, 370, 86, 100, 114, P.steel1);
      p.rrect(g, 372, 88, 96, 112, 6, P.steel4);
      p.rrect(g, 376, 92, 88, 108, 5, '#3a2a22');
      for (let y = 92; y < 200; y++) for (let x = 378; x < 462; x++) if (((x * 3 + y * 7) % 23) === 0) p.px(g, x, y, '#46342a');
      p.rect(g, 376, 92, 88, 12, P.fabric1); // perde
      for (let x = 378; x < 462; x += 5) { p.rect(g, x, 92, 2, 14 + (x % 3) * 2, P.fabric0); p.px(g, x + 1, 92, P.fabric2); }
      p.rect(g, 392, 128, 30, 16, P.fabric1); // duvarda kumaş
      for (let i = 0; i < 30; i += 6) p.rect(g, 392 + i, 128, 3, 16, P.fabric2);
      p.rect(g, 380, 196, 80, 4, P.fabric0); for (let x = 380; x < 460; x += 4) p.px(g, x, 197, P.warm1); // kilim
      p.rect(g, 410, 168, 44, 3, P.wood3); p.rect(g, 410, 171, 44, 1, P.wood0); // masa
      p.rect(g, 414, 172, 2, 24, P.wood1); p.rect(g, 448, 172, 2, 24, P.wood1);
      p.rect(g, 416, 162, 5, 6, '#d8d2c4'); p.rect(g, 421, 164, 1, 2, '#d8d2c4'); // kupa
      p.rect(g, 438, 156, 5, 12, P.steel7); p.rect(g, 438, 156, 5, 1, P.steel8); p.rect(g, 439, 154, 3, 2, P.steel5); // termos
      p.rect(g, 384, 176, 16, 3, P.wood2); p.rect(g, 386, 179, 2, 17, P.wood1); p.rect(g, 396, 179, 2, 17, P.wood1); // tabure
      p.rect(g, 420, 100, 1, 12, P.steel2); // fener askısı
      p.rect(g, 416, 112, 9, 2, P.steel3); p.rect(g, 417, 114, 7, 9, P.warm4); p.rect(g, 416, 123, 9, 2, P.steel3);
      p.rect(g, 419, 115, 3, 7, P.warm5);
      // telsiz masası
      K.elecBox(g, r, 516, 52, 58, 34, [P.warm3, P.warm3, P.warm2]);
      p.cable(g, 520, 86, 470, 40, 10, P.ink, 1);
      p.vpipe(g, r, 600, 36, 156, 5, P.steel5);
      K.desk(g, r, 486, 176, 132, { body: '#3a4744' });
      K.lamp(g, 552, 92);
      // telsiz cihazı
      p.panel(g, r, 532, 148, 50, 28, { base: P.steel5, rivets: false });
      p.rect(g, 536, 152, 22, 8, P.ink); // ekran (dinamik)
      for (let i = 0; i < 4; i++) { p.rrect(g, 538 + i * 10, 163, 6, 6, 2, P.steel2); p.px(g, 540 + i * 10, 165, P.steel7); }
      p.rect(g, 562, 151, 16, 2, P.steel3); p.rect(g, 562, 155, 16, 2, P.steel3);
      p.rect(g, 584, 140, 12, 36, P.steel4); p.rect(g, 586, 144, 8, 6, P.ink); p.rect(g, 586, 152, 8, 2, P.warm2); // yan modül
      p.rect(g, 523, 160, 2, 16, P.steel2); p.rect(g, 520, 152, 7, 9, P.steel3); p.px(g, 522, 154, P.steel7); // mikrofon
      p.cable(g, 524, 168, 536, 174, 3, P.ink, 1);
      // sarı akü kutusu (referanstaki gibi)
      p.panel(g, r, 492, 158, 34, 18, { base: '#c8932a', rivets: false });
      p.rect(g, 492, 158, 34, 2, '#e8b84a'); p.rect(g, 500, 154, 18, 2, P.steel2); p.rect(g, 500, 154, 2, 4, P.steel2); p.rect(g, 516, 154, 2, 4, P.steel2);
      p.rect(g, 496, 165, 26, 5, P.ink);
      // dolap
      K.locker(g, r, 626, 104, 34, 92, P.green2);
      // arşiv terminali
      p.sign(g, 674, 112, 'ARŞİV');
      p.rect(g, 668, 168, 44, 4, P.steel5); p.rect(g, 668, 168, 44, 1, P.steel7);
      p.rect(g, 672, 172, 4, 24, P.steel3); p.rect(g, 704, 172, 4, 24, P.steel3);
      p.panel(g, r, 672, 128, 36, 36, { base: '#bdb6a2', rivets: false, grain: 0.05 });
      p.rect(g, 676, 132, 28, 22, P.ink); p.rect(g, 678, 134, 24, 18, '#0d1f1a');
      p.rect(g, 682, 164, 16, 4, '#a59e8a'); p.rect(g, 678, 158, 3, 2, P.green1);
      p.rect(g, 676, 166, 30, 3, '#3a3a36'); // klavye
      // bozuk kahve makinesi
      p.rect(g, 712, 176, 34, 3, P.steel5); p.rect(g, 714, 179, 30, 17, P.steel3);
      p.panel(g, r, 716, 140, 26, 36, { base: P.red1, rivets: false });
      p.rect(g, 720, 146, 18, 6, P.ink); p.rect(g, 724, 158, 10, 10, P.steel2); p.rect(g, 726, 166, 6, 4, '#d8d2c4');
      for (let i = 0; i < 26; i += 4) { p.rect(g, 716 + i, 150 + (i >> 1), 2, 3, P.warm3); p.rect(g, 718 + i, 151 + (i >> 1), 2, 3, P.ink); }
      p.rect(g, 713, 130, 34, 9, '#e8e2d0'); p.text(g, 'ARIZALI', 717, 132, P.red2);
      K.doorFrame(g, r, 752, 'LAB');
    },
    lights: [
      { x: 150, y: 100, r: 170, color: '#7d90ae', int: 0.55, squash: 0.8 },
      { x: 552, y: 99, r: 150, color: '#ffbd68', int: 1.3, type: 'cone', spread: 1.15, glow: 16, reflect: { y0: 204, y1: 240, w: 20, int: 0.4 } },
      { x: 420, y: 118, r: 92, color: '#ffa84e', int: 1.15, glow: 12, glowInt: 0.8, reflect: { y0: 204, y1: 236, w: 12, int: 0.3 } },
      { x: 690, y: 143, r: 44, color: '#76d2ab', int: 0.55, glow: 10, glowInt: 0.25 },
      { x: 776, y: 150, r: 60, color: '#ffd08a', int: 0.35 },
      { x: 568, y: 66, r: 20, color: '#ffae40', int: 0.6, glow: 6, glowInt: 0.5 },
    ],
    dyn(g, t, ox, st) {
      // telsiz ekranı
      const sx = ox + 536;
      p.rect(g, sx, 152, 22, 8, '#2a1a08');
      for (let i = 0; i < 20; i++) { const h = Math.round(2 + Math.abs(Math.sin(t * 3 + i * 0.7)) * 4 * (0.5 + 0.5 * Math.sin(t * 0.7))); p.rect(g, sx + 1 + i, 159 - h, 1, h, P.warm3); }
      // arşiv terminali ekranı: yavaş akan satırlar
      const tx = ox + 678;
      for (let l = 0; l < 6; l++) {
        const len = 6 + ((l * 7 + Math.floor(t * 0.8)) % 14);
        p.rect(g, tx + 2, 136 + l * 3, len, 1, l === 5 && (t % 1.2 < 0.6) ? '#a7f0c8' : '#3f9f78');
      }
      // pano LED'leri yavaşça nefes alır (yanıp sönme yok)
      const k = 0.6 + 0.4 * Math.sin(t * 1.3);
      g.globalAlpha = k; p.rect(g, ox + 567, 58, 2, 2, P.warm4); g.globalAlpha = 1;
      K.clockHands(g, ox + 328, 62, st.clock);
    },
  };

  // ===================== LABORATUVAR =====================
  R.lab = {
    name: 'Laboratuvar', w: 800, ambient: '#6f7b8f', outside: true,
    spots: { coldDoor: 64, shelves: 160, bench: 290, cell: 424, console: 510, window: 670, doorR: 776, doorL: 0 },
    paint(g, r, w) {
      K.ceiling(g, r, w, { pipes: [{ y: 7, th: 6, col: P.steel5 }, { y: 16, th: 3, col: P.cyan1 }, { y: 22, th: 5, col: P.steel4 }, { y: 29, th: 3, col: P.rust2 }] });
      K.wall(g, r, w, { base: '#2c3644', columns: [210, 572], panelW: 60 });
      K.floor(g, r, w, { base: '#323d4a' });
      [72, 330, 600].forEach(x => K.strip(g, x, 50, 64));
      // soğuk oda kapısı
      p.sign(g, 38, 82, 'SOĞUK ODA');
      p.rect(g, 28, 94, 72, 106, P.steel1);
      p.panel(g, r, 32, 98, 64, 98, { base: '#9fb0bf', rivets: true });
      for (let y = 100; y < 196; y += 3) for (let x = 34; x < 94; x++) if (S9.bayer(x, y) < 0.18 && (y < 112 || y > 182 || x < 40 || x > 88)) p.px(g, x, y, P.white);
      p.rect(g, 84, 132, 4, 30, P.steel3); p.rect(g, 84, 132, 4, 1, P.steel7); // kol
      p.rect(g, 36, 140, 56, 2, '#7e8f9e');
      p.rect(g, 102, 104, 16, 9, P.ink); p.text(g, '-18', 103, 106, P.cyan2);
      // raflar
      K.shelf(g, r, 116, 118, 86, ['jar', 'jar', 'box', 'book']);
      K.shelf(g, r, 116, 146, 86, ['box', 'jar', 'can']);
      p.panel(g, r, 118, 160, 82, 36, { base: P.green1, rivets: false });
      p.rect(g, 158, 160, 1, 36, S9.shade(P.green1, 0.6)); p.rect(g, 150, 176, 6, 2, P.steel7); p.rect(g, 162, 176, 6, 2, P.steel7);
      // tezgâh
      K.desk(g, r, 222, 172, 116, { body: '#3b4652', top: P.steel6 });
      p.rect(g, 236, 150, 4, 22, P.steel3); p.rect(g, 232, 146, 12, 5, P.steel5); p.rect(g, 236, 168, 12, 4, P.steel4); p.rect(g, 240, 142, 2, 5, P.ink); // mikroskop
      p.rect(g, 258, 160, 6, 12, '#7fa8ae'); p.rect(g, 258, 160, 6, 1, P.white); p.rect(g, 259, 165, 4, 7, P.cyan2); // beher
      p.rect(g, 268, 164, 8, 8, '#8a7a4a'); p.rect(g, 278, 162, 22, 10, P.steel5); p.rect(g, 280, 164, 18, 5, P.ink); // cihaz
      p.rect(g, 306, 166, 18, 6, '#d8d2c0'); p.rect(g, 308, 167, 12, 1, P.steel4); p.rect(g, 308, 169, 10, 1, P.steel4); // kâğıt
      p.cable(g, 300, 170, 340, 196, 6, P.ink, 1);
      // enerji hücresi + kalibrasyon konsolu
      p.sign(g, 446, 104, 'KALİBRASYON');
      p.vpipe(g, r, 418, 36, 34, 5, P.steel5, { clampEvery: 0 }); p.vpipe(g, r, 434, 36, 34, 4, P.copper, { clampEvery: 0 });
      this.cellGlass = K.cylinderCell(g, r, 404, 72, 40, 114);
      p.cable(g, 444, 120, 474, 150, 8, P.ink, 2); p.cable(g, 444, 132, 474, 160, 6, '#2a2014', 1);
      p.rect(g, 474, 156, 70, 40, P.steel3); p.rect(g, 474, 156, 70, 1, P.steel6);
      p.panel(g, r, 476, 158, 66, 38, { base: P.steel4, rivets: true });
      // eğik ekran
      for (let i = 0; i < 24; i++) p.rect(g, 478 + Math.floor(i / 6), 132 + i, 62 - Math.floor(i / 6), 1, i === 0 ? P.steel7 : P.steel3);
      p.rect(g, 482, 135, 54, 18, P.ink);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) p.rect(g, 488 + i * 7, 162 + j * 6, 5, 4, P.steel6); // tuş takımı
      p.rect(g, 520, 162, 16, 8, P.ink); p.rect(g, 522, 172, 12, 3, P.warm2);
      // Sevgi'nin notu (konsola bantlı)
      p.rect(g, 544, 138, 12, 14, '#ece6d2'); p.rect(g, 547, 137, 6, 2, '#c8c2a8');
      for (let y = 141; y < 150; y += 2) p.rect(g, 546, y, 8, 1, '#8a8470');
      // kontrol listesi panosu (askıda)
      p.rect(g, 562, 108, 2, 4, P.steel6);
      p.rect(g, 556, 112, 14, 20, P.wood2); p.rect(g, 558, 115, 10, 15, '#e8e4d8');
      for (let y = 117; y < 129; y += 3) { p.rect(g, 559, y, 2, 2, P.steel4); p.rect(g, 562, y, 5, 1, P.steel4); }
      K.clockFace(g, 304, 64);
      // pencere
      this.windows = [K.window(g, r, 604, 52, 128, 90, { panes: 2 })];
      K.radiator(g, r, 626, 160, 8);
      K.elecBox(g, r, 236, 62, 40, 30, [P.cyan2, P.warm3]);
      K.doorFrame(g, r, 752, 'KORİDOR');
      p.rect(g, 0, 92, 6, 108, P.steel4); p.rect(g, 5, 92, 1, 108, P.ink);
    },
    lights: [
      { x: 104, y: 58, r: 160, color: '#cfe6e8', int: 0.85, type: 'cone', spread: 1.5, glow: 10, glowInt: 0.35, reflect: { y0: 204, y1: 238, w: 30, int: 0.22 } },
      { x: 362, y: 58, r: 160, color: '#cfe6e8', int: 0.8, type: 'cone', spread: 1.5, glow: 10, glowInt: 0.35, reflect: { y0: 204, y1: 238, w: 30, int: 0.22 } },
      { x: 632, y: 58, r: 150, color: '#cfe6e8', int: 0.65, type: 'cone', spread: 1.5, glow: 10, glowInt: 0.3 },
      { x: 64, y: 198, r: 46, color: '#86c2ea', int: 0.55, squash: 1.6 },
      { x: 668, y: 96, r: 120, color: '#8195b2', int: 0.45 },
      { x: 509, y: 144, r: 56, color: '#7fd8e0', int: 0.55, glow: 8, glowInt: 0.25 },
    ],
    dyn(g, t, ox, st) {
      // hücre çekirdeği: hücre çalıştırıldıysa sıcak, değilse sönük mavi
      const gl = this.cellGlass, on = st.cellRunning;
      const x = ox + gl.gx;
      for (let y = 0; y < gl.gh; y++) {
        const wave = Math.sin(y * 0.25 - t * (on ? 3 : 0.8));
        const c = on ? (wave > 0.3 ? '#ffd27a' : wave > -0.4 ? '#e89a3a' : '#9a5a22') : (wave > 0.5 ? '#2d5866' : '#1a323b');
        p.rect(g, x + 1, gl.gy + y, gl.gw - 2, 1, c);
      }
      p.rect(g, x + 2, gl.gy, 1, gl.gh, on ? '#fff0c8' : '#3b6a78');
      // konsol ekranı
      const sx = ox + 482;
      p.rect(g, sx, 135, 54, 18, '#06161a');
      if (st.consoleBusy) {
        for (let i = 0; i < 50; i++) p.px(g, sx + 2 + i, 144 + Math.round(Math.sin(i * 0.4 + t * 6) * 4), P.cyan3);
      } else {
        p.text(g, on ? 'AKTİF' : 'HAZIR', sx + 4, 138, on ? P.warm4 : P.cyan2);
        for (let i = 0; i < 46; i++) p.px(g, sx + 4 + i, 149 - Math.round(Math.abs(Math.sin(i * 0.3 + t)) * 2), P.cyan1);
      }
      g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 1.1);
      p.rect(g, ox + 522, 172, 12, 3, P.warm4); g.globalAlpha = 1;
      K.clockHands(g, ox + 304, 64, st.clock);
    },
    dynLights(st, t) {
      return [{ x: 424, y: 128, r: 90, color: st.cellRunning ? '#ffb45a' : '#4c8ea0', int: 1, k: st.cellRunning ? 0.9 + 0.06 * Math.sin(t * 2) : 0.45, glow: 22, glowInt: 0.45 }];
    },
  };

  // ===================== KORİDOR =====================
  R.koridor = {
    name: 'Koridor', w: 640, ambient: '#525b72',
    spots: { depo: 220, board: 356, elevator: 562, panel: 610, doorL: 0 },
    paint(g, r, w) {
      K.ceiling(g, r, w, { pipes: [{ y: 6, th: 8, col: P.steel4 }, { y: 18, th: 6, col: P.rust2 }, { y: 27, th: 5, col: P.steel5 }] });
      K.wall(g, r, w, { base: '#252d39', panelW: 44, panelH: 54, rustChance: 0.5, columns: [140, 460] });
      K.floor(g, r, w, { base: '#2a333f' });
      p.rect(g, 0, 92, 6, 108, P.steel4); p.rect(g, 5, 92, 1, 108, P.ink);
      p.hpipe(g, r, 0, 168, w, 6, P.steel4, { clampEvery: 70 });
      p.vpipe(g, r, 300, 36, 132, 6, P.rust2);
      [90, 300, 510].forEach(x => K.wallLamp(g, x, 96));
      // depo kapısı (kapalı)
      K.doorFrame(g, r, 196, 'DEPO');
      p.rect(g, 198, 98, 40, 98, P.steel3);
      p.panel(g, r, 200, 100, 18, 96, { base: P.steel4, rivets: false }); p.panel(g, r, 218, 100, 18, 96, { base: P.steel4, rivets: false });
      p.rect(g, 214, 140, 2, 12, P.steel7); p.rect(g, 220, 140, 2, 12, P.steel7);
      K.noticeBoard(g, r, 334, 110, 44, 34);
      p.rect(g, 410, 160, 9, 22, P.red2); p.rect(g, 410, 160, 9, 2, P.red3); p.rect(g, 412, 156, 5, 4, P.steel2); p.rect(g, 410, 166, 9, 6, '#e8e2d0'); // yangın tüpü
      // servis asansörü
      p.sign(g, 532, 58, 'ASANSÖR');
      p.rect(g, 524, 84, 80, 116, P.steel1);
      p.rrect(g, 526, 86, 76, 114, 4, P.steel3);
      p.rect(g, 530, 92, 68, 108, P.ink);
      p.rect(g, 556, 74, 18, 8, P.ink); // kat göstergesi (dinamik)
      p.rect(g, 606, 134, 10, 22, P.steel4); p.rect(g, 606, 134, 10, 1, P.steel7);
      K.edgeWall(g, r, 626, 'R');
    },
    lights: [
      { x: 90, y: 104, r: 130, color: '#ffb766', int: 1.5, glow: 10, glowInt: 0.7, reflect: { y0: 204, y1: 238, w: 12, int: 0.35 } },
      { x: 300, y: 104, r: 130, color: '#ffb766', int: 1.45, glow: 10, glowInt: 0.7, reflect: { y0: 204, y1: 238, w: 12, int: 0.35 } },
      { x: 510, y: 104, r: 130, color: '#ffb766', int: 1.4, glow: 10, glowInt: 0.7, reflect: { y0: 204, y1: 238, w: 12, int: 0.35 } },
      { x: 565, y: 80, r: 30, color: '#ffa040', int: 0.5, glow: 6 },
    ],
    dyn(g, t, ox, st) {
      p.rect(g, ox + 556, 74, 18, 8, '#1a0e04');
      p.text(g, st.elevFloor || 'A', ox + 563, 76, P.warm3);
      g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 2);
      p.rect(g, ox + 609, 140, 4, 4, P.warm3);
      g.globalAlpha = 1;
    },
  };

  // ===================== ALT GEÇİT (B) =====================
  R.altgecit = {
    name: 'Alt geçit', w: 560, ambient: '#545e75',
    spots: { elevator: 70, recorder: 262, doorR: 536 },
    paint(g, r, w) {
      K.ceiling(g, r, w, { pipes: [{ y: 8, th: 7, col: P.rust2 }, { y: 19, th: 5, col: P.steel5 }, { y: 27, th: 6, col: P.steel4 }] });
      K.wall(g, r, w, { base: '#28303b', panelW: 48, panelH: 54, rustChance: 0.55, columns: [180, 400] });
      K.floor(g, r, w, { base: '#2c3440' });
      K.edgeWall(g, r, 0, 'L');
      p.rect(g, 24, 84, 80, 116, P.steel1); p.rrect(g, 26, 86, 76, 114, 4, P.steel3); p.rect(g, 30, 92, 68, 108, P.ink);
      p.rect(g, 56, 76, 18, 8, P.ink);
      p.vpipe(g, r, 140, 36, 160, 7, P.steel5); p.elbow(g, 147, 60, 6, P.rust2, 'ld');
      [220, 440].forEach(x => K.wallLamp(g, x, 96));
      // sandıklar ve kayıt cihazı
      K.crate(g, r, 236, 166, 30, 30); K.crate(g, r, 268, 172, 24, 24, '#4e4234'); K.crate(g, r, 244, 146, 20, 20, '#665238');
      p.panel(g, r, 248, 136, 16, 10, { base: P.steel6, rivets: false });
      p.rect(g, 251, 138, 7, 5, P.ink); p.rect(g, 252, 139, 2, 2, P.steel5); p.rect(g, 255, 139, 2, 2, P.steel5);
      p.sign(g, 300, 118, 'KAZAN DAİRESİ');
      p.text(g, '->', 360, 132, P.warm3);
      K.doorFrame(g, r, 512, 'HÜCRE');
      p.hpipe(g, r, 0, 172, 236, 5, P.steel4, { clampEvery: 60 });
    },
    lights: [
      { x: 220, y: 104, r: 130, color: '#ffb766', int: 1.5, glow: 10, glowInt: 0.7, reflect: { y0: 204, y1: 238, w: 12, int: 0.35 } },
      { x: 440, y: 104, r: 130, color: '#ffb766', int: 1.4, glow: 10, glowInt: 0.7, reflect: { y0: 204, y1: 238, w: 12, int: 0.35 } },
      { x: 64, y: 80, r: 30, color: '#ffa040', int: 0.5, glow: 6 },
    ],
    dyn(g, t, ox, st) {
      p.rect(g, ox + 56, 76, 18, 8, '#1a0e04');
      p.text(g, 'B', ox + 63, 78, P.warm3);
      if (!st.rec3Played) { g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2.2); p.rect(g, ox + 260, 139, 2, 2, P.red3); g.globalAlpha = 1; }
    },
    dynLights(st, t) { return [{ x: 261, y: 140, r: 16, color: '#ff5a3a', int: 0.8, k: st.rec3Played ? 0 : 0.5 + 0.4 * Math.sin(t * 2.2) }]; },
  };

  // ===================== HÜCRE ODASI (B) =====================
  R.hucre = {
    name: 'Hücre odası', w: 640, ambient: '#5c687e',
    spots: { cells: [88, 208, 328, 448], target: 208, clock: 560, doorR: 616, doorL: 0 },
    paint(g, r, w) {
      K.ceiling(g, r, w, { pipes: [{ y: 7, th: 5, col: P.cyan1 }, { y: 14, th: 5, col: P.steel5 }, { y: 22, th: 8, col: P.steel4 }] });
      K.wall(g, r, w, { base: '#29323f', panelW: 56, columns: [530] });
      K.floor(g, r, w, { base: '#2e3844' });
      p.rect(g, 0, 92, 6, 108, P.steel4); p.rect(g, 5, 92, 1, 108, P.ink);
      p.rect(g, 40, 58, 470, 6, P.steel3); p.rect(g, 40, 58, 470, 1, P.steel6); // kablo kanalı
      p.sign(g, 236, 42, 'HÜCRELER');
      this.glass = [];
      this.spots.cells.forEach((cx, i) => {
        p.cable(g, cx, 64, cx, 84, 0, P.ink, 2);
        this.glass.push(K.cylinderCell(g, r, cx - 18, 98, 36, 90));
        p.rect(g, cx - 10, 72, 20, 12, P.ink); p.rect(g, cx - 9, 73, 18, 10, '#0c1a16'); // durum ekranı
        p.text(g, String(i + 1), cx - 1, 88, P.steel7);
      });
      K.clockFace(g, 568, 74);
      p.rect(g, 576, 84, 1, 6, P.steel6); p.rect(g, 575, 90, 3, 2, P.warm1); // kurma anahtarı ipte
      K.locker(g, r, 548, 116, 30, 80, P.steel4);
      K.doorFrame(g, r, 592, 'KAZAN');
    },
    lights: [
      { x: 150, y: 50, r: 160, color: '#b9d2dc', int: 0.6, type: 'cone', spread: 1.6, glow: 8, glowInt: 0.25 },
      { x: 420, y: 50, r: 160, color: '#b9d2dc', int: 0.55, type: 'cone', spread: 1.6, glow: 8, glowInt: 0.25 },
      { x: 568, y: 120, r: 70, color: '#ffc27a', int: 0.45 },
    ],
    dyn(g, t, ox, st) {
      this.spots.cells.forEach((cx, i) => {
        const gl = this.glass[i], x = ox + gl.gx;
        const target = i === 1;
        const warn = target && st.silentTrace > 0.01;
        for (let y = 0; y < gl.gh; y++) {
          const wave = Math.sin(y * 0.3 - t * 1.6 + i);
          p.rect(g, x + 1, gl.gy + y, gl.gw - 2, 1, wave > 0.4 ? '#5fc0a8' : wave > -0.3 ? '#2f7a6c' : '#1c4a44');
        }
        if (warn) { // sessiz iz: çekirdeğin üstüne sabit sıcak ton biner (yanıp sönme yok)
          g.globalAlpha = 0.75 * st.silentTrace;
          p.rect(g, x + 1, gl.gy, gl.gw - 2, gl.gh, '#e8a048');
          g.globalAlpha = 1;
        }
        const sx = ox + cx - 9;
        p.rect(g, sx, 73, 18, 10, '#0c1a16');
        if (warn && st.silentTrace > 0.3) { // ikon + yazı (renge bağlı değil)
          p.rect(g, sx + 1, 74, 3, 7, P.warm3); p.px(g, sx + 2, 75, P.ink); p.px(g, sx + 2, 77, P.ink); p.px(g, sx + 2, 79, P.ink);
          p.text(g, 'KAL', sx + 5, 75, P.warm4);
        } else for (let k = 0; k < 14; k++) p.px(g, sx + 2 + k, 80 - Math.round(Math.abs(Math.sin(k * 0.5 + t + i)) * 4), '#4fbf8f');
      });
      K.clockHands(g, ox + 568, 74, st.clock);
    },
    dynLights(st, t) {
      const L = this.spots.cells.map((cx, i) => ({ x: cx, y: 140, r: 50, color: '#5fc0a8', int: 0.7, k: 0.55 }));
      L.push({ x: 208, y: 140, r: 110, color: '#f0a040', int: 1, k: st.silentTrace * 0.95, glow: 26, glowInt: 0.5 });
      return L;
    },
  };

  // ===================== KAZAN DAİRESİ (B) =====================
  R.kazan = {
    name: 'Kazan dairesi', w: 880, ambient: '#6a6372',
    spots: { boiler: 260, valve: 300, lever: 368, panel: 500, switch: 610, tea: 740, doorL: 0 },
    paint(g, r, w) {
      K.ceiling(g, r, w, { pipes: [{ y: 5, th: 9, col: P.rust2 }, { y: 17, th: 6, col: P.steel5 }, { y: 26, th: 7, col: P.copper }] });
      K.wall(g, r, w, { base: '#2d2f3a', panelW: 50, panelH: 46, rustChance: 0.6, columns: [380, 660] });
      K.floor(g, r, w, { base: '#33343c' });
      p.rect(g, 0, 92, 6, 108, P.steel4); p.rect(g, 5, 92, 1, 108, P.ink);
      // büyük borular
      p.vpipe(g, r, 140, 36, 40, 12, P.rust2, { clampEvery: 0 }); p.vpipe(g, r, 270, 36, 40, 10, P.steel5, { clampEvery: 0 });
      p.hpipe(g, r, 300, 52, 340, 8, P.rust2, { clampEvery: 50 }); p.elbow(g, 300, 52, 8, P.rust2, 'ld');
      p.vpipe(g, r, 640, 52, 140, 8, P.rust2);
      // kazan gövdesi
      p.rrect(g, 96, 72, 230, 124, 14, P.steel1);
      p.rrect(g, 98, 74, 226, 120, 13, '#55483f');
      for (let i = 0; i < 226; i++) { const k = i < 30 ? 1.25 : i < 90 ? 1.05 : i < 170 ? 0.88 : 0.7; p.rect(g, 100 + i, 80, 1, 108, S9.shade('#5d4f44', k)); }
      for (let x = 108; x < 320; x += 12) for (let y = 86; y < 190; y += 26) p.px(g, x, y, '#8a7866');
      for (let y = 100; y < 190; y += 26) p.rect(g, 100, y, 222, 1, '#3e342d');
      p.streaks(g, r, 100, 80, 222, 100, P.rust1, 30);
      // ocak kapağı (ateş dinamik)
      p.rect(g, 146, 140, 66, 48, P.ink); p.rect(g, 144, 138, 70, 2, P.steel5); p.rect(g, 144, 188, 70, 2, P.steel2);
      this.fire = { x: 150, y: 146, w: 58, h: 38 };
      // göstergeler ve vana
      [[236, 98], [268, 98]].forEach(([x, y]) => { p.rrect(g, x - 9, y - 9, 19, 19, 8, P.steel2); p.rrect(g, x - 7, y - 7, 15, 15, 6, '#d8d0bc'); p.line(g, x, y, x + 4, y - 4, 1, P.red2); });
      p.rrect(g, 286, 114, 30, 30, 13, P.red1); p.rrect(g, 290, 118, 22, 22, 10, '#00000000');
      p.rect(g, 299, 114, 4, 30, P.red2); p.rect(g, 286, 127, 30, 4, P.red2); p.rect(g, 297, 125, 8, 8, P.steel5);
      // acil durdurma kolu
      p.rect(g, 356, 116, 26, 46, P.steel3); p.rect(g, 356, 116, 26, 1, P.steel7);
      for (let i = 0; i < 26; i += 4) { p.rect(g, 356 + i, 116, 2, 3, P.warm2); }
      p.rect(g, 367, 128, 4, 26, P.steel1); p.rect(g, 364, 124, 10, 6, P.red2); p.rect(g, 364, 124, 10, 1, P.red3);
      p.rect(g, 364, 106, 10, 6, P.ink);
      // kontrol paneli: sekiz sayaç + aktarma düğmesi
      p.panel(g, r, 448, 104, 116, 92, { base: P.steel4 });
      p.rect(g, 456, 110, 100, 22, P.ink);
      for (let i = 0; i < 8; i++) { const gx = 462 + (i % 4) * 24, gy = 144 + Math.floor(i / 4) * 20; p.rrect(g, gx - 7, gy - 7, 15, 15, 6, P.steel2); p.rrect(g, gx - 6, gy - 6, 13, 13, 5, '#cfc8b4'); }
      p.rect(g, 530, 186, 24, 7, P.steel2); p.rect(g, 532, 187, 20, 5, '#a8865a'); p.text(g, 'AKT', 533, 187, P.ink);
      // gece ışıkları anahtarı
      p.rect(g, 600, 128, 20, 28, P.steel3); p.rect(g, 600, 128, 20, 1, P.steel7);
      p.rect(g, 607, 136, 6, 12, P.ink); p.rect(g, 608, 137, 4, 5, P.steel7);
      p.sign(g, 590, 112, 'GECE');
      p.cable(g, 610, 156, 610, 196, 0, P.ink, 2);
      // çay köşesi
      K.shelf(g, r, 690, 120, 90, ['box', 'can', 'jar']);
      p.rect(g, 700, 178, 76, 3, P.wood3); p.rect(g, 700, 181, 76, 1, P.wood0); p.rect(g, 704, 182, 3, 14, P.wood1); p.rect(g, 768, 182, 3, 14, P.wood1);
      p.rect(g, 716, 170, 16, 8, P.steel3); p.rect(g, 714, 174, 20, 4, P.steel2); // ocak
      p.rect(g, 718, 156, 12, 12, P.steel7); p.rect(g, 720, 152, 8, 4, P.steel6); p.rect(g, 730, 160, 4, 2, P.steel6); // çaydanlık
      p.rect(g, 721, 148, 6, 4, P.steel5); p.rect(g, 723, 146, 2, 2, P.steel8);
      [742, 750, 758].forEach(x => { p.rect(g, x, 170, 4, 8, '#b84a2e'); p.rect(g, x, 170, 4, 1, '#e8c8a8'); p.rect(g, x - 1, 177, 6, 1, '#d8d0c0'); });
      p.rect(g, 790, 182, 16, 3, P.wood2); p.rect(g, 792, 185, 2, 11, P.wood1); p.rect(g, 802, 185, 2, 11, P.wood1);
      p.rect(g, 740, 92, 1, 16, P.steel2); p.rect(g, 736, 108, 9, 2, P.steel3); p.rect(g, 737, 110, 7, 9, P.warm4); p.rect(g, 736, 119, 9, 2, P.steel3); p.rect(g, 739, 111, 3, 7, P.warm5);
      K.wallLamp(g, 420, 92); K.wallLamp(g, 600, 92);
      K.edgeWall(g, r, 866, 'R');
    },
    lights: [
      { x: 420, y: 100, r: 110, color: '#ffb766', int: 0.95, glow: 10, glowInt: 0.7, reflect: { y0: 204, y1: 238, w: 12, int: 0.3 } },
      { x: 600, y: 100, r: 110, color: '#ffb766', int: 0.9, glow: 10, glowInt: 0.7 },
      { x: 740, y: 114, r: 110, color: '#ffa04a', int: 1.15, glow: 12, glowInt: 0.8, reflect: { y0: 204, y1: 236, w: 14, int: 0.35 } },
      { x: 369, y: 108, r: 22, color: '#ff4a30', int: 0.7, glow: 5, glowInt: 0.6 },
      { x: 506, y: 120, r: 60, color: '#7fd8c0', int: 0.4 },
    ],
    dyn(g, t, ox, st) {
      const f = this.fire, x = ox + f.x;
      for (let yy = 0; yy < f.h; yy++) for (let xx = 0; xx < f.w; xx += 2) {
        const v = Math.sin(xx * 0.4 + t * 3) + Math.sin(xx * 0.13 - t * 2.1 + yy * 0.3) + (f.h - yy) / f.h * 2.2 - 1.2;
        const c = v > 1.4 ? '#ffe7a0' : v > 0.8 ? '#ffb34a' : v > 0.2 ? '#d9661e' : v > -0.4 ? '#7a2a10' : '#2a0e06';
        p.rect(g, x + xx, f.y + yy, 2, 1, c);
      }
      for (let xx = 0; xx < f.w; xx += 6) p.rect(g, x + xx, f.y, 2, f.h, '#1a1010'); // ızgara
      // çaydanlıktan buhar
      for (let i = 0; i < 5; i++) {
        const ph = (t * 0.5 + i / 5) % 1;
        g.globalAlpha = 0.35 * (1 - ph);
        p.rect(g, ox + 724 + Math.round(Math.sin(ph * 6 + i) * 3), 144 - ph * 26, 2, 2, '#d8dde4');
      }
      g.globalAlpha = 1;
      // panel ekranı
      for (let i = 0; i < 96; i += 2) p.px(g, ox + 458 + i, 121 + Math.round(Math.sin(i * 0.2 + t * 1.5) * 5), '#4fbf8f');
      // sayaç ibreleri
      for (let i = 0; i < 8; i++) { const gx = ox + 462 + (i % 4) * 24, gy = 144 + Math.floor(i / 4) * 20; const a = -0.8 + i * 0.2 + Math.sin(t * 0.7 + i) * 0.08; p.line(g, gx, gy, gx + Math.sin(a) * 4, gy - Math.cos(a) * 4, 1, P.red2); }
    },
    dynLights(st, t) {
      const k = 0.85 + 0.1 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 5.1);
      return [{ x: 180, y: 168, r: 150, color: '#ff8a34', int: 1, k: st.reduced ? 0.9 : k, glow: 34, glowInt: 0.5 },
        { x: 724, y: 170, r: 30, color: '#ff7a3a', int: 0.8, k: 0.6 }];
    },
  };

  S9.ROOMS = R;
})(window.S9);

