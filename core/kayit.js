// Kayıt / devam: sayfa yenilenince aday aynı yerden sürer (docs/TASARIM_KAYIT_DEVAM.md).
// Yöntem: günce (journal). Mantığın dışarıdan aldığı her şey sırasıyla saklanır; yenilemede mantık görüntüsüz,
// sahte saatle aynı sırayla yeniden oynatılır. Süreye değil sıraya dayanır: yavaş/hızlı cihaz farkı yok.
//   c  komut (Cmd.dispatch; yürüme komutları hariç)       w  Core.wait çözülmesi (çağrı sırası n)
//   z  Timers tetiklenmesi (kimlik)                         s  Stage.direct çözülmesi (çağrı sırası n)
//   l  mantık dışı olay (görüntü: frame_stats…, sayfa_yenilendi)   b  oturum başlangıcı (meta)
// Her kayıt o anki mantık saatini (t) taşır. DOM, canvas ya da görüntü koduna bağlı değildir; Node'da da çalışır.
(function (root) {
  'use strict';
  const S9 = root.S9;
  const { Core, Timers, Cmd, Stage, EventLog: Log } = S9;
  const ANAHTAR = { bas: 'sinyal09.kayit', gunce: 'sinyal09.gunce', olaylar: 'sinyal09.olaylar' };
  const HAREKET = { moveTo: 1, moveDir: 1, stop: 1 };

  // makro görev: tarayıcıda MessageChannel (setTimeout'un 4 ms kıskacı yok), Node'da setImmediate
  const makro = typeof setImmediate === 'function' ? (f) => setImmediate(f) : (() => {
    const mc = new MessageChannel(), q = [];
    mc.port1.onmessage = () => q.shift()();
    return (f) => { q.push(f); mc.port2.postMessage(0); };
  })();

  // karşılaştırmada kullanılan alanlar (ts ve t gerçek saat: hariç)
  const imza = (e) => JSON.stringify([e.seq, e.eventId, e.sceneId, e.kind, e.data, e.gameClock]);

  const K = {
    kip: 'kapali',          // kapali | kaydet | oynat
    depo: null,             // localStorage benzeri: getItem / setItem / removeItem
    bas: null,              // başlık: { surum, oturum, meta, sonT, sonGercek, bitti }
    _str: { gunce: '', olaylar: '' },
    n: 0,                   // güncedeki kayıt sayısı
    wn: 0, sn: 0,           // Core.wait ve Stage.direct çağrı sayaçları
    bekW: new Map(), bekS: new Map(),
    bekTimerler: [],        // live setTimeout handles created by canli() for pending waits; cleared in durdur()
    firsat: {},             // opportunityVisible: kimlik başına bir kez
    yonergeler: [],         // oynatmada verilen tüm sahne yönergeleri (görüntü bunları anında uygulayıp sahneyi kurar)
    besle: false,           // oynatıcı komut veriyor (canlı girdi değil)
    yazilamadi: false,
    _nabiz: null,

    // ------------------------------------------------------------ saklama
    baglaDepo(d) { this.depo = d; return this; },
    oku() {
      const d = this.depo; if (!d) return null;
      try {
        const bas = d.getItem(ANAHTAR.bas); if (!bas) return null;
        const g = d.getItem(ANAHTAR.gunce) || '', o = d.getItem(ANAHTAR.olaylar) || '';
        return { bas: JSON.parse(bas), gunce: JSON.parse('[' + g + ']'), olaylar: JSON.parse('[' + o + ']'), _g: g, _o: o };
      } catch (e) { return { bozuk: String(e && e.message || e) }; }
    },
    sil() { const d = this.depo; if (d) for (const k in ANAHTAR) d.removeItem(ANAHTAR[k]); },
    _set(k, v) {
      if (!this.depo || this.yazilamadi) return;
      try { this.depo.setItem(k, v); } catch (e) {
        this.yazilamadi = true;   // dolu ya da kapalı: oyun sürer, yenileme korumasız
        Log.record('KAYIT', 'kayit_yazilamadi', { neden: String(e && e.name || e) });
      }
    },
    _ekle(k, nesne) { this._str[k] += (this._str[k] ? ',' : '') + JSON.stringify(nesne); this._set(ANAHTAR[k], this._str[k]); },
    _basYaz() { this._set(ANAHTAR.bas, JSON.stringify(this.bas)); },

    // ------------------------------------------------------------ saat
    // Kayıtta saat bir makro görev boyunca donar: aynı girdiden doğan hesaplar oynatmada birebir aynı çıkar.
    _damga() {
      if (Timers.manual) return Core.now();
      if (Core.an == null) { Core.an = Date.now() - Core.kayma; makro(() => { Core.an = null; }); }
      return Core.an;
    },
    nabiz() {
      if (this.kip !== 'kaydet' || !this.bas) return;
      this.bas.sonT = Timers.manual ? Timers.t : Date.now() - Core.kayma;
      this.bas.sonGercek = Date.now();
      this._basYaz();
    },
    _yaz(e) {
      e.t = this._damga();
      this.n++;
      this.bas.sonT = e.t; this.bas.sonGercek = Date.now();
      this._ekle('gunce', e);
      this._basYaz();
    },

    // ------------------------------------------------------------ kanca (core/runtime.js çağırır)
    kanca: {
      wait(ms, gercek) {
        const n = ++K.wn;
        if (K.kip === 'oynat') return new Promise((r) => K.bekW.set(n, { r, bitis: Core.now() + ms * Core.timeScale }));
        return gercek().then(() => { K._yaz({ k: 'w', n }); });
      },
      direct(d, cagir) {
        const n = ++K.sn;
        if (K.kip === 'oynat') { K.yonergeler.push(d); return new Promise((r) => K.bekS.set(n, { r, d })); }
        return Promise.resolve(cagir()).then(() => { K._yaz({ k: 's', n }); });
      },
      timer(id) { if (K.kip === 'kaydet') K._yaz({ k: 'z', id }); },
      cmd(c) {
        if (K.kip === 'oynat') return K.besle;            // oynatma sürerken canlı girdi düşer
        if (HAREKET[c.type]) return true;
        if (c.type === 'opportunityVisible') { if (K.firsat[c.id]) return true; K.firsat[c.id] = true; }
        K._yaz({ k: 'c', c: JSON.parse(JSON.stringify(c)) });
        return true;
      },
    },
    _dis(eventId, kind, data) {
      if (K.kip === 'oynat') return false;                 // oynatma sırasında görüntü olayları yazılmaz
      if (K.kip === 'kaydet') K._yaz({ k: 'l', a: [eventId, kind, data] });
      return true;
    },
    _sink: {
      write(ev) {
        if (K.kip !== 'kaydet') return;
        K._ekle('olaylar', ev);
        if (ev.kind === 'session_end') { K.bas.bitti = true; K._basYaz(); }
      },
    },

    _bagla(kip) {
      this.kip = kip;
      Core.kanca = this.kanca;
      Log.external = (a, b, c) => this._dis(a, b, c);
      if (!Log.sinks.includes(this._sink)) Log.addSink(this._sink);
    },
    _sifirla() {
      this.n = 0; this.wn = 0; this.sn = 0; this.bekW = new Map(); this.bekS = new Map(); this.bekTimerler.forEach(clearTimeout); this.bekTimerler = []; this.firsat = {}; this.yonergeler = [];
      this._str = { gunce: '', olaylar: '' }; this.yazilamadi = false;
    },
    _nabizKur() {
      if (Timers.manual || this._nabiz || typeof setInterval !== 'function') return;
      this._nabiz = setInterval(() => this.nabiz(), 1000);
    },

    // ------------------------------------------------------------ yeni oturum (Director.init yapılmış olmalı)
    baslat(meta) {
      this._sifirla();
      this.sil();
      this.bas = { surum: root.S9DATA && root.S9DATA.version, oturum: null, meta: meta || {}, sonT: 0, sonGercek: Date.now(), bitti: false };
      this._bagla('kaydet');
      this._yaz({ k: 'b', m: meta || {} });
      const p = S9.Director.start(meta);
      this.bas.oturum = Log.session; this._basYaz();
      this._nabizKur();
      return p;
    },

    // Drain until settled: run macro ticks until several consecutive ticks pass with no new journal activity
    // (no new log events, waits or directs registered). One tick is not enough when awaits are nested.
    async _sakin() {
      const imzaDurum = () => Log.events.length + ':' + this.bekW.size + ':' + this.bekS.size + ':' + Object.keys(Timers.list).length;
      let sakin = 0, onceki = imzaDurum();
      for (let i = 0; i < 50 && sakin < 2; i++) {
        await new Promise(makro);
        const simdi = imzaDurum();
        if (simdi === onceki) sakin++; else { sakin = 0; onceki = simdi; }
      }
    },

    // ------------------------------------------------------------ yeniden oynatma (görüntüsüz)
    // Döner: { ok: true } ya da { ok: false, neden }. ok ise sonra canli() çağrılır (görüntü yeniden kurulduktan sonra).
    async devam(kayit) {
      kayit = kayit || this.oku();
      if (!kayit) return { ok: false, neden: 'kayit_yok' };
      if (kayit.bozuk) return { ok: false, neden: 'bozuk: ' + kayit.bozuk };
      const surum = root.S9DATA && root.S9DATA.version;
      if (kayit.bas.surum !== surum) return { ok: false, neden: 'surum: ' + kayit.bas.surum + ' ≠ ' + surum };
      this._sifirla();
      this.bas = kayit.bas;
      const manualOnce = Timers.manual;
      Timers.manual = true; Timers.list = {};
      this._bagla('oynat');                     // önce bağla: depo hedefi asıl hedeflerin arasında kalsın
      const sinks = Log.sinks; Log.sinks = [];
      let neden = null;
      try {
        for (const e of kayit.gunce) {
          Timers.t = e.t;
          if (e.k === 'b') S9.Director.start(e.m);
          else if (e.k === 'c') { if (e.c.type === 'opportunityVisible') this.firsat[e.c.id] = true; this.besle = true; Cmd.dispatch(e.c); this.besle = false; }
          else if (e.k === 'l') Log.record(e.a[0], e.a[1], e.a[2]);
          else if (e.k === 'z') { if (!Timers.atesle(e.id)) { neden = 'sayac yok: ' + e.id; break; } }
          else if (e.k === 'w' || e.k === 's') {
            const M = e.k === 'w' ? this.bekW : this.bekS, B = M.get(e.n);
            if (!B) { neden = 'bekleme yok: ' + e.k + e.n; break; }
            M.delete(e.n); B.r();
          }
          this.n++;
          await this._sakin();
        }
      } catch (err) { neden = 'hata: ' + (err && err.message || err); }
      this.besle = false;
      Log.sinks = sinks;
      if (!neden) {
        const a = Log.events, b = kayit.olaylar;
        if (a.length !== b.length) neden = 'olay sayısı ' + a.length + ' ≠ ' + b.length;
        else for (let i = 0; i < a.length; i++) if (imza(a[i]) !== imza(b[i])) { neden = 'olay ' + (i + 1) + ' farklı: ' + b[i].kind + ' ' + b[i].eventId; break; }
      }
      if (neden) {
        this.kip = 'kapali'; Core.kanca = null; Log.external = null;
        Timers.manual = manualOnce;
        return { ok: false, neden };
      }
      // saklanan olaylar (özgün ts/t) geri konur; oturum aynı
      Log.events = kayit.olaylar;
      Log.session = kayit.bas.oturum;
      if (Log.session && Log.session.started) {
        const gecen = Math.max(0, Date.now() - Date.parse(Log.session.started));   // guard: clock skew must not yield a negative duration
        Log._t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - gecen;
      }
      this._str = { gunce: kayit._g != null ? kayit._g : kayit.gunce.map((x) => JSON.stringify(x)).join(','), olaylar: kayit._o != null ? kayit._o : kayit.olaylar.map((x) => JSON.stringify(x)).join(',') };
      this._manualOnce = manualOnce;
      return { ok: true, kayit: this.n, bitti: !!kayit.bas.bitti };
    },

    // ------------------------------------------------------------ canlıya geçiş
    // Sayaçlar yenileme boyunca durmuş sayılır: saat son nabızdan devam eder. Bekleyen sayaçlar, beklemeler ve
    // sahne yönergeleri kalan süreleriyle yeniden kurulur. Günlüğe (ve günceye) sayfa_yenilendi yazılır.
    canli() {
      const sonT = this.bas.sonT != null ? this.bas.sonT : Timers.t;
      const bosluk = this.bas.sonGercek ? Math.max(0, Date.now() - this.bas.sonGercek) : null;
      Timers.manual = this._manualOnce;
      if (Timers.manual) Timers.t = Math.max(Timers.t, sonT);
      else Core.kayma = Date.now() - sonT;
      this.kip = 'kaydet';
      const kalan = {};
      for (const id in Timers.list) kalan[id] = Math.round(Timers.list[id].at - sonT);
      const bekleyen = { bekleme: this.bekW.size, yonerge: this.bekS.size };
      Log.recordExternal('KAYIT', 'sayfa_yenilendi', { boslukMs: bosluk, kalanSayaclar: kalan, bekleyen, guncedekiKayit: this.n });
      if (!Timers.manual) Timers.canlandir();
      for (const [n, B] of this.bekW) this.bekTimerler.push(setTimeout(() => { this._yaz({ k: 'w', n }); B.r(); }, Math.max(0, B.bitis - sonT)));
      this.bekW = new Map();
      const p = Stage.presenter;
      for (const [n, B] of this.bekS) Promise.resolve(p && p.direct ? p.direct(B.d) : undefined).then(() => { this._yaz({ k: 's', n }); B.r(); });
      this.bekS = new Map();
      this.bas.sonT = sonT; this.bas.sonGercek = Date.now(); this._basYaz();
      this._nabizKur();
    },

    // geri yükleme başarısız: başlığa yazılır (sonraki açılışlarda da aynı ekran, aday baştan başlayamaz) ve
    // saklanan olaylara geri_yukleme_basarisiz eklenir (sunucu gelince İK'ya gider)
    basarisiz(kayit, neden) {
      this.kip = 'kapali'; Core.kanca = null; Log.external = null;
      if (!kayit || kayit.bozuk || !kayit.bas) { this._set(ANAHTAR.bas, JSON.stringify({ basarisiz: neden, zaman: Date.now() })); return; }
      this.bas = kayit.bas; this.bas.basarisiz = neden; this.bas.basarisizZaman = Date.now();
      this._str.olaylar = kayit._o || '';
      const son = kayit.olaylar[kayit.olaylar.length - 1];
      this._ekle('olaylar', { seq: (son ? son.seq : 0) + 1, ts: new Date().toISOString(), eventId: 'KAYIT', sceneId: son ? son.sceneId : null, kind: 'geri_yukleme_basarisiz', data: { neden } });
      this._basYaz();
    },

    // eski örneği durdur (test: modüller yeniden yüklenmeden önce; depoya artık yazmaz)
    durdur() {
      this.kip = 'kapali'; Core.kanca = null; Log.external = null; this.depo = null;
      if (this._nabiz) { clearInterval(this._nabiz); this._nabiz = null; }
      this.bekTimerler.forEach(clearTimeout); this.bekTimerler = [];
    },
  };

  S9.Kayit = K;
})(typeof window !== 'undefined' ? window : globalThis);
