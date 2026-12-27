'use strict';
const $=sel=>document.querySelector(sel);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const saveKey='lastTrain.run.v1';
let data={best:0,infinite:0,unlocked:1,cleared:false,mute:false};
try{Object.assign(data,JSON.parse(localStorage.getItem(saveKey)))}catch{}
const save=()=>{try{localStorage.setItem(saveKey,JSON.stringify(data))}catch{}};
const stages=['퇴근 승강장','계단의 늪','잔액 주의','인파 돌파','짐짝 주의보','역주행 통로','환승 미로','퇴근 대란','심야 질주','막차 승강장'];
const num=n=>String(n).padStart(2,'0'),fmt=n=>n.toLocaleString('ko-KR');
let mode='home',state,modal='',last=0,idle=0,audioCtx;

function unlockAudio(){
 if(data.mute)return;
 try{
  if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
 }catch{}
}
function beep(kind){
 if(data.mute||!audioCtx)return;
 const effects={coin:[980,1470,.085],jump:[320,820,.15],slide:[410,95,.18],move:[210,270,.05],hit:[135,38,.23],clear:[630,1260,.24],miss:[250,58,.43],start:[420,720,.105]};
 const [a,b,d]=effects[kind],t=audioCtx.currentTime;
 let o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=kind==='hit'?'sawtooth':'square';
 o.frequency.value=a;o.frequency.exponentialRampToValueAtTime(b,t+d);
 g.gain.setValueAtTime(.034,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(g).connect(audioCtx.destination);o.start();o.stop(t+d)
}
function soundUI(){
 $('#sound use').setAttribute('href',data.mute?'#silent':'#volume');
 $('#sound').setAttribute('aria-label',data.mute?'소리 켜기':'소리 끄기');
}
$('#sound').onclick=()=>{data.mute=!data.mute;save();soundUI();unlockAudio();beep('coin')};
soundUI();
function resize(){
 const width=screenCanvas.clientWidth,height=screenCanvas.clientHeight;
 unit=Math.min(width/222,height/312);
 W=screenCanvas.width=Math.round(width/unit);H=screenCanvas.height=Math.round(height/unit);
 ctx.imageSmoothingEnabled=false;
 ground=Math.round(H*(mode==='home'?.628:.346));
 sky=document.createElement('canvas');sky.width=W;sky.height=ground;
 art=sky.getContext('2d');backdrop(W,ground,mode==='home'?0:state.level-1);art=ctx;
 render()
}
window.addEventListener('resize',resize);
function dismiss(){
 $('#shade').hidden=true;modal='';if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function show(name,title,body){
 modal=name;$('#shade').hidden=false;$('#heading').textContent=title;$('#content').innerHTML=body;$('#shade').scrollTop=0;
 $('#close').focus({preventScroll:true})
}
function home(){
 dismiss();mode='home';$('#home').hidden=false;$('#game').hidden=true;$('#pause').hidden=true;$('#help').hidden=false;
 $('#record').textContent=fmt(Math.max(data.best,data.infinite));
 $('#startText').textContent=data.unlocked>1&&!data.cleared?'이어 달리기 · '+num(data.unlocked):'달리기 시작';
 resize()
}
function guide(play){
 show('help','막차 타는 법',`
 <p>남은 시간은 <b>90초</b>. 자동으로 달리는 고양이를 도와 10구간을 통과하세요.</p>
 <p><b>↑ ↓</b>　위아래 칸으로 이동해 빨간 개찰구, 인파, 역방향 계단을 피하세요.</p>
 <p><b>점프 · Space</b>　캐리어를 뛰어넘어요. 다른 장애물은 칸을 바꿔야 해요.</p>
 <p><b>슬라이딩 · Shift</b>　마지막에 탑승 신호가 뜨면 눌러요. 어느 칸이든 탑승할 수 있어요.</p>
 <p>충돌하면 하트 1개와 2초를 잃어요. 구간 통과 시 하트 1개 회복! 무한 모드는 시간 제한 없이 10구간마다 탑승해요.</p>
 <button class="yellow" data-do="${play?'go':'home'}">${play?'출발!':'확인'}</button>`)
}
$('#help').onclick=()=>guide(false);
$('#start').onclick=()=>{unlockAudio();if(!data.taught)guide(true);else campaign()};
function campaign(){start(data.cleared?1:data.unlocked,false)}
$('#stages').onclick=()=>{
 show('map','환승 노선도','<p>완주한 구간부터 다시 달릴 수 있어요. 중간 출발은 앞 구간당 8초를 뺀 시간으로 시작해요.</p><div class="route">'+stages.map((s,i)=>'<button title="'+s+'" data-level="'+(i+1)+'" '+(i+1>data.unlocked?'disabled':i+1===data.unlocked?'class="yellow"':'class="aqua"')+'>'+num(i+1)+'</button>').join('')+'</div><p>캠페인 최고 '+fmt(data.best)+'점<br>무한 최고 '+fmt(data.infinite)+'점</p>')
};
$('#endless').onclick=()=>start(1,true);
function pause(){
 if(mode!=='play')return;
 mode='paused';show('pause','잠깐 정차 중','<p>↑ ↓ 칸 이동　·　Space 점프<br>Shift 막차 탑승　·　P 일시 정지</p><button class="yellow" data-do="resume">계속 달리기</button><button data-do="retry">다시 시작</button><button data-do="home">처음 화면</button>')
}
function resume(){dismiss();mode='play';last=performance.now()}
$('#pause').onclick=pause;
$('#close').onclick=()=>{if(mode==='paused')resume();else if(mode==='result')home();else dismiss()};
$('#content').onclick=e=>{
 const btn=e.target.closest('button');if(!btn||btn.disabled)return;
 if(btn.dataset.level){start(+btn.dataset.level,false);return}
 switch(btn.dataset.do){
  case 'go':data.taught=true;save();campaign();break;
  case 'home':home();break;
  case 'resume':resume();break;
  case 'retry':start(state.infinite?1:state.level,state.infinite);break;
  case 'all':start(1,false);break;
  case 'download':ticket();break
 }
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function start(level,infinite){
 unlockAudio();beep('start');dismiss();
 $('#home').hidden=true;$('#game').hidden=false;$('#pause').hidden=false;$('#help').hidden=true;
 mode='play';last=performance.now();
 state={level,infinite,first:level,elapsed:0,time:90-(level-1)*8,hearts:3,coins:0,points:0,lane:1,y:1,jump:0,slide:0,damage:0,dist:0,done:0,board:0,won:false,seed:Math.floor(Math.random()*99999)};
 sectionStart()
}
function sectionStart(){
 const s=state,n=s.level;
 s.t=0;s.objects=[];s.board=0;s.wait=0;
 s.speed=2.52-Math.min(1.03,(n-1)*.098);
 let random=seed(s.infinite?s.seed+n*9213:n*20487),count=Math.min(7,3+Math.floor(n/3)+Math.floor(s.done/15));
 let previous=1;
 for(let i=0;i<count;i++){
  const when=1.94+i*4.9/(count-1);
  let bad=Math.floor(random()*3);
  if(i===0&&n===1)bad=1;
  if(bad===previous&&i)bad=(bad+1)%3;
  let type=['case','stairs','gate','crowd'][(n-1+i)%Math.min(n+1,4)];
  const safe=bad===1?(random()<.5?0:2):1;
  s.objects.push({at:when,lane:bad,type});
  if(n>=4&&(i+n)%3===0||n>=8&&i%2===0)s.objects.push({at:when,lane:3-safe-bad,type:type==='case'?'crowd':'case'});
  if(n>=6&&i===1){ // A full row always has a jumpable suitcase
   s.objects=s.objects.filter(o=>o.at!==when);
   for(let l=0;l<3;l++)s.objects.push({at:when,lane:l,type:l===1?'case':'gate'})
  }else{
   for(let k=0;k<2;k++)s.objects.push({at:when-.24+k*.24,lane:safe,type:'coin'})
  }
  previous=bad
 }
 s.objects.sort((a,b)=>a.at-b.at);
 say((s.infinite?'∞ '+(s.done+1):'STAGE '+num(n))+'　'+stages[n-1],1.42);
 resize()
}
function say(str,seconds){state.message=str;state.until=state.elapsed+seconds}
function input(move){
 if(mode!=='play'||state.board>0)return;
 const s=state;
 if(move==='slide'&&s.wait>0){
  s.board=.001;s.jump=0;s.slide=1;s.points+=500;s.done++;s.won=true;
  say('막차 탑승 성공!',1);beep('clear');return
 }
 if(s.wait)return;
 if(move==='up'||move==='down'){
  s.lane=Math.max(0,Math.min(2,s.lane+(move==='up'?-1:1)));beep('move')
 }else if(move==='jump'&&s.jump<=0&&s.slide<=0){s.jump=.72;beep('jump')}
 else if(move==='slide'&&s.jump<=0&&s.slide<=0){s.slide=.52;beep('slide')}
}
const keymap={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'jump',ShiftLeft:'slide',ShiftRight:'slide',ArrowRight:'slide'};
document.addEventListener('keydown',e=>{
 if(e.code==='Escape'||e.code==='KeyP'){
  if(e.repeat)return;
  if(modal)$('#close').click();else pause();return
 }
 if(e.code==='Tab'&&modal){
  let nodes=[...document.querySelectorAll('#shade button:enabled')];
  if(e.shiftKey&&document.activeElement===nodes[0]){nodes.at(-1).focus();e.preventDefault()}
  else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){nodes[0].focus();e.preventDefault()}
 }
 if(mode==='play'&&keymap[e.code]){e.preventDefault();if(!e.repeat)input(keymap[e.code])}
 else if(e.code==='Enter'&&mode==='home'&&!modal&&document.activeElement===document.body)$('#start').click()
});
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('held');input(b.dataset.key)};
 b.onlostpointercapture=()=>b.classList.remove('held');
 b.onclick=e=>{if(e.detail===0)input(b.dataset.key)}
}
let startTouch;
$('#game').onpointerdown=e=>{if(e.target.closest('button'))return;startTouch=[e.clientX,e.clientY,e.pointerId]};
$('#game').onpointerup=e=>{
 if(startTouch&&startTouch[2]===e.pointerId){
  let dy=e.clientY-startTouch[1],dx=e.clientX-startTouch[0];
  input(Math.abs(dy)>24?dy>0?'down':'up':dx>30||state.wait?'slide':'jump');startTouch=null
 }
};
const faults={case:'캐리어! 점프로 넘어가요',gate:'잔액 부족! 옆 칸으로',stairs:'역방향 계단! 옆 칸으로',crowd:'인파! 옆 칸으로'};
function tick(dt){
 const s=state;
 s.elapsed+=dt;
 if(s.board>0){
  s.board+=dt;
  if(s.board>.9){
   if(!s.infinite){finish(true,'');return}
   s.level=1;s.hearts=3;s.won=false;s.slide=0;sectionStart()
  }
  return
 }
 if(!s.infinite){s.time-=dt;if(s.time<=0){finish(false,'90초가 끝났어요');return}}
 s.jump=Math.max(0,s.jump-dt);s.slide=Math.max(0,s.slide-dt);s.damage=Math.max(0,s.damage-dt);
 s.y+=Math.sign(s.lane-s.y)*Math.min(dt*9,Math.abs(s.lane-s.y));
 if(s.wait>0){
  s.wait+=dt;if(s.wait>2.25)finish(false,'문이 닫혔어요. 탑승 신호에 슬라이딩!');
  return
 }
 if(s.level>=6&&s.t<2.01&&s.t+dt>=2.01)say('가운데 칸에서 점프!',1.16);
 s.t+=dt;s.dist+=dt*W*.77/s.speed;
 for(let o of s.objects){
  if(o.used||o.at>s.t)continue;
  o.used=true;
  if(o.lane!==s.lane)continue;
  if(o.type==='coin'){s.points+=30;s.coins++;o.taken=true;beep('coin');continue}
  if(o.type==='case'&&s.jump>.055&&s.jump<.69){s.points+=60;continue}
  if(!s.damage){
   s.hearts--;s.damage=.6;if(!s.infinite)s.time-=2;beep('hit');say(faults[o.type]+(s.infinite?'':'　−2초'),1.05);
   if(s.hearts<=0||s.time<=0&&!s.infinite){finish(false,s.hearts<=0?faults[o.type]:'시간이 모자랐어요');return}
  }
 }
 if(s.t>=8){
  if(s.level===10){s.wait=.001;s.jump=0;s.slide=0;s.lane=1;s.y=1;beep('start');say('지금 슬라이딩!　▶',2.4);return}
  s.level++;s.done++;s.hearts=Math.min(3,s.hearts+1);s.points+=200;
  if(!s.infinite&&s.level>data.unlocked){data.unlocked=s.level;save()}
  beep('clear');sectionStart()
 }
}
function finish(won,reason){
 const s=state;
 s.won=won;mode='result';s.points+=Math.floor(s.t*10)+(won?Math.floor(s.time*10):0);
 const key=s.infinite?'infinite':'best';
 data[key]=Math.max(data[key],s.points);if(won)data.cleared=true;save();beep(won?'clear':'miss');
 const title=won?'막차 탑승 성공!':s.infinite?'무한 질주 종료':'막차를 놓쳤다!';
 show('result',title,`
 <div class="ticket">${s.infinite?'무한 모드 · '+s.done+'구간 통과':'STAGE '+num(s.first)+' → '+num(s.level)}<strong>${fmt(s.points)}점</strong>
 <div>코인 ${s.coins}개　·　${won?'남은 시간 '+s.time.toFixed(1)+'초':'달린 시간 '+s.elapsed.toFixed(1)+'초'}</div></div>
 <p>${won?(s.first===1?'오늘의 막차 탑승권을 받으세요.':'첫 구간부터 90초 완주에도 도전해 보세요.'):reason}</p>
 <button class="yellow" data-do="${won?'all':'retry'}">${won?'처음부터 달리기':s.infinite?'다시 달리기':num(s.level)+'구간 다시 도전'}</button>
 <button data-do="download"><svg><use href="#download"/></svg>탑승권 PNG 저장</button>
 <button data-do="home">처음 화면</button>`)
}
function obstacle(o,x,y,k){
 local(x,y,k,()=>{
  rect(-16,-1,32,3,'#231d4199');
  if(o.type==='case'){
   for(let a of [-7,5])rect(a,-4,4,5,ink);
   rect(-5,-24,10,8,ink);rect(-3,-22,6,6,'#c6bbd2');
   box(-11,-19,22,18,ink);box(-9,-17,18,14,'#ff6447');rect(-8,-16,15,2,'#ffbd72');
   for(let a=-6;a<=6;a+=6)rect(a,-13,2,9,'#b92b46');
   rect(1,-12,5,4,cream)
  }else if(o.type==='crowd'){
   for(let a of [-10,10,0]){
    let b=a? -3:0;
    rect(a-4,b-10,3,10,ink);rect(a+1,b-10,3,10,ink);
    box(a-7,b-20,14,15,ink);box(a-5,b-18,10,11,a===0?'#f88446':a<0?'#638fcd':'#b66faa');
    box(a-6,b-29,12,13,ink);rect(a-4,b-24,8,6,'#ffbb83');
    rect(a-3,b-23,1,2,ink);rect(a+2,b-23,1,2,ink);
    rect(a-4,b-15,5,3,cream)
   }
  }else if(o.type==='gate'){
   for(let a of [-15,7]){rect(a,-27,10,28,ink);rect(a+2,-25,6,23,'#8fa3bf');rect(a+2,-24,6,5,'#ff444f');rect(a+2,-17,3,13,cream)}
   rect(-5,-17,12,12,'#ec3447');line(-3,-15,4,-8,cream,2);line(4,-15,-3,-8,cream,2);
   box(-19,-39,38,13,ink);label('잔액 부족',0,-32,8,'#ff977b')
  }else{
   for(let i=0;i<5;i++){
    let a=i*6-15,b=-6-i*4;
    rect(a,b,7,-b,ink);rect(a+1,b+1,6,3,'#afa8bd');rect(a+1,b+1,6,1,cream)
   }
   line(-19,-12,12,-33,ink,5);line(-18,-11,13,-32,'#fa4450',2);
   for(let a of [-8,0,8]){line(a,-10,a-3,-7,gold,2);line(a-3,-7,a,-4,gold,2)}
  }
  if(o.type!=='gate'){
   let top=o.type==='case'?-30:-39;
   box(-5,top-5,11,10,ink);rect(-3,top-4,7,8,'#f43550');rect(0,top-3,1,4,cream);rect(0,top+2,1,1,cream)
  }
 })
}
function setLabel(selector,text){const node=$(selector);if(node.textContent!==text)node.textContent=text}
function arena(){
 let s=state,g=ground,gap=H*.144,k=Math.min(W/171,gap/47,1.45),runnerX=Math.floor(W*.22),offset=s.dist;
 station(g,offset,true);
 for(let lane=0;lane<3;lane++){
  let y=Math.round(g+lane*gap);
  rect(0,y,W,Math.ceil(gap),['#66648b','#504f78','#413f69'][lane]);
  if(s.lane===lane)rect(0,y,W,Math.ceil(gap),'#52e4e333');
  for(let x=-Math.floor(offset)%48;x<W;x+=48){
   line(x,y,x-gap*.35,y+gap,'#252a4a50');
   rect(x,y,27,2,'#d3c7dc88');
   rect(x+4,y+gap*.56,8,1,'#ffedd626')
  }
  if(s.lane===lane){
   line(6,y+gap*.4,11,y+gap*.5,mint,2);line(11,y+gap*.5,6,y+gap*.6,mint,2)
  }
 }
 rect(0,g+3*gap,W,4,gold);
 for(let a=0;a<W;a+=10)rect(a,g+3*gap+1,4,2,'#bf6249');
 if(s.level===10&&s.t>7.05){
  let q=Math.min(1,(s.t-7.05)/.95);
  const scale=Math.max(.9,Math.min(W/257,gap/40));
  let x=W-q*(W*.31+127*scale);
  train(x,g+gap*1.81,scale,s.board>0?1-Math.max(0,(s.board-.45)*2.3):1-s.wait/2.25);
 }
 const drawCat=()=>{
  let x=runnerX+Math.min(1,s.board*1.95)*(W*.69-runnerX);
  const y=g+(s.y+.75)*gap,jump=Math.sin(s.jump/.72*Math.PI)*gap*.71;
  if(s.board>.55)return;
  rect(x-14*k,y+1,28*k,3,'#14162d88');
  for(let i=0;i<3;i++){
   const p=(s.elapsed*3+i/3)%1;rect(x-(18+p*20)*k,y-p*5,6-5*p,2,'#ffdfb9')
  }
  if(!s.damage||Math.floor(s.damage*12)%2===0||reduced.matches)cat(x,y-jump,k,s.elapsed*12,s.jump?'jump':s.slide?'slide':'run');
 };
 for(let lane=0;lane<3;lane++){
  const y=g+(lane+.75)*gap;
  for(let o of s.objects){
   if(o.lane!==lane||o.taken)continue;
   const x=runnerX+(o.at-s.t)*(W-runnerX)/s.speed;
   if(x< -32||x>W+32)continue;
   if(o.type==='coin')coin(x,y-12*k,k,s.elapsed*7+o.at);else obstacle(o,x,y,k)
  }
  if(Math.round(s.y)===lane)drawCat()
 }
 if(s.damage>.44&&!reduced.matches)rect(0,0,W,H,'#ff334633');
 setLabel('#score',fmt(s.points)+'점');
 setLabel('#timer',s.infinite?'∞':Math.max(0,s.time).toFixed(1));
 setLabel('#stageName',s.infinite?'구간 '+(s.done+1):'STAGE '+num(s.level));
 setLabel('#life','♥'.repeat(s.hearts)+'♡'.repeat(3-s.hearts));
 $('#bar div').style.transform='scaleX('+((s.level-1+Math.min(1,s.t/8))/10)+')';
 setLabel('#notice',s.elapsed<s.until?s.message:'');
 $('[data-key="slide"]').classList.toggle('yellow',s.wait>0);
 $('[data-key="slide"]').classList.toggle('aqua',s.wait===0);
}
function render(){if(mode==='home')homeScene(idle);else arena()}
function frame(time){
 const dt=Math.max(0,(time-last)/1000);last=time;
 if(mode==='home'&&!modal&&!reduced.matches&&Math.floor(time/65)!==Math.floor((time-dt*1000)/65)){idle=time/1000;render()}
 if(mode==='play'){
  if(dt>1.5)pause();
  else{for(let d=dt;d>0&&mode==='play';d-=1/60)tick(Math.min(d,1/60));render()}
 }
 requestAnimationFrame(frame)
}
function ticket(){
 let s=state,c=document.createElement('canvas');c.width=1080;c.height=1350;
 art=c.getContext('2d');art.imageSmoothingEnabled=false;
 rect(0,0,1080,1350,ink);
 box(54,54,972,1242,cream,24);
 box(82,82,916,150,ink,12);
 label('막차 탑승권',130,157,70,cream,'left');label('K  /  90',944,157,50,mint,'right');
 const pic=document.createElement('canvas');pic.width=226;pic.height=88;
 const card=art;art=pic.getContext('2d');art.imageSmoothingEnabled=false;backdrop(226,88,s.level-1);
 train(150,89,.92);cat(96,81,2,0,'jump');coin(136,40,1,0);spark(125,19,3,cream);art=card;
 art.drawImage(pic,88,263,904,352);
 label(s.infinite?'무한 모드  ·  '+s.done+'구간 통과':'STAGE '+num(s.first)+' → '+num(s.level),540,683,42,plum);
 label(s.won?'막차 탑승 성공':s.infinite?'무한 질주 종료':'막차 탑승 실패',540,775,78,s.won?'#007269':'#b93c42');
 label(fmt(s.points)+'점',540,901,112,ink);
 label('코인 '+s.coins+'개    /    '+(s.won?'남은 시간 '+s.time.toFixed(1):'달린 시간 '+s.elapsed.toFixed(1))+'초',540,1002,42,plum);
 for(let a=74;a<1000;a+=31)rect(a,1070,16,4,'#877895');
 for(let a of [54,1026])pixelDisc(a,1071,30,ink);
 let rnd=seed(51+s.points);
 for(let x=140;x<932;){let w=2+Math.floor(rnd()*10);rect(x,1120,w,63,ink);x+=w+3+Math.floor(rnd()*6)}
 label('K-지하철 환승 대작전  ·  막차 90초 러너',540,1239,35,ink);
 art=ctx;
 c.toBlob(blob=>{
  if(!blob)return;
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='막차탑승권-'+s.points+'.png';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
 },'image/png')
}
home();requestAnimationFrame(frame);
