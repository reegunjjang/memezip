'use strict';
const $=id=>document.getElementById(id);
const rounds=[
 {name:'신입생 · 투명잔',ratio:3},
 {name:'과대 · 투명잔',ratio:4,speed:1.12},
 {name:'흔들리는 야장',ratio:2,sway:10},
 {name:'깜깜이 종이컵',ratio:3,paper:true},
 {name:'거품 피처',ratio:5,pitcher:true,foam:2.8,speed:1.12},
 {name:'야장 종이컵',ratio:4,paper:true,sway:14,speed:1.15},
 {name:'정전된 포차',ratio:2,blackout:true,speed:1.2},
 {name:'출렁이는 피처',ratio:3,pitcher:true,sway:16,foam:3.2,speed:1.24},
 {name:'정전된 피처',ratio:4,blackout:true,pitcher:true,foam:3.6,speed:1.3},
 {name:'정전 야장 피처',title:'전설의 포차 마스터',ratio:5,blackout:true,pitcher:true,sway:18,foam:4.2,speed:1.42}
];
const key='somaek.stages.v1', limit=85, count=rounds.length;
const fixed=n=>n.toFixed(2), number=n=>String(n+1).padStart(2,'0');
let s,input=null,last=performance.now(),clock=0,cardURL,canSave=true;
function grade(level,soju,total,spill){
 const actual=total>0?100*soju/total:0,target=rounds[level].ratio*10,error=actual-target;
 const fail=spill?'넘침':total<.5?'반 잔 미만':'';
 // Grade at exactly the precision shown on the ticket.
 const score=fail?0:Math.round((100-Math.abs(error))*100)/100;
 return {level,actual,target,error,fail,score,pass:score>=limit}
}
function readRecords(){
 const records=[];
 try{
  const data=JSON.parse(localStorage.getItem(key)||'[]');
  if(Array.isArray(data))for(const actual of data.slice(0,count)){
   if(!Number.isFinite(actual)||actual<=0||actual>=100)break;
   const r=grade(records.length,actual,100,false);
   if(!r.pass)break;
   records.push(r)
  }
 }catch(e){if(e.name!=='SyntaxError')canSave=false}
 return records
}
const results=readRecords();
function mergeRecords(){
 for(const r of readRecords()){
  if(!results[r.level]||r.score>results[r.level].score)results[r.level]=r
 }
}
function record(r){
 mergeRecords();
 const previous=results[r.level];
 if(previous&&previous.score>=r.score)return;
 results[r.level]=r;
 try{
  localStorage.setItem(key,JSON.stringify(results.map(item=>item.actual)));
  canSave=true
 }catch{canSave=false}
}
function paused(){return $('guide').open||$('map').open}
function paintTrack(){
 $('track').replaceChildren(...rounds.map((order,i)=>{
  const tick=document.createElement('i');
  tick.className=i===s.level?'here':results[i]?'done':'';
  return tick
 }))
}
function begin(level){
 if(!rounds[level]||level>results.length)return;
 fx.stop();input=null;
 const order=rounds[level];
 s={level,order,phase:'pour',soju:0,beerVol:0,total:0,foam:0,mix:0,elapsed:0,
    hold:false,beer:false,tilt:0,held:0,rate:0,dark:false,face:'',bubbles:[],drops:[]};
 $('overlay').hidden=$('report').hidden=$('end').hidden=true;
 $('round').textContent='LV.'+number(level)+' / '+count;$('mission').textContent=order.name;
 $('soju').textContent=order.ratio;$('beer').textContent=10-order.ratio;
 $('ticket').hidden=$('controls').hidden=false;
 paintTrack();controls();last=performance.now();
}
function controls(){
 let beer=s.beer,doing=s.hold;
 $('pour').classList.toggle('gold',beer);
 $('pour').classList.toggle('down',doing);$('pour').disabled=s.phase!=='pour';
 $('call').textContent=s.phase==='spill'?'앗, 넘쳤다!':s.phase==='mix'?'말아주는 중…':
  doing?'손을 떼면 멈춰요!':'꾹 눌러 '+(beer?'맥주':'소주')+' 따르기';
 $('hint').style.visibility=doing||s.phase!=='pour'?'hidden':'visible'
}
function start(id){
 if(input!==null||s.phase!=='pour'||paused())return;
 advance(performance.now());input=id;s.hold=true;s.held=0;
 if(s.order.blackout)s.dark=true;
 fx.pour(s.beer);controls()
}
function release(id){
 if(input===null||input!==id)return;
 advance(performance.now());input=null;fx.stop();s.hold=false;
 if(s.phase!=='pour')return;
 if(!s.beer){
  if(s.soju>0){s.beer=true;s.face='beer';s.tilt=0;fx.tone(420,680,.09,.17)}
 }else if(s.beerVol>0){
  s.phase='mix';s.elapsed=0;s.tilt=0;s.dark=false;s.face='yay';fx.clink()
 }
 controls()
}
function cancelInput(){
 if(input===null)return;
 // A system interruption cancels only the interrupted ingredient.
 if(s.beer){s.beerVol=0;s.foam=0;s.bubbles=[]}else s.soju=0;
 s.total=s.soju;s.hold=false;s.tilt=0;input=null;fx.stop();controls()
}
function spray(n,x,y,power){
 for(let j=0;j<n;j++){
  let v=(Math.random()-.5)*power;
  s.drops.push({x,y,vx:v,vy:-Math.random()*power*.75,life:.17+Math.random()*.27,r:Math.random()>.65?2:1,
   c:Math.random()<.45?cream:s.beer?'#ffca25':'#a1e8ff'})
 }
}
function update(dt){
 clock+=dt;s.elapsed+=dt;
 if(s.order.blackout&&s.phase==='pour'&&s.elapsed>.78&&!s.dark){s.dark=true;fx.tone(320,80,.18,.13)}
 let a=geometry(s,clock);
 if(s.hold){
  s.held+=dt;s.tilt=Math.min(1,s.tilt+dt*9);
  s.rate=.20+Math.min(.14,s.held*.074);
  s.rate*=s.order.speed||1;
  const dv=dt*s.rate;
  if(s.beer){
   s.beerVol+=dv;
   // Higher drop and faster impact entrain more air. The pitcher foams up quickly.
   const drop=(1.12-s.total)*a.h/117;
   s.foam+=dv*(.055+.12*drop+.095*(s.rate/.32)**2)*(s.order.foam||1);
  }else s.soju+=dv;
  s.total=s.soju+s.beerVol;
  if(Math.random()<dt*43&&!s.dark&&!s.order.paper)spray(2,0,a.bottom-s.total*a.h,55);
  if(s.total+s.foam+Math.abs(a.dx)*.3/a.h>=1){
   s.phase='spill';s.elapsed=0;s.hold=false;input=null;s.dark=false;s.face='oops';fx.stop();
   fx.tone(230,60,.82,.29);spray(48,a.dx,a.top,185);controls()
  }
 }else s.tilt=Math.max(0,s.tilt-dt*6);
 s.foam*=Math.exp(-dt*(s.hold?.16:.55));
 if(s.phase==='spill'&&s.elapsed<.9&&Math.random()<dt*26)spray(4,a.dx+(Math.random()>.5?1:-1)*a.w,base-3,85);
 if(s.beerVol>0&&Math.random()<dt*(s.hold?70:31))s.bubbles.push({x:(Math.random()-.5)*a.w*1.75,y:0,v:.22+Math.random()*.34,size:1+Math.floor(Math.random()*3)});
 for(let p of s.bubbles)p.y+=p.v*dt;
 s.bubbles=s.bubbles.filter(p=>p.y<s.total);
 for(let p of s.drops){p.life-=dt;p.vy+=360*dt;p.x+=dt*p.vx;p.y+=dt*p.vy}
 s.drops=s.drops.filter(p=>p.life>0&&p.y<base+8);
 if(s.phase==='mix')s.mix=Math.min(1,s.elapsed);
 if((s.phase==='spill'||s.phase==='mix')&&s.elapsed>1.18)score();
}
function advance(now){
 let delta=Math.min(6,Math.max(0,(now-last)/1000));last=now;
 while(delta>0){let dt=Math.min(1/90,delta);update(dt);delta-=dt}
}
function animate(){
 if(!paused()&&!document.hidden){
  advance(performance.now());if(s.hold)fx.tick(s.total);
  draw(clock,s)
 }
 requestAnimationFrame(animate)
}
function score(){
 const r=grade(s.level,s.soju,s.total,s.phase==='spill');
 s.result=r;s.phase='report';s.mix=0;
 const first=!results[s.level];
 if(r.pass)record(r);
 const final=s.level===count-1;
 $('overlay').hidden=$('report').hidden=false;
 $('ticket').hidden=$('controls').hidden=true;
 $('report').classList.toggle('pass',r.pass);
 $('roundTag').textContent='LV.'+number(s.level)+(r.pass?'  합격':'  불합격');
 $('reaction').textContent=r.fail==='넘침'?'테이블도 한잔했다!':r.fail?'반 잔은 채워야지!':
  !r.pass?(r.error>0?'소주가 아주 씩씩해!':'맥주 혼자 회식 중'):
  final?s.order.title:r.score>=98?'손에 눈금 달렸어?':r.score>=93?'오늘은 네가 말아라!':'이 정도면 통과!';
 $('accuracy').textContent=fixed(r.score)+'%';
 const tip=r.fail==='넘침'?'거품까지 생각해서 일찍 떼요':r.fail?'거품 빼고 반 잔 이상 채워요':
  r.error>0?'다음엔 소주를 덜 따라요':'다음엔 소주를 더 따라요';
 const message=r.pass?(final?'10단계 모두 통과!':first?'LV.'+number(s.level+1)+' 잠금 해제!':'최고 기록 '+fixed(results[s.level].score)+'%'):tip;
 $('detail').innerHTML='목표 '+r.target/10+' : '+(10-r.target/10)+'　·　합격 '+limit+'% 이상<br>소주 '+fixed(r.actual)+'% · 맥주 '+fixed(100-r.actual)+'%<br>비율 오차 '+fixed(Math.abs(r.error))+'%p'+(r.fail?' · '+r.fail:'')+'<br><strong>'+message+'</strong>'+(!canSave?'<br>저장 불가 · 지금 탭에서만 유지돼요':'');
 $('next').textContent=!r.pass?'LV.'+number(s.level)+' 재도전':final?'소맥 자격증 받기':'LV.'+number(s.level+1)+'  '+rounds[s.level+1].name+' ▶';
 $('next').focus({preventScroll:true})
}
function proceed(){
 if(s.phase!=='report'||paused())return;
 if(!s.result.pass)begin(s.level);
 else if(s.level===count-1)endGame();
 else begin(s.level+1)
}
function openMap(){
 if(input!==null||paused()||['spill','mix'].includes(s.phase))return;
 mergeRecords();
 $('count').textContent=results.length+' / '+count;
 $('paths').replaceChildren(...rounds.map((o,i)=>{
  const b=document.createElement('button'),best=results[i];
  b.disabled=i>results.length;
  if(i===results.length)b.className='current';
  const label=best?fixed(best.score)+'%':b.disabled?'<svg viewBox="0 0 12 14" fill="currentColor" aria-hidden="true"><path d="M3 1h6v2H3zM1 3h2v3H1zm8 0h2v3H9zM0 6h12v8H0z"/></svg>잠김':'도전 ▶';
  b.innerHTML='<span class="num">'+number(i)+'</span><span class="name">'+(o.title||o.name)+'</span><span class="ratio">'+o.ratio+':'+(10-o.ratio)+'</span><span class="mark">'+label+'</span>';
  b.onclick=()=>{$('map').close();begin(i)};
  return b
 }));
 $('storage').textContent=canSave?'이 브라우저에 최고 기록 자동 저장':'저장 불가 · 지금 탭에서만 유지돼요.';
 $('certificate').hidden=results.length<count;
 $('map').showModal()
}
function endGame(){
 if(results.length!==count)return;
 s.phase='end';$('overlay').hidden=$('end').hidden=false;
 $('ticket').hidden=$('controls').hidden=$('report').hidden=true;
 const mean=results.reduce((v,r)=>v+r.score,0)/count;
 const bias=results.reduce((v,r)=>v+r.error,0);
 const title=mean>=97?'전설의 황금비율 장인':mean>=91?'포차 수석 말이꾼':bias>0?'간 파괴자':'맹물 제조기';
 $('saveHint').textContent='자격증을 저장해 단톡방에 공유해요!';
 $('receipt').alt=title+' · 단계별 최고 기록 평균 '+fixed(mean)+'%. '+results.map((r,i)=>(i+1)+'단계 '+fixed(r.score)+'%, 오차 '+fixed(Math.abs(r.error))+'%p').join('. ');
 renderCard(mean,title);
 $('download').focus({preventScroll:true})
}
function renderCard(mean,title){
 const sheet=document.createElement('canvas');sheet.width=1080;sheet.height=1680;
 const c=sheet.getContext('2d');c.scale(2,2);
 const green='#046451',black='#291e27',red='#be3528';
 c.fillStyle='#fff6dc';c.fillRect(0,9,540,822);
 for(let i=0;i<540;i+=20)for(let y=0;y<10;y++){
  c.fillRect(i+10-y,y,2*y+1,1);c.fillRect(i+10-y,839-y,2*y+1,1)
 }
 function print(v,x,y,size,color=black,align='center',bold=true){
  c.fillStyle=color;c.textAlign=align;c.font=(bold?'bold ':'')+size+'px Gal,sans-serif';c.fillText(v,x,y)
 }
 function rule(y){c.fillStyle=black;for(let i=34;i<502;i+=13)c.fillRect(i,y,8,2)}
 print('★  황 금 포 차  ★',270,59,21,green);
 print('소맥 자격증',270,119,46);
 rule(143);print('10단계 최고 기록 평균',270,183,19);
 print(fixed(mean)+'%',270,258,67,green);
 c.fillStyle=green;c.fillRect(50,281,440,53);print(title,270,316,25,'#fff8d9');
 rule(357);
 const cols=[36,184,312,502];
 function row(items,y,color,bold=true){items.forEach((x,i)=>print(x,cols[i],y,18,color,['left','center','center','right'][i],bold))}
 row(['주문','소주 비율','오차(%p)','정확도'],392,green);
 results.forEach((r,i)=>{
  row([number(i)+'   '+r.target/10+':'+(10-r.target/10), fixed(r.actual)+'%',fixed(Math.abs(r.error)),fixed(r.score)+'%'],426+i*27,black,false)
 });
 rule(697);print('소맥 황금비율 장인',36,741,21,black,'left');
 print('전설의 포차 마스터 · 전 단계 통과',36,778,16,black,'left',false);
 c.save();c.translate(453,752);c.rotate(-.14);c.strokeStyle=red;c.lineWidth=4;c.strokeRect(-42,-38,84,76);c.lineWidth=1.6;c.strokeRect(-36,-32,72,64);
 print('포 차',0,-5,22,red);print('인 증',0,23,22,red);c.restore();
 cardURL=sheet.toDataURL('image/png');$('receipt').src=cardURL
}
$('download').onclick=()=>{
 let link=document.createElement('a');link.href=cardURL;link.download='소맥-자격증.png';
 document.body.append(link);link.click();link.remove();
 $('saveHint').textContent='저장이 안 되면 자격증을 길게 눌러 보세요.'
};
$('next').onclick=proceed;$('again').onclick=$('levels').onclick=openMap;
$('back').onclick=()=>$('map').close();
$('certificate').onclick=()=>{$('map').close();endGame()};
$('map').onclose=()=>{last=performance.now();$('levels').blur()};
$('help').onclick=()=>{if(input===null)$('guide').showModal()};
$('close').onclick=()=>$('guide').close();
$('guide').onclose=()=>{if(input===null)last=performance.now();$('help').blur()};
$('sound').onclick=()=>{
 let on=fx.mute();$('sound').setAttribute('aria-pressed',String(on));$('sound').setAttribute('aria-label',on?'소리 끄기':'소리 켜기');$('sound').blur();if(on)fx.tone(640,840,.12,.12)
};
$('game').addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('header,dialog,#overlay')||s.phase!=='pour')return;
 e.preventDefault();start(e.pointerId);
 if(input===e.pointerId&&$('game').hasPointerCapture(e.pointerId)===false&&e.isTrusted)$('game').setPointerCapture(e.pointerId)
});
window.addEventListener('pointerup',e=>release(e.pointerId));
window.addEventListener('pointercancel',e=>{if(input===e.pointerId)cancelInput()});
$('game').addEventListener('contextmenu',e=>{if(s.phase==='pour')e.preventDefault()});
window.addEventListener('keydown',e=>{
 if(e.code!=='Space'||paused()||e.target.closest?.('header'))return;
 if(s.phase==='end'){if(e.repeat)e.preventDefault();return;}
 e.preventDefault();if(e.repeat)return;
 if(s.phase==='report')proceed();else start('space')
});
window.addEventListener('keyup',e=>{if(e.code==='Space')release('space')});
window.addEventListener('blur',cancelInput);
document.addEventListener('visibilitychange',()=>{cancelInput();last=performance.now()});
window.addEventListener('resize',resizeArt);
begin(Math.min(results.length,count-1));resizeArt();document.fonts.load("normal 18px Gal").then(resizeArt);document.fonts.ready.then(()=>{
 resizeArt();
 if(s.phase==='end')endGame()
});
if(results.length===count)endGame();
animate();
