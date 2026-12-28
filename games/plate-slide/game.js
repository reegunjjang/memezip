"use strict";
(() => {
const $ = id => document.getElementById(id);
const cv = $("game"), ctx = cv.getContext("2d");

const W = 600, H = 1300;
const T = { l: 60, r: 540, top: 170, bot: 1240 };
const START = { x: 300, y: 1130 };
const G = 900, DMAX = 1600, PULL = 500, MAXANG = 0.6;

const ITEMS = {
  plate: { name: "앞접시", r: 42, mu: 1.0 },
  cup:   { name: "물컵",   r: 34, mu: 1.12 },
  salt:  { name: "소금통", r: 27, mu: 0.9 },
  towel: { name: "물수건", r: 40, mu: 1.45 },
  kimchi:{ name: "김치 종지", r: 36, mu: 1.2 },
  bottle:{ name: "물병",   r: 33, mu: 1.3 },
};
const SURF = {
  wood:  { name: "나무",     mu: 1.0,  hint: "보통" },
  vinyl: { name: "비닐보",   mu: 1.35, hint: "뻑뻑" },
  steel: { name: "스테인리스", mu: 0.68, hint: "쭉 미끄럼" },
};
// zones: [surface, lower y edge of the zone]; listed from the far end to my seat
const ROUNDS = [
  { item: "plate", zones: [["wood", T.bot]], tx: 300, ty: 480, obs: [], say: "저기요, 앞접시 하나만요!" },
  { item: "cup",   zones: [["vinyl", T.bot]], tx: 390, ty: 520, obs: [], say: "목 타요, 물 좀…" },
  { item: "salt",  zones: [["steel", T.bot]], tx: 220, ty: 350, obs: [], say: "소금 좀 넘겨 줄래요?" },
  { item: "towel", zones: [["vinyl", T.bot]], tx: 300, ty: 430, obs: [["kimchi", 215, 760]], say: "앗, 국물 튀었어요!" },
  { item: "plate", zones: [["steel", T.bot]], tx: 180, ty: 300, obs: [["bottle", 315, 700]], say: "접시 하나 더요!" },
  { item: "cup",   zones: [["vinyl", 500], ["steel", 850], ["wood", T.bot]], tx: 400, ty: 330, obs: [["kimchi", 255, 660]], say: "물 한 잔 더 가능?" },
  { item: "salt",  zones: [["steel", 420], ["vinyl", 760], ["steel", T.bot]], tx: 300, ty: 235, obs: [["bottle", 200, 600], ["kimchi", 405, 500]], say: "마지막! 끝에서 받을게요" },
];

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
const BEST = "memezip.plate-slide.best", MUTE = "memezip.plate-slide.mute";
const readBest = () => { const n = parseInt(store.get(BEST), 10); return n >= 0 && n <= 700 ? n : null; };

let phase = "intro", ri = 0, total = 0, scores = [], bodies = [], me = null;
let power = 0, angle = 0, drag = null, charging = 0, msg = null, shake = 0, wait = 0, hit = false, lost = 0;

/* ---------- sound ---------- */
let ac = null, slideGain = null, slideFilter = null, muted = store.get(MUTE) === "1", master = null, noiseBuf = null;
function audio() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ac = new C();
    master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    slideFilter = ac.createBiquadFilter(); slideFilter.type = "bandpass"; slideFilter.Q.value = 0.8;
    slideGain = ac.createGain(); slideGain.gain.value = 0;
    src.connect(slideFilter).connect(slideGain).connect(master); src.start();
  }
  if (ac.state !== "running") ac.resume().catch(() => {});
}
function tone(f, dur, type = "sine", vol = 0.2, delay = 0, to = 0) {
  if (!ac || muted) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur);
}
function crash(delay) {
  if (!ac || muted) return;
  const t = ac.currentTime + delay, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
  s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = 1800;
  g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 0.4);
  [2100, 2900, 3700].forEach((q, i) => tone(q, 0.12, "triangle", 0.08, delay + i * 0.05));
}
function slideSound(speed, surf) {
  if (!slideGain) return;
  slideFilter.frequency.value = surf === "steel" ? 3200 : surf === "vinyl" ? 600 : 1200;
  slideGain.gain.setTargetAtTime(Math.min(0.22, speed / 6000), ac.currentTime, 0.03);
}
function setMute(m) {
  muted = m; store.set(MUTE, m ? "1" : "0");
  if (master) master.gain.value = m ? 0 : 1;
  const b = $("mute"); b.textContent = m ? "🔇" : "🔊";
  b.setAttribute("aria-pressed", String(m)); b.setAttribute("aria-label", m ? "소리 켜기" : "소리 끄기");
}

