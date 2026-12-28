/* 조제 세 단계: 저울질, 달이기, 포장. 각 단계는 update/draw/pointer/key 를 가진 객체 */
(function () {
  'use strict';
  const A = window.HCArt, C = A.C, D = window.HC, S = window.HCAudio;
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const fmt = function (v) { return String(Math.round(v * 10) / 10); };

  // 받침 유무로 은/는 고르기
  const eun = function (w) { return w + ((w.charCodeAt(w.length - 1) - 44032) % 28 ? '은' : '는'); };

  function counter(g, W, H, y) {
    g.fillStyle = '#b97443'; g.fillRect(0, y, W, H - y);
    A.grain(g, 0, y, W, H - y, 9, 'rgba(84,36,28,.2)');
    g.fillStyle = '#d18f5a'; g.fillRect(0, y, W, 4);
  }

  /* ---------- 1. 저울질 ---------- */
  function Weigh(G) {
    const cab = G.cabinet, rx = G.cust.rx;
    let W = 1, H = 1, L = null, bg = null, open = null, openK = 0, prev = null, prevK = 0, cursor = 0, n = 0, fly = [], a = 0.26, v = 0, acc = 0, held = 0, wasLevel = false, t = 0, ended = false;
    const src = { btn: false, key: false, ptr: false };
    let drag = null, scoopA = 0, busy = 0, tapQ = false; // tapQ: 아주 짧게 눌러도 한 조각은 떨어지게

    function layout(w, h) {
      W = w; H = h; const wide = w > h * 1.25 && w >= 540, cols = cab.length === 12 ? 4 : 3, rows = cab.length / cols;
      const c = wide ? { x: 18, y: 4, w: w * 0.54 - 18, h: h - 22 } : { x: 10, y: 2, w: w - 20, h: h * (h < 330 ? 0.54 : 0.51) };
      const r = wide ? { x: w * 0.55, y: 0, w: w * 0.45, h: h } : { x: 0, y: h * (h < 330 ? 0.55 : 0.52), w: w, h: h * (h < 330 ? 0.45 : 0.48) };
      const pad = 7, gap = 5, dw = (c.w - pad * 2 - gap * (cols - 1)) / cols;
      let dh = (c.h - pad * 2 - gap * (rows - 1)) / rows;
      if (wide && dh > dw * 0.92) { dh = dw * 0.92; const nh = dh * rows + pad * 2 + gap * (rows - 1); c.y += (c.h - nh) / 2; c.h = nh; }
      const s = clamp(Math.min(r.w / 372, r.h / 232), 0.45, 1.7), cy = r.y + r.h / 2;
      const fy = cy - 42 * s, base = Math.min(cy + 108 * s, h - 6);
      L = { wide: wide, c: c, r: r, cells: [], s: s, scale: { fx: r.x + r.w * (wide ? 0.57 : 0.54), fy: fy, L1: 118 * s, L2: 140 * s, hang: 92 * s, pr: 62 * s, s: s, base: base } };
      cab.forEach(function (id, i) { L.cells.push({ id: id, x: c.x + pad + (i % cols) * (dw + gap), y: c.y + pad + Math.floor(i / cols) * (dh + gap), w: dw, h: dh }); });
      L.cols = cols; bg = null;
    }
    function label(id) { return G.cfg.han ? D.HERBS[id].han : D.HERBS[id].ko; }
    function item(id) { return rx.find(function (r) { return r.id === id; }); }
    function cur() { return open && item(open); }

    function paintBg() {
      const k = G.dpr; bg = document.createElement('canvas'); bg.width = W * k; bg.height = H * k;
      const g = bg.getContext('2d'); g.scale(k, k);
      g.fillStyle = C.wall; g.fillRect(0, 0, W, H);
      counter(g, W, H, L.scale.base - 4 * L.s);
      const c = L.c; g.fillStyle = C.lacquer; A.rr(g, c.x, c.y, c.w, c.h + 4, 4); g.fill();
      g.fillStyle = C.frame; A.rr(g, c.x, c.y, c.w, c.h, 4); g.fill();
      L.cells.forEach(function (d) { g.fillStyle = '#2a0f0c'; g.fillRect(d.x - 1, d.y - 1, d.w + 2, d.h + 2); });
      L.cells.forEach(function (d) { A.drawerFace(g, d.x, d.y, d.w, d.h, label(d.id), { done: item(d.id) && item(d.id).done }); });
    }

    function select(id) {
      if (ended || busy > 0) return false;
      const it = item(id);
      if (open === id) return !!it;
      if (it && it.done) { G.toast(eun(D.HERBS[id].ko) + ' 이미 담았어요'); S.play('tap'); return false; }
      if (!it) {
        S.play('wrong'); G.wrong(); G.toast('처방에 없는 약재예요. 3초 손해', 'bad');
        return false;
      }
      if (n) G.toast('접시를 비우고 새로 달아요');
      prev = open; prevK = openK; open = id; openK = 0; n = 0; fly = []; held = 0; tapQ = false; wasLevel = false; S.play('drawer'); G.sync();
      return true;
    }
    function pouring() { return !ended && busy <= 0 && cur() && (src.btn || src.key || src.ptr); }
    function drop() {
      const b = L.scale, s = L.s;
      fly.push({ x: b.fx - b.L1 + (Math.random() - 0.5) * 34 * s, y: b.fy + 14 * s, vy: 40 * s, k: Math.floor(Math.random() * 50) });
    }
    function err() { const it = cur(); return it ? (n * it.pw - it.target) / it.target : -1; }
    function take() {
      if (!cur() || ended || busy > 0) return;
      if (fly.length) return;
      if (n > 0) { n--; S.play('click'); G.sync(); } else G.toast('접시가 비어 있어요');
    }
    function put() {
      const it = cur();
      if (!it || ended || busy > 0) { if (!it) G.toast('먼저 서랍을 여세요'); return; }
      if (fly.length) return;
      if (!n) { G.toast('접시가 비어 있어요'); return; }
      const e = Math.abs(err()), off = Math.abs(n - it.target / it.pw);
      if (e > 0.2) { S.play('wrong'); G.toast(err() < 0 ? '아직 모자라요' : '너무 많아요. 덜어 내세요', 'bad'); return; }
      it.score = off < 0.5 ? 100 : off < 1.5 ? Math.max(82, 95 - e * 100) : clamp(96 - e * 260, 40, 90);
      it.done = true; it.got = n * it.pw; busy = 0.45; S.play('into');
      G.toast(off < 0.5 ? '눈금 딱!' : off < 1.5 ? '거의 딱 맞아요' : '조금 어긋났어요', off < 1.5 ? 'good' : '');
      src.ptr = src.btn = src.key = false; drag = null;
      G.sync(); bg = null;
    }
    function hitCell(x, y) { return L.cells.findIndex(function (d) { return x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h; }); }
    function inScale(x, y) { const r = L.r; return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

    return {
      id: 'weigh', layout: layout,
      update: function (dt) {
        t += dt; openK = Math.min(1, openK + dt * 6); prevK = Math.max(0, prevK - dt * 7);
        if (busy > 0) {
          busy -= dt;
          if (busy <= 0) {
            prev = open; prevK = 1; open = null; n = 0; S.play('shut');
            if (rx.every(function (r) { return r.done; })) { ended = true; G.done(rx.reduce(function (q, r) { return q + r.score; }, 0) / rx.length); }
            else G.sync();
          }
        }
        const p = pouring(); held = p ? held + dt : 0; scoopA += ((p ? 0.75 : 0) - scoopA) * Math.min(1, dt * 14);
        if (p) {
          const h = D.HERBS[open];
          acc += dt * h.rate * clamp(0.55 + held * 0.65, 0.55, 1.35);
          while (acc >= 1) { acc -= 1; if (n + fly.length < 60) drop(); }
        } else acc = 0;
        if (tapQ) { tapQ = false; if (cur() && !ended && busy <= 0) drop(); }
        const b = L.scale, py = b.fy - Math.sin(a) * b.L1 + b.hang;
        fly = fly.filter(function (f) { f.vy += 1100 * L.s * dt; f.y += f.vy * dt; if (f.y >= py - 6) { n++; v -= 0.12; S.play('herb'); G.sync(); return false; } return true; });
        const e = err(), at = !cur() ? 0 : clamp(-e * 0.55, -0.26, 0.26);
        v += ((at - a) * 95 - v * 11.5) * dt; a += v * dt; a = clamp(a, -0.32, 0.32);
        const it = cur(), lv = !!it && Math.abs(n - it.target / it.pw) < 0.5 && !fly.length;
        if (lv && !wasLevel && busy <= 0) S.play('level');
        wasLevel = lv;
      },
      draw: function (g) {
        if (!bg) paintBg();
        g.drawImage(bg, 0, 0, W, H);
        const kbd = G.kbd;
        L.cells.forEach(function (d, i) {
          const k = d.id === open ? openK : d.id === prev ? prevK : 0;
          if (kbd && i === cursor && k <= 0) A.drawerFace(g, d.x, d.y, d.w, d.h, label(d.id), { done: item(d.id) && item(d.id).done, focus: true });
          if (k > 0) {
            const dy = d.h * 0.42 * k;
            g.fillStyle = '#2a0f0c'; g.fillRect(d.x - 1, d.y - 1, d.w + 2, d.h * 0.6);
            g.save(); g.beginPath(); g.rect(d.x, d.y - 4, d.w, dy + d.h * 0.2); g.clip();
            for (let j = 0; j < 14; j++) A.herb(g, d.id, d.x + d.w * (0.1 + (j % 7) * 0.135), d.y + 6 + dy * 0.35 + Math.floor(j / 7) * d.h * 0.17, Math.min(d.w * 0.12, d.h * 0.2), j);
            g.restore();
            g.fillStyle = 'rgba(30,8,5,.28)'; g.fillRect(d.x + 3, d.y + dy + d.h, d.w - 6, 5);
            A.drawerFace(g, d.x - 2 * k, d.y + dy, d.w + 4 * k, d.h, label(d.id), { hot: true, focus: kbd && i === cursor });
          }
        });
        const it = cur(), b = L.scale, s = L.s;
        const p = A.scale(g, b, a, { ok: it && Math.abs(err()) < 0.035, wpos: it ? 0.4 + 0.5 * clamp(it.target / 13, 0, 1) : 0.4 });
        A.panBack(g, p);
        if (open && busy <= 0) A.heap(g, p, open, n, 11 * s);
        A.panFront(g, p);
        if (open) fly.forEach(function (f) { A.herb(g, open, f.x, f.y, 11 * s, f.k); });
        if (it && busy <= 0) A.scoop(g, b.fx - b.L1 - 26 * s, b.fy + 6 * s, s * 0.92, open, scoopA);
        // 무게표
        const tw = 136 * s, th = 54 * s, tx = Math.min(b.fx + 20 * s, W - tw - 6), ty = b.fy + 61 * s;
        g.fillStyle = C.paper; A.rr(g, tx, ty, tw, th, 4 * s); g.fill(); g.fillStyle = C.red; g.fillRect(tx, ty, 5 * s, th);
        g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = C.ink;
        if (it) {
          const h = D.HERBS[it.id];
          g.font = '700 ' + 15 * s + 'px ' + A.TEXT; g.fillText(h.ko, tx + 15 * s, ty + 16 * s);
          g.font = '700 ' + 21 * s + 'px ' + A.TEXT; g.fillText((G.cfg.num ? fmt(n * it.pw) : '?') + ' / ' + fmt(it.target) + 'g', tx + 15 * s, ty + 38 * s);
        } else { g.font = '700 ' + 15 * s + 'px ' + A.TEXT; g.fillText('서랍을 여세요', tx + 15 * s, ty + th / 2); }
        if (drag && drag.moved && !src.ptr) for (let i = 0; i < 5; i++) A.herb(g, drag.id, drag.x + (i - 2) * 9, drag.y - 14 - (i % 2) * 8, 12, i);
      },
      down: function (x, y) {
        const i = hitCell(x, y);
        if (i >= 0) { cursor = i; if (select(L.cells[i].id)) drag = { id: L.cells[i].id, x: x, y: y, sx: x, sy: y, moved: false }; return; }
        if (inScale(x, y)) { if (!cur()) { G.toast('먼저 서랍을 여세요'); return; } src.ptr = tapQ = true; }
      },
      move: function (x, y) {
        if (!drag) return;
        drag.x = x; drag.y = y; if (Math.hypot(x - drag.sx, y - drag.sy) > 10) drag.moved = true;
        src.ptr = drag.moved && inScale(x, y) && cur() && drag.id === open;
      },
      up: function () { src.ptr = false; drag = null; },
      hold: function (on, who) { if (on && !cur() && who === 'btn') { G.toast('먼저 서랍을 여세요'); return; } src[who] = on; if (on) tapQ = true; },
      key: function (k) {
        const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -L.cols, ArrowDown: L.cols }[k];
        if (m) { const q = cursor + m; if (q >= 0 && q < cab.length) { cursor = q; S.play('tap'); } return; }
        if (k === ' ') { if (cab[cursor] !== open) select(cab[cursor]); else src.key = tapQ = true; }
        if (k === 'Enter') { if (n && cur()) put(); else select(cab[cursor]); }
        if (k === 'Backspace' || k === 'Delete' || k === '-') take();
      },
      keyup: function (k) { if (k === ' ') src.key = false; },
      release: function () { src.ptr = src.btn = src.key = false; drag = null; },
      take: take, put: put,
      now: function () { return open; },
      canPut: function () { return !!cur() && n > 0 && busy <= 0; },
      hint: function () {
        const it = cur(), left = rx.filter(function (r) { return !r.done; });
        if (it) { const h = D.HERBS[it.id]; return n ? (G.cfg.num ? '저울이 수평이 되면 담으세요' : '바늘이 가운데 오면 담으세요') : h.ko + ' ' + fmt(it.target) + 'g. 접시를 꾹 눌러 부으세요'; }
        return left.length ? (G.cfg.han ? eun(left[0].ko) + ' 한자로 ' + left[0].han + ' 서랍이에요' : left[0].ko + ' 서랍을 찾아 여세요') : '';
      },
      debug: function () { const it = cur(); return { cells: L.cells, scale: { x: L.scale.fx - L.scale.L1, y: L.scale.fy + L.scale.hang }, open: open, n: n, fly: fly.length, need: it ? Math.round(it.target / it.pw) : null, angle: a, busy: busy, rx: rx.map(function (r) { return { id: r.id, done: r.done, score: r.score }; }) }; }
    };
  }

  /* ---------- 2. 달이기 ---------- */
  function Brew(G) {
    const cfg = G.cfg, phases = D.PHASE_SETS[cfg.ph].map(function (k) { return D.PHASES[k]; });
    const NEED = 4.2;
    let W = 1, H = 1, fire = 0.4, T = 32, foam = 0, q = 100, pi = 0, prog = 0, grace = 9, lid = 0, cool = 0, t = 0, inT = 0, tot = 0.001, gust = null, nextG = 2.5 + Math.random() * 2.5, bub = [], ooze = 0, ended = false, snd = 0, smoke = 0, warned = 0;
    const s1 = Math.random() * 6, s2 = Math.random() * 6;
    G.fireInput(fire);
    function zone() { const m = phases[pi].mid; return [m - cfg.zone / 2, m + cfg.zone / 2]; }
    function openLid() {
      if (ended || cool > 0) return;
      lid = 1; cool = 1.4; foam = Math.max(0, foam - 48); T -= 6; S.play('lid'); G.sync();
    }
    return {
      id: 'brew', layout: function (w, h) { W = w; H = h; },
      update: function (dt) {
        t += dt; lid = Math.max(0, lid - dt * 1.5); const wasCool = cool > 0; cool = Math.max(0, cool - dt); if (wasCool && !cool) G.sync();
        ooze = Math.max(0, ooze - dt * 0.7); smoke = Math.max(0, smoke - dt);
        if (ended) return;
        let f = fire;
        if (cfg.gust) {
          if (gust) { gust.t -= dt; f += gust.d; if (gust.t <= 0) { gust = null; nextG = 3 + Math.random() * 3; } }
          else if ((nextG -= dt) <= 0) {
            const cold = Math.random() < 0.55; gust = { d: (cold ? -0.2 : 0.17) * (cfg.gust > 1 ? 1.2 : 1), t: 2.4, cold: cold };
            S.play(cold ? 'gust' : 'crackle'); G.toast(cold ? '문틈 바람! 불을 올리세요' : '숯이 확 붙었어요! 불을 줄이세요');
          }
        }
        const drift = cfg.drift * (Math.sin(t * 0.9 + s1) * 0.6 + Math.sin(t * 1.7 + s2) * 0.4);
        const te = 18 + 82 * clamp(f, 0, 1.05) + drift;
        T += (te - T) * Math.min(1, dt * 0.95);
        const z = zone(), inside = T >= z[0] && T <= z[1];
        grace -= dt;
        if (grace > 0 && inside && pi === 0) grace = 0;
        prog += dt / NEED * (inside ? 1 : T > z[0] - 14 && T < z[1] + 14 ? 0.22 : 0.04);
        if (grace <= 0) { tot += dt; if (inside) inT += dt; }
        if (T > z[1] && (grace <= 0 || T > 92)) { q -= (T - z[1]) * 0.5 * dt; smoke = 0.6; if ((warned -= dt) <= 0) { warned = 2.2; G.toast('탄내가 나요! 불을 줄이세요', 'bad'); } }
        foam += (T > 72 ? (T - 72) * 2.7 : -11) * dt; foam = Math.max(0, foam);
        if (foam >= 100) { foam = 40; q -= 20; T -= 12; ooze = 1; S.play('overflow'); G.toast('넘쳤어요! 약이 샜습니다', 'bad'); G.shake(); }
        G.urge(foam > 58);
        snd -= dt; if (snd <= 0 && T > 40) { S.play('bubble', clamp((T - 40) / 50, 0, 1)); snd = clamp(0.5 - (T - 40) / 110, 0.07, 0.5) * (0.6 + Math.random() * 0.8); }
        if (Math.random() < dt * fire * 2.4) S.play('crackle');
        if (q <= 12) { ended = true; G.urge(false); G.burnt(); return; }
        if (prog >= 1) {
          pi++; prog = 0; grace = 2.6;
          if (pi >= phases.length) { pi = phases.length - 1; prog = 1; ended = true; G.urge(false); G.done(clamp(q * 0.8 + 20 * Math.min(1, inT / tot * 1.15), 0, 100)); }
          else { S.play('phase'); G.toast(phases[pi].name + ' 차례. ' + phases[pi].fire + '로', 'good'); G.sync(); }
        }
      },
      draw: function (g) {
        const u = Math.min(W / 390, H / 400), cx = W / 2, base = H * 0.95, sh = 74 * u, r = Math.min(74 * u, H * 0.2), sy = base - sh, py = sy - r * 0.72, z = zone();
        g.fillStyle = C.wall; g.fillRect(0, 0, W, H);
        g.fillStyle = C.wallLo; g.fillRect(cx - 120 * u, H * 0.13, 240 * u, 150 * u); g.fillStyle = '#9fc6c9'; g.fillRect(cx - 114 * u, H * 0.13 + 6 * u, 110 * u, 138 * u); g.fillRect(cx + 4 * u, H * 0.13 + 6 * u, 110 * u, 138 * u);
        counter(g, W, H, base - 16 * u);
        // 김
        const st = clamp((T - 35) / 45, 0, 1) + lid;
        g.lineCap = 'round';
        for (let i = 0; i < 4; i++) { const k = (t * 0.35 + i / 4) % 1; g.strokeStyle = 'rgba(255,255,255,' + (0.9 * st * Math.sin(k * Math.PI)).toFixed(3) + ')'; g.lineWidth = (7 + k * 9) * u; const x = cx + (i - 1.5) * 26 * u, y = py - r * 0.9 - k * 95 * u; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(t * 2 + i) * 14 * u, y - 14 * u, x, y - 28 * u); g.stroke(); }
        if (smoke > 0) for (let i = 0; i < 5; i++) { const k = (t * 0.6 + i / 5) % 1; g.fillStyle = 'rgba(50,42,38,' + (0.4 * (1 - k)).toFixed(3) + ')'; g.beginPath(); g.arc(cx + Math.sin(i * 7 + t) * 30 * u, py - r * 0.8 - k * 110 * u, (9 + k * 20) * u, 0, 7); g.fill(); }
        A.stove(g, cx, sy, 190 * u, sh);
        A.flames(g, cx, sy - 2 * u, 150 * u, clamp(fire + (gust ? gust.d : 0), 0.03, 1), t);
        A.flames(g, cx, sy + sh * 0.74, 74 * u, clamp(fire * 0.6, 0.05, 1), t + 3);
        const j = T > 66 ? Math.sin(t * 30) * 0.012 * (T - 66) / 10 : 0;
        A.pot(g, cx, py, r, { lift: lid * 0.32 + clamp(foam / 100, 0, 1) * 0.09, tilt: j, liquid: true });
        // 거품
        const n = Math.floor(foam / 100 * 30), R = A.rng(7);
        for (let i = 0; i < n; i++) { const ang = R() * 2 - 1, bx = cx + ang * r * 0.72, by = py - r * 0.72 + Math.abs(ang) * r * 0.05 - R() * foam / 100 * r * 0.14 + Math.sin(t * 6 + i) * 1.6, br = (4 + R() * 7) * u * (0.55 + foam / 160); g.fillStyle = i % 3 ? '#e9c98f' : '#fff3d6'; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); }
        if (ooze > 0) { g.strokeStyle = 'rgba(138,74,28,' + ooze + ')'; g.lineWidth = 11 * u; [-0.62, -0.2, 0.44, 0.7].forEach(function (k, i) { g.beginPath(); g.moveTo(cx + k * r, py - r * 0.66); g.quadraticCurveTo(cx + k * r * 1.5, py, cx + k * r * 1.35, py + r * (0.5 + 0.3 * (i % 2)) * (1.3 - ooze * 0.6)); g.stroke(); }); }
        // 온도계
        const gx = Math.max(16, cx - 205 * u), gy = H * 0.2, gh = H * 0.68, gw = 30 * u, yy = function (v) { return gy + gh * (1 - clamp(v, 0, 100) / 100); };
        g.font = '700 ' + Math.max(13, Math.min(19, 15 * u)) + 'px ' + A.TEXT; g.textBaseline = 'alphabetic'; g.fillStyle = C.ink; g.textAlign = 'left'; g.fillText('온도', gx, gy - 9);
        g.fillStyle = '#fff'; A.rr(g, gx, gy, gw, gh, 6); g.fill();
        g.fillStyle = '#58b593'; g.fillRect(gx, yy(z[1]), gw, yy(z[0]) - yy(z[1]));
        g.strokeStyle = C.lacquer; g.lineWidth = 3; A.rr(g, gx, gy, gw, gh, 6); g.stroke();
        const inside = T >= z[0] && T <= z[1], ty = yy(T); g.fillStyle = inside ? C.jade : C.red; g.fillRect(gx - 3, ty - 3, gw + 6, 6); g.beginPath(); g.moveTo(gx + gw + 3, ty); g.lineTo(gx + gw + 17, ty - 9); g.lineTo(gx + gw + 17, ty + 9); g.fill();
        // 거품 막대
        const fx = Math.min(W - 16 - gw, cx + 205 * u - gw);
        g.fillStyle = C.ink; g.textAlign = 'right'; g.fillText('거품', fx + gw, gy - 9);
        g.fillStyle = '#fff'; A.rr(g, fx, gy, gw, gh, 6); g.fill();
        g.fillStyle = foam > 58 ? C.red : '#e3bb74'; const fh = gh * clamp(foam / 100, 0, 1); g.fillRect(fx, gy + gh - fh, gw, fh);
        g.strokeStyle = C.lacquer; A.rr(g, fx, gy, gw, gh, 6); g.stroke();
        // 단계 막대
        const bw = Math.min(W - 32, 520), bx = cx - bw / 2, by = 8, bh = Math.max(24, Math.min(34, 28 * u)), sw = bw / phases.length;
        phases.forEach(function (p, i) {
          const x = bx + i * sw + 2, w = sw - 4, k = i < pi ? 1 : i === pi ? clamp(prog, 0, 1) : 0;
          g.fillStyle = '#5d756a'; g.fillRect(x, by, w, bh); g.fillStyle = C.jade; g.fillRect(x, by, w * k, bh);
          g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.name + ' (' + p.fire + ')', x + w / 2, by + bh / 2 + 1);
        });
        g.textBaseline = 'alphabetic';
      },
      down: function (x, y) { if (Math.hypot(x - W / 2, y - H * 0.55) < Math.min(W, H) * 0.32) openLid(); },
      move: function () {}, up: function () {}, hold: function () {},
      key: function (k) {
        if (k === 'ArrowUp' || k === 'ArrowRight') { fire = clamp(fire + 0.05, 0, 1); G.fireInput(fire); }
        if (k === 'ArrowDown' || k === 'ArrowLeft') { fire = clamp(fire - 0.05, 0, 1); G.fireInput(fire); }
        if (k === ' ' || k === 'Enter') openLid();
      },
      keyup: function () {}, release: function () {},
      setFire: function (v) { fire = clamp(v, 0, 1); }, lid: openLid, cooling: function () { return cool > 0; },
      hint: function () { const p = phases[pi]; return p.fire + '로 ' + p.name + '. 온도를 초록 구간에 맞추세요'; },
      debug: function () { return { T: T, zone: zone(), fire: fire, foam: foam, q: q, phase: pi, prog: prog, gust: gust && gust.d }; }
    };
  }

  /* ---------- 3. 포장 ---------- */
  function Pack(G) {
    const N = G.cfg.p, lev = new Array(N).fill(0), fold = new Array(N).fill(0), folded = new Array(N).fill(false);
    const wob = G.cfg.gust ? 0.32 : G.cfg.drift ? 0.15 : 0, src = { btn: false, key: false, ptr: false };
    let W = 1, H = 1, P = null, left = N, x = 0, tx = 0, idx = 0, tilt = 0, t = 0, mode = 'pour', score = 0, wait = 0, ended = false, spill = 0, drops = [], swipe = false;
    function layout(w, h) {
      const rel = P ? { x: x / W, tx: tx / W } : null; W = w; H = h;
      const gap = Math.max(6, Math.min(18, w * 0.018)), pw = Math.min((w - 20 - (N - 1) * gap) / N, 126, h * 0.3), ph = Math.min(pw * 1.95, h * 0.52), x0 = (w - (N * pw + (N - 1) * gap)) / 2;
      P = { gap: gap, pw: pw, ph: ph, x0: x0, y: h * 0.95 - ph, tip: h * 0.95 - ph - Math.max(26, h * 0.07) };
      if (rel) { x = rel.x * w; tx = rel.tx * w; } else { x = tx = cx(0); }
      P.r = Math.min(66, h * 0.135, w * 0.14);
    }
    function cx(i) { return P.x0 + i * (P.pw + P.gap) + P.pw / 2; }
    function at(px) { for (let i = 0; i < N; i++) if (Math.abs(px - cx(i)) <= P.pw * 0.47) return i; return -1; }
    function near(px) { let b = 0; for (let i = 1; i < N; i++) if (Math.abs(px - cx(i)) < Math.abs(px - cx(b))) b = i; return b; }
    function step(d) { idx = clamp(near(tx) + d, 0, N - 1); tx = cx(idx); S.play('tap'); }
    function foldOne(i) {
      if (mode !== 'fold' || folded[i]) return;
      folded[i] = true; S.play('fold');
      if (folded.every(Boolean)) { mode = 'end'; wait = 0.5; }
    }
    function foldNext() { const i = folded.indexOf(false); if (i >= 0) foldOne(i); }
    return {
      id: 'pack', layout: layout,
      update: function (dt) {
        t += dt; x += (tx - x) * Math.min(1, dt * 16);
        const p = mode === 'pour' && (src.btn || src.key || src.ptr) && left > 0;
        tilt += ((p ? 0.5 : 0.08) - tilt) * Math.min(1, dt * 14);
        const run = p && tilt > 0.3; S.pour(run);
        if (run) {
          const amt = Math.min(left, G.cfg.flow * (1 + wob * Math.sin(t * 3.1)) * dt); left -= amt;
          const i = at(x);
          if (i >= 0 && lev[i] < 1.4) lev[i] += amt;
          else { spill += amt; if (Math.random() < 0.5) drops.push({ x: x + (Math.random() - 0.5) * 30, r: 2 + Math.random() * 4 }); if (Math.random() < dt * 9) S.play('spill'); }
          if (left <= 0.0005) {
            left = 0; mode = 'fold'; S.pour(false); src.btn = src.key = src.ptr = false;
            const dev = lev.reduce(function (q, l) { return q + Math.max(0, Math.abs(l - 1) - 0.02); }, 0) / N;
            score = clamp(100 - dev * 210, 0, 100);
            G.toast(score > 92 ? '자로 잰 듯 고르네요' : score > 75 ? '꽤 고르게 담았어요' : '양이 들쭉날쭉해요', score > 75 ? 'good' : ''); G.sync();
          }
        }
        for (let i = 0; i < N; i++) if (folded[i]) fold[i] = Math.min(1, fold[i] + dt * 6);
        if (mode === 'end' && !ended && (wait -= dt) <= 0) { ended = true; G.done(score); }
      },
      draw: function (g) {
        g.fillStyle = C.wall; g.fillRect(0, 0, W, H);
        // 뒤 선반
        const sy = H * 0.09; g.fillStyle = C.frame; g.fillRect(0, sy, W, 7);
        const nb = Math.floor(W / 62); for (let i = 0; i < nb; i++) { const bx = (i + 0.5) * W / nb, hh = 18 + (i * 7) % 11; g.fillStyle = ['#7a3f25', '#a9c0b5', '#c4301c', '#e6dfca'][i % 4]; A.rr(g, bx - 13, sy - hh, 26, hh, 3); g.fill(); g.fillStyle = C.lacquer; g.fillRect(bx - 9, sy - hh - 4, 18, 5); }
        counter(g, W, H, P.y + P.ph * 0.8);
        drops.forEach(function (d) { g.fillStyle = C.brew; g.beginPath(); g.ellipse(d.x, H * 0.965, d.r * 1.6, d.r * 0.7, 0, 0, 7); g.fill(); });
        const pouring = mode === 'pour' && tilt > 0.3, i0 = at(x);
        if (pouring) {
          const end = i0 >= 0 ? P.y + P.ph * 0.9 - Math.min(1, lev[i0] / 1.4) * P.ph * 0.63 : P.y + P.ph;
          g.fillStyle = C.brew; g.fillRect(x - 3.5, P.tip, 7, (i0 >= 0 ? P.y + 2 : end) - P.tip);
        }
        for (let i = 0; i < N; i++) A.pouch(g, cx(i) - P.pw / 2, P.y, P.pw, P.ph, lev[i], fold[i], { line: G.cfg.line && mode === 'pour' });
        if (pouring && i0 >= 0) { const top = P.y + P.ph * 0.9 - Math.min(1, lev[i0] / 1.4) * P.ph * 0.63, a0 = P.y + P.ph * 0.27; if (top > a0) { g.fillStyle = '#8d4c22'; g.fillRect(x - 3, a0, 6, top - a0); } }
        if (mode === 'pour') {
          const r = P.r, a = -tilt, sx = -1.24 * r, syy = -0.6 * r, ox = Math.cos(a) * sx - Math.sin(a) * syy, oy = Math.sin(a) * sx + Math.cos(a) * syy;
          A.pot(g, x - ox, P.tip - oy - 2, r, { tilt: a });
          // 남은 약
          const bw = Math.min(190, W * 0.44), bx = W / 2 - bw / 2, by = H * 0.13; g.fillStyle = '#5d756a'; g.fillRect(bx, by, bw, 20); g.fillStyle = C.brew; g.fillRect(bx, by, bw * left / N, 20);
          g.fillStyle = '#fff'; g.font = '700 13px ' + A.TEXT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('남은 약', W / 2, by + 11);
        } else if (mode === 'fold') {
          const fy = P.y - 24 - Math.abs(Math.sin(t * 4)) * 7; const i = folded.indexOf(false);
          if (i >= 0) { g.fillStyle = C.red; g.beginPath(); g.moveTo(cx(i), fy + 16); g.lineTo(cx(i) - 13, fy); g.lineTo(cx(i) + 13, fy); g.fill(); }
        }
      },
      down: function (px, py) { if (mode === 'pour') { src.ptr = true; tx = clamp(px, cx(0), cx(N - 1)); } else { swipe = true; const i = at(px); if (i >= 0) foldOne(i); } },
      move: function (px) { if (src.ptr) tx = clamp(px, cx(0), cx(N - 1)); else if (swipe) { const i = at(px); if (i >= 0) foldOne(i); } },
      up: function () { src.ptr = false; swipe = false; },
      hold: function (on, who) { if (mode === 'fold') { if (on) foldNext(); return; } src[who] = on; },
      key: function (k) { if (k === 'ArrowLeft') step(-1); if (k === 'ArrowRight') step(1); if (k === ' ') { if (mode === 'pour') src.key = true; else foldNext(); } if (k === 'Enter' && mode === 'fold') foldNext(); },
      keyup: function (k) { if (k === ' ') src.key = false; },
      release: function () { src.ptr = src.btn = src.key = false; swipe = false; S.pour(false); },
      step: step, mode: function () { return mode; },
      hint: function () { return mode === 'pour' ? (G.cfg.line ? '누른 채 좌우로 옮기며 빨간 선까지 담으세요' : '누른 채 좌우로 옮기며 높이를 똑같이 맞추세요') : '봉지 입구를 옆으로 쓸어 접으세요'; },
      debug: function () { return { mode: mode, left: left, lev: lev.slice(), centers: lev.map(function (_, i) { return cx(i); }), y: P.y + P.ph * 0.5, x: x, spill: spill, score: score, folded: folded.slice() }; }
    };
  }

  window.HCSteps = { Weigh: Weigh, Brew: Brew, Pack: Pack };
})();
