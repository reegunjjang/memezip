"use strict";

const byId = (id) => document.getElementById(id);
const field = byId("field");
const ctx = field.getContext("2d");
const stage = byId("stage");
const action = byId("action");
const sound = byId("sound");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const currency = new Intl.NumberFormat("ko-KR");
const won = (amount) => "₩" + currency.format(amount);
const storageKey = "sushi-stack-v1";
const W = 560;
const H = 410;
const FULL = 156;
const FLOOR = 363;
const RISE = 34;
const LEFT = 36;
const RIGHT = 524;

const menu = [
  { name: "연어", price: 1800, plate: "#f17c74", rim: "#ac4052", top: "#ff9b77" },
  { name: "계란", price: 1500, plate: "#ffd17b", rim: "#a76b35", top: "#f7c45e" },
  { name: "새우", price: 2000, plate: "#81cabb", rim: "#428080", top: "#f5a887" },
  { name: "참치", price: 2400, plate: "#aaa0e1", rim: "#635498", top: "#ce6070" },
  { name: "김말이", price: 1700, plate: "#91b9e6", rim: "#486eaa", top: "#637e70" }
];
const base = { plate: "#faf0d6", rim: "#887496" };
const scale = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
const defaults = { best: 0, bestBill: 0, total: 0, muted: false };
let records = { ...defaults };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  for (const key of ["best", "bestBill", "total"]) {
    if (Number.isSafeInteger(saved?.[key]) && saved[key] > 0) records[key] = saved[key];
  }
  records.muted = saved?.muted === true;
} catch {}

let phase = "intro";
let tower = [];
let fragments = [];
let mover;
let falling;
let bill = 0;
let combo = 0;
let maxCombo = 0;
let camera = 0;
let notice;
let clock = 0;
let lastFrame = null;
let frameId = 0;
let audio;

function store() {
  try { localStorage.setItem(storageKey, JSON.stringify(records)); } catch {}
}

function updateRecords() {
  byId("bill").textContent = won(bill);
  byId("best").textContent = currency.format(records.best) + "층";
  byId("best-bill").textContent = won(records.bestBill);
  byId("lifetime-bill").textContent = won(records.total);
}

function updateSound() {
  sound.setAttribute("aria-pressed", String(records.muted));
  byId("sound-icon").textContent = records.muted ? "×" : "♪";
  byId("sound-label").textContent = records.muted ? "소리 꺼짐" : "소리 켜짐";
}

function prepareAudio() {
  if (records.muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audio ||= new Audio();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {}
}

function playSound(kind) {
  if (!audio || records.muted || audio.state !== "running") return;
  const note = scale[Math.min(Math.max(combo - 1, 0), scale.length - 1)];
  const notes = kind === "perfect" ? [note, note + 7] : kind === "miss" ? [48, 42] : [55];
  notes.forEach((pitch, index) => {
    const time = audio.currentTime + index * 0.065;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = kind === "miss" ? "triangle" : "sine";
    oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(0.13, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.17);
  });
}

function round(g, x, y, width, height, radius, fill, stroke, line = 2) {
  g.beginPath();
  g.roundRect(x, y, width, height, radius);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = line; g.strokeStyle = stroke; g.stroke(); }
}

function ellipse(g, x, y, rx, ry, fill) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}

function strokeLine(g, x1, y1, x2, y2, color, width = 1) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}

