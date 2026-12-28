"use strict";

const select = (selector) => document.querySelector(selector);
const pile = select("#pile");
const ink = pile.getContext("2d");
const width = 660;
const height = 388;
pile.width = width * 2;
pile.height = height * 2;
ink.scale(2, 2);

const counts = [2, 3, 4, 4, 5, 6];
const total = counts.reduce((sum, count) => sum + count, 0);
const colors = ["#f8a77c", "#acd8b3", "#ffda82", "#8dd6e7", "#eeb3d3", "#d5c2ff"];
const storageKey = "hanger-untangle.best.v1";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const startButton = select("#start");
const soundButton = select("#sound");
const choices = select("#choices");
const roundFlash = select("#round-flash");
const timeText = select("#stopwatch").firstChild;
const progress = counts.map(() => select(".rounds").appendChild(document.createElement("span")));

let state = "ready";
let round = 0;
let wires = [];
let cleared = 0;
let snags = 0;
let initialTime = 0;
let result = null;
let best = readBest();
let effect = null;
let transition = 0;
let highlighted = null;
let frame = 0;
let muted = false;
let audioContext;
let noiseBuffer;

function readBest() {
  try {
    const saved = Number(localStorage.getItem(storageKey));
    return saved > 0 && Number.isFinite(saved) ? saved : null;
  } catch {
    return null;
  }
}

function showBest() {
  select("#best").textContent = best === null ? "—" : best.toFixed(1) + "초";
}

function shuffle(values) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function wireShape() {
  const points = [[-21, -81]];
  function curve(x1, y1, x2, y2, x3, y3) {
    const [x0, y0] = points.at(-1);
    for (let i = 1; i <= 12; i++) {
      const t = i / 12;
      const u = 1 - t;
      points.push([
        u ** 3 * x0 + 3 * u ** 2 * t * x1 + 3 * u * t ** 2 * x2 + t ** 3 * x3,
        u ** 3 * y0 + 3 * u ** 2 * t * y1 + 3 * u * t ** 2 * y2 + t ** 3 * y3
      ]);
    }
  }

  curve(-26, -107, 12, -116, 23, -91);
  curve(33, -67, 0, -68, 0, -47);
  curve(0, -39, 0, -33, 0, -30);
  points.push([-177, 43]);
  curve(-189, 48, -189, 64, -176, 64);
  points.push([175, 64]);
  curve(188, 64, 191, 48, 177, 43);
  points.push([13, -25], [1, -30], [-10, -26]);
  return points;
}

const shape = wireShape();

function makePile(index) {
  const count = counts[index];
  const tiltOrder = shuffle(Array.from({ length: count }, (_, i) => i));
  const ids = shuffle(Array.from({ length: count }, (_, i) => i + 1));
  const flips = Math.random() < 0.5 ? -1 : 1;
  const angleStep = [0.42, 0.34, 0.28, 0.26, 0.23, 0.21][index];

  // All base bars cross near their shared midpoint. Slight offsets and turns
  // separate the hooks and make the order readable at both ends of the wire.
  return tiltOrder.map((slot, layer) => {
    const id = ids[layer];
    const angle = (slot - (count - 1) / 2) * angleStep;
    const dx = flips * (slot - (count - 1) / 2) * 11;
    const dy = [-3, 4, -1, 3, -4, 1][slot];
    const transform = ([x, y]) => [
      330 + dx + Math.cos(angle) * x - Math.sin(angle) * (y - 64),
      246 + dy + Math.sin(angle) * x + Math.cos(angle) * (y - 64)
    ];
    const vertices = shape.map(transform);
    const path = new Path2D();
    vertices.forEach(([x, y], index) => index ? path.lineTo(x, y) : path.moveTo(x, y));
    const tagX = count === 2 ? [-120, 120][slot] : -154 + slot * (308 / (count - 1));
    return { id, path, vertices, tag: transform([tagX, 64]), color: colors[id - 1] };
  });
}

function drawWire(context, wire, focus = false, offsetX = 0, offsetY = 0, alpha = 1) {
  context.save();
  context.translate(offsetX, offsetY);
  context.globalAlpha = alpha;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = focus ? 18 : 13;
  context.strokeStyle = "#182920";
  context.stroke(wire.path);
  context.lineWidth = focus ? 8 : 5.5;
  context.strokeStyle = wire.color;
  context.stroke(wire.path);
  context.translate(-0.6, -1.1);
  context.strokeStyle = "#fff9dd91";
  context.lineWidth = 1.15;
  context.stroke(wire.path);
  context.restore();
}

