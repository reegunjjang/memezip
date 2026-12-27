(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('board'), ctx = canvas.getContext('2d');
  const KEY = 'memezip.domino-chain.v1';
  const { W, H } = Sim;

  /* ---------- 저장 ---------- */
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  const saved = load();
  const fresh = () => ({ round: 0, score: 0, fallen: 0, first: 0, tries: 0, cleared: 0 });
  let G = Object.assign(fresh(), saved.run || {});
  let best = saved.best || 0, muted = !!saved.muted;
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify({ run: G, best, muted })); } catch (e) { /* 저장 불가 환경 */ }
  }

  /* ---------- 소리 ---------- */
  let ac = null;
  function audio() {
    if (muted) return null;
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    if (!ac) ac = new A();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur, type, vol, delay, endFreq) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
  }
  const sfx = {
    place: () => tone(520, .04, 'triangle', .05),
    clack: n => tone(380 + Math.min(n, 100) * 9, .05, 'square', .07, 0, 180 + Math.min(n, 100) * 5),
    bell: () => [1046, 1568, 2093].forEach((f, i) => tone(f, 1.1 - i * .2, 'sine', .16 - i * .04)),
    warp: () => tone(300, .35, 'sine', .15, 0, 1200),
    cat: () => tone(700, .35, 'sawtooth', .08, 0, 420),
    fail: () => tone(220, .4, 'sawtooth', .1, 0, 90),
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .14, i * .09))
  };

  /* ---------- 상태 ---------- */
  let level, board, mode = 'edit', run = null, stroke = null, clock = 0, shownFail = null;
  let cursor = null, pen = false, endIdx = 0, reach = [], endTimer = 0;

  function say(text) { $('tip').textContent = text; }

  function startRound(i) {
    G.round = i; level = LEVELS[i]; board = Sim.newBoard(level);
    mode = 'edit'; run = null; stroke = null; shownFail = null; pen = false; endIdx = 0;
    cursor = { x: level.start.x, y: level.start.y };
    reach = [true];
    $('roundName').textContent = level.name;
    $('roundNo').textContent = `라운드 ${i + 1}/10 · 최고 ${best.toLocaleString('ko-KR')}`;
    say(level.tip);
    persist(); hud();
  }

  function hud() {
    $('left').textContent = level.limit - board.dominoes.length;
    $('score').textContent = G.score.toLocaleString('ko-KR');
    const busy = mode !== 'edit';
    $('undo').disabled = $('clear').disabled = busy || board.dominoes.length <= 1;
    $('push').disabled = mode === 'done' || (mode === 'edit' && board.dominoes.length <= 1);
    $('push').textContent = mode === 'run' ? '⏩ 빨리감기' : '👉 밀기!';
    $('mute').textContent = muted ? '🔇' : '🔊';
  }

  function commit(points) {
    const r = Sim.addStroke(board, points);
    if (r.added) { sfx.place(); endIdx = board.dominoes.length - 1; shownFail = null; }
    reach = Sim.preview(board);
    if (r.reason === 'limit') say('도미노를 다 썼어요. 더 짧은 길을 찾아보세요');
    else if (r.reason === 'wall') say('벽에 막혔어요. 끊긴 곳에서 다시 이어 그으세요');
    else if (reach.some(v => !v)) say('⚠ 빨간 도미노는 안 넘어가요. 너무 꺾였거나 떨어져 있어요');
    else if (r.added) say(level.cats ? '좋아요. 고양이 눈치를 보고 밀어요' : '좋아요. 종까지 닿았으면 밀기!');
    hud();
  }

  function undo() {
    if (mode !== 'edit') return;
    Sim.removeStroke(board); endIdx = board.dominoes.length - 1; shownFail = null;
    reach = Sim.preview(board); say(level.tip); hud();
  }
  function clearAll() {
    if (mode !== 'edit') return;
    board = Sim.newBoard(level); endIdx = 0; reach = [true]; shownFail = null; stroke = null; pen = false;
    say(level.tip); hud();
  }

  let speed = 1;
  function push() {
    if (mode === 'run') { speed = 3; return; }
    if (mode !== 'edit' || board.dominoes.length <= 1) return;
    stroke = null; pen = false; shownFail = null; speed = 1; endTimer = 0;
    audio();
    run = Sim.createRun(board, clock);
    mode = 'run'; G.tries++;
    say('차르르르…'); hud();
  }

  function onEvent(e) {
    if (e.type === 'clack') sfx.clack(e.n);
    else if (e.type === 'bell') { sfx.bell(); say('🔔 댕!'); }
    else if (e.type === 'warp') sfx.warp();
    else if (e.type === 'cat') { sfx.cat(); say('🐱 야옹! 고양이가 도미노를 붙잡았어요'); }
  }

  function finish() {
    mode = 'done';
    if (!run.win) {
      sfx.fail();
      const d = board.dominoes[run.last];
      shownFail = run.blocked || { x: d.x, y: d.y };
      const left = run.bells.filter(b => !b).length;
      const why = run.blocked ? '고양이에게 막혔어요. 타이밍을 바꿔 다시!' : `종 ${left}개가 조용해요. 동그라미 친 곳을 고쳐 보세요`;
      mode = 'edit'; run = null; say(why); hud();
      return;
    }
    const saveN = level.limit - board.dominoes.length;
    const firstTry = G.tries === 1;
    const chain = run.fallen;
    const parts = { base: 1000, save: saveN * 20, first: firstTry ? 300 : Math.max(0, 200 - (G.tries - 1) * 50) };
    const gain = parts.base + parts.save + parts.first;
    G.score += gain; G.fallen += chain; G.cleared++; G.tries = 0; if (firstTry) G.first++;
    const last = G.round === LEVELS.length - 1;
    const record = G.score > best; if (record) best = G.score;
    G.round++; persist(); hud(); sfx.win();
    if (last) return showEnd(record);
    modal({
      title: firstTry ? '🔔 한 방에 성공!' : '🔔 연쇄 성공!',
      body: `<b>${chain}개</b> 연쇄<br>통과 1,000 + 아낀 도미노 ${parts.save} + 시도 보너스 ${parts.first}<br>이번 라운드 <b>+${gain.toLocaleString('ko-KR')}</b>`,
      main: '다음 라운드', onMain: () => startRound(G.round),
      sub: '지금까지 인증서 보기', onSub: () => showCard(() => startRound(G.round), '다음 라운드')
    });
  }

  /* ---------- 창 ---------- */
  let onMain = null, onSub = null;
  function modal(o) {
    $('mTitle').textContent = o.title;
    $('mBody').innerHTML = o.body || '';
    $('mMain').textContent = o.main; onMain = o.onMain;
    $('mSub').textContent = o.sub || ''; onSub = o.onSub || null;
    $('mSub').classList.toggle('hidden', !o.sub);
    $('card').classList.toggle('hidden', !o.card);
    $('mSave').classList.toggle('hidden', !o.card);
    $('modal').classList.remove('hidden');
    $('mMain').focus();
  }
  function closeModal() { $('modal').classList.add('hidden'); }
  const modalOpen = () => !$('modal').classList.contains('hidden');
  $('mMain').onclick = () => { closeModal(); if (onMain) onMain(); };
  $('mSub').onclick = () => { closeModal(); if (onSub) onSub(); };

  function paintCard() {
    const d = new Date();
    Card.draw($('card'), {
      score: G.score, cleared: G.cleared, fallen: G.fallen, first: G.first, rank: Card.rankOf(G.score),
      date: `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`
    });
  }
  function showCard(next, label) {
    paintCard();
    modal({ title: '도미노 설계사 인증서', main: label, onMain: next, card: true });
  }
  function restart() { G = fresh(); startRound(0); }
  function showEnd(record) {
    paintCard();
    modal({
      title: record ? '🏆 신기록! 10라운드 완주' : '🏁 10라운드 완주',
      body: `<b>${Card.rankOf(G.score)}</b> · ${G.score.toLocaleString('ko-KR')}점 · 최고 ${best.toLocaleString('ko-KR')}점`,
      main: '처음부터 기록 경신', onMain: restart, card: true
    });
  }
  $('mSave').onclick = () => {
    $('card').toBlob(blob => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'domino-certificate.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  };

  /* ---------- 입력 ---------- */
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  canvas.addEventListener('pointerdown', e => {
    if (mode !== 'edit' || modalOpen()) return;
    e.preventDefault(); audio();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 일부 환경 */ }
    stroke = [point(e)];
  });
  canvas.addEventListener('pointermove', e => {
    if (!stroke || pen) return;
    const p = point(e);
    if (Sim.dist(p, stroke[stroke.length - 1]) >= 4) stroke.push(p);
  });
  canvas.addEventListener('pointerup', e => {
    if (!stroke || pen) return;
    const p = point(e), pts = stroke; stroke = null;
    if (Sim.dist(p, pts[pts.length - 1]) > 1) pts.push(p);
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Sim.dist(pts[i - 1], pts[i]);
    if (len >= 12) return commit(pts);
    // 톡: 도미노면 거기서 갈라지고, 빈 곳이면 끝에서 직선으로 잇는다
    const hit = Sim.nearestDomino(board, p, 13);
    if (hit >= 0) { endIdx = hit; say('여기서부터 이어요. 빈 곳을 톡 하거나 선을 그으세요'); return; }
    const from = board.dominoes[endIdx] || board.dominoes[0];
    commit([{ x: from.x, y: from.y }, p]);
  });
  canvas.addEventListener('pointercancel', () => { stroke = null; });

  $('undo').onclick = undo;
  $('clear').onclick = clearAll;
  $('push').onclick = push;
  $('mute').onclick = () => { muted = !muted; persist(); hud(); if (!muted) sfx.place(); };

  addEventListener('keydown', e => {
    if (e.repeat && !e.key.startsWith('Arrow')) return;
    const k = e.key.toLowerCase();
    if (k === 'm') return $('mute').click();
    if (modalOpen()) return;
    if (e.target.tagName === 'BUTTON' && (k === ' ' || k === 'enter')) return;
    if (k === ' ' || k === 'enter') { e.preventDefault(); push(); }
    else if (k === 'z') undo();
    else if (k === 'c') clearAll();
    else if (mode === 'edit' && k === 'd') {
      if (!pen) { pen = true; stroke = [{ x: cursor.x, y: cursor.y }]; say('화살표로 움직이고 D를 다시 눌러 선 완성'); }
      else { pen = false; const pts = stroke; stroke = null; commit(pts); }
      cursor.show = true;
    } else if (mode === 'edit' && k.startsWith('arrow')) {
      e.preventDefault();
      const step = e.shiftKey ? 20 : 8;
      if (k === 'arrowleft') cursor.x -= step; if (k === 'arrowright') cursor.x += step;
      if (k === 'arrowup') cursor.y -= step; if (k === 'arrowdown') cursor.y += step;
      cursor.x = Math.max(8, Math.min(W - 8, cursor.x)); cursor.y = Math.max(8, Math.min(H - 8, cursor.y));
      cursor.show = true;
      if (pen) stroke.push({ x: cursor.x, y: cursor.y });
    }
  });

  /* ---------- 그리기 ---------- */
  let scale = 1;
  function resize() {
    const box = $('stage').getBoundingClientRect();
    const w = Math.max(150, Math.min(box.width, box.height * W / H));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = w + 'px'; canvas.style.height = w * H / W + 'px';
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(w * H / W * dpr);
    scale = canvas.width / W;
  }
  function circle(x, y, r, fill, strokeStyle, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (strokeStyle) { ctx.strokeStyle = strokeStyle; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function drawDomino(d, i, st, ok) {
    const th = st && st.on ? st.th : 0;
    const dx = st && st.on ? st.dx : d.dx, dy = st && st.on ? st.dy : d.dy;
    const len = 5 + Math.sin(th) * 17;
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, -6, len + 1, 15);
    ctx.fillStyle = !ok ? '#ff7a6b' : i === 0 ? '#ffd15c' : th > 0 ? '#ffe9b0' : '#fffaf0';
    ctx.strokeStyle = '#152238'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(-2.5, -8, len, 16); ctx.fill(); ctx.stroke();
    if (th > .6) { ctx.fillStyle = '#152238'; circle(len * .25, -3, 1.3, '#152238'); circle(len * .55, 3, 1.3, '#152238'); }
    ctx.restore();
    if (i === 0 && mode === 'edit') {
      ctx.fillStyle = '#ffd15c'; ctx.font = 'bold 11px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('첫 블록', d.x, d.y + 21);
    }
  }
  function draw() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = '#2f6b57'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    for (let x = 18; x < W; x += 36) for (let y = 18; y < H; y += 36) ctx.fillRect(x, y, 2, 2);
    level.walls.forEach(([x, y, w, h]) => {
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 3, y + 4, w, h);
      ctx.fillStyle = '#a9693f'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#6e3f22'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    });
    (level.portals || []).forEach(p => {
      [[p.a, '#8e5cff', '입구'], [p.b, '#ff6fae', '출구']].forEach(([q, c, label]) => {
        circle(q.x, q.y, Sim.PAD_R, 'rgba(10,10,30,.55)', c, 3);
        circle(q.x, q.y, 5 + Math.sin(clock * 4) * 2, c);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui,sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(label, q.x, q.y - 18);
      });
    });
    level.bells.forEach((q, k) => {
      const rung = run && run.bells[k];
      circle(q.x, q.y, Sim.BELL_R, rung ? '#fff3d6' : 'rgba(255,209,92,.25)', '#ffd15c', 2);
      ctx.save(); ctx.translate(q.x, q.y);
      if (rung) ctx.rotate(Math.sin(clock * 30) * .35);
      ctx.fillStyle = '#ffd15c'; ctx.font = '19px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🔔', 0, 1); ctx.restore();
    });

    const st = run && run.st;
    board.dominoes.forEach((d, i) => drawDomino(d, i, st && st[i], mode !== 'edit' || !!reach[i]));

    (level.cats || []).forEach(c => {
      ctx.setLineDash([3, 6]); ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(c.a.x, c.a.y); ctx.lineTo(c.b.x, c.b.y); ctx.stroke(); ctx.setLineDash([]);
      const p = Sim.catPos(c, run ? run.clock + run.t : clock);
      circle(p.x, p.y, Sim.CAT_R, 'rgba(255,170,90,.35)');
      ctx.fillStyle = '#fff'; ctx.font = '26px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🐈', p.x, p.y + 1); ctx.textBaseline = 'alphabetic';
    });

    if (stroke && stroke.length > 1) {
      ctx.strokeStyle = 'rgba(127,227,255,.85)'; ctx.lineWidth = 3; ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath(); stroke.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    }
    if (mode === 'edit' && board.dominoes.length > 1) {
      const e = board.dominoes[endIdx];
      if (e) circle(e.x, e.y, 11 + Math.sin(clock * 5) * 1.5, null, 'rgba(127,227,255,.8)', 1.5);
    }
    if (shownFail) circle(shownFail.x, shownFail.y, 19 + Math.sin(clock * 6) * 3, null, '#ff4d4d', 3);
    if (cursor.show && mode === 'edit') {
      circle(cursor.x, cursor.y, 7, pen ? 'rgba(127,227,255,.6)' : null, '#7fe3ff', 2);
    }
    if (run) {
      ctx.fillStyle = '#fff'; ctx.font = '900 26px system-ui,sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(run.fallen + '연쇄', W - 10, H - 12);
    }
  }

  let prev = 0, acc = 0;
  const STEP = 1 / 120;
  function frame(ts) {
    const dt = Math.min(.25, prev ? (ts - prev) / 1000 : 0); prev = ts;
    if (mode === 'run' && run) {
      acc += dt * speed;
      while (acc >= STEP && !run.over) { run.step(STEP).forEach(onEvent); acc -= STEP; }
      clock = run.clock + run.t;
      // 종을 다 울렸으면 남은 도미노가 눕는 모습을 잠깐 보여 준 뒤 정산
      if (run.over) { endTimer += dt; if (endTimer > .5) { acc = 0; finish(); } }
    } else clock += dt;
    draw();
    requestAnimationFrame(frame);
  }

  addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe($('stage'));

  const resume = G.round > 0 && G.round < LEVELS.length;
  if (G.round >= LEVELS.length) G = fresh();
  startRound(G.round);
  resize();
  requestAnimationFrame(frame);
  modal({
    title: '도미노 100개 연쇄 설계',
    body: '① 손가락으로 <b>선을 그으면</b> 도미노가 서요<br>② <b>밀기</b>를 눌러 🔔 종을 모두 울리면 성공<br>③ 도미노를 아낄수록 높은 점수!' + (best ? `<br>내 최고 기록 <b>${best.toLocaleString('ko-KR')}점</b>` : ''),
    main: resume ? `라운드 ${G.round + 1} 이어하기` : '설계 시작',
    sub: resume ? '처음부터' : '', onSub: resume ? restart : null
  });
})();
