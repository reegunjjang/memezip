(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d');
const W = 400, H = 560;
const RIM = 1, TARGET = .965, ZONE = .012, SPILL = 1.012;
const BEST_KEY = 'memezip-ice-cup-pour-best', MUTE_KEY = 'memezip-ice-cup-pour-mute';
// fizz: 거품 팽창 계수, ice: 얼음이 차지하는 틈(뜨기 전 수위가 빨리 오름), floatAt: 얼음이 뜨는 수위
const ROUNDS = [
  {name:'아이스 아메리카노', tip:'몸풀기. 얼음이 뜨면 수위가 느려져요', color:'#5a3018', fizz:0,   ice:.42, floatAt:.62},
  {name:'유자 에이드',       tip:'살짝 거품이 올라와요',               color:'#f2b705', fizz:.35, ice:.42, floatAt:.6},
  {name:'투명 탄산',         tip:'치익! 거품은 늦게 부풀어요',          color:'#a9dcf2', fizz:.85, ice:.40, floatAt:.6},
  {name:'얼음 수북 아메리카노', tip:'얼음 많음. 처음엔 수위가 확 올라요', color:'#4a2612', fizz:0,  ice:.58, floatAt:.78},
  {name:'까만 탄산',         tip:'거품 폭발 주의. 나눠 따르세요',        color:'#2b1208', fizz:1.3, ice:.40, floatAt:.58},
  {name:'자몽 에이드',       tip:'얼음이 늦게 둥실 떠올라요',            color:'#ff6b6b', fizz:.55, ice:.55, floatAt:.82},
  {name:'흔들린 탄산',       tip:'누가 흔들었다. 살살, 아주 살살',       color:'#7bd88f', fizz:1.8, ice:.48, floatAt:.66}
];
const G = {mode:'intro', round:0, total:0, results:[], angle:0, aim:48, holding:false,
  liq:0, foam:0, latent:0, splash:0, settle:0, time:0, poured:false, msg:null, msgAge:0, flow:0, drops:[], cubes:[], shake:0};
let best = +store(BEST_KEY) || 0, muted = store(MUTE_KEY) === '1';

function store(k, v){ try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){ return null; } }

/* ---------- 소리 ---------- */
let ac, master, pourF, pourG, fizzG;
function audio(){
  const AC = window.AudioContext || window.webkitAudioContext;
  if(!AC) return;
  if(!ac){
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : .8; master.connect(ac.destination);
    const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
    const loop = (type, freq, q) => {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(master); s.start(); return [f,g];
    };
    [pourF, pourG] = loop('bandpass', 700, 2.2);
    fizzG = loop('highpass', 5200, .7)[1];
  }
  if(ac.state === 'suspended') ac.resume();
}
function tone(freq, dur, vol, type='sine', delay=0, to){
  if(!ac || muted) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if(to) o.frequency.exponentialRampToValueAtTime(to, t+dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+.01); g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+.05);
}
const sfx = {
  clink(n=4){ for(let i=0;i<n;i++) tone(1900+Math.random()*1800, .09, .09, 'triangle', i*.055+Math.random()*.03); },
  spill(){ tone(320, .5, .25, 'sawtooth', 0, 70); tone(180, .6, .2, 'square', .08, 50); },
  chime(){ [660,880,1100,1320].forEach((f,i)=>tone(f,.35,.14,'sine',i*.09)); },
  meh(){ tone(440,.18,.12,'triangle'); tone(350,.25,.12,'triangle',.14); }
};
function loopSound(){
  if(!ac) return;
  const t = ac.currentTime, on = G.mode === 'play';
  pourG.gain.setTargetAtTime(on ? Math.min(.6, G.flow*2.6) : 0, t, .04);
  pourF.frequency.setTargetAtTime(500 + surface()*1300 + Math.random()*180, t, .05); // 차오를수록 음이 높아짐
  fizzG.gain.setTargetAtTime(on ? Math.min(.22, G.foam*1.3 + G.latent*.9) : 0, t, .08);
}
function setMute(m){
  muted = m; store(MUTE_KEY, m ? '1' : '0');
  if(master) master.gain.value = m ? 0 : .8;
  $('muteBtn').textContent = m ? '🔇' : '🔊'; $('muteBtn').setAttribute('aria-pressed', m);
}

