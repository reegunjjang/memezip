'use strict';
/* 영업장 그리기 */
const calmMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
class Scene {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.t = 0; this.fx = []; this.steam = []; this.shake = 0; this.bg = document.createElement('canvas'); this.dirty = true; this.serveAt = {}; }
  resize(w, h) {
    const d = Math.min(2, window.devicePixelRatio || 1); this.w = Math.max(1, w); this.h = Math.max(1, h); this.d = d;
    this.cv.width = Math.round(this.w * d); this.cv.height = Math.round(this.h * d); this.L = makeLayout(this.w, this.h); this.dirty = true;
  }
  clear() { this.fx = []; this.steam = []; this.shake = 0; this.dirty = true; }
  add(o) { this.fx.push(Object.assign({ t: 0, life: 1 }, o)); if (this.fx.length > 90) this.fx.shift(); }
  burst(x, y, n, col, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (sp || 70) * (0.4 + Math.random()); this.add({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 1.6 + Math.random() * 2.6, col, life: 0.55 + Math.random() * 0.3 }); } }
  text(x, y, str, col, size) { this.add({ k: 'txt', x: clamp(x, 60, this.L.W - 60), y, str, col, size: size || 19, life: 1.15 }); }

  back(sim) {
    const L = this.L, k = L.s * this.d, b = this.bg; b.width = this.cv.width; b.height = this.cv.height; const g = b.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.lineJoin = g.lineCap = 'round';
    const py = L.wallH + L.poolH;
    tiles(g, 0, 0, L.W, L.wallH + 40, 16, C.wall, C.wallLine, 1); g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < L.W; i += 48) g.fillRect(i, 0, 16, 16);
    tiles(g, 0, L.wallH + 22, L.W, L.H - L.wallH, 26, C.floor, C.floorLine, 1.2);
    g.fillStyle = 'rgba(124,196,190,.42)'; for (let j = 0; j * 26 < L.H; j++) for (let i = 0; i * 26 < L.W; i++) if ((i + j * 2) % 5 === 0 && j % 2 === 0) g.fillRect(i * 26, L.wallH + 22 + j * 26, 26, 26);
    if (L.land) { const mx = L.W - 212; mural(g, mx, 10, 190, L.wallH - 14, 7); g.strokeStyle = C.white; g.lineWidth = 5; g.strokeRect(mx, 10, 190, L.wallH - 14); g.strokeStyle = C.ink; g.lineWidth = 1.6; g.strokeRect(mx - 3, 7, 196, L.wallH - 8); }
    g.fillStyle = 'rgba(22,50,74,.13)'; g.fillRect(0, L.wallH + 22, L.W, 6);
    for (const key of POOL_KEYS) {
      const r = L.pools[key], P = POOLS[key], open = sim.pools[key];
      /* 조절판 */
      rr(g, r.x, 8, r.w, L.wallH - 16, 9); g.fillStyle = 'rgba(22,50,74,.28)'; g.save(); g.translate(0, 4); g.fill(); g.restore(); paint(g, C.white, C.ink, 2.2);
      /* 욕조 */
      rr(g, r.x - 3, r.y - 3, r.w + 6, r.h + 12, 16); paint(g, C.cobalt, C.ink, 2.4);
      g.save(); rr(g, r.x - 3, r.y - 3, r.w + 6, r.h + 12, 16); g.clip(); g.beginPath(); for (let i = -4; i < r.w + 8; i += 9) { g.moveTo(r.x + i, r.y - 4); g.lineTo(r.x + i, r.y + r.h + 12); } for (let j = -4; j < r.h + 16; j += 9) { g.moveTo(r.x - 4, r.y + j); g.lineTo(r.x + r.w + 4, r.y + j); } g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.stroke(); g.restore();
      g.fillStyle = '#fff'; rr(g, r.x + 1, r.y + r.h + 1, r.w - 2, 3, 1); g.fill();
      if (!open) {
        rr(g, r.x + 5, r.y + 5, r.w - 10, r.h - 8, 10); paint(g, C.wood, C.ink, 2); g.save(); rr(g, r.x + 5, r.y + 5, r.w - 10, r.h - 8, 10); g.clip(); for (let j = 0; j < r.h; j += 17) line(g, [[r.x, r.y + 5 + j], [r.x + r.w, r.y + 5 + j]], 'rgba(22,50,74,.35)', 1.5); g.restore();
        g.save(); g.translate(r.x + r.w / 2, r.y + r.h / 2); g.rotate(-0.06); rr(g, -38, -17, 76, 32, 4); paint(g, C.banana, C.ink, 2); g.fillStyle = C.ink; g.font = `18px ${SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('준비 중', 0, 0); g.restore();
        g.fillStyle = 'rgba(22,50,74,.45)'; g.font = `24px ${SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(P.name, r.x + r.w / 2, L.wallH / 2 - 2);
      } else { g.fillStyle = key === 'cold' ? C.cobalt : C.red; g.font = `${L.land ? 27 : 23}px ${SIGN}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(P.name, r.x + 9, 28); rr(g, r.x + r.w - 57, 14, 50, 27, 4); paint(g, '#241512', C.ink, 1.6); }
    }
    for (let i = 0; i < sim.stage.beds; i++) {
      const b = L.beds[i]; g.fillStyle = 'rgba(22,50,74,.15)'; rr(g, b.x, b.y + 8, b.w, b.h + 6, 10); g.fill(); for (const lx of [10, b.w - 18]) { g.fillStyle = C.ink; g.fillRect(b.x + lx, b.y + b.h - 4, 8, 13); }
      rr(g, b.x, b.y, b.w, b.h, 9); paint(g, '#f19a86', C.ink, 2.2); rr(g, b.x + 4, b.y + 4, b.w - 8, b.h - 13, 7); paint(g, '#f8b6a4'); rr(g, b.x + 7, b.y + 7, 24, b.h - 19, 6); paint(g, '#fff', C.ink, 1.6);
    }
    /* 입구와 출구 발매트 */
    for (const [d, x, label] of [[L.inDoor, 0, '입구'], [L.outDoor, L.W - 34, '출구']]) { rr(g, x - 4, d.y - 30, 42, 60, 6); paint(g, label === '입구' ? C.green : C.red, C.ink, 2); g.fillStyle = '#fff'; g.font = `17px ${SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label[0], x + 17, d.y - 10); g.fillText(label[1], x + 17, d.y + 11); }
    g.fillStyle = 'rgba(22,50,74,.1)'; g.fillRect(0, L.H - 8, L.W, 8); this.dirty = false;
  }

  water(g, key, p) {
    const r = this.L.pools[key], t = this.t, off = p.off, base = key === 'cold' ? '#8ed0ea' : key === 'hot' ? '#7fd0c4' : '#93d9d0'; g.save(); rr(g, r.x + 5, r.y + 5, r.w - 10, r.h - 8, 10); g.clip(); g.fillStyle = base; g.fillRect(r.x, r.y, r.w, r.h);
    if (off) { g.globalAlpha = Math.min(0.62, 0.22 + Math.abs(off) * 0.12); g.fillStyle = off > 0 ? '#f0583c' : '#3d74c4'; g.fillRect(r.x, r.y, r.w, r.h); g.globalAlpha = 1; }
    g.fillStyle = 'rgba(22,50,74,.2)'; g.fillRect(r.x, r.y, r.w, 11); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2;
    for (let j = 0; j < 4; j++) { g.beginPath(); const yy = r.y + 24 + j * 22; for (let i = 0; i <= 5; i++) { const xx = r.x + ((j * 37 + i * 7 + t * (6 + j * 2)) % (r.w + 40)) - 20 + i * 4; i ? g.lineTo(xx, yy + Math.sin(i * 1.3 + t * 2) * 2) : g.moveTo(xx, yy); } g.stroke(); }
    g.restore();
    /* 수도꼭지 물줄기 */
    const flow = p.leak ? 1 : p.dir; if (flow && !(flow > 0 && this.boilerOff)) { const x = r.x + r.w * (p.leak ? 0.5 : flow > 0 ? 0.25 : 0.75); g.lineCap = 'round'; line(g, [[x, r.y - 6], [x + Math.sin(t * 30), r.y + 20]], flow > 0 ? '#ffd9cc' : '#d8f1ff', p.leak ? 13 : 9); oval(g, x, r.y + 21, 13 + Math.sin(t * 25) * 2, 4.5); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.stroke(); }
  }
  panel(g, key, p) {
    const r = this.L.pools[key], P = POOLS[key], bad = !!p.off, blink = bad && Math.sin(this.t * 10) > 0;
    led(g, p.temp.toFixed(1), r.x + r.w - 51, 19, 17, bad ? (blink ? '#fff04d' : C.led) : '#7dff8c');
    const x = r.x + 10, w = r.w - 20, y = 48, a = P.min + (P.max - P.min) * 0.14, b = P.max - (P.max - P.min) * 0.14, f = v => x + clamp((v - a) / (b - a), 0, 1) * w;
    rr(g, x, y, w, 10, 5); paint(g, '#dfe7e2', C.ink, 1.6); g.fillStyle = '#58c46b'; g.fillRect(f(P.lo), y + 1, f(P.hi) - f(P.lo), 8);
    const px = f(p.temp); g.beginPath(); g.moveTo(px, y + 7); g.lineTo(px - 6, y - 5); g.lineTo(px + 6, y - 5); g.closePath(); paint(g, bad ? C.red : C.ink, '#fff', 1.4);
  }
  bubble(g, x, y, w, h, col) { g.beginPath(); g.moveTo(x - 5, y + h - 2); g.lineTo(x, y + h + 7); g.lineTo(x + 5, y + h - 2); paint(g, col || '#fff', C.ink, 2); rr(g, x - w / 2, y, w, h, 9); paint(g, col || '#fff', C.ink, 2); g.beginPath(); g.moveTo(x - 4.4, y + h - 1); g.lineTo(x + 4.4, y + h - 1); g.strokeStyle = col || '#fff'; g.lineWidth = 3; g.stroke(); }
  patBar(g, x, y, w, v) { rr(g, x - w / 2, y, w, 5, 2.5); paint(g, '#dfe7e2'); if (v > 0.02) { rr(g, x - w / 2, y, Math.max(5, w * v), 5, 2.5); paint(g, v > 0.55 ? '#58c46b' : v > 0.28 ? '#f0b52b' : C.red); } }

  draw(sim, dt) {
    this.t += dt; const L = this.L, g = this.g, t = this.t; this.boilerOff = sim.boilerHits > 0; if (this.dirty || this.bgFor !== sim) { this.back(sim); this.bgFor = sim; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.bg, 0, 0); let sx = 0, sy = 0; if (this.shake > 0) { this.shake -= dt; if (!calmMotion) { sx = Math.sin(t * 70) * 5 * this.shake; sy = Math.cos(t * 60) * 4 * this.shake; } }
    const k = L.s * this.d; g.setTransform(k, 0, 0, k, sx * k, sy * k); g.lineJoin = g.lineCap = 'round';
    for (const key in sim.pools) { this.water(g, key, sim.pools[key]); this.panel(g, key, sim.pools[key]); }
    for (const p of sim.dry) { g.globalAlpha = Math.min(1, p.t / 2) * 0.9; g.strokeStyle = '#fff'; g.lineWidth = 2.4; for (let i = 0; i < 3; i++) { const a = i * 2.1 + p.x, q = 3 + 2 * Math.sin(t * 4 + i * 2), qx = p.x + Math.cos(a) * p.r * 0.5, qy = p.y + Math.sin(a) * p.r * 0.32; line(g, [[qx - q, qy], [qx + q, qy]], '#fff', 2.2); line(g, [[qx, qy - q], [qx, qy + q]], '#fff', 2.2); } g.globalAlpha = 1; }
    for (const p of sim.puddles) this.puddle(g, p);
    const list = sim.custs.slice().sort((a, b) => a.y - b.y); for (const c of list) this.cust(g, c, sim); for (const c of list) this.over(g, c, sim);
    this.steamUp(g, sim, dt); this.effects(g, dt);
  }
  puddle(g, p) {
    const pop = Math.min(1, p.age / 0.35 + 0.2), q = (0.45 + 0.55 * p.wet) * pop, r = p.r * q, t = this.t; g.save(); g.translate(p.x, p.y); g.scale(1, 0.62); g.beginPath();
    for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, rr2 = r * (1 + 0.14 * Math.sin(a * 3 + p.seed) + 0.07 * Math.sin(a * 5 + p.seed * 2)); i ? g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2) : g.moveTo(rr2, 0); } g.closePath(); paint(g, 'rgba(96,176,222,.82)', '#2c74b0', 2.4);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r * 0.62, Math.PI * 1.08, Math.PI * 1.5); g.stroke(); g.lineWidth = 1.6; g.globalAlpha = 0.6; const w = (t * 0.7 + p.seed) % 1; circ(g, 2, 2, r * 0.7 * w); g.globalAlpha = 0.6 * (1 - w); g.stroke(); g.restore();
  }
  cust(g, c, sim) {
    const o = { x: c.x, y: c.y, s: 1, look: c.look, tone: c.tone, cloth: c.cloth, face: c.face, t: this.t + c.id * 0.7, cheer: c.state === 'leave' };
    if (c.state === 'bath') { if (c.hop > 0) { const q = 1 - c.hop / 0.35; o.x = c.fx + (c.x - c.fx) * q; o.y = c.fy + (c.y - c.fy) * q - Math.sin(q * Math.PI) * 34; o.pose = 'stand'; } else { o.pose = 'bath'; o.s = 0.95; } }
    else if (c.state === 'lie') { o.pose = 'lie'; o.y = c.y + 8; o.x = c.x - 6; if (c.pat < 0.3) o.face = 'angry'; }
    else if (c.state === 'slip') o.pose = 'slip'; else if (c.state === 'wait' && !c.shift) o.pose = 'stand'; else o.pose = Math.hypot(c.tx - c.x, c.ty - c.y) > 2 ? 'walk' : 'stand';
    person(g, o);
  }
  over(g, c, sim) {
    const kid = c.look === 'kid' ? 10 : 0, t = this.t;
    if (c.state === 'bath' && c.hop <= 0) {
      const st = c.steps[c.idx], x = c.x + 19, y = c.y - 46 + kid; circ(g, x, y, 8); paint(g, '#fff', C.ink, 1.8); g.beginPath(); g.moveTo(x, y); g.arc(x, y, 6, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(c.prog / st.need, 0, 1)); g.closePath(); g.fillStyle = c.face === 'happy' ? '#58c46b' : C.red; g.fill();
      if (c.pat < 0.6) this.patBar(g, c.x, c.y - 66 + kid, 30, c.pat);
    } else if (c.state === 'wait') {
      const n = c.want.length, w = Math.max(38, n * 25 + 10), h = 38, x = clamp(c.x, w / 2 + 3, this.L.W - w / 2 - 3), y = c.y - 113 + kid, mad = c.pat < 0.35; this.bubble(g, x, y, w, h, mad && Math.sin(t * 9) > 0 ? '#ffd9d2' : '#fff'); c.want.forEach((k, i) => icon(g, k, x - (n - 1) * 12.5 + i * 25, y + 15, 26)); this.patBar(g, x, y + 30, w - 10, c.pat);
    } else if (c.state === 'lie' && !(sim.scrub && sim.scrub.c === c)) {
      const b = Math.abs(Math.sin(t * 4)) * 4, x = c.x + 20, y = c.y - 60 - b; this.bubble(g, x, y, 62, 32, C.banana); icon(g, 'mitt', x - 17, y + 13, 23); g.fillStyle = C.ink; g.font = `16px ${SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('밀기', x + 11, y + 13); this.patBar(g, x, y + 25, 50, c.pat);
    } else if ((c.state === 'walk') && c.steps[c.idx].t !== 'shop' && c.pat < 0.7 && c.slot < 0 && c.bed < 0) this.patBar(g, c.x, c.y - 70 + kid, 30, c.pat);
  }
  steamUp(g, sim, dt) {
    for (const key of ['hot', 'warm']) { const p = sim.pools[key]; if (!p || this.boilerOff) continue; const r = this.L.pools[key]; if (Math.random() < dt * (key === 'hot' ? 5 : 2.4) * (p.off > 0 ? 2.4 : 1) * (calmMotion ? 0.3 : 1)) this.steam.push({ x: r.x + 14 + Math.random() * (r.w - 28), y: r.y + 20 + Math.random() * r.h * 0.5, r: 7 + Math.random() * 9, t: 0, w: Math.random() * 9 }); }
    for (let i = this.steam.length - 1; i >= 0; i--) { const s = this.steam[i]; s.t += dt; if (s.t > 2.4) { this.steam.splice(i, 1); continue; } const q = s.t / 2.4; g.globalAlpha = Math.sin(q * Math.PI) * 0.34; g.fillStyle = '#fff'; circ(g, s.x + Math.sin(s.w + s.t * 2) * 6, s.y - q * 44, s.r * (0.7 + q)); g.fill(); } g.globalAlpha = 1;
  }
  effects(g, dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]; f.t += dt; const q = f.t / f.life; if (q >= 1) { this.fx.splice(i, 1); continue; }
      if (f.k === 'dot') { f.vy += 260 * dt; f.x += f.vx * dt; f.y += f.vy * dt; g.globalAlpha = 1 - q; circ(g, f.x, f.y, f.r); g.fillStyle = f.col; g.fill(); }
      else if (f.k === 'txt') { const e = 1 - Math.pow(1 - q, 3), pop = q < 0.12 ? 0.7 + q / 0.12 * 0.3 : 1; g.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1; g.save(); g.translate(f.x, f.y - e * 30); g.scale(pop, pop); g.font = `${f.size}px ${SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText(f.str, 0, 0); g.fillStyle = f.col; g.fillText(f.str, 0, 0); g.restore(); }
      else if (f.k === 'ic') { const e = q * q * (3 - 2 * q); g.globalAlpha = 1; icon(g, f.i, f.x + (f.x2 - f.x) * e, f.y + (f.y2 - f.y) * e - Math.sin(q * Math.PI) * 30, 28); }
      else if (f.k === 'ring') { g.globalAlpha = 1 - q; oval(g, f.x, f.y, f.r * q, f.r * q * 0.5); g.strokeStyle = f.col; g.lineWidth = 3; g.stroke(); }
      g.globalAlpha = 1;
    }
  }
}

