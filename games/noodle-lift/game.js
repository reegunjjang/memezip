'use strict';
(() => {
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const BEST = 'noodleLift.best', MUTE = 'noodleLift.mute';
const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch {} }
};
let best = Math.max(0, parseInt(store.get(BEST),10) || 0);
let muted = store.get(MUTE) === '1';
const ROUND = 30;
const S = { state:'ready', len:0, tension:0, heat:20, combo:0, maxCombo:0, time:ROUND, speed:0,
  holds:new Set(), ramp:0, drag:0, snag:null, nextSnag:4, msgT:0, result:null, snapAt:0, particles:[] };

/* ---------- sound ---------- */
let ac, noise, slurpGain, bubbleT = 0;
function audio(){
  if (muted) return null;
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ac = new C();
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
    const src = ac.createBufferSource(); src.buffer = noise; src.loop = true;
    const f = ac.createBiquadFilter(); f.type='bandpass'; f.frequency.value=1500; f.Q.value=3;
    slurpGain = ac.createGain(); slurpGain.gain.value = 0;
    src.connect(f).connect(slurpGain).connect(ac.destination); src.start();
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(f0,f1,dur,vol,type='sine',delay=0){
  const a = audio(); if (!a) return;
  const t = a.currentTime+delay, o = a.createOscillator(), v = a.createGain();
  o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  v.gain.setValueAtTime(vol,t); v.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(v).connect(a.destination); o.start(t); o.stop(t+dur);
}
function hiss(f0,f1,dur,vol){
  const a = audio(); if (!a) return;
  const t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain();
  s.buffer = noise; f.type='bandpass'; f.Q.value=2;
  f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+dur);
  v.gain.setValueAtTime(vol,t); v.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(f).connect(v).connect(a.destination); s.start(t); s.stop(t+dur);
}
function paintMute(){ $('mute').textContent = muted ? '🔇 음소거' : '🔊 소리'; $('mute').setAttribute('aria-pressed', muted); }
$('mute').onclick = () => {
  muted = !muted; store.set(MUTE, muted?'1':'0'); paintMute();
  if (muted && ac) ac.suspend(); else audio();
};
paintMute();