/* ---------- 규칙 ---------- */
const R = () => ROUNDS[G.round];
// 뜨기 전에는 얼음 틈만 채워서 빨리 오르고, 뜬 뒤에는 천천히 오른다
function surface(){
  const r = R(), k = 1 - r.ice, floatLiq = r.floatAt * k;
  return G.liq < floatLiq ? G.liq / k : r.floatAt + (G.liq - floatLiq);
}
function startGame(){
  Object.assign(G, {round:0, total:0, results:[]});
  $('intro').hidden = true; $('end').hidden = true;
  startRound(); sfx.clink(6);
}
function startRound(){
  Object.assign(G, {mode:'play', angle:0, aim:48, holding:false, liq:0, foam:0, latent:0, splash:0,
    settle:0, time:20, poured:false, msg:null, flow:0, drops:[], shake:0});
  const n = Math.round(R().ice*24);
  G.cubes = Array.from({length:n}, (_,i) => ({u:((i*.618)%1)*.8+.1, v:(i+.5)/n, rot:Math.random()*6, s:30+Math.random()*9}));
  hud();
}
function hud(){
  $('roundLabel').textContent = `${G.round+1} / ${ROUNDS.length}`;
  $('drinkLabel').textContent = R().name;
  $('scoreLabel').textContent = G.total;
  $('bestLabel').textContent = best;
  $('serveBtn').disabled = !(G.mode === 'play' && G.poured);
}
function judge(fail){
  if(G.mode !== 'play') return;
  G.mode = 'judged'; G.holding = false; G.flow = 0; G.msgAge = 0;
  const h = surface() + (fail ? 0 : G.foam*.15);
  let score = 0, title, sub;
  if(fail === 'spill'){ title = '넘쳤다!'; sub = '알바생의 눈빛이 느껴진다'; sfx.spill(); G.shake = .5; }
  else if(fail === 'splash'){ title = '얼음이 튀었다!'; sub = '덜 기울이면 안 튀어요'; sfx.spill(); sfx.clink(8); G.shake = .5; }
  else {
    score = Math.max(0, Math.round(100 - Math.max(0, Math.abs(h-TARGET)-ZONE)*450));
    title = score === 100 ? '딱! 완벽' : score >= 85 ? '거의 장인' : score >= 60 ? '무난한 한 잔' : h < TARGET ? '얼음값이 아깝다' : '아슬아슬';
    sub = `채움 ${Math.round(h*100)}%`;
    score >= 85 ? sfx.chime() : sfx.meh(); sfx.clink(3);
  }
  G.total += score;
  G.results.push({name:R().name, score, fail});
  G.msg = {title, sub, score};
  hud();
}
function next(){
  if(G.mode !== 'judged' || G.msgAge < .6) return;
  if(G.round < ROUNDS.length-1){ G.round++; startRound(); sfx.clink(); }
  else finish();
}
function grade(t){
  return t >= 660 ? '편의점이 모셔갈 얼음컵 장인' : t >= 560 ? '눈금 없이 눈금 보는 사람' : t >= 420 ? '야간 알바도 인정한 손목'
    : t >= 250 ? '반 컵의 미학 실천가' : '테이블 닦기 담당';
}
function finish(){
  G.mode = 'end';
  const isNew = G.total > best;
  if(isNew){ best = G.total; store(BEST_KEY, best); }
  $('endKicker').textContent = isNew ? '🎉 최고 기록 경신' : '7잔 완료';
  $('endTitle').textContent = grade(G.total);
  $('endScore').textContent = `${G.total} / 700점`;
  $('endList').replaceChildren(...G.results.map(r => {
    const li = document.createElement('li');
    li.textContent = `${r.name} · ${r.fail === 'spill' ? '넘침' : r.fail === 'splash' ? '얼음 튐' : r.score+'점'}`; return li;
  }));
  $('end').hidden = false; sfx.chime(); hud();
}

