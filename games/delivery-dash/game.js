'use strict';
const STAGES=[
 {lv:1,name:'동네 평지 골목',theme:0,len:420,time:32,speed:22,slip:0,cool:.55,signals:2,bumps:3,desc:'평지 골목에서 차선 변경·점프·신호 정지를 익혀요!'},
 {lv:2,name:'학교 앞 스쿨존',theme:0,len:480,time:34,speed:23.5,slip:0,cool:.62,signals:3,bumps:4,desc:'과속방지턱이 줄줄이! 스페이스바로 깡총 뛰어넘자!'},
 {lv:3,name:'점심 오피스 거리',theme:0,len:540,time:35,speed:25,slip:0,cool:.70,signals:3,bumps:4,desc:'택시 행렬 사이로 쏙쏙! 보온 코인으로 온도 사수!'},
 {lv:4,name:'노을빛 시장 골목',theme:1,len:580,time:36,speed:26.5,slip:0,cool:.76,signals:3,bumps:5,desc:'공사 라바콘과 방지턱이 촘촘한 노을 시장길!'},
 {lv:5,name:'퇴근길 강남대로',theme:1,len:640,time:38,speed:28,slip:0,cool:.82,signals:4,bumps:5,desc:'퇴근 러시아워! 빽빽한 택시와 연속 신호등 돌파!'},
 {lv:6,name:'야근길 테헤란로',theme:2,len:680,time:38,speed:29.5,slip:0,cool:.88,signals:4,bumps:5,desc:'야간 고속 주행! 빨간불 정지선 타이밍이 승부처!'},
 {lv:7,name:'밤샘 야식 번화가',theme:2,len:720,time:39,speed:31,slip:.15,cool:.94,signals:4,bumps:6,desc:'네온 번화가 야식 배달! 노면이 살짝 미끄러워요.'},
 {lv:8,name:'장마철 폭우 골목',theme:3,len:760,time:42,speed:31.5,slip:.52,cool:1.02,signals:4,bumps:6,desc:'폭우 속 빗길 미끄러짐! 브레이크를 한 박자 먼저!'},
 {lv:9,name:'태풍 경보 강변북로',theme:3,len:820,time:43,speed:33,slip:.66,cool:1.08,signals:5,bumps:6,desc:'강풍·폭우·물웅덩이! 흔들려도 짬뽕 국물은 지킨다!'},
 {lv:10,name:'눈길 달동네 보스',theme:4,len:900,time:46,speed:34.5,slip:.80,cool:1.15,signals:5,bumps:7,desc:'최종 보스! 빙판 미끄러짐과 한파를 뚫고 전설 등극!'}
];
const SAVE_KEY='deliveryDashSaveV1';
const JUMP_DUR=.68,MIN_HEAT=50;
let save=loadSave();
let run=null,rafId=0,lastTs=0,paused=false,lastReceiptData=null;
const keys={left:false,right:false,brake:false,jump:false};

const $=id=>document.getElementById(id);
const el={
 home:$('home'),race:$('race'),veil:$('veil'),panel:$('panel'),
 sound:$('sound'),help:$('help'),pause:$('pause'),
 start:$('start'),levels:$('levels'),endless:$('endless'),
 soup:$('soup'),sBar:$('sBar'),heat:$('heat'),hBar:$('hBar'),
 clockLabel:$('clockLabel'),time:$('time'),name:$('name'),
 progress:$('progress'),distance:$('distance'),cue:$('cue'),toast:$('toast'),
 brake:$('brake'),pad:$('pad')
};

function defaultSave(){
 return{unlocked:1,stars:{},bestScore:{},endlessBestDist:0,endlessBestDeliv:0,endlessBestScore:0};
}
function loadSave(){
 try{
  const raw=localStorage.getItem(SAVE_KEY);
  if(!raw)return defaultSave();
  const parsed=JSON.parse(raw);
  return Object.assign(defaultSave(),parsed);
 }catch{return defaultSave()}
}
function persistSave(){
 try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch{}
 updateHomeMeta();
}
function totalStars(){
 let s=0;for(let i=1;i<=10;i++)s+=(save.stars[i]||0);return s;
}
function updateSoundIcon(){
 const on=!SFX.muted;
 el.sound.setAttribute('aria-label',on?'소리 끄기':'소리 켜기');
 el.sound.innerHTML=on
  ?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7"/><path d="M18.8 5.8a9 9 0 010 12.4"/></svg>'
  :'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';
}
function updateHomeMeta(){
 let box=document.getElementById('home-meta');
 if(!box){
  box=document.createElement('div');box.id='home-meta';el.home.appendChild(box);
 }
 const st=totalStars();
 const bits=[`★ ${st} / 30`,`해금 ${save.unlocked} / 10단계`];
 if(save.endlessBestDeliv>0||save.endlessBestDist>0)bits.push(`무한 최고 ${save.endlessBestDeliv}건 (${Math.floor(save.endlessBestDist)}m)`);
 box.innerHTML=bits.map(t=>`<span>${t}</span>`).join('');
}

