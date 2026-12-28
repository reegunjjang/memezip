'use strict';
const ink='#25192b',gold='#ffc663',cream='#fff2d6',red='#cc3540';
const cfg={name:'동네 영화관',dark:ink,light:cream,key:'cine-keeper-v1',cert:'영화관 운영 인증서',unit:'명',play:'▶　첫 상영 준비',help:'요청한 줄에서 일행의 맨 왼쪽 자리를 눌러요.<br>모두 앉으면 상영을 시작하고 끝나면 청소하세요.<br>시간이 다 되거나 세 번 틀리면 영업 종료!'};
function star(x,y,r,col=gold){
 let p=[];for(let i=0;i<10;i++){let a=i*Math.PI/5-Math.PI/2,k=i%2?r*.49:r;p.push(x+k*Math.cos(a),y+k*Math.sin(a))}path(p,col)
}
function curtains(w){
 box(0,0,w,780,0,gradient(0,780,'#160e26','#4b1e37','#170f22'));
 for(let i=0;i<72;i++){
  let x=i*183.82%w,y=i*77.15%650;
  if(i%5===0)star(x,y,7,'#f4bf60');else dot(x,y,2.5,'#feb35c88');
 }
 for(let side of [0,1]){
  c.save();c.translate(side?w:0,0);c.scale(side?-1:1,1);
  const b=Math.min(w*.21,280);
  c.beginPath();c.moveTo(0,0);c.lineTo(b,0);c.quadraticCurveTo(b*.97,236,b*.32,364);c.lineTo(b*.68,780);c.lineTo(0,780);c.closePath();c.clip();
  for(let i=0;i<10;i++){
   let x=i*b/10;
   c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x,200,x*.29,371);c.lineTo(x*.78,780);c.lineTo(0,780);c.lineTo(0,0);
   c.fillStyle=i%2?'#8b1c36':'#c13746';if(!i)continue;
   c.lineWidth=b/9;c.strokeStyle=gradient(0,780,i%2?'#831632':'#cf3947',i%2?'#56132b':'#9a1d35',i%2?'#761732':'#cf3a44');c.stroke()
  }
  box(-5,360,b,27,4,gold,ink);box(0,367,b,5,1,cream);
  c.restore()
 }
 for(let y=600;y<=800;y+=85){
  let k=1+(y-600)/550;
  for(let x=(y%2?0:-56);x<w+100;x+=113*k){
   box(x,y,110*k,146*k,31,'#79162f','#160e23',6);
   box(x+9,y+9,92*k,102*k,24,gradient(y,92,'#d8434b','#821b33'));
   box(x+20,y+10,70*k,6,3,'#fa7664');
   box(x-8,y+63,20,68,9,'#58102c',ink)
  }
 }
}
function kernel(x,y,k=1){
 c.save();c.translate(x,y);c.scale(k,k);
 for(let m=0;m<2;m++){
 let f=m?'#fff1b9':ink,r=m?19:24;
 dot(-12,4,r,f);dot(12,6,r,f);dot(-1,-12,r,f)
 }
 dot(2,4,9,'#f9c85c');dot(-6,8,7,'#f9c85c');c.restore()
}
function mascot(x,y,k){
 c.save();c.translate(x,y);c.scale(k,k);
 // Fizzy drink and straw
 path([122,-47,157,-146,210,-164],null,ink,24);path([122,-47,157,-146,210,-164],null,'#6cdbd9',14);
 path([90,-39,223,-39,201,147,112,147],'#37babc',ink,6);
 path([178,-38,212,-38,192,141,167,141],'#1a8996');
 box(80,-58,150,26,10,cream,ink,6);star(163,46,33,cream);
 // Popcorn
 for(const [a,b,d] of [[-102,-98,1.3],[-64,-133,1.6],[-3,-162,1.4],[50,-142,1.45],[97,-102,1.32],[-20,-92,1.55],[45,-87,1.23],[-66,-72,1.24]])kernel(a,b,d);
 path([-139,-69,139,-69,104,151,-104,151],cream,ink,8);
 for(let i=-2;i<=2;i++){
  let a=i*55,b=i*41;
  path([a-16,-66,a+16,-66,b+11,147,b-11,147],red)
 }
 box(-148,-84,296,30,10,'#ef534a',ink,7);box(-138,-78,270,5,2,'#ffac79');
 box(-111,132,222,22,9,'#ef5646',ink,6);
 // Cinema glasses
 path([-136,-25,136,-25],null,ink,15);
 for(let side of [-1,1]){
  c.save();c.translate(side*59,-10);
  box(-54,-30,108,76,22,ink);
  box(-44,-20,88,55,14,side<0?'#fa564b':'#49cddc');
  path([-27,20,1,-9],null,'#fffcdeba',9);path([-5,22,9,8],null,'#fff9dfad',5);
  c.restore()
 }
 dot(-76,55,13,'#f88d74');dot(76,55,13,'#f88d74');
 c.beginPath();c.moveTo(-31,48);c.lineTo(31,48);c.bezierCurveTo(23,103,-23,103,-31,48);paint(ink,ink,4);
 c.beginPath();c.ellipse(0,76,16,8,0,0,Math.PI*2);paint('#ff7470');
 c.save();c.translate(-133,82);c.rotate(-.39);
 box(-68,-33,125,68,5,gold,ink,6);box(-60,-25,109,52,4,null,'#ad4621',3);
 star(-10,0,20,ink);path([25,-22,25,22],null,ink,3);c.restore();
 dot(-115,107,27,cream,ink,6);dot(119,92,26,cream,ink,6);
 kernel(-171,-125,.74);kernel(100,-223,.78);star(-135,-204,22);star(205,-105,14);star(-213,-17,17);
 c.restore()
}
function marquee(x,y,k,poster){
 c.save();c.translate(x,y);c.scale(k,k);
 box(-238,-100,476,210,32,'#7c2634',ink,7);box(-238,-108,476,206,32,red,gold,5);
 box(-217,-83,434,154,16,cream,ink,4);
 for(let i=-9;i<=9;i++)for(let s of [-1,1])dot(i*23,s*90-6,5,'#fffcb2');
 for(let i=-3;i<=3;i++)for(let s of [-1,1])dot(s*227,i*21-5,5,'#fffcb2');
 box(-95,-136,190,50,25,ink,gold,4);txt('★   오늘 상영   ★',0,-112,19,gold);
 txt('동네 영화관',0,-22,69,'#ed9c65','#ed9c65',4);txt('동네 영화관',0,-27,69,'#922239','#922239',4);
 txt(poster?'10단계 도전  ·  무한 영업':'좌석 배치와 상영관 운영',0,38,22,ink);
 c.restore()
}
function cover(w,poster=false){
 curtains(w);
 const wide=w>897;
 if(wide){
  const k=Math.min(1.27,w/1180);
  mascot(w*.729,392,k*1.13);marquee(w*.30,270,k,poster)
 }else{
  const k=Math.min(.85,w/520);
  mascot(w*.49,487,k*1.05);
  marquee(w/2,199,k,poster)
 }
}
const films=['달빛 탐사대','노을빛 섬'];
function movie(i,progress=0){
 const old=c;c=$('screen').getContext('2d');c.lineCap=c.lineJoin='round';
 box(0,0,960,150,0,i?gradient(0,140,'#ce4a55','#ffb25e','#ffea95'):gradient(0,150,'#17335d','#227ca6'));
 if(i){
  dot(740,80,61,'#fff1ab');box(0,103,960,49,0,'#bd5460');
  path([0,110,173,36,278,110],'#79344b');path([720,126,891,47,960,102,960,150,660,150],'#513046');
  for(let j=0;j<6;j++)box(684+j*7,108+7*j,102-j*16,3,2,'#ffd266')
 }else{
  for(let a=1;a<60;a++)star((a*97)%960,(a*113)%150,2+a%5,cream);
  dot(752,65,49,'#ffed9a');dot(734,52,10,'#eecc77');dot(777,78,15,'#eecc77');
  c.save();c.translate(164+progress*390,86);c.rotate(-.36);
  path([-46,-9,-84,0,-46,9],gold);
  path([-35,-22,18,-22,57,0,18,22,-35,22],cream);
  path([18,-22,57,0,18,22],red);dot(-5,0,12,'#6fcdd5',ink,4);c.restore()
 }
 txt(films[i],480,74,57,cream,ink,9);
 if(progress)box(0,139,960*progress,12,0,gold);
 c=old
}
function draw(){
 if(mode==='home'||mode==='map')cover(W);
 else{curtains(W);box(0,0,W,780,0,'#231125a8');box(W/2-306*780/scene.clientHeight,0,612*780/scene.clientHeight,780,0,'#34172a');if(game)movie(game.active)}
}
const names='ABC',faces=['#ffaf74','#71d4c7','#ffd25e','#ec8b9e','#b1cf79','#cbb1ef'];
function pick(n){return Math.floor(Math.random()*n)}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=pick(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function init(lv,inf){
 game={lv,inf,active:0,hp:3,people:0,clean:0,round:1,cursor:null};
 setup()
}
function setup(){
 const g=game,d=g.inf?Math.min(10,g.round+2):g.lv;
 const count=d>=4?2:1;
 g.d=d;g.active=0;g.halls=[];g.cursor=null;
 for(let i=0;i<count;i++){
  const orders=[],blocked=[];
  for(let row=0;row<3;row++){
   let cap=6;
   if(d>=6&&row===(d+i)%3){
    blocked.push(row*6+(pick(2)?0:5));cap=5
   }
   let teams=d===1?[1+pick(2)]:d<3?[2+pick(2)]:d===3||d===4?[2,1+pick(3)]:d<7?[2,cap-2]:pick(2)?[1,2,cap-3]:[2,cap-2];
   teams.forEach(n=>orders.push({row,n}))
  }
  if(d>1)shuffle(orders);
  // Only the first party in a row can reserve an end. The other seats stay contiguous.
  if(d>=7){
   for(let row=0;row<d-6&&row<3;row++){
    const first=orders.find(a=>a.row===row);
    first.side=blocked.includes(row*6)?1:blocked.includes(row*6+5)?-1:pick(2)?1:-1;
   }
  }
  g.halls.push({orders,blocked,placed:[],state:'seat',timer:0})
 }
 g.limit=(count===1?39:84)-d*3+(d===3?9:0)-(d===10?6:0);
 if(g.inf)g.limit=Math.max(34,g.limit-Math.max(0,g.round-8)*2);
 g.left=g.limit;g.cleared=0;g.feedback='';g.feedbackTime=0;
 $('hall1').hidden=count<2;
 render();clock()
}
function hall(){return game.halls[game.active]}
function free(h,index){return !h.blocked.includes(index)&&!h.placed.some(p=>index>=p.at&&index<p.at+p.n)}
function group(){const h=hall();return h.orders[h.placed.length]}
function spaces(at,n){return at%6+n<=6&&Array.from({length:n},(_,j)=>free(hall(),at+j)).every(Boolean)}
function hint(message,seconds=1.7){
 game.feedback=message;game.feedbackTime=seconds;$('how').textContent=message;
}
function mistake(reason){
 game.hp--;sound(170,55,.18,'triangle');render();hint(reason+'  ♥ −1');
 if(game.hp===0)end(false,'관객 불만이 세 번 쌓였어요.')
}
function seat(at){
 if(mode!=='playing')return;
 const g=game,h=hall(),p=group();if(h.state!=='seat'||!p)return;
 if(!free(h,at)){hint('빈 좌석을 골라 주세요.');return}
 if(Math.floor(at/6)!==p.row)return mistake(names[p.row]+'열 손님이에요.');
 if(p.side&&at%6!==(p.side===1?6-p.n:0))return mistake(p.side===1?'오른쪽 끝을 원해요.':'왼쪽 끝을 원해요.');
 if(!spaces(at,p.n)){hint(p.n+'명이 붙어 앉을 빈자리가 필요해요.');return}
 h.placed.push({...p,at});sound(640,1040,.11);g.cursor=null;
 if(!group())h.state='ready';
 g.feedbackTime=0;render();
 if(group()&&!Array.from({length:6},(_,j)=>spaces(group().row*6+j,group().n)).some(Boolean))hint('자리가 갈렸어요! 한 팀 취소로 다시 배치하세요.',4)
}
function undo(){
 const h=hall();if(!h.placed.length||!['seat','ready'].includes(h.state))return;
 h.placed.pop();h.state='seat';game.feedbackTime=0;game.cursor=null;sound(390,180);render()
}
function change(i){if(mode!=='playing'||!game.halls[i])return;game.active=i;game.cursor=null;game.feedbackTime=0;sound(450,650);render()}
function operate(){
 if(mode!=='playing')return;
 const h=hall(),g=game;
 if(h.state==='ready'){
  h.state='show';h.timer=2.8;g.people+=h.placed.reduce((v,p)=>v+p.n,0);
  high(g.people);sound(280,990,.32,'triangle');
 }else if(h.state==='clean'){
  h.state='done';g.clean++;g.cleared++;sound(950,1250,.15);
  if(g.cleared===g.halls.length){
   if(!g.inf)return end(true,'모든 상영관의 청소까지 마쳤어요.');
   g.round++;setup();hint('다음 회차 입장! 남은 하트는 이어져요.');return
  }
  g.active=g.halls.findIndex(a=>a.state!=='done')
 }else if(g.halls.length===2){return change(1-g.active)}
 g.feedbackTime=0;render()
}
function end(win,reason){
 const g=game;
 finish(win?g.hp:0,g.people,'관객 '+g.people+'명 · 상영관 청소 '+g.clean+'회',reason)
}
function preview(at){
 const p=group();document.querySelectorAll('#seats .preview,#seats .cursor').forEach(el=>el.classList.remove('preview','cursor'));
 if(!p||at==null)return;
 const seats=document.querySelectorAll('#seats button');
 if(p.row===Math.floor(at/6)&&spaces(at,p.n)){for(let j=at;j<at+p.n;j++)seats[j].classList.add('preview')}
 else seats[at].classList.add('cursor')
}
function render(){
 const g=game,h=hall(),p=group();
 $('day').textContent=g.inf?'무한 '+g.round+'회':g.lv+'단계';
 $('hearts').textContent='♥'.repeat(g.hp)+'♡'.repeat(3-g.hp);
 g.halls.forEach((v,i)=>{
  const b=$('hall'+i);b.classList.toggle('ready',v.state==='clean');
  b.setAttribute('aria-pressed',String(g.active===i));
  const state={seat:v.placed.length+' / '+v.orders.length+'팀',ready:'상영 대기',show:'상영 중',clean:'청소 필요',done:'완료'}[v.state];
  b.innerHTML=(i+1)+'관 <small>'+state+'</small>';
 });
 const state=h.state,ready=state==='ready',show=state==='show',clean=state==='clean';
 $('stub').innerHTML='<small>'+(g.active+1)+'관</small><b>'+(p?names[p.row]+'열':ready?'▶':clean?'✦':show?'…':'✓')+'</b>';
 $('order').textContent=p?(p.side?p.n+'명 · '+(p.side===1?'오른쪽':'왼쪽')+' 끝자리':p.n===1?'한 자리 부탁해요':p.n+'명 나란히 앉혀 주세요'):ready?'입장 완료!':show?'상영 중':clean?'퇴장 완료':'청소 완료';
 $('explain').textContent=p?(p.side?'이 줄 '+(p.side===1?7-p.n:1)+'번부터 배치해 주세요.':p.n===1?'요청한 줄의 빈자리를 눌러요.':'일행의 맨 왼쪽 빈자리를 눌러요.'):ready?films[g.active]+' 상영을 시작하세요.':show?g.halls.length>1?'다른 관도 확인해 보세요.':'끝나면 상영관을 청소하세요.':clean?'남은 팝콘을 치워 주세요.':'다른 관을 확인하세요.';
 movie(g.active,show?1-h.timer/2.8:0);
 const seats=$('seats');seats.replaceChildren();
 for(let i=0;i<18;i++){
  if(i%6===0){let l=document.createElement('span');l.className='row'+(p&&i/6===p.row?' wanted':'');l.textContent=names[i/6];seats.append(l)}
  const b=document.createElement('button'),taken=h.placed.findIndex(a=>i>=a.at&&i<a.at+a.n),broken=h.blocked.includes(i);
  b.setAttribute('aria-label',names[Math.floor(i/6)]+'열 '+(i%6+1)+'번'+(broken?' 사용 불가':taken>=0?' 배정 완료':''));
  b.disabled=broken||taken>=0||!p;b.textContent=broken?'×':i%6+1;
  if(taken>=0&&state!=='done'){
   b.className='taken';b.innerHTML=clean?'✦':'<span class="face" style="--face:'+faces[taken%faces.length]+'"><i></i></span>'
  }
  b.onclick=()=>seat(i);b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!b.disabled)preview(i)};b.onpointerleave=()=>preview(g.cursor);
  seats.append(b)
 }
 preview(g.cursor);
 $('ledger').textContent='누적 관객 '+g.people+'명　·　청소 '+g.clean+'회';
 $('back').disabled=(!p&&!ready)||!h.placed.length;
 $('action').disabled=!!p||(show&&g.halls.length===1);
 $('action').textContent=ready?'▶  상영 시작':clean?'✦  상영관 청소':show&&g.halls.length<2?'상영 중':p?'입장 중':'다른 관 보기';
 if(!g.feedbackTime)$('how').textContent=controlText();
}
function controlText(){
 if(innerWidth<=600){
  if(group())return '요청한 줄을 틀리면 하트가 하나 줄어요.';
  return '모든 관의 상영과 청소를 마치면 성공!';
 }
 return game.halls.length>1?'1·2로 관 선택  /  방향키 이동  /  스페이스 결정':'방향키 이동  /  스페이스 결정  /  Z 취소'
}
function clock(){
 $('time').textContent=Math.max(0,Math.ceil(game.left))+'초';
 const bar=$('clock').firstElementChild;bar.style.transform='scaleX('+Math.max(0,game.left/game.limit)+')';bar.style.background=game.left<10?'#ff635e':'#ffcb64'
}
function update(dt){
 const g=game;g.left-=dt;clock();
 if(g.left<=0)return end(false,'영업시간이 끝났어요.');
 if(g.feedbackTime>0){g.feedbackTime=Math.max(0,g.feedbackTime-dt);if(!g.feedbackTime)$('how').textContent=controlText()}
 g.halls.forEach((h,i)=>{
  if(h.state!=='show')return;
  h.timer-=dt;
  if(h.timer<=0){h.state='clean';sound(850,490,.19);render()}
  else if(g.active===i){movie(i,1-h.timer/2.8);$('order').textContent='상영 중 · '+Math.ceil(h.timer)+'초'}
 })
}
function keys(e){
 const k=e.key,g=game;
 if(k==='1'||k==='2')return change(+k-1);
 if(k.toLowerCase()==='z')return undo();
 if(k===' '||k==='Enter'){
  if(k==='Enter'&&document.activeElement.tagName==='BUTTON'&&g.cursor==null)return;
  e.preventDefault();
  if(group()){if(g.cursor==null){g.cursor=0;preview(0)}else seat(g.cursor)}else operate();
 }else if(k.startsWith('Arrow')&&group()){
  e.preventDefault();let pos=g.cursor??0;
  let row=Math.floor(pos/6),col=pos%6;
  if(k==='ArrowRight')col=(col+1)%6;if(k==='ArrowLeft')col=(col+5)%6;
  if(k==='ArrowUp')row=(row+2)%3;if(k==='ArrowDown')row=(row+1)%3;
  g.cursor=row*6+col;preview(g.cursor)
 }
}
$('hall0').onclick=()=>change(0);$('hall1').onclick=()=>change(1);$('action').onclick=operate;$('back').onclick=undo;boot();
