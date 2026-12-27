'use strict';
(() => {
const $ = id => document.getElementById(id);
const main = $('screen'), modal = $('modal');
const storage = 'ticket-war.01';
let profile = {best:[], streak:0, mute:false}, stored = true;
try {
  const old = JSON.parse(localStorage.getItem(storage));
  if (Array.isArray(old?.best)) {
    profile.best = old.best.slice(0,10).map(x=>Number.isFinite(x)&&x>0?x:null);
    profile.mute = !!old.mute;
    profile.streak = Number.isSafeInteger(old.streak)?old.streak:0;
  }
} catch { stored = false; }
function save() {
  try { localStorage.setItem(storage,JSON.stringify(profile)); }
  catch { stored = false; notify('이 창에서만 기록을 유지해요'); }
}
let toast, resultReady=0;
function notify(text) {
  clearTimeout(toast);$('notice').textContent=text;
  toast=setTimeout(()=>$('notice').textContent='',2100);
}
let ctx;
function beep(hz=590,ms=65,type='square'){
  if(profile.mute)return;
  try{
    ctx ??= new (window.AudioContext||window.webkitAudioContext)();
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    const osc=ctx.createOscillator(), gain=ctx.createGain(), t=ctx.currentTime;
    osc.type=type;osc.frequency.value=hz;
    gain.gain.setValueAtTime(.047,t);gain.gain.exponentialRampToValueAtTime(.0001,t+ms/1000);
    osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+ms/1000+.01);
  }catch{}
}
const paths={
 cup:'M5 2h14v2h4v7h-2v2h-4v2h-3v4h4v3H6v-3h4v-4H7v-2H3v-2H1V4h4zm0 5H3v3h2zm16 0h-2v3h2z',
 sound:'M1 9h5V7h3V5h2V3h2v18h-2v-2H9v-2H6v-2H1zm15-2h2v2h1v6h-1v2h-2V7zm3-4h2v2h2v14h-2v2h-2v-3h2V6h-2z',
 mute:'M1 9h5V7h3V5h2V3h2v18h-2v-2H9v-2H6v-2H1zm14-1h2v2h2V8h2V6h2v4h-2v4h2v4h-2v-2h-2v-2h-2v2h-2v-4h2v-2h-2z',
 play:'M4 2h3v2h3v2h3v2h3v2h4v4h-4v2h-3v2h-3v2H7v2H4z',
 home:'M1 10h3V7h3V4h3V2h4v2h3v3h3v3h3v3h-3v9h-6v-7h-4v7H4v-9H1z',
 down:'M10 1h4v10h4v3h-3v3h-2v2h-2v-2H9v-3H6v-3h4zM2 16h3v4h14v-4h3v7H2z',
 infinity:'M1 8h2V6h6v2h2v2h2V8h2V6h6v2h2v8h-2v2h-6v-2h-2v-2h-2v2H9v2H3v-2H1zm3 1v6h4v-2h2v-2H8V9zm16 0h-4v2h-2v2h2v2h4z'
};
const icon = key=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${paths[key]}"/></svg>`;
const pad = x => String(x).padStart(2,'0');
const pick = a=>a[Math.floor(Math.random()*a.length)];
function shuffle(a){
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
const names=['월요일 공강 입문','옥상 첫 단독 공연','출석만 해도 만점','별똥별 여름 축제','점심 낮잠 실습','고양이 밴드 첫 투어','금요일 공강의 기술','한밤의 앙코르','졸업 필수 마지막 분반','우주 최후의 막공'];
const steps=['새로고침','보안문자','연석 잡기','결제 연타'];
const cleared=()=>profile.best.filter(Boolean).length;
const next=()=>Math.min(10,cleared()+1);
let page='home', level=next(), endless=false, cfg, current, pausedAt=null, endAt, totalStart, frame, result, seatState;
let attempts=0, delta, code, typed, payCount, countTick;
const active=()=>page==='play';
const title=()=>names[(level-1)%names.length];
const isClass=()=>level%2===1;
const label=()=>endless?'무한 '+level+'회차':'STAGE '+pad(level);
function rules(){
  const n=Math.min(13,level+(endless?2:0));
  return {
    window:[0,1500,1200,1050,900,790,670,570,470,380,300,270,240,210][n],
    length:3+Math.floor((n-1)/3), codeTime:Math.max(5400,10500-n*380),
    cols:n<=3?6:7,rows:n<=2?4:n<7?5:6,pairs:n<=3?5:n<=7?4:n<=10?3:2,
    seatTime:Math.max(3700,10100-n*500),speed:Math.max(640,1900-n*106),
    taps:5+n, payTime:Math.max(3800,5500-n*130)
  };
}
function header(){
  const atHome=page==='home';
  $('record').innerHTML=atHome?icon('cup')+'클리어 '+cleared()+' / 10':icon('home')+'처음으로';
  $('record').setAttribute('aria-label',atHome?'단계별 기록 보기':'처음으로');
  $('sound').innerHTML=icon(profile.mute?'mute':'sound');
  $('sound').setAttribute('aria-label',profile.mute?'소리 켜기':'소리 끄기');
  $('sound').setAttribute('aria-pressed',String(!profile.mute));
}
function draw(newPage,html){
  cancelAnimationFrame(frame);
  // Disregard the last few taps of a payment burst on the result screen.
  resultReady=(newPage==='win'||newPage==='fail')?performance.now()+420:0;
  page=newPage;main.dataset.page=page;header();
  main.innerHTML=page==='home'?html:`<section class="box ${active()?'':'enter'}">${html}</section>`;
  main.focus({preventScroll:true});
  if(window.scrollY)window.scrollTo(0,0);
}
function home(){
  endless=false;level=next();attempts=0;
  draw('home',`<section class="enter" data-enter>
    <h1><span>수강신청 · 콘서트 티켓팅</span>0.01초 전쟁</h1>
    <div class="hero" role="img" aria-label="컴퓨터 앞에서 연타하는 고양이"></div>
    <div class="menu">
    <button class="primary" id="campaign">${icon('play')}캠페인 시작<small>STAGE 01~10</small></button>
    <button class="second" id="infinite">${icon('infinity')}무한 모드<small>최고 ${profile.streak}연승</small></button>
    </div><div class="hint">${stored?'정각에 새로고침하고 연석 두 자리를 잡아라!':'저장 공간이 꺼져 있어요. 이 창에서만 기록해요.'}</div>
    </section>`);
}
function lobby(infinite=false,stage=next()){
  endless=infinite;level=stage;cfg=rules();
  draw('lobby',`<div class="eyebrow">${endless?'ENDLESS':'CAMPAIGN'}</div>
   <h2>${endless?'어디까지 연승할까?':'스테이지 선택'}</h2>
   ${endless?`<img src="cat0.png" class="resultCat" alt=""><p class="sub">한 번만 놓쳐도 처음부터!<br>난이도는 11회차까지 올라가요.</p><p class="mint">최고 기록 · ${profile.streak}연승</p>`:
     `<div class="map">${names.map((v,i)=>`<button data-stage="${i+1}" class="${level===i+1?'gold':profile.best[i]?'done':''}" aria-label="${i+1}단계 ${v}" aria-pressed="${level===i+1}" ${i+1>next()?'disabled':''}>${pad(i+1)}<small>${profile.best[i]?profile.best[i].toFixed(2)+'초':i+1>next()?'잠김':'도전'}</small></button>`).join('')}</div>`}
   <div class="mission"><p class="mint">${label()} · ${isClass()?'수강신청':'콘서트'}</p><h3>${title()}</h3>
   <p class="sub">10시 정각부터 <strong>${(cfg.window/1000).toFixed(2)}초</strong> 안에 새로고침</p>
   <p class="sub">문자 ${cfg.length}개 · 연석 2칸 · 모의 결제 ${cfg.taps}번</p></div>
   <button class="primary" id="start">${icon('play')}${endless?'무한 도전':level+'단계 시작'}</button>`);
}
function shell(i,html){
  current=i;
  draw('play',`<div class="topline">${label()}<b>${title()}</b></div>
   <div class="steps">${steps.map((v,j)=>`<span class="${i===j?'now':i>j?'past':''}">${v}</span>`).join('')}</div>
   ${html}<div class="feedback" id="feedback" role="status"></div>`);
}
function feedback(text,warn=false){
  const node=$('feedback');node.classList.toggle('alert',warn);node.textContent=text;
  if(warn)beep(130,120,'sawtooth');
}
const meter=`<div class="timer"><div><i id="bar"></i></div><span id="left"></span></div>`;
function start(){
  cfg=rules();countTick=4;
  shell(0,`<h2>10시 정각에 새로고침!</h2><p class="sub">10:00:00.00부터 ${(cfg.window/1000).toFixed(2)}초 안에 눌러요.</p>
    <div id="clock"></div><p class="sub">게임 서버 시각</p>
    <button class="primary" id="refresh">새로고침</button>`);
  feedback('클릭 또는 스페이스 · 미리 누르면 실패');
  totalStart=performance.now()+3000;
  endAt=totalStart+cfg.window;
  tick();
}
const timeLimit=()=>[0,cfg.codeTime,cfg.seatTime,cfg.payTime][current];
function runTimer(){
  endAt=performance.now()+timeLimit();tick();
}
function timeout(){
  fail(['정각이 지나갔어요','보안문자 시간 초과','연석 매진!','결제창이 닫혔어요'][current],
    ['10시가 되면 바로 새로고침을 눌러요.','색과 기울기는 무시하고 왼쪽부터 입력해요.','같은 줄에서 나란한 민트색 두 칸을 눌러요.','결제 버튼이나 스페이스를 여러 번 눌러요.'][current]);
}
function tick(){
  if(!active()||pausedAt!==null)return;
  const now=performance.now(),left=endAt-now;
  if(left<=0){timeout();return;}
  if(current===0){
    const ms=now-totalStart, h=Math.floor((36000000+ms)/10);
    const c=$('clock');
    c.textContent=pad(Math.floor(h/360000))+':'+pad(Math.floor(h/6000)%60)+':'+pad(Math.floor(h/100)%60)+'.'+pad(h%100);
    const beat=Math.ceil(-ms/1000);
    if(beat<countTick&&beat>=0){
      countTick=beat;beep(beat?410:950,beat?80:180);
      if(!beat){c.classList.add('go');$('refresh').classList.add('go');feedback('지금!');}
    }
  }else{
    $('left').textContent=(left/1000).toFixed(2)+'초';
    $('bar').style.transform='scaleX('+(left/timeLimit())+')';
    if(left<1500)$('bar').style.background='var(--peach)';
    if(current===2&&now>=seatState.swapAt)steal(now);
  }
  frame=requestAnimationFrame(tick);
}
function refresh(){
  delta=performance.now()-totalStart;
  if(delta<0){fail('너무 빨랐어요!',`정각보다 ${(Math.ceil(-delta/10)/100).toFixed(2)}초 빨랐어요. 민트색이 되면 눌러요.`);return;}
  if(delta>=cfg.window){timeout();return;}
  beep(850);typed=0;
  const pool=shuffle([...'23456789ABCDEFGHJKMNPQRTUVWXY']).slice(0,8);
  code=shuffle([...pool]).slice(0,cfg.length);
  shell(1,`<h2>보안문자를 순서대로!</h2>${meter}
   <div class="code">${code.map(k=>`<span>${k}</span>`).join('')}</div>
   <div class="keypad">${pool.map(k=>`<button data-key="${k}">${k}</button>`).join('')}</div>`);
  feedback('버튼 또는 키보드로 입력 · 오답은 1초 차감');runTimer();
}
function typeKey(key){
  if(code[typed]!==key){
    endAt-=1000;feedback('오타! 1초 차감 · 같은 글자부터 다시',true);
    if(performance.now()>=endAt)timeout();
    return;
  }
  document.querySelectorAll('.code span')[typed++].className='used';
  beep(520+typed*70);feedback(typed+' / '+code.length+' 입력');
  if(typed===code.length)seats();
}
const adjacent=(a,b)=>Math.abs(a-b)===1&&Math.floor(a/cfg.cols)===Math.floor(b/cfg.cols);
const seatName=i=>String.fromCharCode(65+Math.floor(i/cfg.cols))+(i%cfg.cols+1);
function seats(){
  const count=cfg.cols*cfg.rows, open=new Set();
  const rows=shuffle(Array.from({length:cfg.rows},(_,i)=>i));
  for(let j=0;j<Math.min(cfg.pairs,cfg.rows);j++){
    const first=rows[j]*cfg.cols+Math.floor(Math.random()*(cfg.cols-1));
    open.add(first);open.add(first+1);
  }
  for(let j=0;j<cfg.rows;j++)open.add(j*cfg.cols+Math.floor(Math.random()*cfg.cols));
  shell(2,`<h2>가로로 붙은 두 자리!</h2>${meter}
   <p class="sub"><span class="mint">민트색은 빈자리</span> · <span class="alert">! 곧 선점돼요</span></p>
   <div class="stage">${isClass()?'칠판':'무대'}</div><div class="seats" style="--cols:${cfg.cols}">${Array.from({length:count},(_,i)=>`<button data-seat="${i}"></button>`).join('')}</div>`);
  seatState={open,selected:-1,risk:-1,buttons:Array.from(document.querySelectorAll('[data-seat]'))};
  steal(performance.now());feedback('두 칸 클릭 또는 방향키 + 스페이스');runTimer();
}
function paintSeats(){
  const {open,selected,risk,buttons}=seatState;
  buttons.forEach((b,i)=>{
    b.className=!open.has(i)?'taken':i===selected?'picked':i===risk?'risk':'free';
    b.dataset.icon=!open.has(i)?'×':i===selected?'✓':i===risk?'!':'';
    b.setAttribute('aria-label',seatName(i)+' '+(!open.has(i)?'선점':i===selected?'선택':i===risk?'곧 선점':'빈자리'));
  });
}
function steal(now){
  const s=seatState,a=s.open;
  if(s.risk!==-1){
    a.delete(s.risk);
    if(s.selected===s.risk){s.selected=-1;feedback('이선좌! 이미 선택된 좌석이에요.',true);}
  }
  // Only threaten a seat when at least one complete pair will remain.
  const viable=[...a].filter(x=>[...a].some(y=>x!==y&&x!==y+1&&a.has(y+1)&&adjacent(y,y+1)));
  s.risk=viable.length?pick(viable):-1;
  s.swapAt=now+cfg.speed;paintSeats();
}
function choose(i){
  const s=seatState,now=performance.now();
  if(now>=s.swapAt)steal(now);
  if(!s.open.has(i)){feedback('이선좌! 이미 선택된 좌석이에요.',true);return;}
  if(s.selected>=0&&adjacent(s.selected,i)){
    const first=Math.min(s.selected,i);
    s.pair=seatName(first)+' · '+seatName(first+1);
    beep(960);payCount=0;
    shell(3,`<h2>결제 버튼을 연타해요!</h2>${meter}<p class="sub">${s.pair} 확보 · 실제 결제 없음</p>
    <button class="primary" id="pay"><strong id="count">${cfg.taps}</strong>결제 연타</button>`);
    feedback('클릭 또는 스페이스 · 꾹 누르기는 안 돼요');runTimer();return;
  }
  if(s.selected===i){s.selected=-1;feedback('선택 취소 · 가로 두 칸을 골라요');}
  else{
    s.selected=i;
    const valid=[i+1,i-1].some(j=>s.open.has(j)&&adjacent(i,j));
    feedback(valid?seatName(i)+' 선택 · 바로 옆자리도 눌러요!':'옆자리가 없어요. 다른 자리를 골라요!',!valid);
  }
  paintSeats();beep(630);
}
function pay(){
  payCount++;beep(330+payCount*36,65);
  $('count').textContent=cfg.taps-payCount;
  if(payCount===cfg.taps)win();
}
function fail(reason,desc){
  attempts++;beep(126,330,'sawtooth');
  draw('fail',`<div class="eyebrow">${label()} · ${steps[current]}</div><h2>${reason}</h2>
   <img src="cat0.png" class="resultCat" alt=""><p class="sub">${desc}</p>
   <div class="mission">${endless?`이번 기록 ${level-1}연승 · 최고 ${profile.streak}연승`:`${level}단계 · ${attempts}번째 실패<br><strong>${attempts>=3?'고양이도 손목 한번 털고 갑니다.':'새로고침은 공짜니까요.'}</strong>`}</div>
   <div class="actions"><button id="retry" class="primary">${endless?'1회차부터 다시 도전':'같은 단계 다시 도전'}</button>
    <button id="back">${endless?'처음으로':'스테이지 선택'}</button></div>`);
}
function win(){
  const seconds=(performance.now()-totalStart)/1000;
  const best=profile.best[level-1],record=endless?level>profile.streak:!best||best>seconds;
  if(endless)profile.streak=Math.max(profile.streak,level);
  else if(record)profile.best[level-1]=seconds;
  save();
  const final=!endless&&level===10;
  result={title:title(),label:label(),kind:isClass()?'수강신청':'콘서트',pair:seatState.pair,elapsed:seconds.toFixed(2),delay:(Math.floor(delta/10)/100).toFixed(2),level,stamp:endless?level+'연승':final?'전 단계 클리어':level+'단계 성공'};
  beep(1130,260,'triangle');
  draw('win',`<div class="eyebrow">${endless?level+'연승':label()+' CLEAR'}${record?' · 개인 최고':''}</div>
   <h2>${final?'10단계 모두 정복!':isClass()?'수강신청 성공!':'티켓팅 성공!'}</h2>
   <img src="cat1.png" class="resultCat" alt="">
   <div class="ticket"><h3>${result.title}</h3><p>${result.kind} · ${result.pair} 연석</p>
    <div class="stats"><div><small>정각 오차</small>+${result.delay}초</div><div><small>총 소요 시간</small>${result.elapsed}초</div></div></div>
    <div class="actions"><button id="next" class="primary">${icon('play')}${endless?'다음 회차':final?'무한 모드로':'다음 단계'}</button>
    <button id="download" class="second">${icon('down')}성공 티켓 PNG 저장</button>
    <button id="back">${endless?'처음으로':'스테이지 선택'}</button></div>`);
}

function pause(quit=false){
  if(modal.open)return;
  if(active()){pausedAt=performance.now();cancelAnimationFrame(frame);}
  modal.innerHTML=quit?`<h2 id="modalTitle">이번 판을 끝낼까요?</h2><p class="sub">현재 시도는 취소돼요. 최고 기록은 남아요.</p>
  <div class="actions"><button class="primary" id="resume">계속하기</button><button id="quit">처음으로</button></div>`:
  `<h2 id="modalTitle">${active()?'잠깐 멈춤':'게임 방법'}</h2>
  <ol><li><strong>새로고침</strong> · 게임 시계가 10시가 되면 누르세요. 일찍 누르면 바로 실패해요.</li>
  <li><strong>보안문자</strong> · 왼쪽부터 글자 버튼을 누르거나 키보드로 쳐요. 틀리면 1초 차감!</li>
  <li><strong>연석</strong> · 가로로 붙은 민트색 두 칸을 골라요. 느낌표가 뜨면 곧 다른 사람이 가져가요.</li>
  <li><strong>결제</strong> · 남은 횟수만큼 연타! 실제 결제는 없어요.</li></ol>
  <p class="sub">스페이스로 새로고침과 연타, 방향키와 스페이스로 좌석 선택, Esc로 일시정지</p>
  <div class="actions"><button class="primary" id="resume">${active()?'계속하기':'확인'}</button></div>`;
  modal.showModal();
}
function resume(quit=false){
  modal.close();
  main.focus({preventScroll:true});
  if(quit){pausedAt=null;home();return;}
  if(pausedAt!==null){
    const d=performance.now()-pausedAt;
    pausedAt=null;endAt+=d;totalStart+=d;
    if(current===2)seatState.swapAt+=d;
    tick();
  }
}
modal.oncancel=e=>{e.preventDefault();resume();};
function valid(){
  if(!active()||pausedAt!==null)return false;
  if(performance.now()>=endAt){timeout();return false;}
  return true;
}
function toggle(){
  profile.mute=!profile.mute;save();header();beep();
  if(active())main.focus({preventScroll:true});
}
const actions={
  guide:()=>pause(),record:()=>active()?pause(true):page==='home'?lobby():home(),sound:toggle,
  campaign:()=>lobby(),infinite:()=>lobby(true,1),start,
  refresh:()=>{if(valid()&&current===0)refresh();},
  pay:()=>{if(valid()&&current===3)pay();},
  retry:()=>{if(endless)level=1;start();},
  back:()=>{if(endless)home();else lobby(false,level);},
  next:()=>{attempts=0;if(!endless&&level===10)lobby(true,1);else{level++;start();}},
  download:()=>window.exportTicket({...result}).then(()=>notify('티켓 PNG 저장 요청 완료')).catch(()=>notify('저장 실패 · 다시 시도해 주세요')),
  resume:()=>resume(),quit:()=>resume(true)
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled||!b.isConnected)return;
  if(main.contains(b)&&performance.now()<resultReady)return;
  if(b.id in actions&&b.id){
    if(!['sound','pay','refresh'].includes(b.id))beep();
    actions[b.id]();
  }else if(b.dataset.stage){
    attempts=0;beep();lobby(false,Number(b.dataset.stage));
  }else if(valid()){
    if(current===1&&b.dataset.key)typeKey(b.dataset.key);
    if(current===2&&b.dataset.seat!==undefined)choose(Number(b.dataset.seat));
  }
});
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return;
  const key=e.key,action=key===' '||key==='Enter';
  if(e.repeat&&(action||/^[a-z0-9]$/i.test(key))){e.preventDefault();return;}
  if(modal.open)return;
  if(key==='Escape'){e.preventDefault();if(active())pause();else home();return;}
  if(!active()){
    if(action&&page==='win'&&key===' '&&e.target===main){e.preventDefault();return;}
    if(action&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();main.querySelector('.primary')?.click();}
    return;
  }
  if(!valid())return;
  if(current===1){
    const input=/^Key[A-Z]$/.test(e.code)?e.code.slice(-1):key.toUpperCase();
    if(/^[A-Z0-9]$/.test(input)){e.preventDefault();typeKey(input);return;}
  }
  if(current===2&&key.startsWith('Arrow')){
    e.preventDefault();
    const s=seatState,idx=s.buttons.indexOf(document.activeElement);
    const move={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cfg.cols,ArrowDown:cfg.cols}[key];
    const dest=idx<0?0:Math.max(0,Math.min(s.buttons.length-1,idx+move));
    s.buttons[dest].focus({preventScroll:true});return;
  }
  if(action){
    if(e.target.closest('header')&&e.target.matches(':focus-visible'))return;
    e.preventDefault();
    if(current===0)refresh();
    else if(current===3)pay();
    else if(e.target instanceof HTMLButtonElement&&main.contains(e.target))e.target.click();
    else if(current===2)seatState.buttons[0].focus();
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active()&&!modal.open)pause();});
home();
})();