/* ---------- game flow ---------- */
const surfAt = y => (ROUNDS[ri].zones.find(z => y <= z[1]) || ROUNDS[ri].zones.at(-1))[0];
function body(kind, x, y) { return { kind, x, y, vx: 0, vy: 0, r: ITEMS[kind].r, mu: ITEMS[kind].mu, fall: 0, gone: false }; }
function setRound(i) {
  ri = i;
  const R = ROUNDS[i];
  me = body(R.item, START.x, START.y);
  bodies = [me, ...R.obs.map(o => body(...o))];
  power = 0; angle = 0; drag = null; charging = 0; msg = null; hit = false; lost = 0; wait = 0; shake = 0;
  phase = "aim";
  const surfs = [...R.zones].reverse().map(z => `${SURF[z[0]].name}(${SURF[z[0]].hint})`).join(" → ");
  $("mission").innerHTML = `<b>${ITEMS[R.item].name}</b> 배달 · ${surfs}<br>“${R.say}”`;
  hud();
}
function hud() {
  $("round").textContent = `${ri + 1}/7`;
  $("score").textContent = total;
  const b = readBest(); $("best").textContent = b === null ? "-" : b;
}
function newGame() {
  total = 0; scores = [];
  $("intro").hidden = true; $("result").hidden = true;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  setRound(0);
}
function shoot(p, a) {
  if (phase !== "aim" || p < 0.05) { power = 0; return; }
  p = Math.min(1, p);
  const v = Math.sqrt(2 * G * DMAX * p);
  me.vx = Math.sin(a) * v; me.vy = -Math.cos(a) * v;
  power = p; angle = a; phase = "slide"; drag = null; charging = 0;
  tone(220, 0.15, "triangle", 0.2, 0, 520);
}
function finishRound() {
  const R = ROUNDS[ri];
  let s = 0, label, kind = "";
  if (me.gone) { label = me.y < T.top ? "동료 무릎에 착지…" : "바닥으로 쨍그랑!"; kind = "f"; }
  else {
    const d = Math.hypot(me.x - R.tx, me.y - R.ty);
    s = d <= 14 ? 100 : Math.max(0, Math.min(99, Math.round(100 - (d - 14) * 0.5)));
    if (s === 100) { label = "퍼펙트! 손 안 뻗어도 됨"; kind = "p"; [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.35, "sine", 0.18, i * 0.08)); }
    else {
      label = s >= 80 ? "오, 센스 있는데?" : s >= 50 ? "살짝만 일어나면 닿아요" : s > 0 ? "결국 일어나서 가져감" : me.y > R.ty ? "너무 약해요. 안 온 것과 같음" : "한참 지나쳤어요";
      tone(s >= 50 ? 620 : 240, 0.18, "triangle", 0.18);
    }
  }
  const pen = Math.min(s, lost * 20);
  s -= pen;
  if (pen) { label += ` (반찬 추락 -${pen})`; if (kind === "p") kind = ""; }
  scores.push({ s, kind }); total += s;
  msg = { text: label, sub: `+${s}점`, kind };
  phase = "done"; wait = 1.7; hud();
}
function next() {
  if (phase !== "done") return;
  if (ri < ROUNDS.length - 1) setRound(ri + 1); else showResult();
}
function gradeOf(n) {
  if (n >= 640) return ["전설의 테이블 컬러", "회식 자리 배치 1순위. 다들 당신 맞은편을 원합니다."];
  if (n >= 520) return ["앞접시 배달 장인", "팔 한 번 안 뻗고 테이블을 지배했습니다."];
  if (n >= 380) return ["눈치 빠른 총무", "가끔 일어나지만, 분위기는 안 깹니다."];
  if (n >= 200) return ["수습 배달 사원", "힘 조절은 다음 회식까지의 숙제입니다."];
  return ["테이블 위의 폭주족", "동료들이 앞접시를 직접 가지러 오기 시작했습니다."];
}
function showResult() {
  phase = "result";
  const prev = readBest(), isNew = total > (prev ?? 0);
  if (prev === null || total > prev) store.set(BEST, String(total));
  const [g, c] = gradeOf(total);
  $("grade").textContent = g; $("comment").textContent = c;
  $("total").innerHTML = `${total}<small> / 700</small>`;
  $("newbest").hidden = !isNew;
  $("rounds").innerHTML = scores.map(x => `<span class="${x.kind}">${x.s}</span>`).join("");
  $("result").hidden = false;
  $("mission").textContent = "배달 끝! 수고하셨습니다.";
  hud();
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, "triangle", 0.15, i * 0.11));
}

