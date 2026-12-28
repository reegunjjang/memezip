'use strict';
(() => {
const $ = id => document.getElementById(id);
const IGNITE = 20, OFF_AT = 90, LIMIT = 12;
const DISHES = [
  { name:'라면 물 끓이기', hint:'배고프다. 거의 센 불로 확!', p:88, guide:true },
  { name:'김치찌개 뭉근히', hint:'보글보글. 넘치지 않는 중불 아래.', p:44, guide:true },
  { name:'계란말이', hint:'겉은 노랗게, 타지 않게 약불.', p:28, kick:true },
  { name:'미역국 한소끔', hint:'센 것도 약한 것도 아닌 중불.', p:62 },
  { name:'바삭한 누룽지', hint:'눌어붙되 타면 안 돼요. 더 약하게.', p:19, kick:true },
  { name:'호박죽 젓기', hint:'튀지 않게, 은근한 약불.', p:34, kick:true },
  { name:'사골 육수 밤새 고기', hint:'꺼지기 직전의 실불. 손 떨림 주의!', p:8, kick:true }
];
const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch {} }
};
const BEST = 'stove-flame.best', MUTE = 'stove-flame.mute';

/* ---------- 소리 (Web Audio, 파일 없음) ---------- */
let ac, master, noiseBuf, hiss, muted = store.get(MUTE) === '1';
function audio(){
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  if (!ac) {
    ac = new C();
    master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .6;
    hiss = ac.createGain(); hiss.gain.value = 0;
    src.connect(f); f.connect(hiss); hiss.connect(master); src.start();
    hiss.filter = f;
  }
  if (ac.state === 'suspended') ac.resume();
}
function burst(dur, freq, vol, delay = 0, type = 'highpass'){
  if (!ac) return;
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + .02);
}
function tone(freq, dur, delay = 0, type = 'triangle', vol = .18, to){
  if (!ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
}
const sfx = {
  ignite(){ for (let i = 0; i < 3; i++) burst(.03, 3500, .6, i * .11); burst(.5, 500, .5, .34, 'lowpass'); },
  tick(){ burst(.012, 4000, .12); },
  off(){ tone(260, .35, 0, 'sine', .22, 60); burst(.6, 5000, .1, .05); },
  flare(){ burst(.55, 900, .8, 0, 'lowpass'); tone(90, .4, 0, 'sawtooth', .2, 220); },
  good(){ [660, 880, 1320].forEach((f, i) => tone(f, .16, i * .08)); },
  ok(){ tone(520, .12); tone(660, .16, .09); },
  bad(){ tone(220, .25, 0, 'square', .12, 150); tone(150, .35, .2, 'square', .12, 100); }
};
function paintMute(){ $('mute').textContent = muted ? '소리 끔' : '소리 켬'; $('mute').setAttribute('aria-pressed', muted); }
$('mute').onclick = () => {
  muted = !muted; store.set(MUTE, muted ? '1' : '0'); audio();
  if (master) master.gain.value = muted ? 0 : 1; paintMute();
};

/* ---------- 상태 ---------- */
let state = 'start', idx = 0, results = [], dial = 0, lit = false, armed = true, lighting = 0;
let target = 0, kickAt = null, offCount = 0, timeLeft = LIMIT, shown = 0, flare = 0, nextAt = 0, msgUntil = 0;

/* 다이얼 → 화력. 약불 쪽일수록 조금만 돌려도 크게 변함 */
const power = d => d < IGNITE ? 100 : 100 - 96 * Math.pow(Math.min(1, (d - IGNITE) / (OFF_AT - IGNITE)), 1.8);

function say(text, color = '#fff', ms = 1400){ $('msg').textContent = text; $('msg').style.color = color; msgUntil = ms ? performance.now() + ms : Infinity; }

function setDial(v){
  if (state !== 'play') return;
  const prev = dial;
  dial = Math.max(0, Math.min(100, v));
  if (Math.floor(dial / 2) !== Math.floor(prev / 2)) sfx.tick();
  if (!lit) {
    if (dial <= IGNITE - 2) { armed = true; lighting = 0; }
    if (armed && dial >= IGNITE && dial <= OFF_AT && !lighting) { lighting = .42; armed = false; sfx.ignite(); say('딱, 딱, 딱…', '#ffd27a', 500); }
    else if (dial > OFF_AT) lighting = 0;
  } else if (dial < IGNITE - 2) {
    lit = false; armed = true; say('가스를 잠갔어요', '#ddd');
  } else if (dial > OFF_AT) {
    lit = false; armed = false; offCount++; sfx.off();
    say('픽… 꺼졌다! 왼쪽 끝까지 돌려 다시 점화', '#ff8d7a', 0);
  } else if (kickAt !== null && prev < kickAt && dial >= kickAt) {
    kickAt = null; dial = IGNITE + 4; flare = .9; drag = null; stopHold(); sfx.flare();
    say('덜컥!! 강불로 튐!', '#ffb02b', 1600);
    if (navigator.vibrate) navigator.vibrate(80);
  }
  drawKnob();
}

function startGame(){
  audio(); idx = 0; results = []; show('play'); startRound();
}
function show(name){
  for (const s of ['start', 'play', 'end']) $(s).hidden = s !== name;
  window.scrollTo(0, 0);
}
function startRound(){
  const d = DISHES[idx];
  state = 'play'; dial = 0; lit = false; armed = true; lighting = 0; offCount = 0; timeLeft = LIMIT; shown = 0; flare = 0; drag = null; stopHold();
  target = d.p + (idx === 6 ? Math.round(Math.random() * 2) : Math.round(Math.random() * 8) - 4);
  const targetDial = IGNITE + (OFF_AT - IGNITE) * Math.pow((100 - target) / 96, 1 / 1.8);
  kickAt = d.kick ? Math.max(IGNITE + 8, targetDial - 6 - Math.random() * 10) : null;
  $('round').textContent = `${idx + 1} / ${DISHES.length}`;
  $('dish').textContent = d.name; $('hint').textContent = d.hint;
  $('ok').disabled = true; $('ok').textContent = '이 불이다!';
  say('다이얼을 오른쪽으로 돌려 점화!', '#ffd27a', 0);
  drawKnob(); $('dial').focus({ preventScroll:true });
}
function judge(timeout){
  if (state !== 'play' || (flare > 0 && !timeout)) return;
  const p = lit ? (flare > 0 ? 100 : power(dial)) : 0, err = Math.abs(p - target);
  let score = lit ? Math.round(Math.max(0, 100 - Math.max(0, err - 2.5) * 4)) : 0;
  score = Math.max(0, score - offCount * 10);
  const word = !lit ? '불이 꺼져 있어요' : err <= 2.5 ? '완벽한 불!' : err <= 8 ? '아주 좋아요' : p > target ? (err > 20 ? '다 탄다!' : '살짝 세요') : (err > 20 ? '식겠어요' : '살짝 약해요');
  results.push({ name:DISHES[idx].name, score, word, off:offCount });
  state = 'reveal'; drag = null; stopHold();
  score >= 90 ? sfx.good() : score >= 60 ? sfx.ok() : sfx.bad();
  say(`${timeout ? '시간 끝! ' : ''}${word} +${score}점${offCount ? ` (꺼짐 ${offCount}회 -${offCount * 10})` : ''}`, score >= 90 ? '#9dff9d' : score >= 60 ? '#ffe27a' : '#ff8d7a', 0);
  $('ok').textContent = idx === DISHES.length - 1 ? '결과 보기' : '다음 요리';
  $('ok').disabled = false; nextAt = performance.now() + 350;
}
function next(){
  if (state !== 'reveal' || performance.now() < nextAt) return;
  if (++idx < DISHES.length) startRound(); else finish();
}
const GRADES = [[650,'약불의 신'],[560,'집밥 장인'],[450,'자취 고수'],[300,'냄비 태워본 사람'],[0,'배달앱 VIP']];
const total = () => results.reduce((a, r) => a + r.score, 0);
const grade = n => GRADES.find(g => n >= g[0])[1];
function finish(){
  state = 'end'; show('end');
  const n = total(), old = +store.get(BEST) || 0, isBest = n > old;
  if (isBest) store.set(BEST, n);
  $('best').textContent = Math.max(n, old);
  $('newbest').textContent = isBest ? '새 최고 기록!' : `최고 기록 ${old}점`;
  $('grade').textContent = grade(n); $('total').textContent = n;
  $('list').replaceChildren(...results.map(r => {
    const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span');
    a.textContent = `${r.name} · ${r.word}`; b.textContent = `${r.score}점`; li.append(a, b); return li;
  }));
}

/* ---------- 입력 ---------- */
let drag = null, holdT = 0, holdI = 0;
const dialEl = $('dial');
function angle(e){
  const r = dialEl.getBoundingClientRect();
  return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI;
}
dialEl.addEventListener('pointerdown', e => {
  if (state !== 'play') return;
  e.preventDefault(); audio(); drag = { id:e.pointerId, a:angle(e) };
  try { dialEl.setPointerCapture(e.pointerId); } catch {}
});
dialEl.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const a = angle(e), delta = ((a - drag.a + 540) % 360) - 180;
  drag.a = a; setDial(dial + delta / 2.7);
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) dialEl.addEventListener(t, () => drag = null);
dialEl.addEventListener('wheel', e => { e.preventDefault(); audio(); setDial(dial + Math.sign(e.deltaY) * (e.shiftKey ? 5 : 1.5)); }, { passive:false });
function stopHold(){ clearTimeout(holdT); clearInterval(holdI); }
function nudge(el, dir){
  el.addEventListener('pointerdown', e => {
    if (e.button) return;
    e.preventDefault(); audio(); stopHold(); setDial(dial + dir);
    holdT = setTimeout(() => holdI = setInterval(() => setDial(dial + dir), 60), 260);
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, stopHold);
  el.addEventListener('click', e => { if (e.detail === 0) { audio(); setDial(dial + dir); } });
  el.addEventListener('contextmenu', e => e.preventDefault());
}
nudge($('less'), -1); nudge($('more'), 1);
window.addEventListener('blur', () => { stopHold(); drag = null; });
$('ok').onclick = () => { audio(); state === 'play' ? judge(false) : next(); };
$('go').onclick = startGame;
$('again').onclick = startGame;
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const step = e.shiftKey ? 5 : 1;
  if (state === 'play' && ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)) {
    e.preventDefault(); audio(); setDial(dial + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? step : -step));
  } else if (e.key === 'Enter' || e.key === ' ') {
    if (e.target.id === 'mute' || e.target.id === 'save') return;
    e.preventDefault(); if (e.repeat) return;
    if (state === 'start') startGame(); else if (state === 'play') { if (lit) judge(false); }
    else if (state === 'reveal') next(); else if (state === 'end') startGame();
  } else if ((e.key === 'r' || e.key === 'R' || e.key === 'ㄱ') && state === 'end') startGame();
});

