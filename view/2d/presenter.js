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
    doorOpen: {},      // kapı kanadı açıklığı (0..1), kapı adına göre
    lockFlash: null,   // kilitli kapı denemesi: { door, at }
    settings: { reduced: false, tts: false, sound: true },
    dev: false,        // geliştirici paneli: yalnız view/2d/gelistirici.js yüklüyse açılır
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
      case 'place': {
        const p = V.resolve(d.target);
        // oyuncunun gözü önünde sahneye girecek NPC ışınlanmaz: odanın kapısından girip yürür (karanlıkta ve gizli doğuş noktalarında eski davranış)
        if (a !== V.player && !a.visible && !V.dark && d.target !== 'koridor.cold' && p.floor === S9.World.strip) {
          const dr = V.nearestDoor(S9.World.roomAt(p.x, p.floor).id, p.x);
          if (dr && Math.abs(dr.pos.x - p.x) > 50) {
            a._hideTok = (a._hideTok || 0) + 1;
            a.strip = p.floor; a.x = dr.pos.x; a.y = dr.pos.y - 3; a.visible = true; a.resetView();
            if (dr.door) { V.animDoor(dr.door, 1, 600); setTimeout(() => V.animDoor(dr.door, 0, 600), 1100); }
            a.goTo(p.x, p.y, Math.sign(p.x - a.x) || 1);
            return;
          }
        }
        a._hideTok = (a._hideTok || 0) + 1;
        a.strip = p.floor; a.x = p.x; a.y = p.y; a.visible = true; a.resetView(); return;
      }
      case 'goto': {
        const p = V.resolve(d.target);
        // yalnız görüntü: yemek odasında Hasan oyuncunun dibine girip üst üste binmesin (mantıktaki hedef aynı)
        if (d.actor === 'hasan' && d.target && d.target.actor === 'player') {
          const R = S9.World.roomAt(V.player.x, V.player.strip);
          if (R.id === 'yemek') p.x = Math.min(R.x0 + R.w - 20, Math.max(R.x0 + 20, V.player.x + Math.sign(d.target.offset || 1) * 46));
        }
        // yalnız görüntü: oyuncunun yanına gelen NPC üst üste binmez; en az 48 birim yan durur, orada başka biri varsa öbür yana geçer
        if (a !== V.player && d.target && d.target.actor === 'player') {
          const R = S9.World.roomAt(V.player.x, V.player.strip), side0 = Math.sign(d.target.offset || 1) || 1;
          const others = V.npcs.filter(n => n !== a && n.visible && n.strip === V.player.strip);
          const free = (x) => others.every(n => Math.abs(n.x - x) > 40);
          const clampX = (x) => Math.min(R.x0 + R.w - 24, Math.max(R.x0 + 24, x));
          let x = clampX(V.player.x + side0 * Math.max(48, Math.abs(d.target.offset || 0)));
          if (!free(x)) { const x2 = clampX(V.player.x - side0 * 48); if (free(x2)) x = x2; else { const xs = [72, 96, 120].flatMap(m => [side0 * m, -side0 * m]).map(m => clampX(V.player.x + m)); x = xs.find(free) ?? x; } }
          p.x = x;
        }
        if (a === V.player) return V.player.walkTo(p.x, p.y, Math.sign(p.x - V.player.x) || 1);
        a.talking = false;
        // başka şeritteki hedefe önce kapılardan geçerek varır
        if (p.floor && a.strip !== p.floor) await V.crossStrip(a, p.floor);
        // uzaktaki karakter ekran dışından, en yakın kapıdan girer (görüntüye özgü kısaltma)
        if (d.via && a.strip === S9.World.strip && Math.abs(a.x - p.x) > 320) { const v = V.anchorPos(d.via); a.x = v.x; a.y = v.y; }
        const base = a.baseSpeed || 44;
        a.speed = d.fast ? base * 1.6 : Math.max(base, a.baseSpeed ? base : 58);
        // oyuncunun yanına gelen NPC bekletmez: en az 56 birim/sn (yavaş karakterin duruşu yürüyüş hızıyla değil, bekleyişle bozulmasın)
        if (d.target && d.target.actor === 'player') a.speed = Math.max(a.speed, d.fast ? 100 : 56);
        if (d.target === 'koridor.stairs') {
          // merdivenin ağzına yürür, oyuncu aynı şeritteyse inişi görünür
          await a.goTo(p.x, room('koridor').stairs.entry[1], Math.sign(p.x - a.x) || 1);
          if (a.strip === S9.World.strip) await stairWalk(a, true);
          a.speed = base; return;
        }
        await a.goTo(p.x, p.y, Math.sign(V.player.x - p.x) || -1); a.speed = base;
        return;
      }
      case 'engage': a.engage(); a.restAnim = a.restAnim === 'point' ? 'idle' : a.restAnim; return;
      case 'release': a.release(); if (a.restAnim === 'point') a.restAnim = 'idle'; return;
      case 'pose':
        if (a === V.player) { a.poseT = 0.6; return; }
        a.engage(); a.restAnim = d.pose; if (a !== V.player) a.face = V.player.x > a.x ? 1 : -1; return;
      case 'speaking': if (a) a.speaking = d.on; return;
      case 'hide': {
        // oyuncunun gözü önündeki NPC kaybolmaz: en yakın kapıdan çıkıp gider (merdivende batmış, karanlıkta veya sahne dışındaysa anında)
        const here = a !== V.player && a.visible && a.strip === S9.World.strip && !V.dark && !(a.sink > 0);
        const dr = here ? V.nearestDoor(S9.World.roomAt(a.x, a.strip).id, a.x) : null;
        if (!dr || Math.abs(dr.pos.x - a.x) < 24) { a._hideTok = (a._hideTok || 0) + 1; a.visible = false; a.resetView(); return; }
        const tok = a._hideTok = (a._hideTok || 0) + 1;
        a.talking = false;
        if (dr.door) V.animDoor(dr.door, 1, 600);
        a.goTo(dr.pos.x, dr.pos.y - 3, Math.sign(dr.pos.x - a.x) || -1).then(() => {
          if (dr.door) V.animDoor(dr.door, 0, 600);
          if (a._hideTok === tok) { a.visible = false; a.resetView(); }
        });
        return;
      }
      case 'timeskip': return V.timeskip(d);
      case 'placePlayer': {
        S9.World.goRoom(d.room);
        const pl = V.player;
        pl.strip = S9.World.strip; pl.x = room(d.room).x0 + d.x; pl.y = 224;
        // masada çalışan biriyle aynı noktaya konmasın (S2: telsiz masasındaki Burak)
        if (V.npcs.some(n => n.visible && n.strip === pl.strip && Math.abs(n.x - pl.x) < 26 && Math.abs(n.y - pl.y) < 30)) pl.x -= 30; pl.target = null; pl.resetView();
        return;
      }
      case 'travel': return V.travel(d.to);
      case 'doorLocked': V.lockFlash = { door: d.door, at: performance.now() }; S9.audio.locked && S9.audio.locked(); return;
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
    V.dark = true;   // karartmada yerleştirme/gizleme anidir (oyuncu görmez)
    await sleep(quick ? 400 : 1000);
    V.moodOverride = d.mood;
    // karanlıkta yer değiştirme: oyuncu ve NPC'ler yeni yerlerine konur
    if (d.place) V.direct({ type: 'placePlayer', room: d.place.room, x: d.place.x });
    if (d.npcs) for (const n of d.npcs) V.direct(Object.assign({ type: 'place' }, n));
    await sleep(quick ? 500 : 1200);
    el.style.transitionDuration = quick ? '.4s' : '.3s';
    el.classList.remove('on');
    await sleep(quick ? 400 : 300);
    el.classList.add('hidden');
    V.moodOverride = null; V.dark = false;
  };
  const ease = (k) => k * k * (3 - 2 * k);
  // kapı kanadını ms içinde to açıklığına getirir (açılırken kapı sesi, kapanınca tok ses)
  V.animDoor = function (door, to, ms) {
    const from = V.doorOpen[door] || 0, t0 = performance.now();
    if (from === to) return Promise.resolve();
    if (to > from && S9.audio.door) S9.audio.door();
    return new Promise(res => {
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        V.doorOpen[door] = from + (to - from) * ease(k);
        if (k < 1) requestAnimationFrame(step);
        else { if (to === 0 && S9.audio.thunk) S9.audio.thunk(); res(); }
      };
      requestAnimationFrame(step);
    });
  };
  // çapa adı → kanadı çizilen kapı (yalnız bunların kanadı var)
  const doorOf = (anchor) => ({ 'hucre.doorL': 'hucre.L', 'koridor.doorR': 'koridor.R' })[anchor] || null;
  // perde: op saydamlığına ms içinde
  const curtain = async (op, ms) => {
    const el = document.getElementById('curtain');
    el.classList.remove('hidden'); el.style.transition = 'opacity ' + ms + 'ms ease'; void el.offsetWidth; el.style.opacity = op;
    await sleep(ms);
    if (op === 0) el.classList.add('hidden');
  };
  const roomOfStrip = (strip) => S9.World.list[strip][0].id;

  // odanın, x'e en yakın kapı çapası (merdiven hariç: oraya yürünmez, batılır)
  V.nearestDoor = function (roomId, x) {
    const G = LAY().graph[roomId] || {}; let best = null;
    for (const n in G) {
      if (G[n] === 'koridor.stairs') continue;
      const pos = V.anchorPos(G[n]); if (!best || Math.abs(pos.x - x) < Math.abs(best.pos.x - x)) best = { pos, door: doorOf(G[n]) };
    }
    return best;
  };

  // oda grafiğinde (layout.js graph) en kısa yol: geçilecek odalar sırayla
  V.path = function (from, to) {
    const G = LAY().graph, prev = { [from]: null }, q = [from];
    while (q.length) {
      const r = q.shift(); if (r === to) break;
      for (const n in G[r]) if (!(n in prev)) { prev[n] = r; q.push(n); }
    }
    const out = [];
    for (let r = to; r && r !== from; r = prev[r]) out.unshift(r);
    return out;
  };
  // NPC'yi başka şeride geçirir: oyuncunun gördüğü kapılarda yürür, kapıyı açıp kapar
  V.crossStrip = async function (a, strip) {
    const G = LAY().graph;
    let cur = roomOfStrip(a.strip);
    for (const next of V.path(cur, roomOfStrip(strip))) {
      const outA = G[cur][next], inA = G[next][cur], pOut = V.anchorPos(outA), pIn = V.anchorPos(inA), dOut = doorOf(outA), dIn = doorOf(inA);
      if (a.visible && a.strip === S9.World.strip) {
        if (outA === 'koridor.stairs') {
          // merdivenden inen: ağzına yürür, sırtı dönük basamaklara batar (oyuncuyla aynı iniş), sonra hücre kapısından girer
          await a.goTo(pOut.x, room('koridor').stairs.entry[1], Math.sign(pOut.x - a.x) || 1);
          await stairWalk(a, true);
        } else {
          if (dOut) V.animDoor(dOut, 1, 600);
          await a.goTo(pOut.x, pOut.y - 3, Math.sign(pOut.x - a.x) || -1);
          if (dOut) V.animDoor(dOut, 0, 600);
        }
      }
      a.strip = room(next).strip; a.visible = true;
      if (inA === 'koridor.stairs' && a.strip === S9.World.strip) {
        // merdivenden çıkan: basamaklardan önden görünerek yükselir (oyuncunun çıkışıyla aynı betik), ışınlanma yok
        await stairWalk(a, false);
      } else {
        a.x = pIn.x; a.y = pIn.y - 3; a.resetView();
        if (dIn && a.strip === S9.World.strip) { await V.animDoor(dIn, 1, 600); setTimeout(() => V.animDoor(dIn, 0, 600), 1100); }
      }
      cur = next;
    }
  };

  // Merdiven (koridor): basamaklara önden bakılır; inen karakter sırtı dönük aşağı batar,
  // çıkan önden görünerek yükselir. sink kadar aşağı kayar, clipY (merdiven ağzı) altı kesilir.
  const stairTop = (a) => {
    const S = room('koridor').stairs;
    a.view = 'front'; a.face = 1; a.clipY = S.lip; a.fade = 0; a.sink = 58; a.zoom = 0.84; a.y = S.rim - 3; a.x = room('koridor').x0 + S.entry[0];
  };
  // basamak basamak ilerleme: 7 basamak, her birinde yumuşak adım (kayma yerine adım adım iniş)
  const basamak = (k) => { const u = Math.max(0, Math.min(1, k)) * 7, i = Math.floor(u); return Math.min(1, (i + ease(u - i)) / 7); };
  const stairWalk = async (a, down) => {
    const S = room('koridor').stairs, x = room('koridor').x0 + S.entry[0];
    a.clipY = S.lip;
    if (down) {
      a.view = 'back'; a.face = 1;   // arka/ön kareler karakterin 360° dönüş sayfasından (donus_ekle.py): ana şeritle aynı çizim hattı
      await a.script(3600, (k) => {
        const k1 = Math.min(1, k / 0.2), k2 = Math.max(0, (k - 0.2) / 0.8);
        a.anim = 'walk'; a.x = x;
        a.y = S.entry[1] - (S.entry[1] - S.rim) * k1 - 3 * ease(k2);
        const e2 = basamak(k2); a.sink = k2 > 0 ? 58 * e2 : 0; a.zoom = 1 - 0.16 * e2; a.fade = Math.max(0, (k2 - 0.1) / 0.9);
      });
      a.anim = 'idle';
    } else {
      stairTop(a);
      await a.script(2600, (k) => {
        const k1 = Math.min(1, k / 0.7), k2 = Math.max(0, (k - 0.7) / 0.3);
        a.anim = 'idle'; a.climb = k * 10;   // 7 basamak / 0,7 = 10: bacak kalkışı her basamakla aynı anda; çıkış yürüyüşünde de sürer
        const e1 = basamak(k1); a.sink = 58 * (1 - e1); a.zoom = 0.84 + 0.16 * e1; a.fade = Math.max(0, 1 - k1 / 0.75);
        a.y = S.rim - 3 + 3 * ease(k1) + (S.entry[1] - S.rim + 3) * k2;
      });
      a.climb = null; a.resetView(); a.anim = 'idle';
    }
    a.fade = 0;
  };
  V.stairWalk = stairWalk;

  // Oyuncunun oda değiştirmesi: kapıya yürü, kapıyı aç, perde kapanır, öbür odada perde açılır.
  // Merdivende kapı yok: iniş ve çıkış betiği oynar.
  V.travel = async function (to) {
    const W = S9.World, pl = V.player, G = LAY().graph, from = roomOfStrip(W.strip);
    const outA = G[from][to], inA = G[to][from], pOut = V.anchorPos(outA), pIn = V.anchorPos(inA), dOut = doorOf(outA), dIn = doorOf(inA);
    const sp = V.settings.reduced ? 0.5 : 1;
    if (outA === 'koridor.stairs') {
      const S = room('koridor').stairs;
      await pl.walkTo(pOut.x, S.entry[1], Math.sign(pOut.x - pl.x) || 1);
      await stairWalk(pl, true);
      await curtain(1, 380 * sp);
    } else {
      await pl.walkTo(pOut.x, outA === 'vardiya.doorL' ? 222 : 216, Math.sign(pOut.x - pl.x) || 1);
      if (dOut) await V.animDoor(dOut, 1, 700 * sp);
      if (outA === 'vardiya.doorL') await pl.walkTo(pOut.x - 30, 222, -1); else await pl.walkTo(pOut.x, pOut.y - 4, pl.face);
      await curtain(1, 420 * sp);
      if (dOut) V.doorOpen[dOut] = 0;
    }
    pl.resetView(); W.goRoom(to); pl.strip = W.strip;
    if (inA === 'koridor.stairs') {
      stairTop(pl);
      await curtain(0, 380 * sp);
      await stairWalk(pl, false);
      await pl.walkTo(pl.x - 14, 222, -1);
    } else {
      pl.x = pIn.x + (inA === 'vardiya.doorL' ? -24 : 0); pl.y = pIn.y - 4;
      if (dIn) V.doorOpen[dIn] = 1;
      await curtain(0, 420 * sp);
      const dir = pIn.x - room(to).x0 < 256 ? 1 : -1;   // kapı odanın solundaysa içeri sağa yürünür
      await pl.walkTo(pIn.x + 28 * dir, 224, dir);
      if (dIn) await V.animDoor(dIn, 0, 700 * sp);
    }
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
      if (sp[id].face) n.face = sp[id].face;
      if (id === 'selin') { n.face = sp[id].face || -1; n.restAnim = 'hold'; }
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
    V.running = true; V.started = false;
    requestAnimationFrame(V.loop);
    document.getElementById('btn-start').onclick = () => V.start();
    // yarım oturum varsa kaldığı yerden sürer (view/2d/devam.js); yoksa başlık ekranı
    const acilis = S9.MotorTest ? 'motor' : S9.Devam ? await S9.Devam.acilis() : 'yeni';   // ?kurgu=motor_test: başlık ve kayıt yok
    if (acilis === 'motor') S9.MotorTest.kur(V);
    if (acilis === 'yeni') {
      ld.classList.add('hidden');
      S9.Screens.intro();
      if (V.kayitYok) document.querySelector('#title .t-keys').insertAdjacentHTML('afterend', '<p class="t-keys">Bu tarayıcıda kayıt kapalı: sayfayı yenilersen oyun baştan başlar.</p>');
      document.getElementById('title').classList.remove('hidden');
    }
    V.hazir = true;   // açılış bitti (testler bunu bekler: başlık ekranı ya da devam kararı verildi)
    if (V.dev && document.getElementById('dev')) document.getElementById('dev').classList.remove('hidden');
  };

  V.start = async function () {
    const onay = document.getElementById('opt-onay'); if (onay && !onay.checked) return;   // consent required (start screen)
    if (V.basliyor) return; V.basliyor = true;
    V.settings.reduced = document.getElementById('opt-reduced').checked;
    V.settings.tts = document.getElementById('opt-tts').checked;
    V.settings.sound = document.getElementById('opt-sound').checked;
    S9.audio.init(); S9.audio.on = V.settings.sound; S9.audio.tts = V.settings.tts;
    document.getElementById('title').classList.add('hidden');
    // opening cinematic (view only, before the session starts: not logged, not timed). ?sinematik=0 turns it off.
    if (S9.Sinematik && !/[?&]sinematik=0/.test(location.search)) await S9.Sinematik.oynat(V.settings);
    V.started = true;
    if (S9.Menu) S9.Menu.goster();
    if (S9.Devam) S9.Devam.basla({ client: 'web-2d' }); else D.start({ client: 'web-2d' }); // erişilebilirlik ayarları günlüğe yazılmaz
  };

  // Durum değişikliklerine görüntü tepkisi (ses, efekt). Mantığa geri yazmaz.
  V.onState = function (path, s) {
    if (S9.Devam && S9.Devam.yukleniyor) return;   // yeniden oynatma sürerken ekran çizilmez; bitince durumdan kurulur
    S9.UI.onState(path, s);
  };

  V.locked = () => !V.started || V.sliceCard || State.s.ui.locked || !!State.s.ui.dialog || !!State.s.ui.choice || !!State.s.ui.panel;

  // ---------------------------------------------------------------- döngü
  // Zaman adaleti (docs/OLCUM_ADALETI_ZAMAN.md): baskı sayaçları gerçek saatle akar, bu yüzden yürüme ve
  // canlandırma da gerçek saatle akmalı. Yavaş karede dt kırpılmaz, ADIM'lık alt adımlara bölünür
  // (yürüme adımı eskisi kadar küçük kalır). Bir karede en çok ALT_SINIR alt adım: daha uzun kare
  // (≈2,5 FPS altı) yine yavaşlar, o zaman kaybı sahnenin kare istatistiğine ve bir kez substep_cap olayına yazılır.
  const ADIM = 0.05, ALT_SINIR = 8;
  V.loop = function (now) {
    const ham = now - (V.last || now); V.last = now;
    const t0 = V.dev ? performance.now() : 0;
    let kayip = 0;
    const is0 = performance.now();
    if (V.running) {
      const top = ham / 1000, n = Math.min(ALT_SINIR, Math.max(1, Math.ceil(top / ADIM - 1e-9)));
      const dt = Math.min(top / n, ADIM);
      kayip = top - n * dt; if (kayip < 1e-4) kayip = 0;   // kayan nokta artığı kayıp sayılmaz
      for (let i = 0; i < n; i++) V.update(dt);
      V.lastDt = n * dt;   // render'daki yumuşak geçişler karenin toplam süresini kullanır
      V.render();
      if (V.started) kareKaydet(ham, kayip, performance.now() - is0);
    }
    // F9 kare süresi göstergesi (yalnız panel açıkken ölçülür)
    if (V.dev && V.running && V.devKare) V.devKare(ham, performance.now() - t0);
    requestAnimationFrame(V.loop);
  };

  // ---------------------------------------------------------------- cihaz ölçümü (günlüğe; puanlamaya girmez)
  // Sahne başına kare istatistiği: İK süre değerlerini cihaz yavaşlığını bilerek okusun.
  // Kişisel bilgi ve erişilebilirlik ayarı içermez. Sekme gizlenince sayaçlar durmaz, yalnız günlüğe yazılır.
  // aralık: rAF arası (ekran yenilemesine, 16,7 ms'nin katlarına yuvarlanır); is: karenin kendi işi (update+render, yuvarlanmaz)
  const kareIst = { sahne: null, aralik: [], is: [], kayipMs: 0, sinirKare: 0, sinirYazildi: false };
  const yuzdelik = (a, p) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  function kareOzet() {
    const K = kareIst, a = K.aralik;
    if (!K.sahne || !a.length) return;
    S9.EventLog.recordExternal(K.sahne, 'frame_stats', {
      sahne: K.sahne, kare: a.length,   // olayın sceneId'si yeni sahne olabilir (bir kare sonra yazılır); ölçülen sahne bu
      p50: +yuzdelik(a, 0.5).toFixed(1), p95: +yuzdelik(a, 0.95).toFixed(1), enUzun: +Math.max.apply(null, a).toFixed(0),
      isP50: +yuzdelik(K.is, 0.5).toFixed(1), isP95: +yuzdelik(K.is, 0.95).toFixed(1),
      yavasOran: +(a.filter(v => v > ADIM * 1000).length / a.length).toFixed(3),   // alt adıma bölünen kareler (eskiden kırpılırdı)
      sinirKare: K.sinirKare, kayipMs: Math.round(K.kayipMs),                     // alt adım sınırını aşan kareler, yavaşlayan oyun süresi
    });
    K.aralik = []; K.is = []; K.kayipMs = 0; K.sinirKare = 0; K.sinirYazildi = false;
  }
  function kareKaydet(ham, kayip, isMs) {
    const K = kareIst, s = State.s;
    if (s.sceneId !== K.sahne) { kareOzet(); K.sahne = s.sceneId; }
    if (s.ui.ended) { if (K.sahne) { kareOzet(); K.sahne = null; } return; }
    if (V.atla) { V.atla = false; return; }   // sekme dönüşünün ilk karesi: ölçülmez
    K.aralik.push(ham); K.is.push(isMs);
    if (kayip > 0) {
      K.kayipMs += kayip * 1000; K.sinirKare++;
      if (!K.sinirYazildi) { K.sinirYazildi = true; S9.EventLog.recordExternal(K.sahne, 'substep_cap', { kareMs: Math.round(ham), kayipMs: Math.round(kayip * 1000) }); }
    }
  }
  let gizlendi = null;
  document.addEventListener('visibilitychange', () => {
    if (!V.started || State.s.ui.ended) return;
    // tab_hidden sekme geri gelince yazılır (gerçek gizlenme anı = tab_visible zamanı − gizliMs). Böylece sayfa
    // yenilenince ya da kapanınca günlükte eşi olmayan bir tab_hidden kalmaz (sunucudaki "cihaz yavaştı" ayıklaması için).
    if (document.hidden) { gizlendi = performance.now(); }
    else {
      S9.EventLog.recordExternal(State.s.sceneId, 'tab_hidden', {});
      S9.EventLog.recordExternal(State.s.sceneId, 'tab_visible', { gizliMs: gizlendi == null ? null : Math.round(performance.now() - gizlendi) });
      gizlendi = null;
      V.last = null; V.atla = true;   // gizliyken geçen süre yürümeye eklenmesin, sınır aşımı sayılmasın
    }
  });

  V.viewState = function () {
    const s = State.s;
    return { clock: s.clock, reduced: V.settings.reduced };
  };

  V.update = function (dt) {
    const W = S9.World, pl = V.player, s = State.s;
    W.t += dt; V.lastDt = dt;
    pl.update(dt, V.locked()); pl.strip = W.strip;
    V.npcs.forEach(n => n.update(dt, pl));
    // oyuncu, yakındaki konuşana döner (sırtı dönük konuşma olmaz); yürürken ya da kilitliyken dokunulmaz
    if (!pl.target && !pl.auto && !pl.tw && !(pl.dir && (pl.dir.dx || pl.dir.dy))) {
      const k = V.npcs.find(n => n.visible && n.strip === pl.strip && (n.talking || n.speaking) && Math.abs(n.x - pl.x) < 120 && Math.abs(n.x - pl.x) > 3);
      if (k) pl.face = k.x > pl.x ? 1 : -1;
    }
    // üst üste binme: konuşan karakterler birbirinin ve oyuncunun gövdesine girmez (en az 24 birim aralık)
    {
      const kim = [pl].concat(V.npcs).filter(a => a.visible && a.strip === pl.strip && a.view !== 'back' && !a.sink);
      for (const a of V.npcs) {
        if (!a.visible || a.sink || !a.talking) continue;
        for (const b of kim) {
          if (b === a || Math.abs(b.y - a.y) > 12) continue;
          const dx = a.x - b.x;
          if (Math.abs(dx) < 24) a.x += (dx === 0 ? (a.id < b.id ? -1 : 1) : Math.sign(dx)) * Math.min(24 - Math.abs(dx), 40 * dt);
        }
      }
    }
    V.vs = V.viewState();
    const ms = V.moodOverride ? Object.assign({}, s, { world: Object.assign({}, s.world, { mood: V.moodOverride }) }) : s;
    S9.Mood.update(dt, ms, V.settings.reduced);
    if (S9.Canli) S9.Canli.update(dt, [pl].concat(V.npcs), W);   // karakter canlılığı (yalnız görüntü)
    W.updateDoors(dt, pl, V.vs);
    W.updateCamera(dt, pl.x);
    if (!V.started) return;
    if (S9.Devam) S9.Devam.konumYaz();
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
        // kapılar (oda geçişi) diğer nesnelerle aynı yerde yarışırsa geri planda kalır: E bir tableti/konsolu açmak isterken odadan çıkarmasın
        const sc = d + (window.S9DATA.objects[id] && window.S9DATA.objects[id].action === 'travel' ? 12 : 0);
        if (d < p.range && sc < best) { best = sc; V.focus = Object.assign({ id }, p); }
      }
    }
    // cihaz paneli, kullanılan cihazın yanında açılır (RAPOR madde 5): odak son bakılan nesneden, yatay konum cihazın ekran konumundan;
    // panel ekranın içinde kalır. Panel yoksa odak güncel tutulur.
    {
      const pe = document.getElementById('panel');
      if (!s.ui.panel) { V.sonOdak = V.focus ? V.focus.id : V.sonOdak; if (pe && pe.style.left) pe.style.left = ''; }
      else if (pe && V.sonOdak && !pe.classList.contains('hidden') && (pe.classList.contains('dev') || pe.classList.contains('crt'))) {
        const op = V.objectPos(V.sonOdak);
        if (op && !op.npc && op.floor === W.strip) {
          const cx = (op.x - W.camX) / S9.W, half = pe.offsetWidth / (pe.offsetParent ? pe.offsetParent.clientWidth : 1536) / 2;
          const kenar = half + 0.02, yeni = Math.max(kenar, Math.min(1 - kenar, cx));
          const v = (yeni * 100).toFixed(1) + '%'; if (pe.style.left !== v) pe.style.left = v;
        }
      }
    }
    // panel ekrana sığar: dikey konum ekran içinde tutulur, hâlâ taşıyorsa ölçeklenir (kaydırma yok)
    {
      const pe = document.getElementById('panel');
      if (pe && s.ui.panel && !pe.classList.contains('hidden') && (pe.classList.contains('dev') || pe.classList.contains('crt'))) {
        const wr = pe.offsetParent, H = wr ? wr.clientHeight : 864, ph = pe.offsetHeight, m = H * 0.025;
        const k = Math.min(1, (H - 2 * m) / Math.max(1, ph)), h2 = ph * k / 2;
        const top = Math.max(h2 + m, Math.min(H - h2 - m, H * 0.63));
        const t = top.toFixed(0) + 'px', tr = 'translate(-50%, -50%)' + (k < 1 ? ' scale(' + k.toFixed(3) + ')' : '');
        if (pe.style.top !== t) pe.style.top = t; if (pe.style.transform !== tr) pe.style.transform = tr;
      } else if (pe && (pe.style.top || pe.style.transform)) { pe.style.top = ''; pe.style.transform = ''; }
    }
    // ses: oda ortamı, alarm nabzı, pompa/vana (yalnız durumu okur)
    const A = S9.audio;
    A.setRoom(R.id);
    A.setAlarm(!!s.flags.alarmActive);
    const sl = V.sesSon || (V.sesSon = { pump: s.world.pump, valve: s.world.valve });
    if (s.world.pump !== sl.pump) { if (s.world.pump === 'stopped') A.pump(true); else if (s.world.pump === 'running') A.pump(false); sl.pump = s.world.pump; }
    if (s.world.valve !== sl.valve) { if (s.world.valve === 'half' || s.world.valve === 'open') A.valve(s.world.valve); sl.valve = s.world.valve; }
    if (V.dev && V.renderDev && (W.t % 0.5 < dt)) V.renderDev();
  };

  V.render = function () {
    const g = V.ctx, W = S9.World, vs = V.vs || V.viewState();
    g.setTransform(S9.RES, 0, 0, S9.RES, 0, 0); g.imageSmoothingEnabled = false;
    g.fillStyle = '#05070b'; g.fillRect(0, 0, S9.W, S9.H);
    W.drawRoomsBack(g, vs);
    W.drawLighting(g, vs, 'bg');
    const camX = Math.round(W.camX);
    if (S9.Canli) S9.Canli.zemin(g, camX, W.strip);   // ayak izleri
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
    // odanın önde çizilen parçaları (over) overY'den önde duran karakterlerin arkasında kalır
    const overY = W.overY();
    W.drawFrontLit(g, vs, (f) => {
      let done = overY == null;
      for (const e of actors) { if (!done && e.y >= overY) { W.drawRoomsOver(f); done = true; } e.draw(f, camX); }
      if (!done) W.drawRoomsOver(f);
      W.drawForeground(f, camX, actors);
      if (S9.Canli) S9.Canli.parcacik(f, camX);   // adım zerreleri, nefes buharı (oda ışığıyla çarpılır)
    });
    // ışık durumu: renk notu (çarpım) + duruma özgü eklemeli ışıklar (şafak, kırmızı nabız, ekranlar)
    W.lightRooms(vs, (R, cx, dyn, x0, x1) => { S9.Mood.grade(g, R, cx, x0, x1); S9.Mood.add(g, R, cx, x0, x1); });
    if (S9.Canli) S9.Canli.ayrim(g, W.frontLit.c, actors, camX);   // alarmda karakterler kırmızı karanlıkta duvardan ayrılsın
    g.save();
    if (fog.length) { g.beginPath(); let a = 0, b = S9.W; for (const r of fog) { if (r.x0 <= 0) a = Math.max(a, r.x1); else b = Math.min(b, r.x0); } g.rect(a, 0, b - a, S9.H); g.clip(); }
    W.drawLighting(g, vs, 'glow');
    g.restore();
    S9.Life.rims(g, W, actors, camX);
    if (S9.MotorTest) S9.MotorTest.ciz(g, camX, actors);
    if (V.focus && (V.player.sink || V.player.view === 'back')) V.focus = null;   // merdiven inerken etiket ve elmas karakterin üstünü kapatmasın
    if (V.focus) drawMarker(g, Math.round(V.focus.x - camX), V.focus.my, W.t);
    etiket(V.focus, camX);
    S9.Mood.finish(g);   // birleştirici renk notu + yumuşak kenar kararması (Faz 3)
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

  // nesne adı: baklavanın üstünde, yazı tipi arayüzle aynı (3×5 piksel yazı okunaksızdı)
  let etiketEl = null, etiketMetin = '';
  function etiket(f, camX) {
    if (!etiketEl) { etiketEl = document.createElement('div'); etiketEl.id = 'etiket'; document.getElementById('wrap').appendChild(etiketEl); }
    const ad = f && (LAY().names[f.id] || (/^gauge_[SG](\d+)$/.exec(f.id) ? 'Sayaç ' + RegExp.$1 : ''));
    if (!ad || (V.settings && V.settings.hideLabels)) { etiketEl.style.display = 'none'; return; }
    if (ad !== etiketMetin) { etiketEl.textContent = ad; etiketMetin = ad; }
    etiketEl.style.display = 'block';
    etiketEl.style.left = ((f.x - camX) / S9.W * 100) + '%'; etiketEl.style.top = ((f.my - 17) / S9.H * 100) + '%';
  }

  function drawMarker(g, x, y, t) {
    // baklava: yarı saydam koyu kenar, altın gövde, alt yarısı gölgeli, sol üstte parıltı
    const bob = V.settings.reduced ? 0 : Math.round(Math.sin(t * 3));
    y += bob;
    const diamond = (r, col) => {
      g.fillStyle = col;
      for (let i = -r; i <= r; i++) { const w = r - Math.abs(i); g.fillRect(x - w, y + i, w * 2 + 1, 1); }
    };
    diamond(5, 'rgba(11,15,22,0.42)'); diamond(4, '#ffd884');
    g.fillStyle = '#e3a64c';
    for (let i = 1; i <= 4; i++) { const w = 4 - i; g.fillRect(x - w, y + i, w * 2 + 1, 1); }
    g.fillStyle = '#fff3cf'; g.fillRect(x - 1, y - 2, 1, 1); g.fillRect(x, y - 3, 1, 1);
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

  // geliştirici paneli (F9, ?dev=1): view/2d/gelistirici.js (site paketine girmez; yoksa panel yok)
  V.KARE_SINIR = { ADIM, ALT_SINIR };
  S9.View = V;
  window.addEventListener('load', () => V.boot());
})(window.S9);

