'use strict';
const $=s=>document.querySelector(s), el=id=>document.getElementById(id);
const icons={
 play:['..XX........','..XgXX......','..XgggXX....','..XgggggXX..','..XgggggggX.','..XgggggggX.','..XgggggXX..','..XgggXX....','..XgXX......','..XX........'],
 infinity:['............','............','.XXXX..XXXX.','XX..XXXX..XX','X....XX....X','X...XXXX...X','XX.XX..XX.XX','.XXX....XXX.'],
 help:['...XXXXXX...','..XXXXXXXX..','..XX....XX..','.......XXX..','......XXX...','.....XXX....','.....XX.....','............','.....XX.....','.....XX.....'],
 sound:['......X.....','.....XX..X..','....XXX...X.','.XXXXXX.X..X','.XXXXXX..X.X','.XXXXXX..X.X','.XXXXXX.X..X','....XXX...X.','.....XX..X..','......X.....'],
 mute:['......X.....','.....XX.....','....XXX.....','.XXXXXX.X..X','.XXXXXX..XX.','.XXXXXX..XX.','.XXXXXX.X..X','....XXX.....','.....XX.....','......X.....'],
 cup:['..XXXXXXXX..','XXXYYYYYYXXX','XYXYWYYYYXYX','XYXYWYYYYXYX','.XXYYYYYoXX.','...XYYYoX...','....XooX....','.....XX.....','....XYYX....','...XXXXXX...','...XooooX...','...XXXXXX...'],
 map:['.WWWW..WWWW.','.WWWW..WWWW.','.WWWW..WWWW.','.WWWW..WWWW.','............','............','.WWWW..WWWW.','.WWWW..WWWW.','.WWWW..WWWW.','.WWWW..WWWW.'],
 dash:['..XX..XX....','...XX..XX...','....XX..XX..','.....XX..XX.','......XX..XX','......XX..XX','.....XX..XX.','....XX..XX..','...XX..XX...','..XX..XX....'],
 left:['.....XX.....','....XXX.....','...XXXX.....','..XXXXXXXXX.','.XXXXXXXXXX.','.XXXXXXXXXX.','..XXXXXXXXX.','...XXXX.....','....XXX.....','.....XX.....'],
 pause:['..XXX..XXX..','..XXX..XXX..','..XXX..XXX..','..XXX..XXX..','..XXX..XXX..','..XXX..XXX..','..XXX..XXX..','..XXX..XXX..','..XXX..XXX..','..XXX..XXX..'],
 close:['.XX......XX.','.XXX....XXX.','..XXX..XXX..','...XXXXXX...','....XXXX....','....XXXX....','...XXXXXX...','..XXX..XXX..','.XXX....XXX.','.XX......XX.']
};
function canvas(w,h){const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv}
function icon(i,id){
  const v=canvas(12,12),rows=icons[id==='right'?'left':id];
  Art.stamp(v.getContext('2d'),0,(12-rows.length)/2,1,rows,{o:'#f38c18',g:'#27774b'},id==='right');i.replaceChildren(v);
}
document.querySelectorAll('i').forEach(i=>icon(i,i.dataset.icon));
const key='sprout.dodge.v1';
let data={stage:0,best:0,avoided:0,muted:false},volatile=false;
try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved){
    for(const k of ['best','stage','avoided'])if(Number.isFinite(saved[k])&&saved[k]>=0)data[k]=saved[k];
    data.stage=Math.min(10,Math.floor(data.stage));data.muted=!!saved.muted;
  }
}catch{volatile=true}
function save(){
  try{localStorage.setItem(key,JSON.stringify(data))}catch{volatile=true}
  if(volatile)toast('이 브라우저에서는 지금 연 판만 기록돼요.');
}
let audio;
function unlock(){
  if(data.muted)return;
  try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function beep(hz,to,len=.1,vol=.05,delay=0,type='square'){
  if(!audio||data.muted)return;
  const at=audio.currentTime+delay,osc=audio.createOscillator(),g=audio.createGain();
  osc.type=type;osc.frequency.setValueAtTime(hz,at);osc.frequency.exponentialRampToValueAtTime(to,at+len);
  g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.0001,at+len);
  osc.connect(g).connect(audio.destination);osc.start(at);osc.stop(at+len);
}
function soundState(){
  icon($('#sound i'),data.muted?'mute':'sound');
  el('sound').setAttribute('aria-label',data.muted?'효과음 켜기':'효과음 끄기');
}
soundState();
el('sound').onclick=()=>{
  data.muted=!data.muted;
  if(data.muted&&audio)audio.suspend().catch(()=>{});
  else {unlock();beep(410,830)}
  save();soundState();
};
const world=el('world'),c=world.getContext('2d'),bg=canvas(1,1),bgc=bg.getContext('2d');
const title=el('title');Art.logo(title.getContext('2d'));
const calm=matchMedia('(prefers-reduced-motion:reduce)');
let w,h,floor,unit,lane,ox,run=null,mode='home',intro=0,fx=[],last=0,clock=0;
let keys=new Set(),touches=new Map(),drag=null,stepTo=null;
const pad=n=>String(n).padStart(2,'0');
const fmt=n=>(Math.floor(n*10)/10).toFixed(1)+'초';
const label=n=>n?'스테이지 '+pad(n):'무한 생존';
function layout(){
  const W=world.clientWidth,H=world.clientHeight,play=!!run;
  const pitch=play?Math.max(1,Math.floor(Math.min(W/365,H/355))):Math.max(1,Math.round(Math.min(W/192,H/295)));
  w=world.width=bg.width=Math.round(W/pitch);h=world.height=bg.height=Math.round(H/pitch);
  floor=Math.floor((play?H-Math.max(67,H*.155):H*.894)/pitch);
  lane=Math.min(w-4,Math.floor(h*1.10));ox=(w-lane)/2;unit=lane/360;
  bgc.imageSmoothingEnabled=c.imageSmoothingEnabled=false;
  const scale=play?Math.max(1,Math.round(h/310)):1;
  bgc.save();bgc.scale(scale,scale);
  Art.landscape(bgc,Math.ceil(w/scale),Math.ceil(h/scale),Math.round(floor/scale),play);
  bgc.restore();
  if(play&&ox>5){
    for(const x of [0,ox+lane]){
      Art.box(bgc,x,0,ox,h,'#14243f59');
      Art.box(bgc,x===0?ox-3:x,0,3,floor,'#fff7dba0');
    }
  }
  paint();
}
function sticker(ctx,x,y,k,type,dir=1){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(dir*k,k);
  for(const [a,b,l] of [[-9,-18,9],[-3,-25,10],[4,-23,12],[10,-15,7]]){
    Art.box(ctx,a,b,1,l,'#ffffffb0');Art.box(ctx,a,b-3,1,1,'#ffffffc0')
  }
  ctx.drawImage(sprite(type),-16,-16);
  ctx.restore();
}
function menuFrame(t){
  const wide=w>h*1.13,side=w>h*1.2&&world.clientHeight<=510;
  const s=Math.min(h/295,w/188);
  const scale=side?Math.min(s,1):s;
  const k=5*Math.sin(t*1.9);
  if(!side){
    const offset=wide?Math.min(w*.33,h*.52):w*.398;
    sticker(c,w/2-offset,h*(wide?.32:.435)+k,(wide?1.6:1.23)*scale,'plain');
    sticker(c,w/2+offset,h*(wide?.40:.614)-k,(wide?1.5:1.09)*scale,'plain',-1);
    if(wide){
      sticker(c,w*.088,h*.53-k,scale,'plain',-1);
      sticker(c,w*.9,h*.22+k,scale,'plain');
    }
    for(const [x,y] of [[-.3,.15],[.32,.28],[.23,.49],[-.26,.54],[-.31,.23],[.29,.56]]){
      const X=w/2+x*(wide?h:w*1.37);
      Art.star(c,X,y*h,Math.max(1,Math.round(scale*(1.4+.4*Math.cos(t*3+x*10)))),y<.3?'#fff976':'#fffced')
    }
  }
  const room=(floor-(el('levels').getBoundingClientRect().bottom+10)*h/world.clientHeight)/27;
  const u=Math.min((h*(side?.19:.128))/26,w/95,side?99:Math.max(.5,room));
  const x=w/2+Math.sin(t*1.8)*5,y=floor-1;
  Art.oval(c,x,y,Math.round(13*u),2,'#398352');
  c.save();c.translate(Math.round(x),y);c.scale(u,u);
  for(let i=0;i<3;i++)Art.box(c,-15-i*4,-2-i*2,4,2,Art.white);
  c.drawImage(sprite('duck'+(Math.floor(t*8)%2+1)),-16,-29+Math.round(Math.sin(t*11)));
  for(const [a,b] of [[12,-25],[16,-22],[17,-18]]){
    Art.box(c,a,b,3,1,Art.ink);Art.box(c,a+1,b-1,2,1,Art.ink);
  }
  c.restore();
}
const sprites=new Map();
function sprite(id){
  if(!sprites.has(id)){
    const cv=canvas(32,32),g=cv.getContext('2d');
    if(id.startsWith('duck'))Art.duck(g,16,29,1,1,Number(id[4])||0,id==='duckhit');
    else if(id==='umbrella'||id==='roll')Art[id](g,16,16,1);
    else Art.poop(g,16,16,1,id);
    sprites.set(id,cv);
  }
  return sprites.get(id);
}
function draw(id,x,y,k,dir=1,angle=0){
  c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);c.scale(dir,1);
  const r=Math.round(k*16);c.drawImage(sprite(id),-r,-r,r*2,r*2);c.restore()
}
const X=x=>ox+x*unit;
function gameFrame(){
  const top=world.clientHeight<480?55:Math.max(59,world.clientHeight*.11);
  const start=top*h/world.clientHeight;
  for(const a of run.items){
    const x=X(a.x),k=unit*a.r/(a.power?8:a.kind==='mega'?10:8.5);
    const nearScale=Math.min(unit*1.15,(floor-start)/390*1.3);
    const y=floor+Math.max(-68,a.y)*nearScale+Math.min(0,a.y+68)*(floor-start-68*nearScale)/332;
    if(a.warning>0){
      Art.box(c,x-unit*31,start,unit*62,floor-start,'#ff3c4444');
      Art.box(c,x-12*unit,start+6*unit,24*unit,28*unit,'#d21d31');
      Art.box(c,x-2*unit,start+9*unit,5*unit,13*unit,'white');
      Art.box(c,x-2*unit,start+25*unit,5*unit,5*unit,'white');continue;
    }
    if(a.power){
      Art.oval(c,x,y,Math.ceil(16*k),Math.ceil(16*k),'#57fff0b0');
      Art.star(c,x+12*k,y-12*k,k,Art.white);Art.star(c,x-14*k,y+6*k,k,Art.white);
    }else{
      if(a.kind==='mega')Art.oval(c,x,floor,Math.round(a.r*unit),3,'#ba363b99');
      for(let i=-1;i<=1;i++)Art.box(c,x+i*5*k,y-k*(i===0?19:15),k,k*(i===0?7:5),'#fffeeeaa')
    }
    draw(a.kind,x,y,k,a.vx<0?-1:1)
  }
  const p=X(run.x),q=unit*1.22;
  Art.oval(c,p,floor,Math.max(3,Math.round(12*q)),Math.max(1,Math.round(2*q)),'#265246aa');
  if(run.shield>0){
    c.fillStyle='#64fff066';c.strokeStyle='#008c95';c.lineWidth=Math.max(1,q);
    c.beginPath();c.arc(p,floor-17*q,22*q,0,7);c.fill();c.stroke();
    draw('umbrella',p,floor-33*q,q*2);
  }
  const frame=run.walk?1+Math.floor(run.walk*9)%2:0;
  draw(run.cause?'duckhit':'duck'+frame,p,floor-13*q,q,run.dir,run.roll?run.dir*6.283*(1-run.roll/.29):0);
  for(const v of fx)Art.box(c,X(v.x),floor+v.y*q,v.size*q,v.size*q,v.color);
}
function paint(){
  c.drawImage(bg,0,0);
  if(!run)menuFrame(calm.matches?0:clock);
  else gameFrame()
}
function emit(kind,x){
  if(kind==='warn'){beep(330,210,.28);beep(330,210,.28,.055,.3);return}
  if(kind==='splat')beep(115,49,.11,.038,0,'sine');
  if(kind==='bounce')beep(185,510,.15,.059,0,'triangle');
  if(kind==='dash')beep(370,1150,.14,.06,0,'triangle');
  if(kind==='pickup'||kind==='block'){beep(760,920,.08);beep(1090,1300,.1,.04,.08)}
  if(kind==='clear')[523,659,784,1046].forEach((f,i)=>beep(f,f,.16,.05,i*.10));
  if(kind==='hit'){beep(275,45,.38,.12,0,'triangle');beep(108,37,.36,.08,.09)}
  if(calm.matches)return;
  for(let i=0;i<(kind==='clear'?70:8);i++){
    const confetti=['#ff4d36','#ffd929','#17ffd8','#fff'];
    const color=kind==='clear'?confetti[i%4]:kind==='dash'?'white':kind==='block'||kind==='pickup'?'#24f4fa':'#9c4926';
    fx.push({x,y:-3,vx:(Math.random()-.5)*(kind==='clear'?370:115),vy:-Math.random()*(kind==='clear'?580:130),size:1+Math.random()*3,color,age:0});
  }
}
function updateFx(dt){
  for(const a of fx){a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=dt*460;a.age+=dt}
  fx=fx.filter(a=>a.y<4&&a.age<2);
}
function hud(){
  el('time').textContent=run.level?Math.ceil((run.duration-run.t)*10)/10+'초':fmt(run.t);
  el('bar').hidden=!run.level;
  $('#bar div').style.transform='scaleX('+(1-run.t/run.duration)+')';
  el('count').textContent=run.avoided+'개 회피';
  el('buff').hidden=!run.shield;
  if(run.shield)el('buff').textContent='보호막 '+fmt(run.shield);
  el('dash').classList.toggle('wait',run.cool>0||intro>0);
  $('#dash span').textContent=run.cool?(Math.ceil(run.cool*10)/10).toFixed(1)+'초':'구르기';
}
function loop(now){
  if(now<=last)return;
  const dt=Math.min((now-last)/1000,.25);last=now;
  if(mode==='play'){
    if(intro>0){
      intro-=dt;el('notice').hidden=intro<=0;
    }else{
      const dir=direction();
      if(dir||run.roll>0)stepTo=null;
      let left=dt;
      while(left>0&&!run.finished){
        const step=Math.min(1/120,left);run.step(step,dir,drag?.target??stepTo);left-=step
      }
    }
    updateFx(dt);paint();hud();
    if(run.finished)finish()
  }else if(mode==='home'&&!calm.matches&&now-clock*1000>=40){
    clock=now/1000;paint()
  }else if(mode==='ending'){updateFx(dt);paint()}
}
function animate(){
  loop(performance.now());
  requestAnimationFrame(animate)
}
// Some embedded views throttle animation frames even while visible.
setInterval(()=>{
  if(!document.hidden&&(mode==='play'||mode==='ending')&&performance.now()-last>48)loop(performance.now());
},25);
let toastTimer;
function toast(msg){
  el('toast').textContent=msg;el('toast').hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el('toast').hidden=true,2300)
}
function view(playing){
  for(const id of ['home','records','help'])el(id).hidden=playing;
  for(const id of ['hud','pad','pause','keys'])el(id).hidden=!playing;
  el('top').classList.toggle('play',playing);
}
function dismiss(){
  el('shade').hidden=true;
  for(const id of ['top','home','pad'])el(id).inert=false;
}
function dialog(title,html,buttons,close=home){
  clearInputs();
  for(const id of ['top','home','pad'])el(id).inert=true;
  el('shade').hidden=false;el('heading').textContent=title;
  el('body').innerHTML=html;el('actions').replaceChildren();
  el('close').onclick=close;
  buttons.forEach(([msg,act],i)=>{
    const b=document.createElement('button');
    if(!i)b.className='gold';
    b.textContent=msg;b.onclick=act;el('actions').append(b);
  });
  el('dialog').scrollTop=0;
  ($('#actions button')||el('close')).focus({preventScroll:true})
}
function home(){
  run=null;mode='home';fx=[];el('notice').hidden=true;
  $('#start span').textContent=label(Math.min(10,data.stage+1));
  dismiss();view(false);layout();
}
function begin(level){
  if(level<0||level>Math.min(10,data.stage+1))return;
  unlock();beep(380,800,.17);clearInputs();dismiss();document.activeElement.blur();
  run=new Run(level,emit);intro=1.05;fx=[];mode='play';
  el('notice').hidden=false;
  el('notice').textContent=level?Run.names[level-1]+' · '+run.duration+'초':'무한 생존 · 끝까지 버텨라!';
  el('stage').textContent=level?'STAGE '+pad(level):'무한 생존';
  last=performance.now();view(true);layout();hud()
}
function resume(){
  dismiss();mode='play';intro=.72;
  el('notice').textContent='준비!';el('notice').hidden=false;last=performance.now();
  document.activeElement.blur()
}
function pause(){
  if(mode!=='play')return;
  mode='pause';el('notice').hidden=true;
  dialog('잠깐 멈춤','<p>'+label(run.level)+' · '+fmt(run.t)+' 생존</p>',[['계속하기',resume],['다시 도전',()=>begin(run.level)],['처음으로',home]],resume)
}
const row=(name,value)=>'<div class="row">'+name+'<b>'+value+'</b></div>';
const bestStage=()=>data.stage===10?'10 / 10 완주':data.stage+' / 10';
function rank(){
  if(data.stage===10||data.best>=60)return '무결점 황금 오리';
  if(data.stage>=7||data.best>=35)return '폭풍을 뚫은 오리';
  if(data.stage>=4||data.best>=20)return '구르기 달인';
  if(data.stage>=1||data.best>=10)return '눈치 백 단';
  return '새싹 오리'
}
function records(){
  dialog('내 기록','<div class="rank">'+rank()+'</div>'+row('최고 돌파 스테이지',bestStage())+row('무한 생존 최고',fmt(data.best))+row('누적 회피',data.avoided+'개')+(volatile?'<p>현재 창에서만 저장돼요.</p>':''),[['기록증 PNG 저장',download],['처음으로',home]])
}
function finish(){
  mode='ending';clearInputs();
  const level=run.level,clear=run.cleared,record=!level&&run.t>data.best;
  data.avoided+=run.avoided;
  if(clear)data.stage=Math.max(data.stage,level);
  if(record)data.best=run.t;
  save();
  setTimeout(()=>{
    mode='result';
    const title=clear?(level===10?'전 스테이지 정복!':'스테이지 돌파!'):record?'무한 생존 신기록!':'풍덩! 맞았다';
    const cause={plain:'일반 똥',bounce:'바운스 똥',wind:'바람 똥',mega:'메가 똥'};
    const next=clear&&level<10?level+1:clear?0:level;
    dialog(title,'<div class="rank">'+rank()+'</div>'+row(label(level),fmt(run.t)+' 생존')+row('이번 판 회피',run.avoided+'개')+row(level?'최고 돌파':'무한 생존 최고',level?bestStage():fmt(data.best)),
      [[clear?(next?'다음 스테이지 '+pad(next):'무한 생존 도전'):'다시 도전',()=>begin(next)],['기록증 PNG 저장',download],['처음으로',home]]);
    const picture=sprite(clear?'duck0':run.cause);
    picture.setAttribute('aria-label',clear?'새싹 오리':cause[run.cause]);el('body').prepend(picture)
  },clear?760:480)
}
function levels(){
  const next=Math.min(data.stage+1,10);
  dialog('스테이지 선택','<p>순서대로 버티면 다음 단계가 열려요.</p><div class="tiles"></div><p id="detail"></p>',[[label(next)+' 시작',()=>begin(next)]]);
  const tiles=$('.tiles');
  for(let n=1;n<=10;n++){
    const b=document.createElement('button');
    b.textContent=pad(n);b.disabled=n>next;
    b.setAttribute('aria-label',label(n)+(b.disabled?' 잠김':n<=data.stage?' 돌파':''));
    if(n<=data.stage)b.className='clear';
    tiles.append(b);
    b.onclick=()=>{
      tiles.querySelector('.gold')?.classList.remove('gold');b.classList.add('gold');
      $('#actions button').textContent=label(n)+' 시작';$('#actions button').onclick=()=>begin(n);
      el('detail').textContent=Run.names[n-1]+' · '+Run.seconds[n-1]+'초';
    };
    if(n===next)b.click()
  }
}
function help(){
  dialog('피하는 법','<p>떨어지는 똥에 한 번 맞으면 끝!<br>좌우로 피하고, 막히면 굴러서 통과하세요.<br>구르기는 1.3초마다 쓸 수 있어요.</p><p>키보드 ← → 또는 A·D로 이동, 스페이스로 구르기. 화면에서는 좌우 버튼을 누르거나 손가락으로 끌어 이동하세요.</p>',[['알겠어요',home]]);
  for(const [id,msg] of [['bounce','빨간 똥은 한 번 더 튀어요.'],['wind','바람 똥은 대각선으로 날아와요.'],['mega','빨간 경고가 뜨면 메가 똥이 쏟아져요.'],['umbrella','우산을 먹으면 4초간 무적이에요.'],['roll','휴지를 먹으면 2.5초간 무적이에요.']]){
    const div=document.createElement('div');div.className='row';
    div.append(sprite(id));const span=document.createElement('span');span.textContent=msg;div.append(span);el('body').append(div);
  }
}
el('help').onclick=help;el('levels').onclick=levels;el('records').onclick=records;
el('start').onclick=()=>begin(Math.min(10,data.stage+1));el('infinite').onclick=()=>begin(0);
el('pause').onclick=pause;
function direction(){
  const left=keys.has('ArrowLeft')||keys.has('KeyA')||[...touches.values()].includes(-1);
  const right=keys.has('ArrowRight')||keys.has('KeyD')||[...touches.values()].includes(1);
  return Number(right)-Number(left);
}
function clearInputs(){
  keys.clear();touches.clear();drag=null;stepTo=null;
  document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))
}
function roll(){
  if(mode==='play'&&intro<=0)run.dash(direction()||(drag?Math.sign(drag.target-run.x):0))
}
addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Escape'||e.code==='KeyP'){
    if(!e.repeat){if(mode==='play')pause();else if(!el('shade').hidden)el('close').click()}
    return
  }
  if(mode!=='play')return;
  if(['ArrowLeft','KeyA','ArrowRight','KeyD','Space'].includes(e.code)){
    e.preventDefault();if(e.repeat)return;
    if(e.code==='Space')roll();else keys.add(e.code);
  }
});
addEventListener('keyup',e=>keys.delete(e.code));
for(const [sel,dir] of [['.left',-1],['.right',1]]){
  const b=$(sel);
  b.onpointerdown=e=>{
    if(mode!=='play')return;
    e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('held');
    touches.set(e.pointerId,dir);drag=null;stepTo=null;b.dataset.start=run.x;
  };
  b.onpointerup=e=>{
    if(touches.has(e.pointerId)&&mode==='play'&&Math.abs(run.x-Number(b.dataset.start))<16)
      stepTo=Math.max(12,Math.min(348,Number(b.dataset.start)+dir*16));
    touches.delete(e.pointerId);b.classList.remove('held')
  };
  b.onlostpointercapture=b.onpointercancel=e=>{touches.delete(e.pointerId);b.classList.remove('held')};
}
el('dash').onpointerdown=e=>{e.preventDefault();roll()};
el('dash').onclick=e=>{if(e.detail===0)roll()};
function pointerX(e){
  const rect=world.getBoundingClientRect();
  return Math.max(12,Math.min(348,((e.clientX-rect.left)*w/rect.width-ox)/unit))
}
world.onpointerdown=e=>{
  if(mode!=='play')return;
  world.setPointerCapture(e.pointerId);stepTo=null;drag={id:e.pointerId,target:pointerX(e)}
};
world.onpointermove=e=>{if(drag?.id===e.pointerId)drag.target=pointerX(e)};
world.onpointerup=e=>{if(drag?.id===e.pointerId){stepTo=pointerX(e);drag=null}};
world.onpointercancel=world.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
addEventListener('resize',layout);addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
home();requestAnimationFrame(animate);

