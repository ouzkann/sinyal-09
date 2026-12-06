import {validateSession,canonical,nextScene,currentStage} from './session.js';
export const SAVE_KEY='s09:v11:assessment';
export const FINAL_KEY='s09:v11:final';
export const SETTINGS_KEY='s09:v11:settings';
// Accidental corruption detection only; this is not a signature or anti-cheat.
export function checksum(value){let h=2166136261;for(const c of canonical(value)){h=Math.imul(h^c.charCodeAt(0),16777619);}return (h>>>0).toString(16);}
export function encodeSave(value){return JSON.stringify({format:1,value,checksum:checksum(value)});}
export function decodeSave(text){
  const box=JSON.parse(text);
  if(box?.format!==1||box.checksum!==checksum(box.value)) throw new Error('Yerel kayıt bozulmuş.');
  const v=box.value,validation=validateSession(v.session);
  if(!validation.ok) throw new Error('Yerel kayıt doğrulanamadı: '+validation.errors[0]);
  if(!v.position||![v.position.x,v.position.y].every(Number.isFinite)||v.position.x<1||v.position.x>23||v.position.y<1||v.position.y>15) throw new Error('Kayıt konumu geçersiz.');
  if(v.draft){
    if(v.draft.id!==nextScene(v.session)?.id||typeof v.draft.reason!=='string'||v.draft.reason.length>1200||!(v.draft.option===null||['A','B','C'].includes(v.draft.option))) throw new Error('Karar taslağı geçersiz.');
  }
  if(v.stage!==currentStage(v.session)) throw new Error('Kayıt sektörü geçersiz.');
  return v;
}
export function createStore(storage,onError=()=>{}){
  return {
    read(key){try{return {ok:true,value:storage.getItem(key)};}catch{onError('Tarayıcı depolaması okunamıyor. Bu oturum yalnız bellekte kalabilir.');return {ok:false,value:null};}},
    write(key,value){try{storage.setItem(key,value);return true;}catch{onError('Otomatik kayıt yapılamadı. İlerlemeni kaybetmemek için ara kaydı indir.');return false;}},
    remove(key){try{storage.removeItem(key);return true;}catch{onError('Kayıt silinemedi.');return false;}},
    attempt(code){
      const key='s09:v11:attempt:'+code,old=this.read(key);
      let value=1;
      if(old.value!==null){if(!/^\d+$/.test(old.value)||!Number.isSafeInteger(Number(old.value))) throw new Error('Deneme sayacı bozuk; tarayıcı verisini kontrol et.');value=Number(old.value)+1;}
      this.write(key,String(value));return value;
    }
  };
}
