'use strict';
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const won=n=>n.toLocaleString('ko-KR')+'원', rand=n=>Math.floor(Math.random()*n);
const mix=a=>{let b=a.slice();for(let i=b.length-1;i>0;i--){let j=rand(i+1);[b[i],b[j]]=[b[j],b[i]]}return b};
const item=i=>'<i class="item" style="--i:'+i+'"></i>';
const saveKey='street.stationery.v1';
let data={stars:Array(10).fill(0),best:0,bank:0,total:0,clock:0,tip:0,muted:false};
try{Object.assign(data,JSON.parse(localStorage.getItem(saveKey)))}catch{}
function save(){
 try{localStorage.setItem(saveKey,JSON.stringify(data))}
 catch{$('notice').textContent='저장 공간이 부족해 이번 방문 동안만 기록돼요.';$('notice').hidden=false}
}
const cleared=()=>data.stars.filter(Boolean).length;
const sumStars=()=>data.stars.reduce((a,b)=>a+b,0);
const nextDay=()=>Math.min(10,cleared()+1);
const goods=['도화지','크레파스','리코더','공책','가위','풀','지우개','자','연필'];
const tastes=['딸기','소다','멜론'], colors=['#ff4d68','#4bcaff','#8cdc49'];
const dirs=['←','↑','↓','→'], coins=[1000,500,100,50];
const names=['첫 하교','뽑기 대소동','첫 잔돈 계산','준비물 검사','슬러시 잔치','수학여행 전날','두 반 동시 하교','운동회 뒤풀이','방학식 전날','전교생 총출동'];
// One digit per customer. Later days mix every counter.
const orders=['010','2120','3102','11302','00213','310231','213021','0231032','1032310','01230312'];
let ac;
function tone(freq,dur=.085,kind='sine',delay=0,end=freq){
 if(data.muted)return;
 try{
  ac??=new (window.AudioContext||window.webkitAudioContext)();
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;
  o.type=kind;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.11,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur+.01)
 }catch{}
}
function bell(){[780,1170,1560].forEach((v,i)=>tone(v,.53,'sine',i*.012))}
function soundUI(){
 for(const el of all('.sound')){
  el.setAttribute('aria-label',data.muted?'소리 켜기':'소리 끄기');
  el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8H6L12 3V21L6 16H2Z"/><path fill="none" stroke="currentColor" stroke-width="2.4" d="'+(data.muted?'M15 9L22 16M22 9L15 16':'M15 8Q19 12 15 16M18 4Q26 12 18 20')+'"/></svg>';
  el.onclick=()=>{data.muted=!data.muted;if(data.muted&&ac)ac.suspend().catch(()=>{});soundUI();save();tone(650)}
 }
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function pop(el,from='translateY(6px)'){
 if(!reduced.matches)el.animate([{opacity:.4,transform:from},{opacity:1,transform:'none'}],{duration:165,easing:'ease-out'})
}
const modal=$('modal');
let state='home',mode='',run,q,deadline,remaining,frame,delay;
function dialog(type,title,body,close=true){
 mode=type;
 $('card').innerHTML='<h2 id="title">'+title+'</h2>'+(close?'<button class="close" aria-label="닫기" data-act="close">×</button>':'')+body;
 if(!modal.open){modal.showModal();pop(modal,'scale(.96)')}
 modal.scrollTop=0;
}
const btn=(action,label,cls='')=>'<button class="'+cls+'" data-act="'+action+'">'+label+'</button>';
function hide(){if(modal.open)modal.close();mode=''}
function home(){
 clearTimeout(delay);cancelAnimationFrame(frame);hide();state='home';
 $('home').hidden=false;$('game').hidden=true;
 $('startLabel').textContent=cleared()===0?'영업 시작':cleared()===10?'10일차 재도전':nextDay()+'일차 영업';
 $('money').textContent=won(data.bank);
}
function levels(){
 let grid=data.stars.map((s,i)=>'<button data-act="d'+(i+1)+'" '+(i>=nextDay()?'disabled aria-label="'+(i+1)+'단계 잠김"':i+1===nextDay()?'class="yellow"':'')+'>'+(i+1)+(i>=nextDay()?item(12):'<small>'+(s?'★'.repeat(s)+'☆'.repeat(3-s):'도전')+'</small>')+'</button>').join('');
 dialog('levels','단계 선택','<p>별 '+sumStars()+' / 30 · '+cleared()+'일 영업 완료</p><div class="levels">'+grid+'</div><p>하루를 마치면 다음 단계가 열려요.<br>남은 하트 수만큼 별을 받아요.</p>'+btn('shop',item(10)+' 가게 강화 · '+won(data.bank),'yellow')+btn('cert',item(13)+'사장 인증서'))
}
function help(){
 dialog('help','가게 안내','<p>종이 울리면 아이들이 몰려와요!<br>초록 막대가 사라지기 전에 주문을 끝내세요.</p><div class="note" style="text-align:left;line-height:1.85">슬러시　맛을 눌러 한 칸씩 담아요.<br>준비물　선반에서 골라 건네요.<br>뽑기　　화살표를 왼쪽부터 눌러요.<br>계산　　받은 돈에서 물건값을 빼요.</div><p>오답이나 시간 초과는 하트 한 개 차감!<br>하트가 다 떨어지면 영업이 끝나요.<br>번 돈은 가게 강화에 쓸 수 있어요.</p><p>숫자키로 선택 · 방향키로 뽑기<br>Enter 확인 · Backspace 취소 · Esc 일시정지</p>'+btn('close','알겠어요','yellow'))
}
function shop(){
 const line=(key,name,desc,price)=>'<div class="upgrade"><div>'+name+' '+data[key]+'/3<p>'+desc+'</p></div>'+(data[key]<3?btn(key,won(price*(data[key]+1)),data.bank>=price*(data[key]+1)?'yellow':''):'완성!')+'</div>';
 dialog('shop','가게 강화','<div class="big">'+won(data.bank)+'</div>'+line('clock','뻐꾸기 시계','손님마다 시간 +1초',2500)+line('tip','단골 도장','주문마다 매출 +100원',3500)+'<p>구매 즉시 모든 영업에 적용돼요.</p>'+btn('close','돌아가기','yellow'));
 for(let key of ['clock','tip']){let button=modal.querySelector('[data-act="'+key+'"]');if(button)button.disabled=data.bank<(key==='clock'?2500:3500)*(data[key]+1)}
}
function upgrade(key){
 let cost=(key==='clock'?2500:3500)*(data[key]+1);
 if(data.bank<cost||data[key]>=3)return;
 data.bank-=cost;data[key]++;save();$('money').textContent=won(data.bank);bell();shop()
}
function start(day){
 clearTimeout(delay);cancelAnimationFrame(frame);hide();
 if(day>nextDay())return home();
 run={day,plan:day?orders[day-1]:'',done:0,hp:3,combo:0,earned:0,bag:[],kids:mix([0,1,2,3,4,5]),oldBest:data.best};
 $('home').hidden=true;$('game').hidden=false;bell();newOrder();
}
function newOrder(){
 if(run.hp<=0||(run.day&&run.done===run.plan.length))return result();
 state='play';
 if(document.hidden){setTimeout(pause,0)}
 const {done,day}=run,level=day||Math.min(13,3+Math.floor(done/4));
 if(!day&&!run.bag.length)run.bag=mix([0,1,2,3]);
 let type=day?+run.plan[done]:run.bag.pop();
 const seconds=(day?[0,28,25,24,20,18,16,15,14,12,11][day]:Math.max(6.5,18-done*.28))+data.clock;
 q={type,level,seconds,list:[]};
 const kid=i=>'<i class="kid" style="--i:'+run.kids[(done+i)%6]+'"></i>';
 $('child').innerHTML=kid(0);$('queue').innerHTML=Array.from({length:day?Math.min(3,run.plan.length-done-1):3},(_,i)=>kid(i+1)).reverse().join('');
 $('toast').hidden=true;pop($('child'),'translateX(25%)');pop($('bubble'));
 hud();
 let prompt,work,tip;
 if(type===0){
  let n=level<4?5:level<7?7:level<10?8:10;
  let want=[1,1,1];for(let i=3;i<n;i++)want[rand(3)]++;
  if(day===1&&done===0)want=[2,2,1];q.want=want;q.n=n;
  prompt='슬러시 한 잔 주세요!<br><strong>'+want.map((v,i)=>tastes[i]+' '+v).join(' ')+'</strong>';
  work='<div class="center">'+tastes.map((v,i)=>'<button class="tank" style="--a:'+colors[i]+'" data-pick="'+i+'"><kbd>'+(i+1)+'</kbd><b>0</b><span>'+v+'</span></button>').join('')+'<div class="cup" style="--total:'+n+'"></div></div>';
  tip='맛을 누를 때마다 한 칸씩 담겨요';
 }else if(type===1){
  q.goods=mix(goods);q.want=mix(q.goods).slice(0,level<=2?1:level<6?2:3);
  prompt='<strong>'+q.want.join(' · ')+'</strong><br>준비물 좀 주세요!';
  work='<div class="stock">'+q.goods.map((v,i)=>'<button data-pick="'+i+'"><kbd>'+(i+1)+'</kbd>'+item(goods.indexOf(v))+v+'</button>').join('')+'</div>';
  tip='준비물을 다시 누르면 선택이 풀려요';
 }else if(type===2){
  q.want=Array.from({length:level<4?3:level<7?4:level<9?5:6},()=>rand(4));
  prompt='뽑기가 걸렸어요!<br><strong>화살표 순서대로 톡톡!</strong>';
  work='<div class="jam">'+q.want.map(v=>'<span>'+dirs[v]+'</span>').join('')+'</div><div class="center"><div class="machine">'+item(15)+'<div class="knob"></div></div><div class="arrows">'+dirs.map((v,i)=>'<button data-pick="'+i+'"><kbd>'+(i+1)+'</kbd>'+v+'</button>').join('')+'</div></div>';
  tip='왼쪽부터 노란 칸과 같은 방향을 눌러요';
 }else{
  let pay=level<5?1000:level<8?2000:5000;
  let unit=level<6?100:50;
  q.want=unit*(1+rand(pay/unit-1));q.price=pay-q.want;
  prompt=won(pay)+' 냈어요!<br><strong>물건값 '+won(q.price)+'</strong>';
  work='<div class="cash"></div><div class="coins">'+coins.map((v,i)=>'<button data-pick="'+i+'"><kbd>'+(i+1)+'</kbd>'+item(i===0?14:10)+won(v)+'</button>').join('')+'</div>';
  tip='받은 돈에서 물건값을 뺀 만큼 돌려주세요';
 }
 $('bubble').innerHTML=prompt;
 $('counter').innerHTML='<div class="status"><span>'+(day?(done+1)+' / '+run.plan.length+'번째 손님':done+'명 성공')+'</span><span class="combo">'+(run.combo?run.combo+'연속 성공':day?names[day-1]:'무한 하굣길')+'</span></div>'+work+'<div class="hint">'+tip+'</div>'+(type===2?'':'<div class="tools">'+btn('undo','한 번 취소')+btn('send',type===3?'거스름돈 주기':'건네기','yellow')+'</div>');
 q.hint=tip;update();deadline=performance.now()+seconds*1000;tick();
}
function hud(){
 $('day').textContent=run.day?run.day+'일차':'무한';
 $('life').textContent='♥'.repeat(run.hp)+'♡'.repeat(3-run.hp);
 $('income').textContent=won(run.earned)
}
const totalCash=()=>q.list.reduce((sum,i)=>sum+coins[i],0);
function update(){
 let list=q.list;document.querySelector('.hint').textContent=q.hint;
 if(q.type===0){
  all('.tank b').forEach((el,i)=>el.textContent=list.filter(v=>v===i).length);
  document.querySelector('.cup').innerHTML=list.map(i=>'<i style="background:'+colors[i]+'"></i>').join('')+'<span>'+list.length+'/'+q.n+'</span>';
 }else if(q.type===1)all('.stock button').forEach((el,i)=>{el.classList.toggle('chosen',list.includes(i));el.setAttribute('aria-pressed',list.includes(i))});
 else if(q.type===2){
  all('.jam span').forEach((el,i)=>el.className=i<list.length?'ok':i===list.length?'lit':'');
  document.querySelector('.knob').style.transform='rotate('+list.length*60+'deg)';
 }else document.querySelector('.cash').textContent='거스름돈  '+won(totalCash());
}
function pick(i){
 if(state!=='play'||expired())return;
 let a=q.list;
 if(q.type===0){
  if(a.length>=q.n){document.querySelector('.hint').textContent='컵이 가득 찼어요! 취소하거나 건네세요';return}
  tone(350+a.length*34,.12,'sine',0,920);a.push(i);
 }else if(q.type===1){
  let idx=a.indexOf(i);if(idx<0)a.push(i);else a.splice(idx,1);tone(670,.09,'triangle');
 }else if(q.type===2){
  if(q.want[a.length]!==i){a.length=0;update();return resolve(false,'방향이 달라요')}
  tone(170,.13,'triangle',0,90);a.push(i);
 }else{
  if(totalCash()+coins[i]>5000){document.querySelector('.hint').textContent='5,000원까지만 담을 수 있어요';return}
  a.push(i);tone(1200,.13);tone(1800,.09,'sine',.035)
 }
 update();
 if(q.type===0)pop(document.querySelector('.cup i:last-of-type'),'translateY(-12px)');
 if(q.type===3)pop(document.querySelector('.cash'),'scale(.97)');
 if(q.type===2&&a.length===q.want.length)resolve(true)
}
function submit(){
 if(state!=='play'||expired()||q.type===2)return;
 let w=q.want,a=q.list;
 if(q.type===0)resolve(w.every((n,i)=>a.filter(v=>v===i).length===n),'맛별 칸 수를 확인해요');
 if(q.type===1)resolve(a.length===w.length&&a.every(i=>w.includes(q.goods[i])),'준비물이 달라요');
 if(q.type===3)resolve(totalCash()===w,'잔돈을 다시 세어 봐요');
}
function expired(){if(performance.now()<deadline)return false;resolve(false,'시간 초과');return true}
function tick(){
 cancelAnimationFrame(frame);if(state!=='play'||expired())return;
 let f=Math.max(0,(deadline-performance.now())/(1000*q.seconds));
 $('bar').style.transform='scaleX('+f+')';$('bar').style.background=f<.25?'#ff4359':f<.5?'#ffcb38':'#79e655';
 frame=requestAnimationFrame(tick)
}
function resolve(ok,msg){
 state='feedback';cancelAnimationFrame(frame);
 if(ok){
  run.combo++;run.done++;
  let amount=([700,800,500,q.price][q.type])+Math.min(5,run.combo-1)*50+data.tip*100;
  run.earned+=amount;data.bank+=amount;data.total++;
  if(!run.day)data.best=Math.max(data.best,run.done);
  save();msg=['시원해요!','다 챙겼다!','나왔다!','딱 맞아요!'][q.type]+' +'+won(amount);
  tone(880,.16);tone(1320,.28,'sine',.05);
  if(q.type===2)document.querySelector('.machine').innerHTML=item(9);
 }else{
  run.combo=0;run.hp--;tone(285,.3,'triangle',0,72);
  if(q.type!==2){q.list=[];update()}
 }
 hud();let t=$('toast');t.textContent=msg;t.className=ok?'':'bad';t.hidden=false;
 if(!reduced.matches){
  if(ok){
   for(let j=0;j<9;j++){
    let coin=document.createElement('i');coin.className='item';coin.style.cssText='position:absolute;top:30%;left:45%;--i:10;pointer-events:none';
    $('work').append(coin);
    let x=(j-4)*2;
    coin.animate([{opacity:1},{transform:'translate('+x+'em,-4em) rotate(80deg)',opacity:1,offset:.5},{transform:'translate('+x*1.2+'em,1em) rotate(180deg)',opacity:0}],{duration:490,easing:'ease-out'}).onfinish=()=>coin.remove()
   }
  }else $('child').animate([0,-7,7,-5,5,0].map(x=>({transform:'translateX('+x+'px)'})),{duration:245})
 }
 if(!run.hp||(run.day&&run.done===run.plan.length)){
  if(run.hp){let i=run.day-1;data.stars[i]=Math.max(data.stars[i],run.hp);save()}
  delay=setTimeout(result,610);
 }else if(ok)delay=setTimeout(newOrder,520);
 else delay=setTimeout(()=>{t.hidden=true;state='play';deadline=performance.now()+q.seconds*1000;tick();if(document.hidden)pause()},820);
}
function pause(){
 if(state!=='play'||expired())return;
 remaining=deadline-performance.now();cancelAnimationFrame(frame);state='paused';
 dialog('pause','잠시 휴식','<p>영업 시간이 멈췄어요.<br>지금까지 번 돈은 저장됐어요.</p>'+btn('resume','계속하기','yellow')+btn('retry','처음부터 재도전')+btn('home','가게로 돌아가기'),false)
}
function resume(){if(state!=='paused')return;hide();state='play';deadline=performance.now()+remaining;tick()}
function result(){
 state='result';let {day,done,earned,hp}=run;
 if(hp)bell();
 let label=day?(hp?(day===10?'전교생 단골 달성!':day+'일차 영업 성공!'):day+'일차 영업 종료'):'무한 영업 종료';
 let report=day?(hp?'<div class="stars">'+'★'.repeat(hp)+'☆'.repeat(3-hp)+'</div><p>'+(day===10?'동네 문방구 10단계를 모두 깼어요!':(day+1)+'일차 영업이 열렸어요!')+'</p>':'<p>하트를 모두 썼어요. 같은 날에 다시 도전하세요.</p>'):'<p>'+(done>run.oldBest?'신기록! ':'')+'최고 기록 '+data.best+'명</p>';
 dialog('result',label,report+'<div class="note">손님 '+done+'명 · 오늘 매출 '+won(earned)+'</div>'+(hp&&day<10?btn('next','다음 날 영업','yellow'):'')+(hp&&day===10?btn('endless','무한 영업 도전','yellow'):'')+btn('retry','다시 도전',hp?'':'yellow')+'<div class="row">'+btn('home','첫 화면')+btn('cert','인증서')+'</div>',false)
}
function certificate(){
 dialog('cert','사장 인증서','<canvas id="paper" width="1080" height="1350" aria-label="문방구 명예 사장 인증서"></canvas>'+btn('save','PNG 저장','yellow'));
 const ctx=$('paper').getContext('2d');
 ctx.imageSmoothingEnabled=false;
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const text=(s,y,size,c='#29233e',x=540,align='center')=>{
  ctx.font=size+'px pixel, sans-serif';ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y)
 };
 box(0,0,1080,1350,'#18636a');
 for(let i=0;i<3;i++)box(35+i*12,35+i*12,1010-i*24,1280-i*24,['#ffc839','#34273f','#fff5d5'][i]);
 for(let j=0;j<15;j++)box(60+j*64,60,64,48,j%2?'#ffcb69':'#fa4d4c');
 text('동네 문방구',187,56,'#17616a');
 text('문방구 명예 사장 인증서',287,72);
 ctx.drawImage(document.querySelector('.cat'),360,350,360,348);
 box(105,685,870,91,'#ffcf38');
 text(cleared()===10?'하굣길의 전설':cleared()>=6?'전교생의 단골 가게':cleared()>=3?'소문난 문방구':'새내기 사장님',730,50);
 const entries=[['최고 영업 단계',cleared()+' / 10'],['모은 별',sumStars()+' / 30'],['무한 영업 최고',data.best+'명'],['누적 손님',data.total.toLocaleString('ko-KR')+'명']];
 entries.forEach(([k,v],i)=>{
  let y=842+i*87;text(k,y,44,'#654053',141,'left');text(v,y,48,'#17616a',940,'right');
  for(let x=120;x<950;x+=24)box(x,y+40,13,3,'#d99864')
 });
 text('하굣길 슬러시·뽑기 타이쿤',1207,38,'#654053',140,'left');
 ctx.translate(880,1206);ctx.rotate(-.12);ctx.strokeStyle='#d73245';ctx.lineWidth=7;ctx.strokeRect(-56,-47,112,94);text('인증',0,38,'#d73245',0)
}
function download(){
 $('paper').toBlob(blob=>{
  if(!blob)return;
  let link=document.createElement('a');link.download='문방구-명예-사장-인증서.png';
  link.href=URL.createObjectURL(blob);document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 },'image/png');
}
function back(){
 if(mode==='pause')resume();
 else if(mode==='cert'&&state==='result')result();
 else if(mode==='result')home();
 else hide()
}
function act(a){
 if(/^d\d+$/.test(a))return start(+a.slice(1));
 const actions={close:back,home,resume,retry:()=>start(run.day),next:()=>start(run.day+1),endless:()=>start(0),clock:()=>upgrade('clock'),tip:()=>upgrade('tip'),shop,save:download,cert:certificate,send:submit,undo:()=>{
  if(state==='play'&&q.type!==2&&q.list.length){q.list.pop();tone(285);update()}
 }};
 actions[a]?.()
}
$('start').onclick=()=>start(nextDay());$('infinite').onclick=()=>start(0);
$('help').onclick=help;$('stages').onclick=levels;$('upgrades').onclick=shop;
$('cert').onclick=certificate;$('pause').onclick=pause;
modal.oncancel=e=>{e.preventDefault();back()};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 if(b.dataset.pick!==undefined)pick(+b.dataset.pick);
 else if(b.dataset.act)act(b.dataset.act);
});
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||modal.open)return;
 const key=e.key;
 if(state==='home'){
  if((key==='Enter'||key===' ')&&document.activeElement===document.body&&!e.repeat){e.preventDefault();start(nextDay())}
  return;
 }
 if(state!=='play'){if(key==='Enter'||key===' ')e.preventDefault();return}
 let arrow=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(key);
 const index=arrow!==-1&&q.type===2?arrow:/^[1-9]$/.test(key)?Number(key)-1:-1;
 if(index!==-1||['Escape','Backspace','Enter',' '].includes(key)){
  if((key==='Enter'||key===' ')&&document.activeElement.matches('button:focus-visible')&&document.activeElement.dataset.pick===undefined)return;
  e.preventDefault();if(e.repeat)return;
  if(index!==-1){document.activeElement.blur();all('[data-pick]')[index]?.click()}
  else if(key==='Escape')pause();
  else if(key==='Backspace')act('undo');
  else submit();
 }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
soundUI();home();
