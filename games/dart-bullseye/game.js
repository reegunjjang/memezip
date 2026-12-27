"use strict";

const get = (id) => document.getElementById(id);
const board = get("board");
const ctx = board.getContext("2d");
const fire = get("fire");
const sound = get("sound");
const save = get("save");
const status = get("status");
const rounds = [
  { travel: 1.50, spin: 0.40 },
  { travel: 1.80, spin: -0.63 },
  { travel: 2.12, spin: 0.82 },
  { travel: 2.39, spin: -1.03 },
  { travel: 2.70, spin: 1.26 },
];
const rings = [
  { radius: 160, score: 10, colors: ["#29494d", "#20363e"] },
  { radius: 126, score: 20, colors: ["#88bfa9", "#5e9589"] },
  { radius: 92, score: 40, colors: ["#365e61", "#2b494e"] },
  { radius: 59, score: 70, colors: ["#badccc", "#9dc9b6"] },
  { radius: 24, score: 100, colors: ["#ff9b60"] },
];
const storageKey = "dart-bullseye.v1";
let records = { best: 0, streak: 0, muted: false };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Number.isInteger(saved?.best) && saved.best >= 0 && saved.best <= 500) records.best = saved.best;
  if (Number.isInteger(saved?.streak) && saved.streak >= 0 && saved.streak <= 5) records.streak = saved.streak;
  records.muted = saved?.muted === true;
} catch {
  // A private or unavailable store still allows a full game.
}

let hits = [];
let total = 0;
let streak = 0;
let roundStreak = 0;
let angle = -0.28;
let phase = -0.95;
let aimX = 188 * Math.sin(phase);
let lastTime = 0;
let nextAt = 0;
let audioContext;
let saving = false;

const slots = rounds.map((_, index) => {
  const item = document.createElement("li");
  item.setAttribute("aria-label", `${index + 1}번째 다트 대기`);
  get("shots").append(item);
  return item;
});

function storeRecords() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(records));
  } catch {
    // The current tab keeps the records even when disk storage is unavailable.
  }
}

function syncSound() {
  sound.textContent = records.muted ? "소리 켜기" : "소리 끄기";
  sound.setAttribute("aria-pressed", String(records.muted));
}

function playSound(score) {
  if (records.muted) return;
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state === "suspended") void audioContext.resume().catch(() => {});
    const now = audioContext.currentTime;
    const notes = score === 100 ? [660, 990] : score ? [380 + score * 2] : [135];
    notes.forEach((pitch, index) => {
      const start = now + index * 0.075;
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      oscillator.type = score ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(pitch, start);
      oscillator.frequency.exponentialRampToValueAtTime(pitch * 0.72, start + 0.10);
      volume.gain.setValueAtTime(0.001, start);
      volume.gain.exponentialRampToValueAtTime(0.15, start + 0.009);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      oscillator.connect(volume).connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.15);
    });
  } catch {
    // Audio support is optional.
  }
}

function circle(context, x, y, radius, fill, stroke, width = 1) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = width;
    context.stroke();
  }
}

function drawWheel(context) {
  circle(context, 0, 0, 173, "#152128", "#718f88", 1);
  const segment = Math.PI / 6;
  for (const { radius, colors } of rings) {
    if (colors.length === 1) {
      circle(context, 0, 0, radius, colors[0], "#ffe3c4", 1.6);
      continue;
    }
    for (let i = 0; i < 12; i += 1) {
      context.beginPath();
      context.moveTo(0, 0);
      context.arc(0, 0, radius, i * segment, (i + 1) * segment);
      context.closePath();
      context.fillStyle = colors[i % 2];
      context.fill();
    }
    circle(context, 0, 0, radius, null, "#f0f5de88");
  }
  for (let i = 0; i < 48; i += 1) {
    const tick = i * Math.PI / 24;
    const inner = i % 4 === 0 ? 163 : 167;
    context.beginPath();
    context.moveTo(Math.cos(tick) * inner, Math.sin(tick) * inner);
    context.lineTo(Math.cos(tick) * 171, Math.sin(tick) * 171);
    context.strokeStyle = i % 4 === 0 ? "#e6edcf" : "#74928d";
    context.lineWidth = 1;
    context.stroke();
  }
  circle(context, 0, 0, 7, "#2c2927");
  circle(context, 0, 0, 3, "#ffe3c4");
}

