(() => {
'use strict';
const $ = id => document.getElementById(id);
const NAMES = ['위', '오른쪽', '아래', '왼쪽'];
const KEYS = {ArrowUp:0, ArrowRight:1, ArrowDown:2, ArrowLeft:3, KeyW:0, KeyD:1, KeyS:2, KeyA:3};
// speed: gauge %/s, half: green zone half width, rise: broth %/s
const ROUNDS = [
  {name:'멸치볶음 통',   speed:72,  half:11, mid:68, rise:2.5, start:20, tip:'몸풀기! 초록에서 손을 떼세요'},
  {name:'깍두기 통',     speed:80,  half:10, mid:62, rise:3.5, start:30, tip:'깍두기 국물이 출렁'},
  {name:'빡빡한 새 패킹',speed:88,  half:9,  mid:80, rise:3.5, start:30, tip:'뻑뻑해서 더 세게!'},
  {name:'헐거운 헌 통',  speed:84,  half:9,  mid:48, rise:4.5, start:40, tip:'살살! 낡은 날개입니다'},
  {name:'동치미 통',     speed:96,  half:8,  mid:66, rise:6,   start:45, tip:'국물이 빠르게 차올라요'},
  {name:'김장 대왕통',   speed:105, half:7.5,mid:74, rise:6.5, start:50, tip:'마지막! 엄마가 보고 있다'}
];
const BEST = 'kimchiLid.best', MUTE = 'kimchiLid.mute';
const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch {} }
};
let muted = store.get(MUTE) === '1', ac = null;

function tone(freq, dur, type='square', vol=.12, to=0, delay=0){
  if (muted) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  } catch {}
}
const sfx = {
  click(){ tone(1900,.04); tone(900,.07,'square',.14,300,.04); },
  weak(){ tone(240,.12,'triangle',.18,180); },
  boing(){ tone(180,.35,'sine',.3,760); },
  clear(){ [523,659,784,1047].forEach((f,i)=>tone(f,.16,'triangle',.16,0,i*.08)); },
  spill(){ tone(300,.6,'sawtooth',.15,60); }
};

let S = null, last = 0;
const flaps = [...document.querySelectorAll('.flap')];

