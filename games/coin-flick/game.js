"use strict";

const field = document.querySelector("#field");
const ctx = field.getContext("2d");
const ui = Object.fromEntries(
  ["score", "best", "status", "sound", "result", "result-tag", "result-score", "again", "download"]
    .map(id => [id, document.getElementById(id)])
);
const width = 480;
const height = 396;
const origin = { x: 240, y: 333 };
const slotY = 133;
const storeKey = "memezip.coin-flick.v1";
const saved = readSave();
let best = saved.best;
let muted = saved.muted;
let wins = 0;
let phase = "ready";
let drag = null;
let shot = null;
let aim = null;
let targetSince = performance.now();
let newRecord = false;
let audioContext;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function readSave() {
  try {
    const data = JSON.parse(localStorage.getItem(storeKey));
    return {
      best: Number.isSafeInteger(data?.best) && data.best > 0 ? data.best : 0,
      muted: data?.muted === true
    };
  } catch {
    return { best: 0, muted: false };
  }
}

function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify({ best, muted }));
  } catch {
    // Keep the current session playable when storage is disabled.
  }
}

function armAudio() {
  if (muted) return;
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  } catch {
    // Audio is optional during play.
  }
}

function sound(kind) {
  if (muted || audioContext?.state !== "running") return;
  const notes = { flick: [280, 125, .1], hit: [1320, 880, .22], miss: [195, 53, .28] };
  const [from, to, duration] = notes[kind];
  const time = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = kind === "hit" ? "sine" : "triangle";
  oscillator.frequency.setValueAtTime(from, time);
  oscillator.frequency.exponentialRampToValueAtTime(to, time + duration);
  envelope.gain.setValueAtTime(.001, time);
  envelope.gain.exponentialRampToValueAtTime(.15, time + .012);
  envelope.gain.exponentialRampToValueAtTime(.001, time + duration);
  oscillator.connect(envelope).connect(audioContext.destination);
  oscillator.start(time);
  oscillator.stop(time + duration);
}

function updateScores() {
  ui.score.textContent = wins;
  ui.best.textContent = best;
}

function updateSound() {
  ui.sound.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  ui.sound.setAttribute("aria-pressed", String(!muted));
}

function targetAt(now) {
  const half = Math.max(13, 37 - wins * 2.6);
  if (wins === 0) return { center: 240, half };
  const travel = Math.min(123, 30 + 12 * wins);
  const speed = Math.min(3.1, 1 + .15 * wins);
  const direction = wins % 2 ? 1 : -1;
  const angle = (now - targetSince) / 1000 * speed + .45;
  return { center: 240 + direction * travel * Math.sin(angle), half };
}

function box(g, x, y, w, h, radius, fill, stroke) {
  g.beginPath();
  g.roundRect(x, y, w, h, radius);
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.stroke();
  }
}

function line(g, x, y, toX, toY, color, thickness = 1) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(toX, toY);
  g.strokeStyle = color;
  g.lineWidth = thickness;
  g.stroke();
  g.lineWidth = 1;
}

function label(g, content, x, y, size, color, weight = 800, align = "center") {
  g.fillStyle = color;
  g.font = weight + " " + size + 'px system-ui,"Noto Sans CJK KR",sans-serif';
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillText(content, x, y);
}

function drawCoin(g, x, y, r, tilt = 1) {
  g.save();
  g.translate(x, y);
  g.scale(1, tilt);
  g.beginPath();
  g.ellipse(0, 4, r, r, 0, 0, 2 * Math.PI);
  g.fillStyle = "#936238";
  g.fill();
  const metal = g.createLinearGradient(-r, -r, r, r);
  metal.addColorStop(0, "#fff7bc");
  metal.addColorStop(.42, "#ffcf76");
  metal.addColorStop(1, "#d89748");
  g.beginPath();
  g.arc(0, 0, r, 0, 2 * Math.PI);
  g.fillStyle = metal;
  g.fill();
  g.strokeStyle = "#fff5bc";
  g.lineWidth = Math.max(1, r * .045);
  g.stroke();
  g.setLineDash([r * .08, r * .074]);
  g.beginPath();
  g.arc(0, 0, r * .84, 0, 2 * Math.PI);
  g.strokeStyle = "#a76c37";
  g.stroke();
  g.setLineDash([]);
  label(g, "500", 0, -r * .02, r * .79, "#643e24", 950);
  line(g, -r * .32, r * .42, r * .32, r * .42, "#a76c37");
  g.restore();
}