function seededRng(seed){
 let s=seed>>>0;
 return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
}
function generateSegment(startM,endM,cfg,seed){
 const rng=seededRng(seed);
 const events=[];
 const span=endM-startM;
 // 1. Place signals evenly across the segment
 const sigPos=[];
 if(cfg.signals>0){
  const step=span/(cfg.signals+1);
  for(let i=1;i<=cfg.signals;i++){
   const at=Math.round(startM+step*i+(rng()-.5)*18);
   sigPos.push(at);
   events.push({at,kind:'signal',lanes:[-1,0,1],done:false,phase:0,waitT:0,violated:false,checked:false});
  }
 }
 const tooClose=(at,minGap,list)=>list.some(p=>Math.abs(p-at)<minGap);
 // 2. Place speed bumps away from signals
 const bumpPos=[];
 for(let i=0;i<cfg.bumps;i++){
  for(let tries=0;tries<18;tries++){
   const at=Math.round(startM+52+rng()*(span-96));
   if(!tooClose(at,48,sigPos)&&!tooClose(at,42,bumpPos)){
    bumpPos.push(at);
    events.push({at,kind:'bump',lanes:[-1,0,1],done:false});
    break;
   }
  }
 }
 // 3. Place obstacles (cars/cones), heat coins, and puddles
 const obsSpacing=Math.max(24,42-cfg.lv*1.7);
 for(let at=startM+42;at<endM-36;at+=obsSpacing+(rng()*8-4)){
  const m=Math.round(at);
  if(tooClose(m,34,sigPos)||tooClose(m,24,bumpPos))continue;
  const r=rng();
  if(r<.24){
   // Heat coin
   const lane=[-1,0,1][Math.floor(rng()*3)];
   events.push({at:m,kind:'coin',lanes:[lane],done:false});
  }else if(cfg.slip>=.45&&r<.38){
   // Rain puddle or ice patch
   const l1=[-1,0,1][Math.floor(rng()*3)];
   events.push({at:m,kind:'puddle',lanes:[l1],done:false});
  }else{
   // Car or cone (1 or 2 lanes, always leaving at least 1 open lane)
   const twoLanes=rng()<(cfg.lv>=4?.48:.24);
   const open=[-1,0,1][Math.floor(rng()*3)];
   const all=[-1,0,1].filter(l=>l!==open);
   const lanes=twoLanes?all:[all[Math.floor(rng()*all.length)]];
   const kind=rng()<(cfg.lv===4||cfg.lv===7?.48:.34)?'cone':'car';
   events.push({at:m,kind,lanes,done:false});
   // Occasionally put a bonus coin in the open lane just after an obstacle
   if(rng()<.32&&!tooClose(m+14,26,sigPos)&&!tooClose(m+14,18,bumpPos)){
    events.push({at:m+14,kind:'coin',lanes:[open],done:false});
   }
  }
 }
 events.sort((a,b)=>a.at-b.at);
 return events;
}

function jumpHeight(g){
 if(!g||g.jumpT<=0)return 0;
 const p=1-g.jumpT/JUMP_DUR;
 return Math.sin(Math.max(0,Math.min(1,p))*Math.PI);
}

let toastTimer=0;
function showToast(msg,ms=1600){
 el.toast.textContent=msg;
 clearTimeout(toastTimer);
 if(msg)toastTimer=setTimeout(()=>{el.toast.textContent=''},ms);
}
function addPop(text,color=milk,ox=0){
 if(!run)return;
 run.pops.push({text,color,ox,life:.88,max:.88});
}

function startStage(lv){
 const cfg=STAGES[Math.max(0,Math.min(STAGES.length-1,lv-1))];
 closeModal();
 paused=false;
 run={
  infinite:false,
  level:cfg.lv,
  stageName:`${cfg.lv}단계 · ${cfg.name}`,
  shortName:cfg.name,
  theme:cfg.theme,
  length:cfg.len,
  nextGoal:cfg.len,
  time:cfg.time,
  maxTime:cfg.time,
  baseSpeed:cfg.speed,
  speed:cfg.speed,
  curSpeed:cfg.speed*.55,
  slip:cfg.slip,
  cool:cfg.cool,
  m:0,
  x:0,
  vx:0,
  target:0,
  soup:100,
  heat:96,
  jumpT:0,
  jumpBuf:0,
  stun:0,
  shake:0,
  splash:0,
  wait:false,
  braking:false,
  sec:0,
  score:0,
  jumps:0,
  coins:0,
  cleanSignals:0,
  totalSignals:cfg.signals,
  violations:0,
  combo:0,
  deliveries:0,
  pops:[],
  events:generateSegment(0,cfg.len,cfg,cfg.lv*7919+1337),
  finished:false
 };
 enterRaceUI();
 SFX.rev();
 showToast(cfg.desc,2200);
}