/* ---------- game ---------- */
function say(text, sec=1){ $('msg').textContent = text; S.msgT = sec; }
function start(){
  Object.assign(S,{state:'play',len:0,tension:0,heat:20,combo:0,maxCombo:0,time:ROUND,speed:0,ramp:0,drag:0,snag:null,nextSnag:3+Math.random()*2,result:null,particles:[]});
  S.holds.clear(); $('overlay').hidden = true; $('lift').classList.remove('on');
  document.activeElement && document.activeElement.blur();
  audio(); say('꾹 눌러 들어올려!',1.5);
}
function finish(snapped){
  if (S.state !== 'play') return;
  S.state = 'over'; S.holds.clear(); $('lift').classList.remove('on'); $('msg').textContent='';
  const cm = Math.floor(S.len), record = !snapped && cm > best;
  if (record) { best = cm; store.set(BEST, String(best)); }
  S.result = { cm, snapped, combo:S.maxCombo };
  if (snapped) { S.snapAt = performance.now(); tone(900,60,.22,.5,'square'); hiss(4000,300,.25,.5); navigator.vibrate && navigator.vibrate(120); }
  else { hiss(600,3200,.5,.6); tone(520,880,.18,.2,'triangle',.45); }
  hud();
  setTimeout(() => {
    $('title').textContent = snapped ? '뚝! 끊어졌다…' : (record ? '🎉 신기록!' : '후루룩 성공!');
    $('desc').innerHTML = snapped
      ? `${cm}cm에서 끊겨 이번 판은 <em>0cm</em>.<br>내 최고 기록 <b>${best}cm</b>`
      : `<b style="font-size:34px;color:#ffd35a">${cm}cm</b><br>${grade(cm)} · 최대 ${S.maxCombo}콤보<br>내 최고 기록 ${best}cm`;
    $('start').textContent = '다시 도전';
    $('save').hidden = false;
    $('save').textContent = snapped ? (best ? '📜 최고 기록 인증서 저장' : '📜 끊어진 면발 위로장 저장') : '📜 인증서 PNG 저장';
    $('overlay').hidden = false;
  }, snapped ? 800 : 500);
}
function blow(){
  if (S.state !== 'play') return;
  const h = S.heat;
  hiss(900,500,.35,.35);
  for (let i=0;i<8;i++) S.particles.push({x:560,y:330+Math.random()*80,vx:-260-Math.random()*120,vy:(Math.random()-.5)*60,life:.6,r:10});
  if (h >= 60 && h <= 92) { S.combo++; S.maxCombo = Math.max(S.maxCombo,S.combo); S.heat = 12; say(`완벽한 후~ ${S.combo}콤보!`); tone(660,1320,.16,.2,'triangle'); }
  else { S.combo = 0; S.heat = Math.max(0,h-30); say(h<60 ? '아직 안 뜨거워! 콤보 끊김' : '늦었어! 콤보 끊김'); }
}
function update(dt){
  if (S.state !== 'play') return;
  S.time -= dt;
  const holding = S.holds.size > 0;
  S.ramp = holding ? Math.min(1, S.ramp + dt*.55) : 0;
  if (!holding) S.drag = 0;
  S.speed = holding ? Math.max(.08, Math.min(1, .28 + S.ramp*.5 + S.drag)) : 0;

  S.nextSnag -= dt;
  if (!S.snag && S.nextSnag <= 0) { S.snag = { t:0, what:['대파','계란','떡','만두'][Math.random()*4|0] }; say(`⚠️ ${S.snag.what}에 걸린다! 손 떼!`,1.7); tone(330,330,.12,.25,'square'); tone(330,330,.12,.25,'square',.18); }
  let snagging = false;
  if (S.snag) {
    S.snag.t += dt;
    snagging = S.snag.t > .7 && S.snag.t < 1.7;
    if (S.snag.t >= 1.7) { S.snag = null; S.nextSnag = 2.5 + Math.random()*3; }
  }
  if (holding) {
    S.len += (6 + 18*S.speed) * (1 + .1*Math.min(S.combo,8)) * dt;
    S.tension += (S.speed*52*(1 + S.len/900) - 16 + (snagging ? 90 : 0)) * dt;
    S.heat += 15*dt;
  } else {
    S.tension -= 45*dt;
    S.heat += 6*dt;
  }
  if (S.heat >= 100) {
    S.heat = 100;
    if (S.combo) { S.combo = 0; say('앗 뜨거! 콤보 끊김'); }
    if (holding) S.tension += 20*dt;
  }
  S.tension = Math.max(0,S.tension);
  if (slurpGain) slurpGain.gain.value = holding && !muted ? .03 + .14*S.speed : 0;
  if (S.tension >= 100) { S.tension = 100; finish(true); }
  else if (S.time <= 0) { S.time = 0; finish(false); }
}
function hud(){
  $('len').textContent = Math.floor(S.len);
  $('time').textContent = Math.max(0,S.time).toFixed(1);
  $('combo').textContent = S.combo;
  $('best').textContent = best;
  $('tfill').style.width = S.tension+'%';
  $('tfill').style.background = S.tension>=72 ? '#ff3b30' : S.tension>=50 ? '#ffb020' : '#7fd35b';
  $('hfill').style.width = S.heat+'%';
  $('blow').style.outline = S.state==='play' && S.heat>=60 && S.heat<=92 ? '4px solid #2d9cff' : 'none';
}

