// 주방 배치와 영업 화면 그리기
const Kitchen = (() => {
  const { INK, PAPER, RED, GOLD, GREEN, TAU, F, B, rr, box, circ, ell, text, fit, mix } = Art;
  const R = (x, y, w, h) => ({ x, y, w, h, cx: x + w / 2, cy: y + h / 2 });
  const inset = (r, p) => R(r.x + p, r.y + p, r.w - p * 2, r.h - p * 2);
  const BTN = { y: '양념', s: '간장', mu: '치킨무', dr: '음료', trash: '버리기', done: '포장 완료' };
  const KEYS = { y: '1', s: '2', mu: '3', dr: '4', trash: 'X', done: '스페이스' };

  function split(r, n, gap) { const w = (r.w - gap * (n - 1)) / n; return Array.from({ length: n }, (_, i) => R(r.x + i * (w + gap), r.y, w, r.h)); }

  function layout(w, h, top, g) {
    const land = w / h > 1.1, pad = land ? 10 : 8, gap = land ? 10 : 7;
    const W = Math.min(w, land ? 1240 : 540) - pad * 2, x = (w - W) / 2, L = { w, h, land, x, W, pad, top };
    let y = top + 6;
    const th = Math.max(78, Math.min(land ? 128 : 126, h * (land ? 0.2 : 0.152)));
    const tw = land ? Math.min(W, 760) : W; L.tickets = split(R(x + (W - tw) / 2, y, tw, th), SIM.TICKET_SLOTS, land ? 12 : 6); y += th + gap;
    if (g.boss) { const sh = land ? Math.max(48, Math.min(74, h * 0.115)) : Math.max(54, Math.min(76, h * 0.088)); L.strip = R(x, y, W, sh); y += sh + gap; }
    const H = Math.min(h - y - pad, land ? 520 : 640);
    L.kitchen = R(x, y, W, H);
    const rows = (r, fr) => { const tot = fr.reduce((a, b) => a + b, 0), hh = r.h - gap * (fr.length - 1); let yy = r.y; return fr.map((f) => { const q = R(r.x, yy, r.w, hh * f / tot); yy += q.h + gap; return q; }); };
    let a, b, c, d;
    if (land) {
      const lw = W * 0.6; [a, b] = rows(R(x, y, lw, H), [0.37, 0.63]); [c, d] = rows(R(x + lw + gap, y, W - lw - gap, H), [0.56, 0.44]);
    } else [a, b, c, d] = rows(R(x, y, W, H), [0.2, 0.37, 0.235, 0.195]);
    const nb = g.bowls.length, rw = a.w * 0.22, bw = a.w * (nb > 1 ? 0.33 : 0.25);
    L.raw = R(a.x, a.y, rw, a.h);
    L.bowlArea = R(a.x + rw + gap, a.y, bw, a.h); L.bowls = split(inset(L.bowlArea, 2), nb, 2);
    L.rackArea = R(a.x + rw + bw + gap * 2, a.y, a.w - rw - bw - gap * 2, a.h); L.rack = split(inset(L.rackArea, 4), 3, 2);
    L.fry = split(b, 2, gap).map((r) => {
      const ph = Math.max(r.h < 140 ? 40 : 46, r.h * 0.3), oil = R(r.x + 7, r.y + 13, r.w - 14, r.h - ph - 15);
      const k = Math.min(ph - 8, 58); const knob = R(r.x + r.w - k - 8, r.y + r.h - ph + (ph - k) / 2 - 1, k, k);
      return { r, oil, slots: split(oil, g.fry[0].slots.length, 3), knob, gauge: R(r.x + 10, r.y + r.h - ph + ph * 0.52, r.w - k - 28, Math.min(14, ph * 0.26)), ph };
    });
    L.boxArea = c; L.boxes = split(inset(c, 5), g.boxes.length, 7);
    const list = [['y', 1], ['s', 1], ['mu', 1], ['dr', 1]].filter(([k]) => g.has(k)).concat([['trash', 0.8], ['done', list_len(g) ? 1.5 : 2.4]]);
    const tot = list.reduce((s, q) => s + q[1], 0), bg = 5, un = (d.w - bg * (list.length - 1)) / tot; let bx = d.x; L.btns = {};
    list.forEach(([k, f]) => { L.btns[k] = R(bx, d.y, un * f, d.h); bx += un * f + bg; });
    return L;
  }
  const list_len = (g) => ['y', 's', 'mu', 'dr'].filter((k) => g.has(k)).length;
  function at(L, [area, i]) {
    if (area === 'raw') return L.raw; if (area === 'bowl') return L.bowls[i]; if (area === 'rack') return L.rack[i]; if (area === 'box') return L.boxes[i];
    if (area === 'fry0') return L.fry[0].slots[i]; if (area === 'fry1') return L.fry[1].slots[i]; if (area === 'knob') return L.fry[i].knob;
    if (area === 'ticket') return L.tickets[i]; if (area === 'btn') return L.btns[i]; return L.kitchen;
  }

  // ---- 고정 배경 ----
  function bg(c, L, cfg) {
    c.fillStyle = cfg.rain ? '#1a4550' : '#1d5b55'; c.fillRect(0, 0, L.w, L.h);
    const s = 34; c.strokeStyle = cfg.rain ? '#163b45' : '#184d48'; c.lineWidth = 2; c.beginPath();
    for (let y = L.top % s; y < L.h; y += s) { c.moveTo(0, y); c.lineTo(L.w, y); } for (let x = (L.w / 2) % s; x < L.w; x += s) { c.moveTo(x, 0); c.lineTo(x, L.h); } c.stroke();
    // 주문서 걸이
    const y = L.top + 9; c.fillStyle = INK; c.fillRect(0, y - 1, L.w, 9); c.fillStyle = '#c3cecb'; c.fillRect(0, y + 1, L.w, 5);
    const label = (c, r, s2, k) => {
      const f = fit(c, s2, r.w * 0.6, Math.min(15, Math.max(11, r.h * 0.15))); c.font = F(f); const w = c.measureText(s2).width + 12, h = f + 7;
      box(c, r.x + 5, r.y - 4, w, h, 4, PAPER, INK, 1.6); text(c, s2, r.x + 5 + w / 2, r.y - 4 + h / 2 + 0.5, F(f), INK);
      if (L.keys && k) { box(c, r.x + w + 8, r.y - 3, h, h - 2, 4, '#2b1710', null); text(c, k, r.x + w + 8 + h / 2, r.y - 4 + h / 2, B(f - 1, 800), '#fff'); }
    };
    // 생닭 쟁반
    let r = L.raw; box(c, r.x, r.y, r.w, r.h, 9, '#c5d2cf', INK, 2.4); box(c, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 6, '#dff1f2', INK, 1.4);
    for (let i = 0; i < 9; i++) { c.save(); c.translate(r.x + 14 + Art.seeded(i) * (r.w - 28), r.y + 16 + Art.seeded(i + 20) * (r.h - 30)); c.rotate(i); box(c, -5, -5, 10, 10, 2, '#f8ffff', '#a9cfd4', 1.2); c.restore(); }
    const raw = { stage: 0, coat: 0 }, rs = Math.min(r.w, r.h) * 0.27; Art.batch(c, r.cx, r.cy + r.h * 0.07, rs, raw, L.dpr); label(c, r, '생닭', 'Q');
    // 반죽대, 식힘망
    r = L.bowlArea; box(c, r.x, r.y, r.w, r.h, 9, '#a8744a', INK, 2.4); c.strokeStyle = '#8f5e39'; c.lineWidth = 2; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(r.x + 4, r.y + r.h * i / 4); c.lineTo(r.x + r.w - 4, r.y + r.h * i / 4); c.stroke(); }
    r = L.rackArea; box(c, r.x, r.y, r.w, r.h, 9, '#8fa19d', INK, 2.4); box(c, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 5, '#5b6c69', INK, 1.4);
    c.strokeStyle = '#c9d6d3'; c.lineWidth = 2; c.beginPath(); for (let i = r.x + 12; i < r.x + r.w - 6; i += 9) { c.moveTo(i, r.y + 6); c.lineTo(i, r.y + r.h - 6); } [0.3, 0.7].forEach((k) => { c.moveTo(r.x + 6, r.y + r.h * k); c.lineTo(r.x + r.w - 6, r.y + r.h * k); }); c.stroke();
    // 튀김솥
    L.fry.forEach((f) => {
      r = f.r; box(c, r.x, r.y, r.w, r.h, 11, '#c2cdca', INK, 2.6);
      c.fillStyle = '#a4b2af'; c.fillRect(r.x + 3, r.y + r.h - f.ph, r.w - 6, 3); circ(c, r.x + 8, r.y + r.h - 8, 2, INK); circ(c, r.x + r.w - 8, r.y + r.h - 8, 2, INK);
      box(c, f.oil.x, f.oil.y, f.oil.w, f.oil.h, 8, '#5c3410', INK, 2.2);
    });
    // 포장대
    r = L.boxArea; box(c, r.x, r.y, r.w, r.h, 9, '#e8d3ae', INK, 2.4); c.save(); rr(c, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 7); c.clip(); c.fillStyle = 'rgba(216,49,31,.13)';
    for (let i = 0; i < r.w; i += 26) c.fillRect(r.x + i, r.y, 13, r.h); for (let i = 0; i < r.h; i += 26) c.fillRect(r.x, r.y + i, r.w, 13); c.restore();
    L.label = label;
  }

  // ---- 진행 고리 ----
  function ring(c, x, y, r, p, late, burn) {
    const a0 = -Math.PI / 2, a = (v) => a0 + Math.min(1, v / burn) * TAU;
    c.lineCap = 'butt'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = 'rgba(43,23,16,.82)'; c.fill();
    c.lineWidth = r * 0.42; const q = r * 0.68;
    c.strokeStyle = '#2fa35a'; c.globalAlpha = 0.5; c.beginPath(); c.arc(x, y, q, a(1), a(late)); c.stroke(); c.globalAlpha = 1;
    c.strokeStyle = p < 1 ? '#ffd46a' : p <= late ? '#5fe08a' : '#ff5a3c'; c.beginPath(); c.arc(x, y, q, a0, a(p)); c.stroke();
    if (p >= 1 && p <= late) { c.strokeStyle = '#fff'; c.lineWidth = r * 0.24; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r * 0.26, y + r * 0.02); c.lineTo(x - r * 0.05, y + r * 0.24); c.lineTo(x + r * 0.3, y - r * 0.22); c.stroke(); }
    if (p > late) text(c, '!', x, y + 0.5, F(r * 1.0), '#fff');
  }

  // ---- 주문서 ----
  function ticket(c, r, o, g, ui, t) {
    const inA = Math.min(1, (g.t - o.born) / 0.25), y0 = -(1 - inA) * (r.h + 20), pr = o.pat / o.max;
    const mood = pr > 0.55 ? 0 : pr > 0.25 ? 1 : 2, ok = g.fits(g.cur(), o);
    c.save(); c.translate(r.x + (mood === 2 && !ui.calm ? Math.sin(t * 34) * 1.2 : 0), r.y + y0);
    const w = r.w, h = r.h, hot = o.flash > 0 && Math.floor(t * 7) % 2;
    if (ok) { box(c, -4, 0, w + 8, h + 5, 7, GREEN, null); }
    c.beginPath(); c.moveTo(0, 4); c.lineTo(w, 4); c.lineTo(w, h - 5); const z = 9; for (let i = z; i >= 0; i--) { c.lineTo(w * i / z, h - (i % 2 ? 0 : 5)); } c.closePath();
    c.fillStyle = hot ? '#ffe04d' : mood === 2 ? '#ffe0d2' : PAPER; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    box(c, w / 2 - 9, -2, 18, 10, 3, RED, INK, 1.6);
    const fr = Math.min(w * 0.155, h * 0.135); Art.face(c, o.who, 9 + fr, 12 + fr, fr, mood);
    const sec = Math.max(0, Math.ceil(o.pat)); text(c, `${sec}초`, w - 7, 12 + fr, F(Math.min(17, fr * 1.25)), mood === 2 ? RED : INK, 'right');
    const my = 17 + fr * 2, mh = h * (h < 100 ? (w > 140 ? 0.36 : 0.27) : 0.3), mw = w - 12, [a, b] = o.halves, A = FLAVORS[a], Bf = FLAVORS[b];
    if (a === b) { box(c, 6, my, mw, mh, 5, A.color, INK, 1.8); text(c, A.name, w / 2, my + mh / 2 + 0.5, F(fit(c, A.name, mw * 0.86, Math.min(22, mh * 0.74))), A.ink); } else {
      c.save(); rr(c, 6, my, mw, mh, 5); c.clip(); c.fillStyle = A.color; c.fillRect(6, my, mw / 2, mh); c.fillStyle = Bf.color; c.fillRect(6 + mw / 2, my, mw / 2, mh); c.restore();
      box(c, 6, my, mw, mh, 5, null, INK, 1.8); c.fillStyle = INK; c.fillRect(6 + mw / 2 - 1, my, 2, mh); const fs = Math.min(23, mh * 0.8);
      text(c, A.ch, 6 + mw * 0.25, my + mh / 2 + 0.5, F(fs), A.ink); text(c, Bf.ch, 6 + mw * 0.75, my + mh / 2 + 0.5, F(fs), Bf.ink);
    }
    const flat = h < 100 && w > 140; const sy = flat ? 12 + fr : my + mh + (h - 14 - my - mh) / 2 + 0.5, is = Math.min(8.5, h * 0.075), fs2 = Math.min(16, h * 0.14);
    if (g.has('mu')) { const has = o.mu || o.dr; if (!has && !flat) text(c, '곁들이 없음', w / 2, sy, B(Math.min(11, w * 0.12), 700), '#7a5f50');
      if (o.mu) { const rx = flat ? w * 0.34 : 7 + is; Art.radish(c, rx, sy, is); text(c, String(o.mu), rx + is + 4, sy + 0.5, F(fs2), INK, 'left'); }
      if (o.dr) { Art.can(c, w * 0.6, sy, is * 0.95); text(c, String(o.dr), w * 0.6 + is + 3, sy + 0.5, F(fs2), INK, 'left'); } } else if (!flat) text(c, '한 마리', w / 2, sy, B(Math.min(12, w * 0.13), 700), '#7a5f50');
    c.fillStyle = '#d9c4a4'; c.fillRect(6, h - 13, w - 12, 5); c.fillStyle = mood === 0 ? GREEN : mood === 1 ? '#e8930c' : RED; c.fillRect(6, h - 13, (w - 12) * Math.max(0, pr), 5);
    c.restore();
  }

  // ---- 보스 띠 ----
  function strip(c, r, g, ui, t) {
    const b = g.boss, ph = g.phase(), bh = Math.min(20, r.h * 0.33), sh = r.h - bh;
    box(c, r.x, r.y, r.w, r.h, 8, '#20262b', INK, 2.4); c.save(); rr(c, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 6); c.clip();
    const s = R(r.x, r.y, r.w, sh);
    if (b.type === 'match') {
      const sb = Math.min(150, r.w * 0.36), px = r.x + sb, pw = r.w - sb;
      for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#3f9a4d' : '#378a45'; c.fillRect(px + pw * i / 8, s.y, pw / 8 + 1, sh); }
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.strokeRect(px + 5, s.y + 6, pw - 10, sh - 10); c.beginPath(); if (ph < 2) { c.moveTo(px + pw / 2, s.y + 6); c.lineTo(px + pw / 2, s.y + sh - 4); } c.stroke(); c.strokeRect(px + pw - 27, s.y + sh * 0.25, 22, sh * 0.55);
      const goal = b.fx && b.fx.kind === 'goal', shot = b.tele && b.tele.kind === 'goal', k = shot ? 1 - b.tele.t / 2 : goal ? 1 : 0;
      const run = ph === 2 ? 0 : 1; for (let i = 0; i < (run ? 6 : 1); i++) { const q = i % 2, fx = px + pw * (0.2 + ((i * 0.13 + 0.25 * Math.sin(t * 0.7 + i * 1.7)) % 0.6 + 0.6) % 0.6), fy = s.y + sh * (0.35 + 0.4 * Art.seeded(i + 4)) + Math.sin(t * 9 + i) * 1.5; circ(c, fx, fy - 5, 3, '#f1c79b', INK, 1); box(c, fx - 3.5, fy - 2, 7, 8, 2, q ? '#3a4fb0' : RED, INK, 1); }
      const bx0 = px + pw * (0.5 + 0.18 * Math.sin(t * 0.9)), by0 = s.y + sh * 0.6, bx = bx0 + (px + pw - 13 - bx0) * k, by = by0 - Math.sin(k * Math.PI) * sh * 0.35; circ(c, bx, by, 4.5, '#fff', INK, 1.4);
      c.fillStyle = '#20262b'; c.fillRect(r.x, s.y, sb, sh); const mm = Math.min(90, Math.floor(g.t / g.cfg.time * 90));
      const fs = Math.min(20, sh * 0.42); text(c, `우리 ${b.home} : ${b.away} 옆`, r.x + sb / 2, s.y + sh * 0.36, F(fit(c, '우리 0 : 0 옆', sb - 14, fs)), '#fff'); text(c, `${['전반전', '후반전', '승부차기'][ph]} ${mm}분`, r.x + sb / 2, s.y + sh * 0.76, B(Math.min(12, sh * 0.27), 700), '#ffd34d');
      if (goal) { c.globalAlpha = 0.25 + 0.25 * Math.sin(t * 30); c.fillStyle = '#ffd34d'; c.fillRect(px, s.y, pw, sh); c.globalAlpha = 1; text(c, '골!!!', px + pw / 2, s.y + sh / 2, F(sh * 0.7), '#fff', 'center', INK, 6); }
    } else {
      c.fillStyle = '#a9c3cf'; c.fillRect(r.x, s.y, r.w, sh);
      const say = ['치킨 먹을 사람?', '나', '나도', '나나나', '반반 콜', '무 많이!', '지금 시키면 몇 시', '12시 넘었는데', '그래서 더 맛있음', '빨리빨리'];
      const n = Math.floor(t * 0.8), lines = 2, lh = sh / lines; for (let i = 0; i <= 4; i++) {
        const k = n - i, off = (t * 0.8) % 1, m = say[((k * 7) % say.length + say.length) % say.length], fs = Math.min(13, lh * 0.55); c.font = B(fs, 700); const w = c.measureText(m).width + 14, me = k % 3 === 0;
        const bx = r.x + 10 + (r.w - 20) * (1 - ((i + off) / 4.2)) - (me ? 0 : w * 0.2), by = s.y + 4 + (((k % 2) + 2) % 2) * lh; box(c, bx, by, w, lh - 6, 6, me ? '#ffe45c' : '#fff', INK, 1.4); text(c, m, bx + w / 2, by + (lh - 6) / 2 + 0.5, B(fs, 700), INK);
      }
    }
    const y = r.y + sh, k = b.hp / b.max; c.fillStyle = '#3b1711'; c.fillRect(r.x, y, r.w, bh); c.fillStyle = k > 0.33 ? '#ff7a2e' : '#ffc93d'; ui.bossShown = ui.bossShown === undefined ? k : ui.bossShown + (k - ui.bossShown) * 0.12;
    c.fillStyle = '#fff'; c.fillRect(r.x, y, r.w * Math.max(k, ui.bossShown), bh); c.fillStyle = k > 0.33 ? '#ef5a24' : '#f2a516'; c.fillRect(r.x, y, r.w * k, bh); c.fillStyle = INK; c.fillRect(r.x, y - 1, r.w, 2);
    text(c, `${b.name} 허기 ${Math.ceil(b.hp)}`, r.cx, y + bh / 2 + 0.5, B(Math.min(13, bh * 0.72), 800), '#fff', 'center', INK, 3);
    c.restore(); box(c, r.x, r.y, r.w, r.h, 8, null, INK, 2.4);
  }

  function button(c, r, k, g, ui, t) {
    const down = ui.press[k] > 0, cur = g.cur(), ready = k === 'done' && cur && g.tickets.some((o) => o && g.fits(cur, o));
    const fill = { y: '#cf2f1c', s: '#6b3512', mu: '#dff0e6', dr: '#cfc2e8', trash: '#8d9b98', done: ready ? GREEN : '#d6b27a' }[k], ink = { y: PAPER, s: PAPER, mu: INK, dr: INK, trash: INK, done: ready ? '#fff' : INK }[k];
    const dy = down ? 3 : 0; box(c, r.x, r.y + 4, r.w, r.h - 4, 9, INK, INK, 2.2); box(c, r.x, r.y + dy, r.w, r.h - 5, 9, fill, INK, 2.2);
    const cy = r.y + dy + (r.h - 5) / 2, s = Math.min(r.w * 0.27, r.h * 0.23), iy = cy - r.h * 0.11, fs = Math.min(17, r.h * 0.2);
    if (k === 'y' || k === 's') { ell(c, r.cx, iy + s * 0.35, s * 1.15, s * 0.72, 0, '#dfe6e4', INK, 2); ell(c, r.cx, iy + s * 0.25, s * 0.92, s * 0.48, 0, k === 'y' ? '#e8452c' : '#3f1c08', INK, 1.6); c.save(); c.translate(r.cx + s * 0.35, iy); c.rotate(0.6); box(c, -2.5, -s * 1.35, 5, s * 1.25, 2, '#e2b06a', INK, 1.4); box(c, -s * 0.28, -s * 0.2, s * 0.56, s * 0.42, 2, PAPER, INK, 1.4); c.restore(); }
    if (k === 'mu') Art.radish(c, r.cx, iy, s * 0.95); if (k === 'dr') Art.can(c, r.cx, iy, s * 0.95);
    if (k === 'trash') { box(c, r.cx - s * 0.6, iy - s * 0.4, s * 1.2, s * 1.3, 3, '#5d6b68', INK, 1.8); box(c, r.cx - s * 0.8, iy - s * 0.75, s * 1.6, s * 0.36, 2, '#c5d2cf', INK, 1.8); }
    if (k === 'done') { const p = ready && !ui.calm ? 1 + Math.sin(t * 9) * 0.05 : 1; c.save(); c.translate(r.cx, iy); c.scale(p, p); box(c, -s * 1.15, -s * 0.5, s * 2.3, s * 1.3, 3, RED, INK, 2); box(c, -s * 1.25, -s * 0.85, s * 2.5, s * 0.5, 3, PAPER, INK, 2); c.strokeStyle = PAPER; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -s * 0.35); c.lineTo(0, s * 0.75); c.stroke(); c.restore(); }
    text(c, BTN[k], r.cx, r.y + dy + r.h * 0.76, F(fit(c, BTN[k], r.w - 8, fs)), ink);
    if (L_keys) { const ks = KEYS[k], f = 10; c.font = B(f, 800); const w = Math.max(15, c.measureText(ks).width + 8); box(c, r.x + 4, r.y + dy + 4, w, 15, 4, INK, null); text(c, ks, r.x + 4 + w / 2, r.y + dy + 12, B(f, 800), '#fff'); }
  }
  let L_keys = false;

  function draw(c, L, g, ui, t) {
    L_keys = L.keys; const dpr = L.dpr, show = (it) => it && !(it.fly > 0);
    // 주문서
    g.tickets.forEach((o, i) => { const r = L.tickets[i]; if (o) ticket(c, r, o, g, ui, t); });
    if (g.queue.length) { const r = L.tickets[3]; box(c, r.x + r.w - 50, r.y - 4, 54, 19, 5, RED, INK, 1.8); text(c, `대기 ${g.queue.length}`, r.x + r.w - 23, r.y + 6, F(12), PAPER); }
    if (g.boss && g.boss.fx && g.boss.fx.kind === 'var') { const a = L.tickets[0], z = L.tickets[3]; box(c, a.x - 4, a.y + 4, z.x + z.w - a.x + 8, a.h, 8, '#16202b', INK, 3); text(c, '비디오 판독 중', (a.x + z.x + z.w) / 2, a.y + a.h * 0.42, F(Math.min(30, a.h * 0.3)), '#7fd1ff'); text(c, '주문이 하나 바뀝니다', (a.x + z.x + z.w) / 2, a.y + a.h * 0.72, B(13, 700), '#fff'); }
    if (L.strip) strip(c, L.strip, g, ui, t);
    // 반죽통
    L.bowls.forEach((r, i) => {
      const s = Math.min(r.w * 0.46, r.h * 0.4), cy = r.cy + r.h * 0.06; ell(c, r.cx, cy + s * 0.12, s * 1.02, s * 0.86, 0, '#7c8b88', INK, 2.2); ell(c, r.cx, cy, s, s * 0.82, 0, '#dfe7e4', INK, 2.2); ell(c, r.cx, cy, s * 0.84, s * 0.66, 0, '#f4dfb2', INK, 1.6);
      const it = g.bowls[i]; if (!show(it)) return;
      const wob = it.coat < SIM.COAT && !ui.calm ? Math.sin(t * 16) * 3 : 0; Art.batch(c, r.cx + wob, cy - 2, s * 0.56, it, dpr);
      ring(c, r.x + r.w - 13, r.y + r.h - 15, 11, it.coat / SIM.COAT, SIM.COAT_THICK / SIM.COAT, 4.4);
    });
    L.label(c, L.bowlArea, '반죽', 'W');
    // 식힘망
    L.rack.forEach((r, i) => { const it = g.rack[i]; if (!show(it)) return; const s = Math.min(r.w, r.h) * 0.3; Art.batch(c, r.cx, r.cy + 4, s, it, dpr); const p = it.rest / SIM.REST;
      if (p < 1) ring(c, r.x + r.w - 13, r.y + r.h - 14, 10, p, 9, 1.0001); else { circ(c, r.x + r.w - 13, r.y + r.h - 14, 10, GREEN, INK, 1.6); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(r.x + r.w - 17.5, r.y + r.h - 14); c.lineTo(r.x + r.w - 14, r.y + r.h - 10.5); c.lineTo(r.x + r.w - 8.5, r.y + r.h - 17.5); c.stroke(); } });
    L.label(c, L.rackArea, '식힘망', 'R');
    // 튀김솥
    L.fry.forEach((q, v) => {
      const f = g.fry[v], spec = SIM.FRY[v], o = q.oil, hot = f.temp > spec.band[1], cold = f.temp < spec.band[0], n = f.slots.filter(Boolean).length;
      c.save(); rr(c, o.x + 1, o.y + 1, o.w - 2, o.h - 2, 7); c.clip(); c.fillStyle = f.temp > SIM.SMOKE ? '#a85612' : cold ? '#c99334' : '#d99a2b'; c.fillRect(o.x, o.y, o.w, o.h); c.fillStyle = 'rgba(255,225,140,.4)'; ell(c, o.x + o.w * 0.3, o.y + 7, o.w * 0.26, 4, 0, 'rgba(255,240,180,.55)');
      const act = (0.25 + (f.temp - 130) / 90) * (n ? 1 : 0.35), cnt = Math.round(10 + n * 9); for (let i = 0; i < cnt; i++) { const p = (t * (0.7 + Art.seeded(i) * 0.9) + Art.seeded(i + 33)) % 1; const bx = o.x + o.w * Art.seeded(i + v * 50 + Math.floor(t * (0.7 + Art.seeded(i) * 0.9) + Art.seeded(i + 33)) * 3), by = o.y + o.h * Art.seeded(i + 77); circ(c, bx, by, 1 + p * 5 * act, null, `rgba(255,244,200,${(1 - p) * 0.9})`, 1.5); }
      c.restore();
      q.slots.forEach((r, i) => {
        const bw = Math.min(r.w - 4, r.h * 1.25), bh = r.h - 10, bx = r.cx - bw / 2, by = r.y + 5; c.strokeStyle = 'rgba(43,23,16,.3)'; c.lineWidth = 1.2; c.beginPath(); for (let k = 1; k < 7; k++) { c.moveTo(bx + bw * k / 7, by); c.lineTo(bx + bw * k / 7, by + bh); } for (let k = 1; k < 6; k++) { c.moveTo(bx, by + bh * k / 6); c.lineTo(bx + bw, by + bh * k / 6); } c.stroke(); box(c, bx, by, bw, bh, 7, null, '#dfe7e4', 3.4); rr(c, bx - 1.7, by - 1.7, bw + 3.4, bh + 3.4, 8); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
        const it = f.slots[i]; if (!show(it)) return;
        const s = Math.min(bw * 0.38, bh * 0.36), ok = it.p >= 1 && it.p <= spec.late, jig = ui.calm ? 0 : Math.sin(t * 22 + i * 2) * 0.9; Art.batch(c, r.cx + jig, r.cy + (ok && !ui.calm ? -Math.abs(Math.sin(t * 7)) * 5 : 0), s, it, dpr);
        ring(c, bx + bw - 13, by + 14, 12, it.p, spec.late, spec.burn);
      });
      if (f.fire > 0) {
        c.save(); rr(c, o.x + 1, o.y + 1, o.w - 2, o.h - 2, 7); c.clip(); c.fillStyle = 'rgba(40,14,6,.7)'; c.fillRect(o.x, o.y, o.w, o.h); for (let i = 0; i < 5; i++) Art.flame(c, o.x + o.w * (0.1 + i * 0.2), o.y + o.h * 0.62 + Math.sin(t * 8 + i) * 4, o.h * 0.36, t + i); c.restore();
        text(c, `뚜껑 ${f.fire}번!`, o.cx, o.cy, F(Math.min(26, o.w * 0.17)), '#fff', 'center', INK, 6);
      }
      // 온도계
      const G = q.gauge, X = (T) => G.x + G.w * (T - SIM.T_MIN) / (SIM.T_MAX - SIM.T_MIN), ty = q.r.y + q.r.h - q.ph;
      box(c, G.x, G.y, G.w, G.h, 4, '#eef3f1', INK, 1.8); c.fillStyle = '#8fc7e6'; c.fillRect(G.x + 1, G.y + 1, X(spec.band[0]) - G.x - 1, G.h - 2); c.fillStyle = '#45bd6f'; c.fillRect(X(spec.band[0]), G.y + 1, X(spec.band[1]) - X(spec.band[0]), G.h - 2); c.fillStyle = '#ff9a56'; c.fillRect(X(spec.band[1]), G.y + 1, X(SIM.SMOKE) - X(spec.band[1]), G.h - 2); c.fillStyle = RED; c.fillRect(X(SIM.SMOKE), G.y + 1, G.x + G.w - X(SIM.SMOKE) - 1, G.h - 2);
      const nx = X(f.temp); c.beginPath(); c.moveTo(nx, G.y + G.h - 2); c.lineTo(nx - 6, G.y + G.h + 8); c.lineTo(nx + 6, G.y + G.h + 8); c.closePath(); c.fillStyle = INK; c.fill(); c.fillRect(nx - 1.5, G.y - 2, 3, G.h + 4);
      const tf = Math.min(19, q.ph * 0.36); text(c, `${Math.round(f.temp)}도`, G.x + G.w, ty + 5 + tf * 0.55, F(tf), hot ? '#b81f10' : cold ? '#1d5f8c' : '#17683a', 'right');
      const word = hot ? '뜨거움' : cold ? '미지근' : '적당'; if (G.w > 118) text(c, word, G.x + G.w - tf * 3.1, ty + 6 + tf * 0.55, B(12, 800), hot ? '#b81f10' : cold ? '#1d5f8c' : '#17683a', 'right');
      const K = q.knob, need = !g.cfg.auto && ((cold && !f.on) || (hot && f.on)); circ(c, K.cx, K.cy + 2.5, K.w / 2, INK); circ(c, K.cx, K.cy, K.w / 2, g.cfg.auto ? '#9fb0ac' : f.on ? '#ffe0a0' : '#e4ebe9', need && Math.floor(t * 5) % 2 ? RED : INK, need ? 4 : 2.4);
      Art.flame(c, K.cx, K.cy - K.h * 0.09, K.w * 0.24, t, f.on || g.cfg.auto); text(c, g.cfg.auto ? '자동' : f.on ? '켜짐' : '꺼짐', K.cx, K.cy + K.h * 0.29, B(Math.max(10, K.w * 0.2), 800), INK);
      if (L.keys && !g.cfg.auto) { box(c, K.x - 6, K.y - 3, 15, 15, 4, INK, null); text(c, v ? 'S' : 'A', K.x + 1.5, K.y + 5, B(10, 800), '#fff'); }
      L.label(c, q.r, `${spec.name} 솥`, v ? 'T' : 'E');
    });
    // 포장대
    L.boxes.forEach((r, i) => {
      const b = g.boxes[i], on = i === g.active && b; box(c, r.x, r.y, r.w, r.h, 8, on ? '#fff3c4' : 'rgba(255,255,255,.28)', on ? RED : 'rgba(43,23,16,.4)', on ? 3.4 : 1.6);
      if (!b || b.item.fly > 0) { text(c, '빈 상자', r.cx, r.cy + 5, B(13, 700), '#7a5f50'); return; }
      const side = g.has('mu'), bh = r.h * (side ? 0.6 : 0.74), bw = Math.min(r.w - 18, bh * 2.1); Art.openBox(c, r.cx, r.y + 12 + bh / 2, bw, bh - 8, b, dpr);
      if (ui.sauce && ui.sauce.box === i && ui.sauce.t > 0) { const k = 1 - ui.sauce.t / 0.25; c.save(); c.translate(r.cx - bw * 0.25 + ui.sauce.half * bw * 0.5 - 14 + k * 28, r.y + 6 + bh * 0.4 + Math.sin(k * 12) * 6); c.rotate(0.5); box(c, -3, -36, 6, 30, 2, '#e2b06a', INK, 1.6); box(c, -8, -9, 16, 13, 3, FLAVORS[ui.sauce.k].color, INK, 1.8); c.restore(); }
      if (side) { const y = r.y + bh + 12 + (r.h - bh - 16) / 2 - 2, s = Math.min(9, (r.h - bh - 12) * 0.36); [['mu', Art.radish, 0.25], ['dr', Art.can, 0.68]].forEach(([k, fn, fx]) => { if (!g.has(k)) return; const x = r.x + r.w * fx; c.globalAlpha = b[k] ? 1 : 0.35; fn(c, x, y, s); c.globalAlpha = 1; text(c, String(b[k]), x + s + 5, y + 0.5, F(Math.min(18, s * 1.9)), b[k] ? INK : '#8d7565', 'left'); }); }
    });
    L.label(c, L.boxArea, '포장대', '');
    for (const k in L.btns) button(c, L.btns[k], k, g, ui, t);
  }
  return { layout, bg, draw, at };
})();
