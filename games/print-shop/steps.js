'use strict';
/* 네 공정. 모두 같은 약속을 지킨다: draw/update/down/move/up/key, hint, act(아래 버튼), ghost(손짓 안내), done, score, note
   세계 좌표는 가로 360 × 세로 430, 원점은 가운데 */
const { box, dot, poly, line, text } = Art;
const STEEL = '#cfd5d3', STEEL2 = '#aab3b1', DARK = '#2c3236';

/* ===== 1. 정렬 ===== */
function Jog(job, A) {
  const [w, h] = SIZE[job.size], k = Math.min(186 / w, 232 / h), W = w * k, H = h * k, WX = -128, FY = 172, N = 18, LIM = .95;
  const L = []; for (let i = 0; i < N; i++) L.push({ x: rnd(-1, 1) * job.spread, y: rnd(-1, 1) * job.spread, r: rnd(-.045, .045) });
  L[2].x = job.spread; L[5].x = -job.spread; L[7].y = job.spread; L[11].y = -job.spread;
  const junk = []; for (let i = 0; i < job.junk; i++) junk.push({ i: 3 + i * 5, x: -W * .3 + i * W * .3 + rnd(-6, 6), out: job.spread + rnd(15, 22), w: 38, c: ['#ffc2d8', '#cfeaff', '#fff0a8'][i % 3], t: 0 });
  const max = a => Math.max(...L.map(l => l[a])), min = a => Math.min(...L.map(l => l[a])), spread = a => max(a) - min(a);
  const x0 = WX + W / 2, y0 = FY - H / 2, per = .5 * Math.min(1, 1.1 - job.sheets / 420);
  const par = 2 * Math.ceil(Math.log(LIM / (job.spread * 2)) / Math.log(1 - per)) + 3;
  let p = { x: x0 + 52, y: y0 - 46 }, want = { ...p }, grab = null, hits = 0, over = 0, tx = false, ty = false, end = 0, combo = 0, slam = null, hold = null, idle = 0;
  const contact = () => ({ x: x0 - min('x'), y: y0 - max('y') });
  function impact(a, v) {
    const pw = clamp((v - 90) / 420, 0, 1), o = a === 'x' ? 'y' : 'x', X = a === 'x' ? WX : p.x, Y = a === 'x' ? p.y : FY; if (pw <= 0) return; hits++; A.sfx.tap(pw); A.shake(pw * 3);
    if (navigator.vibrate) navigator.vibrate(8);
    const m = a === 'x' ? min('x') : max('y'), f = 1 - per * pw * 1.25; for (const l of L) { l[a] = m + (l[a] - m) * f; l.r *= 1 - .35 * pw; } if (a === 'y') junk.forEach(j => { if (!j.t) j.out *= 1 - .3 * pw; });
    if (v > 1900) { over++; combo = 0; for (const l of L) l[o] += rnd(-1, 1) * Math.min(6, 2 + spread(o) * .4); A.sfx.scatter(); A.pop(X, Y - 20, '너무 세요! 흩어졌어요', 0); } else if (pw > .55) { combo++; A.pop(X + (a === 'x' ? 26 : 0), Y - 12, ['탁', '탁탁', '착착'][Math.min(2, Math.floor(combo / 3))], 1); } else A.pop(X + 20, Y - 12, '톡', 0);
  }
  const S = {
    name: '정렬', done: false, score: 0, note: '', get hint() { return junk.some(j => !j.t && j.out > 7) ? '삐져나온 색종이는 이면지예요. 눌러서 먼저 빼 주세요.' : '종이를 잡고 왼쪽 벽과 바닥에 탁탁 쳐서 맞추세요.'; }, act: null,
    keys: '← ↓ 키를 눌렀다 떼면 탁, 이면지는 X', get ghost() { return hits > 2 || grab ? null : [[p.x, p.y], [p.x + 26, p.y - 34], [x0, y0]]; },
    test: { L, junk, get p() { return p; }, spread, WX, FY, W, H, x0, y0, contact, get hits() { return hits; }, par, get over() { return over; } },
    down(x, y) { for (const j of junk) if (!j.t && j.out > 5 && Math.abs(x - p.x - j.x) < j.w / 2 + 9 && y < p.y - H / 2 + 12 && y > p.y - H / 2 - j.out - 16) { j.t = .001; A.sfx.pull(); A.pop(x, y - 14, '이면지 빼기', 1); return; } grab = { x: x - p.x, y: y - p.y }; want = { ...p }; slam = null; },
    move(x, y) { if (grab) want = { x: clamp(x - grab.x, x0 - 90, x0 + 110), y: clamp(y - grab.y, y0 - 110, y0 + 90) }; },
    up() { grab = null; },
    key(c, d) { if (d && (c === 'KeyX' || c === 'Enter')) { const j = junk.find(j => !j.t && j.out > 5); if (j) { j.t = .001; A.sfx.pull(); } } if (c !== 'ArrowLeft' && c !== 'ArrowDown') return; if (d) { if (!hold) hold = { c, t: 0 }; } else if (hold && hold.c === c) { slam = { a: c === 'ArrowLeft' ? 'x' : 'y', v: 380 + Math.min(1, hold.t) * 2100, t: 0 }; hold = null; } },
    update(dt) {
      for (const j of junk) if (j.t) j.t += dt; if (end) { end += dt; if (end > .55) S.done = true; p.x = lerp(p.x, x0 - min('x'), .3); p.y = lerp(p.y, y0 - max('y'), .3); return; }
      const c = contact(), old = { ...p };
      if (hold) { hold.t += dt; want = hold.c === 'ArrowLeft' ? { x: c.x + 24 + hold.t * 34, y: p.y } : { x: p.x, y: c.y - 24 - hold.t * 34 }; }
      if (slam) { const s = slam.a === 'x' ? -1 : 1; p[slam.a] += s * slam.v * dt; if ((p[slam.a] - c[slam.a]) * s >= 0) { p[slam.a] = c[slam.a]; impact(slam.a, slam.v); slam = null; want = { ...p }; } }
      else if (grab || hold) { const q = 1 - Math.exp(-dt * 38); p.x = lerp(p.x, want.x, q); p.y = lerp(p.y, want.y, q); const vx = (old.x - p.x) / dt, vy = (p.y - old.y) / dt; if (p.x <= c.x) { if (!tx) impact('x', vx); tx = true; p.x = c.x; } else if (p.x > c.x + 6) tx = false; if (p.y >= c.y) { if (!ty) impact('y', vy); ty = true; p.y = c.y; } else if (p.y < c.y - 6) ty = false; }
      else { idle += dt; p.x = Math.max(p.x, c.x); p.y = Math.min(p.y, c.y); }
      if (spread('x') < LIM && spread('y') < LIM && hits) { const stuck = junk.filter(j => !j.t).length; end = .001; S.score = clamp(Math.round(100 - over * 8 - Math.max(0, hits - par - 2) * 3 - stuck * 18), 30, 100); S.note = stuck ? `이면지 ${stuck}장이 섞였어요` : over ? `세게 쳐서 ${over}번 흩어짐` : '모서리가 한 장처럼 맞음'; A.sfx.good(); A.pop(p.x, p.y, '착!', 1); }
    },
    draw(c, V) {
      Art.mat(c, V.x0, V.y0, V.x1, V.y1); c.fillStyle = '#0003'; c.fillRect(WX - 16, FY + 16, 330, 12); c.fillRect(WX - 24, V.y0, 6, FY + 16 - V.y0);
      box(c, WX - 18, -196, 18, FY + 196 + 18, 4, STEEL); box(c, WX - 18, FY, 314, 18, 4, STEEL); c.fillStyle = STEEL2; c.fillRect(WX - 4, -192, 4, FY + 192); c.fillRect(WX, FY, 292, 4); for (let i = 0; i < 28; i++) { c.fillStyle = DARK; c.fillRect(WX + 10 + i * 10, FY + 7, .9, i % 5 ? 4 : 8); } for (let i = 1; i < 34; i++) c.fillRect(WX - 14, FY - i * 10, i % 5 ? 4 : 8, .9);
      c.save(); c.translate(p.x, p.y); const lift = clamp((contact().y - p.y) / 50, 0, 1); c.fillStyle = '#0003'; c.fillRect(-W / 2 + 5 + lift * 12, -H / 2 + 7 + lift * 14, W, H);
      const T = job.sheets / 16; for (let i = 0; i < N; i++) { const l = L[i], z = (N - 1 - i) / N * T; for (const j of junk) if (j.i === i && !(j.t > .5)) { const q = j.t * 2; c.save(); c.globalAlpha = 1 - q * q; c.translate(j.x, -H / 2 - (j.t ? 60 * q : 0)); box(c, -j.w / 2, -j.out, j.w, j.out + 40, 1, j.c); c.fillStyle = '#0006'; for (let r = 0; r < 4; r++) if (j.out > 7 + r * 7) c.fillRect(-j.w / 2 + 5, -j.out + 6 + r * 7, r % 2 ? 18 : 28, 2); c.restore(); } c.save(); c.translate(l.x + z, l.y - z * .6); c.rotate(l.r); if (i < N - 1) { c.fillStyle = i % 2 ? '#fff' : '#e9ece9'; c.fillRect(-W / 2, -H / 2, W, H); c.strokeStyle = '#8f9c98'; c.lineWidth = .7; c.strokeRect(-W / 2, -H / 2, W, H); } else { c.fillStyle = '#fff'; c.fillRect(-W / 2, -H / 2, W, H); c.drawImage(Art.cover(job.cover), -W / 2, -H / 2, W, H); } c.restore(); }
      c.restore();
      const bad = Math.max(spread('x'), spread('y')), g = clamp(1 - Math.log(bad / LIM) / Math.log(job.spread * 2 / LIM), 0, 1); box(c, 64, -205, 104, 27, 5, '#fff'); text(c, '가지런함', 72, -187, 10.5, INK.k, 'left', 'b'); box(c, 116, -195, 44, 7, 3.5, '#d5dbd9'); if (g > .02) box(c, 116, -195, 44 * g, 7, 3.5, g > .97 ? INK.c : INK.m);
    }
  }; return S;
}

