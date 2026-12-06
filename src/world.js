import {CREW,SCENARIOS,SECTORS} from './story.js';
import {decisions,nextScene,currentStage} from './session.js';
export const SPAWN={x:11.5,y:10.5};
export const EXIT={id:'exit',x:22.5,y:8.5,kind:'exit',name:'Sektör geçidi'};
const stations=[[5.5,4.5],[19.5,4.5],[19.5,12.5],[5.5,12.5]];
const crewPositions=[[9.5,3.5],[15.5,3.5],[15.5,13.5],[9.5,13.5]];
export function entities(stage){
  return [...SCENARIOS.filter(s=>s.stage===stage).map((s,i)=>({id:s.id,x:stations[i][0],y:stations[i][1],kind:'console',name:s.station})),
    ...CREW.map((c,i)=>({...c,x:crewPositions[i][0],y:crewPositions[i][1],kind:'crew'})),EXIT];
}
export function buildMap(stage){
  const map=Array.from({length:17},(_,y)=>Array.from({length:25},(_,x)=>x>0&&x<24&&y>0&&y<16?0:1));
  for(const x of [3,4,6,7,17,18,20,21])map[8][x]=1;
  for(const [x,y] of [[11,5],[12,5],[11,6],[12,6]])map[y][x]=1;
  if(stage===1)for(const x of [10,11,13,14])map[12][x]=1;
  if(stage===2)for(const y of [5,6,10,11]){map[y][8]=1;map[y][16]=1;}
  if(stage===3)for(const x of [10,11,13,14])map[3][x]=1;
  return map;
}
export function openCell(map,items,x,y){
  return map[Math.floor(y)]?.[Math.floor(x)]===0&&!items.some(e=>e.kind!=='exit'&&Math.floor(e.x)===Math.floor(x)&&Math.floor(e.y)===Math.floor(y));
}
export function findPath(map,items,start,target){
  const sx=Math.floor(start.x),sy=Math.floor(start.y),queue=[[sx,sy]],seen=new Set([`${sx},${sy}`]),parent=new Map();
  let end=null;
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i];
    if(Math.hypot(x+.5-target.x,y+.5-target.y)<=1.1){end=[x,y];break;}
    for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const nx=x+dx,ny=y+dy,key=`${nx},${ny}`;
      if(!seen.has(key)&&openCell(map,items,nx+.5,ny+.5)){seen.add(key);parent.set(key,[x,y]);queue.push([nx,ny]);}
    }
  }
  if(!end)return [];
  const path=[];
  while(end[0]!==sx||end[1]!==sy){path.push({x:end[0]+.5,y:end[1]+.5});end=parent.get(end.join(','));}
  return path.reverse();
}
export class World{
  constructor(canvas,{interact,onReady,onMove,onArrival}){
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.interact=interact;this.onReady=onReady;this.onMove=onMove;this.onArrival=onArrival;
    this.position={...SPAWN};this.direction=0;this.walk=0;this.work=Object.fromEntries(CREW.map(c=>[c.id,0]));this.keys=new Set();this.stick={x:0,y:0};this.path=[];this.running=false;this.blocked=false;this.paused=false;this.talking=null;this.reduced=false;this.low=false;this.time=0;
    this.stage=0;this.map=buildMap(0);this.items=entities(0);
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas);
    this.last=performance.now();requestAnimationFrame(t=>this.frame(t));
  }
  setSession(session,position=SPAWN){this.session=session;this.stage=currentStage(session);this.map=buildMap(this.stage);this.items=entities(this.stage);this.position={...position};if(!this.canStand(position.x,position.y))this.position={...SPAWN};this.path=[];}
  available(item){if(!this.session)return false;if(item.kind==='crew')return true;if(item.kind==='exit')return this.stage<3&&nextScene(this.session)?.stage===this.stage+1;return nextScene(this.session)?.id===item.id&&nextScene(this.session)?.stage===this.stage;}
  canStand(x,y){const r=.22;return [[-r,-r],[r,-r],[-r,r],[r,r]].every(([dx,dy])=>openCell(this.map,this.items,x+dx,y+dy));}
  lineClear(target){const d=Math.hypot(target.x-this.position.x,target.y-this.position.y);for(let i=.1;i<d-.5;i+=.15){const t=i/d;if(this.map[Math.floor(this.position.y+(target.y-this.position.y)*t)]?.[Math.floor(this.position.x+(target.x-this.position.x)*t)]!==0)return false;}return true;}
  nearest(){if(!this.running||this.blocked)return null;return this.items.filter(e=>this.available(e)&&Math.hypot(e.x-this.position.x,e.y-this.position.y)<1.5&&this.lineClear(e)).sort((a,b)=>Math.hypot(a.x-this.position.x,a.y-this.position.y)-Math.hypot(b.x-this.position.x,b.y-this.position.y))[0]??null;}
  goTo(id){const item=this.items.find(e=>e.id===id);if(!item||!this.available(item))return false;this.path=findPath(this.map,this.items,this.position,item);this.routeTarget=id;return true;}
  resetInput(){this.keys.clear();this.stick={x:0,y:0};}
  resize(){const r=this.canvas.getBoundingClientRect();this.width=r.width;this.height=r.height;this.dpr=Math.min(devicePixelRatio||1,this.low?1:2);this.canvas.width=Math.round(r.width*this.dpr);this.canvas.height=Math.round(r.height*this.dpr);}
  step(dt){
    if(!this.paused&&!this.reduced)for(const c of CREW)if(this.talking!==c.id)this.work[c.id]+=dt;
    if(!this.running||this.blocked){this.onReady(null);return;}
    let x=this.stick.x+(this.keys.has('d')||this.keys.has('arrowright')?1:0)-(this.keys.has('a')||this.keys.has('arrowleft')?1:0);
    let y=this.stick.y+(this.keys.has('s')||this.keys.has('arrowdown')?1:0)-(this.keys.has('w')||this.keys.has('arrowup')?1:0);
    if(x||y){this.path=[];this.routeTarget=null;}
    let target=null;
    if(this.path.length){target=this.path[0];const dx=target.x-this.position.x,dy=target.y-this.position.y,d=Math.hypot(dx,dy);if(d<.07){this.position={...target};this.path.shift();if(!this.path.length){this.onArrival?.(this.routeTarget);this.routeTarget=null;}}else{x=dx/d;y=dy/d;}}
    const n=Math.hypot(x,y);this.moving=n>.05;
    if(this.moving){x/=Math.max(1,n);y/=Math.max(1,n);let step=dt*(this.keys.has('shift')?6:4.8);if(target)step=Math.min(step,Math.hypot(target.x-this.position.x,target.y-this.position.y));
      if(this.canStand(this.position.x+x*step,this.position.y))this.position.x+=x*step;
      if(this.canStand(this.position.x,this.position.y+y*step))this.position.y+=y*step;
      this.direction=Math.atan2(x,-y);this.walk+=dt*11;this.onMove?.();
    }
    this.onReady(this.nearest());
  }
  frame(t){const dt=Math.min((t-this.last)/1000,.04);this.last=t;this.time=t/1000;this.step(dt);this.draw();requestAnimationFrame(n=>this.frame(n));}
  draw(){
    const c=this.ctx,w=this.width||900,h=this.height||600,t=this.time,accent=SECTORS[this.stage].color;
    c.setTransform(this.dpr,0,0,this.dpr,0,0);c.fillStyle='#090f17';c.fillRect(0,0,w,h);
    for(let i=0;i<45;i++){const x=(i*191+17)%w,y=(i*107+30)%h;c.fillStyle=i%3?'#334452':'#8296a2';c.fillRect(x,y,i%3?1:2,1);}
    const tile=Math.max(32,Math.min(58,w/19,h/12));this.tile=tile;
    const mapW=25*tile,mapH=17*tile;
    const camX=mapW<w?(w-mapW)/2:Math.min(0,Math.max(w-mapW,w/2-this.position.x*tile));
    const camY=mapH<h?(h-mapH)/2:Math.min(0,Math.max(h-mapH,h/2-this.position.y*tile));
    c.save();c.translate(Math.round(camX),Math.round(camY));
    for(let y=0;y<17;y++)for(let x=0;x<25;x++){
      const px=x*tile,py=y*tile;
      if(this.map[y][x]){c.fillStyle='#0b1520';c.fillRect(px,py,tile,tile);c.fillStyle='#354752';c.fillRect(px,py,tile,tile-9);c.fillStyle='#52656a';c.fillRect(px,py,tile,3);c.fillStyle='#22313b';c.fillRect(px+4,py+7,tile-8,tile-22);}
      else{c.fillStyle=(x+y)%2?'#1c2b34':'#1e2e37';c.fillRect(px,py,tile,tile);c.fillStyle='#283943';c.fillRect(px,py,tile,1);c.fillRect(px,py,1,tile);if((x*7+y*13)%19===0){c.fillStyle='#46545a';c.fillRect(px+tile*.25,py+tile*.72,tile*.5,2);}}
    }
    // Architectural details are not target markers. No object labels, arrows or rings.
    c.fillStyle='#101f29';c.fillRect(tile*10,tile*7.3,tile*4,tile*.5);
    c.fillStyle='#8ca0a4';c.font=`600 ${tile*.27}px system-ui`;c.textAlign='center';c.fillText('SİNYAL 09',tile*12,tile*7.65);
    c.fillStyle='#49585c';c.font=`${tile*.22}px system-ui`;c.fillText(SECTORS[this.stage].area.toLocaleUpperCase('tr'),tile*12,tile*9);
    for(const x of [2,22])for(const y of [2,6,10,14]){c.fillStyle='#101923';c.fillRect(x*tile,y*tile,5,tile*.7);c.fillStyle=accent;c.fillRect(x*tile,y*tile,3,tile*.45);}
    for(const e of this.items.filter(e=>e.kind==='console')){
      const done=this.session&&decisions(this.session).some(d=>d.data.id===e.id);c.save();c.translate(e.x*tile,e.y*tile);
      c.fillStyle='#101a23';c.fillRect(-tile*.5,-tile*.42,tile,tile*.9);c.fillStyle='#52616a';c.fillRect(-tile*.45,-tile*.45,tile*.9,tile*.7);c.fillStyle='#0b1c27';c.fillRect(-tile*.36,-tile*.36,tile*.72,tile*.42);
      c.fillStyle=done?'#7ed9b4':accent;c.fillRect(-tile*.27,-tile*.27,tile*.32,3);c.fillRect(-tile*.27,-tile*.16,tile*.48,2);
      for(let i=0;i<4;i++){c.fillStyle='#8b9c9f';c.fillRect((-0.28+i*.18)*tile,tile*.12,tile*.09,tile*.05);}c.restore();
    }
    const doorOpen=this.session&&this.available(EXIT);c.fillStyle=doorOpen?'#52766a':'#273c48';c.fillRect(22*tile,8*tile,tile,tile);c.fillStyle=doorOpen?'#9cdbb3':'#e2b978';c.fillRect(22*tile,8*tile,4,tile);c.fillRect(23*tile-4,8*tile,4,tile);
    // Render people and robot in depth order, keeping work clocks independent.
    const drawables=[...this.items.filter(e=>e.kind==='crew'),{kind:'robot',...this.position}].sort((a,b)=>a.y-b.y);
    for(const item of drawables)if(item.kind==='crew')this.drawCrew(item,tile);else this.drawRobot(item,tile);
    if(this.stage===2){for(let i=0;i<2;i++){const dx=(i?18:6)*tile,dy=(8+Math.sin(this.reduced?0:t*.6+i)*1.8)*tile;c.fillStyle='#17232b';c.fillRect(dx-13,dy-7,26,14);c.fillStyle='#e5b977';c.fillRect(dx-4,dy-3,8,5);}}
    c.restore();
  }
  drawCrew(e,tile){
    const c=this.ctx,u=tile/22,work=this.work[e.id],hand=this.reduced?0:Math.floor(Math.sin(work*4)*1.5),bob=this.reduced?0:Math.sin(work*2)*.4;
    c.save();c.translate(Math.round(e.x*tile),Math.round(e.y*tile));c.scale(u,u);
    c.fillStyle='#0c1b24';c.fillRect(-10,-14,20,11);c.fillStyle='#5b747d';c.fillRect(-9,-15,18,9);c.fillStyle='#152d36';c.fillRect(-7,-13,14,5);c.fillStyle=e.color;c.fillRect(-5,-12,7,1);
    c.translate(0,bob);c.fillStyle='#101923';c.fillRect(-6,5,4,5);c.fillRect(2,5,4,5);c.fillStyle=e.color;c.fillRect(-6,-4,12,10);c.fillStyle='#eac4a2';c.fillRect(-5,-11,10,8);c.fillStyle=e.hair;c.fillRect(-5,-12,10,4);c.fillRect(-6,-10,2,6);c.fillStyle='#263c43';c.fillRect(-3,-6,2,1);c.fillRect(2,-6,2,1);c.fillStyle='#eac4a2';c.fillRect(-8,-4+hand,3,5);c.fillRect(6,-4-hand,3,5);c.fillStyle='#edf4e8';c.fillRect(2,-1,2,2);c.restore();
  }
  drawRobot(e,tile){
    const c=this.ctx,u=tile/23,step=this.moving&&!this.reduced?Math.sin(this.walk)*2:0;
    c.save();c.translate(e.x*tile,e.y*tile);c.rotate(this.direction);c.scale(u,u);
    c.fillStyle='#0b141c';c.fillRect(-9,-10,18,23);
    for(const side of [-1,1])for(const end of [-1,1]){const dx=side*9,dy=end*7+step*side*end;c.fillStyle='#96abb0';c.fillRect(dx-2,dy-4,4,8);c.fillStyle='#455761';c.fillRect(dx-3,dy-3,6,3);}
    c.fillStyle='#c3ceca';c.fillRect(-7,-9,14,18);c.fillStyle='#637d85';c.fillRect(-5,-7,10,13);c.fillStyle='#102731';c.fillRect(-5,-9,10,4);c.fillStyle='#91ebcb';c.fillRect(-4,-8,3,2);c.fillRect(1,-8,3,2);c.fillStyle='#e4eeea';c.font='bold 5px system-ui';c.textAlign='center';c.fillText('09',0,3);c.fillStyle='#ebbd80';c.fillRect(-3,7,6,2);c.restore();
  }
}