function startEndless(){
 closeModal();
 paused=false;
 const segCfg={lv:2,signals:2,bumps:4,slip:0};
 run={
  infinite:true,
  level:1,
  stageName:'∞ 무한 배달 · 1호 배달',
  shortName:'무한 배달',
  theme:0,
  length:999999,
  nextGoal:450,
  time:32,
  maxTime:32,
  baseSpeed:24,
  speed:24,
  curSpeed:14,
  slip:0,
  cool:.72,
  m:0,
  x:0,
  vx:0,
  target:0,
  soup:100,
  heat:96,
  jumpT:0,
  jumpBuf:0,
  stun:0,
  shake:0,
  splash:0,
  wait:false,
  braking:false,
  sec:0,
  score:0,
  jumps:0,
  coins:0,
  cleanSignals:0,
  totalSignals:0,
  violations:0,
  combo:0,
  deliveries:0,
  pops:[],
  events:generateSegment(0,450,segCfg,9001),
  finished:false
 };
 enterRaceUI();
 SFX.rev();
 showToast('450m마다 배달 완료! 끝없이 달려 기록을 세워요!',2200);
}

function enterRaceUI(){
 document.body.classList.add('racing');
 el.home.hidden=true;
 el.race.hidden=false;
 el.pause.hidden=false;
 el.cue.textContent='';el.cue.className='';
 el.brake.classList.remove('ready');
 keys.left=keys.right=keys.brake=keys.jump=false;
 scene();
 updateHUD();
 drawRace();
 lastTs=performance.now();
 cancelAnimationFrame(rafId);
 rafId=requestAnimationFrame(loop);
}

function goHome(){
 document.body.classList.remove('racing');
 closeModal();
 cancelAnimationFrame(rafId);
 SFX.stopEngine();
 run=null;paused=false;
 el.race.hidden=true;
 el.pause.hidden=true;
 el.home.hidden=false;
 el.cue.textContent='';el.toast.textContent='';
 c.drawImage(cover,0,0,W,H);
 updateHomeMeta();
}

function moveLane(dir){
 if(!run||paused||run.finished)return;
 const next=Math.max(-1,Math.min(1,run.target+dir));
 if(next!==run.target){
  run.target=next;
  if(run.slip>0)run.vx+=dir*(.9+run.slip*1.4);
  SFX.lane();
 }
}
function triggerJump(){
 if(!run||paused||run.finished)return;
 if(run.wait)return;
 if(run.jumpT<=0){
  run.jumpT=JUMP_DUR;
  run.jumpBuf=0;
  SFX.jump();
 }else{
  run.jumpBuf=.16;
 }
}

function loop(ts){
 rafId=requestAnimationFrame(loop);
 const dt=Math.min(.05,Math.max(.001,(ts-lastTs)/1000));
 lastTs=ts;
 if(!run||paused||run.finished){
  SFX.setEngine(0,false);
  return;
 }
 step(dt);
 updateHUD();
 drawRace();
}

