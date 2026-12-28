'use strict';
(() => {
const $ = id => document.getElementById(id);
const cv = $('game'), g = cv.getContext('2d');
const W = 720, H = 900, FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR","Noto Sans KR",sans-serif';
const TIP_X = 300, NEEDLE_X = 470, BEST_KEY = 'threadNeedle.best', MUTE_KEY = 'threadNeedle.mute';

/* eye: 바늘귀 반높이, amp: 손떨림, sway: 바늘 흔들림 */
const ROUNDS = [
  {name:'떨어진 단추', eye:36, amp:22, sway:0},
  {name:'터진 바지 밑단', eye:29, amp:26, sway:0},
  {name:'할머니 돋보기', eye:19, amp:26, sway:6, lens:true},
  {name:'역광 창가', eye:20, amp:28, sway:4, back:true},
  {name:'덜컹 마을버스', eye:19, amp:26, sway:0, bus:true},
  {name:'돋보기 + 역광', eye:14, amp:29, sway:8, lens:true, back:true},
  {name:'명절 전날 밤', eye:12, amp:32, sway:12, lens:true},
];

/* ---------- 저장 ---------- */
const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch {} },
};
let best = Number(store.get(BEST_KEY)) || 0;
let muted = store.get(MUTE_KEY) === '1';
const showBest = () => $('best').textContent = best ? `최고 ${best}점` : '최고 -';
const showMute = () => { $('mute').textContent = muted ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', String(muted)); $('mute').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기'); };

/* ---------- 소리 (Web Audio) ---------- */
let ac = null, master = null, noiseBuf = null;
function audioInit(){
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ac) {
    ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
  }
  if (ac.state === 'suspended') ac.resume().catch(()=>{});
}
function tone(freq, dur, type='sine', vol=.3, delay=0, to){
  if (!ac || muted) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t+dur);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t+dur);
  o.connect(v); v.connect(master); o.start(t); o.stop(t+dur);
}
function swish(dur=.22, from=900, to=4200, vol=.35){
  if (!ac || muted) return;
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t+dur);
  v.gain.setValueAtTime(.001, t); v.gain.exponentialRampToValueAtTime(vol, t+dur*.4); v.gain.exponentialRampToValueAtTime(.001, t+dur);
  s.connect(f); f.connect(v); v.connect(master); s.start(t); s.stop(t+dur);
}
const sfx = {
  wet(){ swish(.18, 500, 1400, .25); },
  ping(){ tone(2600,.35,'triangle',.3); tone(3900,.2,'sine',.12); },
  ok(){ [659,784,988,1319].forEach((f,i)=>tone(f,.3,'triangle',.22,i*.08)); },
  fail(){ tone(220,.35,'sawtooth',.16,.05,90); },
  jolt(){ tone(90,.2,'square',.12,0,50); },
};

/* ---------- 상태 ---------- */
let phase = 'title'; // title | wet | aim | thrust | result | end
let round = 0, score = 0, results = [], t0 = 0;
let holding = false, holdT = 0, moisture = 0, fray = 1, droop = 0;
let aimY = 450, tipY = 450, eyeY = 420, baseEyeY = 420, clock = 0, phaseT = 0;
let shot = null, msg = '', runId = 0, finalInfo = null;
const R = () => ROUNDS[round];
const threadHalf = () => 3 + 4.5 * fray;                 // 갈라질수록 두꺼움
const tolerance = () => Math.max(2.5, R().eye - threadHalf());
const hint = s => $('hint').textContent = s;
const rand = (a,b) => a + Math.random()*(b-a);

function startGame(){
  audioInit(); runId++;
  round = 0; score = 0; results = []; finalInfo = null;
  $('start').hidden = true; $('end').hidden = true;
  setupRound();
}
function setupRound(){
  phase = 'wet'; phaseT = 0; holding = false; holdT = 0; moisture = 0; fray = 1; droop = 0; shot = null; msg = '';
  baseEyeY = rand(340, 500); eyeY = baseEyeY;
  aimY = baseEyeY + (Math.random()<.5?-1:1) * rand(90,150); tipY = aimY;
  hint('실끝이 갈라졌어요. 꾹 눌러 침 바르고, 초록 칸에서 떼세요.');
}

