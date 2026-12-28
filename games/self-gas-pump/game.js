'use strict';
(() => {
const $ = id => document.getElementById(id);
const won = n => Math.round(n).toLocaleString('ko-KR');
const PRICE = 1689; // 가상의 리터당 가격
const KEY = 'memezip.selfGasPump.best.v1';
const MUTE = 'memezip.selfGasPump.muted';
const STEP = 1 / 240;
const CHANCES = 3;

// k: 유속이 붙는 정도, max: 최고 유속(원/초), tau: 손을 뗀 뒤 관성(초)
const ROUNDS = [
  {t:10000, k:4200, max:7000,  tau:.30, preview:true, m:'<b>"만원이요."</b> 연습 겸 첫 손님. 이번만 관성 예상치를 알려줍니다.'},
  {t:20000, k:4800, max:8500,  tau:.34, m:'<b>"2만원 가득… 아니 2만원만."</b> 이제 감으로 떼세요.'},
  {t:5000,  k:4200, max:7000,  tau:.34, m:'<b>월급 전날의 5천원.</b> 금방 찹니다. 일찍 떼세요.'},
  {t:30000, k:7000, max:14000, tau:.36, m:'<b>고속 주유기.</b> 유속이 빠른 만큼 관성도 큽니다.'},
  {t:25000, k:4800, max:9000,  tau:.55, m:'<b>느슨한 노즐.</b> 손을 떼도 한참 흐릅니다.'},
  {t:40000, k:6000, max:11000, tau:.38, fog:true, m:'<b>성에 낀 화면.</b> 중간에 금액이 흐려집니다. 리듬을 믿으세요.'},
  {t:50000, k:7500, max:15000, tau:.46, m:'<b>"아빠 카드로 5만원."</b> 마지막 손님. 빠르고, 길게 밀립니다.'}
];

/* ---------- 소리 ---------- */
let muted = store(MUTE) === '1', ac, hum, humGain;
function store(k, v) {
  try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
}
function audio() {
  if (muted) return null;
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  if (!ac) {
    ac = new C();
    const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    hum = ac.createBiquadFilter(); hum.type = 'bandpass'; hum.frequency.value = 500; hum.Q.value = 1.2;
    humGain = ac.createGain(); humGain.gain.value = 0;
    src.connect(hum).connect(humGain).connect(ac.destination); src.start();
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function beep(freq, dur, type = 'square', vol = .06, delay = 0) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + delay;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
function setFlowSound(rate) {
  if (!ac) return;
  humGain.gain.setTargetAtTime(muted || !rate ? 0 : .05 + Math.min(rate / 15000, 1) * .12, ac.currentTime, .03);
  hum.frequency.setTargetAtTime(350 + rate / 10, ac.currentTime, .05);
}
const clunk = () => { beep(110, .09, 'square', .12); beep(70, .12, 'triangle', .15, .02); };
const fanfare = () => [523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, .25, 'triangle', .14, i * .09));
function paintMute() {
  $('mute').textContent = muted ? '🔇 음소거' : '🔊 소리 켬';
  $('mute').setAttribute('aria-pressed', muted);
}
$('mute').addEventListener('click', e => {
  muted = !muted; store(MUTE, muted ? '1' : '0'); paintMute();
  if (muted) setFlowSound(0); else beep(880, .08);
  e.currentTarget.blur();
});

/* ---------- 상태 ---------- */
let idx = 0, results = [], state = 'idle'; // idle | ready | hold | coast | done
let money = 0, rate = 0, heldFor = 0, used = 0, shown = -1, lastTick = 0, raf = 0, prev = 0, acc = 0;

const best = () => { try { return JSON.parse(store(KEY)) || null; } catch (e) { return null; } };
function paintBest() {
  const b = best();
  $('bestStart').textContent = b ? `내 최고 기록 ${won(b.score)}점 · 퍼펙트 ${b.perfect}회` : '아직 기록 없음. 첫 손님을 받아보세요.';
}
function screen(name) { for (const s of ['start','game','result']) $(s).hidden = s !== name; window.scrollTo(0, 0); }

function newGame() { idx = 0; results = []; screen('game'); newRound(); }
function newRound() {
  const r = ROUNDS[idx];
  money = 0; rate = 0; used = 0; shown = -1; state = 'ready';
  $('roundNo').textContent = `손님 ${idx + 1} / ${ROUNDS.length}`;
  $('score').textContent = `${won(total())}점`;
  $('mission').innerHTML = r.m;
  $('target').textContent = won(r.t);
  $('status').textContent = '노즐 준비 완료. 꾹 누르세요.';
  $('after').hidden = true; $('doneBtn').hidden = true;
  $('nozzle').hidden = false; $('nozzle').disabled = false; $('nozzle').textContent = '꾹 눌러 주유';
  paintMoney(); paintChances();
}
const total = () => results.reduce((a, r) => a + r.pts, 0);
const amount = () => Math.floor(money / 10 + 1e-6) * 10;
function paintChances() {
  const left = CHANCES - Math.max(0, used - 1);
  $('chances').textContent = `끊어넣기 ${'💧'.repeat(left)}${'·'.repeat(CHANCES - left)} ${left}번 남음`;
}
function paintMoney() {
  const r = ROUNDS[idx], v = amount();
  const foggy = !!r.fog && state !== 'done' && state !== 'ready' && v > r.t * .55 && v < r.t * .9;
  document.querySelector('.money').classList.toggle('foggy', foggy);
  if (v === shown) return;
  shown = v;
  $('money').textContent = won(v);
  $('liter').textContent = (v / PRICE).toFixed(3);
}

function press() {
  if ($('game').hidden || (state !== 'ready' && state !== 'coast')) return;
  if (used >= CHANCES + 1) return;
  used++; paintChances();
  if (state === 'ready') rate = 0;
  state = 'hold'; heldFor = 0;
  $('doneBtn').hidden = true;
  $('nozzle').classList.add('on'); $('nozzle').textContent = '주유 중… 떼면 멈춤';
  $('game').classList.add('filling');
  clunk();
  if (!raf) { prev = performance.now(); acc = 0; raf = requestAnimationFrame(loop); }
}
function release() {
  if (state !== 'hold') return;
  state = 'coast';
  $('nozzle').classList.remove('on'); $('nozzle').textContent = '흐르는 중…';
  beep(180, .06, 'square', .08);
}
function step() {
  const r = ROUNDS[idx];
  if (state === 'hold') {
    heldFor += STEP;
    const target = Math.min(r.max, 60 + r.k * Math.pow(heldFor, 1.6));
    rate = Math.max(rate * Math.exp(-STEP / r.tau), target);
  } else rate *= Math.exp(-STEP / r.tau);
  money += rate * STEP;
}
function loop(now) {
  raf = 0;
  acc += Math.min((now - prev) / 1000, .1); prev = now;
  while (acc >= STEP && (state === 'hold' || state === 'coast')) {
    step(); acc -= STEP;
    if (state === 'coast' && rate < 45) { settle(); break; }
    if (money >= ROUNDS[idx].t * 2) { release(); finish(); break; } // 2배 초과: 직원 출동
  }
  paintMoney();
  if (state !== 'hold' && state !== 'coast') return;
  setFlowSound(rate);
  if (now - lastTick > Math.max(55, 240 - rate / 40)) { lastTick = now; beep(1500, .025, 'square', .025); }
  const r = ROUNDS[idx];
  $('status').textContent = r.preview
    ? `지금 놓으면 약 ${won(Math.floor((money + rate * r.tau) / 10) * 10)}원`
    : `유속 ${'▮'.repeat(1 + Math.min(9, Math.floor(rate / 1500)))}`;
  raf = requestAnimationFrame(loop);
}
function settle() {
  rate = 0; setFlowSound(0); $('game').classList.remove('filling');
  clunk();
  const diff = amount() - ROUNDS[idx].t;
  if (diff >= 0 || used >= CHANCES + 1) return finish();
  state = 'ready';
  $('status').textContent = `${won(-diff)}원 모자람. 톡 눌러 더 넣거나, 여기서 끝낼 수 있어요.`;
  $('nozzle').textContent = '톡! 끊어넣기';
  $('doneBtn').hidden = false;
}
function judge(diff, oneShot) {
  const d = Math.abs(diff);
  if (d === 0) return oneShot ? [1300, '원샷 퍼펙트! 주유소 사장님이 스카우트합니다'] : [1000, '퍼펙트! 영수증 액자에 넣으세요'];
  if (d <= 10) return [800, '10원 차이… 더 억울한 쪽'];
  if (d <= 30) return [650, '아깝다! 거의 장인'];
  if (d <= 100) return [500, '백원 안쪽이면 선방'];
  if (d <= 500) return [300, '사람 냄새 나는 결과'];
  if (d <= 2000) return [100, '계기판이 당황했습니다'];
  return [0, diff > 0 ? '손님, 제발 그만!' : '기름 냄새만 맡고 가셨습니다'];
}
function finish() {
  if (state === 'done') return;
  state = 'done'; rate = 0; setFlowSound(0);
  $('game').classList.remove('filling'); $('nozzle').classList.remove('on');
  const r = ROUNDS[idx], v = amount(), diff = v - r.t, [pts, say] = judge(diff, used === 1);
  results.push({target: r.t, paid: v, diff, pts});
  paintMoney();
  $('score').textContent = `${won(total())}점`;
  $('status').textContent = `${diff === 0 ? '딱 맞음' : won(Math.abs(diff)) + '원 ' + (diff > 0 ? '초과' : '부족')} · +${won(pts)}점\n${say}`;
  $('status').style.whiteSpace = 'pre-line';
  $('nozzle').hidden = true; $('doneBtn').hidden = true; $('after').hidden = false;
  $('nextBtn').textContent = idx === ROUNDS.length - 1 ? '인증서 받기 🏆' : '다음 손님 ▶';
  if (diff === 0) fanfare(); else beep(diff > 0 ? 150 : 330, .3, 'sawtooth', .07);
}

/* ---------- 결과 ---------- */
function grade(score) {
  if (score >= 7000) return ['S', '인간 주유기'];
  if (score >= 5000) return ['A', '셀프 주유 장인'];
  if (score >= 3000) return ['B', '단골 운전자'];
  if (score >= 1500) return ['C', '초보 셀프러'];
  return ['D', '직원 호출 버튼 애용자'];
}
let summary;
function showResult() {
  const score = total(), perfect = results.filter(r => r.diff === 0).length;
  const error = results.reduce((a, r) => a + Math.abs(r.diff), 0);
  const [g, title] = grade(score), old = best();
  const isNew = !old || score > old.score;
  if (isNew) store(KEY, JSON.stringify({score, perfect, error}));
  summary = {score, perfect, error, g, title};
  screen('result'); drawCard();
  $('resultLine').textContent = isNew ? '🎉 새 최고 기록!' : `최고 기록 ${won(old.score)}점`;
  fanfare();
}
function drawCard() {
  const c = $('card').getContext('2d'), {score, perfect, error, g, title} = summary;
  const F = 'system-ui,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif';
  const text = (s, x, y, size, color = '#17211e', align = 'center', weight = 800) => {
    c.font = `${weight} ${size}px ${F}`; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y);
  };
  c.fillStyle = '#10231f'; c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = '#fbf8ee'; c.fillRect(50, 50, 980, 1250);
  c.strokeStyle = '#e8503a'; c.lineWidth = 12; c.strokeRect(80, 80, 920, 1190);
  text('⛽ 밈집 셀프 주유소', 540, 160, 34, '#c02c18');
  text('주유 감각 인증서', 540, 255, 78);
  text(title, 540, 370, 62, '#c02c18');
  text(`${g}등급`, 540, 450, 44);
  text(`${won(score)}점`, 540, 575, 110);
  text(`퍼펙트 ${perfect}회 · 총 오차 ${won(error)}원`, 540, 645, 36, '#47564f');
  text('목표', 320, 735, 28, '#77837d', 'right'); text('결제', 600, 735, 28, '#77837d', 'right'); text('오차', 920, 735, 28, '#77837d', 'right');
  results.forEach((r, i) => {
    const y = 800 + i * 58;
    text(`${i + 1}`, 130, y, 32, '#77837d', 'left');
    text(`${won(r.target)}원`, 320, y, 34, '#17211e', 'right');
    text(`${won(r.paid)}원`, 600, y, 34, '#17211e', 'right');
    text(r.diff === 0 ? '★ 딱!' : (r.diff > 0 ? '+' : '−') + won(Math.abs(r.diff)), 920, y, 34, r.diff === 0 ? '#0a7d55' : '#c02c18', 'right');
  });
  text('위 사람은 손을 뗀 뒤의 기름까지 책임졌음을 인증합니다.', 540, 1210, 30, '#47564f', 'center', 600);
  text('memezip.me', 540, 1250, 26, '#77837d');
}
$('saveBtn').addEventListener('click', () => {
  $('card').toBlob(blob => {
    if (!blob) return;
    const a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = `self-gas-pump-${summary.score}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, 'image/png');
});

/* ---------- 입력 ---------- */
let pointer = null, keyHeld = false;
const noz = $('nozzle');
noz.addEventListener('pointerdown', e => {
  if (e.button !== 0 || pointer !== null || keyHeld) return;
  e.preventDefault(); pointer = e.pointerId;
  try { noz.setPointerCapture(e.pointerId); } catch (err) {}
  press();
});
const up = e => { if (e.pointerId !== pointer) return; pointer = null; release(); };
['pointerup','pointercancel','lostpointercapture'].forEach(t => noz.addEventListener(t, up));
window.addEventListener('pointerup', up);
document.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' || $('game').hidden) return;
  e.preventDefault();
  if (e.repeat || keyHeld || pointer !== null) return;
  keyHeld = true; press();
});
window.addEventListener('keyup', e => {
  if (e.code !== 'Space') return;
  if (!$('game').hidden) e.preventDefault();
  if (keyHeld) { keyHeld = false; release(); }
});
const letGo = () => { pointer = null; keyHeld = false; release(); };
window.addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });

$('startBtn').addEventListener('click', e => { e.currentTarget.blur(); audio(); newGame(); });
$('retryBtn').addEventListener('click', e => { e.currentTarget.blur(); newGame(); });
$('quitBtn').addEventListener('click', e => { e.currentTarget.blur(); newGame(); });
$('nextBtn').addEventListener('click', e => {
  e.currentTarget.blur();
  if (++idx >= ROUNDS.length) showResult(); else newRound();
});
$('doneBtn').addEventListener('click', e => { e.currentTarget.blur(); if (state === 'ready') finish(); });

paintMute(); paintBest();
})();