/* ===== 2. 재단 ===== */
function Cut(job, A) {
  const [w, h] = SIZE[job.size], m = { L: 0, R: 0, T: 0, B: 0 }, marks = {}, BL = 30, Z = 7.2, LR = 52, LY = 132; for (const [s, mode] of job.cuts) { m[s] = Math.round(rnd(12, 17)); marks[s] = mode === 'mark'; }
  const ANG = { B: 0, R: Math.PI / 2, T: Math.PI }, vmax = lerp(3.4, 2, job.sheets / 126); let n = -1, side, mode, e, hw, yl, yr, target, ph = 'turn', t = 0, from = 0, clampT = 0, P = 0, vs = 0, drag = null, nick = 0, cutIn = false, fall = 0, waste = null, keyT = 0, held = {}, slip = 0, clickN = 0; const errs = [], scores = [];
  const rot = s => ANG[s], ext = s => s === 'R' ? w / 2 : h / 2;
  function next() { const prev = n < 0 ? null : side; n++; [side, mode] = job.cuts[n]; from = prev ? rot(prev) : 0; e = ext(side); hw = (side === 'R' ? h : w) / 2; const back = side === 'R' ? m.L : side === 'B' ? m.T : m.B; target = 2 * e + back; const d = rnd(13, 24) * (Math.random() < .5 ? -1 : 1), s = mode === 'mark' && job.skew ? Math.tan(job.skew * Math.PI / 180) * hw * (Math.random() < .5 ? -1 : 1) * rnd(.75, 1.1) : 0; yl = d - s; yr = d + s; ph = 'turn'; t = 0; P = 0; nick = 0; slip = 0; cutIn = false; clampT = 0; waste = null; drag = null; vs = 0; }
  next(); const d = () => (yl + yr) / 2, read = () => target - d();
  const lx = () => Math.min(hw - 5.5, hw), worst = () => Math.max(Math.abs(yl), Math.abs(yr));
  const lever = () => ({ x: Math.min(A.hx - 34, 206), y: lerp(-128, 74, P) });
  function moveBy(dy, x) { if (mode === 'mark' && job.skew && Math.abs(x) > 34) { if (x < 0) yl = clamp(yl + dy, -40, 40); else yr = clamp(yr + dy, -40, 40); } else { yl = clamp(yl + dy, -40, 40); yr = clamp(yr + dy, -40, 40); } const q = Math.floor(read()); if (q !== clickN) { clickN = q; A.sfx.notch(); } }
  function pull(q, dt) { const old = P; P = clamp(q, 0, 1); const v = dt > 0 ? Math.max(0, (P - old) / dt) : 0; vs = lerp(vs, v, Math.min(1, dt * 16)); const inP = P > .3 && P < .92; if (inP && P > old) { cutIn = true; A.sfx.shear(P); if (vs > vmax) { const g = Math.min(.5, (vs - vmax) * dt * .8); yl += g; yr += g; if (!slip) A.pop(0, BL - 30, '너무 빨라요! 종이가 밀려요', 0); slip += g; } } if (P >= 1) finish(); }
  function release() { if (ph === 'pull' && P < 1 && cutIn) { cutIn = false; nick++; A.pop(0, BL - 30, '멈춰서 칼자국이 남았어요', 0); } drag = null; }
  function finish() { ph = 'fall'; t = 0; P = 1; const er = worst(); errs.push(er); let s = er <= job.tol * .3 ? 100 : er <= job.tol ? lerp(100, 82, (er / job.tol - .3) / .7) : er <= job.tol * 3 ? lerp(82, 35, (er / job.tol - 1) / 2) : 20; s = clamp(s - nick * 7, 0, 100); scores.push(s); waste = { m: m[side], yl, yr, s: side }; A.sfx.cut(); A.sfx.fall(); A.shake(5); if (navigator.vibrate) navigator.vibrate(18); A.pop(0, BL + 34, er <= job.tol * .4 ? `칼같다! ${er.toFixed(1)}mm` : er <= job.tol ? `좋아요 ${er.toFixed(1)}mm` : `${er.toFixed(1)}mm 어긋남`, er <= job.tol ? 1 : 0); if (er <= job.tol) A.sfx.good(); }
  const S = {
    name: '재단', done: false, score: 0, note: '',
    get hint() { const c = `${n + 1}/${job.cuts.length} ${SIDE[side]}. `; return ph === 'pull' ? '아래로 한 번에 당기세요. 두꺼우면 천천히, 멈추면 칼자국!' : mode === 'ruler' ? c + `재단선이 없어요. 눈금을 ${target}에 맞추세요.` : c + (job.skew ? '왼쪽과 오른쪽을 따로 끌어 검은 재단선을 빨간 선에 맞추세요.' : '종이를 끌어 검은 재단선을 빨간 선에 맞추세요.'); },
    get keys() { return ph === 'pull' ? '↓ 또는 스페이스를 꾹 누르기' : '↑ ↓ 밀기' + (job.skew && mode === 'mark' ? ', ← → 돌리기' : '') + ', 스페이스로 고정'; },
    get act() { return ph === 'set' ? { label: '누름쇠 고정', on: true } : null; },
    get ghost() { if (n) return null; return ph === 'pull' && P < .05 ? [[lever().x, -128], [lever().x, 74]] : ph === 'set' && worst() > 9 ? [[0, -60], [0, -60 - Math.sign(d()) * 44]] : null; },
    test: { get s() { return { n, side, mode, ph, yl, yr, target, P, hw, slip, nick, vs, vmax }; }, errs, BL },
    press() { if (ph !== 'set') return; if (worst() > 6) { A.sfx.jam(); A.pop(0, BL - 24, mode === 'ruler' ? `눈금 ${target}까지 아직 멀어요` : '재단선이 칼에서 너무 멀어요', 0); return; } ph = 'pull'; clampT = .001; A.sfx.clamp(); A.shake(2); },
    down(x, y) { if (ph === 'set') drag = { x, y, gx: x, v: 0, t: performance.now() }; else if (ph === 'pull') drag = { y, P0: P }; },
    move(x, y) { if (!drag) return; if (ph === 'set') { const now = performance.now(), dt = Math.max(4, now - drag.t) / 1000, dy = y - drag.y; drag.v = lerp(drag.v, Math.abs(dy) / dt, .35); drag.t = now; drag.y = y; moveBy(dy * clamp(drag.v / 330, .14, .8), drag.gx); } else if (ph === 'pull') drag.want = clamp(drag.P0 + (y - drag.y) / 190, 0, 1); },
    up() { release(); },
    key(c, dn) { if (c === 'Space' || c === 'Enter') { if (dn && ph === 'set') { S.press(); held.wait = true; return; } if (!dn) held.wait = false; if (!held.wait) held.pull = dn; } else if (c === 'ArrowDown' && ph === 'pull') held.pull = dn; else held[c] = dn; if (!dn && ph === 'pull' && !held.pull) release(); if (!dn) keyT = 0; },
    update(dt) {
      t += dt; if (ph === 'turn') { if (t > (n ? .5 : .15)) { ph = 'set'; t = 0; } return; }
      if (ph === 'set') { const v = (held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0), r = (held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0); if (v || r) { keyT += dt; const q = (keyT < .25 ? 1.4 : Math.min(26, 2 + (keyT - .25) * 26)) * dt; if (v) moveBy(v * q, 0); if (r && job.skew) { yl = clamp(yl - r * q * .6, -40, 40); yr = clamp(yr + r * q * .6, -40, 40); } } }
      if (ph === 'pull') { clampT = Math.min(1, clampT + dt * 7); if (held.pull) pull(P + vmax * .8 * dt, dt); else if (drag && drag.want !== undefined) pull(lerp(P, drag.want, 1 - Math.exp(-dt * 34)) + (drag.want >= 1 ? .002 : 0), dt); else if (P > 0) P = Math.max(0, P - dt * 2.4); if (!drag && !held.pull) vs = 0; }
      if (ph === 'fall') { if (t > .8) { m[side] = 0; marks[side] = false; if (n + 1 < job.cuts.length) next(); else { S.done = true; S.score = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length); S.err = Math.max(...errs); S.note = `최대 오차 ${S.err.toFixed(1)}mm`; } } }
    },
    draw(c, V) {
      Art.mat(c, V.x0, V.y0, V.x1, V.y1); const F = Math.min(A.hx + 2, 236); c.fillStyle = '#0003'; c.fillRect(-F, BL + 26, F * 2 + 6, 10); const gr = c.createLinearGradient(0, V.y0, 0, BL); gr.addColorStop(0, '#98a4a1'); gr.addColorStop(1, '#dbe0de'); c.fillStyle = gr; c.fillRect(-F, V.y0, F * 2, BL - V.y0); c.fillStyle = '#b8c1be'; c.fillRect(-F, BL, F * 2, 26); c.strokeStyle = '#7d8a87'; c.lineWidth = .7; c.beginPath(); for (let x = -160; x <= 160; x += 20) { c.moveTo(x, V.y0); c.lineTo(x, BL); } c.globalAlpha = .4; c.stroke(); c.globalAlpha = 1;
      const pose = (G, up) => { const a = Math.atan2(yr - yl, 2 * hw), q = ph === 'turn' ? ease(Math.min(1, t / .5)) : 1; G.translate(0, BL + d()); G.rotate(a); if (ph === 'turn' && n) { G.translate(0, -e - (1 - q) * 20); G.rotate(lerp(from, rot(side), q)); } else { G.translate(0, -e + (ph === 'turn' ? -60 * (1 - q) : 0)); G.rotate(rot(side)); } };
      const cutPose = G => { G.beginPath(); G.rect(-400, V.y0 - 50, 800, BL - V.y0 + 50); G.clip(); };
      const paper = (G, th) => { G.save(); if (ph === 'fall') cutPose(G); const T = th ? clamp(job.sheets / 12, 2, 9) : 0; for (let i = T; i > 0; i -= 1.6) { G.save(); G.translate(i, i * .5); pose(G); G.fillStyle = Math.round(i / 1.6) % 2 ? '#c3cbc8' : '#f3f4f1'; G.fillRect(-w / 2 - m.L, -h / 2 - m.T, w + m.L + m.R, h + m.T + m.B); G.restore(); } pose(G); Art.sheet(G, job.cover, w, h, m, { [side]: marks[side] }); G.restore(); };
      paper(c, 1);
      if (ph === 'fall') { const q = Math.min(1, t / .55); c.save(); c.globalAlpha = 1 - q * q; c.translate(0, 8 + q * 70); c.rotate(q * .06); c.save(); c.beginPath(); c.rect(-400, BL, 800, 90); c.clip(); pose(c); Art.sheet(c, job.cover, w, h, m, { [side]: marks[side] }); c.restore(); c.restore(); }
      /* 누름쇠와 칼 */
      const cy = lerp(-26, 0, ease(clampT)); c.globalAlpha = lerp(.32, 1, clampT); box(c, -F + 8, BL - 33 + cy, F * 2 - 16, 24, 4, '#5a656a'); c.globalAlpha = 1; if (clampT > .5) { box(c, -F + 8, BL - 33, F * 2 - 16, 6, 3, '#7b878c'); for (const x of [-120, 0, 120]) dot(c, x, BL - 19, 4, '#3b4448'); }
      if (ph === 'pull' || ph === 'fall') { const q = ph === 'fall' ? clamp(1 - (t - .25) * 4, 0, 1) : P; if (q > 0) { c.save(); c.beginPath(); c.rect(-F, BL - 9, F * 2, 40); c.clip(); const yy = BL - 34 + 34 * q, sk = (1 - q) * 26; poly(c, [[-F, yy - 30], [F, yy - 30 - sk], [F, yy - sk], [-F, yy]], '#eef2f3'); poly(c, [[-F, yy - 6], [F, yy - 6 - sk], [F, yy - sk], [-F, yy]], '#93a0a6'); c.restore(); } }
      c.fillStyle = '#ff2b2b'; c.fillRect(-F, BL - .55, F * 2, 1.1); c.fillStyle = '#ff2b2b33'; c.fillRect(-F, BL - 2.5, F * 2, 5);
      /* 눈금창 */
      const scale = (x, y, W, H, u, big) => { box(c, x - W / 2 - 5, y - H / 2 - 5, W + 10, H + 10, 7, DARK); c.save(); c.beginPath(); c.roundRect(x - W / 2, y - H / 2, W, H, 4); c.clip(); c.fillStyle = '#ffe98a'; c.fillRect(x - W / 2, y - H / 2, W, H); const r = read(), a = Math.floor(r - W / 2 / u), b = Math.ceil(r + W / 2 / u); for (let i = a * 2; i <= b * 2; i++) { const mm = i / 2, X = x + (mm - r) * u, whole = i % 2 === 0, five = whole && mm % 5 === 0; if (!whole && !big) continue; c.fillStyle = INK.k; c.fillRect(X - .5, y - H / 2, five ? 1.5 : 1, five ? H * .42 : whole ? H * .28 : H * .14); if (five) text(c, String(mm), X, y + H * .36, big ? 19 : 11, INK.k, 'center', 'b'); } c.fillStyle = INK.m; c.fillRect(x - .9, y - H / 2, 1.8, H); c.restore(); poly(c, [[x - 6, y - H / 2 - 5], [x + 6, y - H / 2 - 5], [x, y - H / 2 + 3]], INK.m); };
      if (mode === 'ruler') { scale(0, LY + 6, 304, 66, 17, 1); if (ph === 'set') { box(c, -74, LY - 64, 148, 24, 12, INK.m); text(c, `맞출 눈금 ${target}`, 0, LY - 47.5, 13, '#fff', 'center', 'b'); } }
      else {
        scale(0, -190, 116, 24, 9);
        for (const s of [-1, 1]) { const X = s * Math.min(86, A.hx - 60), mx = s * (hw - 5.5); line(c, [[mx, BL + 3], [X, LY - LR]], '#ffffffaa', 1.6); dot(c, X + 3, LY + 6, LR + 5, '#0004'); dot(c, X, LY, LR + 5, DARK); c.save(); c.beginPath(); c.arc(X, LY, LR, 0, TAU); c.clip(); c.fillStyle = '#c9d1ce'; c.fillRect(X - LR, LY - LR, LR * 2, LR * 2); c.translate(X, LY); c.scale(Z, Z); c.translate(-mx, -BL); if (ph !== 'turn') paper(c, 0); c.fillStyle = '#ff2b2b'; c.fillRect(mx - 9, BL - .1, 18, .2); c.fillStyle = '#ff2b2b44'; c.fillRect(mx - 9, BL - job.tol, 18, job.tol * 2); c.restore(); const v = Math.abs(s < 0 ? yl : yr); if (v <= job.tol * .4 && ph !== 'turn') { c.beginPath(); c.arc(X, LY, LR + 2.5, 0, TAU); c.strokeStyle = '#37e08d'; c.lineWidth = 4; c.stroke(); } if (v > 7 && ph === 'set') { const up = (s < 0 ? yl : yr) > 0; poly(c, up ? [[X - 9, LY + 34], [X + 9, LY + 34], [X, LY + 45]] : [[X - 9, LY - 34], [X + 9, LY - 34], [X, LY - 45]], INK.m); } }
      }
      if (ph === 'pull') { const q = lever(); line(c, [[q.x, -170], [q.x, 100]], '#0004', 9); line(c, [[q.x, -170], [q.x, q.y]], DARK, 11); if (P > .02) { const f = clamp(vs / vmax, 0, 1.4) / 1.4; box(c, q.x - 40, q.y - 26, 7, 52, 3.5, '#0006'); box(c, q.x - 40, q.y + 26 - 52 * f, 7, 52 * f, 3.5, f > .714 ? '#ff3b30' : '#37e08d'); c.fillStyle = '#fff'; c.fillRect(q.x - 42, q.y + 26 - 52 * .714, 11, 1.6); } Art.knob(c, q.x, q.y, 23, true); }
    }
  }; return S;
}