function update(dt){
  G.shake = Math.max(0, G.shake-dt);
  if(G.mode === 'judged') G.msgAge += dt;
  const goal = G.mode === 'play' && G.holding ? G.aim : 0;
  G.angle += Math.max(-170*dt, Math.min(115*dt, goal - G.angle));
  G.drops = G.drops.filter(d => (d.t -= dt) > 0);
  for(const d of G.drops){ d.x += d.vx*dt; d.y += d.vy*dt; d.vy += 700*dt; }
  if(G.mode !== 'play') return;

  G.flow = G.angle > 18 ? Math.pow((G.angle-18)/72, 1.5) * .46 : 0;
  const r = R(), add = G.flow*dt;
  if(add > 0){
    G.poured = true; G.liq += add;
    G.latent += add * r.fizz * (.35 + G.angle/90);
    if(G.angle > 60){
      const force = (G.angle-60)/30;
      G.splash += force*dt*(surface() < .5 ? 1.5 : 1);
      if(Math.random() < force*dt*30) drop('#dff4ff', 4);
      if(Math.random() < dt*8) sfx.clink(1);
    }
  }
  if(!(G.angle > 60)) G.splash = Math.max(0, G.splash - dt*.35);
  // 탄산: 잠복 거품이 늦게 부풀고, 천천히 꺼지며 일부만 음료로 돌아온다
  const rise = G.latent * Math.min(1, dt*2.6);
  G.latent -= rise; G.foam += rise*.9;
  const pop = G.foam * Math.min(1, dt*1.25);
  G.foam -= pop; G.liq += pop*.08;

  if(G.poured){
    G.time -= dt;
    const quiet = !G.holding && G.flow === 0 && G.latent < .006 && G.foam < .02;
    G.settle = quiet ? G.settle + dt : 0;
  }
  if(surface() + G.foam > SPILL){
    for(let i=0;i<26;i++) drop(r.color, 6);
    judge('spill');
  } else if(G.splash >= 1) judge('splash');
  else if(G.settle > 1.1 || G.time <= 0) judge();
  $('serveBtn').disabled = !(G.mode === 'play' && G.poured);
}
function drop(c, s){
  G.drops.push({x:cupX(.5)+(Math.random()-.5)*150, y:levelY(Math.min(1,surface()+G.foam)), vx:(Math.random()-.5)*260, vy:-120-Math.random()*220, t:.7, c, s});
}