function step(dt){
 const g=run;
 g.sec+=dt;
 g.time=Math.max(0,g.time-dt);
 if(g.stun>0)g.stun=Math.max(0,g.stun-dt);
 if(g.shake>0)g.shake=Math.max(0,g.shake-dt);
 if(g.splash>0)g.splash=Math.max(0,g.splash-dt);
 if(g.jumpBuf>0)g.jumpBuf=Math.max(0,g.jumpBuf-dt);

 // Update jump
 if(g.jumpT>0){
  g.jumpT-=dt;
  if(g.jumpT<=0){
   g.jumpT=0;
   SFX.land();
   if(g.jumpBuf>0){g.jumpT=JUMP_DUR;g.jumpBuf=0;SFX.jump()}
  }
 }

 // Update floating pops
 for(let i=g.pops.length-1;i>=0;i--){
  g.pops[i].life-=dt;
  if(g.pops[i].life<=0)g.pops.splice(i,1);
 }

 // Lateral movement (crisp on dry road, inertial drift on rain/snow!)
 if(g.slip>0){
  const spring=16-g.slip*6.5;
  const damp=6.8-g.slip*3.4;
  g.vx+=((g.target-g.x)*spring-g.vx*damp)*dt;
  g.x+=g.vx*dt;
  if(g.x<-1.18){g.x=-1.18;g.vx=Math.max(0,g.vx)}
  if(g.x>1.18){g.x=1.18;g.vx=Math.min(0,g.vx)}
 }else{
  const diff=g.target-g.x;
  const stepX=Math.sign(diff)*Math.min(Math.abs(diff),dt*11.5);
  g.x+=stepX;
  g.vx=diff*5;
 }

 // Find next upcoming signal & bump for cues + stop logic
 let activeSignal=null,nextBump=null;
 for(const e of g.events){
  const d=e.at-g.m;
  if(e.kind==='signal'&&!e.done&&d>-4&&d<46){activeSignal=e;break}
 }
 for(const e of g.events){
  const d=e.at-g.m;
  if(e.kind==='bump'&&!e.done&&d>0&&d<34){nextBump=e;break}
 }

 g.braking=keys.brake&&g.jumpT<=0;

 // Speed & red-light waiting
 if(g.wait&&activeSignal){
  g.curSpeed=0;
  activeSignal.waitT+=dt;
  if(activeSignal.waitT>=.78&&activeSignal.phase===0){
   activeSignal.phase=1; // Yellow ready flash
  }
  if(activeSignal.waitT>=1.12){
   activeSignal.phase=2;
   activeSignal.done=true;
   g.wait=false;
   g.cleanSignals++;
   const perfect=activeSignal.at-g.m<=12;
   const bonusT=perfect?2.2:1.4;
   g.time+=bonusT;
   g.score+=perfect?260:180;
   if(perfect)g.heat=Math.min(100,g.heat+3);
   g.curSpeed=g.baseSpeed*.82;
   SFX.greenBell();
   SFX.rev();
   addPop(perfect?`퍼펙트 정지! +${bonusT}초`:`신호 준수! +${bonusT}초`,mint);
  }
 }else{
  g.wait=false;
  const brakeDecel=(44-g.slip*18);
  const accelRate=(22-g.slip*5);
  if(g.braking){
   g.curSpeed=Math.max(0,g.curSpeed-brakeDecel*dt);
  }else{
   const targetSpd=g.stun>0?g.baseSpeed*.72:g.baseSpeed;
   if(g.curSpeed<targetSpd)g.curSpeed=Math.min(targetSpd,g.curSpeed+accelRate*dt);
   else g.curSpeed=Math.max(targetSpd,g.curSpeed-14*dt);
  }
  // Check if stopped cleanly in red-light stop zone!
  if(activeSignal&&!activeSignal.done){
   const d=activeSignal.at-g.m;
   if(g.braking&&d<=25&&d>=-2.5&&g.curSpeed<=4.2){
    g.wait=true;
    g.curSpeed=0;
    activeSignal.waitT=0;
    SFX.stopOk();
    addPop('정지선 안착!',gold);
   }
  }
 }

 // Advance distance
 const prevM=g.m;
 g.m+=g.curSpeed*dt;
 g.speed=g.baseSpeed;
 g.score+=g.curSpeed*dt*1.2;

 // Cool down jjamppong over time (cools slightly faster while waiting in rain/snow)
 const coolMult=g.wait?1.15:1;
 g.heat=Math.max(MIN_HEAT,g.heat-g.cool*coolMult*dt);

 // Engine audio
 SFX.setEngine(g.curSpeed/Math.max(1,g.baseSpeed),!g.finished&&!paused);

 // Cue banner & brake glow
 if(g.wait&&activeSignal){
  el.cue.textContent=activeSignal.phase===1?'🟡 곧 초록불! 출발 준비!':'🛑 정지선 안착! 초록불 대기 중...';
  el.cue.className=activeSignal.phase===1?'warn':'stop';
  el.brake.classList.remove('ready');
 }else if(activeSignal&&activeSignal.at-g.m<=38){
  el.cue.textContent=g.slip>=.45?'🚦 빨간불! 빗길·눈길 미리 [정지] (↓)':'🚦 빨간불! 정지선 앞에서 [정지] (↓)';
  el.cue.className='stop';
  el.brake.classList.add('ready');
 }else if(nextBump&&nextBump.at-g.m<=28){
  el.cue.textContent='⚡ 과속방지턱! [점프] (Space)';
  el.cue.className='warn';
  el.brake.classList.remove('ready');
 }else{
  el.cue.textContent='';
  el.cue.className='';
  el.brake.classList.remove('ready');
 }

 // Check event crossings
 const jh=jumpHeight(g);
 for(const e of g.events){
  if(e.done)continue;
  const d=e.at-g.m;
  if(e.kind==='signal'){
   if(d<-2.6&&!g.wait){
    // Ran a red light!
    e.done=true;e.violated=true;e.phase=0;
    g.violations++;
    g.soup=Math.max(0,g.soup-18);
    g.time=Math.max(0,g.time-2);
    g.curSpeed*=.58;
    g.stun=.65;g.shake=.38;g.splash=.45;g.combo=0;
    SFX.violation();
    addPop('신호 위반! 국물 -18% · -2초',red);
   }
  }else if(e.kind==='bump'){
   if(d<=1.6&&prevM<=e.at+2){
    e.done=true;
    if(jh>.20){
     g.jumps++;g.combo++;g.score+=140+g.combo*20;
     g.heat=Math.min(100,g.heat+1.2);
     SFX.stopOk();
     addPop('나이스 점프!',gold);
    }else{
     g.soup=Math.max(0,g.soup-16);
     g.curSpeed*=.56;
     g.stun=.55;g.shake=.36;g.splash=.5;g.combo=0;
     SFX.bumpHit();
     addPop('방지턱 덜컹! 국물 -16%',red);
    }
   }
  }else if(e.kind==='puddle'){
   if(d<=1.4&&d>=-1.8){
    const hit=e.lanes.some(l=>Math.abs(g.x-l)<.48);
    if(hit&&jh<.25){
     e.done=true;
     const push=(g.x>=0?-1:1)*(2.2+g.slip*1.4);
     g.vx+=push;
     g.soup=Math.max(0,g.soup-4);
     SFX.slip();
     addPop(g.theme===4?'빙판 미끄러짐!':'물웅덩이 미끄러짐!','#8ce8ff');
    }
   }
  }else if(e.kind==='coin'){
   if(d<=2.2&&d>=-2.0){
    const hit=e.lanes.some(l=>Math.abs(g.x-l)<.52);
    if(hit){
     e.done=true;
     g.coins++;
     g.heat=Math.min(100,g.heat+9);
     g.soup=Math.min(100,g.soup+3);
     g.score+=150;
     SFX.coin();
     addPop('보온 +9°C!',gold);
    }
   }
  }else if(e.kind==='cone'||e.kind==='car'){
   if(d<=1.8&&d>=-1.8){
    const hit=e.lanes.some(l=>Math.abs(g.x-l)<.44);
    if(hit){
     if(e.kind==='cone'&&jh>.42){
      e.done=true;g.score+=100;addPop('라바콘 점프!',mint);
     }else if(g.stun<=0){
      e.done=true;
      const dmg=e.kind==='car'?22:14;
      g.soup=Math.max(0,g.soup-dmg);
      g.curSpeed*=e.kind==='car'?.46:.60;
      g.stun=e.kind==='car'?.72:.52;
      g.shake=e.kind==='car'?.48:.32;
      g.splash=.55;g.combo=0;
      if(e.kind==='car')SFX.crash();else SFX.bumpHit();
      addPop(e.kind==='car'?`택시 충돌! 국물 -${dmg}%`:`라바콘 충돌! 국물 -${dmg}%`,red);
     }
    }
   }
  }
 }

 // Endless checkpoint handling
 if(g.infinite&&g.m>=g.nextGoal){
  g.deliveries++;
  g.score+=500+g.deliveries*120;
  g.time+=16;
  g.soup=Math.min(100,g.soup+35);
  g.heat=96;
  const nextStart=g.nextGoal;
  g.nextGoal+=450;
  g.level=Math.min(10,g.deliveries+1);
  const newTheme=g.deliveries%5;
  const themeNames=['낮 골목','노을 대로','밤 번화가','장마 폭우','눈길 빙판'];
  g.theme=newTheme;
  g.baseSpeed=Math.min(37,24+g.deliveries*1.35);
  g.slip=newTheme===3?.52:newTheme===4?.75:newTheme===2?.12:0;
  g.cool=.72+Math.min(.55,g.deliveries*.06);
  g.stageName=`∞ 무한 배달 · ${g.deliveries+1}호 (${themeNames[newTheme]})`;
  const segCfg={lv:g.level,signals:Math.min(4,2+Math.floor(g.deliveries/2)),bumps:Math.min(6,3+Math.floor(g.deliveries/2)),slip:g.slip};
  const more=generateSegment(nextStart,g.nextGoal,segCfg,9001+g.deliveries*3571);
  g.events=g.events.filter(e=>e.at>g.m-40).concat(more);
  scene();
  SFX.checkpoint();
  showToast(`🍜 ${g.deliveries}호 배달 완료! +16초 · 새 짬뽕 교체!`,2200);
 }

 // Check win / lose
 if(!g.infinite&&g.m>=g.length){
  finishStage(true);
 }else if(g.soup<=0){
  finishStage(false,'짬뽕 국물을 다 쏟아버렸어요!');
 }else if(g.heat<=MIN_HEAT){
  finishStage(false,'짬뽕이 50°C 이하로 식어버렸어요!');
 }else if(g.time<=0){
  finishStage(false,'배달 제한 시간이 초과됐어요!');
 }
}

