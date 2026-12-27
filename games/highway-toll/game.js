'use strict';
const $=id=>document.getElementById(id), screenCanvas=$('scene'), modal=$('panel'), key='toll-road-v1';
const stages=['들꽃 나들목','소나무 고개','빛바다 대교','단풍 산길','노을 분기점','초승달 고속도로','빗방울 고개','야간 순환로','해맞이 대교','우리 집 앞'];
const skies=[0,0,0,3,1,2,4,2,1,0];
const two=n=>String(n).padStart(2,'0');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let save={stars:Array(10).fill(0),best:0,mute:false},stored=true;
try{
 let data=JSON.parse(localStorage.getItem(key))
 if(data&&Array.isArray(data.stars)&&data.stars.length===10)save=data
}catch{stored=false}
function commit(){try{localStorage.setItem(key,JSON.stringify(save))}catch{stored=false}}
function unlocked(){return Math.min(10,1+save.stars.filter(Boolean).length)}
function total(){return save.stars.reduce((a,b)=>a+b,0)}
let audio,motor,gain
function startAudio(){
 if(save.mute)return
 try{
  if(!audio){
   audio=new AudioContext();motor=audio.createOscillator();gain=audio.createGain()
   motor.type='triangle';motor.frequency.value=69;gain.gain.value=0;motor.connect(gain).connect(audio.destination);motor.start()
  }
  if(audio.state==='suspended')audio.resume().catch(()=>{})
 }catch{}
}
function rev(v){
 if(!gain)return
 gain.gain.setTargetAtTime(save.mute||!v?0:.067,audio.currentTime,.07)
 motor.frequency.setTargetAtTime(46+v*49,audio.currentTime,.08)
}
function beep(f,d,t=0,type='sine',vol=.1){
 if(!audio||save.mute)return
 let o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+t
 o.type=type;o.frequency.value=f;o.connect(g).connect(audio.destination)
 g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(vol,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+d)
 o.start(at);o.stop(at+d+.02)
}
function ding(){beep(880,.19);beep(1320,.32,.078)}
function syncSound(){
 $('waves').setAttribute('d',save.mute?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')
 $('sound').setAttribute('aria-label',save.mute?'효과음 켜기':'효과음 끄기')
}
$('sound').onclick=()=>{save.mute=!save.mute;commit();syncSound();startAudio();rev(mode==='play'?1:0);beep(630,.15)}
syncSound()
let mode='home',g,sky,W,H,hz,last=0,drag=null;
const laneName=['왼쪽','가운데','오른쪽'];
function resize(){
 let width=innerWidth,height=innerHeight,factor=Math.max(1,Math.min(width/266,height/355))
 W=screenCanvas.width=Math.round(width/factor);H=screenCanvas.height=Math.round(height/factor)
 hz=Math.round(H*(H>W?.306:.345));c=screenCanvas.getContext('2d',{alpha:false});c.imageSmoothingEnabled=false;
 if(mode==='home')homeArt(c,W,H)
 else {sky=backdrop(W,hz,g.palette,false,g.level);paint()}
}
function home(){
 mode='home';rev(0);modal.close();$('drive').hidden=true;$('home').hidden=false;$('pause').hidden=true;$('help').hidden=false
 $('stageNo').textContent=two(unlocked());$('goText').textContent=save.stars[9]?'마지막 구간 재도전':save.stars[0]?'캠페인 계속':'캠페인 시작'
 $('total').textContent='★ '+total()+' / 30';$('best').textContent='∞  '+save.best+' m'
 resize()
}
const btn=(id,str,main=false)=>'<button id="'+id+'" class="'+(main?'primary':'')+'">'+str+'</button>'
function panel(title,content,kicker='',close=true){
 modal.innerHTML=(close?'<button class="close" id="close" aria-label="닫기">×</button>':'')+'<div class="eyebrow">'+kicker+'</div><h2 id="heading">'+title+'</h2>'+content
 if(close)$('close').onclick=()=>modal.close()
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function map(){
 let grid=''
 save.stars.forEach((s,i)=>grid+='<button data-stage="'+(i+1)+'" '+(i>=unlocked()?'disabled':i===unlocked()?'class="primary"':'')+' aria-label="'+(i+1)+'단계 '+stages[i]+'">'+two(i+1)+'<small>'+(i>=unlocked()?'잠김':'★'.repeat(s)+'☆'.repeat(3-s))+'</small></button>')
 panel('단계 선택','<div class="grid">'+grid+'</div><p>'+unlocked()+'단계 · '+stages[unlocked()-1]+'<br>'+(stored?'완주하면 다음 단계가 열려요.':'지금은 이 탭에서만 기록이 유지됩니다.')+'</p>'+btn('depart','출발하기',true),'★ '+total()+' / 30')
 modal.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>start(+b.dataset.stage))
 $('depart').onclick=()=>start(unlocked())
}
$('help').onclick=()=>{
 panel('운전 방법','<ul class="rules"><li>자동으로 달려요. <b>← →</b> 키, 좌우 터치 또는 스와이프로 한 차로씩 이동하세요.</li><li>공사 구간과 차를 피하세요. 끼어드는 차는 <b>경적 또는 스페이스바</b>로도 막을 수 있어요.</li><li>표시된 <b>자동결제</b> 또는 <b>현금</b> 차로로 통과하세요. 사고나 결제 실수마다 2초를 잃어요.</li><li>휴게소 커피를 받으면 졸음이 0%로 돌아와요. 졸음이 100%가 되거나 시간이 다 되면 종료!</li><li>제시간에 도착하면 별 1개, <b>무사고·결제 성공</b>과 <b>커피 전부 받기</b>로 한 개씩 더 받아요.</li><li>무한 주행은 구간을 통과할 때마다 시간이 충전돼요. 잠시 멈추려면 <b>Esc</b>를 누르세요.</li></ul>'+btn('ok','준비 완료',true))
 $('ok').onclick=()=>modal.close()
}
$('select').onclick=map;$('go').onclick=()=>start(unlocked());$('endless').onclick=()=>start(0)
function stepFor(level){return 2.68-.104*level}
// A letter is one encounter. All campaign retries use the same signs and lanes.
const routes=[
 'WXGKWXGK','WXGKCWGK','CXGKWCGKXW','WCXKGWGKCX','WXGKCXWKGXGK',
 'XCGKGWXKCGWK','WGXKXCGKGXCKWG','CGXKWGGKXCWKXG',
 'WXGKCGXKGXWKXCGK','GXWKCXGKXGWKWGGK'
]
function eventAt(i){
 const lv=g.level||Math.min(12,3+Math.floor(i/6)),r=g.random
 const letter=g.level?routes[g.level-1][i]:i%4===3?'K':'WXGCGXW'[Math.floor(r()*7)]
 let kind=({K:'coffee',G:'gate',X:'cut',C:'cars',W:'work'})[letter]
 let lane=Math.floor(r()*3)
 if(i===0&&lv===1)lane=1
 if(kind==='cut'&&lv>=3&&r()<.7)lane=g.lane
 if(kind==='gate'&&lane===g.prev&&lv>1)lane=(lane+2)%3
 if(kind==='coffee'&&lane===g.prev)lane=(lane+1)%3
 if(kind==='coffee'&&g.level===1)lane=i===3?2:0
 const all=[0,1,2],other=all.filter(j=>j!==lane),double=lv>1&&(r()<lv*.109||lv>=8)
 let blocked=double?other:[lane],from=lane===0?1:lane===2?1:r()<.5?0:2
 const gap=stepFor(lv)
 g.prev=lane
 return {kind,lane,blocked,from,auto:r()<.5,gap,at:(i?g.event.at:1)+gap,car:1+Math.floor(r()*4),honks:false}
}
function start(level){
 modal.close();startAudio();mode='play';last=performance.now()
 let count=level?routes[level-1].length:Infinity,finish=1+count*stepFor(level)+1.2
 g={level,count,finish,elapsed:0,t:0,deadline:level?finish+(level<=2?6.7:level<=6?4.7:2.5):11,dist:0,idx:0,errors:0,coffee:0,cafes:0,
 sleep:0,lane:1,x:1,prev:0,random:rand(level?1901*level:Date.now()),slow:0,cool:0,streak:0,note:'',until:0,palette:climates[skies[level-1]||0]}
 g.event=eventAt(0)
 $('home').hidden=true;$('drive').hidden=false;$('help').hidden=true;$('pause').hidden=false;
 $('level').textContent=level?'구간 '+two(level):'∞ 무한'
 $('notice').textContent='';$('hint').textContent=''
 resize();rev(1);beep(510,.15)
}
function pause(){
 if(mode!=='play')return
 mode='pause';rev(0)
 panel('잠시 정차 중',btn('resume','계속 달리기',true)+btn('again','다시 도전')+btn('back','처음으로'),g.level?two(g.level)+'  '+stages[g.level-1]:'∞ 무한 주행',false)
 $('resume').onclick=resume;$('again').onclick=()=>start(g.level);$('back').onclick=home
}
function resume(){modal.close();last=performance.now();mode='play';rev(1)}
$('pause').onclick=pause
modal.oncancel=e=>{if(mode!=='home'){e.preventDefault();if(mode==='pause')resume();else home()}}
function notify(text){g.note=text;g.until=g.elapsed+.87}
function move(d){
 if(mode!=='play')return
 g.lane=Math.max(0,Math.min(2,g.lane+d));beep(270,.07,0,'triangle',.05)
}
function honk(){
 if(mode!=='play'||g.cool>0)return
 g.cool=.58;beep(352,.28,0,'sawtooth',.055);beep(441,.26,0,'square',.038)
 let e=g.event
 if(e&&e.kind==='cut'&&!e.honks){e.honks=true;e.gaveWay=g.t;notify('양보받았다!')}
}
function resolveEvent(){
 let e=g.event,miss=false,msg='',lane=g.lane
 if(e.kind==='coffee'){
  g.cafes++
  if(lane===e.lane){g.coffee++;g.sleep=0;msg='커피 충전! 졸음 0%';ding()}
  else {msg='커피를 놓쳤어요';g.streak=0}
 }else{
  if(e.kind==='gate'){miss=lane!==e.lane;msg=miss?'결제 오류':'결제 완료';if(!miss)ding()}
  else if(e.kind==='cut'){miss=lane===e.lane&&!e.honks;msg=miss?'접촉 사고':'통과!'}
  else{miss=e.blocked.includes(lane);msg=miss?(e.kind==='work'?'공사 구간 진입':'접촉 사고'):'통과!'}
  if(miss){
   g.streak=0;g.errors++;g.deadline-=2;g.slow=.5;msg+='  −2초';beep(95,.43,0,'sawtooth')
  }else g.streak++
 }
 notify(msg+(g.streak>=3&&!miss&&e.kind!=='coffee'?'  ×'+g.streak:''))
 if(!g.level&&!miss&&!(e.kind==='coffee'&&lane!==e.lane))g.deadline=Math.min(g.elapsed+12,g.deadline+e.gap+.14)
 g.idx++
 g.event=g.idx<g.count?eventAt(g.idx):null
 if(!g.level&&g.idx%12===0){g.palette=climates[(g.idx/12)%5];sky=backdrop(W,hz,g.palette,false,g.idx)}
}
function advance(dt){
 g.elapsed+=dt;g.cool=Math.max(0,g.cool-dt);g.slow=Math.max(0,g.slow-dt)
 let speed=g.slow>0?.47:1
 let dx=g.lane-g.x;g.x+=Math.sign(dx)*Math.min(Math.abs(dx),dt*7.8)
 g.t+=dt*speed
 let gap=g.event?.gap||stepFor(g.level)
 g.dist=g.level?Math.min(1,g.t/g.finish)*g.count*100:g.dist+dt*speed*100/gap
 g.sleep+=dt/gap*(g.level?11+g.level*.68:Math.min(20,13+g.idx*.09))
 if(g.event&&g.t>=g.event.at)resolveEvent()
 if(g.elapsed>=g.deadline)end(false,'시간 초과')
 else if(g.sleep>=100)end(false,'졸음 한계')
 else if(g.t>=g.finish)end(true,'')
}
function end(win,why){
 mode='result';rev(0);paint()
 const stars=win?1+(g.errors===0)+(g.coffee===g.cafes):0
 g.stars=stars;g.win=win;g.meters=Math.floor(g.dist)
 const newBest=!g.level&&g.meters>save.best
 if(newBest)save.best=g.meters
 if(win){save.stars[g.level-1]=Math.max(save.stars[g.level-1],stars);ding()}
 else beep(125,.4,0,'triangle')
 commit();
 const title=win?(g.level===10?'고향 도착!':'구간 완주!'):!g.level?(newBest?'최고 기록!':'주행 종료'):why
 let result=win?'<div class="stars" aria-label="별 '+stars+'개">'+'★'.repeat(stars)+'<span class="off">'+'★'.repeat(3-stars)+'</span></div>':''
 result+='<div class="stats"><span>주행 거리<b>'+g.meters+' m</b></span><span>실수<b>'+g.errors+'회</b></span><span>커피<b>'+g.coffee+' / '+g.cafes+'</b></span></div>'
 let tip=win?(g.level===10?'10개 구간 완주 · 별 '+total()+' / 30':stars===3?'무사고에 커피까지, 완벽해요!':(g.errors?'사고와 결제 실수를 줄여 보세요. ':'')+(g.coffee<g.cafes?'커피를 모두 받으면 별 하나 더!':'')):(why==='졸음 한계'?'졸음 100% · 휴게소에서 커피를 챙기세요.':'시간 초과 · 사고와 결제 실수마다 2초를 잃어요.')
 result+='<p>'+tip+(!stored?'<br>브라우저에 저장하지 못했어요.':'')+'</p>'
 if(win&&g.level<10)result+=btn('next','다음 단계  ▶',true)
 result+='<div class="row">'+btn('retry','다시 도전',!win||g.level===10)+btn('back','처음으로')+'</div>'
 if(win||!g.level)result+=btn('ticket','통행증 PNG 저장',win&&g.level===10)
 panel(title,result,g.level?two(g.level)+'  '+stages[g.level-1]:'∞ 무한 주행 · 최고 '+save.best+' m',false)
 if($('next'))$('next').onclick=()=>start(g.level+1)
 $('retry').onclick=()=>start(g.level);$('back').onclick=home
 if($('ticket'))$('ticket').onclick=downloadPass
}

function barrier(x,y,width){
 c.save();c.translate(x,y);c.scale(width/42,width/42)
 for(let k of [-17,11]){rect(k,-14,6,14,ink);rect(k+2,-12,2,10,'#acb4bf');rect(k,-24,6,6,ink);rect(k+1,-23,4,4,gold)}
 box(-21,-20,42,14,cream)
 for(let j=-18;j<14;j+=10)poly([j,-8,j+5,-8,j+10,-18,j+5,-18],'#ff642d')
 c.restore()
}
function encounter(e,t,x,y,lw){
 let laneX=i=>x+(i-1)*lw
 if(e.kind==='gate'){
  lw=Math.max(lw,Math.min(52,W*.28));let sz=Math.max(9,lw*.174),hh=lw*.7
  for(let j=0;j<4;j++){let ax=x+(j-1.5)*lw;rect(ax-lw*.045,y-hh,lw*.09,hh,ink);rect(ax-lw*.02,y-hh,lw*.04,hh,'#b1becc');rect(ax-lw*.05,y-lw*.2,lw*.1,lw*.2,gold)}
  for(let j=0;j<3;j++){
   let auto=(j===e.lane)===e.auto,ax=laneX(j)
   box(ax-lw*.5,y-hh-lw*.31,lw,lw*.42,auto?'#0e64cc':'#10674e',ink,2)
   label(auto?'자동결제':'현금',ax,y-hh-lw*.118,sz,'white')
   rect(ax-lw*.1,y-hh+lw*.1,lw*.2,lw*.1,ink);rect(ax-lw*.07,y-hh+lw*.12,lw*.14,lw*.045,mint)
  }
 }else if(e.kind==='coffee'){
  let ax=laneX(e.lane)
  rect(ax-lw*.38,y-lw*.1,lw*.76,lw*.12,'#32dac9')
  let offset=reduced?0:Math.sin(g.elapsed*6)*2
  cup(ax,y-lw*.4+offset,lw*.032)
  sign(ax-lw*.41,y-lw*1.15,lw*.82,lw*.33,'휴게소',Math.max(8,lw*.16))
 }else if(e.kind==='cut'){
  if(e.honks){
   const fade=(g.t-e.gaveWay)/.45
   if(fade<1){
    c.save();c.globalAlpha=1-fade
    car(laneX(e.from+(e.lane-e.from)*Math.min(1,Math.max(0,(t-.18)*2.4))*(1-fade)),y-lw*fade,lw*.71*(1-fade),e.car)
    c.restore()
   }
   return
  }
  let ax=laneX(e.from+(e.lane-e.from)*Math.min(1,Math.max(0,(t-.18)*2.4)))
  car(ax,y,lw*.71,e.car)
  let d=e.lane-e.from
  if(!reduced&&Math.floor(g.elapsed*7)%2)rect(ax+(d*.22-.045)*lw,y-.19*lw,lw*.09,.06*lw,gold)
  box(ax-lw*.25,y-lw*.9,lw*.5,lw*.3,gold)
  label(d===1?'▶':'◀',ax,y-lw*.75,lw*.2,ink)
 }else for(let j of e.blocked){
  if(e.kind==='work')barrier(laneX(j),y,lw*.84)
  else car(laneX(j),y,lw*.74,1+((e.car+j)%4))
 }
}
function hud(){
 let e=g.event,ttl=Math.max(0,g.deadline-g.elapsed),fat=Math.min(100,Math.floor(g.sleep))
 $('distance').textContent=Math.floor(g.dist)+' m'
 $('clock').textContent=ttl.toFixed(1)+'초'
 $('clock').style.color=ttl<4?'#ffae70':'white'
 $('sleep').textContent='졸음 '+fat+'%'
 $('progress').style.transform='scaleX('+(g.level?Math.min(1,g.t/g.finish):ttl/12)+')'
 $('bar').style.transform='scaleX('+fat/100+')'
 $('bar').style.background=fat>69?'#ff6139':gold
 let h='',col=cream
 if(g.t<1)h=g.level?stages[g.level-1]+'  ·  '+g.count*100+' m':'무한 주행 시작!'
 else if(!e)h='도착 지점까지 직진!'
 else if(e.kind==='coffee'){h='휴게소 커피  ·  '+laneName[e.lane];col=mint}
 else if(e.kind==='gate'){h='내 결제 수단  ·  '+(e.auto?'자동결제':'현금');col=e.auto?'#9edfff':mint}
 else if(e.kind==='cut'){h=e.honks?'안전하게 통과!':'끼어들기!  경적을 누르세요';col=gold}
 else h=(e.kind==='work'?'공사 구간':'정체 구간')+'  ·  '+(e.blocked.length===1?laneName[e.blocked[0]]+' 피하기':laneName[e.lane]+' 통과')
 $('hint').textContent=h;$('hint').style.color=col
 $('notice').textContent=g.elapsed<g.until?g.note:fat>=78?'졸음 주의!':''
}
function paint(){
 const p=g.palette,L=H-hz,small=H>W
 c.drawImage(sky,0,0)
 const bend=(reduced?0:Math.sin(g.dist/112)*Math.min(W*.132,74))
 let {mid,half}=road(W,H,hz,p,g.dist*.42,false,small,bend)
 const playerT=H/W<.59?.68:.725,playerW=Math.min(half(playerT)*.46,H*.263),py=hz+L*playerT
 // Roadside markers repeat in world distance, with a different skyline per section.
 for(let j=9;j>=0;j--){
  const t=1/(1+(j+1-((g.dist/32)%1))*.95),n=j+Math.floor(g.dist/32)
  for(let d of [-1,1]){
   let x=mid(t)+half(t)*1.42*d,y=hz+L*t,u=Math.min(125,L*.43)*t
   if(n%3===1){
    rect(x,y-u,Math.max(1,u*.042),u,ink)
    rect(x-(d>0?u*.3:0),y-u,u*.34,u*.04,ink)
    rect(x-(d>0?u*.3:-u*.15),y-u*.96,u*.15,u*.055,gold)
   }else if(n%3===2)tree(x,y,u*1.4,p[6],p[5])
   else{
    rect(x,y-u*.4,u*.07,u*.4,ink)
    box(x-u*.22,y-u*.75,u*.47,u*.48,gold,ink,1)
    if(u>16)label(d>0?'◀':'▶',x,y-u*.53,u*.33,ink)
   }
  }
 }
 let e=g.event
 if(e&&g.t>=e.at-e.gap){
  const t=1-(e.at-g.t)/e.gap,pos=.125+.5*t*t+.068*t
  encounter(e,t,mid(pos),hz+L*pos,half(pos)*2/3)
 }else if(!e){
  let t=Math.min(1,(g.t-g.finish+1.2)/1.2),x=mid(t),a=half(t)
  for(let j=0;j<2;j++)for(let i=0;i<24;i++)rect(x-a+i*a/12,hz+L*t+j*a/18,a/12+1,a/18+1,(i+j)%2?cream:ink)
 }
 let px=mid(playerT)+(g.x-1)*half(playerT)*2/3
 if(g.slow>0&&!reduced)px+=Math.sin(g.elapsed*47)*2
 car(px,py,playerW)
 if(g.cool>.27){for(let k of [-1,1])for(let i=0;i<3;i++){
  let ax=px+k*playerW*.53,ay=py-playerW*(.43+.1*i)
  line(ax,ay,ax+k*playerW*.14,ay+playerW*(.04-i*.07),gold,2)
 }}
 if(g.palette===climates[4]&&!reduced)for(let i=0;i<60;i++){let y=(g.elapsed*185+i*61)%H,x=(i*137-y*.25+W)%W;line(x,y,x-2,y+8,'#d4f3ff88')}
 if(g.slow>.22)rect(0,0,W,H,'#ff412433')
 hud()
}
function frame(now){
 if(mode==='play'){
  let remaining=Math.min(.3,Math.max(0,(now-last)/1000))
  while(remaining>0&&mode==='play'){let dt=Math.min(.03,remaining);advance(dt);remaining-=dt}
  if(mode==='play'){rev(g.slow>0?.25:1+Math.sin(g.dist*.05)*.1);paint()}
 }
 last=now;requestAnimationFrame(frame)
}
function downloadPass(){
 const out=sheet(1080,1350),old=c
 c=out.getContext('2d');c.imageSmoothingEnabled=false
 rect(0,0,1080,1350,ink)
 box(36,36,1008,1278,'#fff5d6',gold,10)
 rect(54,54,972,206,'#007966')
 label('베스트 드라이버 통행증',540,137,74,'#fff')
 label('고속도로 톨게이트 & 휴게소 질주',540,216,34,'#b6ffdf')
 const art=sheet(432,226),page=c
 homeArt(art.getContext('2d'),432,226,false);c=page;c.drawImage(art,54,260,972,509)
 label(g.level?'제 '+two(g.level)+' 구간  ·  '+stages[g.level-1]:'무한 주행',540,837,50,ink)
 if(g.level)for(let i=0;i<3;i++)star(405+i*135,941,10,i<g.stars)
 else label('최고 기록  '+save.best+' m',540,937,48,'#007966')
 for(let x=72;x<1010;x+=35)rect(x,1024,20,4,ink)
 ;[['주행 거리',g.meters+' m'],['커피 보급',g.coffee+'회'],['실수',g.errors+'회']].forEach(([k,v],i)=>{label(k,232+i*308,1094,36,'#40526a');label(v,232+i*308,1163,54,ink)})
 rect(61,1231,958,62,ink);label('누적 별  '+total()+' / 30     ·     '+new Date().toLocaleDateString('ko-KR'),540,1261,30,cream)
 c=old;
 const stage=g.level?two(g.level):'무한'
 out.toBlob(blob=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='베스트-드라이버-통행증-'+stage+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 },'image/png')
}
for(const [id,action] of [['left',()=>move(-1)],['right',()=>move(1)],['horn',honk]]){
 $(id).onpointerdown=e=>{e.preventDefault();action()}
 $(id).onclick=e=>{if(e.detail===0)action()}
}
screenCanvas.onpointerdown=e=>{if(mode==='play'){drag=[e.clientX,e.clientY,e.pointerId];if(e.isTrusted)screenCanvas.setPointerCapture(e.pointerId)}}
screenCanvas.onpointerup=e=>{
 if(mode==='play'&&drag&&drag[2]===e.pointerId){
  let x=e.clientX-drag[0],y=e.clientY-drag[1]
  if(Math.abs(x)>25&&Math.abs(x)>Math.abs(y))move(Math.sign(x))
  else if(Math.abs(y)<24)move(e.clientX<innerWidth/2?-1:1)
 }
 drag=null
}
screenCanvas.onpointercancel=()=>drag=null
addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 if(mode==='play'){
  if(!['ArrowLeft','ArrowRight','Space','Escape','KeyP'].includes(e.code))return
  e.preventDefault()
  if(e.code==='Escape'||e.code==='KeyP')pause()
  else if(e.code==='Space')honk()
  else move(e.code==='ArrowLeft'?-1:1)
 }else if(mode==='home'&&!modal.open&&e.code==='Space'&&document.activeElement===document.body){e.preventDefault();start(unlocked())}
 else if(mode==='result'&&e.code==='KeyR')start(g.level)
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('resize',resize);home();requestAnimationFrame(frame)
