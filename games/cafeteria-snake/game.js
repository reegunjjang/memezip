"use strict";

const size = 16;
const tile = 32;
const board = document.querySelector("#board");
const ctx = board.getContext("2d");
const overlay = document.querySelector("#overlay");
const startButton = document.querySelector("#start");
const saveButton = document.querySelector("#save");
const soundButton = document.querySelector("#sound");
const title = document.querySelector("#ticket-title");
const ticketLabel = document.querySelector("#ticket-label");
const ticketCopy = document.querySelector("#ticket-copy");
const announce = document.querySelector("#announce");
const scoreReadout = document.querySelector("#score");
const lengthReadout = document.querySelector("#length");
const bestScoreReadout = document.querySelector("#best-score");
const bestLengthReadout = document.querySelector("#best-length");

const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const keys = {
  arrowup: "up", w: "up", arrowdown: "down", s: "down",
  arrowleft: "left", a: "left", arrowright: "right", d: "right"
};
const dishes = [
  { name: "돈까스", points: 30, color: "#f29a4c" },
  { name: "요구르트", points: 10, color: "#fff2ce" },
  { name: "계란말이", points: 20, color: "#ffda62" }
];
const shirts = ["#ff886f", "#91d6f0", "#b6d389", "#c9a9ef"];
const storageKey = "memezip.cafeteria-snake.v1";

let record = { score: 0, length: 0, muted: false };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && typeof saved === "object") {
    record.score = Number.isInteger(saved.score) && saved.score > 0 ? saved.score : 0;
    record.length = Number.isInteger(saved.length) && saved.length > 0 ? Math.min(size * size, saved.length) : 0;
    record.muted = saved.muted === true;
  }
} catch {}

let line = [];
let heading = directions.right;
let turns = [];
let food = [];
let score = 0;
let timer;
let phase = "ready";
let newRecord = false;
let audioContext;
let gesture;

function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify(record)); } catch {}
}

function refreshScores() {
  scoreReadout.textContent = score;
  lengthReadout.textContent = line.length;
  bestScoreReadout.textContent = record.score;
  bestLengthReadout.textContent = record.length;
}

function updateSound() {
  soundButton.textContent = record.muted ? "소리 꺼짐" : "소리 켜짐";
  soundButton.setAttribute("aria-pressed", String(record.muted));
  soundButton.setAttribute("aria-label", "음소거");
}

function enableSound() {
  if (record.muted || !window.AudioContext) return;
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  } catch {}
}

function munch() {
  if (record.muted || audioContext?.state !== "running") return;
  const now = audioContext.currentTime;
  for (const [delay, frequency] of [[0, 355], [.075, 265]]) {
    const time = now + delay;
    const voice = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    voice.type = "triangle";
    voice.frequency.setValueAtTime(frequency, time);
    voice.frequency.exponentialRampToValueAtTime(frequency / 2, time + .085);
    envelope.gain.setValueAtTime(.001, time);
    envelope.gain.exponentialRampToValueAtTime(.12, time + .014);
    envelope.gain.exponentialRampToValueAtTime(.001, time + .09);
    voice.connect(envelope).connect(audioContext.destination);
    voice.start(time);
    voice.stop(time + .1);
  }
}

function box(target, x, y, width, height, radius, color) {
  target.fillStyle = color;
  target.beginPath();
  target.roundRect(x, y, width, height, radius);
  target.fill();
}

function person(target, x, y, color, leader = false, look = directions.right) {
  box(target, x + 3, y + 5, 26, 24, 7, "#153129");
  box(target, x + 3, y + 3, 26, 23, 7, color);
  box(target, x + 11, y + 6, 10, 7, 3, "#442e31");
  box(target, x + 11, y + 10, 10, 8, 3, "#ffd1a0");
  target.fillStyle = "#352c29";
  target.fillRect(x + 13 + look[0], y + 12 + look[1], 2, 2);
  target.fillRect(x + 17 + look[0], y + 12 + look[1], 2, 2);
  box(target, x + 9, y + 19, 14, 4, 2, leader ? "#8d5029" : "#385346");
  if (leader) box(target, x + 5, y + 5, 5, 5, 1, "#fff5e0");
}

