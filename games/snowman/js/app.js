/* 데굴데굴 눈사람 - 굴리기, 쌓기, 꾸미기, 엽서 */
(function () {
  'use strict';
  const SM = window.SM, { TAU, rng, oval, mix, rgba, speck, dk } = SM.kit, snd = SM.sound, T = SM.themes;
  const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, rad = Math.PI / 180;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BODY = '#body', MAXR = [150, 126, 106, 90, 78], MAXN = 99, MAXY = 60, MINR = 42, READY = 42, BASE = [122, 92, 70], CM = 0.28, KEY = 'snowman-maker-v1';
  const NAMES = ['몽실이', '뽀득이', '소복이', '동글이', '눈송이', '꽁꽁이', '포실이', '겨울이', '하양이', '데굴이'];

  /* ---------- 상태 ---------- */
  const NET = SM.net, P = SM.planet, rid = () => Math.random().toString(36).slice(2, 10) || 'a', today = () => Math.floor(Date.now() / 864e5);
  /* 눈사람 하나. base: 서 있는 자리. st.balls, st.items … 는 지금 만지고 있는 눈사람(st.man)의 것이다 */
  const blank = (x, y) => ({ id: rid(), balls: [], items: [{ p: BODY }], base: { x: x || 0, y: y || 0 }, name: '', w: '', d: 0 });
  const st = { mode: 'roll', yard: [], men: [], man: blank(), scene: 'night', snow: 1, msg: '', shape: 'p' };
  ['balls', 'items', 'base', 'name'].forEach((k) => Object.defineProperty(st, k, { get: () => st.man[k], set: (v) => { st.man[k] = v; } }));
  let sel = null, dirty = true, undo = [], redo = [], last = '', G = P.shape(P.R0);
  const rtB = [], rtI = new WeakMap();
  const newBall = (r, q) => ({ r, q: q || 0.93, t: 0, seed: 1 + ((Math.random() * 9) | 0) });
  const bodyRt = (i) => rtB[i] || (rtB[i] = { w: 0, wv: 0, s: 0, sv: 0 });
  const itemRt = (it) => { let r = rtI.get(it); if (!r) rtI.set(it, (r = { k: 1, kv: 0, a: 0, av: 0, dy: 0, vy: 0, wait: 0 })); return r; };
  const part = (it) => SM.part[it.p];
  const color = (it) => { const p = part(it); return p.colors ? p.colors[it.c % p.colors.length] : null; };
  /* 행성 위의 모든 눈사람. 두 칸이 안 되면 눈사람이 아니다 */
  const folk = () => { const l = st.men.filter((m) => m.balls.length > 1); if (st.man.balls.length > 1 && !l.includes(st.man)) l.push(st.man); return (st.men = l); };
  const withMan = (m, fn) => { const was = st.man; st.man = m; try { return fn(); } finally { st.man = was; } };
  const stale = (m) => { m.img = m.top = null; };
  const focus = (m) => { if (st.man === m) return; folk(); stale(st.man); st.man = m; m.touched = true; stale(m); rtB.length = 0; sel = null; };
  const shelve = () => { if (st.man.balls.length) focus(blank(cam.x, cam.y)); };
  /* 모르는 사람의 눈사람은 구경만 */
  const mine = (m) => !NET.on || !NET.pub || !m.w || m.w === NET.own;
  /* 저장하고 주고받을 때는 행성 크기와 상관없는 기준 좌표를 쓴다 */
  const d1 = (n) => Math.round(n * 10) / 10, d3 = (n) => Math.round(n * 1000) / 1000, canon = (o) => ({ x: d1(P.wrap(o.x, G.W) / G.k), y: d1(P.wrap(o.y, G.H) / G.k) }), world = (o) => ({ x: P.wrap(o.x * G.k, G.W), y: P.wrap(o.y * G.k, G.H) });
  /* yard: 눈밭에 놓여 있는 눈덩이들 */
  const note = (o) => Object.assign(canon(o), { r: d1(o.r), seed: o.seed });
  const pick2 = (i) => (i.p === BODY ? { p: BODY } : { p: i.p, b: i.b, u: i.u, v: i.v, s: i.s, r: i.r, f: i.f, c: i.c });
  const pack = (m) => Object.assign({ id: m.id, name: m.name, balls: m.balls, items: m.items.map(pick2) }, canon(m.base)), unpack = (m) => ({ id: m.id || rid(), name: m.name || '', balls: m.balls, items: m.items, base: world(m), w: '', d: 0 });
  const snap = () => JSON.stringify({ mode: st.mode, man: st.man.balls.length > 1 ? st.man.id : '', men: folk().map(pack), yard: st.yard.concat(roll && !roll.ghost && roll.moved ? [roll] : []).map(note) });
  /* 창을 여닫는 것은 되돌리기 단계로 치지 않는다 */
  const settle = () => { last = snap(); dirty = true; ui(); save(); };
  const save = () => { if (NET.on) { share(false); return; } try { localStorage.setItem(KEY, JSON.stringify({ d: JSON.parse(last), scene: st.scene, snow: st.snow, msg: st.msg, shape: st.shape, look: 3, muted: snd.muted })); } catch (e) { /* 저장 공간이 막혀도 놀이는 계속 */ } };
  const commit = () => { st.man.top = null; if (NET.on) { last = snap(); share(true); dirty = true; ui(); return; } const s = snap(); if (s !== last) { undo.push(last); if (undo.length > 60) undo.shift(); redo = []; last = s; } dirty = true; ui(); save(); };
  const good = (n, a, b) => typeof n === 'number' && isFinite(n) && n >= a && n <= b;
  const num = (n) => good(n, -30000, 30000), text = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');
  const okBall = (b) => (b && good(b.r, 20, 160) && good(b.q, 0.7, 1.2) && good(b.t, -25, 25) ? { r: b.r, q: b.q, t: b.t, seed: clamp(b.seed | 0, 1, 9) } : null);
  const okSpot = (b) => b && good(b.x, -9000, 9000) && good(b.y, -9000, 9000);
  const okLoose = (b) => (okSpot(b) && good(b.r, 20, 160) ? Object.assign(world(b), { r: b.r, seed: clamp(b.seed | 0, 1, 9) }) : null);
  const okItem = (i, n) => (i && i.p !== BODY && Object.prototype.hasOwnProperty.call(SM.part, i.p) && good(i.b, -1, n - 1) && num(i.u) && num(i.v) && num(i.r) && good(i.s, 0.05, 20) ? { p: i.p, b: i.b | 0, u: i.u, v: i.v, s: i.s, r: i.r, f: i.f < 0 ? -1 : 1, c: Math.abs(i.c | 0) } : null);
  const okMan = (d) => {
    if (!d || !Array.isArray(d.balls) || !Array.isArray(d.items)) return null; const balls = d.balls.slice(0, MAXN).map(okBall).filter(Boolean), at = okSpot(d) ? d : okSpot(d.base) ? d.base : { x: 0, y: 0 }; let body = false;
    const items = d.items.slice(0, 200).map((i) => { if (i && i.p === BODY) { if (body) return null; body = true; return { p: BODY }; } return okItem(i, balls.length); }).filter(Boolean); if (!body) items.unshift({ p: BODY });
    return { id: /^[a-z0-9]{1,16}$/.test(d.id) ? d.id : rid(), name: text(d.name, 10), balls, items, x: at.x, y: at.y };
  };
  const clean = (d, name) => {
    if (!d) return null; const yard = (Array.isArray(d.yard) ? d.yard.slice(0, MAXY) : []).filter((b) => okLoose(b)).map((b) => ({ x: b.x, y: b.y, r: b.r, seed: clamp(b.seed | 0, 1, 9) })), all = (Array.isArray(d.men) ? d.men.slice(0, 200) : [Object.assign({ name }, d)]).map(okMan).filter(Boolean);
    all.filter((m) => m.balls.length === 1).forEach((m) => yard.unshift({ x: m.x, y: m.y, r: m.balls[0].r, seed: m.balls[0].seed })); const men = all.filter((m) => m.balls.length > 1), man = men.find((m) => m.id === d.man) || (Array.isArray(d.men) ? null : men[0]);
    return { mode: d.mode === 'deco' && man ? 'deco' : 'roll', man: man ? man.id : '', men, yard };
  };
  const adopt = (d) => { st.mode = d.mode; st.men = d.men.map(unpack); st.man = st.men.find((m) => m.id === d.man) || blank(cam.x, cam.y); st.yard = d.yard.map((o) => Object.assign({}, o, world(o))); };
  const restore = (s) => { adopt(JSON.parse(s)); sel = null; last = s; dirty = true; rtB.length = 0; wake(); if (st.man.balls.length) goal = st.base; ui(); save(); };
  const doUndo = () => { if (!undo.length || roll.fly || roll.held) return; if (NET.on) { back(undo, redo); return; } redo.push(last); restore(undo.pop()); snd.lift(); };
  const doRedo = () => { if (!redo.length || roll.fly || roll.held) return; if (NET.on) { back(redo, undo); return; } undo.push(last); restore(redo.pop()); snd.lift(); };

  /* ---------- 화면과 좌표 ---------- */
  const cv = {}, cx = {}; ['bg', 'actor', 'fx'].forEach((k) => { cv[k] = $('#' + k); cx[k] = cv[k].getContext('2d'); });
  const stage = $('#stage'), panel = $('#panel'), selBox = $('#sel');
  const sideMq = matchMedia('(min-width: 900px), (orientation: landscape) and (max-height: 560px)');
  let W = 0, H = 0, side = true, dpr = 1, fdpr = 1, PW = 0, zoom = 1, bgDirty = true;
  /* cam: 행성에서 지금 보고 있는 자리. 화면의 (view.ox, view.oy) 에 온다. 꾸밀 때는 가까이(close), 굴릴 때는 멀리서(far) */
  const view = { s: 1, ox: 0, oy: 0 }, close = { s: 1, ox: 0, oy: 0 }, far = { s: 1, cx: 0, by: 0 }, cam = { x: 0, y: 0 }, vel = { x: 0, y: 0 };
  /* wide: 행성 전체 보기 정도, tz: 높은 탑이 다 보이게 물러선 정도, rise: 높은 탑을 꾸밀 때 올려다본 높이 */
  let goal = null, wide = 0, wideT = 0, tz = 1, rise = 0, riseT = 0, land0 = null;
  const lay = { h: 1, low: 0, free: 1, sheet: 0, s: 1 }, TALL = 1080, tall = () => { const ps = poses(true); return ps.length ? -ps[ps.length - 1].ty : 0; };
  const maxRise = () => Math.max(0, tall() + 170 - TALL);
  const fit = (k) => { const s = Math.min(lay.h / (lay.low + Math.max(664, Math.min(tall() + 170, TALL))), lay.free / 560); close.s = Math.abs(s - close.s) < 0.0005 ? s : lerp(close.s, s, k); close.ox = lay.free / 2; riseT = clamp(riseT, 0, maxRise()); rise = Math.abs(riseT - rise) < 0.3 ? riseT : lerp(rise, riseT, k); close.oy = H - lay.sheet - lay.low * close.s + rise * close.s; };
  const layout = () => {
    W = innerWidth; H = innerHeight; side = sideMq.matches; dpr = Math.min(devicePixelRatio || 1, 2); fdpr = Math.min(dpr, 1.5);
    PW = side ? panel.offsetWidth : 0; const sheet = side ? 0 : panel.offsetHeight; document.documentElement.style.setProperty('--sheet-h', sheet + 'px');
    const top = side ? (H < 560 ? 8 : 30) : 104, h = H - top - sheet, free = W - PW, low = side ? (H < 560 ? 92 : 124) : 84; Object.assign(lay, { h, low, free, sheet, s: Math.min(h / (low + 664), free / 560) }); fit(1);
    far.s = Math.max(0.47, lay.s * (side ? 0.7 : 0.74)); far.cx = W / 2; far.by = H * (side ? (H < 560 ? 0.72 : 0.64) : 0.56);
    for (const k in cv) { const d = k === 'fx' ? fdpr : dpr; cv[k].width = Math.round(W * d); cv[k].height = Math.round(H * d); cv[k].style.width = W + 'px'; cv[k].style.height = H + 'px'; }
    stage.style.width = W + 'px'; stage.style.height = H + 'px'; zoom = st.mode === 'roll' ? 1 : 0; aim(0); seedSnow(); dirty = bgDirty = true;
  };
  const floor = () => (side ? H - 40 : H - 160);
  /* 땅의 자리를 화면 기준으로, 화면을 땅의 자리로 */
  /* 지평선 너머에 서 있어도 화면에 보이는 곳인지 */
  const seen = (p, X, Y) => !p.back || (!p.far && Math.hypot(X, Y - G.cy) > G.S);
  const spot = (o) => P.proj(G, o.x - cam.x, o.y - cam.y), gap = (a, b) => Math.hypot(P.wrap(a.x - b.x, G.W), P.wrap(a.y - b.y, G.H));
  const out = (p, x, y) => { const c = Math.cos(p.a), s = Math.sin(p.a); return [p.X + p.m * (c * x - s * y), p.Y + p.m * (s * x + c * y)]; };
  const into = (p, X, Y) => { const c = Math.cos(p.a), s = Math.sin(p.a), x = X - p.X, y = Y - p.Y; return [(c * x + s * y) / p.m, (c * y - s * x) / p.m]; };
  const dig = (X, Y) => { const g = P.unproj(G, X, Y); return g && { x: P.wrap(cam.x + g[0], G.W), y: P.wrap(cam.y + g[1], G.H) }; };
  const stand = (c, p) => { c.translate(p.X, p.Y); c.rotate(p.a); c.scale(p.m, p.m * p.up); };
  /* 눈사람 꼭대기: 높이, 옆으로 치우친 정도, 가장 넓은 반지름 */
  const topOf = (m) => m.top || (m.top = withMan(m, () => { const ps = poses(true), o = ps[ps.length - 1]; return { T: -o.ty, tx: o.tx, R: Math.max(...ps.map((q) => q.rx)) }; }));
  const aim = (dt) => {
    const ease = (r) => (dt ? 1 - Math.exp(-dt * (calm ? 60 : r)) : 1), roll2 = st.mode === 'roll', s0 = view.s, ox = view.ox, oy = view.oy, cx0 = cam.x, cy0 = cam.y; fit(ease(6)); zoom += ((roll2 ? 1 : 0) - zoom) * ease(5); if (Math.abs(zoom - (roll2 ? 1 : 0)) < 0.002) zoom = roll2 ? 1 : 0;
    if (!roll2) { wideT = 0; goal = st.base; } wide += (wideT - wide) * ease(6); if (Math.abs(wide - wideT) < 0.002) wide = wideT;
    const o = roll, busy = roll2 && o && !o.ghost && (o.held || o.fly || o.h > 0 || o.pend || keys.size || Math.hypot(o.vx, o.vy) > 20);
    if (goal) { const dx = P.wrap(goal.x - cam.x, G.W), dy = P.wrap(goal.y - cam.y, G.H), k = ease(roll2 ? 4.5 : 7), done = Math.hypot(dx, dy) < 0.4; cam.x += done ? dx : dx * k; cam.y += done ? dy : dy * k; vel.x = vel.y = 0; if (done && roll2) goal = null; }
    else if (busy && wide < 0.5) { const p = spot(o), k = ease(6) / view.s, s = view.s, lx = Math.min(W * 0.2, G.R * 0.4 * s), up = Math.min(H * 0.1, 70 * s), dn = Math.max(20, Math.min(H * 0.2, G.R * 0.3 * s, floor() - far.by - 10)), X = p.X * s, Y = p.Y * s; cam.x += (X > lx ? X - lx : X < -lx ? X + lx : 0) * k; if (!(o.h > 0) && !o.fly) cam.y += (Y < -up ? Y + up : Y > dn ? Y - dn : 0) * k; vel.x = vel.y = 0; }
    else if (dt && Math.hypot(vel.x, vel.y) > 3 && !(drag && drag.kind === 'spin')) { cam.x += vel.x * dt; cam.y += vel.y * dt; const f = Math.exp(-dt * 2.4); vel.x *= f; vel.y *= f; }
    cam.x = P.wrap(cam.x, G.W); cam.y = P.wrap(cam.y, G.H);
    let T = 0; if (roll2) folk().forEach((m) => { if (Math.abs(P.wrap(m.base.x - cam.x, G.W)) < 640 && Math.abs(P.wrap(m.base.y - cam.y, G.H)) < 420) T = Math.max(T, topOf(m).T); }); const want = T ? Math.min(1, (far.by - 40) / ((T + (o && !o.ghost && o.moved ? o.r * 2 + 120 : 110)) * far.s)) : 1; tz += (want - tz) * ease(4); if (Math.abs(tz - want) < 0.001) tz = want;
    const f0 = far.s * tz, fs = f0 * Math.min(1, (Math.min(W, H) * 0.42) / (G.S + 170) / f0) ** wide, by = lerp(far.by, H * 0.52 - G.cy * fs, wide);
    view.s = lerp(close.s, fs, zoom); view.ox = lerp(close.ox, far.cx, zoom); view.oy = lerp(close.oy, by, zoom);
    const mx = P.wrap(cam.x - cx0, G.W), my = P.wrap(cam.y - cy0, G.H); if (Math.abs(mx) + Math.abs(my) > 0.01) { land0 = null; dirty = bgDirty = true; chips.forEach((c) => { c.x -= mx; c.y -= my; c.f -= my; }); eggs.shift(mx, my); }
    if (Math.abs(s0 - view.s) > 1e-5 || Math.abs(ox - view.ox) > 0.02 || Math.abs(oy - view.oy) > 0.02) { land0 = null; dirty = bgDirty = true; }
  };
  /* 사람이 늘면 행성이 부풀고, 줄면 조금 뒤에 다시 작아진다. 눈사람이 많아도 자리를 비워 둔다 */
  let wantR = P.R0, slack = 0; const sizeFor = () => Math.min(3200, P.R0 * Math.max(1, NET.on ? NET.who.length : 1, folk().length * 0.5) ** 0.42);
  const resize = (R) => { const g = P.shape(R), q = g.k / G.k, mul = (o) => { if (o) { o.x *= q; o.y *= q; } }; G = g; folk().forEach((m) => mul(m.base)); if (!st.men.includes(st.man)) mul(st.man.base); st.yard.forEach((o) => { mul(o); mul(o.to); }); if (roll) { mul(roll); if (roll.fly) ['x0', 'y0', 'dx', 'dy'].forEach((k) => { roll.fly[k] *= q; }); } mul(cam); if (goal && goal.free) mul(goal); land0 = null; dirty = bgDirty = true; };
  const stepSize = (dt) => { const w = sizeFor(); if (w > wantR) { wantR = w; slack = 0; } else if (w < wantR - 1) { slack += dt; if (slack > (NET.on ? 8 : 1)) wantR = w; } else slack = 0; if (G.R !== wantR) resize(Math.abs(G.R - wantR) < 0.6 ? wantR : G.R + (wantR - G.R) * (1 - Math.exp(-dt * (calm ? 60 : 1.3)))); };
  /* 해와 달. 아무리 멀리서 봐도 하늘에 같은 크기로 떠 있다 */
  const orbAt = (s, up) => { const q = Math.max(1, (lay.s * 0.7) / s); return st.scene === 'dusk' ? [-190 * q, -(G.S - G.cy) - 24 * q, 92 * q, q] : [172 * q, -606 * q - up * 0.9, (st.scene === 'night' ? 40 : 46) * q, q]; };
  const paintBg = () => P.paint(cx.bg, W, H, view, st.scene, dpr, G, cam, orbAt(view.s, rise * (1 - zoom)));
  const toWorld = (e) => { const b = cv.fx.getBoundingClientRect(); return [(e.clientX - b.left - view.ox) / view.s, (e.clientY - b.top - view.oy) / view.s]; };
  const visible = () => { const d = st.mode === 'deco', v = d ? close : view, w = d ? W - PW : W; return [-v.ox / v.s, (w - v.ox) / v.s]; };

  /* ---------- 눈사람 자세 ---------- */
  const poses = (still) => {
    let px = 0, py = 7, a = 0;
    return st.balls.map((b, i) => {
      const w = still ? { w: 0, s: 0 } : bodyRt(i); a += b.t * rad + w.w * Math.min(1, 4 / st.balls.length); const q = b.q * (1 - w.s), ry = b.r * q, rx = b.r * (1 + (1 - q) * 0.55), k = i ? 0.8 : 0.93;
      const x = px + Math.sin(a) * ry * k, y = py - Math.cos(a) * ry * k; px = x + Math.sin(a) * ry * 0.87; py = y - Math.cos(a) * ry * 0.87; return { x, y, rx, ry, a, r: b.r, tx: px, ty: py };
    });
  };
  const place = (it, ps) => {
    const p = part(it); if (it.b < 0 || !ps[it.b]) return { x: it.u, y: it.v, a: it.r, k: it.s, sx: 1, sy: 1 };
    const o = ps[it.b], lx = it.u * o.rx, ly = it.v * o.ry, c = Math.cos(o.a), s = Math.sin(o.a);
    return { x: o.x + c * lx - s * ly, y: o.y + s * lx + c * ly, a: o.a + it.r, k: (it.s * o.r) / 100, sx: p.fit ? o.rx / o.r : 1, sy: p.fit ? o.ry / o.r : 1 };
  };
  const detach = (it) => { const w = place(it, poses(true)); it.b = -1; it.u = w.x; it.v = w.y; it.r = w.a; it.s = w.k; };
  const attach = (it) => {
    const ps = poses(true); let best = -1, d = 2.35;
    ps.forEach((o, i) => { const n = Math.hypot((it.u - o.x) / o.rx, (it.v - o.y) / o.ry); if (n < d) { d = n; best = i; } });
    const ground = part(it).at.ball === 'ground'; if (best < 0 || (ground && d > 1.15) || (it.v > -8 && d > 1.05)) return;
    const o = ps[best], dx = it.u - o.x, dy = it.v - o.y, c = Math.cos(-o.a), s = Math.sin(-o.a);
    it.b = best; it.u = (c * dx - s * dy) / o.rx; it.v = (s * dx + c * dy) / o.ry; it.r -= o.a; it.s = (it.s * 100) / o.r;
    if (part(it).fit && Math.abs(it.u) < 0.3 && Math.abs(it.v) < 0.3 && Math.abs(it.r) < 0.25) { it.u = it.v = it.r = 0; it.s = 1; }
  };
  const local = (it, x, y, ps) => { const w = place(it, ps), dx = x - w.x, dy = y - w.y, c = Math.cos(-w.a), s = Math.sin(-w.a); return [((c * dx - s * dy) / (w.k * w.sx)) * it.f, (s * dx + c * dy) / (w.k * w.sy), w.k]; };

  /* ---------- 그리기 ---------- */
  const drawItem = (c, it, ps, live) => {
    const p = part(it), w = place(it, ps), r = live ? itemRt(it) : null; if (r && r.wait > 0) return;
    if (it.b < 0 && p.at.ball === 'ground' && it.p !== 'star' && w.y > -60) { const m = SM.meta(it.p), h = r ? clamp(-r.dy / 300, 0, 0.8) : 0; grit(c, T[st.scene].shadow, w.x + (m.x + m.w / 2) * w.k * it.f + 8, w.y + 1, m.w * w.k * 0.56 * (1 - h * 0.4), 8 * w.k * (1 - h * 0.4)); }
    c.save(); c.translate(w.x, w.y + (r ? r.dy : 0)); c.rotate(w.a + (r ? r.a : 0)); const k = w.k * (r ? Math.max(0.01, r.k) : 1); c.scale(k * it.f * w.sx, k * w.sy); if (p.text && it.f < 0) c.scale(-1, 1);
    p.draw(c, color(it), { name: st.name }); c.restore();
  };
  /* 입자로 찍은 바닥 그림자 */
  const grit = (c, col, x, y, rx, ry) => [1, 0.93, 0.86, 0.78, 0.7, 0.61, 0.52, 0.42].forEach((k, i) => oval(c, speck(col, 4 + i), x, y, rx * k, ry * k));
  const drawBalls = (c, ps) => {
    if (!ps.length) return; const t = T[st.scene], b = ps[0]; grit(c, t.shadow, b.x + b.rx * 0.82, 7, b.rx * 0.62, 13);
    ps.forEach((o, i) => {
      SM.drawBall(c, st.balls[i].seed, st.scene, o.x, o.y, o.rx, o.ry, o.a); const n = ps[i + 1]; if (!n) return;
      c.save(); c.beginPath(); c.ellipse(o.x, o.y, o.rx * 0.985, o.ry * 0.985, o.a, 0, TAU); c.clip(); grit(c, dk(t.shade, 0.06), o.tx + n.rx * 0.1, o.ty + 2, n.rx * 0.92, n.ry * 0.36); c.restore();
    });
    /* 발치에 쌓인 눈 */
    const w = b.rx, m = new Path2D(), X = (k) => b.x + w * k, Y = (v) => 10 + v * Math.min(1, w / 125) ** 1.5; m.moveTo(X(-0.72), 11); m.bezierCurveTo(X(-0.7), Y(-15), X(-0.5), Y(-23), X(-0.3), Y(-13)); m.bezierCurveTo(X(-0.12), Y(-8), X(0.12), Y(-8), X(0.3), Y(-12)); m.bezierCurveTo(X(0.46), Y(-20), X(0.68), Y(-16), X(0.74), 11); m.bezierCurveTo(X(0.4), 17, X(-0.4), 17, X(-0.72), 11);
    c.save(); c.beginPath(); c.ellipse(b.x, b.y, b.rx, b.ry, 0, 0, TAU); c.clip(); c.lineCap = 'round'; [22, 13, 6].forEach((k, n) => { c.strokeStyle = speck(t.shade, n); c.lineWidth = k; c.stroke(m); }); c.restore(); c.fillStyle = t.ground; c.fill(m);
  };
  /* o 의 자리로 옮긴 뒤에 부른다. 발밑이 (0,0) */
  const drawLoose = (c, o) => {
    const h0 = o.h || 0, q = o.sq || 0, r = o.r, t = T[st.scene], h = clamp(h0 / 420, 0, 0.7), air = o.fly || o.snap;
    if (!air) grit(c, t.shadow, r * 0.3, 1, r * (1.1 - h * 0.4), r * 0.24 * (1 - h * 0.4));
    SM.drawBall(c, o.seed, st.scene, 0, -h0 - r * 0.92, r * (1 + q * 0.5), r * (1 - q), 0, o.spin || 0);
    if (!air && h0 < 2) { c.fillStyle = t.ground; c.beginPath(); c.ellipse(0, r * 0.055, r * 0.62, r * 0.075, 0, 0, TAU); c.fill(); }
  };
  const drawMan = (c, live) => { const ps = poses(!live); st.items.forEach((it) => { if (it.p === BODY) drawBalls(c, ps); else drawItem(c, it, ps, live); }); return ps; };
  /* 만지지 않는 눈사람은 한 번만 그려 두고 그림으로 쓴다 */
  const statue = (c, m) => {
    if (m.items.some((i) => i.live)) { withMan(m, () => drawMan(c, false)); return; }
    if (!m.img || m.img.sc !== st.scene) { const b = withMan(m, bounds), w = b.x * 2 + 60, h = b.bot - b.top + 50, k = Math.min(1.3, 2600 / h, 2600 / w), v = document.createElement('canvas'); v.width = w * k; v.height = h * k; const q = v.getContext('2d'); q.setTransform(k, 0, 0, k, (w / 2) * k, (25 - b.top) * k); withMan(m, () => drawMan(q, false)); m.img = { v, w, h, y: b.top - 25, sc: st.scene }; }
    c.drawImage(m.img.v, -m.img.w / 2, m.img.y, m.img.w, m.img.h);
  };
  /* 보이는 풍경. 눈사람이 선 자리의 나무는 비켜 준다 */
  const scenery = () => { if (!land0) { const v = visible(), men = folk().map((m) => m.base); land0 = P.standing(G, cam, Math.max(-v[0], v[1]) + 200).filter((p) => !men.some((b) => Math.abs(P.wrap(b.x - cam.x - p.dx, G.W)) < 150 && Math.abs(P.wrap(b.y - cam.y - p.dy, G.H)) < 90) && !(st.mode === 'deco' && !p.back && p.Y > -30 && Math.abs(p.X) < 460)); } return land0; };
  const drawActor = (c) => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W * dpr, H * dpr); c.setTransform(dpr * view.s, 0, 0, dpr * view.s, view.ox * dpr, view.oy * dpr); drawTrail(c);
    const all = scenery().map((p) => [p, p.Y, () => P.drawStand(c, p, st.scene)]), put = (o, key, fn) => { const p = spot(o); if (p.far) return; all.push([p, key === undefined ? p.Y : key, () => { c.save(); stand(c, p); fn(); c.restore(); }]); };
    folk().forEach((m) => put(m.base, m === st.man && st.mode === 'deco' ? 1e8 : undefined, () => { if (m === st.man) drawMan(c, true); else statue(c, m); }));
    st.yard.forEach((o) => put(o, o.snap ? 9e7 : undefined, () => drawLoose(c, o))); if (st.mode === 'roll' && roll && !roll.ghost) put(roll, roll.fly || roll.snap ? 1e9 : undefined, () => drawLoose(c, roll));
    /* 지평선 너머 것은 둥근 땅에 가려진 만큼만 보인다 */
    const hid = all.filter((q) => q[0].back).sort((a, b) => a[0].z - b[0].z); if (hid.length) { c.save(); c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); c.arc(0, G.cy, G.S - 1, 0, TAU, true); c.clip(); hid.forEach((q) => q[2]()); c.restore(); }
    all.filter((q) => !q[0].back).sort((a, b) => a[1] - b[1]).forEach((q) => q[2]());
  };
  const glowSprites = {};
  const glowOf = (col) => { if (!glowSprites[col]) { const g = document.createElement('canvas'); g.width = g.height = 180; const c = g.getContext('2d'), R = rng(5); c.fillStyle = col; for (let i = 0; i < 5200; i++) { const a = R() * TAU, q = R() ** 1.25 * 88, k = 1 + R() * 1.4; c.globalAlpha = 0.75 * (1 - q / 90); c.fillRect(90 + Math.cos(a) * q, 90 + Math.sin(a) * q, k, k); } glowSprites[col] = g; } return glowSprites[col]; };
  const drawGlows = (c, ps, t, live) => {
    const power = st.scene === 'night' ? 0.8 : st.scene === 'dusk' ? 0.66 : 0.4, bi = st.items.findIndex((i) => i.p === BODY); c.save();
    st.items.forEach((it, n) => { if (it.p === BODY) return; const p = part(it); if (!p.glow) return; const w = place(it, ps), r = live ? itemRt(it) : { k: 1, a: 0, dy: 0, wait: 0 }; if (r.wait > 0) return; const co = Math.cos(w.a + r.a), si = Math.sin(w.a + r.a);
      p.glow.forEach((g, i) => { const gx = g[0] * w.k * it.f * r.k, gy = g[1] * w.k * r.k, x = w.x + co * gx - si * gy, y = w.y + r.dy + si * gx + co * gy, q = g[2] * w.k; if (n < bi && ps.some((o) => Math.hypot((x - o.x) / o.rx, (y - o.y) / o.ry) < 1)) return; c.globalAlpha = power * (p.blink && !calm ? 0.5 + 0.5 * Math.sin(t * 2.1 + i * 2.4) ** 2 : 0.86 + 0.08 * Math.sin(t * 5 + n)); c.drawImage(glowOf(g[3]), x - q, y - q, q * 2, q * 2); }); });
    c.restore();
  };

  /* ---------- 굴리기 ---------- */
  const GROW = 0.0115; // 눈덩이가 자라는 빠르기. 작을수록 천천히 커진다
  let roll = null, dash = 0;
  const limit = () => MAXR[0], cap = (r) => Math.max(MINR, Math.min(MAXR[0], Math.round(r * 0.98))); // 얹는 눈덩이는 바로 아래보다 조금 작아야 한다
  const orb = (o) => Object.assign({ id: rid(), by: null, to: null, x: 0, y: 0, r: 24, seed: 1 + ((Math.random() * 9) | 0), spin: 0, vx: 0, vy: 0, px: 0, py: 0, held: false, h: 0, vh: 0, sq: 0, sqv: 0, fly: null, snap: null, d: 0, moved: false, pend: false, ghost: false }, o);
  /* ghost: 아직 굴리기 시작하지 않아 보이지 않는 눈덩이 */
  const newRoll = (ghost) => { roll = orb({ ghost: !!ghost, x: cam.x - 150, y: cam.y + 90 }); hint(); };
  const wake = () => { if (st.mode === 'roll' && st.yard.length && !NET.on && !st.man.balls.length) { roll = orb(Object.assign(st.yard.pop(), { moved: true })); goal = { x: roll.x, y: roll.y, free: 1 }; hint(); } else newRoll(folk().length > 0); };
  const park = () => { if (!roll.ghost && roll.moved) st.yard.push({ id: roll.id, x: roll.x, y: roll.y, r: roll.r, seed: roll.seed, spin: roll.spin, mine: true }); };
  const take = (o) => { if (o === roll) return; park(); st.yard.splice(st.yard.indexOf(o), 1); roll = orb(Object.assign({}, o, { moved: true, to: null, by: null, h: 0 })); };
  const loose = () => st.yard.filter((o) => !o.by).concat(roll.ghost ? [] : [roll]);
  /* 누른 자리에서 새 눈덩이를 시작한다. 너무 많으면 가장 가까운 것이 굴러온다 */
  const begin = (g) => {
    const all = loose().filter((o) => o !== roll || o.moved); if (all.length >= MAXY) { take(all.sort((a, b) => gap(a, g) - gap(b, g))[0]); return true; }
    park(); roll = orb({ x: g.x, y: g.y + 14, sqv: 2.4 }); snd.puff(); return true;
  };
  /* 얹을 수 있는 곳: 가까이 있는 모든 눈사람의 꼭대기와 놓아둔 눈덩이 위 */
  const spots = () => {
    const l = []; if (!roll) return l; folk().forEach((m) => { if (m.balls.length >= MAXN || !mine(m) || gap(m.base, roll) > 1500) return; const t = topOf(m); l.push({ m, key: m.id, x: m.base.x, y: m.base.y, T: t.T, tx: t.tx, R: t.R, r: cap(m.balls[m.balls.length - 1].r) }); });
    st.yard.forEach((o) => { if (o.r >= READY && !o.by && gap(o, roll) < 1500) l.push({ on: o, key: o.id, x: o.x, y: o.y, T: o.r * 1.78, tx: 0, R: o.r, r: cap(o.r) }); }); return l;
  };
  const nearest = () => spots().sort((a, b) => gap(a, roll) - gap(b, roll))[0];
  const seat = (t, r) => t.T - r * 0.176; // 얹었을 때 눈덩이 바닥의 높이
  /* 끌고 있는 손이 다른 눈덩이 위에 오면 그 위로 올라선다 */
  const over = (X, Y) => { if (roll.r < READY) return null; const was = roll.snap; return spots().map((t) => { const p = spot(t); return { t, p, q: into(p, X, Y) }; }).filter(({ t, p, q }) => { const k = was && was.key === t.key; return seen(p, X, Y) && Math.abs(q[0] - t.tx * 0.5) < t.R * (k ? 1.2 : 0.9) + 8 && q[1] < -t.R * (k ? 0.2 : 0.4) && (k || -q[1] < t.T + roll.r * 1.7 + 110); }).sort((a, b) => (was && was.key === b.t.key) - (was && was.key === a.t.key) || b.p.Y - a.p.Y).map((a) => a.t)[0] || null; };
  const KAN = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], kan = (n) => `${KAN[n] || n}${KAN[n] ? ' ' : ''}칸`.replace('  ', ' ');
  const hint = () => {
    const o = roll, ready = !!o && !o.ghost && o.r >= READY, cm = o ? `지름 ${Math.round(o.r * 2 * CM)}cm. ` : '', goal2 = o ? spots().length : 0, n = st.balls.length; let s;
    if (wideT > 0.5) s = '행성을 끌어서 돌려 보세요. 가고 싶은 곳을 누르면 그리로 가요.';
    else if (!o || (!o.ghost && !o.moved && !goal2) || (o.ghost && !n)) s = '눈밭 아무 데나 누른 채로 데굴데굴 굴려 보세요. 하늘을 끌면 행성이 돌아요.';
    else if (o.ghost) s = `${kan(n)} 눈사람이에요. 옆의 꾸미기를 열거나 눈덩이를 더 굴려 보세요.`;
    else if (!ready) s = cm + '조금 더 굴리면 쌓을 수 있어요.';
    else if (o.snap) s = '지금 손을 놓으면 위에 쌓여요.';
    else if (goal2) s = cm + '다른 눈덩이 위로 끌어다 놓으면 쌓여요.';
    else s = cm + '이제 다른 곳을 눌러 하나 더 굴려 보세요.';
    if ($('#hint').textContent !== s) $('#hint').textContent = s; const b = $('#stack'), w = goal2 || !ready ? '쌓기' : '새 눈덩이'; if (b.textContent !== w) b.textContent = w; b.disabled = !ready || !!o.fly; $('#skip').hidden = n > 1; b.hidden = !!o && o.ghost; b.parentNode.hidden = b.hidden && $('#skip').hidden;
  };
  const throwUp = (t) => {
    if (roll.fly || roll.ghost || roll.r < READY) return; const o = roll, dx = P.wrap(t.x - o.x, G.W), dy = P.wrap(t.y - o.y, G.H), h1 = seat(t, Math.min(o.r, t.r)), D = Math.hypot(dx, dy, h1 - o.h), hop = o.snap && D < 60;
    o.held = false; o.snap = null; o.vx = o.vy = 0; o.fly = { x0: o.x, y0: o.y, h0: o.h, dx, dy, h1, r0: o.r, r1: Math.min(o.r, t.r), to: t, t: 0, d: calm || hop ? 0.12 : 0.45 + Math.min(D, 1600) / 2200, up: hop ? 6 : 90 + Math.min(Math.abs(dx), 900) * 0.3 }; if (!hop) snd.lift(); hint();
  };
  const stackBtn = () => { if (roll.fly || roll.ghost || roll.r < READY) return; const t = nearest(); if (t) { throwUp(t); return; } begin({ x: roll.x + (roll.x > cam.x ? -1 : 1) * (roll.r + 110), y: roll.y }); commit(); };
  /* 얹으려던 눈덩이가 그 사이 사라졌으면 그냥 떨어진다 */
  const miss = () => { const o = roll; if (!o.fly) return; o.h = Math.max(1, o.h); o.fly = null; o.pend = true; };
  const landed = () => {
    const t = roll.fly.to, on = t.on; if (on ? !st.yard.includes(on) || on.by : !folk().includes(t.m) || t.m.balls.length >= MAXN || !mine(t.m)) { miss(); return; }
    if (on) { st.yard.splice(st.yard.indexOf(on), 1); shelve(); const b = newBall(Math.round(on.r)); b.seed = on.seed; const m = blank(on.x, on.y); m.balls = [b]; m.w = NET.on ? NET.own : ''; m.d = today(); focus(m); } else focus(t.m);
    const n = st.balls.length, b = newBall(Math.round(Math.min(roll.r, cap(st.balls[n - 1].r)))); b.seed = roll.seed; st.balls.push(b); if (n > 1) shiftUp(n); const ps = poses(true), i = n; rtB.length = i; const R = bodyRt(i); R.sv = 3.2; for (let k = Math.max(0, i - 6); k < i; k++) { bodyRt(k).sv += 1.6; bodyRt(k).wv += ((Math.random() - 0.5) * 1.8) / Math.min(n, 6); }
    const at = out(spot(st.base), ps[i - 1].tx, ps[i - 1].ty); burst(at[0], at[1], 26, b.r); snd.thump(b.r); if (navigator.vibrate) { try { navigator.vibrate(18); } catch (e) { /* 진동 없음 */ } }
    newRoll(true); commit(); if (st.balls.length > 3) setTimeout(() => { if (st.mode === 'roll' && st.balls.length > 3 && roll.ghost && !drag) openBox(); }, calm ? 100 : 750);
  };
  /* 맨 위에 하나가 더 생기면 얼굴과 모자는 새 머리로, 팔과 옷은 그 바로 아래로 옮긴다. n: 새 머리의 번호 */
  const shiftUp = (n) => st.items.forEach((i) => { if (i.p === BODY) return; if (i.b === n - 1) i.b = n; else if (i.b === n - 2 && part(i).at.ball === 'body') i.b = n - 1; else return; itemRt(i).kv += 3; });
  /* 꾸미기 상자: 눈밭에서는 옆에 접혀 있다 */
  const openBox = () => {
    if (roll.fly || roll.held) return; if (st.balls.length < 2) { const m = folk().filter((x) => mine(x) && gap(x.base, cam) < 700).sort((a, b) => gap(a.base, cam) - gap(b.base, cam))[0]; if (!m) { skip(); return; } focus(m); }
    park(); st.mode = 'deco'; rise = riseT = maxRise(); newRoll(true); tab(tabName); snd.tick(); settle();
  };
  const foldBox = () => { st.mode = 'roll'; sel = null; goal = null; newRoll(true); snd.tick(); settle(); };
  /* 맨 위 눈덩이를 도로 집어 든다 */
  const lift = () => {
    const ps = poses(true), o = ps[ps.length - 1], b = st.balls.pop(), B = st.base; park();
    if (st.balls.length === 1) { const a = st.balls.pop(); st.yard.push({ id: rid(), x: B.x, y: B.y, r: a.r, seed: a.seed, mine: true }); folk(); st.man = blank(B.x, B.y); }
    st.man.top = null; rtB.length = st.balls.length; roll = orb({ x: B.x, y: B.y, h: Math.max(1, -o.y - b.r * 0.92), r: b.r, seed: b.seed, moved: true }); snd.lift();
  };
  const toDeco = () => { st.mode = 'deco'; rise = riseT = maxRise(); newRoll(true); tab(tabName); };
  /* 가까이 있는 눈덩이로, 모자라면 새로 만들어 바로 세운다 */
  const skip = () => {
    if (roll.fly) return; if (!st.balls.length) { const a = loose().filter((o) => o.r >= READY && gap(o, cam) < 700).sort((p, q) => q.r - p.r).slice(0, 5), at = a[0] || free({ x: cam.x, y: cam.y + 30 }), m = blank(at.x, at.y); m.w = NET.on ? NET.own : ''; m.d = today();
      m.balls = a.map((o, i) => { const b = newBall(Math.round(Math.min(o.r, MAXR[i]))); b.seed = o.seed; return b; }); if (a.includes(roll)) newRoll(true); st.yard = st.yard.filter((o) => !a.includes(o)); focus(m); }
    while (st.balls.length < 3) { const n = st.balls.length; st.balls.push(newBall(n ? Math.round(Math.min(BASE[n], st.balls[n - 1].r * 0.78)) : BASE[0])); } park(); finish();
  };
  const finish = () => { if (st.balls.length < 2) return; st.balls.forEach((b, i) => { bodyRt(i).sv = 2.4 - i * 0.4; }); toDeco(); const p = spot(st.base); poses(true).forEach((o) => { const q = out(p, o.x, o.y + o.ry * 0.6); burst(q[0], q[1], 12, o.r); }); snd.thump(110); commit(); };
  /* 다른 눈사람과 겹치지 않는 가까운 빈자리 */
  const free = (g, want) => { const men = folk().filter((m) => m !== st.man || st.balls.length).map((m) => m.base), room = (o) => men.reduce((d, b) => Math.min(d, Math.hypot(P.wrap(o.x - b.x, G.W), P.wrap(o.y - b.y, G.H) * 0.6)), 1e9), W2 = want || 340; if (room(g) >= W2) return g; let best = g, bd = -1; for (let d = W2; d < W2 * 6; d += W2 * 0.5) for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + d, o = { x: P.wrap(g.x + Math.cos(a) * d, G.W), y: P.wrap(g.y + Math.sin(a) * d, G.H) }, r = room(o); if (r >= W2) return o; if (r > bd) { bd = r; best = o; } } return best; };
  const stepRoll = (dt) => {
    const o = roll; if (o.ghost && !keys.size) return; if (o.ghost) { begin({ x: cam.x - 150, y: cam.y + 60 }); return; } o.sqv += (-o.sq * 260 - o.sqv * 13) * dt; o.sq = clamp(o.sq + o.sqv * dt, -0.2, 0.26); if (Math.abs(o.sq) + Math.abs(o.sqv) > 0.002) dirty = true;
    if (o.fly) { const f = o.fly; f.t = Math.min(1, f.t + dt / f.d); const e = f.t; o.x = P.wrap(f.x0 + f.dx * e, G.W); o.y = P.wrap(f.y0 + f.dy * e, G.H); o.h = lerp(f.h0, f.h1, e) + Math.sin(e * Math.PI) * f.up; o.r = lerp(f.r0, f.r1, e); o.spin += dt * 5; dirty = true; if (f.t >= 1) landed(); return; }
    if (keys.size && !o.held) { o.pend = true; goal = null; const k = 900; if (keys.has('ArrowLeft')) o.vx -= k * dt; if (keys.has('ArrowRight')) o.vx += k * dt; if (keys.has('ArrowUp')) o.vy -= k * dt; if (keys.has('ArrowDown')) o.vy += k * dt; }
    if (o.held) {
      let X = (o.px - view.ox) / view.s; const Y = (o.py - view.oy) / view.s, at = over(X, Y); if (at && !o.snap) { snd.lift(); o.h = Math.max(o.h, 1); } if (!at && o.snap) o.vh = 0; const turned = !at !== !o.snap; o.snap = at; if (turned) hint();
      const slide = (g, h, w) => { o.x = P.wrap(o.x + P.wrap(g.x - o.x, G.W) * w, G.W); o.y = P.wrap(o.y + P.wrap(g.y - o.y, G.H) * w, G.H); o.h += (h - o.h) * w; o.vx = o.vy = o.vh = 0; dirty = true; };
      if (at) { slide(at, Math.max(0.5, seat(at, Math.min(o.r, at.r))), 1 - Math.exp(-dt * 15)); return; }
      const g = dig(X, Y + o.r * 0.9);
      if (!g) { X = clamp(X, -G.S * 0.93, G.S * 0.93); const top = G.cy - Math.sqrt(G.S * G.S - X * X) + 16, e = dig(X, top); if (!e) return; if (!o.h) { o.h = 1; snd.lift(); } slide(e, Math.max(1, top - (Y + o.r * 0.9)), 1 - Math.exp(-dt * 16)); return; }
      if (o.h > 0) { const w = 1 - Math.exp(-dt * 14); o.x = P.wrap(o.x + P.wrap(g.x - o.x, G.W) * w, G.W); o.y = P.wrap(o.y + P.wrap(g.y - o.y, G.H) * w, G.H); fall(dt); return; }
      const k = 120 / (1 + o.r / 90), c = 2 * Math.sqrt(k) * 0.86; o.vx += (P.wrap(g.x - o.x, G.W) * k - o.vx * c) * dt; o.vy += (P.wrap(g.y - o.y, G.H) * k - o.vy * c) * dt;
    } else { if (o.h > 0) { fall(dt); return; } const f = Math.exp(-dt * (keys.size ? 2.6 : 9)); o.vx *= f; o.vy *= f; if (o.pend && !keys.size && Math.hypot(o.vx, o.vy) < 12) { o.pend = false; o.vx = o.vy = 0; if (o.moved) commit(); } }
    const sp = Math.hypot(o.vx, o.vy), top = (950 * far.s) / Math.min(view.s, far.s); if (sp > top) { o.vx *= top / sp; o.vy *= top / sp; } const dx = o.vx * dt, dy = o.vy * dt, d = Math.hypot(dx, dy); if (d < 0.02) return; const x0 = o.x, y0 = o.y; o.x = P.wrap(o.x + dx, G.W); o.y = P.wrap(o.y + dy, G.H);
    stamp(x0, y0, o.x, o.y, o.r); o.spin += (dx + dy * 0.4) / o.r; const L = limit(); if (o.r < L) o.r = Math.min(L, o.r + d * GROW * (far.s / lay.s) * (1 - (o.r / (L + 14)) ** 2)); o.d += d; o.moved = true; dirty = true;
    if (o.d > 30) { o.d = 0; snd.crunch(o.r); const a = Math.atan2(dy, dx), p = spot(o); for (let i = 0; i < 2; i++) chip(p.X - Math.cos(a) * o.r * 0.7, p.Y - 2, -Math.cos(a) * 60 + (Math.random() - 0.5) * 90, -60 - Math.random() * 90, 1.6 + Math.random() * 2.6); } hint();
  };
  const fall = (dt) => { const o = roll; o.vh += 1900 * dt; o.h -= o.vh * dt; dirty = true; if (o.h <= 0) { o.h = 0; if (o.vh > 260) { o.sqv = Math.min(4, o.vh / 260); const p = spot(o); burst(p.X, p.Y, 10, o.r); snd.thump(o.r); } o.vh = 0; } };
  /* 눈 위에 남는 자국: 지나간 길을 점으로 적어 두고 둥근 땅에 맞춰 그린다 */
  let trail = []; const wipe = () => { trail = []; dirty = true; };
  const stamp = (x0, y0, x1, y1, r) => {
    const w = Math.max(7, r * 0.66), a = { x: x0 / G.k, y: y0 / G.k }, b = { x: x1 / G.k, y: y1 / G.k }; let t = trail.find((q) => { const e = q.p[q.p.length - 1]; return Math.abs(e.x - a.x) + Math.abs(e.y - a.y) < 0.6 && Math.abs(q.w - w) < 5 && q.p.length < 60; });
    if (!t) { t = { w, p: [a] }; trail.push(t); if (trail.length > 170) trail.shift(); } const p = t.p, e = p[p.length - 2]; if (e && Math.hypot(p[p.length - 1].x - e.x, p[p.length - 1].y - e.y) * G.k < 13) p[p.length - 1] = b; else p.push(b);
  };
  const drawTrail = (c) => {
    if (!trail.length) return; const t = T[st.scene], runs = []; trail.forEach((q) => { let l = [], m = 0; const end = () => { if (l.length > 1) runs.push({ l, w: (q.w * m) / l.length }); l = []; m = 0; }; q.p.forEach((o) => { const p = P.proj(G, o.x * G.k - cam.x, o.y * G.k - cam.y); if (p.z < 0.27 || p.far) { end(); return; } l.push(p); m += p.m * (0.55 + 0.45 * Math.min(1, p.f)); }); end(); });
    c.lineCap = c.lineJoin = 'round'; [[1, t.groove, 0], [0.8, speck(t.dip, 1), -0.08], [0.5, speck(t.dip, 3), -0.18]].forEach(([k, col, dy]) => { c.strokeStyle = col; runs.forEach((r) => { c.lineWidth = r.w * k; c.beginPath(); r.l.forEach((p, i) => (i ? c.lineTo(p.X, p.Y + r.w * dy) : c.moveTo(p.X, p.Y + r.w * dy))); c.stroke(); }); });
  };

  /* ---------- 움직임 ---------- */
  const spring = (o, k, v, to, ks, cs, dt) => { o[v] += ((to - o[k]) * ks - o[v] * cs) * dt; o[k] += o[v] * dt; const on = Math.abs(o[k] - to) + Math.abs(o[v]) * 0.05 > 0.0008; if (!on) { o[k] = to; o[v] = 0; } return on; };
  const stepBody = (dt) => {
    st.balls.forEach((b, i) => { const r = bodyRt(i); if (spring(r, 'w', 'wv', 0, 190, 7.5, dt)) dirty = true; if (spring(r, 's', 'sv', 0, 340, 12, dt)) dirty = true; r.w = clamp(r.w, -0.3, 0.3); r.s = clamp(r.s, -0.16, 0.2); });
    st.items.forEach((it) => { if (it.p === BODY) return; const r = itemRt(it); if (r.wait > 0) { r.wait -= dt; dirty = true; if (r.wait <= 0) { r.wait = 0; r.k = 0.3; r.kv = 6; snd.ding(r.n); } return; }
      if (spring(r, 'k', 'kv', 1, 420, 19, dt)) dirty = true; if (spring(r, 'a', 'av', 0, 130, 8, dt)) dirty = true; r.a = clamp(r.a, -0.7, 0.7);
      if (r.dy < 0 || r.vy) { r.vy += 2200 * dt; r.dy += r.vy * dt; dirty = true; if (r.dy >= 0) { r.dy = 0; const hit = r.vy; r.vy = hit > 330 ? -hit * 0.28 : 0; if (hit > 330) { r.kv -= 2.4; if (it.b >= 0) bodyRt(it.b).sv += 0.9; const w = place(it, poses(true)); burst(w.x, w.y, 7, 30); snd.stick(); } } } });
  };
  const nudge = (b, f) => { if (b < 0) return; bodyRt(b).sv += f; bodyRt(b).wv += (Math.random() < 0.5 ? -1 : 1) * f * 0.35; };

  /* ---------- 눈가루와 하늘 ---------- */
  let chips = [], flakes = []; const FL = document.createElement('canvas'); FL.width = FL.height = 40; { const c = FL.getContext('2d'); c.fillStyle = '#efeeea'; SM.lump(c, 4, 20, 20, 17, 11.5, 2.4); c.fill(); }
  const chip = (x, y, vx, vy, r) => { if (chips.length < 260) chips.push({ x, y, vx, vy, r, l: 1, f: y + 10 + Math.random() * 34 }); };
  const burst = (x, y, n, r) => { for (let i = 0; i < n; i++) { const a = -Math.PI * Math.random(), v = 60 + Math.random() * 200; chip(x + Math.cos(a) * r * 0.7 * Math.random(), y - Math.random() * 6, Math.cos(a) * v, Math.sin(a) * v * 0.9, 1.5 + Math.random() ** 2 * 5); } };
  const seedSnow = () => { const n = Math.round([0, 95, 380][st.snow] * clamp((W * H) / 1296000, 0.42, 1.5)); while (flakes.length < n) flakes.push({ x: Math.random() * W, y: Math.random() * H, z: 0.3 + Math.random() ** 1.6 * 0.7, p: Math.random() * TAU, vx: 0, vy: 0 }); flakes.length = n; };
  const wind = { x: -999, y: -999, vx: 0, vy: 0 };
  const stepSky = (dt, t) => {
    const heavy = st.snow === 2, gust = Math.sin(t * 0.23) * 16 + (heavy ? 26 : 5);
    flakes.forEach((f) => { const dx = f.x - wind.x, dy = f.y - wind.y, d = dx * dx + dy * dy; if (d < 11000) { const k = (1 - d / 11000) * 5 * dt; f.vx += wind.vx * k; f.vy += wind.vy * k; } f.vx *= 1 - 1.6 * dt; f.vy *= 1 - 1.6 * dt; f.x += (gust * f.z + Math.sin(t * 0.9 + f.p) * 13 * f.z + f.vx) * dt; f.y += ((heavy ? 88 : 38) * (0.35 + f.z) + f.vy) * dt; if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; } if (f.x > W + 8) f.x = -8; else if (f.x < -8) f.x = W + 8; }); wind.vx *= 0.9; wind.vy *= 0.9;
    chips = chips.filter((c) => { c.vy += 620 * dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.y > c.f && c.vy > 0) { c.y = c.f; c.vx *= 0.8; c.vy = 0; c.l -= dt * 2.4; } c.l -= dt * 0.35; return c.l > 0; });
  };
  /* 밤하늘 산타 썰매. 누르면 선물이 떨어진다 */
  const fly = { t: -9, on: false, x: 0, y: 0 };
  const sleigh = (c, x, y) => {
    const col = '#aeaca6', L = (w, d) => SM.kit.line(c, col, w, d), F = (d) => SM.kit.fill(c, col, d); c.save(); c.translate(x, y); c.rotate(-0.07 + eggs.shake.a); c.scale(0.92, 0.92);
    [0, 34, 68].forEach((dx, i) => { c.save(); c.translate(dx, Math.sin(fly.t * 9 + i) * 1.6); F('M-9 -5C-4 -8 6 -8 10 -7L15 -15L21 -14L20 -10L14 -8L11 0C5 3 -4 3 -9 0Z'); L(2, 'M-7 0L-13 8M-4 1L-8 9M7 0L14 6M9 -1L17 3'); L(1.3, 'M16 -15L13 -22M14 -19L10 -21M18 -15L19 -22M18.6 -19L22 -22'); c.restore(); }); L(1.1, 'M-34 -4L74 -6'); F('M-74 -12C-70 -2 -66 2 -58 2L-38 2C-32 2 -31 -4 -34 -9L-46 -8L-52 -16C-60 -14 -68 -16 -74 -12Z'); L(2, 'M-72 7L-36 7C-30 7 -28 3 -29 0'); if (!eggs.out) { oval(c, col, -48, -16, 7, 8); oval(c, col, -46, -27, 4.6); F('M-51 -29L-41 -31L-52 -38Z'); } oval(c, col, -64, -18, 9, 9);
    for (let i = 0; i < 16; i++) { const a = (i * 0.37 + fly.t * 0.9) % 1; c.globalAlpha = (1 - a) * 0.8; const q = 3 + (i % 3) * 1.6; c.drawImage(glowOf('#d8a653'), -78 - a * 120 - q, 2 + Math.sin(i * 7 + a * 4) * 9 + a * 16 - q, q * 2, q * 2); } c.globalAlpha = 1; c.drawImage(glowOf('#d97757'), 80, -22, 18, 18); c.restore();
  };
  const stepSleigh = (dt) => { if (st.scene !== 'night') { fly.on = false; fly.t = Math.min(fly.t, -5); return; } fly.t += dt; fly.on = fly.t > 0 && fly.t < 17; if (fly.t > 17) fly.t = -34; if (fly.on) { const v = visible(), a = fly.t / 17; fly.x = lerp(v[0] - 130, v[1] + 190, a); fly.y = -600 - rise * (1 - zoom) + Math.sin(a * 5) * 16 - a * 30; } };
  const catchGift = () => { const v = visible(), it = { p: 'gift', b: -1, u: clamp(fly.x, v[0] + 60, v[1] - 60), v: 30 + Math.random() * 30, s: 0.8, r: (Math.random() - 0.5) * 0.16, f: 1, c: (Math.random() * 4) | 0 }; st.items.push(it); const r = itemRt(it); r.dy = fly.y - it.v; r.vy = -120; fly.t = Math.max(fly.t, 0.1); snd.sleigh(); toast('산타가 선물을 떨어뜨렸어요'); commit(); };

  /* 숨은 장난들(egg.js)에 빌려주는 것 */
  const eggs = SM.eggs({
    view, fly, st, visible, burst, nudge, toast: (m) => toast(m), gift: () => catchGift(), orb: () => orbAt(view.s, rise * (1 - zoom)), stand: () => scenery(), out, into, rise: () => rise * (1 - zoom), half: () => G.S * 0.9,
    /* 화면 기준 (x, y) 에서 떨어질 때 닿는 땅의 높이 */
    ground: (x, y) => { let g = st.mode === 'deco' ? 34 + Math.random() * 26 : Math.max(y + 34, (floor() * 0.82 - view.oy) / view.s + Math.random() * 40); for (let i = 0; i < 40 && !P.unproj(G, x, g); i++) g += 40; return g; },
    pin: (x, y) => { const g = dig(x, y); return g && { x: g.x / G.k, y: g.y / G.k }; }, at: (q) => P.proj(G, q.x * G.k - cam.x, q.y * G.k - cam.y),
    fallSnow: (x, y, f, n) => { for (let i = 0; i < n && chips.length < 260; i++) chips.push({ x: x + (Math.random() - 0.5) * 26, y: y + Math.random() * 14, vx: (Math.random() - 0.5) * 50, vy: Math.random() * 40, r: 1.6 + Math.random() ** 2 * 4.6, l: 1.5, f: f + Math.random() * 8 }); },
    solids: () => { const l = [], p = st.balls.length ? spot(st.base) : null; if (p && !p.back) poses(false).forEach((o, i) => { const q = out(p, o.x, o.y); l.push({ x: q[0], y: q[1], r: o.r * p.m, i }); }); if (st.mode === 'roll') loose().forEach((o) => { const a = spot(o), q = out(a, 0, -(o.h || 0) - o.r * 0.92); if (!a.back) l.push({ x: q[0], y: q[1], r: o.r * a.m, g: a.Y, v: o.held || Math.hypot(o.vx || 0, o.vy || 0) > 40 }); }); return l; },
    head: () => { const ps = poses(false), o = ps[ps.length - 1]; return o ? out(spot(st.base), o.x + o.r * 1.5, o.y - o.r * 0.35) : [0, -300]; },
    sneeze: () => { st.balls.forEach((b, i) => { bodyRt(i).sv += 2.4; bodyRt(i).wv += 1.6 / Math.max(1, st.balls.length / 4); }); st.items.forEach((it) => { if (it.p === BODY || !(it.b >= 0)) return; const r = itemRt(it); r.dy = -2; r.vy = -420 - Math.random() * 320; r.av += (Math.random() - 0.5) * 9; }); const o = poses(false).pop(); if (o) burst(o.x, o.y, 18, o.r); dirty = true; }
  });
  const drawFx = (t) => {
    const c = cx.fx, th = T[st.scene]; c.setTransform(fdpr, 0, 0, fdpr, 0, 0); c.clearRect(0, 0, W, H); c.save(); c.setTransform(fdpr * view.s, 0, 0, fdpr * view.s, view.ox * fdpr, view.oy * fdpr); const ps = poses(false), on = (o, fn, h) => { const p = spot(o); if (p.far || !seen(p, ...(h ? out(p, 0, -h) : [0, G.cy]))) return; c.save(); stand(c, p); fn(p); c.restore(); };
    scenery().forEach((p) => { if (p.o.k !== 'hut' || p.g < 1) return; c.save(); stand(c, p); c.scale(p.o.h, p.o.h); for (let i = 0; i < 6; i++) { const a = (t * 0.07 + i / 6) % 1; c.globalAlpha = Math.sin(a * Math.PI) * 0.34; oval(c, th.cap, 33 + Math.sin(a * 5 + i) * 5 + a * 24, -112 - a * 80, 5 + a * 12); } c.restore(); }); c.globalAlpha = 1; eggs.back(c, t); if (fly.on) sleigh(c, fly.x, fly.y);
    if (st.mode === 'roll' && roll && !roll.fly && !roll.ghost && roll.r >= READY) { dash -= 0.25; spots().forEach((g) => on(g, () => { const n = roll.snap && roll.snap.key === g.key, r = Math.min(roll.r, g.r); c.lineWidth = n ? 4 : 2.6; c.strokeStyle = n ? '#d97757' : st.scene === 'day' ? th.mark : '#b9b7b0'; c.setLineDash([9, 9]); c.lineDashOffset = dash; c.beginPath(); c.ellipse(g.tx, -g.T - r * 0.744, r + (n ? 7 : 0), r * 0.93 + (n ? 7 : 0), 0, 0, TAU); c.stroke(); }, g.T)); c.setLineDash([]); }
    if (st.mode === 'roll' && roll && !roll.ghost && !roll.moved && !roll.held && !calm) on(roll, () => { const a = (t * 0.6) % 1; c.globalAlpha = Math.sin(a * Math.PI); c.strokeStyle = th.mark; c.lineWidth = 4; c.lineCap = 'round'; const x = 44 + a * 70, y = -16; c.beginPath(); c.moveTo(x - 24, y); c.lineTo(x, y); c.moveTo(x - 9, y - 9); c.lineTo(x, y); c.lineTo(x - 9, y + 9); c.stroke(); c.globalAlpha = 1; });
    folk().forEach((m) => { if (m === st.man) on(m.base, () => drawGlows(c, ps, t, true)); else if (m.items.some((i) => i.p !== BODY && part(i).glow)) on(m.base, () => withMan(m, () => drawGlows(c, poses(true), t, false))); });
    chips.forEach((p) => { c.globalAlpha = Math.min(1, p.l * 1.6); oval(c, th.shadow, p.x + p.r * 0.25, p.y + p.r * 0.3, p.r); oval(c, th.ball, p.x, p.y, p.r * 0.94); }); c.globalAlpha = 1; eggs.front(c, t); c.restore();
    flakes.forEach((f) => { const q = (st.snow === 2 ? 8.5 : 7) * f.z ** 1.3 + 1.8, a = f.p + t * 0.3 * (f.z - 0.5); c.globalAlpha = 0.45 + f.z * 0.5; c.setTransform(Math.cos(a) * fdpr, Math.sin(a) * fdpr, -Math.sin(a) * fdpr, Math.cos(a) * fdpr, f.x * fdpr, f.y * fdpr); c.drawImage(FL, -q / 2, -q / 2, q, q); }); c.globalAlpha = 1; c.setTransform(fdpr, 0, 0, fdpr, 0, 0);
    /* 쌓을 자리가 화면 밖이거나 지평선 너머면 방향을 알려 준다 */
    const go = st.mode === 'roll' && roll && !roll.fly && !roll.ghost && roll.r >= READY && zoom > 0.9 && wide < 0.3 ? nearest() : null;
    if (go) { const a = aside(go, 20); if (a) { c.save(); c.translate(a.x, a.y); c.fillStyle = '#d97757'; SM.lump(c, 5, 0, 0, 23, 23, 0.8); c.fill(); c.rotate(a.a); c.strokeStyle = '#1c1a18'; c.lineWidth = 3.4; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.moveTo(2, -7); c.lineTo(9, 0); c.lineTo(2, 7); c.stroke(); c.restore(); } }
    if (NET.on) drawMates(c); return ps;
  };
  /* 보이지 않는 자리라면 화면 가장자리에서 그쪽을 가리킬 곳. 보이면 null */
  const aside = (o, m) => { const p = spot(o), x = view.ox + p.X * view.s, y = view.oy + p.Y * view.s, r = st.mode === 'deco' ? W - PW : W; if (!p.far && seen(p, ...(p.back ? out(p, 0, -(o.T || 70)) : [0, 0])) && x > m && x < r - m && y > m && y < floor() + 30) return null; const dx = P.wrap(o.x - cam.x, G.W), dy = P.wrap(o.y - cam.y, G.H), a = Math.atan2(dy, dx), l = Math.min(r * 0.5 - 52, H * 0.9), top = view.oy - (G.S - G.cy) * view.s - 26, cy = clamp((Math.max(top, 170) + floor()) / 2, 0, H), h = Math.max(60, (floor() - Math.max(top, 170)) / 2 - 20); return { x: clamp(view.ox + Math.cos(a) * l, 46, r - 46), y: cy + Math.sin(a) * h, a }; };

  let prev = 0;
  const frame = (ms) => {
    requestAnimationFrame(frame); const t = ms / 1000; let dt = Math.min(0.05, t - prev || 0.016); prev = t; if (document.hidden) return;
    for (let left = dt; left > 0.0001; left -= 1 / 90) { const h = Math.min(left, 1 / 90); if (st.mode === 'roll' && roll) stepRoll(h); stepBody(h); } if (NET.on) stepMates(dt); stepSize(dt); aim(dt); stepSky(dt, t); stepSleigh(dt); eggs.step(dt, t); if (bgDirty) { bgDirty = false; paintBg(); } if (st.mode === 'roll' && roll && roll.held && drag && drag.kind === 'roll') cv.fx.style.cursor = 'grabbing';
    if (dirty) { dirty = false; drawActor(cx.actor); } drawFx(t); placeSel();
  };

  /* ---------- 고르기와 끌기 ---------- */
  const pts = new Map(); let drag = null, pinch = null, egg = null; const keys = new Set();
  const pick = (x, y, touch) => {
    const ps = poses(false), tol = (touch ? 13 : 5) / view.s; const test = (it, k) => { const l = local(it, x, y, ps); return SM.meta(it.p).hit(l[0], l[1], Math.min(26, (tol * k) / l[2])); };
    if (sel && test(sel, 1.4)) return { item: sel };
    for (let i = st.items.length - 1; i >= 0; i--) { const it = st.items[i]; if (it.p === BODY) { for (let b = ps.length - 1; b >= 0; b--) { const o = ps[b]; if (Math.hypot((x - o.x) / o.rx, (y - o.y) / o.ry) < 1) return { ball: b }; } } else if (test(it, 1)) return { item: it }; } return {};
  };
  const select = (it) => { sel = it; ui(); };
  const startDrag = (it, x, y) => { if (NET.on && it.n && !NET.hold('i:' + st.man.id + '.' + it.n)) { lost('i:' + st.man.id + '.' + it.n); return; } detach(it); drag = { kind: 'item', it, dx: it.u - x, dy: it.v - y, lx: x, on: true }; const r = itemRt(it); r.kv += 2.2; r.dy = 0; r.vy = 0; snd.lift(); cv.fx.style.cursor = 'grabbing'; };
  const overPanel = (e) => { const b = panel.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; };
  const moveItem = (e, x, y) => { const it = drag.it, r = itemRt(it), v = visible(); it.u = clamp(x + drag.dx, v[0] - 40, v[1] + (side ? PW / view.s + 40 : 40)); it.v = y + drag.dy; r.av += clamp((x - drag.lx) * 0.05, -1.6, 1.6); drag.lx = x; panel.classList.toggle('bin', overPanel(e)); dirty = true; };
  const dropItem = (e) => { const it = drag.it; panel.classList.remove('bin'); if (e && overPanel(e)) { remove(it); return; } attach(it); const w = place(it, poses(true)); burst(w.x, w.y, 6, 16); nudge(it.b, 0.8); itemRt(it).kv += 3; snd.stick(); if (navigator.vibrate) { try { navigator.vibrate(8); } catch (er) { /* 진동 없음 */ } } sel = it; commit(); };
  /* 누른 곳의 눈덩이와 눈사람. 앞에 있는 것이 먼저 */
  const front = (l) => l.sort((a, b) => b.p.Y - a.p.Y)[0] || null;
  const hitLoose = (x, y, pad) => front(loose().map((o) => { const p = spot(o), q = into(p, x, y); return { o, p, d: Math.hypot(q[0], q[1] + (o.h || 0) + o.r * 0.92) - o.r - pad }; }).filter((a) => a.d < 0 && seen(a.p, x, y)));
  const hitMan = (x, y) => front(folk().map((m) => { const p = spot(m.base); if (p.far || !seen(p, x, y)) return null; const q = into(p, x, y), ps = withMan(m, () => poses(true)); let b = -1; ps.forEach((o, i) => { if (Math.hypot((q[0] - o.x) / o.rx, (q[1] - o.y) / o.ry) < 1) b = i; }); return b < 0 ? null : { m, p, b, top: b === ps.length - 1 }; }).filter(Boolean));
  const visit = (m) => { goal = m.base; wideT = 0; if (!mine(m)) { toast(m.name ? `${m.name}, 다른 사람이 만든 눈사람이에요` : '다른 사람이 만든 눈사람이에요'); snd.ding(1); return; } if (st.man !== m) focus(m); openBox(); };
  const spinStart = (e, x, y, tap) => { drag = { kind: 'spin', id: e.pointerId, x, y, px: e.clientX, py: e.clientY, at: performance.now(), on: false, tap }; goal = null; vel.x = vel.y = 0; };
  const fx = cv.fx, grab = (e) => { const b = fx.getBoundingClientRect(); roll.px = e.clientX - b.left; roll.py = e.clientY - b.top; };
  const startRoll = (e) => { if (NET.on && !NET.hold('y:' + roll.id)) { lost('y:' + roll.id); return; } goal = null; roll.held = true; roll.pend = false; drag = { kind: 'roll', id: e.pointerId }; grab(e); dirty = true; hint(); };
  /* 두 손가락: 벌리고 오므려 행성을 가까이 또는 멀리 본다 */
  const twoStart = () => { const [a, b] = [...pts.values()]; if (roll.held) { roll.held = false; roll.pend = true; } drag = null; pinch = { far: true, d: Math.hypot(a[2] - b[2], a[3] - b[3]) || 1, w: wideT, x: (a[2] + b[2]) / 2, y: (a[3] + b[3]) / 2 }; };
  const setWide = (w) => { const was = wideT > 0.5; wideT = clamp(w, 0, 1); if (was !== wideT > 0.5) { globe(); hint(); } }, globe = () => $('#globe').setAttribute('aria-pressed', wideT > 0.5);
  fx.addEventListener('pointerdown', (e) => {
    if (e.button) return; fx.focus({ preventScroll: true }); try { fx.setPointerCapture(e.pointerId); } catch (er) { /* 합성 이벤트 */ } const [x, y] = toWorld(e); if (!drag && !pinch && !pts.size && !(roll && roll.fly) && eggs.down(x, y, e.pointerType === 'touch')) { egg = e.pointerId; return; } pts.set(e.pointerId, [x, y, e.clientX, e.clientY]);
    if (st.mode === 'roll') {
      if (roll.fly) return; if (pts.size === 2) { twoStart(); return; } if (drag || pinch) return; if (wideT > 0.5) { spinStart(e, x, y, () => { const h = hitMan(x, y), g = dig(x, y); setWide(0); if (h) goal = h.m.base; else if (g) goal = { ...g, free: 1 }; snd.tick(); }); return; }
      const pad = (e.pointerType === 'touch' ? 26 : 12) / view.s, b = hitLoose(x, y, pad), h = b ? null : hitMan(x, y);
      if (b) { take(b.o); startRoll(e); return; }
      if (h) { drag = { kind: 'man', h, id: e.pointerId, px: e.clientX, py: e.clientY }; return; }
      if (eggs.find(x, y)) { spinStart(e, x, y, () => eggs.poke(x, y)); drag.kind = 'poke'; return; }
      const g = dig(x, y + 8); if (!g) { spinStart(e, x, y, null); return; } if (begin(g)) startRoll(e); return;
    }
    if (pts.size === 2 && sel) { if (drag && drag.kind === 'item' && !drag.on) drag = null; if (sel.b >= 0 || !drag) { if (!drag) detach(sel); } const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, a: Math.atan2(b[1] - a[1], b[0] - a[0]), s: sel.s, r: sel.r, u: sel.u, v: sel.v, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; drag = null; return; }
    if (pts.size > 1 || gap(st.base, cam) > 6) return;
    const hit = pick(x, y, e.pointerType === 'touch');
    if (hit.item && hit.item.by) { taken(hit.item.by); return; }
    if (hit.item) { select(hit.item); drag = { kind: 'item', it: hit.item, x, y, on: false, id: e.pointerId }; return; } if (hit.ball !== undefined) { select(null); drag = { kind: 'ball', b: hit.ball, x, t: st.balls[hit.ball].t, id: e.pointerId, on: false }; if (tabName === '몸') { ballSel = hit.ball; ui(); } return; }
    const was = sel, h = hitMan(x, y); select(null); if (h && h.m !== st.man) { visit(h.m); return; } if (eggs.poke(x, y)) return;
    if (dig(x, y)) { if (!was) drag = { kind: 'snow', x, y, id: e.pointerId }; burst(x, y, 4, 8); } else if (maxRise() > 0) drag = { kind: 'rise', id: e.pointerId, py: e.clientY, r: riseT };
  });
  fx.addEventListener('pointermove', (e) => {
    const [x, y] = toWorld(e), b = fx.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top; if (wind.x > -900) { wind.vx = clamp((px - wind.x) * 14, -420, 420); wind.vy = clamp((py - wind.y) * 14, -420, 420); } wind.x = px; wind.y = py; if (egg === e.pointerId) { eggs.move(x, y); fx.style.cursor = 'grabbing'; return; } if (pts.has(e.pointerId)) pts.set(e.pointerId, [x, y, e.clientX, e.clientY]);
    if (pinch && pinch.far) { if (pts.size < 2) return; const [a, c] = [...pts.values()], mx = (a[2] + c[2]) / 2, my = (a[3] + c[3]) / 2; setWide(pinch.w + Math.log2(pinch.d / (Math.hypot(a[2] - c[2], a[3] - c[3]) || 1)) * 0.8); cam.x -= (mx - pinch.x) / view.s; cam.y -= (my - pinch.y) / view.s; land0 = null; dirty = bgDirty = true; goal = null; pinch.x = mx; pinch.y = my; return; }
    if (pinch && pts.size >= 2) { const [a, c] = [...pts.values()], d = Math.hypot(a[0] - c[0], a[1] - c[1]), an = Math.atan2(c[1] - a[1], c[0] - a[0]); sel.s = clamp((pinch.s * d) / pinch.d, 0.2, 4); sel.r = pinch.r + an - pinch.a; sel.u = pinch.u + (a[0] + c[0]) / 2 - pinch.mx; sel.v = pinch.v + (a[1] + c[1]) / 2 - pinch.my; dirty = true; return; }
    if (!drag) { if (e.pointerType === 'mouse') { const g = eggs.over(x, y); if (g) { fx.style.cursor = g; return; } const h = st.mode === 'roll' ? { roll: true } : pick(x, y); fx.style.cursor = h.roll || h.item || h.ball !== undefined ? 'grab' : 'default'; } return; }
    if (drag.id !== undefined && drag.id !== e.pointerId) return;
    if (drag.kind === 'roll') { grab(e); return; }
    if (drag.kind === 'rise') { riseT = clamp(drag.r + (e.clientY - drag.py) / view.s, 0, maxRise()); return; }
    if (drag.kind === 'man') { if (Math.hypot(e.clientX - drag.px, e.clientY - drag.py) < 9) return; const { m, top } = drag.h; drag = null; if (top && mine(m) && m.items.length < 2) { focus(m); lift(); if (NET.on) share(true); startRoll(e); } else { spinStart(e, x, y, null); drag.on = true; } return; }
    if (drag.kind === 'poke') { if (Math.hypot(e.clientX - drag.px, e.clientY - drag.py) < 9) return; const g = dig(drag.x, drag.y + 8); drag = null; if (g && begin(g)) startRoll(e); else spinStart(e, x, y, null); return; }
    if (drag.kind === 'spin') { const mx = e.clientX - drag.px, my = e.clientY - drag.py; if (!drag.on && Math.hypot(mx, my) < 6) return; drag.on = true; const now = performance.now(), q = Math.max(0.008, (now - drag.at) / 1000), dx = -mx / view.s, dy = -my / view.s; cam.x += dx; cam.y += dy; land0 = null; dirty = bgDirty = true; vel.x += (clamp(dx / q, -2600, 2600) - vel.x) * 0.4; vel.y += (clamp(dy / q, -2600, 2600) - vel.y) * 0.4; chips.forEach((c) => { c.x -= dx; c.y -= dy; c.f -= dy; }); eggs.shift(dx, dy); drag.px = e.clientX; drag.py = e.clientY; drag.at = now; fx.style.cursor = 'grabbing'; return; }
    /* 꾸미다가 빈 눈밭을 끌면 상자가 접히고 새 눈덩이가 굴러간다 */
    if (drag.kind === 'snow') { if (Math.hypot(x - drag.x, y - drag.y) * view.s < 14) return; const g = dig(drag.x, drag.y); drag = null; if (!g) return; foldBox(); shelve(); if (begin(g)) startRoll(e); return; }
    if (drag.kind === 'ball') { const o = st.balls[drag.b]; if (!drag.on && Math.abs(x - drag.x) * view.s < 5) return; drag.on = true; o.t = clamp(Math.round((drag.t + ((x - drag.x) / o.r) * 34) * 2) / 2, -20, 20); if (Math.abs(o.t) < 1) o.t = 0; dirty = true; syncBody(); return; }
    if (!drag.on) { if (Math.hypot(x - drag.x, y - drag.y) * view.s < 5) return; const id = drag.id; startDrag(drag.it, drag.x, drag.y); if (!drag) return; drag.id = id; } moveItem(e, x, y);
  });
  const up = (e) => {
    if (egg === e.pointerId) { egg = null; eggs.up(); fx.style.cursor = 'default'; return; }
    pts.delete(e.pointerId); if (pinch) { if (pts.size < 2) { const f = pinch.far; pinch = null; if (f) { setWide(wideT > 0.35 ? 1 : 0); return; } attach(sel); snd.stick(); commit(); } return; }
    if (!drag || (drag.id !== undefined && drag.id !== e.pointerId)) return; const d = drag;
    if (d.kind === 'rise') drag = null; else if (d.kind === 'man') { drag = null; if (e.type !== 'pointercancel') visit(d.h.m); } else if (d.kind === 'spin' || d.kind === 'poke') { drag = null; if (!d.on && d.tap && e.type !== 'pointercancel') d.tap(); else if (!d.on && d.kind === 'spin') eggs.poke(d.x, d.y); else if (performance.now() - d.at > 80) vel.x = vel.y = 0; }
    else if (d.kind === 'roll') { drag = null; roll.held = false; roll.pend = true; if (roll.snap) throwUp(roll.snap); } else if (d.kind === 'ball') { drag = null; if (d.on) { bodyRt(d.b).wv += (st.balls[d.b].t - d.t) * 0.12; commit(); } else { eggs.tickle(); nudge(d.b, 2); snd.crunch(st.balls[d.b].r); const o = poses(true)[d.b]; burst(o.x + (d.x - o.x), o.y, 6, 14); } } else { if (d.on) dropItem(e.type === 'pointercancel' ? null : e); drag = null; }
    fx.style.cursor = 'default';
  };
  fx.addEventListener('pointerup', up); fx.addEventListener('pointercancel', up); fx.addEventListener('pointerleave', () => { wind.x = -999; });
  fx.addEventListener('wheel', (e) => { e.preventDefault(); const d = clamp(e.deltaY, -120, 120); if (st.mode === 'roll') { if (!roll.held) setWide(wideT + d * 0.0022); } else riseT = clamp(riseT - d * 0.9, 0, maxRise()); }, { passive: false });
  fx.addEventListener('contextmenu', (e) => e.preventDefault());

  /* 고른 장식 둘레의 손잡이 */
  const placeSel = () => {
    const show = !!sel && st.mode === 'deco'; if (selBox.hidden === show) selBox.hidden = !show; if (!show) return;
    const m = SM.meta(sel.p), w = place(sel, poses(false)), r = itemRt(sel), k = w.k * view.s, a = w.a + r.a, lx = (m.x + m.w / 2) * w.k * sel.f * w.sx, ly = (m.y + m.h / 2) * w.k * w.sy; const X = w.x + Math.cos(a) * lx - Math.sin(a) * ly, Y = w.y + r.dy + Math.sin(a) * lx + Math.cos(a) * ly, bw = Math.max(40, m.w * k * w.sx + 16), bh = Math.max(40, m.h * k * w.sy + 16);
    selBox.style.width = bw + 'px'; selBox.style.height = bh + 'px'; selBox.style.transform = `translate(${view.ox + X * view.s - bw / 2}px, ${view.oy + Y * view.s - bh / 2}px) rotate(${a}rad)`;
  };
  const grip = (el, fn) => { let g = null; el.addEventListener('pointerdown', (e) => { if (!sel) return; e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch (er) { /* 합성 이벤트 */ } const w = place(sel, poses(true)), [x, y] = toWorld(e); g = { w, d: Math.hypot(x - w.x, y - w.y) || 1, a: Math.atan2(y - w.y, x - w.x), s: sel.s, r: sel.r }; }); el.addEventListener('pointermove', (e) => { if (!g || !sel) return; const [x, y] = toWorld(e); fn(g, x - g.w.x, y - g.w.y); dirty = true; }); const end = () => { if (g) { g = null; snd.tick(); commit(); } }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); };
  grip($('#sel .size'), (g, x, y) => { sel.s = clamp((g.s * Math.hypot(x, y)) / g.d, 0.25, 4); });
  grip($('#sel .rot'), (g, x, y) => { let r = g.r + Math.atan2(y, x) - g.a; r = Math.atan2(Math.sin(r), Math.cos(r)); sel.r = Math.abs(r) < 0.05 ? 0 : r; });

  /* ---------- 장식 더하기 ---------- */
  const RANK = { suit: 1, arms: 1.5, buttons: 2, cheek: 3, mouth: 4, eyes: 5, brow: 6, nose: 8, stache: 7, glasses: 9, neck: 10, hat: 11 }; const rank = (it) => RANK[part(it).slot] || 12;
  const insert = (it) => { const bi = st.items.findIndex((i) => i.p === BODY); if (part(it).behind) { st.items.splice(bi, 0, it); return; } let i = bi + 1; while (i < st.items.length && rank(st.items[i]) <= rank(it)) i++; st.items.splice(i, 0, it); };
  const make = (p, c, twin) => {
    const o = p.at, n = st.balls.length, same = p.slot ? 0 : st.items.filter((i) => i.p === p.id).length, b = o.ball === 'ground' ? -1 : o.ball === 'head' ? n - 1 : Math.max(0, n - 2), it = { p: p.id, b, u: o.u, v: o.v, s: 100 / o.ref, r: 0, f: 1, c: c || 0 };
    if (b < 0) { const v = visible(); it.s = 1; it.u = clamp(o.u + (o.u < 0 ? 34 : -34) * same, v[0] + 46, v[1] - 46); it.v = o.v + 13 * same; } else if (same) { it.u += o.u > 1 ? -0.2 * same : 0.22 * same; it.v += 0.16 * same; }
    if (p.pair) { it.r = -p.pair[0]; if (twin) { it.f = -1; it.u = -it.u; it.r = p.pair[1]; } } return it;
  };
  const addPart = (id) => {
    if (st.mode !== 'deco') return; const p = SM.part[id], worn = p.slot ? st.items.filter((i) => i.p !== BODY && part(i).slot === p.slot) : [];
    if (worn.some((i) => i.p === id)) { st.items = st.items.filter((i) => !worn.includes(i)); snd.puff(); sel = null; commit(); return; }
    const old = worn.length === 1 && worn[0]; st.items = st.items.filter((i) => !worn.includes(i)); const add = [make(p)]; if (p.pair && p.pair[1] !== null) add.push(make(p, 0, true)); else if (p.pair && worn.length === 2) { const left = worn.find((i) => i.f < 0); if (left) add.push(left); }
    if (old && !p.pair && part(old).at.v === p.at.v && part(old).at.ref === p.at.ref && !p.fit) Object.assign(add[0], { b: old.b, u: old.u, v: old.v, s: old.s, r: old.r });
    add.forEach((it) => { insert(it); const r = itemRt(it); if (p.slot === 'hat') { r.dy = -110; r.vy = 0; } else { r.k = 0.25; r.kv = 5; nudge(it.b, 0.7); } }); if (p.slot !== 'hat') { snd.stick(); const w = place(add[0], poses(true)); burst(w.x, w.y, 5, 18); } sel = add[0]; commit();
  };
  const remove = (it) => { const w = place(it, poses(true)); burst(w.x, w.y, 9, 20); st.items = st.items.filter((i) => i !== it); if (sel === it) sel = null; snd.puff(); commit(); };
  const act = {
    flip() { sel.f *= -1; if (sel.b >= 0 && part(sel).slot === 'arms') sel.u *= -1, (sel.r *= -1); itemRt(sel).kv += 3; snd.tick(); commit(); },
    front() { const i = st.items.indexOf(sel); if (i < st.items.length - 1) { [st.items[i], st.items[i + 1]] = [st.items[i + 1], st.items[i]]; snd.tick(); commit(); } },
    back() { const i = st.items.indexOf(sel); if (i > 0) { [st.items[i], st.items[i - 1]] = [st.items[i - 1], st.items[i]]; snd.tick(); commit(); } },
    copy() { const it = Object.assign({}, sel); if (it.b < 0) { it.u += it.u > 0 ? -34 : 34; it.v += 14; } else { it.u += 0.22; it.v += 0.14; } st.items.splice(st.items.indexOf(sel) + 1, 0, it); itemRt(it).k = 0.3; sel = it; snd.stick(); commit(); },
    del() { remove(sel); }
  };
  $('#dock').addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b && sel) act[b.dataset.do](); });

  /* ---------- 아무 눈사람 ---------- */
  const near2 = (list, want) => { const f = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)), w = f(want); let b = 0, d = 1e9; list.forEach((c, i) => { const q = f(c).reduce((s, v, k) => s + (v - w[k]) ** 2, 0); if (q < d) { d = q; b = i; } }); return b; };
  const randomize = () => {
    if (roll && roll.fly) return; const any = (a) => a[(Math.random() * a.length) | 0], yes = (p) => Math.random() < p, slot = (s) => SM.parts.filter((p) => p.slot === s), n = yes(0.68) ? 3 : 2; const base = 104 + Math.random() * 28, q = () => 0.88 + Math.random() * 0.1;
    st.balls = n === 3 ? [newBall(base, q()), newBall(base * 0.77, q()), newBall(base * 0.59, q())] : [newBall(base + 8, q()), newBall(base * 0.74, q())]; st.balls.forEach((b) => { b.r = Math.round(b.r); b.t = yes(0.4) ? Math.round((Math.random() - 0.5) * 9) : 0; }); st.items = [{ p: BODY }]; rtB.length = 0;
    const [main, sub] = any([['#d97757', '#667a68'], ['#667a68', '#d97757'], ['#56697a', '#d97757'], ['#d8a653', '#56697a'], ['#d97757', '#d8a653'], ['#d97757', '#56697a']]); const put = (p, col) => { const c = p.colors ? (col ? near2(p.colors, col) : (Math.random() * p.colors.length) | 0) : 0; const a = make(p, c); insert(a); if (p.pair && p.pair[1] !== null) insert(make(p, c, true)); return a; };
    put(any(slot('eyes'))); put(any(slot('nose'))); if (yes(0.14)) put(any(slot('stache'))); else put(any(slot('mouth'))); if (yes(0.62)) put(SM.part.blush); if (yes(0.28)) put(any(slot('brow'))); if (yes(0.16)) put(SM.part.glasses); const arm = put(any(slot('arms')), main); if (arm.p === 'arm-broom') insert(make(SM.part['arm-twig'], 0, true)); put(any(slot('hat')), main); if (yes(0.82)) put(any(slot('neck')), yes(0.6) ? main : sub); if (yes(0.36)) put(any(slot('suit')), sub); else if (yes(0.8)) put(any(slot('buttons')), sub);
    const pool = ['bird', 'duck', 'cat', 'tree', 'lantern', 'gift', 'sled'].sort(() => Math.random() - 0.5); let L = 0, R = 0; pool.slice(0, 3).forEach((id) => { const p = SM.part[id]; if (id === 'bird') { if (arm.p.startsWith('arm-twig')) put(p); return; } if (p.at.u < 0 ? L++ : R++) return; put(p, sub); }); if (yes(0.22)) put(SM.part.bulbs);
    st.items.forEach((it, i) => { if (it.p !== BODY) { const r = itemRt(it); r.wait = 0.1 + i * 0.07; r.n = i; } }); st.mode = 'deco'; newRoll(true); riseT = 0; sel = null; if (!st.name || NAMES.includes(st.name)) st.name = any(NAMES); st.balls.forEach((b, i) => { bodyRt(i).sv = 2.6; }); poses(true).forEach((o) => burst(o.x, o.y + o.ry * 0.7, 10, o.r)); snd.thump(100); commit();
  };
  /* 이 눈사람은 여기 세워 두고 옆 빈자리에서 새로 굴린다 */
  const reset = () => { const at = free({ x: st.base.x + 420, y: st.base.y + 30 }, 380); st.mode = 'roll'; sel = null; shelve(); rtB.length = 0; newRoll(); roll.x = at.x - 100; roll.y = at.y + 40; goal = { x: at.x, y: at.y, free: 1 }; snd.puff(); commit(); toast('눈사람은 그 자리에 세워 두고 옆 빈터로 왔어요'); };
  const melt = () => { if (!st.balls.length) return; poses(true).forEach((o) => burst(o.x, o.y + o.ry * 0.5, 16, o.r)); const b = st.base; st.men = folk().filter((m) => m !== st.man); st.man = blank(b.x, b.y); rtB.length = 0; st.mode = 'roll'; sel = null; goal = null; newRoll(true); snd.puff(); commit(); toast('눈사람이 녹았어요. 되돌리기로 살릴 수 있어요.'); };

  /* ---------- 상자(파츠 목록) ---------- */
  let tabName = '눈', ballSel = 0; const tabsEl = $('#tabs'), tray = $('#tray'), CATS = SM.cats.concat('몸'), thumbs = {};
  CATS.forEach((n) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.v = n; b.setAttribute('role', 'tab'); tabsEl.append(b); });
  const thumb = (cvs, id, c) => { const m = SM.meta(id), p = SM.part[id], S = 148, k = Math.min((S * 0.94) / m.w, (S * 0.94) / m.h, 3.1); cvs.width = cvs.height = S; const x = cvs.getContext('2d'); x.translate(S / 2, S / 2); x.scale(k, k); x.translate(-m.x - m.w / 2, -m.y - m.h / 2); p.draw(x, p.colors && p.colors[c || 0], { name: st.name }); };
  const tab = (n) => {
    tabName = n; [...tabsEl.children].forEach((b) => { const on = b.dataset.v === n; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }); const body = n === '몸'; tray.hidden = body; $('#bodytab').hidden = !body; if (body) { sel = null; syncBody(); return; }
    if (!thumbs[n]) thumbs[n] = SM.parts.filter((p) => p.cat === n).map((p) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tile'; b.dataset.p = p.id; const s = document.createElement('span'), c = document.createElement('canvas'); s.append(c); b.append(s, p.name); thumb(c, p.id); return b; }); tray.replaceChildren(...thumbs[n]); tray.scrollTop = tray.scrollLeft = 0; worn();
  };
  const worn = () => { const on = new Set(st.items.map((i) => i.p)); (thumbs[tabName] || []).forEach((b) => b.setAttribute('aria-pressed', on.has(b.dataset.p))); };
  tabsEl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { snd.tick(); tab(b.dataset.v); ui(); } });
  tabsEl.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = (CATS.indexOf(tabName) + d + CATS.length) % CATS.length; tab(CATS[i]); ui(); tabsEl.children[i].focus(); });
  /* 상자에서 끌어다 바로 붙이기 */
  let pull = null, quiet = false, ghost = null;
  tray.addEventListener('pointerdown', (e) => { const b = e.target.closest('.tile'); if (!b || e.button) return; quiet = false; pull = { id: b.dataset.p, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, b }; });
  addEventListener('pointermove', (e) => {
    if (!pull || e.pointerId !== pull.pid) return; if (!pull.on) { if (Math.hypot(e.clientX - pull.x, e.clientY - pull.y) < 9) return; pull.on = true; quiet = true; ghost = document.createElement('canvas'); ghost.id = 'ghost'; thumb(ghost, pull.id); document.body.append(ghost); snd.lift(); }
    if (!pull.it) { ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; if (overPanel(e)) return; ghost.remove(); const p = SM.part[pull.id], [x, y] = toWorld(e), it = make(p, 0), w = place(it, poses(true)); it.b = -1; it.s = w.k; it.r = p.pair ? -p.pair[0] : 0; if (p.pair && x < 0) { it.f = -1; it.r *= -1; } const m = SM.meta(p.id); it.u = x; it.v = y; insert(it); pull.it = it; sel = null; drag = { kind: 'item', it, dx: p.pair ? 0 : -(m.x + m.w / 2) * w.k * it.f, dy: p.pair ? 0 : -(m.y + m.h / 2) * w.k, lx: x, on: true, id: 'tray' }; }
    const [x, y] = toWorld(e); moveItem(e, x, y);
  });
  const release = (e) => { if (!pull || e.pointerId !== pull.pid) return; const p = pull; pull = null; if (ghost) ghost.remove(); if (!p.it) return; if (e.type === 'pointercancel') { st.items = st.items.filter((i) => i !== p.it); panel.classList.remove('bin'); dirty = true; } else if (overPanel(e)) { st.items = st.items.filter((i) => i !== p.it); panel.classList.remove('bin'); snd.puff(); dirty = true; ui(); } else dropItem(e); drag = null; };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  tray.addEventListener('click', (e) => { const b = e.target.closest('.tile'); if (!b) return; if (quiet) { quiet = false; return; } addPart(b.dataset.p); });

  /* 몸 조절 */
  const label = (i) => (i === st.balls.length - 1 ? '머리' : i === 0 ? '아래' : st.balls.length === 3 ? '가운데' : `${i + 1}`);
  const syncBody = () => { if (tabName !== '몸' || st.mode !== 'deco') return; ballSel = clamp(ballSel, 0, st.balls.length - 1); const w = $('#which'); if (w.children.length !== st.balls.length) { w.replaceChildren(); for (let i = st.balls.length - 1; i >= 0; i--) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = i; b.textContent = label(i); b.setAttribute('aria-label', `아래에서 ${i + 1}번째 눈덩이`); w.append(b); } } press(w, ballSel); if (w.dataset.at !== ballSel + '/' + st.balls.length) { w.dataset.at = ballSel + '/' + st.balls.length; const b = w.children[st.balls.length - 1 - ballSel]; w.scrollLeft = b.offsetLeft - w.offsetLeft - (w.clientWidth - b.offsetWidth) / 2; } $('#n-out').textContent = kan(st.balls.length); $('#count [data-d="-1"]').disabled = st.balls.length <= 2; $('#count [data-d="1"]').disabled = st.balls.length >= MAXN; const b = st.balls[ballSel]; $('#b-r').max = MAXR[0]; $('#b-r').value = b.r; $('#b-q').value = Math.round(((1.08 - b.q) / 0.32) * 100); $('#b-t').value = b.t; $('#o-r').textContent = Math.round(b.r * 2 * CM) + 'cm'; $('#o-q').textContent = $('#b-q').value + '%'; $('#o-t').textContent = Math.round(b.t) + '°'; };
  const press = (g, v) => [...g.querySelectorAll('button')].forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === String(v)));
  $('#which').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { ballSel = +b.dataset.v; nudge(ballSel, 1.4); snd.tick(); syncBody(); } });
  $('#count').addEventListener('click', (e) => { const b = e.target.closest('button'), m = st.balls.length; if (!b) return; if (+b.dataset.d < 0) { if (m <= 2) return; st.balls.splice(m - 2, 1); st.items.forEach((i) => { if (i.b >= m - 2) i.b -= 1; }); } else { if (m >= MAXN) return; st.balls.splice(m - 1, 0, newBall(clamp(Math.round((st.balls[m - 2].r + st.balls[m - 1].r) / 2.05), MINR, MAXR[0]))); shiftUp(m); }
    rtB.length = 0; st.balls.forEach((x, i) => { bodyRt(i).sv = 2 / Math.max(1, m / 4); }); st.man.top = null; riseT = maxRise(); snd.thump(90); commit(); }); $('#melt').onclick = melt;
  [['r', (v) => +v], ['q', (v) => 1.08 - (v / 100) * 0.32], ['t', (v) => +v]].forEach(([k, f]) => { const el = $('#b-' + k); let q = 0; el.addEventListener('input', () => { st.balls[ballSel][k] = f(el.value); st.man.top = null; dirty = true; if (++q % 4 === 0) snd.crunch(st.balls[ballSel].r); syncBody(); }); el.addEventListener('change', () => { nudge(ballSel, 1); commit(); }); });

  /* ---------- 공통 화면 갱신 ---------- */
  const ui = () => {
    const fl = $('#flap'), op = st.mode === 'deco'; fl.setAttribute('aria-expanded', op); fl.title = op ? '접기' : '꾸미기 열기'; fl.classList.toggle('ready', !op && st.balls.length >= 3);
    document.body.dataset.scene = st.scene; if (document.body.dataset.mode !== st.mode) { document.body.dataset.mode = st.mode; } press($('#scenes'), st.scene); press($('#snows'), st.snow); press($('#shape'), st.shape); $('#undo').disabled = !undo.length; $('#redo').disabled = !redo.length;
    $('#mute use').setAttribute('href', snd.muted ? '#i-mute' : '#i-sound'); $('#mute').setAttribute('aria-label', snd.muted ? '소리 켜기' : '소리 끄기'); $('#music').setAttribute('aria-pressed', snd.music.on); if (st.mode === 'roll') { if (roll) hint(); } else { worn(); syncBody(); }
    if (sel && !st.items.includes(sel)) sel = null; const d = $('#dock'); d.hidden = !(sel && st.mode === 'deco'); if (!d.hidden) { const p = part(sel); $('#dots').replaceChildren(...(p.colors || []).map((c, i) => { const b = document.createElement('button'), k = document.createElement('i'); b.type = 'button'; b.setAttribute('aria-label', `색 ${i + 1}`); b.setAttribute('aria-pressed', i === sel.c % p.colors.length); k.style.background = c; b.append(k); b.onclick = () => { const mates = p.slot === 'arms' ? st.items.filter((x) => x.p === sel.p) : [sel]; mates.forEach((x) => { x.c = i; itemRt(x).kv += 2.4; }); snd.tick(); commit(); }; return b; })); }
    const n = st.items.length - 1; fx.setAttribute('aria-label', st.mode === 'roll' ? `동그란 눈 행성. 눈덩이 ${st.yard.length + (roll && roll.moved && !roll.ghost ? 1 : 0)}개와 눈사람 ${folk().length}개가 있어요. 화살표 키로도 굴릴 수 있어요.` : `눈덩이 ${st.balls.length}개와 장식 ${n}개로 만든 눈사람`);
  };
  let toastId; const toast = (s) => { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastId); toastId = setTimeout(() => t.classList.remove('on'), 2600); };
  $('#scenes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.dataset.v === st.scene) return; st.scene = b.dataset.v; fly.t = -4; bgDirty = true; stage.classList.remove('fade'); void stage.offsetWidth; stage.classList.add('fade'); snd.scene(); dirty = true; ui(); save(); });
  $('#snows').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.snow = +b.dataset.v; seedSnow(); snd.tick(); ui(); save(); });
  $('#undo').onclick = doUndo; $('#redo').onclick = doRedo; $('#random').onclick = randomize; $('#reset').onclick = reset; $('#stack').onclick = stackBtn; $('#flap').onclick = () => (st.mode === 'deco' ? foldBox() : openBox()); $('#skip').onclick = skip; $('#globe').onclick = () => { if (st.mode === 'deco') foldBox(); goal = null; setWide(wideT > 0.5 ? 0 : 1); snd.tick(); };
  $('#mute').onclick = () => { snd.mute(!snd.muted); if (!snd.muted) { snd.boot(); snd.stick(); } ui(); save(); };
  $('#music').onclick = () => { if (snd.muted) snd.mute(false); snd.music.toggle(); ui(); };
  addEventListener('keydown', (e) => {
    if ($('#card').open || team.open || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const z = (e.ctrlKey || e.metaKey) && e.code; if (z === 'KeyZ') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; } if (z === 'KeyY') { e.preventDefault(); doRedo(); return; } if (z) return; const ar = e.key.startsWith('Arrow'); if (ar && e.target.closest && e.target.closest('#tabs')) return;
    if (st.mode === 'roll') { if (ar) { e.preventDefault(); keys.add(e.key); } return; } if (!sel) return; if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); act.del(); } else if (e.key === ']') act.front(); else if (e.key === '[') act.back(); else if (e.key === 'Escape') select(null);
    else if (ar) { e.preventDefault(); detach(sel); const d = e.shiftKey ? 12 : 3; sel.u += { ArrowLeft: -d, ArrowRight: d }[e.key] || 0; sel.v += { ArrowUp: -d, ArrowDown: d }[e.key] || 0; attach(sel); commit(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.key)); addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden && snd.music.on) { snd.music.stop(); ui(); } });

  /* ---------- 엽서 ---------- */
  const bounds = () => { const ps = poses(true); let x = 0, top = 0, bot = 20; ps.forEach((o) => { x = Math.max(x, Math.abs(o.x) + o.rx); top = Math.min(top, o.y - o.ry); }); st.items.forEach((it) => { if (it.p === BODY || it.p === 'star') return; const m = SM.meta(it.p), w = place(it, ps); [[m.x, m.y], [m.x + m.w, m.y], [m.x, m.y + m.h], [m.x + m.w, m.y + m.h]].forEach((q) => { const a = q[0] * w.k * it.f, b = q[1] * w.k, X = w.x + Math.cos(w.a) * a - Math.sin(w.a) * b, Y = w.y + Math.sin(w.a) * a + Math.cos(w.a) * b; x = Math.max(x, Math.abs(X)); top = Math.min(top, Y); bot = Math.max(bot, Y); }); }); return { x, top, bot }; };
  const height = () => { const ps = poses(true), o = ps[ps.length - 1]; return o ? Math.round((o.ry - o.y) * CM) : 0; };
  const picture = (w, h, v, seed) => { const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = w; a.height = b.height = h; const c = a.getContext('2d'); P.paint(c, w, h, v, st.scene, 1, G, st.base, orbAt(Math.max(v.s, lay.s * 0.7), Math.max(0, (v.oy / v.s - 700) / 0.9)));
    const q0 = b.getContext('2d'); q0.setTransform(v.s, 0, 0, v.s, v.ox, v.oy); const L = P.standing(G, st.base, Math.max(v.ox, w - v.ox) / v.s + 200).filter((p) => p.Y < -30 || Math.abs(p.X) > 460); q0.save(); q0.beginPath(); q0.rect(-1e5, -1e5, 2e5, 2e5); q0.arc(0, G.cy, G.S - 1, 0, TAU, true); q0.clip(); L.filter((p) => p.back).forEach((p) => P.drawStand(q0, p, st.scene)); q0.restore(); L.filter((p) => !p.back).sort((x, y) => x.Y - y.Y).forEach((p) => P.drawStand(q0, p, st.scene)); const ps = drawMan(q0, false); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(b, 0, 0); c.setTransform(v.s, 0, 0, v.s, v.ox, v.oy); drawGlows(c, ps, 0.8, false); c.setTransform(1, 0, 0, 1, 0, 0); if (seed && st.snow) { const R = rng(seed), n = st.snow === 2 ? 330 : 110; for (let i = 0; i < n; i++) { const z = 0.3 + R() ** 1.6 * 0.7, q = 15 * z ** 1.3 + 4; c.globalAlpha = 0.45 + z * 0.5; c.save(); c.translate(R() * w, R() * h); c.rotate(R() * 6); c.drawImage(FL, -q / 2, -q / 2, q, q); c.restore(); } c.globalAlpha = 1; } return a; };
  const wrapText = (c, s, w, max) => { const out = []; let l = ''; for (const ch of s.replace(/\s+/g, ' ').trim()) { if (c.measureText(l + ch).width > w && l) { const k = l.lastIndexOf(' '); if (k > l.length * 0.5 && ch !== ' ') { out.push(l.slice(0, k)); l = l.slice(k + 1) + ch; } else { out.push(l); l = ch.trim(); } } else l += ch; } if (l) out.push(l); return out.slice(0, max); };
  const postcard = (cv2) => {
    const P = st.shape === 'p', w = P ? 1240 : 1748, h = P ? 1748 : 1240; cv2.width = w; cv2.height = h; const c = cv2.getContext('2d'), ink = '#2a2927', M = 62; c.fillStyle = '#f1efe9'; c.fillRect(0, 0, w, h);
    const pw = P ? w - M * 2 : 1010, ph = P ? 1228 : h - M * 2, b = bounds(), s = Math.min((ph * 0.93) / (b.bot + 34 - Math.min(b.top, st.scene === 'dusk' ? -560 : -640) + 24), pw / (clamp(b.x, 215, 520) * 2 + 40)); c.drawImage(picture(pw, ph, { s, ox: pw / 2, oy: ph - (b.bot + 34) * s }, 77), M, M);
    const name = st.name.trim() || '이름 없는 눈사람', msg = st.msg.trim(), d = new Date(), day = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`; const tx = P ? M + 6 : 1136, tw = P ? 770 : 540;
    const fit = (f, z, t, m) => { c.font = `${z}px ${f}`; const q = c.measureText(t).width; if (q > m) c.font = `${Math.floor((z * m) / q)}px ${f}`; }; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = ink; fit('Bagel, Gowun, sans-serif', P ? 96 : 84, name, tw); c.fillText(name, tx, P ? 1418 : 700);
    c.font = `${P ? 62 : 60}px Pen, Gowun, cursive`; c.fillStyle = '#45433f'; const lines = wrapText(c, msg, tw, P ? 3 : 4), y0 = P ? 1500 : 792, lh = P ? 62 : 78; if (!P) { c.strokeStyle = 'rgba(42,41,39,.2)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(tx, y0 + 18 + i * lh); c.lineTo(tx + tw, y0 + 18 + i * lh); c.stroke(); } } lines.forEach((l, i) => c.fillText(l, tx, y0 + i * lh)); c.font = '29px Gowun, sans-serif'; c.fillStyle = '#716e68'; c.fillText(`${day}, 키 ${height()}cm`, tx, P ? 1692 : 1172);
    /* 우표에는 이 눈사람의 얼굴 */
    const SW = P ? 214 : 244, SH = P ? 262 : 300, sx = w - M - SW - (P ? 4 : 8), sy = P ? 1346 : 74, pf = 8; c.save(); c.shadowColor = 'rgba(42,41,39,.3)'; c.shadowBlur = 10; c.shadowOffsetY = 3; const bite = new Path2D(); bite.rect(sx, sy, SW, SH); const nx = 11, ny = 13; for (let i = 0; i <= nx; i++) [sy, sy + SH].forEach((y) => { const x = sx + (i / nx) * SW; bite.moveTo(x + pf, y); bite.arc(x, y, pf, 0, TAU); }); for (let i = 1; i < ny; i++) [sx, sx + SW].forEach((x) => { const y = sy + (i / ny) * SH; bite.moveTo(x + pf, y); bite.arc(x, y, pf, 0, TAU); });
    const so = document.createElement('canvas'); so.width = w; so.height = h; const q = so.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(sx, sy, SW, SH); q.globalCompositeOperation = 'destination-out'; for (let i = 0; i <= nx; i++) [sy, sy + SH].forEach((y) => oval(q, '#000', sx + (i / nx) * SW, y, pf)); for (let i = 1; i < ny; i++) [sx, sx + SW].forEach((x) => oval(q, '#000', x, sy + (i / ny) * SH, pf)); c.drawImage(so, 0, 0); c.restore();
    const hd = poses(true).pop(), iw = SW - 40, ih = SH - 82; if (hd) { const z = iw / (hd.r * 3.1); c.drawImage(picture(iw, ih, { s: z, ox: iw / 2 - hd.x * z, oy: ih * 0.62 - hd.y * z }, 0), sx + 20, sy + 20); } c.fillStyle = '#c66045'; c.font = `${P ? 30 : 34}px Bagel, sans-serif`; c.fillText('눈밭우편', sx + 20, sy + SH - 23); c.textAlign = 'right'; c.fillText('25', sx + SW - 20, sy + SH - 23);
    /* 소인 */
    c.save(); c.translate(sx - (P ? 14 : 18), sy + SH * (P ? 0.24 : 0.7)); c.rotate(-0.2); c.globalAlpha = 0.62; c.strokeStyle = c.fillStyle = '#3a3937'; c.lineWidth = 4; [70, 52].forEach((r) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '24px Bagel, sans-serif'; c.fillText(String(d.getFullYear()), 0, -16); c.fillText(`${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, 0, 15); c.lineWidth = 3.4; for (let i = -2; i <= 2; i++) { c.beginPath(); for (let x = 74; x <= 214; x += 4) c.lineTo(x, i * 17 + Math.sin(x * 0.1) * 5); c.stroke(); } c.restore();
  };
  let cardId; const redraw = () => { clearTimeout(cardId); cardId = setTimeout(() => postcard($('#postcard')), 110); };
  const fileName = () => `눈사람-${(st.name.trim() || '엽서').replace(/[\\/:*?"<>|]/g, '')}.png`; const blob = () => new Promise((ok, no) => { postcard($('#postcard')); $('#postcard').toBlob((b) => (b ? ok(b) : no(new Error('blob'))), 'image/png'); });
  $('#open').onclick = async () => { sel = null; ui(); $('#name').value = st.name; $('#msg').value = st.msg; $('#note').textContent = ''; try { await Promise.all([document.fonts.load('40px Bagel', st.name + '눈밭우편이름없는사람'), document.fonts.load('40px Pen', st.msg || '가'), document.fonts.load('40px Gowun', '년월일키')]); } catch (e) { /* 기본 글꼴로 계속 */ } postcard($('#postcard')); $('#card').showModal(); snd.tick(); };
  $('#name').addEventListener('input', (e) => { st.name = e.target.value; dirty = true; redraw(); save(); }); $('#msg').addEventListener('input', (e) => { st.msg = e.target.value; redraw(); save(); }); $('#cardform').addEventListener('submit', (e) => { e.preventDefault(); $('#card').close(); });
  $('#name').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#msg').focus(); } });
  $('#shape').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.shape = b.dataset.v; press($('#shape'), st.shape); postcard($('#postcard')); snd.tick(); save(); });
  $('#save').onclick = async () => { try { const b = await blob(), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fileName(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); snd.shutter(); $('#note').textContent = `엽서를 저장했어요. ${$('#postcard').width}×${$('#postcard').height}`; } catch (e) { $('#note').textContent = '저장하지 못했어요. 엽서를 길게 눌러 이미지로 저장해 보세요.'; } };
  $('#share').onclick = async () => { try { await navigator.share({ files: [new File([await blob()], 'snowman.png', { type: 'image/png' })], title: st.name || '데굴데굴 눈사람' }); } catch (e) { if (e.name !== 'AbortError') $('#note').textContent = '보내기가 막혀 있어요. PNG로 저장해 주세요.'; } };
  try { if (navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })) $('#share').hidden = false; } catch (e) { /* 공유 미지원 */ }

  /* ---------- 같이 만들기 ---------- */
  const TINT = ['#d97757', '#7d9c80', '#6f8dab', '#d8a653', '#b07a92', '#5fa3a0', '#c9886a', '#8f86b8'], mates = {}, born = new Set(), nameOf = (id) => { const p = NET.who.find((x) => x.id === id); return p ? p.name : '친구'; };
  const taken = (id) => toast(`${nameOf(id)} 님이 잡고 있어요`), CW = G.W / G.k, CH = G.H / G.k, manOf = (id) => folk().find((m) => m.id === id) || null, copy = (v) => (v ? JSON.parse(JSON.stringify(v)) : null);
  const itemOf = (k) => { const [a, n] = k.slice(2).split('.'), m = manOf(a), it = m && m.items.find((x) => x.n === n); return it ? { m, it } : null; };
  /* 받은 자리와 거의 같으면 받은 값을 그대로 쓴다. 행성이 부풀 때 생기는 반올림 차이로 헛소식을 보내지 않게 */
  const same2 = (v, o) => (o && Math.abs(P.wrap(o.x - v.x, CW)) < 0.25 && Math.abs(P.wrap(o.y - v.y, CH)) < 0.25 ? Object.assign(v, { x: o.x, y: o.y }) : v);
  /* 화면의 상태를 열쇠와 값으로 펼친다. 남이 잡고 있는 것은 마지막으로 받은 값을 그대로 둔다 */
  const flat = (only) => {
    const d = {}, D = only ? {} : NET.doc, per = {}; Object.keys(D).forEach((k) => { if (k[0] === 'i' || k[0] === 'o') { const id = k.slice(2).split('.')[0]; (per[id] || (per[id] = [])).push(k); } });
    folk().forEach((m) => {
      if (only && !only(m)) return; const id = m.id, seen = new Set(); if (D['b:' + id] && ((m !== st.man && !m.touched) || !mine(m))) { d['b:' + id] = D['b:' + id]; (per[id] || []).forEach((k) => { d[k] = D[k]; }); return; }
      d['b:' + id] = same2(Object.assign({ l: m.balls.map((b) => ({ r: b.r, q: b.q, t: b.t, seed: b.seed })), n: m.name, w: m.w || NET.own, d: m.d || (m.d = today()) }, canon(m.base)), D['b:' + id]);
      m.items.forEach((i) => { if (i.p === BODY) return; if (!i.n || seen.has(i.n)) i.n = rid(); seen.add(i.n); const k = `i:${id}.${i.n}`; d[k] = i.by && D[k] ? D[k] : pick2(i); }); if (m.items.length > 1) d['o:' + id] = { l: m.items.map((i) => (i.p === BODY ? '#' : i.n)) };
    });
    if (!only) { st.yard.forEach((o) => { if (!o.id) o.id = rid(); const k = 'y:' + o.id; d[k] = D[k] && !o.mine ? D[k] : note(o); }); if (roll && !roll.ghost && roll.moved) d['y:' + roll.id] = same2(note(roll), D['y:' + roll.id]); }
    if (only || !NET.pub) d.s = { scene: st.scene, snow: st.snow }; return d;
  };
  const eq = (a, b) => { if (a && b && typeof a === 'object') { const x = Object.keys(a), y = Object.keys(b); return x.length === y.length && x.every((k) => eq(a[k], b[k])); } return (a === undefined ? null : a) === (b === undefined ? null : b); };
  const foreign = (k, D) => NET.pub && (k === 's' || (k[0] !== 'y' && D['b:' + k.slice(2).split('.')[0]] && D['b:' + k.slice(2).split('.')[0]].w !== NET.own));
  const share = (keepUndo) => {
    if (!NET.live || joining) return; const d = flat(), D = NET.doc, p = {}, q = {}; new Set(Object.keys(D).concat(Object.keys(d))).forEach((k) => { if (!eq(d[k], D[k]) && !foreign(k, D)) { p[k] = d[k] || null; q[k] = born.has(k) ? null : copy(D[k]); } });
    st.yard.forEach((o) => { o.mine = false; }); st.men.forEach((m) => { if (m !== st.man) m.touched = false; }); const ks = Object.keys(p); if (!ks.length) return; if (keepUndo) { born.clear(); undo.push({ f: copy(p), b: q }); if (undo.length > 80) undo.shift(); redo = []; }
    /* 한 번에 보낼 수 있는 양을 넘으면 나눠 보낸다 */
    if (ks.length <= 250) NET.push(p); else for (let i = 0; i < ks.length; i += 250) { const part2 = {}; ks.slice(i, i + 250).forEach((k) => { part2[k] = p[k]; }); NET.push(part2); }
  };
  /* 같이 만들 때의 되돌리기: 내가 바꾼 것만, 그 뒤로 남이 손대지 않은 것만 */
  const back = (from, to) => {
    const h = from.pop(), p = {}, q = {}; let skip2 = 0; for (const k in h.f) { if (!eq(NET.doc[k], h.f[k]) || (NET.holds[k] && NET.holds[k] !== NET.me)) { skip2++; continue; } p[k] = h.b[k]; q[k] = h.f[k]; }
    if (Object.keys(h.f).some((k) => k[0] === 'b' && !(k in p))) { toast('그 사이 친구가 쌓아서 되돌릴 수 없어요'); ui(); return; } if (!Object.keys(p).length) { toast('그 사이 친구가 바꿔서 되돌릴 수 없어요'); ui(); return; }
    to.push({ f: p, b: q }); merge(p, null); NET.push(copy(p)); snd.lift(); if (skip2) toast('친구가 바꾼 부분은 그대로 뒀어요'); ui();
  };
  /* 받은 변화를 화면의 것에 입힌다. 같은 물건은 같은 객체로 남겨 움직임이 끊기지 않는다 */
  const merge = (p, by) => {
    const ks = Object.keys(p), hops = [];
    ks.forEach((k) => {
      if (k[0] !== 'b') return; const id = k.slice(2), v = p[k], l = v && okSpot(v) && Array.isArray(v.l) ? v.l.slice(0, MAXN).map(okBall).filter(Boolean) : []; let m = manOf(id);
      if (l.length < 2) { if (!m) return; st.men = st.men.filter((x) => x !== m); if (m === st.man) { const was = st.mode; st.man = blank(m.base.x, m.base.y); sel = null; if (was === 'deco') { st.mode = 'roll'; drag = null; goal = null; newRoll(true); if (by) toast('이 눈사람은 녹았어요'); } } return; }
      if (!m) { m = blank(); m.id = id; st.men.push(m); } const n = m.balls.length; m.balls = l; if (!m.items.length) m.items = [{ p: BODY }]; Object.assign(m.base, world(v)); m.name = text(v.n, 10); m.w = text(v.w, 12); m.d = v.d | 0; stale(m); if (m === st.man) rtB.length = Math.min(rtB.length, l.length); if (by && l.length > n) hops.push(m);
    });
    ks.forEach((k) => {
      const id = k.slice(2), v = p[k];
      if (k[0] === 'y') {
        const own = roll && !roll.ghost && roll.id === id, i = st.yard.findIndex((o) => o.id === id), b = v && okLoose(v);
        if (!b) { if (own) { if (roll.held) drag = null; newRoll(true); } else if (i >= 0) st.yard.splice(i, 1); } else if (own) { if (!roll.held && !roll.fly) { roll.x = b.x; roll.y = b.y; roll.r = b.r; roll.h = 0; roll.pend = false; roll.vx = roll.vy = 0; } }
        else if (i >= 0) { const o = st.yard[i]; o.seed = b.seed; o.mine = false; o.to = { x: b.x, y: b.y, r: b.r, h: 0, spin: o.spin || 0 }; } else st.yard.push(Object.assign({ id, spin: 0, by: NET.holds[k] && NET.holds[k] !== NET.me ? NET.holds[k] : null }, b));
      } else if (k[0] === 'i') {
        const [a, n] = id.split('.'), m = manOf(a); if (!m) return; const it = m.items.find((x) => x.n === n), b = v && okItem(Object.assign({}, v, { b: Math.min(v.b, m.balls.length - 1) }), m.balls.length); if (it && drag && drag.it === it) return; stale(m);
        if (!b) { if (it) { m.items = m.items.filter((x) => x !== it); if (sel === it) sel = null; } } else if (it) { it.live = null; Object.assign(it, b); } else { const q = Object.assign({ n }, b); withMan(m, () => insert(q)); if (by) { const r = itemRt(q); r.k = 0.25; r.kv = 5; } }
      } else if (k === 's' && v) { if (T[v.scene] && v.scene !== st.scene) { st.scene = v.scene; fly.t = -4; bgDirty = true; } if ([0, 1, 2].includes(v.snow) && v.snow !== st.snow) { st.snow = v.snow; seedSnow(); } }
    });
    const changed = new Set(ks.filter((k) => k[0] === 'i' || k[0] === 'o').map((k) => k.slice(2).split('.')[0])); changed.forEach((id) => { const m = manOf(id), o = p['o:' + id] || NET.doc['o:' + id]; if (m && o && Array.isArray(o.l)) { order(m, o.l); stale(m); } });
    hops.forEach((m) => { const i = m.balls.length - 1, t = topOf(m), q = spot(m.base), at = out(q, t.tx, -t.T + m.balls[i].r); if (m === st.man) bodyRt(i).sv = 3.2; if (!q.back) { burst(at[0], at[1], 22, m.balls[i].r); snd.thump(m.balls[i].r); } });
    land0 = null; last = snap(); dirty = true; hint(); ui();
  };
  const order = (m, l) => { const at = new Map(l.map((n, i) => [n, i])), rest = m.items.filter((i) => i.p !== BODY && !at.has(i.n)); m.items = m.items.filter((i) => !rest.includes(i)).sort((a, b) => at.get(a.p === BODY ? '#' : a.n) - at.get(b.p === BODY ? '#' : b.n)); withMan(m, () => rest.forEach(insert)); };
  let joining = false, solo = null, bring = null;
  NET.ev.reset = (doc, holds, clash) => {
    const p = {}; joining = true; const fresh = NET.fresh; if (fresh) { NET.fresh = false; if (roll.held) drag = null; st.mode = 'roll'; st.men = []; st.man = blank(); st.yard = []; sel = null; drag = null; goal = null; undo = []; redo = []; wipe(); wantR = sizeFor(); if (G.R !== wantR) resize(wantR); newRoll(true); }
    /* 문서에 없는 것은 지운다. 지금 굴리는 새 눈덩이만 남긴다 */
    Object.keys(flat()).forEach((k) => { if (k !== 's' && !(k in doc) && !(roll.held && k === 'y:' + roll.id)) p[k] = null; }); Object.assign(p, doc); st.yard.forEach((o) => { o.by = null; }); folk().forEach((m) => m.items.forEach((i) => { i.by = null; }));
    if (clash && roll.fly) roll.fly = null; merge(p, null); for (const k in holds) if (holds[k] !== NET.me) NET.ev.hold(k, holds[k]); joining = false; if (clash) toast('친구가 한발 먼저 움직였어요'); if (fresh) spawn(); ui();
  };
  /* 태어나는 자리: 내 눈사람이 있으면 그 곁, 없으면 다른 눈사람들과 너무 붙지 않은 가까운 빈터 */
  const spawn = () => {
    const l = folk(), my = l.filter((m) => m.w === NET.own); wantR = sizeFor(); if (G.R !== wantR) resize(wantR); let at = my.length ? my[my.length - 1].base : null; if (!at) { const f = l[(Math.random() * l.length) | 0]; at = f ? free({ x: f.base.x + 460, y: f.base.y + 40 }, 420) : { x: 0, y: 0 }; }
    if (bring && NET.pub && !my.length) { const m = unpack(bring); m.id = rid(); m.w = NET.own; m.d = today(); m.base = { x: at.x, y: at.y }; m.touched = true; m.items = m.items.map((i) => Object.assign({}, i)); st.men.push(m); st.man = m; last = snap(); share(false); } bring = null;
    cam.x = at.x + (my.length || st.man.balls.length ? 40 : 60); cam.y = at.y - 10; if (my.length) st.man = my[my.length - 1]; land0 = null; dirty = bgDirty = true; newRoll(st.man.balls.length > 0); hint();
  };
  NET.ev.patch = (p, by) => { const f = roll.fly; if (f && (f.to.on ? p['y:' + f.to.on.id] === null : 'b:' + f.to.m.id in p)) miss(); merge(p, by); };
  NET.ev.hold = (k, id) => {
    if (k[0] === 'y') { const n = k.slice(2); if (id && !roll.ghost && roll.id === n && !roll.held && !roll.fly) { park(); st.yard[st.yard.length - 1].mine = false; newRoll(true); } const o = st.yard.find((x) => x.id === n); if (o) { o.by = id; if (!id) { const b = okLoose(NET.doc[k]); o.snap = false; if (b) o.to = Object.assign({ h: 0, spin: o.spin || 0 }, b); } } }
    else if (k[0] === 'i') { const f = itemOf(k); if (f) { const { m, it } = f; it.by = id; if (id && sel === it) { sel = null; if (drag && drag.it === it) drag = null; } if (!id && it.live) { it.live = null; const b = okItem(NET.doc[k], m.balls.length); if (b) Object.assign(it, b); } stale(m); } } dirty = true; ui();
  };
  /* 거의 동시에 잡았는데 내가 늦었을 때 */
  const lost = (k) => { const id = NET.holds[k], n = k.slice(2); if (drag) { if (drag.kind === 'roll') roll.held = false; panel.classList.remove('bin'); drag = null; } if (k[0] === 'y' && roll.id === n) { const v = NET.doc[k]; if (v) { park(); const o = st.yard[st.yard.length - 1]; o.mine = false; o.by = id; Object.assign(o, okLoose(v) || {}); } newRoll(true); } else if (k[0] === 'i') { const f = itemOf(k), b = f && okItem(NET.doc[k], f.m.balls.length); if (b) Object.assign(f.it, b, { by: id }); } if (id) taken(id); dirty = true; ui(); };
  NET.ev.denied = lost;
  NET.ev.moves = (m) => { for (const id in m) { const v = m[id], q = mates[id] || (mates[id] = { x: null }); if (v.c) q.c = v.c; q.at = performance.now();
    if (v.b) { const o = st.yard.find((x) => x.id === v.b[0]), b = okLoose({ x: v.b[1], y: v.b[2], r: v.b[4], seed: 1 }); if (o && b) { o.by = id; o.to = { x: b.x, y: b.y, h: v.b[3], r: v.b[4], spin: v.b[5] }; o.snap = !!v.b[6]; } }
    if (v.i) { const f = itemOf('i:' + v.i[0]); if (f && v.i.slice(1).every(num)) { const { m: a, it } = f; if (!it.live && it.b >= 0) withMan(a, () => detach(it)); it.by = id; it.live = v.i.slice(1); } } } };
  const stepMates = (dt) => {
    const k = 1 - Math.exp(-dt * 13); st.yard.forEach((o) => { const g = o.to; if (!g) return; const x = o.x, y = o.y, dx = P.wrap(g.x - x, G.W), dy = P.wrap(g.y - y, G.H); o.x = P.wrap(x + dx * k, G.W); o.y = P.wrap(y + dy * k, G.H); o.h = (o.h || 0) + (g.h - (o.h || 0)) * k; o.r += (g.r - o.r) * k; o.spin = (o.spin || 0) + (g.spin - (o.spin || 0)) * k; dirty = true; if (!o.snap && o.h < 3 && Math.hypot(dx, dy) * k > 0.4) stamp(x, y, o.x, o.y, o.r); if (!o.by && Math.hypot(dx, dy) < 0.4) { o.x = g.x; o.y = g.y; o.r = g.r; o.h = 0; o.to = null; } });
    folk().forEach((m) => m.items.forEach((i) => { if (!i.live) return; ['u', 'v', 's', 'r'].forEach((q, n) => { i[q] += (i.live[n] - i[q]) * k; }); dirty = true; }));
    for (const id in mates) { const q = mates[id]; if (!NET.who.some((p) => p.id === id)) { delete mates[id]; continue; } if (!q.c) continue; if (q.x === null) [q.x, q.y, q.u, q.v] = q.c; q.x = P.wrap(q.x + P.wrap(q.c[0] - q.x, CW) * k, CW); q.y = P.wrap(q.y + P.wrap(q.c[1] - q.y, CH) * k, CH); q.u += (q.c[2] - q.u) * k; q.v += (q.c[3] - q.v) * k; }
  };
  const ARROW = new Path2D('M0 0L3 21L8.4 15.6L16.4 15.2Z');
  const drawMates = (c) => {
    c.font = '14px Gowun, sans-serif'; c.textBaseline = 'middle'; const R = st.mode === 'deco' ? W - PW : W; let edge = 0;
    for (const id in mates) {
      const q = mates[id], p = NET.who.find((x) => x.id === id); if (!p || !q.c || q.x === null) continue; const o = world(q), s = spot(o), col = TINT[p.c % TINT.length], w = c.measureText(p.name).width + 18, a = aside(o, 4);
      if (a) { /* 지평선 너머 친구는 가장자리에 이름과 방향만 */ if (st.mode === 'deco' || wide > 0.5 || ++edge > 8) continue; const x = clamp(a.x, w / 2 + 26, R - w / 2 - 26), y = a.y; c.save(); c.translate(x, y); c.globalAlpha = 0.92; c.fillStyle = col; c.beginPath(); c.roundRect(-w / 2, -12, w, 24, 12); c.fill(); c.fillStyle = '#1c1a18'; c.fillText(p.name, -w / 2 + 9, 0.5); const e = Math.min(w / 2 + 12, Math.abs((w / 2 + 12) / (Math.cos(a.a) || 0.01)), Math.abs(22 / (Math.sin(a.a) || 0.01))); c.rotate(a.a); c.translate(e, 0); c.fillStyle = col; c.beginPath(); c.moveTo(7, 0); c.lineTo(-3, -6); c.lineTo(-3, 6); c.fill(); c.restore(); continue; }
      const z = out(s, q.u, q.v), x = clamp(view.ox + z[0] * view.s, 6, R - 30), y = clamp(view.oy + z[1] * view.s, 6, H - 40), flip = x + 14 + w > R;
      c.save(); c.translate(x, y); c.fillStyle = col; c.strokeStyle = '#1c1a18'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke(ARROW); c.fill(ARROW); c.beginPath(); c.roundRect(flip ? -w - 4 : 13, 19, w, 23, 11); c.fill(); c.fillStyle = '#1c1a18'; c.fillText(p.name, (flip ? -w - 4 : 13) + 9, 31); c.restore();
    }
    c.textBaseline = 'alphabetic';
  };
  /* 0.1초에 한 번, 바뀐 것만 보낸다 */
  let sent = '';
  setInterval(() => {
    if (!NET.live || document.hidden) return; const o = roll, act2 = o && !o.ghost && o.moved && (o.held || o.fly || o.pend);
    if (act2 && !NET.doc['y:' + o.id]) { born.add('y:' + o.id); NET.hold('y:' + o.id); share(false); }
    const m = {}, on = wind.x > -900, X = (wind.x - view.ox) / view.s, Y = (wind.y - view.oy) / view.s, at = (g, u, v) => { const q = canon(g); return [q.x, q.y, d1(clamp(u, -9000, 9000)), d1(clamp(v, -30000, 9000))]; };
    if (st.mode === 'deco') m.c = on ? at(st.base, X, Y) : at(st.base, 0, 0); else { const g = on && dig(X, Y); m.c = g ? at(g, 0, 0) : on ? at(cam, X, Y) : at(act2 ? o : cam, 0, 0); }
    if (act2 && NET.mine('y:' + o.id)) { const q = canon(o); m.b = [o.id, q.x, q.y, d1(o.h), d1(o.r), d3(o.spin), o.fly || o.snap ? 1 : 0]; } if (drag && drag.kind === 'item' && drag.on && drag.it.n && NET.mine(`i:${st.man.id}.${drag.it.n}`)) m.i = [st.man.id + '.' + drag.it.n, d1(drag.it.u), d1(drag.it.v), d3(drag.it.s), d3(drag.it.r)];
    const j = JSON.stringify(m); if (j !== sent) { sent = j; if (NET.who.length > 1) NET.move(m); } if (NET.holding() && !act2 && !(drag && (drag.kind === 'item' || drag.kind === 'roll')) && !pinch) NET.release();
  }, 100);

  /* 같이 만들기 창 */
  const NICK = ['눈토끼', '호빵', '군고구마', '털모자', '귤까는곰', '장갑한짝', '썰매꾼', '붕어빵', '동장군', '꽁꽁펭귄'], NK = 'snowman-nick', team = $('#team');
  let nick = ''; try { nick = (localStorage.getItem(NK) || '').slice(0, 10); } catch (e) { /* 저장 공간 없음 */ } if (!nick) { nick = NICK[(Math.random() * NICK.length) | 0]; try { localStorage.setItem(NK, nick); } catch (e) { /* 저장 공간 없음 */ } }
  const link = () => location.origin + location.pathname + '#r=' + NET.room;
  const goTo = (id) => { const q = mates[id]; team.close(); if (st.mode === 'deco') foldBox(); setWide(0); goal = q && q.x !== null ? Object.assign(world(q), { free: 1 }) : null; if (!goal) toast('아직 어디 있는지 몰라요'); };
  const roster = () => {
    const n = NET.who.length, on = NET.on, pub = NET.pub; $('#together').classList.toggle('on', on); $('#together b').textContent = on && n ? n : ''; $('#together').setAttribute('aria-label', on ? `같이 만들기, ${n}명` : '같이 만들기'); $('#t-pub').hidden = !(on && pub); $('#t-on').hidden = !on || pub; $('#t-make').hidden = on && !pub; $('#t-leave').hidden = $('#t-copy').hidden = !on || pub; if (!on) return; $('#t-link').value = link();
    $('#t-size').textContent = `지금 ${n}명, 눈사람 ${folk().length}개. 행성 한 바퀴는 ${Math.round((wantR * TAU * CM) / 100)}m예요.`;
    $('#t-state').textContent = { wait: '행성으로 가는 중이에요.', lost: '연결이 끊겨서 다시 잇고 있어요. 하던 것은 그대로 있어요.', relay: pub ? '이름을 누르면 그 사람이 있는 곳으로 가요.' : '서버가 서로의 움직임을 전해 주고 있어요.', host: NET.host === NET.me ? '사람이 많아져서 지금은 내 브라우저가 방장이에요. 이 창을 열어 두면 더 매끄러워요.' : NET.direct ? '사람이 많아져서 방장과 직접 이어져 있어요.' : '사람이 많아져서 방장이 이끌고 있어요. 나는 서버를 거쳐 이어져 있어요.' }[NET.mode] || '';
    $('#t-who').replaceChildren(...NET.who.map((p) => { const l = document.createElement('li'), b = document.createElement('button'), i = document.createElement('i'), me = p.id === NET.me; b.type = 'button'; b.disabled = me; i.style.background = TINT[p.c % TINT.length]; b.append(i, p.name + (me ? ' (나)' : '') + (NET.mode === 'host' && p.id === NET.host ? ' · 방장' : '')); b.onclick = () => goTo(p.id); l.append(b); return l; }));
  };
  let seenWho = null; NET.ev.who = () => { const now = new Map(NET.who.map((p) => [p.id, p.name])); if (seenWho && NET.live) { now.forEach((n, id) => { if (!seenWho.has(id) && id !== NET.me && seenWho.has(NET.me)) { toast(`${n} 님이 왔어요. 행성이 조금 커져요.`); snd.ding(3); } }); seenWho.forEach((n, id) => { if (!now.has(id) && now.has(NET.me) && seenWho.has(NET.me)) toast(`${n} 님이 나갔어요`); }); } seenWho = now; roster(); };
  let mode0 = 'off'; NET.ev.state = () => { if (NET.mode === 'lost' && mode0 !== 'lost') toast('연결이 잠깐 끊겼어요. 다시 잇는 중이에요.'); mode0 = NET.mode; roster(); };
  const enter = (id, first) => { if (!solo) { solo = { undo, last }; const d = JSON.parse(last); bring = d.men.find((m) => m.id === d.man) || d.men[d.men.length - 1] || null; } NET.fresh = true; seenWho = null; for (const k in mates) delete mates[k]; born.clear(); NET.start(id, nick, first); };
  const everyone = () => { history.replaceState(null, '', location.pathname + location.search); enter(null, null); };
  NET.ev.gone = () => { everyone(); toast('없어진 방이에요. 모두의 행성으로 왔어요.'); }; NET.ev.full = () => { everyone(); toast('방이 꽉 찼어요. 모두의 행성으로 왔어요.'); };
  const setNick = () => { const v = $('#t-nick').value.trim().slice(0, 10); if (v) { nick = v; try { localStorage.setItem(NK, v); } catch (e) { /* 저장 공간 없음 */ } if (NET.on) NET.nick(v); } $('#t-nick').value = nick; };
  $('#together').onclick = () => { $('#t-nick').value = nick; roster(); team.showModal(); }; $('#t-nick').addEventListener('change', setNick); $('#t-close').onclick = () => team.close(); team.addEventListener('click', (e) => { if (e.target === team) team.close(); });
  /* 비공개 행성에는 내가 만든 눈사람만 데려간다 */
  $('#t-make').onclick = () => { if (roll.fly || roll.held) return; setNick(); const id = Array.from(crypto.getRandomValues(new Uint8Array(14)), (x) => 'abcdefghijkmnpqrstuvwxyz23456789'[x & 31]).join(''); if (!roll.ghost) newRoll(true); const own = NET.own, seed = flat((m) => !NET.on || m.w === own); enter(id, seed); history.replaceState(null, '', '#r=' + id); roster(); };
  $('#t-copy').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(link()); ok = true; } catch (e) { const f = $('#t-link'); f.focus(); f.select(); try { ok = document.execCommand('copy'); } catch (er) { /* 직접 복사 */ } } $('#t-copy').textContent = ok ? '복사했어요' : '길게 눌러 복사하세요'; setTimeout(() => { $('#t-copy').textContent = '링크 복사'; }, 2200); };
  $('#t-leave').onclick = () => { everyone(); team.close(); toast('모두의 행성으로 돌아왔어요. 링크로 언제든 다시 갈 수 있어요.'); };
  const byLink = () => { const m = /^#r=([a-z0-9]{10,24})$/.exec(location.hash); if (m) { if (!(NET.on && NET.room === m[1])) enter(m[1], null); } else if (!NET.on) everyone(); };
  addEventListener('hashchange', byLink);

  /* ---------- 시작 ---------- */
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { if (s.look >= 2 && T[s.scene]) st.scene = s.scene; if ([0, 1, 2].includes(s.snow)) st.snow = s.snow; if (typeof s.msg === 'string') st.msg = s.msg.slice(0, 48); if (s.shape === 'l') st.shape = 'l'; if (s.muted) snd.mute(true); const d = clean(s.d, s.name); if (d) adopt(d); } } catch (e) { /* 저장값이 깨졌으면 새로 시작 */ }
  tab(tabName); document.body.dataset.scene = st.scene; document.body.dataset.mode = st.mode; { const l = folk(), m = st.man.balls.length ? st.man : l[l.length - 1]; if (m) { cam.x = m.base.x; cam.y = m.base.y; } } wake(); layout(); last = snap(); ui();
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (innerWidth === W && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return; layout(); }, 120); });
  if (document.fonts) document.fonts.load('20px Bagel', '이름표' + st.name).then(() => { dirty = true; folk().forEach(stale); delete thumbs['소품']; if (tabName === '소품') tab('소품'); }).catch(() => {});
  requestAnimationFrame(frame);
  NET.find().then((ok) => { if (!ok) return; $('#together').hidden = false; byLink(); });
})();