function dish(g, x, y, width, type) {
  const food = menu[type] || base;
  g.save();
  g.translate(x, y);
  round(g, -width / 2, -11, width, 15, Math.min(7, width / 2), food.plate, food.rim);
  round(g, -width / 2 + width * 0.075, -9, width * 0.85, 4, 2, "#fff6df86");
  if (type >= 0) {
    g.save();
    g.scale(Math.min(width / 114, 1), 1);
    round(g, -39, -27, 77, 21, 9, "#fff4df", "#a76b65", 1.7);
    for (const [dotX, dotY] of [[-28,-15],[-16,-13],[-4,-14],[10,-12],[23,-15],[31,-17]]) {
      ellipse(g, dotX, dotY, 2.2, 1, "#e4c9ae");
    }
    if (type === 4) {
      round(g, -34, -35, 68, 18, 8, food.top, "#365147");
      ellipse(g, -9, -26, 12, 6, "#fff0d6");
      ellipse(g, -9, -26, 5, 3, "#eb8f74");
      ellipse(g, 16, -26, 8, 5, "#fff0d6");
      ellipse(g, 16, -26, 4, 2, "#deb663");
    } else {
      round(g, -44, -34, 87, 16, 7, food.top, "#a64b50", 1.7);
      if (type === 1) {
        round(g, -7, -35, 14, 25, 3, "#43524b");
        strokeLine(g, -32, -29, -16, -29, "#ffe6a7", 2);
        strokeLine(g, 15, -29, 31, -29, "#ffe6a7", 2);
      } else {
        for (let i = -29; i <= 29; i += 14) {
          strokeLine(g, i, -31, i + 8, -22, type === 3 ? "#ef96a1" : "#ffe0c4", 2);
        }
        if (type === 2) {
          g.beginPath();
          g.moveTo(39, -30);
          g.lineTo(55, -38);
          g.lineTo(53, -24);
          g.lineTo(40, -21);
          g.fillStyle = "#e27b6d";
          g.fill();
        }
      }
    }
    g.restore();
  }
  g.restore();
}

function backdrop() {
  const wash = ctx.createLinearGradient(0, 0, W, H);
  wash.addColorStop(0, "#eae6ff");
  wash.addColorStop(1, "#cfd8f5");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
  const shift = Math.round(camera * 0.25) % 22;
  for (let y = shift + 12; y < H; y += 22) {
    for (let x = 11; x < W; x += 22) {
      ellipse(ctx, x, y, 1, 1, "#6e649b32");
    }
  }
  if (phase !== "intro") {
    ctx.fillStyle = "#fcf7ff61";
    ctx.fillRect(44, 47, W - 88, H - 47);
    for (let y = 57 + shift; y < H; y += 22) {
      strokeLine(ctx, 19, y, y % 2 ? 29 : 34, y, "#746a9f70");
      strokeLine(ctx, W - 19, y, y % 2 ? W - 29 : W - 34, y, "#746a9f70");
    }
  }
}

function conveyor(y) {
  round(ctx, 62, y + 6, 436, 46, 22, "#4b416a");
  round(ctx, 58, y, 444, 34, 17, "#6c638f", "#4b416a", 2);
  for (let x = 78; x < 490; x += 22) {
    strokeLine(ctx, x, y + 10, x + 11, y + 10, "#a9a0c3", 2);
    strokeLine(ctx, x + 3, y + 24, x + 14, y + 24, "#9b8fb7", 2);
  }
}

function sparkle(x, y, size, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + 2, y - 2, x + size, y);
  ctx.quadraticCurveTo(x + 2, y + 2, x, y + size);
  ctx.quadraticCurveTo(x - 2, y + 2, x - size, y);
  ctx.quadraticCurveTo(x - 2, y - 2, x, y - size);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawIntro() {
  ellipse(ctx, 280, 300, 179, 78, "#f7eeff8c");
  conveyor(378);
  dish(ctx, 132, 373, 108, 4);
  dish(ctx, 432, 373, 108, 3);
  dish(ctx, 280, 369, 174, -1);
  dish(ctx, 280, 349, 152, 2);
  dish(ctx, 276, 316, 145, 1);
  dish(ctx, 283, 283, 135, 0);
  sparkle(167, 274, 13, "#fffcf1");
  sparkle(391, 260, 15, "#fff9da");
  sparkle(375, 307, 9, "#fff9da");
  sparkle(189, 321, 8, "#fff9da");
}

function topPlate() {
  return tower.at(-1) || { x: W / 2, y: FLOOR, width: FULL, type: -1 };
}