// Compose a full-resolution card from the same sprites and saved scores.
function certificate(){
  const cv=canvas(1080,1350),g=cv.getContext('2d');
  g.imageSmoothingEnabled=false;
  g.save();g.scale(5,5);Art.landscape(g,216,270,247);
  Art.poop(g,24,37,1);Art.poop(g,192,37,1);
  Art.duck(g,108,249,2,1,1);g.restore();
  g.drawImage(title,160,26,760,343);
  function labelAt(text,x,y,size,fill=Art.ink,alignment='center'){
    g.font='900 '+size+'px "Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    g.fillStyle=fill;g.textAlign=alignment;g.fillText(text,x,y)
  }
  for(const [x,y,w,h,color] of [[73,400,934,570,Art.ink],[85,412,910,532,'#fffbe6'],[85,412,910,118,Art.yellow],[85,530,910,9,Art.ink]])
    Art.box(g,x,y,w,h,color);
  labelAt('똥 피하기 생존 기록증',540,490,59);
  labelAt(rank(),540,630,65,'#b53724');
  const rows=[['최고 돌파 스테이지',bestStage()],['무한 생존 최고',fmt(data.best)],['누적 회피',data.avoided+'개']];
  rows.forEach(([name,value],i)=>{
    const y=730+83*i;Art.box(g,145,y-60,790,4,'#ecd5a5');
    labelAt(name,150,y,43,Art.ink,'left');labelAt(value,930,y,47,Art.ink,'right');
  });
  Art.star(g,328,1110,12,'#fff27c');Art.star(g,750,1160,12,'#fff27c');
  return cv
}
function download(){
  const url=certificate().toDataURL('image/png');
  const a=document.createElement('a');a.download='똥피하기-생존기록증.png';a.href=url;document.body.append(a);a.click();a.remove();
  const back=mode==='result'?()=>{el('body').replaceChildren(...oldBody);el('heading').textContent=heading;el('actions').replaceChildren(...buttons);el('close').onclick=home;el('dialog').scrollTop=0}:records;
  const oldBody=[...el('body').childNodes],heading=el('heading').textContent,buttons=[...el('actions').children];
  dialog('생존 기록증','<p>저장 창이 안 뜨면 이미지를 길게 눌러 저장하세요.</p>',[['돌아가기',back]],back);
  const img=new Image();img.src=url;img.alt='똥 피하기 생존 기록증';el('body').prepend(img);
}
