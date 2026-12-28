'use strict';
/* 네 가지 공정. env: { px(), wide, touch, calm, hint(), mood(), lose(sec) }  shop: 지금 작업대 위 악기 상태 */
const Steps = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RING = 2.5;
  function makeShop(job) {
    const I = INST[job.inst], off = new Map(job.off), R = rng((job.id || Math.random() * 1e6 | 0) * 77 + 5);
    const s = { I, job, str: I.f.map((_, i) => ({ i, on: !(job.broke || []).includes(i), c: off.has(i) ? off.get(i) : (R() - 0.5) * job.tol * 0.5, bad: off.has(i) || (job.broke || []).includes(i), st: off.has(i) || (job.broke || []).includes(i) ? 'none' : 'ok', loose: 0, sag: 0, stretch: 0, pulled: 0, pen: 0, t: 99, vol: 0, ph: 0, amp: 0 })), ang: I.f.map((_, i) => i * 1.3), br: job.steps.includes('bridge') ? [...job.br] : [0, 0], dirt: null, bare: false };
    if (job.steps.includes('clean')) s.dirt = makeDirt(I); s.anjs = () => I.anj ? s.str.map((q, i) => Art.anjY(I, i) - clamp(q.c, -95, 95)) : null; return s;
  }
  function pluck(shop, i, vol = 1, add = 0) { const s = shop.str[i]; if (!s.on) return; s.t = 0; s.vol = vol; Sound.pluck(shop.I, i, s.c + add, vol); if (s.stretch > 0.5) { const d = s.stretch * 0.36; s.stretch -= d; s.sag += d; } }
  function vibrate(shop, dt, calm) { for (const s of shop.str) { s.t += dt; s.amp = s.on && s.t < RING ? (calm ? 0.9 : 3.4) * s.vol * Math.exp(-s.t * 1.5) : 0; s.ph += dt * (70 + s.i * 6); } }
  /* 바늘: 튕긴 직후엔 흔들리다가 자리를 잡는다 */
  const wob = t => 16 * Math.exp(-t * 7) * Math.sin(t * 40 + 1);
  const needle = c => Math.abs(c) < 1 ? '딱 맞아요' : c < 0 ? `${Math.round(-c)}만큼 낮음` : `${Math.round(c)}만큼 높음`;
  const curve = (c, tol) => 100 - 36 * Math.pow(Math.abs(c) / tol, 1.1);

  /* ---------- 지판 닦기 ---------- */
  function makeDirt(I) { const f = I.fb, nx = I.anj ? 14 : 8, ny = 28, R = rng(33), c = document.createElement('canvas'); c.width = Math.ceil(f.w1); c.height = Math.ceil(f.y1 - f.y0); const m = document.createElement('canvas'); m.width = nx; m.height = ny; const d = { nx, ny, c, m, hp: new Float32Array(nx * ny), max: new Float32Array(nx * ny), R: I.anj ? 80 : 31 }; for (let i = 0; i < nx * ny; i++) d.max[i] = d.hp[i] = d.R * (R() < 0.14 ? 3.6 : 1.9); d.paint = () => { const g = c.getContext('2d'), mg = m.getContext('2d'), im = mg.createImageData(nx, ny); for (let i = 0; i < nx * ny; i++) im.data[i * 4 + 3] = 255 * Math.min(1, d.hp[i] / d.max[i] * 1.1); mg.putImageData(im, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height); g.save(); g.translate(f.w1 / 2, -f.y0); Art.dust(g, I, 1); g.restore(); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true; g.drawImage(m, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }; d.paint(); return d; }
  function clean(shop, env) {
    const I = shop.I, f = I.fb, d = shop.dirt, w = f.w1; let x = w * 0.2, y = f.y0 + 90, on = false, off = [0, 0], tot = 0, cross = 0, snd = 0, dirty = false, anc = [x, y]; const keys = new Set(); shop.bare = true;
    const left = () => { let a = 0, b = 0; for (let i = 0; i < d.hp.length; i++) { a += d.hp[i]; b += d.max[i]; } return a / b; };
    function rub(nx, ny) {
      nx = clamp(nx, -w / 2, w / 2); ny = clamp(ny, f.y0, f.y1); const dx = nx - x, dy = ny - y, L = Math.hypot(dx, dy); if (L < 0.5) return; const al = Math.abs(dy) / L, pw = 0.3 + 0.7 * al * al, n = Math.ceil(L / 12);
      const ax = nx - anc[0], ay = ny - anc[1], q = Math.hypot(ax, ay); if (q > 18) { tot += q; cross += q * (1 - (ay / q) ** 2); anc = [nx, ny]; }
      for (let k = 1; k <= n; k++) { const cx = x + dx * k / n, cy = y + dy * k / n; for (let j = 0; j < d.ny; j++) { const qy = f.y0 + (j + 0.5) * (f.y1 - f.y0) / d.ny - cy; if (Math.abs(qy) > d.R) continue; for (let i = 0; i < d.nx; i++) { const qx = -w / 2 + (i + 0.5) * w / d.nx - cx, r = Math.hypot(qx, qy) / d.R; if (r < 1) d.hp[j * d.nx + i] = Math.max(0, d.hp[j * d.nx + i] - L / n * pw * (1.35 - r)); } } }
      x = nx; y = ny; dirty = true; snd += L; if (snd > 46) { snd = 0; Sound.rub(al); }
    }
    return {
      view: () => ({ x: -Math.max(I.fb.w1, 150) / 2 - 24, y: f.y0 - 34, w: Math.max(I.fb.w1, 150) + 48, h: f.y1 - f.y0 + 62, rot: env.wide }), done: false,
      hint: () => tot > 200 && cross / tot > 0.4 ? '나뭇결을 거슬렀어요. 줄 방향으로 길게 문지르세요.' : '천을 잡고 줄 방향으로 길게 문질러 때를 벗기세요.',
      down(a, b) { on = true; off = env.touch ? [0, 0] : [x - a, y - b]; if (Math.hypot(off[0], off[1]) > d.R * 1.3 || env.touch) { off = [0, 0]; x = clamp(a, -w / 2, w / 2); y = clamp(b, f.y0, f.y1); } anc = [x, y]; }, move(a, b) { if (on) rub(a + off[0], b + off[1]); }, up() { on = false; }, key(k, v) { v ? keys.add(k) : keys.delete(k); }, leave() { on = false; keys.clear(); },
      tick(dt) {
        if (this.done) return; const v = 640 * dt, kd = env.wide ? { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, 0], ArrowDown: [-1, 0] } : { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }; for (const k of keys) if (kd[k]) rub(x + kd[k][0] * v * 0.5, y + kd[k][1] * v);
        if (dirty) { d.paint(); dirty = false; } if (left() < 0.035) { d.hp.fill(0); d.paint(); shop.dirt = null; shop.bare = false; const cr = tot ? cross / tot : 0; this.score = Math.round(clamp(100 - Math.max(0, cr - 0.12) * 95, 30, 100)); this.note = `결 따라 ${Math.round((1 - cr) * 100)}%`; this.done = true; }
      },
      draw(g) { if (this.done) return; const W = I.anj ? 74 : 40, H = I.anj ? 54 : 34; g.save(); g.translate(x, y); g.rotate(on ? 0.06 : -0.08); g.fillStyle = 'rgba(16,26,60,.4)'; Art.rr(g, -W + 3, -H + 8, W * 2, H * 2, 12); g.fill(); g.fillStyle = '#ffd34d'; g.strokeStyle = Art.INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-W, -H + 6); g.quadraticCurveTo(0, -H - 8, W, -H + 4); g.quadraticCurveTo(W + 6, 0, W - 4, H); g.quadraticCurveTo(0, H - 8, -W + 5, H + 3); g.quadraticCurveTo(-W - 7, 0, -W, -H + 6); g.fill(); g.stroke(); g.strokeStyle = 'rgba(160,96,0,.6)'; g.beginPath(); g.moveTo(-W * 0.6, -H * 0.4); g.quadraticCurveTo(-W * 0.1, 0, -W * 0.5, H * 0.6); g.moveTo(W * 0.1, -H * 0.6); g.quadraticCurveTo(W * 0.4, 0, W * 0.2, H * 0.6); g.stroke(); g.strokeStyle = '#fff'; g.setLineDash([6, 5]); g.strokeRect(-W + 9, -H + 11, W * 2 - 18, H * 2 - 20); g.setLineDash([]); g.restore(); },
      meter: () => ({ mode: 'wind', lab: ['뿌연', '말끔'], lo: 0.93, hi: 1, on: true, p: 1 - 2 * left(), name: Math.round((1 - left()) * 100) + '%', txt: '닦은 지판' }), at: () => [x, y], left, test: { cells: d },
    };
  }

  /* ---------- 줄 갈기 ---------- */
  function restring(shop, env) {
    const I = shop.I, job = shop.job, list = [...job.broke], hard = job.id === 0 || job.id > 3; let k = 0, i, ph, ex, ey, on = false, off = [0, 0], slot = false, turns = 0, lastA = null, spin = 0, snapT = 0, cool = 0, tickN = 0, hold = false, kt = 0, pen = 0, kslot = 0, pens = [], notes = [], msg = ''; const NEED = 4.2, lo = job.tol > 9 ? 0.64 : job.tol > 6 ? 0.67 : 0.7, hi = 0.84;
    const st = { done: false, tray: null }, T = () => turns / NEED, nx = q => Art.nx(I, q), yB = I.nutY + 130;
    function begin() { i = list[k]; ph = 'pick'; pen = 0; msg = ''; slot = false; turns = 0; kslot = I.n - 1; ex = Math.min(134, I.nutW / 2 + 62); if (I.anj) ex = 60; ey = I.nutY + 74; const near = [...Array(I.n).keys()].filter(q => q !== i).sort((a, b) => Math.abs(a - i) - Math.abs(b - i)).slice(0, 2); st.tray = [i, ...near].sort((a, b) => a - b).map(q => ({ i: q, note: I.note[q], sub: `왼쪽 ${q + 1}번째`, w: I.w[q], col: I.col[q] })); st.trayNew = true; }
    st.choose = q => { if (ph !== 'pick') return; if (q === i) { Sound.good(); ph = 'thread'; shop.str[i].bare = true; st.tray = null; st.trayNew = true; msg = ''; } else { pen += 12; Sound.no(); env.mood('ouch'); msg = '그 줄은 멀쩡해요. 왼쪽부터 세어 빈 홈을 찾으세요.'; } };
    function cross(x) { let b = 0; for (let q = 1; q < I.n; q++) if (Math.abs(nx(q) - x) < Math.abs(nx(b) - x)) b = q; if (Math.abs(x - nx(b)) > Math.max(13, I.nutW / (I.n - 1) * 0.55)) return -1; return b; }
    function pull(x, y) {
      if (slot === false && ey > I.nutY && y <= I.nutY) { const t = (ey - I.nutY) / Math.max(0.01, ey - y), b = cross(ex + (x - ex) * t); if (b === i) { slot = true; Sound.slot(); msg = ''; } else { if (b >= 0 && cool <= 0) { pen += 8; cool = 0.7; Sound.no(); msg = '옆줄 홈이에요. 비어 있는 홈으로 지나가야 해요.'; } ex = clamp(x, -165, 165); ey = I.nutY + 7; return; } }
      if (slot && y > I.nutY + 26) { slot = false; } ex = clamp(x, -170, 170); ey = clamp(y, 6, I.nutY + 120); const p = I.posts[i]; if (slot && Math.hypot(ex - p[0], ey - p[1]) < 17) { [ex, ey] = p; ph = 'wind'; on = false; lastA = null; Sound.slot(); msg = ''; }
    }
    function crank(d) { if (d < 0) d *= T() > 0.05 ? 0.6 : 0; turns = Math.max(0, turns + d / 6.283); spin += d; shop.ang[i] += d * 0.6; tickN += Math.abs(d); if (tickN > 0.55) { tickN = 0; Sound.tick(T() * 12); } if (T() >= 1) burst(); }
    function burst() { pen += 22; Sound.strain(0); Sound.snap(); env.mood('ouch'); env.lose(3); turns = 0; on = hold = false; snapT = 0.9; msg = '너무 감아서 끊어졌어요. 새 줄로 다시 감으세요.'; }
    function settle() { if (T() < lo || ph !== 'wind') return; const over = T() > hi, s = shop.str[i]; if (over) pen += 12; s.on = true; s.bare = false; s.c = -(60 + (over ? -20 : (hi - T()) * 250)); s.stretch = 26 + (12 - job.tol) * 2; s.st = 'none'; Sound.strain(0); pens.push(clamp(100 - pen, 20, 100)); notes.push(over ? '조금 셌어요' : pen ? '걸었어요' : '한 번에 걸었어요'); pluck(shop, i, 0.8); if (++k < list.length) begin(); else { st.score = Math.round(pens.reduce((a, b) => a + b, 0) / pens.length); st.note = notes[notes.length - 1]; st.done = true; st.tray = null; st.trayNew = true; } }
    Object.assign(st, {
      view: () => ({ x: -172, y: -8, w: 344, h: I.nutY + 108, rot: false }),
      hint: () => msg || (ph === 'pick' ? '끊어진 줄을 고르세요. 왼쪽부터 세면 돼요.' : ph === 'thread' ? slot ? '이제 줄 끝을 반짝이는 줄감개 구멍에 꽂으세요.' : '줄 끝을 잡고 비어 있는 홈으로 끌어올리세요.' : T() < lo ? '큰 손잡이를 시계 방향으로 돌려 감으세요.' : T() <= hi ? '지금이에요. 손을 떼세요!' : '너무 팽팽해요. 손을 떼세요!'),
      down(x, y, sx, sy) { if (ph === 'thread') { if (Math.hypot(x - ex, y - ey) < 70 || env.touch) { on = true; const lift = env.touch ? 34 / env.px() : 0; off = Math.hypot(x - ex, y - ey) < 60 ? [ex - x, ey - y] : [0, -lift]; } } else if (ph === 'wind' && snapT <= 0) { on = true; lastA = Math.atan2(sy, sx); } },
      move(x, y, sx, sy) { if (!on) return; if (ph === 'thread') pull(x + off[0], y + off[1]); else if (ph === 'wind') { if (Math.hypot(sx, sy) < 16) return; const a = Math.atan2(sy, sx); let d = a - lastA; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; lastA = a; crank(clamp(d, -0.7, 0.7)); } },
      up() { if (!on) return; on = false; if (ph === 'wind') settle(); }, leave() { on = false; if (hold) { hold = false; settle(); } },
      key(key, v, rep) { if (ph === 'pick') { return; } if (ph === 'thread') { if (!v) return; if (key === 'ArrowLeft') kslot = Math.max(0, kslot - 1); if (key === 'ArrowRight') kslot = Math.min(I.n - 1, kslot + 1); ex = nx(kslot); ey = I.nutY + 30; if (!rep && ['Enter', 'Space', 'ArrowUp'].includes(key)) { pull(ex, I.nutY - 12); if (slot) pull(...I.posts[i]); } return; } if (['Space', 'ArrowUp', 'ArrowRight', 'Enter'].includes(key)) { if (v && snapT <= 0 && !rep) { hold = true; kt = 0; } if (!v && hold) { hold = false; settle(); } } },
      tick(dt) { cool -= dt; if (snapT > 0) snapT -= dt; if (hold) { kt += dt; crank((5 + Math.min(4, kt * 2)) * dt); } if (ph === 'wind') Sound.strain((on || hold) && T() > hi - 0.08 ? clamp((T() - hi + 0.08) * 5, 0, 1) : 0); },
      draw(g, t) {
        if (st.done) return; const w = I.w[i], col = I.col[i], x = nx(i), p = I.posts[i], pulse = env.calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 6); if (ph === 'pick') { if (!hard) ring(g, x, I.nutY, 11, pulse); return; }
        if (ph === 'thread') { if (!slot && (!hard || on)) ring(g, x, I.nutY, 11, pulse); if (slot) ring(g, p[0], p[1], 17, pulse); const pts = slot ? [[x, yB], [x, I.nutY], [ex, ey, (x + ex) / 2 + 10, (I.nutY + ey) / 2 + 12]] : [[x, yB], [ex, ey, x + (ex - x) * 0.3, ey + 46]]; Art.line(g, pts, w, col); g.fillStyle = '#e2492f'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(ex, ey, 9, 0, 7); g.fill(); g.stroke(); return; }
        if (snapT > 0) return; const s = Math.max(0, 1 - T() / 0.5) * 26; Art.line(g, [[x, yB], [x, I.nutY, x + s, I.nutY + 60], [p[0], p[1], (x + p[0]) / 2 + s, (I.nutY + p[1]) / 2]], w, T() > hi ? '#ff6a4d' : col);
      },
      over(g, W, H) { /* 화면 가운데 큰 손잡이 */ if (ph !== 'wind' || st.done) return; const R = Math.min(W, H) * 0.31, a = spin - Math.PI / 2; g.save(); g.translate(W / 2, H / 2); g.lineCap = 'round'; g.strokeStyle = 'rgba(16,26,60,.55)'; g.lineWidth = 30; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); g.strokeStyle = T() > hi ? '#ff6a4d' : T() >= lo ? '#3fe08f' : '#ffd34d'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + Math.min(1, T()) * 6.283); g.stroke(); const hx = Math.cos(a) * R, hy = Math.sin(a) * R; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(hx, hy); g.stroke(); g.fillStyle = '#fff'; g.strokeStyle = Art.INK; g.lineWidth = 3; g.beginPath(); g.arc(hx, hy, 21, 0, 7); g.fill(); g.stroke(); g.save(); g.translate(hx, hy); g.rotate(a + Math.PI / 2); g.fillStyle = '#e2492f'; g.beginPath(); g.moveTo(9, 0); g.lineTo(-4, -8); g.lineTo(-4, 8); g.fill(); g.restore(); g.restore(); },
      meter: () => ph === 'wind' ? { mode: 'wind', lab: ['느슨', '팽팽'], lo, hi, on: true, p: clamp(T() * 2 - 1, -1, 1), ok: T() >= lo && T() <= hi, name: I.note[i], txt: T() < lo ? '더 감아요' : T() <= hi ? '알맞아요' : '너무 세요' } : { mode: 'wind', lab: ['느슨', '팽팽'], lo, hi, on: false, p: -1, name: ph === 'pick' ? '?' : I.note[i], txt: ph === 'pick' ? '끊어진 줄' : '걸고 있는 줄' },
      test: { get ph() { return ph; }, get i() { return i; }, get T() { return T(); }, get end() { return [ex, ey]; }, get slot() { return slot; }, lo, hi },
    }); begin(); return st;
  }
  function ring(g, x, y, r, p) { g.strokeStyle = '#ffd34d'; g.lineWidth = 4; g.globalAlpha = 0.55 + p * 0.45; g.beginPath(); g.arc(x, y, r + p * 4, 0, 7); g.stroke(); g.globalAlpha = 1; }

  /* ---------- 브릿지 ---------- */
  function bridging(shop, env) {
    const I = shop.I, tol = shop.job.tol, b = shop.br, w = I.brW / 2 + (I.id === 'violin' ? 14 : 10) + 36, stt = ['none', 'none']; let side = 0, on = false, lx = 0, t = 99, hold = 0, kt = 0;
    const cc = I.id === 'hae' ? 0.2 : 0.3, idx = s => s ? I.n - 1 : 0, ring = () => { const q = shop.str[idx(side)]; t = 0; if (q.on) { q.t = 0; q.vol = 0.9; Sound.pluck(I, idx(side), 1200 + b[side], 0.8); } };
    function shift(d) { b[side] = clamp(b[side] + d, -75, 75); b[1 - side] = clamp(b[1 - side] + d * cc, -75, 75); stt[side] = 'none'; if (Math.abs(b[1 - side]) > tol) stt[1 - side] = 'none'; if (t > 1.2) ring(); else if (shop.str[idx(side)].on) Sound.bend(idx(side), 1200 + b[side]); }
    const good = () => stt[0] === 'ok' && stt[1] === 'ok' && Math.abs(b[0]) <= tol && Math.abs(b[1]) <= tol;
    const st = {
      done: false, view: () => ({ x: -178, y: I.brY - 130, w: 356, h: 260, rot: false }), get button() { return good() ? '브릿지 고정' : null; },
      hint: () => good() ? '양 끝이 다 맞았어요. 고정하세요.' : t > RING ? '빨간 손잡이를 잡고 위아래로 밀어 바늘을 가운데로 맞추세요.' : stt[side] === 'ok' ? '이쪽은 맞았어요. 반대쪽도 맞추세요.' : b[side] > 0 ? '높아요. 아래로 내리세요.' : '낮아요. 위로 올리세요.',
      down(x, y) { side = x > 0 ? 1 : 0; on = true; lx = y; ring(); }, move(x, y) { if (!on) return; const px = -(y - lx) * env.px(); lx = y; if (px) shift(px * (0.34 + Math.min(0.5, Math.abs(px) * 0.06))); }, up() { on = false; if (t > 0.5) ring(); }, leave() { on = false; hold = 0; },
      key(k, v, rep) { if (k === 'ArrowUp' || k === 'ArrowDown') { const d = k === 'ArrowUp' ? 1 : -1; if (v) { if (hold !== d) kt = 0; hold = d; } else if (hold === d) { hold = 0; ring(); } return; } if (!v || rep) return; if (k === 'ArrowLeft') side = 0; if (k === 'ArrowRight') side = 1; if (k === 'Enter' && good()) return st.press(); ring(); },
      press() { if (!good()) return; Sound.knock(); st.score = Math.round(b.reduce((a, e) => a + curve(e, tol), 0) / 2); st.note = `${Math.abs(b[0]).toFixed(1)} / ${Math.abs(b[1]).toFixed(1)} 차이`; b[0] = b[1] = 0; st.done = true; },
      tick(dt) { t += dt; if (hold) { kt += dt; shift(hold * dt * (5 + Math.min(45, kt * kt * 40))); } if (!on && !hold && t > 0.4 && t < 1) { const ok = Math.abs(b[side]) <= tol; if (ok && stt[side] !== 'ok') { stt[side] = 'ok'; Sound.good(side * 2); env.mood('happy'); } else if (!ok) stt[side] = 'bad'; } },
      draw(g) { if (st.done) return; Art.bridge(g, I, -b[0] * 0.45, -b[1] * 0.45, { grip: true, side }); for (const s of [0, 1]) { const c = stt[s]; if (c === 'none') continue; g.fillStyle = c === 'ok' ? '#22b573' : '#e2492f'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc((s ? 1 : -1) * w, I.brY - 60 - (s ? b[1] : b[0]) * 0.45, 12, 0, 7); g.fill(); g.stroke(); mark(g, (s ? 1 : -1) * w, I.brY - 60 - b[s] * 0.45, c); } },
      meter: () => ({ tol, on: t < RING, p: Art.pos(b[side] + wob(t)), ok: t < RING && t > 0.25 && Math.abs(b[side]) <= tol, name: side ? '오른쪽' : '왼쪽', txt: t < RING ? needle(b[side]) : '튕겨 보세요' }), test: { get side() { return side; } },
    }; return st;
  }
  function mark(g, x, y, c) { g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); if (c === 'ok') { g.moveTo(x - 5, y); g.lineTo(x - 1, y + 4); g.lineTo(x + 6, y - 4); } else { g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); } g.stroke(); }

  /* ---------- 조율 ---------- */
  function tuning(shop, env) {
    const I = shop.I, job = shop.job, tol = job.tol, S = shop.str; let sel = (S.find(s => s.bad) || S[0]).i, on = false, ly = 0, hold = 0, kt = 0, mode = 'tune', lastX = null, st0 = 0, retry = 0, warn = 0, alarmT = 0, vel = 0, moved = 0, auto = 0, showed = false, note = '';
    const cur = () => S[sel], hint1 = job.id === 1 || job.id === 2, W = Art.WOOD[job.wood], ready = () => S.every(s => s.on && s.st === 'ok');
    const lane = (i, y) => { const by = I.anj ? 700 : I.brY, k = clamp((y - I.nutY) / (by - I.nutY), 0, 1); return Art.nx(I, i) + (Art.bx(I, i) - Art.nx(I, i)) * k; };
    const spot = i => I.anj ? [Art.nx(I, i), shop.anjs()[i]] : [(I.one ? 1 : I.posts[i][0] < 0 ? -1 : 1) * I.knob, I.posts[i][1]];
    const badge = i => { if (I.anj) { const p = spot(i); return [p[0], p[1] + 32]; } const p = spot(i); return [Math.sign(p[0]) * (I.knob + (I.one ? 51 : 57)), p[1]]; };
    function pick(i, v = 1) { if (sel !== i) note = ''; sel = i; if (S[i].fell) { S[i].fell = false; Sound.knock(); } pluck(shop, i, v); }
    function turn(d) {
      const s = cur(); if (!s.on || s.fell) return; s.st = 'none'; s.moved = true; note = ''; shop.ang[sel] += d * 0.05;
      if (I.anj) s.c = clamp(s.c + d, -95, 95); else { s.c += d; if (d < 0) s.loose = Math.min(tol * 2.2, s.loose - d * job.slip); else s.loose = Math.max(0, s.loose - d * 1.2); }
      if (job.pull) for (const q of S) if (q !== s && q.on) { q.c -= d * job.pull; q.pulled += Math.abs(d * job.pull); if (q.st === 'ok' && q.pulled > tol * 0.4) { q.st = 'none'; q.pulled = 0; } }
      if (s.c > job.snap) return snap(s); if (s.t > 1.4) pluck(shop, sel, 0.8); else Sound.bend(sel, s.c);
    }
    function snap(s) { s.on = false; s.t = 99; s.pen += 26; on = false; hold = 0; Sound.strain(0); Sound.snap(); env.mood('ouch'); env.lose(5); s.fix = 1.3; note = '줄이 끊어졌어요! 새 줄로 바꾸느라 5초를 썼어요.'; }
    function release() { const s = cur(); Sound.strain(0); if (!s.on) return; if (s.loose > 0.4) { s.sag += s.loose; if (s.loose > tol * 0.4) note = '풀어서 맞춘 줄이 밀렸어요. 살짝 낮춘 다음 조여 올리세요.'; s.loose = 0; } if (s.t > 0.35) pluck(shop, sel, 0.9); }
    function sound(i, v = 1) { if (!S[i].rung) { S[i].rung = true; pluck(shop, i, v); S[i].col = Math.abs(S[i].c) <= tol ? '#7dffb6' : '#ff7a5c'; if (S.every(s => s.rung)) st0 = 0.75; } }
    function judge() {
      const out = S.filter(s => Math.abs(s.c) > tol); S.forEach(s => { s.rung = false; delete s.col; });
      if (out.length) { retry++; mode = 'tune'; out.forEach(s => { s.st = 'bad'; s.bad = true; }); sel = out[0].i; Sound.no(); env.mood('sad'); note = `${out.length === 1 ? I.note[sel] + ' 줄이' : out.length + '줄이'} 틀어졌어요. 다시 맞춰 주세요.`; return; }
      const L = S.filter(s => s.bad), a = L.reduce((p, s) => p + clamp(curve(s.c, tol) - s.pen, 0, 100), 0) / (L.length || 1), m = L.reduce((p, s) => p + Math.abs(s.c), 0) / (L.length || 1); st.score = Math.round(clamp(a - retry * 4, 0, 100)); st.note = `평균 ${m.toFixed(1)}센트 차이`; st.done = true; Sound.chord(I); S.forEach((s, i) => { s.t = -i * 0.05; s.vol = 1; });
    }
    const st = {
      done: false, view: () => mode === 'strum' ? { x: I.play[0], y: I.play[1], w: I.play[2], h: I.play[3], rot: false } : I.anj ? { x: -178, y: 326, w: 356, h: 586, rot: false } : { x: -180, y: -8, w: 360, h: I.nutY + (I.one ? 40 : 96), rot: false },
      get button() { return mode === 'tune' && ready() ? '화음 확인' : null; }, press() { if (mode === 'tune' && ready()) { mode = 'strum'; on = false; lastX = null; note = ''; Sound.tap(); } },
      hint() {
        const s = cur(); if (mode === 'strum') return I.anj ? '열두 줄을 가로질러 스르렁 쓸어 보세요.' : '줄을 가로질러 한 번에 쓸어 보세요.'; if (note) return note; if (ready()) return '모든 줄이 맞았어요. 화음을 확인하세요.'; if (s.fell) return '급하게 밀어 안족이 쓰러졌어요. 눌러서 세우세요.';
        if (!s.on) return '새 줄을 거는 중이에요…'; if (!I.anj && s.c > job.snap * 0.62) return '끊어지기 직전이에요. 당장 푸세요!'; if (s.st === 'ok') return '맞았어요. 물음표가 붙은 줄로 가세요.';
        if (s.t > RING) return I.anj ? '물음표가 붙은 안족을 잡고 위아래로 미세요. 위로 갈수록 높아져요.' : '줄감개를 누르면 튕기고, 잡고 위로 쓸면 조여요.'; if (s.stretch > 7) return '새 줄은 늘어나요. 몇 번 튕겨 길들이면서 맞추세요.';
        return s.c < 0 ? I.anj ? '낮아요. 안족을 위로 미세요.' : '낮아요. 줄감개를 위로 쓸어 조이세요.' : I.anj ? '높아요. 안족을 아래로 미세요.' : '높아요. 줄감개를 아래로 쓸어 푸세요.';
      },
      down(x, y) {
        if (mode === 'strum') { lastX = x; moved = 0; on = true; return; } let b = -1, bd = 1e9; for (let i = 0; i < I.n; i++) { const p = spot(i), dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]), d = I.anj ? Math.hypot(dx * 1.25, dy) + (S[i].st === 'ok' ? 9 : 0) : dy + (I.one ? (x < 30 ? 1e6 : 0) : Math.sign(x) !== Math.sign(p[0]) || Math.abs(x) < 54 ? 1e6 : 0); if (d < bd) { bd = d; b = i; } }
        if (I.anj ? bd < 48 : bd < 60) { const was = S[b].fell; pick(b); on = !was && S[b].on; ly = y; vel = 0; return; } b = -1; bd = 1e9; for (let i = 0; i < I.n; i++) { const d = Math.abs(lane(i, y) - x); if (d < bd) { bd = d; b = i; } } if (bd < 24) pick(b);
      },
      move(x, y) {
        if (!on) return; if (mode === 'strum') { moved += Math.abs(x - lastX); const a = Math.min(x, lastX), c = Math.max(x, lastX), hit = []; for (let i = 0; i < I.n; i++) { const l = lane(i, y); if (l >= a && l <= c) hit.push(i); } if (x < lastX) hit.reverse(); hit.forEach(i => sound(i, I.n > 6 ? 0.55 : 0.8)); lastX = x; return; }
        const d = -(y - ly); ly = y; if (!d) return; if (I.anj) { vel += Math.abs(d); if (vel > 130) { cur().fell = true; cur().pen += 6; cur().t = 99; cur().st = 'none'; on = false; Sound.knock(); return; } turn(d); } else { const p = d * env.px(); turn(p * (0.42 + Math.min(0.75, Math.abs(p) * 0.09))); }
      },
      up() { if (!on) return; on = false; if (mode === 'strum') { if (moved < 12) auto = 0.01; return; } release(); }, leave() { on = false; if (hold) { hold = 0; release(); } Sound.strain(0); },
      key(k, v, rep) {
        if (mode === 'strum') { if (v && !rep && (k === 'Space' || k === 'Enter' || k === 'ArrowRight')) auto = 0.01; return; }
        if (k === 'ArrowUp' || k === 'ArrowDown') { const d = k === 'ArrowUp' ? 1 : -1; if (v) { if (hold !== d) { kt = 0; if (cur().t > 1) pluck(shop, sel, 0.9); } hold = d; } else if (hold === d) { hold = 0; release(); } return; }
        if (!v) return; if (k === 'ArrowLeft') pick((sel + I.n - 1) % I.n); else if (k === 'ArrowRight') pick((sel + 1) % I.n); else if (!rep && k === 'Enter' && ready()) st.press(); else if (!rep) pick(sel);
      },
      tick(dt) {
        vel = Math.max(0, vel - dt * 900); if (auto) { auto += dt; const n = Math.floor(auto / 0.07); for (let i = 0; i < Math.min(n, I.n); i++) sound(i, I.n > 6 ? 0.55 : 0.8); if (n >= I.n) auto = 0; } if (st0 > 0) { st0 -= dt; if (st0 <= 0) judge(); }
        if (hold) { kt += dt; turn(hold * dt * (6 + Math.min(70, kt * kt * 60))); }
        for (const s of S) { if (s.sag > 0.01 && s.on) { const d = Math.min(s.sag, dt * (12 + s.sag * 4)); s.sag -= d; s.c -= d; Sound.bend(s.i, s.c); if (s.st === 'ok' && Math.abs(s.c) > tol) s.st = 'none'; } if (s.fix > 0) { s.fix -= dt; if (s.fix <= 0) { s.on = true; s.c = -95; s.stretch = 14; s.st = 'none'; s.bad = true; note = ''; pluck(shop, s.i, 0.8); } } }
        const s = cur(); if (mode !== 'tune' || !s.on) return; const h = I.anj ? 0 : clamp((s.c / job.snap - 0.6) / 0.4, 0, 1); warn = h; if (on || hold) { Sound.strain(h); if (h > 0) { alarmT -= dt; if (alarmT <= 0) { Sound.alarm(); alarmT = 0.4 - h * 0.28; } } if (h > 0.1) env.mood('ouch'); }
        else if (s.t > 0.4 && s.t < 1.5 && s.sag < 0.3 && !s.fell) { const ok = Math.abs(s.c) <= tol; if (ok && s.st !== 'ok') { s.st = 'ok'; s.pulled = 0; Sound.good(sel % 5); env.mood('happy'); if (!note || note[0] !== '줄') note = ''; } else if (!ok && s.st !== 'bad') { s.st = 'bad'; if (Math.abs(s.c) > tol * 2.5) env.mood('ouch'); } }
      },
      draw(g, t) {
        if (mode === 'strum' || st.done) return; const s = cur(); if (I.anj) for (let i = 0; i < I.n; i++) { const y = shop.anjs()[i]; Art.anj(g, Art.nx(I, i), y, { fell: S[i].fell, col: i === sel ? '#ffd34d' : null }); }
        for (let i = 0; i < I.n; i++) { const [x, y] = badge(i), q = S[i], r = I.anj ? 11.5 : 17; g.fillStyle = q.st === 'ok' ? '#17935c' : q.st === 'bad' ? '#d43d24' : '#fffaf0'; g.strokeStyle = i === sel ? '#ffd34d' : Art.INK; g.lineWidth = i === sel ? 4 : 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = q.st === 'none' ? Art.INK : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = q.st === 'none' ? '?' : I.note[i]; g.font = `700 ${n.length > 1 ? r * 0.92 : r * 1.12}px "Shop Text","Apple SD Gothic Neo","Noto Sans KR",sans-serif`; g.fillText(n, x, y + 1); }
        /* 돌릴 방향 화살표 */
        if (s.on && !s.fell && (on || hold || (hint1 && s.st !== 'ok'))) { const [x, y] = spot(sel), d = s.c < 0 ? -1 : 1, b = env.calm ? 0 : Math.sin(t * 7) * 4; if (Math.abs(s.c) > tol) { const Y = I.anj ? y + d * (d > 0 ? 62 + b : 30 + b) : y + d * b; g.fillStyle = '#e2492f'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, Y + d * 13); g.lineTo(x - 14, Y - d * 9); g.lineTo(x + 14, Y - d * 9); g.closePath(); g.stroke(); g.fill(); } }
        if (warn > 0.05 && s.on) { g.strokeStyle = `rgba(255,80,50,${0.35 + warn * 0.6})`; g.lineWidth = 9; g.beginPath(); g.moveTo(Art.nx(I, sel), I.nutY + 90); g.lineTo(Art.nx(I, sel), I.nutY); g.lineTo(...I.posts[sel]); g.stroke(); }
      },
      knobs(g) { for (let i = 0; i < I.n; i++) Art.knob(g, I, i, shop.ang[i], { W, sel: mode === 'tune' && i === sel, col: '#ffd34d' }); },
      meter: () => { const s = cur(), live = s.on && s.t < RING && !s.fell; return mode === 'strum' ? { tol, on: false, name: I.name, txt: '쓸어 보세요' } : { tol, on: live, p: Art.pos(s.c + wob(s.t)), ok: live && s.t > 0.2 && Math.abs(s.c) <= tol, name: I.note[sel] + ' ' + I.abc[sel], txt: live ? needle(s.c) : s.on ? '튕겨 보세요' : '끊어짐' }; },
      ref() { Sound.ref(I.f[sel]); }, test: { get sel() { return sel; }, get mode() { return mode; }, spot, ready },
    }; return st;
  }
  const make = (k, shop, env) => ({ clean, string: restring, bridge: bridging, tune: tuning })[k](shop, env);
  return { make, makeShop, vibrate, clamp };
})();