function updateHUD(){
 const g=run;if(!g)return;
 const soupPct=Math.round(g.soup);
 const heatC=Math.round(g.heat);
 const heatPct=Math.max(0,Math.min(100,(g.heat-MIN_HEAT)/(100-MIN_HEAT)*100));
 el.soup.textContent=soupPct+'%';
 el.soup.classList.toggle('low',soupPct<35);
 el.sBar.style.transform=`scaleX(${Math.max(0,soupPct/100)})`;
 el.heat.textContent=heatC+'°C';
 el.heat.classList.toggle('low',heatC<62);
 el.hBar.style.transform=`scaleX(${heatPct/100})`;
 el.time.textContent=g.time.toFixed(1)+'초';
 el.time.classList.toggle('low',g.time<7);
 el.clockLabel.textContent=g.infinite?'남은 시간':'남은 시간';
 el.name.textContent=g.stageName;
 if(g.infinite){
  const segProg=((g.m%450)/450);
  el.progress.style.transform=`scaleX(${segProg})`;
  el.distance.textContent=`${Math.floor(g.m)}m · ${g.deliveries}건`;
 }else{
  const prog=Math.max(0,Math.min(1,g.m/g.length));
  el.progress.style.transform=`scaleX(${prog})`;
  el.distance.textContent=`${Math.max(0,Math.ceil(g.length-g.m))}m 남음`;
 }
}