/* 등 밀기 무대 */
class ScrubView {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.bits = []; this.hit = [0, 0]; this.word = null; this.t = 0; }
  resize(w, h) { this.d = Math.min(2, window.devicePixelRatio || 1); this.w = Math.max(1, w); this.h = Math.max(1, h); this.cv.width = Math.round(this.w * this.d); this.cv.height = Math.round(this.h * this.d); }
  start() { this.bits = []; this.word = null; this.hit = [0, 0]; }
  lane(i) { const c = this.w / 2, d = Math.min(this.w * 0.21, 120); return c + (i ? d : -d); }
  on(r, side) {
    this.hit[side] = 1; const x = this.lane(side), y = this.h * 0.74; this.word = { r, side, t: 0, s: r === 'perfect' ? (side ? '싹!' : '쓱!') : r === 'good' ? '좋아' : r === 'air' ? '헛손질' : '아야' };
    if (r === 'perfect' || r === 'good') for (let i = 0; i < (r === 'perfect' ? 9 : 5); i++) this.bits.push({ x: x + (Math.random() - 0.5) * 50, y, vx: (Math.random() - 0.5) * 240, vy: -90 - Math.random() * 170, a: Math.random() * 6, w: 6 + Math.random() * 9, t: 0 });
  }
  draw(sim, dt) {
    const s = sim.scrub; if (!s) return; this.t += dt; const g = this.g, w = this.w, h = this.h, d = this.d, cx = w / 2; g.setTransform(d, 0, 0, d, 0, 0); g.lineJoin = g.lineCap = 'round';
    tiles(g, 0, 0, w, h, 26, '#bfe3dd', '#a3d0c9', 1.2);
    const bw = Math.min(w * 0.46, 262), skin = TONES[s.c.tone], cheer = s.last && s.last.r === 'miss' && s.t - s.last.t < 0.35;
    /* 침대와 넓은 등 */
    rr(g, cx - bw - 26, -20, bw * 2 + 52, h + 60, 22); paint(g, '#f19a86', C.ink, 3); rr(g, cx - bw - 12, -20, bw * 2 + 24, h + 60, 14); paint(g, '#f8b6a4');
    const wob = this.hit[0] * -5 + this.hit[1] * 5; g.save(); g.translate(wob, 0);
    g.beginPath(); g.moveTo(cx - bw * 0.36, h * 0.08); g.bezierCurveTo(cx - bw * 1.02, h * 0.1, cx - bw * 1.02, h * 0.32, cx - bw * 0.92, h * 0.6); g.lineTo(cx - bw * 0.86, h + 20); g.lineTo(cx + bw * 0.86, h + 20); g.lineTo(cx + bw * 0.92, h * 0.6); g.bezierCurveTo(cx + bw * 1.02, h * 0.32, cx + bw * 1.02, h * 0.1, cx + bw * 0.36, h * 0.08); g.closePath(); paint(g, skin, C.ink, 3);
    const clean = s.score / s.notes.length; g.globalAlpha = 0.34 * (1 - clean); g.fillStyle = '#8d6a4c'; [[-0.45, 0.4], [0.4, 0.36], [-0.2, 0.62], [0.52, 0.66], [0.05, 0.84], [-0.56, 0.8]].forEach(p => { oval(g, cx + p[0] * bw, h * p[1], bw * 0.17, h * 0.05, p[0]); g.fill(); }); g.globalAlpha = 1;
    line(g, [[cx, h * 0.28], [cx + 2, h * 0.52], [cx, h * 0.9]], 'rgba(22,50,74,.22)', 3); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(cx + q * bw * 0.28, h * 0.3); g.quadraticCurveTo(cx + q * bw * 0.52, h * 0.38, cx + q * bw * 0.42, h * 0.52); g.strokeStyle = 'rgba(22,50,74,.18)'; g.lineWidth = 3; g.stroke(); }
    g.save(); const hs = clamp(h / 300, 0.8, 1.5); g.translate(cx, h * 0.08 + 48 * hs); g.scale(hs, hs); oval(g, 0, -46, 24, 22); paint(g, skin, C.ink, 2.4); g.save(); g.translate(0, 34); g.scale(1.75, 1.75); sheepTowel(g, '#fdfdf8'); g.restore(); if (cheer) { g.fillStyle = '#7cc9ea'; oval(g, 32, -62, 3, 5); g.fill(); oval(g, -32, -60, 3, 5); g.fill(); } g.restore(); g.restore();
    /* 박자 길 */
    const hy = h * 0.74, look = 1.35, R = clamp(h * 0.1, 22, 38);
    for (const i of [0, 1]) {
      const x = this.lane(i); this.hit[i] = Math.max(0, this.hit[i] - dt * 5); rr(g, x - R - 5, -10, (R + 5) * 2, hy + R + 15, R); g.fillStyle = 'rgba(255,255,255,.34)'; g.fill();
      circ(g, x, hy, R + this.hit[i] * 5); paint(g, this.hit[i] > 0 ? '#fff6cf' : 'rgba(255,255,255,.9)', i ? C.cobalt : C.red, 5); g.fillStyle = i ? C.cobalt : C.red; g.font = `${R * 0.8}px ${SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i ? '싹' : '쓱', x, hy + 1);
    }
    for (const n of s.notes) { if (n.res && n.res !== 'miss') continue; const q = 1 - (n.t - s.t) / look; if (q < 0 || q > 1.25) continue; const y = -R + (hy + R) * q; g.globalAlpha = n.res === 'miss' ? 0.35 : 1; icon(g, 'mitt', this.lane(n.side), y, R * 1.9); g.globalAlpha = 1; }
    for (let i = this.bits.length - 1; i >= 0; i--) { const b = this.bits[i]; b.t += dt; if (b.t > 0.9) { this.bits.splice(i, 1); continue; } b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.save(); g.translate(b.x, b.y); g.rotate(b.a + b.t * 5); g.beginPath(); g.moveTo(-b.w, 0); g.quadraticCurveTo(0, -5, b.w, 1); g.strokeStyle = '#8d7a68'; g.lineWidth = 4; g.stroke(); g.restore(); }
    if (this.word) { const o = this.word; o.t += dt; if (o.t < 0.55) { const good = o.r === 'perfect' || o.r === 'good'; g.globalAlpha = 1 - Math.max(0, o.t - 0.3) / 0.25; g.font = `${clamp(h * 0.13, 28, 46)}px ${SIGN}`; g.textAlign = 'center'; g.strokeStyle = '#fff'; g.lineWidth = 7; const y = h * 0.46 - o.t * 26; g.strokeText(o.s, cx, y); g.fillStyle = good ? (o.side ? C.cobalt : C.red) : C.ink; g.fillText(o.s, cx, y); g.globalAlpha = 1; } }
  }
}