/* ---------- physics ---------- */
function step(dt) {
  let moving = false;
  for (const b of bodies) {
    if (b.gone) { if (b.fall < 1) { b.fall = Math.min(1, b.fall + dt * 2); b.x += b.vx * dt * 0.25; b.y += b.vy * dt * 0.25; moving = true; } continue; }
    const v = Math.hypot(b.vx, b.vy);
    if (v > 0) {
      const nv = Math.max(0, v - G * b.mu * SURF[surfAt(b.y)].mu * dt);
      const avg = (v + nv) / 2 / v;
      b.x += b.vx * avg * dt; b.y += b.vy * avg * dt;
      b.vx *= nv / v; b.vy *= nv / v;
      if (nv > 0) moving = true;
    }
    if (b.x < T.l || b.x > T.r || b.y < T.top || b.y > T.bot) {
      b.gone = true; moving = true; shake = 10;
      if (b !== me) lost++;
      tone(700, 0.3, "sine", 0.2, 0, 120); crash(0.28);
    }
  }
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const a = bodies[i], b = bodies[j];
    if (a.gone || b.gone) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, over = a.r + b.r - d;
    if (over <= 0) continue;
    const nx = dx / d, ny = dy / d, ma = a.r * a.r, mb = b.r * b.r;
    a.x -= nx * over * mb / (ma + mb); a.y -= ny * over * mb / (ma + mb);
    b.x += nx * over * ma / (ma + mb); b.y += ny * over * ma / (ma + mb);
    const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rel < 0) {
      const imp = -1.75 * rel / (1 / ma + 1 / mb);
      a.vx -= imp * nx / ma; a.vy -= imp * ny / ma;
      b.vx += imp * nx / mb; b.vy += imp * ny / mb;
      moving = true; hit = true;
      const vol = Math.min(0.25, -rel / 2500);
      tone(1500, 0.09, "triangle", vol); tone(2350, 0.07, "sine", vol * 0.7);
      shake = Math.min(8, -rel / 120);
    }
  }
  return moving;
}