function computeReceiptData(g,stars){
 const now=new Date();
 const pad2=n=>String(n).padStart(2,'0');
 const dateStr=`${now.getFullYear()}.${pad2(now.getMonth()+1)}.${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
 const orderNo=`#MZ-${String(1000+(Math.floor(g.score)%8999))}`;
 const totalSig=g.cleanSignals+g.violations;
 const sigRate=totalSig>0?Math.round(g.cleanSignals/totalSig*100):100;
 let rankTitle='동네 새내기 라이더',quote='안전 제일! 다음엔 국물 한 방울도 안 흘린다냥!';
 if(g.infinite){
  rankTitle=g.deliveries>=5?'전설의 무한 철가방':g.deliveries>=2?'폭주 짬뽕 마스터':'야식 특공 라이더';
  quote=g.deliveries>=3?'신호도 지키고 국물도 지키는 K-배달의 신!':'비바람이 몰아쳐도 짬뽕 배달은 멈추지 않는다냥!';
 }else if(stars===3){
  rankTitle=g.level===10?'전설의 달동네 철가방':'불꽃 짬뽕 수호자';
  quote='면 불기 전에 왔습니다. 리뷰 별 5개 부탁드린다냥!';
 }else if(stars===2){
  rankTitle='베테랑 신호등 라이더';
  quote='뜨끈한 국물 사수 완료! 별 3개도 금방이다냥!';
 }
 return{
  infinite:g.infinite,
  stageNum:g.level,
  stageLabel:g.infinite?`무한 배달 · 최고 ${Math.floor(g.m)}m`:`${g.level}단계 · ${g.shortName}`,
  stars,
  deliveries:g.deliveries,
  rankTitle,
  orderNo,
  dateStr,
  soup:Math.round(g.soup),
  heat:Math.round(g.heat),
  signalText:`${g.cleanSignals} / ${totalSig} (${sigRate}%)`,
  violations:g.violations,
  jumps:g.jumps,
  distTimeText:g.infinite?`${Math.floor(g.m)}m / ${g.deliveries}건`:`${g.length}m / ${g.time.toFixed(1)}초 남음`,
  totalStars:totalStars(),
  score:Math.round(g.score),
  stampTop:g.infinite?'무한 질주!':'국물 사수!',
  stampBot:g.infinite?`${g.deliveries}건 달성`:'배달 완료',
  quote
 };
}

function finishStage(won,reason=''){
 const g=run;
 g.finished=true;
 SFX.stopEngine();
 updateHUD();
 drawRace();

 if(g.infinite){
  g.score=Math.round(g.score);
  const newBest=g.deliveries>save.endlessBestDeliv||g.m>save.endlessBestDist;
  if(g.deliveries>save.endlessBestDeliv)save.endlessBestDeliv=g.deliveries;
  if(g.m>save.endlessBestDist)save.endlessBestDist=Math.floor(g.m);
  if(g.score>save.endlessBestScore)save.endlessBestScore=g.score;
  persistSave();
  SFX.fail();
  lastReceiptData=computeReceiptData(g,0);
  const cv=buildReceiptCanvas(lastReceiptData);
  const prevUrl=cv.toDataURL('image/png');
  openModal(`
   <span class="badge">${newBest?'🎉 신기록 달성!':'∞ 무한 배달 종료'}</span>
   <h2 id="heading">무한 배달 ${g.deliveries}건 완주!</h2>
   <p>${reason}</p>
   <div class="stats">
    <div><small>배달 건수</small><b>${g.deliveries}건</b></div>
    <div><small>주행 거리</small><b>${Math.floor(g.m)}m</b></div>
    <div><small>점수</small><b>${g.score.toLocaleString()}</b></div>
   </div>
   <img class="receipt-preview" src="${prevUrl}" alt="베스트 라이더 배달 영수증 미리보기">
   <button class="primary" id="m-dl">🧾 영수증 PNG 저장 (1080×1350)</button>
   <div class="row">
    <button id="m-retry" class="gold">다시 달리기</button>
    <button id="m-home">홈으로</button>
   </div>
  `);
  $('m-dl').onclick=()=>{downloadReceiptPNG(lastReceiptData);SFX.click();showToast('영수증 PNG 저장 완료!')};
  $('m-retry').onclick=()=>{SFX.click();startEndless()};
  $('m-home').onclick=()=>{SFX.click();goHome()};
  return;
 }

 if(won){
  const soup=Math.round(g.soup),heat=Math.round(g.heat);
  let stars=1;
  if(soup>=65&&heat>=70)stars=2;
  if(soup>=85&&heat>=80&&g.violations===0)stars=3;
  g.score=Math.round(g.score+soup*15+heat*10+g.time*40+stars*300-g.violations*250);
  if((save.stars[g.level]||0)<stars)save.stars[g.level]=stars;
  if((save.bestScore[g.level]||0)<g.score)save.bestScore[g.level]=g.score;
  if(g.level>=save.unlocked&&g.level<10)save.unlocked=g.level+1;
  persistSave();
  SFX.doorbell();
  lastReceiptData=computeReceiptData(g,stars);
  const cv=buildReceiptCanvas(lastReceiptData);
  const prevUrl=cv.toDataURL('image/png');
  const isBoss=g.level===10;
  openModal(`
   <span class="badge">${isBoss?'🏆 전설의 달동네 보스 제패!':`${g.level}단계 배달 완료!`}</span>
   <h2 id="heading">${g.shortName} 클리어!</h2>
   <div class="rating" aria-label="별 ${stars}개">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</div>
   <div class="stats">
    <div><small>짬뽕 국물</small><b>${soup}%</b></div>
    <div><small>도착 온도</small><b>${heat}°C</b></div>
    <div><small>남은 시간</small><b>${g.time.toFixed(1)}초</b></div>
   </div>
   <img class="receipt-preview" src="${prevUrl}" alt="베스트 라이더 배달 영수증 미리보기">
   <button class="primary" id="m-next">${isBoss?'∞ 무한 배달 도전하기':`${g.level+1}단계 바로 출발 ▶`}</button>
   <button id="m-dl">🧾 베스트 라이더 영수증 PNG 저장</button>
   <div class="row">
    <button id="m-retry">즉시 재도전</button>
    <button id="m-stages">단계 선택</button>
   </div>
  `);
  $('m-next').onclick=()=>{SFX.click();isBoss?startEndless():startStage(g.level+1)};
  $('m-dl').onclick=()=>{downloadReceiptPNG(lastReceiptData);SFX.click();showToast('1080×1350 영수증 PNG 저장 완료!')};
  $('m-retry').onclick=()=>{SFX.click();startStage(g.level)};
  $('m-stages').onclick=()=>{SFX.click();showLevels()};
 }else{
  SFX.fail();
  openModal(`
   <span class="badge" style="background:#ffd3ce">${g.level}단계 배달 실패</span>
   <h2 id="heading">앗, 짬뽕 비상!</h2>
   <p>${reason}</p>
   <div class="stats">
    <div><small>진행 거리</small><b>${Math.floor(g.m)} / ${g.length}m</b></div>
    <div><small>국물</small><b>${Math.round(g.soup)}%</b></div>
    <div><small>온도</small><b>${Math.round(g.heat)}°C</b></div>
   </div>
   <button class="primary" id="m-retry">즉시 재도전 (R)</button>
   <div class="row">
    <button id="m-stages">단계 선택</button>
    <button id="m-home">홈으로</button>
   </div>
  `);
  $('m-retry').onclick=()=>{SFX.click();startStage(g.level)};
  $('m-stages').onclick=()=>{SFX.click();showLevels()};
  $('m-home').onclick=()=>{SFX.click();goHome()};
 }
}