function drawGame() {
  if (FLOOR + camera < H + 30) conveyor(FLOOR + camera + 6);
  if (FLOOR + camera < H + 12) dish(ctx, W / 2, FLOOR + camera, FULL, -1);
  const top = topPlate();
  if (phase === "play" && !falling) {
    const aimY = top.y - RISE + camera;
    ctx.save();
    ctx.setLineDash([4, 5]);
    strokeLine(ctx, top.x, aimY - 70, top.x, aimY + 3, "#635397ad", 1.5);
    ctx.restore();
    ellipse(ctx, top.x, aimY - 2, Math.max(2, top.width / 2), 4, "#7263a43d");
  }
  const firstVisible = Math.max(0, Math.ceil((FLOOR + camera - H - 44) / RISE) - 1);
  for (let index = firstVisible; index < tower.length; index++) {
    const plate = tower[index];
    dish(ctx, plate.x, plate.y + camera, plate.width, plate.type);
  }
  for (const fragment of fragments) {
    ctx.save();
    ctx.translate(fragment.x, fragment.y + camera);
    ctx.rotate(fragment.angle);
    if (fragment.clip) {
      ctx.beginPath();
      ctx.rect(-fragment.width / 2, -44, fragment.width, 50);
      ctx.clip();
    }
    dish(ctx, fragment.offset, 0, fragment.originalWidth, fragment.type);
    ctx.restore();
  }
  if (phase === "play") {
    const landingY = top.y - RISE + camera;
    const floatY = falling ? 57 * (1 - Math.min(1, falling.elapsed / 0.12) ** 2) : 57;
    dish(ctx, mover.x, landingY - floatY, mover.width, mover.type);
  }
  if (notice && clock < notice.until) {
    const textY = Math.max(71, top.y + camera - 142);
    ctx.textAlign = "center";
    ctx.font = "900 22px system-ui, sans-serif";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#fff8e8";
    ctx.strokeText(notice.text, top.x, textY);
    ctx.fillStyle = notice.perfect ? "#9a303b" : "#403965";
    ctx.fillText(notice.text, top.x, textY);
    if (notice.perfect) {
      sparkle(top.x - 64, textY + 25, 10, "#fff5b6");
      sparkle(top.x + 66, textY + 15, 11, "#fff5b6");
    }
  }
}

function render() {
  const ratio = Math.max(1, Math.min(devicePixelRatio || 1, 3));
  const width = Math.round(W * ratio);
  const height = Math.round(H * ratio);
  if (field.width !== width || field.height !== height) {
    field.width = width;
    field.height = height;
  }
  ctx.setTransform(field.width / W, 0, 0, field.height / H, 0, 0);
  backdrop();
  if (phase === "intro") drawIntro();
  else drawGame();
}

function nextPlate(width) {
  const direction = tower.length % 2 === 0 ? 1 : -1;
  mover = {
    x: direction > 0 ? LEFT + width / 2 : RIGHT - width / 2,
    direction,
    width,
    speed: Math.min(525, 180 + tower.length * 18),
    type: tower.length % menu.length
  };
}

function start() {
  phase = "play";
  tower = [];
  fragments = [];
  bill = 0;
  combo = 0;
  maxCombo = 0;
  camera = 0;
  clock = 0;
  notice = null;
  falling = null;
  lastFrame = null;
  byId("intro").hidden = true;
  byId("hud").hidden = false;
  byId("result-layer").hidden = true;
  byId("height-badge").textContent = "00층";
  byId("combo-badge").hidden = true;
  byId("action-label").textContent = "접시 내려놓기";
  byId("announcement").textContent = "게임 시작. 접시가 겹칠 때 내려놓으세요.";
  byId("download-status").textContent = "";
  stage.classList.add("is-playing");
  updateRecords();
  nextPlate(FULL);
  render();
  if (!frameId) frameId = requestAnimationFrame(tick);
}

function fragment(x, y, width, original, direction, clip) {
  if (motion.matches) return;
  fragments.push({
    x, y, width, originalWidth: original.width, type: original.type,
    offset: original.x - x, vx: direction * 75, vy: 0, angle: 0, direction, clip
  });
}

