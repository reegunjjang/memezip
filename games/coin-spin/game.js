"use strict";

const get = id => document.getElementById(id);
const board = get("board");
const canvas = get("scene");
const ctx = canvas.getContext("2d");
const meter = get("meter");
const bestKey = "coin-spin.best.v1";
const muteKey = "coin-spin.muted.v1";
function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key, value) {
  try { localStorage.setItem(key, value); } catch { /* The game also runs without storage. */ }
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const format = value => value.toFixed(2);
let best = +(read(bestKey) || 0);
if (!Number.isFinite(best) || best < 0) best = 0;
let muted = read(muteKey) === "1";
let phase = "ready";
let elapsed = 0;
let spin = 0;
let tilt = 0;
let sway = 0;
let angle = -0.36;
let cooldown = 0;
let gesture;
let audio;
let voice;
let width = 1;
let height = 1;
let previous = performance.now();
let glow = 0;
let banner = "";
let lastMeter = -1;
let lastTime = "";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const sweetStart = 0.63;
const sweetEnd = 0.84;

function soundReady() {
  if (muted || !window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "triangle";
    gain.gain.value = 0;
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    voice = { oscillator, gain };
  }
  if (audio.state === "suspended") audio.resume().catch(() => {});
}

function soundTick() {
  if (!voice) return;
  const now = audio.currentTime;
  voice.oscillator.frequency.setTargetAtTime(55 + 73 * spin + Math.sin(angle * 2) * (4 + tilt * 14), now, 0.035);
  const volume = !muted && phase === "spin" && !document.hidden ? 0.028 + tilt * 0.035 : 0;
  voice.gain.gain.setTargetAtTime(volume, now, 0.055);
}

function updateMute() {
  get("mute").textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  get("mute").setAttribute("aria-pressed", String(muted));
}

function labelAction(label) {
  const key = document.createElement("kbd");
  key.textContent = "Space";
  get("action").replaceChildren(label + " ", key);
}

function start(power = 1.28) {
  soundReady();
  phase = "spin";
  previous = performance.now();
  elapsed = 0;
  tilt = 0.045;
  sway = 0.018;
  spin = power;
  angle = -0.36;
  cooldown = 0;
  glow = 0;
  banner = "";
  get("state").textContent = "회전 중";
  get("hint").textContent = "기울기를 보고 바람 불기";
  get("status").textContent = "금색 구간에서 바람을 불면 중심을 되찾아요.";
  labelAction("바람 불기");
  get("flick").disabled = false;
  get("download").hidden = true;
}

function assist(kind) {
  if (cooldown > 0) return;
  const flick = kind === "flick";
  cooldown = flick ? 0.34 : 0.23;
  const inZone = tilt >= sweetStart && tilt <= sweetEnd;
  const bullseye = tilt >= 0.71 && tilt <= 0.78;
  if (inZone) {
    tilt = flick && bullseye ? 0.12 : 0.22;
    sway = 0.055;
    spin = clamp(spin + (flick && bullseye ? 0.63 : 0.42), 0, 1.5);
    glow = 0.85;
    banner = flick && bullseye ? "정확히 튕겼어요!" : "중심을 되찾았어요!";
  } else if (tilt > sweetEnd) {
    tilt += flick ? 0.15 : 0.085;
    sway += 0.20;
    glow = -0.65;
    banner = "늦었어요!";
  } else {
    spin = Math.max(0, spin - (flick ? 0.23 : 0.12));
    tilt += flick ? 0.1 : 0.045;
    sway += 0.035;
    glow = -0.65;
    banner = "아직 일러요!";
  }
  get("status").textContent = banner;
}

function finish() {
  phase = "done";
  const record = elapsed > best;
  if (record) {
    best = elapsed;
    save(bestKey, best);
    get("best").textContent = format(best);
  }
  get("state").textContent = "회전 종료";
  get("hint").textContent = record ? "새 최고 기록!" : "동전이 쓰러졌어요";
  get("status").textContent = format(elapsed) + "초 " + (record ? "· 새 최고 기록" : "· 회전 종료");
  labelAction("다시 돌리기");
  get("flick").disabled = true;
  get("download").hidden = false;
}

function step(dt) {
  elapsed += dt;
  cooldown = Math.max(0, cooldown - dt);
  spin = Math.max(0, spin - dt * (0.16 + tilt * 0.16));
  const instability = Math.max(0, 0.98 - spin);
  sway += dt * (0.39 * instability + 0.12 * tilt - 1.25 * sway);
  tilt += dt * (0.012 + sway + instability * 0.45);
  angle += dt * (1.2 + spin * 12 + tilt * 8);
  glow *= Math.exp(-dt * 3.7);
  if (tilt >= 1) {
    tilt = 1;
    finish();
  }
}

function resize() {
  const bounds = board.getBoundingClientRect();
  width = board.clientWidth || bounds.width;
  height = board.clientHeight || bounds.height;
  const scale = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
}

function ellipse(g, x, y, rx, ry, fill, stroke, line = 1) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = line;
    g.stroke();
  }
}

