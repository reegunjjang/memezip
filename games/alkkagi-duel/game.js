"use strict";

const SIZE = 480;
const EDGE = 20;
const RADIUS = 15;
const MAX_PULL = 100;
const MAX_SPEED = 1090;
const STEP = 1 / 144;
const DRAG = Math.exp(-2.34 * STEP);
const SHOTS = 5;
const levels = [
  ["첫 알", [[240, 322]], [[240, 100]]],
  ["모서리", [[163, 313]], [[326, 150]]],
  ["한 줄로", [[240, 326]], [[240, 155], [240, 105]]],
  ["양 갈래", [[147, 322], [333, 322]], [[133, 128], [348, 117]]],
  ["엇박자", [[151, 313], [323, 325]], [[233, 139], [364, 184]]],
  ["삼각 대형", [[133, 322], [345, 329]], [[124, 137], [241, 116], [351, 150]]],
  ["비껴치기", [[131, 275], [338, 337]], [[104, 110], [296, 134], [386, 217]]],
  ["엇갈린 세 알", [[140, 322], [333, 320], [239, 374]], [[146, 130], [254, 172], [376, 131]]],
  ["연쇄 충돌", [[127, 304], [349, 323], [242, 375]], [[124, 140], [124, 90], [317, 158], [361, 112]]],
  ["기원 결승", [[133, 322], [347, 323], [241, 368]], [[127, 131], [242, 156], [242, 106], [357, 132]]]
];

const byId = (id) => document.getElementById(id);
const canvas = byId("board");
const context = canvas.getContext("2d");
const storageKey = "alkkagi-duel-v1";
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const defaults = { stage: 0, streak: 0, bestStage: 0, bestStreak: 0, muted: false };

function readRecord() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey)) || {};
    const record = { ...defaults };
    for (const key of ["stage", "streak", "bestStage", "bestStreak"]) {
      if (Number.isInteger(saved[key])) record[key] = clamp(saved[key], 0, levels.length);
    }
    record.stage = Math.min(record.stage, levels.length - 1);
    record.muted = saved.muted === true;
    return record;
  } catch {
    return { ...defaults };
  }
}

const record = readRecord();
function saveRecord() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(record));
  } catch {
    // Play remains available when browser storage is disabled.
  }
}

const progress = byId("progress");
for (let i = 0; i < levels.length; i++) progress.append(document.createElement("li"));

let stage;
let stones;
let phase;
let shots;
let drag = null;
let keyboardAim = null;
let aiAim = null;
let aiTimer = 0;
let resultNext = 0;
let elapsed = 0;
let accumulator = 0;
let sparks = [];
let lastTime = 0;

function makeStones(level) {
  return level.slice(1).flatMap((positions, team) => positions.map(([x, y], index) => ({
    x, y, team, number: index + 1, vx: 0, vy: 0, out: false
  })));
}

function start(index) {
  stage = index;
  stones = makeStones(levels[stage]);
  phase = "ready";
  shots = SHOTS;
  drag = keyboardAim = aiAim = null;
  sparks = [];
  byId("result").hidden = true;
  canvas.removeAttribute("inert");
  updateUi();
}

function updateUi() {
  byId("stage-number").textContent = String(stage + 1).padStart(2, "0");
  byId("stage-name").textContent = levels[stage][0];
  for (const [i, bar] of Array.from(progress.children).entries()) {
    bar.dataset.state = i < record.bestStage ? "cleared" : "";
    bar.toggleAttribute("aria-current", i === stage);
    if (i === stage) bar.setAttribute("aria-current", "step");
  }
  byId("black-count").textContent = count(stones, 0);
  byId("white-count").textContent = count(stones, 1);
  byId("best-stage").textContent = record.bestStage;
  byId("best-streak").textContent = record.bestStreak;
  byId("sound").textContent = record.muted ? "소리 꺼짐" : "소리 켜짐";
  byId("sound").setAttribute("aria-pressed", String(record.muted));
  const messages = {
    ready: `내 차례 · 남은 한 방 ${shots}회`,
    player: "흑돌이 굴러가는 중",
    "ai-aim": "백돌 반격 준비!",
    ai: "백돌의 반격!",
    won: "판 돌파!",
    lost: "도전 종료"
  };
  if (byId("status").textContent !== messages[phase]) byId("status").textContent = messages[phase];
}