/* ---------- 그리기 ---------- */
const CUP = {cx:185, top:200, bot:500, tw:200, bw:140};
const levelY = h => CUP.bot - (CUP.bot-CUP.top)*h;
const halfW = y => (CUP.bw + (CUP.tw-CUP.bw)*(CUP.bot-y)/(CUP.bot-CUP.top))/2;
const cupX = u => CUP.cx - CUP.tw/2 + CUP.tw*u;
function cupPath(c){
  c.beginPath();
  c.moveTo(CUP.cx-CUP.tw/2, CUP.top); c.lineTo(CUP.cx-CUP.bw/2, CUP.bot);
  c.quadraticCurveTo(CUP.cx, CUP.bot+16, CUP.cx+CUP.bw/2, CUP.bot); c.lineTo(CUP.cx+CUP.tw/2, CUP.top);
}
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function text(c, s, x, y, size, color='#14213d', align='center', weight=800){
  c.fillStyle = color; c.textAlign = align; c.font = `${weight} ${size}px system-ui,"Noto Sans KR",sans-serif`; c.fillText(s,x,y);
}
let view = {s:1, x:0, y:0};
function resize(){
  const d = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if(!w || !h) return;
  if(cv.width !== Math.round(w*d) || cv.height !== Math.round(h*d)){ cv.width = Math.round(w*d); cv.height = Math.round(h*d); }
  const s = Math.min(w/W, h/H);
  view = {s:s*d, x:(w-W*s)/2*d, y:(h-H*s)/2*d};
}
function draw(now){
  resize();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle = '#e8f6ff'; ctx.fillRect(0,0,cv.width,cv.height);
  const sx = G.shake ? (Math.random()-.5)*14*G.shake : 0;
  ctx.setTransform(view.s,0,0,view.s,view.x+sx*view.s,view.y);
  // 편의점 테이블
  ctx.fillStyle = '#d99a5b'; ctx.fillRect(-800,508,2000,800);
  ctx.fillStyle = '#b97a3f'; ctx.fillRect(-800,508,2000,7);
  const r = R(), h = surface(), y = levelY(Math.min(h,1.01));

  ctx.save(); cupPath(ctx); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fill(); ctx.clip();
  if(G.liq > 0){ ctx.fillStyle = r.color; ctx.globalAlpha = .84; ctx.fillRect(0,y,W,W); ctx.globalAlpha = 1; }
  const floating = h >= r.floatAt;
  for(const c of G.cubes){
    const pile = c.v*r.floatAt; // 컵 바닥에 쌓인 높이
    const lift = floating ? (h - r.floatAt)*(.35+c.v*.65) : 0;
    const bob = floating ? Math.sin(now/260 + c.rot*3)*2.5 : 0;
    const cy = Math.min(levelY(pile+lift)+bob, CUP.bot-c.s*.4), hw = halfW(cy)-c.s*.55;
    ctx.save(); ctx.translate(CUP.cx + (c.u-.5)*2*hw, cy); ctx.rotate(c.rot + (floating ? Math.sin(now/500+c.rot)*.08 : 0));
    rr(ctx,-c.s/2,-c.s/2,c.s,c.s,8); ctx.fillStyle = 'rgba(220,244,255,.55)'; ctx.fill();
    ctx.strokeStyle = 'rgba(80,150,190,.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(-c.s/3,-c.s/3,c.s/4,5); ctx.restore();
  }
  if(G.foam > .004){
    const fy = levelY(h+G.foam);
    ctx.fillStyle = 'rgba(255,246,222,.95)'; ctx.fillRect(0,fy,W,y-fy);
    for(let i=0;i<22;i++){ ctx.beginPath(); ctx.arc(80+i*10, fy+Math.sin(now/90+i*2)*2.5, 5+(i*7)%4, 0, 7); ctx.fill(); }
  }
  if(r.fizz && G.liq > 0){
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for(let i=0;i<14*r.fizz;i++){ const yy = CUP.bot - ((now*.06 + i*53)%Math.max(1,CUP.bot-y)); ctx.beginPath(); ctx.arc(120+(i*37)%135, yy, 1.5+i%3, 0, 7); ctx.fill(); }
  }
  ctx.restore();

  // 목표 띠와 컵
  const zy = levelY(TARGET+ZONE), zh = levelY(TARGET-ZONE)-zy;
  ctx.fillStyle = 'rgba(255,212,59,.6)'; ctx.fillRect(CUP.cx-CUP.tw/2-16, zy, CUP.tw+32, zh);
  text(ctx,'딱 여기', CUP.cx-CUP.tw/2-20, zy+zh, 13, '#8a6100', 'right');
  cupPath(ctx); ctx.strokeStyle = '#5aa9d6'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = '#e5484d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(CUP.cx-CUP.tw/2-7, levelY(RIM)); ctx.lineTo(CUP.cx+CUP.tw/2+7, levelY(RIM)); ctx.stroke();

  // 병과 물줄기
  const mx = 262, my = 126;
  if(G.flow > 0){
    const endY = Math.max(my+20, levelY(Math.min(1,h+G.foam)));
    ctx.strokeStyle = r.color; ctx.lineWidth = 3 + G.flow*34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mx,my); ctx.quadraticCurveTo(232, my+6, 225+Math.sin(now/40)*2, endY); ctx.stroke(); ctx.lineCap = 'butt';
  }
  ctx.save(); ctx.translate(mx,my); ctx.rotate(-(42+G.angle)*Math.PI/180);
  ctx.fillStyle = '#14213d'; rr(ctx,-12,-6,24,16,3); ctx.fill();
  rr(ctx,-28,18,56,104,14); ctx.fillStyle = r.color; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#14213d'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillRect(-13,8,26,12); ctx.fillRect(-26,52,52,38);
  text(ctx, r.fizz >= .8 ? '탄산' : r.fizz ? '에이드' : '커피', 0, 76, 14);
  ctx.restore();

  for(const d of G.drops){ ctx.fillStyle = d.c; ctx.strokeStyle = '#4a90b8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(d.x,d.y,d.s,0,7); ctx.fill(); ctx.stroke(); }

  // 안내, 게이지
  text(ctx, r.tip, W/2, 28, 17);
  text(ctx, `⏱ ${Math.max(0,Math.ceil(G.time))}초`, 14, 56, 15, G.time < 6 ? '#e5484d' : '#14213d', 'left');
  const gx = 364, gt = 258, gh = 232, p = a => gt+gh - (a-20)/65*gh;
  ctx.fillStyle = '#fff'; rr(ctx,gx-10,gt,20,gh,10); ctx.fill();
  ctx.fillStyle = 'rgba(229,72,77,.35)'; ctx.fillRect(gx-10,gt,20,p(60)-gt);
  ctx.fillStyle = '#1f7a5a'; if(G.angle > 20) ctx.fillRect(gx-6,p(G.angle),12,gt+gh-p(G.angle));
  ctx.fillStyle = '#14213d'; ctx.fillRect(gx-17,p(G.aim)-3,34,6);
  text(ctx, `${Math.round(G.aim)}°`, gx, gt-12, 17); text(ctx, '기울기', gx, gt+gh+18, 12);
  if(G.splash > 0){ text(ctx,'얼음 튐!',48,230,13,'#e5484d'); ctx.fillStyle='#fff'; ctx.fillRect(20,240,56,10); ctx.fillStyle='#e5484d'; ctx.fillRect(20,240,56*Math.min(1,G.splash),10); }
  if(G.mode === 'play'){
    const s = !G.poured ? '꾹 눌러서 따르기' : G.holding ? '위·아래로 끌면 기울기 조절' : G.settle > 0 ? `서빙 중… ${'●'.repeat(Math.min(3,1+Math.floor(G.settle*3)))}` : '거품 꺼지는 중… 더 따라도 돼요';
    text(ctx, s, W/2, 543, 16);
  }
  if(G.mode === 'judged' && G.msg){
    ctx.fillStyle = 'rgba(20,33,61,.93)'; rr(ctx,45,56,310,142,18); ctx.fill();
    text(ctx, G.msg.title, W/2, 98, 30, '#ffd43b');
    text(ctx, G.msg.sub, W/2, 127, 16, '#fff', 'center', 500);
    text(ctx, `+${G.msg.score}점`, W/2, 156, 24, '#fff');
    text(ctx, G.round < 6 ? '탭 / Space → 다음 잔' : '탭 / Space → 결과 보기', W/2, 184, 14, '#9fd8c0');
  }
}

