'use strict';
(() => {
const $ = id => document.getElementById(id);
const BEST = 'doorlock-code.best.v1', MUTE = 'doorlock-code.mute';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
// len: 자리수, show: 암기 시간, time: 제한 시간, away/look/warn: 이웃 시선(초)
const ROUNDS = [
  { len: 4, show: 2.6, time: 14, away: [2.2, 3.0], look: [0.9, 1.3], warn: .60, note: '평범한 귀갓길' },
  { len: 4, show: 2.2, time: 13, away: [1.7, 2.6], look: [1.0, 1.5], warn: .55, note: '이웃이 슬슬 심심함' },
  { len: 4, show: 2.0, time: 12, away: [1.4, 2.3], look: [1.0, 1.6], warn: .50, note: '괜히 헛기침하는 이웃' },
  { len: 5, show: 2.6, time: 14, away: [1.4, 2.2], look: [1.1, 1.7], warn: .45, note: '보안 강화: 5자리' },
  { len: 5, show: 2.4, time: 13, away: [1.2, 2.0], look: [1.1, 1.8], warn: .42, note: '고개 돌리는 척 주의', feint: .3 },
  { len: 6, show: 3.0, time: 15, away: [1.2, 2.0], look: [1.1, 1.8], warn: .40, note: '보안 강화: 6자리', feint: .3 },
  { len: 6, show: 3.0, time: 17, away: [1.1, 1.9], look: [1.1, 1.8], warn: .38, note: '랜덤 키패드! 숫자 위치가 섞였다', feint: .35, shuffle: true }
];
const KEYS = ['1','2','3','4','5','6','7','8','9','*','0','#'];
const rand = (a, b) => a + Math.random() * (b - a);
let S = null, gaze = 'away', gazeT = 0, gazeAge = 0, phase = 'title', phaseT = 0, lockout = 0, last = 0;
let coverBtn = false, coverKey = false, coverDownAt = 0, stamina = 100, tired = false;

/* 소리 */
let AC = null, muted = store.get(MUTE) === '1';
function audio() {
  if (muted) return null;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { return null; }
  return AC;
}
function tone(f, at, dur, type = 'square', vol = .07) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
const sfx = {
  key: k => tone(880 + KEYS.indexOf(k) * 28, 0, .09),
  open: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * .09, .14)),
  error: () => { tone(220, 0, .14); tone(220, .18, .2); },
  leak: () => { tone(500, 0, .2, 'sawtooth', .1); tone(250, .15, .35, 'sawtooth', .1); },
  warn: () => tone(330, 0, .12, 'triangle', .12),
  start: () => { tone(660, 0, .08, 'sine', .1); tone(990, .1, .1, 'sine', .1); }
};
function paintMute() {
  $('mute').textContent = muted ? '🔇' : '🔊';
  $('mute').setAttribute('aria-pressed', String(muted));
  $('mute').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
}
function toggleMute() { muted = !muted; store.set(MUTE, muted ? '1' : '0'); paintMute(); if (!muted) sfx.start(); }

/* 화면 */
function toast(msg, color = '#fff') { const t = $('toast'); t.textContent = msg; t.style.color = color; S && (S.toastT = 1.3); }
function setPhase(p) { phase = p; document.body.dataset.phase = p; }
function setGaze(g, dur) {
  gaze = g; gazeT = dur; gazeAge = 0; document.body.dataset.gaze = g;
  $('bubble').textContent = g === 'look' ? '👀 보고 있다! 허수 or 가리기' : g === 'turn' ? '❗ 고개 돌리는 중…' : '📱 폰 보는 중 · 지금!';
}
function paintHud() {
  $('hRound').textContent = `${S.round + 1}/7`;
  $('hHearts').textContent = '♥'.repeat(S.hearts) + '♡'.repeat(3 - S.hearts);
  $('hScore').textContent = S.score;
}
function paintCode() {
  const show = phase === 'memo' || phase === 'open';
  $('code').replaceChildren(...[...S.code].map((d, i) => {
    const s = document.createElement('span');
    s.textContent = show ? d : i < S.pos ? '●' : '_';
    return s;
  }));
  $('memoLabel').textContent = phase === 'memo' ? '📝 지금 외우세요 (아직 누르지 마세요)' : phase === 'open' ? '🔓 열림' : `입력 ${S.pos}/${S.code.length}자리`;
}
function buildPad(shuffle) {
  let keys = KEYS.slice();
  if (shuffle) {
    const d = '1234567890'.split('');
    for (let i = d.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; }
    keys = [...d.slice(0, 9), '*', d[9], '#'];
  }
  $('pad').replaceChildren(...keys.map(k => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'key'; b.textContent = k; b.dataset.k = k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (e.button === 0) press(k); });
    b.addEventListener('click', e => { if (e.detail === 0) press(k); });
    return b;
  }));
}
function flash(k, cls) {
  const b = $('pad').querySelector(`[data-k="${k}"]`); if (!b) return;
  b.classList.add(cls); setTimeout(() => b.classList.remove(cls), 110);
}