/* ---------- 입력: 누르기 → (끌기) → 떼기 ---------- */
function press(){
  if (holding || (phase !== 'wet' && phase !== 'aim') || phaseT < .15) return false;
  audioInit(); holding = true; holdT = 0;
  if (phase === 'wet') sfx.wet();
  return true;
}
function release(){
  if (!holding) return;
  holding = false;
  if (phase === 'wet') {
    if (moisture < .12) { moisture = 0; hint('조금 더 꾹 눌러야 침이 묻어요.'); return; }
    let label;
    if (moisture >= .6 && moisture <= .82) { fray = 0; label = '완벽한 실끝!'; }
    else if (moisture < .6) { fray = Math.min(1, (.6-moisture)/.4 + .25); label = '덜 발라서 아직 갈라짐'; }
    else { fray = .35; droop = 14; label = '너무 축축해! 실이 처져요'; }
    msg = label; phase = 'aim'; phaseT = 0; sfx.wet();
    hint(`${label} → 꾹 눌러 숨 참고, 끌어서 맞춘 뒤 떼세요.`);
  } else if (phase === 'aim') thrust();
}
function cancelHold(){ if (holding) { holding = false; if (phase === 'wet') moisture = 0; } }

function thrust(){
  const diff = tipY - eyeY, tol = tolerance(), ok = Math.abs(diff) <= tol;
  shot = {y:tipY, diff, tol, ok, t:0, done:false};
  phase = 'thrust'; phaseT = 0; swish();
}
function settle(){
  shot.done = true;
  const acc = shot.ok ? 1 - Math.abs(shot.diff)/shot.tol : 0;
  const pts = shot.ok ? 100 + Math.round(acc*60) + (fray === 0 ? 30 : 0) : 0;
  score += pts; results.push({ok:shot.ok, pts});
  if (shot.ok) { sfx.ping(); sfx.ok(); msg = acc > .7 ? `쏙!! 정중앙 +${pts}` : `성공! +${pts}`; navigator.vibrate?.(30); }
  else {
    sfx.ping(); sfx.fail(); navigator.vibrate?.([40,40,40]);
    const near = Math.abs(shot.diff) - shot.tol < 6;
    msg = near ? '아!! 털 한 가닥 차이' : (shot.diff < 0 ? '위로 빗나감' : '아래로 빗나감');
  }
  hint(msg); phase = 'result'; phaseT = 0;
}
function finish(){
  phase = 'end';
  const wins = results.filter(r=>r.ok).length;
  const ranks = [
    [7,'인간 바늘귀','이 정도면 명절에 온 동네 바늘이 당신 앞에 줄 섭니다.'],
    [6,'바느질 장인','할머니가 반짇고리 열쇠를 넘겨주셨습니다.'],
    [4,'할머니의 수제자','"아이고 내 새끼, 눈 밝네!"'],
    [2,'침만 바르는 사람','실끝은 촉촉한데 결과가 건조하네요.'],
    [0,'돋보기가 시급함','괜찮아요. 요즘은 실 끼우개라는 게 있대요.'],
  ];
  const [,name,quip] = ranks.find(r => wins >= r[0]);
  const isNew = score > best;
  if (isNew) { best = score; store.set(BEST_KEY, String(best)); showBest(); }
  const sec = Math.round((performance.now()-t0)/1000);
  finalInfo = {name, quip, wins, score, sec, marks:results.map(r=>r.ok)};
  $('rank').textContent = name;
  $('score').textContent = `${wins}/7 성공 · ${score}점`;
  $('marks').textContent = results.map(r=>r.ok?'🪡':'❌').join('');
  $('quip').textContent = quip;
  $('newBest').hidden = !isNew;
  $('end').hidden = false;
  hint(`${sec}초 걸렸어요. Enter 를 누르면 바로 재도전.`);
  const id = runId; $('again').disabled = true;
  setTimeout(() => { if (id === runId) { $('again').disabled = false; $('again').focus({preventScroll:true}); } }, 500);
}

let pid = null, lastY = 0;
cv.addEventListener('pointerdown', e => {
  if (e.button > 0 || pid !== null) return;
  e.preventDefault();
  if (press()) { pid = e.pointerId; lastY = e.clientY; try { cv.setPointerCapture(pid); } catch {} }
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== pid || !holding) return;
  const dy = (e.clientY - lastY) * (H / cv.getBoundingClientRect().height); lastY = e.clientY;
  if (phase === 'aim') aimY = Math.max(200, Math.min(660, aimY + dy*.6));
});
addEventListener('pointerup', e => { if (e.pointerId === pid) { pid = null; release(); } });
addEventListener('pointercancel', e => { if (e.pointerId === pid) { pid = null; cancelHold(); } });
cv.addEventListener('contextmenu', e => e.preventDefault());

