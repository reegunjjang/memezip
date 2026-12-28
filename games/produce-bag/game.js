'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const TOTAL = 45, KEY = 'memezip-produce-bag-best', MKEY = 'memezip-produce-bag-mute';
// need: 벌어짐 필요량, frag: 찢어짐 배수, lo/hi: 촉촉 적정, dry: 초당 마름, decay: 초당 벌어짐 감소
const BAGS = [
  {name:'첫 롤, 몸풀기', need:90, frag:.8, lo:30, hi:85, dry:7, decay:6},
  {name:'평범한 비닐', need:100, frag:1, lo:35, hi:80, dry:8, decay:7},
  {name:'정전기 주의보', need:100, frag:1, lo:40, hi:80, dry:11, decay:11, static:true},
  {name:'입구는 어디에?', need:90, frag:1, lo:35, hi:80, dry:8, decay:7, flip:true},
  {name:'초박형 에코 비닐', need:100, frag:1.5, lo:35, hi:78, dry:8, decay:8},
  {name:'에어컨 바람 직격', need:105, frag:1.1, lo:40, hi:75, dry:15, decay:9},
  {name:'롤의 마지막 한 장', need:125, frag:1.3, lo:42, hi:74, dry:11, decay:10, static:true}
];
const store = {get(k){try{return localStorage.getItem(k)}catch(e){return null}}, set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
let S = {mode:'idle'}, muted = store.get(MKEY) === '1', best = +store.get(KEY) || 0;
let W = 0, H = 0, last = 0;

/* ---------- 소리 ---------- */
let ac, noiseBuf;
function audio(){
  if (muted) return null;
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    ac = new C(); noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function noise(dur, freq, vol, type='highpass', delay=0){
  const a = audio(); if (!a) return;
  const t = a.currentTime+delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(f).connect(g).connect(a.destination); s.start(t, Math.random()*.4, dur);
}
function tone(f0, f1, dur, vol=.2, delay=0, type='sine'){
  const a = audio(); if (!a) return;
  const t = a.currentTime+delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t+dur);
}
const sfx = {
  rustle(){ for(let i=0;i<3;i++) noise(.04, 3000+Math.random()*3000, .12, 'highpass', i*.025); },
  tear(){ noise(.45, 900, .5); tone(300,60,.35,.2,0,'sawtooth'); },
  pop(){ tone(220,900,.12,.35); noise(.18,1500,.3,'bandpass'); },
  drip(){ tone(1400,500,.1,.18); },
  win(){ [523,659,784,1047].forEach((f,i)=>tone(f,f,.25,.18,i*.11,'triangle')); },
  lose(){ [330,262,196].forEach((f,i)=>tone(f,f*.95,.3,.15,i*.18,'square')); }
};
function setMuteUI(){ $('mute').textContent = muted?'🔇':'🔊'; $('mute').setAttribute('aria-label', muted?'소리 켜기':'소리 끄기'); $('mute').setAttribute('aria-pressed', muted); }
function toggleMute(){ muted = !muted; store.set(MKEY, muted?'1':'0'); setMuteUI(); if (ac && muted) ac.suspend(); else if (!muted) sfx.drip(); }

/* ---------- 진행 ---------- */
function start(){
  S = {mode:'play', t:TOTAL, i:0, opened:0, tears:0, drips:0, wet:20, fx:[], msg:'', msgT:0, maxCombo:0, pause:0, anim:null};
  keyDir = 0; newBag(); audio(); sfx.rustle();
  $('start').hidden = $('result').hidden = true; $('wet').disabled = false;
  if (document.activeElement) document.activeElement.blur();
}
function newBag(){
  Object.assign(S, {open:0, tear:0, combo:0, dir:0, ext:null, turnX:null, lastRev:0, wrong:0, flipped:false, anim:null});
  say(BAGS[S.i].name, 1.2);
}
function say(m, dur=.8){ S.msg = m; S.msgT = dur; }
function dab(){
  if (S.mode !== 'play' || S.pause > 0) return;
  S.wet = Math.min(100, S.wet+25); S.drips++; sfx.drip();
  for (let i=0;i<6;i++) S.fx.push({x:W/2+(Math.random()-.5)*90, y:H*.82, vx:(Math.random()-.5)*120, vy:-100-Math.random()*130, life:.6, c:'#9fe0ff', r:4});
  if (S.wet > BAGS[S.i].hi) say('너무 축축! 미끌미끌');
}
// 방향 전환 한 번 = 비비기 한 번. amp: 0~1 화면 폭 대비 이동 거리
function rub(amp){
  if (S.mode !== 'play' || S.pause > 0) return;
  const b = BAGS[S.i], now = performance.now(), gap = S.lastRev ? now-S.lastRev : 200;
  S.lastRev = now; sfx.rustle();
  if (b.flip && !S.flipped) {
    if (++S.wrong >= 6) { S.flipped = true; say('아… 반대쪽이 입구였다!', 1.6); sfx.drip(); }
    else if (S.wrong >= 3) say('어? 왜 안 벌어지지…');
    return;
  }
  const wf = S.wet < b.lo*.6 ? .12 : S.wet < b.lo ? .45 : S.wet <= b.hi ? 1 : .2;
  let gain = 0, hurt = 0;
  if (gap < 85) { hurt = 8; S.combo = 0; say('너무 빨라! 찢어져'); }
  else if (amp > .55) { hurt = 7; gain = 2; S.combo = 0; say('힘 빼! 너무 세'); }
  else if (gap <= 290) {
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    gain = (7 + Math.min(S.combo,10)*.35) * wf;
    if (wf === 1) say(S.combo >= 6 ? `슥슥 리듬 ${S.combo}!` : '좋아, 그 박자!', .5);
    else say(S.wet < b.lo ? '손끝이 바싹… 얼음물!' : '미끌! 좀 말려', .6);
  } else { gain = 3*wf; S.combo = 0; if (gap > 450) say('슥… 슥… 더 리듬감 있게'); }
  S.open = Math.min(b.need, S.open+gain); S.tear = Math.min(100, S.tear+hurt*b.frag);
  if (gain > 3) S.fx.push({x:W/2+(Math.random()-.5)*W*.5, y:H*(S.flipped?.76:.26), vx:(Math.random()-.5)*60, vy:-60, life:.4, c:'#fff', r:2.5});
  if (S.tear >= 100) {
    S.tears++; S.t -= 2; S.pause = .9; S.anim = 'tear'; say('찌이익! -2초', 1); sfx.tear(); buzz([40,30,80]);
  } else if (S.open >= b.need) {
    S.opened++; S.pause = .8; S.anim = 'pop'; say('뻥! 열렸다', .9); sfx.pop(); buzz(30);
    for (let i=0;i<24;i++) S.fx.push({x:W/2, y:H*(S.flipped?.76:.26), vx:(Math.random()-.5)*380, vy:-Math.random()*300, life:.8, c:['#ffd84d','#8ee05a','#fff','#ff8a5c'][i%4], r:4});
  }
}
function buzz(p){ if (!muted && navigator.vibrate) try{ navigator.vibrate(p); }catch(e){} }
function finish(){
  S.mode = 'done'; $('wet').disabled = true;
  const clear = S.opened === 7, left = Math.max(0,S.t);
  const score = Math.max(0, S.opened*1000 + (clear?Math.round(left*100):Math.round(S.open/BAGS[Math.min(S.i,6)].need*500)) - S.tears*150);
  const isBest = score > best; if (isBest) { best = score; store.set(KEY, best); }
  S.score = score; S.left = left; S.isBest = isBest;
  drawCert(); (S.opened >= 4 ? sfx.win : sfx.lose)();
  $('result').hidden = false; hud();
}

/* ---------- 상장 ---------- */
function rank(){
  if (S.opened === 7 && S.tears === 0 && S.left >= 12) return ['비닐의 지배자','마트가 모셔 가야 할 전설의 손끝'];
  if (S.opened === 7) return ['장보기 9단','뒤에 줄 선 사람들의 존경을 받음'];
  if (S.opened >= 5) return ['프로 장바구니러','두부도 따로 담을 줄 아는 실력'];
  if (S.opened >= 3) return ['손끝 견습생','감자 세 알까지는 담을 수 있음'];
  return ['그냥 들고 가세요','대파는 원래 손에 들어야 제맛'];
}
function drawCert(){
  const c = $('cert').getContext('2d'), [title, line] = rank();
  const F = (w,s) => c.font = `${w} ${s}px system-ui,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif`;
  const T = (t,y,w,s,col) => { F(w,s); c.fillStyle = col; c.fillText(t,540,y,900); };
  c.fillStyle = '#fffaf0'; c.fillRect(0,0,1080,1350);
  c.strokeStyle = '#1f6b45'; c.lineWidth = 28; c.strokeRect(34,34,1012,1282);
  c.strokeStyle = '#d6a82c'; c.lineWidth = 6; c.strokeRect(70,70,940,1210);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  T('밈집 채소코너 협회', 160, 700, 34, '#1f6b45');
  T('상  장', 270, 900, 120, '#23251f');
  T('손끝 마찰 부문', 380, 500, 36, '#77705f');
  T(title, 500, 900, 92, '#c23b2e');
  T(line, 590, 600, 40, '#23251f');
  T(S.score.toLocaleString()+'점', 735, 900, 130, '#1f6b45');
  const rows = [['연 봉투',`${S.opened} / 7장`],['찢어먹은 봉투',`${S.tears}장`],['얼음물 콕',`${S.drips}번`],['최고 리듬',`${S.maxCombo}연속`],['남은 시간',`${S.left.toFixed(1)}초`]];
  rows.forEach(([k,v],i) => {
    const y = 870+i*58; F(600,36); c.fillStyle = '#77705f'; c.textAlign = 'left'; c.fillText(k,230,y);
    F(800,38); c.fillStyle = '#23251f'; c.textAlign = 'right'; c.fillText(v,850,y);
  });
  c.textAlign = 'center';
  T('위 사람은 얇디얇은 비닐 앞에서 끝까지', 1175, 500, 32, '#23251f');
  T('침을 바르지 않았기에 이 상장을 수여합니다.', 1220, 500, 32, '#23251f');
  c.save(); c.translate(910,720); c.rotate(-.25); c.strokeStyle = c.fillStyle = '#c23b2ecc'; c.lineWidth = 7;
  c.beginPath(); c.arc(0,0,78,0,7); c.stroke(); F(900,40); c.fillText('촉촉',0,-22); c.fillText('인증',0,24); c.restore();
}
function savePNG(){
  $('cert').toBlob(b => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'produce-bag-award.png';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
}

/* ---------- 그리기 ---------- */
function resize(){
  const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio||1);
  W = r.width; H = r.height; cv.width = W*d; cv.height = H*d; ctx.setTransform(d,0,0,d,0,0);
}
let pointer = null;
function draw(now){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle = '#2d6a4b'; ctx.fillRect(0,0,W,H);
  ctx.font = `${Math.min(46,W*.11)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ['🥬','🥕','🥒','🧅','🍅'].forEach((e,i)=>{ ctx.fillText(e, W*(.1+i*.2), H-26); });
  const b = BAGS[Math.min(S.i||0,6)], p = S.mode==='idle'?0:S.open/b.need, tear = S.tear||0;
  const shake = tear > 55 ? Math.sin(now/22)*(tear-55)/12 : 0;
  ctx.save(); ctx.translate(W/2+shake, H/2);
  if (S.flipped) ctx.scale(1,-1);
  const bw = Math.min(W*.72, H*.55), bh = Math.min(H*.72, bw*1.5), top = -bh/2, o = S.anim==='pop' ? 1 : p;
  const gape = o*bh*.11;
  // 몸통
  ctx.beginPath();
  ctx.moveTo(-bw/2, top);
  ctx.quadraticCurveTo(0, top-gape*1.3, bw/2, top);
  ctx.quadraticCurveTo(bw/2+10+o*18, 0, bw/2-6, bh/2);
  ctx.lineTo(-bw/2+6, bh/2);
  ctx.quadraticCurveTo(-bw/2-10-o*18, 0, -bw/2, top);
  ctx.fillStyle = b.static ? 'rgba(225,240,255,.42)' : 'rgba(240,255,248,.38)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.stroke();
  // 벌어진 입구
  ctx.beginPath(); ctx.moveTo(-bw/2, top); ctx.quadraticCurveTo(0, top-gape*1.3, bw/2, top); ctx.quadraticCurveTo(0, top+gape*1.3, -bw/2, top);
  ctx.fillStyle = 'rgba(8,40,28,.6)'; ctx.fill(); ctx.stroke();
  // 주름
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.5;
  for (let i=0;i<11;i++){
    const x = -bw*.4 + (i*37%100)/100*bw*.8, y = top+bh*.14 + (i*53%100)/100*bh*.75;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+8+(i%3)*7, y+14); ctx.lineTo(x+2, y+34+(i%4)*5); ctx.stroke();
  }
  if (S.anim === 'tear' || tear > 35) {
    const len = S.anim==='tear' ? bh*.75 : bh*.22*(tear-35)/65;
    ctx.strokeStyle = '#0c2b1f'; ctx.lineWidth = S.anim==='tear'?9:3; ctx.beginPath(); ctx.moveTo(bw*.12, top);
    for (let k=1;k<=6;k++) ctx.lineTo(bw*.12+(k%2?13:-7), top+len*k/6);
    ctx.stroke();
  }
  if (b.static && S.mode==='play' && Math.random()<.3){ ctx.strokeStyle='#bff'; const x=(Math.random()-.5)*bw,y=(Math.random()-.5)*bh; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+7,y+5); ctx.lineTo(x+3,y+9); ctx.lineTo(x+12,y+15); ctx.stroke(); }
  ctx.restore();
  // 손가락
  if (S.mode === 'play') {
    const fx = pointer ? pointer.x : W/2 + (S.dir||0)*26, fy = pointer ? pointer.y : H/2 + (S.flipped?1:-1)*(bh/2-22);
    for (const s of [-1,1]) {
      ctx.save(); ctx.translate(fx+s*13 + (pointer?0:s*4), fy+22); ctx.rotate(-s*.45);
      ctx.fillStyle = '#f2bd96'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-15,-20,30,70,15) : ctx.rect(-15,-20,30,70); ctx.fill();
      ctx.fillStyle = S.wet >= b.lo ? 'rgba(130,215,255,.75)' : 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(0,-7,8,10,0,0,7); ctx.fill();
      ctx.restore();
    }
  }
  for (const f of S.fx||[]) { ctx.globalAlpha = Math.max(0,Math.min(1,f.life*2)); ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x,f.y,f.r,0,7); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (S.mode==='play' && S.msgT > 0) {
    ctx.font = '900 20px system-ui,"Noto Sans KR",sans-serif';
    const tw = Math.min(W-16, ctx.measureText(S.msg).width+28);
    ctx.fillStyle = '#ffd84d'; ctx.fillRect(W/2-tw/2, H/2-19, tw, 38);
    ctx.fillStyle = '#173b2c'; ctx.fillText(S.msg, W/2, H/2+1, W-28);
  }
}
function hud(){
  if (S.mode === 'idle') { $('best').textContent = best?best.toLocaleString():'-'; return; }
  const i = Math.min(S.i,6), b = BAGS[i];
  $('time').textContent = Math.max(0,S.t).toFixed(1);
  $('round').textContent = `${i+1}/7`;
  $('best').textContent = best?best.toLocaleString():'-';
  $('gOpen').style.width = Math.min(100,S.open/b.need*100)+'%';
  $('gTear').style.width = S.tear+'%';
  $('gWet').style.width = S.wet+'%';
  $('sweet').style.left = b.lo+'%'; $('sweet').style.width = (b.hi-b.lo)+'%';
}
function frame(now){
  const dt = Math.min(.5, (now-(last||now))/1000); last = now;
  if (S.mode === 'play') {
    const b = BAGS[S.i];
    S.t -= dt; S.msgT -= dt;
    for (const f of S.fx) { f.x += f.vx*dt; f.y += f.vy*dt; f.vy += 500*dt; f.life -= dt; }
    S.fx = S.fx.filter(f => f.life > 0);
    if (S.pause > 0) {
      S.pause -= dt;
      if (S.pause <= 0) { if (S.anim === 'pop') S.i++; if (S.i >= 7) { S.i = 6; finish(); } else newBag(); }
    } else {
      S.wet = Math.max(0, S.wet-b.dry*dt); S.tear = Math.max(0, S.tear-9*dt);
      if (performance.now()-S.lastRev > 320) S.open = Math.max(0, S.open-b.decay*dt);
    }
    // 마지막 봉투를 연 직후에는 시간이 다 돼도 성공 처리
    if (S.mode === 'play' && S.t <= 0 && !(S.anim === 'pop')) finish();
    hud();
  }
  draw(now); requestAnimationFrame(frame);
}

/* ---------- 입력 ---------- */
const pos = e => { const r = cv.getBoundingClientRect(); return {x:e.clientX-r.left, y:e.clientY-r.top}; };
cv.addEventListener('pointerdown', e => {
  if (pointer) return;
  e.preventDefault(); const p = pos(e); pointer = {...p, id:e.pointerId};
  try{ cv.setPointerCapture(e.pointerId); }catch(_){}
  S.dir = 0; S.ext = p.x; S.turnX = p.x; audio();
});
cv.addEventListener('pointermove', e => {
  if (!pointer || e.pointerId !== pointer.id) return;
  const p = pos(e); pointer.x = p.x; pointer.y = p.y;
  if (S.mode !== 'play') return;
  if (S.ext == null) { S.ext = S.turnX = p.x; }
  const TH = 10;
  if (!S.dir) { if (Math.abs(p.x-S.ext) > TH) { S.dir = Math.sign(p.x-S.ext); S.ext = p.x; } }
  else if ((p.x-S.ext)*S.dir > 0) S.ext = p.x;
  else if (Math.abs(p.x-S.ext) > TH) {
    const amp = Math.abs(S.ext-S.turnX)/W; S.turnX = S.ext; S.dir = -S.dir; S.ext = p.x; rub(amp);
  }
});
const up = e => { if (pointer && e.pointerId === pointer.id) pointer = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', e => e.preventDefault());
let keyDir = 0;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const dir = e.code==='ArrowLeft'||e.code==='KeyA' ? -1 : e.code==='ArrowRight'||e.code==='KeyD' ? 1 : 0;
  if (dir) { e.preventDefault(); if (!e.repeat && dir !== keyDir && S.mode==='play') { keyDir = dir; S.dir = dir; rub(.25); } }
  else if (e.code === 'Space') {
    if (S.mode !== 'play') return; // 버튼 기본 동작 유지
    e.preventDefault(); if (!e.repeat) dab();
  }
  else if (e.code === 'KeyM' && !e.repeat) toggleMute();
  else if (e.code === 'KeyR' && !e.repeat && S.mode !== 'idle') start();
});
$('wet').addEventListener('pointerdown', e => { e.preventDefault(); dab(); });
$('wet').addEventListener('click', e => { if (e.detail === 0) dab(); });
$('go').onclick = start; $('again').onclick = start; $('save').onclick = savePNG; $('mute').onclick = toggleMute;
document.addEventListener('visibilitychange', () => { last = 0; });
addEventListener('resize', resize);
new ResizeObserver(resize).observe(cv);
setMuteUI(); resize(); hud(); requestAnimationFrame(frame);
