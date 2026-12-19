// Arayüz sunumu: State.ui'yi okur ve gösterir; kullanıcı eylemlerini komuta çevirir.
// Diyalog şimdilik alt kutuda; "Konuşma geçmişi" (H) State.history'den okunur. İleride sağda kayan
// panel aynı veriyi (ui.dialog + history) okuyacak; mantıkta değişiklik gerekmez.
(function (S9) {
  'use strict';
  const { State, Cmd } = S9;
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DATA = () => window.S9DATA;

  const UI = { typing: false, sel: -1, navigated: false };

  UI.init = function (view) {
    UI.view = view;
    UI.dlg = $('#dialog'); UI.name = $('#dlg-name'); UI.txt = $('#dlg-text'); UI.more = $('#dlg-more');
    UI.choices = $('#choices'); UI.panel = $('#panel');
    UI.dlg.addEventListener('pointerdown', (e) => { e.stopPropagation(); UI.advance(); });
    UI.initPanelDrag();
  };

  UI.onState = function (path, s) {
    if (path === 'ui.dialog') UI.renderDialog(s.ui.dialog);
    else if (path === 'ui.choice') UI.renderChoice(s.ui.choice);
    else if (path === 'ui.panel') UI.renderPanel(s.ui.panel);
    else if (path === 'ui.toast' && s.ui.toast) UI.toast(s.ui.toast.text);
    else if (path === 'ui.objective') S9.Screens.objective(s.ui.objective);
    else if (path === 'ui.hint') S9.Screens.hint(s.ui.hint);
    else if (path === 'ui.caption') S9.Screens.caption(s.ui.caption);
    else if (path === 'ui.ended' && s.ui.ended) S9.Screens.ended();
  };

  // ---------------------------------------------------------------- diyalog
  UI.renderDialog = function (d) {
    clearTimeout(UI.timer);
    // telsiz cızırtısı: telsiz repliği dizisinden önce açılış, sonra kapanış (yalnız ses; mantığa dokunmaz)
    if (d && d.radio && !UI.radioOn) S9.audio.squelch && S9.audio.squelch(true);
    if (UI.radioOn && !(d && d.radio)) S9.audio.squelch && S9.audio.squelch(false);
    UI.radioOn = !!(d && d.radio);
    if (!d) { UI.dlg.classList.add('hidden'); UI.typing = false; return; }
    UI.dlg.classList.remove('hidden');
    UI.dlg.dataset.who = d.who;
    // iç ses: isim "SEN", italik, portre yok · telsiz: isim yanında "(telsiz)", portre yerine telsiz piktogramı
    UI.name.textContent = d.inner ? 'SEN' : d.speaker + (d.radio ? ' (telsiz)' : '');
    UI.dlg.classList.toggle('inner', !!d.inner);
    UI.dlg.classList.toggle('radio', !!d.radio);
    const pic = !d.inner && !d.radio && S9.IMAGES && S9.IMAGES['portre_' + d.who];
    const pe = document.getElementById('dlg-portrait');
    if (pe) { if (pic) { if (pe.src !== pic) pe.src = pic; UI.dlg.classList.add('has-portrait'); } else UI.dlg.classList.remove('has-portrait'); }
    UI.more.style.visibility = 'hidden';
    UI.full = d.text; UI.typing = true;
    let i = 0;
    const pitch = { selin: 330, burak: 240, player: 280, elif: 360, hasan: 190, murat: 220 }[d.who] || 300;
    const tick = () => {
      i++; UI.txt.textContent = UI.full.slice(0, i);
      if (i % 3 === 0) S9.audio.voiceTick(pitch + Math.random() * 30);
      if (i >= UI.full.length) UI.finishTyping(); else UI.timer = setTimeout(tick, UI.view.settings.reduced ? 18 : 26);
    };
    if (UI.view.settings.tts && !d.choice) S9.audio.speak(d.text, { pitch: d.who === 'selin' ? 1.05 : 1 });
    tick();
  };
  UI.finishTyping = function () {
    clearTimeout(UI.timer); UI.typing = false;
    UI.txt.textContent = UI.full;
    if (!State.s.ui.choice) UI.more.style.visibility = 'visible';
  };
  // İlk basış yazımı tamamlar (görüntü işi); ikinci basış mantığa 'advance' komutu gönderir.
  UI.advance = function () {
    if (!State.s.ui.dialog || State.s.ui.choice) return;
    if (UI.typing) { UI.finishTyping(); return; }
    S9.audio.ui(); S9.audio.stopSpeak();
    Cmd.dispatch({ type: 'advance' });
  };

  // ---------------------------------------------------------------- seçim
  UI.renderChoice = function (c) {
    UI.choices.innerHTML = '';
    if (!c) { UI.choices.classList.add('hidden'); return; }
    if (UI.typing) UI.finishTyping();
    UI.more.style.visibility = 'hidden';
    UI.sel = -1; UI.navigated = false; UI.shownAt = performance.now();
    c.options.forEach((o, i) => {
      const b = el('button', 'choice', '<span class="k">' + (i + 1) + '</span>' + esc(o.text));
      b.onclick = (e) => { e.stopPropagation(); UI.pick(i, 'click'); };
      UI.choices.appendChild(b);
    });
    UI.choices.classList.remove('hidden');
  };
  UI.pick = function (i, via) {
    const c = State.s.ui.choice; if (!c || !c.options[i]) return;
    S9.audio.confirm();
    Cmd.dispatch({ type: 'choose', qid: c.qid, optionId: c.options[i].id, via });
  };
  // Klavye ile seçim: oklar gezinir; onay tuşu kısa bir süre ve gezinmeden çalışmaz (yanlışlıkla seçim olmasın).
  UI.choiceKey = function (k) {
    const c = State.s.ui.choice; if (!c) return false;
    const n = c.options.length;
    if (k === 'up' || k === 'down') {
      UI.navigated = true;
      UI.sel = UI.sel < 0 ? (k === 'up' ? n - 1 : 0) : (UI.sel + (k === 'up' ? n - 1 : 1)) % n;
      [...UI.choices.children].forEach((b, i) => b.classList.toggle('sel', i === UI.sel)); S9.audio.ui();
    } else if (k === 'ok') {
      if (UI.navigated && UI.sel >= 0 && performance.now() - UI.shownAt > DATA().settings.choiceConfirmGuardMs) UI.pick(UI.sel, 'keys');
    } else if (typeof k === 'number' && k >= 1 && k <= n) UI.pick(k - 1, 'number');
    return true;
  };

  // ---------------------------------------------------------------- cihaz ekranları
  const send = (o) => { S9.audio.ui(); Cmd.dispatch(Object.assign({ type: 'panel' }, o)); };
  // kapanış hayaleti: panel kapanınca kopyası bir an sönerek kaybolur (yalnız görünüm; kimlik ve olaylar kopyalanmaz)
  function ghostOf(el) {
    if (!el || el.classList.contains('hidden') || !el.classList.contains('dev') || !el.parentNode) return;
    const g = el.cloneNode(true);
    g.removeAttribute('id'); g.classList.add('ghost'); g.setAttribute('aria-hidden', 'true');
    g.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
    g.querySelectorAll('button,input,textarea').forEach(n => { n.tabIndex = -1; n.disabled = true; });
    el.parentNode.appendChild(g);
    setTimeout(() => g.remove(), 220);
  }
  UI.renderPanel = function (p) {
    if (!p) { ghostOf(UI.panel); UI.panel.classList.add('hidden'); UI.panel.style.translate = ''; UI.panelSig = null; S9.Screens.stop(); S9.audio.stopSpeak(); return; }
    // yalnızca yazı alanı değiştiyse yeniden çizme (yazı imleci kaybolmasın)
    const sig = JSON.stringify(Object.assign({}, p, { note: undefined, clock: undefined, next: undefined, free: undefined }));
    if (sig === UI.panelSig) return;
    const opening = UI.panelSig == null;
    UI.panelSig = sig;
    UI.panel.classList.remove('hidden');
    if (p.type === 'archive') renderArchive(p);
    else if (S9.Screens[p.type]) S9.Screens[p.type](UI.panel, p);
    if (opening && UI.panel.classList.contains('dev')) {
      UI.panel.querySelectorAll('.tbl tr, .gen-row, .card, .arow').forEach((n, i) => n.style.setProperty('--i', Math.min(i, 8)));
      UI.panel.classList.add('boot');
      clearTimeout(UI.bootT); UI.bootT = setTimeout(() => UI.panel.classList.remove('boot'), 700);
    }
  };
  // cihaz paneli başlığından sürüklenir (yalnız görünüm: konum durumu/olay kaydını etkilemez); ekran dışına çıkmaz, panel kapanınca sıfırlanır
  UI.initPanelDrag = function () {
    const el = UI.panel; if (!el || el.dataset.drag) return; el.dataset.drag = '1';
    let st = null;
    el.addEventListener('pointerdown', (e) => {
      const h = e.target.closest && e.target.closest('.dev-head');
      if (!h || e.button !== 0 || e.target.closest('button,input,textarea')) return;
      const m = /(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(el.style.translate || '');
      st = { x: e.clientX, y: e.clientY, dx: m ? +m[1] : 0, dy: m ? +m[2] : 0 };
      el.classList.add('dragging'); try { h.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault(); e.stopPropagation();
    });
    el.addEventListener('pointermove', (e) => {
      if (!st) return;
      const wr = el.offsetParent ? el.offsetParent.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
      const r = el.getBoundingClientRect(), cur = { x: st.curX == null ? st.dx : st.curX, y: st.curY == null ? st.dy : st.curY };
      let ddx = st.dx + (e.clientX - st.x) - cur.x, ddy = st.dy + (e.clientY - st.y) - cur.y;
      ddx = Math.max(wr.left - r.left, Math.min(wr.right - r.right, ddx)); ddy = Math.max(wr.top - r.top, Math.min(wr.bottom - r.bottom, ddy));
      st.curX = cur.x + ddx; st.curY = cur.y + ddy;
      el.style.translate = st.curX.toFixed(1) + 'px ' + st.curY.toFixed(1) + 'px';
    });
    const end = () => { if (st) { st = null; el.classList.remove('dragging'); } };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  };
  UI.closePanel = () => { if (State.s.ui.panel) send({ action: 'close' }); };

  function renderArchive(p) {
    const A = DATA().archive[p.archiveId];
    UI.panel.className = 'panel crt';
    const audio = p.medium === 'audio';
    UI.panel.innerHTML = '<div class="crt-head">' + (audio ? 'KAYIT CİHAZI' : 'ARŞİV · eski saha kayıtları') + '</div><div class="crt-list">' +
      (p.opened ? '<div class="crt-text">' + esc(A.text) + '</div>' : '<button class="crt-item" data-a="' + (audio ? 'play' : 'open') + '">' + (audio ? '▶ Oynat · ' : '▸ ') + esc(p.title) + '</button>') +
      '<button class="crt-item" data-a="close">✕ Kapat</button></div><div class="crt-foot">Esc: kapat</div>';
    if (p.opened && UI.view.settings.tts) S9.audio.speak(A.text);
    UI.panel.querySelectorAll('[data-a]').forEach(b => b.onclick = () => send({ action: b.dataset.a }));
  }
  // ---------------------------------------------------------------- geçmiş, bildirim
  UI.toast = function (msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(UI.toastT); UI.toastT = setTimeout(() => t.classList.remove('show'), Math.max(2600, msg.length * 60));
  };
  UI.toggleHistory = function () {
    const h = $('#history');
    if (!h.classList.contains('hidden')) { h.classList.add('hidden'); return; }
    h.innerHTML = '<div class="h-head">Konuşma geçmişi <span class="x">H / Esc</span></div>' +
      (State.s.history.length ? State.s.history.map(e => '<div class="h-entry"><b>' + esc(e.speaker) + '</b><p>' + esc(e.text) + '</p></div>').join('') : '<p class="h-empty">Henüz konuşma yok.</p>');
    h.classList.remove('hidden'); h.scrollTop = h.scrollHeight;
  };
  UI.closeOverlay = function () { const h = $('#history'); if (h.classList.contains('hidden')) return false; h.classList.add('hidden'); return true; };
  S9.UI = UI;
})(window.S9);

