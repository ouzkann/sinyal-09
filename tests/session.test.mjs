import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {SCENARIOS,SCHEMA,byId,information} from '../src/story.js';
import {createSession,decisions,present,commitDecision,puzzleSolved,transition,finish,talk,validateSession,seal,inspectEnvelope,parseReport,canonical,currentStage} from '../src/session.js';
import {syntheticSession} from '../src/synthetic.js';
import {analyze,DIMENSIONS,comparable} from '../src/rubric.js';
import {encodeSave,decodeSave,createStore} from '../src/storage.js';
import {buildMap,entities,findPath,SPAWN} from '../src/world.js';
const fresh=()=>createSession({code:'TEST-001'});
function beforeLast(){const s=fresh();for(const scene of SCENARIOS.slice(0,-1)){if(scene.stage!==currentStage(s))transition(s);if(scene.puzzle)puzzleSolved(s,scene.id,false);present(s,scene.id);commitDecision(s,{id:scene.id,option:'A'});}return s;}
test('15 unique scenarios and exact overlapping coverage',()=>{
  assert.equal(SCENARIOS.length,15);assert.equal(new Set(SCENARIOS.map(s=>s.id)).size,15);
  assert.deepEqual(Object.values(DIMENSIONS).map(d=>d.ids.length),[8,7,7,5,7]);
  assert.equal(SCENARIOS.filter(s=>s.puzzle).length,4);
  for(const s of SCENARIOS){assert.deepEqual(s.options.map(o=>o.id),['A','B','C']);assert.equal(s.voices.length,2);}
});
for(const profile of ['A','B','C'])test(`synthetic ${profile}: complete, valid, sealed and interpreted`,async()=>{
  const s=syntheticSession(profile);assert.deepEqual(validateSession(s,{requireComplete:true}).errors,[]);
  const envelope=await seal(s);assert.equal((await inspectEnvelope(envelope)).ok,true);
  assert.equal(analyze(s).trace.length,15);assert.deepEqual(analyze(s).dimensions.map(d=>d.count),[8,7,7,5,7]);
  assert.equal(analyze(s).revisions.length,1);
});
test('same final report has stable canonical bytes and digest',async()=>{
  const s=syntheticSession('A');assert.deepEqual(await seal(s),await seal(s));assert.throws(()=>commitDecision(s,{id:'transmit',option:'B'}));
});
test('missing information, out-of-order decision and early gate fail closed',()=>{
  const s=fresh();assert.throws(()=>commitDecision(s,{id:'suit',option:'A'}));assert.throws(()=>present(s,'reserve'));assert.throws(()=>transition(s));assert.throws(()=>finish(s));
});
test('decision cannot be committed twice',()=>{const s=fresh();present(s,'suit');commitDecision(s,{id:'suit',option:'A'});assert.throws(()=>commitDecision(s,{id:'suit',option:'B'}));});
test('reopening a pending decision does not duplicate its information event',()=>{const s=fresh();present(s,'suit');present(s,'suit');assert.equal(s.events.length,1);});
test('revision needs explicit confirmation and preserves first plan',()=>{
  const s=beforeLast();present(s,'transmit');assert.throws(()=>commitDecision(s,{id:'transmit',option:'C'}),/onayla/);
  commitDecision(s,{id:'transmit',option:'C',reason:'Yeni kanalı dikkate aldım.',revisionConfirmed:true});finish(s);
  assert.equal(decisions(s).find(e=>e.data.id==='bandwidth').data.option,'A');assert.equal(s.events.find(e=>e.type==='revision').data.to,'C');assert.equal(validateSession(s).ok,true);
});
test('unchanged transmission plan requires no artificial revision',()=>{const s=beforeLast();present(s,'transmit');commitDecision(s,{id:'transmit',option:'A'});finish(s);assert.equal(s.events.filter(e=>e.type==='revision').length,0);assert.equal(validateSession(s).ok,true);});
test('partial evidence is counted without zero competence scores',()=>{
  const s=fresh();present(s,'suit');commitDecision(s,{id:'suit',option:'B'});const a=analyze(s);assert.equal(a.dimensions.find(d=>d.id==='resources').count,0);assert.equal('score' in a,false);assert.equal(a.comparable,false);assert.equal(validateSession(s,{requireComplete:true}).ok,false);
});
test('reason length, clock differences and puzzle assistance do not change interpretations',()=>{
  const a=syntheticSession('A'),b=structuredClone(a);
  for(const e of b.events){if(e.type==='decision'||e.type==='revision')e.data.reason='';if(e.type==='puzzle')e.data.assisted=false;}
  assert.deepEqual(analyze(a).trace.map(x=>[x.observation,x.tradeoff]),analyze(b).trace.map(x=>[x.observation,x.tradeoff]));
});
const mutations={
  'unknown schema':s=>s.schema='other',
  'changed rubric':s=>s.rubricVersion='pilot-r2',
  'changed content':s=>s.events.find(e=>e.type==='presented').data.information.base+=' altered',
  'missing crew perspective':s=>s.events.find(e=>e.type==='presented').data.information.voices.pop(),
  'wrong stage':s=>s.events.find(e=>e.type==='decision').data.stage=3,
  'invalid choice':s=>s.events.find(e=>e.type==='decision').data.option='D',
  'invalid event sequence':s=>s.events[2].seq=300,
  'backward timestamp':s=>s.events[2].at='2020-01-01T00:00:00.000Z',
  'duplicate decision':s=>{const e=structuredClone(s.events.find(e=>e.type==='decision'));s.events.splice(2,0,e);s.events.forEach((e,i)=>e.seq=i+1);},
  'missing presented':s=>{s.events=s.events.filter(e=>!(e.type==='presented'&&e.data.id==='suit'));s.events.forEach((e,i)=>e.seq=i+1);},
  'missing revision':s=>{s.events=s.events.filter(e=>e.type!=='revision');s.events.forEach((e,i)=>e.seq=i+1);},
  'wrong prior context':s=>s.events.find(e=>e.type==='presented'&&e.data.id==='reserve').data.context='invented',
  'missing puzzle':s=>{s.events=s.events.filter(e=>!(e.type==='puzzle'&&e.data.id==='power'));s.events.forEach((e,i)=>e.seq=i+1);},
  'unknown event':s=>s.events[0].type='untrusted',
  'oversized reason':s=>s.events.find(e=>e.type==='decision').data.reason='x'.repeat(1201),
  'event after completion':s=>s.events.push({seq:s.events.length+1,type:'dialogue',at:s.events.at(-1).at,data:{}}),
  'invalid id':s=>s.sessionId='<script>',
};
for(const [name,mutate] of Object.entries(mutations))test(`reject ${name} even with recomputed checksum`,async()=>{const s=syntheticSession('A');mutate(s);const v=await inspectEnvelope(await seal(s));assert.equal(v.ok,false);assert.ok(v.errors.length);});
test('changed export digest rejects a structurally valid alternate choice',async()=>{const e=await seal(syntheticSession('A'));e.payload.candidateCode='DIFFERENT';assert.equal((await inspectEnvelope(e)).ok,false);});
test('null, malformed, unknown and oversized report inputs are contained',async()=>{
  for(const text of ['{','x'.repeat(2_000_001)])await assert.rejects(()=>parseReport(text));
  for(const text of ['null','[]','{}'])assert.equal((await parseReport(text)).validation.ok,false);
});
test('legacy V10 report is view-only and never analyzed as V11',async()=>{const text=await readFile('sinyal_09_ilk_surum/SINYAL09_V100_ORNEK_SENTETIK_OTURUM.json','utf8');const result=await parseReport(text);assert.equal(result.legacy,true);assert.equal(result.validation.ok,false);assert.throws(()=>analyze(result.data));});
test('same, repeat, practice, partial and mixed synthetic reports cannot compare',()=>{
  const a=syntheticSession('A'),b=syntheticSession('B');assert.equal(comparable(a,b),true);assert.equal(comparable(a,a),false);
  for(const edit of [s=>s.attempt=2,s=>s.sessionType='practice',s=>s.synthetic=false,s=>s.events.pop(),s=>s.rubricVersion='other']){const c=structuredClone(b);edit(c);assert.equal(comparable(a,c),false);}
});
test('persisted decision draft and position restore exactly',()=>{
  const s=fresh();present(s,'suit');const value={session:s,position:{...SPAWN},stage:0,draft:{id:'suit',option:'C',reason:'Sonra devam edeceğim.'}};assert.deepEqual(decodeSave(encodeSave(value)),value);
});
test('corrupted saves and invalid draft positions fail without mutating original',()=>{
  const s=fresh(),v={session:s,position:{...SPAWN},stage:0,draft:null};const valid=encodeSave(v);const bad=JSON.parse(valid);bad.value.position.x=999;assert.throws(()=>decodeSave(JSON.stringify(bad)));assert.throws(()=>decodeSave(encodeSave({...v,position:{x:NaN,y:2}})));assert.throws(()=>decodeSave(encodeSave({...v,draft:{id:'transmit',option:'A',reason:''}})));assert.equal(decodeSave(valid).position.x,SPAWN.x);
});
test('storage denial is explicit; attempts are separate per candidate',()=>{
  const errors=[],data=new Map(),store=createStore({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},m=>errors.push(m));assert.equal(store.attempt('A'),1);assert.equal(store.attempt('A'),2);assert.equal(store.attempt('B'),1);
  const denied=createStore({getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}},m=>errors.push(m));assert.equal(denied.write('x','x'),false);assert.equal(denied.read('x').ok,false);assert.equal(denied.remove('x'),false);assert.equal(errors.length,3);
});
test('canonical JSON ignores object key order, not array order',()=>{assert.equal(canonical({b:1,a:[1,2]}),canonical({a:[1,2],b:1}));assert.notEqual(canonical([1,2]),canonical([2,1]));});
for(let stage=0;stage<4;stage++)test(`sector ${stage}: every console, crew member and gate reachable`,()=>{const map=buildMap(stage),items=entities(stage);for(const item of items){const path=findPath(map,items,SPAWN,item);assert.ok(path.length>0,item.id);const end=path.at(-1);assert.ok(Math.hypot(end.x-item.x,end.y-item.y)<=1.1);}});
