// Karakterler: oyuncu ve NPC'ler. NPC'ler görev kuyruğuyla yaşar (yürü, çalış, bekle, döngü);
// oyuncu yaklaşınca dönüp bakar, konuşma başlayınca işini bırakır, bitince kaldığı yere döner.
// Hikâye durumu değiştikçe senaryo betikleri NPC'lere yeni görev kuyruğu verir.
// Görünüm: yandan (side), sırttan (back: masada çalışırken) ya da önden (front: kameraya dönük);
// sırt ve ön görünümler backs.js'teki BackSprite ile çizilir.
(function (S9) {
  'use strict';

  function Actor(id, x, y, strip) {
    const M = S9.SPRITE_META[id], // karakter şeridi (assets/sprite_meta.json)
      look = S9.lookOf(id); // karaktere özel boy ve renk ayarı (sprite_meta.json → gorunum)
    this.id = id;
    this.sprite = new S9.ImageSprites(S9.IMG[id], M, look.h || M.heightU, look);
    this.x = x;
    this.y = y;
    this.strip = strip;
    this.face = 1;
    this.anim = 'idle';
    this.t = Math.random() * 3;
    this.speed = 44;
    this.tasks = [];
    this.loop = null;
    this.busy = false;
    this.talking = false;
    this.visible = true;
    this.lookAt = null;
    this.label = id;
    this.view = 'side';
    this.zoom = 1;
  }

  // görünüme göre sprite: sırt ve ön görünüm ilk istekte üretilir
  Actor.prototype.spr = function () {
    if (this.sprite.anims && this.sprite.anims.on) return this.sprite; // 360° dönüş kareleri şeritte (poz() hangi kareyi seçeceğini söyler)
    return this.view === 'back'
      ? this._back || (this._back = new S9.BackSprite(this.id, false))
      : this.view === 'front'
        ? this._front || (this._front = new S9.BackSprite(this.id, true))
        : this.sprite;
  };
  // sahne betiklerinin değiştirdiği görünümü (yön, yakınlaştırma, merdivende batma) sıfırlar
  Actor.prototype.resetView = function () {
    this.view = 'side';
    this.zoom = 1;
    this.sink = 0;
    this.climb = null;   // merdiven çıkışı adım evresi (basamak sayısı); null = yok
    this.fade = 0; // merdiven inişinde karanlığa karışma (0 = tam görünür, 1 = görünmez)
  };
  // Çizilecek poz: görünüme (yan/ön/arka) ve yön değişimine göre animasyon adı ve aynalama.
  // Dönüş sayfası şeritteyse (anims.on/on34/yan/arka34/arka): önden/arkadan görünüm o karelerden gelir; dururken yön
  // değişirse (konuşmaya dönmek gibi) yan → ön 3/4 → ön → ön 3/4 → yan geçişi ≈0,28 sn oynar. Yürürken geçiş yok.
  const DON = ['yan', 'on34', 'on', 'on34', 'yan'], DON_SURE = 0.28, DON_INCE = 0.4;
  Actor.prototype.poz = function () {
    const A = this.sprite.anims, bob = this.anim === 'walk';
    if (!(A && A.on)) return { anim: this.anim, left: this.face < 0, bob: false };
    if (this.view === 'back') return { anim: bob && A.arka_yuru ? 'arka_yuru' : 'arka', left: false, bob: bob && !A.arka_yuru };   // arkadan yürüme GIF'i (Aday merdiven inme) varsa gerçek kareler
    if (this.view === 'front') return { anim: 'on', left: false, bob };
    const f = this.face < 0 ? -1 : 1;
    if (this._fy !== undefined && this._fy !== f && !bob && !this._don) this._don = { t0: this.t, from: this._fy, to: f };
    this._fy = f;
    if (bob) this._don = null;
    const D = this._don;
    if (D) {
      const e = this.t - D.t0;
      const ince = !!A.d0, sure = ince ? DON_INCE : DON_SURE;
      if (e >= sure || e < 0) this._don = null;
      else if (ince) {
        // 16 görünümlü ince dönüş: yan → ... → ön (d0) → ... → öbür yan, 11 kare
        const i = Math.min(10, Math.floor((e / sure) * 11));
        return { anim: i < 6 ? 'd' + (5 - i) : 'd' + (i - 5), left: (i < 6 ? D.from : D.to) < 0, bob: false };
      } else {
        const i = Math.min(4, Math.floor((e / DON_SURE) * 5));
        return { anim: DON[i], left: (i < 3 ? D.from : D.to) < 0, bob: false };
      }
    }
    return { anim: (S9.Canli && S9.Canli.mikro(this)) || this.anim, left: f < 0, bob: false };
  };
  Actor.prototype.fps = function () {
    return this.anim === 'walk' ? 10 : this.anim === 'work' ? 6 : this.anim === 'talk' ? 4.5 : 2.2;
  };
  Actor.prototype.draw = function (g, camX, mirror) {
    if (!this.visible) return;
    // derinlik: öne gelen karakter büyür, arkaya giden küçülür (perspektifle aynı oran)
    const s = S9.Depth.actorScale(S9.World.roomAt(this.x, this.strip), this.y) * (this.zoom || 1);
    g.save();
    if (this.sink) {
      // merdivende batma: karakter aşağı kayar, clipY'nin altı kesilir (basamakların arkasında kalır)
      g.beginPath();
      g.rect(-1, -1, S9.W + 2, this.clipY + 1);
      g.clip();
    }
    // merdivende ışıktan uzaklaşan karakter saydamlaşmaz, kararır (arkadaki ışık içinden görünmesin)
    if (this.fade && 'filter' in g) g.filter = 'brightness(' + (1 - 0.7 * this.fade).toFixed(2) + ')';
    g.translate(this.x - camX, this.y + (this.sink || 0));
    g.scale(s, mirror ? -s : s);
    const pz = this.poz();
    const sp = this.spr(), dur = S9.Canli && S9.Canli.durum(this);
    if (this.climb != null && this.view === 'front') {
      // merdiven çıkışı: önden görünümde adım adım. Her basamakta bir bacak kalkar (dizden yukarı), öbür ayak yerde kalır; gövde
      // basamakla birlikte hafifçe yükselir. Adım ritmi inişteki 7 basamakla aynı (presenter.stairWalk: climb = basamak sayısı).
      const u = this.climb, i = Math.floor(u), lift = Math.sin(Math.PI * (u - i)) * 4.2, HIP = -24;
      const Lh = i % 2 === 0 ? lift : 0, Rh = i % 2 === 1 ? lift : 0;
      // 1) gövde + yerde kalan bacak (gölge de burada)
      g.save(); g.beginPath();
      g.rect(-40, -90, 80, 90 + HIP);
      if (Lh > 0) g.rect(0.4, HIP, 40, 40); else g.rect(-40, HIP, 39.6, 40);
      if (Lh <= 0 && Rh <= 0) g.rect(-40, HIP, 80, 40);
      g.clip(); g.translate(0, -Math.max(Lh, Rh) * 0.3);
      sp.draw(g, pz.anim, this.t, 0, 0, pz.left, this.fps(), dur); g.restore();
      // 2) kalkan bacak: aynı kare, kalça altından kesilip yukarı kaydırılır (gölge dışarıda)
      if (lift > 0.05) {
        g.save(); g.beginPath();
        if (Lh > 0) g.rect(-40, HIP, 40.8, -HIP - 1.5); else g.rect(-0.8, HIP, 40.8, -HIP - 1.5);   // 0,8 birim bindirme: kesim çizgisinde ince yarık kalmasın
        g.clip(); g.translate(0, -lift);
        sp.draw(g, pz.anim, this.t, 0, 0, pz.left, this.fps(), dur); g.restore();
      }
    } else {
      if (pz.bob) g.translate(0, -Math.abs(Math.sin(this.t * 9)) * 1.1); // önden/arkadan yürürken adım sekmesi
      sp.draw(g, pz.anim, this.t, 0, 0, pz.left, this.fps(), dur);
    }
    g.restore();
  };
  // ıslak zemindeki yansıma: ayak çizgisinin altına ters çevrilmiş
  Actor.prototype.drawMirrored = function (g, camX) {
    this.draw(g, camX, true);
  };
  // kenar ışığı (yalnızca yandan görünen görsel karakterlerde): side +1 ışık sağda, -1 solda
  Actor.prototype.drawRim = function (g, camX, side, color, alpha) {
    if (!this.visible || this.climb != null || !this.sprite.drawRim || (this.view !== 'side' && !(this.sprite.anims && this.sprite.anims.on))) return;
    const s = S9.Depth.actorScale(S9.World.roomAt(this.x, this.strip), this.y) * (this.zoom || 1);
    g.save();
    if (this.sink) {
      // merdivende batarken kenar ışığı da aynı kesilir ve silinir (Actor.draw ile aynı)
      g.beginPath();
      g.rect(-1, -1, S9.W + 2, this.clipY + 1);
      g.clip();
    }
    if (this.fade) alpha *= Math.max(0, 1 - 0.7 * this.fade);
    g.translate(this.x - camX, this.y + (this.sink || 0));
    g.scale(s, s);
    const pz = this.poz();
    this.sprite.drawRim(
      g,
      pz.anim,
      this.t,
      pz.left,
      this.fps(),
      side,
      color,
      alpha,
      S9.Canli && S9.Canli.durum(this),
    );
    g.restore();
  };

  // ---- Oyuncu ----
  // Girdiyi doğrudan okumaz: komut veri yolundan gelen moveDir / moveTo / stop komutlarını uygular.
  S9.Player = function (x, y) {
    Actor.call(this, 'player', x, y, 'A');
    this.speed = 54;
    this.dir = { dx: 0, dy: 0 };
    this.target = null;
  };
  S9.Player.prototype = Object.create(Actor.prototype);
  S9.Player.prototype.command = function (c) {
    if (c.type === 'moveDir') {
      this.dir = { dx: c.dx, dy: c.dy };
      if (c.dx || c.dy) this.target = null;
    } else if (c.type === 'moveTo') {
      this.target = { x: c.x, y: c.y == null ? this.y : S9.World.clampWalk(c.x, c.y), then: c.then || null };
    } else if (c.type === 'stop') {
      this.dir = { dx: 0, dy: 0 };
      this.target = null;
    }
  };
  // sahne betiği: ms boyunca her karede fn(0..1) çağrılır (ör. merdivenden inerken batma)
  S9.Player.prototype.script = function (ms, fn) {
    return new Promise((res) => {
      this.tw = { dur: ms / 1000, el: 0, fn, resolve: res };
    });
  };
  S9.Player.prototype.update = function (dt, locked) {
    this.t += dt;
    if (this.tw) {
      const tw = this.tw;
      tw.el += dt;
      const k = Math.min(1, tw.el / tw.dur);
      tw.fn(k);
      if (k >= 1) {
        this.tw = null;
        tw.resolve();
      }
      return;
    }
    if (this.auto) {
      // sahne yönergesiyle yürüyüş (mantık "şuraya git" dedi)
      const a = this.auto,
        dx = a.x - this.x,
        dy = (a.y == null ? this.y : a.y) - this.y;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
        this.anim = 'idle';
        const r = a.resolve;
        this.auto = null;
        if (a.face) this.face = a.face;
        r();
      } else {
        const d = Math.hypot(dx, dy),
          s = Math.min(d, this.speed * dt);
        this.x += (dx / d) * s;
        this.y += (dy / d) * s;
        this.anim = 'walk';
        if (Math.abs(dx) > 0.5) this.face = dx > 0 ? 1 : -1;
      }
      return;
    }
    if (locked) {
      // konuşurken el hareketi, cihaz ekranı açıkken elleri panelde
      const ui = S9.State && S9.State.s && S9.State.s.ui;
      this.anim = this.speaking ? 'talk' : ui && ui.panel ? 'work' : 'idle';
      this.target = null;
      return;
    }
    let vx = this.dir.dx,
      vy = this.dir.dy;
    if (this.target) {
      // tıklayıp yürüme
      const dx = this.target.x - this.x,
        dy = this.target.y - this.y;
      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) {
        const t = this.target;
        this.target = null;
        this.anim = 'idle';
        if (t.then) S9.Cmd.dispatch(t.then);
        return;
      }
      vx = Math.abs(dx) < 2 ? 0 : Math.sign(dx);
      vy = Math.abs(dy) < 2 ? 0 : Math.sign(dy);
    }
    if (vx || vy) {
      const nx = this.x + vx * this.speed * dt;
      const bx = S9.World.blockX(this.x, nx);
      if (this.target && bx !== nx) this.target = null; // kilitli kapıya takıldı
      // zeminin arka sınırı x'e göre değişebilir (yemek odasında tezgâh önü sığ): sığ bölgeye öne çıkmadan girilmez
      const back = S9.World.floorBack(bx);
      if (this.y >= back - 0.01) this.x = bx;
      else if (vx) this.target = null;
      this.y = S9.World.clampWalk(this.x, this.y + vy * this.speed * 0.55 * dt);
      if (vx) this.face = vx;
      this.anim = 'walk';
      this.stepT = (this.stepT || 0) + dt;
      if (this.stepT > 0.3) {
        this.stepT = 0;
        S9.audio && S9.audio.step();
      }
    } else this.anim = 'idle';
  };
  S9.Player.prototype.walkTo = function (x, y, face) {
    return new Promise((res) => {
      this.auto = { x, y, face, resolve: res };
    });
  };

  // ---- NPC ----
  S9.NPC = function (id, x, y, strip, name) {
    Actor.call(this, id, x, y, strip);
    this.name = name;
    this.restAnim = 'idle';
  };
  S9.NPC.prototype = Object.create(Actor.prototype);
  S9.NPC.prototype.setRoutine = function (tasks) {
    this.loop = tasks;
    this.tasks = tasks.slice();
    this.cur = null;
  };
  S9.NPC.prototype.goTo = function (x, y, face) {
    // betikten tek seferlik görev
    return new Promise((res) => {
      this.tasks.unshift({ type: 'walk', x, y, face, resolve: res });
      this.cur = null;
    });
  };
  // betikten tek seferlik ara hareket: ms boyunca her karede fn(0..1)
  S9.NPC.prototype.script = function (ms, fn) {
    return new Promise((res) => {
      this.tasks.unshift({ type: 'tween', dur: ms / 1000, fn, resolve: res });
      this.cur = null;
    });
  };
  S9.NPC.prototype.update = function (dt, player) {
    this.t += dt;
    if (!this.visible) return;
    // sahne betiği engage demeden konuşuyorsa da (speaking) ve yürümüyorsa aynı konuşma düzeni geçerli
    if (this.talking || (this.speaking && (!this.cur || this.cur.type === 'idle') && !(this.tasks && this.tasks.length && this.tasks[0].type === 'walk'))) {
      // konuşurken oyuncuya döner (sırtı dönükse önce yana döner)
      if (this.view === 'back') this.view = 'side';
      if (player && Math.abs(player.x - this.x) > 2) this.face = player.x > this.x ? 1 : -1;
      const ra = this.restAnim;
      // konuşma mesafesi: uzaktaysa oyuncuya yaklaşır (odanın öbür ucundan konuşmaz), dibine girdiyse yarım adım açılır
      this.yaklas = false;
      if (player && player.strip === this.strip) {
        const dx = player.x - this.x, ad = Math.abs(dx), hedef = ad > 70 ? 46 : ad;
        if (hedef !== ad && !(this.view === 'front')) {
          const adim = Math.min(Math.abs(ad - hedef), Math.max(this.speed || 44, 30) * 0.9 * dt);
          this.x += Math.sign(dx) * (ad > hedef ? 1 : -1) * adim;
          this.yaklas = true;
        }
      }
      if (this.yaklas) { this.anim = 'walk'; return; }
      this.anim = this.speaking
        ? ra === 'point'
          ? 'point'
          : 'talk'
        : ra === 'cross' || ra === 'hold'
          ? ra
          : 'idle';
      return;
    }
    if (!this.cur) {
      if (!this.tasks.length && this.loop) this.tasks = this.loop.slice();
      this.cur = this.tasks.shift() || { type: 'idle', dur: 1e9 };
      this.cur.left = this.cur.dur;
      // pozlar arası geçiş: iş/bekleme pozundan yürümeye (ya da tersine) geçerken kısa bir doğrulma anı; ani poz değişimi olmaz
      const t0 = this.cur, ozel = (a) => a === 'work' || a === 'hold' || a === 'cross' || a === 'point';
      const sonra = t0.type === 'walk' ? 'walk' : t0.type === 'work' ? 'work' : t0.anim || this.restAnim;
      if (t0.type !== 'tween' && t0.type !== 'hide' && this.anim !== 'sleep' && ((ozel(this.anim) && !ozel(sonra)) || (this.anim === 'walk' && ozel(sonra)))) this.beat = ozel(this.anim) ? 0.35 : 0.3;
    }
    if (this.beat > 0 && this.cur && this.cur.type !== 'tween') {
      this.beat -= dt;
      this.anim = 'idle';
      return;
    }
    const c = this.cur;
    if (c.type === 'hide') {
      this.visible = false;
      this.cur = null;
      return;
    }
    if (c.type === 'tween') {
      c.el = (c.el || 0) + dt;
      const k = Math.min(1, c.el / c.dur);
      c.fn(k);
      if (k >= 1) {
        this.cur = null;
        c.resolve && c.resolve();
      }
      return;
    }
    // masada çalışırken de yan görünüm (Gemini 'work' pozları); önden görünüm betikle verilmişse korunur
    // (arka görünüm yalnız merdivende kalır: view/2d/presenter.js stairWalk)
    if (this.view !== 'front') this.view = 'side';
    if (c.type === 'walk') {
      const ty = c.y == null ? this.y : c.y;
      const dx = c.x - this.x,
        dy = ty - this.y,
        d = Math.hypot(dx, dy);
      if (d < 1) {
        this.x = c.x;
        this.y = ty;
        if (c.face) this.face = c.face;
        this.cur = null;
        c.resolve && c.resolve();
        this.anim = 'idle';
      } else {
        const s = Math.min(d, this.speed * dt);
        this.x += (dx / d) * s;
        this.y += (dy / d) * s;
        this.anim = 'walk';
        if (Math.abs(dx) > 0.3) this.face = dx > 0 ? 1 : -1;
      }
    } else {
      this.anim = c.type === 'work' ? 'work' : c.anim || this.restAnim;
      if (c.face) this.face = c.face;
      c.left -= dt;
      // oyuncu yakından geçerse kısa bir bakış (işini bırakmadan, yalnızca bekleme anlarında)
      if (player && c.type !== 'work' && Math.abs(player.x - this.x) < 60 && player.strip === this.strip)
        this.face = player.x > this.x ? 1 : -1;
      if (c.left <= 0) {
        this.cur = null;
        c.resolve && c.resolve();
      }
    }
  };
  // Konuşma için işini bırak; bitince kuyruk kaldığı yerden sürer.
  S9.NPC.prototype.engage = function () {
    this.talking = true;
    this.anim = 'idle';
  };
  S9.NPC.prototype.release = function () {
    this.talking = false;
    this.speaking = false;
  };

  S9.Actor = Actor;
})(window.S9);
