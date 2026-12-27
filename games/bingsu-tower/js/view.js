'use strict';
const View = {
  t: 0, fx: [], cam: { s: 1, m: 0, drop: 140, jib: 0 }, theme: 0, jolt: 0, ang: 0, tags: new Map(), title: null, heat: 0, night: 0, truckX: -1, wob: [0, 0, 0],
  init(cv) { this.cv = cv; this.g = cv.getContext('2d', { alpha: false }); },
  size(title) {
    const r = this.cv.getBoundingClientRect(), cw = Math.max(280, Math.round(r.width)), ch = Math.max(240, Math.round(r.height)), d = Math.min(2, window.devicePixelRatio || 1);
    if (this.L && this.L.cw === cw && this.L.ch === ch && this.L.d === d && this.L.title === title && this.L.th === this.theme) return;
    this.cv.width = cw * d; this.cv.height = ch * d; const wide = cw > 760, winH = title ? Math.round(ch * (wide ? 0.58 : 0.45)) : Math.round(clamp(ch * 0.35, ch < 470 && cw > 540 ? 100 : 128, wide ? 290 : 220)), low = ch < 470 && cw > 540, cy = title ? ch - (low ? 78 : wide ? 150 : Math.min(250, ch * 0.31)) : ch - (low ? 34 : wide ? 58 : 46), sp = Math.min(cw / 3, 270);
    this.L = { cw, ch, d, wide, winH, cy, title, th: this.theme, cs: winH / (wide ? 215 : 205), slot: [cw / 2 - sp, cw / 2, cw / 2 + sp], sp, ox: wide ? cw / 2 : cw / 2 + 38, oy: cy + (wide ? 4 : 3), avail: cy - winH - 14, rail: winH + 12 };
    this.bake();
  },
  layer() { const c = document.createElement('canvas'), L = this.L; c.width = L.cw * L.d; c.height = L.ch * L.d; const g = c.getContext('2d'); g.scale(L.d, L.d); return [c, g]; },
  /* 창밖 풍경과 주방 벽을 한 번만 그려 둔다 */
  bake() {
    this.fridge = null; const L = this.L, r = seeded(31 + this.theme), sky = [['#8ed6ef', '#e6f7f3'], ['#7fc9ec', '#fdf3d2'], ['#f6a76f', '#ffe6b0']][this.theme] || ['#8ed6ef', '#e6f7f3'];
    let [c, g] = this.layer(); const H = L.winH; const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, sky[0]); q.addColorStop(1, sky[1]); g.fillStyle = q; g.fillRect(0, 0, L.cw, H);
    const cl = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); soft(g, [[-70, 10], [-74, -8], [-52, -20], [-40, -40], [-8, -52], [22, -40], [34, -22], [62, -16], [72, 8], [0, 14]]); fs(g, 'rgba(255,255,255,.92)'); g.restore(); };
    const u = Math.max(0.55, H / 330); cl(L.cw * 0.16, H * 0.42, u * 1.1); cl(L.cw * 0.86, H * 0.36, u * 1.35); cl(L.cw * 0.56, H * 0.24, u * 0.7);
    soft(g, [[-60, H], [0, H * 0.56], [L.cw * 0.22, H * 0.47], [L.cw * 0.42, H * 0.62], [L.cw * 0.68, H * 0.45], [L.cw * 0.9, H * 0.52], [L.cw + 80, H * 0.7], [L.cw + 80, H + 60], [0, H + 60]]); fs(g, this.theme === 2 ? '#b98a72' : '#7fbf9b');
    /* 언덕 동네 */
    const wl = ['#fff4de', '#f7d9bd', '#f3e7c4', '#e9d5cf', '#d7e6df'], rf = ['#c9614f', '#3f7f95', '#4c8f73', '#a8544a', '#d08a45'];
    for (let row = 0; row < 2; row++) { let x = -20 * u; const by = H * (row ? 1.02 : 0.86); while (x < L.cw + 40) { const w = (58 + r() * 52) * u, h = (56 + r() * 46) * u * (row ? 1 : 0.86), col = wl[r() * 5 | 0]; g.fillStyle = col; g.fillRect(x, by - h, w, h + 20); g.fillStyle = 'rgba(67,32,42,.12)'; g.fillRect(x + w * 0.76, by - h, w * 0.24, h + 20); if (r() < 0.62) { poly(g, [[x - 6 * u, by - h], [x + w * 0.2, by - h - 20 * u], [x + w * 0.8, by - h - 20 * u], [x + w + 6 * u, by - h]]); fs(g, rf[r() * 5 | 0]); } else { g.fillStyle = '#e4d6bb'; g.fillRect(x - 3 * u, by - h - 6 * u, w + 6 * u, 7 * u); rr(g, x + w * 0.5, by - h - 24 * u, 24 * u, 21 * u, 6 * u); fs(g, r() < 0.5 ? '#4f97c4' : '#f2c14a'); } g.fillStyle = this.theme === 2 ? '#ffd978' : '#8fb9c4'; for (let k = 0; k < 2; k++) if (r() < 0.85) g.fillRect(x + w * (0.14 + k * 0.34), by - h + 14 * u, w * 0.2, 15 * u); x += w + (r() < 0.3 ? 12 * u : 1); } }
    g.beginPath(); const px = L.cw * 0.31; g.moveTo(px, H); g.lineTo(px, H * 0.2); g.moveTo(px - 22 * u, H * 0.27); g.lineTo(px + 22 * u, H * 0.27); fs(g, 0, '#6d5a55', 5 * u); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(-10, H * 0.17 + s * 5 * u); g.quadraticCurveTo(px * 0.5, H * 0.36, px + s * 18 * u, H * 0.26); g.quadraticCurveTo(L.cw * 0.65, H * 0.46, L.cw + 10, H * 0.14 + s * 5 * u); } fs(g, 0, '#6d5a55', 1.5);
    this.out = c;
    [c, g] = this.layer(); const wy = H, T = L.wide ? 34 : 28;
    g.fillStyle = C.mint; g.fillRect(0, wy, L.cw, L.ch - wy); for (let y = wy + 14, i = 0; y < L.cy; y += T, i++) for (let x = -T; x < L.cw + T; x += T) { const v = r(); g.fillStyle = v < 0.1 ? '#93cdba' : v < 0.2 ? '#bbe6d8' : '#a9dccb'; rr(g, x + 1, y + 1, T - 2, T - 2, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 4, y + 4, T * 0.4, 2); }
    if (L.cw > 1040 && !L.title) this.decor(g);
    /* 창틀 */
    g.fillStyle = 'rgba(34,102,93,.22)'; g.fillRect(0, wy + 14, L.cw, 9); rr(g, -8, wy - 6, L.cw + 16, 20, 4); fs(g, C.wood, C.ink, 2.6); g.fillStyle = '#efbf85'; g.fillRect(0, wy - 3, L.cw, 4);
    if (L.wide) for (const x of [L.cw / 2 - L.sp * 1.62, L.cw / 2 + L.sp * 1.62]) if (x > 30 && x < L.cw - 30) { g.fillStyle = C.wood; g.fillRect(x - 8, 0, 16, wy - 4); g.beginPath(); g.moveTo(x - 8, 0); g.lineTo(x - 8, wy - 6); g.moveTo(x + 8, 0); g.lineTo(x + 8, wy - 6); fs(g, 0, C.ink, 2.4); }
    /* 차양 */
    const low = L.winH < 128, ah = L.wide && !low ? 34 : low ? 14 : 22, aw = L.wide && !low ? 54 : 34, n = Math.ceil(L.cw / aw) + 1; for (let i = 0; i < n; i++) { const x = i * aw - (n * aw - L.cw) / 2; g.beginPath(); g.moveTo(x, -4); g.lineTo(x + aw, -4); g.lineTo(x + aw, ah - 8); g.quadraticCurveTo(x + aw / 2, ah + 10, x, ah - 8); g.closePath(); fs(g, i % 2 ? '#fffaf0' : C.red, C.ink, 2.4); } g.fillStyle = 'rgba(67,32,42,.16)'; g.fillRect(0, 0, L.cw, 5);
    /* 조리대 */
    const cy = L.cy - (L.wide ? 14 : 10); g.fillStyle = 'rgba(34,102,93,.25)'; g.fillRect(0, cy - 7, L.cw, 7); g.fillStyle = '#e4ebea'; g.fillRect(0, cy, L.cw, L.ch - cy); g.fillStyle = '#f9fcfb'; g.fillRect(0, cy, L.cw, 5); g.fillStyle = '#b9c6c8'; g.fillRect(0, L.cy + (L.wide ? 16 : 10), L.cw, L.ch); g.beginPath(); g.moveTo(0, cy); g.lineTo(L.cw, cy); g.moveTo(0, L.cy + (L.wide ? 16 : 10)); g.lineTo(L.cw, L.cy + (L.wide ? 16 : 10)); fs(g, 0, C.ink, 2.4);
    /* 겹쳐 그리는 넓이를 줄이려고 하늘, 차양, 벽으로 나눠 둔다 */
    const cut = (src, y0, y1, solid) => { const k = document.createElement('canvas'), a = Math.round(y0 * L.d), b = Math.round(y1 * L.d); k.width = src.width; k.height = b - a; k.getContext('2d', { alpha: !solid }).drawImage(src, 0, -a); return { k, y: a / L.d, h: (b - a) / L.d }; };
    this.sky = cut(this.out, 0, H, true); this.hood = cut(c, 0, L.wide ? H - 6 : 32); this.wall = cut(c, H - 7, L.ch, true); this.out = null; this.tags.clear();
  },
  decor(g) {
    const L = this.L, by = L.cy - 14, x0 = L.cw / 2 - 560, y = L.winH + 46;
    const jar = (x, y, c, w, h) => { rr(g, x, y - h, w, h, 6); fs(g, '#eefaf8', C.ink, 2.4); rr(g, x + 3, y - h * 0.72, w - 6, h * 0.72 - 3, 4); fs(g, c); rr(g, x + 3, y - h - 7, w - 6, 9, 3); fs(g, C.red, C.ink, 2.2); };
    /* 왼쪽 냉동고 */
    const h = Math.min(250, by - y + 14), sy = by - h - 26; if (sy - 66 > L.winH + 16) { let x = x0 - 4; for (const [c, w, q] of [[C.pat, 38, 52], ['#e8bf83', 38, 46], ['#ffb22b', 42, 56], ['#fff4d2', 34, 44]]) { jar(x, sy, c, w, q); x += w + 8; } rr(g, x0 - 16, sy, 200, 11, 3); fs(g, C.wood, C.ink, 2.4); g.fillStyle = 'rgba(34,102,93,.2)'; g.fillRect(x0 - 11, sy + 13, 190, 6); }
     rr(g, x0, by - h, 168, h, 12); fs(g, '#f7fbfa', C.ink, 2.8); rr(g, x0 + 14, by - h + 38, 140, h - 58, 7); fs(g, '#bfe4ee', C.ink, 2.4); g.beginPath(); g.moveTo(x0 + 30, by - h + 60); g.lineTo(x0 + 66, by - 40); g.moveTo(x0 + 50, by - h + 56); g.lineTo(x0 + 78, by - h + 130); fs(g, 0, 'rgba(255,255,255,.75)', 9); g.fillStyle = C.redD; g.font = '17px Gasoek, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('냉동고', x0 + 84, by - h + 20); this.fridge = { x: x0 + 84, y: by - 26, h: h - 80 };
  },
  P(x, y) { const L = this.L, s = this.cam.s; return [L.ox + x * s, L.oy - y * s]; },
  add(o) { if (this.fx.length < 170) this.fx.push(Object.assign({ t: 0, life: 0.8, vx: 0, vy: 0, g: 0, r: 0, vr: 0 }, o)); },
  say(s, x, y, c, big) { const w = this.L.cw; this.fx = this.fx.filter(f => f.k !== 'txt' || f.t > 0.25 || Math.abs(f.y - y) > 26 || Math.abs(f.x - x) > 120); this.add({ k: 'txt', s, x: clamp(x, 70, w - 70), y, c: c || '#fff', big: big || 24, vy: -38, life: 1.05 }); },
  puff(x, y, n, c, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (0.3 + Math.random()) * (sp || 110); this.add({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, g: 320, c: Array.isArray(c) ? c[i % c.length] : c, z: 2 + Math.random() * 3.5, life: 0.35 + Math.random() * 0.4 }); } },
  /* 규칙이 남긴 사건을 그림으로 바꾼다 */
  on(e, sim) {
    const L = this.L, col = ICEC[sim.bowl.ice || 'milk'];
    switch (e.k) {
      case 'tamp': { const p = this.P(0, RIM + sim.bowl.moundTop()); this.puff(p[0], p[1], 16, [col[2], col[1]], 130); break; }
      case 'land': { const [x, y] = this.P(e.x, RIM + e.y), b = sim.bowl.stack[sim.bowl.stack.length - 1]; b.sq = 1; if (e.perf) { this.say(e.row > 1 ? '딱! ' + e.row + '연속' : '딱!', x, y - 46, C.mango, 27 + Math.min(6, e.row)); this.add({ k: 'ring', x, y, life: 0.4, c: '#fff' }); this.puff(x, y, 9, ['#fff', C.mango], 130); } else { this.puff(x, y, 5, col[1], 80); if (e.off > 0.6) this.say('아슬아슬', x, y - 40, '#fff', 20); } this.jolt = Math.max(this.jolt, 2); break; }
      case 'milk': { const p = this.P(0, RIM + sim.bowl.places(0).topY); this.say(e.ok ? '촤르르!' : e.over ? '흥건…' : '찔끔', p[0], p[1] - 40, e.ok ? C.mango : '#fff', 25); break; }
      case 'miss': { const [x, y] = this.P(e.x, RIM + e.y); this.add({ k: 'top', top: e.top, x, y, vx: e.dir * 95, vy: -60, g: 980, r: 0, vr: e.dir * 4.5, life: 1.3, s: this.cam.s }); this.say('미끄덩', x, y - 36, '#ffb7b0', 24); break; }
      case 'topple': { for (const p of e.list) { if (p.k === 'milk') continue; const [x, y] = this.P(p.cx, RIM + p.y); this.add({ k: 'top', top: p.k, x, y, vx: e.dir * (80 + p.y * 0.8), vy: -80 - p.y * 0.4, g: 980, vr: e.dir * (3 + Math.random() * 3), life: 1.5, s: this.cam.s }); } const p = this.P(e.dir * 60, RIM + 70); this.say('와르르!', p[0], p[1] - 40, '#ffb7b0', 34); this.jolt = 9; break; }
      case 'scoop': if (e.top && e.top !== 'milk') { const [x, y] = this.P(0, RIM + sim.bowl.places(0).topY + 14); this.add({ k: 'top', top: e.top, x, y, vx: -170, vy: -260, g: 900, vr: -6, life: 0.9, s: this.cam.s * 0.9 }); } break;
      case 'dump': { const p = this.P(0, 90); this.puff(p[0], p[1], 26, [col[2], col[1]], 210); break; }
      case 'serve': { const p = this.P(0, 0), c = L.slot[e.i]; this.add({ k: 'bowl', b: e.bowl, lv: this.lv, x: p[0], y: p[1], x1: c, y1: L.winH - 2, s: this.cam.s, s1: 0.42 * L.cs, life: 0.42, i: e.i }); const y = L.winH - 20; this.add({ k: 'wait', life: 0.4, then: () => { this.puff(c, L.winH - 40, 12, [C.mango, '#fff'], 150); this.say(GRADE[e.j.g], c, y - 60 * L.cs, e.j.g === 'S' ? C.mango : '#fff', e.j.g === 'S' ? 25 : 21); this.say('+' + (e.pay + e.tip).toLocaleString('ko-KR'), c, y - 6, '#fff', 22); } }); break; }
      case 'refuse': { const c = L.slot[e.i]; this.say(e.why, c, L.winH - 40, '#ffb7b0', 22); const p = this.P(0, 80); this.puff(p[0], p[1], 20, [col[2], col[1]], 200); this.jolt = 5; break; }
      case 'angry': { this.say('안 먹어요!', L.slot[e.i], L.winH - 70 * L.cs, '#ffb7b0', 24); this.jolt = 4; break; }
      case 'needice': { const p = this.P(0, 150); this.say('얼음부터 깎아요', p[0], p[1], '#fff', 22); break; }
      case 'nomilk': { const p = this.P(0, 170); this.say('연유는 토핑 위에', p[0], p[1], '#fff', 22); break; }
      case 'notyet': { const p = this.P(0, 150); this.say('아직 덜 만들었어요', p[0], p[1], '#fff', 22); break; }
      case 'melting': { const p = this.P(0, 150); this.say('녹는다!', p[0], p[1], '#bfe6ff', 28); break; }
      case 'come': this.wob[e.i] = 1; break;
    }
  },
  tag(c, i) {
    let T = this.tags.get(c.id); if (T) return T; const L = this.L, k = L.cs, w = 112 * k, h = 74 * k, cv = document.createElement('canvas'), d = L.d; cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'); g.scale(d, d);
    const b = sample(c.order), hh = RIM + DOME[c.order.big ? 'b' : 'n'] + c.order.layers.reduce((a, x) => a + TOP[x].h, 0) + 12, s = Math.min(0.4 * k, (h - 13 * k) / hh); g.translate(w / 2, h - 9 * k); g.scale(s, s); drawBingsu(g, b, { lite: s < 0.36, lv: 0 });
    T = { cv, w, h }; if (this.tags.size > 12) this.tags.clear(); this.tags.set(c.id, T); return T;
  },
  customer(g, sim, i) {
    const c = sim.cust[i]; if (!c) return; const L = this.L, k = L.cs, x = L.slot[i], sel = sim.sel === i && c.state === 'wait', q = c.pat / c.max, inn = Math.min(1, c.t * 3.2), up = c.state === 'wait' ? 1 - Math.pow(1 - inn, 3) : 1 - Math.max(0, (c.t - 0.95) / 0.5);
    const mood = c.state === 'happy' ? 'happy' : c.state === 'angry' ? 'mad' : q > 0.55 ? 'ok' : q > 0.25 ? 'bored' : 'mad', bob = c.state === 'happy' ? -Math.abs(Math.sin(c.t * 11)) * 7 : mood === 'mad' ? Math.sin(this.t * 34) * 1.2 : Math.sin(this.t * 2 + i) * 1.1;
    g.save(); g.translate(x + (mood === 'mad' ? bob : 0), L.winH + (1 - up) * 130 * k + (mood === 'mad' ? 0 : bob) * k); g.scale(k * 0.92, k * 0.92); PEOPLE[c.type](g, mood, this.t + i * 1.3); g.restore();
    if (c.state !== 'wait') return;
    const T = this.tag(c, i), w = T.w, h = T.h, a = Math.min(1, c.t * 4), y = (L.winH < 128 ? 19 : L.wide ? 40 : 27) + (sel ? Math.sin(this.t * 5) * 1.2 : 0); g.save(); g.globalAlpha = a; g.translate(x, y + h); g.scale(0.6 + 0.4 * a, 0.6 + 0.4 * a); g.translate(0, -h);
    poly(g, [[-8 * k, h - 3], [8 * k, h - 3], [0, h + 9 * k]]); fs(g, sel ? '#fff3c4' : C.milk, sel ? C.redD : C.ink, sel ? 3.4 : 2.2); rr(g, -w / 2, 0, w, h, 9 * k); fs(g, sel ? '#fff3c4' : C.milk, sel ? C.redD : C.ink, sel ? 3.4 : 2.2);
    g.drawImage(T.cv, -w / 2, 0, w, h); const bw = w - 16 * k; rr(g, -bw / 2, h - 9 * k, bw, 5 * k, 2.5 * k); fs(g, '#e6d6c0'); rr(g, -bw / 2, h - 9 * k, Math.max(5 * k, bw * q), 5 * k, 2.5 * k); fs(g, q > 0.55 ? C.mintD : q > 0.25 ? '#e58b1b' : C.red);
    if (c.order.big) { rr(g, w / 2 - 27 * k, 4 * k, 23 * k, 15 * k, 4 * k); fs(g, C.red); g.fillStyle = '#fff'; g.font = `700 ${11 * k}px Plex, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('곱', w / 2 - 15.5 * k, 12 * k); }
    g.restore();
    if (c.t < 2.4 && c.t > 0.4 && L.wide) { g.font = `700 14px Plex, sans-serif`; const tw = g.measureText(c.say).width + 18; rr(g, x + 46 * k, L.winH - 58 * k, tw, 26, 8); fs(g, C.ink); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(c.say, x + 46 * k + 9, L.winH - 58 * k + 13.5); }
  },
  truck(g, x) { const L = this.L, s = L.winH / 210; g.save(); g.translate(x, L.winH - 6); g.scale(s, s); rr(g, -120, -92, 150, 66, 5); fs(g, '#f2b632', C.ink); soft(g, [[-122, -88], [-90, -116], [-40, -122], [4, -112], [32, -88]]); fs(g, '#9b7452', C.ink); g.beginPath(); for (let i = -96; i < 20; i += 24) { g.moveTo(i, -86); g.lineTo(i, -32); } fs(g, 0, '#c98d14', 3); rr(g, 36, -84, 62, 58, 9); fs(g, '#e8643c', C.ink); rr(g, 54, -76, 36, 26, 4); fs(g, '#bfe4ee', C.ink); for (const w of [-88, -46, 66]) { oval(g, w, -20, 20, 20); fs(g, '#3a3340', C.ink); oval(g, w, -20, 8, 8); fs(g, C.steel); } g.restore(); },
  draw(dt, sim, o) {
    this.t += dt; const L = this.L, g = this.g; if (!L) return; g.setTransform(L.d, 0, 0, L.d, 0, 0); this.jolt = Math.max(0, this.jolt - dt * 26);
    const ev = sim && sim.event && sim.event.on ? sim.event.k : '', still = o && o.still; this.heat += ((ev === 'heat' ? 1 : 0) - this.heat) * Math.min(1, dt * 2.5); this.night += ((ev === 'dark' ? 1 : 0) - this.night) * Math.min(1, dt * 7);
    const jk = still ? 0 : this.jolt + (ev === 'truck' ? 2.2 : 0); if (jk > 0.2) g.translate((Math.random() - 0.5) * jk, (Math.random() - 0.5) * jk);
    const lay = p => g.drawImage(p.k, 0, p.y, L.cw, p.h); if (jk > 0.2) { g.fillStyle = C.ink; g.fillRect(-9, -9, L.cw + 18, L.ch + 18); } lay(this.sky);
    { const x = L.cw * (L.wide ? 0.74 : 0.66), y = L.winH * 0.3, r = (L.winH / 13) * (1 + this.heat * 1.5); g.save(); g.translate(x, y); g.rotate(this.t * 0.2); g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.moveTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25); g.lineTo(Math.cos(a) * r * 1.55, Math.sin(a) * r * 1.55); } fs(g, 0, '#fff0b5', r * 0.16); oval(g, 0, 0, r, r); fs(g, this.heat > 0.3 ? '#ff7a3d' : '#ffdf6e'); g.restore(); }
    if (ev === 'truck') { if (this.truckX < 0) this.truckX = 0; this.truckX += dt / 4.5; this.truck(g, -160 + this.truckX * (L.cw + 340)); } else this.truckX = -1;
    if (o && o.title) this.titleFolk(g); else if (sim) for (const i of [0, 2, 1]) this.customer(g, sim, i);
    lay(this.wall); lay(this.hood);
    if (o && o.title) return this.titleTower(g, dt);
    if (sim) this.work(g, sim, dt);
    if (this.heat > 0.02) { g.globalAlpha = this.heat * 0.13; g.fillStyle = '#ff6a1f'; g.fillRect(-9, -9, L.cw + 18, L.ch + 18); g.globalAlpha = 1; }
    this.effects(g, dt);
  },
  work(g, sim, dt) {
    const L = this.L, b = sim.bowl, K = this.cam, od = sim.order, big = od ? od.big : false, ease = (a, v, r) => a + (v - a) * Math.min(1, dt * r), sway = sim.sway;
    for (const p of b.stack) if (p.sq > 0) p.sq = Math.max(0, p.sq - dt * 6);
    const pl = b.places(sway), topY = RIM + pl.topY; K.drop = ease(K.drop, RIM + DOME[big ? 'b' : 'n'] + 26, 8);
    const need = b.top ? Math.max(240, topY + (sim.hang || sim.fall ? 118 : 84)) : K.drop + 196, maxS = b.top ? (L.wide ? 1.7 : Math.min(1.25, (L.ox - 104) / (sim.st.swing[0] + 56))) : L.wide ? 1.6 : (L.cw - L.ox - 4) / 168, tgt = clamp((L.avail + (b.top ? 4 : 44)) / need, 0.3, maxS); K.s = ease(K.s, tgt, 6); K.m = ease(K.m, b.top ? 1 : 0, 9); K.jib = ease(K.jib, b.top ? 1 : 0, 10); const s = K.s;
    if (this.fridge && sim.box && L.cw > 1040) { const f = this.fridge, h = RIM + sim.box.places(0).topY + 14, q = Math.min(0.56, f.h / h); g.save(); g.translate(f.x, f.y); g.scale(q, q); drawBingsu(g, sim.box, { lv: this.lv }); g.restore(); }
    /* 제빙기: 토핑 단계에는 옆으로 비킨다 */
    const run = sim.running; if (run) this.ang += dt * (sim.dark ? 9 : 13); const out = L.wide ? Math.min(400, L.cw / 2 / s - 180) : (L.cw - L.ox) / s + 90;
    if (L.wide || K.m < 0.98) { g.save(); g.translate(L.ox + K.m * out * s, L.oy - K.drop * s); g.scale(s, s); if (run) g.translate((Math.random() - 0.5) * 1.6, 0); drawMachine(g, { ice: b.ice || sim.iceKind, ang: this.ang, drop: K.drop, lv: this.lvm, dark: sim.dark }); g.restore(); }
    /* 크레인 */
    if (K.jib > 0.02) { const y = L.rail, x0 = L.ox - L.cw * (1 - K.jib) * 1.2, w = L.wide ? 330 : L.cw / 2 + 40; g.save(); g.translate(x0, y); g.beginPath(); for (let x = -w; x < w; x += 18) { g.moveTo(x, 11); g.lineTo(x + 9, 0); g.lineTo(x + 18, 11); } fs(g, 0, C.ink, 3.6); fs(g, 0, '#f6b92b', 1.8); g.beginPath(); g.moveTo(-w, 0); g.lineTo(w, 0); g.moveTo(-w, 11); g.lineTo(w, 11); fs(g, 0, C.ink, 5); fs(g, 0, '#f6b92b', 2.6); rr(g, -15, -4, 30, 18, 4); fs(g, '#f6b92b', C.ink, 2.4); g.restore(); }
    g.save(); g.translate(L.ox + sim.bx * s, L.oy); g.scale(s, s);
    /* 목표 점선 */
    if (!b.top && od) { const f = b.fill(big), ok = f >= 0.92; g.save(); g.globalAlpha = 0.35; g.beginPath(); g.moveTo(-R, -RIM); for (let i = 0; i < COLS; i++) g.lineTo((i + 0.5) / COLS * 2 * R - R, -RIM - domeAt(i, big)); g.lineTo(R, -RIM); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.restore(); }
    const wild = Math.abs(sim.dng.v) > 0.7 ? Math.sin(this.t * 46) * (Math.abs(sim.dng.v) - 0.6) * 3 : 0;
    drawBingsu(g, b, { lv: this.lv, sway: sway + wild });
    if (!b.top && od) { const f = b.fill(big), ok = f >= 0.92; g.beginPath(); g.moveTo(-R, -RIM); for (let i = 0; i < COLS; i++) g.lineTo((i + 0.5) / COLS * 2 * R - R, -RIM - domeAt(i, big)); g.lineTo(R, -RIM); g.setLineDash([9, 7]); fs(g, 0, ok ? C.mintD : C.redD, 3); g.setLineDash([]); if (b.used) { rr(g, -34, -46, 68, 30, 15); fs(g, ok ? C.mintD : C.redD, '#fff', 2.4); g.fillStyle = '#fff'; g.font = '700 18px Plex, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(Math.min(100, Math.round(f / 0.93 * 100)) + '%', 0, -30); } }
    if (Math.abs(sim.dng.v) > 0.62 && b.top) { const d = Math.sign(sim.dng.v); g.save(); g.translate(d * 88, -topY + 6); g.globalAlpha = 0.6 + Math.sin(this.t * 18) * 0.4; poly(g, [[0, -17], [15, 9], [-15, 9]]); fs(g, '#ffd23a', C.ink, 2.6); g.fillStyle = C.ink; g.fillRect(-1.8, -8, 3.6, 9); g.fillRect(-1.8, 3, 3.6, 3.4); g.restore(); }
    g.restore();
    /* 떨어지는 눈 */
    if (run) { const col = ICEC[b.ice || 'milk'], y0 = L.oy - K.drop * s + 4, u = clamp(-sim.bx / R, -0.95, 0.95), y1 = L.oy - (RIM + heightAt(b, u)) * s; g.save(); g.translate(L.ox, 0); for (let i = 0; i < 16; i++) { const q = (this.t * 3.4 + i * 0.137) % 1, x = Math.sin(i * 7.3 + this.t * 3) * (6 + q * 13) * s, y = y0 + (y1 - y0) * q; g.save(); g.translate(x, y); g.rotate(i + this.t * 6); g.beginPath(); g.moveTo(-5 * s, 0); g.quadraticCurveTo(0, -5 * s, 5 * s, 0); fs(g, 0, i % 3 ? col[2] : col[1], 3.4 * s); g.restore(); } g.restore(); }
    /* 매달린 토핑 */
    const h = sim.hang, hy = topY + 34; if (h && h.k !== 'milk') { const [x, y] = this.P(h.x, hy), T = TOP[h.k], hk = y - (T.h + 25) * s, a = clamp(-Math.cos(h.ph) * 0.1, -0.12, 0.12);
      if (sim.st.no && sim.st.no < 4) { const p = this.P(h.x, topY); g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x, p[1]); g.setLineDash([4, 5]); fs(g, 0, Math.abs(h.x - pl.topX) < 11 ? C.mango : 'rgba(255,255,255,.85)', 3); g.setLineDash([]); }
      g.beginPath(); g.moveTo(L.ox, L.rail + 12); g.lineTo(x, hk); fs(g, 0, C.ink, 3.6); fs(g, 0, '#fff', 1.3); g.save(); g.translate(x, hk); g.scale(s, s); g.rotate(a); g.beginPath(); g.moveTo(0, 8); g.lineTo(-T.hw * 0.8, 27 + T.h * 0.4); g.moveTo(0, 8); g.lineTo(T.hw * 0.8, 27 + T.h * 0.4); fs(g, 0, C.ink, 3); rr(g, -14, -8, 28, 18, 4); fs(g, '#f6b92b', C.ink, 2.4); g.save(); rr(g, -14, -8, 28, 18, 4); g.clip(); g.beginPath(); for (let i = -20; i < 24; i += 11) { g.moveTo(i, 14); g.lineTo(i + 14, -12); } fs(g, 0, C.ink, 4); g.restore(); g.restore(); putTop(g, h.k, x, y, a, [s, s]); }
    if (h && h.k === 'milk') { const [x, y] = this.P(pl.topX, topY + 58), on = h.on, a = on ? -0.95 : -0.3; if (on) { const y1 = L.oy - topY * s; g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x, y1); fs(g, 0, '#d9b98a', 11 * s); fs(g, 0, '#fff4d2', 8 * s); }
      g.save(); g.translate(x + 4 * s, y); g.scale(s, s); g.rotate(a); rr(g, 2, -34, 46, 46, 8); fs(g, '#fffaf0', C.ink, 2.6); poly(g, [[4, -26], [-9, -34], [4, -8]]); fs(g, '#fffaf0', C.ink, 2.4); g.beginPath(); g.arc(52, -11, 11, -1.3, 1.5); fs(g, 0, C.ink, 7); fs(g, 0, '#fffaf0', 3); rr(g, 10, -22, 30, 20, 3); fs(g, C.red); g.fillStyle = '#fff'; g.font = '700 12px Plex, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('연유', 25, -11.5); g.restore();
      const gx = Math.min(L.cw - 34, x + 88 * s), gh = 112, gy = L.oy - topY * s - 26 - gh / 2 + 30; rr(g, gx - 11, gy - gh, 22, gh, 11); fs(g, '#fffaf0', C.ink, 2.6); g.save(); g.clip(); g.fillStyle = '#ffe08a'; g.fillRect(gx - 12, gy - gh * POUR_HI / 1.2, 24, gh * (POUR_HI - POUR_LO) / 1.2); const q = Math.min(1, h.amt / 1.2); g.fillStyle = h.amt > POUR_HI ? C.red : h.amt >= POUR_LO ? C.mintD : '#d9a15f'; g.fillRect(gx - 5, gy - gh * q, 10, gh * q); g.restore(); g.beginPath(); for (const v of [POUR_LO, POUR_HI]) { g.moveTo(gx - 15, gy - gh * v / 1.2); g.lineTo(gx + 15, gy - gh * v / 1.2); } fs(g, 0, C.ink, 2.4); }
    const f = sim.fall; if (f) { const q = f.t / f.len, [x, y] = this.P(f.x, topY + 34 * (1 - q * q)); putTop(g, f.k, x, y, 0, [s * 0.97, s * 1.04]); }
    if (this.night > 0.02) { const [x, y] = this.P(0, 120), r = Math.max(L.cw, L.ch) * 0.75, q = g.createRadialGradient(x, y, 60, x, y, r); q.addColorStop(0, 'rgba(24,18,52,.12)'); q.addColorStop(0.45, 'rgba(24,18,52,.55)'); q.addColorStop(1, 'rgba(24,18,52,.72)'); g.globalAlpha = this.night; g.fillStyle = q; g.fillRect(-9, -9, L.cw + 18, L.ch + 18); g.globalAlpha = 1; }
  },
  effects(g, dt) {
    for (const f of this.fx) { f.t += dt; if (f.t >= f.life) { if (f.then) f.then(); continue; } const q = f.t / f.life; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.g * dt; f.r += f.vr * dt;
      if (f.k === 'dot') { g.globalAlpha = 1 - q * q; oval(g, f.x, f.y, f.z, f.z); fs(g, f.c); g.globalAlpha = 1; }
      else if (f.k === 'ring') { g.globalAlpha = 1 - q; oval(g, f.x, f.y, 26 + q * 70, 8 + q * 17); fs(g, 0, f.c, 4 * (1 - q) + 1); g.globalAlpha = 1; }
      else if (f.k === 'top') { g.globalAlpha = q > 0.75 ? (1 - q) * 4 : 1; putTop(g, f.top, f.x, f.y, f.r, [f.s, f.s]); g.globalAlpha = 1; }
      else if (f.k === 'bowl') { const e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2, s = f.s + (f.s1 - f.s) * e; g.save(); g.translate(f.x + (f.x1 - f.x) * e, f.y + (f.y1 - f.y) * e - Math.sin(q * Math.PI) * 26); g.scale(s, s); drawBingsu(g, f.b, { lv: f.lv }); g.restore(); }
      else if (f.k === 'txt') { const p = f.t < 0.12 ? 0.6 + f.t / 0.12 * 0.52 : Math.max(1, 1.12 - (f.t - 0.12)); g.save(); g.translate(f.x, f.y); g.scale(p, p); g.globalAlpha = q > 0.72 ? (1 - q) / 0.28 : 1; g.font = f.big > 33 ? f.big + 'px Gasoek, sans-serif' : `700 ${f.big + 1}px Plex, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.lineWidth = f.big * 0.26; g.strokeText(f.s, 0, 0); g.fillStyle = f.c; g.fillText(f.s, 0, 0); g.restore(); }
      f.vy *= f.k === 'txt' ? 0.95 : 1; }
    this.fx = this.fx.filter(f => f.t < f.life);
  },
  titleFolk(g) { const L = this.L, k = L.cs * (L.wide ? 0.72 : 0.62), a = L.wide ? [['jock', 0.345], ['cat', 0.655], ['granny', 0.755], ['office', 0.855], ['poet', 0.95]] : [['granny', 0.13], ['cat', 0.87]]; a.forEach(([n, x], i) => { g.save(); g.translate(L.cw * x, L.winH + Math.sin(this.t * 2 + i * 1.7) * 1.6); g.scale(k, k); PEOPLE[n](g, i % 3 === 1 ? 'happy' : 'ok', this.t + i * 0.9); g.restore(); }); },
  titleTower(g, dt) {
    if (!this.title) { const b = sample({ ice: 'milk', big: true, layers: ['pat', 'inj', 'milk', 'mango', 'wafer', 'berry', 'cream'] }); b.stack.forEach((p, i) => { p.d = [0, 3, 0, -5, 4, -3, 2][i]; }); this.title = b; }
    const L = this.L, h = 366, top = L.wide ? L.ch * 0.07 : L.ch * 0.31, s = Math.min((L.cy - top) / h, L.cw / 300), x = L.cw / 2; g.save(); g.translate(x, L.oy); g.scale(s, s); drawBingsu(g, this.title, { sway: Math.sin(this.t * 1.5) * 3.2 }); g.restore();
  }
};