/* ---------- drawing ---------- */
function circle(c, x, y, r, fill, stroke, lw) {
  c.beginPath(); c.arc(x, y, r, 0, 7);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
}
function drawItem(c, kind, x, y, r) {
  circle(c, x + 5, y + 7, r, "rgba(0,0,0,.25)");
  if (kind === "plate") {
    circle(c, x, y, r, "#fbfaf4", "#4b7a8c", 4); circle(c, x, y, r * 0.64, null, "#9fc0ca", 3); circle(c, x, y, r * 0.18, "#4b7a8c");
  } else if (kind === "cup") {
    circle(c, x, y, r, "#e8f7ff", "#5d92b5", 4); circle(c, x, y, r * 0.72, "#7cc4ee"); circle(c, x - r * 0.25, y - r * 0.25, r * 0.16, "#fff");
  } else if (kind === "salt") {
    circle(c, x, y, r, "#eceff1", "#607d8b", 4); circle(c, x, y, r * 0.66, "#90a4ae");
    for (let i = 0; i < 5; i++) circle(c, x + Math.cos(i * 1.256) * r * 0.35, y + Math.sin(i * 1.256) * r * 0.35, 3, "#263238");
  } else if (kind === "towel") {
    c.save(); c.translate(x, y); c.rotate(-0.5);
    c.fillStyle = "#fff"; c.strokeStyle = "#6fae8f"; c.lineWidth = 4;
    c.beginPath(); c.roundRect(-r, -r * 0.65, r * 2, r * 1.3, r * 0.55); c.fill(); c.stroke();
    for (const k of [-0.45, 0, 0.45]) { c.beginPath(); c.moveTo(k * r, -r * 0.55); c.lineTo(k * r, r * 0.55); c.stroke(); }
    c.restore();
  } else if (kind === "kimchi") {
    circle(c, x, y, r, "#f5f1e6", "#8d8373", 4);
    [[-.25, -.15], [.25, .05], [-.05, .3], [.1, -.3]].forEach(([a, b], i) => circle(c, x + a * r, y + b * r, r * 0.3, i % 2 ? "#d9431f" : "#e8602c"));
  } else {
    circle(c, x, y, r, "#cdeee0", "#3d8b6d", 4); circle(c, x, y, r * 0.45, "#fff", "#3d8b6d", 4);
  }
}
function drawSurface(kind, y0, y1) {
  const w = T.r - T.l;
  ctx.save(); ctx.beginPath(); ctx.rect(T.l, y0, w, y1 - y0); ctx.clip();
  if (kind === "wood") {
    ctx.fillStyle = "#b9794a"; ctx.fillRect(T.l, y0, w, y1 - y0);
    ctx.strokeStyle = "rgba(75,38,15,.35)"; ctx.lineWidth = 3;
    for (let x = T.l + 40; x < T.r; x += 60) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.bezierCurveTo(x + 14, y0 + 200, x - 14, y0 + 500, x + 6, y1); ctx.stroke(); }
  } else if (kind === "vinyl") {
    ctx.fillStyle = "#f4ead7"; ctx.fillRect(T.l, y0, w, y1 - y0);
    ctx.fillStyle = "rgba(214,86,86,.22)";
    for (let x = T.l; x < T.r; x += 80) ctx.fillRect(x, y0, 40, y1 - y0);
    for (let y = T.top; y < T.bot; y += 80) ctx.fillRect(T.l, y, w, 40);
  } else {
    const g = ctx.createLinearGradient(T.l, 0, T.r, 0);
    ["#8f9aa0", "#d7dee2", "#a7b1b7", "#e3e9ec", "#929da3"].forEach((c, i) => g.addColorStop(i / 4, c));
    ctx.fillStyle = g; ctx.fillRect(T.l, y0, w, y1 - y0);
    ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 2;
    for (let y = y0 + 30; y < y1; y += 90) { ctx.beginPath(); ctx.moveTo(T.l, y + 40); ctx.lineTo(T.r, y); ctx.stroke(); }
  }
  ctx.restore();
}
function text(c, s, x, y, size, color, weight = 800, outline) {
  c.font = `${weight} ${size}px system-ui,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif`;
  c.textAlign = "center"; c.textBaseline = "middle";
  if (outline) { c.lineJoin = "round"; c.lineWidth = 8; c.strokeStyle = outline; c.strokeText(s, x, y); }
  c.fillStyle = color; c.fillText(s, x, y);
}
function draw(time) {
  const R = ROUNDS[ri];
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0.3) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  ctx.fillStyle = "#4a3426"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#6b4a2e"; ctx.fillRect(T.l - 12, T.top - 12, T.r - T.l + 24, T.bot - T.top + 24);
  let y0 = T.top;
  for (const [k, y1] of R.zones) {
    drawSurface(k, y0, y1);
    if (R.zones.length > 1) text(ctx, SURF[k].name, T.l + 70, y1 - 24, 22, "#fff", 800, "#4a3426");
    y0 = y1;
  }
  // cushions and side diners
  for (let y = 300; y < 1100; y += 240) for (const x of [22, 578]) { circle(ctx, x, y, 34, "#7b3f35"); circle(ctx, x, y, 20, "#2f2420"); }
  // colleague at the far end
  const wave = Math.sin(time / 180) * 8;
  circle(ctx, 300, 92, 58, "#3b5a8a"); circle(ctx, 300, 76, 44, "#f3c9a0", "#7a5236", 3);
  ctx.fillStyle = "#2b1a10"; ctx.beginPath(); ctx.arc(300, 68, 46, Math.PI, 0); ctx.fill();
  const oops = me.gone, happy = phase === "done" && !oops && scores.at(-1) && scores.at(-1).s >= 80;
  text(ctx, oops ? "×  ×" : happy ? "^  ^" : "•  •", 300, 82, 24, "#2b1a10");
  circle(ctx, 300, 102, oops ? 9 : 5, "#a44a3f");
  if (!happy && !oops) circle(ctx, 385 + wave, 88, 16, "#f3c9a0", "#7a5236", 3);
  // target rings
  ctx.save(); ctx.beginPath(); ctx.rect(T.l, T.top, T.r - T.l, T.bot - T.top); ctx.clip();
  circle(ctx, R.tx, R.ty, 94, "rgba(40,120,220,.20)", "#2469b8", 3);
  circle(ctx, R.tx, R.ty, 54, "rgba(255,255,255,.55)", "#2469b8", 3);
  circle(ctx, R.tx, R.ty, 14, "#e5432c", "#fff", 3);
  ctx.restore();
  // aim guide
  if (phase === "aim") {
    ctx.setLineDash([10, 14]); ctx.strokeStyle = "rgba(40,20,10,.75)"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(me.x, me.y);
    ctx.lineTo(me.x + Math.sin(angle) * 230, me.y - Math.cos(angle) * 230); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const b of bodies) {
    if (b.fall >= 1) continue;
    ctx.save(); ctx.globalAlpha = 1 - b.fall; ctx.translate(b.x, b.y); ctx.rotate(b.fall * 3);
    drawItem(ctx, b.kind, 0, 0, b.r * (1 - b.fall * 0.6)); ctx.restore();
  }
  // power gauge
  ctx.fillStyle = "rgba(30,18,10,.85)"; ctx.beginPath(); ctx.roundRect(90, 1256, 420, 34, 17); ctx.fill();
  if (power > 0) { ctx.fillStyle = `hsl(${120 - power * 120} 85% 50%)`; ctx.beginPath(); ctx.roundRect(94, 1260, Math.max(26, 412 * power), 26, 13); ctx.fill(); }
  text(ctx, `힘 ${Math.round(power * 100)}%`, 300, 1273, 22, "#fff", 800, "#2b1d14");
  if (phase === "aim" && !drag && !charging && ri === 0) text(ctx, "👇 아래로 당겼다 놓기", 300, 910, 36, "#fff", 800, "#4a3426");
  if (msg) {
    ctx.fillStyle = msg.kind === "f" ? "rgba(150,40,20,.93)" : msg.kind === "p" ? "rgba(190,120,0,.95)" : "rgba(43,29,20,.93)";
    ctx.beginPath(); ctx.roundRect(40, 780, 520, 190, 26); ctx.fill();
    text(ctx, msg.sub, 300, 838, 60, "#fff", 900);
    text(ctx, msg.text, 300, 900, msg.text.length > 20 ? 25 : 32, "#fff7e8");
    text(ctx, "탭하면 다음", 300, 945, 22, "#ffdf9a", 600);
  }
  ctx.restore();
}