/* 진행 */
function newGame() {
  S = { round: 0, hearts: 3, score: 0, cleared: 0, fakes: 0, leaks: 0, errors: 0, covered: 0, play: 0, toastT: 0 };
  $('title').hidden = true; $('result').hidden = true;
  document.activeElement && document.activeElement.blur();
  newRound(); sfx.start();
}
function newRound() {
  const R = ROUNDS[S.round];
  let code = '';
  while (code.length < R.len) { const d = String(Math.random() * 10 | 0); if (d !== code.at(-1)) code += d; }
  Object.assign(S, { code, pos: 0, time: R.time, roundFakes: 0, usedCover: false });
  buildPad(R.shuffle);
  releaseCover(); stamina = 100; tired = false; lockout = 0;
  setPhase('memo'); phaseT = R.show;
  setGaze('away', 0); $('bubble').textContent = '📱 폰 보는 중';
  paintHud(); paintCode(); toast(`${S.round + 1}라운드 · ${R.note}`, '#ffc048');
}
function isCovering() { return (coverBtn || coverKey) && !tired && phase === 'input'; }
function press(k) {
  if (phase !== 'input' || lockout > 0) return;
  audio(); sfx.key(k);
  const real = k === S.code[S.pos];
  const covered = isCovering();
  if (covered) { S.usedCover = true; }
  // 고개를 돌린 직후 0.12초는 봐준다
  if (gaze === 'look' && !covered && gazeAge > .12) {
    if (real) { S.leaks++; flash(k, 'bad'); sfx.leak(); loseHeart('🚨 비밀번호 유출! 처음부터'); return; }
    flash(k, 'hit'); S.fakes++;
    if (S.roundFakes < 3) { S.roundFakes++; S.score += 40; toast(`🎭 허수 성공 +40 (${S.roundFakes}/3)`, '#c59cff'); }
    else toast('🎭 허수 (이번 라운드 보너스 끝)', '#c59cff');
    paintHud(); return;
  }
  if (!real) {
    S.errors++; S.pos = 0; lockout = .8; flash(k, 'bad'); sfx.error();
    toast('삐빅! 틀렸어요. 처음부터', '#ff6b7a'); paintCode(); return;
  }
  flash(k, 'hit'); S.pos++; paintCode();
  if (S.pos === S.code.length) openDoor();
}
function openDoor() {
  const R = ROUNDS[S.round];
  const speed = Math.round(S.time / R.time * 300), solo = S.usedCover ? 0 : 100;
  const gain = R.len * 100 + speed + solo;
  S.score += gain; S.cleared++;
  releaseCover(); setPhase('open'); phaseT = 1.3; setGaze('away', 0); paintHud(); paintCode(); sfx.open();
  toast(`띠리릭! +${gain}${solo ? ' (안 가리고 성공 +100)' : ''}`, '#2ecc71');
}
function loseHeart(msg) {
  S.hearts--; releaseCover(); paintHud(); toast(msg, '#ff4757');
  if (navigator.vibrate) navigator.vibrate(120);
  setPhase('fail'); phaseT = 1.3;
}
function grade() {
  if (S.cleared === 7 && S.hearts === 3 && S.leaks === 0) return ['전설의 그림자 손', '이웃은 당신 집에 문이 있는지도 모릅니다.'];
  if (S.cleared === 7) return ['철통 보안 귀가 장인', '7번 다 열었습니다. 오늘 밤은 발 뻗고 주무세요.'];
  if (S.cleared >= 5) return ['눈치 백단 세입자', '거의 다 왔는데, 이웃이 뭔가 눈치챈 표정입니다.'];
  if (S.cleared >= 3) return ['허수 연습생', '손은 빠른데 시선 읽기가 아직이에요.'];
  return ['온 동네 비번 공유자', '내일 아침 비밀번호부터 바꾸세요.'];
}
function readBest() { try { const b = JSON.parse(store.get(BEST)); return b && Number.isFinite(b.score) ? b : null; } catch { return null; } }
const bestText = b => b ? `최고 기록 ${b.score}점 · ${b.cleared}/7 문 열기` : '아직 기록 없음';
function finish() {
  setPhase('over'); releaseCover(); setGaze('away', 0);
  const [name, desc] = grade();
  const prev = readBest(), isNew = !prev || S.score > prev.score;
  if (isNew) store.set(BEST, JSON.stringify({ score: S.score, cleared: S.cleared }));
  S.name = name; S.desc = desc;
  $('rTag').textContent = S.cleared === 7 ? '🏠 무사 귀가 성공' : '🚪 현관 앞에서 밤새움';
  $('rTitle').textContent = name; $('rDesc').textContent = desc;
  $('rScore').textContent = `${S.score}점`;
  $('rStats').textContent = `문 열기 ${S.cleared}/7 · 허수 ${S.fakes}번 · 유출 ${S.leaks}번 · 오입력 ${S.errors}번`;
  $('rBest').textContent = (isNew ? '🎉 신기록! ' : '') + bestText(readBest());
  $('result').hidden = false;
}

