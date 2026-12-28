'use strict';
const ink='#112e4c',cream='#fff8e6',yellow='#ffd346';
const cfg={name:'항구 크레인',dark:ink,light:cream,key:'port-tower-v1',cert:'항구 적재 인증서',unit:'층',play:'▶　적재 시작',help:'작업대를 누르거나 스페이스로 내려놓아요.<br>아래 화물과 새 화물의 중심을 맞추세요.<br>위쪽 더미의 무게중심이 받침을 벗어나면 무너져요.'};
const palettes=[['#fa6a36','#a83724','#ffa062'],['#3085d3','#145087','#78c0ee'],['#21bba8','#086f78','#71e5c5'],['#ffbf34','#c2690c','#ffe880'],['#dd4a56','#952641','#ff8f83']];
function cloud(x,y,k){
 c.save();c.translate(x,y);c.scale(k,k);
 const f='#fffdf1';
 dot(-36,0,26,f);dot(0,-14,38,f);dot(34,-3,29,f);box(-85,0,171,23,12,f);
 box(-65,27,95,5,3,'#ffffff77');c.restore()
}
function harbor(w){
 box(0,0,w,780,0,gradient(0,560,'#61c6ee','#b6ebf6','#fff0bd'));
 const sx=w*.8;dot(sx,313,94,'#fff5c555');dot(sx,313,73,'#fff6c2');
 for(let i=0;i<w+180;i+=460){cloud(i+20,193,.87);cloud(i+277,355,.74);cloud(i+358,137,.53)}
 for(let i=0;i<w;i+=37){
  let h=24+Math.sin(i*16)*16+(i%83)*.68;
  box(i,531-h,38,h,0,'#92b9c5');box(i+6,540-h,18,7,0,'#bdd7d6')
 }
 for(let x=0;x<w+280;x+=430){
  c.save();c.translate(x-55,506);
  const steel='#638fa4';
  path([15,0,52,-146,87,-146,120,0],null,steel,11);
  path([52,-146,63,-202,94,-146,214,-146,65,-201,-22,-148],null,steel,3);
  box(-5,-154,227,15,1,steel);box(43,-139,56,22,0,steel);
  path([160,-139,160,-83,172,-83,172,-139],null,steel,3);box(150,-83,32,12,3,steel);
  box(9,-91,106,10,1,steel);
  for(let i=0;i<5;i++)box(122+i*41,-25-(i%2)*21,40,40,2,i%2?'#778ba0':'#d69364');
  c.restore()
 }
 box(0,510,w,270,0,gradient(510,270,'#21b3cc','#11789b','#104472'));
 for(let i=0;i<105;i++){
  let x=(i*97.3)%w,y=521+(i*53)%258;
  box(x,y,14+i%5*13,3+i%3,3,i%3?'#a9f5ed77':'#07477e55')
 }
 for(let i=0;i<3;i++){
  let x=w*.73+30*i,y=251-(i%2)*14;
  path([x-8,y-3,x,y+1,x+7,y-5],null,ink,2.6)
 }
}
function cargo(x,y,w,h,index,big=false){
 let [f,d,l]=palettes[index%5];
 c.save();c.translate(x,y);c.scale(w/180,h/72);
 box(-90,-36,180,72,5,f,ink,4);
 box(-87,-33,174,7,2,l);box(-87,24,174,9,1,d);
 for(let i=-75;i<=75;i+=15){
  box(i-4,-23,8,44,2,d);box(i,-23,6,44,1,l)
 }
 for(const i of [-1,1])for(const j of [-1,1])box(i*82-5,j*29-3,10,6,1,ink);
 box(-69,-11,37,22,2,cream,ink,1.5);
 for(let i=0;i<5;i++)box(-65+i*6,-7,i%2+2,14,0,ink);
 if(big){box(18,-19,40,37,4,ink);txt('↑↑',38,-2,19,cream)}
 c.restore()
}
function ship(x,y,k=1){
 c.save();c.translate(x,y);c.scale(k,k);
 box(-144,-14,52,21,2,cream,ink);box(-138,-48,46,34,3,cream,ink);
 box(-149,-66,64,23,3,cream,ink);box(-152,-72,70,9,3,'#fd6042',ink);
 for(let i=0;i<4;i++)box(-143+14*i,-60,10,11,1,'#207c96');
 path([-119,-73,-119,-109],null,ink,4);path([-117,-108,-85,-97,-117,-90],'#ff6445',ink,2);
 dot(-116,-27,7,'#428696',ink);
 path([-186,0,185,0,150,45,112,62,-128,62,-175,37],ink,ink,5);
 path([-174,27,160,27,145,44,116,56,-124,56,-169,35],'#ed5743');
 box(-189,-5,378,9,3,'#ffe4a4',ink);
 for(const i of [-148,-123,-98,96,121,146])dot(i,15,5,cream);
 for(const i of [-66,66]){dot(i,24,17,'#061c31',cream,3);dot(i,24,8,'#49738a')}
 path([-185,49,-134,60,-89,53,-35,63,10,55,80,61,139,52,186,56],null,'#ccfffb',6);
 c.restore()
}
function rig(x,y,k){
 c.save();c.translate(x,y);c.scale(k,k);
 for(const dir of [-1,1]){
  path([dir*13,-520,dir*13,-51,dir*80,-4],null,ink,5);
  path([dir*7,-520,dir*7,-51],null,'#728599',2)
 }
 box(-25,-83,50,39,8,yellow,ink,4);dot(0,-63,12,ink);dot(0,-63,5,'#a5c8d4');
 box(-91,-12,182,15,3,yellow,ink,3);
 for(let i=-87;i<81;i+=20)path([i,-10,i+10,-10,i+17,1,i+7,1],ink);
 c.restore()
}
function cover(w,poster=false){
 harbor(w);
 const wide=w>897,x=wide?w*.29:w/2,y=wide?285:161;
 const k=wide?Math.min(w/1230,1.28):Math.min(.97,w/435);
 let boatX=wide?w*.73:w/2;
 ship(boatX,wide?575:523,wide?k*1.19:k);
 if(wide){
  cargo(boatX,575-43*k,200*k,77*k,1,true);cargo(boatX+14*k,575-121*k,200*k,77*k,2,true);
 }
 const cy=wide?575-276*k:389;
 rig(boatX+12*k,cy-47*k,1.35*k);cargo(boatX+12*k,cy,240*k,95*k,0,true);
 c.save();c.translate(x,y);c.scale(k,k);
 box(-114,-89,228,36,18,ink);txt('★   컨테이너 균형 쌓기   ★',0,-71,17,yellow);
 for(const [dy,col,sw] of [[7,ink,18],[0,cream,16],[0,ink,4]])txt('항구 크레인',0,dy+9,77,col,col,sw);
 txt(poster?'10개 항로   /   무한 적재':'흔들리는 화물을 배 위에 쌓아요',0,96,21,ink,cream,6);c.restore();
}
function init(lv,inf){
 game={lv,inf,stack:[],need:lv+2,perfect:0,t:0,phase:'swing',x:0,msg:'화면을 누르거나 스페이스로 내려놓기',feedback:0,step:0};
 $('drop').disabled=false;$('route').textContent=inf?'무한 적재':lv+'항로';hud();
}
function hud(){
 const g=game;$('counter').textContent=g.stack.length+(g.inf?'':' / '+g.need)+'층';
 $('hint').textContent=g.msg;$('drop').disabled=g.phase!=='swing';
}
function difficulty(){return game.inf?Math.min(14,1+game.stack.length*.65):game.lv}
function width(){return 161-difficulty()*3}
function topY(){return 581-Math.min(game.stack.length,7)*46}
function swing(){
 let d=difficulty(),t=game.t;
 return 116*Math.sin(t*(.98+d*.093))+(d>=4?13*Math.sin(2.75*t):0)
}
function drop(){
 let g=game;if(mode!=='playing'||g.phase!=='swing')return;
 g.phase='fall';g.y=196;g.speed=120;g.wind=difficulty()>5?Math.cos(g.t*2)*6:0;g.from=g.x;
 sound(175,65,.23,'triangle');hud()
}
function unstable(stack){
 let sum=0;
 for(let i=stack.length-1;i>=0;i--){
  sum+=stack[i].x;
  const base=i?stack[i-1]:{x:0,w:172};
  const mid=sum/(stack.length-i);
  const left=Math.max(stack[i].x-stack[i].w/2,base.x-base.w/2);
  const right=Math.min(stack[i].x+stack[i].w/2,base.x+base.w/2);
  if(mid<left+3||mid>right-3)return {i,dir:mid<(left+right)/2?-1:1}
 }
}
function land(){
 const g=game,prev=g.stack.at(-1)?.x||0;
 const diff=Math.abs(g.x-prev),item={x:g.x,w:width()};
 const fail=unstable([...g.stack,item]);
 if(fail){
  g.phase='crash';g.crash=fail;g.step=0;g.stack.push(item);g.msg='무게중심이 받침을 벗어났어요';sound(135,32,.55,'sawtooth');$('hint').textContent=g.msg;return
 }
 g.stack.push(item);const nice=diff<=17;
 if(nice)g.perfect++;
 sound(nice?820:230,nice?1320:65,.17,nice?'sine':'triangle');
 g.phase='landed';g.step=0;g.msg=nice?'정중앙!  ★':'안착!  중심에서 '+Math.round(100*diff/item.w)+'% 벗어났어요';hud();high(g.stack.length)
}
function end(win){
 let g=game,n=g.stack.length-(win?0:1),ratio=g.perfect/g.need;
 finish(win?(ratio>=.7?3:ratio>=.4?2:1):0,n,n+'층 적재 · 정중앙 '+g.perfect+'회',win?'목표 높이만큼 쌓았어요!':'화물의 중심을 아래 칸 안에 맞춰요.')
}
function update(dt){
 const g=game;g.step+=dt;
 if(g.phase==='swing'){g.t+=dt;g.x=swing()}
 else if(g.phase==='fall'){
  g.speed+=2200*dt;g.y+=g.speed*dt;
  g.x=g.from+g.wind*Math.min(1,(g.y-196)/Math.max(1,topY()-23-196));
  if(g.y>=topY()-23)land()
 }else if(g.phase==='crash'){if(g.step>.7)return end(false)}
 else if(g.step>.48){
  if(!g.inf&&g.stack.length>=g.need)return end(true);
  g.phase='swing';g.t+=.52;g.x=swing();g.msg='아래 화물과 중심을 맞추세요';hud()
 }
 draw()
}
function draw(){
 if(mode==='home'||mode==='map'){cover(W);return}
 if(!game)return;
 const g=game,k=Math.min(1,W/416),n=g.stack.length;
 harbor(W);c.save();c.translate(W/2,0);c.scale(k,1);
 const ty=topY(),deck=581,spacing=Math.min(46,322/Math.max(1,n));
 ship(0,deck);

 c.save();c.beginPath();c.rect(-W/k,0,W/k*2,720);c.clip();
 for(let i=0;i<n;i++){
  const b=g.stack[i];c.save();c.translate(b.x,deck-(i+.5)*spacing);
  if(g.phase==='crash'&&i>=g.crash.i){c.translate(g.crash.dir*g.step*210,g.step*g.step*730);c.rotate(g.crash.dir*g.step*1.9)}
  cargo(0,0,b.w,spacing,i);c.restore()
 }
 c.restore();
 if(g.phase==='swing'||g.phase==='fall'){
  const y=g.phase==='fall'?g.y:196;
  if(g.phase==='swing'){
   c.setLineDash([6,8]);path([g.x,220,g.x,ty],null,ink,2);c.setLineDash([]);
   let target=g.stack.at(-1)?.x||0;
   box(target-17,ty-5,34,8,4,'#fff8ce',ink,2);rig(g.x,173,width()/180)
  }
  cargo(g.x,y,width(),46,n)
 }else if(g.phase==='landed'){
  txt(g.msg,0,ty-26,20,ink,cream,6)
 }
 c.restore();
 box(0,0,W,17,0,yellow,ink,3);for(let x=-10;x<W;x+=35)path([x,0,x+16,0,x+4,16,x-12,16],ink)
}
function keys(e){if(e.code==='Space'||e.key==='ArrowDown'){if(e.code==='Space'&&document.activeElement.matches('nav button:focus-visible'))return;e.preventDefault();drop()}}
$('drop').onclick=drop;scene.onpointerdown=e=>{if(e.isPrimary&&e.button===0)drop()};boot();