function coin(g, x, y, radius, face, lean) {
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  const rx = Math.max(0.09, Math.abs(face));
  const edge = g.createLinearGradient(0, -radius, 0, radius);
  edge.addColorStop(0, "#fff4c4");
  edge.addColorStop(0.27, "#997042");
  edge.addColorStop(0.51, "#f7cf82");
  edge.addColorStop(1, "#62452c");
  ellipse(g, 5, 1, radius * rx + 3, radius, edge, "#53351f", 1.5);
  for (let i = -8; i <= 8; i++) {
    const theta = i * Math.PI / 18;
    const ridgeX = Math.cos(theta) * radius * rx;
    const ridgeY = Math.sin(theta) * radius;
    g.beginPath();
    g.moveTo(ridgeX, ridgeY);
    g.lineTo(ridgeX + 7, ridgeY + 1);
    g.strokeStyle = i % 2 ? "#80532f" : "#ffe29b";
    g.lineWidth = 1;
    g.stroke();
  }
  g.scale(rx, 1);
  const metal = g.createLinearGradient(-radius, -radius, radius, radius);
  metal.addColorStop(0, "#fff0ac");
  metal.addColorStop(0.35, "#c58e4d");
  metal.addColorStop(0.58, "#f8d48b");
  metal.addColorStop(1, "#906339");
  ellipse(g, 0, 0, radius, radius, metal, "#fbe6ae", 2);
  ellipse(g, 0, 0, radius * 0.88, radius * 0.88, null, "#916536", 1.6);
  ellipse(g, 0, 0, radius * 0.79, radius * 0.79, null, "#eed191", 1);
  for (let i = 0; i < 36; i++) {
    const at = i * Math.PI / 18;
    ellipse(g, Math.cos(at) * radius * 0.843, Math.sin(at) * radius * 0.843, 1.1, 1.1, "#976939");
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 " + radius * 0.59 + "px system-ui";
  g.fillStyle = "#ffe9ae";
  g.fillText("500", 0, 2);
  g.fillStyle = "#684528";
  g.fillText("500", 0, 0);
  for (const sign of [-1, 1]) {
    g.save();
    g.translate(0, sign * radius * 0.48);
    g.rotate(Math.PI / 4);
    g.fillRect(-3, -3, 6, 6);
    g.restore();
  }
  g.restore();
}

function draw() {
  const cx = width / 2;
  const cy = height * 0.69;
  const radius = Math.min(height * 0.275, width * 0.17);
  const bg = ctx.createRadialGradient(cx, cy - 34, 5, cx, cy, width * 0.65);
  bg.addColorStop(0, "#4c6051");
  bg.addColorStop(0.54, "#2c3b35");
  bg.addColorStop(1, "#1b2523");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.beginPath();
  for (let x = cx % 19; x < width; x += 19) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = cy % 19; y < height; y += 19) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.strokeStyle = "#afcbb611";
  ctx.lineWidth = 1;
  ctx.stroke();
  for (let i = 1; i <= 4; i++) {
    ctx.setLineDash(i === 4 ? [3, 5] : []);
    ellipse(ctx, cx, cy, radius * i * 0.64, radius * i * 0.155, null, i === 4 ? "#c3d0ac72" : "#c3d0ac36");
  }
  ctx.setLineDash([]);
  ellipse(ctx, cx, cy + 6, radius * (phase === "done" ? 1.06 : 0.84), radius * 0.18, "#141d1aaa");
  if (glow > 0.08 && !reducedMotion.matches) {
    ellipse(ctx, cx, cy, radius * (2.75 - glow), radius * (0.85 - glow * 0.4), null, "rgba(255,203,117," + glow + ")", 2);
  }
  const active = phase === "spin";
  const flat = phase === "done";
  const animatedAngle = reducedMotion.matches ? angle * 0.28 : angle;
  const lean = active ? Math.sin(animatedAngle * 0.72) * (0.08 + tilt * 1.04) : flat ? 1.51 : -0.14;
  const face = active ? Math.cos(animatedAngle) : flat ? 0.25 : 0.84;
  const h = radius * (flat ? 0.23 : 0.96 - tilt * 0.53);
  coin(ctx, cx + (active ? Math.sin(lean) * radius * 0.5 : 0), cy - h, radius, face, lean);
}

