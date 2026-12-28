'use strict';
/* 도자기 한 점을 회전체로 계산해 픽셀 단위로 그린다. 게임, 진열장, 인증서가 모두 이 그리기를 쓴다. */
const ROWS = 48, TURNS = 72, TILT = 0.3, UP = 0.954, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* [높이 비율, 반지름] 점들을 넘침 없이 부드럽게 잇는다 */
function curve(pts) {
  const n = pts.length, d = [], m = [], out = new Float32Array(ROWS);
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  for (let k = 0, i = 0; k < ROWS; k++) {
    const t = k / (ROWS - 1);
    while (i < n - 2 && t > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], s = clamp((t - pts[i][0]) / h, 0, 1), s2 = s * s, s3 = s2 * s;
    out[k] = (2 * s3 - 3 * s2 + 1) * pts[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (3 * s2 - 2 * s3) * pts[i + 1][1] + (s3 - s2) * h * m[i + 1];
  }
  return out;
}
const radiusAt = (r, H, h) => {
  const f = clamp(h / H, 0, 1) * (ROWS - 1), i = Math.min(ROWS - 2, f | 0);
  return lerp(r[i], r[i + 1], f - i);
};
/* 두 실루엣이 겹치는 비율 */
function overlap(r, H, tr, tH) {
  let a = 0, b = 0; const top = Math.max(H, tH);
  for (let y = 1; y < top; y += 2) {
    const p = y <= H ? radiusAt(r, H, y) : 0, q = y <= tH ? radiusAt(tr, tH, y) : 0;
    a += Math.min(p, q); b += Math.max(p, q);
  }
  return a / b;
}

const ASIN = new Float32Array(1025); for (let i = 0; i < 1025; i++) ASIN[i] = Math.asin(i / 512 - 1);
let seedV = 7; const rnd = () => ((seedV = (seedV * 16807) % 2147483647) / 2147483647);
const GRAIN = new Float32Array(TURNS * ROWS * 4);
for (let i = 0; i < GRAIN.length; i++) GRAIN[i] = rnd() > 0.965 ? -0.17 : (rnd() - 0.5) * 0.045;
/* 금: 입구에서 아래로 갈라지는 선. 값이 작을수록 먼저 드러난다 */
const CW = 300, CH = 210, CRACK = new Float32Array(CW * CH).fill(9);
(() => {
  const walk = (x, y, dx, dy, len, from, depth) => {
    for (let i = 0; i < len; i++) {
      x += dx + (rnd() - 0.5) * 1.5; y += dy + (rnd() - 0.5) * 0.7;
      if (y < 0 || y >= CH) return;
      const k = (y | 0) * CW + ((x | 0) % CW + CW) % CW, v = from + (i / len) * 0.42;
      if (v < CRACK[k]) CRACK[k] = v; if (v + 0.12 < CRACK[k + 1]) CRACK[k + 1] = v + 0.12;
      if (depth < 2 && rnd() < 0.03) walk(x, y, (rnd() - 0.5) * 2, dy * (0.3 + rnd() * 0.7), len * 0.45, v, depth + 1);
    }
  };
  for (let i = 0; i < 9; i++) walk(i * CW / 9 + rnd() * 9, CH - 1, 0, -0.85, 115 + rnd() * 115, 0.12 + ((i * 5) % 9) * 0.06, 0);
})();

const CLAY = { wet: [158, 118, 92], dry: [186, 146, 118], bisque: [226, 178, 146] };

class PotPainter {
  constructor() { this.cv = document.createElement('canvas'); this.g = this.cv.getContext('2d', { willReadFrequently: true }); this.w = this.h = 0; }
  /* o: r, H, s(배율), rot, clay, rgb, cov(칸별) 또는 rows(줄별), fired 0~1, wet 0~1, heat 0~1, crack 0~1 */
  paint(o) {
    const { r, H, s } = o, rot = o.rot || 0, clay = o.clay || CLAY.wet, fired = o.fired || 0, wet = o.wet || 0, heat = o.heat || 0, crack = o.crack || 0;
    let mr = 0; for (let i = 0; i < ROWS; i++) if (r[i] > mr) mr = r[i];
    const W = Math.ceil(mr * s * 2) + 6, Hh = Math.ceil((H * UP + mr * TILT * 2) * s) + 8, cx = W / 2, oy = Hh - 4 - mr * TILT * s;
    if (this.w !== W || this.h !== Hh) { this.w = this.cv.width = W; this.h = this.cv.height = Hh; this.im = this.g.createImageData(W, Hh); this.px = new Uint32Array(this.im.data.buffer); }
    const px = this.px; px.fill(0);
    const steps = Math.max(30, Math.ceil(H * s)), R = new Float32Array(steps + 1), D = new Float32Array(steps + 1), Y = new Float32Array(steps + 1);
    for (let k = 0; k <= steps; k++) { Y[k] = H * (1 - k / steps); R[k] = radiusAt(r, H, Y[k]); }
    for (let k = 0; k <= steps; k++) { const a = Math.max(0, k - 2), b = Math.min(steps, k + 2); D[k] = (R[a] - R[b]) / (Y[a] - Y[b]); }
    // 가장자리를 둥글려 두께가 느껴지게 한다
    const lip = Math.min(4, H * 0.05); for (let k = 0; k <= steps && H - Y[k] < lip; k++) { const q = 1 - (H - Y[k]) / lip; R[k] -= q * q * 1.6; D[k] -= q * 0.9; }
    const cov = o.cov, rows = o.rows, rgb = o.rgb, ringAmp = o.ring === undefined ? (rgb ? 0.05 : 0.13) : o.ring;
    const hr = 255 * smooth(0.12, 0.6, heat), hg = 190 * smooth(0.4, 1, heat), hb = 95 * smooth(0.75, 1.1, heat), hk = smooth(0.18, 0.9, heat) * 0.72;
    const shade = (nx, ny, nz, u, y, inner, ao) => {
      const t = y / H, th = ASIN[(u * 512 + 512) | 0], ang = (inner ? Math.PI - th : th) + rot;
      let a = ang / TAU; a -= Math.floor(a);
      ny += Math.sin(y * 0.95 + ang) * ringAmp * (1 - fired * 0.6);
      let k = 0, thick = 0;
      if (rgb) {
        const ri = clamp((t * (ROWS - 1) + 0.5) | 0, 0, ROWS - 1);
        const c = cov ? cov[ri * TURNS + ((a * TURNS) | 0)] : rows ? rows[ri] : 1;
        k = smooth(0.04, 0.6, c); thick = clamp(c - 1.5, 0, 1.6);
        if (inner) k = rows || cov ? 1 : k;
      }
      const gn = GRAIN[(((a * TURNS * 2) | 0) + ((t * (ROWS * 2 - 1)) | 0) * TURNS * 2) % GRAIN.length] * (1 - k * 0.75);
      let cr = clay[0], cg = clay[1], cb = clay[2];
      if (k) {
        const chalk = (1 - fired) * 0.3, edge = fired * smooth(2.6, 0, H - y) * 0.45, dk = 1 - thick * 0.22;
        cr = lerp(cr, lerp(lerp(rgb[0], 236, chalk), 126, edge) * dk, k); cg = lerp(cg, lerp(lerp(rgb[1], 232, chalk), 82, edge) * dk, k); cb = lerp(cb, lerp(lerp(rgb[2], 226, chalk), 52, edge) * dk, k);
      }
      const dif = nx * -0.5 + ny * 0.52 + nz * 0.69;
      let L = (0.5 + 0.2 * ny + (dif > 0 ? dif * 0.62 : dif * 0.12)) * ao * (1 + gn);
      const back = nx > 0.72 ? (nx - 0.72) * 0.5 : 0;
      // 반사광
      const nv = ny * TILT + nz * UP, ry = 2 * nv * ny - TILT, rx = 2 * nv * nx, rz = 2 * nv * nz - UP;
      let sp = 0;
      const gloss = k * fired, dull = Math.max(wet * (1 - k), k * (1 - fired) * 0.4);
      if (!inner || gloss) {
        const q = rx * -0.5 + ry * 0.52 + rz * 0.69;
        if (q > 0) { const q2 = q * q, q4 = q2 * q2, q8 = q4 * q4; sp = dull * q8 * 0.3; if (gloss) { const q16 = q8 * q8; sp += gloss * (q16 * 0.12 + q16 * q16 * q16 * 0.5); } }
        if (gloss && !inner) {
          const wx = smooth(-0.93, -0.88, rx) * smooth(-0.44, -0.49, rx), wy = smooth(-0.08, -0.03, ry) * smooth(0.62, 0.56, ry);
          sp += gloss * wx * wy * 0.42 * (Math.abs(rx + 0.68) < 0.018 || Math.abs(ry - 0.28) < 0.022 ? 0.25 : 1);
          sp += gloss * smooth(0.8, 0.98, nx) * 0.16;
        }
      }
      cr = cr * (L + back) + sp * 255; cg = cg * (L + back) + sp * 252; cb = cb * (L + back) + sp * 242;
      if (crack > 0.1) { const c = CRACK[((t * (CH - 1)) | 0) * CW + ((a * CW) | 0)]; if (c < crack) { const d = 0.25; cr *= d; cg *= d; cb *= d; } }
      if (hk) { cr = lerp(cr, hr * (0.72 + 0.3 * L), hk); cg = lerp(cg, hg * (0.6 + 0.4 * L), hk); cb = lerp(cb, hb, hk); }
      return 0xff000000 | ((cb > 255 ? 255 : cb) << 16) | ((cg > 255 ? 255 : cg) << 8) | (cr > 255 ? 255 : cr);
    };
    const wall = clamp(R[0] * 0.16, 2.2, 4.6), ro = R[0], riq = ro - wall, rimY = oy - H * UP * s;
    for (let x = 0; x < W; x++) {
      const X = (x + 0.5 - cx) / s, aX = X < 0 ? -X : X; if (aX >= mr) continue;
      let lo = 1e9, hi = -1, py = -1;
      const span = (y0, y1, c) => {
        let a = y0 < y1 ? y0 : y1, b = y0 < y1 ? y1 : y0; if (a < 0) a = 0; if (b > Hh - 1) b = Hh - 1;
        if (a < lo) lo = a; if (b > hi) hi = b;
        for (let y = a | 0, e = Math.ceil(b); y <= e; y++) px[y * W + x] = c;
      };
      // 어깨 뒤편
      for (let k = 0; k <= steps; k++) {
        const q = R[k]; if (q <= aX) { py = -1; continue; }
        const z = Math.sqrt(q * q - X * X); if (-D[k] * TILT <= z / q * UP) { py = -1; continue; }
        const l = 1 / Math.sqrt(1 + D[k] * D[k]), y = oy - (Y[k] * UP + z * TILT) * s;
        span(py < 0 ? oy - Y[k] * UP * s : py, y, shade(X / q * l, -D[k] * l, -z / q * l, X / q, Y[k], false, 1)); py = y;
      }
      // 안쪽 벽과 입구
      if (aX < ro) {
        const zo = Math.sqrt(ro * ro - X * X), zi = aX < riq ? Math.sqrt(riq * riq - X * X) : 0;
        const y0 = rimY - zo * TILT * s, y1 = rimY - zi * TILT * s, y2 = rimY + zi * TILT * s, y3 = rimY + zo * TILT * s;
        if (zi) {
          let ym = y1, turn = 0;
          for (let k = 1; k <= steps && ym < y2; k++) {
            const q = R[k] - wall; if (aX >= q) { turn = k - 1; break; } if (Y[k] < 5) break;
            const z = Math.sqrt(q * q - X * X), y = oy - (Y[k] * UP + z * TILT) * s;
            if (y > ym) {
              const l = 1 / Math.sqrt(1 + D[k] * D[k]), ao = clamp(1.02 - (H - Y[k]) / (riq * 2.1), 0.2, 1);
              span(ym, Math.min(y, y2), shade(-X / q * l, D[k] * l, z / q * l, X / q, Y[k], true, ao)); ym = y;
            }
          }
          // 벌어진 입구는 앞쪽 안벽도 위에서 보인다
          for (let k = turn; k > 0 && ym < y2; k--) {
            const q = R[k] - wall; if (aX >= q) continue;
            const z = Math.sqrt(q * q - X * X), y = oy - (Y[k] * UP - z * TILT) * s;
            if (y > ym) { const l = 1 / Math.sqrt(1 + D[k] * D[k]); span(ym, Math.min(y, y2), shade(-X / q * l, D[k] * l, -z / q * l, X / q, Y[k], true, clamp(1.02 - (H - Y[k]) / (riq * 2.1), 0.2, 1))); ym = y; }
          }
          if (ym < y2) span(ym, y2, shade(0, 0.9, 0.3, 0, H * 0.1, true, clamp(1 - H / (riq * 2.4), 0.22, 0.95)));
        }
        const c1 = shade(X / ro * 0.3, 0.86, -0.36, X / ro, H, false, 1), c2 = shade(X / ro * 0.35, 0.8, 0.42, X / ro, H, false, 1);
        if (zi) { span(y0, y1, c1); span(y2, y3, c2); } else span(y0, y3, c2);
      }
      // 앞면
      let ym = aX < ro ? rimY + Math.sqrt(ro * ro - X * X) * TILT * s - 0.6 : -1; py = -1;
      for (let k = 0; k <= steps; k++) {
        const q = R[k]; if (q <= aX) { py = -1; continue; }
        const z = Math.sqrt(q * q - X * X), y = oy - (Y[k] * UP - z * TILT) * s;
        if (y <= ym) { py = y; continue; }
        const l = 1 / Math.sqrt(1 + D[k] * D[k]);
        span(Math.max(py < 0 ? oy - Y[k] * UP * s : py, ym), y, shade(X / q * l, -D[k] * l, z / q * l, X / q, Y[k], false, 0.72 + 0.28 * smooth(-4, 14, Y[k]))); ym = y; py = y;
      }
      // 위아래 끝 픽셀을 부드럽게
      if (hi >= 0) {
        const a = lo | 0, b = Math.min(Hh - 1, Math.ceil(hi)), ia = a * W + x, ib = b * W + x;
        px[ia] = (px[ia] & 0xffffff) | ((255 * (1 - (lo - a) * 0.8)) << 24); px[ib] = (px[ib] & 0xffffff) | ((255 * clamp(1 - (b - hi), 0.15, 1)) << 24);
        if (aX > mr - 1.2 / s) for (let y = a; y <= b; y++) px[y * W + x] = (px[y * W + x] & 0xffffff) | (130 << 24);
      }
    }
    this.g.putImageData(this.im, 0, 0); this.ox = cx; this.oy = oy; this.s = s; return this;
  }
  /* 바닥 중심을 (x,y)에 두고 크기 S 로 얹는다 */
  put(g, x, y, S, skew = 0) {
    const k = S / this.s; g.save(); g.translate(x, y); if (skew) g.transform(1, 0, skew, 1, 0, 0); g.imageSmoothingQuality = 'high';
    g.drawImage(this.cv, -this.ox * k, -this.oy * k, this.w * k, this.h * k); g.restore();
  }
}
/* 옆모습 윤곽선 경로 */
function outline(g, r, H, x, y, S) {
  g.beginPath();
  for (let i = 0; i < ROWS; i++) g.lineTo(x - r[i] * S, y - H * i / (ROWS - 1) * UP * S);
  g.ellipse(x, y - H * UP * S, r[ROWS - 1] * S, r[ROWS - 1] * TILT * S, 0, Math.PI, TAU);
  for (let i = ROWS - 1; i >= 0; i--) g.lineTo(x + r[i] * S, y - H * i / (ROWS - 1) * UP * S);
  g.ellipse(x, y, r[0] * S, r[0] * TILT * S, 0, 0, Math.PI); g.closePath();
}
const maxOf = (r) => { let m = 0; for (const v of r) if (v > m) m = v; return m; };
const stillPainter = new PotPainter();
/* 정지 그림 한 장을 캔버스 가운데 바닥에 맞춘다 */
function stillPot(cv, o, pad = 6) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, mr = maxOf(o.r), foot = o.r[0] * TILT;
  const S = Math.min((W - pad * 2) / (mr * 2), (H - pad * 2) / (o.H * UP + o.r[ROWS - 1] * TILT + foot), o.maxS || 9);
  g.clearRect(0, 0, W, H); const y = H - pad - foot * S;
  g.fillStyle = 'rgba(8,24,22,.32)'; g.beginPath(); g.ellipse(W / 2 + 2, y + 2, o.r[0] * S * 1.12, foot * S * 1.25, 0, 0, TAU); g.fill();
  if (o.flat) { outline(g, o.r, o.H, W / 2, y, S); g.fillStyle = o.flat; g.fill(); } else stillPainter.paint({ ...o, s: S * 1.25 }).put(g, W / 2, y, S);
}