/* ===== 3. 타공 ===== */
function Punch(job, A) {
  const h = SIZE[job.size][1], k = Math.min(1, 250 / h), W = h * k, pitch = 9.4, holes = Math.floor((W - 12) / pitch), span = (holes - 1) * pitch, SY = -52, SH = 25, u = SH / job.cap, PY = 168;
  let gx = rnd(9, 17) * (Math.random() < .5 ? -1 : 1), ph = 'guide', t = 0, left = job.sheets, n = 0, nf = 0, P = 0, drag = null, jams = 0, rounds = 0, held = {}, keyT = 0, off = 0, gs = 0; const par = Math.ceil(job.sheets / (job.cap * .8));
  const lim = 1.2, lever = () => ({ x: Math.min(A.hx - 32, 196), y: lerp(-150, -8, P) }), margin = s => (W - span) / 2 + s * gx, pileH = q => q * Math.min(u, 118 / job.sheets);
  function lock() { if (ph !== 'guide') return; if (Math.abs(gx) > 5.5) { A.sfx.jam(); A.pop(0, SY - 34, '끝 구멍이 종이 밖으로 나가요', 0); return; } off = Math.abs(gx); gs = clamp(100 - Math.max(0, off - .45) * 14, 25, 100); A.sfx.clamp(); A.pop(0, SY - 34, off < .5 ? '한가운데!' : `${off.toFixed(1)}mm 치우침`, off < lim); ph = 'peel'; t = 0; }
  function letGo() { if (ph !== 'peel' || !drag || !drag.on) return; drag = null; if (n < Math.min(3, left)) { n = nf = 0; return; } rounds++; if (n > job.cap) { jams++; A.sfx.jam(); A.shake(4); A.pop(0, SY + 40, `${n}매는 안 들어가요!`, 0); ph = 'jam'; t = 0; } else { A.sfx.slide(); if (n >= job.cap * .85 && n < left + 1) A.pop(0, SY + 40, `${n}매 딱 좋아요`, 1); ph = 'fly'; t = 0; } }
  function press(q) { const o = P; P = clamp(q, 0, 1); if (P > o + .01) A.sfx.ratchet(); if (P >= 1) { A.sfx.punch(); A.shake(6); if (navigator.vibrate) navigator.vibrate(22); for (let i = 0; i < 16; i++) A.chip(-span / 2 + rnd(0, span), SY + 22, '#fff'); ph = 'out'; t = 0; left -= n; drag = null; held.pull = false; } }
  const S = {
    name: '타공', done: false, score: 0, note: '',
    get hint() { return ph === 'guide' ? '종이를 좌우로 끌어 양쪽 여백 숫자를 똑같이 맞추세요.' : ph === 'peel' || ph === 'jam' ? `아래 종이를 꾹 눌러 덜어 내고, ${job.cap}매를 넘기 전에 떼세요.` : '손잡이를 아래로 끝까지 당기세요. 철컥!'; },
    get keys() { return ph === 'guide' ? '← → 옮기기, 스페이스로 고정' : ph === 'lever' ? '↓ 또는 스페이스를 꾹 누르기' : '스페이스를 꾹 눌렀다 떼기'; }, get act() { return ph === 'guide' ? { label: '이 위치로 고정', on: true } : null; },
    get ghost() { return drag || rounds > 1 ? null : ph === 'guide' ? [[0, SY + 40], [-Math.sign(gx) * 50, SY + 40]] : ph === 'peel' ? [[0, PY - pileH(left) / 2], [0, PY - pileH(left) / 2]] : ph === 'lever' ? [[lever().x, -150], [lever().x, -8]] : null; },
    test: { get s() { return { gx, ph, left, n, P, jams, rounds, par, cap: job.cap }; }, PY, SY },
    press: lock,
    down(x, y) { if (ph === 'guide') drag = { x, v: 0, t: performance.now() }; else if (ph === 'peel') { if (y > 0) { drag = { on: true }; t = 0; n = nf = 0; } else A.pop(0, 60, '아래 종이 더미를 꾹 누르세요', 0); } else if (ph === 'lever') drag = { y, P0: P }; },
    move(x, y) { if (!drag) return; if (ph === 'guide') { const now = performance.now(), dt = Math.max(4, now - drag.t) / 1000, dx = x - drag.x; drag.v = lerp(drag.v, Math.abs(dx) / dt, .35); drag.t = now; drag.x = x; const o = Math.floor(gx); gx = clamp(gx + dx * clamp(drag.v / 300, .16, 1), -24, 24); if (Math.floor(gx) !== o) A.sfx.notch(); } else if (ph === 'lever' && drag.y !== undefined) drag.want = clamp(drag.P0 + (y - drag.y) / 125, 0, 1); },
    up() { if (ph === 'peel') letGo(); else drag = null; },
    key(c, dn) { if (c === 'Space' || c === 'Enter') { if (dn && ph === 'guide') { lock(); held.wait = true; return; } if (!dn && held.wait) { held.wait = false; return; } if (held.wait) return; if (ph === 'peel') { if (dn && !drag) { drag = { on: true }; t = 0; n = nf = 0; } if (!dn) letGo(); return; } held.pull = dn; } else if (c === 'ArrowDown') held.pull = dn; else { held[c] = dn; if (!dn) keyT = 0; } },
    update(dt) {
      t += dt;
      if (ph === 'guide') { const r = (held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0); if (r) { keyT += dt; gx = clamp(gx + r * dt * (keyT < .25 ? 2 : Math.min(28, 3 + keyT * 20)), -24, 24); } }
      if (ph === 'peel' && drag && drag.on) { const o = Math.floor(nf); nf = Math.min(left, nf + dt * Math.min(24, 8 + t * 14) * (.8 + job.cap / 60)); n = Math.floor(nf + .001); if (n !== o) A.sfx.riff(n); }
      if (ph === 'jam' && t > .75) { ph = 'peel'; n = nf = 0; } if (ph === 'fly' && t > .3) { ph = 'lever'; t = 0; P = 0; drag = null; }
      if (ph === 'lever') { if (held.pull) press(P + dt * 3.4); else if (drag && drag.want !== undefined) press(lerp(P, drag.want, 1 - Math.exp(-dt * 34)) + (drag.want >= 1 ? .01 : 0)); else P = Math.max(0, P - dt * 4); }
      if (ph === 'out') { P = Math.max(0, 1 - t * 4); if (t > .42) { n = nf = 0; if (left > 0) { ph = 'peel'; t = 0; } else { S.done = true; const rs = clamp(100 - jams * 14 - Math.max(0, rounds - jams - par) * 6, 20, 100); S.score = Math.round(gs * .45 + rs * .55); S.note = jams ? `${jams}번 걸림, ${rounds}번에 나눠 뚫음` : `${rounds}번에 나눠 뚫음`; } } }
    },
    draw(c, V) {
      Art.mat(c, V.x0, V.y0, V.x1, V.y1); const MW = Math.min(A.hx - 6, 172), stack = (x, y, q, punched, U = u) => { const H = Math.max(1.5, q * U); c.fillStyle = '#fdfdfb'; c.fillRect(x - W / 2, y - H, W, H); c.fillStyle = '#c4ccc9'; const st = Math.max(U, 2.1); for (let i = st; i < H; i += st) c.fillRect(x - W / 2, y - i, W, .7); c.fillStyle = COVER_EDGE(job.cover); c.fillRect(x - W / 2, y - H, W, Math.min(2.4, H)); if (punched) { c.fillStyle = '#1d2124cc'; for (let i = 0; i < holes; i++) c.fillRect(x - gx - span / 2 + i * pitch - 2, y - H, 4, H); } };
      /* 기계 몸통 */
      c.fillStyle = '#0003'; c.beginPath(); c.roundRect(-MW + 4, -196, MW * 2, 206, 14); c.fill(); box(c, -MW, -204, MW * 2, 130, 14, '#dfe3e0'); box(c, -MW, -204, MW * 2, 40, 14, '#eff1ee'); box(c, -MW, -22, MW * 2, 24, 8, '#8b9693'); c.fillStyle = DARK; c.fillRect(-MW + 6, -76, MW * 2 - 12, 56);
      box(c, -MW + 14, -190, 132, 24, 4, INK.m); text(c, `한 번에 최대 ${job.cap}매`, -MW + 80, -173.5, 13, '#fff', 'center', 'b');
      const pd = ph === 'lever' || ph === 'out' ? P : 0; for (let i = 0; i < holes; i++) { const x = -span / 2 + i * pitch; c.fillStyle = '#707c7a'; c.fillRect(x - 3, -152, 6, 80); c.fillStyle = '#c8d0ce'; c.fillRect(x - 2.1, -120 + pd * 24, 4.2, 48 + pd * 24); } c.fillStyle = '#4d585b'; c.fillRect(-MW + 6, -156, MW * 2 - 12, 9); box(c, -MW + 10, -134 + pd * 24, MW * 2 - 20, 14, 3, '#5f6b6e');
      const slotY = SY + 30;
      if (ph === 'guide') { c.fillStyle = '#0003'; c.fillRect(-W / 2 + 6, PY - 2, W + 4, 8); stack(0, PY, left, 0, Math.min(u, 90 / job.sheets)); stack(gx, slotY, Math.min(6, job.sheets)); c.globalAlpha = .55; for (let i = 0; i < holes; i++) { const x = -span / 2 + i * pitch; c.fillStyle = Math.abs(x - gx) > W / 2 - 2 ? '#ff3b30' : INK.k; c.fillRect(x - 2, slotY - 8, 4, 8); } c.globalAlpha = 1; const ok = Math.abs(gx) < .5; for (const s of [-1, 1]) { const pin = s * span / 2, ed = gx + s * W / 2, v = (ed - pin) * s; c.fillStyle = ok ? '#0b8f55' : INK.k; box(c, s * (MW - 34) - 24, 14, 48, 30, 6, ok ? '#37e08d' : '#fff'); text(c, Math.max(0, v).toFixed(1), s * (MW - 34), 35, 17, INK.k, 'center', 'b'); line(c, [[pin, slotY + 3], [pin, slotY + 13], [ed, slotY + 13], [ed, slotY + 3]], ok ? '#37e08d' : '#fff', 1.6); } text(c, '양쪽 여백(mm)', 0, 34, 12, '#fff', 'center', 'b'); }
      const pileTop = PY - pileH(left);
      if (ph !== 'guide') {
        const U = Math.min(u, 118 / job.sheets), rest = ph === 'out' ? left : left - n; c.fillStyle = '#0003'; c.fillRect(-W / 2 + 6, PY - 2, W + 4, 8); if (rest > 0) stack(0, PY, rest, 0, U);
        if (n > 0 || ph === 'fly') { const by = PY - rest * U; if (ph === 'peel') { const gap = 12 + Math.sin(t * 40) * .5; c.save(); stack(0, by - gap, n); c.restore(); box(c, -34, by - gap - n * u - 36, 68, 28, 6, n > job.cap ? '#ff3b30' : n >= job.cap * .8 ? '#37e08d' : '#fff'); text(c, `${n}매`, 0, by - gap - n * u - 15, 18, n > job.cap ? '#fff' : INK.k, 'center', 'b'); }
          if (ph === 'jam') { const q = Math.sin(Math.min(1, t / .5) * Math.PI); stack(Math.sin(t * 50) * 3 * (1 - t), lerp(by - 12, slotY + 24, q), n); }
          if (ph === 'fly') stack(gx * 1, lerp(by - 12, slotY, easeOut(Math.min(1, t / .28))), n); if (ph === 'lever') stack(gx, slotY, n); if (ph === 'out') stack(gx + ease(Math.min(1, t / .42)) * (V.x1 + W), slotY, n, 1); }
        c.fillStyle = '#ffffff'; text(c, left > 0 ? `남은 종이 ${Math.max(0, ph === 'out' ? left : left - (ph === 'peel' ? 0 : n))}매` : '타공 끝', 0, PY + 24, 12, '#fff', 'center', 'b');
        if (ph === 'peel') { line(c, [[-MW + 8, slotY - SH], [-MW + 8, slotY]], INK.y, 2.4); line(c, [[-MW + 4, slotY - SH], [-MW + 14, slotY - SH]], INK.y, 2); line(c, [[-MW + 4, slotY], [-MW + 14, slotY]], INK.y, 2); }
      }
      const q = lever(), hot = ph === 'lever'; if (hot) { line(c, [[q.x, -160], [q.x, 6]], '#0003', 8); } line(c, [[Math.min(MW, q.x) - 4, -112], [q.x, q.y]], DARK, 11); Art.knob(c, q.x, q.y, hot ? 23 : 17, hot);
    }
  }; return S;
}
const COVER_EDGE = id => ({ intro: '#ffd21a', team: '#0d9d63', noodle: '#1b2a63', folio: '#ff5b35', recipe: '#f0b3b1', exam: '#d8232a', plan: '#1259a8', swing: '#8edbe4', catpark: '#ffd21a', final: '#dfe3e2', talk: '#e3176f', thesis: '#5d1026' })[id];

