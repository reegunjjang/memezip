'use strict';
const $=id=>document.getElementById(id),board=$('board'),ctx=board.getContext('2d'),sheet=$('sheet');
const ink='#503326',paper='#fff8db',green='#226455',red='#ca402e',gold='#ffcb50';
const fonts='system-ui, "Noto Sans CJK KR", sans-serif';
const garments=['청바지 밑단','바람막이','면바지','체크 치마','여행 가방','작업복','멜빵바지','겨울 점퍼','무대 의상','예복 한 벌'];
const cloth=['#426b8a','#367b72','#a76647','#a44847','#455977'];
const storage='tailor-progress-1';
let save={stars:Array(10).fill(0),best:0,mute:false};
try{
 const old=JSON.parse(localStorage.getItem(storage));
 if(old){
  save.stars=save.stars.map((_,i)=>[1,2,3].includes(old.stars?.[i])?old.stars[i]:0);
  save.best=Number.isSafeInteger(old.best)&&old.best>0?old.best:0;
  save.mute=old.mute===true;
 }
}catch{}
let tabMode=false;
let audio,mode='home',g,run=0,toastId,dialogClose,lastResult;
function store(){
 try{localStorage.setItem(storage,JSON.stringify(save))}catch{toast('이 브라우저에서는 자동 저장이 안 돼요.')}
}
function toast(t){
 clearTimeout(toastId);$('notice').textContent=t;
 toastId=setTimeout(()=>$('notice').textContent='',1050);
}
function sound(f=600,d=.08,to=f*.8,w='sine'){
 if(save.mute)return;
 try{
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime;
  osc.type=w;osc.frequency.value=f;osc.frequency.exponentialRampToValueAtTime(to,t+d);
  amp.gain.setValueAtTime(.001,t);amp.gain.linearRampToValueAtTime(.15,t+.006);
  amp.gain.exponentialRampToValueAtTime(.001,t+d);
  osc.connect(amp).connect(audio.destination);osc.start(t);osc.stop(t+d);
 }catch{}
}
function muteIcon(){
 $('sound').querySelector('use').setAttribute('href',save.mute?'#off':'#audio');
 $('sound').setAttribute('aria-label',save.mute?'효과음 켜기':'효과음 끄기');
}
$('sound').onclick=()=>{save.mute=!save.mute;muteIcon();store();sound()};
function icon(id,cl=''){return '<svg class="'+cl+'" aria-hidden="true"><use href="#'+id+'"/></svg>'}
function total(){return save.stars.reduce((a,b)=>a+b,0)}
function next(){const i=save.stars.indexOf(0);return i<0?10:i+1}
function home(){
 cancelAnimationFrame(run);mode='home';sheet.close();toast('');
 document.body.classList.remove('play');$('home').hidden=false;$('work').hidden=true;
 $('stars').textContent=total()+' / 30';
 $('start').textContent=save.stars[9]?'단계 다시 보기':next()===1?'수선 시작':'이어서 수선 · '+next()+'단계';
 $('best').textContent=save.best?'최고 '+save.best+'벌':'';
}
function popup(type,tag,title,content,buttons,onClose){
 mode=type;dialogClose=onClose;$('tag').textContent=tag;$('heading').textContent=title;
 $('body').innerHTML=content;$('options').replaceChildren();
 buttons.forEach(([name,fn],i)=>{
  const b=document.createElement('button');b.textContent=name;b.onclick=fn;
  if(!i)b.className='primary';$('options').append(b);
 });
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
 ($('options').firstChild||$('close')).focus({preventScroll:true});
}
$('close').onclick=()=>dialogClose();
sheet.oncancel=e=>{e.preventDefault();dialogClose()};
function map(){
 sound();popup('map','수선 수첩','단계 선택','<div class="grid"></div>별 '+total()+' / 30개 · 무한 수선 최고 '+save.best+'벌',[],home);
 save.stars.forEach((s,i)=>{
  const b=document.createElement('button');b.disabled=i+1>next();
  b.innerHTML=(i+1)+'<small>'+(s?'★'.repeat(s):b.disabled?icon('lock'):'시작')+'</small>';
  b.setAttribute('aria-label',(i+1)+'단계 '+garments[i]+(b.disabled?' 잠김':' 별 '+s+'개'));
  if(next()===i+1)b.className='primary';
  b.onclick=()=>start(i+1);document.querySelector('.grid').append(b);
 });
}
$('map').onclick=map;$('start').onclick=()=>save.stars[9]?map():start(next());$('endless').onclick=()=>start(1,true);
function start(lv,endless=false){
 tabMode=false;cancelAnimationFrame(run);sheet.close();toast('');sound(350,.14,900);
 document.body.classList.add('play');$('home').hidden=true;$('work').hidden=false;
 g={lv,endless,count:0,hp:3,elapsed:0};
 order();
}
function order(){
 const lv=g.lv;
 const pool=[1,2,3,4,5,6,7,8,9],pins=[];
 for(let i=0;i<(lv>=7?3:lv>=3?2:1);i++)pins.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
 const n=5+Math.floor(lv/3),path=[];
 let y=2;
 for(let i=0;i<n;i++){
  if(i){
   let step=lv===1?0:Math.floor(Math.random()*3)-1;
   if(i===1&&lv>1&&!step)step=1;
   y=Math.max(0,Math.min(4,y+step));
  }
  path.push({x:68+584*i/(n-1),y:100+y*68});
 }
 const limit=g.endless?Math.max(13,32-g.count*1.5):[40,42,40,36,34,31,30,27,25,23][lv-1];
 Object.assign(g,{limit,elapsed:0,phase:0,pins,placed:0,sel:5,path,sewn:0,zip:lv===1&&!g.endless?0:lv<4?2:lv<8?3:4,
 zipped:0,hit:Math.max(49,116-lv*6-(g.endless?g.count:0)),period:Math.max(1150,2630-lv*108-(g.endless?g.count*23:0)),
 garment:garments[g.endless?g.count%10:lv-1],drag:false,lastDraw:'',lock:0,flash:0,last:performance.now()});
 $('stage').textContent=g.endless?'무한 · '+g.count+'벌':lv+' / 10단계';
 $('garment').textContent=g.garment+' 수선';mode='play';refresh();frame();
}
function refresh(){
 const {phase,pins,placed,sel,zip,zipped,hp}=g;
 $('lives').textContent='♥'.repeat(hp)+'♡'.repeat(3-hp);
 $('lives').setAttribute('aria-label','남은 기회 '+hp+'번');
 $('tabs').innerHTML=['핀 꽂기','재봉하기','지퍼 맞추기'].slice(0,zip?3:2).map((s,i)=>'<span class="'+(phase===i?'current':'')+'">'+(phase>i?'✓ ':i+1+'. ')+s+'</span>').join('');
 let task,tip,key,act;
 if(phase===0){
  task=pins[placed]+'cm에 핀을 꽂아요';tip='줄자의 숫자를 눌러 주세요.  ('+placed+'/'+pins.length+')';
  key='숫자키 1~9 또는 ← → 로 이동 후 스페이스';act=sel+'cm에 핀 꽂기';
 }else if(phase===1){
  task='점선을 따라 꿰매요';tip='노란 점부터 차례로 누르거나 드래그하세요.';
  key='키보드는 노란 점의 화살표 방향을 누르세요.';act='';
 }else{
  task='지퍼 이를 맞춰요  ('+zipped+'/'+zip+')';tip='바늘이 초록 칸에 올 때마다 눌러 주세요.';
  act='지퍼 맞추기';key='작업대 터치 또는 스페이스';
 }
 $('advice').textContent=['작은 눈금이 헷갈리면 아래 −, + 버튼으로 치수를 맞춰요.','손을 떼도 괜찮아요. 다음 노란 점부터 이어서 꿰매요.','타이밍을 놓쳤다면 바늘이 돌아올 때를 노려요.'][phase];
 $('task').textContent=task;$('tip').textContent=tip;$('keys').textContent=key;
 $('prevPin').hidden=$('nextPin').hidden=phase!==0;
 $('prevPin').disabled=sel===1;$('nextPin').disabled=sel===9;
 $('controls').hidden=!act;$('act').textContent=act;
 draw();
}
function pause(){
 if(mode!=='play')return;
 cancelAnimationFrame(run);g.drag=false;
 popup('pause',g.garment,'잠시 쉬는 중','시간이 다 되거나 세 번 틀리면 끝나요.<br>'+(g.endless?'다음 주문에도 남은 하트가 이어져요.':'남은 하트만큼 별을 받아요.'),
 [['계속 수선하기',resume],['처음부터 재도전',retry],['가게로 돌아가기',home]],resume);
}
function retry(){start(g.endless?1:g.lv,g.endless)}
function resume(){tabMode=false;sheet.close();mode='play';g.last=performance.now();frame()}
$('pause').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function result(win){
 cancelAnimationFrame(run);g.drag=false;toast('');
 const {endless,lv,count,hp,garment}=g,stars=win?hp:0;
 if(win)save.stars[lv-1]=Math.max(stars,save.stars[lv-1]);
 if(endless)save.best=Math.max(save.best,count);
 store();sound(win?550:330,.35,win?1250:120,'triangle');
 const title=endless?count+'벌 수선 완료':win?(lv===10?'전 단계 완료!':lv+'단계 완료!'):'다시 도전해요';
 const message=win?garment+' 수선 성공 · '+g.elapsed.toFixed(1)+'초':hp?'시간이 다 됐어요.':'기회를 모두 썼어요.';
 const rating=win?'<div class="rating">'+[1,2,3].map(n=>icon('star',n>stars?'empty':'')).join('')+'</div>':'';
 const text=endless?'최고 기록 '+save.best+'벌':win?(lv===10?'수선 수첩에 별 '+total()+'개를 모았어요.':(lv+1)+'단계 '+garments[lv]+' 수선이 열렸어요.'):'실수 세 번 전에 모든 작업을 마치세요.';
 lastResult={title,message,stars,endless,lv,count,win,total:total(),best:save.best,reached:save.stars.filter(Boolean).length};
 const buttons=[];
 if(win)buttons.push(lv===10?['무한 수선 시작',()=>start(1,true)]:['다음 단계',()=>start(lv+1)]);
 buttons.push(['바로 재도전',retry],['인증서 PNG 저장',certificate],['가게로 돌아가기',home]);
 popup('result',endless?'무한 수선':'수선 수첩 · '+lv+'단계',title,rating+message+'<br>'+text,buttons,home);
}
function miss(){
 g.hp--;g.flash=260;g.lock=320;g.drag=false;sound(210,.18,72,'triangle');refresh();
 if(!g.hp)result(false);
}
function complete(){
 sound(650,.18,1260);
 if(!g.endless){result(true);return}
 g.count++;g.lv=Math.min(10,1+Math.floor(g.count/2));
 if(g.count>save.best){save.best=g.count;store()}
 cancelAnimationFrame(run);order();g.lock=300;toast(g.count+'벌 완성! 새 주문이 왔어요.');
}
function pin(i){
 if(!ready()||g.phase!==0)return;
 g.sel=i;
 if(i!==g.pins[g.placed])return miss();
 sound(1100,.075,420);g.placed++;
 if(g.placed===g.pins.length){g.phase=1;g.drag=false}
 refresh();
}
function arrow(){
 const p=g.path[g.sewn],prev=g.path[g.sewn-1];
 return !prev||prev.y===p.y?'Right':p.y<prev.y?'Up':'Down';
}
function sew(){
 sound(440,.068,93,'triangle');g.sewn++;
 if(g.sewn===g.path.length){
  g.drag=false;
  if(!g.zip)return complete();
  g.phase=2;g.travel=0;g.lock=170;refresh();
 }else draw();
}
function marker(){return 360-277*Math.cos(g.travel*Math.PI*2)}
function zipHit(){
 if(!ready()||g.phase!==2)return;
 if(Math.abs(marker()-360)>g.hit)return miss();
 g.zipped++;sound(360,.12,910,'sawtooth');
 if(g.zipped===g.zip)return complete();
 g.lock=320;refresh();
}
function ready(){return mode==='play'&&g.lock<=0}
function act(){if(!ready())return;if(g.phase===0)pin(g.sel);else if(g.phase===2)zipHit()}
$('act').onclick=act;
 $('prevPin').onclick=()=>{if(ready()){g.sel=Math.max(1,g.sel-1);refresh()}};
 $('nextPin').onclick=()=>{if(ready()){g.sel=Math.min(9,g.sel+1);refresh()}};
 
