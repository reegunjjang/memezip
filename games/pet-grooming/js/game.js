/* 동네 애견 미용실: 진행과 조작 */
(function () {
  'use strict';
  const PG = window.PG, { Dog, Paw, STAGES, STEP_NAME, sound: SND, scene: SC } = PG, { clamp, lerp, angDiff, TAU } = PG.util;
  const $ = (id) => document.getElementById(id), KEY = 'pet-grooming:v1';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const STEP_HINT = { brush: '털이 누운 방향으로 쓸고, 떼고, 다시 쓸기', shampoo: '눌러서 데우고 떼서 식히기. 초록 칸을 유지하세요', dry: '누른 채 계속 옮기기. 한곳에 멈추면 뜨거워요', nails: '날이 분홍 혈관 바로 아래일 때 깎기' };

  // ---------- 저장 ----------
  const blank = () => ({ stars: Array(10).fill(0), score: Array(10).fill(0), muted: false, name: '', best: 0, bestPts: 0 });
  let save = blank();
  try {
    const r = JSON.parse(localStorage.getItem(KEY)), n = (v, m) => (Number.isFinite(v) ? clamp(Math.floor(v), 0, m) : 0);
    if (r && Array.isArray(r.stars)) save = { stars: save.stars.map((_, i) => n(r.stars[i], 3)), score: save.score.map((_, i) => n(r.score && r.score[i], 100)), muted: !!r.muted, name: String(r.name || '').slice(0, 10), best: n(r.best, 9999), bestPts: n(r.bestPts, 1e7) };
  } catch (e) { /* 저장소를 못 써도 게임은 된다 */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 무시 */ } };
  const unlocked = (i) => i === 0 || save.stars[i - 1] > 0;

  // ---------- 화면 공통 ----------
  const cv = $('scene'), g = cv.getContext('2d'), hero = $('hero'), hg = hero.getContext('2d');
  let W = 0, H = 0, D = 1, side = 0, bg = null, bgKey = '', V = { s: 1, x: 0, y: 0 }, G = null, mode = 'home', last = 0, clockT = 0;
  let heroDog = null, heroBg = null;
  const icon = (n, c) => `<svg class="${c || ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

  function sizeCanvas(c) { D = Math.min(2, window.devicePixelRatio || 1); const r = c.getBoundingClientRect(), w = Math.round(r.width * D), h = Math.round(r.height * D); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return [r.width, r.height]; }
  function layout() {
    if (mode === 'home') { heroBg = null; return; }
    [W, H] = sizeCanvas(cv); side = W >= 1000 ? 288 : 0; bgKey = '';
    if (!G) return;
    const top = document.querySelector('.hud').getBoundingClientRect().bottom + 12, bot = document.querySelector('.dock').getBoundingClientRect().top - 12;
    G.top = top; G.bot = bot;
    const sh = G.step === 'shampoo', cw = W - side, d = G.dog, avail = cw - (sh ? 96 : 24);
    V.s = Math.min(avail / (d.half * 2), (bot - top - 26) / -d.top, 1.75); V.x = side + cw / 2 - (sh ? 30 : 0) - (d.by.tail ? 14 * V.s : 0); V.y = bot - 20;
    const res = Math.min(2.4, V.s * D); if (Math.abs(res - d.res) > 0.12) { d.res = res; for (const p of d.parts) { p.cv = null; p.dirty = true; } }
    if (G.S && G.S.layout) G.S.layout();
  }
  function background() {
    const k = [W, H, D, G.step === 'nails', V.y | 0].join();
    if (k !== bgKey) { bgKey = k; bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.scale(D, D); SC.shop(b, W, H, V.y, G.step === 'nails' ? 'nails' : '', side); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(D, 0, 0, D, 0, 0);
  }

  // ---------- 알림, 입자 ----------
  let toastT = 0;
  function toast(s, bad) { const t = $('toast'); t.textContent = s; t.className = 'toast on' + (bad ? ' bad' : ''); toastT = 1.7; }
  const P = [];
  function part(o) { if (P.length < 240) P.push(Object.assign({ t: 0, life: 1, vx: 0, vy: 0, g: 0, r: 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 6 }, o)); }
  function word(s, x, y, col) { part({ kind: 'w', s, x: clamp(x, side + 50, W - 50), y, vy: -52, life: 0.95, col: col || SC.INK, rot: 0, vr: 0 }); }
  function parts(dt) {
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; const a = clamp((1 - p.t / p.life) * 2.2, 0, 1);
      g.save(); g.globalAlpha = a; g.translate(p.x, p.y);
      if (p.kind === 'w') { g.font = '27px "PG Sign", sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#fff'; g.strokeText(p.s, 0, 0); g.fillStyle = p.col; g.fillText(p.s, 0, 0); }
      else if (p.kind === 'hair') { g.rotate(p.rot); g.strokeStyle = p.col; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, p.r, 0.3, 2.6); g.stroke(); }
      else if (p.kind === 'ball') { g.rotate(p.rot); g.strokeStyle = p.col; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc((k - 1.5) * 3, (k % 2) * 5 - 2, p.r * 0.7, k, k + 4.4); g.stroke(); } if (p.junk) PG.util.drawJunk(g, p.junk, 0, 0, 1); }
      else if (p.kind === 'nail') { g.rotate(p.rot); g.fillStyle = p.col; g.beginPath(); g.moveTo(-10, -12); g.lineTo(10, -12); g.quadraticCurveTo(9, 6, 0, 16); g.quadraticCurveTo(-8, 4, -10, -12); g.fill(); }
      else if (p.kind === 'heart') { g.scale(p.r / 12, p.r / 12); g.fillStyle = '#ef6aa0'; g.beginPath(); g.moveTo(0, 10); g.bezierCurveTo(-18, -4, -8, -16, 0, -6); g.bezierCurveTo(8, -16, 18, -4, 0, 10); g.fill(); }
      else if (p.kind === 'conf') { g.rotate(p.rot); g.fillStyle = p.col; g.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); }
      else { g.fillStyle = p.col; g.beginPath(); g.arc(0, 0, p.r, 0, TAU); g.fill(); if (p.kind === 'bub') { g.fillStyle = 'rgba(103,176,205,.7)'; g.beginPath(); g.arc(p.r * 0.2, p.r * 0.25, p.r * 0.4, 0, TAU); g.fill(); } }
      g.restore();
    }
  }
  const toDog = (x, y) => [(x - V.x) / V.s, (y - V.y) / V.s], toScr = (x, y) => [V.x + x * V.s, V.y + y * V.s];

  // ---------- 상태 ----------
  const ptr = { x: -999, y: -999, down: false, touch: false }, keys = {};
  function mood(v, why) { if (!G || G.phase !== 'run') return; const k = v < 0 && G.step === 'nails' && G.cfg.dog.touchy ? G.cfg.dog.touchy : 1; G.mood = clamp(G.mood + v * k, 0, 100); if (why) G.face = why; if (G.mood <= 0) fail('mood'); }
  function face(m, t) { G.faceM = m; G.faceT = t; }
  function hurt(msg, dm, dq) {
    SND.yelp(); if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) { /* 무시 */ }
    face('hurt', 0.8); G.shake = 0.35; toast(msg, true); G.q[G.step] = Math.max(0, G.q[G.step] - dq); G.slips++; mood(-dm);
    if (G.phase === 'run' && G.mood < 32 && G.treats && !G.told) { G.told = 1; setTimeout(() => G && G.phase === 'run' && toast('기분이 바닥이에요. 간식을 주세요'), 1300); }
  }

  // ---------- 1. 빗질 ----------
  const Brush = () => {
    let wrong = 0, wrongCd = 0, stroke = 0, px = 0, py = 0, snd = 0, ang = Math.PI / 2, auto = null, press = 0, showHint = 0, kx = null, ky = null, target = null;
    const d = G.dog, cfg = G.cfg, total = d.knots.length;
    function seg(x0, y0, x1, y1) {
      const len = Math.hypot(x1 - x0, y1 - y0); if (len < 0.6) return; const dir = Math.atan2(y1 - y0, x1 - x0), n = Math.ceil(len / 15), sd = len / n, R = 35;
      let align = 0, cnt = 0, against = 0;
      for (let i = 1; i <= n; i++) {
        const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n);
        for (const s of d.messy) {
          const dx = s.x - x, dy = s.y - y, q = dx * dx + dy * dy; if (q > R * R) continue;
          const c = Math.cos(dir - s.grain); align += c; cnt++;
          if (c > 0.35 && s.mess > 0) { s.mess = Math.max(0, s.mess - sd * 0.0125 * c * (1 - (q / (R * R)) * 0.5)); s.part.dirty = true; }
          else if (c < -0.4 && s.mess < 0.7) { s.mess = Math.min(0.7, s.mess + sd * 0.005); s.part.dirty = true; }
        }
        for (const k of d.knots) {
          if (k.hp <= 0 || Math.hypot(k.x - x, k.y - y) > R * 0.55 + k.r * 0.6) continue; const c = Math.cos(dir - k.grain);
          if (c > 0.35) { const cap = 0.36 / cfg.tough; if (k.st !== stroke) { k.st = stroke; k.used = 0; } const v = Math.min(cap - k.used, (sd * 0.011 * c) / cfg.tough); if (v > 0) { k.used += v; k.hp -= v; k.part.dirty = true; if (k.hp <= 0.03) pop(k); } }
          else { k.miss = (k.miss || 0) + sd; if (c < -0.4) against += sd; if (k.miss > 95) { k.miss = 0; k.hint = 3.2; const q = toScr(k.x, k.y); word('방향이 달라요', q[0], q[1] - 34, '#a45b00'); } }
        }
      }
      if (!cnt) return; const a = against > len * 0.4 ? -1 : align / cnt; ang = dir;
      const [sx, sy] = toScr(x1, y1); if (a > 0.3 && Math.random() < 0.35) part({ kind: 'hair', x: sx, y: sy, vx: (Math.random() - 0.5) * 90, vy: -30 - Math.random() * 60, g: 240, r: 5 + Math.random() * 5, col: d.messy[Math.floor(Math.random() * d.messy.length)].dry, life: 0.9 });
      if (a < -0.4) { wrong += len; if (wrong > 62 && wrongCd <= 0) { wrong = 0; wrongCd = 0.9; showHint = 3.5; hurt('아야! 결 반대 방향이에요', 7, 6); } } else if (a > 0.2) wrong = Math.max(0, wrong - len);
      snd += len; if (snd > 34) { snd = 0; SND.brush(600); }
    }
    function pop(k) {
      k.hp = 0; const [x, y] = toScr(k.x, k.y); SND.knot(); for (const s of d.messy) if (Math.hypot(s.x - k.x, s.y - k.y) < 34) s.mess *= 0.35;
      part({ kind: 'ball', x, y, vx: (x < V.x ? -1 : 1) * (90 + Math.random() * 60), vy: -230, g: 720, r: 12, col: PG.util.css(k.coat[0]), junk: k.junk, life: 1.1 });
      const left = d.knots.filter((q) => q.hp > 0).length; word(left ? ['쏙!', '풀렸다!', '술술!'][left % 3] : '매듭 끝!', x, y - 18, '#1c7a5e'); G.hairs += 1; mood(2); face('happy', 0.6);
    }
    const stray = () => { let m = 0; for (const s of d.messy) m += s.mess; return clamp((1 - m / d.mess0) / 0.66, 0, 1); };
    function aim() { // 키보드용: 가장 엉킨 곳
      const k = d.knots.find((q) => q.hp > 0); if (k) return { x: k.x, y: k.y, grain: k.grain };
      let best = null, bs = -1; for (let i = 0; i < d.messy.length; i += 23) { const a = d.messy[i]; let m = 0; for (let j = 0; j < d.messy.length; j += 5) { const b = d.messy[j]; if (Math.abs(a.x - b.x) < 34 && Math.abs(a.y - b.y) < 34) m += b.mess; } if (m > bs) { bs = m; best = a; } }
      return best && { x: best.x, y: best.y, grain: best.grain };
    }
    return {
      tip: STEP_HINT.brush, get target() { return aim(); },
      down() { const p = toDog(ptr.x, ptr.y); px = p[0]; py = p[1]; stroke++; wrong = 0; kx = null; G.kb = false; },
      move() { if (!ptr.down) return; const p = toDog(ptr.x, ptr.y); seg(px, py, p[0], p[1]); px = p[0]; py = p[1]; },
      key(dx, dy) { if (auto) return; G.kb = true; target = aim(); if (!target) return; stroke++; wrong = 0; auto = { x: target.x - dx * 46, y: target.y - dy * 46, dx, dy, t: 0, l: 0 }; const c = Math.cos(Math.atan2(dy, dx) - target.grain); if (c < -0.4) wrong = 30; },
      update(dt) {
        wrongCd -= dt; showHint -= dt; for (const k of d.knots) k.hint = (k.hint || 0) - dt; press = lerp(press, ptr.down || auto ? 1 : 0, 0.3);
        if (auto) { auto.t += dt / 0.17; const l = Math.min(1, auto.t) * 100; seg(auto.x + auto.dx * auto.l, auto.y + auto.dy * auto.l, auto.x + auto.dx * l, auto.y + auto.dy * l); auto.l = l; kx = auto.x + auto.dx * l; ky = auto.y + auto.dy * l; if (auto.t >= 1) { auto = null; target = aim(); } }
        const kn = d.knots.reduce((a, k) => a + 1 - Math.max(0, k.hp), 0) / total, st = stray(); G.prog = kn * 0.6 + st * 0.4;
        G.sub = kn < 1 ? `엉킨 매듭 ${d.knots.filter((k) => k.hp > 0).length}개` : '남은 잔털만 정리하면 끝';
        return kn >= 1 && st >= 1;
      },
      end() { d.smooth(); },
      draw(t) {
        const on = cfg.hint || showHint > 0;
        for (const k of d.knots) if (k.hp > 0 && (on || k.hint > 0)) arrow(k.x, k.y, k.grain, t);
        if (G.kb && !auto) { target = target || aim(); if (target) { const [x, y] = toScr(target.x, target.y); g.strokeStyle = '#d9351f'; g.lineWidth = 4; g.setLineDash([9, 7]); g.lineDashOffset = -t * 26; g.beginPath(); g.arc(x, y, 37 * V.s, 0, TAU); g.stroke(); g.setLineDash([]); if (!on || !d.knots.some((k) => k.hp > 0)) arrow(target.x, target.y, target.grain, t); } }
        else if (!d.knots.some((k) => k.hp > 0) && on) { const a = aim(); if (a) arrow(a.x, a.y, a.grain, t); }
        let x = ptr.x, y = ptr.y; if (G.kb && kx != null) [x, y] = toScr(kx, ky); else if (G.kb) return;
        g.save(); g.translate(x, y); SC.brush(g, ang, 0.72 * clamp(V.s, 0.75, 1.3), press); g.restore();
      },
    };
  };
  function arrow(dx, dy, a, t) {
    const [x, y] = toScr(dx, dy), p = calm.matches ? 0.5 : (t * 1.1) % 1, s = clamp(V.s, 0.7, 1.3); g.save(); g.translate(x, y); g.rotate(a); g.translate((-24 + p * 34) * s, 0); g.globalAlpha = Math.sin(p * Math.PI) * 0.6 + 0.4; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-17 * s, 0); g.lineTo(17 * s, 0); g.moveTo(5 * s, -12 * s); g.lineTo(17 * s, 0); g.lineTo(5 * s, 12 * s); g.strokeStyle = '#fff'; g.lineWidth = 12 * s; g.stroke(); g.strokeStyle = '#d9351f'; g.lineWidth = 6 * s; g.stroke(); g.restore();
  }

  // ---------- 2. 샴푸 ----------
  const Shampoo = () => {
    const c = G.cfg, d = G.dog, mid = d.spec.temp; let T = 24, open = 0, inT = 0, all = 0, pr = 0, bub = 0, wc = 0, tapT = 0, k = 0, wet = 0;
    const taps = Array.from({ length: c.tap }, (_, i) => 0.22 + (0.62 / Math.max(1, c.tap)) * (i + Math.random() * 0.5)); let inBand = false, cen = mid;
    return {
      tip: STEP_HINT.shampoo, act: '온수 틀기', hold: true, get temp() { return T; }, get band() { return [cen - c.band / 2, cen + c.band / 2]; },
      update(dt, held) {
        k += dt; open = lerp(open, held ? 1 : 0, 1 - Math.exp(-dt * 6)); tapT -= dt; if (taps.length && pr > taps[0]) { taps.shift(); tapT = 1.5; toast('윗집에서 물을 틀었어요! 물이 식어요', true); SND.warn(); }
        T += ((19 + open * 34 - (tapT > 0 ? 15 : 0)) - T) * 0.62 * dt; cen = mid + Math.sin(k * 0.9) * c.drift * 0.5;
        const lo = cen - c.band / 2, hi = cen + c.band / 2; inBand = T >= lo && T <= hi; if (k > 2.2 || inBand || all) { all += dt; if (inBand) inT += dt; }
        SND.water(0.45 + open * 0.55, clamp((T - 25) / 25, 0, 1)); wc -= dt;
        if (inBand) { pr += dt / 7.5; bub += dt * 13; if (bub > 1) { bub = 0; SND.bubble(); const s = d.hairs[Math.floor(Math.random() * d.hairs.length)], p = toScr(s.x, s.y); part({ kind: 'bub', x: p[0], y: p[1], vx: (Math.random() - 0.5) * 40, vy: -50 - Math.random() * 50, r: 4 + Math.random() * 8, col: 'rgba(251,254,255,.92)', life: 1.2 }); } }
        else if (T > hi) { mood(-(4 + (T - hi) * 1.2) * dt); if (T > hi + 2 && wc <= 0) { wc = 2.2; hurt('앗 뜨거! 손을 떼세요', 3, 5); SND.hot(); } }
        else if (k > 3 && T < lo) { mood(-2.6 * dt); if (T < lo - 3 && wc <= 0) { wc = 2.4; face('scared', 1); SND.whine(); toast('추워서 덜덜 떨어요. 눌러서 데우세요', true); } }
        const w = clamp(pr * 3, 0, 1); if (w - wet > 0.12 || (w === 1 && wet < 1)) { wet = w; d.setWet(w); }
        G.prog = pr; G.sub = inBand ? '딱 좋아요. 거품이 올라와요' : T > hi ? '너무 뜨거워요' : '아직 차가워요'; G.foam = pr; G.shiver = !inBand && T < lo && k > 2 ? 1 : 0;
        return pr >= 1;
      },
      end() { G.q.shampoo = clamp(G.q.shampoo * clamp(inT / Math.max(0.1, all) / 0.82, 0.25, 1), 0, 100); SND.water(0); SND.splash(); d.setWet(1); G.shiver = 0; for (let i = 0; i < 40; i++) { const s = d.hairs[Math.floor(Math.random() * d.hairs.length)], p = toScr(s.x, s.y); part({ x: p[0], y: p[1], vx: (Math.random() - 0.5) * 320, vy: -120 - Math.random() * 220, g: 700, r: 2 + Math.random() * 4, col: '#d8f2ff', life: 0.9 }); } },
      draw(t) {
        SC.tub(g, V.x + (d.by.tail ? 9 : 0) * V.s, V.y + 6, Math.min(W - side - 96, (d.half * 2 + 20) * V.s), 74 * V.s);
        const y0 = G.top + 40, y1 = G.bot - 34, x = Math.min(W - 44, V.x + (d.half + 62) * V.s), Y = (v) => lerp(y1, y0, clamp((v - 20) / 34, 0, 1)), lo = cen - c.band / 2, hi = cen + c.band / 2;
        g.fillStyle = '#fff'; SC.rr(g, x - 27, y0 - 34, 54, y1 - y0 + 58, 12); g.fill();
        g.fillStyle = '#7fb9e6'; SC.rr(g, x - 9, y0, 18, y1 - y0, 9); g.fill(); g.save(); g.clip(); g.fillStyle = '#e8624a'; g.fillRect(x - 9, y0, 18, Y(hi) - y0); g.fillStyle = '#26a27c'; g.fillRect(x - 9, Y(hi), 18, Y(lo) - Y(hi)); g.restore();
        g.fillStyle = SC.INK; g.beginPath(); g.moveTo(x - 11, Y(T)); g.lineTo(x - 26, Y(T) - 10); g.lineTo(x - 26, Y(T) + 10); g.fill(); g.fillRect(x - 12, Y(T) - 2.5, 24, 5);
        g.textAlign = 'center'; g.font = '21px "PG Sign", sans-serif'; g.fillStyle = inBand ? '#1c7a5e' : T > hi ? '#d9351f' : '#2f6fd0'; g.fillText(Math.round(T) + '도', x, y0 - 11);
        const px = ptr.x > 0 && !ptr.touch && !G.kb ? clamp(ptr.x, side + 40, x - 60) : V.x + Math.sin(t * 1.3) * d.hw * 0.7 * V.s, py = ptr.x > 0 && !ptr.touch && !G.kb ? clamp(ptr.y, G.top + 70, V.y - 60) : V.y + (d.hy - d.hh * 0.6) * V.s;
        g.save(); g.translate(px, py); SC.shower(g, clamp(V.s, 0.7, 1.15), 0.35 + open * 0.65, clamp((T - 20) / 34, 0, 1), t); g.restore();
      },
    };
  };

  // ---------- 3. 드라이 ----------
  const Dry = () => {
    const d = G.dog, c = G.cfg, cells = new Map(), CS = 46; let on = 0, kx = 0, ky = d.hy, vis = 0, cd = 0, heat = 24, drip = 0, tick = 0;
    for (const s of d.hairs) { const k = Math.floor(s.x / CS) + ':' + Math.floor(s.y / CS); let q = cells.get(k); if (!q) cells.set(k, (q = { x: 0, y: 0, n: 0, h: 24, list: [] })); q.list.push(s); q.x += s.x; q.y += s.y; q.n++; }
    for (const q of cells.values()) { q.x /= q.n; q.y /= q.n; }
    return {
      tip: STEP_HINT.dry, cells,
      update(dt) {
        const mx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), my = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0), kbOn = mx || my || keys.Space;
        if (kbOn) { G.kb = true; kx = clamp(kx + mx * 290 * dt, -d.half, d.half); ky = clamp(ky + my * 290 * dt, d.top, -8); }
        const run = ptr.down || kbOn; on = lerp(on, run ? 1 : 0, 0.25); let [x, y] = G.kb ? [kx, ky] : toDog(ptr.x, ptr.y); cd -= dt; heat = 24; const R = 58; let wet = 0, near = 0;
        for (const q of cells.values()) {
          const r = Math.hypot(q.x - x, q.y - y), f = run && r < R ? 1 - (r / R) * 0.55 : 0;
          if (f) { q.h += c.heat * f * dt; near += f; heat = Math.max(heat, q.h); } else q.h += (24 - q.h) * 0.24 * dt;
          if (q.h > 68 && cd <= 0) { cd = 1.3; for (const z of cells.values()) if (Math.hypot(z.x - x, z.y - y) < R * 1.4) z.h = Math.min(z.h, 46); SND.hot(); hurt('앗 뜨거! 한곳에 멈추지 마세요', 8, 8); }
          let ch = false; for (const s of q.list) { if (s.wet > 0) { const e = f ? 1 - Math.hypot(s.x - x, s.y - y) / (R * 1.35) : 0; if (e > 0) { const was = s.wet; s.wet = Math.max(0, s.wet - dt * 2.1 * e * clamp((q.h - 25) / 14, 0.15, 1)); if (was > 0.45 !== s.wet > 0.45 || Math.random() < 0.12) ch = true; } wet += s.wet; } }
          if (ch) for (const s of q.list) s.part.dirty = true;
        }
        wet /= d.hairs.length; SND.dryer(on > 0.1 ? on : 0, clamp((heat - 24) / 44, 0, 1)); G.prog = clamp((1 - wet) / 0.92, 0, 1); G.sub = heat > 56 ? '뜨거워요. 옮기세요!' : run && near ? '좋아요. 계속 움직이세요' : '젖어서 어두운 털을 말리세요';
        tick -= dt; if (heat > 56 && tick < 0) { tick = 0.22; SND.warn(); }
        drip -= dt; if (drip < 0 && wet > 0.2) { drip = 0.16; const s = d.hairs[Math.floor(Math.random() * d.hairs.length)]; if (s.wet > 0.5) { const p = toScr(s.x, s.y); part({ x: p[0], y: p[1], vy: 60, g: 420, r: 2.6, col: '#d8f2ff', life: 0.7 }); } }
        return G.prog >= 1;
      },
      end() { SND.dryer(0); d.setWet(0); },
      draw(t) {
        for (const q of cells.values()) if (q.h > 48) { const [x, y] = toScr(q.x, q.y), r = 46 * V.s, a = clamp((q.h - 48) / 22, 0, 1) * 0.55, gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, `rgba(232,65,47,${a})`); gr.addColorStop(1, 'rgba(232,65,47,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
        let x = ptr.x, y = ptr.y; if (G.kb) [x, y] = toScr(kx, ky); if (x < -100) return; const h = clamp((heat - 24) / 44, 0, 1), s = clamp(V.s, 0.75, 1.2);
        g.save(); g.translate(x, y); SC.dryer(g, s, on > 0.2, h, t);
        if (on > 0.2) { g.fillStyle = heat > 56 ? '#d9351f' : heat > 38 ? '#1c7a5e' : SC.INK; SC.rr(g, -40, -78 * s, 80, 34, 8); g.fill(); g.fillStyle = '#fff'; g.font = '21px "PG Sign", sans-serif'; g.textAlign = 'center'; g.fillText(Math.round(heat) + '도', 0, -78 * s + 25); } g.restore();
      },
    };
  };

  // ---------- 4. 발톱 ----------
  const Nails = () => {
    const c = G.cfg, d = G.dog, dark = d.spec.darkNail, N = c.nails, L = 122; const list = []; let paw, i = 0, ph = Math.random() * 6, wait = 0.5, slide = 1, snap = 0, flash = 0, k = 0, S = { s: 1, x: 0, y: 0 }, pts = 0;
    for (let n = 0; n < N; n++) list.push({ q: 0.4 + Math.random() * 0.26, cut: 0, done: false, ouch: false });
    const pawOf = (n) => Math.floor(n / 4);
    const mk = () => { paw = new Paw(d.spec, 60 + pawOf(i), Math.min(2, S.s * D), pawOf(i) % 2); };
    const M = {
      tip: STEP_HINT.nails, act: '깎기', list, get u() { return M.pos(); }, get i() { return i; },
      layout() { const cw = W - side, h = G.bot - G.top; S.s = Math.min((cw - 16) / 330, h / 470, 1.45); S.x = side + cw / 2; S.y = G.bot - 118 * S.s - 14; mk(); },
      pos: () => 0.5 + 0.49 * Math.sin(ph),
      ready: () => wait <= 0 && slide > 0.98 && i < N,
      press() {
        if (!M.ready()) return; const n = list[i], u = M.pos(), gap = n.q - u, [x, y] = M.at(i, u); snap = 1;
        if (u <= n.cut + 0.015) { SND.clip(false); word('헛손질', x, y - 26); wait = 0.15; return; }
        part({ kind: 'nail', x, y: y + 12, vx: (Math.random() - 0.5) * 220, vy: -190, g: 800, col: dark ? '#4b4652' : '#efd3b0', life: 1 }); n.cut = u;
        if (gap <= 0.005) { n.done = n.ouch = true; pts += 20; hurt('깨갱! 혈관을 건드렸어요', 17, 0); wait = 0.95; }
        else if (gap <= 0.19) { n.done = true; pts += 100; SND.clip(true); word('딱 좋아!', x, y - 26, '#1c7a5e'); mood(3); face('happy', 0.7); wait = 0.45; }
        else if (gap <= 0.36) { n.done = true; pts += 78; SND.clip(false); word('깔끔', x, y - 26); wait = 0.45; }
        else { SND.clip(false); word('아직 길어요', x, y - 26, '#a45b00'); pts -= 6; wait = 0.2; }
        if (n.done) { i++; if (i < N && i % 4 === 0) { wait = 1.1; slide = -1; } }
      },
      at(n, u) { const x = paw.toeX[n % 4], y0 = paw.toeY[n % 4] + 6; return [S.x + x * S.s, S.y + (y0 + L * (1 - u)) * S.s]; },
      update(dt) {
        k += dt; wait -= dt; snap = Math.max(0, snap - dt * 7); if (slide < 1) { const b = slide; slide = Math.min(1, slide + dt * 2.6); if (b < 0 && slide >= 0) mk(); }
        const jerk = c.nails >= 6 && k % 5 > 4.3 ? 1.7 : 1; if (wait <= 0) ph += dt * c.speed * TAU * jerk; flash = dark ? (k % 1.7 < 0.72 ? 1 : 0) : 1;
        G.prog = i / N; G.sub = dark ? '검은 발톱이에요. 손전등이 비칠 때 혈관을 보세요' : `남은 발톱 ${N - i}개`; G.q.nails = clamp(pts / Math.max(1, i), 0, 100); return i >= N && wait <= 0;
      },
      end() { G.nailLong = 0; G.q.nails = clamp(pts / N, 0, 100); },
      draw(t) {
        const off = slide < 0 ? (1 + slide) * -560 : slide < 1 ? (1 - slide) * -560 : 0; const base = pawOf(slide < 0 ? i - 1 : Math.min(i, N - 1)) * 4;
        g.fillStyle = '#ef6aa0'; const tw = Math.min(W - side, 420 * S.s); g.save(); g.fillStyle = '#f7a6c6'; SC.rr(g, S.x - tw / 2, S.y - 250 * S.s, tw, 460 * S.s, 14); g.fill(); g.fillStyle = '#fff'; g.fillRect(S.x - tw / 2, S.y + 142 * S.s, tw, 9 * S.s); g.restore();
        g.save(); g.translate(S.x, S.y + off * S.s + Math.sin(t * 2) * 1.5); g.scale(S.s, S.s);
        for (let j = 0; j < 4; j++) {
          const n = list[base + j], x = paw.toeX[j], y0 = paw.toeY[j] + 6; const cut = n ? n.cut : 0.55, q = n ? n.q : 0.6, cur = base + j === i && slide >= 1, yq = y0 + L * (1 - q); g.save(); g.translate(x, 0);
          g.beginPath(); g.rect(-40, y0 - 60, 80, 60 + L * (1 - cut)); g.clip();
          const shape = () => { g.beginPath(); g.moveTo(-19, y0 - 40); g.lineTo(-18, y0 + 30); g.quadraticCurveTo(-15, y0 + L * 0.75, 3, y0 + L); g.quadraticCurveTo(17, y0 + L * 0.7, 18, y0 + 30); g.lineTo(19, y0 - 40); g.closePath(); };
          shape(); g.fillStyle = dark ? '#433e4a' : '#f3dcbc'; g.fill(); g.save(); shape(); g.clip(); g.fillStyle = dark ? '#5d5766' : '#fff2dd'; g.fillRect(-13, y0 - 40, 7, L + 40); g.fillStyle = 'rgba(40,30,40,.14)'; g.fillRect(9, y0 - 40, 12, L + 40);
          if (!dark || (cur && flash) || (n && n.done)) { g.globalAlpha = dark ? 0.9 : 0.85; g.fillStyle = '#ee6f7f'; g.beginPath(); g.moveTo(-11, y0 - 40); g.lineTo(-9, yq - 16); g.quadraticCurveTo(0, yq + 8, 9, yq - 16); g.lineTo(11, y0 - 40); g.fill(); g.globalAlpha = 1; } g.restore(); g.restore();
          if (n && n.ouch) { g.save(); g.translate(x, y0 + L * (1 - cut) - 8); g.rotate(-0.15); g.fillStyle = '#f0b98a'; SC.rr(g, -25, -10, 50, 20, 10); g.fill(); g.fillStyle = '#fff'; g.fillRect(-8, -8, 16, 16); g.restore(); }
          if (cur && c.line) { const ys = y0 + L * (1 - q + 0.1); g.strokeStyle = '#1c7a5e'; g.lineWidth = 4; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(-32 + x, ys); g.lineTo(32 + x, ys); g.stroke(); g.setLineDash([]); }
        }
        paw.draw(g); g.restore();
        if (dark && flash && i < N && slide >= 1) { const [x, y] = M.at(i, 0.6), gr = g.createRadialGradient(x, y, 6, x, y, 84 * S.s); gr.addColorStop(0, 'rgba(255,246,190,.5)'); gr.addColorStop(1, 'rgba(255,246,190,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 84 * S.s, 0, TAU); g.fill(); }
        if (i < N && slide >= 1) { const [x, y] = M.at(i, M.pos()); g.save(); g.translate(x, y); SC.clipper(g, S.s * 0.86, 1 - snap); g.restore(); }
        // 표정 창
        const r = Math.min(58, (W - side) * 0.13), fx = side + r + 18, fy = G.top + r + 4; g.save(); g.beginPath(); g.arc(fx, fy, r, 0, TAU); g.fillStyle = '#d3ebe5'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.clip(); const s = r / (d.hw + 16); g.translate(fx, fy - (d.hy - 4) * s); g.scale(s, s); d.draw(g, { t, mood: look() }); g.restore();
      },
    };
    return M;
  };
  const MAKE = { brush: Brush, shampoo: Shampoo, dry: Dry, nails: Nails };

  // ---------- 진행 ----------
  function look() { if (G.faceT > 0) return G.faceM; return G.phase === 'end' ? 'happy' : G.mood < 30 ? 'scared' : G.mood > 74 && G.step === 'shampoo' && !G.shiver ? 'sleepy' : 'calm'; }
  function begin(kind, idx) {
    const el = kind === 'endless', prev = G; const cfg = el ? PG.endlessStage(idx, Math.random, prev && prev.cfg ? prev.cfg.dog.id : '') : STAGES[idx];
    const dog = new Dog(cfg.dog, el ? 100 + Math.floor(Math.random() * 9e3) : 40 + idx, { res: 1.2 }); dog.tangle(cfg.steps.includes('brush') ? cfg.knots : 0, PG.rng(el ? Math.floor(Math.random() * 1e6) : idx + 5 + Math.floor(Math.random() * 40)));
    if (!cfg.steps.includes('brush')) dog.smooth(); if (cfg.steps.includes('dry') && !cfg.steps.includes('shampoo') && !cfg.steps.includes('brush')) dog.setWet(1);
    SND.hush(); P.length = 0;
    G = { kind, idx, cfg, dog, n: 0, step: cfg.steps[0], phase: 'intro', pt: 0, mood: 80, time: cfg.time, treats: el ? 1 : 2, q: {}, slips: 0, hairs: 0, foam: 0, faceT: 0, faceM: 'calm', shake: 0, nailLong: cfg.steps.includes('nails') ? 1 : 0, prog: 0, sub: '', kb: false, lives: el ? (prev && prev.keep ? prev.lives : 3) : 0, pts: el && prev && prev.keep ? prev.pts : 0, S: null };
    for (const s of cfg.steps) G.q[s] = 100;
    mode = 'play'; $('home').hidden = true; $('play').hidden = false; document.querySelectorAll('dialog[open]').forEach((x) => x.close());
    $('tkFace').src = portrait(cfg.dog); $('tkName').textContent = cfg.dog.name; $('tkBreed').textContent = cfg.dog.breed; $('tkAsk').textContent = cfg.dog.ask; $('tkOwner').textContent = cfg.dog.owner; $('tkTrait').textContent = cfg.dog.trait;
    $('lives').hidden = !el; drawLives(); if (document.activeElement) document.activeElement.blur(); cv.focus({ preventScroll: true }); setStep();
    if (idx === 0 && !el) SND.bark();
  }
  function drawLives() { $('lives').innerHTML = [0, 1, 2].map((i) => icon('heart', i < G.lives ? '' : 'off')).join(''); $('lives').setAttribute('aria-label', `남은 하트 ${G.lives}개`); }
  function setStep() {
    const s = (G.step = G.cfg.steps[G.n]); if (s === 'dry' && G.dog.hairs[0].wet < 1) G.dog.setWet(1);
    G.phase = 'intro'; G.pt = 0; G.prog = 0; G.sub = ''; G.kb = false; keys.Space = false; ptr.down = false; G.S = MAKE[s]();
    $('steps').innerHTML = G.cfg.steps.map((q, i) => `<li class="${i < G.n ? 'ok' : i === G.n ? 'now' : ''}"${i === G.n ? ' aria-current="step"' : ''}>${i < G.n ? icon('check') : ''}${STEP_NAME[q]}</li>`).join('');
    const a = $('btnAct'); a.hidden = !G.S.act; a.textContent = G.S.act || ''; a.classList.remove('held');
    $('tkKeys').textContent = { brush: '화살표 키로 빗질, T 간식', shampoo: '스페이스를 눌러 온수, T 간식', dry: '화살표 키로 이동, T 간식', nails: '스페이스로 깎기, T 간식' }[s];
    layout(); toast(`${G.n + 1}. ${STEP_NAME[s]}`);
  }
  function stepDone() { G.S.end(); face('happy', 1); SND.step(); G.phase = 'outro'; G.pt = 0; G.prog = 1; word(['완료!', '좋아요!', '깨끗!'][G.n % 3], V.x, G.top + 60, '#1c7a5e'); }
  function finish() {
    G.phase = 'end'; G.pt = 0; G.step = 'done'; G.S = null; G.foam = 0; G.dog.smooth(); G.dog.setWet(0); G.nailLong = 0; $('btnAct').hidden = true; layout(); SND.hush(); SND.fanfare();
    const st = G.cfg.steps, avg = st.reduce((a, s) => a + G.q[s], 0) / st.length; G.score = Math.round(clamp(avg * 0.72 + G.mood * 0.28 + (G.time > G.cfg.time * 0.35 ? 3 : 0), 0, 100)); G.stars = G.score >= 88 ? 3 : G.score >= 72 ? 2 : G.score >= 55 ? 1 : 0;
    const col = ['#e8412f', '#f6c12d', '#2f6fd0', '#ffffff', '#ef6aa0']; if (!calm.matches) for (let i = 0; i < 70; i++) part({ kind: 'conf', x: V.x + (Math.random() - 0.5) * (W - side) * 0.8, y: G.top - Math.random() * 80, vx: (Math.random() - 0.5) * 80, vy: 90 + Math.random() * 160, g: 60, r: 5 + Math.random() * 4, col: col[i % 5], life: 2.6 });
    for (let i = 0; i < 8; i++) part({ kind: 'heart', x: V.x + (Math.random() - 0.5) * 220 * V.s, y: V.y - 120 * V.s - Math.random() * 120, vy: -50, r: 12 + Math.random() * 8, life: 1.8, rot: 0, vr: 0 });
  }
  function fail(why) { if (G.phase === 'end' || G.phase === 'dead') return; G.phase = 'dead'; G.pt = 0; G.why = why; G.score = 0; G.stars = 0; SND.hush(); SND.fail(); toast(why === 'mood' ? '도저히 못 참겠대요' : '다음 예약 손님이 왔어요', true); }
  function result() {
    G.phase = 'over'; const { cfg, kind, idx, stars, score } = G, d = cfg.dog, el = kind === 'endless', ok = stars > 0; SND.hush();
    if (!el && ok) { save.stars[idx] = Math.max(save.stars[idx], stars); save.score[idx] = Math.max(save.score[idx], score); }
    if (el) { if (ok) { G.pts += score * 100 + Math.round(G.time) * 20; } else G.lives--; const n = served(); save.best = Math.max(save.best, n); save.bestPts = Math.max(save.bestPts, G.pts); drawLives(); }
    store(); const over = el && G.lives <= 0;
    const b = $('rsBefore'), a = $('rsAfter'), q = new Dog(d, 40, { res: 1 }); q.tangle(9, PG.rng(3)); const put = (c, im) => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); };
    put(b, q.snapshot(320, 380, { mood: 'scared', nails: 1 })); if (ok) { q.smooth(); put(a, q.snapshot(320, 380, { mood: 'happy', acc: true })); } else put(a, q.snapshot(320, 380, { mood: 'hurt', nails: 1, foam: 0.12 }));
    $('rsAfterCap').textContent = ok ? '찾을 때' : '그대로 귀가';
    $('rsStars').innerHTML = [0, 1, 2].map((i) => icon('star', i < stars ? 'on' : '')).join(''); $('rsStars').setAttribute('aria-label', `별 3개 중 ${stars}개`); [...$('rsStars').children].forEach((s, i) => { s.style.animationDelay = 0.2 + i * 0.22 + 's'; if (i < stars) setTimeout(() => G && G.phase === 'over' && SND.star(i), 220 + i * 220); });
    $('rsTitle').textContent = over ? `오늘 영업 끝! ${served()}마리 미용` : ok ? `만족도 ${score}점` : G.why === 'mood' ? `${d.name}, 문 열고 탈출` : G.why === 'time' ? '예약 시간 초과' : `만족도 ${score}점, 재방문 없음`;
    $('rsLine').textContent = `“${ok ? (stars > 1 ? d.love : d.meh) : G.why === 'mood' ? '우리 애가 왜 벌써 집에 와 있죠?' : G.why === 'time' ? '아직도 반만 하셨어요?' : '음… 모자를 하나 사야겠네요.'}”`;
    const rows = ok || !G.why ? cfg.steps.map((s) => [STEP_NAME[s], Math.round(G.q[s]) + '점']).concat([['남은 기분', Math.round(G.mood) + '점']]) : [['끝낸 과정', `${G.n} / ${cfg.steps.length}`], ['실수', G.slips + '번']];
    if (el) rows.push(['누적 점수', G.pts.toLocaleString('ko-KR')], ['최고 기록', save.best + '마리']);
    $('rsTable').innerHTML = rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
    $('rsCert').hidden = el || !ok; $('rsRetry').hidden = el || !ok; const nx = $('rsNext'); G.next = el ? (over ? 'again' : 'more') : !ok ? 'retry' : idx < 9 ? 'next' : 'master';
    nx.textContent = { again: '새로 영업 시작', more: '다음 예약 받기', retry: '바로 다시 도전', next: '다음 손님', master: '상장 받기' }[G.next]; $('dlgResult').showModal(); nx.focus();
  }
  const served = () => G.count || 0;
  function next() {
    const k = G.next, i = G.idx;
    if (k === 'retry') begin('stage', i); else if (k === 'next') { if (unlocked(i + 1)) brief(i + 1); } else if (k === 'master') openCert(null);
    else if (k === 'again') startEndless(); else { const c = G.count; G.keep = true; begin('endless', i + 1); G.count = c; }
  }
  function startEndless() { G = null; begin('endless', 0); G.count = 0; }

  // ---------- 매 프레임 ----------
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; clockT += dt;
    if (toastT > 0 && (toastT -= dt) <= 0) $('toast').className = 'toast';
    if (mode === 'home') { if (!document.hidden && scrollY < hero.clientHeight) drawHero(clockT); return; }
    if (!G || !W || G.phase === 'over') return; const paused = !!document.querySelector('dialog[open]');
    if (!paused) tick(dt); if (G.phase !== 'over') render(clockT, paused ? 0 : dt);
  }
  function tick(dt) {
    G.pt += dt; G.faceT -= dt; G.shake = Math.max(0, G.shake - dt);
    if (G.phase === 'intro') { if (G.S.update && G.pt > 0.75) G.phase = 'run'; }
    else if (G.phase === 'run') {
      G.time -= dt; mood(-G.cfg.imp * dt); if (G.phase !== 'run') return; if (G.time <= 0) { G.time = 0; fail('time'); return; }
      if (G.time < 10 && Math.ceil(G.time) !== G.lastS) { G.lastS = Math.ceil(G.time); SND.warn(); }
      const held = ptr.down || keys.Space || G.btn; if (G.S.hold) $('btnAct').classList.toggle('held', !!held); if (G.S.update(dt, held) && G.phase === 'run') stepDone();
    } else if (G.phase === 'outro') { if (G.step === 'shampoo') G.foam = Math.max(0, 1 - G.pt * 1.6); if (G.pt > 0.85) { G.foam = 0; G.n++; if (G.n < G.cfg.steps.length) setStep(); else finish(); } }
    else if (G.phase === 'end') { if (G.pt > 2.1) { if (G.kind === 'endless' && G.stars) G.count = (G.count || 0) + 1; result(); } }
    else if (G.phase === 'dead') { if (G.pt > 1.3) result(); }
    hud();
  }
  const shown = {};
  function put(id, k, v) { if (shown[id + k] === v) return; shown[id + k] = v; if (k === 'text') $(id).textContent = v; else if (k === 'w') $(id).style.transform = `scaleX(${v})`; }
  function hud() {
    put('moodBar', 'w', (G.mood / 100).toFixed(3)); const mb = $('moodBar').closest('.meter'), cl = 'meter mood' + (G.mood < 30 ? ' low' : G.mood < 55 ? ' mid' : ''); if (mb.className !== cl) mb.className = cl;
    put('clock', 'text', String(Math.ceil(G.time))); $('clock').parentNode.classList.toggle('low', G.time < 15); put('jobBar', 'w', clamp(G.prog, 0, 1).toFixed(3));
    put('tip', 'text', G.phase === 'end' ? `${G.cfg.dog.name} 미용 끝!` : G.phase === 'intro' || !G.sub || (G.phase === 'run' && G.prog < 0.04 && G.pt < 4) ? (G.S ? G.S.tip : '') : G.sub);
    put('treatN', 'text', String(G.treats)); $('btnTreat').disabled = !G.treats || G.phase !== 'run';
  }
  function render(t, dt) {
    background(); const d = G.dog, sh = G.shake > 0 && !calm.matches ? Math.sin(t * 70) * 5 * (G.shake / 0.35) : G.shiver ? Math.sin(t * 60) * 1.6 : 0;
    if (G.step === 'nails' && G.S) { g.save(); g.translate(sh, 0); G.S.draw(t); g.restore(); }
    else {
      const w = (d.half * 2 - 10) * V.s; if (G.step !== 'shampoo') SC.mat(g, V.x + (d.by.tail ? 14 : 0) * V.s, V.y + 6, w);
      g.save(); if (G.step === 'shampoo') { g.beginPath(); g.rect(0, 0, W, V.y - 12); g.clip(); } g.translate(V.x + sh, V.y - (G.phase === 'end' && !calm.matches ? Math.abs(Math.sin(G.pt * 7)) * 14 * Math.max(0, 1 - G.pt / 1.6) : 0)); g.scale(V.s, V.s);
      const a = [(ptr.x - V.x) / W, (ptr.y - V.y - d.hy * V.s) / H]; d.draw(g, { t, mood: look(), foam: G.foam, nails: G.nailLong, acc: G.phase === 'end', wag: G.phase === 'end' || G.faceM === 'happy' && G.faceT > 0, smile: G.mood > 60, look: [clamp(a[0] * 2, -1, 1), clamp(a[1] * 2, -1, 1)] }); g.restore();
      if (G.S) G.S.draw(t);
    }
    if (G.munch > 0) { G.munch -= dt; const [x, y] = G.step === 'nails' && G.S ? [side + 74, G.top + 90] : toScr(0, d.ny + 24); g.save(); g.translate(x, y); g.rotate(-0.4); const s = clamp(G.munch, 0.3, 1); g.scale(s, s); g.fillStyle = '#f7e2b8'; g.strokeStyle = '#a8752f'; g.lineWidth = 3; g.beginPath(); SC.rr(g, -20, -6, 40, 12, 5); g.fill(); g.stroke(); for (const [a, b] of [[-20, -6], [-20, 6], [20, -6], [20, 6]]) { g.beginPath(); g.arc(a, b, 8, 0, TAU); g.fill(); g.stroke(); } g.fillRect(-20, -5, 40, 10); g.restore(); }
    parts(dt);
  }

  // ---------- 가게 앞 화면 ----------
  const faces = {}, dims = 176;
  function portrait(d) { if (!faces[d.id]) faces[d.id] = new Dog(d, 11, { res: 0.95, step: 8.4 }).portrait(dims * 1.5, dims * 1.5, { mood: 'calm', acc: d.acc[0] === 'bow' && !d.fringe }).toDataURL(); return faces[d.id]; }
  function drawHero(t) {
    const [w, h] = sizeCanvas(hero); if (!w) return; if (!heroBg || heroBg.width !== hero.width || heroBg.height !== hero.height) {
      heroBg = document.createElement('canvas'); heroBg.width = hero.width; heroBg.height = hero.height; const b = heroBg.getContext('2d'); b.scale(D, D); const base = h - (h > 640 ? 128 : 104); SC.tiles(b, w, h, 76); const sb = document.querySelector('.sign').getBoundingClientRect().height;
      if (h > 600 && w > 440) { SC.shelf(b, w - 176, sb + (base - sb) * 0.32, 150, 1); SC.shelf(b, 26, sb + (base - sb) * 0.32, 130, 0); }
      b.fillStyle = 'rgba(12,60,66,.2)'; b.fillRect(0, sb, w, 10); b.fillStyle = '#dfe8ec'; b.fillRect(0, base, w, 26); b.fillStyle = '#f8fbfc'; b.fillRect(0, base, w, 5); b.fillStyle = '#c2d1d8'; b.fillRect(0, base + 26, w, h); b.fillStyle = '#a9bcc6'; b.fillRect(0, base + 24, w, 4); hero._ = { base, sb };
    }
    const { base, sb } = hero._, i = nextIdx(), dd = PG.DOGS[i]; if (!heroDog || heroDog.spec !== dd) { heroDog = new Dog(dd, 40 + i, { res: 1.6 }); heroDog.tangle(7, PG.rng(i + 5)); }
    hg.setTransform(1, 0, 0, 1, 0, 0); hg.drawImage(heroBg, 0, 0); hg.setTransform(D, 0, 0, D, 0, 0);
    const s = Math.min((w * 0.86) / (heroDog.half * 2), (base - sb - 22) / -heroDog.top, 1.7); SC.mat(hg, w / 2, base + 8, heroDog.half * 1.9 * s); hg.save(); hg.translate(w / 2 - (heroDog.by.tail ? 14 * s : 0), base + 4); hg.scale(s, s); heroDog.draw(hg, { t, mood: t % 5.2 > 5 ? 'sleepy' : 'calm', nails: 1 }); hg.restore();
  }
  const nextIdx = () => { const i = save.stars.findIndex((s) => !s); return i < 0 ? 9 : i; };
  function home() {
    SND.hush(); G = null; mode = 'home'; $('play').hidden = true; $('home').hidden = false; document.querySelectorAll('dialog[open]').forEach((x) => x.close()); heroBg = null;
    const i = nextIdx(), all = save.stars.every(Boolean); $('btnContinue').textContent = all ? '대걸레 다시 만나기' : `${i + 1}번 손님 ${PG.DOGS[i].name} 받기`; $('endBest').textContent = save.best ? `최고 ${save.best}마리` : '하트 3개 도전'; $('starTotal').textContent = save.stars.reduce((a, b) => a + b, 0); $('btnMaster').disabled = false; $('btnMaster').hidden = !save.stars.some(Boolean);
    $('list').innerHTML = PG.DOGS.map((d, n) => { const ok = unlocked(n), s = save.stars[n]; return `<li><button class="guest" data-i="${n}"${ok ? '' : ' disabled'}><i class="pic"><img src="${portrait(d)}" alt="" width="88" height="88"></i><span><strong>${n + 1}. ${ok ? d.name : '예약 대기'}</strong><em>${ok ? d.breed + ', ' + d.trait : `${n}번 손님을 마치면 열려요`}</em><span class="stars-s">${ok ? [0, 1, 2].map((k) => icon('star', k < s ? 'on' : '')).join('') + (s ? `<b>${save.score[n]}점</b>` : '') : icon('lock')}</span></span></button></li>`; }).join('');
  }
  let briefI = 0;
  function brief(i) {
    briefI = i; const c = STAGES[i], d = c.dog; $('dlgResult').close(); $('bfFace').src = portrait(d); $('bfNo').textContent = `${i + 1}번 손님 · ${d.breed} · ${d.trait}`; $('bfName').textContent = d.name; $('bfAsk').textContent = `“${d.ask}”`;
    $('bfSteps').innerHTML = c.steps.map((s) => `<li><b>${STEP_NAME[s]}</b><span>${{ brush: `매듭 ${c.knots}개. ${c.hint ? '화살표 방향으로 쓸어 주세요' : '화살표 없이 털 방향을 읽으세요'}`, shampoo: `${d.temp}도 근처를 좋아해요${c.tap ? '. 윗집 물 사용 주의' : ''}`, dry: '한곳에 오래 두면 뜨거워요', nails: d.darkNail ? `${c.nails}개. 검은 발톱이라 혈관이 잠깐씩만 보여요` : `${c.nails}개. ${c.line ? '초록 점선이 안전선' : '분홍 혈관 바로 아래까지'}` }[s]}</span></li>`).join(''); $('dlgBrief').showModal(); $('bfGo').focus();
  }
  function pause() { if (mode !== 'play' || !G || !['intro', 'run', 'outro'].includes(G.phase) || document.querySelector('dialog[open]')) return; SND.hush(); ptr.down = false; G.btn = false; for (const k in keys) keys[k] = false; $('dlgPause').showModal(); $('psGo').focus(); }
  function treat() { if (!G || G.phase !== 'run' || !G.treats || document.querySelector('dialog[open]')) return; G.treats--; mood(28); G.munch = 1; face('happy', 1.2); SND.munch(); const [x, y] = toScr(0, G.dog.hy); word('냠냠', G.step === 'nails' ? side + 90 : x, G.step === 'nails' ? G.top + 150 : y - 60, '#a45b00'); hud(); }
  function muteUI() { document.querySelectorAll('.mute').forEach((b) => { b.querySelector('use').setAttribute('href', save.muted ? '#i-mute' : '#i-sound'); b.setAttribute('aria-label', save.muted ? '소리 켜기' : '소리 끄기'); b.setAttribute('aria-pressed', String(save.muted)); }); }
  function mute() { SND.init(); save.muted = !save.muted; SND.setMuted(save.muted); store(); muteUI(); if (!save.muted) SND.ui(); }

  // ---------- 인증서 ----------
  let certI = null;
  function drawCert() { const c = $('ctView'); if (certI == null) PG.cert.master(c, { stars: save.stars, best: save.best, name: save.name }); else PG.cert.stageCard(c, { idx: certI, cfg: STAGES[certI], stars: save.stars[certI], score: save.score[certI], name: save.name }); }
  function openCert(i) { certI = i; $('ctTitle').textContent = i == null ? '상장' : `${PG.DOGS[i].name} 미용 인증서`; $('ctName').value = save.name; PG.cert.ready().then(() => { drawCert(); if (!$('dlgCert').open) $('dlgCert').showModal(); }); }
  let nameT; $('ctName').addEventListener('input', (e) => { save.name = e.target.value.trim().slice(0, 10); store(); clearTimeout(nameT); nameT = setTimeout(drawCert, 220); });
  $('ctSave').addEventListener('click', () => { clearTimeout(nameT); drawCert(); $('ctView').toBlob((b) => { if (!b) { $('ctSave').textContent = '저장 실패, 다시 누르기'; return; } const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = certI == null ? 'pet-grooming-award.png' : `pet-grooming-stage${String(certI + 1).padStart(2, '0')}.png`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); $('ctSave').textContent = '저장했어요'; setTimeout(() => ($('ctSave').textContent = 'PNG 저장'), 1600); }, 'image/png'); });

  // ---------- 입력 ----------
  const place = (e) => { const r = cv.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.touch = e.pointerType === 'touch'; };
  cv.addEventListener('pointerdown', (e) => { if (e.button || ptr.down) return; e.preventDefault(); SND.init(); place(e); ptr.id = e.pointerId; ptr.down = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } if (!G) return; G.kb = false; if (G.phase === 'run') { if (G.S.down) G.S.down(); if (G.S.press) G.S.press(); } else if (G.phase === 'intro' && G.S.down) G.S.down(); });
  cv.addEventListener('pointermove', (e) => { if (ptr.down && e.pointerId !== ptr.id) return; const l = ptr.down && e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (G && !ptr.down && G.kb && Math.abs(e.movementX) + Math.abs(e.movementY) > 2) G.kb = false; for (const q of l.length ? l : [e]) { place(q); if (G && G.phase === 'run' && G.S.move) G.S.move(); } });
  const up = (e) => { if (e.pointerId === ptr.id) { ptr.down = false; if (ptr.touch && G && G.step !== 'shampoo') ptr.x = -999; } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  const act = $('btnAct'); act.addEventListener('pointerdown', (e) => { e.preventDefault(); SND.init(); if (!G) return; G.btn = true; try { act.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } if (G.phase === 'run' && G.S.press) G.S.press(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) act.addEventListener(n, () => { if (G) G.btn = false; }); act.addEventListener('contextmenu', (e) => e.preventDefault());
  const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, ALT = { KeyA: 'ArrowLeft', KeyD: 'ArrowRight', KeyW: 'ArrowUp', KeyS: 'ArrowDown', Enter: 'Space' };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return; if (e.code === 'KeyM' && !e.repeat) return mute(); if (mode !== 'play' || !G || document.querySelector('dialog[open]')) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); return pause(); } if (e.code === 'KeyT' && !e.repeat) return treat();
    if (e.target.tagName === 'BUTTON' && e.target.id !== 'btnAct' && (e.code === 'Enter' || e.code === 'Space')) return; const c = ALT[e.code] || e.code; if (!DIR[c] && c !== 'Space') return; e.preventDefault(); SND.init(); const was = keys[c]; keys[c] = true; if (was || G.phase !== 'run') return;
    if (DIR[c] && G.S.key) G.S.key(...DIR[c]); if (c === 'Space') { G.kb = true; if (G.S.press) G.S.press(); }
  });
  addEventListener('keyup', (e) => { const c = ALT[e.code] || e.code; if (keys[c]) { keys[c] = false; if (mode === 'play' && c === 'Space' && e.target.id === 'btnAct') e.preventDefault(); } });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; ptr.down = false; if (G) G.btn = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); SND.suspend(); } else SND.resume(); });
  addEventListener('resize', layout); if (window.ResizeObserver) new ResizeObserver(layout).observe(cv);
  document.addEventListener('pointerdown', SND.init, { capture: true, passive: true });

  $('list').addEventListener('click', (e) => { const b = e.target.closest('.guest'); if (b && !b.disabled) { SND.init(); SND.ui(); brief(+b.dataset.i); } });
  const on = (id, f) => $(id).addEventListener('click', () => { SND.init(); SND.ui(); f(); });
  on('btnContinue', () => brief(nextIdx())); on('btnEndless', startEndless); on('btnHelp', () => $('dlgHelp').showModal()); on('btnMaster', () => openCert(null)); on('bfGo', () => begin('stage', briefI)); on('btnPause', pause);
  on('psGo', () => $('dlgPause').close()); on('psRetry', () => (G.kind === 'endless' ? startEndless() : begin('stage', G.idx))); on('psHome', home); on('rsHome', home); on('rsRetry', () => begin('stage', G.idx)); on('rsNext', next); on('rsCert', () => openCert(G.idx));
  on('btnReset', () => $('dlgReset').showModal()); on('rtGo', () => { save = Object.assign(blank(), { muted: save.muted }); store(); home(); });
  $('btnTreat').addEventListener('click', () => { SND.init(); treat(); cv.focus({ preventScroll: true }); });
  document.querySelectorAll('.mute').forEach((b) => b.addEventListener('click', mute)); document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { b.closest('dialog').close(); if (mode === 'play' && b.closest('#dlgBrief')) home(); }));
  $('dlgResult').addEventListener('cancel', (e) => { e.preventDefault(); home(); }); $('dlgBrief').addEventListener('cancel', (e) => { if (mode === 'play') { e.preventDefault(); home(); } });

  // 화면 상태 읽기 전용 (검증용)
  PG.inspect = () => { if (!G) return { mode, save: JSON.parse(JSON.stringify(save)) }; const o = { mode, kind: G.kind, idx: G.idx, step: G.step, phase: G.phase, mood: G.mood, time: G.time, prog: G.prog, q: Object.assign({}, G.q), score: G.score, stars: G.stars, lives: G.lives, slips: G.slips, treats: G.treats, paused: !!document.querySelector('dialog[open]'), view: Object.assign({}, V) }; const S = G.S; if (S && G.phase === 'run') { if (G.step === 'brush') { const a = S.target; if (a) { const p = toScr(a.x, a.y); o.target = { x: p[0], y: p[1], grain: a.grain }; } } if (G.step === 'shampoo') { o.temp = S.temp; o.band = S.band; } if (G.step === 'dry') { let b = null; for (const c of S.cells.values()) { const w = c.list.reduce((m, s) => m + s.wet, 0); if (!b || w > b.w) { const p = toScr(c.x, c.y); b = { w, x: p[0], y: p[1], h: c.h }; } } o.target = b; } if (G.step === 'nails' && S.i < S.list.length) { o.u = S.u; o.quick = S.list[S.i].q; o.cut = S.list[S.i].cut; o.ready = S.ready(); } } return o; };
  SND.setMuted(save.muted); muteUI(); home(); requestAnimationFrame(frame); PG.cert.ready();
})();