// rAF를 늦추는 환경에서도 시간이 정확하도록 타이머 사용. 화면이 숨으면 멈춘다
function tick() {
  const now = performance.now(), dt = document.hidden ? 0 : Math.min(.1, (now - last) / 1000 || 0); last = now;
  if (!S || phase === 'title' || phase === 'over') return;
  const R = ROUNDS[S.round];
  if (S.toastT > 0 && (S.toastT -= dt) <= 0) $('toast').textContent = '';
  if (lockout > 0) lockout -= dt;
  const covering = isCovering();
  if (covering) { stamina -= 38 * dt; S.covered += dt; if (stamina <= 0) { stamina = 0; tired = true; releaseCover(); toast('팔 저려! 잠깐 쉬어요', '#ffb36b'); } }
  else { stamina = Math.min(100, stamina + 18 * dt); if (tired && stamina >= 35) tired = false; }
  document.body.classList.toggle('covering', isCovering());
  $('stamina').style.width = stamina + '%';
  if (phase === 'memo') {
    $('timebar').firstElementChild.style.transform = `scaleX(${Math.max(0, phaseT / R.show)})`;
    if ((phaseT -= dt) <= 0) { setPhase('input'); setGaze('away', rand(...R.away)); paintCode(); toast('눌러요!', '#2ecc71'); }
    return;
  }
  if (phase === 'open') { if ((phaseT -= dt) <= 0) { if (++S.round === 7) { S.round = 6; finish(); } else newRound(); } return; }
  if (phase === 'fail') { if ((phaseT -= dt) <= 0) { S.hearts > 0 ? newRound() : finish(); } return; }
  // input
  S.time -= dt; S.play += dt; gazeAge += dt; gazeT -= dt;
  $('timebar').firstElementChild.style.transform = `scaleX(${Math.max(0, S.time / R.time)})`;
  if (S.time <= 0) { sfx.error(); loseHeart('⏰ 센서등 꺼짐! 시간 초과'); return; }
  if (gazeT <= 0) {
    if (gaze === 'away') { setGaze('turn', R.warn); sfx.warn(); }
    else if (gaze === 'turn') { if (R.feint && Math.random() < R.feint) { setGaze('away', rand(.6, 1.2)); toast('…페이크였다', '#aab'); } else setGaze('look', rand(...R.look)); }
    else setGaze('away', rand(...R.away));
  }
}

