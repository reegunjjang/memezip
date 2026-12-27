'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const cv = $('game'), g = cv.getContext('2d');
  const W = 360, H = 500, HAND_Y = 300, TOP_Y = 45;
  const COLORS = ['#ff6b4a', '#ffb000', '#3fa66a', '#3b82c4', '#b260c9'];
  const STAGES = [[1, 1, 1, 1], [2, 2], [3, 1], [4]]; // 던질 때마다 주워야 하는 개수
  const AIR = [1.9, 2.05, 2.3, 2.6];
  const CATCH_FROM = .80, CATCH_TO = 1.04;

  const store = {
    get(k) { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } },
    set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  };

  // phase: idle | ready | air | wait | flip-ready | flip-up | flip-catch | over
  let S = { phase: 'idle', stage: 0, step: 0, round: 1, cleared: 0, lives: 3, score: 0, stones: [], picked: 0, t: 0, T: 2, lock: 0, onBack: 0, pause: 0, after: null, pops: [] };

  const speed = () => Math.max(.62, Math.pow(.92, S.round - 1));
  const height = p => 4 * p * (1 - p);                       // 0→1→0
  const airY = p => HAND_Y - height(p) * (HAND_Y - TOP_Y);
  const airX = p => 180 + Math.sin(p * Math.PI) * 26;

  function say(text) { $('msg').textContent = text; }
  function pop(text, x, y, color) { S.pops.push({ text, x, y, color: color || '#fff', life: 1 }); }

  function scatter() {
    const spots = [[58, 402], [134, 450], [232, 446], [304, 404]];
    S.stones = spots.map(([x, y], i) => ({ x: x + (Math.random() * 36 - 18), y: y + (Math.random() * 24 - 12), c: COLORS[i + 1], taken: false, rot: Math.random() * 6 }));
  }

  function hud() {
    $('round').textContent = S.round;
    $('lives').textContent = '●'.repeat(S.lives) + '○'.repeat(3 - S.lives);
    $('score').textContent = S.score;
    [...$('stages').children].forEach((li, i) => { li.className = i < S.stage ? 'done' : i === S.stage ? 'now' : ''; });
  }

  function button() {
    const b = $('action');
    const catching = (S.phase === 'air' && S.picked >= need()) || S.phase === 'flip-catch';
    b.disabled = S.phase === 'idle' || S.phase === 'over' || S.phase === 'wait';
    let label = '던지기';
    if (S.phase === 'air') label = catching ? '받기!' : `바닥 돌 ${need() - S.picked}개 줍기`;
    if (S.phase === 'flip-ready') label = '손등에 올리기';
    if (S.phase === 'flip-up') label = '지금 올려!';
    if (S.phase === 'flip-catch') label = '낚아채!';
    if (b.textContent !== label) b.textContent = label;
    b.classList.toggle('catch', catching || S.phase === 'flip-up');
  }

  let runBest = 0; // 이번 판에서 가장 높았던 연속 꺾기 점수
  const need = () => (STAGES[S.stage] ? STAGES[S.stage][S.step] : 0);

  function setupStage() {
    S.step = 0;
    if (S.stage < 4) { scatter(); S.phase = 'ready'; say(`${S.stage + 1}단 · 이번엔 ${need()}개 줍기`); }
    else { S.stones = []; S.phase = 'flip-ready'; say('5단 꺾기! 손등에 올릴 준비'); }
    hud(); button();
  }

  function wait(sec, fn) { S.phase = 'wait'; S.pause = sec; S.after = fn; button(); }

  function startGame() {
    Sound.unlock();
    runBest = 0;
    Object.assign(S, { stage: 0, round: 1, cleared: 0, lives: 3, score: 0, pops: [], lock: 0 });
    $('start').hidden = $('over').hidden = true;
    setupStage();
    $('action').focus({ preventScroll: true });
  }

  function fail(reason) {
    Sound.fail();
    S.lives--; S.score = 0; hud(); // 실수하면 연속 꺾기 점수는 끊긴다
    pop('아앗!', 180, 230, '#ff6b4a');
    say(reason);
    if (navigator.vibrate) navigator.vibrate(80);
    wait(1.1, S.lives > 0 ? setupStage : gameOver);
  }

  function gameOver() {
    S.phase = 'over'; button();
    const [title] = Cert.rank(S.cleared, runBest);
    $('overTitle').textContent = title;
    $('overText').textContent = `완주 ${S.cleared}라운드 · 최고 연속 꺾기 ${runBest}년`;
    result = { rounds: S.cleared, score: runBest, date: new Date() };
    $('over').hidden = false;
    renderPreview();
    say('상장을 저장해서 자랑해 보세요');
  }

  let result = null;
  const certData = () => ({ ...result, name: $('nick').value.trim() || '우리 동네 꼬마' });
  function renderPreview() { Cert.draw($('preview'), certData()); }

  function throwStone() {
    S.phase = 'air'; S.t = 0; S.picked = 0; S.lock = 0;
    S.T = AIR[S.stage] * speed();
    Sound.toss();
    say(`${need()}개 줍고, 노란 띠에서 받기!`);
    button();
  }

  function pick(stone) {
    if (stone.taken || S.picked >= need()) return;
    stone.taken = true; S.picked++;
    Sound.pick(S.picked);
    pop('달그락', stone.x, stone.y - 20, '#2b1d14');
    button();
  }

  function tryCatch() {
    if (S.lock > 0) return;
    if (S.picked < need()) { say('바닥 돌 먼저!'); return; }
    const p = S.t / S.T;
    if (p < CATCH_FROM) { S.lock = .35; pop('아직!', airX(p), airY(p) + 40, '#c0392b'); return; }
    Sound.catch();
    const perfect = p >= .88 && p <= .97;
    pop(perfect ? '착!! 완벽' : '착!', 180, 270, perfect ? '#c0392b' : '#2f6f4a');
    S.step++;
    const list = STAGES[S.stage];
    if (S.step < list.length) { S.phase = 'ready'; say(`좋아! 다음은 ${need()}개`); button(); return; }
    S.stage++;
    say(S.stage === 4 ? '4단 통과! 대망의 꺾기' : `${S.stage}단 통과!`);
    wait(.7, setupStage);
  }

  // ── 꺾기 ──
  // 올리기: 돌 다섯 개가 내려오다 손등 선(p=.9)에 닿는 순간 누른다
  function flipUp() { S.phase = 'flip-up'; S.t = 0; S.T = 1.5 * speed(); Sound.toss(); say('손등 선에 닿는 순간 누르기!'); button(); }
  function flipLand() {
    const err = Math.abs(S.t / S.T - .9);
    const n = err < .035 ? 5 : err < .065 ? 4 : err < .095 ? 3 : err < .13 ? 2 : err < .18 ? 1 : 0;
    if (!n) return fail('손등에 하나도 못 올렸어요');
    S.onBack = n; Sound.pick(n); pop(`손등에 ${n}개!`, 180, 230, '#2f6f4a');
    wait(.8, () => { S.phase = 'flip-catch'; S.t = 0; S.T = 1.35 * speed(); S.lock = 0; Sound.toss(); say(`${n}개를 낚아채!`); button(); });
  }
  function flipGrab() {
    const p = S.t / S.T;
    if (S.lock > 0) return;
    if (p < .70) { S.lock = .3; pop('아직!', 180, 280, '#c0392b'); return; }
    const err = Math.abs(p - .9);
    const lost = err < .055 ? 0 : err < .09 ? 1 : err < .14 ? 2 : 9;
    const got = Math.max(0, S.onBack - lost);
    if (!got) return fail('꺾기 실패! 돌이 다 흘렀어요');
    Sound.win();
    S.score += got; runBest = Math.max(runBest, S.score);
    if (S.score > store.get('gonggi.bestScore')) store.set('gonggi.bestScore', S.score);
    S.cleared++;
    if (S.cleared > store.get('gonggi.bestRound')) store.set('gonggi.bestRound', S.cleared);
    pop(`${got}년!`, 180, 230, '#c0392b');
    say(`${got}년 획득! ${S.cleared}라운드 완주, 더 빨라져요`);
    S.stage = 5; hud();
    wait(1.3, () => { S.round++; S.stage = 0; setupStage(); });
  }

  // 스페이스바 / 큰 버튼 공통 동작
  function act() {
    if (S.phase === 'ready') throwStone();
    else if (S.phase === 'air') {
      if (S.picked < need()) pick(S.stones.find(s => !s.taken)); else tryCatch();
    } else if (S.phase === 'flip-ready') flipUp();
    else if (S.phase === 'flip-up') flipLand();
    else if (S.phase === 'flip-catch') flipGrab();
  }

  function onCanvas(e) {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
    if (S.phase !== 'air') { if (e.type === 'pointerdown') act(); return; }
    if (S.picked < need()) {
      let best = null, d = 38;
      for (const s of S.stones) { const k = Math.hypot(s.x - x, s.y - y); if (!s.taken && k < d) { d = k; best = s; } }
      if (best) pick(best); // 문지르듯 쓸어 담기도 가능
    } else if (e.type === 'pointerdown' && y < 340) tryCatch();
  }

  cv.addEventListener('pointerdown', e => { e.preventDefault(); Sound.unlock(); cv.setPointerCapture(e.pointerId); onCanvas(e); });
  cv.addEventListener('pointermove', e => { if (cv.hasPointerCapture(e.pointerId) && S.phase === 'air' && S.picked < need()) onCanvas(e); });
  $('action').addEventListener('pointerdown', e => { e.preventDefault(); Sound.unlock(); if (e.button === 0) act(); });
  $('action').addEventListener('click', e => { if (e.detail === 0) act(); }); // 키보드 Enter
  window.addEventListener('keydown', e => {
    if (e.code !== 'Space' || e.target.tagName === 'INPUT') return;
    if (e.target.tagName === 'BUTTON' && e.target.id !== 'action') return;
    e.preventDefault();
    if (e.repeat) return;
    if (S.phase === 'idle') startGame(); else act();
  });
  window.addEventListener('keyup', e => { if (e.code === 'Space' && e.target.id === 'action') e.preventDefault(); });
  $('startBtn').addEventListener('click', startGame);
  $('retry').addEventListener('click', startGame);
  $('nick').addEventListener('input', renderPreview);
  $('save').addEventListener('click', () => {
    const c = document.createElement('canvas'); c.width = Cert.W; c.height = Cert.H;
    Cert.draw(c, certData());
    c.toBlob(blob => {
      const a = document.createElement('a'), url = URL.createObjectURL(blob);
      a.href = url; a.download = 'gonggi-certificate.png'; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      say('상장을 저장했어요');
    }, 'image/png');
  });
  function muteLabel() { $('mute').textContent = Sound.muted ? '🔇 음소거' : '🔊 소리'; $('mute').setAttribute('aria-pressed', Sound.muted); }
  $('mute').addEventListener('click', () => { Sound.toggle(); muteLabel(); });

  // ── 그리기 ──
  function hand(x, y, back) {
    g.fillStyle = '#f2bd93'; g.strokeStyle = '#b97a52'; g.lineWidth = 2;
    const part = (px, py, w, h, r) => { g.beginPath(); g.roundRect(x + px, y + py, w, h, r); g.fill(); g.stroke(); };
    if (back) { for (let i = 0; i < 4; i++) part(-56 + i * 29, -30, 25, 50, 12); part(58, 8, 24, 40, 12); part(-60, 0, 122, 52, 24); }
    else { for (let i = 0; i < 4; i++) part(-44 + i * 23, -4, 20, 34, 10); part(38, 16, 34, 20, 10); part(-46, 14, 92, 36, 18); }
  }
  function band(y1, y2, text) {
    g.fillStyle = 'rgba(255,210,63,.38)'; g.fillRect(0, y1, W, y2 - y1);
    g.fillStyle = '#8a5a00'; g.font = '700 12px system-ui,sans-serif'; g.textAlign = 'left'; g.fillText(text, 8, y1 + 14);
  }
  function draw() {
    g.fillStyle = '#f3d999'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(160,110,40,.18)'; g.lineWidth = 1;
    for (let x = 0; x <= W; x += 45) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y <= H; y += 90) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const p = S.T ? S.t / S.T : 0;
    const flip = S.stage >= 4;
    if (!flip) {
      band(airY(CATCH_FROM), HAND_Y + 34, '받는 곳');
      for (const s of S.stones) if (!s.taken) {
        g.fillStyle = 'rgba(80,50,10,.2)'; g.beginPath(); g.ellipse(s.x, s.y + 18, 22, 7, 0, 0, 7); g.fill();
        g.save(); g.translate(s.x, s.y); g.rotate(s.rot); Cert.stone(g, 0, 0, 23, s.c); g.restore();
      }
      hand(180, HAND_Y + 8, false);
      if (S.phase === 'air') {
        const x = airX(p), y = airY(Math.min(p, CATCH_TO));
        if (S.picked >= need()) { g.strokeStyle = p >= CATCH_FROM ? '#c0392b' : 'rgba(43,29,20,.35)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 34, 0, 7); g.stroke(); }
        g.save(); g.translate(x, y); g.rotate(p * 9); Cert.stone(g, 0, 0, 24, COLORS[0]); g.restore();
      } else if (S.phase !== 'wait' || S.stage) Cert.stone(g, 180, HAND_Y - 4, 24, COLORS[0]);
    } else {
      const line = 330;
      const moving = S.phase === 'flip-up' || S.phase === 'flip-catch';
      // p=.9에서 손등 선에 도달하는 포물선
      const y = moving ? line - (p < .45 ? height(p) : p < .9 ? 1 - Math.pow((p - .45) / .45, 2) : -(p - .9) * 3) * 250 : line;
      if (S.phase === 'flip-up') band(line - 45, line + 30, '손등 선에 올 때!');
      if (S.phase === 'flip-catch') band(line - 45, line + 30, '여기서 낚아채기');
      g.strokeStyle = '#c0392b'; g.setLineDash([8, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(20, line); g.lineTo(340, line); g.stroke(); g.setLineDash([]);
      hand(180, line + 42, true);
      const n = S.phase === 'flip-catch' || (S.phase === 'wait' && S.onBack) ? S.onBack : 5;
      for (let i = 0; i < n; i++) Cert.stone(g, 180 + (i - (n - 1) / 2) * 40, y + (i % 2) * 10 - 4, 19, COLORS[i]);
    }
    if (S.phase === 'ready' || S.phase === 'flip-ready') {
      g.fillStyle = '#2b1d14'; g.textAlign = 'center'; g.font = '900 24px system-ui,sans-serif';
      g.fillText(flip ? '꺾기 준비' : `${need()}개 줍기`, 180, 130);
      g.font = '700 14px system-ui,sans-serif'; g.fillText('화면을 톡 눌러 던지기', 180, 156);
    }
    g.textAlign = 'center'; g.font = '900 24px system-ui,sans-serif';
    for (const q of S.pops) {
      g.globalAlpha = Math.max(0, Math.min(1, q.life * 2)); g.lineWidth = 4; g.strokeStyle = '#fff6e0';
      const y = q.y - (1 - q.life) * 30; g.strokeText(q.text, q.x, y); g.fillStyle = q.color === '#fff' ? '#2b1d14' : q.color; g.fillText(q.text, q.x, y);
    }
    g.globalAlpha = 1;
  }

  let last = 0;
  function frame(now) {
    const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    if (S.lock > 0) S.lock -= dt;
    S.pops.forEach(q => q.life -= dt); S.pops = S.pops.filter(q => q.life > 0);
    if (S.phase === 'wait') { S.pause -= dt; if (S.pause <= 0) { const fn = S.after; S.phase = 'idle'; fn(); } }
    else if (S.phase === 'air') { S.t += dt; if (S.t / S.T > CATCH_TO) fail(S.picked < need() ? '돌을 다 줍기 전에 떨어졌어요' : '받기를 놓쳤어요'); }
    else if (S.phase === 'flip-up') { S.t += dt; if (S.t / S.T > 1.1) fail('손등을 못 댔어요'); }
    else if (S.phase === 'flip-catch') { S.t += dt; if (S.t / S.T > 1.08) fail('꺾기 실패! 돌이 떨어졌어요'); }
    draw();
    requestAnimationFrame(frame);
  }

  $('bestRound').textContent = store.get('gonggi.bestRound');
  $('bestScore').textContent = store.get('gonggi.bestScore');
  muteLabel(); hud(); button();
  requestAnimationFrame(frame);

  // 읽기 전용 상태(자동 점검용)
  window.gonggiState = () => ({ phase: S.phase, stage: S.stage, step: S.step, round: S.round, cleared: S.cleared, lives: S.lives, score: S.score, picked: S.picked, need: need(), p: S.T ? S.t / S.T : 0, onBack: S.onBack, stones: S.stones.map(s => ({ x: s.x, y: s.y, taken: s.taken })) });
})();