function openModal(html){
 el.panel.innerHTML=html;
 el.veil.hidden=false;
 const focusEl=el.panel.querySelector('button:not(:disabled)');
 if(focusEl)focusEl.focus();
}
function closeModal(){
 el.veil.hidden=true;
 el.panel.innerHTML='';
}

function showLevels(){
 const items=STAGES.map(s=>{
  const unlocked=s.lv<=save.unlocked;
  const st=save.stars[s.lv]||0;
  const weather=s.theme===3?'🌧️':s.theme===4?'❄️':s.theme===2?'🌙':s.theme===1?'🌇':'☀️';
  return `<button data-lv="${s.lv}" ${unlocked?'':'disabled'}>
   <span>${weather} ${s.lv}단계</span>
   <small style="margin:0;color:#132039;font-size:12px">${s.name}</small>
   <span class="${unlocked?'lv-stars':'lv-lock'}">${unlocked?('★'.repeat(st)+'☆'.repeat(3-st)):'🔒 잠김'}</span>
  </button>`;
 }).join('');
 openModal(`
  <span class="badge">누적 별점 ★ ${totalStars()} / 30</span>
  <h2 id="heading">단계 선택 (1~10)</h2>
  <div id="list">${items}</div>
  ${lastReceiptData?'<button id="m-last-dl" style="margin-top:12px">🧾 최근 배달 영수증 PNG 저장</button>':''}
  <button id="m-close" style="margin-top:10px">닫기</button>
 `);
 el.panel.querySelectorAll('#list button[data-lv]').forEach(btn=>{
  btn.onclick=()=>{SFX.click();startStage(Number(btn.dataset.lv))};
 });
 const dlBtn=$('m-last-dl');
 if(dlBtn)dlBtn.onclick=()=>{downloadReceiptPNG(lastReceiptData);SFX.click();showToast('영수증 PNG 저장 완료!')};
 $('m-close').onclick=()=>{SFX.click();closeModal()};
}

function showHelp(){
 const wasRunning=run&&!run.finished&&!paused;
 if(wasRunning)paused=true;
 openModal(`
  <h2 id="heading">배달 라이더 수칙</h2>
  <div class="instructions">
   <p><b>1. 차선 변경 (← → / 스와이프)</b><br>택시와 라바콘을 피해 국물을 지키세요.</p>
   <p><b>2. 과속방지턱 점프 (Space / 위 스와이프)</b><br>노란 방지턱 앞에서 점프하면 국물 안 쏟고 보너스!</p>
   <p><b>3. 빨간불 정지선 (↓ / 정지 버튼 꾹)</b><br>정지선 앞에서 멈추면 <b>시간 보너스 + 초록불 출발!</b> 무시하면 신호 위반 페널티!</p>
   <p><b>4. 빗길·눈길 & 보온 코인</b><br>8~10단계는 노면이 미끄러워요! 불꽃 코인을 먹어 짬뽕 온도(50°C 이상)를 지키세요.</p>
  </div>
  <button class="primary" id="m-ok">알겠어요! 출발!</button>
 `);
 $('m-ok').onclick=()=>{
  SFX.click();closeModal();
  if(wasRunning){paused=false;lastTs=performance.now()}
 };
}

