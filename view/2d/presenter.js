// 2B sunucu: çekirdeğin durumunu OKUR ve çizer; mantığa yalnızca komut gönderir.
//   - S9.Stage.presenter olarak sahne yönergelerini (goto, routine, engage…) uygular
//   - oyuncunun bulunduğu bölgeleri ve görünen fırsatları komut olarak bildirir
//   - hareket komutlarını (moveDir/moveTo) karakter denetleyicisine iletir
// İzometrik 3B sürümde bu dosyanın yerine aynı arayüzü uygulayan yeni bir sunucu yazılır.
(function (S9) {
  'use strict';
  const { State, Cmd, Director: D } = S9;
  const LAY = () => S9.LAYOUT;

  const V = {
    npcs: [], player: null, focus: null, lastZones: '',
    settings: { reduced: false, tts: false, sound: true },
    dev: /[?&]dev=1/.test(location.search),
  };

  // ---------------------------------------------------------------- konum çözümleme
  const room = (id) => S9.World.rooms[id];
  V.anchorPos = function (name) {
    const a = LAY().anchors[name]; if (!a) return null;
    return { x: room(a.room).x0 + a.x, y: a.y, floor: room(a.room).strip };
  };
  V.resolve = function (target, self) {
    if (typeof target === 'string') return V.anchorPos(target);
    if (target.actor === 'player') return { x: V.player.x + (target.offset || 0), y: V.player.y - 4, floor: S9.World.strip };
    if (target.anchor) { const p = V.anchorPos(target.anchor); return { x: p.x + (target.offset || 0), y: p.y, floor: p.floor }; }
    return null;
  };
  V.actor = (id) => (id === 'player' ? V.player : V.npcs.find(n => n.id === id));
  V.objectPos = function (id) {
    const o = LAY().objects[id]; if (!o) return null;
    if (o.npc) { const n = V.actor(o.npc); return n ? { x: n.x, my: Math.round(n.y - 70 * S9.Depth.actorScale(S9.World.roomAt(n.x, n.strip), n.y)), floor: n.strip, npc: n, range: o.range } : null; }
    return { x: room(o.room).x0 + o.x, my: o.my, floor: room(o.room).strip, range: o.range };
  };
  const routineTasks = (name, a) => (LAY().routines[name] || LAY().routines.none)(a).map(t => {
    if (t.at) { const p = V.anchorPos(t.at); return Object.assign({}, t, { x: p.x, y: p.y, at: undefined }); }
    return t;
  });

  // ---------------------------------------------------------------- sahne yönergeleri (S9.Stage.presenter)
  V.direct = async function (d) {
    const a = d.actor ? V.actor(d.actor) : null;
    if (d.actor && !a) return;   // aktör şimdilik sahnede yok (odası kaldırıldı)
    switch (d.type) {
      case 'routine': a.setRoutine(routineTasks(d.name, a)); a.visible = true; return;
      case 'place': { const p = V.resolve(d.target); a.strip = p.floor; a.x = p.x; a.y = p.y; a.visible = true; return; }
      case 'goto': {
        const p = V.resolve(d.target);
        if (a === V.player) return V.player.walkTo(p.x, p.y, Math.sign(p.x - V.player.x) || 1);
        a.talking = false;
        // uzaktaki karakter ekran dışından, en yakın kapıdan girer (görüntüye özgü kısaltma)
        if (d.via && a.strip === S9.World.strip && Math.abs(a.x - p.x) > 320) { const v = V.anchorPos(d.via); a.x = v.x; a.y = v.y; }
        const base = a.baseSpeed || 44;
        a.speed = d.fast ? base * 1.6 : Math.max(base, a.baseSpeed ? base : 58); await a.goTo(p.x, p.y, Math.sign(V.player.x - p.x) || -1); a.speed = base;
        return;
      }
      case 'engage': a.engage(); a.restAnim = a.restAnim === 'point' ? 'idle' : a.restAnim; return;
      case 'release': a.release(); if (a.restAnim === 'point') a.restAnim = 'idle'; return;
      case 'pose':
        if (a === V.player) { a.poseT = 0.6; return; }
        a.engage(); a.restAnim = d.pose; if (a !== V.player) a.face = V.player.x > a.x ? 1 : -1; return;
      case 'speaking': if (a) a.speaking = d.on; return;
      case 'hide': a.visible = false; return;
      case 'timeskip': return V.timeskip(d);
      case 'intro': return V.intro();
      case 'exit': return V.exitDoor();
    }
  };

  // Zaman atlaması: 1 sn'de %70 karartma (tam siyah değil), ortada saat; ışık durumu karanlıkta
  // değişir; 1,2 sn sonra karartma kalkar. Toplam ≈2,5 sn. Görsel efektleri azaltta yalnız çapraz geçiş.
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  V.timeskip = async function (d) {
    const el = document.getElementById('timeskip');
    el.querySelector('.ts-clock').textContent = d.clock.replace(':', '.');
    const quick = V.settings.reduced;
    el.style.transitionDuration = quick ? '.4s' : '1s';
    el.classList.remove('hidden'); void el.offsetWidth; el.classList.add('on');
    await sleep(quick ? 400 : 1000);
    V.moodOverride = d.mood;
    await sleep(quick ? 500 : 1200);
    el.style.transitionDuration = quick ? '.4s' : '.3s';
    el.classList.remove('on');
    await sleep(quick ? 400 : 300);
    el.classList.add('hidden');
    V.moodOverride = null;
  };
  // Kapanış: aday kapıya yürür, kapının ardı karanlık değil, 2 sn'de beyaza açılır
  V.exitDoor = async function () {
    await V.player.walkTo(LAY().anchors['vardiya.entry'] ? V.anchorPos('vardiya.entry').x : 26, V.player.y, -1);
    const el = document.getElementById('whiteout');
    el.classList.remove('hidden'); el.style.transition = 'none'; el.style.opacity = 0; void el.offsetWidth;
    el.style.transition = 'opacity ' + (V.settings.reduced ? '.6s' : '2s') + ' ease-in'; el.style.opacity = 1;
    await sleep(V.settings.reduced ? 600 : 2000);
  };
  // Açılış: karartı, kapı sürgüsü, ışık 1,5 sn'de açılır
  V.intro = async function () {
    const el = document.getElementById('curtain');
    el.style.transition = 'none'; el.style.opacity = 1; el.classList.remove('hidden');
    S9.audio.door && S9.audio.door();
    await sleep(500);
    el.style.transition = 'opacity 1.5s ease-out'; el.style.opacity = 0;
    await sleep(1500);
    el.classList.add('hidden');
  };

  // ---------------------------------------------------------------- kurulum
  V.boot = async function () {
    const cv = document.getElementById('game');
    // tuval oyun biriminin RES katı: kodla çizilenler RES x RES bloklar olarak büyür,
    // üretilmiş arka planlar kendi ayrıntısıyla çizilir. Bütün çizim oyun biriminde yapılır.
    cv.width = S9.W * S9.RES; cv.height = S9.H * S9.RES;
    V.cv = cv; V.ctx = cv.getContext('2d'); V.ctx.imageSmoothingEnabled = false;
    V.fit(); window.addEventListener('resize', V.fit);

    D.init(window.S9DATA);
    const ld = document.getElementById('loading');
    await new Promise(r => setTimeout(r, 30));
    await S9.loadImages();
    S9.World.init(id => { ld.textContent = 'Hazırlanıyor… ' + id; });
    V.vignette = makeVignette();
    // aktörler
    const sp = LAY().spawn, pos = (s) => ({ x: room(s.room).x0 + s.x, y: s.y });
    const p0 = pos(sp.player); V.player = new S9.Player(p0.x, p0.y); V.player.face = 1;
    Object.keys(sp).filter(id => id !== 'player').forEach(id => {
      const p = pos(sp[id]);
      const n = new S9.NPC(id, p.x, p.y, sp[id].floor, window.S9DATA.speakers[id]);
      if (id === 'selin') { n.face = -1; n.restAnim = 'hold'; }
      if (sp[id].hidden) n.visible = false;
      if (sp[id].speed) n.baseSpeed = sp[id].speed;
      V.npcs.push(n);
    });
    S9.Stage.presenter = V;
    Cmd.on('*', c => { if (c.type === 'moveDir' || c.type === 'moveTo' || c.type === 'stop') V.player.command(c); });
    State.subscribe(V.onState);
    S9.UI.init(V);
    S9.Input.keyboard.attach(V);
    S9.Input.pointer.attach(V);
    ld.classList.add('hidden');
    document.getElementById('title').classList.remove('hidden');
    V.running = true; V.started = false;
    requestAnimationFrame(V.loop);
    document.getElementById('btn-start').onclick = () => V.start();
    if (V.dev) document.getElementById('dev').classList.remove('hidden');
  };

  V.start = function () {
    V.settings.reduced = document.getElementById('opt-reduced').checked;
    V.settings.tts = document.getElementById('opt-tts').checked;
    V.settings.sound = document.getElementById('opt-sound').checked;
    S9.audio.init(); S9.audio.on = V.settings.sound; S9.audio.tts = V.settings.tts;
    document.getElementById('title').classList.add('hidden');
    V.started = true;
    D.start({ client: 'web-2d' }); // erişilebilirlik ayarları günlüğe yazılmaz
  };

  // Durum değişikliklerine görüntü tepkisi (ses, efekt). Mantığa geri yazmaz.
  V.onState = function (path, s) {
    S9.UI.onState(path, s);
  };

  V.locked = () => !V.started || V.sliceCard || State.s.ui.locked || !!State.s.ui.dialog || !!State.s.ui.choice || !!State.s.ui.panel;

  // ---------------------------------------------------------------- döngü
  V.loop = function (now) {
    const dt = Math.min(0.05, (now - (V.last || now)) / 1000); V.last = now;
    if (V.running) { V.update(dt); V.render(); }
    requestAnimationFrame(V.loop);
  };

  V.viewState = function () {
    const s = State.s;
    return { clock: s.clock, reduced: V.settings.reduced };
  };

  V.update = function (dt) {
    const W = S9.World, pl = V.player, s = State.s;
    W.t += dt; V.lastDt = dt;
    pl.update(dt, V.locked()); pl.strip = W.strip;
    V.npcs.forEach(n => n.update(dt, pl));
    V.vs = V.viewState();
    const ms = V.moodOverride ? Object.assign({}, s, { world: Object.assign({}, s.world, { mood: V.moodOverride }) }) : s;
    S9.Mood.update(dt, ms, V.settings.reduced);
    W.updateDoors(dt, pl, V.vs);
    W.updateCamera(dt, pl.x);
    if (!V.started) return;
    // bölgeleri bildir
    const R = W.roomAt(pl.x), zones = [R.id];
    for (const z in LAY().subzones) { const Z = LAY().subzones[z]; if (Z.room === R.id && pl.x > R.x0 + Z.fromX) zones.push(z); }
    const key = zones.join('|');
    if (key !== V.lastZones) { V.lastZones = key; Cmd.dispatch({ type: 'zones', zones }); }
    // fırsat görünürlüğü
    for (const id in LAY().opportunities) {
      const p = V.objectPos(LAY().opportunities[id]);
      if (p && p.floor === W.strip && p.x > W.camX + 16 && p.x < W.camX + S9.W - 16) Cmd.dispatch({ type: 'opportunityVisible', id });
    }
    // odak: en yakın kullanılabilir nesne
    V.focus = null;
    if (!V.locked()) {
      let best = 1e9;
      for (const id in LAY().objects) {
        if (!D.isAvailable(id)) continue;
        const p = V.objectPos(id);
        if (!p || p.floor !== W.strip || (p.npc && (!p.npc.visible || p.npc.talking))) continue;
        const d = Math.abs(p.x - pl.x);
        if (d < p.range && d < best) { best = d; V.focus = Object.assign({ id }, p); }
      }
    }
    // ses yatakları
    const A = S9.audio;
    A.setBed('hum', 0.55);
    A.setBed('wind', R.outside ? 0.22 : 0.06);
    A.setBed('radio', R.id === 'vardiya' ? Math.max(0, 0.05 - Math.abs(pl.x - (R.x0 + 276)) / 6000) : 0);
    if (V.dev && (W.t % 0.5 < dt)) V.renderDev();
  };

  V.render = function () {
    const g = V.ctx, W = S9.World, vs = V.vs || V.viewState();
    g.setTransform(S9.RES, 0, 0, S9.RES, 0, 0); g.imageSmoothingEnabled = false;
    g.fillStyle = '#05070b'; g.fillRect(0, 0, S9.W, S9.H);
    W.drawRoomsBack(g, vs);
    W.drawLighting(g, vs, 'bg');
    const camX = Math.round(W.camX);
    // bulunulan oda; öbür odalar kapıdan geçilene kadar karanlık (açılma yumuşak)
    const cur = W.roomAt(V.player.x, W.strip), rv = V.reveal || (V.reveal = {});
    for (const id in W.rooms) rv[id] = S9.clamp((rv[id] == null ? (id === cur.id ? 1 : 0) : rv[id]) + (id === cur.id ? 1 : -1) * (V.lastDt || 0.016) * 2.5, 0, 1);
    const fog = S9.Depth.beyond(W, camX, cur);
    const seen = (n) => { const R = W.roomAt(n.x, n.strip); return !R || R === cur || rv[R.id] > 0.5; };
    const actors = V.npcs.filter(n => n.strip === W.strip && n.visible && seen(n)).concat([V.player]).sort((a, b) => a.y - b.y);
    if (fog.length) shadowCopy(g, fog);   // kapının ötesi için odanın kendisinden karanlık devam (yansımalardan önce)
    S9.Life.reflections(g, W, actors, camX);
    // duvarlar sisin üstüne çizilir: yan yüz görünür kalır, ötesi (altı ve üstü dahil) karanlık
    for (const r of fog) drawBeyond(g, r, 1 - rv[r.room]);
    for (const wl of S9.Depth.walls(W)) {
      if (!S9.Depth.geom(wl, camX).onScreen) continue;
      const fr = S9.Depth.facingRoom(wl, W, camX);
      W.drawFrontLit(g, vs, (f) => S9.Depth.drawWall(f, wl, camX, vs, fr), fr);
    }
    W.drawFrontLit(g, vs, (f) => actors.forEach(e => e.draw(f, camX)));
    // ışık durumu: renk notu (çarpım) + duruma özgü eklemeli ışıklar (şafak, kırmızı nabız, ekranlar)
    W.lightRooms(vs, (R, cx, dyn, x0, x1) => { S9.Mood.grade(g, R, cx, x0, x1); S9.Mood.add(g, R, cx, x0, x1); });
    g.save();
    if (fog.length) { g.beginPath(); let a = 0, b = S9.W; for (const r of fog) { if (r.x0 <= 0) a = Math.max(a, r.x1); else b = Math.min(b, r.x0); } g.rect(a, 0, b - a, S9.H); g.clip(); }
    W.drawLighting(g, vs, 'glow');
    g.restore();
    S9.Life.rims(g, W, actors, camX);
    if (V.focus) drawMarker(g, Math.round(V.focus.x - camX), V.focus.my, W.t);
    g.imageSmoothingEnabled = true; g.drawImage(V.vignette.c, 0, 0); g.imageSmoothingEnabled = false;
  };

  // Geçilmemiş kapının ötesi düz siyah değil: bulunulan odanın tavan, boru ve zemin yapısı
  // kapı duvarının arkasında aynalanarak karanlığa doğru sürer. Öbür oda hiç çizilmez.
  function shadowCopy(g, fog) {
    const R = S9.RES;
    if (!V.fogBuf) { V.fogBuf = S9.canvas(S9.W * R, S9.H * R); V.fogBuf.ctx.imageSmoothingEnabled = false; }
    const f = V.fogBuf.ctx; f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, S9.W * R, S9.H * R);
    for (const r of fog) {
      const w = r.x1 - r.x0;
      // kaynak: duvarın bu yanındaki aynı genişlikte şerit, ters çevrilerek öbür yana
      const sx = r.x0 > 0 ? r.x0 - w : r.x1;
      const s0 = Math.max(0, sx), s1 = Math.min(S9.W, sx + w); if (s1 <= s0) continue;
      const m = r.x0 > 0 ? r.x0 : r.x1;   // ayna ekseni: duvarın arka kenarı
      f.save(); f.translate(2 * m * R, 0); f.scale(-1, 1);
      f.drawImage(g.canvas, s0 * R, 0, (s1 - s0) * R, S9.H * R, s0 * R, 0, (s1 - s0) * R, S9.H * R);
      f.restore();
    }
  }
  function drawBeyond(g, r, k) {
    if (k <= 0.001) return;
    const w = r.x1 - r.x0, near = r.x0 > 0 ? r.x0 : r.x1;
    g.save(); g.globalAlpha = k;
    g.beginPath(); g.rect(r.x0, 0, w, S9.H); g.clip();
    g.drawImage(V.fogBuf.c, 0, 0, S9.W, S9.H);
    // derinleşen karanlık: duvara yakın taraf odanın soğuk tonunda, uzaklaştıkça koyulaşır
    const gr = g.createLinearGradient(near, 0, r.x0 > 0 ? r.x1 : r.x0, 0);
    gr.addColorStop(0, 'rgba(8,12,20,0.55)'); gr.addColorStop(0.08, 'rgba(8,12,20,0.78)'); gr.addColorStop(0.4, 'rgba(6,9,15,0.9)'); gr.addColorStop(1, 'rgba(4,6,10,0.97)');
    g.fillStyle = gr; g.fillRect(r.x0, 0, w, S9.H);
    // dikey: tavan ve zemin kenarı biraz daha seçilir, orta kısım (duvar arkası boşluk) daha koyu
    const gv = g.createLinearGradient(0, 0, 0, S9.H);
    gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(0.3, 'rgba(3,5,9,0.35)'); gv.addColorStop(0.62, 'rgba(3,5,9,0.35)'); gv.addColorStop(0.75, 'rgba(0,0,0,0)');
    g.fillStyle = gv; g.fillRect(r.x0, 0, w, S9.H);
    g.restore();
  }

  function drawMarker(g, x, y, t) {
    const bob = V.settings.reduced ? 0 : Math.round(Math.sin(t * 3));
    g.fillStyle = '#0b0f16'; g.fillRect(x - 4, y - 4 + bob, 9, 9);
    g.fillStyle = '#ffd884';
    for (let i = 0; i < 4; i++) { g.fillRect(x - i, y - 3 + i + bob, 1 + i * 2, 1); g.fillRect(x - i, y + 3 - i + bob, 1 + i * 2, 1); }
    g.fillStyle = '#0b0f16'; g.fillRect(x, y + bob, 1, 1);
  }

  // Ekran noktası → dünya (tıklayıp yürüme için)
  V.screenToWorld = function (clientX, clientY) {
    const r = V.cv.getBoundingClientRect();
    return { x: S9.World.camX + (clientX - r.left) / r.width * S9.W, y: (clientY - r.top) / r.height * S9.H };
  };
  V.objectAt = function (wx, wy) {
    let best = null, bd = 1e9;
    for (const id in LAY().objects) {
      const p = V.objectPos(id);
      if (!p || p.floor !== S9.World.strip || !D.isAvailable(id)) continue;
      const o = LAY().objects[id];
      const top = p.npc ? p.npc.y - 62 * S9.Depth.actorScale(S9.World.roomAt(p.npc.x), p.npc.y) : p.my - (o.hit || 10), bottom = p.npc ? p.npc.y : (o.hit ? p.my + o.hit : 200);
      const d = Math.abs(p.x - wx);
      if (d < (o.hit ? o.hit + 2 : 22) && wy > top && wy < bottom && d < bd) { bd = d; best = Object.assign({ id }, p); }
    }
    return best;
  };

  V.fit = function () {
    const wrap = document.getElementById('wrap');
    const s = Math.max(1, Math.min(window.innerWidth / S9.W, window.innerHeight / S9.H));
    const fs = s >= 2 ? Math.floor(s) + (s - Math.floor(s) > 0.5 ? 0.5 : 0) : s;
    wrap.style.width = Math.round(S9.W * fs) + 'px'; wrap.style.height = Math.round(S9.H * fs) + 'px';
    document.documentElement.style.setProperty('--px', fs);
  };

  function makeVignette() {
    const L = S9.canvas(S9.W, S9.H), g = L.ctx;
    for (let y = 0; y < S9.H; y++) for (let x = 0; x < S9.W; x++) {
      const dx = (x - S9.W / 2) / (S9.W / 2), dy = (y - S9.H / 2) / (S9.H / 2);
      const a = Math.min(0.55, Math.max(0, Math.sqrt(dx * dx * 0.7 + dy * dy) - 0.75) * 0.9);
      if (a > S9.bayer(x, y) * 0.6) { g.fillStyle = 'rgba(4,6,10,' + (a * 0.7).toFixed(2) + ')'; g.fillRect(x, y, 1, 1); }
    }
    return L;
  }

  // ---------------------------------------------------------------- geliştirici paneli (adaya görünmez)
  V.toggleDev = function () { V.dev = !V.dev; document.getElementById('dev').classList.toggle('hidden', !V.dev); if (V.dev) V.renderDev(); };
  V.renderDev = function () {
    const d = document.getElementById('dev-body'); if (!d) return;
    const s = State.s, ev = S9.EventLog.events, evid = S9.Rules.evaluate(ev);
    d.innerHTML = '<h4>Hikâye durumu</h4><pre>' + JSON.stringify({ sceneId: s.sceneId, clock: State.clockStr(), world: s.world, flags: s.flags, archive: s.archiveFound }, null, 1) + '</pre>' +
      '<h4>Olay günlüğü (' + ev.length + ')</h4><pre class="ev">' + ev.slice(-14).map(e => e.seq + ' ' + e.sceneId + ' ' + e.kind + ' ' + e.eventId + ' ' + JSON.stringify(e.data)).join('\n') + '</pre>' +
      '<h4>Kanıtlar (Sahne 2 kuralları; güçler yer tutucu)</h4><pre>' + evid.map(x => x.trait + ' ' + x.dir + ' ' + x.strength + (x.flag ? ' [' + x.flag + ']' : '') + ' ← ' + x.rule).join('\n') + '</pre>';
  };
  S9.View = V;
  window.addEventListener('load', () => V.boot());
})(window.S9);

