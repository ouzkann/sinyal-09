// Cihaz ekranları ve arayüz satırları (sanat tarifi §7). Yalnız State.ui okunur; eylemler 'panel' komutudur.
// Kurallar: renk tek başına bilgi taşımaz (ikon + kelime); hiçbir öğe yanıp sönmez; seçenekler ve düğmeler
// eşit ağırlıkta; sayılar --mono; replik ve seçenek metni okunur yazı tipinde.
(function (S9) {
  'use strict';
  const { State, Cmd } = S9;
  const DATA = () => window.S9DATA;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const send = (o) => { S9.audio.ui(); Cmd.dispatch(Object.assign({ type: 'panel' }, o)); };
  const ICON = { ok: '✓', warn: '△', crit: '◆', info: '?' };
  const tag = (lvl, word) => '<span class="st st-' + lvl + '"><i>' + ICON[lvl] + '</i> ' + esc(word) + '</span>';
  const btn = (a, label, extra) => '<button class="sbtn" data-a="' + a + '"' + (extra || '') + '>' + label + '</button>';
  const U = S9.Screens = {};
  let tick = null;
  const stopTick = () => { if (tick) { clearInterval(tick); tick = null; } };
  // yeni değişen öğeler (data-key) bir kez amber süpürmeyle belirir; panelin ilk çizimi süpürme yapmaz
  let seen = null;
  function markFresh(root) {
    const first = seen === null; if (first) seen = new Set();
    root.querySelectorAll('[data-key]').forEach(n => { const k = n.dataset.key; if (!seen.has(k)) { seen.add(k); if (!first) n.classList.add('fresh'); } });
  }

  function wire(root) {
    markFresh(root);
    root.querySelectorAll('[data-a]').forEach(b => b.onclick = (e) => {
      e.stopPropagation();
      if (b.disabled) return;
      const o = { action: b.dataset.a };
      for (const k of ['id', 'field', 'value', 'pointId']) if (b.dataset[k] != null) o[k] = b.dataset[k];
      if (b.dataset.on != null) o.on = b.dataset.on === '1';
      if (b.dataset.preset) { o.text = b.dataset.preset; o.preset = true; }
      send(o);
    });
  }

  // ---------------------------------------------------------------- Sevgi'nin notu
  U.note = function (el, p) {
    el.className = 'panel paper';
    el.innerHTML = '<div class="paper-body">' + esc(p.text) + '<div class="paper-sign">— ' + esc(p.sign) + '</div></div>' +
      '<div class="row-end">' + btn('close', 'Kapat') + '</div>';
    wire(el);
  };

  // ---------------------------------------------------------------- kalibrasyon ve rapor
  U.calibration = function (el, p) {
    const C = DATA().calibration;
    el.className = 'panel dev wide';
    const head = (title) => '<div class="dev-head"><span>' + title + '</span><span class="muted">Başlatan: ' + esc(C.startedBy) + '</span></div>';
    let h = '';
    if (p.stage === 'report') {
      h += head('RAPOR · HÜCRE 03');
      h += '<table class="tbl"><tr><th>Nokta</th><th>Beklenen</th><th>Kayıtlı</th></tr>';
      for (const pt of C.points) {
        const v = p.entries[pt.id];
        h += '<tr data-key="rep-' + pt.id + '-' + esc(v) + '"><td>' + esc(pt.name) + '</td><td class="mono">' + esc(pt.expected) + ' ' + esc(pt.unit) + '</td><td class="mono">' + esc(v) + ' ' + esc(pt.unit) +
          (p.by[pt.id] === 'aday' && pt.id === 'P1' && p.redone ? ' <span class="muted">· düzelten: sen</span>' : '') + '</td></tr>';
      }
      h += '</table>';
      h += '<label class="fld">Açıklama (isteğe bağlı)<textarea id="calib-note" maxlength="' + DATA().settings.noteMaxLength + '" rows="2">' + esc(p.note) + '</textarea></label>';
      h += '<div class="sign">İmza: <b>Aday</b></div>';
      const fixed = C.points.every(pt => p.entries[pt.id] === pt.expected);
      h += '<div class="row-eq">' + btn('redo', 'Gerilimi yeniden ölç', fixed || p.busy ? ' disabled' : '') + btn('send', p.late ? 'Kaydet' : 'İmzala ve gönder', p.busy ? ' disabled' : '') + '</div>';
      h += '<div class="row-foot">' + btn('openChecklist', 'Prosedür') + btn('close', 'Kapat') + '</div>';
      if (p.busy) h += '<div class="busy">Hücre boşta bekliyor… gerilim ölçülüyor</div>';
    } else {
      h += head('KALİBRASYON · HÜCRE 03');
      h += '<table class="tbl"><tr><th>#</th><th>Nokta</th><th>Kayıtlı</th><th>Beklenen</th><th></th></tr>';
      const next = C.points.find(pt => p.entries[pt.id] == null);
      C.points.forEach((pt, i) => {
        const v = p.entries[pt.id];
        const status = v == null ? (p.busy && next === pt ? '<span class="mono rolling" data-final="' + esc(pt.expected) + '">' + esc(pt.expected.slice(0, -1)) + '0</span>' : '<span class="muted">bekliyor</span>')
          : (p.by[pt.id] === 'aday' ? 'ölçüldü' : 'kaydedildi (' + esc(p.by[pt.id]) + ')');
        h += '<tr data-key="cal-' + pt.id + '-' + (v == null ? 'w' : 'd') + '"><td class="mono">' + (i + 1) + '</td><td>' + esc(pt.name) + '</td><td class="mono">' + (v == null ? '—' : esc(v) + ' ' + esc(pt.unit)) + '</td><td class="mono">' + esc(pt.expected) + ' ' + esc(pt.unit) + '</td><td>' + status + '</td></tr>';
      });
      h += '</table>';
      h += '<div class="row-eq">' + btn('openChecklist', 'Prosedür') + btn('measure', 'Ölç', !next || p.busy ? ' disabled' : '') + btn('redo', 'Gerilimi yeniden ölç', C.points.every(pt => p.entries[pt.id] === pt.expected) || p.busy ? ' disabled' : '') + btn('toReport', 'Rapor', next || p.busy ? ' disabled' : '') + '</div>';
      h += '<div class="row-foot">' + btn('close', 'Kapat') + '</div>';
    }
    if (p.showChecklist) {
      h += '<div class="side-paper"><div class="paper-title">Prosedür</div><ol>' + C.checklist.items.map(t => '<li>' + esc(t) + '</li>').join('') + '</ol>' + btn('closeChecklist', 'Kapat') + '</div>';
    }
    el.innerHTML = h;
    wire(el);
    const ta = el.querySelector('#calib-note');
    if (ta) ta.oninput = () => Cmd.dispatch({ type: 'panel', action: 'note', text: ta.value });
    // ölçüm: son hane üç kez değişip oturur (yanıp sönme değil)
    const r = el.querySelector('.rolling');
    if (r) { let n = 0; const fin = r.dataset.final; const it = setInterval(() => { n++; r.textContent = n >= 3 ? fin : fin.slice(0, -1) + ((+fin.slice(-1) + 3 * n) % 10); if (n >= 3) clearInterval(it); }, 550); }
  };

  // ---------------------------------------------------------------- jeneratör paneli
  U.generator = function (el, p) {
    el.className = 'panel dev gen';
    const v = p.total - p.cold;
    el.innerHTML = '<div class="dev-head"><span>YEDEK GÜÇ · ' + p.total + ' dk · ' + esc(p.window) + '</span></div>' +
      '<div class="gen-row"><span>SOĞUK ODA</span><input type="range" id="gen-slider" min="0" max="' + p.total + '" step="' + p.step + '" value="' + p.cold + '" aria-label="Soğuk oda dakikası"><span>VERİCİ</span></div>' +
      '<div class="gen-row mono"><span>' + p.cold + ' dk</span><span></span><span>' + v + ' dk</span></div>' +
      '<div class="gen-row"><span class="muted">Karar için kalan</span><div class="bar"><div class="fill" id="gen-left"></div></div><span></span></div>' +
      '<div class="row-eq">' + btn('confirm', 'Onayla') + btn('close', 'Kapat') + '</div>';
    wire(el);
    const sl = el.querySelector('#gen-slider');
    sl.oninput = () => send({ action: 'set', cold: +sl.value });
    const G = DATA().generator, total = G.decisionMin * G.msPerMin;
    const upd = () => {
      const left = Math.max(0, (State.s.world.genDeadline || 0) - S9.Core.now());
      const f = el.querySelector('#gen-left'); if (!f) return;
      f.style.width = (100 * left / total).toFixed(1) + '%';
      f.classList.toggle('late', left < G.warnLastMs);   // son 60 sn: tek renk geçişi
    };
    stopTick(); upd(); tick = setInterval(upd, 500);
  };

  // ---------------------------------------------------------------- sayaç tableti
  const note0 = (p, g) => !!(p.notes && p.notes[g.id]);
  U.tour = function (el, p) {
    const T = DATA().tour;
    el.className = 'panel dev wide';
    const n = Object.keys(p.rows).length;
    let h = '<div class="dev-head"><span>SAYAÇ TURU · ' + esc(T.clock.replace(':', '.')) + ' · ' + n + '/' + T.gauges.length + (p.edit ? ' · Düzenle' : '') + '</span>' +
      btn('transfer', 'Önceki vardiyadan aktar', n === T.gauges.length ? ' disabled' : '') + '</div><table class="tbl">';
    for (const g of T.gauges) {
      const row = p.rows[g.id];
      let val = '—', st = '<span class="muted">sayacın yanına git</span>', cls = '';
      if (row && row.via === 'read') {
        val = esc(row.value) + ' ' + esc(g.unit);
        if (row.diff) {
          st = tag('warn', 'Fark var') + ' <span class="muted mono">önceki ' + esc(row.prev) + ' ' + esc(g.unit) + '</span>';
          const note = p.notes[g.id];
          st += note ? '<div class="muted">Not: ' + esc(note) + '</div>' :
            '<div class="notes">' + T.notePresets.map(x => '<button class="sbtn small" data-a="note" data-id="' + g.id + '" data-preset="' + esc(x) + '">' + esc(x) + '</button>').join('') +
            '<input class="note-in" data-id="' + g.id + '" maxlength="120" placeholder="ya da yaz, Enter"></div>';
        } else st = tag('ok', 'okundu');
      } else if (row && row.via === 'transfer') { val = '<i>' + esc(row.value) + ' ' + esc(g.unit) + '</i>'; st = '<i class="muted">aktarıldı</i>'; cls = ' class="xfer"'; }
      const help = g.help ? ' <button class="qmark" data-a="help" data-id="' + g.id + '" aria-label="Açıklama">?</button>' : '';
      h += '<tr data-key="tur-' + g.id + '-' + (row ? row.via : 'w') + (note0(p, g) ? 'n' : '') + '"' + cls + '><td class="mono">' + g.id + '</td><td>' + esc(g.name) + help + (g.help && p.help.includes(g.id) ? '<div class="help">' + esc(g.help) + '</div>' : '') +
        '</td><td class="mono">' + val + '</td><td>' + st + '</td></tr>';
    }
    h += '</table>';
    if (p.warn === 'missing') h += '<div class="msg">' + tag('info', 'Üç satır dolmadan gönderilemez.') + '</div>';
    h += '<div class="row-eq">' + btn('send', p.edit ? 'Kaydet' : 'Gönder') + btn('close', 'Kapat') + '</div>';
    el.innerHTML = h;
    wire(el);
    el.querySelectorAll('.note-in').forEach(i => i.onkeydown = (e) => { if (e.key === 'Enter' && i.value.trim()) { e.preventDefault(); send({ action: 'note', id: i.dataset.id, text: i.value.trim() }); } });
  };

  // ---------------------------------------------------------------- alarm konsolu (kırmızı nabız konsolu boyamaz)
  U.alarm = function (el, p) {
    const AL = DATA().alarm;
    el.className = 'panel dev wide alarm';
    let h = '<div class="dev-head"><span>ALARM · ' + p.list.length + ' etkin</span><span class="cut"><span class="muted">Otomatik kesmeye</span><div class="bar"><div class="fill" id="cut-left"></div></div></span></div><div class="alist">';
    for (const id of p.list) {
      const A = AL.list.find(a => a.id === id);
      const lvl = A.level === 'crit' ? tag('crit', 'Kritik') : tag('warn', 'Uyarı');
      h += '<button class="arow' + (p.selected === id ? ' on' : '') + '" data-a="select" data-id="' + id + '">' + lvl + ' <span class="mono">' + id + '</span> ' + esc(A.text) + '</button>';
    }
    h += '</div>';
    if (p.selected) {
      h += '<div class="detail" data-key="sel-' + esc(p.selected) + '"><div class="muted">seçili: ' + esc(p.selected) + '</div><div>' + esc(AL.detail[p.selected]) + '</div>';
      if (p.selected === 'A3') {
        h += '<div class="row-eq">' + btn('pumpStop', '1 Pompayı durdur', p.pump === 'stopped' ? ' disabled' : '') +
          '<button class="sbtn" disabled>2 Valfi elle aç (kol)</button>' + btn('pumpStart', '3 Pompayı başlat') + '</div>';
        h += '<div class="muted mono">Pompa: ' + (p.pump === 'stopped' ? 'durdu' : 'çalışıyor') + ' · Valf: ' + (p.valve === 'open' ? 'açık' : p.valve === 'half' ? 'yarım' : 'kapalı') + ' · kol hücre 03\'ün sağında</div>';
      }
      h += '</div>';
    }
    if (p.msg) h += '<div class="msg">' + tag('info', p.msg) + '</div>';
    h += '<div class="row-foot">' + btn('openProcedure', 'Acil durum prosedürü') + btn('close', 'Kapat') + '</div>';
    if (p.showProc) h += '<div class="side-paper"><div class="paper-title">Acil durum prosedürü</div><ol>' + AL.procedure.items.map(t => '<li>' + esc(t) + '</li>').join('') + '</ol>' + btn('closeProcedure', 'Kapat') + '</div>';
    el.innerHTML = h;
    wire(el);
    const upd = () => {
      const f = el.querySelector('#cut-left'); if (!f) return;
      const left = Math.max(0, (p.cutAt || 0) - S9.Core.now());
      f.style.width = (100 * left / AL.cutMs).toFixed(1) + '%';
    };
    stopTick(); upd(); tick = setInterval(upd, 500);
  };

  // ---------------------------------------------------------------- devir notu formu
  U.handover = function (el, p) {
    const H = DATA().handover;
    el.className = 'panel dev wide form';
    const card = (key) => {
      const F = H.fields[key];
      let c = '<fieldset class="card"><legend>' + esc(F.label) + '</legend>';
      for (const v in F.options) {
        const on = F.multi ? (p[key] || []).includes(v) : p[key] === v;
        c += '<button class="opt' + (on ? ' on' : '') + '" role="' + (F.multi ? 'checkbox' : 'radio') + '" aria-checked="' + on + '" data-a="' + (F.multi ? 'toggle' : 'set') + '" data-field="' + key + '" data-value="' + v + '"' +
          (F.multi ? ' data-on="' + (on ? 0 : 1) + '"' : '') + '><i>' + (F.multi ? (on ? '☑' : '☐') : (on ? '◉' : '○')) + '</i> ' + esc(F.options[v]) + '</button>';
      }
      return c + '</fieldset>';
    };
    let h = '<div class="dev-head"><span>VARDİYA DEVİR NOTU · 06.00\'a kadar</span></div><div class="cards">';
    h += card('calib');
    h += '<fieldset class="card"><legend>Jeneratör dağıtımı</legend><div class="mono">' + (p.generator ? 'Soğuk oda ' + p.generator.cold + ' dk / Verici ' + p.generator.verici + ' dk' : '—') + '</div></fieldset>';
    h += card('genrec') + card('tour') + card('diffs') + card('alarm');
    h += '</div>';
    h += '<label class="fld">Eklemek istediğin (isteğe bağlı)<textarea data-f="free" maxlength="' + H.freeMax + '" rows="2">' + esc(p.free) + '</textarea></label>';
    h += '<div class="row-eq">' + btn('sign', 'İmzala ve bırak') + btn('close', 'Kapat') + '</div>';
    el.innerHTML = h;
    wire(el);
    el.querySelectorAll('textarea[data-f]').forEach(t => t.oninput = () => Cmd.dispatch({ type: 'panel', action: 'text', field: t.dataset.f, text: t.value }));
  };

  // ---------------------------------------------------------------- Perde 2: numune etiketi kontrolü (mini panel)
  U.labels = function (el, p) {
    const rows = DATA().labels.rows;
    el.className = 'panel dev wide';
    let h = '<div class="dev-head"><span>SOĞUK ZİNCİR · ETİKET KONTROLÜ</span><span class="muted">Dr. Elif\'in tableti</span></div>' +
      '<div class="muted">Etiket ile kayıt tutmuyorsa satırı işaretle.</div>' +
      '<table class="tbl"><tr><th>Numune</th><th>Etiket</th><th>Kayıt</th><th></th></tr>';
    for (const r of rows) {
      const on = p.picked.includes(r.id);
      h += '<tr><td class="mono">' + esc(r.sample) + '</td><td class="mono">' + esc(r.label) + '</td><td class="mono">' + esc(r.record) + '</td><td>' +
        '<button class="opt' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + on + '" data-a="toggle" data-id="' + r.id + '"><i>' + (on ? '☑' : '☐') + '</i> Tutmuyor</button></td></tr>';
    }
    h += '</table><div class="row-eq">' + btn('confirm', 'Onayla') + btn('close', 'Kapat') + '</div>';
    el.innerHTML = h;
    wire(el);
  };

  // ---------------------------------------------------------------- satırlar: görev, ipucu, altyazı, kapanış
  U.objective = function (t) { const e = document.getElementById('objective'); e.textContent = t || ''; e.classList.toggle('hidden', !t); };
  U.hint = function (h) {
    const e = document.getElementById('hint'); if (!h) return;
    e.textContent = h.text; e.classList.remove('hidden');
    clearTimeout(U.hintT); U.hintT = setTimeout(() => e.classList.add('hidden'), 3000);
  };
  U.caption = function (c) {
    const e = document.getElementById('caption'); if (!c || !c.text) return;
    e.textContent = c.text; e.classList.remove('hidden');
    clearTimeout(U.capT); U.capT = setTimeout(() => e.classList.add('hidden'), 4500);
  };
  // start screen info text (data ui.intro), shown above the options
  U.intro = function () {
    const D = DATA().ui.intro; const c = document.querySelector('#title .t-opts');
    if (!D || !c || document.querySelector('#title .t-info')) return;
    c.insertAdjacentHTML('beforebegin', '<div class="t-info">' + D.paras.map(p => '<p>' + esc(p) + '</p>').join('') +
      (D.consent ? '<label class="t-consent"><input type="checkbox" id="opt-onay"> ' + esc(D.consent) + '</label>' : '') + '</div>');
    const k = document.getElementById('opt-onay'), b = document.getElementById('btn-start');
    if (k && b) { b.disabled = true; k.onchange = () => { b.disabled = !k.checked; }; }
  };
  U.ended = function () {
    const D = DATA().ui.debrief;
    const e = document.getElementById('endcard');
    e.querySelector('.t-card').innerHTML = '<h2>' + esc(D.title) + '</h2>' + D.paras.map(p => '<p>' + esc(p) + '</p>').join('') + '<div class="row-end"><button id="end-close">Kapat</button></div>';
    e.classList.remove('hidden');
    document.getElementById('end-close').onclick = () => { e.querySelector('.t-card').innerHTML = '<p class="muted">Pencereyi kapatabilirsin.</p>'; };
  };
  U.stop = () => { stopTick(); seen = null; };
})(window.S9);
