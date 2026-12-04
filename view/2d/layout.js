// 2B görüntü katmanına ait yerleşim verisi: mantıktaki kimliklerin (nesne, bağlantı noktası, bölge,
// rutin) bu çizimdeki karşılıkları. İzometrik sürümde bu dosyanın 3B karşılığı yazılır; mantık değişmez.
// Vardiya odası üretilmiş arka plana göre yerleşti (2026-12-03).
  // x değerleri oda içi koordinattır (oda.x0 eklenir). y: ayak hizası.
(function (S9) {
  'use strict';
  S9.LAYOUT = {
    anchors: {
      'vardiya.board': { room: 'vardiya', x: 214, y: 220 },
      'vardiya.radio': { room: 'vardiya', x: 300, y: 218 },
      'vardiya.window': { room: 'vardiya', x: 60, y: 216 },
      'lab.bench': { room: 'lab', x: 296, y: 218 },
      'lab.coldDoor': { room: 'lab', x: 82, y: 216 },
      'lab.shelves': { room: 'lab', x: 150, y: 217 },
      'lab.doorL': { room: 'lab', x: -40, y: 222 },
      'hucre.besideCell': { room: 'hucre', x: 268, y: 220 },
      'hucre.cell': { room: 'hucre', x: 214, y: 226 },
      'altgecit.elevator': { room: 'altgecit', x: 70, y: 214 },
      'kazan.boiler': { room: 'kazan', x: 326, y: 220 },
      'kazan.gauges': { room: 'kazan', x: 262, y: 219 },
      'kazan.lever': { room: 'kazan', x: 368, y: 222 },
      'kazan.panel': { room: 'kazan', x: 506, y: 222 },
      'kazan.switch': { room: 'kazan', x: 610, y: 222 },
      'kazan.tea': { room: 'kazan', x: 744, y: 216 },
    },
    // Etkileşim noktaları: mantıktaki nesne kimliği → çizimdeki yer ve işaret yüksekliği
    objects: {
      terminal: { room: 'vardiya', x: 116, my: 128, range: 22 },
      coffee: { room: 'vardiya', x: 160, my: 134, range: 16 },
      pano_ilan: { room: 'vardiya', x: 242, my: 104, range: 18 },
      pano_cizelge: { room: 'vardiya', x: 310, my: 82, range: 16 },
      burak: { npc: 'burak', range: 22 },
      selin: { npc: 'selin', range: 22 },
      elif: { npc: 'elif', range: 22 },
      console: { room: 'lab', x: 510, my: 120, range: 26 },
      elevatorA: { room: 'koridor', x: 572, my: 78, range: 36 },
      recorder: { room: 'altgecit', x: 256, my: 122, range: 22 },
    },
    // Alt bölgeler (oda adları kendiliğinden bölgedir). Oyuncu x'i aşınca bölgeye girmiş sayılır.
    subzones: {
      'vardiya.board': { room: 'vardiya', fromX: 150 },
      'hucre.cell': { room: 'hucre', fromX: 120 },
    },
    // İsteğe bağlı fırsatlar: kamera görüş alanına girince mantığa bildirilir
    opportunities: { ARS_1_TERMINAL: 'terminal', ARS_3_RECORDER: 'recorder', PANO_ILAN: 'pano_ilan', PANO_CIZELGE: 'pano_cizelge' },
    // Başlangıç yerleri
    spawn: {
      player: { room: 'vardiya', x: 30, y: 228, floor: 'A' },
      selin: { room: 'vardiya', x: 214, y: 220, floor: 'A' },
      burak: { room: 'vardiya', x: 300, y: 218, floor: 'A' },
      elif: { room: 'lab', x: 296, y: 218, floor: 'A' },
      hasan: { room: 'kazan', x: 326, y: 220, floor: 'B' },
    },
    // Rutin adları (mantık verir) → bu görüntüdeki görev kuyruğu
    routines: {
      'vardiya.board': (a) => [{ type: 'walk', at: 'vardiya.board' }, { type: 'idle', dur: 5, anim: 'hold', face: -1 }, { type: 'work', dur: 3, face: -1 }],
      'vardiya.radio': (a) => [{ type: 'work', dur: 7, face: 1 }, { type: 'walk', at: 'vardiya.window' }, { type: 'idle', dur: 4, face: -1 },
        { type: 'walk', at: 'vardiya.radio' }, { type: 'work', dur: 6, face: 1 }, { type: 'idle', dur: 2, face: -1 }],
      'lab.bench': (a) => [{ type: 'work', dur: 6, face: -1 }, { type: 'walk', at: 'lab.coldDoor' }, { type: 'idle', dur: 3, face: -1 },
        { type: 'walk', at: 'lab.shelves' }, { type: 'work', dur: 4, face: -1 }, { type: 'walk', at: 'lab.bench' }],
      'kazan.boiler': (a) => [{ type: 'work', dur: 6, face: -1 }, { type: 'walk', at: 'kazan.gauges' }, { type: 'idle', dur: 3, anim: 'point', face: -1 }, { type: 'walk', at: 'kazan.boiler' }],
      'kazan.tea': (a) => [{ type: 'walk', at: 'kazan.tea' }, { type: 'work', dur: 5, face: -1 }, { type: 'idle', dur: 4, face: -1 }],
      'hucre.wait': (a) => [{ type: 'idle', dur: 4, anim: 'cross', face: -1 }, { type: 'idle', dur: 3, anim: 'hold', face: -1 }],
      'leave': (a) => [{ type: 'walk', at: 'altgecit.elevator' }, { type: 'hide' }],
    },
  };
})(window.S9);

