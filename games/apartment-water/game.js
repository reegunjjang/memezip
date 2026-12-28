'use strict';
const $=id=>document.getElementById(id), dialog=document.querySelector('dialog'), D=Districts;
const key='apt-water-v1';
let saved={},persistent=true;
try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{persistent=false}
let best=Array.from({length:10},(_,i)=>[1,2,3].includes(saved.best?.[i])?saved.best[i]:0);
let record=Math.max(0,parseInt(saved.record)||0),sound=saved.sound!==false;
const stars=()=>best.reduce((a,b)=>a+b,0),done=()=>best.filter(Boolean).length;
function store(){
 try{localStorage.setItem(key,JSON.stringify({best,record,sound}))}catch{persistent=false}
}
let ac;
function tone(freq,end,sec,wave='square',vol=.035,delay=0){
 if(!sound)return;
 try{
  if(!ac)ac=new AudioContext();
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  const t=ac.currentTime+delay,osc=ac.createOscillator(),gain=ac.createGain();
  osc.type=wave;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+sec);
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(vol,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+sec);
  osc.connect(gain);gain.connect(ac.destination);osc.start(t);osc.stop(t+sec+.01);
 }catch{}
}
function ping(){tone(530,1100,.14,'sine',.12)}
function toggleSound(){
 $('sound').setAttribute('aria-pressed',String(sound));
 $('sound').title=sound?'효과음 끄기':'효과음 켜기';
}
$('sound').onclick=()=>{sound=!sound;toggleSound();store();if(sound)ping();else ac?.suspend().catch(()=>{})};
let board,net,stage,seed,moves,pressure,tank,live,ended,last,finishTime,frame,buttons,focusIndex;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function starLine(n){return '<span class="stars">'+'★'.repeat(n)+'</span><span class="dim">'+'★'.repeat(3-n)+'</span>'}
function start(level=stage,random=seed){
 cancelAnimationFrame(frame);dialog.close();
 stage=level;seed=random;board=D.build(level,seed);
 moves=0;pressure=1;tank=100;live=false;ended=false;finishTime=0;
 $('num').textContent=seed?'무한 '+level:String(level).padStart(2,'0')+' 단계';
 $('name').textContent=board.name;
 $('target').textContent=board.target+'회 이내';
 $('desired').textContent=board.pressure;
 $('infinite').textContent=seed?'단계 모드':'∞ 무한 모드';
 $('board').style.setProperty('--n',board.n);
 focusIndex=board.root+1;
 if(board.cells[focusIndex].kind==='cross')focusIndex=board.cells.findIndex(c=>c.kind==='pipe');
 buttons=board.cells.map((c,i)=>{
  const action=['pipe','valve'].includes(c.kind),t=document.createElement(action?'button':'div');
  t.dataset.index=i;
  t.innerHTML='<div class="part"></div>';
  if(action){t.onclick=()=>operate(i);t.onfocus=()=>focusIndex=i}
  else t.setAttribute('role','img');
  return t;
 });
 $('board').replaceChildren(...buttons);
 paint();water();
}
function paint(){
 net=D.scan(board);
 $('board').classList.toggle('live',live);
 board.cells.forEach((c,i)=>{
  const tile=buttons[i],w=net.wet.has(i),wet=w?1:0;
  tile.className='cell '+c.kind+(w?' wet':'');
  let x=c.mask,y=wet,label='';
  switch(c.kind){
   case 'tree':x=1;y=4;label='나무';break;
   case 'flower':x=2;y=4;label='화단';break;
   case 'source':x=0;y=4;label='급수원';break;
   case 'house':x=c.id-1;y=2+wet;label=(100+c.id)+'동';break;
   case 'valve':x=(c.mask===5?3:4)+(c.on?2:0);y=4;label=c.on?'열린 밸브':'잠긴 밸브';break;
   default:label=(c.kind==='cross'?'고정 ':'')+'배관 '+['위','오른쪽','아래','왼쪽'].filter((_,d)=>c.mask&(1<<d)).join(' ');
  }
  tile.firstChild.style.backgroundPosition=(x/15*100)+'% '+(y*25)+'%';
  tile.setAttribute('aria-label',(1+Math.floor(i/board.n))+'행 '+(1+i%board.n)+'열 '+label+(w?' 연결':''));
  tile.querySelectorAll('.leak').forEach(el=>el.remove());
 });
 for(const {i,d} of net.leaks){
  const dot=document.createElement('i'),x=[0,1,0,-1][d],y=[-1,0,1,0][d];
  dot.className='leak';
  dot.style.cssText='left:'+(50+x*46)+'%;top:'+(50+y*46)+'%;--x:'+x*14+'px;--y:'+y*14+'px';
  buttons[i].append(dot);
 }
 $('count').textContent=net.connected+' / '+board.houses;
 $('moves').textContent=moves;
 controls();
}
function ready(){return !net.leaks.length&&!net.blocked.size&&net.connected===board.houses&&pressure===board.pressure}
function controls(){
 $('minus').disabled=pressure===1;$('plus').disabled=pressure===5;
 $('power').textContent=pressure+'단';
 $('meter').className=pressure===board.pressure?'good':pressure>board.pressure?'high':'';
 [...$('bars').children].forEach((bar,i)=>bar.classList.toggle('charge',i<pressure));
 $('open').textContent=live?'밸브 잠그기':'밸브 열기';
 $('open').classList.toggle('stop',live);
 let msg='';
 if(!ready())finishTime=0;
 if(live&&!ready()){
  msg=net.leaks.length?'누수 '+net.leaks.length+'곳! 밸브를 잠그세요':pressure>board.pressure?'수압 초과! 물이 새요':net.blocked.size?'빨간 밸브를 열어 주세요':'수압이 낮아요. +를 누르세요';
 }else if(net.blocked.size)msg='빨간 밸브를 눌러 물길을 여세요';
 else if(net.leaks.length)msg=!moves?'배관을 눌러 모든 동을 이으세요':'물방울이 튀는 곳을 연결하세요';
 else if(pressure!==board.pressure)msg='수압을 '+board.pressure+'단으로 맞추세요';
 else msg=live?'모든 동에 물을 보내는 중!':'연결 완료! 밸브를 여세요';
 $('prompt').textContent=msg;
 $('prompt').className=live||ready()?'warn':'';
}
function operate(i){
 if(ended||dialog.open)return;
 const c=board.cells[i],node=buttons[i].firstChild;
 if(c.kind==='valve'){c.on=!c.on;tone(140,520,.16,'triangle',.1)}
 else if(c.kind==='pipe'){c.mask=D.turn(c.mask);tone(270,95,.075)}
 else return;
 moves++;let was=net.connected;paint();
 if(!reduced.matches)node.animate([{transform:c.kind==='pipe'?'rotate(-90deg) scale(.9)':'scale(.8)'},{transform:'none'}],{duration:145,easing:'ease-out'});
 if(net.connected>was)ping();
}
function adjust(delta){
 if(ended)return;
 pressure=Math.max(1,Math.min(5,pressure+delta));tone(140+pressure*86,160+pressure*86,.095);controls();
}
function water(){
 const p=Math.ceil(tank);
 $('percent').textContent=p+'%';
 $('levelbar').setAttribute('aria-valuenow',p);
 $('levelbar').firstChild.style.width=tank+'%';
 $('levelbar').firstChild.style.background=p<30?'#ed5738':'';
}
function tick(t){
 if(!live||ended)return;
 const dt=Math.max(0,Math.min(.15,(t-last)/1000));last=t;
 if(ready()){
  finishTime+=dt;
  if(finishTime>=.5)return finish(true);
 }else{
  const drain=net.leaks.length*(4+pressure*2)+Math.max(0,pressure-board.pressure)*7+(net.blocked.size||pressure<board.pressure?2:0);
  tank=Math.max(0,tank-dt*drain);water();
  if(tank<=0)return finish(false);
  if(Math.floor(t/320)!==Math.floor((t-dt*1000)/320))tone(660,120,.11,'sine',.055);
 }
 frame=requestAnimationFrame(tick);
}
function tap(){
 if(ended)return;
 cancelAnimationFrame(frame);live=!live;finishTime=0;
 tone(live?280:450,live?890:130,.2,'triangle',.15);
 paint();
 if(live){last=performance.now();frame=requestAnimationFrame(tick)}
}
function modal(title,html,lock=false){
 if(live)tap();
 $('close').hidden=lock;$('title').textContent=title;
 $('inside').innerHTML=html;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function action(txt,fn,primary=false){
 const el=document.createElement('button');el.textContent=txt;el.onclick=fn;
 if(primary)el.className='primary';$('inside').append(el);
 if(primary)el.focus({preventScroll:true});
}
function finish(win){
 ended=true;live=false;cancelAnimationFrame(frame);
 const score=!win?0:moves<=board.target&&tank>=80?3:moves<=board.target*1.6&&tank>=50?2:1;
 if(win){
  if(seed)record=Math.max(record,stage);
  else best[stage-1]=Math.max(score,best[stage-1]);
  store();ping();tone(830,1660,.24,'sine',.12,.12);
 }else tone(230,60,.5,'sawtooth',.06);
 modal(win?'급수 성공!':'저수조가 비었어요',
  '<img src="boss.png" alt=""><div class="win">'+starLine(score)+'</div><h3>'+
  (!win?'단수 해제 실패':seed?'연속 '+stage+'개 단지 복구!':stage===10?'10단계 전부 복구 완료!':(stage+1)+'단계 개방!')+
  '</h3><p>조작 '+moves+'회 · 남은 물 '+Math.ceil(tank)+'%<br>'+
  (win?score===3?'주민들이 마음껏 샤워해요.':board.target+'회 이내, 물 80% 이상이면 별 3개!':'먼저 배관을 잇고 수압을 맞춰 보세요.')+
  (!persistent?'<br>이 브라우저에서는 기록을 저장할 수 없어요.':'')+'</p>',true);
 if(win){
  if(seed||stage<10)action(seed?'다음 단지':'다음 단계',()=>start(stage+1,seed?newSeed():0),true);
  else action('인증서 보기',certificate,true);
 }
 if(seed&&!win)action('첫 단지부터 다시 도전',()=>start(1,newSeed()),true);
 else action('다시 도전',()=>start(),!win);
 action('단계 선택',menu);
 if(win&&(seed||stage<10))action('인증서 보기',certificate);
}
function newSeed(){return 1+Math.floor(Math.random()*4294967294)}
function menu(){
 modal('단계 선택','<p>복구 '+done()+' / 10　★ '+stars()+' / 30</p><div class="grid"></div>',ended);
 D.names.forEach((name,i)=>{
  const t=document.createElement('button');
  t.className='stage'+(stage===i+1&&!seed?' current':'');
  t.disabled=!!i&&!best[i-1];t.title=name;t.setAttribute('aria-label',(i+1)+'단계 '+name);
  t.innerHTML='<b>'+String(i+1).padStart(2,'0')+'</b>'+(t.disabled?'잠김':best[i]?starLine(best[i]):'도전');
  t.onclick=()=>start(i+1,0);document.querySelector('.grid').append(t);
 });
 action('∞ 무한 모드 · 최고 '+record+'단지',infinite,true);
 action('인증서 보기',certificate);
}
function infinite(){
 modal('무한 모드','<img src="boss.png" alt=""><p>매번 다른 배관이 기다려요.<br>연속으로 몇 단지까지 복구할 수 있을까요?</p><h3>최고 기록 '+record+'단지</h3>',ended);
 action('첫 단지 시작',()=>start(1,newSeed()),true);action('단계 선택',menu);
}
function help(){
 modal('급수 안내','<div class="guide"><p><b>1. 물길 잇기</b><br>노란 급수원에서 각 동 왼쪽까지 배관을 눌러 돌리세요. 파란색은 연결된 물길, 튀는 물방울은 열린 틈이에요. 남는 배관은 둬도 돼요.</p><p><b>2. 밸브 열기</b><br>빨간 손잡이는 눌러서 초록 불을 켜세요. 수압을 목표에 맞춘 뒤 아래 밸브를 여세요. 누수나 수압 이상이 생기면 바로 잠가 물을 아끼세요.</p><p><b>3. 별 모으기</b><br>표시된 횟수 안에 물 80% 이상을 남기면 별 3개! 배관 회전과 빨간 손잡이만 횟수에 포함돼요.</p><p><b>키보드</b><br>방향키로 이동 · 스페이스로 조작<br>− / + 수압　V 밸브　R 재도전</p></div>');
 action('확인',()=>dialog.close(),true);
}
$('menu').onclick=menu;$('help').onclick=help;$('retry').onclick=()=>start();$('open').onclick=tap;
$('plus').onclick=()=>adjust(1);$('minus').onclick=()=>adjust(-1);
$('infinite').onclick=()=>seed?menu():infinite();$('badge').onclick=certificate;
$('close').onclick=()=>dialog.close();dialog.oncancel=e=>{if(ended)e.preventDefault()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&live)tap()});
document.addEventListener('keydown',e=>{
 if(dialog.open||ended||e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.code;
 if(k.startsWith('Arrow')&&document.activeElement===document.body){e.preventDefault();buttons[focusIndex].focus();return}
 if(k.startsWith('Arrow')){
  e.preventDefault();
  const dir=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(k);
  let i=focusIndex;
  for(let a=0;a<board.n;a++){
   let j=D.next(i,dir,board.n);
   if(j<0){while(D.next(i,(dir+2)%4,board.n)>=0)i=D.next(i,(dir+2)%4,board.n)}
   else i=j;
   if(buttons[i].matches('button')){buttons[i].focus();break}
  }
 }else if(k==='KeyR')start();
 else if(k==='KeyV'&&!e.repeat)tap();
 else if(e.key==='-'||['Minus','NumpadSubtract'].includes(k))adjust(-1);
 else if(e.key==='+'||e.key==='='||['Equal','NumpadAdd'].includes(k))adjust(1);
 else if((k==='Space'||k==='Enter')&&!document.activeElement.matches('button')){
  e.preventDefault();buttons[focusIndex].focus();operate(focusIndex);
 }
});
toggleSound();start(Math.min(10,done()+1),0);
function certificate(){
 const cleared=done(),earned=stars(),bestRun=record;
 if(!cleared&&!record){
  modal('급수 복구 인증서','<img src="boss.png" alt=""><p>한 단지만 복구하면<br>내 기록이 담긴 인증서를 받을 수 있어요.</p>',ended);
  action('돌아가기',ended?menu:()=>dialog.close(),true);return;
 }
 modal('급수 복구 인증서','<canvas width="1080" height="1350" aria-label="우리 아파트 급수 복구 인증서"></canvas>',ended);
 const canvas=$('inside').firstChild,ctx=canvas.getContext('2d');
 const render=()=>{
  const navy='#102541',blue='#1175aa';
  function rect(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
  function label(str,y,size,color=navy,x=540){
   ctx.fillStyle=color;ctx.font=size+'px Bit,sans-serif';ctx.textAlign='center';ctx.fillText(str,x,y);
  }
  ctx.imageSmoothingEnabled=false;
  rect(0,0,1080,1350,navy);rect(18,18,1044,1314,'#2a5e89');rect(38,38,1004,1274,navy);rect(48,48,984,1254,'#fff5d6');
  for(let i=0;i<4;i++)rect(65+i%2*920,66+Math.floor(i/2)*1178,30,30,'#e1912a');
  label('우리 아파트 단수 대작전',174,43,blue);
  label('급수 복구 인증서',302,89);
  rect(136,353,808,8,navy);rect(136,367,808,4,navy);
  ctx.drawImage(document.querySelector('h1 img'),396,420,288,264);
  label(cleared===10?'전 동 급수 대장':earned>=12||bestRun>=5?'베테랑 배관 기사':'우리 동 물지킴이',782,62,blue);
  rect(114,840,852,226,navy);rect(122,848,836,210,'#ffdf7d');
  ['단계 복구','모은 별','무한 최고'].forEach((t,i)=>{
   const x=266+274*i;
   if(i)rect(x-138,887,4,128,'#cca449');
   label(t,923,36,navy,x);label([cleared+' / 10',earned+' / 30',bestRun+'단지'][i],1004,46,navy,x);
  });
  label('끊긴 물길을 이은 공로를 인정합니다.',1160,35);
  const today=new Date();
  label([today.getFullYear(),today.getMonth()+1,today.getDate()].join('. ')+'　아파트 관리실',1242,30,blue);
 };
 render();document.fonts.ready.then(render);
 action('PNG 저장',()=>{
  const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='우리-아파트-급수-복구-인증서.png';a.click();
 },true);
 action('단계 선택',menu);
}
