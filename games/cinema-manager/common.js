'use strict';
const $=id=>document.getElementById(id),scene=$('scene'),sheet=$('sheet'),font='system-ui,"Noto Sans CJK KR",sans-serif';
let c=scene.getContext('2d'),W,H,scale,mode='home',game,stats,record,audio,closeSheet,notice;
function load(){
 stats={stars:Array(10).fill(0),best:0,mute:false};
 try{
  const s=JSON.parse(localStorage.getItem(cfg.key));
  if(s){
   stats.stars=stats.stars.map((_,i)=>[1,2,3].includes(s.stars?.[i])?s.stars[i]:0);
   stats.mute=s.mute===true;stats.best=Number.isSafeInteger(s.best)?s.best:0;
  }
 }catch{}
}
function save(){try{localStorage.setItem(cfg.key,JSON.stringify(stats))}catch{toast('이 브라우저에서는 기록이 저장되지 않아요.')}}
function toast(msg){clearTimeout(notice);$('toast').textContent=msg;notice=setTimeout(()=>$('toast').textContent='',1250)}
function sound(hz=680,end=440,len=.1,type='sine'){
 if(stats.mute)return;
 try{
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
  const osc=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime;
  osc.type=type;osc.frequency.value=hz;osc.frequency.exponentialRampToValueAtTime(end,t+len);
  a.gain.value=.12;a.gain.exponentialRampToValueAtTime(.0001,t+len);
  osc.connect(a).connect(audio.destination);osc.start();osc.stop(t+len);
 }catch{}
}
function mute(){
 $('wave').setAttribute('d',stats.mute?'M19 10l7 8m0-8l-7 8':'M19 10q4 4 0 8m4-12q7 8 0 16');
 $('sound').setAttribute('aria-label',stats.mute?'효과음 켜기':'효과음 끄기');
}
$('sound').onclick=()=>{stats.mute=!stats.mute;mute();save();sound()};
function box(x,y,w,h,r,f,s,l=3){
 c.beginPath();c.roundRect(x,y,w,h,r);paint(f,s,l);
}
function paint(f,s,l){
 if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke()}
}
function dot(x,y,r,f,s,l=3){c.beginPath();c.arc(x,y,r,0,7);paint(f,s,l)}
function path(points,f,s,l=3){
 c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);if(f)c.closePath();paint(f,s,l)
}
function txt(t,x,y,size,color,stroke,width=3){
 c.font='900 '+size+'px '+font;c.textAlign='center';c.textBaseline='middle';
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.strokeText(t,x,y)}
 c.fillStyle=color;c.fillText(t,x,y)
}
function gradient(y,h,...colors){
 const a=c.createLinearGradient(0,y,0,y+h);colors.forEach((k,i)=>a.addColorStop(i/(colors.length-1),k));return a
}
function graphic(w,h,fn){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const old=c;c=canvas.getContext('2d');c.lineJoin=c.lineCap='round';
 try{fn()}finally{c=old}
 return canvas
}
function download(canvas,name){
 canvas.toBlob(blob=>{
  if(!blob)return toast('PNG 저장에 실패했어요.');
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name+'.png';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 },'image/png')
}
function og(){return graphic(1200,630,()=>{c.scale(630/780,630/780);cover(1200*780/630,true)})}
function certificate(){
 const r=record;
 const canvas=graphic(1080,1350,()=>{
  box(0,0,1080,1350,0,cfg.dark);box(32,32,1016,1286,30,cfg.light);
  c.save();box(60,60,960,504,18,cfg.light);c.clip();c.translate(60,60);c.scale(.8,.8);c.drawImage(og(),0,0);c.restore();
  txt(cfg.cert,540,664,66,cfg.dark);txt(r.title,540,794,69,cfg.dark);
  txt(r.rating?'★'.repeat(r.rating)+'☆'.repeat(3-r.rating):r.inf?'무한 모드':'도전 기록',540,899,60,'#ffbc32',cfg.dark,5);
  txt(r.summary,540,1009,41,cfg.dark);c.setLineDash([13,12]);path([100,1084,980,1084],null,cfg.dark,3);c.setLineDash([]);
  txt('누적 별 '+total()+' / 30     ·     최고 '+stats.best+cfg.unit,540,1175,42,cfg.dark);
  txt(cfg.name,540,1251,32,cfg.dark)
 });
 download(canvas,cfg.cert);sound()
}
function total(){return stats.stars.reduce((a,b)=>a+b,0)}
function next(){let n=stats.stars.indexOf(0);return n===-1?10:n+1}
function overlay(state,label,title,info,actions,close){
 mode=state;closeSheet=close;$('label').textContent=label;$('title').textContent=title;$('info').innerHTML=info;$('buttons').replaceChildren();
 actions.forEach(([name,fn],i)=>{let b=document.createElement('button');b.textContent=name;if(!i)b.className='main';b.onclick=fn;$('buttons').append(b)});
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0;($('buttons').firstChild||$('close')).focus({preventScroll:true});
}
$('close').onclick=()=>closeSheet();sheet.oncancel=e=>{e.preventDefault();closeSheet()};
function map(){
 sound();overlay('map',cfg.name,'단계 선택','<div id="grid"></div>별 '+total()+' / 30개 · 최고 '+stats.best+cfg.unit,[],home);
 stats.stars.forEach((n,i)=>{
  let b=document.createElement('button');b.disabled=i+1>next();b.innerHTML=(i+1)+'<small>'+(n?'★'.repeat(n):b.disabled?'잠김':'시작')+'</small>';
  if(i+1===next())b.className='main';b.onclick=()=>start(i+1);$('grid').append(b)
 })
}
function switchView(active){
 $('intro').hidden=$('levels').hidden=active;$('pause').hidden=$('play').hidden=!active;
 document.body.classList.toggle('playing',active);sheet.close();toast('');
}
function home(){
 mode='home';switchView(false);$('sum').textContent=total()+'/30';
 $('go').textContent=stats.stars[9]?'단계 다시 보기':next()===1?cfg.play:'▶　'+next()+'단계 이어하기';
 $('best').textContent='최고 '+stats.best+cfg.unit;resize()
}
function start(lv,inf=false){
 last=performance.now();mode='playing';switchView(true);sound(380,850,.14);init(lv,inf);resize()
}
function retry(){start(game.lv,game.inf)}
function resume(){sheet.close();mode='playing';last=performance.now();draw()}
function pause(){if(mode!=='playing')return;overlay('paused',cfg.name,'일시정지',cfg.help,[['계속하기',resume],['처음부터 재도전',retry],['첫 화면',home]],resume)}
$('pause').onclick=pause;$('levels').onclick=map;$('go').onclick=()=>stats.stars[9]?map():start(next());$('inf').onclick=()=>start(1,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function high(value){if(value>stats.best){stats.best=value;save()}}
function finish(rating,value,summary,reason){
 const {lv,inf}=game;high(value);toast('');
 if(rating&&!inf){stats.stars[lv-1]=Math.max(stats.stars[lv-1],rating);save()}
 const title=inf?value+cfg.unit+' 달성':rating?(lv===10?'전 단계 완료!':lv+'단계 성공!'):lv+'단계 도전 종료';
 record={title,summary,rating,inf};sound(rating?440:250,rating?1300:80,.3,'triangle');
 const actions=[];
 if(rating)actions.push(lv===10?['무한 모드',()=>start(1,true)]:['다음 단계',()=>start(lv+1)]);
 actions.push(['바로 재도전',retry],['인증서 PNG 저장',certificate],['첫 화면',home]);
 overlay('result',inf?'무한 모드':cfg.name,title,(rating?'<div class="rating">'+'★'.repeat(rating)+'☆'.repeat(3-rating)+'</div>':'')+summary+'<br>'+reason,actions,home)
}
let last=0;
function resize(){
 let w=scene.clientWidth,h=scene.clientHeight,r=Math.min(2,devicePixelRatio||1);
 scene.width=Math.round(w*r);scene.height=Math.round(h*r);H=780;W=w/h*H;scale=h/H*r;c.setTransform(scale,0,0,scale,0,0);c.lineJoin=c.lineCap='round';
 draw()
}
function loop(t){
 if(mode==='playing')update(Math.min(1.1,Math.max(0,(t-last)/1000)));
 last=t;requestAnimationFrame(loop)
}
window.addEventListener('resize',resize);
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||sheet.open||e.repeat)return;
 if(mode==='playing'&&e.key==='Escape'){pause();return}
 if(mode==='home'&&e.key==='Enter'&&document.activeElement===document.body){$('go').click();return}
 if(mode==='playing')keys(e)
});
function boot(){load();mute();home();requestAnimationFrame(loop)}