function machine() {
  const green = ctx.createLinearGradient(0, 15, 0, 396);
  green.addColorStop(0, "#90ac86");
  green.addColorStop(.49, "#55795d");
  green.addColorStop(1, "#304c3c");
  ctx.fillStyle = green;
  ctx.fillRect(0, 0, width, height);
  box(ctx, 13, 12, 454, 367, 13, "#2a43362a", "#b9ca9a88");
  box(ctx, 29, 24, 422, 173, 14, "#294136", "#b1c6a293");
  box(ctx, 37, 32, 406, 155, 10, "#172d25", "#405e4b");
  for (let x = 60; x <= 420; x += 7) {
    line(ctx, x, 89, x, 171, "#274439");
  }
  label(ctx, "동전 투입구", 240, 63, 19, "#e9efbc", 950);
  line(ctx, 56, 82, 424, 82, "#4b6a53");
  box(ctx, 65, 107, 350, 51, 8, "#101f1a", "#59745c");
  for (let x = 75; x <= 405; x += 15) {
    line(ctx, x, 164, x, x % 30 === 0 ? 174 : 169, "#7e9b79");
  }
  for (const x of [50, 430]) {
    for (const y of [46, 174]) {
      box(ctx, x - 3, y - 3, 6, 6, 3, "#527260");
      line(ctx, x - 2, y + 1, x + 2, y - 1, "#1b3329");
    }
  }
  for (let x = -320; x < 830; x += 63) {
    line(ctx, 240 + (x - 240) * .31, 199, x, 396, "#a9c9972f");
  }
  for (const y of [218, 241, 270, 306, 350]) line(ctx, 14, y, 466, y, "#a9c99728");
  box(ctx, 33, 218, 72, 24, 5, "#213a2c", "#89a58b");
  label(ctx, "₩ 500", 69, 230, 13, "#e2ecbe", 900);
  box(ctx, 378, 218, 69, 24, 5, "#213a2c", "#89a58b");
  label(ctx, "1 COIN", 412, 230, 12, "#e2ecbe", 900);
  ctx.beginPath();
  ctx.ellipse(origin.x, origin.y + 18, 58, 22, 0, 0, 2 * Math.PI);
  ctx.fillStyle = "#1a33287a";
  ctx.fill();
  label(ctx, "FLICK ↑", 240, 375, 12, "#d2e6b2", 900);
}

function drawSlot(target) {
  const { center, half } = target;
  box(ctx, center - half - 8, slotY - 18, (half + 8) * 2, 36, 8, "#775d34", "#c59a58");
  box(ctx, center - half - 4, slotY - 13, (half + 4) * 2, 26, 5, "#ffc578");
  const gap = ctx.createLinearGradient(0, slotY - 7, 0, slotY + 8);
  gap.addColorStop(0, "#261810");
  gap.addColorStop(1, "#765332");
  box(ctx, center - half, slotY - 6, half * 2, 12, 3, gap);
  line(ctx, center - half + 4, slotY + 10, center + half - 4, slotY + 10, "#ffedb1", 2);
}

function drawGuide(destination, color) {
  ctx.setLineDash([5, 7]);
  line(ctx, origin.x, origin.y - 25, destination, slotY + 12, color, 2);
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(destination, slotY, 9, 0, 2 * Math.PI);
  ctx.strokeStyle = color;
  ctx.stroke();
}

