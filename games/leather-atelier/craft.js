'use strict';
/* 네 공정. 좌표는 작업대 단위, env.S 는 화면 px / 단위 */
const Craft = (() => {
  const { max, min, abs, hypot, round, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, MM = 0.26;
  const spin = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  const KEYV = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  const room = j => { const b = j.o.box; return [b[0] - 30, b[1] - 30, b[2] + 34, b[3] + 40]; };

  /* 1. 재단: 칼은 손보다 조금 늦게 따라온다. 서두르면 모서리를 먹는다 */
  function cut(job, w, env) {
    const O = job.o, N = O.N, P = i => O.p[((i % N) + N) % N], T = i => O.t[((i % N) + N) % N], Nn = i => O.n[((i % N) + N) % N], thick = job.taps > 2, cap = thick ? 215 : 270;
    w.dev = new Float32Array(N); const b = O.box, r = Art.rng(job.id * 91 + 5), blob = []; for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2, c = Math.cos(a), s = Math.sin(a), q = 5, k = 1 / Math.pow(Math.pow(abs(c), q) + Math.pow(abs(s), q), 1 / q); blob.push([(b[0] + b[2]) / 2 + c * k * ((b[2] - b[0]) / 2 + 58 + r() * 26), (b[1] + b[3]) / 2 + s * k * ((b[3] - b[1]) / 2 + 52 + r() * 24)]); }
    const hidePath = g => { const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; g.moveTo(...m(blob[39], blob[0])); for (let i = 0; i < 40; i++) g.quadraticCurveTo(...blob[i], ...m(blob[i], blob[(i + 1) % 40])); g.closePath(); };
    const box = [b[0] - 80, b[1] - 76, b[2] + 80, b[3] + 76], wide = [b[0] - 110, b[1] - 110, b[2] + 110, b[3] + 114];
    let k = 0, x = P(0)[0], y = P(0)[1], tx = x, ty = y, on = false, slips = 0, h = Math.atan2(T(0)[1], T(0)[0]), away = 0, v = 0, msg = 0, keyed = false;
    const s = {
      kind: 0, box, minS: 0.95, maxS: 1.75, get focus() { return [x, y]; }, get k() { return k; }, get pos() { return [x, y]; }, get slips() { return slips; },
      get progress() { return min(1, k / N); }, get count() { return `${Math.floor(k / N * 100)}% 잘랐어요`; }, get hint() { return k ? on || keyed ? '' : '이어서 자르려면 아무 데나 대고 밀어 주세요.' : env.touch ? '화면 아무 데나 대고 밀면 칼이 따라 움직여요. 흰 선을 따라가세요.' : '누른 채 끌어 흰 선을 따라가세요. 키보드는 스페이스로 전진, ← → 로 방향.'; },
      down() { on = true; tx = x; ty = y; }, up() { on = false; }, press() {},
      move(dx, dy) { if (!on) return; tx += dx / env.S; ty += dy / env.S; const d = hypot(tx - x, ty - y); if (d > 80) { tx = x + (tx - x) * 80 / d; ty = y + (ty - y) * 80 / d; } },
      update(dt) {
        if (s.done) { away = min(1, away + dt * 1.5); Sound.cut(0); return; }
        const go = env.held.has(' ') || env.held.has('ArrowUp'); keyed = go; let nx = x, ny = y;
        if (go) { const t = T(round(k) + 3); h += ((env.held.has('ArrowRight') ? 1 : 0) - (env.held.has('ArrowLeft') ? 1 : 0)) * 2.7 * dt; h = spin(h, Math.atan2(t[1], t[0]), min(1, 2.4 * dt)); nx += Math.cos(h) * 118 * dt; ny += Math.sin(h) * 118 * dt; tx = nx; ty = ny; }
        else if (on) { let vx = (tx - x) * 13, vy = (ty - y) * 13; const l = hypot(vx, vy); if (l > cap) { vx *= cap / l; vy *= cap / l; } nx += vx * dt; ny += vy * dt; if (l > 26) h = spin(h, Math.atan2(vy, vx), min(1, 11 * dt)); }
        const step = hypot(nx - x, ny - y); v = lerp(v, step / max(dt, 1e-3) / cap, 0.3); Sound.cut(on || go ? clamp(v, 0, 1) : 0);
        if (step < 1e-4) return;
        const parts = Math.ceil(step / 3), x0 = x, y0 = y;
        for (let q = 1; q <= parts; q++) {
          x = lerp(x0, nx, q / parts); y = lerp(y0, ny, q / parts); let best = 1e9, bi = k; const lo = max(0, round(k) - 14), hi = min(N, round(k) + 8);
          for (let i = lo; i <= hi; i++) { const p = P(i), d = hypot(x - p[0], y - p[1]); if (d < best) { best = d; bi = i; } }
          if (best > 24) { slips++; const p = P(round(k)); x = tx = p[0]; y = ty = p[1]; h = Math.atan2(T(round(k))[1], T(round(k))[0]); on = false; env.held.clear(); Sound.slip(); env.pop(x, y, '칼이 미끄러졌어요', false); return; }
          for (let i = round(k) + 1; i <= bi; i++) { const p = P(i), n = Nn(i); w.dev[i % N] = clamp((x - p[0]) * n[0] + (y - p[1]) * n[1], -24, 24); }
          if (bi > k) k = bi;
          if (k >= N - 1) { w.dev[0] = (w.dev[1] + w.dev[N - 1]) / 2; finish(); return; }
        }
        msg -= dt; if (msg <= 0 && abs(w.dev[round(k) % N]) > 9) { env.pop(x, y, '선에서 벗어났어요', false); msg = 1.6; }
      },
      draw(g) {
        const c = job.skin;
        if (s.done) { env.layer(g, 'piece', w.id + 'cut', wide, q => Art.piece(q, job, w, {})); if (away >= 1) return; g.save(); g.globalAlpha = 1 - away; g.translate(0, -away * away * 190); env.layer(g, 'hide', w.id + 'off', wide, q => Art.leather(q, () => { q.beginPath(); hidePath(q); Art.poly(q, O, w); }, c, box, 1)); g.restore(); return; }
        env.layer(g, 'hide', w.id + 'hide', wide, q => {
          for (const [d, a] of [[12, 0.12], [6, 0.16]]) { q.save(); q.translate(d * 0.5, d); q.fillStyle = `rgba(4,16,13,${a})`; q.beginPath(); hidePath(q); q.fill(); q.restore(); }
          q.save(); q.translate(0, 3); q.fillStyle = Art.mix('#c79a6a', c, 0.25); q.beginPath(); hidePath(q); q.fill(); q.restore(); Art.leather(q, () => { q.beginPath(); hidePath(q); }, c, box);
        });
        g.lineJoin = g.lineCap = 'round'; const line = (a, e, f) => { g.beginPath(); for (let i = a; i <= e; i++) { const q = f(i); i === a ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); } g.stroke(); }, K = round(k);
        g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 16; line(K, N, P); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3.4; line(K, N, i => [P(i)[0] + 0.6, P(i)[1] + 1]); g.strokeStyle = '#fff'; g.lineWidth = 2.4; line(K, N, P);
        if (K > 0) { const E = i => Art.edgeAt(O, w, i); g.strokeStyle = '#f0d3ab'; g.lineWidth = 5.4; line(0, K, i => [E(i)[0] + 0.8, E(i)[1] + 1.2]); g.strokeStyle = '#0d1512'; g.lineWidth = 3.2; line(0, K, E); }
        if (K < 3) { const q = P(12), a = Math.atan2(T(12)[1], T(12)[0]); g.save(); g.translate(q[0], q[1]); g.rotate(a); g.strokeStyle = Art.THREAD; g.lineWidth = 6; g.beginPath(); g.moveTo(-6, -13); g.lineTo(8, 0); g.lineTo(-6, 13); g.moveTo(12, -13); g.lineTo(26, 0); g.lineTo(12, 13); g.stroke(); g.restore(); }
        g.save(); g.translate(x, y); g.rotate(h); if (!on && !keyed) g.translate(-3, -4); Art.tool.knife(g); g.restore();
      },
    };
    function finish() { let m = 0; for (const d of w.dev) m += abs(d); m /= N; s.score = clamp(round(100 - max(0, m - 1.2) * 9 * job.hard - slips * 4), 0, 100); s.note = `평균 오차 ${(m * MM).toFixed(1)}mm${slips ? `, 미끄러짐 ${slips}번` : ''}`; s.done = true; Sound.cut(0); }
    return s;
  }

  /* 2. 타공: 첫 날을 마지막 구멍에 겹치고 박자에 맞춰 탁, 탁 */
  function punch(job, w, env) {
    const S = job.s, p = S.L / job.n, B = job.beat, need = job.taps; w.holes = []; w.scars = []; w.ten = null;
    let ideal = 0, pos = 0, teeth = 6, wob = 0, hit = 0, beat = 0, errs = [], anim = 0, depth = 0, moveIn = 1, total = 0, side = 1, down = null; const log = [];
    const place = () => { const left = max(2, Math.ceil((S.L - ideal) / p - 0.3) + 1), t = S.turn(ideal, ideal + p * 5); teeth = min(left, t < 0.4 ? 6 : t < 1.1 ? 4 : 3); side = env.rand() < 0.5 ? -1 : 1; if (ideal === 0) side = 1; pos = ideal + side * (job.jit * (0.6 + env.rand() * 0.6)); hit = 0; errs = []; moveIn = env.calm ? 1 : 0; };
    const s = {
      kind: 1, box: job.o.box, minS: 1.25, maxS: 1.7, free: true, action: '탁', get count() { return `${w.holes.length}/${job.n + 1}구멍`; }, get focus() { const q = S.at(clamp(pos + p * (teeth - 1) / 2, 0, S.L)), b = job.o.box; return [lerp((b[0] + b[2]) / 2, q[0], 0.75), q[1] - 84]; }, get progress() { return clamp(ideal / S.L, 0, 1); }, get err() { return pos - ideal; }, get beatLeft() { return hit ? B - beat : null; }, get busy() { return moveIn < 1; }, get dir() { return S.dir(clamp(pos, 0, S.L)); },
      get hint() { return hit ? need > 2 ? '두꺼운 가죽이에요. 고리가 줄 때마다 탁, 탁.' : '고리가 줄어들면 한 번 더 탁.' : log.length ? '' : env.touch ? '밀어서 첫 날을 주황 고리에 맞추고 탁 버튼을 누르세요.' : '끌거나 방향키로 첫 날을 주황 고리에 맞추고, 스페이스로 탁.'; },
      down(x, y) { if (hit) { s.press(); down = null; } else down = [x, y, 0, performance.now()]; },
      move(dx, dy) { if (!down || hit) return; down[2] += hypot(dx, dy); if (down[2] < 4) return; const d = s.dir; pos = clamp(pos + (dx * d[0] + dy * d[1]) / env.S * 0.75, ideal - 34, ideal + 34); },
      up() { if (down && down[2] < 7 && performance.now() - down[3] < 320 && !hit) s.press(); down = null; },
      press() { if (s.done || moveIn < 0.6) return; anim = 1; if (!hit) { hit = 1; beat = 0; depth = 0.4; Sound.chisel(0, false); env.buzz(6); return; } errs.push(abs(beat - B)); hit++; beat = 0; const deep = hit >= need; depth = deep ? 1 : 0.7; Sound.chisel(hit - 1, deep); env.buzz(deep ? 18 : 8); env.kick(deep ? 5 : 2); if (deep) drive(); },
      update(dt) {
        anim = max(0, anim - dt * 6); if (moveIn < 1) moveIn = min(1, moveIn + dt * 5); if (s.done) return;
        if (!hit) for (const k in KEYV) if (env.held.has(k)) { const d = s.dir, q = KEYV[k][0] * d[0] + KEYV[k][1] * d[1]; if (abs(q) > 0.3) pos = clamp(pos + Math.sign(q) * 24 * dt, ideal - 34, ideal + 34); }
        if (hit) { beat += dt; if (beat > B * 1.95) { errs.push(B); Sound.chisel(1, true); anim = 1; drive(true); } }
      },
      draw(g) {
        env.layer(g, 'piece', w.id + 'hole' + log.length, room(job), q => Art.piece(q, job, w, { crease: 1 })); if (s.done) return;
        const a = S.at(ideal), q = S.at(clamp(pos, 0, S.L)), e = S.at(clamp(pos + p * (teeth - 1), 0, S.L)), an = Math.atan2(e[1] - q[1], e[0] - q[0]);
        g.lineWidth = 2.6; g.strokeStyle = '#fff'; g.beginPath(); g.arc(a[0], a[1], 9.5, 0, PI * 2); g.stroke(); g.strokeStyle = Art.THREAD; g.lineWidth = 3.4; g.beginPath(); g.arc(a[0], a[1], 7.4, 0, PI * 2); g.stroke();
        for (let i = 0; i < teeth; i++) { const u = pos + i * p; if (u > S.L + 3 || u < 0) continue; const t = S.at(u); g.fillStyle = i ? 'rgba(255,255,255,.75)' : '#fff'; g.beginPath(); g.arc(t[0], t[1], i ? 2.2 : 3.2, 0, PI * 2); g.fill(); }
        /* 연장은 가죽 바깥쪽에서 눕혀 잡는다 */
        const gap = hypot(e[0] - q[0], e[1] - q[1]) / max(1, teeth - 1), lift = hit ? 0 : 7 + (1 - moveIn) * 40, sw = anim; g.save(); g.translate(q[0], q[1]); g.rotate(an); if (Math.cos(an) < -0.3) g.scale(1, -1); g.globalAlpha = 0.35 + 0.65 * moveIn; Art.tool.chisel(g, teeth, gap || p, lift); const mw = (teeth - 1) * gap / 2; g.translate(mw, -136 - lift - (1 - sw) * 34); Art.tool.mallet(g, -(1 - sw) * 0.22); g.restore();
        if (hit) { const c = S.at(clamp(pos + p * (teeth - 1) / 2, 0, S.L)), f = clamp(1 - beat / B, -0.4, 1); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(c[0], c[1], 30, 0, PI * 2); g.stroke(); g.strokeStyle = abs(f) < 0.24 ? '#ffd24a' : Art.THREAD; g.lineWidth = 6; g.beginPath(); g.arc(c[0], c[1], max(6, 30 + f * 46), 0, PI * 2); g.stroke(); }
      },
    };
    function drive(late) {
      const e = abs(pos - ideal), r = errs.reduce((a, b) => a + b, 0) / errs.length, a = clamp(100 - max(0, e - 1.4) * 10 * job.hard, 0, 100), b = clamp(100 - max(0, r - 0.05) * 320 * job.hard, 0, 100); log.push({ e, q: a * 0.62 + b * 0.38, ok: b > 55 });
      const q = S.at(clamp(pos, 0, S.L)); env.pop(q[0], q[1], late ? '박자를 놓쳤어요' : e > 5 ? pos > ideal ? '간격이 벌어졌어요' : '간격이 좁아졌어요' : b < 55 ? '박자가 흔들렸어요' : e < 2 && b > 85 ? '딱 맞아요' : '좋아요', !late && e <= 5 && b >= 55);
      for (let i = 0; i < teeth; i++) { const u = pos + i * p; if (u > S.L + p * 0.3) break; if (i === 0 && w.holes.length) { if (e > 2) w.scars.push(clamp(u, 0, S.L)); } else w.holes.push(clamp(u, 0, S.L)); }
      ideal = w.holes[w.holes.length - 1]; if (S.L - ideal < p * 0.7) { const m = log.reduce((t, l) => t + l.e, 0) / log.length; s.score = round(log.reduce((t, l) => t + l.q, 0) / log.length); s.note = `간격 오차 ${(m * MM).toFixed(1)}mm, 박자 ${log.filter(l => l.ok).length}/${log.length}번 맞음`; s.done = true; hit = 0; } else place();
    }
    place(); return s;
  }

  /* 3. 새들스티치: 오른손, 왼손 번갈아 당긴다. 방향을 되돌리거나 손을 떼면 한 땀이 잠긴다 */
  function sew(job, w, env) {
    const S = job.s, H = w.holes, n = H.length - 1; w.ten = []; let side = 1, T = 0, peak = 0, ox = 0, on = false, lx = 0, pulse = 0, streak = 0, last = 0, good = 0, kd = false, vis = 0, sewn = 0; const L = () => clamp(env.W * 0.29, 84, 150);
    const lock = t => { const bw = job.bw, d = abs(t - 1), ok = d <= bw; w.ten.push(t); vis = 0; pulse = 1; last = t; good += ok; streak = ok ? streak + 1 : 0; Sound.lock(ok, streak); env.buzz(ok ? 9 : 4); const q = S.at(H[w.ten.length - 1]); if (!ok) env.pop(q[0], q[1], t < 1 ? '느슨해요' : '너무 당겼어요', false); else if (streak && streak % 6 === 0) env.pop(q[0], q[1], `고른 땀 ${streak}번째`, true); side = -side; T = peak = 0; Sound.pull(0, 0); if (w.ten.length >= n) end(); };
    function end() { s.score = round(w.ten.reduce((a, t) => a + clamp(100 - max(0, abs(t - 1) - job.bw) * 230 * job.hard, 0, 100), 0) / n); s.note = `고른 땀 ${good}/${n}`; s.done = true; }
    const s = {
      kind: 2, box: job.o.box, minS: 1.35, maxS: 1.8, free: true, get focus() { const q = S.at(H[min(w.ten.length + 1, n)]), b = job.o.box, f = clamp((env.W - 430) / 500, 0, 0.55); return [lerp(q[0], (b[0] + b[2]) / 2, f), lerp(q[1], (b[1] + b[3]) / 2, 0.45)]; }, get progress() { return w.ten.length / n; }, get count() { return `${w.ten.length}/${n}땀`; }, get side() { return side; }, get reach() { return L(); }, get T() { return T; },
      get hint() { const i = w.ten.length; return i < 3 ? env.touch ? `화면을 ${side > 0 ? '오른쪽' : '왼쪽'}으로 밀어 밝은 칸까지 당기세요. 바로 반대로 밀면 다음 땀이에요.` : `${side > 0 ? '오른쪽' : '왼쪽'}으로 끌어 밝은 칸에서 놓거나 되돌리세요. 키보드는 ${side > 0 ? '→' : '←'} 를 누르다 떼기.` : ''; },
      down(x) { on = true; ox = lx = x; T = peak = 0; }, press() {},
      move(dx, dy, x) { if (!on || s.done) return; const v = side * (x - ox) / L(); Sound.pull(clamp(abs(dx) / 14, 0, 1), clamp(v, 0, 1.4)); lx = x; if (v < 0) { if (peak < 0.28) ox = x; } T = max(0, min(1.6, v)); if (T > peak) peak = T; else if (peak >= 0.28 && peak - T > 7 / L()) { ox = ox + side * peak * L(); lock(peak); } },
      up() { on = false; if (s.done) return; if (T >= 0.28) lock(max(T, peak)); else T = peak = 0; Sound.pull(0, 0); },
      update(dt) { pulse = max(0, pulse - dt * 5); vis += (T - vis) * min(1, dt * 30); if (s.done || on) { if (on) Sound.pull(0, 0); return; } const key = side > 0 ? 'ArrowRight' : 'ArrowLeft'; if (env.held.has(key)) { kd = true; T = min(1.6, T + dt * 1.75); Sound.pull(0.6, T); } else if (kd) { kd = false; if (T >= 0.28) lock(T); else T = 0; Sound.pull(0, 0); } },
      draw(g) {
        const lg = env.layer(g, 'piece', w.id + 'sew', room(job), q => { Art.piece(q, job, w, {}); sewn = w.ten.length; }); if (sewn < w.ten.length) { while (sewn < w.ten.length) { Art.stitch(lg, S.at(H[sewn]), S.at(H[sewn + 1]), job.thread, w.ten[sewn]); sewn++; } env.layer(g, 'piece', w.id + 'sew', room(job), () => {}); } if (s.done) return; const i = w.ten.length, a = S.at(H[i]), b = S.at(H[i + 1]), l = L() / env.S, bw = job.bw, y = b[1], x = b[0];
        /* 당김 칸 */
        g.save(); for (const sd of [side]) { const c = x + sd * l; g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.roundRect(c - l * bw, y - 54, l * bw * 2, 108, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(c - l * bw, y - 54, 3, 108); g.fillRect(c + l * bw - 3, y - 54, 3, 108); } g.restore();
        if (i < 3 && T < 0.2) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; for (const u of [0.42, 0.56]) { const c = x + side * l * u; g.beginPath(); g.moveTo(c - side * 8, y - 13); g.lineTo(c + side * 5, y); g.lineTo(c - side * 8, y + 13); g.stroke(); } }
        /* 이번 땀은 당길수록 납작해진다 */
        Art.stitch(g, a, b, job.thread, min(0.98, 0.25 + vis * 0.75));
        const tail = (sd, t) => { const nx = x + sd * l * t, ny = y + (sd === side ? 0 : 26), sag = max(0, 1 - t) * 60 + (sd === side ? 0 : 16), hum = t > 0.8 && !env.calm ? Math.sin(performance.now() / 14) * 1.2 : 0; for (const [c, lw, dy] of [['rgba(0,0,0,.28)', 4.6, 5], [Art.mix(job.thread, '#000000', 0.2), 4.4, 0], [job.thread, 2.6, -0.6]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y + dy); g.quadraticCurveTo((x + nx) / 2, (y + ny) / 2 + sag + hum + dy, nx - sd * 50, ny + dy); g.stroke(); } g.save(); g.translate(nx, ny); g.scale(sd, 1); Art.tool.needle(g); g.restore(); };
        tail(-side, 0.52 + pulse * 0.4); tail(side, max(0.34, vis));
      },
    };
    return s;
  }

  /* 4. 엣지코트: 붓의 빠르기가 두께가 된다 */
  function coat(job, w, env) {
    const O = job.o, N = O.N, ds = O.L / N, th = w.thick = new Float32Array(N), Q = 132, KW = 6; let b = 0, v = 0, on = false, vx = 0, vy = 0, load = 1, dip = 0, t0 = 0, cover = 0, dry = 0, say = '', drip = 0, ks = 0;
    const at = f => { const i = Math.floor(f), u = f - i, p = Art.edgeAt(O, w, i), q = Art.edgeAt(O, w, i + 1); return [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]; };
    const s = {
      kind: 3, box: job.o.box, minS: 1, maxS: 1.8, action: '물감 찍기', get focus() { return at(b); }, get progress() { return cover; }, get count() { return `${Math.floor(cover * 100)}% 발랐어요`; }, get load() { return load; }, get b() { return b; }, get v() { return v; }, get canEnd() { return cover > 0.9; },
      get hint() { return load < 0.22 ? env.touch ? '붓이 말랐어요. 물감 찍기를 눌러 주세요.' : '붓이 말랐어요. 물감 찍기 버튼이나 스페이스를 누르세요.' : cover > 0.9 ? '덜 칠한 밝은 단면만 더 지나가면 끝나요.' : t0 < 2.5 ? env.touch ? '가장자리를 따라 일정한 빠르기로 미세요. 멈추면 물감이 뭉쳐요.' : '가장자리를 따라 일정한 빠르기로 끄세요. 키보드는 → 를 눌렀다 떼며 조절.' : ''; },
      down() { on = true; [vx, vy] = at(b); }, up() { on = false; }, press() { if (dip <= 0 && load < 0.96) { dip = 0.34; load = 1; Sound.dip(); } },
      move(dx, dy) { if (!on) return; vx += dx / env.S; vy += dy / env.S; const p = at(b), d = hypot(vx - p[0], vy - p[1]); if (d > 64) { vx = p[0] + (vx - p[0]) * 64 / d; vy = p[1] + (vy - p[1]) * 64 / d; } },
      update(dt) {
        if (s.done) { Sound.brush(0); return; } if (dip > 0) { dip -= dt; v = 0; [vx, vy] = at(b); Sound.brush(0); return; }
        const f = env.held.has('ArrowRight') || env.held.has('ArrowDown'), r = env.held.has('ArrowLeft') || env.held.has('ArrowUp'), key = f || r; let want = 0;
        if (key || abs(ks) > 5) { ks = clamp(ks + (key ? (f ? 1 : -1) * 190 : -Math.sign(ks) * 260) * dt, -270, 270); want = ks; if (!on) [vx, vy] = at(b); }
        else if (on) { let best = 1e9, bi = b; for (let i = -17; i <= 17; i++) { const p = at(b + i), d = hypot(vx - p[0], vy - p[1]) + abs(i) * 0.12; if (d < best) { best = d; bi = b + i; } } want = clamp((bi - b) * ds * 8, -430, 430); }
        v += (want - v) * min(1, dt * 11); const b0 = b; b += v * dt / ds; const sp = abs(v), wet = on || key || sp > 12;
        if (wet && load > 0) { t0 += dt; const dep = Q * dt / (KW * 2 * ds) * (0.12 + 0.88 * min(1, sp / 60)) * clamp(load / 0.16, 0, 1), c = Math.round(b); for (let i = -KW; i <= KW; i++) { const k = (((c + i) % N) + N) % N; th[k] += dep * (th[k] > 1 ? 0.6 : 1); } load = max(0, load - dep * KW * 2 / N * (N > 290 ? 2.1 : 1.8)); }
        Sound.brush(wet && load > 0 ? clamp(sp / 260, 0.04, 1) : 0); let c = 0; for (const t of th) if (t >= 0.62) c++; cover = c / N;
        const nw = !wet || sp < 14 ? '' : sp > 232 ? '빨라요' : sp < 72 ? '느려요' : '좋아요'; dry = nw === say ? 0 : dry + dt; if (dry > 0.12) { say = nw; dry = 0; }
        if (cover >= 0.999) end();
      },
      end,
      draw(g) {
        env.layer(g, 'piece', w.id + 'raw', room(job), q => Art.piece(q, job, { ...w, thick: null }, {})); Art.edgeCoat(g, O, w, job.edge, true); if (s.done) return; const p = at(b);
        if (t0 < 0.4) { const q = O.p[14], d = O.t[14]; g.save(); g.translate(q[0], q[1]); g.rotate(Math.atan2(d[1], d[0])); g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 6; g.beginPath(); g.moveTo(-6, -13); g.lineTo(8, 0); g.lineTo(-6, 13); g.moveTo(12, -13); g.lineTo(26, 0); g.lineTo(12, 13); g.stroke(); g.restore(); }
        g.save(); g.translate(p[0], p[1] - (dip > 0 ? 26 * Math.sin(dip / 0.34 * PI) : 0)); g.rotate(-2.3); Art.tool.brush(g, job.edge, load); g.restore();
        if (say) { const k = 1 / env.S, n = O.n[((Math.round(b) % N) + N) % N]; g.save(); g.translate(p[0] - n[0] * 46 * k - 0, p[1] - n[1] * 46 * k); g.scale(k, k); env.label(g, say, say === '좋아요'); g.restore(); }
      },
    };
    function end() { let q = 0, ok = 0; for (const t of th) { const lo = 0.7 + job.hard * 0.06, hi = 1.62 - job.hard * 0.14, u = t < lo ? clamp(1 - (lo - t) / 0.35, 0, 1) : t <= hi ? 1 : clamp(1 - (t - hi) / 1.1, 0, 1); q += u; if (t >= lo && t <= hi) ok++; } s.score = round(q / N * 100); s.note = `고르게 바른 단면 ${round(ok / N * 100)}%`; s.done = true; Sound.brush(0); }
    return s;
  }
  return { make: (k, job, w, env) => [cut, punch, sew, coat][k](job, w, env), clamp, lerp };
})();
