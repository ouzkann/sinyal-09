import {VERSION,SCHEMA,SCENARIO_VERSION,RUBRIC_VERSION,SCENARIOS,byId,information,priorContext,CREW} from './story.js';

export function canonical(value){
  if(Array.isArray(value)) return '['+value.map(canonical).join(',')+']';
  if(value!==null&&typeof value==='object') return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  return JSON.stringify(value);
}
export const decisions = session => session.events.filter(e=>e.type==='decision');
export const nextScene = session => SCENARIOS[decisions(session).length] ?? null;
export const currentStage = session => session.events.filter(e=>e.type==='transition').length;
export const isComplete = session => session.events.at(-1)?.type==='complete';
export function createSession({code,attempt=1,type='assessment',synthetic=false,now=new Date().toISOString(),id=crypto.randomUUID()}){
  if(!/^[\p{L}\p{N}_-]{1,30}$/u.test(code)) throw new Error('Aday kodu 1–30 harf, rakam, tire veya alt çizgi içermeli.');
  if(!['assessment','practice'].includes(type)||!Number.isSafeInteger(attempt)||attempt<1) throw new Error('Oturum bilgisi geçersiz.');
  return {schema:SCHEMA,version:VERSION,scenarioVersion:SCENARIO_VERSION,rubricVersion:RUBRIC_VERSION,
    sessionId:id,candidateCode:code,sessionType:type,attempt,synthetic,startedAt:now,events:[]};
}
export function append(session,type,data={},now=new Date().toISOString()){
  if(isComplete(session)) throw new Error('Tamamlanmış oturum değiştirilemez.');
  const at=now<(session.events.at(-1)?.at??session.startedAt)?(session.events.at(-1)?.at??session.startedAt):now;
  session.events.push({seq:session.events.length+1,at,type,data:structuredClone(data)});
}
export function present(session,id){
  const scene=nextScene(session);
  if(!scene||scene.id!==id||scene.stage!==currentStage(session)) throw new Error('Bu karar henüz kullanılamaz.');
  const lastDecisionSeq=decisions(session).at(-1)?.seq??0;
  if(!session.events.some(e=>e.type==='presented'&&e.data.id===id&&e.seq>lastDecisionSeq))
    append(session,'presented',{id,stage:scene.stage,information:information(scene),context:priorContext(session,scene)});
}
export function puzzleSolved(session,id,assisted){
  if(nextScene(session)?.id!==id||!byId[id]?.puzzle||byId[id].stage!==currentStage(session)) throw new Error('Bulmaca sırası geçersiz.');
  if(!session.events.some(e=>e.type==='puzzle'&&e.data.id===id)) append(session,'puzzle',{id,assisted:!!assisted});
}
export function commitDecision(session,{id,option,reason='',revisionConfirmed=false}){
  const scene=nextScene(session);
  if(!scene||scene.id!==id||scene.stage!==currentStage(session)) throw new Error('Karar sırası geçersiz.');
  if(!scene.options.some(o=>o.id===option)) throw new Error('Bir seçenek seç.');
  if(!session.events.some(e=>e.type==='presented'&&e.data.id===id)) throw new Error('Ortak bilgi sunulmadı.');
  if(scene.puzzle&&!session.events.some(e=>e.type==='puzzle'&&e.data.id===id)) throw new Error('Önce konsolu hazırla.');
  if(typeof reason!=='string'||reason.length>1200) throw new Error('Gerekçe en fazla 1200 karakter olabilir.');
  const plan=decisions(session).find(e=>e.data.id==='bandwidth')?.data.option;
  if(id==='transmit'&&plan!==option){
    if(!revisionConfirmed) throw new Error('Yayın planı değişikliğini onayla.');
    append(session,'revision',{from:plan,to:option,reason,newInformation:scene.base});
  }
  append(session,'decision',{id,stage:scene.stage,option,reason});
}
export function transition(session){
  const stage=currentStage(session);
  if(stage>=3||nextScene(session)?.stage!==stage+1) throw new Error('Bu sektörde tamamlanmamış görev var.');
  append(session,'transition',{from:stage,to:stage+1});
}
export function finish(session){
  if(decisions(session).length!==SCENARIOS.length||currentStage(session)!==3) throw new Error('Oturum henüz tamamlanmadı.');
  if(!isComplete(session)) append(session,'complete',{ending:decisions(session).at(-1).data.option});
}
export function talk(session,who){
  const scene=nextScene(session)??SCENARIOS.at(-1);
  if(!CREW.some(c=>c.id===who)) throw new Error('Bilinmeyen ekip üyesi.');
  const line=scene.voices.find(v=>v[0]===who)?.[1]??'Ortak durum bilgisi konsolda. Seçtiğimiz planın hangi işi bekleteceğini birlikte takip edelim.';
  if(!isComplete(session)) append(session,'dialogue',{who,scene:scene.id,stage:currentStage(session),text:line});
  return line;
}
const date = x => typeof x==='string'&&/^\d{4}-\d\d-\d\dT/.test(x)&&Number.isFinite(Date.parse(x));
const eq=(a,b)=>canonical(a)===canonical(b);
export function validateSession(input,{requireComplete=false}={}){
  const errors=[];
  const fail=message=>errors.push(message);
  if(!input||typeof input!=='object'||Array.isArray(input)) return {ok:false,errors:['Oturum bir JSON nesnesi olmalı.'],count:0};
  if(input.schema!==SCHEMA||input.version!==VERSION||input.scenarioVersion!==SCENARIO_VERSION||input.rubricVersion!==RUBRIC_VERSION) fail('Şema, oyun, senaryo veya rubrik sürümü uyumsuz.');
  if(typeof input.sessionId!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(input.sessionId)) fail('Oturum kimliği geçersiz.');
  if(typeof input.candidateCode!=='string'||!/^[\p{L}\p{N}_-]{1,30}$/u.test(input.candidateCode)) fail('Aday kodu geçersiz.');
  if(!['assessment','practice'].includes(input.sessionType)||!Number.isSafeInteger(input.attempt)||input.attempt<1||typeof input.synthetic!=='boolean'||!date(input.startedAt)) fail('Oturum üst bilgisi geçersiz.');
  if(!Array.isArray(input.events)||input.events.length>5000) return {ok:false,errors:[...errors,'Olay listesi geçersiz veya çok büyük.'],count:0};
  let count=0,stage=0,previousTime=input.startedAt,complete=false,presented=null,solved=new Set(),pendingRevision=null;
  const replay={...input,events:[]};
  for(let i=0;i<input.events.length;i++){
    const e=input.events[i];
    if(!e||typeof e!=='object'||e.seq!==i+1||!date(e.at)||e.at<previousTime||!e.data||typeof e.data!=='object'||Array.isArray(e.data)||complete){fail(`Olay ${i+1}: sıra, zaman veya yapı bozuk.`);continue;}
    previousTime=e.at;
    const d=e.data,s=SCENARIOS[count];
    if(pendingRevision&&e.type!=='decision') fail('Plan revizyonunu son karar izlemeli.');
    switch(e.type){
      case 'presented':
        if(!s||d.id!==s.id||d.stage!==stage||s.stage!==stage||presented||!eq(d.information,information(s))||d.context!==priorContext(replay,s)) fail(`Olay ${e.seq}: ortak bilgi referansla uyuşmuyor.`);
        presented=d.id;break;
      case 'puzzle':
        if(!s||!s.puzzle||d.id!==s.id||stage!==s.stage||solved.has(d.id)||typeof d.assisted!=='boolean') fail(`Olay ${e.seq}: bulmaca kaydı geçersiz.`);
        solved.add(d.id);break;
      case 'decision':{
        if(!s||d.id!==s.id||d.stage!==s.stage||stage!==s.stage||presented!==d.id||!['A','B','C'].includes(d.option)||typeof d.reason!=='string'||d.reason.length>1200||(s.puzzle&&!solved.has(d.id))) fail(`Olay ${e.seq}: karar, sıra veya bilgi eksik.`);
        if(d.id==='transmit'){
          const from=decisions(replay).find(x=>x.data.id==='bandwidth')?.data.option;
          if(from!==d.option&&(!pendingRevision||pendingRevision.from!==from||pendingRevision.to!==d.option||pendingRevision.reason!==d.reason)) fail('Yayın planı değişmiş fakat açık revizyon kaydı yok.');
          if(from===d.option&&pendingRevision) fail('Gereksiz plan revizyonu.');
        }
        pendingRevision=null;presented=null;count++;break;
      }
      case 'revision':{
        const from=decisions(replay).find(x=>x.data.id==='bandwidth')?.data.option;
        if(s?.id!=='transmit'||presented!=='transmit'||d.from!==from||d.from===d.to||!['A','B','C'].includes(d.to)||d.newInformation!==byId.transmit.base||typeof d.reason!=='string'||d.reason.length>1200) fail('Plan revizyonu geçersiz.');
        pendingRevision=d;break;
      }
      case 'transition':
        if(stage>=3||d.from!==stage||d.to!==stage+1||s?.stage!==stage+1||presented) fail('Sektör geçişi sırasız.');
        stage++;break;
      case 'dialogue':{
        const context=s??SCENARIOS.at(-1);
        const expected=context.voices.find(v=>v[0]===d.who)?.[1]??'Ortak durum bilgisi konsolda. Seçtiğimiz planın hangi işi bekleteceğini birlikte takip edelim.';
        if(!CREW.some(c=>c.id===d.who)||d.stage!==stage||d.scene!==context.id||d.text!==expected) fail('Ekip görüşmesi kaydı uyumsuz.');
        break;
      }
      case 'complete':
        if(count!==15||stage!==3||d.ending!==decisions(replay).at(-1)?.data.option||pendingRevision) fail('Final koşulları sağlanmıyor.');
        complete=true;break;
      default:fail('Bilinmeyen olay türü.');
    }
    replay.events.push(e);
  }
  if(pendingRevision) fail('Tamamlanmamış plan revizyonu.');
  if(requireComplete&&!complete) fail('Oturum tamamlanmamış; eksik karar olumsuz puan değildir.');
  return {ok:errors.length===0,errors:[...new Set(errors)],count,stage,complete};
}
export async function digest(value){
  const bytes=new TextEncoder().encode(canonical(value));
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function seal(session){
  const payload=structuredClone(session);
  return {format:'s09-envelope-1',integrity:{algorithm:'SHA-256',digest:await digest(payload),authentication:false},payload};
}
export async function inspectEnvelope(envelope){
  if(!envelope||envelope.format!=='s09-envelope-1'||envelope.integrity?.algorithm!=='SHA-256'||envelope.integrity?.authentication!==false)
    return {ok:false,errors:['Dosya zarfı veya bütünlük bilgisi geçersiz.'],count:0};
  const validation=validateSession(envelope.payload);
  if(await digest(envelope.payload)!==envelope.integrity.digest) return {...validation,ok:false,errors:[...validation.errors,'Dosya özeti uyuşmuyor; içerik değişmiş veya bozulmuş.']};
  return validation;
}
export async function parseReport(text){
  if(typeof text!=='string'||new TextEncoder().encode(text).length>2_000_000) throw new Error('Dosya en fazla 2 MB olabilir.');
  let data;try{data=JSON.parse(text);}catch{throw new Error('Dosya geçerli JSON değil.');}
  if(data?.schema==='s09-candidate-evidence-2'&&data.version==='10.0-behavior-evidence-pilot'){
    if(!Array.isArray(data.observations)||data.observations.length>15||!data.observations.every(o=>o&&typeof o.id==='string'&&typeof o.label==='string'&&typeof o.base==='string'&&['A','B','C'].includes(o.selected))) throw new Error('V10.0 kaydı okunamadı.');
    return {legacy:true,data,validation:{ok:false,errors:['V10.0 arşivi: özgünlük doğrulanmadı; V11 ile karşılaştırılamaz.']}};
  }
  return {legacy:false,data:data?.payload,validation:await inspectEnvelope(data)};
}
