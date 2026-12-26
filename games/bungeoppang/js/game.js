'use strict';
(function () {
  const BP = window.BP, $ = id => document.getElementById(id), A = BP.art, S = BP.audio, ST = BP.STAGES, won = BP.won, clamp = A.clamp, cv = $('cv'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  /* ---------- 저장 ---------- */
  const KEY = 'bungeo-v1', num = v => Number.isFinite(v) && v >= 0 ? v : 0; let sv = {};
  try { sv = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { sv = {}; }
  sv = { stars: ST.map((_, i) => clamp(num((sv.stars || [])[i]), 0, 3)), best: ST.map((_, i) => num((sv.best || [])[i])), total: num(sv.total), r: num(sv.r), c: num(sv.c), burnt: num(sv.burnt), name: String(sv.name || '').slice(0, 8), mute: !!sv.mute };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { /* 저장이 막혀 있어도 게임은 됩니다 */ } };
  const open = i => i === 0 || sv.stars[i - 1] > 0, front = () => { const i = sv.stars.findIndex(s => !s); return i < 0 ? 9 : i; };

  /* ---------- 상태 ---------- */
  let core, L, bg, fg, mode = 'title', t = 0, W = 0, H = 0, dpr = 1, keysOn = false, day = null, ledgerBack = 'title', stage = 0, demoT = 0;
  let vm = [], vc = [], gone = [], parts = [], flys = [], pops = [], snow = [], lookPrev = null, hudT = 0;
  function stageStart(i, m) {
    stage = i; mode = m; core = new BP.Core(i, { tutorial: m === 'play' && i === 0 && !sv.stars[0] }); vm = core.molds.map(() => ({ lid: 1, flip: 1, pour: 1, fill: 1, shake: 0, warn: 0 })); vc = core.cust.map(() => null); gone = []; parts = []; flys = []; pops = [];
    if (m === 'title') { core.molds.forEach((o, k) => { o.k = k % 2 ? 'c' : 'r'; o.st = k % 3 ? 'A' : 'B'; o.a = k % 3 ? .1 + k * .05 : .55; o.b = k * .03; }); for (const k of ['r', 'c', 'r', 'r', 'c']) core.bins[k].push({ k, d: .54 }); }
    relayout(); $('hud').hidden = $('btnPause').hidden = $('hit').hidden = m !== 'play'; $('coach').hidden = true;
    if (m === 'play') { $('hDay').textContent = '12월 ' + core.s.d + '일'; $('hName').textContent = core.s.n; core.s.goal.forEach((v, k) => { $('s' + k).style.left = v / core.s.goal[2] * 100 + '%'; }); hud(); }
    S.music(true, i === 9 || m === 'title');
  }

  /* ---------- 배치와 투명 버튼 ---------- */
  function relayout() {
    W = $('game').clientWidth; H = $('game').clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); L = A.layout(W, H, core);
    const mk = f => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const q = c.getContext('2d'); q.scale(dpr, dpr); f(q); return c; }; bg = mk(q => A.street(q, L, core.s.sky)); fg = mk(q => A.stall(q, L, core.s.cream ? 2 : 1));
    snow = Array.from({ length: core.s.snow ? (calm.matches ? 14 : core.s.snow * 34) : 0 }, () => ({ x: Math.random() * W, y: Math.random() * L.counter, r: 1.4 + Math.random() * 2.8, v: 24 + Math.random() * 46 }));
    const h = $('hit'); h.textContent = ''; const mkb = (id, c, f) => { const b = el('button'); b.type = 'button'; b.id = id; b.tabIndex = 0; Object.assign(b.style, { left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px' }); b._f = f; h.append(b); return b; };
    L.cust.forEach((c, j) => mkb('c' + j, c, () => serve(j))); L.bins.forEach(c => mkb('b_' + c.k, c, () => core.put(c.k))); mkb('bag', L.bag, () => core.empty()); L.molds.forEach((c, i) => mkb('m' + i, c, () => press(i))); L.pots.forEach(c => mkb('p_' + c.k, c, () => core.pick(c.k)));
    if (L.coach) Object.assign($('coach').style, { left: L.coach.x + 'px', top: L.coach.y + 'px', width: L.coach.w + 'px', height: L.coach.h + 'px' }); label();
  }
  const NM = { r: '팥', c: '슈크림', R: '바삭 팥', C: '바삭 슈크림' }, NX = { pour: '반죽 붓기', fill: '앙금 넣기', lid: '뚜껑 닫기', wait: '익는 중', flip: '뒤집기', take: '꺼내기', trash: '탄 것 버리기' }, set = (id, s) => { const b = $(id); if (b && b._l !== s) { b._l = s; b.setAttribute('aria-label', s); } };
  function label() {
    core.molds.forEach((m, i) => set('m' + i, i + 1 + '번 틀, ' + NX[core.next(i)])); core.cust.forEach((c, j) => { set('c' + j, c ? '손님 주문: ' + [c.o.r && '팥 ' + c.o.r + '개', c.o.c && '슈크림 ' + c.o.c + '개', c.o.crisp && '바삭하게'].filter(Boolean).join(', ') : '빈자리'); });
    L.bins.forEach(b => set('b_' + b.k, NM[b.k] + ' 붕어빵 ' + core.bins[b.k].length + '개, 봉투에 담기')); set('bag', '봉투 ' + core.bag.length + '개, 누르면 비우기'); L.pots.forEach(p => { set('p_' + p.k, NM[p.k] + ' 앙금 고르기'); $('p_' + p.k).setAttribute('aria-pressed', String(core.sel === p.k)); });
  }

  /* ---------- 입력: 누르기, 문지르기, 키보드 ---------- */
  const press = i => { vm[i].shake = 0; return core.act(i); }; let swipe = null, bagWas = [];
  function serve(j) { bagWas = core.bag.slice(); core.serve(j); }
  const run = f => { if (mode !== 'play') return; S.start(); f(); flush(); label(); };
  $('hit').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || e.button) return; const m = /^m(\d)$/.exec(b.id); if (m) { const i = +m[1], n = core.next(i); swipe = 'pour fill lid'.includes(n) ? { id: e.pointerId, n, seen: new Set([i]) } : null; } run(b._f); });
  addEventListener('pointermove', e => { if (!swipe || e.pointerId !== swipe.id || mode !== 'play') return; const i = L.molds.findIndex(c => e.clientX > c.x && e.clientX < c.x + c.w && e.clientY > c.y && e.clientY < c.y + c.h); if (i < 0 || swipe.seen.has(i)) return; swipe.seen.add(i); if (core.next(i) === swipe.n) run(() => press(i)); });
  for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { swipe = null; });
  $('hit').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) run(b._f); }); $('hit').addEventListener('contextmenu', e => e.preventDefault());
  const keyFor = { mold: i => i < core.molds.length / 2 ? String(i + 1) : 'QWER'[i - core.molds.length / 2], bin: i => 'ZXCV'[i], cust: i => 'JKL;'[i], pot: i => 'AS'[i] };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return; const c = /^[1-4]$/.test(e.key) ? 'Digit' + e.key : e.code; if (c === 'KeyM') return void setMute(!sv.mute); if ((c === 'KeyP' || c === 'Escape') && !e.repeat) { if (mode === 'play') return void pause(); if (mode === 'pause') return void resume(); }
    if (mode !== 'play' || e.repeat) return; const n = core.molds.length / 2; let f, i; if (/^Digit[1-4]$/.test(c)) { i = +c[5] - 1; if (i < n) f = () => press(i); } else if ((i = ['KeyQ', 'KeyW', 'KeyE', 'KeyR'].indexOf(c)) >= 0) { if (i < n) f = () => press(i + n); } else if ((i = ['KeyZ', 'KeyX', 'KeyC', 'KeyV'].indexOf(c)) >= 0) { if (L.bins[i]) f = () => core.put(L.bins[i].k); } else if ((i = ['KeyJ', 'KeyK', 'KeyL', 'Semicolon'].indexOf(c)) >= 0) { if (i < core.cust.length) f = () => serve(i); } else if (c === 'KeyA') f = () => core.pick('r'); else if (c === 'KeyS') f = () => core.pick('c'); else if (c === 'Backspace') f = () => core.empty();
    if (f) { keysOn = true; e.preventDefault(); run(f); }
  });

  /* ---------- 사건 → 소리와 효과 ---------- */
  const mid = c => [c.x + c.w / 2, c.y + c.h / 2], pop = (s, x, y, c, z) => { pops.push({ s, x: clamp(x, 60, W - 60), y, c: c || '#fff', z: z || 24, t: 0 }); if (pops.length > 14) pops.shift(); };
  const puff = (x, y, n, c, sp) => { if (calm.matches) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) parts.push({ x: x + (Math.random() - .5) * 40, y: y + (Math.random() - .5) * 16, vx: (Math.random() - .5) * (sp || 24), vy: -26 - Math.random() * 44, r: 5 + Math.random() * 8, l: 1, c }); if (parts.length > 130) parts.splice(0, parts.length - 130); };
  /* 같은 얼굴이 나란히 서지 않게 */
  function face(n) { let k = A.look(n, stage === 9); for (let q = 0; q < 12 && (k === lookPrev || vc.some(o => o && o.look === k)); q++) k = A.look(++n, stage === 9); return lookPrev = k; }
  function flush() {
    const evs = core.ev; core.ev = [];
    for (const e of evs) {
      const c = e.i !== undefined ? L.molds[e.i] : null, [x, y] = c ? mid(c) : [0, 0], v = c ? vm[e.i] : null;
      switch (e.e) {
        case 'pour': v.pour = 0; S.pour(); break; case 'fill': v.fill = 0; S.fill(); break; case 'lid': v.lid = 0; S.lid(); puff(x, y, 7, '255,255,255'); break;
        case 'flip': v.flip = 0; S.flip(e.z); puff(x, y, 10, '255,255,255'); pop(['', '노릇!', '바삭!', '아슬아슬!'][e.z], x, y - 12, e.z === 3 ? '#ffb199' : '#ffe066'); break;
        case 'wait': v.shake = 1; S.wait(); pop('아직이에요', x, y - 8, '#fff', 19); break; case 'full': S.no(); pop('진열대가 꽉 찼어요', x, y - 8, '#fff', 20); break; case 'trash': S.fill(); puff(x, y, 6, '70,60,58'); break;
        case 'take': { const b = L.bins.find(q => q.k === e.bin), p = mid(b); S.take(e.f.perfect); flys.push({ a: [x, y], b: [p[0], p[1] - 8], d: e.f.d, k: e.f.k, t: 0, w: Math.min(96, c.w * .8) }); if (e.f.perfect) pop('완벽!', x, y - 14, '#ffd426', 27); break; }
        case 'zone': if (e.z === 1) S.tap(); if (e.z === 3) S.warn(); break; case 'burn': S.burn(); puff(x, y, 16, '60,52,50', 40); pop('탔다…', x, y - 10, '#ff9c86', 27); break;
        case 'sel': S.tap(); break; case 'none': S.wait(); { const p = mid(L.bins.find(q => q.k === e.bin)); pop('없어요', p[0], p[1], '#fff', 19); } break;
        case 'put': { S.put(); const p = mid(L.bins.find(q => q.k === e.bin)), q = mid(L.bag); flys.push({ a: p, b: q, d: e.f.d, k: e.f.k, t: 0, w: 50 }); break; } case 'unbag': S.put(); break; case 'bagfull': S.no(); pop('봉투가 꽉 찼어요', ...mid(L.bag), '#fff', 19); break;
        case 'come': { S.come(); const k = face(e.c.look), q = k.cat ? A.CAT : A.QUIP; vc[e.j] = { c: e.c, look: k, t: 0, quip: q[Math.floor(e.c.line * q.length)] }; break; }
        case 'refuse': { S.no(); const q = L.cust[e.j]; if (vc[e.j]) vc[e.j].no = 1; pop({ nobag: '봉투가 비었어요', soft: '바삭한 걸로요!', wrong: '이거 아닌데요?' }[e.why], q.cx, L.counter - L.ps * .55, '#fff', 21); break; }
        case 'sale': { const q = L.cust[e.j], o = vc[e.j]; vc[e.j] = null; S.sale(e.combo); if (o) gone.push({ ...o, j: e.j, joy: 1, bag: bagWas, t: 0 }); pop('+' + won(e.base + e.tip), q.cx, L.counter - L.ps * .72, '#ffe066', 30); if (e.combo > 2) pop(e.combo + '연속 손님!', q.cx, L.counter - L.ps * .72 + 28, '#fff', 20); break; }
        case 'leave': { const q = L.cust[e.j], o = vc[e.j]; vc[e.j] = null; S.leave(); if (o) gone.push({ ...o, j: e.j, joy: 0, t: 0 }); pop('다음에 올게요…', q.cx, L.counter - L.ps * .72, '#ffb9a8', 20); break; }
        case 'end': finish(); break;
      }
    }
  }

  /* ---------- 정보줄과 길잡이 ---------- */
  function hud() {
    const s = core.sales, go = core.s.goal, n = core.stars(), lf = Math.ceil(core.left), tm = Math.floor(lf / 60) + ':' + String(lf % 60).padStart(2, '0'); $('hSales').textContent = won(s); $('hNext').textContent = n < 3 ? '별 ' + (n + 1) + '개까지 ' + won(go[n] - s) : '별 세 개 달성'; $('hFill').style.transform = `scaleX(${Math.min(1, s / go[2])})`; go.forEach((v, k) => $('s' + k).classList.toggle('got', s >= v)); $('goal').setAttribute('aria-valuemax', go[2]); $('goal').setAttribute('aria-valuenow', Math.min(s, go[2]));
    $('hTime').textContent = tm; $('clock').classList.toggle('hurry', lf <= 10);
    const c = $('coach'); if (!L.coach || mode !== 'play') { c.hidden = true; return; } let m = '손님 줄이 비면 미리 구워 두세요';
    if (core.hold) { const c0 = core.cust.find(Boolean), a = core.molds.map((_, i) => core.next(i)), f = core.bins.r.length + core.bag.length; m = c0 && core.match(c0.o) ? '손님을 눌러 봉투를 건네세요' : core.bins.r.length && core.bag.length < 1 ? '진열대의 팥 붕어빵을 눌러 봉투에 담으세요' : a.includes('take') ? '노릇합니다! 눌러서 꺼내세요' : a.includes('flip') ? '지금! 눌러서 뒤집으세요' : a.includes('lid') ? '이제 눌러서 뚜껑을 닫으세요' : a.includes('fill') ? '한 번 더 눌러 팥을 넣으세요' : a.includes('wait') ? '바늘이 노란 칸에 올 때까지 기다리세요' : f ? '손님이 말한 만큼 담으세요' : '빈 틀을 눌러 반죽을 부으세요'; }
    c.hidden = false; if (c.textContent !== m) c.textContent = m;
  }

  /* ---------- 그리기 ---------- */
  const CH = { pour: '반죽', fill: '앙금', lid: '뚜껑', flip: '뒤집기', take: '꺼내기', trash: '버리기' };
  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#fff'; for (const s of snow) { g.globalAlpha = .85; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.save(); g.beginPath(); g.rect(0, 0, W, L.counter); g.clip(); const pe = (o, j, x, y, p, joy, bag) => { const q = L.cust[j]; A.person(g, x + (L.side ? -q.w * .24 : 0), y, L.ps, o.look, p, t, { joy, bag }); };
    for (const o of gone) { const q = L.cust[o.j], k = o.t; pe(o, o.j, q.cx + (o.joy ? 1 : -1) * k * k * q.w * 1.4, L.counter + 4 - (o.joy && k < .5 ? Math.abs(Math.sin(k * 12)) * 12 : 0) + k * 40, o.joy ? 1 : .1, o.joy, o.bag); }
    vc.forEach((o, j) => { if (!o) return; const q = L.cust[j], k = 1 - Math.pow(1 - Math.min(1, o.t * 2.6), 3); pe(o, j, q.cx + (o.no ? Math.sin(o.no * 30) * 5 : 0), L.counter + 4 + (1 - k) * L.ps, o.c.p, 0); }); g.restore();
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fg, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    vc.forEach((o, j) => { if (!o || o.t < .3 || mode === 'title') return; const q = L.cust[j], ready = core.match(o.c.o), w = L.side ? q.w * .5 : Math.min(q.w - 6, 200), quip = q.w > 190 && !L.side && L.counter - L.hud - L.awn > 230 ? o.quip : null, hgt = A.bubbleH(w, o.c.o, quip, L.low) + 11, headY = L.counter - L.ps * (o.look.hat === 'beanie' ? 1.02 : .92), top = L.side ? q.y + 8 : Math.max(L.hud + L.awn + (L.low ? 3 : 9), headY - hgt); A.bubble(g, q.cx + (L.side ? q.w * .22 : 0), top, w, o.c.o, o.c.p, ready, quip, L.low); if (ready) A.chip(g, '건네기', q.cx, L.counter - 20, 17, true); if (keysOn) A.chip(g, keyFor.cust(j), q.x + 16, L.counter - 18, 12); });
    A.flame(g, L, t, core.molds.some(m => m.st === 'A' || m.st === 'B'));
    core.molds.forEach((m, i) => { const n = core.next(i), c = L.molds[i]; A.mold(g, c, m, n, vm[i], t, mode === 'title' ? null : CH[n]); if (keysOn) A.chip(g, keyFor.mold(i), c.x + 14, c.y + 14, 12); });
    L.bins.forEach((b, i) => { A.bin(g, b, b.k, core.bins[b.k].length, core.hold && core.bins.r.length > 0 && !core.bag.length); if (keysOn) A.chip(g, keyFor.bin(i), b.x + 14, b.y + 14, 12); });
    const b = L.bag; A.box(g, b.x, b.y, b.w, b.h, 9, '#e9eef0', 3); const bw = Math.min(b.w * .62, (b.h - 26) / 1.55); if (core.bag.length) { A.bag(g, b.x + b.w / 2, b.y + b.h - 25, bw, core.bag); const n = k => core.bag.filter(f => f.k === k).length; A.text(g, [n('r') && '팥 ' + n('r'), n('c') && '슈 ' + n('c')].filter(Boolean).join('  '), b.x + b.w / 2, b.y + b.h - 13, 18, A.INK); } else { g.globalAlpha = .45; A.bag(g, b.x + b.w / 2, b.y + b.h - 25, bw, []); g.globalAlpha = 1; A.text(g, '빈 봉투', b.x + b.w / 2, b.y + b.h - 13, 17, '#5f5046'); }
    L.pots.forEach((p, i) => { A.pot(g, p, p.k, core.sel === p.k, t); if (keysOn) A.chip(g, keyFor.pot(i), p.x + 15, p.y + 15, 12); });
    for (const p of parts) { g.globalAlpha = p.l * .5; g.fillStyle = 'rgb(' + p.c + ')'; g.beginPath(); g.arc(p.x, p.y, p.r * (2 - p.l), 0, 7); g.fill(); } g.globalAlpha = 1;
    for (const f of flys) { const k = f.t, x = f.a[0] + (f.b[0] - f.a[0]) * k, y = f.a[1] + (f.b[1] - f.a[1]) * k - Math.sin(k * Math.PI) * 60; A.fish(g, x, y, f.w * (1 - k * .35), f.d, { k: f.k, rot: k * 6.3 }); }
    for (const p of pops) { const k = p.t / 1.1; g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; A.text(g, p.s, p.x, p.y - k * 34, p.z * (k < .12 ? .6 + k * 3.4 : 1), p.c, 'center', { st: A.INK, sw: 6 }); } g.globalAlpha = 1;
  }

  /* ---------- 시간 ---------- */
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(.25, Math.max(0, (now - last) / 1000)); last = now; if (mode === 'pause') return; t += dt;
    if (mode === 'play' || mode === 'title') { core.step(dt); if (mode === 'title') { core.left = 60; demoT -= dt; core.ev = core.ev.filter(e => e.e === 'come'); core.cust.forEach(c => { if (c) c.p = Math.max(c.p, .7); }); if (demoT <= 0) { demoT = .14; const w = core.molds.map((_, k) => core.next(k)), h = w.findIndex(x => x === 'flip' || x === 'take' || x === 'trash'), i = h >= 0 ? h : w.findIndex(x => x !== 'wait'); if (i >= 0) { const n = core.next(i); if (n === 'fill') core.sel = Math.random() < .5 ? 'r' : 'c'; for (const k in core.bins) if (core.bins[k].length > 6) core.bins[k].length = 3; core.act(i); } } } }
    if (mode === 'title') demoFlush(); else flush();
    core.molds.forEach((m, i) => { const v = vm[i]; v.lid = Math.min(1, v.lid + dt * 7); v.flip = Math.min(1, v.flip + dt * 4.5); v.pour = Math.min(1, v.pour + dt * 5); v.fill = Math.min(1, v.fill + dt * 6); v.shake = Math.max(0, v.shake - dt * 4); if ((m.st === 'A' || m.st === 'B') && mode !== 'end' && Math.random() < dt * 1.6) puff(L.molds[i].x + L.molds[i].w / 2, L.molds[i].y + 14, 1, '255,255,255'); if (m.st === 'burnt' && Math.random() < dt * 4) puff(...mid(L.molds[i]), 1, '60,52,50'); });
    for (const o of vc) if (o) { o.t += dt; if (o.no) o.no = Math.max(0, o.no - dt * 2.5); } for (const o of gone) o.t += dt; gone = gone.filter(o => o.t < 1.3); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt * 1.1; } parts = parts.filter(p => p.l > 0); for (const f of flys) f.t += dt * 3.2; flys = flys.filter(f => f.t < 1); for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < 1.1);
    for (const s of snow) { s.y += s.v * dt; s.x += Math.sin(t + s.r * 9) * 14 * dt; if (s.y > L.counter) { s.y = L.hud; s.x = Math.random() * W; } }
    hudT -= dt; if (mode === 'play' && hudT <= 0) { hudT = .12; hud(); label(); } S.sizzle(mode === 'play' ? core.molds.filter(m => m.st === 'A' || m.st === 'B').length : 0);
  }
  function demoFlush() { for (const e of core.ev) if (e.e === 'come') vc[e.j] = { c: e.c, look: face(e.c.look), t: 0, quip: A.QUIP[Math.floor(e.c.line * A.QUIP.length)] }; core.ev = []; }
  const loop = () => { tick(performance.now()); draw(); requestAnimationFrame(loop); };
  /* 화면 갱신이 느린 기기에서도 장사 시간은 제 속도로 */
  setInterval(() => { if (!document.hidden && performance.now() - last > 90) tick(performance.now()); }, 50);

  /* ---------- 화면 전환 ---------- */
  const SCR = ['title', 'days', 'intro', 'pause', 'result', 'ledger']; function show(id, focus) { for (const s of SCR) $(s).hidden = s !== id; if (id) $(id).scrollTop = 0; if (focus) $(focus).focus({ preventScroll: true }); }
  const starEl = (n, k) => el('i', 'st' + (k < n ? ' got' : ''));
  function title() { if (mode !== 'title') stageStart(9, 'title'); const f = front(), all = sv.stars[9] > 0; $('btnGo').textContent = all ? '이브 장사 한 번 더' : sv.stars[0] ? '12월 ' + ST[f].d + '일 장사 시작' : '장사 시작'; show('title'); }
  function days() { if (mode !== 'title') stageStart(9, 'title'); const G = $('dGrid'); G.textContent = ''; $('dStars').textContent = '별 ' + sv.stars.reduce((a, b) => a + b, 0) + ' / 30'; const f = front(); ST.forEach((s, i) => { const b = el('button', 'dayb' + (i === f && open(i) ? ' now' : '')), q = el('span'); b.type = 'button'; b.disabled = !open(i); for (let k = 0; k < 3; k++) q.append(starEl(sv.stars[i], k)); b.append(el('b', '', '12/' + s.d), el('span', '', open(i) ? s.n : '준비 중'), q); b.setAttribute('aria-label', `${i + 1}단계 12월 ${s.d}일 ${s.n}, ${open(i) ? '별 ' + sv.stars[i] + '개' : '잠김'}`); b.onclick = () => intro(i); G.append(b); }); show('days'); }
  function intro(i) { stage = i; const s = ST[i]; $('iD').textContent = '12월 ' + s.d + '일 · ' + (i + 1) + '단계'; $('iN').textContent = s.n; $('iNews').hidden = !s.news; $('iNews').textContent = '새로: ' + (s.news || ''); $('iTip').textContent = s.tip; const U = $('iGoal'); U.textContent = ''; s.goal.forEach((v, k) => { const li = el('li'), d = el('div'); for (let q = 0; q <= k; q++) d.append(starEl(3, q)); li.append(d, won(v)); U.append(li); }); show('intro', 'iGo'); }
  function begin(i) { S.start(); show(null); day = null; stageStart(i, 'play'); }
  function pause() { if (mode !== 'play') return; mode = 'pause'; S.sizzle(0); S.music(false); show('pause', 'pGo'); } function resume() { show(null); last = performance.now(); mode = 'play'; S.music(true, stage === 9); }
  function finish() {
    mode = 'end'; swipe = null; const n = core.stars(), s = core.stat, rec = core.sales > sv.best[stage], first = n > 0 && !sv.stars[stage]; sv.stars[stage] = Math.max(sv.stars[stage], n); sv.best[stage] = Math.max(sv.best[stage], core.sales); sv.total += core.sales; sv.r += s.r; sv.c += s.c; sv.burnt += s.burnt; save(); day = { i: stage, sales: core.sales }; hud(); S.music(false); S.end(n > 0); $('hit').hidden = $('btnPause').hidden = true;
    setTimeout(() => {
      $('rD').textContent = '12월 ' + core.s.d + '일 ' + core.s.n; $('rT').textContent = n === 3 ? '오늘은 완판입니다' : n ? '영업 종료' : '재료가 남았습니다'; const Q = $('rStars'); Q.textContent = ''; for (let k = 0; k < 3; k++) { Q.append(starEl(n, k)); if (k < n) setTimeout(() => S.star(k), 250 + k * 350); } Q.setAttribute('role', 'img'); Q.setAttribute('aria-label', '별 ' + n + '개'); $('rSales').textContent = won(core.sales);
      $('rMsg').textContent = n === 0 ? '별 하나까지 ' + won(core.s.goal[0] - core.sales) + ' 모자랐어요. 틈날 때 미리 구워 두세요.' : stage === 9 && first ? '크리스마스 이브를 붕어빵으로 구했습니다. 메리 크리스마스!' : n < 3 ? '별 ' + (n + 1) + '개까지 ' + won(core.s.goal[n] - core.sales) + ' 남았습니다.' : '남은 건 팥 한 숟갈뿐입니다.';
      const D = $('rList'); D.textContent = ''; for (const [a, b] of [['웃고 간 손님', s.happy + '명'], ['그냥 간 손님', s.angry + '명'], ['완벽하게 구움', s.perfect + '마리'], ['태움', s.burnt + '마리'], [rec ? '하루 최고 기록 (새 기록)' : '하루 최고 기록', won(sv.best[stage])]]) D.append(el('dt', '', a), el('dd', '', b));
      const nx = n > 0 && stage < 9; $('rCard').hidden = n > 0 && !nx; $('rRe').hidden = !n; $('rCard').parentNode.style.gridTemplateColumns = nx ? '' : '1fr'; $('rNext').textContent = nx ? '다음 날로' : n > 0 ? '정산표 받기' : '바로 다시 굽기'; $('rNext').onclick = () => nx ? intro(stage + 1) : n > 0 ? ledger('result') : begin(stage); show('result', 'rNext');
    }, 900);
  }
  function ledger(back) { ledgerBack = back; show('ledger'); $('who').value = sv.name; $('lSave').textContent = '정산표 PNG 저장'; const d = () => BP.drawCard($('card'), sv, day); d(); BP.fonts().then(d); }

  $('btnGo').onclick = () => { S.start(); intro(front()); }; $('btnDays').onclick = () => { S.start(); S.tap(); days(); }; $('btnCard').onclick = () => { S.start(); ledger('title'); }; $('dBack').onclick = title; $('iGo').onclick = () => begin(stage); $('iBack').onclick = days; $('pGo').onclick = resume; $('pRe').onclick = $('rRe').onclick = () => begin(stage); $('pOut').onclick = $('rOut').onclick = days; $('btnPause').onclick = pause; $('rCard').onclick = () => ledger('result'); $('lBack').onclick = () => ledgerBack === 'result' ? show('result', 'rNext') : title();
  function setMute(v) { sv.mute = v; S.mute(v); $('btnMute').setAttribute('aria-pressed', String(v)); $('btnMute').setAttribute('aria-label', v ? '소리 켜기' : '음소거'); save(); } $('btnMute').onclick = () => { S.start(); setMute(!sv.mute); }; S.mute(sv.mute); setMute(sv.mute);
  $('who').oninput = () => { sv.name = $('who').value.trim().slice(0, 8); save(); BP.drawCard($('card'), sv, day); };
  const blob = () => new Promise((ok, no) => $('card').toBlob(b => b ? ok(b) : no(new Error('PNG')), 'image/png')), FILE = '붕어빵-포장마차-정산표.png';
  $('lSave').onclick = async () => { const b = $('lSave'); if (b.disabled) return; b.disabled = true; b.textContent = '저장 중…'; try { const u = URL.createObjectURL(await blob()), a = el('a'); a.href = u; a.download = FILE; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); b.textContent = '저장했습니다'; } catch (e) { b.textContent = '저장하지 못했습니다. 다시'; } b.disabled = false; };
  try { if (navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })) $('lShare').hidden = false; } catch (e) { /* 공유 미지원 */ }
  $('lShare').onclick = async () => { try { await navigator.share({ files: [new File([await blob()], FILE, { type: 'image/png' })], title: '붕어빵 포장마차 일일 정산표', text: '총 매출 ' + won(sv.total) + ', 내 등급은 “' + BP.grade(sv)[0] + '”' }); } catch (e) { if (e.name !== 'AbortError') $('lShare').textContent = '공유하지 못했습니다'; } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); S.hide(document.hidden); last = performance.now(); }); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(relayout, 80); });
  BP.app = { get core() { return core; }, get mode() { return mode; }, get layout() { return L; } };
  stageStart(9, 'title'); title(); BP.fonts().then(relayout); requestAnimationFrame(loop);
})();
