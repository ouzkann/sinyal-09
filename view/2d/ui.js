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
    $('#nb-btn').addEventListener('click', () => UI.toggleNotebook());
  };

  UI.onState = function (path, s) {
    if (path === 'ui.dialog') UI.renderDialog(s.ui.dialog);
    else if (path === 'ui.choice') UI.renderChoice(s.ui.choice);
    else if (path === 'ui.panel') UI.renderPanel(s.ui.panel);
    else if (path === 'ui.toast' && s.ui.toast) UI.toast(s.ui.toast.text);
    else if (path === 'notebook') $('#nb-btn').classList.add('new');
  };

  // ---------------------------------------------------------------- diyalog
  UI.renderDialog = function (d) {
    clearTimeout(UI.timer);
    if (!d) { UI.dlg.classList.add('hidden'); UI.typing = false; return; }
    UI.dlg.classList.remove('hidden');
    UI.dlg.dataset.who = d.who;
    UI.name.textContent = d.speaker;
    // konuşanın portresi (varsa)
    const pic = S9.IMAGES && S9.IMAGES['portre_' + d.who];
    const pe = document.getElementById('dlg-portrait');
    if (pe) { if (pic) { if (pe.src !== pic) pe.src = pic; UI.dlg.classList.add('has-portrait'); } else UI.dlg.classList.remove('has-portrait'); }
    UI.more.style.visibility = 'hidden';
    UI.full = d.text; UI.typing = true;
    let i = 0;
    const pitch = { selin: 330, hasan: 190, burak: 240, elif: 380, player: 280 }[d.who] || 300;
    const tick = () => {
      i++; UI.txt.textContent = UI.full.slice(0, i);
      if (i % 3 === 0) S9.audio.voiceTick(pitch + Math.random() * 30);
      if (i >= UI.full.length) UI.finishTyping(); else UI.timer = setTimeout(tick, UI.view.settings.reduced ? 18 : 26);
    };
    if (UI.view.settings.tts && !d.choice) S9.audio.speak(d.text, { pitch: d.who === 'hasan' ? 0.8 : d.who === 'selin' ? 1.05 : 1 });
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
  UI.renderPanel = function (p) {
    if (!p) { UI.panel.classList.add('hidden'); UI.panelSig = null; S9.audio.stopSpeak(); return; }
    // yalnızca not alanı değiştiyse yeniden çizme (yazı imleci kaybolmasın)
    const sig = JSON.stringify(Object.assign({}, p, { note: undefined, clock: undefined }));
    if (sig === UI.panelSig) return;
    UI.panelSig = sig;
    UI.panel.classList.remove('hidden');
    if (p.type === 'calibration') return renderCalibration(p);
    if (p.type === 'archive') return renderArchive(p);
    if (p.type === 'jointFix') return renderJoint(p);
  };
  UI.closePanel = () => { const p = State.s.ui.panel; if (p && p.type !== 'jointFix') send({ action: 'close' }); };

  function renderCalibration(p) {
    const C = DATA().calibration;
    UI.panel.className = 'panel device';
    let body = '';
    if (p.busy) body = '<p class="dev-p">' + (p.stage === 'prep' ? 'Boşta bekletiliyor…' : p.stage === 'report' ? 'Kalibrasyon baştan başlatılıyor…' : 'Ölçülüyor…') + '</p><div class="bar"><i></i></div>';
    else if (p.showChecklist) {
      body = '<div class="dev-sub">KONTROL LİSTESİ</div>' + C.checklist.items.map((it, i) => '<label class="chk"><input type="checkbox" data-i="' + i + '"' + (p.checks.includes(i) ? ' checked' : '') + '> ' + esc(it) + '</label>').join('') +
        '<button class="dev-btn ghost" data-a="closeChecklist">Geri dön</button>';
    } else if (p.stage === 'prep') {
      body = '<p class="dev-p">Hücre bağlı. Ölçüme hazır.</p><button class="dev-btn" data-a="idle">Hücreyi boşta beklet</button>';
    } else if (p.stage === 'measure') {
      const next = C.points.find(q => !p.entries[q.id]);
      body = '<table class="dev-t"><tr><th>Ölçüm noktası</th><th>Okunan</th><th>Kaydedilen</th><th></th></tr>' + C.points.map(q => {
        const e = p.entries[q.id];
        return '<tr><td>' + q.name + ' (' + q.unit + ')</td><td class="mono">' + (e ? q.expected : '—') + '</td><td class="mono">' + (e || '—') + '</td><td>' +
          (next && next.id === q.id ? '<button class="dev-btn sm" data-a="measure" data-p="' + q.id + '">Ölç</button>' : '') + '</td></tr>';
      }).join('') + '</table>' + (!next ? '<button class="dev-btn" data-a="toReport">Rapora geç</button>' : '');
    } else if (p.stage === 'report') {
      body = '<div class="dev-sub">RAPOR</div><table class="dev-t"><tr><th>Ölçüm noktası</th><th>Beklenen</th><th>Ölçülen</th><th>Durum</th></tr>' + C.points.map(q => {
        const v = p.entries[q.id], ok = v === q.expected;
        const diff = ok ? '' : (parseFloat(v.replace(',', '.')) - parseFloat(q.expected.replace(',', '.'))).toFixed(2).replace('.', ',');
        return '<tr class="' + (ok ? '' : 'bad') + '"><td>' + q.name + ' (' + q.unit + ')</td><td class="mono">' + q.expected + '</td><td class="mono">' + v + '</td><td>' +
          (ok ? '<span class="st ok">✓ Uygun</span>' : '<span class="st bad">⚠ Sapma ' + diff + '</span>') + '</td></tr>';
      }).join('') + '</table><label class="dev-l">Not (isteğe bağlı)</label><textarea class="dev-note" rows="2" maxlength="' + C.noteMaxLength + '"></textarea>' +
        '<div class="dev-row"><button class="dev-btn ghost" data-a="openChecklist">Kontrol listesi</button><button class="dev-btn ghost" data-a="redo">Baştan yap</button><button class="dev-btn" data-a="send">Raporu gönder</button></div>';
    }
    UI.panel.innerHTML = '<div class="dev-head"><span>HÜCRE KALİBRASYONU</span><span class="dev-clock">' + State.clockStr() + '</span></div>' +
      '<div class="dev-body"><div class="dev-main">' + body + '</div><div class="sticky"><p>' + esc(C.note.text) + '</p><i>— ' + C.note.sign + '</i></div></div>' +
      (p.stage !== 'report' || p.busy ? '<div class="dev-foot">Esc: kapat</div>' : '');
    const ta = UI.panel.querySelector('.dev-note');
    if (ta) { ta.value = p.note || ''; ta.oninput = () => Cmd.dispatch({ type: 'panel', action: 'note', text: ta.value }); }
    UI.panel.querySelectorAll('[data-a]').forEach(b => b.onclick = () => send({ action: b.dataset.a, pointId: b.dataset.p }));
    UI.panel.querySelectorAll('input[type=checkbox]').forEach(cb => cb.onchange = () => Cmd.dispatch({ type: 'panel', action: 'check', index: +cb.dataset.i, checked: cb.checked }));
  }

  function renderArchive(p) {
    const A = DATA().archive[p.archiveId];
    if (p.medium === 'audio') {
      UI.panel.className = 'panel recorder';
      UI.panel.innerHTML = '<div class="rec-head">● ' + esc(p.title.toLocaleUpperCase('tr-TR')) + '</div><div class="rec-wave">' + '<i></i>'.repeat(48) + '</div><div class="rec-text"></div>' +
        '<div class="dev-row">' + (p.opened ? '' : '<button class="dev-btn" data-a="play">▶ Dinle</button>') + '<button class="dev-btn ghost" data-a="close">Kapat</button></div>';
      if (p.opened) playRecording(A.text);
    } else {
      UI.panel.className = 'panel crt';
      UI.panel.innerHTML = '<div class="crt-head">ARŞİV · eski saha kayıtları</div><div class="crt-list">' +
        (p.opened ? '<div class="crt-text">' + esc(A.text) + '</div>' : '<button class="crt-item" data-a="open">▸ ' + esc(p.title) + '</button>') +
        '<button class="crt-item" data-a="close">✕ Kapat</button></div><div class="crt-foot">Esc: kapat</div>';
      if (p.opened && UI.view.settings.tts) S9.audio.speak(A.text);
    }
    UI.panel.querySelectorAll('[data-a]').forEach(b => b.onclick = () => send({ action: b.dataset.a }));
  }
  // Ses kaydı: konuşma sentezi + yazılı eşdeğer (ses olmasa da metnin tamamı görünür)
  async function playRecording(text) {
    const wave = UI.panel.querySelector('.rec-wave'), out = UI.panel.querySelector('.rec-text');
    wave.classList.add('on');
    const prev = S9.audio.tts; S9.audio.tts = true; const spoken = S9.audio.speak(text, { rate: 0.9, pitch: 1.05 }); S9.audio.tts = prev;
    const words = text.split(' ');
    for (let i = 1; i <= words.length; i++) { if (!State.s.ui.panel) return; out.textContent = words.slice(0, i).join(' '); await S9.wait(UI.view.settings.reduced ? 120 : 240); }
    await spoken; wave.classList.remove('on');
  }

  function renderJoint(p) {
    UI.panel.className = 'panel device small';
    const row = p.step === 2 ? '<s>' + p.previous + '</s> → ' + p.entered : p.entered;
    UI.panel.innerHTML = '<div class="dev-head"><span>HÜCRE · GİRİŞ KONTROLÜ</span></div><div class="dev-main">' +
      '<table class="dev-t"><tr><th></th><th>Okunan</th><th>Girilen</th></tr><tr class="' + (p.step === 2 ? '' : 'bad') + '"><td>Gerilim (V)</td><td class="mono">' + p.read + '</td><td class="mono">' + row + '</td></tr></table>' +
      '<div class="dev-row">' + (p.step === 0 ? '<button class="dev-btn" data-a="read">1 · Değerleri oku</button>' : '<span class="dev-p">' + (p.step === 1 ? 'Selin girişleri kontrol ediyor…' : 'Düzeltildi.') + '</span>') + '</div></div>';
    UI.panel.querySelectorAll('[data-a]').forEach(b => b.onclick = () => send({ action: b.dataset.a }));
  }

  // ---------------------------------------------------------------- not defteri, geçmiş, bildirim, son
  UI.toast = function (msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(UI.toastT); UI.toastT = setTimeout(() => t.classList.remove('show'), Math.max(2600, msg.length * 60));
  };
  UI.toggleNotebook = function () {
    const nb = $('#notebook');
    if (!nb.classList.contains('hidden') && nb.dataset.kind === 'nb') { nb.classList.add('hidden'); return; }
    $('#nb-btn').classList.remove('new');
    const list = State.s.notebook;
    nb.dataset.kind = 'nb';
    nb.innerHTML = '<div class="nb-head">Not defteri <span class="x">N / Esc</span></div>' +
      (list.length ? list.map(e => '<div class="nb-entry"><b>' + esc(e.title) + '</b><p>' + esc(e.text) + '</p></div>').join('') : '<p class="nb-empty">Henüz not yok.</p>');
    nb.classList.remove('hidden');
    S9.Director.notebookOpened();
  };
  UI.toggleHistory = function () {
    const nb = $('#notebook');
    if (!nb.classList.contains('hidden') && nb.dataset.kind === 'hist') { nb.classList.add('hidden'); return; }
    nb.dataset.kind = 'hist';
    nb.innerHTML = '<div class="nb-head">Konuşma geçmişi <span class="x">H / Esc</span></div>' +
      (State.s.history.length ? State.s.history.map(h => '<div class="nb-entry"><b>' + esc(h.speaker) + '</b><p>' + esc(h.text) + '</p></div>').join('') : '<p class="nb-empty">Henüz konuşma yok.</p>');
    nb.classList.remove('hidden'); nb.scrollTop = nb.scrollHeight;
  };
  UI.closeOverlay = function () { const nb = $('#notebook'); if (!nb.classList.contains('hidden')) { nb.classList.add('hidden'); return true; } return false; };
  UI.showEnd = function () {
    const e = $('#endcard'); e.querySelector('p').textContent = DATA().ui.demo.end; e.classList.remove('hidden');
  };

  S9.UI = UI;
})(window.S9);