function drawDish({ x, y, kind }) {
  x *= tile;
  y *= tile;
  box(ctx, x + 3, y + 4, 26, 25, 7, "#16362b");
  box(ctx, x + 3, y + 3, 26, 23, 7, "#e1edcd");
  if (kind === 0) {
    box(ctx, x + 6, y + 7, 20, 14, 5, "#a35228");
    box(ctx, x + 6, y + 6, 19, 12, 5, dishes[kind].color);
    ctx.fillStyle = "#b9733e";
    for (const [dx, dy] of [[10, 10], [15, 13], [20, 9], [22, 13]]) ctx.fillRect(x + dx, y + dy, 2, 2);
  } else if (kind === 1) {
    box(ctx, x + 10, y + 8, 12, 15, 4, "#eaa962");
    box(ctx, x + 10, y + 7, 11, 14, 4, dishes[kind].color);
    box(ctx, x + 11, y + 5, 9, 4, 1, "#f78c74");
    box(ctx, x + 12, y + 13, 7, 4, 1, "#f78c74");
  } else {
    box(ctx, x + 7, y + 7, 18, 15, 4, "#d99139");
    box(ctx, x + 7, y + 6, 18, 13, 4, dishes[kind].color);
    box(ctx, x + 10, y + 9, 10, 7, 2, "#fff0a1");
    box(ctx, x + 13, y + 11, 4, 2, 1, "#6c944f");
  }
}

function paint() {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      ctx.fillStyle = (x + y) % 2 ? "#245641" : "#285c47";
      ctx.fillRect(x * tile, y * tile, tile, tile);
    }
  }
  ctx.strokeStyle = "#acd3a58c";
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, board.width - 4, board.height - 4);
  for (const dish of food) drawDish(dish);
  line.forEach((cell, i) => {
    person(ctx, cell.x * tile, cell.y * tile, i === 0 ? "#ffd268" : shirts[(i - 1) % shirts.length], i === 0, heading);
  });
}

function reset() {
  score = 0;
  newRecord = false;
  heading = directions.right;
  turns = [];
  line = [{ x: 5, y: 8 }, { x: 4, y: 8 }, { x: 3, y: 8 }];
  food = [{ x: 8, y: 8, kind: 0 }, { x: 11, y: 4, kind: 1 }, { x: 11, y: 11, kind: 2 }];
  refreshScores();
  paint();
}

function refill(kind) {
  const occupied = new Set([...line, ...food].map(cell => cell.y * size + cell.x));
  const free = [];
  for (let cell = 0; cell < size * size; cell++) {
    if (!occupied.has(cell)) free.push(cell);
  }
  if (!free.length) return;
  const cell = free[Math.floor(Math.random() * free.length)];
  food.push({ x: cell % size, y: Math.floor(cell / size), kind });
}

function updateRecord() {
  if (score <= record.score && line.length <= record.length) return;
  newRecord ||= score > record.score || (record.length > 0 && line.length > record.length);
  record.score = Math.max(score, record.score);
  record.length = Math.max(line.length, record.length);
  persist();
}

function finish(reason, won = false) {
  phase = "ended";
  clearTimeout(timer);
  updateRecord();
  refreshScores();
  ticketLabel.textContent = newRecord ? "급식실 신기록" : "오늘의 급식 기록";
  title.textContent = won ? "급식실을 꽉 채웠어요!" : reason;
  ticketCopy.textContent = score + "점 · 줄 " + line.length + "명";
  startButton.textContent = "다시 줄 서기";
  saveButton.hidden = false;
  overlay.hidden = false;
  announce.textContent = title.textContent + " " + ticketCopy.textContent;
  startButton.focus({ preventScroll: true });
}

function tick() {
  if (phase !== "playing") return;
  heading = turns.shift() ?? heading;
  const next = { x: line[0].x + heading[0], y: line[0].y + heading[1] };
  if (next.x < 0 || next.y < 0 || next.x >= size || next.y >= size) {
    finish("급식실 벽에 쿵!");
    return;
  }
  const dishIndex = food.findIndex(dish => dish.x === next.x && dish.y === next.y);
  const body = dishIndex === -1 ? line.slice(0, -1) : line;
  if (body.some(cell => cell.x === next.x && cell.y === next.y)) {
    finish("우리 줄에 쿵!");
    return;
  }
  line.unshift(next);
  if (dishIndex === -1) {
    line.pop();
  } else {
    const [dish] = food.splice(dishIndex, 1);
    score += dishes[dish.kind].points;
    refill(dish.kind);
    munch();
    updateRecord();
    refreshScores();
  }
  paint();
  if (line.length === size * size) {
    finish("급식실을 꽉 채웠어요!", true);
    return;
  }
  schedule();
}