/* ---------- 그리기 ---------- */
function flame(c, x, y, h, w, t, seed){
  const sway = Math.sin(t * 13 + seed * 2.1) * w * .25, hh = h * (.92 + .08 * Math.sin(t * 17 + seed * 5));
  for (const [k, color] of [[1, 'rgba(50,120,255,.85)'], [.55, 'rgba(160,235,255,.95)']]) {
    c.fillStyle = color; c.beginPath(); c.moveTo(x - w * k, y);
    c.quadraticCurveTo(x - w * k, y - hh * k * .55, x + sway * k, y - hh * k);
    c.quadraticCurveTo(x + w * k, y - hh * k * .55, x + w * k, y);
    c.closePath(); c.fill();
  }
  if (h > 70) { c.fillStyle = 'rgba(255,160,40,.8)'; c.beginPath(); c.ellipse(x + sway, y - hh * .94, w * .3, hh * .09, 0, 0, 7); c.fill(); }
}
const height = p => 6 + p * .92;
function burner(c, p, t){
  const base = 205;
  c.fillStyle = '#3a3330'; c.beginPath(); c.roundRect(20, base + 8, 320, 34, 10); c.fill();
  c.fillStyle = '#151212'; c.beginPath(); c.ellipse(180, base + 8, 92, 14, 0, 0, 7); c.fill();
  c.fillStyle = '#726a66'; c.beginPath(); c.roundRect(108, base - 3, 144, 13, 6); c.fill();
  if (p > 0) for (let i = 0; i < 9; i++) flame(c, 116 + i * 16, base - 2, height(p), 7.5, t, i);
}
function pot(c, p, t, dishIdx){
  const y = 104;
  c.fillStyle = '#8b8b92'; c.fillRect(82, y + 3, 196, 5);
  c.fillStyle = ['#d9a441','#b9503a','#4b4b52','#6b8f8a','#5a4a40','#d98a2b','#a8a39a'][dishIdx];
  if (dishIdx === 2) { c.beginPath(); c.roundRect(98, y - 26, 164, 29, 5); c.fill(); c.fillRect(260, y - 20, 70, 8); c.fillStyle = '#ffd84a'; c.beginPath(); c.roundRect(125, y - 38, 110, 17, 8); c.fill(); }
  else { c.beginPath(); c.roundRect(104, y - 52, 152, 55, [4,4,22,22]); c.fill(); c.fillRect(84, y - 42, 24, 9); c.fillRect(252, y - 42, 24, 9); c.fillStyle = '#ffffff30'; c.fillRect(104, y - 52, 152, 8); }
  if (p > 0) {
    c.fillStyle = '#ffffffaa';
    for (let i = 0; i < 9; i++) {
      const u = (t * (.25 + p / 90) + i * .137) % 1;
      c.globalAlpha = (1 - u) * Math.min(1, p / 45 + .15);
      c.beginPath(); c.arc(125 + (i * 47) % 112 + Math.sin(t * 3 + i) * 4, y - 55 - u * 40, 2 + p / 30, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }
}
function guideLine(c, p, label){
  const y = 203 - height(p);
  c.save(); c.setLineDash([6, 5]); c.strokeStyle = '#7dff8a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(70, y); c.lineTo(290, y); c.stroke();
  c.fillStyle = '#7dff8a'; c.font = 'bold 12px sans-serif'; c.fillText(label, 294, y + 4); c.restore();
}
const sctx = $('stove').getContext('2d'), rctx = $('ref').getContext('2d'), hctx = $('hero').getContext('2d'), kctx = $('knob').getContext('2d');
function drawKnob(){
  $('dial').setAttribute('aria-valuenow', Math.round(dial));
  const c = kctx, rad = d => (d * 2.7 - 225) * Math.PI / 180;
  c.clearRect(0, 0, 220, 220); c.save(); c.translate(110, 110);
  const arc = (a, b, color) => { c.strokeStyle = color; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 97, rad(a), rad(b)); c.stroke(); };
  arc(0, IGNITE, '#6b625c'); arc(IGNITE, 62, '#ff6a2b'); arc(62, OFF_AT, '#5cb8ff'); arc(OFF_AT, 100, '#e23b3b');
  c.fillStyle = '#d8d0c8'; c.beginPath(); c.arc(0, 0, 80, 0, 7); c.fill();
  c.fillStyle = '#b4aba2'; c.beginPath(); c.arc(0, 0, 68, 0, 7); c.fill();
  c.rotate(rad(dial)); c.fillStyle = '#3b332e'; c.beginPath(); c.roundRect(-58, -17, 122, 34, 17); c.fill();
  c.fillStyle = '#ff4b2b'; c.beginPath(); c.arc(49, 0, 8, 0, 7); c.fill();
  c.restore();
  c.fillStyle = '#fdf3e4'; c.font = 'bold 15px sans-serif'; c.textAlign = 'center';
  c.fillText('잠금', 38, 212); c.fillText('꺼짐', 184, 212);
}
let last = performance.now();
function frame(now){
  const dt = Math.min(.1, (now - last) / 1000), t = now / 1000; last = now;
  if (state === 'play') {
    timeLeft -= dt;
    if (lighting > 0 && (lighting -= dt) <= 0) { lighting = 0; if (dial >= IGNITE - 2 && dial <= OFF_AT) { lit = true; say('점화! 불 크기를 맞추세요', '#9fd4ff', 1100); } else armed = true; }
    if (timeLeft <= 0) judge(true);
  }
  flare = Math.max(0, flare - dt);
  const real = lit ? (flare > 0 ? 100 : power(dial)) : 0;
  shown = lit ? shown + (real - shown) * Math.min(1, dt * 14) : 0;
  if (hiss) {
    const on = (state === 'play' || state === 'reveal') && lit;
    hiss.gain.setTargetAtTime(on ? .015 + shown / 100 * .16 : 0, ac.currentTime, .05);
    hiss.filter.frequency.setTargetAtTime(350 + shown * 9, ac.currentTime, .05);
  }
  if (state === 'play' || state === 'reveal') {
    $('ok').disabled = state === 'play' ? !lit || flare > 0 : false;
    $('time').style.transform = `scaleX(${Math.max(0, timeLeft / LIMIT)})`;
    $('time').style.background = timeLeft < 3 ? '#ff4b2b' : '#ffb347';
    if (now > msgUntil) $('msg').textContent = '';
    const c = sctx; c.clearRect(0, 0, 360, 250);
    burner(c, shown, t); pot(c, shown, t, idx);
    if (state === 'reveal') guideLine(c, target, '목표');
    else if (DISHES[idx].guide) guideLine(c, target, '여기');
    if (flare > 0) { c.fillStyle = `rgba(255,140,30,${flare * .25})`; c.fillRect(0, 0, 360, 250); }
    rctx.clearRect(0, 0, 96, 96); rctx.fillStyle = '#726a66'; rctx.fillRect(16, 82, 64, 6);
    for (let i = 0; i < 4; i++) flame(rctx, 25 + i * 15.3, 83, height(target) * .75, 7, t, i);
  } else if (state === 'start') {
    hctx.clearRect(0, 0, 360, 200); hctx.save(); hctx.translate(0, -48);
    burner(hctx, 30 + 12 * Math.sin(t * 1.5), t); pot(hctx, 35, t, 1); hctx.restore();
  }
  requestAnimationFrame(frame);
}

/* ---------- 상장 PNG 1080×1350 ---------- */
function certificate(){
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
  const c = cv.getContext('2d'), n = total();
  const font = (s, w = 700) => c.font = `${w} ${s}px system-ui, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
  c.fillStyle = '#fbf1dc'; c.fillRect(0, 0, 1080, 1350);
  c.strokeStyle = '#b8862b'; c.lineWidth = 22; c.strokeRect(35, 35, 1010, 1280);
  c.lineWidth = 4; c.strokeRect(65, 65, 950, 1220);
  c.textAlign = 'center'; c.fillStyle = '#2a1d12';
  font(96, 900); c.fillText('상 장', 540, 200);
  font(34); c.fillStyle = '#8a6a3a'; c.fillText('가스레인지 딱 맞는 약불 맞추기', 540, 262);
  c.fillStyle = '#c2501a'; font(92, 900); c.fillText(grade(n), 540, 400);
  c.fillStyle = '#2a1d12'; font(150, 900); c.fillText(`${n}점`, 540, 570);
  font(32); c.fillText('700점 만점', 540, 625);
  results.forEach((r, i) => {
    const y = 705 + i * 54;
    c.textAlign = 'left'; font(32); c.fillText(r.name, 170, y);
    c.textAlign = 'right'; c.fillText(`${r.score}점`, 910, y);
    c.fillStyle = '#d9c49b'; c.fillRect(170, y + 15, 740, 2); c.fillStyle = '#2a1d12';
  });
  c.textAlign = 'center'; font(33);
  c.fillText('위 사람은 가스 다이얼을 섬세하게 돌려', 540, 1120);
  c.fillText('냄비의 평화를 지켰기에 이 상장을 드립니다.', 540, 1170);
  font(28); c.fillStyle = '#8a6a3a'; c.fillText(`${new Date().toLocaleDateString('ko-KR')} · 전국 약불 협회(가상)`, 540, 1245);
  return cv;
}
$('save').onclick = () => certificate().toBlob(b => {
  if (!b) return;
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `yakbul-${total()}.png`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}, 'image/png');

$('best').textContent = store.get(BEST) ?? '-';
paintMute(); drawKnob(); requestAnimationFrame(frame);
})();