/* ---------- drawing (800x960) ---------- */
function line(c, pts, color, w){
  c.strokeStyle=color; c.lineWidth=w; c.lineCap='round'; c.lineJoin='round';
  c.beginPath(); c.moveTo(pts[0][0],pts[0][1]); for (const p of pts) c.lineTo(p[0],p[1]); c.stroke();
}
function noodle(c, x, y0, y1, amp, phase, color, broken){
  for (const [off,ph] of [[-26,0],[0,2.1],[26,4.2]]) {
    const pts=[];
    for (let i=0;i<=40;i++){ const k=i/40; pts.push([x+off*(.25+k*.9)+Math.sin(k*16+ph+phase)*amp*Math.sin(Math.PI*Math.min(1,k*1.4)*.9), y0+(y1-y0)*k]); }
    if (broken) { line(c,pts.slice(0,18).map(p=>[p[0],p[1]-broken]),color,11); line(c,pts.slice(22).map(p=>[p[0],p[1]+broken]),color,11); }
    else { line(c,pts,'#c98a1d',15); line(c,pts,color,10); }
  }
}
function ellipse(c,x,y,rx,ry,color){ c.fillStyle=color; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,7); c.fill(); }
function draw(now, dt){
  const t = now/1000;
  g.fillStyle='#f7e2b8'; g.fillRect(0,0,800,960);
  g.fillStyle='#efd29c';
  const scroll = (S.len*9)%90;
  for (let y=-90+scroll;y<960;y+=90) g.fillRect(0,y,800,4);
  g.fillStyle='#8a5a2b'; g.font='700 26px sans-serif'; g.textAlign='left';
  for (let y=-90+scroll, i=0;y<760;y+=90, i++) { g.fillRect(0,y,44,5); const v=Math.floor(S.len/10)*10 + (6-i)*10; if (v>=0) g.fillText(v+'cm',52,y+10); }
  g.fillStyle='#a8622f'; g.fillRect(0,880,800,80);

  const broken = S.result && S.result.snapped ? Math.min(70,(now-S.snapAt)/4) : 0;
  const shake = S.state==='play' && S.tension>60 ? (S.tension-60)/5 : 0;
  const cx = 400 + Math.sin(t*47)*shake;
  const top = 560 - Math.min(330, S.len*2.2) + Math.cos(t*53)*shake*.6;

  // pot
  ellipse(g,400,720,300,78,'#8d949c');
  ellipse(g,400,720,272,62,'#d9481f');
  ellipse(g,330,722,62,30,'#fffaf0'); ellipse(g,330,720,26,14,'#ffb21c');
  for (const [x,y] of [[470,700],[520,735],[250,700],[440,752]]) { ellipse(g,x,y,22,10,'#3f9b3a'); ellipse(g,x,y,8,4,'#d9481f'); }
  for (let i=0;i<9;i++){ const k=(t*(.6+i*.07)+i*.37)%1; ellipse(g,190+(i*97)%420,700+(i*29)%40,4+k*12,3+k*7,'rgba(255,190,120,'+(1-k)*.8+')'); }

  const red = Math.max(0,(S.tension-50)/50);
  noodle(g,cx,top,726, broken?14: Math.max(3,26*(1-S.tension/100)), t*(S.speed?7:2), `rgb(255,${Math.round(216-130*red)},${Math.round(92-60*red)})`, broken);

  // pot front
  g.fillStyle='#aeb6bf'; g.beginPath(); g.ellipse(400,720,300,78,0,0,Math.PI); g.lineTo(150,850); g.quadraticCurveTo(400,915,650,850); g.closePath(); g.fill();
  g.strokeStyle='#d9dee4'; g.lineWidth=12; g.beginPath(); g.ellipse(400,720,294,74,0,0,Math.PI); g.stroke();
  line(g,[[104,746],[46,752]],'#3b3f45',38); line(g,[[696,746],[754,752]],'#3b3f45',38);

  // chopsticks
  const by = broken ? top-broken : top;
  line(g,[[cx-60,by+6],[cx+330,by-150]],'#6b3a17',18);
  line(g,[[cx-60,by+26],[cx+340,by-80]],'#7d4820',18);

  // steam
  const heat = S.state==='play'?S.heat:35;
  g.strokeStyle=`rgba(255,255,255,${.25+heat/160})`; g.lineWidth=8+heat/12; g.lineCap='round';
  for (let i=0;i<5;i++){ const x=220+i*90, k=(t*.45+i*.23)%1, y=690-k*200;
    g.beginPath(); g.moveTo(x,y); g.bezierCurveTo(x-30,y-35,x+30,y-60,x+Math.sin(t+i)*12,y-95); g.globalAlpha=(1-k)*(.3+heat/140); g.stroke(); g.globalAlpha=1; }
  S.particles = S.particles.filter(p => (p.life -= dt) > 0);
  for (const p of S.particles){ p.x+=p.vx*dt; p.y+=p.vy*dt; ellipse(g,p.x,p.y,26,p.r*.5,`rgba(140,200,255,${p.life})`); }

  if (S.snag && S.state==='play') { g.fillStyle='#b3261e'; g.font='900 64px sans-serif'; g.textAlign='center'; g.fillText('⚠️ '+S.snag.what,400,140); }
}

