"use strict";

const byId = id => document.getElementById(id);
const canvas = byId("court");
const ctx = canvas.getContext("2d");
const ui = Object.fromEntries(["time", "score", "combo", "best", "sound", "overlay", "eyebrow",
  "headline", "summary", "start", "save", "export-status"].map(id => [id, byId(id)]));
const W = 840, H = 530, X = 420, Y = 449, R = 15, RIM = 202, HALF = 50, G = 670;
const ROUND = 60, STEP = 1 / 180;
const colors = { paper: "#fff2da", orange: "#ffad56", mint: "#a9f6ca", coral: "#ff8275" };
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const storage = {
  get(key) { try { return localStorage.getItem("arcade-hoop:" + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem("arcade-hoop:" + key, value); } catch {} }
};
let muted = storage.get("muted") === "1";
let best = Math.max(0, Number(storage.get("best")) || 0);
let state = "ready", started = 0, age = 0, simTime = 0;
let balls = [], feedback = [], sparks = [], drag = null, lastShot = -1;
let score = 0, shots = 0, makes = 0, clean = 0, combo = 0, maxCombo = 0, newBest = false;
let angle = 0, power = 0.45, keyboard = false, mouseAim = null, audio;

function soundUI() {
  ui.sound.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  ui.sound.setAttribute("aria-pressed", String(muted));
}
function unlockSound() {
  if (muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {}
}
function sound(type) {
  if (!audio || muted || audio.state !== "running") return;
  const notes = {
    shot: [[175, 90, .10, 0]], rim: [[265, 135, .08, 0]],
    make: [[410, 550, .15, 0]], clean: [[440, 590, .12, 0], [620, 810, .18, .09]],
    end: [[460, 420, .16, 0], [330, 240, .25, .16]]
  };
  for (const [from, to, duration, offset] of notes[type]) {
    const at = audio.currentTime + offset;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type === "rim" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + duration);
    gain.gain.setValueAtTime(.09, at);
    gain.gain.exponentialRampToValueAtTime(.001, at + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(at);
    oscillator.stop(at + duration);
  }
}
ui.sound.addEventListener("click", () => {
  muted = !muted;
  storage.set("muted", muted ? "1" : "0");
  soundUI();
  unlockSound();
});

function hoop(t) {
  return X + (132 + 40 * Math.min(1, t / ROUND)) * Math.sin(1.17 * t + .006 * t * t);
}
function hud() {
  const remaining = Math.max(0, ROUND - age);
  ui.time.textContent = (Math.ceil(remaining * 10) / 10).toFixed(1);
  ui.time.classList.toggle("urgent", remaining <= 10);
  ui.score.textContent = score;
  ui.combo.textContent = "×" + combo;
  ui.best.textContent = best;
}
function begin() {
  unlockSound();
  state = "play";
  started = performance.now();
  age = simTime = 0;
  score = shots = makes = clean = combo = maxCombo = 0;
  newBest = false;
  angle = 0;
  power = .45;
  mouseAim = null;
  balls = [];
  sparks = [];
  feedback = [];
  drag = null;
  lastShot = -1;
  ui.overlay.hidden = true;
  ui.save.hidden = true;
  ui["export-status"].hidden = true;
  hud();
  canvas.focus({ preventScroll: true });
}
function finish() {
  state = "end";
  age = ROUND;
  drag = null;
  hud();
  sound("end");
  ui.eyebrow.textContent = newBest ? "NEW RECORD" : "TIME OVER";
  ui.headline.textContent = score + "점";
  ui.summary.textContent = `${makes}/${shots} 골 · 클린샷 ${clean}회 · 최고 콤보 ×${maxCombo}`;
  ui.start.textContent = "다시 도전";
  ui.save.hidden = false;
  ui.overlay.hidden = false;
  ui.start.focus({ preventScroll: true });
}
ui.start.addEventListener("click", event => {
  keyboard = event.detail === 0;
  begin();
});

function velocity(direction, strength) {
  return { vx: direction * (230 + 100 * strength), vy: -(595 + 157 * strength) };
}
function aimAt(x) {
  const vy = velocity(0, .45).vy;
  const flight = (-vy + Math.sqrt(vy ** 2 - 2 * G * (Y - RIM))) / G;
  return { vx: (x - X) / flight, vy };
}
function fromDrag() {
  const dx = drag.x - drag.sx, dy = drag.sy - drag.y;
  if (dy < 24) return null;
  return velocity(clamp(dx / Math.max(dy, 45) * 2.2, -1, 1), clamp((dy - 24) / 210, 0, 1));
}
function shoot(v) {
  advance(performance.now());
  if (state !== "play" || age - lastShot < .21) return;
  unlockSound();
  balls.push({ x: X, y: Y, vx: v.vx, vy: v.vy, hit: false, resolved: false, spin: 0 });
  lastShot = age;
  shots += 1;
  sound("shot");
}
function point(event) {
  const box = canvas.getBoundingClientRect();
  return { x: (event.clientX - box.left) * W / box.width, y: (event.clientY - box.top) * H / box.height };
}
canvas.addEventListener("pointerdown", event => {
  if (state !== "play" || drag || event.button !== 0) return;
  const p = point(event);
  if (event.pointerType === "mouse" && p.y <= RIM + 94) {
    keyboard = false;
    mouseAim = aimAt(p.x);
    shoot(mouseAim);
    return;
  }
  if (Math.hypot(p.x - X, p.y - Y) > 66) return;
  unlockSound();
  keyboard = false;
  drag = { id: event.pointerId, sx: p.x, sy: p.y, ...p };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", event => {
  if (drag?.id === event.pointerId) {
    Object.assign(drag, point(event));
    return;
  }
  if (event.pointerType !== "mouse" || state !== "play") return;
  const p = point(event);
  mouseAim = p.y <= RIM + 94 ? aimAt(p.x) : null;
});
canvas.addEventListener("pointerleave", () => { mouseAim = null; });
canvas.addEventListener("pointerup", event => {
  if (drag?.id !== event.pointerId) return;
  Object.assign(drag, point(event));
  const aimed = fromDrag();
  drag = null;
  if (aimed) shoot(aimed);
});
for (const type of ["pointercancel", "lostpointercapture"]) {
  canvas.addEventListener(type, event => { if (drag?.id === event.pointerId) drag = null; });
}
canvas.addEventListener("keydown", event => {
  if (state !== "play") return;
  const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"];
  if (!keys.includes(event.code)) return;
  event.preventDefault();
  keyboard = true;
  if (event.code === "ArrowLeft") angle = clamp(angle - .055, -1, 1);
  if (event.code === "ArrowRight") angle = clamp(angle + .055, -1, 1);
  if (event.code === "ArrowUp") power = clamp(power + .065, 0, 1);
  if (event.code === "ArrowDown") power = clamp(power - .065, 0, 1);
  if (event.code === "Space" && !event.repeat) shoot(velocity(angle, power));
});

function resolve(ball, at, made) {
  ball.resolved = true;
  if (!made) {
    combo = 0;
    feedback.push({ at, text: "빗나감", color: colors.coral, left: .70 });
    return;
  }
  makes += 1;
  const swish = !ball.hit;
  combo = swish ? combo + 1 : 0;
  if (swish) clean += 1;
  maxCombo = Math.max(maxCombo, combo);
  const points = swish ? 3 + Math.min(7, combo - 1) : 2;
  score += points;
  if (score > best) {
    best = score;
    newBest = true;
    storage.set("best", best);
  }
  feedback.push({ at, text: swish ? `클린샷 +${points}` : "+2", color: colors.mint, left: .95 });
  for (let i = 0; i < 12; i++) {
    sparks.push({ x: at, y: RIM, vx: Math.cos(i * 2.4) * (75 + i * 9),
      vy: Math.sin(i * 2.4) * 105 - 55, left: .35 + i * .014 });
  }
  sound(swish ? "clean" : "make");
}
function simulate(dt, t) {
  const hx = hoop(t), rimSpeed = (hx - hoop(t - dt)) / dt;
  for (const ball of balls) {
    const lastY = ball.y;
    ball.vy += G * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.spin += (ball.vx / 95 + 2.6) * dt;
    if (ball.resolved) continue;
    for (const side of [-1, 1]) {
      const edge = hx + side * HALF;
      const dx = ball.x - edge, dy = ball.y - RIM;
      const distance = Math.hypot(dx, dy);
      if (distance <= 0 || distance >= R + 5) continue;
      const nx = dx / distance, ny = dy / distance;
      const impact = (ball.vx - rimSpeed) * nx + ball.vy * ny;
      if (impact >= 0) continue;
      ball.x = edge + nx * (R + 5);
      ball.y = RIM + ny * (R + 5);
      ball.vx -= 1.43 * impact * nx;
      ball.vy -= 1.43 * impact * ny;
      if (!ball.hit) sound("rim");
      ball.hit = true;
    }
    if (lastY < RIM && ball.y >= RIM && ball.vy > 0 && Math.abs(ball.x - hx) < HALF - R + 3) {
      resolve(ball, hx, true);
    } else if ((ball.vy > 0 && ball.y > RIM + 100) || ball.x < -R || ball.x > W + R) {
      resolve(ball, clamp(ball.x, 90, W - 90), false);
    }
  }
  balls = balls.filter(ball => ball.y < H + 50 && ball.x > -90 && ball.x < W + 90);
  for (const item of feedback) item.left -= dt;
  feedback = feedback.filter(item => item.left > 0);
  for (const dot of sparks) {
    dot.left -= dt;
    dot.x += dot.vx * dt;
    dot.y += dot.vy * dt;
    dot.vy += 220 * dt;
  }
  sparks = sparks.filter(dot => dot.left > 0);
}

function line(g, color, width, ...points) {
  g.beginPath();
  g.moveTo(...points[0]);
  for (const p of points.slice(1)) g.lineTo(...p);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
function box(g, x, y, w, h, r, color, border) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = color;
  g.fill();
  if (border) {
    g.strokeStyle = border;
    g.lineWidth = 2;
    g.stroke();
  }
}
function circle(g, x, y, radius, color) {
  g.beginPath();
  g.arc(x, y, radius, 0, 2 * Math.PI);
  g.fillStyle = color;
  g.fill();
}
function ballArt(g, x, y, r, spin) {
  g.save();
  g.translate(x, y);
  g.rotate(spin);
  const shine = g.createLinearGradient(-r, -r, r, r);
  shine.addColorStop(0, "#ffd273");
  shine.addColorStop(.48, "#ff9a47");
  shine.addColorStop(1, "#c34b35");
  circle(g, 0, 0, r, shine);
  g.clip();
  line(g, "#683134", r * .1, [-r, 0], [r, 0]);
  g.beginPath();
  g.moveTo(-r * .52, -r);
  g.quadraticCurveTo(r * .37, 0, -r * .52, r);
  g.moveTo(r * .52, -r);
  g.quadraticCurveTo(-r * .37, 0, r * .52, r);
  g.stroke();
  g.restore();
}
function backdrop() {
  const g = document.createElement("canvas");
  g.width = W;
  g.height = H;
  const c = g.getContext("2d");
  const wall = c.createRadialGradient(W / 2, 125, 16, W / 2, 240, 500);
  wall.addColorStop(0, "#604052");
  wall.addColorStop(1, "#211b31");
  c.fillStyle = wall;
  c.fillRect(0, 0, W, H);
  for (let x = 18; x < W; x += 24) {
    for (let y = 18; y < 310; y += 24) circle(c, x, y, 1.2, "#f5b6a72b");
  }
  box(c, 116, 145, 608, 29, 14, "#241d2e", "#805668");
  for (let x = 143; x <= 699; x += 23) line(c, "#b577777a", 1, [x, 153], [x, 166]);
  c.fillStyle = "#3f273a";
  c.fillRect(0, 310, W, H - 310);
  for (let x = -500; x < 1350; x += 90) line(c, "#a469655c", 2, [420 + (x - 420) * .30, 310], [x, H]);
  for (const y of [310, 338, 373, 425, 500]) line(c, "#c0826c68", 2, [0, y], [W, y]);
  line(c, "#eaa887", 4, [0, 450], [47, 313], [793, 313], [840, 450]);
  c.beginPath();
  c.ellipse(X, Y + 11, 130, 45, 0, 0, 2 * Math.PI);
  c.strokeStyle = "#ffd6ab7f";
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = "#fff2daaa";
  c.font = "800 16px monospace";
  c.textAlign = "center";
  c.fillText("FREE THROW", X, 61);
  return g;
}
const background = backdrop();

function basket(hx) {
  box(ctx, hx - 92, RIM - 108, 184, 105, 14, "#ddc4b6", "#ffe8c9");
  box(ctx, hx - 83, RIM - 99, 166, 87, 9, "#342638", "#aa7580");
  box(ctx, hx - 36, RIM - 64, 72, 53, 2, "#51384a", "#ffb880");
  for (let i = 0; i <= 8; i++) {
    const tx = hx - HALF + i * HALF / 4;
    const bx = hx - 32 + i * 8;
    line(ctx, "#ffe2beac", 2, [tx, RIM + 2], [bx, RIM + 48]);
    line(ctx, "#ffe2be9c", 2, [hx + HALF - i * HALF / 4, RIM + 2], [hx + 32 - i * 8, RIM + 48]);
  }
  line(ctx, "#ffe2beac", 2, [hx - 32, RIM + 48], [hx + 32, RIM + 48]);
}
function aimGuide(v) {
  if (!v) return;
  const flight = (-v.vy + Math.sqrt(v.vy ** 2 - 2 * G * (Y - RIM))) / G;
  for (let i = 1; i <= 15; i++) {
    const t = i * flight / 15;
    circle(ctx, X + v.vx * t, Y + v.vy * t + G / 2 * t * t, i === 15 ? 6 : 2.7, "#ffe7b3d9");
  }
  const target = hoop(age + flight);
  line(ctx, "#a9f6ca99", 2, [target - HALF, RIM + 12], [target + HALF, RIM + 12]);
}
function draw(t) {
  ctx.drawImage(background, 0, 0);
  const hx = hoop(t);
  basket(hx);
  if (state === "play") {
    aimGuide(drag ? fromDrag() : keyboard ? velocity(angle, power) : mouseAim);
  }
  for (const ball of balls) ballArt(ctx, ball.x, ball.y, R, ball.spin);
  line(ctx, "#702b36", 12, [hx - HALF, RIM + 3], [hx + HALF, RIM + 3]);
  line(ctx, "#ff8f59", 7, [hx - HALF, RIM], [hx + HALF, RIM]);
  circle(ctx, hx - HALF, RIM, 5, "#ffbb77");
  circle(ctx, hx + HALF, RIM, 5, "#ffbb77");
  for (const dot of sparks) circle(ctx, dot.x, dot.y, 3, colors.mint);
  for (const item of feedback) {
    ctx.globalAlpha = Math.min(1, item.left * 3);
    ctx.fillStyle = item.color;
    ctx.font = "900 27px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(item.text, item.at, RIM - 18 - (1 - item.left) * 55);
    ctx.globalAlpha = 1;
  }
  circle(ctx, X, Y, 43, "#251b2fda");
  circle(ctx, X, Y, 36, "#ffab5838");
  ballArt(ctx, X, Y, 28, -.32);
  ctx.textAlign = "center";
  ctx.fillStyle = colors.paper;
  ctx.font = "800 15px system-ui, sans-serif";
  ctx.fillText(keyboard && state === "play" ? `슛 파워 ${Math.round(power * 100)}%` : "여기서 슛", X, Y + 63);
}
function advance(now) {
  if (state !== "play") return;
  age = clamp((now - started) / 1000, age, ROUND);
  while (simTime + STEP <= age) {
    simTime += STEP;
    simulate(STEP, simTime);
  }
  if (age >= ROUND) finish();
  else hud();
}
function frame(now) {
  advance(now);
  draw(state === "ready" ? 0 : age);
  requestAnimationFrame(frame);
}

function makeCard() {
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const c = card.getContext("2d");
  c.fillStyle = "#181321";
  c.fillRect(0, 0, 1080, 1350);
  c.drawImage(background, 0, 0, 1080, 680);
  c.fillStyle = "#18132175";
  c.fillRect(0, 0, 1080, 650);
  box(c, 50, 53, 980, 1244, 45, "#251c2aee", "#946861");
  const label = (value, x, y, size, color = colors.paper) => {
    c.font = `900 ${size}px system-ui, sans-serif`;
    c.fillStyle = color;
    c.textAlign = "center";
    c.fillText(value, x, y);
  };
  label("K-오락실", 540, 150, 32, colors.orange);
  label("농구 자유투 60초 연타", 540, 238, 60);
  label("오락실 슈터 기록증", 540, 304, 35, "#d8bdb3");
  circle(c, 540, 563, 214, "#ffad561d");
  circle(c, 540, 563, 194, "#ffad5615");
  ballArt(c, 540, 460, 49, -.42);
  label(String(score), 540, 675, 158, colors.orange);
  label(newBest ? "신기록 달성" : "최종 점수", 540, 742, 38);
  const entries = [
    ["성공 / 시도", `${makes} / ${shots}`], ["클린샷", clean + "회"],
    ["최고 콤보", "×" + maxCombo], ["내 최고 점수", best + "점"]
  ];
  entries.forEach(([title, value], index) => {
    const x = 100 + index % 2 * 450, y = 820 + Math.floor(index / 2) * 165;
    box(c, x, y, 430, 145, 18, "#352733", "#735658");
    label(title, x + 215, y + 50, 28, "#d8bdb3");
    label(value, x + 215, y + 108, 45);
  });
  label("FREE THROW   /   60 SEC", 540, 1228, 30, colors.orange);
  return card;
}
ui.save.addEventListener("click", () => {
  ui.save.disabled = true;
  makeCard().toBlob(blob => {
    ui.save.disabled = false;
    const status = ui["export-status"];
    if (state !== "end") return;
    status.hidden = false;
    if (!blob) {
      status.textContent = "이미지를 만들지 못했어요. 다시 눌러 주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "오락실-슈터-기록증.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status.textContent = "기록증 PNG를 다운로드했어요.";
  }, "image/png");
});
soundUI();
hud();
requestAnimationFrame(frame);