function show(id){ for (const s of ['start','play','end']) $(s).hidden = s !== id; }
function bestText(){
  const b = Number(store.get(BEST) || 0);
  return b ? `🏆 최고 기록 ${b.toLocaleString()}점` : '아직 기록이 없어요';
}
function newGame(){
  S = {phase:'play', r:0, lives:3, score:0, mistakes:0, perfect:0, cleared:0, time:0, hold:null};
  show('play'); setupRound(); window.scrollTo(0,0);
}
function setupRound(){
  const R = ROUNDS[S.r];
  Object.assign(S, {phase:'play', locked:[false,false,false,false], lockOrder:[], pts:[0,0,0,0], broth:R.start, roundScore:0, clean:true, hold:null});
  $('zone').style.left = (R.mid - R.half) + '%';
  $('zone').style.width = (R.half * 2) + '%';
  $('force').style.width = '0';
  $('label').innerText = `${R.name}\n${S.r+1}/${ROUNDS.length}`;
  $('hint').textContent = R.tip;
  $('spill').style.opacity = 0;
  pop('');
  render();
}
// The side that must be locked next, or null when any open side is fine.
function need(){
  for (const s of S.lockOrder) if (!S.locked[(s+2)%4]) return (s+2)%4;
  return null;
}
function render(){
  const n = need();
  flaps.forEach((f,i) => {
    f.classList.toggle('locked', S.locked[i]);
    f.classList.toggle('next', n === i && S.r < 3);
    f.classList.toggle('hold', S.hold?.side === i);
    f.firstChild.textContent = S.locked[i] ? '🔒' : NAMES[i];
  });
  $('round').textContent = `${S.r+1}R`;
  $('lives').textContent = '🧻'.repeat(S.lives) || '행주 없음';
  $('score').textContent = `${S.score.toLocaleString()}점`;
  renderBroth();
}
function renderBroth(){
  $('brothFill').style.width = Math.min(100,S.broth) + '%';
  $('brothText').textContent = `국물 압력 ${Math.floor(Math.min(100,S.broth))}%`;
}
function pop(t, color='#3a2317'){ $('pop').textContent = t; $('pop').style.color = color; }
function anim(el, cls){ el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function buzz(p){ if (navigator.vibrate) try { navigator.vibrate(p); } catch {} }

function press(side, source){
  if (!S || S.phase !== 'play' || S.hold) return;
  if (S.locked[side]) { pop('이미 잠겼어요'); return; }
  S.hold = {side, source, force:0, over:0};
  $('force').style.width = '0';
  render();
}
function cancel(){
  if (!S?.hold) return;
  S.hold = null; $('force').style.width = '0'; render();
}
function release(source){
  if (!S?.hold || S.phase !== 'play' || (source && S.hold.source !== source)) return;
  const {side, force} = S.hold, R = ROUNDS[S.r], opp = (side+2)%4, n = need();
  S.hold = null;
  const diff = force - R.mid;
  if (n !== null && side !== n) {
    // lid tilts: the lonely locked wing springs open
    const lonely = (n+2)%4;
    unlock(lonely);
    mistake(14, `순서! ${NAMES[lonely]} 날개가 튕겼다`, lonely);
  } else if (diff > R.half) {
    const had = S.locked[opp];
    if (had) unlock(opp);
    mistake(had ? 22 : 16, had ? `너무 세! 반대쪽 ${NAMES[opp]} 펑!` : '너무 세! 국물 찍!', had ? opp : side);
  } else if (diff < -R.half) {
    S.clean = false; S.mistakes++; S.broth += 4; sfx.weak(); pop('헐거워… 덜 눌렸어요', '#8a5a00');
  } else {
    const acc = 1 - Math.abs(diff)/R.half, pts = Math.round(100 + 100*acc);
    S.locked[side] = true; S.lockOrder.push(side); S.pts[side] = pts; S.roundScore += pts; S.score += pts;
    if (acc > .65) { S.perfect++; pop(`완벽 딸깍! +${pts}`, '#178a43'); } else pop(`딸깍! +${pts}`, '#178a43');
    S.broth = Math.max(0, S.broth - 4);
    sfx.click(); buzz(25);
  }
  $('force').style.width = force + '%';
  render();
  if (S.locked.every(Boolean)) roundClear();
  else if (S.broth >= 100) overflow();
}
function unlock(i){
  // a sprung wing gives its points back, so it cannot be farmed
  S.score -= S.pts[i]; S.roundScore -= S.pts[i]; S.pts[i] = 0;
  S.locked[i] = false;
  S.lockOrder = S.lockOrder.filter(s => s !== i);
}
function mistake(amount, msg, flapIndex){
  S.clean = false; S.mistakes++; S.broth += amount;
  sfx.boing(); buzz([40,30,60]); pop(msg, '#d93a2b');
  anim(flaps[flapIndex], 'bounce'); anim($('lid'), 'shake');
}
function roundClear(){
  S.phase = 'between'; S.cleared++;
  const bonus = Math.round((100 - Math.min(100,S.broth))*3) + (S.clean ? 200 : 0);
  S.score += bonus; sfx.clear(); render();
  pop(`밀폐 성공! 보너스 +${bonus}`, '#178a43');
  later(nextRound, 1000);
}
function overflow(){
  S.phase = 'between'; S.lives--; S.hold = null;
  // a failed round is replayed, so its points do not count twice
  S.score -= S.roundScore;
  sfx.spill(); buzz(200); anim($('lid'),'shake'); $('spill').style.opacity = 1;
  render(); pop(S.lives ? '국물 넘침! 행주 1장 사용' : '국물 대참사…', '#d93a2b');
  later(() => S.lives ? setupRound() : finish(), 1300);
}
function nextRound(){ if (++S.r >= ROUNDS.length) { S.r = ROUNDS.length-1; finish(); } else setupRound(); }
function later(fn, ms){ const game = S; setTimeout(() => { if (S === game) fn(); }, ms); }

function grade(){
  if (S.cleared === 6 && S.mistakes === 0) return ['밀폐의 신','냄새 분자 하나도 못 빠져나감'];
  if (S.cleared === 6 && S.mistakes <= 4) return ['반찬통 장인','엄마도 뚜껑을 맡기는 손'];
  if (S.cleared === 6) return ['냉장고 수호자','조금 샜지만 지켜냈다'];
  if (S.cleared >= 3) return ['행주 담당','닦는 속도는 일류'];
  return ['국물 방류범','오늘 냉장고는 김치 향'];
}
function finish(){
  S.phase = 'end';
  const prev = Number(store.get(BEST) || 0), isNew = S.score > prev;
  if (isNew) store.set(BEST, String(S.score));
  const [title, line] = grade();
  drawCert(title, line);
  $('endTitle').textContent = isNew ? '🎉 새 최고 기록!' : '밀폐 작업 종료';
  $('endStat').textContent = `${bestText()} · ${S.time.toFixed(1)}초`;
  show('end'); window.scrollTo(0,0);
}

const canvas = document.createElement('canvas');
canvas.width = 1080; canvas.height = 1350;
function drawCert(title, line){
  const c = canvas.getContext('2d'), F = 'system-ui,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif';
  const text = (t,y,size,color='#3a2317',weight=800) => { c.font = `${weight} ${size}px ${F}`; c.fillStyle = color; c.fillText(t,540,y,920); };
  const box = (x,y,w,h,r,fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.fill(); };
  c.textAlign = 'center'; c.textBaseline = 'middle';
  box(0,0,1080,1350,0,'#d93a2b'); box(36,36,1008,1278,36,'#fff4e2');
  text('밀 폐 인 증 서',140,72);
  text('김치통 뚜껑 네 면 잠그기',225,36,'#8a5a3b',600);
  // tub with four wings
  const done = S.cleared === 6, wing = done ? '#178a43' : '#2f7fa3';
  box(410,296,260,62,18,wing); box(410,682,260,62,18,wing); box(316,390,62,260,18,wing); box(702,390,62,260,18,wing);
  box(372,352,336,336,44,'#5aa9c9'); box(386,366,308,308,32,'#bfe6f5');
  box(430,460,220,120,20,'#d93a2b');
  c.font = `800 46px ${F}`; c.fillStyle = '#fff'; c.fillText(done ? '완전밀폐' : '국물주의',540,522);
  text(title,850,104,'#d93a2b',900);
  text(line,945,40);
  text(`${S.score.toLocaleString()}점`,1060,100);
  text(`통 ${S.cleared}/6 밀폐 · 실수 ${S.mistakes}회 · 완벽 딸깍 ${S.perfect}회`,1160,36,'#3a2317',600);
  text(`${S.time.toFixed(1)}초 · 너도 네 면 다 잠글 수 있어?`,1232,34,'#8a5a3b',600);
  $('cert').src = canvas.toDataURL('image/png');
}
$('save').onclick = () => {
  canvas.toBlob(b => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'kimchi-lid-certificate.png';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, 'image/png');
};

function frame(now){
  const dt = Math.min(.05, (now - last)/1000 || 0); last = now;
  if (S?.phase === 'play' && !document.hidden) {
    const R = ROUNDS[S.r];
    S.time += dt; S.broth += R.rise*dt; renderBroth();
    if (S.hold) {
      S.hold.force = Math.min(100, S.hold.force + R.speed*dt);
      $('force').style.width = S.hold.force + '%';
      // holding at full force snaps by itself as "too strong"
      if (S.hold.force >= 100 && (S.hold.over += dt) > .25) release();
    }
    if (S.phase === 'play' && S.broth >= 100) overflow();
  }
  requestAnimationFrame(frame);
}

flaps.forEach((f,i) => {
  f.addEventListener('pointerdown', e => {
    if (e.button) return;
    e.preventDefault();
    try { f.setPointerCapture(e.pointerId); } catch {}
    press(i, 'p' + e.pointerId);
  });
  f.addEventListener('pointerup', e => release('p' + e.pointerId));
  f.addEventListener('pointercancel', cancel);
});
document.addEventListener('contextmenu', e => { if (e.target.closest('#stage')) e.preventDefault(); });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code in KEYS && !$('play').hidden) { e.preventDefault(); if (!e.repeat) press(KEYS[e.code], e.code); }
  else if (e.code === 'KeyR' && !e.repeat && S) newGame();
  else if (e.code === 'KeyM' && !e.repeat) toggleMute();
});
document.addEventListener('keyup', e => release(e.code));
window.addEventListener('blur', cancel);
document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });

function paintMute(){ $('mute').textContent = muted ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', muted); $('mute').setAttribute('aria-label', muted ? '소리 켜기' : '음소거'); }
function toggleMute(){ muted = !muted; store.set(MUTE, muted ? '1' : '0'); paintMute(); if (!muted) sfx.click(); }
$('mute').onclick = toggleMute;
$('go').onclick = () => { newGame(); tone(660,.08); };
$('again').onclick = newGame;
paintMute();
$('bestStart').textContent = bestText();
requestAnimationFrame(frame);
})();
