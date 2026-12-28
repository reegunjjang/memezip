'use strict';
const $=s=>document.querySelector(s);
const main=$('#main'), guide=$('#guide'), art=new Image();
art.src='prints.png?v=7e245dfa';
const icons={
 star:'M7 1h2v3h2v1h4v3h-2v2h-2v2h1v3H9v-2H7v2H4v-3h1v-2H3V8H1V5h4V4h2z',
 play:'M3 1h2v1h2v2h3v2h3v4h-3v2H7v2H5v1H3z',
 list:'M2 2h12v13H2zM4 5v2h8V5zm0 4v2h8V9zM5 1h6v2H5z',
 loop:'M1 5h1V4h4v1h1v1h2V5h1V4h4v1h1v6h-1v1h-4v-1H9v-1H7v1H6v1H2v-1H1zM3 6v4h2V9h1V7H5V6zm10 0h-2v1h-1v2h1v1h2z',
 home:'M1 7h2V5h2V3h2V1h2v2h2v2h2v2h2v2h-2v6H9v-5H7v5H3V9H1z',
 sound:'M1 6h3V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H1zm9-1h1v1h1v4h-1v1h-1zm2-3h1v1h1v2h1v6h-1v2h-1v1h-1v-2h1V4h-1z',
 off:'M1 6h3V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H1zm9-1h2v2h1V5h2v2h-1v2h1v2h-2V9h-1v2h-2V9h1V7h-1z',
 retry:'M2 1h2v2h2V2h6v1h2v2h1v7h-2v2H5v-1H3v-3h2v1h1v1h6v-2h1V6h-2V4H7v1H6v1h2v2H2z',
 lock:'M3 6h1V3h1V2h6v1h1v3h1v9H3zm3 0h4V4H6zm1 3v3h2V9z'
};
const icon=(name,cls='')=>'<svg class="'+cls+'" viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="'+icons[name]+'"/></svg>';
const names=['가족사진','졸업장','서예 작품','바다 포스터'];
const notes=['“우리 집 거실에 걸 거예요.”','“졸업 기념으로 오래 간직하려고요.”','“글씨가 반듯하게 보이게 해주세요.”','“방 안에서도 파도 소리가 들리겠죠?”','“이제 우리 집에도 졸업생이 둘이에요.”','“부모님 결혼기념일 선물이에요.”','“벽 한가운데에 딱 맞게요.”','“이사한 집에 복이 가득하길!”','“전시회 첫 작품이라 떨리네요.”','“세 식구의 첫 대형 액자예요.”'];
const kinds=[0,1,2,3,1,0,3,2,3,0],steps=['재단','조립','밀봉','수평'];
const label=['가로 재단','세로 재단','윗모서리','아랫모서리','먼지 제거','벽걸이 수평'];
const key='frame-shop-v1', defaults={stars:Array(10).fill(0),mute:false,run:null,record:0};
let db=defaults,scene='',job,drag=null,timer,ctx;
try{db={...defaults,...JSON.parse(localStorage.getItem(key))}}catch{}
function notify(str){$('#notice').textContent=str;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',2400)}
function save(){try{localStorage.setItem(key,JSON.stringify(db))}catch{notify('저장 공간을 확인해 주세요.')}}
const total=()=>db.stars.reduce((a,b)=>a+b,0);
const next=()=>db.stars.indexOf(0)<0?9:db.stars.indexOf(0);
const rank=n=>[0,1,2].map(i=>icon('star',i<n?'star':'')).join('');
function sound(type){
 if(db.mute)return;
 try{
  ctx??=new (window.AudioContext||window.webkitAudioContext)();
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const t=ctx.currentTime;
  function tone(f,end,time,v,wave='sine',offset=0){
   const o=ctx.createOscillator(),g=ctx.createGain(),a=t+offset;
   o.type=wave;o.frequency.setValueAtTime(f,a);o.frequency.exponentialRampToValueAtTime(end,a+time);
   g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.0001,a+time);
   o.connect(g).connect(ctx.destination);o.start(a);o.stop(a+time);
  }
  if(type==='cut'||type==='air'){
   let cut=type==='cut',duration=cut?.32:.21,buf=ctx.createBuffer(1,Math.round(ctx.sampleRate*duration),ctx.sampleRate),data=buf.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/data.length)*.25;
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
   src.buffer=buf;filter.type='bandpass';filter.frequency.setValueAtTime(cut?2200:1300,t);
   filter.frequency.exponentialRampToValueAtTime(cut?7200:290,t+duration);
   src.connect(filter).connect(ctx.destination);src.start();
  }else if(type==='done'){tone(880,880,.65,.15);tone(1320,1320,.7,.085,'sine',.09)}
  else if(type==='fail')tone(190,65,.38,.18,'triangle');
  else if(type==='fix'){tone(930,160,.08,.2,'triangle');tone(540,120,.14,.17,'triangle',.05)}
  else tone(610,370,.075,.085,'triangle');
 }catch{}
}
function audioUI(){
 let m=$('#mute');m.innerHTML=icon(db.mute?'off':'sound');
 m.title=db.mute?'소리 켜기':'소리 끄기';m.setAttribute('aria-label',m.title);m.setAttribute('aria-pressed',String(db.mute))
}
$('#mute').onclick=()=>{db.mute=!db.mute;save();audioUI();sound();$('#mute').blur()};
$('#help').onclick=()=>{sound();guide.showModal()};
$('#home').innerHTML=icon('home');$('#home').onclick=()=>{sound();lobby()};
function page(name,html){
 drag=null;scene=name;document.body.className=name;
 $('#home').hidden=name==='start';$('#stars').innerHTML=icon('star','star')+total()+' / 30';
 main.innerHTML=html;window.scrollTo(0,0)
}
function lobby(){
 page('start','<div class="lobby"><h1><img src="sign.png" alt="동네 액자공방 · 표구 맞춤 제작"></h1><div class="menu"><button class="go" id="start">'+icon('play')+(db.run?'이어 하기':total()&&db.stars[9]?'마지막 의뢰':'의뢰 시작')+'</button><button id="list">'+icon('list')+'의뢰 목록</button><button id="endless">'+icon('loop')+'무한 의뢰</button></div></div>');
 $('#start').onclick=()=>{if(db.run){job=db.run;sound();bench()}else start(next())};
 $('#list').onclick=()=>{sound();orders()};$('#endless').onclick=()=>choose(0,1)
}
function orders(){
 page('orders','<section class="paper"><h2>의뢰 목록</h2><p>한 점씩 완성해 다음 의뢰를 열어요.</p><div class="stagegrid">'+db.stars.map((n,i)=>'<button '+(i>next()?'disabled':'')+' data-i="'+i+'" aria-label="'+(i+1)+'단계 '+names[kinds[i]]+' 별 '+n+'개"><span>'+String(i+1).padStart(2,'0')+'</span><small>'+names[kinds[i]]+'</small><i>'+(i>next()?icon('lock'):rank(n))+'</i></button>').join('')+'</div><p>무한 의뢰 최고 기록 · '+db.record+'점 연속 완성</p></section>');
 document.querySelectorAll('[data-i]').forEach(el=>el.onclick=()=>choose(+el.dataset.i,0))
}
function choose(i,seq){
 if(!db.run)return start(i,seq);
 if(db.run.seq===seq&&db.run.i===i){job=db.run;bench();return}
 page('switch','<section class="paper"><h2>새 의뢰를 시작할까요?</h2><p>작업 중인 한 점의 진행 상황은 사라져요.<br>이미 받은 별과 최고 기록은 유지돼요.</p><div class="row"><button id="back">돌아가기</button><button class="go" id="new">새 의뢰 시작</button></div></section>');
 $('#back').onclick=lobby;$('#new').onclick=()=>start(i,seq)
}
const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function start(i,seq=0,retry=false){
 sound();
 const kind=retry?job.kind:seq?rand(0,3):kinds[i],w=retry?job.w:150+40*i+(seq?rand(0,28):0);
 job={i,seq,kind,w,h:Math.round(w*(kind===2?.92:.75)),step:0,errs:[],dust:[]};
 setup()
}
function setup(feedback){
 const j=job,n=j.step;
 if(n===4){
  const cells=[0,1,2,3,4,5,6,7,8,9,10,11];
  for(let i=0;i<3+Math.floor(j.i*.7);i++){
   let k=cells.splice(rand(0,cells.length-1),1)[0];
   j.dust.push([26+(k%4)*16+rand(-2,2),20+Math.floor(k/4)*29+rand(-2,2)])
  }
 }else{
  j.center=n===5?50:rand(26,74);
  j.pos=j.center<50?rand(80,98):rand(2,20)
 }
 db.run=j;save();bench();
 if(feedback){
  const el=document.createElement('span');el.className='feedback';el.textContent=feedback;
  $('#work').append(el);setTimeout(()=>el.remove(),850)
 }
}
const unit=()=>job.step<2?'㎜':'°';
const goal=()=>[job.w,job.h,45,45,0,0][job.step];
const diff=()=>job.pos-job.center;
const limit=()=>[[12,10,9,8,7,6,5,4,3,2],[10,9,8,7,6,5,4,3,2,1],[8,7,6,5,4,3,2,1,1,0]][job.step<2?0:job.step<4?1:2][job.i];
const value=x=>(x/10).toFixed(1)+unit();
const stage=()=>job.seq?'무한 의뢰 '+job.seq:'의뢰 '+String(job.i+1).padStart(2,'0');
const print=()=>'<div class="print" style="background-position:'+job.kind*100/3+'% 0" role="img" aria-label="'+names[job.kind]+'"></div>';
function bench(){
 const j=job,n=j.step,clean=n===4,idx=[0,0,1,1,2,3][n];
 page('play','<div class="station"><aside class="ticket paper"><div class="tag">'+stage()+' · '+j.w+' × '+j.h+'㎜</div><h2>'+names[j.kind]+'</h2>'+print()+'<p>'+notes[j.seq?kinds.indexOf(j.kind):j.i]+'</p><hr><div class="small">'+(j.seq?'최고 '+db.record+'점 연속 완성':'최고 기록 · 별 '+db.stars[j.i]+'개')+'</div><button id="retry" aria-label="재도전">'+icon('retry')+'재도전</button></aside>'+
 '<section class="paper bench"><div class="steps">'+steps.map((s,i)=>'<div class="'+(i===idx?'current':i<idx?'past':'')+'">'+(i<idx?'✓':i+1)+' '+s+'</div>').join('')+'</div>'+
 '<div id="work" class="'+(clean?'clean':n===1?'vertical':'')+'"><canvas width="320" height="160" aria-label="'+label[n]+' 작업대"></canvas></div>'+
 '<div class="metrics"><h3>'+label[n]+'</h3><output id="value"></output><small>'+(clean?'목표 0개':'목표 '+goal()+unit()+' ±'+value(limit()))+'</small></div>'+
 '<div id="hint">'+(clean?'먼지를 누르거나 쓸어서 없애세요.':n<2?(j.i>=3?'눈금 힌트 없이 목표 숫자에 맞추세요.':'눈금을 움직여 칼날을 점선에 맞추세요.'):n<4?'양쪽 빗면이 딱 맞물리도록 각도를 조절하세요.':'기포를 두 선 사이 정중앙에 맞추세요.')+'</div>'+
 (!clean?'<div class="tune"><button id="less" aria-label="한 칸 줄이기">−</button><div id="scale" role="slider" tabindex="0" aria-label="'+label[n]+'" aria-valuemin="0" aria-valuemax="100"><i id="zone"></i><i id="cursor"></i></div><button id="more" aria-label="한 칸 늘리기">+</button></div>':'')+
 '<button id="confirm" class="go">'+['가로 자르기','세로 자르기','위쪽 두 곳 고정','아래쪽 두 곳 고정','유리 밀봉하기','액자 걸기'][n]+'</button></section></div>');
 $('#confirm').onclick=submit;$('#retry').onclick=restart;
 if(clean){
  j.dust.forEach(pt=>{
   const el=document.createElement('button');el.className='dust';el.setAttribute('aria-label','먼지 제거');el.style.left=pt[0]+'%';el.style.top=pt[1]+'%';
   el.onclick=()=>removeDust(el,pt);$('#work').append(el)
  })
 }else{
  $('#zone').hidden=j.i>=3;
  $('#zone').style.cssText='left:'+j.center+'%;width:'+limit()*2+'%';
  $('#less').onclick=()=>move(j.pos-1);$('#more').onclick=()=>move(j.pos+1);
  pointer($('#scale'),true)
 }
 pointer($('#work'),false);refresh()
}
function restart(){start(job.seq?0:job.i,job.seq?1:0,!job.seq)}
function removeDust(el,pt){
 if(!el.isConnected)return;
 const hadFocus=document.activeElement===el;
 job.dust.splice(job.dust.indexOf(pt),1);
 const puff=document.createElement('i');puff.className='puff glint';puff.style.cssText=el.style.cssText;
 el.replaceWith(puff);setTimeout(()=>puff.remove(),400);sound('air');save();refresh();
 if(hadFocus)($('.dust')||$('#confirm')).focus({preventScroll:true})
}
function pointer(el,scale){
 function track(e){
  if(!drag||drag.id!==e.pointerId)return;
  if(job.step===4){
   for(const dust of document.querySelectorAll('.dust')){
    let r=dust.getBoundingClientRect();
    if(Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<Math.max(23,drag.size*.047))dust.click()
   }
  }else{
   const delta=job.step===1&&!scale?e.clientY-drag.y:e.clientX-drag.x;
   move(scale?(e.clientX-drag.left)/drag.size*100:drag.pos+delta/drag.size*[320/.7,320/.4,150,150,0,320/.9][job.step])
  }
 }
 el.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  const r=el.getBoundingClientRect();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,pos:job.pos,left:r.left+el.clientLeft,size:el.clientWidth};
  el.setPointerCapture(e.pointerId);track(e)
 };
 el.onpointermove=track;
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(drag?.id===e.pointerId){drag=null;save()}}
}
function move(pos){
 const v=Math.max(0,Math.min(100,Math.round(pos)));
 if(v===job.pos)return;
 job.pos=v;refresh();if(!drag){save();sound()}
}
function refresh(){
 const clean=job.step===4,ok=clean?!job.dust.length:Math.abs(diff())<=limit();
 $('#value').textContent=clean?job.dust.length+'개 남음':value(goal()*10+diff());
 $('#value').className=ok?'ok':'';
 $('#confirm').classList.toggle('ready',ok);
 if(!clean){
  $('#cursor').style.left=job.pos+'%';
  $('#scale').setAttribute('aria-valuenow',job.pos);$('#scale').setAttribute('aria-valuetext',$('#value').textContent)
 }
 draw()
}
window.addEventListener('pagehide',save);
document.addEventListener('keydown',e=>{
 if(guide.open||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.repeat&&e.key==='Enter'){e.preventDefault();return}
 if(e.key==='Escape'){lobby();return}
 if(scene==='play'){
  if(e.key.toLowerCase()==='r'&&!e.repeat){restart();return}
  if(e.key.startsWith('Arrow')&&job.step!==4){
   e.preventDefault();move(job.pos+(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1)*(e.shiftKey?5:1));$('#scale').focus({preventScroll:true});return
  }
  if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)submit()}
 }else if(e.key==='Enter'&&!e.repeat&&e.target.tagName!=='BUTTON')main.querySelector('.go')?.click()
});
function submit(){
 if(scene!=='play')return;
 let j=job,clean=j.step===4,d=Math.abs(diff());
 if(clean?j.dust.length:d>limit()){
  sound('fail');db.run=null;save();
  page('failed','<section class="paper result"><div class="tag">'+stage()+' · '+label[j.step]+'</div><h2>'+['가로가 안 맞아요','세로가 안 맞아요','위쪽이 벌어졌어요','아래쪽이 벌어졌어요','먼지가 갇혔어요','액자가 기울었어요'][j.step]+'</h2>'+print()+'<p>'+(clean?'먼지 '+j.dust.length+'개가 남았어요. 모두 없앤 뒤 밀봉해요.':'오차 '+value(d)+' · 허용 오차 ±'+value(limit())+'<br>숫자가 초록색일 때 확정하세요.')+'</p><div class="row"><button id="return">공방으로</button><button id="again" class="go">'+icon('retry')+'즉시 재도전</button></div></section>');
  $('#again').onclick=restart;$('#return').onclick=lobby;return
 }
 sound(j.step<2?'cut':j.step===5?'done':'fix');
 if(!clean)j.errs.push(d/Math.max(1,limit()));
 if(j.step<5){const msg=clean?'먼지 0개 · 밀봉 완료':label[j.step]+(d===0?' · 오차 0!':' · 오차 '+value(d));j.step++;setup(msg)}else finish()
}
function finish(){
 const j=job;
 j.stars=j.errs.every(e=>e===0)?3:Math.max(...j.errs)<=.6?2:1;
 j.title=['','동네 공방 수습생','믿고 맡기는 금손','인간 수평계'][j.stars];
 if(j.seq)db.record=Math.max(j.seq,db.record);
 else db.stars[j.i]=Math.max(j.stars,db.stars[j.i]);
 db.run=null;save();
 const end=!j.seq&&j.i===9;
 page('result','<section class="paper result"><div class="tag">'+(end?'열 가지 의뢰 모두 완성!':stage()+' · '+names[j.kind]+' 완성')+'</div><h2>'+j.title+'</h2><div class="rating" aria-label="별 '+j.stars+'개">'+rank(j.stars)+'</div>'+print()+'<p>먼지 0개 · 수평 '+value(diff())+'</p><small>'+(j.seq?'연속 '+j.seq+'점 · 최고 '+db.record+'점':j.stars===3?'다섯 번 모두 오차 0!':'다섯 번 모두 오차가 0이면 별 셋!')+'</small><div class="row"><button id="cert">인증서 저장</button><button class="go" id="next">'+(end?'의뢰 목록':'다음 의뢰')+'</button></div><div class="row"><button id="again">다시 도전</button><button id="return">공방으로</button></div></section>');
 $('#next').onclick=()=>end?orders():start(Math.min(j.i+1,9),j.seq?j.seq+1:0);
 $('#cert').onclick=certificate;$('#return').onclick=lobby;$('#again').onclick=restart
}
function draw(){
 const c=$('canvas').getContext('2d'),j=job,n=j.step,a=diff();
 c.imageSmoothingEnabled=false;
 const ink='#402334',dark='#633036',wood='#af592c',honey='#ef9940',pale='#ffdb77',ivory='#fff0bf',teal='#145148';
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function line(x,y,u,v,color,size=1){
  const len=Math.max(Math.abs(u-x),Math.abs(v-y));
  for(let i=0;i<=len;i++)rect(x+(u-x)*i/len,y+(v-y)*i/len,size,size,color)
 }
 function show(x,y,w,h){if(art.naturalWidth)c.drawImage(art,j.kind*96,0,96,72,x,y,w,h)}
 function board(x,y,w,h){
  rect(x+3,y+4,w,h,'#172f36');[ink,pale,wood,honey,wood,dark,pale,ink,ivory].forEach((col,i)=>rect(x+i,y+i,w-2*i,h-2*i,col));
  for(const xx of [x,x+w-1])for(const yy of [y,y+h-1])line(xx,yy,xx+(xx===x?7:-7),yy+(yy===y?7:-7),dark)
  show(x+14,y+14,w-28,h-28)
 }
 function ruler(x,y,w){
  rect(x+1,y+1,w,14,ink);rect(x,y,w,13,honey);rect(x,y+1,w,10,pale);
  for(let i=0;i<w;i+=3)rect(x+i,y+1,1,i%15?3:7,dark)
 }
 rect(0,0,320,160,'#25534e');
 for(let i=0;i<320;i+=10){
  rect(i,0,1,160,i%50?'#34635a':'#437566');rect(0,i,320,1,i%50?'#34635a':'#437566')
 }
 for(let x of [8,311])for(let y of [8,151]){rect(x-3,y,7,1,'#87ac81');rect(x,y-3,1,7,'#87ac81')}
 if(n<2){
  const h=68+Math.round(j.i*1.5),w=Math.round(h*j.w/j.h),x=159-Math.round(w/2),y=78-Math.round(h/2);
  rect(47,15,232,137,'#143e3c');rect(43,11,232,137,'#d49251');rect(43,11,231,134,ivory);
  rect(x-3,y-3,w+6,h+6,'#ce9755');show(x,y,w,h);
  c.save();c.translate(x+w+5,y+h+5);
  if(n===1){c.rotate(Math.PI/2);c.scale(1,-1)}
  const L=n===1?w:h;
  const u=Math.round(a*(n===1?.4:.7));

  for(let i=-L-24;i<=19;i+=6)rect(0,i,2,4,'#bd402e');
  rect(u,-L-22,1,L+41,teal);rect(u+1,-L-22,1,L+41,'#62b290');
  ruler(n===1?-44:-64,-L-23,n===1?79:127);
  rect(u-2,-L-25,5,17,ink);rect(u-1,-L-24,3,15,'#dd432a');
  // utility knife
  c.translate(u,-L/2+12);c.rotate(.47);
  rect(-1,-29,7,29,ink);rect(0,-28,5,26,'#a9b9ae');rect(0,-28,2,26,'#f8fff1');
  rect(-3,-51,12,38,ink);rect(-2,-50,10,34,honey);rect(-2,-49,3,32,pale);rect(1,-46,4,23,dark);
  rect(-1,-34,8,10,ink);rect(0,-33,6,8,'#638176');rect(0,-30,6,2,teal);
  c.restore()
 }else if(n<4){
  show(102,38,116,84);
  for(let side=0;side<2;side++){
   c.save();if(side){c.translate(320,0);c.scale(-1,1)}
   rect(62,15,21,130,ink);
   for(let k=0;k<19;k++)rect(63+k,17+k,1,126-2*k,[pale,honey,wood,wood,dark][k%5]);
   for(let end=0;end<2;end++){
    c.save();if(end){c.translate(0,160);c.scale(1,-1)}
    const active=end===n-2;
    for(let k=0;k<21;k++){
     const x=62+k+(active?Math.round(a*.18*k/20):0);
     rect(x,15+k,161-x,1,k===0||k===20?ink:[dark,pale,honey,wood,wood][k%5])
    }
    if(active){
     line(46,26,72,26,ivory);line(72,26,72,52,ivory);
     for(let k=0;k<7;k++)rect(58+k*5,11+k*5,3,3,ink);
     c.save();c.translate(72,26);c.rotate(a*Math.PI/360);line(-18,-18,24,24,Math.abs(a)<=limit()?'#79ffb4':'#ff5835',2);c.restore()
    }else if(end<n-2){rect(67,21,6,6,ink);rect(68,22,4,4,pale)}
    c.restore()
   }
   c.restore()
  }
 }else if(n===4){
  board(44,5,232,148);rect(51,13,217,132,'#c6f3ee36');
  for(let k=0;k<12;k++)line(52+k,95,127+k,14,'#fff8d931');
  for(let k=0;k<5;k++)line(163+k,144,263+k,39,'#fff8d931')
 }else{
  rect(0,0,320,160,'#dca16f');
  for(let i=0;i<320;i+=24){rect(i,0,22,160,'#eebd81');rect(i,0,2,160,'#ffcf8d')}
  line(160,6,94,53,dark,2);line(160,6,226,53,dark,2);rect(157,3,7,7,ink);rect(158,4,4,4,honey);
  c.save();c.translate(160,93);c.rotate(a*Math.PI/1800);board(-72,-52,144,104);c.restore();
  rect(85,15,150,24,ink);rect(87,17,146,20,honey);rect(88,17,144,3,pale);rect(101,18,118,18,teal);rect(103,20,114,14,'#b1d755');
  rect(103,20,114,2,'#f7fd92');
  const u=160+Math.round(a*.9);
  rect(u-8,22,16,11,teal);rect(u-6,23,12,9,ivory);rect(u-7,25,14,5,ivory);
  for(const x of [149,169])rect(x,18,2,18,ink)
 }
}
async function certificate(){
 const j=job,desc=stage(),angle=value(diff()),count=total();
 await document.fonts.ready;
 const img=document.createElement('canvas');img.width=1080;img.height=1350;
 const c=img.getContext('2d');c.imageSmoothingEnabled=false;
 const dark='#482735',red='#ad4229',green='#285b50',cream='#ffefba';
 const b=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 function text(str,y,size,col=dark){
  c.fillStyle=col;c.font=size+'px pixel, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(str,540,y,920)
 }
 [dark,'#c87b43','#ffc974','#955131',dark,cream,cream,green,cream].forEach((s,i)=>b(i*10,i*10,1080-i*20,1350-i*20,s));
 for(const x of [100,948])for(const y of [100,1218]){b(x+10,y,12,32,red);b(x,y+10,32,12,red)}
 text('동네 액자공방',155,48,green);text('장 인 인 증 서',275,96);
 b(220,358,640,478,dark);b(228,366,624,462,'#c07138');b(244,382,592,430,'#fffadd');
 c.drawImage(art,j.kind*96,0,96,72,268,393,544,408);
 for(let k=0;k<3;k++){
  c.save();c.translate(418+92*k,864);c.scale(4,4);c.fillStyle=k<j.stars?'#ed9222':'#dcb784';c.fill(new Path2D(icons.star));c.restore()
 }
 text(j.title,1008,72,red);text(desc+' · '+names[j.kind],1110,38,green);
 text('먼지 0개   /   수평 '+angle+'   /   '+(j.seq?j.seq+'점 연속':'누적 별 '+count+'개'),1192,32);
 img.toBlob(blob=>{
  if(!blob){notify('인증서를 만들지 못했어요.');return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='동네액자공방-'+j.title+'.png';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 },'image/png')
}
art.onload=()=>{if(scene==='play')draw()};
audioUI();lobby();
