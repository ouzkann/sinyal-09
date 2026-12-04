// 2B yerleşim: mantıktaki kimliklerin (nesne, bağlantı noktası, bölge, rutin) bu çizimdeki karşılıkları.
// x oda içi koordinattır (oda.x0 eklenir), y ayak hizası.
(function (S9) {
  'use strict';
  const V = 'vardiya', H = 'hucre';
  const g = (id, x, my) => ({ room: H, x, my, range: 9, hit: 7 });
  S9.LAYOUT = {
    anchors: {
      'vardiya.board': { room: V, x: 214, y: 220 },
      'vardiya.radio': { room: V, x: 300, y: 218 },
      'vardiya.window': { room: V, x: 60, y: 216 },
      'vardiya.coldDoor': { room: V, x: 470, y: 211 },   // arka kapı (sıcak köşenin geçidi): Elif ve Hasan buradan
      'vardiya.elifSpot': { room: V, x: 340, y: 222 },
      'vardiya.entry': { room: V, x: 26, y: 226 },
      'vardiya.chair': { room: V, x: 262, y: 220 },
      'hucre.console': { room: H, x: 300, y: 218 },
      'hucre.cell3': { room: H, x: 286, y: 214 },
    },
    // etkileşim noktası: yer ve işaret yüksekliği (my); hit: fareyle tıklamada dikey yarıçap
    objects: {
      terminal: { room: V, x: 116, my: 128, range: 22 },
      coffee: { room: V, x: 160, my: 134, range: 16 },
      pano_ilan: { room: V, x: 242, my: 104, range: 18 },
      pano_cizelge: { room: V, x: 310, my: 82, range: 16 },
      window: { room: V, x: 70, my: 90, range: 26 },
      telsiz: { room: V, x: 318, my: 150, range: 14 },
      generator: { room: V, x: 372, my: 118, range: 20 },
      devir: { room: V, x: 196, my: 150, range: 16 },
      exit: { room: V, x: 30, my: 150, range: 26 },
      burak: { npc: 'burak', range: 22 },
      selin: { npc: 'selin', range: 22 },
      elif: { npc: 'elif', range: 22 },
      tablet: { room: H, x: 23, my: 130, range: 18 },
      gauge_S1: g('S1', 98, 102), gauge_S2: g('S2', 118, 102), gauge_S3: g('S3', 135, 102), gauge_S4: g('S4', 152, 102),
      gauge_S5: g('S5', 98, 124), gauge_S6: g('S6', 118, 124), gauge_S7: g('S7', 135, 124), gauge_S8: g('S8', 152, 124),
      label: { room: H, x: 108, my: 196, range: 8 },
      console: { room: H, x: 318, my: 136, range: 18 },
      sevgi_note: { room: H, x: 338, my: 150, range: 8 },
      valve: { room: H, x: 370, my: 128, range: 14 },
      recorder: { room: H, x: 416, my: 148, range: 14 },
    },
    // alt bölge: oyuncu x'i aşınca girilmiş sayılır (oda adları kendiliğinden bölgedir)
    subzones: {},
    // isteğe bağlı fırsatlar: görüş alanına girince mantığa bildirilir
    opportunities: { ARS_1_TERMINAL: 'terminal', PANO_ILAN: 'pano_ilan', PANO_CIZELGE: 'pano_cizelge', NOTE_SEVGI: 'sevgi_note', LABEL_S5: 'label', ARS_3_RECORDER: 'recorder' },
    spawn: {
      player: { room: V, x: 30, y: 228, floor: 'A' },
      selin: { room: V, x: 214, y: 220, floor: 'A' },
      burak: { room: V, x: 300, y: 218, floor: 'A' },
      elif: { room: V, x: 470, y: 211, floor: 'A', hidden: true, speed: 50 },
      hasan: { room: V, x: 470, y: 211, floor: 'A', hidden: true, speed: 30 },   // yavaş, omuzlar düşük
    },
    // rutin adı (mantık verir) → görev kuyruğu
    routines: {
      'vardiya.board': () => [{ type: 'walk', at: 'vardiya.board' }, { type: 'idle', dur: 5, anim: 'hold', face: -1 }, { type: 'work', dur: 3, face: -1 }],
      'vardiya.radio': () => [{ type: 'work', dur: 7, face: 1 }, { type: 'walk', at: 'vardiya.window' }, { type: 'idle', dur: 4, face: -1 },
        { type: 'walk', at: 'vardiya.radio' }, { type: 'work', dur: 6, face: 1 }, { type: 'idle', dur: 2, face: -1 }],
      'vardiya.radioWork': () => [{ type: 'walk', at: 'vardiya.radio' }, { type: 'work', dur: 1e9, face: 1 }],
      'vardiya.sleep': () => [{ type: 'walk', at: 'vardiya.radio' }, { type: 'idle', dur: 1e9, anim: 'sleep', face: 1 }],
      'leave': () => [{ type: 'walk', at: 'vardiya.entry' }, { type: 'hide' }],
      'leave.coldDoor': () => [{ type: 'walk', at: 'vardiya.coldDoor' }, { type: 'hide' }],
      'none': () => [{ type: 'idle', dur: 1e9 }],
    },
  };
})(window.S9);