function togglePause(){
 if(!run||run.finished)return;
 paused=!paused;
 if(paused){
  SFX.stopEngine();
  openModal(`
   <h2 id="heading">잠깐 숨 고르기</h2>
   <p>${run.stageName} · ${Math.floor(run.m)}m 주행 중</p>
   <button class="primary" id="m-resume">계속 달리기</button>
   <div class="row">
    <button id="m-retry">즉시 재도전</button>
    <button id="m-home">홈으로</button>
   </div>
  `);
  $('m-resume').onclick=()=>{SFX.click();closeModal();paused=false;lastTs=performance.now()};
  $('m-retry').onclick=()=>{SFX.click();run.infinite?startEndless():startStage(run.level)};
  $('m-home').onclick=()=>{SFX.click();goHome()};
 }else{
  closeModal();lastTs=performance.now();
 }
}

// Button & keyboard bindings
el.sound.onclick=()=>{SFX.toggle();updateSoundIcon()};
el.help.onclick=()=>{SFX.click();showHelp()};
el.pause.onclick=()=>{SFX.click();togglePause()};
el.start.onclick=()=>{SFX.click();startStage(save.unlocked)};
el.levels.onclick=()=>{SFX.click();showLevels()};
el.endless.onclick=()=>{SFX.click();startEndless()};

window.addEventListener('keydown',e=>{
 if(e.repeat&&(e.code==='ArrowLeft'||e.code==='ArrowRight'||e.code==='KeyA'||e.code==='KeyD'||e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW'))return;
 if(e.code==='KeyM'){SFX.toggle();updateSoundIcon();return}
 if(e.code==='Escape'||e.code==='KeyP'){if(run&&!run.finished)togglePause();else if(!el.veil.hidden)closeModal();return}
 if(e.code==='KeyR'&&run&&(paused||run.finished)){
  run.infinite?startEndless():startStage(run.level);return;
 }
 if(!run||paused||run.finished)return;
 if(e.code==='ArrowLeft'||e.code==='KeyA'){e.preventDefault();moveLane(-1)}
 else if(e.code==='ArrowRight'||e.code==='KeyD'){e.preventDefault();moveLane(1)}
 else if(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW'){e.preventDefault();triggerJump()}
 else if(e.code==='ArrowDown'||e.code==='KeyS'){e.preventDefault();keys.brake=true}
});
window.addEventListener('keyup',e=>{
 if(e.code==='ArrowDown'||e.code==='KeyS')keys.brake=false;
});

// Touch pad controls (pointer events work on both mobile touch & desktop mouse!)
el.pad.querySelectorAll('button[data-key]').forEach(btn=>{
 const k=btn.dataset.key;
 const down=ev=>{
  ev.preventDefault();
  btn.classList.add('active');
  if(k==='left')moveLane(-1);
  else if(k==='right')moveLane(1);
  else if(k==='jump')triggerJump();
  else if(k==='brake')keys.brake=true;
 };
 const up=ev=>{
  ev.preventDefault();
  btn.classList.remove('active');
  if(k==='brake')keys.brake=false;
 };
 btn.addEventListener('pointerdown',down);
 btn.addEventListener('pointerup',up);
 btn.addEventListener('pointercancel',up);
 btn.addEventListener('pointerleave',()=>{btn.classList.remove('active');if(k==='brake')keys.brake=false});
});

// Swipe gestures on race canvas
let touchStart=null;
view.addEventListener('pointerdown',e=>{
 if(!run||paused||run.finished)return;
 touchStart={x:e.clientX,y:e.clientY,t:performance.now(),acted:false};
});
view.addEventListener('pointermove',e=>{
 if(!touchStart||touchStart.acted||!run||paused||run.finished)return;
 const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;
 if(Math.abs(dx)>28&&Math.abs(dx)>Math.abs(dy)*1.15){
  moveLane(dx>0?1:-1);touchStart.acted=true;
 }else if(dy<-32&&Math.abs(dy)>Math.abs(dx)*1.15){
  triggerJump();touchStart.acted=true;
 }else if(dy>34&&Math.abs(dy)>Math.abs(dx)*1.15){
  keys.brake=true;touchStart.acted=true;
 }
});
const clearSwipe=()=>{touchStart=null;keys.brake=false};
view.addEventListener('pointerup',clearSwipe);
view.addEventListener('pointercancel',clearSwipe);

// Init UI
updateSoundIcon();
updateHomeMeta();

// Expose clean debug/test handle for QA verification
window.__deliveryDash={
 get run(){return run},
 get save(){return save},
 stages:STAGES,
 startStage,startEndless,goHome,moveLane,triggerJump,
 setBrake(v){keys.brake=!!v},
 get lastReceiptData(){return lastReceiptData},
 buildReceiptCanvas,downloadReceiptPNG
};