function frame(now) {
  const elapsed = shot ? now - shot.start : 0;
  if (phase === "flight" && elapsed >= shot.duration) {
    shot.target = targetAt(shot.start + shot.duration);
    shot.hit = Math.abs(shot.x - shot.target.center) <= shot.target.half;
    phase = "impact";
    sound(shot.hit ? "hit" : "miss");
    if (shot.hit) {
      wins += 1;
      if (wins > best) {
        best = wins;
        newRecord = true;
        save();
      }
      updateScores();
      ui.status.textContent = wins + "연속 골인! 다음 투입구를 조준하세요.";
    }
  }
  if (phase === "impact" && elapsed >= shot.duration + (reducedMotion ? 110 : 320)) {
    if (shot.hit) {
      phase = "ready";
      targetSince = now;
      aim = null;
      shot = null;
    } else {
      endRound();
    }
  }
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  machine();
  const target = shot?.target ?? targetAt(now);
  drawSlot(target);
  if (phase === "ready") {
    const guide = drag ? swipeProjection(drag) : aim;
    if (guide !== null) drawGuide(guide, "#fff3ba");
    else if (wins === 0) drawGuide(origin.x, "#c2e8af85");
    drawCoin(ctx, origin.x, origin.y, 28);
  }
  if (phase === "flight") {
    const t = Math.min(1, elapsed / shot.duration);
    const x = origin.x + (shot.x - origin.x) * t;
    const y = origin.y + (slotY - origin.y) * t;
    drawCoin(ctx, x, y, 28 - t * 17, reducedMotion ? 1 : .35 + .65 * Math.abs(Math.cos(t * Math.PI * 3.5)));
  }
  if (phase === "impact") {
    const t = Math.min(1, (elapsed - shot.duration) / 320);
    if (!reducedMotion && shot.hit) {
      for (let ray = 0; ray < 8; ray++) {
        const angle = ray * Math.PI / 4;
        const x = Math.cos(angle);
        const y = Math.sin(angle);
        const r = 16 + t * 24;
        line(ctx, shot.x + x * r, slotY + y * r, shot.x + x * (r + 9), slotY + y * (r + 9), "#ffe4a4", 2);
      }
    }
    if (!shot.hit) drawCoin(ctx, shot.x, slotY + (reducedMotion ? 8 : t * 140), 12 + t * 6, .8);
  }
  requestAnimationFrame(frame);
}

function clampAim(x) {
  return Math.max(27, Math.min(453, x));
}

function launch(x) {
  if (phase !== "ready") return;
  armAudio();
  sound("flick");
  shot = { x: clampAim(x), start: performance.now(), duration: reducedMotion ? 85 : 245 };
  phase = "flight";
  ui.status.textContent = "동전이 날아가는 중…";
}

function endRound() {
  phase = "finished";
  shot = null;
  const tag = newRecord ? "최고 기록 경신" : "도전 종료";
  ui["result-tag"].textContent = tag;
  ui["result-score"].textContent = "이번 도전 " + wins + "연승 · 최고 " + best + "연승";
  ui.status.textContent = "동전이 튕겨 나갔어요. 이번 도전 " + wins + "연승.";
  ui.result.hidden = false;
  ui.again.focus({ preventScroll: true });
}

function resetRound() {
  wins = 0;
  newRecord = false;
  phase = "ready";
  targetSince = performance.now();
  aim = null;
  ui.result.hidden = true;
  ui.status.textContent = "동전을 투입구 쪽으로 밀어 보세요.";
  updateScores();
  field.focus({ preventScroll: true });
}

function point(event) {
  const rect = field.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * width / rect.width,
    y: (event.clientY - rect.top) * height / rect.height
  };
}

function swipeProjection({ start, current }) {
  const dy = start.y - current.y;
  if (dy < 14) return null;
  return clampAim(origin.x + (current.x - start.x) * (origin.y - slotY) / dy);
}

