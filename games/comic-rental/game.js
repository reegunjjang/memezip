'use strict'
const $=s=>document.querySelector(s), scene=$('#scene'),pop=$('#pop'),paper=$('#paper')
const shapes={
 play:'M5 2v16l13-8Z',book:'M0 3h8v1h1v13H8v-1H0z M20 3h-8v1h-1v13h1v-1h8z',
 loop:'M0 7h2V5h5v2h2v2h2V7h2V5h5v2h2v6h-2v2h-5v-2h-2v-2H9v2H7v2H2v-2H0ZM3 8v4h3v-1h1V9H6V8zm10 1v2h1v1h3V8h-3v1z',
 on:'M1 7h4l5-5v16l-5-5H1z M12 6h2v2h1v4h-1v2h-2z M15 3h2v2h-2zm2 2h2v10h-2zm-2 10h2v2h-2z',
 off:'M1 7h4l5-5v16l-5-5H1z M12 7l2-2 2 3 2-3 2 2-3 3 3 3-2 2-2-3-2 3-2-2 3-3z',
 moon:'M10 1h4V3h-3v2H9v6h2v2h6v-2h2v3h-2v2h-2v2H6v-2H4v-2H2V6h2V4h2V2h4z M14 4h2v2h2v2h-2v2h-2V8h-2V6h2z',
 bolt:'M9 1h8l-6 7h7L5 20l3-9H2z',
 heart:'M1 5h2V3h5v2h4V3h5v2h2v6h-2v2h-2v2h-2v2h-2v2H9v-2H7v-2H5v-2H3v-2H1z',
 paw:'M1 6h3v5H1zM5 2h4v6H5zm6 0h4v6h-4zm5 4h3v5h-3zM4 13h2v-3h8v3h2v5H4z',
 tape:'M2 5h2V3h10v2h2v2h2v7h2v3H4v-2H2zM6 8v4h5V8z',
 snack:'M2 8h16l-2 9H4z M0 6h20v2H0zM7 1h2v4H7zm5 0h2v4h-2z',
 bell:'M1 14h2V8h2V5h3V2h4v3h3v3h2v6h2v2H1zm7 3h4v2H8z'
}
function icon(key){return '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill-rule="evenodd" d="'+shapes[key]+'"/></svg>'}
const titles=['달토끼','번개슛','첫고백','냥탐정'],colors=['#ffcf55','#6adbc9','#ff957e','#95c8ff'],marks=['moon','bolt','heart','paw']
const key='comic-shop-v1'
let save={stars:Array(10).fill(0),best:0,mute:false,run:null},g=null,running=false,last=0,ac,ghost,drag,flashUntil=0,choice=false,canSave=true
try{Object.assign(save,JSON.parse(localStorage.getItem(key))||{})}catch{canSave=false}
function persist(){save.run=g;try{localStorage.setItem(key,JSON.stringify(save))}catch{canSave=false}}
const limit=()=>Math.min(10,1+save.stars.filter(Boolean).length)
function screen(){
 let w=Math.max(138,Math.round(innerWidth/Math.max(innerHeight,430)*160)*2)
 shop(scene,w);wordmark($('#title'))
}
screen();document.fonts.ready.then(screen)
addEventListener('resize',screen)
function audio(){
 if(save.mute)return
 try{const AC=window.AudioContext||window.webkitAudioContext;if(!ac&&AC)ac=new AC();if(ac&&ac.state==='suspended')ac.resume()}catch{}
}
function fx(name){
 if(save.mute||!ac)return
 const t=ac.currentTime
 function tone(hz,dur,gain,delay=0,end=hz){
 const o=ac.createOscillator(),v=ac.createGain(),s=t+delay
 o.type='sine';o.frequency.setValueAtTime(hz,s);o.frequency.exponentialRampToValueAtTime(end,s+dur)
 v.gain.setValueAtTime(gain,s);v.gain.exponentialRampToValueAtTime(.0001,s+dur)
 o.connect(v).connect(ac.destination);o.start(s);o.stop(s+dur)}
 function rustle(len,f,delay=0){
 const buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*len),ac.sampleRate),a=buf.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*.21*Math.sin(i*Math.PI/a.length)*(name==='tape'?(.6+.4*Math.sin(i*.06)):1)
 const src=ac.createBufferSource(),filter=ac.createBiquadFilter();src.buffer=buf;filter.type='bandpass';filter.frequency.value=f;src.connect(filter).connect(ac.destination);src.start(t+delay)}
 if(name==='put'){tone(172,.16,.36,0,64);rustle(.07,730);tone(420,.08,.08,.05)}
 if(name==='page')rustle(.13,1900)
 if(name==='tape'){rustle(.27,3800);tone(300,.08,.17,.26,75)}
 if(name==='bell'){tone(1030,.55,.13);tone(1560,.31,.05)}
 if(name==='fail')tone(230,.39,.2,0,60)
 if(name==='win'){tone(740,.65,.17);tone(1110,.56,.12,.09);tone(1480,.64,.09,.14)}
}
function sound(){let b=$('#sound');b.innerHTML=icon(save.mute?'off':'on');b.setAttribute('aria-label',save.mute?'소리 켜기':'소리 끄기');b.setAttribute('aria-pressed',String(save.mute))}
$('#sound').onclick=()=>{save.mute=!save.mute;sound();persist();audio();fx('bell')}
sound()
function menu(){
 running=false;g=save.run;pop.close();document.body.classList.remove('open')
 $('#play').hidden=true;$('#home').hidden=false;$('#pause').hidden=true;$('#manual').hidden=false
 $('#start').innerHTML=icon('play')+(g?'이어서 영업':save.stars.every(Boolean)?'10일차 영업':'영업 시작')
 $('#levels').innerHTML=icon('book')+'영업 일지';$('#endless').innerHTML=icon('loop')+'무한 영업'
}
function modal(title,body,buttons){
 paper.innerHTML='<h2>'+title+'</h2>'+body+buttons.map(([s],i)=>'<button class="'+(i===0?'main':'')+'">'+s+'</button>').join('')
 ;[...paper.querySelectorAll(':scope>button')].forEach((b,i)=>b.onclick=()=>{audio();fx('page');buttons[i][1]()})
 if(!pop.open)pop.showModal()
 paper.scrollTop=0
}
function help(back){
 modal('책방 사장님 수첩','<p class="guide"><b>반납함</b>에서 책을 고르고 같은 시리즈의 빈 번호를 눌러요. 바로 끌어 놓아도 돼요. 찢김 표시가 있으면 먼저 테이프를 붙여요.<br><b>신간</b>을 누르고 손님이 찾는 제목을 골라요. 간식은 <b>배달</b> 표시가 뜨면 누르고, 연체 손님에게는 알림을 보내요.<br>실수나 주문 시간 초과마다 하트 하나가 사라져요. 마감 전에 전부 끝내면 남은 하트만큼 별을 받아요.</p><p class="guide">1~3 책 선택 · 방향키 + Enter 꽂기<br>T 보수 · Q/W/E 카운터 · Esc 정지</p>',[['확인',back]])
}
function journal(){
 modal('영업 일지','<p>별 '+save.stars.reduce((a,b)=>a+b,0)+' / 30　·　무한 최고 '+save.best+'점</p><div id="days">'+save.stars.map((n,i)=>'<button '+(i>=limit()?'disabled':'')+' aria-label="'+(i+1)+'일차 '+n+'별">'+(i+1)+'일<small>'+(i>=limit()?'잠김':'★'.repeat(n)+'☆'.repeat(3-n))+'</small></button>').join('')+'</div><p>'+(canSave?'영업을 마치면 다음 날이 열려요.':'저장이 차단되어 이번 창에서만 기록돼요.')+'</p>',[['돌아가기',menu]])
 ;[...$('#days').children].forEach((b,i)=>b.onclick=()=>intro(i+1,false))
}
function settings(day){
 let d=Math.min(day,10)
 return {n:d<3?2:d<6?3:4,v:d<4?4:d<8?5:6,total:3+d+Math.floor(d/2),quotas:[1+Math.floor(d/2),1+Math.floor(d/3),Math.floor(d/2)],seconds:Math.max(43,68-d*2-Math.max(day-10,0)),patience:Math.max(5.5,17-day*.92)}
}
function intro(day,infinite){
 audio();fx('page')
 let cfg=settings(day)
 modal(infinite?'무한 영업':day+'일차 영업', '<p>'+ (infinite?'하트 세 개로 몇 권까지 정리할 수 있을까?<br>한 판마다 시간이 짧아져요.':'반납 '+cfg.total+'권　·　주문 '+sum(cfg.quotas)+'건　·　'+cfg.seconds+'초')+'</p><p class="guide"><b>같은 제목과 번호</b>의 빈칸에 반납 책을 꽂아요. 찢어진 책은 먼저 테이프로 보수하세요.<br>신간은 제목을 고르고, 간식은 <b>배달</b>이 뜨면 눌러요.'+(cfg.quotas[2]?' 연체 알림도 챙겨요.':'')+'</p>'+(g?'<p>새로 열면 진행 중인 영업이 끝나요.</p>':''),[['문 열기',()=>begin(day,infinite)],['게임 방법',()=>help(()=>intro(day,infinite))],['돌아가기',menu]])
}
$('#manual').onclick=()=>help(menu)
$('#start').onclick=()=>{audio();if(g)resume();else intro(limit(),false)}
$('#levels').onclick=()=>{audio();fx('page');journal()}
$('#endless').onclick=()=>intro(1,true)
const sum=a=>a.reduce((x,y)=>x+y,0)
const rand=n=>Math.floor(Math.random()*n)
function mix(a){for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function begin(day,infinite,old){
 let cfg=settings(day),ids=mix(Array.from({length:cfg.n*cfg.v},(_,i)=>i)).slice(0,cfg.total)
 let torn=mix(ids.slice(1)).slice(0,Math.ceil(day/2))
 g={day,infinite,...cfg,left:cfg.seconds,score:old?.score||0,hp:old?.hp||3,count:old?.count||0,sel:0,cursor:-1,ids,torn,
 jobs:cfg.quotas.map((q,i)=>({q,delay:i===0?0:i===1?4:6,active:false,ttl:0,target:rand(cfg.n)}))}
 resume();fx('bell')
}
function resume(){
 pop.close();$('#home').hidden=true;$('#play').hidden=false;$('#manual').hidden=true;$('#pause').hidden=false;document.body.classList.add('open')
 choice=false;running=true;last=performance.now();flashUntil=0
 draw();tickJobs(0);status();persist()
}
function pause(){
 if(!running)return
 release();running=false;choice=false;persist()
 modal('잠시 자리 비움','<p>'+label()+'　·　'+g.score+'점</p>',[['계속 영업',resume],['처음부터 재도전',()=>begin(g.infinite?1:g.day,g.infinite)],['게임 방법',pauseHelp],['저장하고 나가기',menu]])
}
function pauseHelp(){help(()=>{resume();pause()})}
$('#pause').onclick=pause
pop.oncancel=e=>{e.preventDefault();if(g&&!$('#play').hidden)resume();else menu()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('pagehide',()=>{if(running)persist()})
function label(){return g.infinite?'무한 '+g.day+'판':g.day+'일차'}
const series=id=>Math.floor(id/g.v),vol=id=>id%g.v+1
function nameOf(id){return titles[series(id)]+' '+vol(id)+'권'}
function style(i){return 'style="--color:'+colors[i]+'"'}
function draw(placed=-1){
 $('#day').textContent=label();$('#goal').textContent='정리 '+(g.total-g.ids.length)+' / '+g.total
 let html=''
 for(let i=0;i<g.n;i++){
 html+='<div class="row" '+style(i)+'><div class="tag">'+icon(marks[i])+titles[i]+'</div>'
 for(let j=0;j<g.v;j++){
 let id=i*g.v+j
 html+=g.ids.includes(id)?'<button data-id="'+id+'" aria-label="'+nameOf(id)+' 빈칸" class="slot'+(g.cursor===id?' cursor':'')+'">'+(j+1)+'</button>':'<div class="full'+(placed===id?' put':'')+'">'+icon(marks[i])+'<b>'+(j+1)+'</b></div>'
 }
 html+='</div>'}
 $('#rows').innerHTML=html
 drawTray();drawJobs()
}
function drawTray(){
 $('#rest').textContent='남은 책 '+g.ids.length+'권'
 $('#tray').innerHTML=g.ids.slice(0,3).map((id,j)=>'<button data-idx="'+j+'" '+style(series(id))+' aria-label="'+nameOf(id)+(g.torn.includes(id)?' 찢김':'')+'" aria-pressed="'+(g.sel===j)+'" class="book'+(j===g.sel?' selected':'')+(g.torn.includes(id)?' torn':'')+'">'+icon(marks[series(id)])+titles[series(id)]+'<b>'+vol(id)+'</b></button>').join('')||'<span>정리 끝!</span>'
 $('#tape').disabled=!g.torn.includes(g.ids[g.sel]);$('#tape').innerHTML=icon('tape')+($('#tape').disabled?'테이프':'보수하기')
}
function note(msg,bad=false){
 $('#hint').textContent=msg;$('#hint').classList.toggle('bad',bad);flashUntil=performance.now()+1200
}
function status(){
 $('#hearts').textContent='♥'.repeat(g.hp)+'♡'.repeat(3-g.hp)
 $('#pts').textContent=g.score+'점'
 $('#time').textContent=Math.ceil(g.left)+'초'
 if(performance.now()<flashUntil)return
 let id=g.ids[g.sel]
 $('#hint').classList.remove('bad')
 $('#hint').textContent=choice?'손님이 찾는 신간은 '+titles[g.jobs[0].target]+'! 제목을 골라요.':id!==undefined?nameOf(id)+(g.torn.includes(id)?' · 찢어진 책등을 먼저 보수해요.':' · 같은 제목과 번호의 빈칸에 꽂아요.'):'정리 완료! 카운터 주문을 챙겨요.'
}
function drawJobs(){
 let done=sum(g.quotas)-sum(g.jobs.map(j=>j.q))
 $('#orders').textContent='응대 '+done+' / '+sum(g.quotas)
 $('#jobs').innerHTML=g.jobs.map((j,i)=>'<button data-job="'+i+'" class="job">'+icon(['book','snack','bell'][i])+'<span></span><i class="meter"></i></button>').join('')
 if(choice){
 $('#jobs').children[0].outerHTML='<div class="options">'+titles.slice(0,g.n).map((t,i)=>'<button data-pick="'+i+'" '+style(i)+'>'+t+'</button>').join('')+'</div>'
 }
 updateJobs()
}
function updateJobs(){
 g.jobs.forEach((j,i)=>{
 if(choice&&!i)return
 let b=$('#jobs').children[i],name=['신간','간식','연체'][i],msg=[titles[j.target],(j.target+1)+'번 배달','알림 보내기'][i]
 let sec=Math.ceil(j.active?j.ttl:j.delay)
 let txt=!j.q?name+' 완료':j.active?name+' '+msg+' '+sec+'초':(i===1?'간식 조리 중':name+' 대기')+' '+sec+'초'
 if(b.children[1].textContent!==txt)b.children[1].textContent=txt
 b.disabled=!j.active;b.classList.toggle('ready',i===1&&j.active)
 b.classList.toggle('urgent',j.active&&j.ttl<4)
 b.lastChild.style.transform='scaleX('+(j.active?Math.max(0,j.ttl/g.patience):0)+')'
 })
}
function tickJobs(dt){
 for(let i=0;i<3;i++){
 let j=g.jobs[i];if(!j.q)continue
 if(!j.active){
 j.delay-=dt
 if(j.delay<=0){j.active=true;j.ttl=g.patience;fx('bell')}
 }else{
 j.ttl-=dt
 if(j.ttl<=0){if(!i)choice=false
 j.ttl=g.patience;drawJobs();mistake(['신간 안내','간식 배달','연체 알림'][i]+' 지연! 다시 챙겨요.')
 if(!running)return
 }
 }}
 updateJobs()
}
function serve(i,pick){
 let j=g.jobs[i];if(!j.active)return
 if(i===0){
 if(pick===undefined){choice=true;flashUntil=0;drawJobs();status();return}
 choice=false
 if(pick!==j.target){drawJobs();mistake('다른 시리즈예요!');return}
 }
 let msg=[titles[j.target]+' 신간 대여',(j.target+1)+'번 간식 배달','연체 알림 발송'][i]
 j.q--;j.active=false;j.target=rand(i===1?6:g.n);j.delay=i===1?4:Math.max(1.2,3.8-g.day*.22)
 g.score+=150;fx('bell');note(msg+' +150');drawJobs();check()
}
function choose(i){
 if(i>=g.ids.length)return
 g.sel=i;g.cursor=-1;fx('page');flashUntil=0;draw();status();persist()
}
function tape(){
 let id=g.ids[g.sel]
 if(!g.torn.includes(id))return
 g.torn=g.torn.filter(x=>x!==id);g.score+=50;fx('tape');drawTray();note(nameOf(id)+' 보수 완료 +50');status();persist()
}
function place(id){
 let book=g.ids[g.sel]
 if(book===undefined||!g.ids.includes(id))return
 if(g.torn.includes(book)){note('테이프로 먼저 보수해 주세요.',true);return}
 if(book!==id){mistake(nameOf(book)+' 자리를 찾아요.');return}
 g.ids.splice(g.sel,1);g.sel=0;g.cursor=-1;g.score+=100;g.count++;fx('put');draw(id);note(nameOf(id)+' 정리 +100');check()
}
function mistake(msg){
 g.hp--;fx('fail');note(msg+' 하트 -1',true);status()
 if(!g.hp)finish(false);else persist()
}
function check(){
 status();persist()
 if(g.ids.length||g.jobs.some(j=>j.q))return
 if(g.infinite){let n=g.day+1;begin(n,true,g);note('무한 '+n+'판 시작!');return}
 finish(true)
}
function finish(win){
 running=false;release();fx(win?'win':'fail')
 const result=g
 if(win)save.stars[g.day-1]=Math.max(save.stars[g.day-1],g.hp)
 if(g.infinite)save.best=Math.max(g.score,save.best)
 let heading=g.infinite?'무한 영업 마감':win?g.day===10?'전설의 책방 사장님':'오늘 영업 끝!':g.hp?'마감 시간 초과':'하트가 다 떨어졌어요'
 let text='<p>'+label()+'　·　정리 '+g.count+'권　·　'+g.score+'점</p>'
 if(win)text='<div class="medals">'+'★'.repeat(g.hp)+'☆'.repeat(3-g.hp)+'</div>'+text+(g.day===10?'<p>열흘을 다 채웠어요. 단골이 줄을 서요!</p>':'<p>'+(g.day+1)+'일차가 열렸어요.</p>')
 if(g.infinite)text+='<p>최고 기록 '+save.best+'점</p>'
 let actions=[['재도전',()=>begin(result.infinite?1:result.day,result.infinite)]]
 if(win&&g.day<10)actions.unshift(['다음 날 영업',()=>intro(result.day+1,false)])
 if(win||g.infinite)actions.splice(win&&g.day===10?0:1,0,['상장 PNG 저장',()=>certificate(result)])
 actions.push(['첫 화면',menu])
 g=null;persist();modal(heading,text,actions)
}
function certificate(a){
 const c=document.createElement('canvas');c.width=1080;c.height=1350
 const ctx=c.getContext('2d'),ink='#41232b',green='#12604d'
 ctx.imageSmoothingEnabled=false
 function frame(x,k){ctx.fillStyle=k;ctx.fillRect(x,x,1080-2*x,1350-2*x)}
 frame(0,ink);frame(17,'#ffcc68');frame(37,ink);frame(45,'#fff1c9');frame(65,green);frame(71,'#fff1c9')
 function text(t,y,size,k=ink){ctx.font=size+'px Books';ctx.fillStyle=k;ctx.textAlign='center';ctx.fillText(t,540,y)}
 text('◆  추억의 동네 만화책방  ◆',175,44,green)
 text(a.infinite?'야간 영업 달인상':'책장 정리 장인상',320,86)
 let pic=document.createElement('canvas');shop(pic,100,100,'cat');ctx.drawImage(pic,290,362,500,500)
 text(a.infinite?'무한 영업  '+a.day+'판':a.day+'일차   '+'★'.repeat(a.hp)+'☆'.repeat(3-a.hp),970,62,'#a34427')
 text('정리한 책  '+a.count+'권   ·   '+a.score+'점',1080,48)
 text('당신 덕분에 오늘도 다음 권을 찾았어요.',1190,34,green)
 let link=document.createElement('a');link.href=c.toDataURL('image/png');link.download='만화책방-상장-'+a.score+'.png';document.body.append(link);link.click();link.remove()
}
function release(){
 ghost?.remove();ghost=null;drag=null;$('.over')?.classList.remove('over')
}
$('#tray').addEventListener('pointerdown',e=>{
 let b=e.target.closest('[data-idx]');if(!running||!b||e.button!==0||!e.isPrimary)return
 audio();drag={x:e.clientX,y:e.clientY,i:+b.dataset.idx,p:e.pointerId,b}
 try{b.setPointerCapture(e.pointerId)}catch{}
})
document.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.p)return
 if(!ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){
 ghost=drag.b.cloneNode(true);ghost.className='book ghost';document.body.append(ghost)
 }
 if(ghost){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'
 $('.over')?.classList.remove('over');document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot')?.classList.add('over')}
})
let suppressClick=false
document.addEventListener('pointerup',e=>{
 if(!drag||e.pointerId!==drag.p)return
 let id=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot')?.dataset.id,i=drag.i,moved=!!ghost
 release();if(moved){suppressClick=true;setTimeout(()=>suppressClick=false,0);choose(i);if(id!=null)place(+id)}
})
document.addEventListener('pointercancel',release)
$('#board').onclick=e=>{
 if(!running||suppressClick)return
 audio();let b=e.target.closest('button');if(!b)return
 let d=b.dataset
 if(d.idx!=null)choose(+d.idx)
 if(d.id!=null)place(+d.id)
 if(d.job!=null)serve(+d.job)
 if(d.pick!=null)serve(0,+d.pick)
 if(b.id==='tape')tape()
}
document.addEventListener('keydown',e=>{
 if(!running||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
 let k=e.key.toLowerCase();audio()
 if(k==='escape'){e.preventDefault();pause();return}
 if('1234'.includes(k)){if(choice&&+k<=g.n)serve(0,+k-1);else if(+k<=3)choose(+k-1)}
 if(k==='t')tape()
 if(['q','w','e'].includes(k))serve('qwe'.indexOf(k))
 if(k.startsWith('arrow')&&g.ids.length){
 e.preventDefault()
 let dir=k==='arrowright'||k==='arrowdown'?1:-1
 let sorted=g.ids.slice().sort((a,b)=>a-b)
 if(k==='arrowup'||k==='arrowdown')sorted.sort((a,b)=>vol(a)-vol(b))
 let i=sorted.indexOf(g.cursor)
 g.cursor=i<0?sorted[0]:sorted[(i+dir+sorted.length)%sorted.length];draw()
 }
 if(k==='enter'&&g.cursor>=0){e.preventDefault();place(g.cursor)}
})
let savedAt=0
function loop(now){
 if(running&&now-last>=50){
 let dt=(now-last)/1000;last=now
 g.left=Math.max(0,g.left-dt)
 if(!g.left)finish(false)
 else{tickJobs(dt);if(running){status();if(now-savedAt>900){persist();savedAt=now}}}
 }
 requestAnimationFrame(loop)
}
menu();requestAnimationFrame(loop)
