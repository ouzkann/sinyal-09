import {CREW,INTRO,SCENARIOS,SECTORS,PUZZLES,byId,priorContext} from './story.js';
import {createSession,decisions,nextScene,currentStage,isComplete,present,commitDecision,puzzleSolved,transition,finish,talk,seal,inspectEnvelope} from './session.js';
import {World,SPAWN,entities} from './world.js';
import {createStore,SAVE_KEY,FINAL_KEY,SETTINGS_KEY,encodeSave,decodeSave} from './storage.js';
const $=id=>document.getElementById(id);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dialog=$('dialog');
let session=null,draft=null,saved=null,saveError=null,lastEnvelope=null,modalKind='',closing=null,returnFocus=null,saveTimer=null,dirty=false;
const store=createStore({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k)},message=>{$('storage-warning').textContent=message;$('storage-warning').hidden=false;});
let settings={reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,low:false,sound:false};
try{const s=JSON.parse(store.read(SETTINGS_KEY).value);if(s&&['reduced','low','sound'].every(k=>typeof s[k]==='boolean'))settings=s;}catch{/* Defaults remain visible. */}
const world=new World($('world'),{interact,onReady:item=>{
  const enabled=!!item;$('interact-button').disabled=!enabled;$('interact-button').classList.toggle('ready',enabled);
  $('interact-button').setAttribute('aria-label',enabled?'Etkileş: '+item.name:'Etkileş');
},onMove:()=>{dirty=true;},onArrival:()=>{radio('K-09','Konum hazır. Sağdaki Etkileş düğmesini veya E tuşunu kullan.');save();}});
applySettings();
function applySettings(){world.reduced=settings.reduced;world.low=settings.low;world.resize();}
function radio(name,text){$('radio-speaker').textContent=name;$('radio-text').textContent=text;}
function sound(){if(!settings.sound)return;try{const A=window.AudioContext||window.webkitAudioContext;const audio=new A();const osc=audio.createOscillator(),gain=audio.createGain();osc.frequency.value=440;gain.gain.setValueAtTime(.025,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.12);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.12);osc.onended=()=>audio.close();}catch{/* Visual feedback is always present. */}}
function save(){
  clearTimeout(saveTimer);if(!session||session.sessionType==='practice')return;
  const value={session,position:{...world.position},stage:currentStage(session),draft};
  if(store.write(SAVE_KEY,encodeSave(value))){saved=structuredClone(value);dirty=false;}
}
setInterval(()=>{if(dirty)save();},1500);
document.addEventListener('visibilitychange',()=>{if(document.hidden){world.resetInput();save();}});
addEventListener('pagehide',save);
addEventListener('blur',()=>world.resetInput());
function load(){
  const result=store.read(SAVE_KEY);
  try{saved=result.value?decodeSave(result.value):null;saveError=null;}catch(e){saveError=e.message;saved=null;}
  $('resume-button').hidden=!saved||isComplete(saved.session);
  $('menu-error').textContent=saveError?saveError+' Özgün yerel kayıt korunuyor; yeni oturumdan önce yedekleyebilirsin.':'';
  const last=store.read(FINAL_KEY).value;
  if(last){try{lastEnvelope=JSON.parse(last);inspectEnvelope(lastEnvelope).then(v=>{$('last-report-button').hidden=!v.ok||!v.complete;if(!v.ok){lastEnvelope=null;$('menu-error').textContent='Son karar dosyası bozulmuş; dışa aktarılmadı.';}}).catch(()=>{lastEnvelope=null;$('last-report-button').hidden=true;});}catch{lastEnvelope=null;$('menu-error').textContent='Son karar dosyası okunamıyor.';}}
}
function menu(){
  if(dialog.open)dialog.close();world.running=false;world.resetInput();world.talking=null;world.path=[];
  $('menu').hidden=false;$('masthead').inert=true;$('mission').inert=true;$('controls').inert=true;$('world').tabIndex=-1;load();
}
function play(){
  $('menu').hidden=true;$('masthead').inert=false;$('mission').inert=false;$('controls').inert=false;$('world').tabIndex=0;
  world.running=true;world.paused=false;world.blocked=dialog.open;refresh();$('world').focus();
}
function show(title,body,actions=[],{kind='',kicker='SİNYAL 09',onClose=null,talking=null}={}){
  modalKind=kind;closing=onClose;world.blocked=true;world.resetInput();world.talking=talking;
  $('dialog-title').textContent=title;$('dialog-kicker').textContent=kicker;$('dialog-body').innerHTML=body;$('dialog-actions').replaceChildren();
  for(const a of actions){const button=document.createElement('button');button.textContent=a.label;button.className=a.primary?'primary':'';if(a.id)button.id=a.id;if(a.disabled)button.disabled=true;button.addEventListener('click',a.fn);$('dialog-actions').append(button);}
  if(!dialog.open){returnFocus=document.activeElement;dialog.showModal();}
  $('dialog-title').focus();dialog.scrollTop=0;
}
function close(){dialog.close();}
dialog.addEventListener('close',()=>{const fn=closing;closing=null;modalKind='';world.talking=null;world.paused=false;world.blocked=false;world.resetInput();save();if(returnFocus?.isConnected&&!returnFocus.closest('[hidden]'))returnFocus.focus();else if(world.running)$('world').focus();fn?.();});
$('dialog-close').addEventListener('click',close);
function refresh(){
  if(!session)return;const stage=currentStage(session),sector=SECTORS[stage],done=decisions(session),next=nextScene(session);
  $('sector-name').textContent=sector.area;$('sector-label').textContent=`Sektör ${'ABCD'[stage]} · ${session.sessionType==='practice'?'Alıştırma':'Görev'}`;
  $('mission-title').textContent=sector.name;$('mission-description').textContent=sector.description;
  $('tasks').innerHTML=SCENARIOS.filter(s=>s.stage===stage).map(s=>`<li class="${done.some(d=>d.data.id===s.id)?'done':next?.id===s.id?'current':''}">${escape(s.station)}</li>`).join('');
  $('progress-label').textContent=session.sessionType==='practice'?'Alıştırma · kayıt değerlendirilmez':`${done.length} / 15 karar`;$('progress').value=done.length;
  $('mobile-goal').textContent=session.sessionType==='practice'?'Alıştırma · Filtre dolabını dene':`${sector.name} · ${next?.stage===stage?next.station:stage<3?'Sektör geçidi':'İletim tamamlandı'}`;
  $('route-button').textContent=next?.stage===stage?'Sıradaki konsola git':'Sektör geçidine git';$('route-button').disabled=isComplete(session);
}
function intro(done,index=0){
  const s=INTRO[index];show(s.title,`<p class="context">${escape(s.time)} · ${index+1} / ${INTRO.length}</p><p class="intro-copy">${escape(s.text)}</p><p class="small">Açılış zamanla ilerlemez. Aynı bilgi görev günlüğünde de bulunur.</p>`,[
    {label:'Sinematiği geç',fn:()=>{closing=done;close();}},
    {label:index===INTRO.length-1?'Göreve geç':'Devam et',primary:true,fn:()=>{if(index===INTRO.length-1){closing=done;close();}else intro(done,index+1);}}
  ],{kind:'intro',kicker:'Olay kaydı',onClose:done});
}
function newSession(practice=false){
  const code=$('candidate-code').value.trim()||'PILOT-001';
  const begin=()=>{
    try{
      if(!practice){const previous=store.read(SAVE_KEY).value;if(previous&&!store.write('s09:v11:previous',previous))throw new Error('Önceki oturum yedeklenemedi. Yeni oturum başlatılmadı.');}
      session=createSession({code,attempt:practice?1:store.attempt(code),type:practice?'practice':'assessment'});draft=null;world.setSession(session);save();
      if(practice){play();show('K-09 ile tanış',`<p>WASD veya yön tuşlarıyla yürü. Telefonda sol kontrolü sürükle. Bir konsola yaklaşınca sağdaki Etkileş düğmesi hafifçe aydınlanır.</p><p>Günlükten <b>Sıradaki konsola git</b> ile otomatik yürüyüşü de kullanabilirsin. Bu yardım ve konsol bulmacaları değerlendirilmez.</p><p>Filtre dolabında bir deneme kararı ver. Alıştırma, değerlendirme kaydını ve deneme sayısını değiştirmez.</p>`,[{label:'Alıştırmaya geç',primary:true,fn:close}],{kind:'practice'});}
      else intro(()=>{play();radio('Deniz · Operasyon','K-09 çevrimiçi. İlk iş filtre dolabı. Günlükte her konsolun konumu ve yürüyüş yardımı var.');});
    }catch(e){$('menu-error').textContent=e.message;}
  };
  if(practice){begin();return;}
  show('Göreve başlamadan',`<p>Güvenlik, ekip iletişimi, belirsizlik, kaynak paylaşımı ve koordinasyonla ilgili 15 karar vereceksin. Her kararın gerekli bilgileri aynı ekranda sunulur.</p><p>Oyun süren, hareketlerin, bulmaca yardımın ve gerekçe uzunluğun puanlanmaz. İstersen ara verebilir, gerekçe yazmadan ilerleyebilirsin.</p><p class="notice">Bu bir araştırma prototipidir. Karar dosyası otomatik işe alım kararı üretmez. Dosya bu cihazda tutulur; yalnız indirdiğinde ve kendin ilettiğinde paylaşılır. Çevrimdışı deneme sayısı doğrulanamaz.</p>${saved||saveError?'<p class="notice warning">Yeni oturum ayrı bir deneme olarak açılacak. Önceki yerel kayıt yedeğe alınacak. İstersen önce ara dosyanı indir.</p>':''}`, [
    ...(saved?[{label:'Önceki ara kaydı indir',fn:()=>downloadSession(saved.session)}]:[]),
    {label:'Vazgeç',fn:close},{label:'Görevi başlat',primary:true,fn:()=>{closing=null;begin();}}
  ],{kind:'disclosure'});
}
function resume(){
  load();if(!saved)return;session=structuredClone(saved.session);draft=saved.draft;world.setSession(session,saved.position);play();radio('K-09','Kayıt doğrulandı. Kaldığın yerden devam edebilirsin.');
  if(draft)openDecision(draft.id);
}
function route(id){if(!session)return;const target=id??(nextScene(session)?.stage===currentStage(session)?nextScene(session).id:'exit');if(dialog.open)close();if(world.goTo(target))radio('K-09','Otomatik yürüyüş başladı. Yön tuşu veya joystick ile kontrolü devralabilirsin.');}
function interact(){
  const item=world.nearest();if(!item)return;
  if(item.kind==='crew'){conversation(item.id);return;}
  if(item.kind==='exit'){
    show('Bir sonraki sektör',`<p>${escape(SECTORS[currentStage(session)].debrief)}</p>`,[{label:'Burada kal',fn:close},{label:'Geçidi kullan',primary:true,fn:()=>{transition(session);draft=null;world.setSession(session);save();refresh();radio('Deniz · Operasyon',SECTORS[currentStage(session)].description);close();}}],{kicker:'Sektör geçidi'});return;
  }
  const s=byId[item.id];
  if(s.puzzle&&!session.events.some(e=>e.type==='puzzle'&&e.data.id===s.id))openPuzzle(s);else openDecision(s.id);
}
function openPuzzle(scene){
  const puzzle=PUZZLES[scene.puzzle];let progress=0;
  show(puzzle.title,`<p>${escape(puzzle.instruction)}</p><div class="sequence" aria-hidden="true">${puzzle.answer.map(()=>'<span></span>').join('')}</div><p id="puzzle-status" role="status">0 / ${puzzle.answer.length} bağlantı hazır</p><div class="puzzle-keys">${puzzle.buttons.map((v,i)=>`<button data-puzzle="${i}">${escape(v)}</button>`).join('')}</div><p class="small">İstediğin kadar deneyebilirsin. Yardım kullanımı İK yorumuna katılmaz.</p>`,[
    {label:'Ekip yardımıyla tamamla',fn:()=>{puzzleSolved(session,scene.id,true);save();openDecision(scene.id);}}
  ],{kind:'puzzle',kicker:scene.station});
  document.querySelectorAll('[data-puzzle]').forEach(button=>button.addEventListener('click',()=>{
    if(Number(button.dataset.puzzle)!==puzzle.answer[progress]){progress=0;$('puzzle-status').textContent='Bağlantı sırası uyuşmadı. Baştan deneyebilirsin; referans yukarıda.';}
    else{progress++;$('puzzle-status').textContent=`${progress} / ${puzzle.answer.length} bağlantı hazır`;sound();}
    document.querySelectorAll('.sequence span').forEach((el,i)=>el.classList.toggle('filled',i<progress));
    if(progress===puzzle.answer.length){puzzleSolved(session,scene.id,false);save();openDecision(scene.id);}
  }));
}
function openDecision(id){
  const scene=byId[id];present(session,id);if(draft?.id!==id)draft={id,option:null,reason:''};save();
  show(scene.title,`<p class="context">${escape(priorContext(session,scene))}</p><div class="briefing"><b>Herkesin bildiği durum</b><p>${escape(scene.base)}</p></div><div class="voices">${scene.voices.map(([who,line])=>`<div class="voice"><b>${escape(CREW.find(c=>c.id===who).name)}</b><p>“${escape(line)}”</p></div>`).join('')}</div><fieldset class="options"><legend>Hangi planı uygulayalım?</legend>${scene.options.map(o=>`<label class="option"><input type="radio" name="decision" value="${o.id}" ${draft.option===o.id?'checked':''}><span><b>${escape(o.title)}</b>${escape(o.text)}</span></label>`).join('')}</fieldset><label class="reason-label" for="reason">Gerekçen <span class="small">· isteğe bağlı, otomatik puanlanmaz</span></label><textarea id="reason" maxlength="1200" rows="2">${escape(draft.reason)}</textarea><p class="small">Seçim, aşağıdaki düğmeyle onaylanana kadar değiştirilebilir. Pencereyi kapatırsan taslağın korunur.</p>`,[
    {label:'Kararı uygula',primary:true,id:'confirm-decision',disabled:!draft.option,fn:confirmDecision}
  ],{kind:'decision',kicker:`${SECTORS[scene.stage].area} · ${decisions(session).length+1} / 15`});
  document.querySelectorAll('input[name="decision"]').forEach(input=>input.addEventListener('change',()=>{draft.option=input.value;$('confirm-decision').disabled=false;save();}));
  $('reason').addEventListener('input',()=>{draft.reason=$('reason').value;save();});
}
function confirmDecision(){
  const plan=decisions(session).find(d=>d.data.id==='bandwidth')?.data.option;
  if(draft.id==='transmit'&&draft.option!==plan){
    show('Yayın planını değiştir',`<p>İlk plan: <b>${escape(byId.bandwidth.options.find(o=>o.id===plan).title)}</b></p><p>Yeni plan: <b>${escape(byId.transmit.options.find(o=>o.id===draft.option).title)}</b></p><p>Yeni kanal ölçümü ışığında bu değişikliği onaylıyor musun? İlk plan ve bu revizyon birlikte saklanacak. Plan değiştirmek otomatik olumsuz yorumlanmaz.</p>`,[{label:'Karara dön',fn:()=>openDecision('transmit')},{label:'Plan değişikliğini onayla',primary:true,fn:()=>applyDecision(true)}],{kind:'revision'});
  }else applyDecision(false);
}
function applyDecision(revised){
  const {id,option}=draft;commitDecision(session,{...draft,revisionConfirmed:revised});draft=null;save();refresh();sound();
  if(session.sessionType==='practice'){
    show('Alıştırma tamamlandı',`<p>${escape(byId[id].options.find(o=>o.id===option).result)}</p><p>Bu seçim değerlendirme oturumuna eklenmedi. Artık kontrolleri ve karar ekranını biliyorsun.</p>`,[{label:'Ana menüye dön',primary:true,fn:()=>{closing=menu;close();}}],{kind:'practice-end',onClose:menu});return;
  }
  if(id==='transmit'){
    finish(session);save();seal(session).then(envelope=>{lastEnvelope=envelope;store.write(FINAL_KEY,JSON.stringify(envelope));}).catch(()=>radio('Kayıt','Dosya özeti üretilemedi. Ara kayıt bu tarayıcıda tutuluyor.'));
    ending();return;
  }
  const result=byId[id].options.find(o=>o.id===option).result;radio(CREW.find(c=>c.id===byId[id].voices[0][0]).name,result);
  show('Plan uygulanıyor',`<p class="outcome">${escape(result)}</p><p>${nextScene(session)?.stage===currentStage(session)?'Ekip sıradaki konsolu hazırlıyor. Günlükten ilerleyişini görebilirsin.':escape(SECTORS[currentStage(session)].debrief)}</p>`,[{label:'Göreve dön',primary:true,fn:close}],{kind:'result',kicker:byId[id].station});
}
function ending(){
  world.running=false;const last=decisions(session).at(-1);const result=byId.transmit.options.find(o=>o.id===last.data.option).result;
  show('Bir yanıt geldi.',`<p class="outcome">“İstasyon 09, sizi duyuyoruz.”</p><p>${escape(result)}</p><div class="voices"><div class="voice"><b>Ece</b><p>Herkesin yerini biliyoruz. Şimdi beklerken birbirimizi izleyelim.</p></div><div class="voice"><b>Mert</b><p>K-09, şu fan sesini duyuyor musun? Bu kez çalışıyor.</p></div></div><p class="notice">15 kararın ve sunulan bilgiler kaydedildi. Bu bir başarı puanı değildir. Karar dosyanı indirip süreç sorumlusuna kendin iletebilirsin.</p>`,[{label:'Karar dosyasını indir',primary:true,fn:()=>downloadSession(session)},{label:'Karar günlüğünü aç',fn:journal},{label:'Ana menü',fn:()=>{closing=menu;close();}}],{kind:'ending',kicker:'Görev tamamlandı',onClose:menu});
}
async function downloadSession(value){
  try{const envelope=await seal(value);download(JSON.stringify(envelope,null,2),`SINYAL09_${value.candidateCode}_${value.sessionId.slice(0,8)}${isComplete(value)?'':'_ARA'}.json`);}catch(e){radio('Kayıt','Dosya hazırlanamadı: '+e.message);}
}
function download(text,name){const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function portrait(c){return `<svg class="portrait" viewBox="0 0 16 20" aria-hidden="true"><path fill="${c.color}" d="M3 10h10v8H3z"/><path fill="#edc5a0" d="M4 2h8v9H4z"/><path fill="${c.hair}" d="M3 1h10v4H3zM3 3h2v6H3z"/><path fill="#14232c" d="M4 18h3v2H4zm5 0h3v2H9zM5 7h2v1H5zm4 0h2v1H9z"/></svg>`;}
function crewMenu(){
  if(!session)return;show('Mürettebat hattı',`<p>Herkes kendi istasyonunda çalışıyor. Birini aradığında yalnız onun işi duraklar; diğerleri devam eder.</p><div class="crew-list">${CREW.map(c=>`<button data-crew="${c.id}">${portrait(c)}<span><b>${c.name}</b><small>${c.role}</small></span></button>`).join('')}</div>`,[],{kind:'crew'});
  document.querySelectorAll('[data-crew]').forEach(b=>b.addEventListener('click',()=>conversation(b.dataset.crew)));
}
function conversation(id){const c=CREW.find(c=>c.id===id),line=talk(session,id);save();show(c.name,`<p class="context">${escape(c.role)}</p><p class="outcome">“${escape(line)}”</p><p class="small">Bu bilgi ilgili karar ekranında da sunulur. Görüşme sayısı değerlendirilmez.</p>`,[{label:'İşine dönebilirsin',primary:true,fn:close},{label:'Başka birini ara',fn:crewMenu}],{kind:'conversation',kicker:'Ekip görüşmesi',talking:id});}
function map(){
  const scale=10;let svg='<svg class="map-preview" viewBox="0 0 250 170" role="img" aria-label="Sektör planı: yeşil kare K-09, açık kareler konsol, gri kareler mürettebat, sağ açıklık geçit.">';
  world.map.forEach((row,y)=>row.forEach((wall,x)=>{if(wall)svg+=`<rect x="${x*scale}" y="${y*scale}" width="10" height="10" fill="#5e747c"/>`;}));
  for(const e of world.items)svg+=`<rect x="${e.x*scale-3}" y="${e.y*scale-3}" width="6" height="6" fill="${e.kind==='crew'?'#97acb3':e.kind==='exit'?'#e8bd82':'#d8e6e0'}"/>`;
  svg+=`<rect x="${world.position.x*scale-3}" y="${world.position.y*scale-3}" width="6" height="6" fill="#81e7ae"/></svg>`;return svg;
}
function journal(){
  if(!session)return;const next=nextScene(session),stage=currentStage(session),complete=isComplete(session);
  show('Görev günlüğü',`${!complete?`<p><b>Sıradaki durak:</b> ${escape(next?.stage===stage?next.station:'Sektör geçidi')}</p>${map()}<p class="map-key">Yeşil: K-09 · Açık: konsollar · Gri: mürettebat · Sarı: geçit</p>`:''}<details><summary>Olayın başlangıcı</summary>${INTRO.map(s=>`<p><b>${escape(s.title)}</b><br>${escape(s.text)}</p>`).join('')}</details><h3>Uyguladığın planlar</h3>${decisions(session).length?`<ol class="journal-list">${decisions(session).map(e=>`<li><b>${escape(byId[e.data.id].title)}</b><p>${escape(byId[e.data.id].options.find(o=>o.id===e.data.option).result)}</p></li>`).join('')}</ol>`:'<p>Henüz bir karar uygulanmadı.</p>'}`, [
    ...(!complete?[{label:'Sıradaki konsola git',primary:true,fn:()=>route()}]:[]),
    {label:complete?'Karar dosyasını indir':'Ara kaydı indir',fn:()=>downloadSession(session)},
    {label:complete?'Finale dön':'Göreve dön',fn:complete?ending:close}
  ],{kind:'journal',onClose:complete?menu:null});
}
function settingsView(paused=false){
  world.paused=paused;
  show(paused?'Göreve ara ver':'Deneyim ayarları',`<p>${paused?'İlerlemen kaydedilir. Okuma süresi ve ara vermek değerlendirilmez.':'Tercihlerin karar yorumunu etkilemez.'}</p><label class="settings-row"><input type="checkbox" id="setting-reduced" ${settings.reduced?'checked':''}> Animasyonu azalt</label><label class="settings-row"><input type="checkbox" id="setting-low" ${settings.low?'checked':''}> Düşük çözünürlük</label><label class="settings-row"><input type="checkbox" id="setting-sound" ${settings.sound?'checked':''}> Kısa işlem sesleri</label><p class="small">Tüm bilgiler yazılıdır. Ses, karar veya görev bilgisi taşımaz. Masaüstü: WASD / yön tuşları, E / boşluk, Shift. Esc pencereyi kapatır veya ara verir.</p>`,[
    {label:paused?'Göreve dön':'Kapat',primary:true,fn:close},
    ...(paused?[{label:'Ara kaydı indir',fn:()=>downloadSession(session)},{label:'Ana menü',fn:()=>{save();closing=menu;close();}}]:[]),
    {label:'Bu cihazdaki V11 kayıtlarını sil',fn:deleteData}
  ],{kind:'settings'});
  for(const key of ['reduced','low','sound'])$('setting-'+key).addEventListener('change',e=>{settings[key]=e.target.checked;store.write(SETTINGS_KEY,JSON.stringify(settings));applySettings();});
}
function deleteData(){show('Yerel kayıtları sil',`<p>Bu tarayıcıdaki V11 oturumu, son karar dosyası, önceki oturum yedeği ve deneme sayaçları silinecek. İndirdiğin dosyalar ve eski sürümler etkilenmez.</p>`,[{label:'Vazgeç',fn:()=>settingsView(world.running)},{label:'V11 kayıtlarını sil',fn:()=>{try{Object.keys(localStorage).filter(k=>k.startsWith('s09:v11:')&&k!==SETTINGS_KEY).forEach(k=>localStorage.removeItem(k));session=null;saved=null;lastEnvelope=null;draft=null;$('last-report-button').hidden=true;closing=menu;close();}catch{$('storage-warning').hidden=false;$('storage-warning').textContent='Yerel kayıtlar silinemedi.';}}}],{kind:'delete'});}
$('start-button').onclick=()=>newSession();$('practice-button').onclick=()=>newSession(true);$('resume-button').onclick=resume;
$('intro-button').onclick=()=>intro(()=>{});$('last-report-button').onclick=()=>{if(lastEnvelope)download(JSON.stringify(lastEnvelope,null,2),`SINYAL09_${lastEnvelope.payload.candidateCode}_SON.json`);};
$('menu-settings').onclick=()=>settingsView();$('pause-button').onclick=()=>{save();settingsView(true);};$('crew-button').onclick=crewMenu;$('journal-button').onclick=journal;$('route-button').onclick=()=>route();$('interact-button').onclick=interact;
$('home-link').onclick=e=>{e.preventDefault();save();settingsView(true);};
addEventListener('keydown',e=>{
  if(e.target instanceof HTMLElement&&e.target.matches('input,textarea,select'))return;
  if(dialog.open)return;
  if(!world.running)return;
  if(e.key==='Escape'){e.preventDefault();save();settingsView(true);return;}
  const key=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(key)){e.preventDefault();world.keys.add(key);}
  if((key==='e'||key===' ')&&!e.repeat&&!e.target.closest?.('button')){e.preventDefault();interact();}
});
addEventListener('keyup',e=>world.keys.delete(e.key.toLowerCase()));
const joystick=$('joystick');let pointer=null;
function moveStick(e){const r=joystick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,max=r.width*.3,d=Math.hypot(dx,dy),factor=d>max?max/d:1;world.stick={x:dx*factor/max,y:dy*factor/max};$('stick').style.transform=`translate(${dx*factor}px,${dy*factor}px)`;}
joystick.addEventListener('pointerdown',e=>{if(dialog.open)return;e.preventDefault();pointer=e.pointerId;joystick.setPointerCapture(pointer);moveStick(e);});
joystick.addEventListener('pointermove',e=>{if(e.pointerId===pointer)moveStick(e);});
for(const name of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(name,()=>{pointer=null;world.stick={x:0,y:0};$('stick').style.transform='';});
// Read-only diagnostics for reproducible visual/input tests. No state-changing shortcuts.
Object.defineProperty(window,'S09Inspect',{value:()=>({position:{...world.position},stage:world.stage,work:{...world.work},talking:world.talking,walking:world.moving,routeLength:world.path.length,modal:modalKind,ready:world.nearest()?.id??null,decisions:session?decisions(session).length:0,sessionType:session?.sessionType,reduced:world.reduced}),writable:false});
menu();