function count(list, team) {
  return list.filter((stone) => stone.team === team && !stone.out).length;
}

function physics(list, onHit) {
  let moving = false;
  for (const stone of list) {
    if (stone.out) continue;
    stone.x += stone.vx * STEP;
    stone.y += stone.vy * STEP;
    stone.vx *= DRAG;
    stone.vy *= DRAG;
    if (Math.hypot(stone.vx, stone.vy) < 13) stone.vx = stone.vy = 0;
    if (stone.x < EDGE || stone.x > SIZE - EDGE || stone.y < EDGE || stone.y > SIZE - EDGE) {
      stone.out = true;
      if (onHit) onHit(stone.x, stone.y, 165, stone.team);
    }
  }
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.out) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (b.out) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      if (distance >= RADIUS * 2) continue;
      const nx = distance ? dx / distance : 1;
      const ny = distance ? dy / distance : 0;
      const shift = (2 * RADIUS - distance) / 2;
      a.x -= nx * shift;
      a.y -= ny * shift;
      b.x += nx * shift;
      b.y += ny * shift;
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing <= 0) continue;
      const impulse = closing * .97;
      a.vx -= nx * impulse;
      a.vy -= ny * impulse;
      b.vx += nx * impulse;
      b.vy += ny * impulse;
      if (onHit && closing > 33) onHit((a.x + b.x) / 2, (a.y + b.y) / 2, closing);
    }
    if (a.vx || a.vy) moving = true;
  }
  return moving;
}

function fire(stone, angle, power) {
  stone.vx = Math.cos(angle) * power * MAX_SPEED;
  stone.vy = Math.sin(angle) * power * MAX_SPEED;
}

function chooseCounter() {
  const friendly = count(stones, 1);
  const enemies = count(stones, 0);
  const offsets = stage < 3 ? [.13, -.17, .24] : [0, .12, -.12, .25, -.25, .4, -.4];
  const powers = stage < 3 ? [.48, .62] : [.55, .71, .89];
  let best = null;
  for (const [index, stone] of stones.entries()) {
    if (stone.out || stone.team !== 1) continue;
    for (const target of stones) {
      if (target.out || target.team !== 0) continue;
      const bearing = Math.atan2(target.y - stone.y, target.x - stone.x);
      for (const offset of offsets) {
        for (const power of powers) {
          const angle = bearing + offset;
          const trial = stones.map((item) => ({ ...item }));
          fire(trial[index], angle, power);
          for (let step = 0; step < 300 && physics(trial); step++) {
            // Simulate the shot using the same collision rules as the board.
          }
          const damage = trial.reduce((total, item, i) => {
            if (item.out || item.team !== 0) return total;
            const edgeDistance = (p) => Math.min(p.x - EDGE, p.y - EDGE, SIZE - EDGE - p.x, SIZE - EDGE - p.y);
            return total + (edgeDistance(stones[i]) - edgeDistance(item)) * .036;
          }, 0);
          const score = (enemies - count(trial, 0)) * 90 - (friendly - count(trial, 1)) * 110 + damage - power * .25;
          if (!best || score > best.score) best = { stone, angle, power, score };
        }
      }
    }
  }
  return best;
}

function launch(aim, isPlayer) {
  drag = keyboardAim = null;
  elapsed = accumulator = 0;
  fire(aim.stone, aim.angle, aim.power);
  phase = isPlayer ? "player" : "ai";
  if (isPlayer) shots--;
  updateUi();
}

