'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const ROUNDS = [
    { name: '아직은 통통', target: 1.0, tol: 0.15, thr: 0.12, k: 1.6, sq: 0.08, tip: '꾹 눌러 짜고, 빨간 점선 구간에서 손을 떼요' },
    { name: '절반 넘게 씀', target: 0.8, tol: 0.12, thr: 0.22, k: 1.5, sq: 0.3, tip: '아래로 살짝 끌면 힘이 약해져요. 떼도 조금 더 나와요' },
    { name: '납작해진 튜브', target: 1.2, tol: 0.11, thr: 0.36, k: 2.1, sq: 0.52, tip: '뻑뻑해요! 빨간 칸 직전에서 힘을 유지하세요' },
    { name: '공기방울 주의', target: 0.7, tol: 0.09, thr: 0.24, k: 1.1, sq: 0.7, air: true, tip: '파란 방울이 올라오면 왈칵! 미리 힘을 빼요' },
    { name: '마지막 한 방울', target: 0.3, tol: 0.05, thr: 0.5, k: 0.9, sq: 0.88, clog: true, tip: '입구가 굳었어요. 뚫리는 순간 살살!' }
  ];
  const store = {
    get(k) { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } },
    set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  };
  let state = 'start', idx = 0, results = [], g = 0, p = 0, flow = 0, hold = null, over = 0, clogged = false, air = [], blobs = [], t = 0, last = 0, judging = false, shown = 0, shake = 0, endTimer = 0;
  const R = () => ROUNDS[idx];
  const limit = r => r.target + Math.max(0.35, r.target * 0.45);

  function setRound() {
    clearTimeout(endTimer);
    const r = R();
    g = p = flow = over = shown = 0; hold = null; judging = false; blobs = []; clogged = !!r.clog;
    // 방울: 짠 양이 at에 이르면 amt만큼 왈칵
    air = r.air ? [{ at: r.target * (0.3 + Math.random() * 0.15), amt: 0.07 }, { at: r.target * (0.68 + Math.random() * 0.14), amt: 0.08 }] : [];
    state = 'play';
    $('hRound').textContent = `${idx + 1}/5`;
    $('hTarget').textContent = `${r.target.toFixed(2)}g`;
    $('tip').textContent = `${r.name} · ${r.tip}`;
    hud();
  }
  function hud() {
    $('hGram').textContent = g.toFixed(2) + 'g';
    $('done').disabled = !(state === 'play' && g > 0.01 && !judging);
  }
  function press(y) {
    if (state !== 'play' || judging || hold) return;
    Sound.init();
    hold = { time: 0, y0: y, y };
  }
  function release() { hold = null; }

  function splash(n, x, y) {
    for (let i = 0; i < n; i++) blobs.push({ x, y, r: 4 + Math.random() * 11, vx: (Math.random() - 0.5) * 420, vy: -80 - Math.random() * 330 });
  }
  function finish(fail) {
    if (state !== 'play') return;
    const r = R(), err = Math.abs(g - r.target), e = err / r.tol;
    let score = 0, title;
    if (!fail) score = Math.round(e <= 1 ? 100 - 20 * e : Math.max(10, 80 - 30 * (e - 1)));
    if (fail === '펑') { title = '💥 펑! 튜브가 터졌어요'; splash(40, 112, 260); Sound.burst(); }
    else if (fail === '철퍼덕') { title = '🫠 철퍼덕! 칫솔 밖으로 넘쳤어요'; splash(24, 340, 228); Sound.burst(); }
    else if (e <= 0.35) { title = '🏆 저울급 손맛!'; Sound.good(); }
    else if (e <= 1) { title = '✅ 알뜰 합격'; Sound.good(); }
    else { title = g < r.target ? '😶 거품이 안 나요' : '🧼 입안이 거품 지옥'; Sound.bad(); }
    results[idx] = { score, fail: fail || '', g };
    state = 'wait'; hold = null; p = 0; flow = 0; Sound.squish(0, 0); hud();
    if (fail) shake = 0.4;
    endTimer = setTimeout(() => {
      state = 'result';
      $('rKicker').textContent = `${idx + 1}라운드 · ${r.name}`;
      $('rTitle').textContent = title;
      $('rDetail').textContent = fail ? `이번 라운드 0점\n목표 ${r.target.toFixed(2)}g` : `${score}점\n짠 양 ${g.toFixed(2)}g / 목표 ${r.target.toFixed(2)}g (±${r.tol.toFixed(2)}g)`;
      $('next').textContent = idx === 4 ? '인증서 받기' : '다음 라운드';
      $('result').hidden = false; shown = t;
    }, fail ? 900 : 350);
  }
  function next() {
    if (state !== 'result' || t - shown < 0.35) return;
    $('result').hidden = true;
    if (idx < 4) { idx++; setRound(); } else end();
  }
  function end() {
    state = 'end';
    const rate = Math.round(results.reduce((a, q) => a + q.score, 0) / 5);
    const days = Math.round(rate * rate * 0.0045);
    const rank = rate >= 92 ? '대한민국 절약왕' : rate >= 80 ? '치약 짜기 명인' : rate >= 65 ? '알뜰 살림꾼' : rate >= 40 ? '평범한 양치인' : '치약 플렉스 재벌';
    const oldRate = store.get('tps-best-rate'), oldDays = store.get('tps-best-days');
    store.set('tps-best-rate', Math.max(rate, oldRate)); store.set('tps-best-days', Math.max(days, oldDays));
    const d = new Date();
    Card.draw($('card'), { rate, days, rank, rounds: results, date: `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`, no: String(Math.floor(1000 + Math.random() * 9000)) });
    $('eBest').textContent = (rate > oldRate ? '🎉 최고 기록! ' : '') + `최고 절약률 ${Math.max(rate, oldRate)}% · 최고 ${Math.max(days, oldDays)}일`;
    $('end').hidden = false;
  }
  function start() {
    Sound.init(); idx = 0; results = [];
    $('start').hidden = $('end').hidden = $('result').hidden = true;
    setRound();
  }
  function done() { if (state === 'play' && g > 0.01) { judging = true; hold = null; hud(); } }

  function update(dt) {
    blobs.forEach(b => { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; });
    blobs = blobs.filter(b => b.y < 560);
    shake = Math.max(0, shake - dt);
    if (state !== 'play') return;
    const r = R();
    let target = 0;
    if (hold) {
      hold.time += dt;
      // 기본 힘은 점점 세지고, 끌기 거리로 더하거나 뺍니다
      target = Math.min(1.18, Math.max(0, Math.min(1.12, 0.2 + hold.time * 0.36) + (hold.y0 - hold.y) / 170));
    }
    p += (target - p) * Math.min(1, dt * (target > p ? 8 : 9));
    if (clogged && p > 0.66) { clogged = false; g += 0.07; Sound.pop(); splash(5, 236, 150); $('tip').textContent = '뚫렸다! 지금부터 살살'; }
    const thr = r.clog && !clogged ? 0.3 : r.thr;
    flow = clogged ? 0 : Math.pow(Math.max(0, p - thr), 1.6) * r.k;
    g += flow * dt;
    if (air.length && g >= air[0].at) { g += air.shift().amt; Sound.pop(); splash(4, 236, 150); }
    over = p > 1 ? over + dt : Math.max(0, over - dt * 2);
    Sound.squish(flow, p);
    hud();
    if (over > 0.2) return finish('펑');
    if (g > limit(r)) return finish('철퍼덕');
    if (judging && flow < 0.005) finish();
  }
  function draw() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    // 실제로 그림이 있는 영역(y 80~505)을 화면에 맞춥니다
    const s = Math.min(w / Art.W, h / 425);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w - Art.W * s) / 2, dpr * ((h - 425 * s) / 2 - 80 * s));
    if (shake) ctx.translate(Math.sin(t * 90) * shake * 14, 0);
    const r = R(), sq = r.sq + Math.min(1.6, g / r.target) * 0.1;
    const bubbles = air.map(a => (a.at - g) / r.target);
    Art.tube(ctx, Math.min(1, sq), p, t, bubbles);
    Art.brush(ctx, g, limit(r), r.target - r.tol, r.target + r.tol, flow, t);
    Art.gauge(ctx, p);
    Art.blobs(ctx, blobs);
    ctx.textAlign = 'center'; ctx.font = `900 14px ${Art.FONT}`; ctx.fillStyle = '#0e6972';
    ctx.fillText(hold ? '↑ 세게   ↓ 살살' : '꾹 누르고 있기', 294, 420);
    if (p > 1) { ctx.fillStyle = '#c4242a'; ctx.font = `900 24px ${Art.FONT}`; ctx.fillText('터진다!!', 294, 452); }
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt;
    update(dt); draw();
    requestAnimationFrame(loop);
  }

  let pid = null, spaceDown = false;
  cv.addEventListener('pointerdown', e => {
    if (e.button !== 0 || hold) return;
    e.preventDefault(); pid = e.pointerId;
    try { cv.setPointerCapture(pid); } catch (err) {}
    press(e.clientY);
  });
  cv.addEventListener('pointermove', e => { if (e.pointerId === pid && hold) hold.y = e.clientY; });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => cv.addEventListener(n, e => { if (e.pointerId === pid) { pid = null; release(); } }));
  window.addEventListener('keydown', e => {
    if (e.code === 'Space') {
      if (e.target.tagName === 'BUTTON' && state !== 'play') return;
      e.preventDefault();
      if (!e.repeat && state === 'play') { spaceDown = true; press(0); }
    } else if (e.code === 'Enter' && !e.repeat && e.target.tagName !== 'BUTTON') {
      if (state === 'play') done(); else if (state === 'result') next(); else if (state === 'start') start();
    } else if (spaceDown && hold && (e.code === 'ArrowUp' || e.code === 'ArrowDown')) {
      e.preventDefault(); hold.y += e.code === 'ArrowUp' ? -14 : 14;
    }
  });
  window.addEventListener('keyup', e => { if (e.code === 'Space') { if (spaceDown) { e.preventDefault(); release(); } spaceDown = false; } });
  const drop = () => { pid = null; spaceDown = false; release(); Sound.squish(0, 0); };
  window.addEventListener('blur', drop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });
  document.addEventListener('contextmenu', e => e.preventDefault());
  const click = (id, fn) => $(id).addEventListener('click', e => { e.currentTarget.blur(); fn(); });
  click('go', start); click('again', start); click('done', done); click('next', next);
  click('save', () => Card.save($('card')));
  const muteIcon = () => { $('mute').textContent = Sound.muted ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', Sound.muted); };
  click('mute', () => { Sound.init(); Sound.toggle(); muteIcon(); });
  muteIcon();
  const br = store.get('tps-best-rate');
  if (br) $('best').textContent = `내 최고 절약률 ${br}% · 최고 ${store.get('tps-best-days')}일`;
  $('hTarget').textContent = '1.00g';
  requestAnimationFrame(loop);
})();
