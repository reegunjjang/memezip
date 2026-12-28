(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cv = $('game'), g = cv.getContext('2d'), W = 720, H = 900;
  const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
  const KEY = 'memezip.eggcarton.best', MKEY = 'memezip.eggcarton.mute';
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 불가 환경 */ } }
  };

  /* ---------- 소리 ---------- */
  let ac = null, muted = !!store.get(MKEY), noiseBuf = null, lastCreak = 0, lastClack = 0;
  function audio() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ac = new C();
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, dur, type, vol, when = 0, to) {
    if (muted || !ac) return;
    const t = ac.currentTime + when, o = ac.createOscillator(), a = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(a).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  function noise(dur, freq, q, vol, when = 0) {
    if (muted || !ac) return;
    const t = ac.currentTime + when, s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f).connect(a).connect(ac.destination); s.start(t, Math.random() * .4, dur);
  }
  const sfx = {
    creak() { noise(.16, 380 + Math.random() * 200, 9, .5); tone(140, .12, 'sawtooth', .025, 0, 95); },
    clack() { const f = 900 + Math.random() * 500; tone(f, .05, 'triangle', .09); tone(f * 1.3, .04, 'triangle', .06, .05); },
    crack() { noise(.09, 3200, 1.2, .7); noise(.22, 700, 1, .5, .04); tone(220, .2, 'square', .08, 0, 60); },
    warn() { tone(740, .09, 'square', .07); tone(740, .09, 'square', .07, .14); },
    thud() { tone(110, .18, 'sine', .35, 0, 45); noise(.1, 260, 1, .4); },
    coo() { tone(420, .18, 'sine', .14, 0, 330); tone(400, .28, 'sine', .14, .22, 300); },
    gust() { noise(1.1, 520, 1.5, .28); },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, 'triangle', .18, i * .13)); tone(1047, .6, 'triangle', .2, .55); },
    fail() { [330, 262, 196].forEach((f, i) => tone(f, .25, 'sawtooth', .09, i * .2)); noise(.5, 500, .8, .6); }
  };
  function syncMute() { $('mute').textContent = muted ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', muted); }
  $('mute').onclick = e => { muted = !muted; store.set(MKEY, muted); syncMute(); if (ac) muted ? ac.suspend() : ac.resume(); else if (!muted) audio(); e.currentTarget.blur(); };
  syncMute();

  /* ---------- 상태·입력 ---------- */
  let sim = Sim.create(1), mode = 'intro', warn = null, splats = [], shake = 0, last = 0, acc = 0, time = 0, result = null;
  let pointerU = 0, keyU = 0; const keys = new Set();
  function pointer(e) {
    if (mode !== 'play') return;
    if (e.pointerType !== 'mouse' && e.buttons === 0) return;
    const r = cv.getBoundingClientRect();
    pointerU = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * .3)));
  }
  addEventListener('pointerdown', e => { if (!e.target.closest('button')) { if (mode === 'play') audio(); pointer(e); } });
  addEventListener('pointermove', pointer);
  const release = e => { if (e.pointerType !== 'mouse') pointerU = 0; };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  const KEYMAP = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
  addEventListener('keydown', e => {
    if (KEYMAP[e.code]) { keys.add(e.code); pointerU = 0; e.preventDefault(); }
    else if (!e.repeat && (e.code === 'KeyR' && mode !== 'intro')) start();
    else if (!e.repeat && (e.code === 'Space' || e.code === 'Enter') && mode !== 'play' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (mode === 'intro' || performance.now() - result.at > 700) start(); }
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); pointerU = 0; });

  function start() {
    audio();
    sim = Sim.create((Math.random() * 1e9) | 0);
    mode = 'play'; warn = null; splats = []; shake = 0; pointerU = keyU = 0; acc = 0; result = null;
    $('intro').hidden = $('result').hidden = true;
    document.activeElement && document.activeElement.blur();
    sfx.clack();
  }
  $('start').onclick = start; $('retry').onclick = start;

  function grade(eggs, win) {
    if (win && eggs === 30) return ['전설의 계란 배달부', '30알 전원 생존. 손목에 수평계가 달렸네요.'];
    if (win && eggs >= 24) return ['우리 집 공식 장보기 담당', '이 정도면 엄마도 인정합니다.'];
    if (win && eggs >= 12) return ['계란말이 예약자', '몇 알은 오늘 저녁 반찬이 됐습니다.'];
    if (win) return ['빈 판 배달 전문가', '판은 무사합니다. 판은.'];
    if (sim.dropped) return ['와장창 대참사', '판이 통째로 날아갔어요. 바닥이 프라이팬이었다면…'];
    return ['30알 전멸', '한 알씩, 성실하게 다 깼습니다.'];
  }
  function finish() {
    mode = 'over';
    const eggs = sim.left, win = sim.win, sec = Math.min(Sim.TOTAL, sim.t);
    const score = Math.floor(sec * 10) + eggs * 100 + (win ? 1000 : 0);
    const [title, desc] = grade(eggs, win);
    const prev = store.get(KEY), isNew = !prev || score > prev.score;
    if (isNew) store.set(KEY, { score, eggs });
    const best = isNew ? { score, eggs } : prev;
    result = { eggs, win, sec, score, title, desc, at: performance.now(), stage: Math.min(6, Math.floor(sim.t / Sim.SECTION) + 1) };
    win ? sfx.fanfare() : sfx.fail();
    $('rTitle').textContent = title; $('rDesc').textContent = desc;
    $('rEggs').textContent = `${eggs} / 30알`;
    $('rScore').textContent = `${win ? '완주 성공' : `${result.stage}구간 · ${sec.toFixed(1)}초에서 멈춤`} · ${score.toLocaleString()}점`;
    $('rBest').textContent = (isNew ? '🎉 신기록! ' : '') + `최고 ${best.score.toLocaleString()}점 (${best.eggs}알)`;
    setTimeout(() => { if (mode === 'over') $('result').hidden = false; }, 650);
  }
  function showBest() { const b = store.get(KEY); $('best0').textContent = b ? `내 최고 기록 ${b.score.toLocaleString()}점 (${b.eggs}알)` : ''; }
  showBest();

  /* ---------- 진행 ---------- */
  function tick(dt) {
    let target = 0; keys.forEach(k => target += KEYMAP[k]);
    keyU += (Math.sign(target) - keyU) * Math.min(1, dt * 18);
    const ev = Sim.step(sim, keys.size ? keyU : pointerU, dt);
    if (warn && sim.t > warn.t + warn.dur) warn = null;
    for (const o of ev) {
      if (o.type === 'warn') { warn = o.e; if (o.e.kind !== 'step') sfx.warn(); }
      if (o.type === 'hit') {
        const k = o.e.kind;
        if (k === 'wind') sfx.gust(); else if (k === 'pigeon') sfx.coo(); else { sfx.thud(); sfx.clack(); shake = 10; }
      }
      if (o.type === 'crack') { sfx.crack(); shake = 14; const p = eggPos(o.i); splats.push({ x: p.wx, y: p.wy, vy: -80, age: 0 }); navigator.vibrate && navigator.vibrate(35); }
      if (o.type === 'drop') shake = 26;
    }
    const sp = Math.abs(sim.v);
    if (sp > .55 && time - lastCreak > .28) { lastCreak = time; sfx.creak(); }
    if (Math.abs(sim.a) > .17 && time - lastClack > .22) { lastClack = time; sfx.clack(); }
    if (sim.over) finish();
  }

  /* ---------- 그리기 ---------- */
  const PIVOT = { x: 360, y: 610 };
  function eggPos(i) {
    const col = i % 6, row = Math.floor(i / 6), s = .84 + row * .045;
    const x = (col - 2.5) * 86 * s, y = -190 + row * 42;
    const a = sim.a, c = Math.cos(a), n = Math.sin(a);
    return { x, y, s, wx: PIVOT.x + x * c - y * n, wy: PIVOT.y + x * n + y * c };
  }
  function rr(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fillStyle = fill; c.fill(); }
  function ellipse(c, x, y, rx, ry, fill, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); }
  function text(c, t, x, y, size, color, weight = 800, max) { c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; max ? c.fillText(t, x, y, max) : c.fillText(t, x, y); }

  const SKY = ['#bfe3f2', '#cfe8d8', '#b9c9e8', '#f7d9b5', '#f4b98a', '#5c5a8c'];
  function background(stage) {
    g.fillStyle = SKY[stage]; g.fillRect(-40, -40, W + 80, H + 80);
    const scroll = mode === 'play' ? sim.t * 90 : time * 20;
    for (let i = 0; i < 7; i++) {
      const x = ((i * 150 - scroll * .5) % 1050 + 1050) % 1050 - 180, h = 190 + (i * 67) % 170;
      rr(g, x, 660 - h, 120, h, 6, stage === 5 ? '#3d3b66' : '#ffffff77');
      for (let y = 660 - h + 20; y < 620; y += 46) for (let k = 0; k < 3; k++) rr(g, x + 14 + k * 34, y, 20, 24, 3, stage === 5 ? '#ffd97a99' : '#7a8ca855');
    }
    g.fillStyle = '#8d8378'; g.fillRect(-40, 660, W + 80, 300);
    g.fillStyle = '#d8cdbd'; g.fillRect(-40, 660, W + 80, 14);
    for (let i = -1; i < 8; i++) {
      const x = i * 130 - (scroll % 130);
      if (stage === 0 || stage === 5) { g.fillStyle = '#6f665d'; g.fillRect(x, 674, 8, 300); g.fillStyle = '#a89e91'; g.fillRect(x + 8, 674, 122, 18); }
      else rr(g, x, 800, 70, 14, 4, '#f4e6a8');
    }
  }
  function drawEgg(c, x, y, s) {
    c.beginPath(); c.ellipse(x, y, 30 * s, 37 * s, 0, 0, 7);
    const gr = c.createRadialGradient(x - 10 * s, y - 14 * s, 4, x, y, 40 * s);
    gr.addColorStop(0, '#fff2dc'); gr.addColorStop(1, '#cf8e55'); c.fillStyle = gr; c.fill();
    c.lineWidth = 2; c.strokeStyle = '#a5683a'; c.stroke();
  }
  function carton() {
    const jig = Math.abs(sim.a) > .2 && mode === 'play' ? Math.sin(time * 45) * 3 : 0;
    g.save(); g.translate(PIVOT.x, PIVOT.y); g.rotate(sim.a);
    /* 팔과 손바닥 */
    g.lineCap = 'round'; g.strokeStyle = '#f0b98c'; g.lineWidth = 62;
    g.beginPath(); g.moveTo(0, 62); g.quadraticCurveTo(30, 170, 210, 330); g.stroke();
    g.strokeStyle = '#3f6e9a'; g.lineWidth = 84; g.beginPath(); g.moveTo(115, 245); g.lineTo(250, 370); g.stroke();
    ellipse(g, 0, 58, 100, 36, '#f0b98c');
    if (mode === 'over' && sim.dropped) { g.restore(); return; }
    g.beginPath(); g.moveTo(-250, -225); g.lineTo(250, -225); g.lineTo(295, 15); g.lineTo(-295, 15); g.closePath(); g.fillStyle = '#c2a477'; g.fill();
    rr(g, -295, 10, 590, 46, 14, '#9c7f56');
    for (let i = 0; i < 30; i++) {
      const p = eggPos(i);
      ellipse(g, p.x, p.y + 16 * p.s, 35 * p.s, 19 * p.s, '#8f734c');
      if (sim.eggs[i]) drawEgg(g, p.x + jig * ((i % 3) - 1), p.y - 6, p.s);
      else { ellipse(g, p.x, p.y + 10, 30 * p.s, 14 * p.s, '#fdf6e4'); ellipse(g, p.x + 4, p.y + 9, 13 * p.s, 8 * p.s, '#ffb01f'); }
      g.beginPath(); g.ellipse(p.x, p.y + 17 * p.s, 35 * p.s, 17 * p.s, 0, 0, Math.PI); g.lineWidth = 8 * p.s; g.strokeStyle = '#b4956a'; g.stroke();
    }
    for (const x of [-92, -46, 0, 46]) ellipse(g, x, 52, 19, 27, '#f0b98c');
    g.restore();
  }
  function pigeon(x, y, f) {
    g.save(); g.translate(x, y); g.scale(f, 1);
    ellipse(g, 0, 0, 46, 30, '#8b93a6'); ellipse(g, -38, 6, 30, 12, '#6b7285', .25); ellipse(g, 6, -4, 26, 17, '#6f778c', -.3);
    ellipse(g, 34, -30, 20, 20, '#7d8ba0'); ellipse(g, 40, -35, 5, 5, '#fff'); ellipse(g, 42, -35, 2.5, 2.5, '#111');
    g.beginPath(); g.moveTo(52, -30); g.lineTo(70, -24); g.lineTo(51, -20); g.fillStyle = '#e7a13b'; g.fill();
    g.strokeStyle = '#d4626a'; g.lineWidth = 5; g.beginPath(); g.moveTo(-8, 26); g.lineTo(-8, 44); g.moveTo(16, 26); g.lineTo(16, 44); g.stroke();
    g.restore();
  }
  function effects() {
    const e = warn; if (!e || mode !== 'play') return;
    const active = sim.t >= e.t, d = e.dir;
    if (e.kind === 'pigeon') {
      const k = active ? 1 : Math.max(0, 1 - (e.t - sim.t));
      const sx = 360 + d * 255, sy = PIVOT.y - 225 + d * 255 * Math.sin(sim.a);
      pigeon(sx + d * (1 - k) * 200, sy - (1 - k) * 260, -d);
    }
    if (e.kind === 'wind' && active) {
      g.strokeStyle = '#ffffffcc'; g.lineWidth = 6;
      for (let i = 0; i < 9; i++) { const x = ((time * 900 * d + i * 173) % 900 + 900) % 900 - 90, y = 200 + i * 55; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90, y); g.stroke(); }
    }
    if (e.kind === 'kick' && active) text(g, '🛴', 360 - d * (260 - (sim.t - e.t) * 1800), 735, 90, '#000');
    if (e.kind === 'bump') rr(g, 250, 668, 220, 22, 10, '#f2c230');
    const label = { step: '계단 덜컹', bump: '방지턱', wind: '돌풍', pigeon: '비둘기 착지', kick: '킥보드 쌩' }[e.kind];
    rr(g, 150, 170, 420, 70, 35, active ? '#d9531eee' : '#3a2a18dd');
    text(g, d > 0 ? `${label}  오른쪽으로 쏠림 ▶` : `◀ 왼쪽으로 쏠림  ${label}`, 360, 206, 29, '#fff', 800, 390);
  }
  function hud(stage) {
    rr(g, 20, 20, 680, 130, 22, '#fffaeedd');
    text(g, `${stage + 1}/6  ${Sim.STAGES[stage].name}`, 360, 52, 30, '#3a2a18');
    text(g, `🥚 ${sim.left}알`, 130, 100, 32, '#d9531e'); text(g, `${Math.max(0, Sim.TOTAL - sim.t).toFixed(1)}초`, 590, 100, 32, '#3a2a18');
    rr(g, 230, 88, 260, 24, 12, '#e4d3ac'); rr(g, 230, 88, 260 * Math.min(1, sim.t / Sim.TOTAL), 24, 12, '#6da04b');
    text(g, '🏠', 512, 99, 28, '#000');
    /* 수평계 */
    rr(g, 180, 835, 360, 36, 18, '#fffaeeee');
    const half = 180 * .28 / .72;
    rr(g, 360 - half, 839, half * 2, 28, 14, '#b9dc9a');
    ellipse(g, 360 + Math.max(-1, Math.min(1, sim.a / .72)) * 164, 853, 15, 15, Math.abs(sim.a) > .28 ? '#d9531e' : '#3a2a18');
    const u = keys.size ? keyU : pointerU;
    text(g, '◀', 140, 853, 36 + (u < -.15 ? 12 : 0), u < -.15 ? '#d9531e' : '#fff'); text(g, '▶', 580, 853, 36 + (u > .15 ? 12 : 0), u > .15 ? '#d9531e' : '#fff');
    const inStage = sim.t % Sim.SECTION;
    if (inStage < 1.8 && !warn) { rr(g, 60, 170, 600, 62, 31, '#3a2a18cc'); text(g, Sim.STAGES[stage].tip, 360, 201, 27, '#fff', 700, 560); }
  }
  function draw(dt) {
    const stage = Math.min(5, Math.floor(sim.t / Sim.SECTION));
    g.save();
    shake = Math.max(0, shake - dt * 45);
    g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    background(stage);
    if (mode === 'over' && sim.dropped) for (let i = 0; i < 16; i++) { const x = 70 + i * 39, y = 750 + (i * 53) % 90; ellipse(g, x, y, 46, 20, '#fdf6e4'); ellipse(g, x + 6, y - 2, 18, 11, '#ffb01f'); }
    carton(); effects();
    splats = splats.filter(p => p.age < 1);
    for (const p of splats) {
      p.age += dt; p.vy += 900 * dt; p.y += p.vy * dt;
      ellipse(g, p.x, p.y, 22, 14, '#fdf6e4'); ellipse(g, p.x, p.y, 10, 9, '#ffb01f');
      text(g, '빠직!', p.x, p.y - 40, 30, '#b3261e', 900);
    }
    g.restore();
    if (mode !== 'intro') hud(stage);
  }
  function loop(ts) {
    const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; time += dt;
    if (mode === 'play') { acc += dt; while (acc >= 1 / 120 && mode === 'play') { tick(1 / 120); acc -= 1 / 120; } }
    draw(dt); requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- 인증서 ---------- */
  function certificate() {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    const x = c.getContext('2d'), r = result;
    x.fillStyle = '#fff8e8'; x.fillRect(0, 0, 1080, 1350);
    x.strokeStyle = '#9c6b2f'; x.lineWidth = 22; x.strokeRect(40, 40, 1000, 1270); x.lineWidth = 4; x.strokeRect(70, 70, 940, 1210);
    text(x, r.win ? '계란 무사 귀가 인증서' : '계란 배달 사고 확인서', 540, 180, 72, '#3a2a18', 900, 880);
    text(x, '위 사람은 30구 계란판을 한 손에 들고', 540, 290, 38, '#6b5232', 600);
    text(x, r.win ? '45초 귀갓길을 끝까지 완주하였기에' : `귀갓길 ${r.stage}구간, ${r.sec.toFixed(1)}초까지 버텼기에`, 540, 345, 38, '#6b5232', 600);
    text(x, '다음 칭호를 수여합니다.', 540, 400, 38, '#6b5232', 600);
    text(x, r.title, 540, 510, 76, '#d9531e', 900, 900);
    rr(x, 150, 590, 780, 460, 30, '#c2a477');
    for (let i = 0; i < 30; i++) {
      const ex = 230 + (i % 6) * 124, ey = 635 + Math.floor(i / 6) * 90;
      ellipse(x, ex, ey + 14, 46, 27, '#8f734c');
      if (i < r.eggs) drawEgg(x, ex, ey, 1); else { ellipse(x, ex, ey + 8, 44, 22, '#fdf6e4'); ellipse(x, ex + 6, ey + 7, 17, 12, '#ffb01f'); }
    }
    text(x, `생존 ${r.eggs} / 30알 · ${r.score.toLocaleString()}점`, 540, 1120, 58, '#3a2a18', 900);
    text(x, r.desc, 540, 1190, 32, '#6b5232', 600, 880);
    text(x, '밈집 memezip.me', 540, 1248, 30, '#9c6b2f', 800);
    return c;
  }
  $('save').onclick = () => {
    if (!result) return;
    const name = `egg-carton-${result.eggs}.png`;
    certificate().toBlob(b => {
      if (!b) return;
      const a = document.createElement('a'), url = URL.createObjectURL(b);
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, 'image/png');
  };
})();