function finish(won, detail) {
  phase = won ? "won" : "lost";
  const final = stage === levels.length - 1;
  resultNext = won ? (final ? 0 : stage + 1) : stage;
  if (won) {
    record.streak++;
    record.bestStreak = Math.max(record.bestStreak, record.streak);
    record.bestStage = Math.max(record.bestStage, stage + 1);
  }
  if (!won || final) record.streak = 0;
  record.stage = resultNext;
  saveRecord();
  byId("result-label").textContent = `${stage + 1}판 · ${levels[stage][0]}`;
  byId("result-title").textContent = won ? (final ? "열 판 돌파!" : "판 돌파!") : "다시 한 판";
  byId("result-detail").textContent = detail;
  byId("continue").textContent = won ? (final ? "첫 판부터 다시" : "다음 판") : "같은 판 재도전";
  canvas.setAttribute("inert", "");
  byId("result").hidden = false;
  byId("continue").focus({ preventScroll: true });
  updateUi();
}

function resolveShot() {
  const black = count(stones, 0);
  const white = count(stones, 1);
  if (!black) {
    finish(false, white ? "흑돌이 모두 판 밖으로 나갔어요." : "두 팀의 돌이 모두 떨어졌어요.");
  } else if (!white) {
    finish(true, stage === levels.length - 1 ? "동네 알까기 고수 단증을 저장해 보세요." : "백돌을 모두 판 밖으로 밀어냈어요.");
  } else if (phase === "player") {
    aiAim = chooseCounter();
    phase = "ai-aim";
    aiTimer = .58;
  } else if (shots === 0) {
    finish(false, "다섯 번의 기회를 모두 썼어요.");
  } else {
    phase = "ready";
  }
  updateUi();
}

let audio;
let noise;
let lastSound = -1;
function prepareSound() {
  if (record.muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!audio) {
    audio = new Audio();
    noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .045), audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / (samples.length * .16));
  }
  if (audio.state === "suspended") audio.resume().catch(() => {});
}

function impact(x, y, force, team) {
  sparks.push({ x, y, age: 0, team });
  if (team !== undefined) updateUi();
  if (record.muted || !audio || audio.state !== "running" || audio.currentTime - lastSound < .035) return;
  const time = audio.currentTime;
  lastSound = time;
  const source = audio.createBufferSource();
  source.buffer = noise;
  source.playbackRate.value = team === undefined ? 1.18 : .68;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = team === undefined ? 2320 : 530;
  filter.Q.value = 1;
  const gain = audio.createGain();
  gain.gain.value = clamp(force / 1200, .025, .38);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(time);
}

function position(event) {
  const box = canvas.getBoundingClientRect();
  return { x: (event.clientX - box.left) * SIZE / box.width, y: (event.clientY - box.top) * SIZE / box.height };
}

canvas.addEventListener("pointerdown", (event) => {
  if (phase !== "ready" || drag || event.button !== 0) return;
  const { x, y } = position(event);
  const stone = stones.filter((item) => !item.out && item.team === 0)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  if (!stone || Math.hypot(stone.x - x, stone.y - y) > 34) return;
  prepareSound();
  keyboardAim = null;
  drag = { stone, x, y, power: 0, angle: 0, pointer: event.pointerId };
  canvas.setPointerCapture(event.pointerId);
});

function updateDrag(event) {
  if (!drag || event.pointerId !== drag.pointer) return;
  const { x, y } = position(event);
  drag.angle = Math.atan2(drag.y - y, drag.x - x);
  drag.power = clamp(Math.hypot(drag.x - x, drag.y - y) / MAX_PULL, 0, 1);
}

canvas.addEventListener("pointermove", updateDrag);
canvas.addEventListener("pointerup", (event) => {
  if (event.pointerId !== drag?.pointer) return;
  updateDrag(event);
  if (drag.power > .06) launch(drag, true);
  else drag = null;
});
for (const eventName of ["pointercancel", "lostpointercapture"]) {
  canvas.addEventListener(eventName, (event) => {
    if (event.pointerId === drag?.pointer) drag = null;
  });
}