function drawDart(context, hit) {
  context.save();
  context.translate(hit.x, 0);
  context.rotate(-0.84 - hit.rotation);
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(32, 0);
  context.strokeStyle = "#111a20";
  context.lineWidth = 5;
  context.stroke();
  context.strokeStyle = "#f9eee0";
  context.lineWidth = 2;
  context.stroke();
  context.beginPath();
  context.moveTo(20, 0);
  context.lineTo(32, -6);
  context.lineTo(30, 0);
  context.lineTo(32, 6);
  context.closePath();
  context.fillStyle = hit.score === 100 ? "#ff9b60" : "#e1eee4";
  context.fill();
  circle(context, 0, 0, 2.8, "#202a2d", "#fff0d7");
  context.restore();
}

function render() {
  ctx.setTransform(2, 0, 0, 2, 420, 420);
  ctx.clearRect(-210, -210, 420, 420);
  circle(ctx, 0, 0, 199, null, "#55726d70");
  ctx.save();
  ctx.rotate(angle);
  drawWheel(ctx);
  if (hits.length < rounds.length && !nextAt) {
    ctx.beginPath();
    ctx.moveTo(-188, 0);
    ctx.lineTo(188, 0);
    ctx.setLineDash([3, 6]);
    ctx.strokeStyle = "#fff0d0a6";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  hits.forEach((hit) => drawDart(ctx, hit));
  if (hits.length < rounds.length && !nextAt) {
    circle(ctx, aimX, 0, 13, "#25232388", "#331f1b", 4);
    circle(ctx, aimX, 0, 13, null, "#ffae75", 2.2);
    circle(ctx, aimX, 0, 3, "#fff3d9");
  }
  ctx.restore();
}

function frame(time) {
  const elapsed = lastTime ? Math.min((time - lastTime) / 1000, 0.045) : 0;
  lastTime = time;
  if (nextAt && time >= nextAt) {
    nextAt = 0;
    fire.setAttribute("aria-disabled", "false");
  }
  const round = rounds[hits.length];
  if (round) {
    angle += elapsed * round.spin * (1 + 0.17 * Math.sin(phase));
    phase += elapsed * round.travel * Math.sign(round.spin);
    aimX = 188 * Math.sin(phase);
  }
  render();
  requestAnimationFrame(frame);
}

function updateScores() {
  get("total").textContent = total;
  get("best").textContent = records.best;
  get("streak").textContent = streak;
  get("speed").textContent = `${Math.min(hits.length + 1, rounds.length)} / ${rounds.length}`;
  slots.forEach((slot, index) => {
    const hit = hits[index];
    slot.textContent = hit ? hit.score : index + 1;
    slot.className = hit ? (hit.score === 100 ? "bull" : "scored") : index === hits.length ? "current" : "";
    slot.setAttribute("aria-label", `${index + 1}번째 다트 ${hit ? hit.score + "점" : "대기"}`);
  });
}

function reset() {
  hits = [];
  total = 0;
  streak = 0;
  roundStreak = 0;
  angle = -0.28;
  phase = -0.95;
  aimX = 188 * Math.sin(phase);
  nextAt = 0;
  fire.textContent = "다트 던지기";
  fire.setAttribute("aria-disabled", "false");
  save.hidden = true;
  get("foot").textContent = "";
  get("foot").append("과녁 터치 · 클릭 · ", Object.assign(document.createElement("kbd"), { textContent: "Space" }));
  status.textContent = "다트 5발 · 최고 500점";
  updateScores();
}

function throwDart() {
  if (nextAt || hits.length === rounds.length) return;
  const ring = rings.findLast(({ radius }) => Math.abs(aimX) <= radius);
  const score = ring?.score ?? 0;
  hits.push({ score, x: aimX, rotation: angle });
  total += score;
  streak = score === 100 ? streak + 1 : 0;
  roundStreak = Math.max(roundStreak, streak);
  playSound(score);
  const shotLabel = score === 100 ? "불스아이! 100점" : score ? `${score}점` : "과녁 밖! 0점";
  if (hits.length === rounds.length) {
    const newRecord = total > records.best;
    records.best = Math.max(records.best, total);
    records.streak = Math.max(records.streak, roundStreak);
    storeRecords();
    status.textContent = `${shotLabel} · ${newRecord ? "신기록 " : "최종 "}${total}점`;
    fire.textContent = "다시 하기";
    save.hidden = false;
    get("foot").textContent = `이번 판 최장 연승 ${roundStreak}회 · 역대 최장 ${records.streak}회`;
  } else {
    status.textContent = `${hits.length}번째 다트 · ${shotLabel}`;
    nextAt = performance.now() + 430;
    fire.setAttribute("aria-disabled", "true");
  }
  updateScores();
}

function createCard() {
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const context = card.getContext("2d");
  context.fillStyle = "#18282f";
  context.fillRect(0, 0, card.width, card.height);
  circle(context, 540, 481, 245, "#243940", "#45645f", 2);
  circle(context, 540, 481, 225, null, "#45645f", 2);
  context.strokeStyle = "#7a9d93";
  context.lineWidth = 2;
  context.strokeRect(49, 49, 982, 1252);
  const center = (label, y, size, color = "#f6eedf") => {
    context.textAlign = "center";
    context.font = `800 ${size}px system-ui, "Noto Sans CJK KR", sans-serif`;
    context.fillStyle = color;
    context.fillText(label, 540, y);
  };
  center("회전판 다트", 135, 39, "#baeed9");
  center("다트 명사수 기록증", 213, 70);
  context.save();
  context.translate(540, 481);
  context.scale(1.17, 1.17);
  context.rotate(angle);
  drawWheel(context);
  hits.forEach((hit) => drawDart(context, hit));
  context.restore();
  center(`${total} / 500`, 831, 122, "#ff9b60");
  center(`불스아이 최장 연승 ${roundStreak}회`, 922, 41);
  center(`최고 ${records.best}점   ·   역대 최장 ${records.streak}회`, 997, 33, "#baeed9");
  hits.forEach((hit, index) => {
    const x = 115 + index * 174;
    context.fillStyle = hit.score === 100 ? "#baeed9" : "#263940";
    context.fillRect(x, 1065, 154, 105);
    context.textAlign = "center";
    context.font = '800 51px system-ui, "Noto Sans CJK KR", sans-serif';
    context.fillStyle = hit.score === 100 ? "#17282a" : "#f6eedf";
    context.fillText(String(hit.score), x + 77, 1136);
  });
  return card;
}

save.addEventListener("click", () => {
  if (saving || hits.length !== rounds.length) return;
  saving = true;
  const filename = `다트-명사수-기록증-${total}점.png`;
  createCard().toBlob((blob) => {
    saving = false;
    if (!blob) {
      status.textContent = "이미지 생성에 실패했습니다. 다시 눌러 주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, "image/png");
});

function activateFire() {
  if (hits.length === rounds.length) reset();
  else throwDart();
}

fire.addEventListener("click", activateFire);
board.addEventListener("click", throwDart);
sound.addEventListener("click", () => {
  records.muted = !records.muted;
  syncSound();
  storeRecords();
  if (!records.muted) playSound(40);
});
document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const isControl = event.target.closest("button, a, input, textarea, select");
  if (event.code === "Space" && (!isControl || isControl === fire)) {
    event.preventDefault();
    if (!event.repeat) activateFire();
  } else if (event.key === "Enter" && event.repeat && isControl === fire) {
    event.preventDefault();
  }
});
syncSound();
updateScores();
requestAnimationFrame(frame);