/* ---------- certificate ---------- */
function grade(cm){ return cm<50?'면발 견습생':cm<120?'후루룩 새내기':cm<220?'냄비 단골':cm<350?'면치기 장인':'전설의 면발'; }
function certificate(){
  const c = document.createElement('canvas'); c.width=1080; c.height=1350;
  const x = c.getContext('2d');
  const console_ = best === 0;
  const cm = console_ ? (S.result ? S.result.cm : 0) : (S.result && !S.result.snapped ? S.result.cm : best);
  x.fillStyle='#fdf3d8'; x.fillRect(0,0,1080,1350);
  x.strokeStyle='#b3261e'; x.lineWidth=22; x.strokeRect(36,36,1008,1278);
  x.strokeStyle='#d9a43a'; x.lineWidth=6; x.strokeRect(70,70,940,1210);
  x.textAlign='center'; x.fillStyle='#3a1f12';
  x.font='900 88px sans-serif'; x.fillText(console_?'끊어진 면발 위로장':'면치기 장인 인증서',540,220);
  x.font='500 36px sans-serif'; x.fillText(console_?'아깝게 끊어진 면발을 기리며':'위 사람은 면발을 끊지 않고 들어올렸음',540,292);
  x.fillStyle='#b3261e'; x.font='900 220px sans-serif'; x.fillText(cm+'cm',540,540);
  x.fillStyle='#3a1f12'; x.font='800 62px sans-serif'; x.fillText('「 '+(console_?'다음엔 살살':grade(cm))+' 」',540,648);
  noodle(x,540,740,1030,console_?18:24,1,'#ffd35a',console_?26:0);
  line(x,[[470,742],[850,680]],'#6b3a17',18); line(x,[[470,766],[855,740]],'#7d4820',18);
  ellipse(x,540,1040,260,52,'#8d949c'); ellipse(x,540,1040,232,40,'#d9481f');
  noodle(x,540,1000,1040,8,3,'#ffd35a',0);
  x.fillStyle='#3a1f12'; x.font='600 34px sans-serif';
  const combo = S.result && cm === S.result.cm ? `이번 판 최대 ${S.result.combo}콤보 · ` : '';
  const d = new Date();
  x.fillText(`${combo}${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}`,540,1150);
  x.font='700 32px sans-serif'; x.fillText('라면 면발 끊지 않고 들어올리기 · memezip.me',540,1220);
  x.save(); x.translate(880,1110); x.rotate(-.2); x.strokeStyle=x.fillStyle='#c4281c'; x.lineWidth=8;
  x.beginPath(); x.arc(0,0,76,0,7); x.stroke(); x.font='900 40px sans-serif';
  x.fillText(console_?'아깝':'장인',0,-2); x.fillText(console_?'다!':'인증',0,42); x.restore();
  return c;
}
$('save').onclick = () => certificate().toBlob(b => {
  if (!b) return say('저장 실패, 다시 눌러주세요',2);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = 'noodle-master.png';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}, 'image/png');

/* ---------- input ---------- */
function hold(id){ if (S.state!=='play') return; S.holds.add(id); $('lift').classList.add('on'); audio(); }
function release(id){ S.holds.delete(id); if (!S.holds.size) $('lift').classList.remove('on'); }
const startY = new Map();
for (const el of [cv, $('lift')]) {
  el.addEventListener('pointerdown', e => {
    if (e.button) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch {}
    startY.set(e.pointerId, e.clientY); hold('p'+e.pointerId);
  });
  el.addEventListener('pointermove', e => {
    if (startY.has(e.pointerId)) S.drag = Math.max(-.6, Math.min(.5, (startY.get(e.pointerId)-e.clientY)/160));
  });
  for (const n of ['pointerup','pointercancel','lostpointercapture'])
    el.addEventListener(n, e => { startY.delete(e.pointerId); release('p'+e.pointerId); });
}
const tap = (el, fn) => {
  el.addEventListener('pointerdown', e => { e.preventDefault(); fn(); });
  el.addEventListener('click', e => { if (e.detail === 0) fn(); });
};
tap($('blow'), blow);
tap($('slurp'), () => { if (S.len >= 1) finish(false); });
let overAt = 0;
$('start').onclick = start;
addEventListener('keydown', e => {
  if (e.code === 'Space') {
    if (S.state === 'play') { e.preventDefault(); if (!e.repeat) hold('key'); }
    else if (document.activeElement === document.body && !e.repeat && performance.now()-overAt > 1200) { e.preventDefault(); start(); }
  } else if (e.code === 'KeyF' && !e.repeat) blow();
  else if (e.code === 'Enter' && S.state === 'play') { e.preventDefault(); if (!e.repeat && S.len >= 1) finish(false); }
});
addEventListener('keyup', e => { if (e.code === 'Space') { if (S.state==='play') e.preventDefault(); release('key'); } });
const letGo = () => { S.holds.clear(); startY.clear(); $('lift').classList.remove('on'); };
addEventListener('blur', letGo);
addEventListener('contextmenu', e => e.preventDefault());

let last = performance.now(), prevState = 'ready';
function frame(now){
  const dt = Math.min(.05, Math.max(0,(now-last)/1000)); last = now;
  update(dt);
  if (S.state !== prevState) { if (S.state==='over') overAt = now; prevState = S.state; }
  if (S.state !== 'play' && slurpGain) slurpGain.gain.value = 0;
  if (S.msgT > 0 && (S.msgT -= dt) <= 0) $('msg').textContent = '';
  if (S.state === 'play' && (bubbleT -= dt) <= 0) { bubbleT = .09 + Math.random()*.22; if (ac && !muted) tone(150+Math.random()*180, 420+Math.random()*200, .07, .07); }
  draw(now, dt); hud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