/* ---------- certificate ---------- */
function certificate() {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
  const x = c.getContext("2d"), [g, comment] = gradeOf(total);
  x.fillStyle = "#fbf3df"; x.fillRect(0, 0, 1080, 1350);
  x.strokeStyle = "#b9862f"; x.lineWidth = 24; x.strokeRect(36, 36, 1008, 1278);
  x.lineWidth = 5; x.strokeRect(66, 66, 948, 1218);
  text(x, "상    장", 540, 180, 104, "#33231a", 900);
  text(x, "회식 테이블 앞접시 쓱 배달 부문", 540, 285, 40, "#7a5a36", 600);
  drawItem(x, "plate", 540, 440, 100);
  text(x, g, 540, 625, 76, "#c23f22", 900);
  text(x, `${total}점 / 700점`, 540, 755, 100, "#33231a", 900);
  scores.forEach((s, i) => {
    const px = 150 + i * 130;
    circle(x, px, 905, 54, s.kind === "p" ? "#ffd35c" : s.kind === "f" ? "#f3b4a5" : "#eadbb9");
    text(x, String(s.s), px, 905, 36, "#33231a");
    text(x, `${i + 1}R`, px, 988, 26, "#7a5a36", 600);
  });
  const perfects = scores.filter(s => s.kind === "p").length;
  text(x, `퍼펙트 ${perfects}회`, 540, 1055, 38, "#33231a");
  text(x, comment, 540, 1125, 34, "#33231a", 600);
  const d = new Date();
  text(x, `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.  ·  전국 회식 테이블 컬링 동호회(가상)`, 540, 1215, 28, "#7a5a36", 600);
  return c;
}
function download() {
  certificate().toBlob(blob => {
    if (!blob) return;
    const a = document.createElement("a"), url = URL.createObjectURL(blob);
    a.href = url; a.download = `plate-slide-${total}.png`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, "image/png");
}

/* ---------- input ---------- */
function toLocal(e) {
  const r = cv.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H);
  return { x: (e.clientX - r.left - (r.width - W * s) / 2) / s, y: (e.clientY - r.top - (r.height - H * s) / 2) / s };
}
function aimFromDrag(e) {
  const p = toLocal(e), dx = p.x - drag.x, dy = p.y - drag.y;
  if (dy <= 0) { power = 0; angle = 0; return; }
  power = Math.min(1, Math.hypot(dx, dy) / PULL);
  angle = Math.max(-MAXANG, Math.min(MAXANG, Math.atan2(-dx, dy)));
}
cv.addEventListener("pointerdown", e => {
  if (e.button > 0) return;
  e.preventDefault(); audio();
  if (phase === "done") { next(); return; }
  if (phase !== "aim" || drag || charging) return;
  drag = { ...toLocal(e), id: e.pointerId };
  try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic event */ }
});
cv.addEventListener("pointermove", e => { if (drag && e.pointerId === drag.id) aimFromDrag(e); });
cv.addEventListener("pointerup", e => {
  if (!drag || e.pointerId !== drag.id) return;
  aimFromDrag(e); drag = null; shoot(power, angle);
});
const cancel = () => { if (phase === "aim") { drag = null; charging = 0; power = 0; } };
cv.addEventListener("pointercancel", cancel);
window.addEventListener("blur", cancel);
window.addEventListener("keydown", e => {
  if (e.code === "KeyM" && !e.repeat) { audio(); setMute(!muted); return; }
  const onButton = e.target instanceof HTMLButtonElement;
  if (phase === "intro" || phase === "result") {
    if (!onButton && !e.repeat && (e.code === "Enter" || e.code === "Space" || (e.code === "KeyR" && phase === "result"))) { e.preventDefault(); audio(); newGame(); }
    return;
  }
  if (onButton && (e.code === "Space" || e.code === "Enter")) return;
  if (e.code === "KeyR") { audio(); newGame(); return; }
  if (e.code === "Space" || e.code === "Enter") {
    e.preventDefault(); audio();
    if (e.repeat) return;
    if (phase === "done") next(); else if (phase === "aim" && !drag) charging = performance.now();
  } else if (phase === "aim" && (e.code === "ArrowLeft" || e.code === "ArrowRight")) {
    e.preventDefault();
    angle = Math.max(-MAXANG, Math.min(MAXANG, angle + (e.code === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 0.04 : 0.012)));
  } else if (e.code === "Escape") cancel();
});
window.addEventListener("keyup", e => {
  if ((e.code === "Space" || e.code === "Enter") && charging) { e.preventDefault(); power = chargePower(performance.now()); charging = 0; shoot(power, angle); }
});
$("start").addEventListener("click", () => { audio(); newGame(); });
$("retry").addEventListener("click", () => { audio(); newGame(); });
$("download").addEventListener("click", download);
$("mute").addEventListener("click", e => { audio(); setMute(!muted); e.currentTarget.blur(); });

