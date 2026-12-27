'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const cv = $('stage'), c = cv.getContext('2d');
  const W = 720, H = 1080, COURSE = 20, SPEED = 3.0, LOOK = 1.0, GRACE = 0.07;
  const SYL = [...'무궁화꽃이피었습니다'];
  const rand = (a, b) => a + Math.random() * (b - a);
  const body = document.body;

  let best = 0;
  try { best = parseFloat(localStorage.getItem('rlk_best')) || 0; } catch (e) {}

  let screen = 'start', G = null, last = 0;
  const inputs = new Set();
  let needRelease = false;
  const holding = () => inputs.size > 0 && !needRelease;

  function setScreen(s) {
    screen = s; body.dataset.screen = s;
    $('start').hidden = s !== 'start';
    $('over').hidden = s !== 'over';
    $('pause').hidden = s !== 'pause';
  }
  function setPhase(p) { G.phase = p; G.t = 0; body.dataset.phase = p; }
  const bestText = () => best ? `내 최고 기록 ${best.toFixed(1)}m` : '아직 기록이 없어요';

  function newGame() {
    Sound.unlock();
    G = { round: 1, total: 0, pos: 0, rounds: 0, fakes: 0, shave: null, walk: 0, stepAt: 0,
          phase: 'chant', t: 0, turn: 0, msg: '', msgT: 0, left: 30, shake: 0, released: null, npc: [] };
    needRelease = false; inputs.clear();
    newRound();
    setScreen('play');
    document.activeElement && document.activeElement.blur();
  }

  function newRound() {
    G.pos = 0;
    G.left = Math.max(18, 30 - (G.round - 1) * 2);
    G.npc = [{ x: 132, off: 0.06, sp: 0.9, color: '#ffb02e' }, { x: 590, off: 0.02, sp: 1.1, color: '#4aa8ff' }]
      .map(n => ({ ...n, p: n.off, down: false, moving: false }));
    newChant(true);
  }

  /* 술래의 구호: 길이·박자 랜덤, 판이 오를수록 빨라지고 페이크 증가 */
  function newChant(first) {
    const r = G.round;
    const total = rand(first ? 2.4 : 1.3, 3.4) / Math.min(1.6, 1 + (r - 1) * 0.1);
    const style = Math.random();
    const w = SYL.map((_, i) => style < 0.35 ? (i < 5 ? 1.7 : 0.55) : style < 0.5 ? (i === 8 ? 3.2 : 0.8) : 1);
    const sum = w.reduce((a, b) => a + b, 0);
    let acc = 0;
    G.times = w.map(v => { const at = acc; acc += v / sum * total; return at; });
    G.chantLen = total; G.syl = 0;
    G.windup = Math.max(0.24, 0.42 - (r - 1) * 0.02);
    G.fakeAt = !first && Math.random() < Math.min(0.75, 0.35 + r * 0.1) ? rand(total * 0.3, total * 0.7) : -1;
    G.fakeT = -1;
    G.double = r >= 3 && Math.random() < 0.25;
    G.released = null; G.turn = 0;
    setPhase('chant');
  }

  function say(text, color = '#fff') { G.msg = text; G.msgColor = color; G.msgT = 1.1; }

  function update(dt) {
    G.t += dt; G.msgT -= dt; G.shake = Math.max(0, G.shake - dt);
    const hold = holding();

    if (G.phase === 'caught') { if (G.t > 1.3) finish(); return; }
    if (G.phase === 'clear') { if (G.t > 1.4) { G.round++; newRound(); needRelease = inputs.size > 0; } return; }

    G.left -= dt;
    if (G.left <= 0) { G.left = 0; return caught('해가 져서 집에 불려 감', true); }

    if (G.phase === 'chant') {
      while (G.syl < SYL.length && G.t >= G.times[G.syl]) { Sound.chant(G.syl, G.chantLen / 10); G.syl++; }
      if (G.fakeAt >= 0 && G.t >= G.fakeAt) { G.fakeAt = -1; G.fakeT = 0; Sound.creak(); }
      G.turn = 0;
      if (G.fakeT >= 0) {
        G.fakeT += dt;
        G.turn = Math.sin(Math.min(1, G.fakeT / 0.42) * Math.PI) * 0.44;
        if (G.fakeT >= 0.42) { G.fakeT = -1; if (hold) { G.fakes++; say('페이크 간파!', '#7ef0c4'); } }
      }
      if (G.t >= G.chantLen && G.fakeT < 0) { setPhase('turning'); Sound.creak(); }
    } else if (G.phase === 'turning') {
      G.turn = Math.min(1, G.t / G.windup);
      if (G.t >= G.windup) { setPhase('look'); G.turn = 1; Sound.look(); }
    } else if (G.phase === 'look') {
      G.turn = 1;
      if (hold && G.t > GRACE) return caught('돌아봤는데 꼼지락거림', false);
      if (G.t >= LOOK) {
        if (G.double) { G.double = false; setPhase('fakeaway'); Sound.creak(); }
        else setPhase('back');
      }
    } else if (G.phase === 'fakeaway') {
      /* 등 돌리는 척하다 다시 돌아보기 */
      G.turn = 1 - Math.sin(Math.min(1, G.t / 0.6) * Math.PI) * 0.75;
      if (G.turn > 0.7 && G.t > 0.3) { if (hold) return caught('두 번 돌아보기에 당함', false); }
      if (G.t >= 0.6) { setPhase('back'); G.t = 0; }
    } else if (G.phase === 'back') {
      G.turn = Math.max(0, 1 - G.t / 0.22);
      if (G.t >= 0.22) newChant(false);
    }

    /* 이동: 구호·돌아보는 중·복귀 중에만 */
    const moving = hold && G.phase !== 'look';
    if (moving) {
      const d = Math.min(SPEED * dt, COURSE - G.pos);
      G.pos += d; G.total += d; G.walk += dt * 11;
      if (G.walk > G.stepAt) { Sound.step(); G.stepAt = G.walk + Math.PI; }
    }
    G.moving = moving;

    for (const n of G.npc) {
      if (n.down) { n.moving = false; continue; }
      n.moving = G.phase === 'chant' || G.phase === 'back';
      if (n.moving) n.p = Math.min(0.92, n.p + dt * 0.035 * n.sp);
      if (G.phase === 'look' && G.t < dt * 1.5 && Math.random() < 0.08) { n.down = true; }
    }

    if (G.pos >= COURSE) {
      G.rounds++; const bonus = 5; G.total += bonus;
      say(`술래 터치! +${bonus}m`, '#ffd84d'); Sound.clear(); setPhase('clear'); G.turn = 0; G.moving = false;
    }
  }

  /* 손을 뗀 순간의 여유 시간 = 담력 기록 */
  function onRelease() {
    if (screen !== 'play' || !G) return;
    let margin = null;
    if (G.phase === 'turning') margin = (G.windup - G.t) * 1000;
    else if (G.phase === 'look' && G.t <= GRACE) margin = 0;
    if (margin === null || G.released !== null) return;
    G.released = margin;
    if (G.shave === null || margin < G.shave) G.shave = margin;
    if (margin < 130) { G.total += 2; say('아슬아슬! +2m', '#ffd84d'); Sound.shave(); }
  }

  function caught(cause, timeout) {
    G.cause = cause; G.timeout = timeout; G.moving = false; G.shake = 0.5;
    if (!timeout) G.turn = 1;
    setPhase('caught'); Sound.caught();
    if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(180);
  }

  function finish() {
    const meters = Math.round(G.total * 10) / 10;
    const isNew = meters > best;
    if (isNew) { best = meters; try { localStorage.setItem('rlk_best', String(best)); } catch (e) {} }
    const d = new Date();
    const card = Card.make({ meters, rounds: G.rounds, shave: G.shave, fakes: G.fakes, cause: `사유: ${G.cause}`,
      timeout: G.timeout, date: `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}` });
    setScreen('over'); body.dataset.phase = 'over';
    $('cause').textContent = G.cause;
    $('overTitle').textContent = `${meters.toFixed(1)}m · ${Card.rank(meters)[1]}`;
    $('bestOver').textContent = (isNew ? '🎉 신기록! ' : '') + bestText();
    /* 동기 생성: 저장 버튼에 직전 판 기록증이 남지 않게 */
    const url = card.toDataURL('image/png');
    $('cardImg').src = url; $('saveBtn').href = url;
  }

  function render() {
    const D = Draw;
    const g = G || { pos: 0, turn: 0, phase: 'idle', walk: 0, npc: [], syl: 0, round: 1, total: 0, left: 30, shake: 0, msgT: 0 };
    const k = g.pos / COURSE, look = g.phase === 'look' || (g.phase === 'caught' && !g.timeout);
    c.save();
    if (g.shake > 0) c.translate(rand(-12, 12) * g.shake * 2, rand(-12, 12) * g.shake * 2);
    c.fillStyle = look ? '#5a1f3f' : '#8fd3ff'; c.fillRect(-20, -20, W + 40, 460);
    c.fillStyle = look ? '#8a5a4a' : '#e8bd82'; c.fillRect(-20, 430, W + 40, H);
    for (let i = 0; i < 9; i++) D.circle(c, i * 95, 432, 48, look ? '#35303f' : '#6fc08a');
    /* 바닥 줄: 전진하면 흘러내림 */
    c.fillStyle = '#ffffff55';
    for (let i = 0; i < 8; i++) {
      const u = ((i + g.pos * 0.55) % 8) / 8, y = 450 + u * u * 640;
      c.fillRect(-20, y, W + 40, 2 + u * 8);
    }
    const s = 0.5 + k * 0.5, sy = 500 + k * 80;
    D.tree(c, W / 2 - 110 * s, sy, s);
    D.seeker(c, W / 2 + 40 * s, sy + 12, s * 1.05, g.turn, look);
    for (const n of g.npc) {
      const rel = n.p - k * 0.6, y = 880 - rel * 420;
      const x = n.x + (W / 2 - n.x) * Math.max(0, rel) * 0.45;
      D.runner(c, x, Math.min(1010, y), 0.95 - rel * 0.55, g.walk + n.x, n.moving, n.color, n.down);
    }
    D.runner(c, W / 2, 1010, 1.45, g.walk, !!g.moving, '#2fbf8f', g.phase === 'caught' && !g.timeout && g.t > 0.35);
    c.restore();

    if (!G) return;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    D.rr(c, 20, 20, 200, 62, 31, '#1b1538cc'); c.fillStyle = '#fff'; c.font = D.font(30); c.fillText(`${g.total.toFixed(1)}m`, 120, 52);
    D.rr(c, 500, 20, 200, 62, 31, g.left < 6 ? '#d5173fdd' : '#1b1538cc'); c.fillStyle = '#fff'; c.fillText(`${g.round}판 · ${Math.ceil(g.left)}초`, 600, 52);
    D.rr(c, 240, 42, 240, 18, 9, '#1b153866'); D.rr(c, 240, 42, Math.max(18, 240 * k), 18, 9, '#ff5c98');
    D.flower(c, 484, 51, 18);
    /* 구호 말풍선 */
    D.rr(c, 40, 104, 640, 90, 30, look ? '#d5173f' : '#fffdf6');
    c.font = D.font(44, 900);
    if (look) { c.fillStyle = '#fff'; c.fillText('멈춰!!  👀', W / 2, 151); }
    else {
      let x = 104;
      SYL.forEach((ch, i) => {
        c.fillStyle = i < g.syl ? '#c22a68' : '#d9d3e3';
        c.fillText(ch, x, 151); x += 55 + (i === 2 || i === 4 ? 8 : 0);
      });
    }
    if (g.msgT > 0) {
      c.font = D.font(52, 900); c.lineWidth = 10; c.strokeStyle = '#1b1538'; c.lineJoin = 'round';
      c.strokeText(g.msg, W / 2, 250); c.fillStyle = g.msgColor; c.fillText(g.msg, W / 2, 250);
    }
    if (screen === 'play' && g.phase !== 'caught') {
      const h = holding();
      D.rr(c, 190, 1028, 340, 44, 22, h ? '#ff5c98' : '#1b1538aa');
      c.fillStyle = '#fff'; c.font = D.font(24);
      c.fillText(needRelease ? '손을 뗐다가 다시 누르기' : h ? '전진 중…' : '꾹 눌러서 전진', W / 2, 51 + 1000);
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (screen === 'play') update(dt);
    render();
    requestAnimationFrame(frame);
  }

  function press(id) { if (screen === 'play') { Sound.unlock(); inputs.add(id); } }
  function release(id) {
    if (!inputs.delete(id) || inputs.size) return;
    if (needRelease) needRelease = false; else onRelease();
  }
  function pause() {
    if (screen !== 'play') return;
    inputs.clear(); needRelease = false; setScreen('pause');
  }

  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    press('p' + e.pointerId);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(ev, e => release('p' + e.pointerId));
  window.addEventListener('contextmenu', e => { if (e.target === cv) e.preventDefault(); });

  window.addEventListener('keydown', e => {
    if (e.code === 'KeyM' && !e.repeat) return toggleMute();
    if (e.code !== 'Space' && e.code !== 'ArrowUp' && e.code !== 'Enter') return;
    if (e.target.closest && e.target.closest('button,a') && screen !== 'play') return;
    e.preventDefault();
    if (e.repeat) return;
    if (screen === 'start') { newGame(); needRelease = true; inputs.add(e.code); }
    else if (screen === 'play') press(e.code);
  });
  window.addEventListener('keyup', e => release(e.code));
  window.addEventListener('blur', () => { for (const id of [...inputs]) release(id); pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function toggleMute() {
    const m = Sound.toggle();
    $('mute').textContent = m ? '🔇' : '🔊';
    $('mute').setAttribute('aria-pressed', String(m));
    $('mute').setAttribute('aria-label', m ? '소리 켜기' : '음소거');
  }
  $('mute').textContent = Sound.muted ? '🔇' : '🔊';
  $('mute').setAttribute('aria-pressed', String(Sound.muted));
  $('mute').setAttribute('aria-label', Sound.muted ? '소리 켜기' : '음소거');
  $('mute').addEventListener('click', () => { Sound.unlock(); toggleMute(); $('mute').blur(); });
  $('startBtn').addEventListener('click', newGame);
  $('retryBtn').addEventListener('click', newGame);
  $('resumeBtn').addEventListener('click', () => { Sound.unlock(); $('resumeBtn').blur(); setScreen('play'); });
  $('bestStart').textContent = bestText();
  requestAnimationFrame(frame);
})();
