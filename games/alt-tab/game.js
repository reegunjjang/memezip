'use strict';
(()=>{
const $=id=>document.getElementById(id),panel=$('panel');
const key='alt-tab-survivor:1', won=n=>n.toLocaleString('ko-KR')+'원';
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
let save={stars:Array(10).fill(0),date:day(),money:0,hides:0,mute:false},volatile=false;
try{
  const data=JSON.parse(localStorage.getItem(key));
  if(data&&Array.isArray(data.stars)&&data.stars.length===10&&data.stars.every(n=>Number.isInteger(n)&&n>=0&&n<=3)&&Number.isSafeInteger(data.money)&&Number.isSafeInteger(data.hides))save=data
}catch{volatile=true}
function rollover(){if(save.date!==day()){save.date=day();save.money=save.hides=0}}
function persist(){
  try{localStorage.setItem(key,JSON.stringify(save))}catch{volatile=true}
  if(volatile){$('toast').textContent='저장 공간을 확인해 주세요. 이번 창에서만 기록돼요.';$('toast').hidden=false;setTimeout(()=>$('toast').hidden=true,3400)}
}
const best=()=>save.stars.filter(Boolean).length;
const unlock=()=>Math.min(best()+1,10);
let audio;
function wake(){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    if(AC&&!audio)audio=new AC();
    if(audio?.state==='suspended')audio.resume().catch(()=>{})
  }catch{}
}
function beep(freq,end,duration,vol=.07,delay=0,type='sine'){
  if(!audio||save.mute)return;
  const at=audio.currentTime+delay,osc=audio.createOscillator(),g=audio.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,at);osc.frequency.exponentialRampToValueAtTime(end,at+duration);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.005);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  osc.connect(g);g.connect(audio.destination);osc.start(at);osc.stop(at+duration)
}
function step(){beep(195,44,.2,.28);beep(920,130,.04,.06,0,'triangle')}
function keys(){beep(1150+Math.random()*470,240,.033,.046,0,'square');beep(540,180,.035,.07,.032,'triangle')}
function audioButtons(){
  document.querySelectorAll('.sound').forEach(b=>{
    b.setAttribute('aria-label',save.mute?'소리 켜기':'소리 끄기');
    const i=document.createElement('i');i.append(Pixel.icon(save.mute?'mute':'sound'));b.replaceChildren(i)
  })
}
Pixel.mount();audioButtons();
const apps=['유튜브','웹툰','게임','주식'];
apps.forEach((name,i)=>{
  const b=document.createElement('button');b.className='app';b.innerHTML='<i></i>'+name;
  b.firstChild.append(Pixel.icon(['video','comic','pad','stock'][i]));
  b.setAttribute('aria-label',name+' 딴짓');$('apps').append(b);
  bind(b,()=>earn(i,b))
});
bind($('swap'),swap);
function bind(b,fn){
  b.addEventListener('pointerdown',e=>{if(e.button===0&&(e.isPrimary||b.id==='swap')){e.preventDefault();fn()}});
  b.addEventListener('click',e=>{if(!e.detail)fn()})
}
const ctx=$('office').getContext('2d');
let run,mode='home',last=0,frame,prev,returnTo='home',nextStep=0,nextTyping=0,paintAt=0;
const button=(action,label,style='')=>'<button class="'+style+'" data-do="'+action+'">'+label+'</button>';
const row=(...buttons)=>'<div class="actions">'+buttons.join('')+'</div>';
function modal(title,content,tag=''){
  panel.innerHTML=(tag?'<div class="tag">'+tag+'</div>':'')+'<h2 id="heading">'+title+'</h2>'+content;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;(panel.querySelector('button.gold')||panel.querySelector('button:not(:disabled)'))?.focus({preventScroll:true})
}
function home(){
  rollover();mode='home';clearTimeout(frame);panel.close();$('home').hidden=false;$('play').hidden=true;
  $('money').textContent=won(save.money);
  $('startText').textContent=best()?'이어하기 · '+String(unlock()).padStart(2,'0'):'게임 시작'
}
function help(){
  mode='help';modal('들키지 않는 법',
    '<p>아이콘을 연타해 목표액을 채우세요.<br>한 번에 <strong>100원</strong>, 별이 붙으면 <strong>150원</strong>!</p>'+
    '<p>발소리가 나면 미리 업무로 위장하세요.<br>“어이 김대리!”가 뜨면 <strong>0.3초</strong> 남았어요.</p>'+
    '<p><strong>SPACE 또는 알트탭 버튼</strong>으로 전환!<br>‘감시 중’이 끝나면 다시 눌러 복귀하세요.<br>헛기침은 무시해도 돼요. 발길을 돌리면 조심!</p>'+
    '<p>퇴근까지 버티면 목표액의<br>100% ★　120% ★★　150% ★★★</p>'+button('home','확인','gold'))
}
function select(){
  mode='select';modal('스테이지 선택','<div class="levels">'+save.stars.map((n,i)=>'<button '+(i>=unlock()?'disabled':'')+' data-do="level" data-l="'+(i+1)+'" aria-label="'+(i+1)+'단계 '+Jobs[i]+'">'+String(i+1).padStart(2,'0')+'<span>'+(i>=unlock()?'잠김':'★'.repeat(n)+'☆'.repeat(3-n))+'</span></button>').join('')+'</div><p>최고 기록　<strong>'+best()+' / 10</strong>　　★ '+save.stars.reduce((a,b)=>a+b,0)+' / 30</p>'+button('home','돌아가기'))
}
function start(level){
  if(level<1||level>unlock())return;
  clearTimeout(frame);
  run=new Shift(level);prev=undefined;paintAt=nextStep=nextTyping=0;
  Pixel.office(level);$('stage').textContent='STAGE '+String(level).padStart(2,'0');$('job').textContent=Jobs[level-1];
  $('target').textContent='목표 '+won(run.goal);$('home').hidden=true;$('play').hidden=false;panel.close();
  $('combo').textContent='아이콘을 연타하세요!';$('apps').querySelectorAll('.float').forEach(el=>el.remove());
  $('swap').classList.remove('down');mode='run';updatePay();screen();draw();
  last=performance.now();frame=setTimeout(loop,25)
}
function updatePay(){
  $('pay').textContent=won(run.cash);$('fill').style.width=Math.min(100,100*run.cash/run.goal)+'%';
  $('fill').parentElement.classList.toggle('full',run.cash>=run.goal);
  Array.from($('apps').children).forEach((b,i)=>b.classList.toggle('bonus',i===run.bonus))
}
function screen(){
  $('fun').hidden=run.working;$('excel').hidden=!run.working;
  $('action').textContent=run.working?'딴짓 복귀':'알트탭 · 업무 위장';
  $('swap').classList.toggle('working',run.working)
}
function advance(){
  if(mode!=='run')return false;
  const now=performance.now();// Leave a reaction window even if the host stalls or throttles frames.
  run.tick(Math.min(90,now-last));last=now;
  if(run.result){if(run.result!=='caught')draw();finish();return false}
  return true
}
function earn(i,b){
  if(!advance())return;
  const gain=run.earn(i);if(!gain)return;
  keys();updatePay();
  $('combo').textContent=run.cash>=run.goal?'목표 달성! 퇴근까지 버텨요':apps[i]+' +'+gain+'원 · '+run.clicks+'회';
  const pop=document.createElement('span');pop.className='float';pop.textContent='+'+gain;
  pop.style.left=(25+Math.random()*30)+'%';pop.style.top='24%';b.append(pop);setTimeout(()=>pop.remove(),650)
}
function swap(){
  if(!advance())return;
  run.swap();if(run.result){finish();return}
  beep(run.working?780:520,run.working?430:860,.11,.08,0,'triangle');
  screen();draw()
}
function draw(){
  const ev=run.event,m=ev?.mode||'clear',t=run.elapsed;
  const sec=Math.ceil((run.duration-t)/1000);
  if($('seconds').textContent!=='0:'+String(sec).padStart(2,'0'))$('seconds').textContent='0:'+String(sec).padStart(2,'0');$('time').classList.toggle('urgent',sec<=5);
  if($('hides').textContent!=='위장 '+run.hides+'회')$('hides').textContent='위장 '+run.hides+'회';
  const signal=$('signal');
  if(m==='danger')signal.style.setProperty('--remaining',Math.max(0,(ev.end-t)/3)+'%');
  const text={approach:'뚜벅… 누구지?',clear:run.working?'조용하다… 딴짓 복귀!':'복도 조용함 · 딴짓 찬스!',warn:ev?.kind==='back'?'다시 온다! 위장!':ev?.index%2?'똑똑! 업무로 위장!':'뚜벅… 업무로 위장!',danger:'어이 김대리! 0.3초',safe:'감시 중 · 그대로!',turn:'지나갔나…?',leave:'휴! 딴짓 복귀!',cough:'동료가 헛기침… 콜록!'};
  if(signal.textContent!==text[m]){signal.textContent=text[m];signal.dataset.mode=m}
  if(ev!==prev){
    if(m==='danger'){beep(1050,1440,.22,.12);beep(1250,1420,.13,.08,.1)}
    if(m==='leave')beep(670,990,.16);
    if(m==='cough'){beep(210,120,.16,.09,0,'sawtooth');beep(180,100,.15,.09,.23,'sawtooth')}
    if(m==='warn'||m==='approach')nextStep=t;
    prev=ev;paintAt=0
  }
  if((m==='warn'||m==='approach')&&t>=nextStep){step();if(ev.index%2)beep(450,260,.085,.17);nextStep=t+245}
  if(run.working&&t>=nextTyping){keys();nextTyping=t+120+Math.random()*130}
  if(t>=paintAt&&(ev||!paintAt)){
    Pixel.draw(ctx,t,ev?{...ev,progress:(t-ev.start)/(ev.end-ev.start)}:null,run.level);
    paintAt=t+40
  }
}
function loop(){
  if(!advance())return;
  draw();frame=setTimeout(loop,25)
}
function pause(){
  if(!advance())return;
  mode='paused';clearTimeout(frame);
  modal('잠깐 자리 비움',button('resume','계속하기','gold')+row(button('retry','다시 시작'),button('home','처음으로'))+'<p>지금 나가면 이번 판 기록은 남지 않아요.</p>')
}
function resume(){panel.close();last=performance.now();mode='run';frame=setTimeout(loop,25)}
function finish(){
  clearTimeout(frame);mode='result';
  const win=run.result==='win';
  rollover();save.stars[run.level-1]=Math.max(save.stars[run.level-1],run.stars);
  save.money+=run.cash;save.hides+=run.hides;persist();
  if(win){beep(660,890,.16);beep(940,1260,.23,.085,.15)}else beep(350,65,.56,.13,0,'triangle');
  result()
}
function result(){
  mode='result';
  const win=run.result==='win',caught=run.result==='caught',more=win&&run.level<10;
  modal(win?(more?'무사 퇴근!':'전 스테이지 생존!'):caught?'권고사직':'목표 미달',
    (win?'<div class="stars">'+'★'.repeat(run.stars)+'☆'.repeat(3-run.stars)+'</div>':'')+
    '<p>'+(win?(more?'<strong>'+Jobs[run.level]+'</strong> 해금!':'부장님 코앞에서 월급을 지켜냈어요.'):caught?'“김대리, 방금 그 화면 다시 띄워 봐.”':'일을 너무 열심히 했어요. '+won(run.goal-run.cash)+' 부족!')+'</p>'+
    '<div class="stats"><span>이번 판　<b>'+won(run.cash)+'</b></span><span>위장 '+run.hides+'회</span></div>'+
    (more?button('next','다음 스테이지','gold'):button('retry','즉시 재도전','gold'))+
    row(more?button('retry','재도전'):'',button('bill','명세서'),button('home','처음으로')),'STAGE '+String(run.level).padStart(2,'0'))
}
function receipt(){
  rollover();
  const canvas=document.createElement('canvas');canvas.width=900;canvas.height=1080;canvas.id='badge';
  const grade=['수습 루팡','탕비실 유망주','위장의 달인','칼퇴 전문가','월급 루팡의 신'][best()===10?4:Math.floor(best()/3)];
  canvas.setAttribute('aria-label',save.date+' 최고 '+best()+'단계, 오늘 '+won(save.money)+', 위장 성공 '+save.hides+'회, '+grade);
  const c=canvas.getContext('2d');
  const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
  const text=(str,x,y,size,color='#171b38',align='left')=>{
    c.fillStyle=color;c.font='900 '+size+'px "Noto Sans CJK KR",sans-serif';c.textAlign=align;c.fillText(str,x,y,754)
  };
  rect(0,0,900,1080,'#101333');rect(30,30,840,1020,'#fff9e6');
  for(let i=0;i<21;i++){rect(40+i*40,30,20,12,'#101333');rect(40+i*40,1038,20,12,'#101333')}
  rect(62,72,776,162,'#242956');
  text('월급 루팡 명세서',450,181,76,'#ffdc53','center');
  text(save.date.replaceAll('-','.'),90,310,35);text('루팡상사  /  급여팀',810,310,32,'#384373','right');
  for(let i=0;i<31;i++){rect(80+24*i,355,12,4,'#9294a4');rect(80+24*i,612,12,4,'#9294a4')}
  text('오늘 루팡한 총 금액',450,430,38,'#414972','center');
  text(won(save.money),450,553,93,'#cc412b','center');
  [['최고 돌파','STAGE '+String(best()).padStart(2,'0')],['오늘 위장 성공',save.hides+'회'],['등급',grade]].forEach(([a,b],i)=>{
    text(a,90,703+95*i,39);text(b,810,703+95*i,44,'#273f8f','right')
  });
  rect(78,939,744,5,'#222547');text('월급 루팡 알트탭 생존기',450,1005,32,'#363960','center');
  return canvas
}
function bill(){
  returnTo=mode;mode='bill';
  modal('월급 루팡 명세서',button('download','PNG 저장','gold')+row(button('back','돌아가기')));
  $('heading').hidden=true;panel.prepend(receipt())
}
function download(){
  const link=document.createElement('a');link.download='월급루팡-명세서-'+save.date+'.png';link.href=$('badge').toDataURL('image/png');
  document.body.append(link);link.click();link.remove()
}
function back(){
  if(mode==='paused')resume();else if(mode==='bill'&&returnTo==='result')result();else home()
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-do]');if(!b)return;
  wake();
  const actions={home,help,select,bill,back,download,resume,pause,
    play:()=>start(unlock()),level:()=>start(+b.dataset.l),retry:()=>start(run.level),next:()=>start(run.level+1),
    sound:()=>{save.mute=!save.mute;persist();audioButtons()}};
  actions[b.dataset.do]?.();beep(490,710,.08)
});
document.addEventListener('keydown',e=>{
  if(mode!=='run')return;
  if(e.code==='Space'||e.key===' '){e.preventDefault();if(!e.repeat){$('swap').classList.add('down');swap()}}
  if(e.key==='Escape'){e.preventDefault();pause()}
  if(/^[1-4]$/.test(e.key)&&!e.repeat)$('apps').children[+e.key-1].click()
});
document.addEventListener('keyup',e=>{if(e.code==='Space')$('swap').classList.remove('down')});
panel.addEventListener('cancel',e=>{e.preventDefault();back()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')pause();else if(mode==='home')home()});
window.addEventListener('blur',()=>{if(mode==='run')pause()});
home()
})();
