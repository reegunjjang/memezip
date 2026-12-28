'use strict';
const C = { jade: '#9fcbbb', deep: '#1f5b50', mat: '#24594f', ink: '#1b2a2b', paper: '#fbfcf8', cobalt: '#1c46a5', red: '#cf2f2a', brass: '#e2ad43', wood: '#8f5f39', dark: '#5b3922', steel: '#cfd9da' };
const SIGN = '"Shop Sign","Do Hyeon",sans-serif', BODY = '"Shop Text","IBM Plex Sans KR","Noto Sans CJK KR",sans-serif';
const TAU = Math.PI * 2, RAD = Math.PI / 180;

/* ---------- 사람들 (SVG) ---------- */
const FACES = [
  { skin: '#f0c9a4', cloth: '#d9695a', hair: '#b9bfc0', back: '<g fill="#b9bfc0"><circle cx="34" cy="40" r="14"/><circle cx="46" cy="26" r="14"/><circle cx="62" cy="21" r="14"/><circle cx="77" cy="28" r="14"/><circle cx="87" cy="42" r="13"/><circle cx="30" cy="55" r="10"/><circle cx="90" cy="56" r="10"/></g>', front: '<g fill="none" stroke="#8b5a2c" stroke-width="2.5"><circle cx="48" cy="58" r="9"/><circle cx="72" cy="58" r="9"/><path d="M57 57h6"/></g>', brow: '#9aa1a2' },
  { skin: '#f2c8a0', cloth: '#f6f3e6', hair: '#3b2a22', back: '<path d="M29 62C25 24 95 24 91 62Z" fill="#3b2a22"/>', front: '<path d="M29 45C36 16 84 16 91 45C72 34 48 34 29 45Z" fill="#cf2f2a"/><path d="M88 41l15-4-6 9 7 7-16-3Z" fill="#cf2f2a"/><g fill="#fff"><circle cx="45" cy="32" r="2.4"/><circle cx="60" cy="28" r="2.4"/><circle cx="75" cy="32" r="2.4"/></g>', brow: '#3b2a22', apron: '#cf2f2a' },
  { skin: '#f6d3b3', cloth: '#263a63', hair: '#1f1d20', back: '<path d="M28 64C22 18 98 18 92 64Z" fill="#1f1d20"/>', front: '<path d="M30 50C30 20 90 20 90 50C80 44 70 48 60 45C50 48 40 44 30 50Z" fill="#1f1d20"/><g fill="none" stroke="#26343a" stroke-width="3"><circle cx="48" cy="59" r="10"/><circle cx="72" cy="59" r="10"/><path d="M58 58h4"/></g>', brow: 'none', collar: '#fff' },
  { skin: '#e2b68c', cloth: '#2f5277', hair: '#8b9091', back: '<path d="M31 62C28 34 92 34 89 62Z" fill="#8b9091"/>', front: '<path d="M30 40C32 14 88 14 90 40Z" fill="#23405f"/><path d="M26 41C42 34 78 34 94 41C82 50 38 50 26 41Z" fill="#162a41"/><path d="M60 21l4 7-4 6-4-6Z" fill="#e2ad43"/><path d="M47 73Q60 66 73 73Q60 78 47 73Z" fill="#8b9091"/>', brow: '#8b9091', collar: '#c9dbe8' },
  { skin: '#f3cba6', cloth: '#5d6b77', hair: '#3a2a20', back: '<path d="M30 60C26 24 94 22 90 60Z" fill="#3a2a20"/>', front: '<path d="M30 48C28 26 46 18 60 22C70 12 94 26 90 50C84 38 76 40 72 36C62 44 44 36 30 48Z" fill="#3a2a20"/><path d="M52 18l-3-9 9 8Z" fill="#3a2a20"/><path d="M92 56q7 9 1 12q-6-2-1-12Z" fill="#67b5d8"/>', brow: '#3a2a20', collar: '#fff', tie: '#cf2f2a' },
  { skin: '#f0bf98', cloth: '#f3f6f2', hair: '#4a352a', back: '', front: '<path d="M29 49C28 22 92 22 91 49C80 42 40 42 29 49Z" fill="#fff8e8"/><path d="M31 43Q60 34 89 43" fill="none" stroke="#e3a89a" stroke-width="3"/><g fill="#fff8e8" stroke="#d9cdb2" stroke-width="2"><circle cx="25" cy="42" r="12"/><circle cx="95" cy="42" r="12"/></g><g fill="none" stroke="#d9cdb2" stroke-width="2.5"><path d="M20 42a5 5 0 1 1 6 5"/><path d="M100 42a5 5 0 1 0-6 5"/></g><g fill="#ea9080" opacity=".55"><circle cx="42" cy="68" r="6"/><circle cx="78" cy="68" r="6"/></g>', brow: '#4a352a' },
  { skin: '#e9bd92', cloth: '#fbfcf8', hair: '#26211f', back: '<path d="M31 62C29 30 91 30 89 62Z" fill="#26211f"/>', front: '<path d="M31 45C24 14 58 8 86 18C98 24 92 40 88 46C78 32 50 34 31 45Z" fill="#26211f"/><path d="M42 24Q60 15 82 24" stroke="#5a504b" stroke-width="3" fill="none"/><path d="M60 71C52 68 46 71 43 76C52 79 57 76 60 74C63 76 68 79 77 76C74 71 68 68 60 71Z" fill="#26211f"/>', brow: '#26211f', collar: '#9fcbbb' },
  { skin: '#eac09a', cloth: '#2c7a68', hair: '#2b2522', back: '<path d="M31 62C28 30 92 30 89 62Z" fill="#2b2522"/>', front: '<path d="M31 42C30 14 90 14 89 42Z" fill="#e8862e"/><path d="M58 41C76 34 96 36 103 43C92 50 72 48 58 47Z" fill="#b9601a"/><path d="M50 24h20v9H50Z" fill="#fff"/>', brow: '#2b2522', stripe: '#f2e14c' },
  { skin: '#dba878', cloth: '#e0457a', hair: '#4b3b33', back: '<path d="M30 62C26 26 94 26 90 62Z" fill="#4b3b33"/>', front: '<path d="M30 42C40 28 80 28 90 42Z" fill="#1d8f9c"/><path d="M22 45C40 34 80 34 98 45C86 50 34 50 22 45Z" fill="#14707b"/><path d="M36 53h48q2 16-12 16q-9 0-12-9q-3 9-12 9q-14 0-12-16Z" fill="#20282d"/><path d="M42 57l8 0-5 7Z" fill="#6b8792"/>', brow: 'none', collar: '#ffd34d' },
  { skin: '#f4cdac', cloth: '#e8c257', hair: '#5a3a28', back: '<path d="M27 82C20 18 100 18 93 82C88 88 32 88 27 82Z" fill="#5a3a28"/>', front: '<path d="M30 54C28 22 92 22 90 54C84 42 76 36 66 34C56 42 42 44 30 54Z" fill="#5a3a28"/><path d="M36 38l13-7 2 5-13 7Z" fill="#cf2f2a"/>', brow: '#5a3a28', collar: '#fff' },
];
const MASTER = { skin: '#efc39b', cloth: '#fbfcf8', hair: '#eef1ef', back: '<g fill="#eef1ef"><circle cx="30" cy="54" r="11"/><circle cx="90" cy="54" r="11"/><circle cx="32" cy="42" r="9"/><circle cx="88" cy="42" r="9"/></g>', front: '<path d="M46 42q12-6 24-1" stroke="#fbe3cb" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M29 46L92 49" stroke="#3b2b20" stroke-width="3.5"/><g><circle cx="73" cy="59" r="15" fill="#20282b"/><circle cx="73" cy="59" r="12" fill="#e2ad43"/><circle cx="73" cy="59" r="9" fill="#bfe6ee"/><circle cx="73" cy="59" r="4.6" fill="#1b2a2b"/><path d="M67 56q2-4 6-4" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></g><path d="M60 74C50 69 41 73 37 80C49 84 56 81 60 78C64 81 71 84 83 80C79 73 70 69 60 74Z" fill="#fff"/>', brow: '#fff', apron: '#7d5231' };
function person(f, mood = 'wait') {
  const mouth = { wait: '<path d="M53 82h14"/>', happy: '<path d="M50 80q10 12 20 0"/>', sad: '<path d="M51 86q9-9 18 0"/>' }[mood];
  const eyes = mood === 'happy' ? '<path d="M43 59q5-6 10 0M67 59q5-6 10 0" fill="none" stroke="#1b2a2b" stroke-width="3" stroke-linecap="round"/>' : '<circle cx="48" cy="59" r="3.2" fill="#1b2a2b"/><circle cx="72" cy="59" r="3.2" fill="#1b2a2b"/>';
  const b = mood === 'sad' ? 'M41 51l12-4M79 51l-12-4' : 'M42 49q6-3 11 0M67 49q5-3 11 0';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">${f.back}
<path d="M12 120C13 98 36 93 50 92H70C84 93 107 98 108 120Z" fill="${f.cloth}"/>${f.apron ? `<path d="M38 94l6 26h32l6-26-8-2-4 12H50l-4-12Z" fill="${f.apron}"/>` : ''}${f.stripe ? `<path d="M30 96l6 24h8l-6-26ZM90 96l-6 24h-8l6-26Z" fill="${f.stripe}"/>` : ''}
<path d="M50 84h20v11q-10 9-20 0Z" fill="${f.skin}"/><path d="M50 90q10 7 20 0v3q-10 8-20 1Z" fill="#000" opacity=".12"/>${f.collar ? `<path d="M48 91l12 13-14 6-6-17ZM72 91l-12 13 14 6 6-17Z" fill="${f.collar}"/>` : ''}${f.tie ? `<path d="M57 103h6l3 17H54Z" fill="${f.tie}"/>` : ''}
<circle cx="30" cy="62" r="6.5" fill="${f.skin}"/><circle cx="90" cy="62" r="6.5" fill="${f.skin}"/><path d="M31 52C31 28 89 28 89 52C90 78 78 93 60 93C42 93 30 78 31 52Z" fill="${f.skin}"/>
${eyes}<path d="${b}" fill="none" stroke="${f.brow}" stroke-width="3.4" stroke-linecap="round"/><path d="M59 63q-4 7 2 7" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="2.4" stroke-linecap="round"/>
<g fill="none" stroke="#7d2f28" stroke-width="3" stroke-linecap="round">${mouth}</g>${f.front}</svg>`;
}

/* ---------- 시계 벽에 걸린 시계 (SVG) ---------- */
const CASE = ['#c9a14a', '#cf2f2a', '#1c46a5', '#8f5f39', '#8c9aa0', '#2f8f7d', '#fbfcf8', '#e8862e', '#3c4b50', '#5b3922'];
function wallClock(i, stage, locked) {
  const col = CASE[i], m = stage.hand.mirror ? -1 : 1;
  const num = stage.hand.dial === 'dots' ? '' : [12, 3, 6, 9].map((n, k) => {
    const a = k * 90 * m * RAD; const t = stage.hand.dial === 'roman' ? ['XII', 'III', 'VI', 'IX'][k] : n;
    return `<text x="${60 + Math.sin(a) * 25}" y="${66 - Math.cos(a) * 25 + 4.5}">${t}</text>`;
  }).join('');
  const ticks = Array.from({ length: 12 }, (_, k) => k % 3 === 0 && stage.hand.dial !== 'dots' ? '' : `<path d="M60 ${stage.hand.dial === 'dots' ? 34 : 33}v4" transform="rotate(${k * 30} 60 66)"/>`).join('');
  const body = stage.type === 'wrist'
    ? `<path d="M43 4h34l3 34H40ZM40 94h40l-3 34H43Z" fill="${i === 8 ? '#d85b2a' : '#6d4427'}"/><path d="M48 8v26M72 8v26M48 98v26M72 98v26" stroke="#fff" stroke-opacity=".45" stroke-dasharray="3 3" stroke-width="1.4"/><rect x="101" y="60" width="8" height="12" rx="2" fill="${col}"/>`
    : stage.type === 'alarm'
      ? `<path d="M34 104l-9 16M86 104l9 16" stroke="#3c4b50" stroke-width="7" stroke-linecap="round"/><path d="M60 24V12M50 12h20" stroke="#3c4b50" stroke-width="5" stroke-linecap="round"/><path d="M14 38A24 24 0 0 1 49 18ZM106 38A24 24 0 0 0 71 18Z" fill="${C.brass}" stroke="#a87320" stroke-width="2"/>`
      : `<path d="M60 4v18" stroke="#6b7476" stroke-width="3"/><circle cx="60" cy="5" r="4" fill="#6b7476"/>`;
  return `<svg viewBox="0 0 120 132" aria-hidden="true"><ellipse cx="64" cy="72" rx="45" ry="44" fill="#0d3a33" opacity=".2"/>${body}
<circle cx="60" cy="66" r="44" fill="${col}"/><circle cx="60" cy="66" r="44" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="2"/><circle cx="60" cy="66" r="36" fill="${locked ? '#dfe7e2' : '#fff'}"/>
<g stroke="#1b2a2b" stroke-width="2.4" stroke-linecap="round">${ticks}</g><g font-family="Shop Sign" font-size="13" text-anchor="middle" fill="#1b2a2b">${num}</g>
<g stroke-linecap="round" fill="none"><path class="hh" d="M60 69V49" stroke="#1c46a5" stroke-width="5"/><path class="mh" d="M60 70V39" stroke="#1c46a5" stroke-width="3.2"/><path class="sh" d="M60 74V36" stroke="#cf2f2a" stroke-width="1.6"/></g><circle cx="60" cy="66" r="3.4" fill="#1b2a2b"/>${locked ? '<path d="M37 45q14-14 32-12q-22 6-32 12Z" fill="#fff" opacity=".8"/>' : ''}</svg>`;
}

/* ---------- 캔버스 그림 ---------- */
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
function gearPath(g, t, broken) {
  const r = rOf(t), ro = r + TOOTH - 0.8, ri = r - TOOTH + 0.4, step = TAU / t;
  g.beginPath();
  for (let i = 0; i < t; i++) {
    const a = i * step, gone = broken && (i === 0 || i === 1 || i === t - 1);
    const o = gone ? ri + (i === 0 ? -1 : 2.5) : ro;
    g.lineTo(Math.cos(a - step * 0.31) * ri, Math.sin(a - step * 0.31) * ri);
    g.lineTo(Math.cos(a - step * 0.23) * (gone ? ri : r), Math.sin(a - step * 0.23) * (gone ? ri : r));
    g.lineTo(Math.cos(a - step * 0.12) * o, Math.sin(a - step * 0.12) * o);
    g.lineTo(Math.cos(a + step * 0.12) * (gone ? o + 2 : o), Math.sin(a + step * 0.12) * (gone ? o + 2 : o));
    g.lineTo(Math.cos(a + step * 0.23) * (gone ? ri : r), Math.sin(a + step * 0.23) * (gone ? ri : r));
    g.lineTo(Math.cos(a + step * 0.31) * ri, Math.sin(a + step * 0.31) * ri);
  }
  g.closePath();
}
const METAL = { brass: ['#ffe39b', '#dfa63a', '#8a5714'], drive: ['#7fa2ea', '#2a55b8', '#122d6b'], out: ['#f59a8d', '#cf3a33', '#74130f'] };
let hubSize = 14.5;                      // 작은 화면에서는 잇수 글자를 키운다
const sprites = new Map();
function gearSprite(t, kind, broken) {
  const key = `${t}${kind}${broken}`;
  if (sprites.has(key)) return sprites.get(key);
  const half = rOf(t) + TOOTH + 4, q = 2, cv = document.createElement('canvas');
  cv.width = cv.height = Math.ceil(half * 2 * q);
  const g = cv.getContext('2d'), [hi, mid, lo] = METAL[kind];
  g.scale(q, q); g.translate(half, half);
  const r = rOf(t);
  gearPath(g, t, broken);
  if (r > 36) { // 바퀴살 구멍
    const n = r > 58 ? 5 : 4, a1 = r - TOOTH - 8, a0 = 21;
    for (let i = 0; i < n; i++) {
      const s = (i / n) * TAU, e = ((i + 1) / n) * TAU, p0 = 5.5 / a0, p1 = 5.5 / a1;
      g.moveTo(Math.cos(s + p0) * a0, Math.sin(s + p0) * a0);
      g.arc(0, 0, a1, s + p1, e - p1); g.arc(0, 0, a0, e - p0, s + p0, true); g.closePath();
    }
  }
  const lg = g.createLinearGradient(-r, -r, r, r); lg.addColorStop(0, hi); lg.addColorStop(0.5, mid); lg.addColorStop(1, mid);
  g.fillStyle = lg; g.fill('evenodd'); g.strokeStyle = lo; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke();
  circle(g, 0, 0, r - TOOTH - 3.5); g.strokeStyle = hi; g.globalAlpha = 0.65; g.lineWidth = 1.4; g.stroke(); g.globalAlpha = 1;
  if (broken) { g.strokeStyle = lo; g.lineWidth = 2; g.beginPath(); g.moveTo(r - TOOTH, 0); g.lineTo(r - 14, 3); g.lineTo(r - 18, -2); g.stroke(); }
  const out = { cv, half }; sprites.set(key, out); return out;
}
function drawGear(g, x, y, angle, t, kind, broken, scale = 1, lift = 0) {
  const s = gearSprite(t, kind, broken), w = s.half * 2 * scale;
  g.fillStyle = `rgba(16,34,36,${lift ? 0.26 : 0.3})`; circle(g, x + 3 + lift, y + 5 + lift * 1.6, (rOf(t) + 2) * scale); g.fill();
  g.save(); g.translate(x, y); g.rotate(angle); g.drawImage(s.cv, -w / 2, -w / 2, w, w); g.restore();
  const hub = Math.max(12.5 * Math.min(1, scale + 0.3), Math.min(hubSize * (0.45 + 0.55 * scale), (rOf(t) - TOOTH) * scale * 0.95));
  circle(g, x, y, hub); g.fillStyle = '#fffdf3'; g.fill(); g.strokeStyle = METAL[kind][2]; g.lineWidth = 1.8; g.stroke();
  g.fillStyle = C.ink; g.font = `${Math.round(hub * 1.25)}px ${SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1);
}
function screw(g, x, y, a) {
  circle(g, x, y, 9); g.fillStyle = '#2b55b5'; g.fill(); g.strokeStyle = '#142e6c'; g.lineWidth = 1.5; g.stroke();
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#0f2352'; g.fillRect(-7, -1.4, 14, 2.8); g.restore();
}
/* 시계 케이스: 손목 / 벽 / 알람 */
function drawCase(g, type, idx, cy, R) {
  const cx = 360, col = CASE[idx % 10];
  if (type === 'wrist') {
    g.fillStyle = idx === 8 ? '#d85b2a' : '#6d4427';
    g.beginPath(); g.roundRect(cx - 128, cy - R - 60, 256, R * 2 + 120, 26); g.fill();
    g.strokeStyle = 'rgba(255,240,210,.55)'; g.setLineDash([9, 8]); g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 108, cy - R - 60); g.lineTo(cx - 108, cy + R + 60); g.moveTo(cx + 108, cy - R - 60); g.lineTo(cx + 108, cy + R + 60); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#a7b3b5'; g.beginPath(); g.roundRect(cx + R + 8, cy - 24, 30, 48, 6); g.fill();
    g.strokeStyle = '#6d7a7d'; g.lineWidth = 2; for (let y = -16; y <= 16; y += 8) { g.beginPath(); g.moveTo(cx + R + 18, cy + y); g.lineTo(cx + R + 38, cy + y); g.stroke(); }
  }
  if (type === 'alarm') {
    g.strokeStyle = '#33434a'; g.lineWidth = 22; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * R * 0.62, cy + R * 0.76); g.lineTo(cx + s * R * 0.84, cy + R * 1.0); g.stroke(); }
    for (const s of [-1, 1]) {
      g.save(); g.translate(cx + s * R * 0.74, cy - R * 0.74); g.rotate(s * 45 * RAD);
      g.beginPath(); g.arc(0, 10, 72, Math.PI, 0); g.closePath(); g.fillStyle = C.brass; g.fill(); g.strokeStyle = '#9a6a1d'; g.lineWidth = 3; g.stroke();
      g.strokeStyle = '#fff0b8'; g.lineWidth = 7; g.beginPath(); g.arc(0, 10, 54, Math.PI * 1.15, Math.PI * 1.45); g.stroke(); g.restore();
    }
    g.lineCap = 'butt';
  }
  circle(g, cx + 5, cy + 9, R + 15); g.fillStyle = 'rgba(8,30,27,.35)'; g.fill();
  const edge = type === 'wrist' ? (idx === 0 ? '#d3aa50' : '#a7b3b5') : col;
  circle(g, cx, cy, R + 15); g.fillStyle = edge; g.fill();
  circle(g, cx, cy, R + 13); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3; g.stroke();
  circle(g, cx, cy, R + 1); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.stroke();
}
function drawPlate(g, cy, R) {
  const cx = 360, cg = g.createConicGradient(0.6, cx, cy);
  ['#dfe7e7', '#bccacc', '#e9efee', '#b8c6c9', '#dde6e6', '#c1cdd0', '#dfe7e7'].forEach((c, i, a) => cg.addColorStop(i / (a.length - 1), c));
  circle(g, cx, cy, R); g.fillStyle = cg; g.fill();
  g.save(); circle(g, cx, cy, R - 6); g.clip(); g.lineWidth = 1.2;
  for (let y = -R; y < R; y += 25) for (let x = -R; x < R; x += 25) { circle(g, cx + x + (Math.round(y / 25) % 2 ? 12 : 0), cy + y, 14); g.strokeStyle = 'rgba(255,255,255,.34)'; g.stroke(); }
  g.restore();
  for (let i = 0; i < 4; i++) { const a = (45 + i * 90) * RAD; screw(g, cx + Math.cos(a) * (R - 16), cy + Math.sin(a) * (R - 16), a * 2.3); }
}
function drawJewel(g, x, y, lit) {
  circle(g, x, y, 15); g.fillStyle = '#e8bb57'; g.fill(); g.strokeStyle = '#8a5714'; g.lineWidth = 1.6; g.stroke();
  circle(g, x, y, 10.5); g.fillStyle = lit ? '#ff5b78' : '#d9264a'; g.fill();
  circle(g, x, y, 4); g.fillStyle = '#4d0716'; g.fill();
  circle(g, x - 4, y - 5, 2.4); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill();
}
function tag(g, text, x, y, bg) {
  const f = hubSize > 15 ? 22 : 19;
  g.font = `700 ${f}px ${BODY}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width + 18; x = Math.max(w / 2 + 6, Math.min(714 - w / 2, x));
  g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - 15, w, 30, 6); g.fill(); g.fillStyle = '#fff'; g.fillText(text, x, y + 1);
}
/* 태엽 */
const GAUGE = { a0: 140, sweep: 260, max: 1.08, r: 226 };
const gaugeAngle = (t) => (GAUGE.a0 + (Math.min(t, GAUGE.max) / GAUGE.max) * GAUGE.sweep) * RAD;
function drawSpring(g, cy, t, zone, keyAngle, snapped, label) {
  const cx = 360;
  const arc = (a, b, col, w) => { g.beginPath(); g.arc(cx, cy, GAUGE.r, gaugeAngle(a), gaugeAngle(b)); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  arc(0, GAUGE.max, '#22363a', 46); arc(0.004, GAUGE.max - 0.004, '#fbfcf8', 40); arc(1, GAUGE.max - 0.004, C.red, 40); arc(zone[0], zone[1], '#22a07f', 40);
  for (let i = 0; i <= 20; i++) { const a = gaugeAngle(i / 20), l = i % 5 ? 10 : 20; g.beginPath(); g.moveTo(cx + Math.cos(a) * 206, cy + Math.sin(a) * 206); g.lineTo(cx + Math.cos(a) * (206 + l), cy + Math.sin(a) * (206 + l)); g.strokeStyle = C.ink; g.lineWidth = i % 5 ? 2 : 3.5; g.stroke(); }
  const zm = gaugeAngle((zone[0] + zone[1]) / 2); tag(g, '적정', cx + Math.cos(zm) * 176, cy + Math.sin(zm) * 176, '#127a5f');
  const lm = gaugeAngle(1.04); tag(g, '끊어짐', cx + Math.cos(lm) * 170, cy + Math.sin(lm) * 170 + 26, C.red);
  // 태엽통
  circle(g, cx, cy, 140); g.fillStyle = '#c98f31'; g.fill(); g.strokeStyle = '#7c4f12'; g.lineWidth = 3; g.stroke(); circle(g, cx, cy, 128); g.fillStyle = '#3a4a4d'; g.fill();
  const u = Math.min(1, t), turns = 4 + u * 5.5, outer = 122 - u * 46;
  for (const [col, w, o] of [['rgba(0,0,0,.35)', 5, 2], ['#b9cdd6', 4, 0]]) {
    g.beginPath();
    const n = 260;
    for (let i = 0; i <= n; i++) { const k = i / n; if (snapped && k > 0.42 && k < 0.5) { g.moveTo(cx, cy); continue; } const a = keyAngle + k * turns * TAU, r = 26 + (outer - 26) * k; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r + o; if (i === 0 || (snapped && k <= 0.51 && k > 0.499)) g.moveTo(x, y); else g.lineTo(x, y); }
    if (!snapped) { const a = keyAngle + turns * TAU; g.quadraticCurveTo(cx + Math.cos(a + 0.5) * (outer + 8), cy + Math.sin(a + 0.5) * (outer + 8) + o, cx + Math.cos(a + 0.9) * 126, cy + Math.sin(a + 0.9) * 126 + o); }
    g.strokeStyle = col; g.lineWidth = w; g.stroke();
  }
  // 열쇠
  g.save(); g.translate(cx, cy); g.rotate(keyAngle);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(-46, 8, 40, 25, 0, 0, TAU); g.ellipse(54, 8, 40, 25, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(-48, 0, 40, 25, 0, 0, TAU); g.moveTo(-32, 0); g.ellipse(-52, 0, 20, 11, 0, 0, TAU, true); g.moveTo(88, 0); g.ellipse(48, 0, 40, 25, 0, 0, TAU); g.moveTo(72, 0); g.ellipse(52, 0, 20, 11, 0, 0, TAU, true);
  g.fillStyle = '#f0c25a'; g.fill('evenodd'); g.strokeStyle = '#7c4f12'; g.lineWidth = 3; g.stroke(); circle(g, 0, 0, 23); g.fillStyle = '#f0c25a'; g.fill(); g.stroke(); g.fillStyle = '#7c4f12'; g.fillRect(-7, -7, 14, 14); g.restore();
  // 바늘
  const a = gaugeAngle(t); g.save(); g.translate(cx, cy); g.rotate(a); g.beginPath(); g.moveTo(256, 0); g.lineTo(192, -11); g.lineTo(192, 11); g.closePath(); g.fillStyle = C.ink; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.restore();
  if (label) tag(g, label, cx, cy + 214, C.cobalt);
}
/* 문자판 */
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
function drawDial(g, cy, R, hand) {
  const cx = 360, m = hand.mirror ? -1 : 1, tilt = (hand.tilt || 0) * RAD;
  circle(g, cx, cy, R); g.fillStyle = '#fdfefb'; g.fill();
  circle(g, cx, cy, R - 8); g.strokeStyle = 'rgba(27,42,43,.16)'; g.lineWidth = 2; g.stroke();
  for (let i = 0; i < 60; i++) { const a = i * 6 * RAD + tilt, big = i % 5 === 0, l = big ? 20 : 9; g.beginPath(); g.moveTo(cx + Math.sin(a) * (R - 12), cy - Math.cos(a) * (R - 12)); g.lineTo(cx + Math.sin(a) * (R - 12 - l), cy - Math.cos(a) * (R - 12 - l)); g.strokeStyle = C.ink; g.lineWidth = big ? 6 : 2; g.stroke(); }
  g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = i * 30 * RAD * m + tilt, r = R - 60;
    const x = cx + Math.sin(a) * r, y = cy - Math.cos(a) * r;
    if (hand.dial === 'dots') { if (i % 3 === 0) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = i === 0 ? C.red : C.ink; g.beginPath(); if (i === 0) { g.moveTo(-16, -18); g.lineTo(16, -18); g.lineTo(0, 16); } else g.roundRect(-5, -18, 10, 36, 3); g.fill(); g.restore(); } g.fillStyle = C.ink; continue; }
    g.font = `${hand.dial === 'roman' ? 36 : 46}px ${SIGN}`; g.save(); g.translate(x, y); g.rotate(tilt); g.fillText(hand.dial === 'roman' ? ROMAN[i] : i || 12, 0, 2); g.restore();
  }
}
function drawHand(g, cy, deg, len, w, col, knob, active) {
  g.save(); g.translate(360, cy); g.rotate(deg * RAD);
  const shape = () => { g.beginPath(); g.moveTo(-w / 2, 26); g.lineTo(-w * 0.62, -len * 0.62); g.lineTo(0, -len); g.lineTo(w * 0.62, -len * 0.62); g.lineTo(w / 2, 26); g.closePath(); };
  const c = Math.cos(deg * RAD), n = Math.sin(deg * RAD);
  g.save(); g.translate(3 * c + 6 * n, 6 * c - 3 * n); shape(); g.fillStyle = 'rgba(10,25,40,.18)'; g.fill(); g.restore();
  shape(); g.fillStyle = col; g.fill();
  if (knob) { g.translate(0, -len * 0.66); g.rotate(-deg * RAD); circle(g, 0, 0, 23); g.fillStyle = active ? '#ffd45c' : '#fffdf3'; g.fill(); g.strokeStyle = col; g.lineWidth = 4; g.stroke(); g.fillStyle = C.ink; g.font = `25px ${SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(knob, 0, 1); }
  g.restore();
}