const keys = new Set();
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM') { if (!e.repeat) toggleMute(); return; }
  if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { keys.add(e.code); if (phase !== 'title' && phase !== 'end') e.preventDefault(); return; }
  if (e.code === 'Space' || e.code === 'Enter') {
    if (e.target.tagName === 'BUTTON') return;           // 버튼은 기본 동작
    e.preventDefault(); if (e.repeat) return;
    if (phase === 'title' || (phase === 'end' && !$('again').disabled)) { t0 = performance.now(); startGame(); }
    else press();
  }
});
addEventListener('keyup', e => {
  keys.delete(e.code);
  if ((e.code === 'Space' || e.code === 'Enter') && pid === null) release();
});
const drop = () => { keys.clear(); pid = null; cancelHold(); };
addEventListener('blur', drop);
document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });

function toggleMute(){
  muted = !muted; store.set(MUTE_KEY, muted?'1':'0'); showMute();
  audioInit(); if (master) master.gain.value = muted ? 0 : .5;
  if (!muted) sfx.ping();
}
$('mute').addEventListener('click', () => { toggleMute(); $('mute').blur(); });
for (const id of ['startBtn','again']) $(id).addEventListener('click', () => { t0 = performance.now(); $(id).blur(); startGame(); });
$('cert').addEventListener('click', saveCert);

/* ---------- 갱신 ---------- */
// 숨 참기: 잠깐은 잔잔해지고, 오래 참으면 더 떨린다
function calm(t){
  if (!holding) return 1;
  if (t < .5) return 1 - (t/.5)*.72;
  if (t < 1.8) return .28;
  return Math.min(1.7, .28 + (t-1.8)*1.1);
}
let joltAt = 1.6, jolt = 0;
function update(dt){
  clock += dt; phaseT += dt;
  if (holding) holdT += dt;
  jolt *= Math.pow(.02, dt);
  if (phase === 'wet' && holding) moisture = Math.min(1, moisture + dt*.8);
  if (phase === 'aim' || phase === 'wet') {
    const r = R();
    const dir = (keys.has('ArrowDown')?1:0) - (keys.has('ArrowUp')?1:0);
    if (phase === 'aim') aimY = Math.max(200, Math.min(660, aimY + dir*110*dt));
    const n = Math.sin(clock*5.3)*.55 + Math.sin(clock*9.1+1.7)*.3 + Math.sin(clock*15.7+.4)*.15;
    eyeY = baseEyeY + Math.sin(clock*1.9)*r.sway;
    if (r.bus && phase === 'aim') {
      joltAt -= dt;
      if (joltAt <= 0) { joltAt = rand(1.3,2.1); jolt = (Math.random()<.5?-1:1)*46; sfx.jolt(); }
    }
    tipY = aimY + n * r.amp * calm(holdT) + droop + jolt;
  }
  if (phase === 'thrust') { shot.t = Math.min(1, phaseT/.22); if (shot.t >= 1) settle(); }
  else if (phase === 'result' && phaseT > 1.25) { round++; if (round >= ROUNDS.length) { round = ROUNDS.length-1; finish(); } else setupRound(); }
}

/* ---------- 그리기 ---------- */
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function text(c,s,x,y,size,color,weight=800,align='center'){ c.fillStyle=color; c.font=`${weight} ${size}px ${FONT}`; c.textAlign=align; c.textBaseline='middle'; c.fillText(s,x,y); }