/* ---------- 인증서 ---------- */
function certificate(){
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  x.fillStyle = '#fff8ec'; x.fillRect(0,0,1080,1350);
  x.strokeStyle = '#1f7a5a'; x.lineWidth = 24; x.strokeRect(36,36,1008,1278);
  x.strokeStyle = '#ffd43b'; x.lineWidth = 8; x.strokeRect(68,68,944,1214);
  text(x,'얼음컵 따르기 인증서',540,200,76);
  text(x,'위 사람은 편의점 7잔 챌린지에서',540,285,36,'#14213d','center',500);
  text(x,`${G.total}점`,540,470,170,'#1f7a5a');
  text(x,'700점 만점',540,530,32,'#666','center',500);
  text(x,grade(G.total),540,640,54);
  G.results.forEach((r,i) => {
    const y = 745 + i*62;
    text(x,`${i+1}. ${r.name}`,190,y,34,'#14213d','left',600);
    text(x, r.fail === 'spill' ? '넘침' : r.fail === 'splash' ? '얼음 튐' : `${r.score}점`, 890, y, 34, r.fail ? '#e5484d' : '#1f7a5a', 'right');
  });
  const d = new Date();
  text(x,`${d.getFullYear()}. ${d.getMonth()+1}. ${d.getDate()}.`,540,1195,32,'#666','center',500);
  text(x,'memezip.me · 넘치지 않게 딱 채우기',540,1248,32,'#1f7a5a');
  return c;
}
function save(){
  certificate().toBlob(b => {
    const a = document.createElement('a'), u = URL.createObjectURL(b);
    a.href = u; a.download = 'icecup-certificate.png'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }, 'image/png');
}

