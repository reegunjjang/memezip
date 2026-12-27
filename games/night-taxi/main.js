const $=id=>document.getElementById(id)
const screenCanvas=$('screen'),ctx=screenCanvas.getContext('2d')
const sky=document.createElement('canvas'),panel=$('panel')
let state='home',g,last,frame,noticeTime=0,selected=1,audio,holding=null
const storageKey='night-taxi-v1'
let record={best:Array(10).fill(0),loop:0,trips:0,mute:false}
try{const v=JSON.parse(localStorage.getItem(storageKey));if(v?.best?.length===10&&v.best.every(Number.isFinite))record=v}catch{}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(record))}catch{}}
function tone(kind){
 if(record.mute)return
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)()
  if(audio.state==='suspended')audio.resume()
  let osc=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime,
  [from,to,dur]=({good:[480,1180,.19],bad:[190,50,.32],tap:[460,270,.07],warn:[840,380,.23],start:[90,260,.3]})[kind]
  osc.type=kind==='bad'?'sawtooth':'square';osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+dur)
  vol.gain.setValueAtTime(.044,t);vol.gain.exponentialRampToValueAtTime(.0001,t+dur);osc.connect(vol).connect(audio.destination);osc.start(t);osc.stop(t+dur)
 }catch{}
}
function icon(id,name,label){$(id).querySelector('use').setAttribute('href','#'+name);$(id).setAttribute('aria-label',label);$(id).title=label}
function soundIcon(){icon('audio',record.mute?'off':'sound',record.mute?'소리 켜기':'소리 끄기')}
soundIcon()
$('audio').onclick=()=>{record.mute=!record.mute;save();soundIcon();tone('tap')}
function resize(){
 let w=screenCanvas.clientWidth,h=screenCanvas.clientHeight,k=Math.max(1,Math.min(h/300,w/256))
 if(state!=='home')k=Math.min(k,Math.max(1,h/395))
 let W=screenCanvas.width=Math.round(w/k),H=screenCanvas.height=Math.round(h/k)
 if(state==='home')Art.cover(ctx,W,H)
 else{
  sky.width=W;sky.height=H
  Art.city(sky.getContext('2d'),W,H,Math.floor(H*.405),g.level)
  Art.river(sky.getContext("2d"),W,H,Math.floor(H*.405))
  drawDrive(ctx,sky,g)
 }
}
addEventListener('resize',resize)
resize()
function show(tag,title,body,actions){
 panel.innerHTML='<h2 id="heading"><small>'+tag+'</small>'+title+'</h2>'+body
 for(let [text,fn,style] of actions){
  const el=document.createElement('button')
  el.textContent=text;el.className=style||'';el.onclick=()=>{tone('tap');fn()};panel.append(el)
 }
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
 panel.querySelector('.primary,button:not(:disabled)')?.focus({preventScroll:true})
}
function home(){
 cancelAnimationFrame(frame);state='home';panel.close();$('drive').hidden=$('stage').hidden=true;$('home').hidden=$('brand').hidden=false;icon('info','help','게임 방법');resize()
}
function guide(){
 show('HOW TO PLAY','심야 운행 안내',`<div class="guide">
 <p><b>01　손님 태우기</b><br>자동으로 달려요. 좌우 버튼이나 방향키로 손님이 서 있는 차선에 맞추세요. 도착선에서는 자동으로 내려요.</p>
 <p><b>02　빨간불엔 꾹</b><br>신호 안내가 뜨면 브레이크나 스페이스바를 길게 누르고 초록불에 놓으세요. 신호 위반과 충돌은 요금도 깎여요.</p>
 <p><b>03　멀미 조심</b><br>급제동과 사고로 멀미가 100%에 닿거나 시간이 다 되면 운행이 끝나요. 부드럽게 달리면 멀미가 줄어요.</p>
 <p><b>04　수입 올리기</b><br>동전은 1,000원! 하늘색 ×2를 먹으면 7초간 동전과 도착 거리 요금이 두 배예요. 남은 1초마다 100원 추가!</p></div>`,[['확인',()=>panel.close(),'primary']])
}
function unlocked(){let n=record.best.findIndex(v=>!v);return n<0?10:n+1}
function choose(n=unlocked()){
 selected=n
 show('CAMPAIGN  /  '+record.best.filter(Boolean).length+' OF 10','스테이지 선택',
 '<div class="grid">'+routes.map((r,i)=>'<button class="'+(n===i+1?'active':record.best[i]?'clear':'')+'" '+(i>=unlocked()?'disabled':'')+'>'+String(i+1).padStart(2,'0')+'</button>').join('')+'</div>'+
 '<p><b>'+n+'단계　'+routes[n-1][0]+'</b><br>'+(record.best[n-1]?'최고 수입 '+fmt(record.best[n-1]):'손님을 태우고 시간 안에 도착하세요.')+'</p><p>좌우로 차선 변경 · 빨간불엔 브레이크 꾹</p>',
 [['운행 시작',()=>start(n,false),'primary'],['돌아가기',home]])
 panel.querySelectorAll('.grid button').forEach((btn,i)=>btn.onclick=()=>choose(i+1))
}
function endless(){
 show('ENDLESS','무한 모드','<p>한 명씩 내려 줄 때마다 시간이 새로 주어져요. 멀미는 15%씩만 줄어듭니다.</p><p>손님을 놓치면 바로 운행 종료!</p><p><b>최고 수입　'+fmt(record.loop)+'</b></p>',[['운행 시작',()=>start(1,true),'primary'],['돌아가기',home]])
}
function line(name,v){return '<div class="line"><span>'+name+'</span><b>'+v+'</b></div>'}
function records(){
 let sum=record.best.reduce((a,b)=>a+b,0)
 show('MY RECORD','내 기록',line('캠페인 완료',record.best.filter(Boolean).length+' / 10')+line('단계별 최고 수입 합계',fmt(sum))+line('무한 모드 최고 수입',fmt(record.loop))+line('최다 연속 운행',record.trips+'명'),
 [['스테이지 선택',()=>choose(),'primary'],['돌아가기',home]])
}
$('records').onclick=records
$('info').onclick=()=>state==='home'?guide():pause()
$('campaign').onclick=()=>{tone('tap');choose()}
$('endless').onclick=endless
function pause(){
 if(state!=='running')return
 state='pause';release();cancelAnimationFrame(frame)
 show('PAUSE','일시정지','<p>좌우 버튼이나 방향키로 차선을 바꿔요.<br>빨간불엔 브레이크나 스페이스바를 꾹!</p>',[['계속 달리기',resume,'primary'],['다시 시작',()=>start(g.loop?1:g.level,g.loop)],['처음으로',home]])
}
function resume(){panel.close();state='running';last=performance.now();frame=requestAnimationFrame(tick)}
panel.oncancel=e=>{e.preventDefault();if(state==='pause')resume();else home()}
function notify(msg,type){$('notice').textContent=msg;$('notice').style.color=type==='bad'?'#ff8999':'#affff2';noticeTime=1.6;tone(type)}
function start(n,loop){
 cancelAnimationFrame(frame);release()
 g=new Ride(n,loop,notify,finish)
 $('drive').hidden=$('stage').hidden=false;$('home').hidden=$('brand').hidden=true;icon('info','pause','일시정지')
 noticeTime=0;state='running';resize();resume();tone('start')
}
function tick(now){
 if(state!=='running')return
 let dt=Math.min(.15,Math.max(0,(now-last)/1000));last=now;noticeTime-=dt
 if(noticeTime<=0)$('notice').textContent=''
 let prev=g.level
 while(dt>0&&!g.ended){let t=Math.min(dt,1/60);g.step(t);dt-=t}
 if(prev!==g.level)resize()
 update()
 if(!g.ended)frame=requestAnimationFrame(tick)
}
function update(){
 drawDrive(ctx,sky,g)
 let e=g.next,d=Math.max(0,Math.ceil(e.at-g.distance)),tip='',color='var(--gold)'
 if(e.kind==='P')tip='손님 탑승 · '+laneName[e.lanes[0]]+' 차선　'+d+'m'
 else if(e.kind==='R'&&e.lit){
  tip=g.red?'빨간불 · 브레이크 꾹　'+(Math.ceil(g.red*10)/10).toFixed(1)+'초':'초록불 · 출발!'
  color=g.red?'#ff8491':'#6cffb1'
 }else if(e.kind==='-'&&d<56){tip=e.lanes.includes(g.lane)?'앞차 주의!  차선 변경':'앞차 통과 중';color='white'}
 else tip=(g.boost?'할증 ×2　'+g.boost.toFixed(1)+'초　':'')+'도착까지 '+Math.max(0,Math.ceil(g.length-g.distance))+'m'
 $('cue').textContent=tip;$('cue').style.color=color
 let label=(g.loop?'무한 '+(g.done+1)+'번째':'STAGE '+String(g.level).padStart(2,'0'))
 if($('stage').dataset.label!==label){$('stage').dataset.label=label;$('stage').innerHTML='<small>'+label+'</small>'+g.destination}
 $('time').textContent=Math.max(0,g.remaining).toFixed(1)+'초';$('time').style.color=g.remaining<6?'#ff8e98':'#fff'
 $('cash').textContent=fmt(g.cash)
 $('sick').textContent=Math.min(100,Math.floor(g.sick))+'%';$('fill').style.width=Math.min(100,g.sick)+'%';$('fill').style.background=g.sick>=65?'#ff6574':'#65f5cd'
}
function finish(ok,why){
 state='end';release();tone(ok?'good':'bad')
 if(g.loop){record.loop=Math.max(record.loop,g.cash);record.trips=Math.max(record.trips,g.done)}
 else if(ok)record.best[g.level-1]=Math.max(record.best[g.level-1],g.cash)
 save()
 const done=ok||(g.loop&&g.done>0)
 const title=ok?(g.level===10?'전 코스 완주!':'목적지 도착!'):g.loop?'무한 운행 종료':'운행 실패'
 let summary=!ok?'<p>'+why+'</p>':''
 summary+='<div class="money">'+fmt(g.cash)+'</div>'+line(g.loop?'도착 손님':'목적지',g.loop?g.done+'명':g.destination)+line('멀미',Math.min(100,Math.round(g.sick))+'%')+line('신호 위반 · 사고',g.faults+'회')
 if(!ok)summary+='<p>'+(!g.boarded?'손님과 같은 차선에 맞추세요.':'빨간불이 켜지면 바로 감속하세요.')+'</p>'
 const next=ok&&g.level<10
 let actions=[[next?'다음 스테이지':ok?'무한 모드 도전':'다시 도전',()=>next?start(g.level+1,false):ok?endless():start(g.loop?1:g.level,g.loop),'primary']]
 if(done)actions.push(['모범 택시 인증서 저장 ↓',certificate])
 if(ok)actions.push(['스테이지 선택',()=>choose(g.level)])
 actions.push(['처음으로',home])
 show(g.loop?'ENDLESS':'STAGE '+g.level,title,summary,actions)
}
function steer(direction){
 if(state!=='running')return
 g.move(direction);tone('tap')
}
function engage(source){if(state!=='running'||holding!==null)return;holding=source;g.brake(true);$('brake').classList.add('down')}
function release(source){if(source!==undefined&&holding!==source)return;holding=null;if(g)g.brake(false);$('brake').classList.remove('down')}
for(let [id,dir] of [['left',-1],['right',1]])$(id).onclick=()=>steer(dir)
$('brake').onpointerdown=e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);engage(e.pointerId)}
for(let name of ['pointerup','pointercancel','lostpointercapture'])$('brake').addEventListener(name,e=>release(e.pointerId))
addEventListener('keydown',e=>{
 if(state!=='running'||e.altKey||e.metaKey||e.ctrlKey)return
 if(!['KeyA','KeyD','ArrowLeft','ArrowRight','Space','ArrowDown','Escape','KeyP'].includes(e.code))return
 e.preventDefault()
 if(e.repeat)return
 if(['Escape','KeyP'].includes(e.code))pause()
 else if(['Space','ArrowDown'].includes(e.code))engage(e.code)
 else steer(['KeyA','ArrowLeft'].includes(e.code)?-1:1)
})
addEventListener('keyup',e=>release(e.code))
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('blur',pause)
function makeCard(ride){
 const canvas=document.createElement('canvas')
 canvas.width=1080;canvas.height=1350
 const c=canvas.getContext('2d')
 c.fillStyle='#08112a';c.fillRect(0,0,1080,1350)
 c.save();c.scale(3,3);Art.city(c,360,180,144);Art.avenue(c,360,180,144);Art.car(c,93,91,1);c.restore()
 function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 const white='#f8fbff',yellow='#ffda41',ice='#83e8ff'
 function text(str,y,size,color=white,x=540,align='center'){
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.font='900 '+size+'px system-ui,sans-serif';c.fillText(str,x,y,880)
 }
 text('K-택시  심야 할증 질주',127,46,yellow)
 box(60,566,960,680,yellow);box(66,572,948,668,'#101e3a')
 text('모범 택시 인증서',695,88)
 text(ride.loop?'무한 모드   /   '+ride.done+'명 도착':'STAGE '+ride.level+'   /   '+ride.destination+' 도착',810,44,ice)
 text(fmt(ride.cash),962,108,yellow)
 text('운행 수입',1055,37)
 text('신호 위반 · 사고  '+ride.faults+'회',1158,36,white,118,'left')
 text(new Date().toLocaleDateString('ko-KR'),1158,35,white,953,'right')
 Art.check(60,1285,48,20,yellow)
 return canvas
}
function certificate(){
 const canvas=makeCard(g),a=document.createElement('a')
 a.download='night-taxi-'+(g.loop?'infinite':'stage-'+g.level)+'.png'
 a.href=canvas.toDataURL('image/png')
 document.body.append(a);a.click();a.remove()
}
