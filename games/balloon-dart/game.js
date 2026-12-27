"use strict";

const $ = (id) => document.getElementById(id);
const canvas = $("arena");
const ctx = canvas.getContext("2d");
const booth = canvas.closest(".booth");
const duration = 60;
const shotDelay = 235;
const compact = matchMedia("(max-width: 580px)");
const types = {
  normal: { light: "#ffc1d2", base: "#f36e9c", dark: "#a82f68", points: 10 },
  bonus: { light: "#c2ffeb", base: "#55d4b8", dark: "#1c7979", points: 25 },
  gold: { light: "#fff3be", base: "#ffca5b", dark: "#bb641d", points: 50 },
  bomb: { light: "#9e80b4", base: "#654b79", dark: "#342b50", points: -20 },
};

function getStored(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The current session still works when storage is unavailable.
  }
}

const recordKey = "festival-darts-record-v1";
const soundKey = "festival-darts-muted-v1";
const stored = getStored(recordKey, {});
let best = {
  score: Number.isFinite(stored.score) ? stored.score : 0,
  accuracy: Number.isFinite(stored.accuracy) ? stored.accuracy : 0,
};
let muted = getStored(soundKey, false) === true;
let audioCtx;
let width;
let height;
let targets;
let effects = [];
let game = null;
let frame = 0;

function setSoundLabel() {
  $("sound").textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  $("sound").setAttribute("aria-pressed", String(muted));
}

function prepareSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!muted && Audio) {
    audioCtx ??= new Audio();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  }
}

function playSound(type) {
  if (muted || audioCtx?.state !== "running") return;
  const start = audioCtx.currentTime;
  const length = type === "bomb" ? 0.18 : 0.09;
  const noise = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * length), audioCtx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const burst = audioCtx.createBufferSource();
  burst.buffer = noise;
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = type === "bomb" ? 430 : type === "miss" ? 1200 : 3800;
  const volume = audioCtx.createGain();
  volume.gain.setValueAtTime(type === "miss" ? 0.065 : 0.31, start);
  volume.gain.exponentialRampToValueAtTime(0.001, start + length);
  burst.connect(filter).connect(volume).connect(audioCtx.destination);
  burst.start(start);
  if (type === "miss") return;
  const tone = audioCtx.createOscillator();
  const toneGain = audioCtx.createGain();
  tone.frequency.setValueAtTime({ bomb: 115, normal: 450, bonus: 700, gold: 1020 }[type], start);
  tone.frequency.exponentialRampToValueAtTime(type === "bomb" ? 44 : 245, start + length);
  toneGain.gain.setValueAtTime(0.18, start);
  toneGain.gain.exponentialRampToValueAtTime(0.001, start + length);
  tone.connect(toneGain).connect(audioCtx.destination);
  tone.start(start);
  tone.stop(start + length);
}

function updateRecords() {
  $("best-score").textContent = best.score.toLocaleString("ko-KR");
  $("best-accuracy").textContent = best.accuracy + "%";
}

function makeTargets() {
  const columns = compact.matches ? 3 : 4;
  const rows = compact.matches ? 4 : 3;
  const order = ["normal", "bonus", "normal", "bomb", "gold", "normal", "bonus", "normal", "bomb", "normal", "gold", "normal"];
  targets = Array.from({ length: rows * columns }, (_, i) => ({
    x: width * (0.15 + (i % columns) * 0.7 / (columns - 1)),
    y: height * (0.20 + Math.floor(i / columns) * 0.62 / (rows - 1)),
    type: order[i],
    phase: i * 1.69,
    reappear: 0,
  }));
}

function resize() {
  const box = canvas.getBoundingClientRect();
  const density = Math.min(devicePixelRatio || 1, 2);
  width = compact.matches ? 600 : 900;
  height = compact.matches ? 700 : 520;
  canvas.width = Math.max(1, Math.round(box.width * density));
  canvas.height = Math.max(1, Math.round(box.height * density));
  makeTargets();
  effects = [];
  if (!game?.running) paint(0);
}