function drawTag(wire, offsetX = 0, offsetY = 0, alpha = 1) {
  const x = wire.tag[0] + offsetX;
  const y = wire.tag[1] + offsetY;
  ink.save();
  ink.globalAlpha = alpha;
  ink.beginPath();
  ink.roundRect(x - 15, y - 15, 30, 30, 7);
  ink.fillStyle = wire.color;
  ink.fill();
  ink.strokeStyle = "#182920";
  ink.lineWidth = 2;
  ink.stroke();
  ink.fillStyle = "#192820";
  ink.font = "800 19px system-ui, sans-serif";
  ink.textAlign = "center";
  ink.textBaseline = "middle";
  ink.fillText(wire.id, x, y + 0.5);
  ink.restore();
}

function draw(now = performance.now()) {
  ink.clearRect(0, 0, width, height);
  ink.strokeStyle = "#b7c9b66c";
  ink.lineWidth = 1;
  for (const [x, y, dx, dy] of [[23, 22, 1, 1], [637, 22, -1, 1], [23, 366, 1, -1], [637, 366, -1, -1]]) {
    ink.beginPath();
    ink.moveTo(x + 16 * dx, y);
    ink.lineTo(x, y);
    ink.lineTo(x, y + 16 * dy);
    ink.stroke();
  }

  function position(wire) {
    if (wire !== effect?.wire || reduceMotion.matches) return [0, 0, 1];
    const ratio = Math.min(1, (now - effect.at) / effect.duration);
    if (effect.kind === "snag") return [Math.sin(ratio * Math.PI * 6) * 11 * (1 - ratio), -8 * Math.sin(ratio * Math.PI), 1];
    return [53 * ratio, -235 * ratio ** 1.2, 1 - ratio ** 2];
  }

  const visible = effect?.kind === "pull" && !reduceMotion.matches ? [...wires, effect.wire] : wires;
  for (const wire of visible) drawWire(ink, wire, wire.id === highlighted, ...position(wire));
  for (const wire of visible) drawTag(wire, ...position(wire));
}

function updateControls() {
  select("#round").textContent = Math.min(round + 1, counts.length) + " / " + counts.length + " 라운드";
  select("#remaining").textContent = "옷걸이 " + wires.length + "개";
  select("#cleared").textContent = cleared + " / " + total;
  select("#snags").textContent = snags + "회";
  progress.forEach((segment, index) => {
    segment.className = index < round ? "complete" : index === round ? "current" : "";
  });
  choices.querySelectorAll("button").forEach((button) => {
    const available = wires.some((wire) => wire.id === Number(button.dataset.id));
    button.hidden = Number(button.dataset.id) > counts[Math.min(round, counts.length - 1)];
    button.disabled = !available || state === "finished";
  });
}

function announce(message, tone = "") {
  const status = select("#status");
  status.textContent = message;
  status.dataset.tone = tone;
}

function animate(now) {
  if (state === "playing") {
    const time = ((now - initialTime) / 1000 + snags * 2).toFixed(1);
    if (time !== timeText.data) timeText.data = time;
  }
  if (effect) {
    if (now >= effect.at + effect.duration) effect = null;
    draw(now);
  }
  frame = state === "playing" || effect ? requestAnimationFrame(animate) : 0;
}

function begin(usePreview = false) {
  clearTimeout(transition);
  round = 0;
  cleared = 0;
  snags = 0;
  result = null;
  state = "playing";
  if (!usePreview) wires = makePile(0);
  effect = null;
  highlighted = null;
  roundFlash.textContent = "";
  initialTime = performance.now();
  timeText.data = "0.0";
  select("#result").hidden = true;
  startButton.innerHTML = '처음부터 <span aria-hidden="true">↻</span>';
  announce("맨 위 철사나 철사에 붙은 번호를 눌러 보세요.");
  updateControls();
  draw();
  if (!frame) frame = requestAnimationFrame(animate);
}

