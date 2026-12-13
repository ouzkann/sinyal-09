// Pilot save step (no server). After the story ends, the player can save a session file and, optionally, answer a few
// feedback questions; the file goes to the project owner, who opens it in the HR report page (ik/rapor.html).
// The file holds the event log only: no scores (scoring code is not in the pilot build). Wraps S9.Screens.ended,
// so the closing-card text (data ui.debrief) stays untouched. Not in the real candidate site package (tools/build.py PAKET_DISI).
(function (S9) {
  'use strict';
  const Sc = S9.Screens; if (!Sc || !Sc.ended) return;
  // Code for pasting (works inside the claude.ai artifact view, where file downloads are blocked): gzip + base64 of the JSON.
  const kodla = async (nesne) => {
    const bayt = new TextEncoder().encode(JSON.stringify(nesne));
    const b64 = (u8) => { let t = ''; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t); };
    if (typeof CompressionStream === 'undefined') return 'S9K0:' + b64(bayt);
    const cs = new Blob([bayt]).stream().pipeThrough(new CompressionStream('gzip'));
    return 'S9K1:' + b64(new Uint8Array(await new Response(cs).arrayBuffer()));
  };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SORULAR = [
    ['takildim', 'Nerede takıldın ya da ne yapacağını bilemedin?'],
    ['olcum', 'Sence bu oyun seni nasıl ölçmeye çalışıyor?'],
    ['secenek', 'Hiçbir seçeneğin "ben böyle yapardım" demediği bir an oldu mu? Hangisi?'],
    ['akicilik', 'Süre, zorluk ve akıcılık (takılma, yavaşlık) nasıldı?'],
    ['diger', 'Eklemek istediğin başka bir şey?'],
  ];
  const orig = Sc.ended;
  Sc.ended = function () {
    orig.apply(this, arguments);
    const card = document.querySelector('#endcard .t-card'); if (!card) return;
    card.style.maxHeight = '92vh'; card.style.overflowY = 'auto';   // the card is taller than a small window once the questions are in
    const kutu = document.createElement('div'); kutu.className = 't-info'; kutu.id = 'pilot-kayit';
    kutu.innerHTML = '<h3>Pilot: oturum kodu</h3><p>Oturumun sonuçları bu sayfada gösterilmez. Aşağıdaki düğme bir kod üretir; kodu kopyalayıp Oğuzkan\'a gönder.</p>' +
      '<p><label>Adın ya da takma adın: <input id="pilot-etiket" maxlength="40" autocomplete="off"></label></p>' +
      SORULAR.map((q, i) => '<p><label>' + esc(q[1]) + '<br><textarea id="pilot-q' + i + '" rows="2" style="width:100%"></textarea></label></p>').join('') +
      '<p><button id="pilot-indir" type="button">Oturum kodunu üret ve kopyala</button> <span id="pilot-durum" class="muted"></span></p>';
    const satir = card.querySelector('.row-end'); card.insertBefore(kutu, satir);
    let kaydedildi = false;
    const kapat = document.getElementById('end-close');
    if (kapat) { const eski = kapat.onclick; kapat.onclick = (e) => { if (!kaydedildi) { document.getElementById('pilot-durum').textContent = 'Önce kodu üret ve Oğuzkan\'a gönder, sonra kapat.'; return; } eski(e); }; }
    const durum = document.getElementById('pilot-durum');
    document.getElementById('pilot-indir').onclick = async () => {
      const etiket = document.getElementById('pilot-etiket').value.trim();
      const geri = {}; SORULAR.forEach((q, i) => { geri[q[1]] = document.getElementById('pilot-q' + i).value.trim(); });
      const veri = { log: S9.EventLog.export(), etiket: etiket || null, geri };
      const kod = await kodla(veri);
      let kutu2 = document.getElementById('pilot-kod');
      if (!kutu2) { kutu2 = document.createElement('textarea'); kutu2.id = 'pilot-kod'; kutu2.readOnly = true; kutu2.rows = 4; kutu2.style.width = '100%'; kutu2.setAttribute('aria-label', 'Oturum kodu'); document.getElementById('pilot-durum').before(kutu2); }
      kutu2.value = kod; kutu2.focus(); kutu2.select();
      let kopya = false;
      try { await navigator.clipboard.writeText(kod); kopya = true; } catch (e) { try { kopya = document.execCommand('copy'); } catch (e2) { /* clipboard blocked */ } }
      // file too, where downloads work (opened locally); blocked frames ignore it
      try {
        const ad = ['sinyal09', etiket.replace(/[^\w\-çğıöşüÇĞİÖŞÜ]+/g, '_'), veri.log.session && veri.log.session.id].filter(Boolean).join('_') + '.json';
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(veri, null, 1)], { type: 'application/json' })); a.download = ad; a.click();
      } catch (e) { /* no download */ }
      kaydedildi = true;
      durum.textContent = kopya ? 'Kod kopyalandı: Oğuzkan\'a yapıştır.' : 'Kodu elle kopyala (Ctrl+C) ve Oğuzkan\'a yapıştır.';
    };
  };

  // Failed resume (S9.Devam.ekranBasarisiz): in the pilot the player is not locked out. Shows the stored reason, offers the saved
  // log as a code (so the reason reaches the project owner) and a fresh start (saved state is deleted). The real candidate build has no pilot.js.
  const Dv = S9.Devam;
  if (Dv && Dv.ekranBasarisiz) {
    const eskiB = Dv.ekranBasarisiz;
    Dv.ekranBasarisiz = function () {
      eskiB.apply(this, arguments);
      const card = document.querySelector('#endcard .t-card'); if (!card) return;
      let kayit = null; try { kayit = S9.Kayit.oku(); } catch (e) { /* unreadable */ }
      const neden = (kayit && kayit.bas && kayit.bas.basarisiz) || (kayit && kayit.bozuk && 'bozuk: ' + kayit.bozuk) || 'bilinmiyor';
      const kutu = document.createElement('div'); kutu.className = 't-info';
      kutu.innerHTML = '<p><b>Pilot:</b> sebep: <code>' + esc(neden) + '</code></p><p>Önce "Hata kodunu kopyala"ya bas ve kodu Oğuzkan\'a gönder, sonra "Baştan başla"ya bas (eski kayıt silinir).</p>' +
        '<p><button id="pilot-hata" type="button">Hata kodunu kopyala</button> <button id="pilot-yeni" type="button">Baştan başla</button> <span id="pilot-durum" class="muted"></span></p><textarea id="pilot-kod" readonly rows="3" style="width:100%;display:none"></textarea>';
      card.append(kutu);
      document.getElementById('pilot-hata').onclick = async () => {
        const veri = { log: { session: (kayit && kayit.bas && kayit.bas.oturum) || null, events: (kayit && kayit.olaylar) || [] }, etiket: 'HATA', geri: { neden, ham: kayit ? null : 'kayıt okunamadı', depo: (() => { try { return Object.keys(localStorage).filter((k) => /sinyal09/.test(k)).map((k) => k + ':' + localStorage[k].length); } catch (e) { return String(e); } })() } };
        const kod = await kodla(veri); const t = document.getElementById('pilot-kod'); t.style.display = 'block'; t.value = kod; t.select();
        let ok = false; try { await navigator.clipboard.writeText(kod); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) { /* blocked */ } }
        document.getElementById('pilot-durum').textContent = ok ? 'Kopyalandı.' : 'Kodu elle kopyala (Ctrl+C).';
      };
      document.getElementById('pilot-yeni').onclick = () => {
        try { Object.keys(localStorage).filter((k) => /^sinyal09\./.test(k)).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* storage blocked */ }
        location.reload();
      };
    };
  }
})(window.S9);