function shape(c, x, y, rx, ry, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

function line(c, color, thickness, x1, y1, x2, y2) {
  c.strokeStyle = color;
  c.lineWidth = thickness;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

function backdrop(c, w, h) {
  const wall = c.createLinearGradient(0, 0, 0, h);
  wall.addColorStop(0, "#4b294d");
  wall.addColorStop(1, "#261a37");
  c.fillStyle = wall;
  c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 58) {
    c.fillStyle = x % 116 ? "#130b2228" : "#fa8a9a11";
    c.fillRect(x, 0, 58, h);
    line(c, "#e69da220", 1, x, 0, x, h);
  }
  c.strokeStyle = "#ffc08c78";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 20);
  c.quadraticCurveTo(w / 2, 72, w, 20);
  c.stroke();
  const flags = ["#fd879a", "#ffd078", "#79d5c0"];
  for (let i = 0; i < 13; i++) {
    const fraction = (i + 0.5) / 13;
    const x = w * fraction;
    const y = 20 + 104 * fraction * (1 - fraction);
    c.fillStyle = flags[i % flags.length];
    c.beginPath();
    c.moveTo(x - 11, y - 1);
    c.lineTo(x + 11, y - 1);
    c.lineTo(x, y + 18);
    c.fill();
  }
  c.fillStyle = "#190f2a";
  c.fillRect(0, h - 21, w, 21);
  line(c, "#aa687c", 3, 0, h - 21, w, h - 21);
}

function balloon(c, x, y, r, type) {
  const palette = types[type];
  const shine = c.createRadialGradient(x - r * 0.35, y - r * 0.45, 0, x, y, r * 1.18);
  shine.addColorStop(0, palette.light);
  shine.addColorStop(.55, palette.base);
  shine.addColorStop(1, palette.dark);
  shape(c, x + 4, y + 9, r, r * 1.12, "#190f2c55");
  c.strokeStyle = palette.light;
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(x, y + r);
  c.bezierCurveTo(x - 12, y + r + 17, x + 13, y + r + 22, x + 1, y + r + 34);
  c.stroke();
  c.fillStyle = palette.base;
  c.beginPath();
  c.moveTo(x, y + r);
  c.lineTo(x - 6, y + r + 10);
  c.lineTo(x + 6, y + r + 10);
  c.fill();
  shape(c, x, y, r, r * 1.12, shine);
  c.strokeStyle = palette.light;
  c.lineWidth = 1.3;
  c.stroke();
  shape(c, x - r * .41, y - r * .49, r * .14, r * .22, "#ffffff6c");
  c.fillStyle = type === "bomb" ? "#fff0ec" : "#493046";
  c.font = "900 " + r + "px system-ui, \"Noto Sans CJK KR\", sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText({ normal: "", bonus: "+", gold: "★", bomb: "×" }[type], x, y + 2);
}

function targetPosition(target, seconds) {
  const gold = target.type === "gold";
  return {
    x: target.x + Math.sin(seconds * (gold ? 8.2 : 1.9) + target.phase) * (gold ? 46 : 12),
    y: target.y + Math.cos(seconds * (gold ? 6.1 : 1.5) + target.phase) * (gold ? 23 : 9),
    r: gold ? 29 : target.type === "bonus" ? 34 : 36,
  };
}

function aimAt(seconds) {
  const scan = (value) => 1 - Math.abs((value % 2) - 1);
  const speed = 1 + seconds * 0.008;
  return {
    x: width * (.065 + .87 * scan(seconds * .62 * speed)),
    y: height * (.13 + .76 * scan(seconds * .43 * speed + .35)),
  };
}