function finish(now) {
  state = "finished";
  const seconds = Math.max(0.1, Math.round(((now - initialTime) / 1000 + snags * 2) * 10) / 10);
  const record = best === null || seconds < best;
  if (record) {
    best = seconds;
    try {
      localStorage.setItem(storageKey, String(best));
    } catch {
      // The current result still works with storage disabled.
    }
  }
  result = { seconds, snags, record };
  timeText.data = seconds.toFixed(1);
  showBest();
  select("#verdict").textContent = record ? "새 최고 기록! 6라운드 완료" : "6라운드 완료!";
  select("#result").hidden = false;
  startButton.innerHTML = '바로 재도전 <span aria-hidden="true">↻</span>';
  announce("엉킨 옷걸이를 모두 정리했어요.");
  roundFlash.textContent = "정리 완료!";
  playSound("finish");
}

function choose(id) {
  if (state === "finished" || !wires.length || effect) return;
  const wire = wires.find((item) => item.id === id);
  if (!wire) return;
  if (state === "ready") begin(true);
  const now = performance.now();
  highlighted = null;

  if (wire !== wires.at(-1)) {
    snags++;
    effect = { kind: "snag", at: now, duration: reduceMotion.matches ? 100 : 280, wire };
    announce(id + "번이 걸렸어요. 위에 덮인 철사부터! +2초", "error");
    playSound("snag");
    updateControls();
    return;
  }

  wires.pop();
  cleared++;
  effect = { kind: "pull", at: now, duration: reduceMotion.matches ? 70 : 230, wire };
  announce(id + "번이 쏙 빠졌어요!");
  playSound("pull");

  if (!wires.length) {
    round++;
    if (round === counts.length) {
      finish(now);
    } else {
      roundFlash.textContent = "한 뭉치 끝!";
      transition = setTimeout(() => {
        roundFlash.textContent = "";
        effect = null;
        wires = makePile(round);
        announce("새 뭉치예요. 어디가 맨 위일까요?");
        updateControls();
        draw();
        playSound("rattle");
      }, reduceMotion.matches ? 140 : 520);
    }
  }
  updateControls();
  draw(now);
}

function hit(x, y) {
  const nearestTag = [...wires].reverse().find(({ tag }) => Math.abs(x - tag[0]) < 23 && Math.abs(y - tag[1]) < 23);
  if (nearestTag) return nearestTag;
  let bestDistance = 22;
  let found = null;
  for (const wire of [...wires].reverse()) {
    for (let i = 1; i < wire.vertices.length; i++) {
      const [ax, ay] = wire.vertices[i - 1];
      const [bx, by] = wire.vertices[i];
      const dx = bx - ax;
      const dy = by - ay;
      const ratio = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      const distance = Math.hypot(x - ax - ratio * dx, y - ay - ratio * dy);
      if (distance < bestDistance) {
        bestDistance = distance;
        found = wire;
      }
    }
    if (bestDistance < 6.5) break;
  }
  return found;
}

pile.addEventListener("click", (event) => {
  const rect = pile.getBoundingClientRect();
  const wire = hit((event.clientX - rect.left) * width / rect.width, (event.clientY - rect.top) * height / rect.height);
  if (wire) choose(wire.id);
});

colors.forEach((color, index) => {
  const id = index + 1;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "choice";
  button.dataset.id = id;
  button.style.setProperty("--wire", color);
  button.textContent = id;
  button.setAttribute("aria-label", id + "번 옷걸이");
  button.addEventListener("click", () => choose(id));
  const highlight = () => {
    if (button.disabled) return;
    highlighted = id;
    draw();
  };
  const reset = () => {
    if (highlighted !== id) return;
    highlighted = null;
    draw();
  };
  button.addEventListener("pointerenter", highlight);
  button.addEventListener("focus", highlight);
  button.addEventListener("pointerleave", reset);
  button.addEventListener("blur", reset);
  choices.appendChild(button);
});