/* ---------- 입력 ---------- */
const setAim = a => { G.aim = Math.max(25, Math.min(85, a)); };
let pid = null, lastY = 0;
function press(){ audio(); if(G.mode === 'judged') next(); else if(G.mode === 'play'){ G.holding = true; G.settle = 0; } }
function release(){ G.holding = false; pid = null; }
cv.addEventListener('pointerdown', e => {
  if(e.button > 0 || pid !== null) return;
  e.preventDefault(); pid = e.pointerId; lastY = e.clientY;
  try{ cv.setPointerCapture(pid); }catch(_){}
  press();
});
cv.addEventListener('pointermove', e => { if(e.pointerId === pid && G.holding){ setAim(G.aim + (lastY-e.clientY)*.35); lastY = e.clientY; } });
for(const t of ['pointerup','pointercancel','lostpointercapture']) cv.addEventListener(t, e => { if(e.pointerId === pid) release(); });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  if(e.code === 'KeyM'){ audio(); setMute(!muted); return; }
  if(e.code === 'KeyR' && G.mode !== 'intro'){ startGame(); return; }
  const onButton = e.target.tagName === 'BUTTON';
  if(e.code === 'Space' && !onButton){ e.preventDefault(); if(!e.repeat) press(); }
  else if(e.code === 'ArrowUp' || e.code === 'ArrowRight'){ e.preventDefault(); setAim(G.aim+3); }
  else if(e.code === 'ArrowDown' || e.code === 'ArrowLeft'){ e.preventDefault(); setAim(G.aim-3); }
  else if(e.code === 'Enter' && !onButton && G.mode === 'play' && G.poured) judge();
});
addEventListener('keyup', e => { if(e.code === 'Space') G.holding = false; });
addEventListener('blur', release);
document.addEventListener('visibilitychange', () => { if(document.hidden){ release(); if(ac) ac.suspend(); } else if(ac) ac.resume(); });
const on = (id, f) => $(id).addEventListener('click', e => { audio(); e.currentTarget.blur(); f(); });
on('startBtn', startGame); on('retryBtn', startGame); on('restartBtn', startGame); on('saveBtn', save);
on('muteBtn', () => setMute(!muted));
on('serveBtn', () => { if(G.poured) judge(); });

let prev = performance.now();
function frame(now){
  let left = Math.max(0, Math.min(.25, (now-prev)/1000)); prev = now; // 느린 기기에서도 실제 시간대로 진행
  while(!document.hidden && left > 0){ const dt = Math.min(1/60, left); update(dt); left -= dt; }
  loopSound(); draw(now);
  requestAnimationFrame(frame);
}
setMute(muted); hud(); requestAnimationFrame(frame);
// 검증용 읽기 전용 상태
window.__state = () => ({mode:G.mode, round:G.round, total:G.total, level:surface(), foam:G.foam, latent:G.latent, angle:G.angle, aim:G.aim, splash:G.splash, best, muted, results:G.results.map(r=>({...r}))});
})();