function drawNeedle(c, x, y, eh, dark){
  const hw = Math.max(17, eh*.85), ew = Math.max(7, eh*.5);
  const gr = c.createLinearGradient(x-hw,0,x+hw,0);
  if (dark) { gr.addColorStop(0,'#2a2230'); gr.addColorStop(1,'#46394c'); }
  else { gr.addColorStop(0,'#7d8794'); gr.addColorStop(.35,'#f4f8fc'); gr.addColorStop(1,'#8a93a0'); }
  c.fillStyle = gr; c.beginPath();
  c.moveTo(x-hw, y-eh-34); c.quadraticCurveTo(x-hw, y-eh-78, x, y-eh-78); c.quadraticCurveTo(x+hw, y-eh-78, x+hw, y-eh-34);
  c.lineTo(x+hw*.8, y+240); c.lineTo(x, y+400); c.lineTo(x-hw*.8, y+240); c.closePath();
  // 바늘귀 (구멍)
  c.moveTo(x+ew, y-eh+ew); c.arc(x, y-eh+ew, ew, 0, Math.PI, true); c.lineTo(x-ew, y+eh-ew); c.arc(x, y+eh-ew, ew, Math.PI, 0, true); c.closePath();
  c.fill('evenodd');
  c.strokeStyle = dark ? '#000' : '#4d5560'; c.lineWidth = 1.5; c.stroke();
}
function drawThread(c, tx, ty, f, dark){
  const col = dark ? '#3a1520' : '#d63a4a';
  c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = 9; c.beginPath(); c.moveTo(-20, ty+170 + Math.sin(clock*2)*10);
  c.bezierCurveTo(60, ty+150, 70, ty, 170, ty); c.lineTo(tx-34, ty); c.stroke();
  if (f > 0) { // 갈라진 실끝
    c.lineWidth = 3;
    for (const k of [-1,-.35,.4,1]) { c.beginPath(); c.moveTo(tx-36, ty); c.quadraticCurveTo(tx-16, ty+k*3*f, tx - Math.abs(k)*6*f, ty+k*(3+9*f)); c.stroke(); }
  } else {
    c.fillStyle = col; c.beginPath(); c.moveTo(tx-36,ty-4.5); c.lineTo(tx,ty); c.lineTo(tx-36,ty+4.5); c.closePath(); c.fill();
  }
}
function drawFingers(c, ty, dark){ // 실을 쥔 손
  const skin = dark ? '#2f2233' : '#efb995', line = dark ? '#1b1220' : '#b97a5c';
  c.fillStyle = skin; c.strokeStyle = line; c.lineWidth = 3;
  for (const [x,y,rx,ry,a] of [[92,ty+72,100,48,-.5],[138,ty-28,72,22,.22],[142,ty+29,72,24,-.2]]) {
    c.beginPath(); c.ellipse(x,y,rx,ry,a,0,7); c.fill(); c.stroke();
  }
}
function scene(c, o){
  const {ty, tx, f, dark, ey, eh} = o;
  drawThread(c, tx, ty, f, dark);
  drawNeedle(c, NEEDLE_X, ey, eh, dark);
  if (o.through) { // 구멍을 통과한 실
    c.strokeStyle = dark ? '#3a1520' : '#d63a4a'; c.lineWidth = Math.min(9, eh*1.1); c.lineCap='round';
    c.beginPath(); c.moveTo(NEEDLE_X, ty); c.quadraticCurveTo(tx, ty, tx+30, ty+34); c.stroke();
  }
  drawFingers(c, ty, dark);
}
function background(c, r){
  if (r.back) {
    const gr = c.createRadialGradient(NEEDLE_X, eyeY, 10, NEEDLE_X, eyeY, 620);
    gr.addColorStop(0,'#fffdf0'); gr.addColorStop(.35,'#ffd873'); gr.addColorStop(1,'#a4553e');
    c.fillStyle = gr; c.fillRect(0,0,W,H);
    c.strokeStyle = '#7a3b30'; c.lineWidth = 16; c.strokeRect(40,150,640,650); c.lineWidth = 8; c.beginPath(); c.moveTo(620,150); c.lineTo(620,800); c.stroke();
  } else {
    c.fillStyle = r.bus ? '#cfe4e6' : (round===6 ? '#cdbdd6' : '#f6e7d0'); c.fillRect(0,0,W,H);
    c.fillStyle = 'rgba(255,255,255,.35)';
    for (let y=170;y<800;y+=90) for (let x=40+(y/90%2)*45;x<W;x+=90) { c.beginPath(); c.arc(x,y,9,0,7); c.fill(); }
    if (r.bus) { c.fillStyle='#8fbfd0'; const o=(clock*260)%260; for (let x=-o;x<W;x+=260){ rr(c,x,170,200,120,20); c.fill(); } }
  }
  c.fillStyle = r.back ? '#5a2e28' : '#a9754f'; c.fillRect(0,830,W,70);
}
function draw(){
  const r = R(); g.save(); g.clearRect(0,0,W,H);
  if (jolt) g.translate(0, jolt*.3);
  background(g, r);
  let tx = TIP_X, ty = tipY, through = false, f = fray;
  if (shot) {
    const ease = 1 - Math.pow(1-shot.t, 3); ty = shot.y;
    if (shot.ok) { tx = TIP_X + 270*ease; through = tx > NEEDLE_X; }
    else tx = TIP_X + (NEEDLE_X - 20 - TIP_X)*ease;
  }
  const o = {ty, tx, f, dark:!!r.back, ey:eyeY, eh:r.eye, through};
  scene(g, o);
  if (shot && shot.done && !shot.ok) { g.strokeStyle='#fff'; g.lineWidth=5; for (let a=2;a<4.4;a+=.55){ g.beginPath(); g.moveTo(tx+Math.cos(a)*18,ty+Math.sin(a)*18); g.lineTo(tx+Math.cos(a)*46,ty+Math.sin(a)*46); g.stroke(); } }

  if (r.lens && phase !== 'wet') { // 돋보기: 바늘귀 주변 확대
    const lx = 570, ly = baseEyeY < 420 ? 585 : 250, LR = 120, Z = 2.6;
    g.save(); g.beginPath(); g.arc(lx,ly,LR,0,7); g.clip();
    g.fillStyle = r.back ? '#ffe9a8' : '#fffaf0'; g.fillRect(lx-LR,ly-LR,LR*2,LR*2);
    g.translate(lx + Math.sin(clock*1.3)*5, ly + Math.cos(clock*1.7)*5); g.scale(Z,Z); g.translate(-(NEEDLE_X-14), -eyeY);
    // 돋보기 속에서는 실끝을 바늘 코앞으로 당겨 보여 높이를 비교할 수 있게 한다
    scene(g, shot ? o : {...o, tx: NEEDLE_X - 24}); g.restore();
    g.strokeStyle='#8a5a3a'; g.lineWidth=14; g.beginPath(); g.arc(lx,ly,LR,0,7); g.stroke();
    text(g,'돋보기 ×2.6',lx,ly+LR-28,22,'#8a5a3a');
  }
  if (r.back && phase === 'aim') { // 눈부심
    const p = Math.max(0, Math.sin(clock*2.6));
    const gr = g.createRadialGradient(NEEDLE_X,eyeY,0,NEEDLE_X,eyeY,190);
    gr.addColorStop(0,`rgba(255,255,240,${p*.93})`); gr.addColorStop(.4,`rgba(255,250,210,${p*.6})`); gr.addColorStop(1,'rgba(255,240,180,0)');
    g.fillStyle = gr; g.fillRect(NEEDLE_X-190,eyeY-190,380,380);
  }
  g.restore();

  // HUD
  g.fillStyle = 'rgba(43,34,48,.9)'; rr(g,20,18,680,92,22); g.fill();
  text(g,`${round+1}/7  ${r.name}`,44,48,30,'#fff3e0',800,'left');
  text(g,`${score}점`,676,48,30,'#ffd166',800,'right');
  for (let i=0;i<7;i++){ g.fillStyle = results[i] ? (results[i].ok?'#6fd08c':'#d63a4a') : (i===round?'#ffd166':'#6a5a75'); rr(g,44+i*91,78,80,14,7); g.fill(); }

  if (phase === 'wet') {
    g.fillStyle = 'rgba(43,34,48,.9)'; rr(g,90,690,540,116,22); g.fill();
    text(g, holding ? '초록 칸에서 떼세요!' : '👅 꾹 눌러 침 바르기', W/2, 720, 30, '#fff');
    g.fillStyle='#6a5a75'; rr(g,130,752,460,32,16); g.fill();
    g.fillStyle='#4bbf73'; g.fillRect(130+460*.6,752,460*.22,32);
    g.fillStyle='#fff'; g.fillRect(127+460*moisture,744,7,48);
  }
  if (phase === 'aim') {
    const c = calm(holdT), label = !holding ? '꾹 눌러 숨 참기 · 끌어서 조준' : (holdT < .5 ? '숨 들이쉬고…' : (holdT < 1.8 ? '지금! 맞으면 떼기' : '숨 차요!! 손 떨림'));
    g.fillStyle = 'rgba(43,34,48,.9)'; rr(g,90,716,540,90,22); g.fill();
    text(g,label,W/2,744,28,holding && holdT>=1.8?'#ff8a8a':'#fff');
    g.fillStyle='#6a5a75'; rr(g,130,772,460,18,9); g.fill();
    g.fillStyle = c > 1 ? '#ff6b6b' : '#7fd3ff'; rr(g,130,772,Math.max(18,460*(holding?Math.max(0,1-holdT/2.6):1)),18,9); g.fill();
  }
  if (phase === 'result') {
    g.fillStyle = shot.ok ? '#2f8f55' : '#b82f3e'; rr(g,70,720,580,86,26); g.fill();
    text(g,msg,W/2,763,38,'#fff');
  }
}