document.addEventListener("keydown", (event) => {
  if (!/^[1-6]$/.test(event.key) || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  choose(Number(event.key));
});

startButton.addEventListener("click", () => {
  begin(state === "ready");
  playSound("rattle");
});

soundButton.addEventListener("click", () => {
  muted = !muted;
  soundButton.setAttribute("aria-pressed", String(muted));
  soundButton.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  if (!muted) playSound("rattle");
});

function playSound(kind) {
  if (muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audioContext ??= new Audio();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
    const now = audioContext.currentTime;

    function tone(frequency, end, delay, duration, volume, type = "sine") {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const at = now + delay;
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, at);
      oscillator.frequency.exponentialRampToValueAtTime(end, at + duration);
      gain.gain.setValueAtTime(0.001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(at);
      oscillator.stop(at + duration + 0.01);
    }

    function tick(delay, frequency, duration, volume) {
      if (!noiseBuffer) {
        noiseBuffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate / 5), audioContext.sampleRate);
        const samples = noiseBuffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      const source = audioContext.createBufferSource();
      const filter = audioContext.createBiquadFilter();
      const gain = audioContext.createGain();
      const at = now + delay;
      source.buffer = noiseBuffer;
      filter.type = "bandpass";
      filter.frequency.value = frequency;
      filter.Q.value = 3;
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
      source.connect(filter).connect(gain).connect(audioContext.destination);
      source.start(at);
      source.stop(at + duration);
    }

    if (kind === "rattle") {
      [0, 0.037, 0.078].forEach((delay, i) => {
        tick(delay, 2600 + i * 450, 0.055, 0.11);
        tone(1250 + i * 370, 1100 + i * 340, delay, 0.064, 0.034);
      });
    } else if (kind === "pull") {
      tick(0, 2100, 0.09, 0.09);
      tone(490, 1260, 0, 0.13, 0.076, "triangle");
      tone(1760, 1630, 0.055, 0.13, 0.026);
    } else if (kind === "snag") {
      tick(0, 2750, 0.095, 0.14);
      tone(435, 112, 0, 0.19, 0.083, "triangle");
      tone(1410, 950, 0.045, 0.12, 0.04);
    } else {
      tone(760, 754, 0, 0.28, 0.075);
      tone(1160, 1155, 0.09, 0.38, 0.06);
      tone(2300, 2220, 0.09, 0.21, 0.024);
    }
  } catch {
    // Audio availability does not affect the puzzle.
  }
}

select("#download").addEventListener("click", () => {
  if (!result) return;
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const ctx = card.getContext("2d");
  const fontFamily = 'system-ui, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", sans-serif';
  function label(text, x, y, size, color, weight = 750) {
    ctx.font = weight + " " + size + "px " + fontFamily;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.fillText(text, x, y);
  }
  ctx.fillStyle = "#efede3";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#262e25";
  ctx.fillRect(36, 36, 1008, 1278);
  ctx.fillStyle = "#fbf6e6";
  ctx.fillRect(42, 42, 996, 1266);
  ctx.strokeStyle = "#ada58e";
  ctx.lineWidth = 2;
  ctx.strokeRect(61, 61, 958, 1228);
  label("동네 세탁소", 540, 139, 34, "#4f594a");
  label("철사 옷걸이 정리상", 540, 255, 81, "#20332c", 900);
  label("얽힌 갈고리 사이에서 하나씩 쏙!", 540, 328, 37, "#515849", 650);

  ctx.fillStyle = "#263a31";
  ctx.beginPath();
  ctx.roundRect(116, 382, 848, 425, 30);
  ctx.fill();
  ctx.save();
  ctx.translate(540, 623);
  ctx.scale(1.22, 1.22);
  [-0.38, -0.1, 0.21].forEach((angle, i) => {
    ctx.save();
    ctx.rotate(angle);
    const path = new Path2D();
    shape.forEach(([x, y], index) => index ? path.lineTo(x, y) : path.moveTo(x, y));
    drawWire(ctx, { path, color: colors[i] });
    ctx.restore();
  });
  ctx.restore();

  label(result.seconds.toFixed(1) + "초", 540, 975, 107, "#a73e20", 900);
  label("6라운드 완료   ·   걸림 " + result.snags + "회", 540, 1048, 41, "#20332c");
  ctx.beginPath();
  ctx.setLineDash([8, 8]);
  ctx.moveTo(132, 1112);
  ctx.lineTo(948, 1112);
  ctx.stroke();
  label("엉킨 철사 옷걸이 걸리지 않게 하나씩 빼내기", 540, 1191, 31, "#515849", 650);
  label(new Intl.DateTimeFormat("ko-KR", { dateStyle: "long" }).format(new Date()), 540, 1245, 28, "#515849", 650);

  const link = document.createElement("a");
  link.href = card.toDataURL("image/png");
  link.download = "철사-옷걸이-정리상.png";
  document.body.appendChild(link);
  link.click();
  link.remove();
});

wires = makePile(0);
showBest();
updateControls();
draw();