function schedule(grace = false) {
  clearTimeout(timer);
  timer = setTimeout(tick, grace ? 480 : Math.max(78, 225 - (line.length - 3) * 5));
}

function start() {
  enableSound();
  reset();
  phase = "playing";
  overlay.hidden = true;
  announce.textContent = "급식 줄 서기 시작";
  if (!document.hidden) schedule(true);
}

function steer(direction) {
  if (phase !== "playing" || turns.length >= 2) return;
  const next = directions[direction];
  const previous = turns.at(-1) ?? heading;
  if (previous[0] * next[0] + previous[1] * next[1] === 0) turns.push(next);
}

function saveCertificate() {
  const paper = document.createElement("canvas");
  paper.width = 1080;
  paper.height = 1350;
  const art = paper.getContext("2d");
  art.fillStyle = "#204f3e";
  art.fillRect(0, 0, paper.width, paper.height);
  box(art, 45, 45, 990, 1260, 42, "#ffd268");
  box(art, 56, 56, 968, 1238, 36, "#fff7e2");
  art.strokeStyle = "#8aa48a";
  art.lineWidth = 3;
  art.strokeRect(84, 84, 912, 1182);

  function stamp(value, y, fontSize, weight = 800, color = "#234b39") {
    art.fillStyle = color;
    art.font = weight + " " + fontSize + 'px system-ui, "Malgun Gothic", "Noto Sans CJK KR", sans-serif';
    art.textAlign = "center";
    art.fillText(value, 540, y, 845);
  }

  stamp("K-스네이크", 186, 38);
  stamp("급식실 1등 상장", 315, 100, 900);
  stamp("급식 줄 서기 대작전", 389, 39, 700);
  box(art, 145, 454, 790, 310, 36, "#dcebd6");
  art.save();
  art.translate(225, 500);
  art.scale(5, 5);
  for (let i = 0; i < 4; i++) person(art, 93 - i * 31, 4, i === 0 ? "#ffd268" : shirts[i - 1], i === 0);
  art.restore();
  stamp("최종 " + score + "점", 879, 77, 900);
  stamp("따라온 줄 " + line.length + "명", 967, 57);
  stamp("최고 " + record.score + "점  ·  최장 " + record.length + "명", 1096, 40, 700);
  stamp(new Intl.DateTimeFormat("ko-KR", { dateStyle: "long" }).format(new Date()), 1192, 32, 650);
  saveButton.disabled = true;
  paper.toBlob(blob => {
    saveButton.disabled = false;
    if (!blob) {
      announce.textContent = "상장을 저장하지 못했어요. 다시 시도해 주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cafeteria-certificate.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    announce.textContent = "상장 PNG 다운로드를 시작했어요.";
  }, "image/png");
}

startButton.addEventListener("click", start);
saveButton.addEventListener("click", saveCertificate);
soundButton.addEventListener("click", () => {
  record.muted = !record.muted;
  updateSound();
  persist();
  enableSound();
});
document.addEventListener("keydown", event => {
  if (phase !== "playing" || event.ctrlKey || event.metaKey || event.altKey) return;
  const direction = keys[event.key.toLowerCase()];
  if (!direction) return;
  event.preventDefault();
  if (!event.repeat) steer(direction);
});
document.querySelectorAll("[data-dir]").forEach(button => {
  button.addEventListener("click", () => steer(button.dataset.dir));
});
board.addEventListener("pointerdown", event => {
  if (phase !== "playing" || !event.isPrimary || event.button !== 0) return;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  board.setPointerCapture(event.pointerId);
});
function trackSwipe(event) {
  if (gesture?.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
  steer(Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
  gesture = undefined;
}
board.addEventListener("pointermove", trackSwipe);
board.addEventListener("pointerup", event => {
  trackSwipe(event);
  if (gesture?.id === event.pointerId) gesture = undefined;
});
board.addEventListener("pointercancel", event => {
  if (gesture?.id === event.pointerId) gesture = undefined;
});
document.addEventListener("visibilitychange", () => {
  if (phase !== "playing") return;
  if (document.hidden) clearTimeout(timer);
  else schedule(true);
});

updateSound();
reset();
