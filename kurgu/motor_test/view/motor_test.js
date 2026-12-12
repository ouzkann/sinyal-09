// Motor test sahnesi (?kurgu=motor_test): koridor, tek NPC (Elif), merdiven, ışıklar, ıslak zemin. Hikâye ve günlük yok.
// Yardımcı çizgiler (açık/kapalı): 1 boy çizgisi (58 birim, kapı/mobilya ölçeği)  2 derinlik bandı  3 overY  4 ışık yarıçapları
// Yalnız görüntü: mantığa komut göndermez (hareket komutları normal oyundaki gibi giriş katmanından gelir).
(function (S9) {
  'use strict';
  const MT = S9.MotorTest = { acik: { 1: true, 2: true, 3: true, 4: false } };
  MT.kur = function (V) {
    const W = S9.World;
    document.getElementById('title').classList.add('hidden');
    const ld = document.getElementById('loading'); if (ld) ld.classList.add('hidden');
    W.goRoom('koridor');
    const R = W.rooms.koridor;
    V.player.strip = W.strip; V.player.resetView();
    Object.assign(V.player, { x: R.x0 + 150, y: 226, face: 1 });
    for (const n of V.npcs) { n.visible = n.id === 'elif'; if (n.id === 'elif') { n.strip = W.strip; n.x = R.x0 + 330; n.y = 218; } }
    V.started = true;
    document.addEventListener('keydown', (e) => { if (MT.acik[e.key] !== undefined && !e.ctrlKey && !e.metaKey) MT.acik[e.key] = !MT.acik[e.key]; });
    V.hazir = true;
  };
  MT.ciz = function (g, camX, actors) {
    const W = S9.World, R = W.roomAt(W.camX + S9.W / 2, W.strip) || W.list[W.strip][0];
    g.save(); g.lineWidth = 1; g.font = '7px monospace'; g.textBaseline = 'top';
    const lines = (y, col, ad) => { g.fillStyle = col; g.fillRect(0, y, S9.W, 1); g.fillText(ad, 3, y + 2); };
    if (MT.acik[2]) { lines(S9.FLOOR_BACK, 'rgba(255,220,80,0.8)', 'derinlik: arka ' + S9.FLOOR_BACK); lines(S9.FLOOR_FRONT, 'rgba(255,160,60,0.8)', 'derinlik: ön ' + S9.FLOOR_FRONT); }
    if (MT.acik[3]) { const oy = R.overY != null ? (typeof R.overY === 'function' ? R.overY() : R.overY) : null; if (oy != null) lines(oy, 'rgba(120,255,160,0.8)', 'overY ' + oy); }
    if (MT.acik[1]) for (const a of actors) {
      const sc = S9.Depth.actorScale(R, a.y), h = 58 * sc, x = Math.round(a.x - camX) + 18;
      g.fillStyle = 'rgba(120,230,255,0.9)'; g.fillRect(x, Math.round(a.y - h), 1, Math.round(h)); g.fillRect(x - 2, Math.round(a.y - h), 5, 1);
      g.fillText('58·' + sc.toFixed(2), x + 3, Math.round(a.y - h / 2));
    }
    if (MT.acik[4]) for (const L of (R.lights || [])) {
      g.strokeStyle = L.color || '#fff'; g.beginPath(); g.arc(R.x0 + L.x - camX, L.y, L.r, 0, Math.PI * 2); g.stroke();
      g.fillStyle = L.color || '#fff'; g.fillRect(R.x0 + L.x - camX - 1, L.y - 1, 3, 3);
    }
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillText('MOTOR TEST · 1 boy  2 derinlik  3 overY  4 ışık', 3, S9.H - 10);
    g.restore();
  };
})(window.S9);