canvas.addEventListener("keydown", (event) => {
  if (phase !== "ready" || drag || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "1", "2", "3", "+", "=", "-", " "].includes(event.key)) return;
  event.preventDefault();
  if (event.repeat && event.key === " ") return;
  if (!keyboardAim) {
    const stone = stones.find((item) => !item.out && item.team === 0);
    keyboardAim = { stone, angle: -Math.PI / 2, power: .75 };
  }
  const directions = { ArrowLeft: Math.PI, ArrowRight: 0, ArrowUp: -Math.PI / 2, ArrowDown: Math.PI / 2 };
  if (event.key in directions) {
    if (event.shiftKey) keyboardAim.angle += event.key === "ArrowLeft" || event.key === "ArrowUp" ? -.06 : .06;
    else keyboardAim.angle = directions[event.key];
  } else if (event.key === " ") {
    prepareSound();
    launch(keyboardAim, true);
  } else if (event.key === "+" || event.key === "=" || event.key === "-") {
    keyboardAim.power = clamp(keyboardAim.power + (event.key === "-" ? -.05 : .05), .1, 1);
  } else {
    const stone = stones.find((item) => !item.out && item.team === 0 && item.number === Number(event.key));
    if (stone) keyboardAim.stone = stone;
  }
});
canvas.addEventListener("blur", () => { keyboardAim = null; });
byId("sound").addEventListener("click", () => {
  record.muted = !record.muted;
  if (!record.muted) prepareSound();
  saveRecord();
  updateUi();
});
byId("continue").addEventListener("click", () => {
  start(resultNext);
  canvas.focus({ preventScroll: true });
});

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
}

function wood(ctx) {
  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = "#42271d";
  ctx.beginPath();
  ctx.roundRect(0, 0, SIZE, SIZE, 12);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(5, 4, 470, 466, 9);
  ctx.clip();
  const stain = ctx.createLinearGradient(0, 0, 460, 480);
  stain.addColorStop(0, "#f0c78d");
  stain.addColorStop(.46, "#e8b272");
  stain.addColorStop(1, "#cb8249");
  ctx.fillStyle = stain;
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 142; i++) {
    const y = i * 3.47;
    ctx.strokeStyle = i % 3 === 0 ? "#71381716" : "#fff0bd30";
    ctx.lineWidth = i % 7 === 0 ? 2.4 : .7;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(133, y + Math.sin(i * .41) * 15, 303, y - Math.cos(i * .3) * 15, SIZE, y + Math.sin(i) * 3);
    ctx.stroke();
  }
  ctx.strokeStyle = "#7c4b3280";
  ctx.lineWidth = 1;
  ctx.strokeRect(EDGE, EDGE, SIZE - EDGE * 2, SIZE - EDGE * 2);
  ctx.strokeStyle = "#59301dab";
  ctx.beginPath();
  for (let i = 0; i < 13; i++) {
    const p = 48 + i * 32;
    ctx.moveTo(p, 48);
    ctx.lineTo(p, 432);
    ctx.moveTo(48, p);
    ctx.lineTo(432, p);
  }
  ctx.stroke();
  ctx.fillStyle = "#6a3d25";
  for (const x of [144, 240, 336]) {
    for (const y of [144, 240, 336]) {
      circle(ctx, x, y, 3.4);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawStone(ctx, { x, y, team }, radius = RADIUS) {
  const white = team === 1;
  ctx.fillStyle = "#3d201969";
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 5, radius * 1.08, radius * .94, .23, 0, Math.PI * 2);
  ctx.fill();
  const shine = ctx.createRadialGradient(x - radius * .42, y - radius * .55, radius * .09, x - 2, y - 3, radius * 1.3);
  shine.addColorStop(0, white ? "#fffef6" : "#6b6460");
  shine.addColorStop(.60, white ? "#f1e7cf" : "#292424");
  shine.addColorStop(1, white ? "#baaa94" : "#110f10");
  circle(ctx, x, y, radius);
  ctx.fillStyle = shine;
  ctx.fill();
  ctx.strokeStyle = white ? "#9c8065" : "#171217";
  ctx.lineWidth = 1.1;
  ctx.stroke();
}

const backdrop = document.createElement("canvas");
backdrop.width = backdrop.height = canvas.width;
const woodContext = backdrop.getContext("2d");
woodContext.scale(backdrop.width / SIZE, backdrop.height / SIZE);
wood(woodContext);
context.scale(canvas.width / SIZE, canvas.height / SIZE);

function drawAim(aim) {
  const { stone, angle, power } = aim;
  const x = Math.cos(angle);
  const y = Math.sin(angle);
  circle(context, stone.x, stone.y, RADIUS + 5);
  context.strokeStyle = "#fff7e6";
  context.lineWidth = 2;
  context.stroke();
  if (power < .06) return;
  if (drag) {
    context.beginPath();
    context.moveTo(stone.x, stone.y);
    context.lineTo(stone.x - x * power * MAX_PULL, stone.y - y * power * MAX_PULL);
    context.strokeStyle = "#762d21";
    context.lineWidth = 3;
    context.stroke();
  }
  for (let d = 24; d <= 38 + power * 120; d += 11) {
    circle(context, stone.x + x * d, stone.y + y * d, 2.8);
    context.fillStyle = phase === "ai-aim" ? "#87362a" : "#fff7e6";
    context.fill();
  }
}

function frame(now) {
  const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 0;
  lastTime = now;
  if (phase === "ai-aim") {
    aiTimer -= dt;
    if (aiTimer <= 0) launch(aiAim, false);
  }
  if (phase === "player" || phase === "ai") {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      elapsed += STEP;
      if (!physics(stones, impact) || elapsed > 2.7) {
        for (const stone of stones) stone.vx = stone.vy = 0;
        resolveShot();
        break;
      }
    }
  }
  context.drawImage(backdrop, 0, 0, SIZE, SIZE);
  const aim = drag || keyboardAim || (phase === "ai-aim" ? aiAim : null);
  const meter = byId("power");
  const fill = `scaleX(${aim?.power || 0})`;
  if (meter.style.transform !== fill) meter.style.transform = fill;
  if (aim) drawAim(aim);
  for (const stone of stones) {
    if (!stone.out) drawStone(context, stone);
  }
  for (const spark of sparks) {
    spark.age += dt;
    context.globalAlpha = clamp(1 - spark.age / .34, 0, 1);
    circle(context, spark.x, spark.y, 4 + spark.age * 61);
    context.lineWidth = 2.5;
    context.strokeStyle = spark.team === undefined ? "#fff1bf" : "#923523";
    context.stroke();
  }
  context.globalAlpha = 1;
  sparks = sparks.filter((spark) => spark.age < .34);
  requestAnimationFrame(frame);
}