/* ---------- loop ---------- */
function chargePower(now) { const t = (Math.max(0, now - charging) / 1100) % 2; return t <= 1 ? t : 2 - t; }
let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.25, Math.max(0, now - last) / 1000); last = now; acc += dt;
  if (charging) power = chargePower(now);
  let moving = false;
  while (acc >= 1 / 120) { acc -= 1 / 120; if (phase === "slide" || phase === "done") moving = step(1 / 120) || moving; else moving = true; }
  slideSound(phase === "slide" && !me.gone ? Math.hypot(me.vx, me.vy) : 0, surfAt(me.y));
  if (phase === "slide" && !moving && bodies.every(b => (b.gone ? b.fall >= 1 : !b.vx && !b.vy))) finishRound();
  if (phase === "done" && (wait -= dt) <= 0) next();
  shake *= 0.86;
  draw(now);
  requestAnimationFrame(frame);
}

// read-only snapshot, used by automated checks
window.plateSlide = { state: () => ({ phase, round: ri + 1, total, scores: scores.map(s => s.s), power, angle, muted, x: me.x, y: me.y, target: [ROUNDS[ri].tx, ROUNDS[ri].ty] }) };

setMute(muted);
setRound(0);
phase = "intro";
requestAnimationFrame(frame);
})();