function drawAim(c, x, y, flash) {
  const color = flash ? "#ffd071" : "#fff5df";
  line(c, "#fff1db5c", 1.6, 0, y, width, y);
  line(c, "#fff1db5c", 1.6, x, 42, x, height - 22);
  c.strokeStyle = "#24132f";
  c.lineWidth = 7;
  c.beginPath();
  c.arc(x, y, flash ? 25 : 18, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = 3;
  c.stroke();
  line(c, color, 2, x - 26, y, x - 9, y);
  line(c, color, 2, x + 9, y, x + 26, y);
  line(c, color, 2, x, y - 26, x, y - 9);
  line(c, color, 2, x, y + 9, x, y + 26);
  shape(c, x, y, 3, 3, color);
}

function drawEffects(seconds) {
  effects = effects.filter((effect) => seconds - effect.time < .66);
  for (const effect of effects) {
    const age = (seconds - effect.time) / .66;
    ctx.globalAlpha = Math.max(0, 1 - age);
    if (effect.burst) {
      for (let i = 0; i < 10; i++) {
        const angle = i * Math.PI / 5;
        const spread = 15 + age * (55 + (i % 3) * 11);
        shape(ctx, effect.x + Math.cos(angle) * spread, effect.y + Math.sin(angle) * spread, 4, 4, effect.color);
      }
    }
    ctx.font = "900 32px system-ui, \"Noto Sans CJK KR\", sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeStyle = "#24132f";
    ctx.lineWidth = 6;
    const x = Math.max(55, Math.min(width - 55, effect.x));
    const y = Math.max(68, effect.y - 17 - age * 48);
    ctx.strokeText(effect.label, x, y);
    ctx.fillStyle = effect.color;
    ctx.fillText(effect.label, x, y);
    ctx.globalAlpha = 1;
  }
}

function paint(seconds) {
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  backdrop(ctx, width, height);
  for (const target of targets) {
    if (seconds < target.reappear) continue;
    const position = targetPosition(target, seconds);
    balloon(ctx, position.x, position.y, position.r, target.type);
  }
  if (game?.running) {
    const aim = aimAt(seconds);
    drawAim(ctx, aim.x, aim.y, seconds * 1000 - game.lastShot < 120);
    drawEffects(seconds);
  }
}

function accuracy() {
  return game.shots ? Math.round(game.hits * 100 / game.shots) : 0;
}

function updateStats() {
  $("score").textContent = game.score.toLocaleString("ko-KR");
  $("combo").textContent = game.combo;
  $("accuracy").textContent = accuracy() + "%";
}

function startGame() {
  if (game?.running) return;
  prepareSound();
  cancelAnimationFrame(frame);
  makeTargets();
  effects = [];
  game = { running: true, start: performance.now(), lastShot: -Infinity, score: 0, shots: 0, hits: 0, combo: 0, bestCombo: 0, shownSecond: null };
  $("intro").hidden = true;
  $("result").hidden = true;
  $("throw").hidden = false;
  booth.classList.add("active");
  updateStats();
  tick(game.start);
  $("throw").focus({ preventScroll: true });
}

function tick(now) {
  if (!game.running) return;
  const seconds = Math.max(0, (now - game.start) / 1000);
  const remaining = Math.max(0, duration - seconds);
  const shown = Math.ceil(remaining);
  if (shown !== game.shownSecond) {
    $("time").firstChild.nodeValue = shown;
    game.shownSecond = shown;
  }
  $("time-fill").style.transform = "scaleX(" + remaining / duration + ")";
  if (!remaining) {
    finishGame();
    return;
  }
  paint(seconds);
  frame = requestAnimationFrame(tick);
}

function throwDart() {
  if (!game?.running) return;
  const elapsed = performance.now() - game.start;
  if (elapsed >= duration * 1000) {
    tick(game.start + elapsed);
    return;
  }
  if (elapsed - game.lastShot < shotDelay) return;
  const seconds = elapsed / 1000;
  game.lastShot = elapsed;
  game.shots++;
  const aim = aimAt(seconds);
  const hit = targets.findLast((target) => {
    if (target.reappear > seconds) return false;
    const { x, y, r } = targetPosition(target, seconds);
    return ((aim.x - x) / r) ** 2 + ((aim.y - y) / (r * 1.12)) ** 2 <= 1;
  });

  if (!hit) {
    game.combo = 0;
    effects.push({ ...aim, time: seconds, label: "빗나감", color: "#f3dce4", burst: false });
  } else {
    hit.reappear = seconds + .52;
    const position = targetPosition(hit, seconds);
    let points = types[hit.type].points;
    if (hit.type === "bomb") {
      game.combo = 0;
    } else {
      game.hits++;
      game.combo++;
      game.bestCombo = Math.max(game.bestCombo, game.combo);
      points += Math.min(game.combo - 1, 5) * 5;
    }
    game.score = Math.max(0, game.score + points);
    effects.push({
      ...position, time: seconds, burst: true,
      label: points > 0 ? "+" + points : "−20",
      color: hit.type === "bomb" ? "#ff9aab" : types[hit.type].light,
    });
  }
  playSound(hit?.type ?? "miss");
  updateStats();
}

function finishGame() {
  if (!game.running) return;
  game.running = false;
  cancelAnimationFrame(frame);
  const newRecord = game.score > best.score || accuracy() > best.accuracy;
  best.score = Math.max(best.score, game.score);
  best.accuracy = Math.max(best.accuracy, accuracy());
  store(recordKey, best);
  updateRecords();
  booth.classList.remove("active");
  $("throw").hidden = true;
  $("result-tag").textContent = newRecord ? "최고 기록 경신" : "도전 완료";
  $("final-score").textContent = game.score.toLocaleString("ko-KR");
  $("final-accuracy").textContent = accuracy() + "%";
  $("final-combo").textContent = game.bestCombo;
  $("save-status").textContent = "";
  $("result").hidden = false;
  $("result-title").focus({ preventScroll: true });
}

function cardText(c, content, x, y, size, color = "#fff4df") {
  c.fillStyle = color;
  c.font = "900 " + size + "px system-ui, \"Noto Sans CJK KR\", sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(content, x, y);
}

async function saveCard() {
  const result = { score: game.score.toLocaleString("ko-KR"), accuracy: accuracy() + "%", combo: String(game.bestCombo) };
  const button = $("save");
  button.disabled = true;
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const c = card.getContext("2d");
  try {
    await document.fonts.ready;
    backdrop(c, card.width, card.height);
    c.fillStyle = "#281933";
    c.fillRect(79, 114, 922, 1122);
    c.strokeStyle = "#ffcd78";
    c.lineWidth = 4;
    c.strokeRect(79, 114, 922, 1122);
    c.strokeStyle = "#8a576c";
    c.lineWidth = 2;
    c.strokeRect(94, 129, 892, 1092);
    balloon(c, 212, 264, 50, "bonus");
    balloon(c, 540, 236, 58, "gold");
    balloon(c, 866, 264, 50, "normal");
    cardText(c, "밤 축제 · 다트 부스", 540, 375, 34, "#ffd487");
    cardText(c, "축제 명사수 상장", 540, 466, 86);
    line(c, "#936778", 2, 175, 549, 905, 549);
    cardText(c, "최종 점수", 540, 621, 42, "#e0bedb");
    cardText(c, result.score, 540, 741, 154, "#ffd076");
    line(c, "#936778", 2, 175, 848, 905, 848);
    cardText(c, "명중률", 340, 919, 40, "#e0bedb");
    cardText(c, "최고 콤보", 740, 919, 40, "#e0bedb");
    cardText(c, result.accuracy, 340, 1001, 73);
    cardText(c, result.combo, 740, 1001, 73);
    cardText(c, "60초 풍선 다트 도전 완료", 540, 1145, 34, "#ffd487");
    const blob = await new Promise((resolve) => card.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("PNG export failed");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "축제-명사수-상장.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    $("save-status").textContent = "상장 다운로드를 요청했어요.";
  } catch {
    $("save-status").textContent = "상장을 만들 수 없어요. 다시 시도해 주세요.";
  } finally {
    button.disabled = false;
  }
}

$("sound").addEventListener("click", () => {
  muted = !muted;
  store(soundKey, muted);
  setSoundLabel();
  prepareSound();
});
$("start").addEventListener("click", startGame);
$("retry").addEventListener("click", startGame);
$("throw").addEventListener("click", throwDart);
canvas.addEventListener("pointerup", (event) => {
  if (event.isPrimary && event.pointerType === "touch") throwDart();
});
canvas.addEventListener("click", (event) => {
  if (event.pointerType !== "touch") throwDart();
});
$("save").addEventListener("click", saveCard);
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || !game?.running) return;
  if (event.target.closest?.("button") && event.target !== $("throw")) return;
  event.preventDefault();
  if (!event.repeat) throwDart();
});
new ResizeObserver(resize).observe(canvas);
setSoundLabel();
updateRecords();
resize();
document.fonts.ready.then(() => { if (!game?.running) paint(0); });