field.addEventListener("pointerdown", event => {
  if (phase !== "ready" || drag || event.button !== 0) return;
  const start = point(event);
  drag = { id: event.pointerId, start, current: start };
  field.setPointerCapture(event.pointerId);
  armAudio();
});
field.addEventListener("pointermove", event => {
  if (drag?.id === event.pointerId) drag.current = point(event);
});
field.addEventListener("pointerup", event => {
  if (drag?.id !== event.pointerId) return;
  const gesture = { ...drag, current: point(event) };
  drag = null;
  const distance = Math.hypot(gesture.start.x - gesture.current.x, gesture.start.y - gesture.current.y);
  if (distance < 10) {
    if (gesture.start.y < 265) launch(gesture.current.x);
    else ui.status.textContent = "동전을 위로 밀거나 투입구를 눌러 보세요.";
    return;
  }
  const projection = swipeProjection(gesture);
  if (projection !== null) launch(projection);
  else ui.status.textContent = "동전을 위로 밀어 보세요.";
});
field.addEventListener("lostpointercapture", event => {
  if (drag?.id === event.pointerId) drag = null;
});

document.addEventListener("keydown", event => {
  if (event.target instanceof HTMLButtonElement || phase === "finished") return;
  if (!["ArrowLeft", "ArrowRight", " "].includes(event.key)) return;
  event.preventDefault();
  if (phase !== "ready") return;
  if (event.key === " ") {
    if (!event.repeat) launch(aim ?? origin.x);
    return;
  }
  const step = event.shiftKey ? 3 : 12;
  aim = clampAim((aim ?? origin.x) + (event.key === "ArrowLeft" ? -step : step));
});

ui.again.addEventListener("click", resetRound);
ui.sound.addEventListener("click", () => {
  muted = !muted;
  updateSound();
  save();
  if (!muted) {
    armAudio();
    sound("flick");
  }
});

ui.download.addEventListener("click", () => {
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const g = card.getContext("2d");
  g.fillStyle = "#172b23";
  g.fillRect(0, 0, card.width, card.height);
  box(g, 38, 38, 1004, 1274, 38, "#264337", "#c7a871");
  box(g, 59, 59, 962, 1232, 29, "#264337", "#91a785");
  for (const x of [96, 984]) {
    for (const y of [97, 1253]) {
      box(g, x - 13, y - 13, 26, 26, 13, "#b5c796");
      line(g, x - 6, y + 4, x + 6, y - 4, "#435641", 3);
    }
  }
  label(g, "동전 오락실 · 도전 기록", 540, 153, 32, "#d1e3ac");
  line(g, 151, 208, 929, 208, "#91a785", 2);
  label(g, "자판기 저격수", 540, 320, 96, "#fff4d5", 950);
  label(g, "상장", 540, 435, 84, "#ffcf82", 950);
  box(g, 189, 530, 702, 136, 31, "#13251d", "#7f9b7c");
  box(g, 425, 569, 230, 54, 14, "#f3b96e");
  box(g, 447, 589, 186, 14, 5, "#3c2920");
  drawCoin(g, 540, 737, 109);
  label(g, wins + "연승", 540, 938, 130, "#fff4d5", 950);
  label(g, "최고 " + best + "연승", 540, 1064, 42, "#ffcf82", 850);
  line(g, 151, 1140, 929, 1140, "#91a785", 2);
  label(g, "자판기 500원 동전 튕겨 넣기", 540, 1205, 32, "#d1e3ac", 750);
  card.toBlob(blob => {
    if (!blob) {
      ui.status.textContent = "상장을 만들지 못했어요. 저장을 한 번 더 눌러 보세요.";
      return;
    }
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = "자판기-저격수-" + wins + "연승.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 20000);
  }, "image/png");
});

updateScores();
updateSound();
requestAnimationFrame(frame);