function point(e){
 const r=board.getBoundingClientRect();
 return {x:(e.clientX-r.left)*720/r.width,y:(e.clientY-r.top)*460/r.height};
}
function trace(e,down){
 const {x,y}=point(e);
 const d=p=>Math.hypot(p.x-x,p.y-y),radius=Math.min(61,275/(g.path.length-1)+10);
 if(d(g.path[g.sewn])<=radius)sew();
 else if(down&&!g.path.slice(0,g.sewn).some(p=>d(p)<=radius))miss();
}
board.onpointerdown=e=>{
 if(!ready()||!e.isPrimary||e.button!==0)return;
 e.preventDefault();
 const {x,y}=point(e);
 if(g.phase===0){
  const i=Math.round((x-48)/62.4);
  if(y>55&&y<400&&i>=1&&i<=9)pin(i);
 }else if(g.phase===1){
  if(e.isTrusted)board.setPointerCapture(e.pointerId);g.drag=true;trace(e,true);
 }else zipHit();
};
board.onpointermove=e=>{if(e.isPrimary&&ready()&&g.phase===1&&g.drag)trace(e,false)};
board.onpointerup=board.onpointercancel=board.onlostpointercapture=()=>{g.drag=false};
document.addEventListener('pointerdown',()=>{tabMode=false},true);
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||sheet.open)return;
 if(mode==='home'&&e.key==='Enter'&&document.activeElement===document.body){$('start').click();return}
 if(mode!=='play')return;
 if(e.key==='Tab'){tabMode=true;return}
 if(e.key==='Escape'){pause();return}
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)&&! /^[1-9]$/.test(e.key))return;
 if(e.key===' '&&document.activeElement.matches('button:focus-visible')&&document.activeElement.id!=='act'&&tabMode)return;
 e.preventDefault();tabMode=false;if(e.repeat||!ready())return;
 if(e.key===' '){act();return}
 if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
 if(!g.phase){
  if(/^[1-9]$/.test(e.key))pin(+e.key);
  else{g.sel=Math.min(9,Math.max(1,g.sel+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)));refresh()}
 }else if(g.phase===1&&e.key.startsWith('Arrow')){
  if(e.key==='Arrow'+arrow())sew();else miss();
 }
});
function rect(x,y,w,h,r,fill,stroke,width=3){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
}
function circle(x,y,r,fill,stroke,width=3){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function line(x,y,X,Y,color,w=3,dash=[]){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.lineWidth=w;ctx.strokeStyle=color;
 ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
}
function label(txt,x,y,size,color=paper){
 ctx.fillStyle=color;ctx.font='bold '+size+'px '+fonts;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(txt,x,y);
}
function pinArt(){
 rect(24,78,672,209,9,'#112a373d');
 rect(24,73,672,206,9,'#ffffff10','#172a3755');
 for(let i=0;i<2;i++)line(38,86+i*178,682,86+i*178,'#ffdda1',3,[11,9]);
 rect(29,296,662,99,12,'#bf7c39',ink,4);
 rect(29,289,662,99,12,'#ffdb7d',ink,4);
 for(let i=0;i<=50;i++){
  const x=48+i*12.48;
  line(x,291,x, i%5?304:322,ink,i%5?2:4);
 }
 for(let i=1;i<10;i++){
  const x=48+i*62.4;
  if(i===g.sel)rect(x-27,324,54,56,11,ink);
  label(i,x,352,36,i===g.sel?paper:ink);
  line(x,139,x,244,'#fff9dc75',3,[5,11]);
  circle(x,194,7,'#ffffff77');
  if(g.pins.slice(0,g.placed).includes(i)){
   line(x,193,x+14,120,ink,8);line(x,193,x+14,120,'#fff5e0',4);
   circle(x+14,120,19,'#f36549',ink,4);circle(x+9,114,5,paper);
  }
 }
 label('cm',656,353,22,ink);
 label('0',52,353,26,ink);
}
function sewArt(){
 const {path,sewn}=g;
 path.forEach(({x,y},i)=>{
  if(!i)return;
  const p=path[i-1];
  line(p.x,p.y,x,y,'#16283459',12);
  line(p.x,p.y,x,y,i<sewn?gold:paper,i<sewn?7:5,[11,11]);
 });
 path.forEach(({x,y},i)=>{
  if(i<sewn){
   circle(x,y,16,green,paper);label('✓',x,y,21);return;
  }
  if(i===sewn){
   circle(x,y,41,'#ffdc6960');
   circle(x,y,33,gold,ink,4);
   label({Up:'↑',Down:'↓',Right:'→'}[arrow()],x,y-3,40,ink);
  }else{
   circle(x,y,22,'#29434b',paper,3);label(i+1,x,y,24);
  }
 });
 label(sewn+' / '+path.length,360,414,24);
}
function zipArt(){
 const y=285-206*g.zipped/g.zip;
 rect(227,34,266,289,28,'#172c356b');
 for(const side of [-1,1]){
  const xx=k=>360+side*(23+Math.max(0,y-k)*.33);
  line(xx(45),45,xx(y),y,ink,53);line(xx(y),y,xx(y),310,ink,53);
  line(xx(45),45,xx(y),y,'#e4af62',42);line(xx(y),y,xx(y),309,'#e4af62',42);
  line(xx(45)+side*11,45,xx(y)+side*11,y,paper,3,[6,8]);
  for(let i=0;i<13;i++){
   const k=48+i*21+(side===1?10:0);
   rect(xx(k)-side*15-16,k,32,12,4,'#ffedb3',ink,2);
  }
 }
 rect(328,y-27,64,53,13,gold,ink,5);
 rect(346,y-9,28,54,9,'#f7b745',ink,4);rect(353,y+17,14,18,5,ink);
 rect(48,350,624,72,23,paper,ink,4);
 rect(360-g.hit,353,2*g.hit,66,7,'#279067');
 label('✓',360,386,37);
 const x=marker();
 rect(x-9,338,18,96,7,'#ff6542',ink,4);
 circle(x,348,14,'#ff8560',ink,4);
}
function draw(){
 ctx.clearRect(0,0,720,460);
 rect(3,3,714,454,24,cloth[(g.lv-1)%cloth.length],ink,6);
 ctx.save();ctx.clip();
 for(let i=-460;i<720;i+=12)line(i,460,i+460,0,'#ffffff0d',4);
 for(let i=10;i<720;i+=30)line(i,0,i,460,'#0f1a2810',5);
 ctx.restore();
 ctx.setLineDash([10,9]);rect(17,17,686,426,17,null,'#ffe4a9bb',3);ctx.setLineDash([]);
 [pinArt,sewArt,zipArt][g.phase]();
 if(g.flash>0){rect(7,7,706,446,22,'#ea422e44','#ff6b52',12);rect(240,193,240,72,24,'#872919');label('실수!  ♥ −1',360,229,32)}
}
function frame(){
 if(mode!=='play')return;
 const now=performance.now(),dt=Math.max(0,now-g.last);g.last=now;// Limit time loss on a stalled frame. Never skip an entire alignment window.
 const step=Math.min(dt,250);
 g.elapsed+=step/1000;
 if(g.phase===2){
  const a=g.travel,b=a+Math.min(step/g.period,.125);
  const center=.25+.5*Math.floor((a+.25)/.5);
  g.travel=(a<center && b>center && Math.abs(Math.cos(2*Math.PI*b)*277)>g.hit && Math.abs(marker()-360)>g.hit)?center:b;
 }
 g.lock=Math.max(0,g.lock-step);g.flash=Math.max(0,g.flash-step);
 const left=g.limit-g.elapsed;
 if(left<=0)return result(false);
 const sec=Math.ceil(left*10)/10;
 $('timer').textContent=sec.toFixed(1)+'초';
 const bar=$('clock').firstElementChild;
 bar.style.transform='scaleX('+left/g.limit+')';bar.style.background=left<5?'#ff7056':'#64d6b6';
 const signature=[g.phase,g.sel,g.placed,g.sewn,g.flash>0].join('/');
 if(g.phase===2||g.lastDraw!==signature)draw();
 g.lastDraw=signature;
 run=requestAnimationFrame(frame);
}
async function certificate(){
 const r=lastResult;
 const out=document.createElement('canvas');out.width=1080;out.height=1350;
 const c=out.getContext('2d');
 const text=(t,y,size,color=ink)=>{c.fillStyle=color;c.textAlign='center';c.font='bold '+size+'px '+fonts;c.fillText(t,540,y,940)};
 c.fillStyle=green;c.fillRect(0,0,1080,1350);
 c.lineWidth=4;c.strokeStyle='#ffe4a2';c.setLineDash([14,13]);c.strokeRect(23,23,1034,1304);
 c.fillStyle=paper;c.fillRect(45,45,990,1260);c.strokeStyle='#b67c48';c.strokeRect(65,65,950,1220);
 text('동 네   수 선 집',151,39,red);
 text('수선 명장 인증서',268,96,green);
 const cat=document.querySelector('#hero img');await cat.decode();
 c.drawImage(cat,250,297,580,501);
 text(r.endless?'무한 수선':r.lv+'단계  ·  '+garments[r.lv-1],837,38);
 text(r.title,942,79,red);
 text(r.win?'★'.repeat(r.stars)+'☆'.repeat(3-r.stars):r.message,1020,r.win?62:38,r.win?'#b26c0a':ink);
 c.beginPath();c.moveTo(125,1073);c.lineTo(955,1073);c.stroke();
 text('총 '+r.reached+'단계 완료   ·   별 '+r.total+'개   ·   무한 최고 '+r.best+'벌',1157,40,green);
 text('바짓단부터 지퍼까지',1238,34);
 const a=document.createElement('a');a.download='동네수선집-'+(r.endless?'무한-'+r.count+'벌':r.lv+'단계')+'.png';
 a.href=out.toDataURL('image/png');document.body.append(a);a.click();a.remove();sound(800);
}
ctx.scale(2,2);ctx.lineCap='round';muteIcon();home();
