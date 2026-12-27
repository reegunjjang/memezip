'use strict'
const $=s=>document.querySelector(s)
const names=['국어 독해','영단어 암기','수학 공식','한국사 연표','과학 탐구','문학 해석','영어 듣기','확률과 통계','오답 노트','최종 모의고사']
const topics=['주제를 찾자','단어 50개만 더','공식 하나만 더','연도가 다 섞인다','실험 순서 복습','화자의 심정은 졸림','옆자리 소음 주의','찍어서 맞힐 확률은?','또 틀린 문제다','해 뜨기 전 마지막 장']
const key='exam-awake.v1', pad=n=>String(n).padStart(2,'0')
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const stars=n=>'<span class="stars" aria-label="별 '+n+'개">'+[1,2,3].map(i=>'<svg class="'+(i<=n?'':'empty')+'"><use href="#star"/></svg>').join('')+'</span>'
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const save={stars:Array(10).fill(0),muted:false,best:0}
try{
 const data=JSON.parse(localStorage.getItem(key))
 if(data){
  save.stars=save.stars.map((_,i)=>[1,2,3].includes(data.stars?.[i])?data.stars[i]:0)
  save.muted=data.muted===true
  save.best=Number.isSafeInteger(data.best)?data.best:0
 }
}catch{$('#storage').hidden=false}
function persist(){try{localStorage.setItem(key,JSON.stringify(save))}catch{$('#storage').hidden=false}}
let index=Math.max(0,save.stars.indexOf(0)), state='home',g=null, ac,noise
if(save.stars.every(Boolean))index=9
function soundUI(){
 $('#audio').innerHTML=icon(save.muted?'muted':'sound')
 $('#audio').setAttribute('aria-label',save.muted?'소리 켜기':'소리 끄기')
}
function sound(type){
 if(save.muted||!window.AudioContext)return
 if(!ac){
  ac=new AudioContext()
  noise=ac.createBuffer(1,Math.round(ac.sampleRate*.2),ac.sampleRate)
  const s=noise.getChannelData(0)
  for(let i=0;i<s.length;i++)s[i]=Math.random()*2-1
 }
 if(ac.state==='suspended')ac.resume().catch(()=>{})
 let now=ac.currentTime
 for(let i=0;i<(type==='alarm'||type==='pen'?2:1);i++){
  let at=now+i*(type==='pen'?.085:.165),gain=ac.createGain(),src,len
  if(type==='pen'){
   src=ac.createBufferSource();src.buffer=noise;len=.072
   const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=3100-i*950;src.connect(f);f.connect(gain)
  }else{
   src=ac.createOscillator();src.type=type==='alarm'?'square':'sine';src.connect(gain)
   len=type==='alarm'?.112:.17
   src.frequency.value=({alarm:750,win:945,fail:190,click:530,energy:660})[type]||410
   if(type!=='alarm')src.frequency.exponentialRampToValueAtTime(type==='fail'?78:src.frequency.value*1.18,at+len)
  }
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(type==='pen'?.22:type==='alarm'?.035:.085,at+.009)
  gain.gain.exponentialRampToValueAtTime(.0001,at+len);gain.connect(ac.destination)
  src.start(at);src.stop(at+len)
 }
}
$('#audio').onclick=()=>{save.muted=!save.muted;persist();soundUI();if(save.muted&&ac)ac.suspend().catch(()=>{});else sound('click')}
const back=$('#room'),front=$('#rabbit'),cx=front.getContext('2d')
letterTitle($('#logo').getContext('2d'))
let lastArt=-1,oldPose=''
function scene(home){
 const host=$(home?'.scene':'#desk')
 for(let el of [back,front]){el.width=home?420:Math.max(420,Math.ceil(host.clientWidth*164/host.clientHeight)+2);host.append(el)}
 Art.room(back.getContext('2d'),home?315:Math.floor(back.width/2),0,back.width,home?0:Math.min(.4,g.level*.04))
 oldPose=''
 draw(performance.now())
}
function draw(now){
 const pose=state==='home'?'idle':state==='win'?'won':state==='lost'?'lost':g.actionEnd>g.t?g.pose:g.hp<43?'tired':'focus'
 if(pose===oldPose&&(reduce.matches||now-lastArt<100||state==='pause'))return
 oldPose=pose;lastArt=now
 cx.clearRect(0,0,front.width,164)
 Art.bunny(cx,state==='home'?315:Math.floor(front.width/2),0,pose,reduce.matches?0:now/1000,!reduce.matches)
}
addEventListener('resize',()=>scene(state==='home'))
function map(){
 $('#earned').textContent=save.stars.reduce((a,b)=>a+b)
 $('#map').innerHTML=save.stars.map((s,i)=>{
  let locked=i>0&&!save.stars[i-1]
  return '<button aria-label="'+(i+1)+'단계 '+names[i]+(locked?' 잠김':' 별 '+s+'개')+'" '+(locked?'disabled':'')+' aria-pressed="'+(i===index)+'" class="'+(i===index?'selected':'')+'">'+pad(i+1)+(locked?icon('lock'):stars(s))+'</button>'
 }).join('')
 Array.from($('#map').children).forEach((el,i)=>el.onclick=()=>{index=i;map();sound('click');$('#start').focus({preventScroll:true})})
 $('#start').innerHTML=icon('play')+(index===0&&!save.stars[0]?'공부 시작':pad(index+1)+' 시작')
}
const modal=$('#popup')
function show(html,handlers){
 $('#inside').innerHTML=html
 for(let [id,fn] of Object.entries(handlers))$('#'+id).onclick=fn
 if(!modal.open)modal.showModal()
}
function home(){
 modal.close();state='home';g=null
 $('#home').hidden=false;$('#playfield').hidden=true
 $('#pause').hidden=true;$('#help').hidden=false;$('#roomName').textContent='야간 열람실'
 map();scene(true)
}
function help(){
 show('<h2>게임 방법</h2><div class="guide"><p><strong>형광펜 · Space</strong><br>흰 바늘이 초록 칸에 들어오면 한 번씩 눌러요. 빗나가면 집중력이 깎여요.</p><p><strong>커피 · A / 스트레칭 · D</strong><br>커피 한 모금은 집중력 +35, 스트레칭은 2초 안에 세 번 눌러 +25를 회복해요.</p><p><strong>방해 경고 · F</strong><br>알림이나 소음이 뜨면 경고창을 눌러 막아요. 눈이 감기면 커피나 스트레칭으로 깨세요.</p><p>시간 안에 진도 100%면 별 1개! 정확도 70% 이상이면 한 개 더, 방해를 모두 막으면 한 개 더 받아요.</p></div><small>무한 밤샘 최고 기록 · '+save.best+'%</small><button class="primary" id="ok">알겠어요</button>',{ok:()=>modal.close()})
}
function pause(){
 if(state!=='running')return
 state='pause'
 show('<small>'+($('#stageNo').textContent)+'</small><h2>잠깐 쉬는 중</h2><p>초록 칸에서 형광펜을 누르고<br>방해 경고가 뜨면 바로 눌러 막으세요.</p><button id="resume" class="primary">계속 공부하기</button><div class="row"><button id="retry">재도전</button><button id="goHome">단계 선택</button></div>',{resume,retry,goHome:home})
}
function resume(){modal.close();state='running';g.last=performance.now()}
function retry(){start(g.endless)}
modal.oncancel=e=>{if(state!=='home'){e.preventDefault();state==='pause'?resume():home()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function start(endless=false){
 modal.close()
 state='running'
 $('#home').hidden=true;$('#playfield').hidden=false;$('#help').hidden=true;$('#pause').hidden=false
 $('#roomName').textContent=endless?'무한 밤샘':'시험 전날'
 sound('click')
 g={endless,level:endless?2:index,t:0,last:performance.now(),hp:100,progress:0,wave:1,combo:0,hit:0,shots:0,miss:0,
  phase:0,mid:.5,ready:0,cup:0,lift:0,reps:0,reset:0,next:3,event:null,count:0,actionEnd:0,msgEnd:0}
 newPage();paint();scene(false);window.scrollTo(0,0)
}
function newPage(){
 const i=g.level
 g.width=Math.max(.16,.36-i*.019);g.speed=.67+i*.045
 g.deadline=g.t+32-i*.55
 $('#stageNo').textContent=g.endless?'ENDLESS · '+pad(g.wave):'STAGE '+pad(i+1)+' / 10'
 $('#course').textContent=g.endless?'밤샘 '+g.wave+'회차':names[i]
 feedback(g.endless?'쓰러질 때까지 필기!':topics[i],1.5)
}
function feedback(msg,duration=.8){
 $('#feedback').textContent=msg;g.msgEnd=g.t+duration
}
function action(pose,d){g.pose=pose;g.actionEnd=g.t+d}
function write(){
 if(g.t<g.ready||g.event)return
 g.shots++
 const ok=Math.abs(position()-g.mid)<=g.width/2
 let gain=1
 if(ok){
  g.hit++;g.combo++
  gain=10-Math.floor(g.level/3)+(g.combo>=4?2:0)
  g.mid=g.mid>=.5?.18+Math.random()*.2:.62+Math.random()*.2
  g.ready=g.t+.27
  feedback((g.combo>=4?'몰입! ':'정확해! ')+'+'+gain+'%')
 }else{
  g.combo=0;g.hp-=5;g.ready=g.t+.38
  feedback('삐끗! 집중력 −5')
 }
 sound('pen');action('write',.16)
 g.progress=Math.min(100,g.progress+gain)
 if(g.hp<=0)return finish(false)
 if(g.progress===100){
  if(!g.endless)return finish(true)
  g.wave++;g.level=Math.min(13,g.level+1);g.progress=0;g.hp=Math.min(100,g.hp+15)
  newPage();feedback('한 권 완료! 집중력 +15',1.2);sound('win')
 }
}
function boost(n){g.dark=0;n=Math.min(n,100-Math.ceil(g.hp));g.hp=Math.min(100,g.hp+n);feedback('집중력 +'+n);sound('energy')}
function coffee(){
 if(g.t<g.cup)return
 g.cup=g.t+10;boost(35);action('coffee',.68)
}
function stretch(){
 if(g.t<g.lift)return
 if(!g.reps)g.reset=g.t+2;g.reps++;action('stretch',.27)
 if(g.reps===3){g.lift=g.t+7;g.reps=0;boost(25)}
 else{sound('click');feedback('기지개 '+g.reps+' / 3')}
}
function disturbance(){
 const i=g.level,n=g.count++
 let type=i===6&&n%2===0?1:(n+i)%3
 if(type===2){
  g.hp-=10+i*.65;g.dark=g.t+1.8;feedback('꾸벅… 커피나 스트레칭!',1.75)
 }else{
  const limit=Math.max(1.35,2.95-i*.13)
  g.event={end:g.t+limit,limit}
  $('#notice').textContent=type?['옆자리 과자 봉지 바스락…','누가 펜을 계속 딸깍딸깍!','옆자리 코골이 공격!'][n%3]:['단체 채팅 99+','새 알림 · 자니?','새 영상 · 딱 10초만!'][Math.floor(n/2)%3]
  $('#defend').textContent=type?'귀마개 끼기 [F]':'휴대폰 뒤집기 [F]'
 }
 sound('alarm');g.next=g.t+Math.max(2.45,5.25-i*.28)+Math.random()*.45
}
function defend(){
 if(!g.event)return
 g.event=null;g.hp=Math.min(100,g.hp+3);feedback('방어 성공! +3');sound('click')
}
function position(){return 1-Math.abs(g.phase%2-1)}
const ui={}
for(let id of ['hp','progress','hpBar','pgBar','time','target','cursor','feedback','combo','coffee','stretch','incident','topLid','bottomLid','hint'])ui[id]=$('#'+id)
function label(el,s){if(el.textContent!==s)el.textContent=s}
function paint(){
 const h=Math.max(0,Math.ceil(g.hp))
 label(ui.hp,h+'%');ui.hpBar.style.transform='scaleX('+h/100+')';ui.hpBar.style.background=h<=35?'#ff7972':''
 label(ui.progress,g.progress+'%');ui.pgBar.style.transform='scaleX('+g.progress/100+')'
 const s=Math.max(0,g.endless?Math.floor(g.t):Math.ceil(g.deadline-g.t))
 label(ui.time,g.endless?((g.wave-1)*100+g.progress)+'%':'00:'+pad(s))
 ui.target.style.width=g.width*100+'%';ui.target.style.left=(g.mid-g.width/2)*100+'%'
 ui.cursor.style.left=position()*100+'%'
 let closed=Math.max(0,(55-h)/55,g.dark>g.t?.82:0)
 ui.topLid.style.transform='translateY(-'+(112-112*closed)+'%)'
 ui.bottomLid.style.transform='translateY('+(112-112*closed)+'%)'
 ui.feedback.style.opacity=g.msgEnd>g.t?1:0
 ui.incident.hidden=!g.event
 if(g.event)ui.incident.lastElementChild.style.transform='scaleX('+Math.max(0,(g.event.end-g.t)/g.event.limit)+')'
 label(ui.combo,g.combo>=2?g.combo+' 콤보':'')
 label(ui.hint,g.event?'경고창을 눌러 방해를 막으세요!':h<=35?'집중력 위험! 커피 또는 기지개':'초록 칸에서 형광펜을 누르세요!')
 for(let [el,end,caption] of [[ui.coffee,g.cup,'집중력 +35'],[ui.stretch,g.lift,g.reps?g.reps+' / 3회':'3번 눌러 +25']]){
  el.disabled=end>g.t
  label(el.lastElementChild,end>g.t?Math.ceil(end-g.t)+'초 후':caption)
 }
}
function frame(now){
 if(state==='running'){
  const dt=Math.max(0,(now-g.last)/1000)
  g.last=now;g.t+=dt;g.phase+=dt*g.speed
  g.hp-=dt*(4.2+g.level*.56)
  if(g.reps&&g.reset<g.t)g.reps=0
  if(g.event&&g.t>=g.event.end){g.miss++;g.combo=0;g.hp-=18;g.event=null;feedback('한눈팔았다! −18')}
  if(g.t>=g.next)disturbance()
  if(g.hp<=0||(!g.endless&&g.t>=g.deadline))finish(false)
  else paint()
 }
 draw(now);requestAnimationFrame(frame)
}
function finish(won){
 state=won?'win':'lost'
 g.rating=won?1+Number(g.hit/g.shots>=.7)+Number(g.miss===0):0
 const score=(g.wave-1)*100+g.progress
 if(g.endless)save.best=Math.max(save.best,score)
 else if(won)save.stars[index]=Math.max(save.stars[index],g.rating)
 persist();paint();draw(performance.now());sound(won?'win':'fail')
 let title=won?(index===9?'전 과목 완주!':'진도 100% 달성!'):g.hp<=0?'눈 깜빡하니 아침…':'시험 종이 울렸다!'
 let info=g.endless?'누적 진도 '+score+'% · 최고 '+save.best+'%':won?'필기 정확도 '+Math.floor(g.hit/g.shots*100)+'% · 놓친 방해 '+g.miss+'회':'진도 '+g.progress+'% · '+(g.hp<=0?'커피와 스트레칭으로 집중력을 채워요.':'초록 칸을 연속으로 맞혀 보세요.')
 show('<small>'+$('#stageNo').textContent+'</small><h2>'+title+'</h2>'+(won?stars(g.rating):'')+'<p>'+info+'</p>'+
 (won?'<button id="next" class="primary">'+(index===9?'무한 밤샘 도전':'다음 단계로')+'</button><button id="savePng">올A+ 성적표 저장</button>':'')+
 '<div class="row"><button id="retry" class="'+(won?'':'primary')+'">재도전</button><button id="goHome">단계 선택</button></div>',
 {goHome:home,retry,...(won?{next:()=>{if(index===9)start(true);else{index++;start()}},savePng:report}:{})})
}
const inputs={coffee,stretch,write,incident:defend}
for(let [id,fn] of Object.entries(inputs))$('#'+id).onclick=()=>{if(state==='running'){fn();paint()}}
$('#start').onclick=()=>start()
$('#infinite').onclick=()=>start(true)
$('#pause').onclick=pause;$('#help').onclick=help
addEventListener('keydown',e=>{
 if(e.repeat&&e.code==='Space')e.preventDefault();if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
 if(state==='running'){
  let fn={Space:write,KeyA:coffee,KeyD:stretch,KeyF:defend,Escape:pause,KeyP:pause}[e.code]
  if(fn){e.preventDefault();fn();paint()}
 }else if(state==='home'&&!modal.open&&e.code==='Enter'&&e.target===document.body)start()
})
soundUI();home();requestAnimationFrame(frame)

function report(){
 const card=document.createElement('canvas')
 card.width=1080;card.height=1350
 const c=card.getContext('2d'),navy='#182343',paper='#fff5d8',red='#d64944'
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function print(s,x,y,size,color=navy,align='center'){
  c.fillStyle=color;c.textAlign=align;c.font='900 '+size+'px system-ui, "Noto Sans CJK KR", sans-serif';c.fillText(s,x,y)
 }
 rect(0,0,1080,1350,navy)
 for(let i=16;i<1080;i+=30)for(let j=16;j<1350;j+=30)rect(i,j,4,4,'#324472')
 rect(46,46,988,1258,'#f4b960');rect(52,52,976,1246,paper)
 rect(74,75,932,1200,navy);rect(80,81,920,1188,paper)
 print('K-도서관   /   시험기간 졸음 퇴치 서바이벌',540,157,34)
 print('올A+ 성적표',540,275,95)
 const snap=document.createElement('canvas')
 snap.width=290;snap.height=164
 const z=snap.getContext('2d')
 Art.room(z,145,0,290,.32);Art.bunny(z,145,0,'won',0,false)
 c.imageSmoothingEnabled=false;c.drawImage(snap,105,318,870,492)
 print('STAGE '+pad(index+1)+'    '+names[index],540,891,48)
 const rows=[['공부 진도','100%'],['필기 정확도',Math.floor(g.hit/g.shots*100)+'%'],['획득한 별',g.rating+' / 3']]
 rows.forEach(([k,v],i)=>{
  const y=961+i*81
  rect(142,y-44,796,3,'#dfc99f');print(k,146,y+10,34,navy,'left');print(v,560,y+10,38,navy,'right');print('A+',890,y+10,43,red,'right')
 })
 rect(142,1160,796,4,navy)
 print(save.stars.every(Boolean)?'10단계 완주! 이제 푹 자자.':'밤샘 공부 성공!  ·  '+g.t.toFixed(1)+'초',540,1230,37)
 const a=document.createElement('a')
 a.download='올A+ 성적표-'+pad(index+1)+'.png'
 a.href=card.toDataURL('image/png');document.body.append(a);a.click();a.remove()
}
