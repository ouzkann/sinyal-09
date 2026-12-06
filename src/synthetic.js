import {SCENARIOS} from './story.js';
import {createSession,currentStage,present,puzzleSolved,commitDecision,transition,finish,seal} from './session.js';
export function syntheticSession(profile='A'){
  if(!['A','B','C'].includes(profile))throw new Error('Bilinmeyen sentetik profil.');
  const session=createSession({code:'SENTETIK-'+profile,synthetic:true,id:'synthetic-v11-'+profile,now:'2026-11-24T09:00:00.000Z'});
  for(const scene of SCENARIOS){
    if(scene.stage!==currentStage(session))transition(session);
    if(scene.puzzle)puzzleSolved(session,scene.id,true);
    present(session,scene.id);
    const option=scene.id==='transmit'?({A:'C',B:'A',C:'B'}[profile]):profile;
    commitDecision(session,{id:scene.id,option,reason:'Yalnız yazılım testi için sentetik seçim.',revisionConfirmed:true});
  }
  finish(session);return session;
}
export const syntheticReport=async profile=>seal(syntheticSession(profile));