/* ---------- 상장 PNG 1080×1350 ---------- */
function makeCert(info){
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  x.fillStyle = '#fbf3df'; x.fillRect(0,0,1080,1350);
  x.strokeStyle = '#b8902f'; x.lineWidth = 26; x.strokeRect(36,36,1008,1278); x.lineWidth = 4; x.strokeRect(70,70,940,1210);
  x.setLineDash([22,16]); x.strokeStyle='#d63a4a'; x.lineWidth=5; x.strokeRect(96,96,888,1158); x.setLineDash([]);
  text(x,'상  장',540,220,120,'#2b2230',900);
  text(x,'바늘귀에 실 한 번에 꿰기 부문',540,325,40,'#6a5a75',700);
  text(x,info.name,540,455,92,'#d63a4a',900);
  text(x,`${info.wins} / 7 성공`,540,580,66,'#2b2230');
  text(x,`${info.score}점 · ${info.sec}초`,540,660,46,'#2b2230',700);
  // 큰 바늘과 실
  x.save(); x.translate(540,850); x.rotate(Math.PI/2);
  x.fillStyle='#9aa4b1'; x.beginPath(); x.moveTo(-30,-250); x.quadraticCurveTo(0,-285,30,-250); x.lineTo(20,160); x.lineTo(0,300); x.lineTo(-20,160); x.closePath();
  x.moveTo(12,-215); x.arc(0,-215,12,0,Math.PI,true); x.lineTo(-12,-135); x.arc(0,-135,12,Math.PI,0,true); x.closePath(); x.fill('evenodd'); x.restore();
  x.strokeStyle='#d63a4a'; x.lineWidth=11; x.lineCap='round'; x.beginPath(); x.moveTo(150,930); x.bezierCurveTo(330,990,600,740,715,850); x.bezierCurveTo(780,912,820,960,900,930); x.stroke();
  info.marks.forEach((ok,i) => {
    const cx = 204 + i*112;
    x.fillStyle = ok ? '#2f8f55' : '#cbbfae'; x.beginPath(); x.arc(cx,1030,40,0,7); x.fill();
    text(x, ok?'✓':'✕', cx, 1032, 46, '#fff', 900);
  });
  text(x,'위 사람은 떨리는 손과 갈라진 실끝에도',540,1130,34,'#2b2230',600);
  text(x,'끝까지 눈을 부릅떴기에 이 상장을 드립니다.',540,1180,34,'#2b2230',600);
  text(x,'memezip.me · 전국 반짇고리 협회(가상)',540,1232,28,'#8a7a68',600);
  return c;
}
function saveCert(){
  if (!finalInfo) return;
  makeCert(finalInfo).toBlob(b => {
    if (!b) { hint('이미지를 만들지 못했어요. 다시 눌러 주세요.'); return; }
    const url = URL.createObjectURL(b), a = document.createElement('a');
    a.href = url; a.download = `바늘귀-상장-${finalInfo.score}점.png`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    hint('상장을 저장했어요. Enter 를 누르면 재도전.');
    $('again').focus({preventScroll:true});
  }, 'image/png');
}

/* ?test 에서만 읽기 전용 상태 노출 (자동 검증용) */
if (new URLSearchParams(location.search).has('test'))
  window.__needleStep = (dt = 1/60) => { if (phase !== 'title' && phase !== 'end') update(dt); draw(); },
  window.__needle = () => ({phase, round, holding, holdT, moisture, fray, tipY, eyeY, aimY, tol:tolerance(), score, best, muted, wins:results.filter(r=>r.ok).length, audio: ac ? ac.state : 'none'});

showBest(); showMute();
let last = performance.now();
(function loop(now){
  const dt = Math.min(.05, Math.max(0, ((now||last) - last)/1000)); last = now || last;
  if (phase !== 'title' && phase !== 'end') update(dt); else clock += dt;
  draw();
  requestAnimationFrame(loop);
})(last);
})();