/* 입력 */
function releaseCover() { coverBtn = coverKey = false; document.body.classList.remove('covering'); }
const cover = $('cover');
cover.addEventListener('pointerdown', e => {
  e.preventDefault(); if (e.button !== 0 || phase !== 'input') return;
  if (coverBtn) { coverBtn = false; coverDownAt = 0; return; }
  if (tired) return;
  coverBtn = true; coverDownAt = performance.now();
  try { cover.setPointerCapture(e.pointerId); } catch {}
});
cover.addEventListener('pointerup', () => { if (coverDownAt && performance.now() - coverDownAt > 260) coverBtn = false; coverDownAt = 0; });
cover.addEventListener('pointercancel', () => { coverBtn = false; coverDownAt = 0; });
cover.addEventListener('click', e => { if (e.detail === 0 && phase === 'input') coverBtn = !coverBtn && !tired; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM') { if (!e.repeat) toggleMute(); return; }
  if (e.code === 'KeyR' && phase !== 'title') { if (!e.repeat) newGame(); return; }
  if (phase === 'title' || phase === 'over') {
    if (e.key === 'Enter' && !e.repeat && !(e.target instanceof HTMLButtonElement)) newGame();
    return;
  }
  if (e.code === 'Space' || e.key === 'Shift') { e.preventDefault(); coverKey = true; return; }
  const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
  const k = m ? m[1] : /^[0-9*#]$/.test(e.key) ? e.key : null;
  if (k !== null) { e.preventDefault(); if (!e.repeat) press(k); }
});
addEventListener('keyup', e => { if (e.code === 'Space' || e.key === 'Shift') { e.preventDefault(); coverKey = false; } });
addEventListener('blur', releaseCover);
$('start').addEventListener('click', newGame);
$('retry').addEventListener('click', newGame);
$('mute').addEventListener('click', e => { toggleMute(); e.currentTarget.blur(); });

/* 인증서 PNG 1080x1350 */
$('save').addEventListener('click', () => {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d'), font = (w, s) => x.font = `${w} ${s}px "Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif`;
  const text = (t, y, w, s, color) => { font(w, s); x.fillStyle = color; x.fillText(t, 540, y, 900); };
  x.fillStyle = '#fbf5e6'; x.fillRect(0, 0, 1080, 1350);
  x.strokeStyle = '#8a6a2f'; x.lineWidth = 18; x.strokeRect(36, 36, 1008, 1278);
  x.lineWidth = 4; x.strokeRect(66, 66, 948, 1218);
  x.textAlign = 'center';
  text('밈집 현관보안위원회 (가상)', 160, 700, 32, '#8a6a2f');
  text('귀가 보안 인증서', 280, 900, 92, '#23202b');
  text('위 사람은 새벽 현관에서 다음 실력을 보였기에', 380, 500, 36, '#554f45');
  text('이 인증서를 드립니다', 430, 500, 36, '#554f45');
  text(S.name, 570, 900, 80, '#c0283b');
  text(S.desc, 640, 500, 34, '#554f45');
  text(`${S.score}점`, 810, 900, 150, '#1f4fbf');
  const rows = [['연 문', `${S.cleared} / 7`], ['허수 터치', `${S.fakes}번`], ['비번 유출', `${S.leaks}번`], ['손으로 가린 시간', `${S.covered.toFixed(1)}초`]];
  rows.forEach(([a, b], i) => {
    const y = 900 + i * 62; font(600, 36); x.fillStyle = '#23202b';
    x.textAlign = 'left'; x.fillText(a, 240, y); x.textAlign = 'right'; x.fillText(b, 840, y);
    x.fillStyle = '#d9cba6'; x.fillRect(240, y + 18, 600, 2);
  });
  x.textAlign = 'center';
  text('도어락 비밀번호 남 안 보이게 빠르게 누르기', 1220, 700, 34, '#554f45');
  text(new Date().toLocaleDateString('ko-KR'), 1260, 500, 28, '#8a8378');
  x.save(); x.translate(925, 760); x.rotate(-.22); x.strokeStyle = x.fillStyle = '#d0263a'; x.lineWidth = 8;
  x.beginPath(); x.arc(0, 0, 78, 0, 7); x.stroke(); font(900, 38); x.fillText(S.cleared === 7 ? '비번' : '재도전', 0, -6); x.fillText(S.cleared === 7 ? '사수' : '요망', 0, 40); x.restore();
  c.toBlob(blob => {
    if (!blob) return;
    const a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = 'doorlock-certificate.png'; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, 'image/png');
});

buildPad(false); paintMute(); $('bestLine').textContent = bestText(readBest());
setInterval(tick, 33);
})();
