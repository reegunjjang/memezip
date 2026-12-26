// 창밖 풍경: 터널, 한강, 지상 구간, 그리고 미끄러져 들어오는 승강장
const INK = '#1e2321';
const mod = (a, n) => ((a % n) + n) % n;
const hash = (n) => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };

export class Scene {
  constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); this.off = 0; }
  resize() {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    this.w = this.cv.clientWidth; this.h = this.cv.clientHeight;
    this.cv.width = Math.max(1, Math.round(this.w * d)); this.cv.height = Math.max(1, Math.round(this.h * d));
    this.g.setTransform(d, 0, 0, d, 0, 0);
  }
  // remain: 정차까지 남은 거리(px), Infinity면 승강장 없음
  draw(dt, v, st, lv, remain) {
    const { g, w, h } = this;
    if (!w) return;
    this.off += v * 900 * dt;
    this[st.scene](g, w, h, this.off);
    if (lv.night && st.scene !== 'tunnel') { g.fillStyle = 'rgba(18,26,62,.66)'; g.fillRect(0, 0, w, h); }
    if (remain < w * 2.2) this.platform(g, w, h, st, lv.line.color, remain);
  }
  tunnel(g, w, h, o) {
    g.fillStyle = '#232b2a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2c3634';
    for (let x = -mod(o, 150); x < w; x += 150) g.fillRect(x, 0, 74, h);
    g.fillStyle = '#1a201f';
    for (let x = -mod(o, 300); x < w; x += 300) g.fillRect(x, 0, 12, h);
    g.strokeStyle = '#46524f'; g.lineWidth = 3;
    for (const y of [0.52, 0.6]) { g.beginPath(); for (let x = 0; x <= w; x += 12) g.lineTo(x, h * y + Math.sin((x + o) / 48) * 4); g.stroke(); }
    for (let x = -mod(o, 420) - 60; x < w; x += 420) { g.fillStyle = '#ffe9a8'; g.fillRect(x, h * 0.2, 64, 9); g.fillStyle = 'rgba(255,233,168,.14)'; g.fillRect(x - 14, h * 0.2 - 12, 92, 33); }
  }
  river(g, w, h, o) {
    const hz = h * 0.5;
    g.fillStyle = '#ffd9a0'; g.fillRect(0, 0, w, hz);
    g.fillStyle = '#ffe9c4'; g.fillRect(0, 0, w, h * 0.2);
    g.fillStyle = '#ff8a4c'; g.beginPath(); g.arc(w * 0.72, h * 0.3, Math.min(34, h * 0.13), 0, 7); g.fill();
    const s = o * 0.05;
    g.fillStyle = '#8b9aa6';
    for (let i = Math.floor(s / 46) - 1; i < (s + w) / 46 + 1; i++) { const b = 12 + hash(i) * h * 0.2; g.fillRect(i * 46 - s, hz - b, 32, b); }
    const t = mod(300 - s, 900) - 60;
    g.fillStyle = '#6f7f8c'; g.beginPath(); g.moveTo(t - 70, hz); g.quadraticCurveTo(t, hz - h * 0.2, t + 70, hz); g.fill(); g.fillRect(t - 3, hz - h * 0.36, 6, h * 0.26); g.fillRect(t - 9, hz - h * 0.28, 18, 9);
    g.fillStyle = '#5ea3ad'; g.fillRect(0, hz, w, h - hz);
    g.fillStyle = '#9fd0d2';
    for (let i = 0; i < 16; i++) { const y = hz + 8 + (i * (h - hz)) / 16; g.fillRect(mod(hash(i) * 900 - o * (0.1 + i * 0.03), w + 140) - 70, y, 34 + hash(i + 9) * 50, 3); }
    g.strokeStyle = '#3f8a5c'; g.lineWidth = 11;
    for (let x = -mod(o, 340); x < w + 200; x += 340) { g.beginPath(); g.moveTo(x, -5); g.lineTo(x + 90, h + 5); g.moveTo(x + 260, -5); g.lineTo(x + 170, h + 5); g.stroke(); }
  }
  city(g, w, h, o) {
    g.fillStyle = '#bfe0e6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#eef6f3'; for (let i = 0; i < 4; i++) { const x = mod(i * 260 - o * 0.02, w + 200) - 100; g.fillRect(x, h * (0.12 + hash(i) * 0.14), 90, 12); g.fillRect(x + 18, h * (0.12 + hash(i) * 0.14) - 10, 46, 12); }
    let s = o * 0.12;
    for (let i = Math.floor(s / 96) - 1; i < (s + w) / 96 + 1; i++) {
      const b = h * (0.42 + hash(i) * 0.3), x = i * 96 - s;
      g.fillStyle = ['#e6d3b8', '#d8dcd4', '#cdb9a6'][mod(i, 3)]; g.fillRect(x, h - b, 74, b);
      g.fillStyle = '#7f918f'; for (let yy = h - b + 26; yy < h; yy += 18) for (let xx = 8; xx < 66; xx += 16) g.fillRect(x + xx, yy, 9, 10);
      g.fillStyle = '#4c5a57'; g.font = '700 11px sans-serif'; g.fillText(101 + mod(i, 12) + '동', x + 24, h - b + 16);
    }
    s = o * 0.42;
    for (let i = Math.floor(s / 170) - 1; i < (s + w) / 170 + 1; i++) {
      const b = h * (0.2 + hash(i + 40) * 0.16), x = i * 170 - s;
      g.fillStyle = ['#b5563c', '#8d6a4e', '#4f7a6a'][mod(i, 3)]; g.fillRect(x, h - b, 138, b);
      g.fillStyle = '#3c9a63'; g.fillRect(x - 3, h - b, 144, 7);
      g.fillStyle = '#e8c13f'; g.fillRect(x + 92, h - b - 22, 24, 22);
    }
    g.fillStyle = '#53605d'; for (let x = -mod(o, 520); x < w; x += 520) g.fillRect(x, 0, 14, h);
  }
  platform(g, w, h, st, color, remain) {
    const x0 = remain;
    g.save(); g.beginPath(); g.rect(Math.max(0, x0 - w * 0.6), 0, w * 3, h); g.clip();
    g.fillStyle = '#dfe3dc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c4cbc4'; for (let x = mod(x0, 64) - 64; x < w; x += 64) g.fillRect(x, 0, 2, h);
    g.fillStyle = color; g.fillRect(0, h * 0.62, w, 9);
    const sw = Math.min(300, w * 0.72), sh = Math.min(78, h * 0.38), cx = x0 + w / 2;
    for (const k of [-1, 0, 1]) {
      const sx = cx + k * Math.max(sw + 130, 480) - sw / 2, sy = Math.max(h * 0.14, Math.min(this.signY || 0, h * 0.62 - sh - 10));
      g.fillStyle = INK; g.fillRect(sx - 4, sy - 4, sw + 8, sh + 8);
      g.fillStyle = '#fff'; g.fillRect(sx, sy, sw, sh);
      g.fillStyle = color; g.fillRect(sx, sy + sh - 12, sw, 12);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(sx + 34, sy + (sh - 12) / 2, 17, 0, 7); g.fill(); g.strokeStyle = color; g.lineWidth = 5; g.stroke();
      g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 13px sans-serif'; g.fillText(st.no, sx + 34, sy + (sh - 12) / 2 + 1);
      g.font = `400 ${Math.round(sh * 0.42)}px "Black Han Sans", sans-serif`; g.fillText(st.name, sx + sw / 2 + 18, sy + (sh - 12) / 2 + 2);
      g.textAlign = 'start'; g.textBaseline = 'alphabetic';
    }
    g.restore();
  }
}