function land() {
  falling = null;
  const top = topPlate();
  const y = top.y - RISE;
  const left = mover.x - mover.width / 2;
  const right = mover.x + mover.width / 2;
  const jointLeft = Math.max(left, top.x - top.width / 2);
  const jointRight = Math.min(right, top.x + top.width / 2);
  const overlap = jointRight - jointLeft;
  const difference = mover.x - top.x;
  if (overlap < 1) {
    fragment(mover.x, y - 2, mover.width, mover, Math.sign(difference), false);
    finish();
    return;
  }

  const perfect = Math.abs(difference) <= Math.min(11, Math.max(5, mover.width * 0.13));
  let landed;
  if (perfect) {
    combo++;
    maxCombo = Math.max(combo, maxCombo);
    const width = Math.min(FULL, top.width + 12 + 4 * Math.min(combo - 1, 3));
    const x = Math.max(LEFT + width / 2, Math.min(RIGHT - width / 2, top.x));
    landed = { x, width };
    notice = { text: "퍼펙트 ×" + combo, perfect: true, until: clock + 0.67 };
  } else {
    combo = 0;
    landed = { x: (jointLeft + jointRight) / 2, width: overlap };
    const offLeft = difference < 0 ? left : jointRight;
    const offRight = difference < 0 ? jointLeft : right;
    if (offRight > offLeft) {
      fragment((offLeft + offRight) / 2, y, offRight - offLeft, mover, Math.sign(difference), true);
    }
    notice = { text: "접시 +" + won(menu[mover.type].price), until: clock + 0.53 };
  }

  tower.push({ ...landed, y, type: mover.type });
  const price = menu[mover.type].price;
  bill += price;
  records.best = Math.max(records.best, tower.length);
  records.bestBill = Math.max(records.bestBill, bill);
  records.total = Math.min(Number.MAX_SAFE_INTEGER, records.total + price);
  store();
  updateRecords();
  byId("height-badge").textContent = String(tower.length).padStart(2, "0") + "층";
  byId("combo-badge").textContent = "콤보 ×" + combo;
  byId("combo-badge").hidden = combo === 0;
  byId("announcement").textContent = tower.length + "층. " + (perfect ? "퍼펙트 " + combo + "콤보." : "접시가 잘렸습니다.");
  playSound(perfect ? "perfect" : "land");
  nextPlate(landed.width);
}

function finish() {
  phase = "over";
  notice = null;
  playSound("miss");
  stage.classList.remove("is-playing");
  byId("result-kicker").textContent = tower.length > 0 && tower.length === records.best ? "최고 층수 " + records.best + "층" : "주문 마감";
  byId("result-height").textContent = tower.length + "층";
  byId("result-combo").textContent = maxCombo + "콤보";
  byId("result-bill").textContent = won(bill);
  byId("result-layer").hidden = false;
  byId("action-label").textContent = "다시 쌓기";
  byId("result-title").focus({ preventScroll: true });
}

function tick(time) {
  frameId = 0;
  const dt = lastFrame === null ? 0 : Math.min((time - lastFrame) / 1000, 0.05);
  lastFrame = time;
  clock += dt;
  if (phase === "play") {
    if (falling) {
      falling.elapsed += dt;
      if (falling.elapsed >= 0.12) land();
    } else {
      mover.x += mover.direction * mover.speed * dt;
      const low = LEFT + mover.width / 2;
      const high = RIGHT - mover.width / 2;
      if (mover.x > high || mover.x < low) {
        mover.x = mover.direction > 0 ? 2 * high - mover.x : 2 * low - mover.x;
        mover.direction *= -1;
      }
    }
  }
  const targetCamera = Math.max(0, 253 - topPlate().y);
  camera += (targetCamera - camera) * (motion.matches ? 1 : Math.min(1, dt * 10));
  for (const item of fragments) {
    item.vy += 960 * dt;
    item.y += item.vy * dt;
    item.x += item.vx * dt;
    item.angle += item.direction * 3.4 * dt;
  }
  fragments = fragments.filter((item) => item.y + camera < H + 70);
  render();
  if (phase === "play" || fragments.length) frameId = requestAnimationFrame(tick);
}