function certificate() {
  const image = document.createElement("canvas");
  image.width = 1080;
  image.height = 1350;
  const ctx = image.getContext("2d");
  const paper = ctx.createLinearGradient(0, 0, 1080, 1350);
  paper.addColorStop(0, "#fff8e8");
  paper.addColorStop(1, "#eed5ad");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = "#8c3a2c";
  ctx.lineWidth = 5;
  ctx.strokeRect(55, 55, 970, 1240);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(71, 71, 938, 1208);
  ctx.textAlign = "center";
  const font = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  function line(text, y, size, color = "#36251c", weight = 800) {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.fillText(text, 540, y);
  }
  line("동 네 기 원", 162, 35, "#8c3a2c");
  line("동네 알까기", 290, 100);
  line("고수 단증", 418, 125);
  ctx.save();
  ctx.translate(540, 661);
  ctx.rotate(-.13);
  ctx.drawImage(backdrop, -188, -188, 376, 376);
  drawStone(ctx, { x: -55, y: 50, team: 0 }, 52);
  drawStone(ctx, { x: 65, y: -53, team: 1 }, 52);
  ctx.restore();
  line(`최고 돌파 ${record.bestStage} / 10판`, 954, 58);
  line(`최고 연승 ${record.bestStreak}승`, 1049, 49);
  circle(ctx, 540, 1165, 62);
  ctx.strokeStyle = "#9b3c2d";
  ctx.lineWidth = 5;
  ctx.stroke();
  line(record.bestStage === 10 ? "고수" : "도전", 1185, 48, "#9b3c2d");
  image.toBlob((blob) => {
    if (!blob) {
      byId("status").textContent = "PNG를 만드는 중 문제가 생겼어요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "동네-알까기-고수-단증.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15_000);
  }, "image/png");
}

byId("certificate").addEventListener("click", certificate);
start(record.stage);
requestAnimationFrame(frame);
