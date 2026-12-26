/* 데굴데굴 눈사람 - 숨은 장난들. 산타 집어 던지기, 썰매 흔들기, 오두막 노크, 달 깨우기, 나무 털기, 간지럼.
   모두 그 자리에서만 보이는 장난이라 저장하거나 친구에게 보내지 않는다. */
(function () {
  'use strict';
  const SM = window.SM, { TAU, oval, line, fill, at, mix, dk, shade } = SM.kit, snd = SM.sound, T = SM.themes;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), any = (a) => a[(Math.random() * a.length) | 0], G = 1500, LEG = 31, SIZE = 1.2;

  SM.eggs = (app) => {
    const { view, fly, st } = app; let now = 0, cand = null, words = [], birds = [], gifts = [];
    const s = { m: 'ride', x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, k: 0.6, g: 40, t: 0, px: 0, py: 0, dive: false, pin: null, hid: false, tilt: 0 }; const shake = { n: 0, at: -9, a: 0, v: 0 }, orb = { n: 0, at: -9, t: 0, ow: 0 }, door = { n: 0, at: -9, t: 0, o: null, q: 0 }, tick = { n: 0, at: -9 };
    /* 빠르게 이어 누른 횟수 */
    const quick = (o, gap) => { o.n = now - o.at < gap ? o.n + 1 : 1; o.at = now; return o.n; };
    const say = (who, text, d) => { words = words.filter((w) => w.who !== who); words.push({ who, text, l: d || 1.8 }); };
    const seat = () => [fly.x - 46, fly.y - 18], near = (x, y, r) => Math.hypot(x - s.x, y - s.y) < r;
    const reach = (touch) => Math.max(34, (touch ? 38 : 24) / view.s), onSleigh = (x, y) => fly.on && Math.abs(x - fly.x) < 105 && Math.abs(y - fly.y) < 48;
    const drop = (x, y) => { for (let i = 0; i < 7; i++) gifts.push({ x: x + (Math.random() - 0.5) * 60, y, vx: (Math.random() - 0.5) * 260, vy: -80 - Math.random() * 220, a: Math.random() * 6, va: (Math.random() - 0.5) * 9, g: app.ground(x, y) + (Math.random() - 0.5) * 34, l: 1.8, c: i % 4 }); };

    /* ---------- 산타 ---------- */
    const off = () => { const p = seat(); s.x = p[0]; s.y = p[1]; s.k = 0.6; s.a = 0; };
    const take = (x, y) => { const was = s.m; cand = null; if (was === 'ride') off(); s.m = 'held'; s.px = x; s.py = y; s.t = 0; s.dive = false; s.vx = s.vy = 0; if (was === 'stuck') { app.burst(s.x, s.g, 12, 20); snd.stick(); } else snd.yelp(); say('santa', was === 'ride' ? any(['어이쿠!', '으악, 누구세요!']) : any(['또요?', '이번엔 살살…', '선물 줄게요!'])); };
    const free = (dive) => { s.m = 'air'; s.t = 0; s.dive = !!dive; s.pin = null; s.g = app.ground(s.x, s.y); };
    const land = () => {
      const hit = s.vy; app.burst(s.x, s.g, hit > 500 ? 16 : 7, 22); snd.thump(30);
      if (s.dive || hit > 780) { s.m = 'stuck'; s.t = 0; s.a = Math.PI; s.y = s.g - 14; say('santa', '읍읍!', 2.2); } else if (hit > 260) { s.vy = -hit * 0.36; s.vx *= 0.6; s.va *= 0.6; s.y = s.g - LEG * s.k; } else { s.m = 'sit'; s.t = 0; s.y = s.g - LEG * s.k; }
      s.pin = s.m === 'air' ? null : app.pin(s.x, s.g);
    };
    const settled = () => s.m === 'stuck' || s.m === 'sit' || s.m === 'wait';
    const home = () => { s.m = 'ride'; shake.n = 0; };
    const stepSanta = (dt) => {
      s.t += dt; if (cand && now - cand.t > 0.28) take(cand.x, cand.y); if (s.m === 'ride') return;
      /* 땅에 있을 때는 행성과 함께 돈다 */
      s.hid = false; s.tilt = 0; if (s.pin && settled()) { const p = app.at(s.pin); s.y += p.Y - s.g; s.x = p.X; s.g = p.Y; s.tilt = p.a; s.hid = p.back || p.far; if (s.m === 'wait' && s.t > 24) { home(); return; } }
      if (st.scene !== 'night') { if (s.m === 'held') return; app.burst(s.x, s.y, 12, 24); snd.puff(); home(); return; }
      s.k += (SIZE - s.k) * (1 - Math.exp(-dt * 7)); const v = app.visible();
      if (s.m === 'held') { const w = 1 - Math.exp(-dt * 22), x = s.x, y = s.y; s.x += (s.px - s.x) * w; s.y += (s.py + 26 * s.k - s.y) * w; const e = 1 - Math.exp(-dt * 18); s.vx += ((s.x - x) / dt - s.vx) * e; s.vy += ((s.y - y) / dt - s.vy) * e; s.a += (clamp(-s.vx * 0.0011, -1, 1) - s.a) * (1 - Math.exp(-dt * 10)); return; }
      if (s.m === 'air') {
        s.vy += G * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt; const hf = app.half(), l = Math.max(v[0] + 26, -hf), r = Math.min(v[1] - 26, hf); if ((s.x < l && s.vx < 0) || (s.x > r && s.vx > 0)) { s.vx *= -0.6; s.va *= -1; snd.stick(); } s.x = clamp(s.x, Math.min(l, s.x + 900 * dt), Math.max(r, s.x - 900 * dt));
        /* 썰매 위로 떨어지면 다시 탄다 */
        const p = seat(); if (fly.on && s.t > 0.05 && !s.dive && Math.hypot(s.x - p[0], s.y - p[1]) < 46) { home(); shake.v += 2; snd.ho(); snd.sleigh(); say('sleigh', '고마워요, 호호호!', 2.4); drop(p[0], p[1]); return; }
        const m = app.orb(); if (Math.hypot(s.x - m[0], s.y - m[1]) < m[2] + 16 && s.vx * (s.x - m[0]) + s.vy * (s.y - m[1]) < 0) { bounce(m[0], m[1], 0.7); orb.t = Math.max(orb.t, 2.4); orb.ow = 1.6; say('orb', '아야!', 1.4); snd.stick(); }
        for (const b of app.solids()) if (Math.hypot(s.x - b.x, s.y - b.y) < b.r + 14 && s.vx * (s.x - b.x) + s.vy * (s.y - b.y) < 0) { bounce(b.x, b.y, 0.55); app.burst(s.x, s.y, 8, 16); snd.stick(); if (b.i !== undefined) app.nudge(b.i, 1.6); s.dive = false; break; }
        if (s.y >= s.g - LEG * s.k && s.vy > 0) land(); return;
      }
      if (s.m === 'stuck') { if (s.t > 2.6) { s.m = 'air'; s.t = 0; s.dive = false; s.vy = -430; s.vx = 0; s.y = s.g - 30; s.a = Math.PI; s.va = -Math.PI / 0.57; app.burst(s.x, s.g, 14, 20); snd.lift(); } return; }
      if (s.m === 'leap') { const p = seat(), e = Math.min(1, s.t / 0.75); s.x = s.x0 + (p[0] - s.x0) * e; s.y = s.y0 + (p[1] - s.y0) * e - Math.sin(e * Math.PI) * 70; s.a = e * TAU; s.k = SIZE + (0.6 - SIZE) * e; if (e >= 1) { home(); shake.v += 1.6; snd.ho(); say('sleigh', '호호호!', 1.6); } else if (!fly.on) home(); return; }
      /* 앉아 있다가 일어나 썰매를 부른다 */
      let da = Math.atan2(Math.sin(s.a), Math.cos(s.a)); da *= Math.exp(-dt * 12); s.a = da; s.y += (s.g - LEG * s.k - s.y) * (1 - Math.exp(-dt * 14));
      for (const b of app.solids()) if (b.i === undefined && b.v && Math.abs(b.x - s.x) < b.r + 10 && Math.abs(b.g - s.g) < 40) { const d = s.x >= b.x ? 1 : -1; s.vx = d * 260; s.vy = -520; s.va = d * 8; s.m = 'air'; s.t = 0; s.dive = false; say('santa', '으악!'); snd.yelp(); return; }
      if (s.m === 'sit' && s.t > 2) { s.m = 'wait'; s.t = 0; say('santa', any(['루돌프야, 여기!', '나 두고 가면 어떡해!']), 2.4); snd.ho(); }
      if (s.m === 'wait') { if (!fly.on && fly.t < -3) fly.t = -3; const p = seat(); if (fly.on && s.t > 0.8 && Math.abs(p[0] - s.x) < 90) { s.m = 'leap'; s.t = 0; s.x0 = s.x; s.y0 = s.y; app.burst(s.x, s.g, 8, 18); snd.lift(); } }
    };
    const bounce = (x, y, k) => { const d = Math.hypot(s.x - x, s.y - y) || 1, nx = (s.x - x) / d, ny = (s.y - y) / d, q = s.vx * nx + s.vy * ny; s.vx -= (1 + k) * q * nx; s.vy -= (1 + k) * q * ny; s.va = s.vx * 0.02; s.m = 'air'; };
    const rock = () => {
      const n = quick(shake, 0.65); shake.v += (n % 2 ? 1 : -1) * (1.2 + n * 0.45); snd.bell(); if (s.m !== 'ride') return n;
      if (n === 3) say('sleigh', '어, 어?', 1); else if (n === 5) say('sleigh', '떨어진다!', 1); else if (n >= 6) { cand = null; off(); free(true); s.vx = 30; s.vy = -330; s.va = 8; shake.n = 0; words = words.filter((w) => w.who !== 'sleigh'); snd.yelp(); say('santa', '으아악!', 1.6); } return n;
    };

    /* ---------- 누르기와 끌기 ---------- */
    const down = (x, y, touch) => {
      if (s.m !== 'ride' && s.m !== 'leap' && s.m !== 'held' && !s.hid && near(x, y, reach(touch))) { take(x, y); return true; }
      if (!onSleigh(x, y)) return false; const p = seat(), n = rock(); cand = s.m === 'ride' && Math.hypot(x - p[0], y - p[1]) < reach(touch) ? { x, y, t: now, n } : null; if (!cand && n === 1) gift(); return true;
    };
    const gift = () => { if (s.m === 'ride' && st.mode === 'deco') app.gift(); };
    const move = (x, y) => { if (cand) { if (Math.hypot(x - cand.x, y - cand.y) * view.s > 8) take(x, y); return true; } if (s.m !== 'held') return false; s.px = x; s.py = y; return true; };
    const up = () => { if (cand) { const n = cand.n; cand = null; if (n === 1) gift(); return true; } if (s.m !== 'held') return false; const v = Math.hypot(s.vx, s.vy), k = v > 1500 ? 1500 / v : 1; s.vx *= k; s.vy *= k; s.va = s.vx * 0.012; free(); if (v > 700) { snd.yelp(); say('santa', any(['나는 산타다아!', '우와아아!', '메리이이!'])); } return true; };
    const over = (x, y) => { if (s.m === 'held') return 'grabbing'; if (s.m !== 'ride' && !s.hid && near(x, y, reach())) return 'grab'; if (!onSleigh(x, y)) return ''; const p = seat(); return s.m === 'ride' && Math.hypot(x - p[0], y - p[1]) < reach() ? 'grab' : 'pointer'; };

    /* 풍경 누르기: 달, 오두막, 나무 */
    const find = (x, y) => {
      const l = app.stand().filter((p) => !p.back && p.g > 0.9).sort((a, b) => b.Y - a.Y); for (const p of l) { const q = app.into(p, x, y), k = p.o.k, h = p.o.h, u = q[0] / h, w = q[1] / h; if (k === 'hut' ? u > -62 && u < 76 && w > -112 && w < 4 : k === 'pole' ? Math.abs(q[0]) < 34 && q[1] > -150 && q[1] < 6 : -q[1] > 0 && -w < 1.02 && Math.abs(q[0]) < h * 0.3 * (1.12 + w) + 6) return { k, p }; }
      const m = app.orb(); return Math.hypot(x - m[0], y - m[1]) < m[2] + 10 / view.s ? { k: 'orb' } : null;
    };
    const house = () => app.stand().find((p) => p.o === door.o && !p.back);
    const shift = (dx, dy) => { birds.forEach((b) => { b.x -= dx; b.y -= dy; }); gifts.forEach((q) => { q.x -= dx; q.y -= dy; q.g -= dy; }); if (s.m === 'air' || s.m === 'leap') { s.x -= dx; s.y -= dy; s.g -= dy; if (s.m === 'leap') { s.x0 -= dx; s.y0 -= dy; } } };
    const poke = (x, y) => {
      const f = find(x, y); if (!f) return false;
      if (f.k === 'hut') { if (door.t > 0) return true; const n = quick(door, 0.9), r = app.out(f.p, (Math.random() - 0.5) * 70, -58), g = app.out(f.p, 0, 4); snd.knock(); app.fallSnow(r[0], r[1], g[1], 3); if (n >= 3) { door.n = 0; door.t = 3.6; door.o = f.p.o; say('door', ['누구세요?', '산타 할아버지?', '또 왔네요!', '추운데 들어와요'][door.q++ % 4], 2.8); snd.ding(2); } }
      else if (f.k === 'pole') { snd.ding(4); app.toast('북극에 왔어요! 여기가 행성의 꼭대기예요.'); }
      else if (f.k === 'tree') { const h = f.p.o.h, top = app.out(f.p, 0, -h * 0.7), g = app.out(f.p, 0, 6); snd.puff(); for (let i = 0; i < 4; i++) { const q = app.out(f.p, (Math.random() - 0.5) * h * 0.3 * (1 + i * 0.3), -h * (0.85 - i * 0.2)); app.fallSnow(q[0], q[1], g[1] + Math.random() * 10, 5); } if (birds.length < 6 && Math.random() < 0.6) { const d = Math.random() < 0.5 ? -1 : 1; birds.push({ x: top[0], y: top[1], vx: d * (120 + Math.random() * 80), vy: -70 - Math.random() * 60, t: 0, c: any(['#b4483a', '#d8a653', '#7f97a3']) }); snd.chirp(); } }
      else { const n = quick(orb, 0.8); snd.ding(n); if (n >= 3 && orb.t <= 0) { orb.n = 0; orb.t = 6; snd.yawn(); say('orb', { night: '하암… 산타 불러 줄까?', day: '눈부시지?', dusk: '이제 퇴근할래…' }[st.scene], 2.8); if (st.scene === 'night' && !fly.on) fly.t = Math.max(fly.t, -2.5); } } return true;
    };
    /* 눈사람을 마구 간질이면 재채기를 한다 */
    const tickle = () => { if (quick(tick, 0.5) < 7) return false; tick.n = 0; snd.sneeze(); app.sneeze(); say('man', '에취!', 1.5); return true; };
    let typed = ''; addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')) return; typed = (typed + (e.code || '').replace('Key', '')).slice(-4); if (typed !== 'HOHO') return; typed = ''; snd.boot(); snd.ho(); if (st.scene !== 'night') app.toast('산타는 밤에만 다녀요'); else if (!fly.on) fly.t = -0.3; });

    const step = (dt, t) => {
      now = t; for (let left = dt; left > 1e-4; left -= 1 / 120) stepSanta(Math.min(left, 1 / 120)); shake.v += (-shake.a * 160 - shake.v * 5) * dt; shake.a = clamp(shake.a + shake.v * dt, -0.5, 0.5);
      if (orb.t > 0) orb.t -= dt; if (orb.ow > 0) orb.ow -= dt; if (door.t > 0) { door.t -= dt; if (door.t <= 0) snd.knock(); } words = words.filter((w) => (w.l -= dt) > 0);
      birds = birds.filter((b) => { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 26 * dt; return b.t < 7; });
      gifts = gifts.filter((q) => { if (q.y < q.g - 9 || q.vy < 0) { q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; if (q.y >= q.g - 9 && q.vy > 0) { q.y = q.g - 9; app.burst(q.x, q.g, 3, 8); if (q.vy > 200) q.vy *= -0.3; else { q.vy = 0; q.a = Math.round(q.a / (Math.PI / 2)) * (Math.PI / 2); } } } else q.l -= dt; return q.l > 0; });
    };

    /* ---------- 그리기 ---------- */
    const RED = '#b4483a', INK = '#2a2522', SKIN = '#dfb391', WOOL = '#efebe2', GOLD = '#d8a653', P = (d) => new Path2D(d);
    const COAT = P('M-14 -8C-17 4 -20 13 -21 20C-11 26 11 26 21 20C20 13 17 4 14 -8C8 -13 -8 -13 -14 -8Z'), BEARD = P('M-12 -18C-15 -6 -9 1 -5 2C-3 6 3 6 5 2C9 1 15 -6 12 -18C8 -12 -8 -12 -12 -18Z'), HAT = P('M-13 -23C-12 -38 -1 -46 10 -42C18 -39 23 -32 22 -25C18 -31 14 -31 12 -30L13 -23Z');
    const santa = (c, t) => {
      const air = s.m === 'held' || s.m === 'air' || s.m === 'leap', stuck = s.m === 'stuck', up2 = air || stuck, q = (n, a) => (up2 ? Math.sin(t * 15 + n) * a : 0), wave = s.m === 'wait' ? Math.sin(t * 9) * 5 : 0; c.save(); if (s.tilt) { c.translate(s.x, s.g); c.rotate(s.tilt); c.translate(-s.x, -s.g); }
      if (!air) { oval(c, T.night.shadow, s.x + 4, s.g + 1, 25 * s.k, 5 * s.k); if (stuck) { c.beginPath(); c.rect(s.x - 90, s.g - 200, 180, 200); c.clip(); } } else if (s.m === 'air' && s.y > -300) { c.globalAlpha = 0.5; oval(c, T.night.shadow, s.x, s.g + 1, 20 * s.k, 4 * s.k); c.globalAlpha = 1; }
      at(c, s.x, s.y, s.a, s.k, () => {
        const sit = s.m === 'sit', leg = (d, n) => { const x = d * 8 + q(n, 5), y = sit ? 25 : stuck ? 37 : 28; line(c, dk(RED, 0.3), 8.5, `M${d * 7} 18L${sit ? d * 13 : x} ${sit ? 22 : y - 5}`); oval(c, INK, (sit ? d * 17 : x) + d * 2, y, 6.6, 4.6, 0); }; leg(-1, 0); leg(1, 2.4);
        const arm = (d, hx, hy) => { line(c, dk(RED, 0.16), 9, `M${d * 13} -4Q${d * 20} ${(hy - 4) / 2} ${hx} ${hy}`); oval(c, WOOL, hx, hy, 5.6, 4.6); oval(c, '#46614f', hx + d * 1.5, hy + (hy < -4 ? -4 : 4), 5.4); };
        if (stuck) { arm(-1, -23, 0 + q(1, 4)); arm(1, 23, 0 + q(3, 4)); } else if (air) { arm(-1, -25, -15 + q(1, 6)); arm(1, 25, -15 + q(3, 6)); } else if (s.m === 'wait') { arm(-1, -22, 8); arm(1, 24 + wave, -20); } else { arm(-1, -21, 10); arm(1, 21, 10); }
        c.fillStyle = RED; c.fill(COAT); shade(c, COAT, dk(RED, 0.4), -6, -6, 32); line(c, WOOL, 5, 'M-19 20C-10 25 10 25 19 20'); line(c, INK, 4.4, 'M-18 10C-8 14 8 14 18 10'); c.strokeStyle = GOLD; c.lineWidth = 2; c.strokeRect(-4, 9.4, 8, 6.4);
        oval(c, SKIN, 0, -17, 11.5, 10.5); c.fillStyle = WOOL; c.fill(BEARD); shade(c, BEARD, '#c9c4ba', -4, -14, 20); oval(c, WOOL, -4, -11, 5, 2.8, -0.25); oval(c, WOOL, 4, -11, 5, 2.8, 0.25); oval(c, '#cb7257', 0, -14, 2.6, 2.3);
        if (s.m === 'sit') line(c, INK, 1.5, 'M-6.4 -20L-3 -16.8M-3 -20L-6.4 -16.8M3 -20L6.4 -16.8M6.4 -20L3 -16.8'); else if (air) line(c, INK, 1.6, 'M-7 -20L-3.4 -18L-7 -16.4M7 -20L3.4 -18L7 -16.4'); else { oval(c, INK, -4.6, -18, 1.5, 1.8); oval(c, INK, 4.6, -18, 1.5, 1.8); } if (air) oval(c, '#7a3429', 0, -7, 2.6, 3);
        c.fillStyle = RED; c.fill(HAT); shade(c, HAT, dk(RED, 0.4), -6, -38, 26); oval(c, WOOL, 21 + q(1, 1.5), -23 + q(4, 2), 4.6); c.fillStyle = WOOL; c.beginPath(); c.roundRect(-15, -27, 30, 7.5, 3.7); c.fill();
      });
      if (s.m === 'sit') for (let i = 0; i < 3; i++) { const a = t * 4 + (i * TAU) / 3; at(c, s.x + Math.cos(a) * 26, s.y - 56 + Math.sin(a) * 7, a, 1, () => fill(c, GOLD, 'M0 -5L1.5 -1.5L5 0L1.5 1.5L0 5L-1.5 1.5L-5 0L-1.5 -1.5Z')); } c.restore();
      if (stuck) { oval(c, T.night.dip, s.x + 3, s.g + 2, 34, 8); oval(c, T.night.ground, s.x, s.g, 32, 7); }
    };
    const face = (c, t) => {
      const m = app.orb(), th = T[st.scene], k = m[2] / 40, on = clamp(orb.t * 3, 0, 1) * (orb.t > 5.7 ? (6 - orb.t) / 0.3 : 1), ink = dk(th.orb, 0.72); c.save(); c.globalAlpha = clamp(on, 0, 1);
      at(c, m[0], m[1] - (st.scene === 'dusk' ? 46 * k * 0.43 : 0), -0.08, st.scene === 'dusk' ? k * 0.65 : k, () => {
        const ow = orb.ow > 0, yawn = !ow && orb.t > 3.4; oval(c, mix(th.orb, '#d97757', 0.4), -21, 6, 6, 4); oval(c, mix(th.orb, '#d97757', 0.4), 21, 6, 6, 4);
        if (ow) line(c, ink, 2.6, 'M-16 -8L-9 -4L-16 0M16 -8L9 -4L16 0'); else if (st.scene === 'day') { fill(c, INK, 'M-25 -11L-3 -11C-2 1 -7 6 -14 6C-21 6 -25 0 -25 -11ZM25 -11L3 -11C2 1 7 6 14 6C21 6 25 0 25 -11Z'); line(c, INK, 3, 'M-36 -13L36 -13'); line(c, '#8b8a86', 2, 'M-19 -6L-15 0M9 -6L13 0'); } else line(c, ink, 2.6, 'M-18 -4Q-13 1 -8 -4M8 -4Q13 1 18 -4');
        if (yawn && st.scene !== 'day') oval(c, ink, 0, 15, 5 + Math.sin(t * 2) * 1, 8 + Math.sin(t * 2) * 2); else line(c, ink, 2.6, ow ? 'M-5 16Q0 11 5 16' : 'M-7 12Q0 19 7 12');
        if (st.scene === 'night') { fill(c, '#5f7f8f', 'M-35 -22C-26 -46 2 -62 30 -50C46 -42 52 -26 50 -12C44 -24 38 -28 31 -29L34 -18C14 -32 -14 -34 -35 -22Z'); line(c, WOOL, 8, 'M-36 -20C-14 -34 14 -32 35 -17'); oval(c, WOOL, 50, -9, 6.5); }
      });
      if (st.scene === 'night' && orb.ow <= 0 && orb.t < 3.4) { c.fillStyle = th.orb; for (let i = 0; i < 3; i++) { const a = (t * 0.5 + i / 3) % 1; c.globalAlpha = Math.sin(a * Math.PI) * on; c.font = `${13 + a * 12}px Gowun, sans-serif`; c.fillText('z', m[0] + 52 + a * 34, m[1] - 22 - a * 46); } } c.restore();
    };
    const peek = (c, t) => { const p = house(), th = T[st.scene], a = clamp(Math.min(door.t, 3.6 - door.t) * 4, 0, 1); if (p) at(c, p.X, p.Y, p.a, p.m * p.o.h, () => {
      const d = new Path2D(); d.roundRect(-14, -34, 19, 36, [9, 9, 0, 0]); c.save(); c.fillStyle = '#ecb768'; c.fill(d); c.clip(d); at(c, -4.5 + Math.sin(t * 3) * 0.8, 6 - a * 14 + 14, 0, 1, () => { const f = '#f3efe6'; oval(c, f, -4, -26, 2.3, 7.5, -0.12); oval(c, f, 4, -26, 2.3, 7.5, 0.16); oval(c, '#dc9b86', -4, -26, 1, 5, -0.12); oval(c, '#dc9b86', 4, -26, 1, 5, 0.16); oval(c, f, 0, -14, 7.6, 7); oval(c, f, 0, 0, 7, 9); oval(c, INK, -2.8, -15, 1.1, 1.4); oval(c, INK, 2.8, -15, 1.1, 1.4); oval(c, '#cb7257', 0, -12, 1.3, 1); line(c, '#b4483a', 3, 'M-6 -7Q0 -4 6 -7'); }); c.restore();
      c.globalAlpha = 0.5 * a; fill(c, '#ecb768', 'M-14 2L5 2L16 14L-22 14Z'); c.globalAlpha = 1; line(c, dk(th.wall, 0.45), 4, `M-14 1L${-14 - 9 * a} 4L${-14 - 9 * a} -28L-14 -31`); }); };
    const back = (c, t) => {
      if (orb.t > 0) face(c, t); if (door.t > 0) peek(c, t);
      birds.forEach((b) => at(c, b.x, b.y, 0, 1, () => { const f = Math.sin(b.t * 22) * 9, d = Math.sign(b.vx); c.scale(d, 1); oval(c, b.c, 0, 0, 8, 5.4, -0.2); oval(c, b.c, 7, -4, 4); fill(c, b.c, 'M-6 -1L-15 2L-7 4Z'); fill(c, GOLD, 'M10 -5L15 -3L10 -2Z'); oval(c, INK, 8, -5, 0.9); line(c, dk(b.c, 0.3), 4, `M-1 -1Q-4 ${-f * 0.6} -8 ${-f}`); }));
    };
    /* 말풍선은 화면 배율과 상관없이 같은 크기로 */
    const spot = { santa: () => [s.x, s.m === 'stuck' ? s.g - 66 : s.y - 50 * s.k], sleigh: () => [fly.x - 30, fly.y - 36], orb: () => { const m = app.orb(); return [m[0], m[1] + (st.scene === 'dusk' ? -m[2] - 4 : m[2] + 50 / view.s)]; }, door: () => { const p = house(); return p ? app.out(p, -6, -104 * p.o.h) : [0, -9999]; }, man: () => app.head() };
    const front = (c, t) => {
      gifts.forEach((q) => { c.globalAlpha = Math.min(1, q.l * 2); at(c, q.x, q.y, q.a, 1, () => { const k = [RED, '#46614f', GOLD, '#5f7f8f'][q.c]; c.fillStyle = k; c.fillRect(-9, -9, 18, 18); c.fillStyle = dk(k, 0.25); c.fillRect(3, -9, 6, 18); c.fillStyle = WOOL; c.fillRect(-2, -9, 4, 18); c.fillRect(-9, -2, 18, 4); }); c.globalAlpha = 1; });
      if (s.m !== 'ride' && !s.hid) santa(c, t); c.textBaseline = 'middle'; words.forEach((w) => {
        if ((w.who === 'sleigh' && !fly.on) || (w.who === 'santa' && s.hid)) return; const p = spot[w.who](), v = app.visible(), z = 1 / view.s, a = Math.min(1, w.l * 5); c.font = '16px Gowun, sans-serif'; const wd = c.measureText(w.text).width + 24, x = clamp(p[0], v[0] + (wd / 2 + 8) * z, Math.max(v[0] + (wd / 2 + 8) * z, v[1] - (wd / 2 + 8) * z)), y = Math.max(p[1], (30 + 14 - view.oy) * z);
        at(c, x, y, 0, z * (0.9 + a * 0.1), () => { c.globalAlpha = a; c.fillStyle = WOOL; c.beginPath(); c.roundRect(-wd / 2, -33, wd, 28, 13); c.fill(); if (y === p[1] && w.who !== 'orb') fill(c, WOOL, 'M-5 -6L0 2L6 -6Z'); c.fillStyle = INK; c.fillText(w.text, -wd / 2 + 12, -18.5); }); c.globalAlpha = 1; }); c.textBaseline = 'alphabetic';
    };
    return (SM.egg = { step, shift, back, front, fly, down, move, up, over, poke, find, tickle, s, shake, get out() { return s.m !== 'ride'; } });
  };
})();