function receiptImage() {
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const g = card.getContext("2d");
  g.fillStyle = "#dcdcf6";
  g.fillRect(0, 0, 1080, 1350);
  for (let y = 26; y < 1350; y += 26) {
    for (let x = 22; x < 1080; x += 26) ellipse(g, x, y, 1.4, 1.4, "#a8a1cf");
  }
  round(g, 76, 73, 936, 1208, 24, "#a49dc3");
  round(g, 65, 60, 950, 1212, 24, "#fff7e7");
  round(g, 65, 60, 950, 21, [24, 24, 0, 0], "#af3437");
  for (let x = 82; x < 1015; x += 30) ellipse(g, x, 1271, 10, 8, "#dcdcf6");

  function label(value, x, y, size, color = "#262642", weight = 800, align = "left") {
    g.fillStyle = color;
    g.font = weight + " " + size + 'px system-ui, "Noto Sans CJK KR", sans-serif';
    g.textAlign = align;
    g.fillText(value, x, y);
  }

  label("타워 챌린지", 129, 156, 36, "#af3437");
  label("회전초밥 탑 영수증", 129, 242, 66);
  g.save();
  g.setLineDash([11, 11]);
  strokeLine(g, 129, 277, 951, 277, "#c8ae9f", 3);
  strokeLine(g, 129, 650, 951, 650, "#c8ae9f", 3);
  g.restore();

  label("쌓은 접시", 130, 370, 36, "#625462");
  label(currency.format(tower.length) + "층", 120, 503, 125, "#af3437");
  label("최고 콤보  " + currency.format(maxCombo) + "회", 130, 571, 34);

  g.save();
  g.translate(775, 587);
  g.scale(2.05, 2.05);
  dish(g, 0, 0, 148, -1);
  const sample = tower.slice(-5);
  sample.forEach((plate, index) => dish(g, (index % 2 ? 1 : -1) * 3, -25 * (index + 1), Math.max(46, plate.width * 0.82), plate.type));
  g.restore();

  const counts = menu.map(() => 0);
  for (const plate of tower) counts[plate.type]++;
  let row = 711;
  menu.forEach((item, index) => {
    if (!counts[index]) return;
    ellipse(g, 144, row - 11, 12, 12, item.plate);
    label(item.name + " × " + currency.format(counts[index]), 174, row, 31, "#514652");
    label(won(item.price * counts[index]), 949, row, 31, "#514652", 750, "right");
    row += 55;
  });
  if (!tower.length) label("쌓은 접시가 없어요.", 130, row, 32, "#625462");

  round(g, 119, 1003, 842, 128, 14, "#f9e3bb");
  label("총 계산 금액", 143, 1055, 29, "#633c41");
  label(won(bill), 937, 1090, 58, "#af3437", 900, "right");
  label("최고 층수 " + currency.format(records.best) + "층", 129, 1208, 29, "#625462");
  label(new Date().toLocaleDateString("ko-KR"), 951, 1208, 29, "#625462", 700, "right");
  return card;
}

function activate() {
  prepareAudio();
  if (phase !== "play") {
    start();
  } else if (!falling) {
    falling = { elapsed: 0 };
    if (motion.matches) land();
    render();
  }
}

action.addEventListener("click", activate);
stage.addEventListener("click", () => {
  if (phase !== "over") activate();
});
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target instanceof Element && event.target.closest("button:not(#action), a, input, textarea, select, [contenteditable]")) return;
  event.preventDefault();
  if (!event.repeat) activate();
});
sound.addEventListener("click", () => {
  records.muted = !records.muted;
  updateSound();
  store();
  if (!records.muted) prepareAudio();
});
byId("download").addEventListener("click", () => {
  try {
    const link = document.createElement("a");
    link.download = "sushi-tower-receipt-" + tower.length + "F.png";
    link.href = receiptImage().toDataURL("image/png");
    document.body.append(link);
    link.click();
    link.remove();
  } catch {
    byId("download-status").textContent = "영수증을 만들지 못했어요. 다시 눌러 주세요.";
  }
});
document.addEventListener("visibilitychange", () => { lastFrame = null; });
window.addEventListener("resize", render);
updateRecords();
updateSound();
render();
