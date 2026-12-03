// Karakterler: oyuncu ve NPC'ler. NPC'ler görev kuyruğuyla yaşar (yürü, çalış, bekle, döngü);
// oyuncu yaklaşınca dönüp bakar, konuşma başlayınca işini bırakır, bitince kaldığı yere döner.
// Hikâye durumu değiştikçe senaryo betikleri NPC'lere yeni görev kuyruğu verir.
(function (S9) {
  'use strict';

  function Actor(id, spec, x, y, strip) {
    this.id = id; this.sprite = new S9.CharSprites(spec);
    this.x = x; this.y = y; this.strip = strip;
    this.face = 1; this.anim = 'idle'; this.t = Math.random() * 3; this.speed = 44;
    this.tasks = []; this.loop = null; this.busy = false; this.talking = false; this.visible = true;
    this.lookAt = null; this.label = id;
  }
  Actor.prototype.fps = function () { return this.anim === 'walk' ? 10 : this.anim === 'work' ? 6 : this.anim === 'talk' ? 7 : 2.2; };
  Actor.prototype.draw = function (g, camX, mirror) {
    if (!this.visible) return;
    // derinlik: öne gelen karakter büyür, arkaya giden küçülür (perspektifle aynı oran)
    const s = S9.Depth.actorScale(S9.World.roomAt(this.x, this.strip), this.y);
    g.save(); g.translate(this.x - camX, this.y); g.scale(s, mirror ? -s : s);
    this.sprite.draw(g, this.anim, this.t, 0, 0, this.face < 0, this.fps());
    g.restore();
  };
  // ıslak zemindeki yansıma: ayak çizgisinin altına ters çevrilmiş
  Actor.prototype.drawMirrored = function (g, camX) { this.draw(g, camX, true); };
  // kenar ışığı (yalnızca görsel karakterlerde): side +1 ışık sağda, -1 solda
  Actor.prototype.drawRim = function (g, camX, side, color, alpha) {
    if (!this.visible || !this.sprite.drawRim) return;
    const s = S9.Depth.actorScale(S9.World.roomAt(this.x, this.strip), this.y);
    g.save(); g.translate(this.x - camX, this.y); g.scale(s, s);
    this.sprite.drawRim(g, this.anim, this.t, this.face < 0, this.fps(), side, color, alpha);
    g.restore();
  };

  // ---- Oyuncu ----
  // Girdiyi doğrudan okumaz: komut veri yolundan gelen moveDir / moveTo / stop komutlarını uygular.
  S9.Player = function (x, y) {
    Actor.call(this, 'player', S9.CAST.player, x, y, 'A');
    // üretilmiş karakter varsa onu kullan (assets/images.js); yoksa kodla çizilen
    if (S9.IMG.player && S9.SPRITE_META && S9.SPRITE_META.player) this.sprite = new S9.ImageSprites(S9.IMG.player, S9.SPRITE_META.player, S9.SPRITE_META.player.heightU);
    this.speed = 54; this.dir = { dx: 0, dy: 0 }; this.target = null; };
  S9.Player.prototype = Object.create(Actor.prototype);
  S9.Player.prototype.command = function (c) {
    if (c.type === 'moveDir') { this.dir = { dx: c.dx, dy: c.dy }; if (c.dx || c.dy) this.target = null; }
    else if (c.type === 'moveTo') this.target = { x: c.x, y: c.y == null ? this.y : S9.clamp(c.y, S9.FLOOR_BACK, S9.FLOOR_FRONT), then: c.then || null };
    else if (c.type === 'stop') { this.dir = { dx: 0, dy: 0 }; this.target = null; }
  };
  S9.Player.prototype.update = function (dt, locked) {
    this.t += dt;
    if (this.auto) { // sahne yönergesiyle yürüyüş (mantık "şuraya git" dedi)
      const a = this.auto, dx = a.x - this.x, dy = (a.y == null ? this.y : a.y) - this.y;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) { this.anim = 'idle'; const r = a.resolve; this.auto = null; if (a.face) this.face = a.face; r(); }
      else { const d = Math.hypot(dx, dy), s = Math.min(d, this.speed * dt); this.x += dx / d * s; this.y += dy / d * s; this.anim = 'walk'; if (Math.abs(dx) > 0.5) this.face = dx > 0 ? 1 : -1; }
      return;
    }
    if (locked) {
      // konuşurken el hareketi, cihaz ekranı açıkken elleri panelde
      const ui = S9.State && S9.State.s && S9.State.s.ui;
      this.anim = this.speaking ? 'talk' : (ui && ui.panel ? 'work' : 'idle');
      this.target = null; return;
    }
    let vx = this.dir.dx, vy = this.dir.dy;
    if (this.target) { // tıklayıp yürüme
      const dx = this.target.x - this.x, dy = this.target.y - this.y;
      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) { const t = this.target; this.target = null; this.anim = 'idle'; if (t.then) S9.Cmd.dispatch(t.then); return; }
      vx = Math.abs(dx) < 2 ? 0 : Math.sign(dx); vy = Math.abs(dy) < 2 ? 0 : Math.sign(dy);
    }
    if (vx || vy) {
      const nx = this.x + vx * this.speed * dt;
      const bx = S9.World.blockX(this.x, nx);
      if (this.target && bx !== nx) this.target = null; // kilitli kapıya takıldı
      this.x = bx;
      this.y = S9.clamp(this.y + vy * this.speed * 0.55 * dt, S9.FLOOR_BACK, S9.FLOOR_FRONT);
      if (vx) this.face = vx;
      this.anim = 'walk';
      this.stepT = (this.stepT || 0) + dt;
      if (this.stepT > 0.3) { this.stepT = 0; S9.audio && S9.audio.step(); }
    } else this.anim = 'idle';
  };
  S9.Player.prototype.walkTo = function (x, y, face) {
    return new Promise(res => { this.auto = { x, y, face, resolve: res }; });
  };

  // ---- NPC ----
  S9.NPC = function (id, spec, x, y, strip, name) { Actor.call(this, id, spec, x, y, strip); this.name = name; this.restAnim = 'idle'; };
  S9.NPC.prototype = Object.create(Actor.prototype);
  S9.NPC.prototype.setRoutine = function (tasks) { this.loop = tasks; this.tasks = tasks.slice(); this.cur = null; };
  S9.NPC.prototype.goTo = function (x, y, face) { // betikten tek seferlik görev
    return new Promise(res => { this.tasks.unshift({ type: 'walk', x, y, face, resolve: res }); this.cur = null; });
  };
  S9.NPC.prototype.update = function (dt, player) {
    this.t += dt;
    if (!this.visible) return;
    if (this.talking) { // konuşurken oyuncuya döner
      if (player && Math.abs(player.x - this.x) > 2) this.face = player.x > this.x ? 1 : -1;
      const ra = this.restAnim;
      this.anim = this.speaking ? (ra === 'point' ? 'point' : 'talk') : (ra === 'cross' || ra === 'hold' ? ra : 'idle');
      return;
    }
    if (!this.cur) {
      if (!this.tasks.length && this.loop) this.tasks = this.loop.slice();
      this.cur = this.tasks.shift() || { type: 'idle', dur: 1e9 };
      this.cur.left = this.cur.dur;
    }
    const c = this.cur;
    if (c.type === 'hide') { this.visible = false; this.cur = null; return; }
    if (c.type === 'walk') {
      const ty = c.y == null ? this.y : c.y;
      const dx = c.x - this.x, dy = ty - this.y, d = Math.hypot(dx, dy);
      if (d < 1) { this.x = c.x; this.y = ty; if (c.face) this.face = c.face; this.cur = null; c.resolve && c.resolve(); this.anim = 'idle'; }
      else { const s = Math.min(d, this.speed * dt); this.x += dx / d * s; this.y += dy / d * s; this.anim = 'walk'; if (Math.abs(dx) > 0.3) this.face = dx > 0 ? 1 : -1; }
    } else {
      this.anim = c.type === 'work' ? 'work' : (c.anim || this.restAnim);
      if (c.face) this.face = c.face;
      c.left -= dt;
      // oyuncu yakından geçerse kısa bir bakış (işini bırakmadan, yalnızca bekleme anlarında)
      if (player && c.type !== 'work' && Math.abs(player.x - this.x) < 60 && player.strip === this.strip) this.face = player.x > this.x ? 1 : -1;
      if (c.left <= 0) { this.cur = null; c.resolve && c.resolve(); }
    }
  };
  // Konuşma için işini bırak; bitince kuyruk kaldığı yerden sürer.
  S9.NPC.prototype.engage = function () { this.talking = true; this.anim = 'idle'; };
  S9.NPC.prototype.release = function () { this.talking = false; this.speaking = false; };

  S9.Actor = Actor;
})(window.S9);