function update() {
  const now = performance.now();
  let remaining = Math.min((now - previous) / 1000, 0.25);
  previous = now;
  while (phase === "spin" && !document.hidden && remaining > 0) {
    const dt = Math.min(remaining, 0.016);
    step(dt);
    remaining -= dt;
  }
  const time = format(elapsed);
  if (time !== lastTime) {
    get("time").textContent = time;
    lastTime = time;
  }
  const percent = Math.round(tilt * 100);
  if (percent !== lastMeter) {
    meter.setAttribute("aria-valuenow", String(percent));
    get("fill").style.width = percent + "%";
    get("needle").style.left = percent + "%";
    lastMeter = percent;
  }
  soundTick();
}

function frame() {
  draw();
  requestAnimationFrame(frame);
}

function download() {
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const g = card.getContext("2d");
  const bg = g.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, "#344239");
  bg.addColorStop(1, "#151c1a");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = "#a48250";
  g.lineWidth = 3;
  g.strokeRect(46, 46, 988, 1258);
  g.textAlign = "center";
  g.fillStyle = "#ffcc74";
  g.font = "700 27px system-ui,sans-serif";
  g.fillText("동전 세우기 & 오래 돌리기", 540, 130);
  g.fillStyle = "#f3ede1";
  g.font = "900 69px system-ui,sans-serif";
  g.fillText("동전 마술사 기록증", 540, 234);
  for (let i = 1; i <= 4; i++) {
    ellipse(g, 540, 660, 88 * i, 23 * i, null, "#a8ba9855", 2);
  }
  ellipse(g, 540, 676, 179, 31, "#10191599");
  coin(g, 540, 500, 160, 0.77, -0.22);
  g.fillStyle = "#d6d8c7";
  g.font = "600 32px system-ui,sans-serif";
  g.fillText("이번 회전 시간", 540, 865);
  g.fillStyle = "#ffcc74";
  g.font = "900 142px system-ui,sans-serif";
  g.fillText(format(elapsed) + "초", 540, 1035, 880);
  g.fillStyle = "#dedbcb";
  g.font = "700 38px system-ui,sans-serif";
  g.fillText("최고 기록  " + format(best) + "초", 540, 1172);
  card.toBlob(blob => {
    if (!blob) {
      get("status").textContent = "기록증 생성에 실패했어요. 다시 눌러주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "coin-magician-" + format(elapsed) + "s.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, "image/png");
}

board.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) return;
  gesture = { id: event.pointerId, x: event.clientX, at: performance.now() };
  board.setPointerCapture(event.pointerId);
});
board.addEventListener("pointerup", event => {
  if (gesture?.id !== event.pointerId) return;
  const { x, at } = gesture;
  gesture = undefined;
  if (phase === "spin") {
    assist("wind");
    return;
  }
  const distance = Math.abs(event.clientX - x);
  if (distance >= 22) {
    const speed = distance / Math.max(45, performance.now() - at);
    start(clamp(0.83 + speed * 0.48 + distance / 800, 0.91, 1.75));
  }
});
board.addEventListener("pointercancel", () => { gesture = undefined; });
get("action").addEventListener("click", () => phase === "spin" ? assist("wind") : start());
get("flick").addEventListener("click", () => assist("flick"));
get("download").addEventListener("click", download);
get("mute").addEventListener("click", () => {
  muted = !muted;
  save(muteKey, muted ? "1" : "0");
  if (!muted && phase === "spin") soundReady();
  updateMute();
  soundTick();
});
document.addEventListener("visibilitychange", () => {
  previous = performance.now();
  soundTick();
});
document.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.code === "Space") {
    if (event.target instanceof Element && event.target.closest("button") && event.target !== get("action")) return;
    event.preventDefault();
    if (!event.repeat) get("action").click();
  }
  if (event.code === "ArrowUp" && phase === "spin") {
    event.preventDefault();
    if (!event.repeat) assist("flick");
  }
});
get("best").textContent = format(best);
updateMute();
new ResizeObserver(resize).observe(board);
resize();
setInterval(update, 16);
requestAnimationFrame(frame);
