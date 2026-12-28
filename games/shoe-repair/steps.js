'use strict';
/* 작업 다섯 가지. 공통 규칙: view(그릴 상자), update(dt), draw(g), down/move/up(논리 좌표), key(코드), done, score, hint */
const Steps = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
  const YEL = '#f2c414', INK = '#15181f', RED = '#c4202b', OK = '#1f8a4d';
  let calm = false;
  const font = (g, px, sign) => { g.font = sign ? `${px}px "Booth Sign",sans-serif` : `700 ${px}px "Booth Text",sans-serif`; };
  const label = (g, t, x, y, px, col, al = 'center', sign) => { font(g, px, sign); g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x, y); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

  /* ---------- 떠오르는 평가 글씨와 먼지 ---------- */
  class Base {
    constructor(job, env) { this.job = job; this.env = env; this.pops = []; this.bits = []; this.time = 0; this.done = false; this.score = 0; this.shake = 0; this.c = COLORS[job.color]; }
    pop(t, x, y, col = '#fff') { this.pops.push({ t, x, y, col, a: 0 }); if (this.pops.length > 5) this.pops.shift(); }
    dust(x, y, n, col, vx = 0, vy = -80, sp = 120, sz = 3) { if (calm) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) this.bits.push({ x, y, vx: vx + (Math.random() - 0.5) * sp, vy: vy + (Math.random() - 0.5) * sp, a: 0, l: 0.4 + Math.random() * 0.4, s: sz * (0.5 + Math.random()), col }); if (this.bits.length > 160) this.bits.splice(0, this.bits.length - 160); }
    tick(dt) { this.time += dt; this.shake = Math.max(0, this.shake - dt * 4); for (const p of this.pops) p.a += dt; this.pops = this.pops.filter(p => p.a < 0.9); for (const b of this.bits) { b.a += dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } this.bits = this.bits.filter(b => b.a < b.l); }
    fx(g) {
      for (const b of this.bits) { g.globalAlpha = 1 - b.a / b.l; g.fillStyle = b.col; g.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s); }
      for (const p of this.pops) { g.globalAlpha = p.a > 0.6 ? 1 - (p.a - 0.6) / 0.3 : 1; const y = p.y - ease(p.a / 0.5) * 26; font(g, 32, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = INK; g.strokeText(p.t, p.x, y); g.fillStyle = p.col; g.fillText(p.t, p.x, y); }
      g.globalAlpha = 1;
    }
    finish(score) { if (this.done) return; this.score = Math.round(clamp(score, 0, 100)); this.done = true; Sound.quiet(); }
    down() {} move() {} up() {} key() {} leave() {}
  }

  /* 뒤에서 본 구두. 원점은 가죽 굽 아랫면 가운데 */
  function rear(g, half, c, narrow) {
    const w = half, gr = g.createLinearGradient(-w, 0, w, 0), top = narrow ? 210 : 250;
    gr.addColorStop(0, c.d); gr.addColorStop(0.3, c.l); gr.addColorStop(0.55, c.b); gr.addColorStop(1, c.d);
    const u = narrow ? new Path2D(`M${-w * 0.95} -96 C${-w * 1.5} -150 ${-w * 1.35} -230 ${-w * 0.95} -${top + 26} C${-w * 0.3} -${top + 2} ${w * 0.3} -${top + 2} ${w * 0.95} -${top + 26} C${w * 1.35} -230 ${w * 1.5} -150 ${w * 0.95} -96Z`)
      : new Path2D(`M${-w} -60 C${-w * 1.12} -130 ${-w * 0.98} -200 ${-w * 0.68} -${top} C${-w * 0.3} -${top - 26} ${w * 0.3} -${top - 26} ${w * 0.68} -${top} C${w * 0.98} -200 ${w * 1.12} -130 ${w} -60Z`);
    g.fillStyle = gr; g.fill(u); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 3; g.stroke(u);
    g.save(); g.clip(u); g.fillStyle = Art.rgba(c.d, 0.55); g.fillRect(-19, -300, 38, 260); g.setLineDash([8, 6]); g.lineWidth = 2; g.strokeStyle = Art.rgba(Art.mix(c.l, '#ffffff', 0.4), 0.8); for (const x of [-24, 24]) { g.beginPath(); g.moveTo(x, -300); g.lineTo(x, -40); g.stroke(); } g.restore();
    /* 가죽 굽 켜 */
    const h = narrow ? 100 : 62, n = narrow ? 1 : 4; const k = narrow ? 1.06 : 1.05;
    g.fillStyle = c.pale ? '#cbbda5' : narrow ? c.d : '#4a2f1f'; g.beginPath(); g.moveTo(-w * k, -h); g.lineTo(w * k, -h); g.lineTo(w, 0); g.lineTo(-w, 0); g.closePath(); g.fill();
    g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(-w * 0.75, -h, w * 0.3, h); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(-w * 1.1, -h * i / n); g.lineTo(w * 1.1, -h * i / n); g.stroke(); } g.restore();
    if (!narrow) { g.fillStyle = '#17120f'; rr(g, -w * 1.1, -h - 12, w * 2.2, 14, 5); g.fill(); }
  }

  /* ========== 1. 굽 깎기 ========== */
  class Grind extends Base {
    constructor(job, env) {
      super(job, env); const p = job.grind; this.p = p; this.half = p.half; this.narrow = p.half < 120;
      this.view = { x: -300, y: -330, w: 600, h: 560 };
      this.N = 61; this.base = Math.max(58, Math.abs(p.wear) * 5 + 24); this.h = []; this.h0 = []; this.view.y = -(this.base + 316); this.view.h = 222 - this.view.y;
      const w = Math.abs(p.wear) * 5, s = Math.sign(p.wear), bow = 3;
      for (let i = 0; i < this.N; i++) { const u = i / (this.N - 1) * 2 - 1, k = (u * s + 1) / 2; const v = this.base - w * Math.pow(k, 1.25) - Math.sin(k * 9) * bow * k; this.h0.push(v); this.h.push(v); }
      this.fresh = new Array(this.N).fill(false); this.cover = 0;
      this.need = Math.min(...this.h0); this.hand = clamp(Math.atan(w / (2 * this.half)) * s * 57.3 * 0.85, -11, 11); this.pressed = false; this.lift = 1; this.heat = 0; this.burns = 0; this.lock = 0; this.sl = 0; this.sr = 0; this.scroll = 0; this.contact = 0;
      this.ph = Math.random() * 9; this.tilt = this.hand; this.rest = 0;
    }
    get hint() { return this.cover > 0.98 ? (this.flat <= 1 ? '반듯해요. 손을 떼면 끝나요' : '바닥이 꺾였어요. 수평으로 조금 더 깎아 주세요') : this.lock > 0 ? '고무가 탔어요. 식을 때까지 잠깐' : this.heat > 0.7 ? '뜨거워요. 살짝 떼서 식혀 주세요' : this.env.touch ? '꾹 누르면 깎이고, 누른 채 좌우로 밀면 기울기가 바뀌어요' : '누르고 있으면 깎이고, 좌우로 끌면 기울기가 바뀌어요 (Space, ← →)'; }
    get flat() { return (Math.max(...this.h) - Math.min(...this.h)) / 5; }
    get button() { return this.cover > 0.98 && this.flat > 1 && !this.pressed ? '이대로 마치기' : ''; }
    press() { this.finishUp(); }
    finishUp() {
      const flat = this.flat, over = Math.max(0, (this.need - this.h.reduce((a, b) => a + b) / this.N) / 5 - 0.8);
      const s = 100 - Math.max(0, flat - 0.4) * 22 - over * 9 - this.burns * 12;
      this.note = flat <= 1 ? '수평이 딱 맞아요' : `좌우 높이 차 ${flat.toFixed(1)}mm`;
      if (over > 1) this.note = '너무 많이 깎였어요';
      this.finish(s);
    }
    down(x) { this.pressed = true; this.gx = x; this.gh = this.hand; }
    move(x) { if (this.pressed && this.gx != null) this.hand = clamp(this.gh + (x - this.gx) * 0.032, -12, 12); }
    up() { this.pressed = false; this.gx = null; }
    leave() { this.up(); }
    key(k, on) { if (k === 'Space') { this.pressed = on; } if (k === 'ArrowLeft') this.sl = on ? 1 : 0; if (k === 'ArrowRight') this.sr = on ? 1 : 0; if (k === 'Enter' && on && this.button) this.press(); }
    update(dt) {
      this.tick(dt); this.scroll += dt * 900;
      const kb = this.sr - this.sl; if (kb) { this.hand = clamp(this.hand + kb * 6 * dt, -12, 12); if (this.gx != null) this.gx = null; }
      const t = this.time + this.ph, w = this.p.wob;
      const wob = w * (Math.sin(t * 1.5) + 0.55 * Math.sin(t * 2.7 + 1) + 0.25 * Math.sin(t * 5.1)) / 1.5;
      this.lift += ((this.pressed && this.lock <= 0 ? 0 : 1) - this.lift) * Math.min(1, dt * 16);
      this.tilt = this.hand + wob * (this.lift < 0.2 ? 1 : 0.35);
      this.lock = Math.max(0, this.lock - dt);
      const s = Math.tan(this.tilt / 57.3), H = this.half; let P = -1e9; const X = i => (i / (this.N - 1) * 2 - 1) * H;
      for (let i = 0; i < this.N; i++) P = Math.max(P, this.h[i] + s * X(i));
      /* 벨트 면: h = P - s*x  (오른쪽으로 기울이면 오른쪽이 더 깎임) */
      this.P = P; const cutting = this.lift < 0.12;
      if (cutting) {
        let n = 0; for (let i = 0; i < this.N; i++) if (this.h[i] >= P - s * X(i) - 1.2) n++;
        this.contact = n / this.N; const r = this.p.rate * (1.9 - 1.1 * this.contact) * dt; P -= r; this.P = P; let cx = 0, c = 0;
        for (let i = 0; i < this.N; i++) { const v = P - s * X(i); if (this.h[i] > v) { this.h[i] = Math.max(6, v); cx += X(i); c++; if (this.h0[i] - this.h[i] > 0.7) this.fresh[i] = true; } }
        this.heat += dt * (0.2 + 0.16 * this.contact);
        if (c && Math.random() < dt * 60) this.dust(cx / c + (Math.random() - 0.5) * c * 4, -4, 2, Math.random() < 0.5 ? '#26282c' : '#4a4e55', 260, -60, 160, 6);
        if (this.heat >= 1) { this.burns++; this.lock = 1.1; this.shake = 1; Sound.burn(); this.pop('앗, 탔다', 0, -120, '#ff9a5a'); this.dust(0, -10, 18, '#9aa2a6', 0, -160, 220, 10); }
      } else { this.contact = 0; this.heat = Math.max(0, this.heat - dt * (this.lock > 0 ? 0.9 : 0.75)); }
      if (this.heat >= 1) this.heat = 0.999;
      this.cover = this.fresh.filter(Boolean).length / this.N;
      Sound.grinder(1, cutting ? 0.4 + this.contact * 0.6 : 0);
      if (this.cover > 0.98 && !this.pressed && this.flat <= 1) { this.rest += dt; if (this.rest > 0.35) this.finishUp(); } else this.rest = 0;
    }
    draw(g) {
      const H = this.half;
      /* 벨트 그라인더 */
      g.fillStyle = 'rgba(12,20,26,.28)'; rr(g, -296, 26, 600, 190, 26); g.fill();
      g.fillStyle = '#2b3138'; rr(g, -290, 30, 580, 176, 20); g.fill(); g.fillStyle = '#394149'; rr(g, -290, 30, 580, 60, 20); g.fill();
      g.fillStyle = '#a8492c'; rr(g, -284, 0, 568, 44, 22); g.fill();
      g.save(); rr(g, -284, 0, 568, 44, 22); g.clip(); const r = Art.seeded(9); const off = this.scroll % 568;
      for (let i = 0; i < 130; i++) { const x = (r() * 568 + off) % 568 - 284; g.fillStyle = r() < 0.5 ? 'rgba(60,18,8,.55)' : 'rgba(255,190,150,.4)'; g.fillRect(x, r() * 44, 10 + r() * 10, 2); } g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(-284, 28, 568, 16); g.restore();
      for (const x of [-262, 262]) { g.fillStyle = '#aeb8bd'; g.beginPath(); g.arc(x, 22, 13, 0, TAU); g.fill(); g.fillStyle = '#394149'; g.beginPath(); g.arc(x, 22, 5, 0, TAU); g.fill(); }
      /* 구두 */
      g.save();
      const a = -this.tilt / 57.3;   // 화면에서 오른쪽을 낮추면 시계 방향
      g.translate(0, -this.lift * 34 + (this.lift < 0.12 && !calm ? Math.random() * 1.6 : 0)); g.rotate(-a); g.translate(0, -this.P);
      rear(g, H, this.c, this.narrow);
      g.beginPath(); g.moveTo(-H, 0); g.lineTo(H, 0); for (let i = this.N - 1; i >= 0; i--) g.lineTo((i / (this.N - 1) * 2 - 1) * H, this.h[i]); g.closePath(); g.fillStyle = '#1d1f23'; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(-H * 0.75, 0, H * 0.3, 80); g.restore();
      g.lineCap = 'butt';
      for (let i = 0; i < this.N - 1; i++) { const X = k => (k / (this.N - 1) * 2 - 1) * H; g.strokeStyle = this.fresh[i] && this.fresh[i + 1] ? '#59d38c' : '#b59b78'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(i) - 0.5, this.h[i] - 3); g.lineTo(X(i + 1) + 0.5, this.h[i + 1] - 3); g.stroke(); }
      g.setLineDash([9, 7]); g.strokeStyle = YEL; g.lineWidth = 3; g.beginPath(); g.moveTo(-H - 26, this.need - 4); g.lineTo(H + 26, this.need - 4); g.stroke(); g.setLineDash([]);
      g.restore();
      /* 수평계 */
      const lx = clamp(-this.tilt * 21, -124, 124), good = Math.abs(this.tilt) < 0.7;
      g.fillStyle = YEL; rr(g, -190, 108, 380, 62, 10); g.fill(); g.fillStyle = good ? '#c8f28c' : '#dcea8a'; rr(g, -160, 120, 320, 38, 19); g.fill();
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(lx, 138, 29, 14, 0, 0, TAU); g.fill(); g.strokeStyle = good ? OK : '#5e7a20'; g.lineWidth = 3; g.stroke();
      g.strokeStyle = INK; g.lineWidth = 3.5; for (const x of [-36, 36]) { g.beginPath(); g.moveTo(x, 118); g.lineTo(x, 160); g.stroke(); }
      label(g, good ? '수평' : `${this.tilt > 0 ? '오른쪽' : '왼쪽'}이 낮아요`, 0, 189, 22, good ? '#8ff0b4' : '#fff');
      /* 열 */
      g.fillStyle = '#15181f'; rr(g, 214, 104, 26, 90, 8); g.fill(); g.fillStyle = this.heat > 0.7 ? '#ff5a36' : '#ffb43a'; const hh = 82 * this.heat; if (hh > 1) { rr(g, 218, 190 - hh, 18, hh, 5); g.fill(); } label(g, '열', 262, 180, 20, '#fff');
      /* 진행 */
      label(g, Math.round(this.cover * 100) + '%', -240, 134, 30, '#fff'); label(g, '깎임', -240, 166, 20, '#c4ced3');
      this.fx(g);
    }
  }

  /* ========== 2. 새 굽 붙이고 못질 ========== */
  class Heel extends Base {
    constructor(job, env) {
      super(job, env); this.p = job.heel; this.half = job.grind ? job.grind.half : 150; this.narrow = this.half < 120; this.view = { x: -300, y: -330, w: 600, h: 560 };
      this.mode = 'slide'; this.off = 0; this.padScore = 0; this.miss = 0; this.m = 0; this.e = 60 / this.p.bpm / 2;
      this.bars = this.p.bars; this.n = this.bars.reduce((s, b) => s + b.length, 0); this.nails = [];
      const kx = this.narrow ? 0.62 : 1;
      for (let i = 0; i < this.n; i++) { const a = Math.PI * (1.08 - 1.16 * (i + 0.5) / this.n); this.nails.push({ x: Math.cos(a) * 112 * kx, y: -78 + Math.sin(a) * 100, q: null, hit: 0 }); }
      this.bar = 0; this.base = 0; this.clock = 0; this.hits = []; this.extra = 0; this.swing = 0; this.demoI = 0; this.hx = 0; this.hy = 0;
    }
    get hint() { return this.mode === 'slide' ? (this.env.touch ? '새 굽이 가운데 올 때 화면을 톡' : '새 굽이 가운데 올 때 누르세요 (클릭, Space)') : this.mode === 'nail' ? (this.clock < 8 ? '먼저 장단을 들어 보세요' : '같은 장단으로 못을 두드리세요') : ''; }
    x() { return Math.sin(this.time * this.p.slide + 1.9) * 190; }
    down(x, y) { this.hit(); }
    key(k, on, rep) { if (on && !rep && (k === 'Space' || k === 'Enter')) this.hit(); }
    hit() {
      if (this.mode === 'slide') {
        const x = this.x(), e = Math.abs(x);
        if (e > 42) { this.miss++; this.shake = 0.6; Sound.bent(); this.pop('빗나갔어요', 0, -90, '#ffb4a0'); return; }
        this.off = x; this.padScore = clamp(100 - Math.max(0, e - 5) * 2.4 - this.miss * 14, 0, 100); Sound.glue(); this.pop(e < 6 ? '딱 맞아요' : e < 16 ? '좋아요' : '조금 밀렸어요', 0, -90, e < 16 ? '#a5f0c0' : '#ffd98a'); this.mode = 'press'; this.t0 = this.time; return;
      }
      if (this.mode !== 'nail') return;
      this.swing = 1;
      if (this.clock < 7.4) { Sound.tap(); return; }
      const pat = this.bars[this.bar], now = this.clock - 8; let best = -1, bd = 1e9;
      pat.forEach((b, i) => { const n = this.nails[this.base + i]; if (n.q == null) { const d = Math.abs(now - b) * this.e; if (d < bd) { bd = d; best = i; } } });
      if (best < 0 || bd > 0.21) { this.extra++; Sound.tap(); return; }
      const n = this.nails[this.base + best]; n.q = bd < 0.06 ? 100 : bd < 0.105 ? 86 : bd < 0.16 ? 64 : 25; n.hit = 1; this.hx = n.x; this.hy = n.y;
      if (n.q > 30) { Sound.hammer(best); this.pop(n.q === 100 ? '정박!' : n.q > 80 ? '좋아요' : '아슬아슬', n.x, n.y - 40, n.q > 80 ? '#a5f0c0' : '#ffd98a'); this.dust(n.x, n.y, 6, '#ffe08a', 0, -120, 200, 4); } else { Sound.bent(); this.shake = 0.5; this.pop('휘었어요', n.x, n.y - 40, '#ffb4a0'); }
    }
    update(dt) {
      this.tick(dt); this.swing = Math.max(0, this.swing - dt * 5); for (const n of this.nails) n.hit = Math.max(0, n.hit - dt * 4);
      if (this.mode === 'press' && this.time - this.t0 > 0.75) { this.mode = 'nail'; this.clock = -2; this.demoI = 0; this.last = -3; }
      if (this.mode === 'nail') {
        this.clock += dt / this.e; const pat = this.bars[this.bar];
        while (this.demoI < pat.length && this.clock >= pat[this.demoI]) { const n = this.nails[this.base + this.demoI]; n.hit = 1; Sound.hammer(this.demoI, true); this.demoI++; }
        pat.forEach((b, i) => { const n = this.nails[this.base + i]; if (n.q == null && (this.clock - 8 - b) * this.e > 0.21) { n.q = 0; this.pop('놓쳤어요', n.x, n.y - 40, '#ffb4a0'); } });
        if (this.clock >= 8 + pat[pat.length - 1] + 0.21 / this.e + 0.3) { this.base += pat.length; if (++this.bar >= this.bars.length) { this.bar--; this.base -= pat.length; const a = this.nails.reduce((s, n) => s + n.q, 0) / this.n; this.note = `못 ${this.nails.filter(n => n.q >= 60).length}/${this.n}개 단단히`; this.mode = 'end'; this.finish(this.padScore * 0.35 + a * 0.65 - Math.min(15, this.extra * 4)); } else { this.clock = -1.5; this.demoI = 0; } }
      }
    }
    draw(g) {
      if (this.mode === 'slide' || this.mode === 'press') {
        const k = this.mode === 'press' ? ease((this.time - this.t0) / 0.18) : 0, flip = this.mode === 'press' ? clamp((this.time - this.t0 - 0.45) / 0.3, 0, 1) : 0;
        g.save(); g.translate(0, 40); g.scale(1, 1 - flip); rear(g, this.half, this.c, this.narrow);
        const x = this.mode === 'press' ? this.off : this.x(), y = lerp(74, 2, k), H = this.half;
        g.fillStyle = '#eadfb8'; g.fillRect(-H, -1, H * 2, 5);
        g.fillStyle = 'rgba(12,20,26,.25)'; rr(g, x - H + 6, y + 12, H * 2, 42, 8); g.fill(); g.fillStyle = '#17181b'; rr(g, x - H, y, H * 2, 44, 7); g.fill(); g.fillStyle = YEL; g.fillRect(x - H, y + 4, H * 2, 5); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x - H * 0.75, y + 10, H * 0.3, 32);
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([8, 6]); for (const s of [-H, H]) { g.beginPath(); g.moveTo(s, 0); g.lineTo(s, 134); g.stroke(); } g.setLineDash([]);
        g.fillStyle = Math.abs(x) < 14 ? '#59d38c' : '#fff'; g.beginPath(); g.moveTo(x, y + 52); g.lineTo(x - 12, y + 72); g.lineTo(x + 12, y + 72); g.fill();
        g.restore();
      } else {
        /* 뒤집은 굽 바닥 */
        const k = ease((this.time - this.t0 - 0.75) / 0.25), kx = this.narrow ? 0.62 : 1;
        g.save(); g.translate(0, -112); g.scale(kx * 1.12, k * 1.12);
        const D = new Path2D('M-150 -92 L150 -92 C164 -92 170 -84 170 -70 C170 60 100 146 0 146 C-100 146 -170 60 -170 -70 C-170 -84 -164 -92 -150 -92Z');
        g.save(); g.scale(1.07, 1.06); g.fillStyle = 'rgba(12,20,26,.3)'; g.translate(5, 9); g.fill(D); g.translate(-5, -9); g.fillStyle = this.c.pale ? '#cbbda5' : '#4a2f1f'; g.fill(D); g.restore();
        g.save(); g.translate(this.off, 0); const gr = g.createLinearGradient(-150, -90, 120, 150); gr.addColorStop(0, '#3a3d43'); gr.addColorStop(1, '#1a1b1f'); g.fillStyle = gr; g.fill(D); g.clip(D); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 4; for (let y = -80; y < 150; y += 14) { g.beginPath(); g.moveTo(-180, y); g.lineTo(180, y); g.stroke(); } g.restore(); g.restore();
        const pat = this.bars[this.bar];
        this.nails.forEach((n, i) => {
          const cur = i >= this.base && i < this.base + pat.length, dy = n.y; g.save(); g.translate(n.x, dy);
          if (n.q == null) { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(6, 8, 15, 9, 0.6, 0, TAU); g.fill(); g.strokeStyle = '#8d9aa1'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(7, 9); g.stroke(); g.fillStyle = cur ? (n.hit > 0 ? '#fff' : YEL) : '#b9c6cd'; g.beginPath(); g.arc(0, 0, 14 + n.hit * 7, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); }
          else if (n.q > 30) { g.fillStyle = '#e8d7a0'; g.beginPath(); g.arc(0, 0, 12 + n.hit * 8, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(-4, -4, 3, 0, TAU); g.fill(); }
          else { g.rotate(0.9); g.strokeStyle = '#ff8f78'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 8); g.lineTo(0, -4); g.quadraticCurveTo(2, -14, 16, -14); g.stroke(); }
          g.restore();
        });
        /* 망치 */
        const live = this.clock >= 7.4, now = this.clock - 8; let tgt = null; if (live) { const i = pat.findIndex((b, i) => this.nails[this.base + i].q == null); if (i >= 0) tgt = this.nails[this.base + i]; }
        const tx = tgt ? tgt.x : this.hx, ty = tgt ? tgt.y : this.hy; this.mx = this.mx == null ? tx : lerp(this.mx, tx, 0.25); this.my = this.my == null ? ty : lerp(this.my, ty, 0.25);
        if (live) { g.save(); g.translate(this.mx + 40, this.my + 18); g.rotate(0.95 - this.swing * 0.95); g.translate(0, 0); Art.tools.hammer(g); g.restore(); }
        /* 장단 줄: 위는 시범, 아래는 내 차례 */
        const X = b => -196 + b * 58; g.fillStyle = INK; rr(g, -290, 98, 580, 122, 14); g.fill();
        for (const row of [0, 1]) {
          const y = 128 + row * 60, act = row ? this.clock >= 7.4 : this.clock < 7.4; g.globalAlpha = act ? 1 : 0.45; label(g, row ? '따라' : '시범', -250, y, 24, act ? YEL : '#fff'); g.fillStyle = '#39414a'; rr(g, -214, y - 5, 478, 10, 5); g.fill();
          pat.forEach((b, i) => { const n = this.nails[this.base + i]; const q = row ? n.q : (this.clock >= b ? 100 : null); g.fillStyle = q == null ? '#fff' : q > 30 ? (row ? '#59d38c' : YEL) : '#ff6a55'; g.beginPath(); g.arc(X(b), y, 16, 0, TAU); g.fill(); });
          const p = row ? this.clock - 8 : this.clock; if (act && p > -0.7) { g.fillStyle = RED; rr(g, X(clamp(p, -0.6, 8)) - 4, y - 25, 8, 50, 4); g.fill(); } g.globalAlpha = 1;
        }
      }
      this.fx(g);
    }
  }

  /* ========== 3. 박음질 ========== */
  class Stitch extends Base {
    constructor(job, env) {
      super(job, env); const p = job.stitch; this.p = p; this.tall = env.tall; const L = this.tall ? 640 : 660;
      this.view = this.tall ? { x: -235, y: -360, w: 470, h: 720 } : { x: -380, y: -215, w: 760, h: 430 };
      this.z = 27; const ph = job.id ? job.id * 1.3 : Math.random() * 6, amp = p.amp * (this.tall ? 1 : 0.95);
      this.f = t => { const m = (t - 0.5) * L, v = amp * (Math.sin(t * 6.4 + ph) * 0.75 + Math.sin(t * 11 + ph * 2) * 0.3); return this.tall ? [v, m] : [m, v]; };
      this.nm = t => { const a = this.f(t - 0.004), b = this.f(t + 0.004), dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy); return [-dy / q, dx / q]; };
      this.holes = []; for (let i = 0; i < p.n; i++) { const t = (i + 0.5) / p.n, [x, y] = this.f(t), [nx, ny] = this.nm(t), s = i % 2 ? 1 : -1; this.holes.push({ t, x: x + nx * this.z * s, y: y + ny * this.z * s, d: 1e9, q: null, px: 0, py: 0 }); }
      const [sx, sy] = this.f(0); this.px = sx; this.py = sy; this.start = [sx, sy]; this.i = 0; this.on = false; this.pricks = 0; this.pcd = 0; this.keys = {}; this.combo = 0; this.closed = 0; this.R = 31;
    }
    get hint() { return this.env.touch ? '화면 아무 데나 대고 끌어 바늘을 노란 구멍에 차례로 통과시키세요' : '바늘을 끌어 노란 구멍을 차례로 통과시키세요 (방향키)'; }
    down(x, y, touch) { this.on = true; this.rel = touch; this.lx = x; this.ly = y; if (!touch) this.to(x, y); }
    move(x, y) { if (!this.on) return; if (this.rel) { this.to(this.px + (x - this.lx) * 1.05, this.py + (y - this.ly) * 1.05); this.lx = x; this.ly = y; } else this.to(x, y); }
    up() { if (this.on) { this.on = false; this.settle(); } }
    leave() { this.on = false; }
    settle() { const h = this.holes[this.i]; if (h && h.d < this.R) this.commit(); }
    commit() {
      const h = this.holes[this.i]; h.q = h.d <= 9 ? 100 : clamp(100 - (h.d - 9) * 2.8, 45, 100); this.i++;
      this.combo = h.q >= 92 ? this.combo + 1 : 0; Sound.stitch(this.combo); this.dust(h.x, h.y, 3, '#ffe9b0', 0, -60, 90, 3);
      if (this.combo && this.combo % 5 === 0) this.pop(this.combo + '땀 연속!', h.x, h.y - 34, '#a5f0c0');
      if (this.i >= this.holes.length) this.end();
    }
    end() { const a = this.holes.reduce((s, h) => s + h.q, 0) / this.holes.length, sk = this.holes.filter(h => !h.q).length; this.note = sk ? `건너뛴 땀 ${sk}개` : this.pricks ? `헛찌른 곳 ${this.pricks}군데` : '땀이 고르게 들어갔어요'; this.finish(a - this.pricks * 4); }
    to(x, y) {
      if (this.done) return; const v = this.view; x = clamp(x, v.x + 6, v.x + v.w - 6); y = clamp(y, v.y + 6, v.y + v.h - 6);
      const n = Math.max(1, Math.ceil(Math.hypot(x - this.px, y - this.py) / 5)), ox = this.px, oy = this.py;
      for (let k = 1; k <= n && !this.done; k++) { this.px = lerp(ox, x, k / n); this.py = lerp(oy, y, k / n); this.probe(); }
    }
    probe() {
      let h = this.holes[this.i]; const D = q => Math.hypot(this.px - q.x, this.py - q.y);
      const d = D(h); if (d < h.d) { h.d = d; if (d < this.R) { h.px = this.px; h.py = this.py; } }
      if (h.d < this.R && d > h.d + 5) { this.commit(); return; }
      if (h.d < 4) { this.commit(); return; }
      for (let j = this.i + 1; j < Math.min(this.i + 4, this.holes.length); j++) if (D(this.holes[j]) < 15 && h.d >= this.R) { while (this.i < j) { this.holes[this.i].q = 0; this.i++; } this.combo = 0; Sound.prick(); this.pop('땀을 건너뛰었어요', this.px, this.py - 40, '#ffb4a0'); return; }
      /* 솔기에서 너무 벗어나면 헛찌름 */
      if (this.pcd <= 0 && this.i > 0) { let m = 1e9; const t = h.t; for (let q = -6; q <= 6; q++) { const [x, y] = this.f(t + q * 0.012 * 10 / this.p.n); m = Math.min(m, Math.hypot(x - this.px, y - this.py)); } if (m > this.z + 62) { this.pricks++; this.pcd = 0.9; this.combo = 0; this.shake = 0.5; Sound.prick(); this.pop('헛찔렀어요', this.px, this.py - 40, '#ffb4a0'); this.scars = (this.scars || []).concat([[this.px, this.py]]); } }
    }
    key(k, on) { this.keys[k] = on; }
    update(dt) {
      this.tick(dt); this.pcd -= dt; const K = this.keys, dx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), dy = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0);
      if (dx || dy) { const s = 250 * dt / Math.hypot(dx, dy); this.to(this.px + dx * s, this.py + dy * s); }
      this.closed += (this.i / this.holes.length - this.closed) * Math.min(1, dt * 8);
    }
    draw(g) {
      const v = this.view, c = this.c, ex = 14;
      g.save(); rr(g, v.x, v.y, v.w, v.h, 22); g.fillStyle = 'rgba(12,20,26,.35)'; g.save(); g.translate(5, 9); g.fill(); g.restore(); g.clip();
      g.fillStyle = '#120c0a'; g.fillRect(v.x, v.y, v.w, v.h);
      const gap = t => 20 * clamp((t - this.closed) * 7, 0, 1);
      for (const s of [-1, 1]) {
        g.beginPath(); const edge = []; for (let i = 0; i <= 60; i++) { const t = -0.08 + i / 60 * 1.16, [x, y] = this.f(t), [nx, ny] = this.nm(t), q = gap(t) * s; edge.push([x + nx * q, y + ny * q]); }
        edge.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
        const far = this.tall ? (s > 0 ? v.x - ex : v.x + v.w + ex) : (s > 0 ? v.y + v.h + ex : v.y - ex);
        if (this.tall) { g.lineTo(far, v.y + v.h + 80); g.lineTo(far, v.y - 80); } else { g.lineTo(v.x + v.w + 80, far); g.lineTo(v.x - 80, far); } g.closePath();
        const gr = this.tall ? g.createLinearGradient(v.x, 0, v.x + v.w, 0) : g.createLinearGradient(0, v.y, 0, v.y + v.h); gr.addColorStop(0, c.l); gr.addColorStop(0.5, c.b); gr.addColorStop(1, Art.mix(c.b, c.d, 0.55)); g.fillStyle = gr; g.fill();
        g.save(); g.clip(); const r = Art.seeded(s > 0 ? 41 : 87); g.strokeStyle = c.pale ? 'rgba(90,76,52,.16)' : 'rgba(255,255,255,.07)'; g.lineWidth = 2; for (let i = 0; i < 150; i++) { const x = v.x + r() * v.w, y = v.y + r() * v.h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 5 + r() * 10, x + 16, y + r() * 6); g.stroke(); }
        g.beginPath(); edge.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 13; g.stroke(); g.strokeStyle = c.pale ? '#fff' : Art.mix(c.l, '#ffffff', 0.25); g.lineWidth = 4; g.stroke(); g.restore();
      }
      for (const [x, y] of this.scars || []) { g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 7, y - 7); g.lineTo(x + 7, y + 7); g.moveTo(x + 7, y - 7); g.lineTo(x - 7, y + 7); g.stroke(); }
      /* 구멍 */
      this.holes.forEach((h, i) => { const nxt = i === this.i; if (h.q) return; if (nxt) { const p = 1 + Math.sin(this.time * 7) * 0.12; g.strokeStyle = YEL; g.lineWidth = 5; g.beginPath(); g.arc(h.x, h.y, 24 * p, 0, TAU); g.stroke(); } g.fillStyle = h.q === 0 ? '#ff6a55' : nxt ? YEL : i === this.i + 1 ? '#fff' : 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(h.x, h.y, nxt ? 11 : 9, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 3; g.stroke(); });
      if (this.i < this.holes.length - 1 && this.i >= 0) { const a = this.holes[this.i], b = this.holes[this.i + 1]; g.setLineDash([4, 8]); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]); }
      /* 실 */
      const pts = [this.start]; for (const h of this.holes) if (h.q) pts.push([h.px, h.py]); if (!this.done) pts.push([this.px, this.py]);
      g.lineJoin = g.lineCap = 'round'; for (const [w, col] of [[10, 'rgba(0,0,0,.45)'], [7, c.pale ? '#b07b34' : '#f2dda0'], [2.2, c.pale ? '#e4bd80' : '#fffbe8']]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1] + (w === 10 ? 3 : 0))); g.stroke(); }
      if (!this.done) { g.save(); g.translate(this.px, this.py); Art.tools.needle(g); g.restore(); }
      g.restore();
      g.fillStyle = INK; const bx = v.x + v.w - 122, by = v.y + 12; rr(g, bx, by, 110, 40, 10); g.fill(); label(g, `${this.i}/${this.holes.length}땀`, bx + 55, by + 21, 23, '#fff');
      this.fx(g);
    }
  }

  /* ---------- 문지르기 공통: 칸 나눔, 가림막 ---------- */
  class Rub extends Base {
    constructor(job, env) {
      super(job, env); const s = Art.S[job.shoe]; this.s = s; const top = s.top - 26; this.view = { x: 74, y: Math.max(20, top - 24), w: 636, h: 0 }; this.view.h = 560 - this.view.y; if (this.view.h < 330) { this.view.y = 560 - 330; this.view.h = 330; }
      this.C = 15; this.cells = []; this.map = new Map(); const g = env.probe;
      for (let y = s.top - 10; y < 450; y += this.C) for (let x = 90; x < 710; x += this.C) if (g.isPointInPath(s.$upper, x + 7, y + 7)) { const c = { x: x + 7, y: y + 7, v: 0, s: 0 }; this.cells.push(c); }
      this.area = this.cells.length * this.C * this.C / 70000; this.px = 400; this.py = 350; this.on = false; this.keys = {}; this.speed = 0; this.dirx = 1; this.moved = 0;
      this.k = env.k; this.layers = {}; this.sew = job.steps.includes('stitch');
    }
    layer(state) { const k = this.k, c = document.createElement('canvas'); c.width = 760 * k; c.height = 520 * k; const g = c.getContext('2d'); g.scale(k, k); Art.shoe(g, this.job.shoe, this.job.color, { state, shadow: false, sewn: this.sew, fresh: this.job.steps.includes('heel') }); return c; }
    mask() { const c = document.createElement('canvas'); c.width = 380; c.height = 260; const g = c.getContext('2d'); g.scale(0.5, 0.5); return { c, g }; }
    comp(g, layer, mask) { const t = this.tmp || (this.tmp = document.createElement('canvas')); if (t.width !== layer.width) { t.width = layer.width; t.height = layer.height; } const q = t.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(mask.c, 0, 0, t.width, t.height); q.globalCompositeOperation = 'source-in'; q.drawImage(layer, 0, 0); g.drawImage(t, 0, 0, 760, 520); }
    grain(x, y) { let c = 0, s = 0; const sw = this.swirl || 0; for (const [gx, gy, a] of this.s.grain) { const w = 1 / (900 + (x - gx) ** 2 + (y - gy) ** 2) ** 1.4, b = a * Math.PI / 90; c += Math.cos(b) * w; s += Math.sin(b) * w; } return Math.atan2(s, c) / 2 + sw * 0.75 * Math.sin(x * 0.013 + y * 0.009 + 1.2); }
    down(x, y) { this.on = true; this.px = x; this.py = y; this.stroke0(); }
    stroke0() {}
    move(x, y) { if (this.on) this.to(x, y); else { this.px = x; this.py = y; } }
    up() { this.on = false; }
    leave() { this.on = false; }
    key(k, on) { this.keys[k] = on; }
    keysMove(dt, v) { const K = this.keys, dx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), dy = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0); if (dx || dy) { const s = v * dt / Math.hypot(dx, dy); this.to(clamp(this.px + dx * s, 84, 700), clamp(this.py + dy * s, this.s.top - 16, 456)); return true; } }
    to(x, y) { const dx = x - this.px, dy = y - this.py, d = Math.hypot(dx, dy); if (d < 2.5) return; const n = Math.ceil(d / 16); for (let i = 1; i <= n; i++) this.rub(this.px + dx * i / n, this.py + dy * i / n, dx / d, dy / d, d / n); this.px = x; this.py = y; this.moved += d; }
    meter(g, v, t) { const x = 176, y = 480, w = 420; g.fillStyle = INK; rr(g, x - 6, y, w + 12, 40, 12); g.fill(); g.fillStyle = '#39414a'; rr(g, x + 100, y + 13, w - 180, 14, 7); g.fill(); g.fillStyle = YEL; const f = (w - 180) * clamp(v, 0, 1); if (f > 4) { rr(g, x + 100, y + 13, f, 14, 7); g.fill(); } label(g, t, x + 48, y + 21, 22, '#fff'); label(g, Math.floor(clamp(v, 0, 1) * 100) + '%', x + w - 38, y + 21, 24, '#fff'); }
  }

  /* ========== 4. 구두약(운동화는 때 빼기) ========== */
  class Polish extends Rub {
    constructor(job, env, wash) {
      super(job, env); this.wash = wash; this.swirl = (wash ? job.wash : job.polish).swirl; this.dull = this.layer('dull'); this.wax = this.layer(wash ? 'shine' : 'wax'); this.m = this.mask(); this.sk = this.mask(); this.r = 41; this.thr = 0.74 + 0.12 * this.swirl; this.cov = 0; this.warn = 0; this.dry = 0; this.away = 0;
      this.marks = []; for (let y = this.s.top + 14; y < 440; y += 34) for (let x = 104 + ((y / 34 | 0) % 2) * 20; x < 700; x += 42) if (env.probe.isPointInPath(this.s.$upper, x, y)) this.marks.push([x, y, this.grain(x, y)]);
    }
    get hint() { return this.dry > 0 ? '결을 거슬렀어요. 흰 줄 방향으로 문지르세요' : this.wash ? '흰 줄이 흐르는 방향대로 솔질해 때를 빼세요' + (this.env.touch ? '' : ' (방향키)') : '흰 줄이 흐르는 결을 따라 구두약을 펴 바르세요' + (this.env.touch ? '' : ' (방향키)'); }
    get button() { return this.cov > 0.72 && !this.done ? '이만하면 됐다' : ''; }
    press() { this.end(); }
    end() { const st = this.cells.reduce((s, c) => s + c.s, 0) / this.cells.length; this.note = st > 0.12 ? '결을 거슬러 얼룩이 남았어요' : this.cov < 0.9 ? '덜 발린 곳이 있어요' : this.wash ? '새하얘졌어요' : '얼룩 없이 발렸어요'; this.finish(100 - Math.max(0, 0.95 - this.cov) * 130 - st * 150); }
    key(k, on) { super.key(k, on); if (k === 'Enter' && on && this.button) this.end(); }
    rub(x, y, dx, dy, d) {
      const ga = this.grain(x, y), al = Math.abs(dx * Math.cos(ga) + dy * Math.sin(ga)), ok = al > this.thr, r = this.r, near = this.cells; let hit = 0; const f = d / 76 / Math.sqrt(this.area);
      for (const c of near) { const q = (c.x - x) ** 2 + (c.y - y) ** 2; if (q < r * r) { hit++; c.v = Math.min(1, c.v + f * (ok ? 1.35 : 0.8)); c.s = clamp(c.s + (ok ? -f * 1.1 : f * 0.62 * (1 - al)), 0, 1); } }
      if (!hit) return; const g = this.m.g, a = Math.min(1, f * 1.5); const gr = g.createRadialGradient(x, y, r * 0.3, x, y, r * 1.15); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
      const s = this.sk.g; if (ok) { s.globalCompositeOperation = 'destination-out'; const e = s.createRadialGradient(x, y, r * 0.3, x, y, r * 1.1); e.addColorStop(0, `rgba(0,0,0,${Math.min(1, f * 1.2)})`); e.addColorStop(1, 'rgba(0,0,0,0)'); s.fillStyle = e; s.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4); s.globalCompositeOperation = 'source-over'; this.warn = Math.max(0, this.warn - d); }
      else { s.strokeStyle = this.c.pale ? 'rgba(120,96,50,.35)' : 'rgba(240,236,224,.3)'; s.lineWidth = 3; for (let i = -3; i <= 3; i++) { const ox = -dy * i * 12, oy = dx * i * 12; s.beginPath(); s.moveTo(x + ox - dx * d, y + oy - dy * d); s.lineTo(x + ox, y + oy); s.stroke(); } this.warn += d; if (this.warn > 130) { this.warn = 0; this.dry = 1.4; this.pop('결 반대예요', x, y - 60, '#ffd98a'); Sound.prick(); } }
      if (this.wash && Math.random() < 0.5) this.dust(x, y, 1, '#ffffff', 0, -40, 120, 12);
    }
    update(dt) {
      this.tick(dt); this.dry -= dt; const m0 = this.moved; const kb = this.keysMove(dt, 470); this.kb = kb; const sp = (this.moved - (this.lm || 0)) / dt; this.lm = this.moved; this.speed = lerp(this.speed, sp, 0.2); Sound.rub((this.on || kb) ? clamp(this.speed / 1300, 0, 1) : 0, this.wash);
      this.cov = this.cells.reduce((s, c) => s + (c.v > 0.85 ? 1 : 0), 0) / this.cells.length; const st = this.cells.reduce((s, c) => s + c.s, 0) / this.cells.length;
      if (this.cov >= 0.965 && st < 0.06) this.end();
    }
    draw(g) {
      g.fillStyle = 'rgba(12,20,26,.3)'; g.beginPath(); g.ellipse(395, 460, 312, 13, 0, 0, TAU); g.fill();
      g.drawImage(this.dull, 0, 0, 760, 520); this.comp(g, this.wax, this.m); g.save(); g.clip(this.s.$upper); g.drawImage(this.sk.c, 0, 0, 760, 520);
      g.lineCap = 'round'; const w = 2.6; for (const [x, y, a] of this.marks) { const c = this.cells.length ? this.at(x, y) : null; const left = c ? 1 - c.v * 0.85 : 1; if (left < 0.2 && !(c && c.s > 0.15)) continue; const ph = ((this.time * 0.9 + x * 0.004 + y * 0.003) % 1), L = 13; g.globalAlpha = (0.35 + 0.6 * Math.sin(ph * Math.PI)) * Math.max(left, 0.5); const cx = x + Math.cos(a) * (calm ? 0 : (ph - 0.5) * 12), cy = y + Math.sin(a) * (calm ? 0 : (ph - 0.5) * 12); for (const [lw, col] of [[w + 3, 'rgba(0,0,0,.45)'], [w, '#fff']]) { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); g.moveTo(cx - Math.cos(a) * L, cy - Math.sin(a) * L); g.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); g.stroke(); } } g.globalAlpha = 1; g.restore();
      g.save(); g.translate(this.px, this.py); if (this.wash) { g.scale(0.8, 0.8); Art.tools.soap(g); } else Art.tools.cloth(g); g.restore();
      this.meter(g, this.cov / 0.965, this.wash ? '세척' : '바름'); this.fx(g);
    }
    at(x, y) { const k = (x | 0) + ',' + (y | 0); if (this.map.has(k)) return this.map.get(k); let b = null, d = 1e9; for (const c of this.cells) { const q = (c.x - x) ** 2 + (c.y - y) ** 2; if (q < d) { d = q; b = c; } } this.map.set(k, b); return b; }
  }

  /* ========== 5. 광내기 ========== */
  class Brush extends Rub {
    constructor(job, env) {
      super(job, env); this.T = 60 / job.brush.bpm; this.tol = clamp(0.31 - (job.brush.bpm - 92) * 0.003, 0.2, 0.31); this.dull = this.layer(job.steps.includes('polish') ? 'wax' : 'dull'); this.shine = this.layer('shine'); this.m = this.mask(); this.r = 58; this.acc = 0; this.sg = 0; this.lastRev = 0; this.good = 0; this.tot = 0; this.streak = 0; this.cov = 0; this.flash = 0; this.lx = 0;
    }
    get hint() { return this.env.touch ? '노란 점의 박자에 맞춰 좌우로 쓱싹쓱싹 문지르세요' : '노란 점의 박자에 맞춰 좌우로 쓱싹쓱싹 (← → 번갈아, ↑ ↓ 이동)'; }
    stroke0() { this.acc = 0; this.sg = 0; this.lastRev = this.time; }
    rub(x, y, dx, dy, d) {
      const mv = dx * d; if (Math.sign(mv) === this.sg || !this.sg) { this.acc += Math.abs(mv); if (!this.sg) this.sg = Math.sign(mv); this.back = 0; }
      else { this.back = (this.back || 0) + Math.abs(mv); if (this.back > 14) { if (this.acc > 46) this.turn(); this.sg = Math.sign(mv); this.acc = this.back; this.back = 0; } }
      const r = this.r, f = d / 330 / Math.sqrt(this.area) * (0.75 + Math.min(6, this.streak) * 0.17); let hit = 0;
      for (const c of this.cells) if ((c.x - x) ** 2 + (c.y - y) ** 2 < r * r) { c.v = Math.min(1, c.v + f); hit++; }
      if (hit) { const g = this.m.g, gr = g.createRadialGradient(x, y, r * 0.35, x, y, r * 1.12); gr.addColorStop(0, `rgba(0,0,0,${Math.min(1, f * 1.15)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4); }
    }
    turn() {
      const dt = this.time - this.lastRev; this.lastRev = this.time; if (dt > this.T * 2.4) { this.streak = 0; return; } const e = Math.abs(dt - this.T) / this.T; this.tot++;
      if (e < this.tol) { this.good++; this.streak++; this.flash = 1; if (this.streak % 4 === 0) { this.pop(this.streak + '박자째 척척', this.px, this.py - 60, '#a5f0c0'); Sound.gleam(Math.min(6, this.streak / 4)); } } else { this.streak = 0; this.rush = dt < this.T ? '조금 천천히' : '조금 빠르게'; if (this.tot > 2) this.pop(this.rush, this.px, this.py - 60, '#ffd98a'); }
    }
    update(dt) {
      this.tick(dt); this.flash = Math.max(0, this.flash - dt * 4); const kb = this.keysMove(dt, 760); const sp = (this.moved - (this.lm || 0)) / dt; this.lm = this.moved; this.speed = lerp(this.speed, sp, 0.35); Sound.rub((this.on || kb) ? clamp(this.speed / 1500, 0, 1) : 0, true);
      this.cov = this.cells.reduce((s, c) => s + c.v, 0) / this.cells.length;
      if (this.cov > 0.95) { const r = this.tot >= 5 ? clamp((this.good + 1) / this.tot, 0, 1) : 0.3; this.note = r > 0.8 ? '박자가 척척 맞았어요' : r > 0.5 ? '박자가 가끔 흔들렸어요' : '박자가 들쭉날쭉했어요'; this.finish(48 + 52 * Math.min(1, r * 1.05)); }
    }
    draw(g) {
      g.fillStyle = 'rgba(12,20,26,.3)'; g.beginPath(); g.ellipse(395, 460, 312, 13, 0, 0, TAU); g.fill();
      g.drawImage(this.dull, 0, 0, 760, 520); this.comp(g, this.shine, this.m);
      if (this.cov > 0.6) { const [x, y] = this.s.toe, k = (this.cov - 0.6) / 0.4; Art.sparkle(g, x + 34, y - 34, (18 + Math.sin(this.time * 6) * 5) * k); }
      /* 박자 추 */
      const w = 150, x0 = 392, y0 = this.view.y + 22, p = Math.cos(this.time / this.T * Math.PI); g.fillStyle = INK; rr(g, x0 - w - 62, y0 - 20, w * 2 + 124, 40, 20); g.fill(); g.fillStyle = '#39414a'; rr(g, x0 - w, y0 - 4, w * 2, 8, 4); g.fill(); label(g, '쓱', x0 - w - 34, y0 + 1, 24, p < -0.8 ? YEL : '#fff'); label(g, '싹', x0 + w + 34, y0 + 1, 24, p > 0.8 ? YEL : '#fff'); g.fillStyle = this.flash > 0 ? '#59d38c' : YEL; g.beginPath(); g.arc(x0 + p * w, y0, 13 + this.flash * 5, 0, TAU); g.fill();
      g.save(); g.translate(this.px, this.py); Art.tools.brush(g); g.restore();
      this.meter(g, this.cov / 0.95, '광택'); this.fx(g);
    }
  }
  const make = (k, job, env) => k === 'grind' ? new Grind(job, env) : k === 'heel' ? new Heel(job, env) : k === 'stitch' ? new Stitch(job, env) : k === 'polish' ? new Polish(job, env) : k === 'wash' ? new Polish(job, env, true) : new Brush(job, env);
  return { make, set calm(v) { calm = v; }, clamp, lerp, ease };
})();
