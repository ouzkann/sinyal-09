// Kayıt/devam, görüntü tarafı (docs/TASARIM_KAYIT_DEVAM.md). Mantık core/kayit.js'te; burası yalnız:
//   - açılışta yarım oturum varsa görüntüsüz yeniden oynatmayı başlatır, sonra sahneyi durumdan kurar
//   - oyuncunun konumunu (oda, x, y) ve erişilebilirlik ayarlarını ayrı anahtarlarda tutar (günlüğe yazılmaz)
//   - iki sekme kilidi, sayfadan çıkış uyarısı, "teknik sorun" ve "başka sekmede açık" ekranları
(function (S9) {
  'use strict';
  const V = S9.View, State = S9.State, K = S9.Kayit;
  const KONUM = 'sinyal09.konum', AYAR = 'sinyal09.ayar';
  const LAY = () => S9.LAYOUT;

  const depo = (() => {
    try { const s = window.localStorage, k = 'sinyal09.deneme'; s.setItem(k, '1'); s.removeItem(k); return s; } catch (e) { return null; }
  })();
  const oku = (k) => { try { return JSON.parse(depo.getItem(k)); } catch (e) { return null; } };
  const yaz = (k, v) => { try { depo.setItem(k, JSON.stringify(v)); } catch (e) { /* dolu: konum kaybolur, oyun sürer */ } };

  const Dv = { depo, sahip: false, _konumT: 0 };

  // ---------------------------------------------------------------- iki sekme kilidi
  // Açık sekme "bende" der; yeni sekme cevap alırsa oyunu başlatmaz. Aynı anda açılan iki sekme yakalanmaz.
  Dv.kilit = function () {
    return new Promise((res) => {
      if (typeof BroadcastChannel === 'undefined') { Dv.sahip = true; return res(true); }
      const ch = new BroadcastChannel('sinyal09');
      let baska = false;
      ch.onmessage = (e) => { if (e.data === 'kim' && Dv.sahip) ch.postMessage('bende'); else if (e.data === 'bende') baska = true; };
      ch.postMessage('kim');
      setTimeout(() => { Dv.sahip = !baska; res(!baska); }, 250);
    });
  };

  const ekran = (html) => {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('title').classList.add('hidden');
    const e = document.getElementById('endcard');
    e.querySelector('.t-card').innerHTML = html;
    e.classList.remove('hidden');
  };
  Dv.ekranBasarisiz = () => ekran('<h2>Teknik bir sorun oluştu</h2><p>Oturum kaldığı yerden sürdürülemedi. Durum kaydedildi; bu konuda İK ile iletişime geçebilirsin.</p><p class="muted">Pencereyi kapatabilirsin.</p>');
  Dv.ekranBaskaSekme = () => ekran('<h2>Oturum başka bir sekmede açık</h2><p>Oyuna açık olan sekmeden devam edebilirsin. Bu sekmeyi kapat.</p>');

  // ---------------------------------------------------------------- konum (görüntünün kendi kaydı)
  Dv.konumYaz = function (zorla) {
    if (!depo || !V.started || Dv.yukleniyor) return;
    const t = performance.now(); if (!zorla && t - Dv._konumT < 500) return;
    Dv._konumT = t;
    const pl = V.player, R = S9.World.roomAt(pl.x, pl.strip);
    yaz(KONUM, { oda: R.id, x: Math.round(pl.x), y: Math.round(pl.y), yuz: pl.face });
  };
  Dv.ayarYaz = () => { if (depo) yaz(AYAR, V.settings); };

  // ---------------------------------------------------------------- yönergeleri anında uygula
  // Oynatmada görüntüye gitmeyen yönergeler sırayla, yürümeden uygulanır: karakterler son yerlerinde, rutinlerinde.
  // Oyuncunun konumu kendi kaydından gelir; kayıt varsa oyuncuyu taşıyan yönergeler atlanır.
  function anlik(d, konumVar) {
    const a = d.actor ? V.actor(d.actor) : null;
    if (d.actor && !a) return;
    switch (d.type) {
      case 'routine': case 'place': case 'engage': case 'release': case 'pose': case 'hide':
        if (a === V.player) return;
        V.direct(d); return;
      case 'goto': {
        if (a === V.player) { if (!konumVar) { const p = V.resolve(d.target); a.x = p.x; a.y = p.y; } return; }
        const p = V.resolve(d.target); if (!p) return;
        if (p.floor) a.strip = p.floor;
        a.x = p.x; a.y = p.y; a.target = null; a.resetView();
        return;
      }
      case 'speaking': if (a) a.speaking = false; return;
      case 'timeskip':
        if (d.place && !konumVar) V.direct({ type: 'placePlayer', room: d.place.room, x: d.place.x });
        if (d.npcs) for (const n of d.npcs) V.direct(Object.assign({ type: 'place' }, n));
        return;
      case 'placePlayer': if (!konumVar) V.direct(d); return;
      case 'travel': if (!konumVar) { S9.World.goRoom(d.to); V.player.strip = S9.World.strip; } return;
      // doorLocked, intro, exit: anlık etkisi yok
    }
  }

  function sahneyiKur() {
    const k = oku(KONUM), konumVar = !!(k && S9.World.rooms[k.oda]);
    if (konumVar) {
      S9.World.goRoom(k.oda);
      const pl = V.player;
      pl.strip = S9.World.strip; pl.x = k.x; pl.y = k.y; pl.face = k.yuz || 1; pl.target = null; pl.resetView();
    }
    for (const d of K.yonergeler) anlik(d, konumVar);
    S9.World.updateCamera && S9.World.updateCamera(10, V.player.x);
    // açık diyalog / seçim / panel / görev yeniden çizilir (seçim aynı sırayla: order veride sabit)
    for (const p of ['ui.objective', 'ui.panel', 'ui.dialog', 'ui.choice', 'ui.ended']) S9.UI.onState(p, State.s);
  }

  // ---------------------------------------------------------------- açılış
  // Döner: 'yeni' (başlık ekranı gösterilsin), 'devam' (oyun sürüyor), 'dur' (ekran gösterildi, oyun yok)
  Dv.acilis = async function () {
    if (!depo) { V.kayitYok = true; return 'yeni'; }
    if (!(await Dv.kilit())) { Dv.ekranBaskaSekme(); return 'dur'; }
    K.baglaDepo(depo);
    const k = K.oku();
    if (!k) return 'yeni';
    if (k.bas && k.bas.basarisiz) { Dv.ekranBasarisiz(); return 'dur'; }
    document.getElementById('title').classList.add('hidden');
    const ld = document.getElementById('loading');
    ld.textContent = 'Kaldığın yerden sürüyor…'; ld.classList.remove('hidden');
    Dv.yukleniyor = true;
    const r = await K.devam(k);
    if (!r.ok) { K.basarisiz(k, r.neden); Dv.yukleniyor = false; Dv.ekranBasarisiz(); return 'dur'; }
    const ayar = oku(AYAR); if (ayar) Object.assign(V.settings, ayar);
    S9.audio.on = V.settings.sound; S9.audio.tts = V.settings.tts;
    // ses tarayıcıda ancak bir kullanıcı hareketinden sonra açılır
    const sesAc = () => { S9.audio.init(); S9.audio.on = V.settings.sound; S9.audio.tts = V.settings.tts; };
    window.addEventListener('pointerdown', sesAc, { once: true }); window.addEventListener('keydown', sesAc, { once: true });
    V.started = true;
    if (S9.Menu) S9.Menu.goster();
    sahneyiKur();
    Dv.yukleniyor = false;
    ld.classList.add('hidden');
    if (!r.bitti) K.canli();
    return 'devam';
  };

  // Yeni oturum (başlık ekranındaki Başla)
  Dv.basla = function (meta) {
    Dv.ayarYaz();
    if (!depo) {
      S9.Director.start(meta);
      S9.EventLog.recordExternal('KAYIT', 'kayit_yok', {});   // yenileme korumasız
      return;
    }
    K.baslat(meta);
    Dv.konumYaz(true);
    if (S9.Menu) S9.Menu.yenidenBaslamaYaz();
  };

  window.addEventListener('pagehide', () => { if (Dv.sifirlaniyor) return; if (K.kip === 'kaydet') K.nabiz(); Dv.konumYaz(true); });   // sifirlaniyor: Esc menu 'Baştan başla'
  window.addEventListener('beforeunload', (e) => {
    if (V.started && !State.s.ui.ended && !Dv.yukleniyor && !Dv.sifirlaniyor) { e.preventDefault(); e.returnValue = ''; }
  });

  S9.Devam = Dv;
})(window.S9);
