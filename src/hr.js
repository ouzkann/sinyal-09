import {SCENARIOS,SECTORS,CREW,byId,RUBRIC_VERSION} from './story.js';
import {parseReport,decisions,seal,canonical} from './session.js';
import {analyze,DIMENSIONS,comparable} from './rubric.js';
import {syntheticReport} from './synthetic.js';
const $=id=>document.getElementById(id);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let current=null,analysis=null,legacy=null,second=null,view='overview',filter='all',selected=null,notes='',request=0,validation=null;
const content=$('content');
function status(text,error=false){$('import-status').textContent=text;$('import-status').className=error?'error-text':'';}
async function loadText(text){
  const token=++request;status('Dosya doğrulanıyor…');
  try{
    const result=await parseReport(text);if(token!==request)return;
    current=null;analysis=null;legacy=null;selected=null;second=null;notes='';validation=result.validation;
    if(result.legacy){legacy=result.data;status('V10.0 arşivi açıldı. V11 ile karşılaştırılamaz.',true);}
    else if(!result.validation.ok){status('Dosya reddedildi. Geçersiz kayıttan davranış yorumu üretilmedi.',true);}
    else{
      current=result.data;analysis=analyze(current);
      try{notes=localStorage.getItem('s09:v11:hr-note:'+current.sessionId)??'';}catch{status('Yerel not deposuna erişilemiyor. Notlarını dışa aktar.');}
      status((current.synthetic?'SENTETİK TEST VERİSİ · ':'')+'Dosya bütünlüğü ve olay sırası tutarlı. Bu kontrol kimliği veya dosyanın özgünlüğünü doğrulamaz.');
    }
    view='overview';filter='all';render();
  }catch(e){if(token!==request)return;current=null;analysis=null;legacy=null;validation={ok:false,errors:[e.message]};status('Dosya açılamadı: '+e.message,true);render();}
}
async function readFile(file,compare=false){
  if(!file)return;if(file.size>2_000_000){status('Dosya en fazla 2 MB olabilir.',true);return;}
  if(!compare){await loadText(await file.text());return;}
  try{const result=await parseReport(await file.text());if(result.legacy||!result.validation.ok)throw new Error('İkinci dosya geçerli V11 oturumu olmalı.');second=result.data;render();}catch(e){second=null;status(e.message,true);render();}
}
$('report-file').addEventListener('change',e=>{readFile(e.target.files[0]);e.target.value='';});
document.querySelectorAll('[data-demo]').forEach(b=>b.addEventListener('click',async()=>loadText(JSON.stringify(await syntheticReport(b.dataset.demo)))));
$('print-button').onclick=()=>window.print();$('hr-home').onclick=e=>{e.preventDefault();view='overview';render();};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;selected=null;render();});
const titles={overview:'Kanıt özeti',trace:'Karar dosyası',timeline:'Olay geçmişi',notes:'Mülakat notları',compare:'İki oturumu incele',method:'Yöntem ve sınırlar'};
function warning(){
  if(!current)return '';const messages=[];
  if(current.synthetic)messages.push('SENTETİK VERİ: Bu kayıt gerçek bir adaya ait değildir.');
  if(!analysis.validation.complete)messages.push('Ara kayıt: henüz verilmeyen kararlar yokluk olarak gösterilir; sıfır veya olumsuz yorum değildir.');
  if(current.sessionType==='practice')messages.push('Alıştırma oturumu: değerlendirme veya karşılaştırma için kullanılmaz.');
  if(current.attempt>1)messages.push(`Tekrar denemesi (${current.attempt}): ilk oturumlarla karşılaştırılmaz. Çevrimdışı sayaç tek deneme garantisi vermez.`);
  return messages.length?`<p class="status warn">${messages.map(escape).join('<br>')}</p>`:'';
}
function render(){
  $('page-title').textContent=titles[view];
  $('subtitle').textContent=current?`${current.candidateCode} · ${current.synthetic?'Sentetik oturum':current.sessionType==='practice'?'Alıştırma':'Değerlendirme'} · ${current.version} · ${RUBRIC_VERSION}`:'Bir oturum açarak adayın kararlarını ve o anda sunulan bilgileri incele.';
  document.querySelectorAll('[data-view]').forEach(b=>{if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  if(view==='method'){method();return;}
  if(legacy){legacyView();return;}
  if(!current){
    content.innerHTML=validation&&!validation.ok?`<div class="status error"><h2>Bu kayıt yorumlanamaz</h2><ul>${validation.errors.map(e=>`<li>${escape(e)}</li>`).join('')}</ul><p>Özgün dosyayı yeniden indirip açabilirsin. Eksik veya bozuk kayıt bir aday özelliği değildir.</p></div>`:`<div class="overview-grid"><section class="panel"><h2>Kararın arkasındaki bilgi</h2><p>Bir dosya açtığında her tercih, o anda sunulan durum bilgisi ve ekip görüşleriyle birlikte gösterilir.</p><p>Önce eksik kanıtı ve oturum türünü kontrol et; sonra kararın gerekçesini mülakatta aç.</p></section><section class="panel"><h2>Beş inceleme alanı</h2><ul class="fact-list">${Object.values(DIMENSIONS).map(d=>`<li>${d.name} · ${d.ids.length} fırsat</li>`).join('')}</ul><p class="legend-note">15 ortak karar, alanlar arasında örtüşür. Bu sayılar bağımsız test sayısı değildir.</p></section></div>`;
    return;
  }
  if(view==='overview')overview();if(view==='trace')trace();if(view==='timeline')timeline();if(view==='notes')notesView();if(view==='compare')comparison();
  bindDetails();
}
function overview(){
  const n=analysis.trace.length;
  content.innerHTML=warning()+`<div class="session-strip"><div class="lead"><small>Kaydedilen karar</small><b>${n} / 15</b></div><div><small>Oturum</small><b>${analysis.validation.complete?'Tamamlandı':'Devam ediyor'}</b></div><div><small>Deneme</small><b>${current.attempt}</b></div><div><small>Rubrik</small><b>pilot-r3</b></div></div><div class="overview-grid"><section class="panel"><h2>Hangi alanda ne kadar kanıt var?</h2>${analysis.dimensions.map(d=>`<div class="coverage-row"><button data-dimension="${d.id}">${d.name}</button><span class="count">${d.count} / ${d.total}</span><div class="coverage-track" role="img" aria-label="${d.name}: ${d.count} / ${d.total} karar"><i style="width:${d.count/d.total*100}%"></i></div></div>`).join('')}<p class="legend-note">Çubuklar yalnız kanıt kapsamıdır; yetkinlik puanı değildir. Bir karar birden fazla alanda yer alabilir.</p></section><section class="panel"><h2>İncelemeye nereden başlamalı?</h2><ul class="review-list"><li><b>Bilgi erişimi</b><p>${current.events.filter(e=>e.type==='presented').length} ortak durum sunumu olay iziyle eşleşti. “Sunuldu”, adayın okuduğu veya anladığı anlamına gelmez.</p></li><li><b>Yayın planı</b><p>${analysis.revisions.length?'Yeni kanal bilgisi sonrası açık plan revizyonu var. İlk ve son plan birlikte incelenmeli.':'Kaydedilmiş açık revizyon yok. Planı korumak tek başına olumlu veya olumsuz değildir.'}</p></li><li><b>Mülakatta aç</b><p>${n?escape(analysis.trace.at(-1).question):'Henüz karar kaydı yok. Sonuç çıkarmak için kanıt bekleniyor.'}</p><button class="text-button" id="open-notes">Mülakat notlarına geç</button></li></ul></section></div><section class="evidence-detail"><h2>Karar izinden örnekler</h2><table class="trace-table"><thead><tr><th>Durum</th><th>Gözlenen tercih</th><th>Kanıt</th></tr></thead><tbody>${analysis.trace.slice(-3).map(row).join('')||'<tr><td colspan="3">Henüz karar yok.</td></tr>'}</tbody></table></section><p class="status">${escape(analysis.limitation)}</p>`;
  document.querySelectorAll('[data-dimension]').forEach(b=>b.onclick=()=>{filter=b.dataset.dimension;view='trace';render();});
  $('open-notes').onclick=()=>{view='notes';render();};
}
function row(t){return `<tr><td>${escape(t.title)}<br><small>${escape(SECTORS[t.stage].area)}</small></td><td>${escape(t.observation)}</td><td><button data-detail="${t.id}" aria-label="${escape(t.title)} kararını incele">İncele</button></td></tr>`;}
function bindDetails(){document.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>{view='trace';selected=b.dataset.detail;render();$('detail-title')?.focus();});}
function trace(){
  if(selected){detail();return;}
  const list=analysis.trace.filter(t=>filter==='all'||t.dimensions.includes(filter));
  content.innerHTML=warning()+`<div class="trace-tools"><label for="dimension-filter">İnceleme alanı</label><select id="dimension-filter"><option value="all">Bütün kararlar</option>${Object.entries(DIMENSIONS).map(([k,d])=>`<option value="${k}" ${filter===k?'selected':''}>${d.name}</option>`).join('')}</select><span>${list.length} karar</span></div>${filter!=='all'?`<p class="status">${escape(DIMENSIONS[filter].limit)}</p>`:''}<table class="trace-table"><thead><tr><th>Durum</th><th>Gözlenen tercih</th><th>Kanıt</th></tr></thead><tbody>${list.map(row).join('')||'<tr><td colspan="3">Bu alanda henüz kanıt yok. Eksiklik olumsuz puan değildir.</td></tr>'}</tbody></table>`;
  $('dimension-filter').onchange=e=>{filter=e.target.value;render();};
}
function detail(){
  const t=analysis.trace.find(t=>t.id===selected);if(!t){selected=null;trace();return;}
  const scene=byId[t.id];
  content.innerHTML=warning()+`<div class="detail-header"><h2 id="detail-title" tabindex="-1">${escape(t.title)}</h2><button id="back-trace">Listeye dön</button></div><p class="muted">${escape(SECTORS[t.stage].area)} · Olay ${t.seq}</p><div class="context-box"><h3>Sunulan ortak bilgi</h3><p>${escape(t.presentation.data.information.base)}</p><p class="muted">Önceki kararın bağlamı: ${escape(t.presentation.data.context)}</p>${t.presentation.data.information.voices.map(([who,line])=>`<p><b>${CREW.find(c=>c.id===who).name}:</b> ${escape(line)}</p>`).join('')}</div><div class="two-col"><section class="panel"><h3>Adayın tercihi</h3><p><b>${escape(t.choice.title)}</b><br>${escape(t.choice.text)}</p><h3>İsteğe bağlı gerekçe</h3><p class="quote">${escape(t.reason||'Gerekçe yazılmadı. Bu durum olumsuz kanıt değildir.')}</p><h3>Oyundaki sonuç</h3><p>${escape(t.choice.result)}</p></section><section class="panel"><h3>Rubrik yorumu</h3><div class="rubric-line"><b>Gözlenen davranış tercihi</b>${escape(t.observation)}</div><div class="rubric-line"><b>Bedel / karşıt kanıt arayışı</b>${escape(t.tradeoff)} Bu bedelin nasıl izlendiği oyun seçimiyle doğrulanamaz.</div><div class="rubric-line"><b>Olası iş bağlantısı</b>${escape(t.job)}</div><div class="rubric-line"><b>Mülakatta doğrula</b>${escape(t.question)}</div></section></div><details class="context-box"><summary>Diğer makul seçenekler</summary>${scene.options.filter(o=>o.id!==t.choice.id).map(o=>`<p><b>${escape(o.title)}</b><br>${escape(o.text)}<br><small>${escape(o.result)}</small></p>`).join('')}</details><p class="status">Tek seçimden kişilik, dürüstlük, iş başarısı veya genel yetkinlik düzeyi çıkarılamaz. Gözlem, seçilen metinle sınırlıdır.</p>`;
  $('back-trace').onclick=()=>{selected=null;render();};
}
function timeline(){
  const names={presented:'Ortak bilgi sunuldu',puzzle:'Konsol hazırlandı',decision:'Karar uygulandı',transition:'Sektör değişti',dialogue:'Ekip görüşmesi',revision:'Yayın planı değiştirildi',complete:'Görev tamamlandı'};
  content.innerHTML=warning()+`<p class="status">Zamanlar yalnız olay izidir; süreler ve görüşme sayısı puanlanmaz. Saatler cihaz saatine dayanır.</p><ol class="timeline">${current.events.map(e=>{
    let text='';const d=e.data;
    if(e.type==='presented')text=byId[d.id].title+' · Ortak bilgi ve iki ekip görüşü sunuldu.';
    if(e.type==='decision')text=byId[d.id].title+' · '+byId[d.id].options.find(o=>o.id===d.option).title;
    if(e.type==='puzzle')text=byId[d.id].station+' · '+(d.assisted?'Ekip yardımı kullanıldı.':'Konsol sırayla tamamlandı.')+' Değerlendirme dışı.';
    if(e.type==='dialogue')text=CREW.find(c=>c.id===d.who).name+': '+d.text;
    if(e.type==='transition')text=SECTORS[d.from].name+' → '+SECTORS[d.to].name;
    if(e.type==='revision')text=byId.bandwidth.options.find(o=>o.id===d.from).title+' → '+byId.transmit.options.find(o=>o.id===d.to).title+'. Yeni bilgi: '+d.newInformation;
    if(e.type==='complete')text='Son iletim uygulandı. Bu bir başarı veya yetkinlik puanı değildir.';
    return `<li><b>${names[e.type]}</b><time datetime="${escape(e.at)}">${escape(e.at)}</time><p>${escape(text)}</p></li>`;
  }).join('')}</ol>`;
}
function notesView(){
  content.innerHTML=warning()+`<div class="two-col"><section class="panel"><h2>Somut takip soruları</h2><ul class="review-list">${analysis.trace.slice(-5).map(t=>`<li><button class="text-button" data-detail="${t.id}">${escape(t.title)}</button><p>${escape(t.question)}</p></li>`).join('')||'<li>Henüz karar kaydı yok.</li>'}</ul></section><section class="panel notes-field"><h2>Değerlendirici notları</h2><p>Yorumunu gözlemden ayır. Bir seçimin bedelini adayın nasıl ele aldığını görüşmeyle doğrula.</p><label for="review-notes">Gözlem, alternatif açıklama ve mülakat sonucu</label><textarea id="review-notes" maxlength="12000">${escape(notes)}</textarea><p id="note-status" class="muted">Notlar bu tarayıcıda oturum kimliğine bağlı saklanır. Ortak cihazda dışa aktardıktan sonra temizle.</p><div class="actions"><button id="export-review" class="primary">İncelemeyi indir</button><button id="clear-notes">Notları temizle</button></div></section></div>`;
  $('review-notes').oninput=e=>{notes=e.target.value;try{localStorage.setItem('s09:v11:hr-note:'+current.sessionId,notes);$('note-status').textContent='Notlar bu cihazda kaydedildi.';}catch{$('note-status').textContent='Notlar kaydedilemedi. İncelemeyi indirerek koru.';}};
  $('export-review').onclick=async()=>{const envelope=await seal(current);download({format:'s09-review-1',rubric:RUBRIC_VERSION,sourceSessionId:current.sessionId,sourceDigest:envelope.integrity.digest,synthetic:current.synthetic,createdAt:new Date().toISOString(),notes,trace:analysis.trace.map(({presentation,...rest})=>rest),limitations:analysis.limitation},`SINYAL09_INCELEME_${current.candidateCode}.json`);};
  $('clear-notes').onclick=()=>{if(!confirm('Bu oturuma ait değerlendirici notları bu cihazdan silinsin mi?'))return;try{localStorage.removeItem('s09:v11:hr-note:'+current.sessionId);notes='';render();}catch{status('Notlar silinemedi.',true);}};
}
function download(data,name){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function comparison(){
  const allowed=second&&comparable(current,second);
  content.innerHTML=warning()+`<p>Yan yana inceleme aynı senaryo ve rubrik sürümündeki tamamlanmış ilk değerlendirme oturumları içindir. Sıralama, toplam puan veya kabul/ret sonucu üretilmez.</p><label for="compare-file">İkinci V11 karar dosyası</label><p><input id="compare-file" type="file" accept=".json,application/json"></p>${second?allowed?`<p class="status">Sürüm ve kayıt koşulları eşleşiyor. Bu, ölçüm eşdeğerliği veya psikometrik geçerlik kanıtı değildir.</p><div class="comparison">${[current,second].map(s=>`<article><h2>${escape(s.candidateCode)}</h2>${analyze(s).trace.map(t=>`<h3>${escape(t.title)}</h3><p>${escape(t.observation)}</p><p class="muted">${escape(t.tradeoff)}</p>`).join('')}</article>`).join('')}</div>`:'<p class="status warn">Karşılaştırma açılmadı. İki ayrı, tamamlanmış ilk değerlendirme; aynı senaryo/rubrik ve aynı sentetik/gerçek veri türü gerekir. Tekrar, alıştırma, ara kayıt ve aynı oturum birlikte karşılaştırılmaz.</p>':'<p class="empty">İkinci dosya henüz açılmadı.</p>'}`;
  $('compare-file').onchange=e=>readFile(e.target.files[0],true);
}
function legacyView(){
  content.innerHTML=`<p class="status warn">V10.0 arşiv görünümü · pilot-r2. Bu dosyanın özgünlüğü doğrulanmadı. V11 puanı veya V11 karşılaştırması üretilmez. Eski panel, korunan referans paketindedir.</p><h2>Eski karar kayıtları</h2><p>${legacy.observations.length} kayıt · ${escape(legacy.candidateCode??'Kod yok')}</p><ol class="journal-list">${legacy.observations.map(o=>`<li><h3>${escape(byId[o.id]?.title??o.id)}</h3><p>${escape(o.base)}</p><p><b>${escape(o.label)}</b></p><p class="quote">${escape(o.reason??'')}</p></li>`).join('')}</ol>`;
}
function method(){
  content.innerHTML=`<article class="method"><h2>Karar kanıtı, kişilik hükmü değil</h2><p>Oyun, güvenlik, iletişim, belirsizlik, kaynak ve koordinasyonla ilgili sınırlı tercih örnekleri toplar. Diğer mülakat ve teknik değerlendirmelerle birlikte incelenir. Otomatik işe alım kararı vermez.</p><h2>Yeni rubrik: pilot-r3-qualitative</h2><p>V10.0’daki kolayca fark edilen “iyi / kötü” cevaplar, makul bedeller taşıyan seçeneklerle yeniden yazıldı. Bu nedenle eski sayısal ağırlıklar ve toplam puan taşınmadı. V11, beş alanda kanıt sayısı, gözlenen tercih, bedel, olası iş bağlantısı ve somut takip sorusu sunar. Sabit rubrik bu oturum içinde düzenlenemez; değişiklik yeni rubrik ve senaryo sürümü gerektirir.</p><h2>Fırsat ve bilgi eşdeğerliği</h2><p>Her aday aynı sıradaki 15 kararın temel bilgisini ve iki ekip görüşünü görür. Görüşmelerde değerlendirme için gerekli gizli bilgi bulunmaz. Önceki kararın sonucu bağlam olarak kaydedilir; farklı yollar aynı sonuçları üretmek zorunda değildir. Okuma veya anlama doğrulanmış sayılmaz.</p><h2>Değerlendirme dışı</h2><p>Hız, oyun süresi, cihaz, yürüyüş yardımı, konsol bulmacası yardımı, gerekçe uzunluğu, görüşme sayısı ve finalin mutlu görünmesi yorum puanına girmez. Gerekçe yazmamak eksik yetkinlik değildir.</p><h2>Dosyanın sınırları</h2><p>Olay sırası, sunulan metinler, kararlar, revizyon ve SHA-256 özeti kontrol edilir. Dosyayı değiştiren kişi özeti de yeniden üretebilir. İmza, güvenilir sunucu saati, kimlik doğrulama, erişim kontrolü veya tek deneme güvencesi yoktur. Yerel İK panelinin ayrı dosya olması yetkilendirme sağlamaz.</p><h2>Pilot öncesi gerekenler</h2><p>İş analizi ve uzman senaryo incelemesi; gönüllü kullanılabilirlik çalışması; puanlayıcılar arası uyum; farklı cihaz ve aday gruplarında erişim; veri minimizasyonu ve saklama planı. Geçerlik, güvenirlik ve adalet sonuçları henüz elde edilmedi. Gerçek Android/iOS ve gerçek kullanıcı testleri ayrıca yapılmalıdır.</p><h2>Kaynak boyutundaki beş fırsat</h2><ul class="fact-list"><li>Batarya: eşzamanlı hedefler ve yedek kapasite.</li><li>Sigorta: tek parça ve sistem bağımlılığı.</li><li>Soğutucu: ilişkili riskler ve kısmi hizmet.</li><li>Yaşam desteği: asgari taban ve dönüşümlü tahsis.</li><li>Bant genişliği: sabit kapasite ve alıcı bilgi ihtiyacı.</li></ul><p>Örtüşme vardır. Bu kuramsal ayrım, beş bağımsız ölçüm veya doğrulanmış faktör yapısı değildir.</p></article>`;
}
render();
