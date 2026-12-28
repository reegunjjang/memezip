'use strict';
/* 세차 공정. 4단위 격자가 유일한 상태이고 화면은 그 격자로 그린다 */
const Wash = (() => {
  const { W, H, S } = Cars, U = 4, CW = W / U, CH = H / U, N = CW * CH, R = 1.6, RW = W * R, RH = H * R, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const BUCKET = { x: 74, y: 462, r: 46 }, CURE = 2.4, NEXT = .85, AUTO = .985;
  function noiseMap(rnd, sizes) {
    const out = new Float32Array(N); let sum = 0;
    for (const [sz, a] of sizes) { const gw = Math.ceil(CW / sz) + 2, gh = Math.ceil(CH / sz) + 2, v = Array.from({ length: gw * gh }, rnd); sum += a;
      for (let y = 0, i = 0; y < CH; y++) for (let x = 0; x < CW; x++, i++) { const fx = x / sz, fy = y / sz, ix = fx | 0, iy = fy | 0; let u = fx - ix, w = fy - iy; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const k = iy * gw + ix; out[i] += a * ((v[k] * (1 - u) + v[k + 1] * u) * (1 - w) + (v[k + gw] * (1 - u) + v[k + gw + 1] * u) * w); } }
    for (let i = 0; i < N; i++) out[i] = clamp((out[i] / sum - .5) * 1.7 + .5); return out;
  }
  class Layer {
    constructor(tex, noise, rim) { this.rim = rim; this.v = new Float32Array(N); this.tex = tex; this.noise = noise; this.out = cnv(RW, RH); this.m = cnv(CW, CH); this.mg = this.m.getContext('2d'); this.img = this.mg.createImageData(CW, CH); this.g = this.out.getContext('2d'); this.all(); this.max = 1; }
    floor(i) { return (this.noise[i] * .45 + .03) / 1.25; }
    all() { this.dirty = true; this.x0 = this.y0 = 0; this.x1 = CW - 1; this.y1 = CH - 1; }
    touch(i) { const x = i % CW, y = i / CW | 0; if (!this.dirty) { this.dirty = true; this.x0 = this.x1 = x; this.y0 = this.y1 = y; return; } if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y; }
    /* 바뀐 네모만 다시 그린다 */
    render() {
      if (!this.dirty) return; this.dirty = false; const d = this.img.data, v = this.v, n = this.noise; let any = false;
      for (let i = 0, j = 3; i < N; i++, j += 4) { const a = v[i] > 0 ? clamp((v[i] * 1.25 - n[i] * .45) * 3) * this.max : 0; if (a) any = true; d[j] = a * 255; } if (this.rim) for (const [i, k] of this.rim) d[i * 4 + 3] = d[k * 4 + 3];
      this.any = any; this.mg.putImageData(this.img, 0, 0); const g = this.g, q = U * R, x = Math.floor(Math.max(0, this.x0 - 3) * q), y = Math.floor(Math.max(0, this.y0 - 3) * q), w = Math.ceil(Math.min(RW, (this.x1 + 4) * q)) - x, h = Math.ceil(Math.min(RH, (this.y1 + 4) * q)) - y;
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = 'copy'; g.drawImage(this.tex, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(this.m, 0, 0, RW, RH); g.restore();
    }
  }
  /* wheels 를 주면 바퀴 집 틈을 비운다 */
  const tex = (f, s) => { const c = cnv(RW, RH), g = c.getContext('2d'); g.scale(R, R); g.save(); f(g); g.restore(); if (s) { g.globalCompositeOperation = 'destination-out'; g.lineWidth = 11; for (const x of s.wheels) { g.beginPath(); g.arc(x, 404 - s.r, s.r + 5.5, 0, TAU); g.stroke(); } } return c; };

  return class {
    static CURE = CURE; static NEXT = NEXT; static BUCKET = BUCKET; static clamp = clamp; static rng = rng; static R = R;
    constructor(job, env) {
      this.job = job; this.env = env; this.s = S[job.car]; this.step = 0; this.phase = 'play'; this.t = 0; this.scratch = 0; this.comp = [0, 0, 0, 0]; this.smears = 0; this.hardN = 0; this.parts = []; this.toasts = []; this.last = null; this.over = null; this.now = 0; this.combo = 0; this.lev = { water: 0, rub: 0, squee: 0, buff: 0 };
      const rnd = this.rnd = rng((job.id || job.n + 40) * 7919), noise = this.noise = noiseMap(rnd, [[9, .5], [3.4, .3], [1, .35]]); this.big = noiseMap(rnd, [[26, 1], [11, .6], [4, .25]]);
      this.maps(); const rim = this.edge = this.rim; this.gloss = tex(g => Cars.draw(g, job.car, job.color, true)); this.dullTex = tex(g => Cars.draw(g, job.car, job.color, false));
      this.scr = cnv(RW, RH); this.scr.getContext('2d').scale(R, R);
      this.dull = new Layer(this.dullTex, noise.map(v => v * .5)); this.dull.v.fill(1);
      this.grime = new Layer(null, noise, rim); this.grime.tex = tex(g => this.grimeArt(g), this.s); this.mud = new Layer(tex(g => this.mudArt(g), this.s), noise, rim); this.fillMud();
      this.lather = new Layer(tex(g => this.latherArt(g), this.s), noise, rim); this.lather.max = .93; this.water = new Layer(tex(g => this.waterArt(g), this.s), noise, rim);
      this.waxS = new Uint8Array(N); this.waxAge = new Float32Array(N); this.waxCv = cnv(RW, RH); this.waxM = cnv(CW, CH); this.waxG = this.waxM.getContext('2d'); this.waxI = this.waxG.createImageData(CW, CH); this.waxTex = tex(g => this.swirlArt(g), this.s);
      this.count(this.mud);
    }
    maps() {
      const c = cnv(4, 4).getContext('2d'), s = this.s, k = this.kind = new Uint8Array(N), p = this.ang = new Float32Array(N); this.paintN = 0;
      for (let y = 0, i = 0; y < CH; y++) for (let x = 0; x < CW; x++, i++) {
        const X = x * U + 2, Y = y * U + 2; let wh = 0; for (const w of s.wheels) { const d = Math.hypot(X - w, Y - (404 - s.r)); if (d < s.r) wh = 1; else if (d < s.r + 11 && !wh) wh = 2; }
        if (wh === 1) { k[i] = 3; continue; } if (wh === 2) continue; if (!c.isPointInPath(s.body, X, Y)) continue;
        if (s.panes.some(q => c.isPointInPath(q, X, Y))) { k[i] = 2; p[i] = s.ang.glass; continue; }
        k[i] = 1; this.paintN++; p[i] = Y < s.belt + 4 ? s.ang.roof : Y > s.sill ? s.ang.sill : s.ang.seg[X < s.seams[0] ? 0 : X < s.seams[1] ? 1 : X < s.seams[2] ? 2 : 3];
      }
    }
    /* 윤곽 바깥 두 칸은 가장 가까운 안쪽 칸을 따라가게 해서 가장자리 톱니를 없앤다 */
    get rim() { const o = []; for (let i = 0; i < N; i++) { if (this.kind[i]) continue; const x = i % CW, y = i / CW | 0; let b = -1, bd = 9; for (let q = -2; q <= 2; q++) for (let w = -2; w <= 2; w++) { const X = x + w, Y = y + q; if (X < 0 || Y < 0 || X >= CW || Y >= CH) continue; const k = Y * CW + X; if (this.kind[k] && q * q + w * w < bd) { bd = q * q + w * w; b = k; } } if (b >= 0) o.push([i, b]); } return o; }
    clipCar(g, wheels) { const p = new Path2D(); p.addPath(this.s.body); if (wheels) for (const x of this.s.wheels) { p.moveTo(x + this.s.r, 404 - this.s.r); p.arc(x, 404 - this.s.r, this.s.r, 0, TAU); } g.clip(p); }
    /* ---- 오염 ---- */
    fillMud() {
      const j = this.job, v = this.mud.v, top = this.s.top;
      for (let y = 0, i = 0; y < CH; y++) for (let x = 0; x < CW; x++, i++) {
        if (!this.kind[i]) continue; const h = clamp((y * U - top) / (360 - top)), arch = this.s.wheels.reduce((m, w) => Math.max(m, 1 - Math.hypot(x * U - w, y * U - 348) / 150), 0), a = this.big[i];
        let m = (a * 1.15 + h * .75 + arch * .5 - 1.28 + j.mud * .62) * 2.6; if (this.kind[i] === 3) m = Math.max(m, j.mud * .9); if (j.pollen && h < .62) m = Math.max(m, .75 - h * .3 + (a - .5) * .5);
        v[i] = m < .3 ? 0 : clamp(m, 0, .85 + j.mud * .75);
      }
    }
    mudArt(g) {
      const r = this.rnd; this.clipCar(g, 1); g.fillStyle = '#80603c'; g.fillRect(0, 0, W, H); const dab = (n, cs, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cs[r() * cs.length | 0]; g.beginPath(); g.ellipse(r() * W, 40 + r() * 370, a + r() * b, a * .7 + r() * b * .7, r() * 3, 0, TAU); g.fill(); } };
      dab(170, ['#8d6b45', '#75563a', '#6a4d30'], 9, 26); dab(560, ['#59402a', '#9b7850', '#6a4d30', '#a5835b'], 1.4, 4);
      if (this.job.pollen) { const q = g.createLinearGradient(0, 200, 0, 300); q.addColorStop(0, '#e6c742'); q.addColorStop(1, 'rgba(230,199,66,0)'); g.fillStyle = q; g.fillRect(0, 0, W, 300); for (let i = 0; i < 900; i++) { g.fillStyle = r() < .5 ? '#f3dc6f' : '#cda92c'; g.fillRect(r() * W, 40 + r() * 190, 2 + r() * 3, 2 + r() * 2); } }
    }
    grimeArt(g) {
      const r = this.rnd, v = this.grime.v, d = this.job.dirt, cells = []; for (let i = 0; i < N; i++) if (this.kind[i] === 1 || this.kind[i] === 2) { cells.push(i); v[i] = .62 + this.big[i] * .3; } this.brushN = cells.length;
      this.clipCar(g); g.fillStyle = 'rgba(118,109,86,.5)'; g.fillRect(0, 0, W, H); g.lineCap = 'round';
      for (let i = 0; i < 230; i++) { const x = r() * W, y = 50 + r() * 290; g.strokeStyle = r() < .5 ? 'rgba(92,82,60,.34)' : 'rgba(176,167,142,.3)'; g.lineWidth = 2 + r() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 8, y + 14 + r() * 40); g.stroke(); }
      const at = (n, rad, val, art) => { for (let q = 0; q < n; q++) { let c; for (let t = 0; t < 20; t++) { c = cells[r() * cells.length | 0]; if ((c / CW | 0) * U < 310) break; } const x = c % CW * U + 2, y = (c / CW | 0) * U + 2, z = rad * (.75 + r() * .6); this.disc(x, y, z + 2, i => { if (this.kind[i] === 1 || this.kind[i] === 2) v[i] = Math.max(v[i], val); }); g.save(); g.translate(x, y); g.scale(z / 10, z / 10); art(g); g.restore(); } };
      at(d.spot || 0, 15, 1.35, g => { g.strokeStyle = 'rgba(250,250,240,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 8.6, 0, TAU); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(-1, 1, 5.4, 0, TAU); g.stroke(); });
      at(d.bug || 0, 9, 1.5, g => { g.fillStyle = '#3b3a22'; g.beginPath(); g.ellipse(0, 0, 5, 3.4, .5, 0, TAU); g.fill(); g.strokeStyle = '#6d6a35'; g.lineWidth = 1.6; g.beginPath(); for (let a = 0; a < 6; a++) { g.moveTo(0, 0); g.lineTo(Math.cos(a * 1.05) * 9, Math.sin(a * 1.05) * 8); } g.stroke(); });
      at(d.bird || 0, 19, 1.9, g => { g.fillStyle = '#f5f4ea'; g.beginPath(); g.moveTo(-8, -4); g.quadraticCurveTo(-4, -11, 2, -8); g.quadraticCurveTo(10, -9, 8, 0); g.quadraticCurveTo(7, 3, 5, 3); g.lineTo(4, 11); g.lineTo(1.6, 4); g.lineTo(-2, 9); g.lineTo(-3, 4); g.quadraticCurveTo(-10, 4, -8, -4); g.fill(); g.fillStyle = '#6f6d5c'; g.beginPath(); g.ellipse(0, -3, 3.4, 2, .4, 0, TAU); g.fill(); });
      at(d.sap || 0, 17, 2.5, g => { g.fillStyle = '#9a5712'; g.beginPath(); g.moveTo(-8, -2); g.quadraticCurveTo(-7, -9, 1, -8); g.quadraticCurveTo(10, -7, 8, 1); g.quadraticCurveTo(6, 6, 2, 5); g.lineTo(.5, 11); g.lineTo(-2.5, 5); g.quadraticCurveTo(-8, 5, -8, -2); g.fill(); g.fillStyle = '#d98b26'; g.beginPath(); g.ellipse(-.4, -2, 5.4, 3.6, .1, 0, TAU); g.fill(); g.fillStyle = '#ffe3a0'; g.beginPath(); g.ellipse(-2.6, -4, 2, 1.1, -.5, 0, TAU); g.fill(); });
    }
    latherArt(g) {
      const r = this.rnd; this.clipCar(g); g.fillStyle = '#eaf6fa'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 1500; i++) { const x = r() * W, y = 40 + r() * 320, z = 2.5 + r() * r() * 15; g.fillStyle = r() < .6 ? '#ffffff' : '#d3ebf4'; g.beginPath(); g.arc(x, y, z, 0, TAU); g.fill(); g.strokeStyle = 'rgba(96,160,186,.42)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - z * .3, y - z * .35, z * .24, 0, TAU); g.fill(); }
    }
    waterArt(g) {
      const r = this.rnd; this.clipCar(g); g.fillStyle = 'rgba(150,206,228,.4)'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 1700; i++) { const x = r() * W, y = 40 + r() * 320, z = 1.8 + r() * r() * 8; g.fillStyle = 'rgba(12,52,74,.32)'; g.beginPath(); g.ellipse(x + 1, y + 1.6, z, z * 1.12, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(206,238,250,.86)'; g.beginPath(); g.ellipse(x, y, z * .9, z, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - z * .3, y - z * .4, z * .3, 0, TAU); g.fill(); }
    }
    swirlArt(g) { const r = this.rnd; this.clipCar(g); g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3; for (let i = 0; i < 520; i++) { const a = r() * TAU; g.beginPath(); g.arc(r() * W, 40 + r() * 320, 8 + r() * 14, a, a + 3 + r() * 2); g.stroke(); } }
    disc(x, y, r, f) { const x0 = Math.max(0, (x - r) / U | 0), x1 = Math.min(CW - 1, (x + r) / U | 0), y0 = Math.max(0, (y - r) / U | 0), y1 = Math.min(CH - 1, (y + r) / U | 0); for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) { const d = Math.hypot(a * U + 2 - x, b * U + 2 - y); if (d <= r) f(b * CW + a, d / r); } }
    count(L) { let n = 0; for (let i = 0; i < N; i++) { if (L.v[i] > 0 && L.v[i] <= L.floor(i)) L.v[i] = 0; if (L.v[i] > 0) n++; } L.n0 = L.n = n; }
    cut(L, i, amt) { const v = L.v[i]; if (v <= 0) return 0; let n = v - amt; if (n <= L.floor(i)) { n = 0; L.n--; } L.v[i] = n; L.touch(i); return v - n; }
    add(L, i, val) { if (L.v[i] >= val || val <= L.floor(i)) return; if (!(L.v[i] > 0)) L.n++; L.v[i] = val; L.touch(i); }
    idx(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? -1 : (y / U | 0) * CW + (x / U | 0); }
    rad() { return [38, 38, 43, 40][this.step] * this.env.k * (1 + this.env.gear[this.step] * GEAR_UP); }
    /* ---- 진행 ---- */
    get progress() { if (this.step === 3) return .35 * this.applied + .65 * this.comp[3]; return this.comp[this.step]; }
    get applied() { return this.waxed / this.paintN || 0; }
    get canNext() { return this.phase === 'play' && this.comp[this.step] >= NEXT; }
    quality() { const miss = this.comp.reduce((s, c) => s + (1 - c), 0) * 60; return Math.round(clamp(100 - this.scratch * .6 - miss - Math.min(12, this.smears * 1.2) - this.hardN / this.paintN * 9, 0, 100)); }
    say(text, bad, key = text) { if (this.toasts.some(t => t.key === key && t.t < 1.6)) return; this.toasts.push({ text, bad, key, t: 0 }); if (this.toasts.length > 2) this.toasts.shift(); }
    hurt(n, x, y, why, a = 0) {
      this.scratch = Math.min(100, this.scratch + n * (this.job.strict || 1)); this.combo = 0; this.say(why, true); this.env.hit('scratch'); const g = this.scr.getContext('2d'); g.save(); this.clipCar(g); g.lineCap = 'round';
      this.scrN = (this.scrN | 0) + 1; for (let i = 0; i < 5; i++) { const ox = (Math.random() - .5) * 26, oy = (Math.random() - .5) * 26, l = 12 + Math.random() * 20, b = a + (Math.random() - .5) * .3; for (const [c, w, o] of [['rgba(10,24,32,.5)', 2.2, 1.2], ['rgba(255,255,255,.88)', 1.5, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x + ox - Math.cos(b) * l, y + oy - Math.sin(b) * l + o); g.lineTo(x + ox + Math.cos(b) * l, y + oy + Math.sin(b) * l + o); g.stroke(); } } g.restore();
      if (this.scratch >= 100) this.over = 'scratch'; else this.env.mood('bad');
    }
    next() { if (!this.canNext) return false; this.finish(); return true; }
    finish() { this.phase = 'out'; this.t = 0; this.last = null; this.env.hit(this.step === 3 ? 'gleam' : 'stage'); this.env.mood('happy'); }
    begin(i) {
      this.step = i; this.phase = 'play'; this.t = 0; this.last = null; this.axis = null; this.cross = 0; this.dir = null; this.mitt = 0; this.dwell = 0;
      if (i === 2) { this.smearT = 0; } if (i === 3) { this.waxed = 0; this.doneN = 0; this.early = 0; this.warned = 0; } this.env.stage(i);
    }
    tick(dt, inp) {
      this.now += dt; this.t += dt; for (const k in this.lev) this.lev[k] = 0; for (const t of this.toasts) t.t += dt; this.toasts = this.toasts.filter(t => t.t < 1.5); this.moveParts(dt); this.inp = inp;
      if (this.phase === 'out') return this.outro(dt); if (this.phase !== 'play' || this.over) return;
      const p = { x: inp.x, y: inp.y }, l = this.last || p, dx = p.x - l.x, dy = p.y - l.y, dist = Math.hypot(dx, dy); if (dt > 0) this.speed = (this.speed || 0) * .7 + dist / dt * .3;
      if (inp.down) { [this.rinse, this.brush, this.dry, this.wax][this.step].call(this, l, p, dx, dy, dist, dt); this.last = p; } else { this.last = null; this.dir = null; this.axis = null; this.cross = 0; this.dwell = 0; this.anchor = null; }
      if (this.step === 3) this.cure(dt);
      const L = [this.mud, this.grime, this.water][this.step]; this.comp[this.step] = L ? clamp(1 - L.n / L.n0) : clamp(this.doneN / this.paintN);
      if (this.comp[this.step] >= AUTO) { this.finish(); }
    }
    rinse(l, p, dx, dy, dist, dt) {
      const n = Math.max(1, Math.ceil(dist / 12)), r = this.rad(); let got = 0; this.lev.water = 1;
      for (let s = 1; s <= n; s++) { const x = l.x + dx * s / n, y = l.y + dy * s / n; this.disc(x, y, r, (i, d) => { got += this.cut(this.mud, i, dt / n * 9.5 * (d < .5 ? 1 : 2 - 2 * d)); }); }
      this.drip = (this.drip || 0) + got; while (this.drip > 46) { this.drip -= 46; const x = p.x + (Math.random() - .5) * r * 1.5, y = p.y + r * (.7 + Math.random()), len = 5 + Math.random() * 6; for (let k = 0; k < len; k++) for (let q = 0; q < 3; q++) { const i = this.idx(x + q * U, y + k * U); if (i >= 0 && this.kind[i]) this.add(this.mud, i, .52); } }
      const c = this.idx(p.x, p.y), k = c < 0 ? 0 : this.kind[c]; let under = 0, cn = 0; this.disc(p.x, p.y, 15, i => { under += this.mud.v[i]; cn++; });
      if (!this.anchor || Math.hypot(p.x - this.anchor.x, p.y - this.anchor.y) > 30) { this.anchor = p; this.dwell = 0; } else if ((k === 1 || k === 2) && under / (cn || 1) < .12) this.dwell += dt;
      if (this.dwell > 1.05) { this.dwell = .3; this.hurt(6, p.x, p.y, '한곳에 오래 쏘면 도장이 상해요!', .6); }
      const muddy = got > dt * 40; for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, v = 90 + Math.random() * 260; this.part(p.x, p.y, Math.cos(a) * v, Math.sin(a) * v - 70, muddy && i ? '#7b5b38' : '#cfeefa', 2 + Math.random() * 4.5, .45, 700); }
    }
    brush(l, p, dx, dy, dist, dt) {
      if (this.job.dip && Math.hypot(p.x - BUCKET.x, p.y - BUCKET.y) < BUCKET.r + 12) { if (this.mitt > .02) this.dip(); this.last = p; return; }
      if (dist < .5) return; const n = Math.max(1, Math.ceil(dist / 8)), sl = dist / n, r = this.rad(), th = Math.atan2(dy, dx), k = 1 - Math.exp(-dist / 30), ax = this.axis || (this.axis = [Math.cos(2 * th), Math.sin(2 * th)]); ax[0] += (Math.cos(2 * th) - ax[0]) * k; ax[1] += (Math.sin(2 * th) - ax[1]) * k; const al = Math.atan2(ax[1], ax[0]) / 2; let got = 0;
      for (let s = 1; s <= n; s++) {
        const x = l.x + dx * s / n, y = l.y + dy * s / n, c = this.idx(x, y), kd = c < 0 ? 0 : this.kind[c], on = kd === 1 || kd === 2, m = on ? Math.cos(2 * (al - this.ang[c] * Math.PI / 180)) : 1, eff = (m > .34 ? 1 : m > -.1 ? .45 : .12) * (this.mitt >= 1 ? .22 : 1); let here = 0;
        this.disc(x, y, r, (i, d) => { if (this.kind[i] !== 1 && this.kind[i] !== 2) return; const q = this.cut(this.grime, i, sl * .0165 * eff * (d < .55 ? 1 : (1 - d) * 2.2)); here += q; if (q) { this.lather.v[i] = Math.min(1, this.lather.v[i] + q * 1.4 + .04); this.lather.touch(i); } }); got += here;
        if (on && m < -.1) { this.cross += this.grime.v[c] > 0 ? sl : sl * .4; if (this.cross > 130) { this.cross = 40; this.hurt(4, x, y, '결 반대예요! 화살표를 따라가세요', al); } } else if (on && m > .34) this.cross = Math.max(0, this.cross - sl * 1.5);
        if (this.mitt >= 1 && on) { this.gritty = (this.gritty || 0) + sl; if (this.gritty > 210) { this.gritty = 0; this.hurt(4, x, y, '미트에 모래가 가득! 양동이에 헹구세요', al); } }
      }
      if (this.job.dip) { const b = this.mitt; this.mitt = Math.min(1, this.mitt + got / 2700); if (b < 1 && this.mitt >= 1) { this.say('미트가 더러워요. 양동이에 헹구세요', true); this.env.hit('warn'); } }
      this.good = this.cross < 20 && got > 0; this.lev.rub = clamp(dist / dt / 700, .15, 1); this.lev.pitch = this.cross > 30 ? .6 : 1; if (Math.random() < dist / 34) this.part(p.x + (Math.random() - .5) * r, p.y + (Math.random() - .5) * r, (Math.random() - .5) * 70, -30 - Math.random() * 60, 'bubble', 3 + Math.random() * 8, .9, -20);
      this.squeak = (this.squeak || 0) + dist; if (this.squeak > 130) { this.squeak = 0; this.env.hit('squeak'); }
    }
    dip() { this.mitt = 0; this.gritty = 0; this.env.hit('dip'); this.say('미트를 헹궜어요'); for (let i = 0; i < 16; i++) this.part(BUCKET.x + (Math.random() - .5) * 50, BUCKET.y - 30, (Math.random() - .5) * 220, -120 - Math.random() * 190, i % 3 ? '#cfeefa' : '#8a6a45', 3 + Math.random() * 4, .7, 800); }
    dry(l, p, dx, dy, dist) {
      if (dist < .4) { this.lev.squee = 0; return; } const m = [dx / dist, dy / dist]; if (!this.dir) { this.pre = (this.pre || 0) + dist; if (this.pre < 7) { return; } this.pre = 0; this.dir = m; this.back = 0; }
      const dot = m[0] * this.dir[0] + m[1] * this.dir[1], L = this.rad(), fast = this.speed > this.env.fast;
      if (dot < -.25) { this.back += dist; if (this.back > 16) { this.smears++; this.say('되돌아가면 물자국! 한 방향으로 쭉', true); this.env.hit('smear'); this.line(p.x, p.y, this.dir, L * .9, 9, i => this.add(this.water, i, .9)); this.dir = m; this.back = 0; } return; }
      this.back = 0; const q = clamp(dist / 55); let a = this.dir[0] + (m[0] - this.dir[0]) * q, b = this.dir[1] + (m[1] - this.dir[1]) * q; const h = Math.hypot(a, b) || 1; this.dir = [a / h, b / h];
      const n = Math.max(1, Math.ceil(dist / 7)); let got = 0; for (let s = 1; s <= n; s++) this.line(l.x + dx * s / n, l.y + dy * s / n, this.dir, L, 7, (i, ac) => { if (fast && Math.sin(ac * .42 + 1) > -.1) return; got += this.cut(this.water, i, 2); });
      if (fast && got > 30) { this.say('너무 빨라요! 물줄기가 남아요', true); this.fastD = (this.fastD || 0) + dist; if (this.fastD > 420) { this.fastD = 0; this.smears++; } }
      this.lev.squee = clamp(dist / 14, .2, 1); if (got > 4) for (let i = 0; i < 2; i++) { const ac = (Math.random() - .5) * L * 2; this.part(p.x - this.dir[1] * ac, p.y + this.dir[0] * ac, this.dir[0] * 90, this.dir[1] * 90 + 40, '#bfe6f5', 2 + Math.random() * 4, .45, 600); }
    }
    line(x, y, d, L, th, f) { const R0 = L + th, x0 = Math.max(0, (x - R0) / U | 0), x1 = Math.min(CW - 1, (x + R0) / U | 0), y0 = Math.max(0, (y - R0) / U | 0), y1 = Math.min(CH - 1, (y + R0) / U | 0); for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) { const i = b * CW + a; if (this.kind[i] !== 1 && this.kind[i] !== 2) continue; const X = a * U + 2 - x, Y = b * U + 2 - y, al = X * d[0] + Y * d[1], ac = -X * d[1] + Y * d[0]; if (Math.abs(al) <= th && Math.abs(ac) <= L) f(i, ac); } }
    wax(l, p, dx, dy, dist) {
      const n = Math.max(1, Math.ceil(dist / 8)), sl = Math.max(.4, dist / n), r = this.rad(), hardT = this.hardT(); let ap = 0, bf = 0, ea = 0;
      for (let s = 1; s <= n; s++) this.disc(l.x + dx * s / n, l.y + dy * s / n, r, (i, d) => {
        if (this.kind[i] !== 1 || this.dull.v[i] <= 0) return; const st = this.waxS[i];
        if (!st) { if (d < .94) { this.waxS[i] = 1; this.waxAge[i] = 0; this.waxed++; ap++; } }
        else if (this.waxAge[i] >= CURE) { const v = this.dull.v[i] - sl * .0145 * (this.waxAge[i] > hardT ? .42 : 1) * (d < .55 ? 1 : (1 - d) * 2.2); this.dull.touch(i); bf++; if (v <= .17) { this.dull.v[i] = 0; this.waxS[i] = 2; this.doneN++; } else this.dull.v[i] = v; }
        else if (this.waxAge[i] > .8 && d < .6) { this.waxAge[i] = Math.max(.75, this.waxAge[i] - sl * .012); ea++; }
      });
      this.early = ea > 60 && !ap && bf < ea ? this.early + dist : 0; if (this.early > 170) { this.early = 0; this.say('아직 덜 말랐어요. 뿌옇게 될 때까지!', true, 'early'); this.env.hit('smear'); }
      this.buffing = bf > ap; this.lev[this.buffing ? 'buff' : 'rub'] = dist ? clamp(dist / 14, .12, .8) : 0; this.lev.pitch = .8;
      if (bf > 20 && Math.random() < dist / 60) this.part(p.x + (Math.random() - .5) * r * 1.4, p.y + (Math.random() - .5) * r * 1.4, 0, -14, 'spark', 7 + Math.random() * 9, .5, 0);
      if (this.buffing) { this.shine = (this.shine || 0) + dist; if (this.shine > 260) { this.shine = 0; this.env.hit('ting'); } }
    }
    hardT() { return this.job.hot ? 13 : 30; }
    cure(dt) { const h = this.hardT(); let bad = 0; for (let i = 0; i < N; i++) if (this.waxS[i] === 1) { const b = this.waxAge[i]; this.waxAge[i] = b + dt; if (b < h && b + dt >= h) { this.hardN++; bad++; } } if (bad && !this.warned) { this.warned = 1; this.say('왁스가 굳기 시작했어요! 얼른 닦아요', true); this.env.hit('warn'); } }
    outro(dt) {
      const D = [.55, 1.5, .5, 1.7][this.step], k = clamp(this.t / D);
      if (this.step === 0) { for (let i = 0; i < N; i++) if (this.mud.v[i]) { this.mud.v[i] = Math.max(0, this.mud.v[i] - dt * 3); this.mud.all(); } if (k > .2) for (let i = 0; i < N; i++) if ((this.kind[i] === 1 || this.kind[i] === 2) && i % CW < k * 1.1 * CW) { if (this.lather.v[i] < .3) { this.lather.v[i] = .3; this.lather.all(); } } if (k > .2) this.lev.rub = .3; }
      if (this.step === 1) { const x = -20 + k * 820; this.sweep = x; this.lev.water = 1; for (let i = 0; i < N; i++) if ((i % CW) * U < x && (this.kind[i] === 1 || this.kind[i] === 2)) { this.lather.v[i] = 0; this.grime.v[i] = 0; this.water.v[i] = 1; } this.lather.all(); this.grime.all(); this.water.all(); for (let i = 0; i < 5; i++) this.part(x + Math.random() * 20, 60 + Math.random() * 300, 60 + Math.random() * 160, -60 + Math.random() * 120, i % 2 ? '#cfeefa' : 'bubble', 3 + Math.random() * 6, .6, 600); }
      if (this.step === 2) for (let i = 0; i < N; i++) if (this.water.v[i]) { this.water.v[i] = Math.max(0, this.water.v[i] - dt * 3); this.water.all(); }
      if (this.step === 3) { this.sweep = -120 + k * 1000; for (let i = 0; i < N; i++) if (this.dull.v[i] && (i % CW) * U < this.sweep) { this.dull.v[i] = 0; this.waxS[i] = 2; } this.dull.all(); if (Math.random() < dt * 16) this.part(80 + Math.random() * 600, this.s.top + Math.random() * 220, 0, 0, 'spark', 16 + Math.random() * 22, .7, 0); }
      if (k >= 1) { this.sweep = null; if (this.step === 3) { this.phase = 'done'; this.over = 'done'; } else { const st = this.step + 1; if (st === 1) this.count(this.grime); if (st === 2) { this.lather.v.fill(0); for (let i = 0; i < N; i++) this.water.v[i] = this.kind[i] === 1 || this.kind[i] === 2 ? 1 : 0; this.count(this.water); } this.begin(st); } }
    }
    /* ---- 그리기 ---- */
    part(x, y, vx, vy, c, r, life, gr) { if (this.parts.length > (this.env.calm ? 40 : 200)) return; this.parts.push({ x, y, vx, vy, c, r, life, t: 0, gr }); }
    moveParts(dt) { for (const p of this.parts) { p.t += dt; p.vy += p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; } this.parts = this.parts.filter(p => p.t < p.life); }
    leftovers() { const B = 10, m = new Map(), L = [this.mud, this.grime, this.water][this.step]; for (let i = 0; i < N; i++) { const on = L ? L.v[i] > 0 : this.kind[i] === 1 && this.dull.v[i] > 0; if (on) { const k = ((i / CW | 0) / B | 0) * 100 + ((i % CW) / B | 0); m.set(k, (m.get(k) || 0) + 1); } } const out = []; for (const [k] of [...m].sort((a, b) => b[1] - a[1])) { const p = [(k % 100 + .5) * B * U, ((k / 100 | 0) + .5) * B * U]; if (out.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 76)) out.push(p); if (out.length > 3) break; } return out; }
    /* 이번 공정에서 변하지 않는 층은 한 장으로 구워 둔다 */
    base() {
      const lay = this.step === 0 ? [this.dull, this.scr, this.grime] : this.step < 3 ? [this.dull, this.scr] : [this.gloss], key = this.step + ':' + (this.step < 3 ? this.scrN | 0 : 0); if (this.baseKey === key) return this.baseCv;
      const c = this.baseCv = this.baseCv || cnv(RW, RH), g = c.getContext('2d'); g.clearRect(0, 0, RW, RH); for (const l of lay) { if (l.render) { l.render(); g.drawImage(l.out, 0, 0); } else g.drawImage(l, 0, 0); } this.baseKey = key; return c;
    }
    drawCar(g) {
      const put = c => g.drawImage(c, 0, 0, W, H), lay = L => { L.render(); if (L.any) put(L.out); }; put(this.base());
      if (this.step === 0) { lay(this.mud); if (this.phase === 'out') lay(this.lather); } else if (this.step === 1) { lay(this.grime); lay(this.lather); if (this.phase === 'out') lay(this.water); } else if (this.step === 2) lay(this.water); else { lay(this.dull); if (this.scrN) put(this.scr); this.drawWax(g); }
    }
    drawWax(g) {
      const d = this.waxI.data, h = this.hardT(); let wet = 0; for (let i = 0, j = 0; i < N; i++, j += 4) { if (this.waxS[i] !== 1) { d[j + 3] = 0; continue; } wet++; const a = this.waxAge[i], c = clamp((a - CURE * .55) / (CURE * .45)), y = clamp((a - h) / 3 + (a > h ? .3 : 0)); d[j] = 150 + 104 * c; d[j + 1] = 214 + 34 * c - 40 * y; d[j + 2] = 236 + 2 * c - 120 * y; d[j + 3] = (110 + 125 * c) * clamp(this.dull.v[i] * 1.2); }
      if (!wet) return; for (const [i, k] of this.edge) for (let c = 0; c < 4; c++) d[i * 4 + c] = d[k * 4 + c]; this.waxG.putImageData(this.waxI, 0, 0); const q = this.waxCv.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(this.waxM, 0, 0, RW, RH); q.globalCompositeOperation = 'destination-in'; q.drawImage(this.waxTex, 0, 0); g.drawImage(this.waxCv, 0, 0, W, H);
    }
    arrows(g) {
      const z = Math.min(1.3, this.env.k), st = 58 * z, ph = this.env.calm ? 0 : Math.sin(this.now * 4) * 5; g.lineCap = g.lineJoin = 'round'; const list = [];
      for (let y = 26; y < 350; y += st * .72) for (let x = 40 + ((y / (st * .72) | 0) % 2) * st / 2; x < 740; x += st) { const i = this.idx(x, y); if (i < 0 || this.kind[i] !== 1 && this.kind[i] !== 2 || !(this.grime.v[i] > 0)) continue; const a = this.ang[i] * Math.PI / 180, e = 20, i1 = this.idx(x + Math.cos(a) * e, y + Math.sin(a) * e), i2 = this.idx(x - Math.cos(a) * e, y - Math.sin(a) * e); if (i1 < 0 || i2 < 0 || this.ang[i1] !== this.ang[i] || this.ang[i2] !== this.ang[i] || !this.kind[i1] || !this.kind[i2]) continue; list.push([x + Math.cos(a) * ph, y + Math.sin(a) * ph, a]); }
      const bad = this.cross > 30; for (const [c, w] of [['#0f2a38', 8.5], [bad ? '#ffcf3f' : '#ffffff', 4]]) { g.strokeStyle = c; g.lineWidth = w * z; g.beginPath(); for (const [x, y, a] of list) { const C = Math.cos(a) * z, Q = Math.sin(a) * z, pt = (u, v, f) => g[f](x + C * u - Q * v, y + Q * u + C * v); pt(-15, 0, 'moveTo'); pt(15, 0, 'lineTo'); pt(8, -6, 'moveTo'); pt(15, 0, 'lineTo'); pt(8, 6, 'lineTo'); pt(-8, -6, 'moveTo'); pt(-15, 0, 'lineTo'); pt(-8, 6, 'lineTo'); } g.stroke(); }
    }
    drawParts(g) { for (const p of this.parts) { const f = 1 - p.t / p.life; if (p.c === 'spark') { Scene.spark(g, p.x, p.y, p.r * Math.sin(f * Math.PI)); continue; } g.globalAlpha = Math.min(1, f * 1.6); g.beginPath(); g.arc(p.x, p.y, p.r * (p.c === 'bubble' ? 1 : .5 + f * .5), 0, TAU); if (p.c === 'bubble') { g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); g.strokeStyle = 'rgba(70,140,170,.6)'; g.lineWidth = 1.4; g.stroke(); } else { g.fillStyle = p.c; g.fill(); } } g.globalAlpha = 1; }
    draw(g) {
      this.drawCar(g); const i = this.inp || { x: 380, y: 200 }, play = this.phase === 'play', d = !!i.down;
      if (play && this.step === 1) { this.arrows(g); if (this.job.dip) Scene.bucket(g, BUCKET.x, BUCKET.y, this.mitt, this.now); }
      if (play && this.comp[this.step] >= NEXT) { const q = .5 + .5 * Math.sin(this.now * 7); if (!this.lo || this.now - this.loT > .3) { this.lo = this.leftovers(); this.loT = this.now; } g.lineWidth = 5; for (const [x, y] of this.lo) { g.strokeStyle = '#0f2a38'; g.lineWidth = 8; g.beginPath(); g.arc(x, y, 27 + q * 5, 0, TAU); g.stroke(); g.strokeStyle = '#ffd84a'; g.lineWidth = 4; g.stroke(); } } else this.lo = null;
      if (this.phase === 'out' && this.sweep != null) { if (this.step === 1) { const x = this.sweep, q = g.createLinearGradient(x - 70, 0, x + 26, 0); q.addColorStop(0, 'rgba(190,232,247,0)'); q.addColorStop(.8, 'rgba(206,240,251,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - 70, 20, 96, 384); } else { g.save(); this.clipCar(g); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); const x = this.sweep; g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x - 60, 440); g.lineTo(x - 120, 440); g.fill(); g.restore(); } }
      if (play && !this.env.hide) [() => Scene.gun(g, i.x, i.y, d, this.now, this.dwell, this.rad()), () => Scene.mitt(g, i.x, i.y, this.rad(), this.mitt, this.job.dip), () => Scene.squeegee(g, i.x, i.y, this.dir || this.faceDir || [1, 0], this.rad(), d && this.speed > this.env.fast), () => this.buffing ? Scene.towel(g, i.x, i.y, this.rad()) : Scene.pad(g, i.x, i.y, this.rad())][this.step](); if (this.dir) this.faceDir = this.dir;
      this.drawParts(g);
    }
  };
})();