/* ===== 4. 스프링 ===== */
function Coil(job, A) {
  const [w, h] = SIZE[job.size], k = Math.min(1, 262 / h), W = h * k, pitch = 11.4, n = Math.floor((W - 8) / pitch), x0 = -(n + 1) * pitch / 2, EY = 62, need = coilFor(job), T = thick(job), GEAR = 44, over = 2;
  const cols = Object.keys(COIL), other = pickOne(cols.filter(c => c !== job.coil)), si = COIL_MM.indexOf(need), opts = [[need, job.coil, 'ok'], [COIL_MM[Math.max(0, si - 1)], job.coil, 'small'], [COIL_MM[si + 1], job.coil, 'big'], [need, other, 'color']].sort(() => Math.random() - .5); if (si === 0) opts.splice(opts.findIndex(o => o[2] === 'small'), 1);
  const zones = []; for (let i = 0; i < job.tight; i++) { const a = Math.floor(n * (job.tight === 1 ? .5 : .28 + i * .4) + rnd(-2, 2)); zones.push([a, a + 4]); } const tight = p => zones.some(z => p > z[0] - .6 && p < z[1]);
  let ph = 'pick', picked = null, pen = 0, why = '', p = -.4, rate = 0, hot = 0, skips = 0, lock = 0, drag = null, held = {}, t = 0, spin = 0, last = 0, endE = 0, wantD = 0; const lim = () => tight(p) ? 7.5 : 17;
  const R = () => 9 + (picked ? picked[0] : need) * .62;
  function choose(i) { if (ph !== 'pick') return; const o = opts[i]; if (!o) return; if (o[2] === 'ok') { picked = o; ph = 'roll'; t = 0; A.sfx.good(); A.tray(null); A.pop(0, -30, '딱 맞는 스프링', 1); } else { pen += 14; why = o[2] === 'color' ? '색 착각' : '굵기 착각'; A.sfx.jam(); A.pop(0, -30, o[2] === 'small' ? '너무 가늘어요. 종이가 안 넘어가요' : o[2] === 'big' ? '너무 굵어요. 헐렁거려요' : `손님은 ${COIL[job.coil][0]}을 골랐어요`, 0); A.trayBad(i); } }
  function roll(d, dt) { if (lock > 0) return; const old = p; p = clamp(p + d, -.4, n + over + 2.6); const v = dt > 0 ? (p - old) / dt : 0; rate = lerp(rate, Math.max(0, v), Math.min(1, dt * 13)); spin += p - old; if (Math.floor(p) !== last) { last = Math.floor(p); A.sfx.coil(clamp(p / n, 0, 1)); } hot = p > .8 && p < n && rate > lim() ? hot + dt : 0; if (hot > .09) { hot = 0; skips++; A.sfx.skip(); A.shake(4); A.pop(clamp(x0 + p * pitch, -110, 110), EY + 46, tight(p) ? '뻑뻑한 곳은 살살!' : '너무 빨라 코가 빠졌어요', 0); p = Math.max(0, p - 3); rate = 0; lock = .4; wantD = 0; } }
  function snip() { if (ph !== 'roll' || p < n) return; ph = 'end'; t = 0; endE = Math.abs(p - n - over); A.sfx.snip(); A.pop(110, EY - 40, endE < .35 ? '딱 두 바퀴!' : p < n + over ? '조금 짧아요' : '조금 길어요', endE < .7); }
  const S = {
    name: '스프링', done: false, score: 0, note: '', opts, choose, press: snip,
    get hint() { return ph === 'pick' ? `두께 ${T}mm. 2mm 이상 넉넉한 것 중 가장 가는 ${COIL[job.coil][0]} 스프링은?` : p >= n ? '두 바퀴 더 나온 표시에 맞춰 끝을 자르세요.' : tight(p + 1.5) ? '노란 구멍은 뻑뻑해요. 천천히!' : '스프링을 아래로 쓸어내려 감으세요. 드르륵!'; },
    get keys() { return ph === 'pick' ? '숫자 키로 고르기' : p >= n ? '↓ 더 감기, ↑ 되감기, 스페이스로 자르기' : '↓ 꾹 눌러 감기, 뻑뻑한 곳은 톡톡'; }, get act() { return ph === 'roll' && p >= n - .01 ? { label: '끝 자르기', on: true } : null; },
    get ghost() { return ph === 'roll' && p < 5 && !drag ? [[0, EY - 8], [0, EY + 70]] : null; },
    test: { get s() { return { ph, p, n, rate, lim: lim(), skips, need, tight: tight(p), over }; }, opts, EY },
    down(x, y) { drag = { y }; wantD = 0; }, move(x, y) { if (drag && ph === 'roll') { wantD += (y - drag.y) / GEAR; drag.y = y; } }, up() { drag = null; },
    key(c, dn) { if (dn && /^(Digit|Numpad)[1-4]$/.test(c)) choose(+c.slice(-1) - 1); if ((c === 'Space' || c === 'Enter') && dn) { if (ph === 'roll' && p >= n) snip(); return; } held[c] = dn; if (!dn) held.t = 0; },
    start() { A.tray(opts, choose); },
    update(dt) {
      t += dt; if (lock > 0) lock -= dt; if (ph === 'roll') { if (held.ArrowDown || held.ArrowUp) { held.t = (held.t || 0) + dt; const v = p >= n - .3 ? 2.2 : Math.min(13, 3 + held.t * 14); roll((held.ArrowDown ? v : -v) * dt, dt); } else { const q = wantD * (1 - Math.exp(-dt * 30)); wantD -= q; roll(q, dt); } }
      if (ph === 'end' && t > .75) { S.done = true; S.score = clamp(Math.round(100 - pen - skips * 7 - Math.max(0, endE - .3) * 9), 15, 100); S.note = [why, skips && `코 빠짐 ${skips}번`].filter(Boolean).join(', ') || '한 코도 안 빠짐'; }
    },
    draw(c, V) {
      Art.mat(c, V.x0, V.y0, V.x1, V.y1); const r = R(), hy = EY - 9, yc = hy + r, col = COIL[(picked || [0, job.coil])[1]][1], end = p, show = ph !== 'pick', from = Math.max(p - n - 5, -14);
      const top = EY - w * k; c.fillStyle = '#0003'; c.fillRect(-W / 2 + 7, top + 8, W, EY - top + 1); if (show) Art.coil(c, x0, pitch, yc, r, Math.max(from, ph === 'end' ? .2 : from), end, col, false, 3.4, spin);
      const TT = clamp(job.sheets / 13, 2, 9); for (let i = TT; i > 0; i -= 1.5) { c.fillStyle = Math.round(i / 1.5) % 2 ? '#c6cecb' : '#f7f7f4'; c.fillRect(-W / 2, top + i, W, EY - top); }
      c.save(); c.translate(0, EY); c.rotate(-Math.PI / 2); c.drawImage(Art.cover(job.cover), 0, -W / 2, w * k, W); c.restore(); c.fillStyle = '#ffffff30'; c.fillRect(-W / 2, EY - 17, W, 17);
      for (let i = 1; i <= n; i++) { const x = x0 + i * pitch, z = zones.some(q => i > q[0] && i <= q[1]); if (z) dot(c, x, hy, 5.2, INK.y); dot(c, x + (z ? (i % 2 ? 1 : -1) : 0), hy, 2.9, '#101518'); }
      if (show) { Art.coil(c, x0, pitch, yc, r, Math.max(from, ph === 'end' ? .2 : from), end, col, true, 3.4, spin); const tx = x0 + p * pitch, ty = yc - r * Math.cos(p * TAU); if (ph === 'roll') { dot(c, tx, ty, 4.4, INK.m); const f = clamp(rate / lim(), 0, 1.3) / 1.3, X = clamp(tx, -140, 140); box(c, X - 24, yc + r + 16, 48, 7, 3.5, '#0006'); if (f > .03) box(c, X - 24, yc + r + 16, 48 * f, 7, 3.5, f > .62 ? '#ff3b30' : '#37e08d'); c.fillStyle = '#fff'; c.fillRect(X - 24 + 48 / 1.3, yc + r + 14, 1.6, 11); if (p > n - 3) { const ex = x0 + (n + over) * pitch; line(c, [[ex, yc - r - 24], [ex, yc + r + 8]], INK.m, 2); poly(c, [[ex - 7, yc - r - 32], [ex + 7, yc - r - 32], [ex, yc - r - 22]], INK.m); } } }
      if (ph === 'end') { const q = easeOut(Math.min(1, t / .3)); for (const s of [-1, 1]) { c.save(); c.translate(s * (n * pitch / 2 + 22) + s * (1 - q) * 40, yc + 8); c.scale(s, 1); c.rotate(-.35); box(c, 0, -16, 60, 9, 4, INK.c); box(c, 0, 5, 60, 9, 4, INK.c); c.save(); c.rotate((1 - q) * .3); poly(c, [[-22, -3], [4, -14], [4, 2]], '#c5cdcf'); c.restore(); poly(c, [[-22, 1], [4, -3], [4, 13]], '#98a3a6'); dot(c, 6, -1, 5, DARK); c.restore(); } }
      if (ph === 'pick') { box(c, -78, 96, 156, 40, 8, '#fff'); text(c, '책 두께', -64, 121, 13, INK.k, 'left', 'b'); text(c, `${T}mm`, 66, 123, 20, INK.m, 'right', 'b'); }
    }
  }; return S;
}
const STEP = [Jog, Cut, Punch, Coil];
