// 2B yerleşim: mantıktaki kimliklerin (nesne, bağlantı noktası, bölge, rutin) bu çizimdeki karşılıkları.
// x oda içi koordinattır (oda.x0 eklenir), y ayak hizası. Şimdilik yalnız vardiya odası.
(function (S9) {
  'use strict';
  const V = 'vardiya';
  S9.LAYOUT = {
    anchors: {
      'vardiya.board': { room: V, x: 214, y: 220 },
      'vardiya.radio': { room: V, x: 300, y: 218 },
      'vardiya.window': { room: V, x: 60, y: 216 },
    },
    // etkileşim noktası: yer ve işaret yüksekliği (my)
    objects: {
      terminal: { room: V, x: 116, my: 128, range: 22 },
      coffee: { room: V, x: 160, my: 134, range: 16 },
      pano_ilan: { room: V, x: 242, my: 104, range: 18 },
      pano_cizelge: { room: V, x: 310, my: 82, range: 16 },
      burak: { npc: 'burak', range: 22 },
      selin: { npc: 'selin', range: 22 },
    },
    // alt bölge: oyuncu x'i aşınca girilmiş sayılır (oda adları kendiliğinden bölgedir)
    subzones: { 'vardiya.board': { room: V, fromX: 150 } },
    // isteğe bağlı fırsatlar: görüş alanına girince mantığa bildirilir
    opportunities: { ARS_1_TERMINAL: 'terminal', PANO_ILAN: 'pano_ilan', PANO_CIZELGE: 'pano_cizelge' },
    spawn: {
      player: { room: V, x: 30, y: 228, floor: 'A' },
      selin: { room: V, x: 214, y: 220, floor: 'A' },
      burak: { room: V, x: 300, y: 218, floor: 'A' },
    },
    // rutin adı (mantık verir) → görev kuyruğu
    routines: {
      'vardiya.board': () => [{ type: 'walk', at: 'vardiya.board' }, { type: 'idle', dur: 5, anim: 'hold', face: -1 }, { type: 'work', dur: 3, face: -1 }],
      'vardiya.radio': () => [{ type: 'work', dur: 7, face: 1 }, { type: 'walk', at: 'vardiya.window' }, { type: 'idle', dur: 4, face: -1 },
        { type: 'walk', at: 'vardiya.radio' }, { type: 'work', dur: 6, face: 1 }, { type: 'idle', dur: 2, face: -1 }],
    },
  };
})(window.S9);
