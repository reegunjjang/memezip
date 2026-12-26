"use strict";

const GOAL = 10;
const MAX_TURNS = 18;
const GOLD_MS = 500;
const BUSY_MS = 690;
const STORAGE = "memezip.call-bell.v1";
const byId = id => document.getElementById(id);
const ui = Object.fromEntries([
  "scene", "restaurant", "cue", "noise", "wave", "combo", "pips", "turn",
  "feedback", "call", "call-label", "awkward", "best", "rate", "sound",
  "result", "result-title", "result-stats", "download", "again", "save-status"
].map(id => [id, byId(id)]));
const cues = {
  idle: ["주문 준비", "대기 중", 0.1],
  noisy: ["왁자지껄", "시끌벅적", 0.92],
  busy: ["쟁반 지나갑니다", "웅성웅성", 0.52],
  gold: ["지금! 눈 마주침", "조용함", 0.08],
  success: ["주문 접수!", "접수 완료", 0.14],
  buried: ["소리에 묻힘", "시끌벅적", 0.82],
  delayed: ["잠시만요!", "쟁반 이동 중", 0.48],
  missed: ["기회 지나감", "다시 웅성웅성", 0.65]
};
const messages = {
  success: "“네, 주문 받을게요!”",
  buried: "옆 테이블 웃음소리에 묻혔어요. 머쓱함 +25",
  delayed: "“잠시만요!” 쟁반이 먼저 지나갑니다.",
  missed: "눈 맞춤이 끝났어요. 다음 기회를 노려요."
};

function loadRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE));
    if (saved && [saved.best, saved.hits, saved.total].every(
      count => Number.isSafeInteger(count) && count >= 0
    ) && saved.hits <= saved.total && saved.best <= GOAL) return saved;
  } catch {
    // Local storage may be unavailable in private embeds.
  }
  return { best: 0, hits: 0, total: 0, muted: false };
}

const records = loadRecords();
const pipNodes = Array.from({ length: GOAL }, () => document.createElement("i"));
ui.pips.append(...pipNodes);
const wave = ui.wave.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let audioContext;
let round;
let mode = "idle";
let phase;
let pauseStarted;
let frame;

function saveRecords() {
  try {
    localStorage.setItem(STORAGE, JSON.stringify(records));
  } catch {
    // Play can continue with records held in memory.
  }
}

function updateRecords() {
  ui.best.textContent = records.best + "연속";
  ui.rate.textContent = records.total ? percent(records.hits, records.total) : "—";
  ui.sound.textContent = records.muted ? "음소거됨" : "소리 켜짐";
  ui.sound.setAttribute("aria-pressed", String(Boolean(records.muted)));
}

function percent(hits, total) {
  return Math.round(100 * hits / total) + "%";
}

function ring(success) {
  if (records.muted || !window.AudioContext) return;
  try {
    audioContext ||= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
    const notes = success ? [1047, 784] : [880, 659];
    notes.forEach((frequency, index) => {
      const start = audioContext.currentTime + index * 0.105;
      const tone = audioContext.createOscillator();
      const volume = audioContext.createGain();
      tone.type = "sine";
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.001, start);
      volume.gain.exponentialRampToValueAtTime(index ? 0.14 : 0.2, start + 0.013);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.26);
      tone.connect(volume).connect(audioContext.destination);
      tone.start(start);
      tone.stop(start + 0.27);
    });
  } catch {
    // The visual cues also work with audio disabled by the browser.
  }
}

function showPhase(next) {
  if (phase === next) return;
  phase = next;
  const [label, noise] = cues[next];
  ui.scene.dataset.phase = next;
  ui.cue.textContent = label;
  ui.noise.textContent = noise;
  ui.call.classList.toggle("ready", next === "gold");
  drawRestaurant(ui.restaurant, next);
  drawWave(0);
}

function drawWave(now) {
  const width = ui.wave.width;
  const height = ui.wave.height;
  const amplitude = cues[phase][2] * 24;
  const t = still ? 0 : now / 94;
  wave.clearRect(0, 0, width, height);
  wave.fillStyle = "#63755a";
  for (let x = 0; x < width; x += 34) wave.fillRect(x, height / 2, 12, 1);
  wave.beginPath();
  for (let x = 0; x <= width; x += 4) {
    const drift = Math.sin(x / 17 - t) * 0.48 + Math.sin(x / 5 + t * 1.6) * 0.3;
    const envelope = 0.7 + Math.sin(x / 43 - t * 0.4) * 0.3;
    const y = height / 2 + drift * envelope * amplitude;
    if (x === 0) wave.moveTo(x, y);
    else wave.lineTo(x, y);
  }
  wave.lineWidth = 3;
  wave.strokeStyle = phase === "gold" ? "#e4ff9c" : "#e6bc70";
  wave.stroke();
}

function updateRoundDisplay() {
  ui.combo.textContent = round.combo;
  ui.awkward.value = round.awkward;
  ui.turn.textContent = round.turn + " / " + MAX_TURNS + "번째";
  pipNodes.forEach((node, index) => node.classList.toggle("filled", index < round.combo));
}

function nextTurn(now) {
  round.turn++;
  round.busyStart = now + 640 + Math.random() * 900;
  round.goldStart = round.busyStart + BUSY_MS;
  round.goldEnd = round.goldStart + GOLD_MS;
  mode = "active";
  ui.call.removeAttribute("aria-disabled");
  ui.feedback.textContent = "조용해지고 눈이 마주치면 벨!";
  updateRoundDisplay();
  showPhase("noisy");
}

function start() {
  cancelAnimationFrame(frame);
  ui.result.hidden = true;
  ui["save-status"].hidden = true;
  ui["call-label"].textContent = "여기요!";
  round = { turn: 0, hits: 0, combo: 0, best: 0, awkward: 0 };
  pauseStarted = undefined;
  nextTurn(performance.now());
  frame = requestAnimationFrame(tick);
}

function activePhase(now) {
  if (now < round.busyStart) return "noisy";
  if (now < round.goldStart) return "busy";
  return now < round.goldEnd ? "gold" : "missed";
}

function score(outcome, now) {
  mode = "feedback";
  round.resumeAt = now + (outcome === "delayed" ? 1350 : 740);
  if (outcome === "success") {
    round.hits++;
    round.combo++;
    round.best = Math.max(round.best, round.combo);
    round.awkward = Math.max(0, round.awkward - 10);
    records.hits++;
    records.best = Math.max(records.best, round.best);
  } else {
    round.combo = 0;
    if (outcome === "buried") round.awkward = Math.min(100, round.awkward + 25);
  }
  records.total++;
  saveRecords();
  updateRecords();
  updateRoundDisplay();
  ui.call.setAttribute("aria-disabled", "true");
  ui.feedback.textContent = messages[outcome];
  showPhase(outcome);
}

function finish() {
  mode = "finished";
  const won = round.combo === GOAL;
  ui["result-title"].textContent = won ? "10연속! 단골 인정" : "오늘의 주문 마감";
  ui["result-stats"].textContent = round.hits + "/" + round.turn + "번 주문 성공 · 최고 " + round.best + "연속";
  ui.feedback.textContent = won ? "“다음부터 반찬 더 드릴게요!”" : "결과를 저장하거나 다시 도전해요.";
  ui["call-label"].textContent = "다시 도전";
  ui.call.removeAttribute("aria-disabled");
  ui.result.hidden = false;
}

function tick(now) {
  if (document.hidden) return;
  if (mode === "active") {
    const next = activePhase(now);
    if (next === "missed") score("missed", now);
    else showPhase(next);
  } else if (mode === "feedback" && now >= round.resumeAt) {
    if (round.combo === GOAL || round.turn >= MAX_TURNS) {
      finish();
      return;
    }
    nextTurn(now);
  }
  if (!still) drawWave(now);
  frame = requestAnimationFrame(tick);
}

function call() {
  if (mode === "idle" || mode === "finished") {
    start();
    return;
  }
  if (mode !== "active" || document.hidden) return;
  const now = performance.now();
  const current = activePhase(now);
  if (current !== "missed") ring(current === "gold");
  score({ gold: "success", noisy: "buried", busy: "delayed", missed: "missed" }[current], now);
}

function makeCertificate() {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d");
  const fill = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const text = (value, x, y, size, color, weight = 800) => {
    c.fillStyle = color;
    c.font = weight + " " + size + "px system-ui, sans-serif";
    c.textAlign = "center";
    c.fillText(value, x, y);
  };

  fill("#27382c", 0, 0, 1080, 1350);
  fill("#e3c276", 42, 42, 996, 1266);
  fill("#f8efce", 49, 49, 982, 1252);
  fill("#302d20", 80, 80, 920, 106);
  text("밈집  ·  4번 테이블", 540, 145, 35, "#f8efce");
  c.drawImage(ui.restaurant, 80, 219, 920, 404);
  text("K-식당 외향인(E)", 540, 732, 78, "#293e2d", 900);
  text("인증서", 540, 839, 100, "#923f31", 900);
  fill("#a58f60", 112, 888, 856, 3);
  text("이번 최고 콤보", 305, 966, 34, "#615b43");
  text("이번 주문 성공률", 775, 966, 34, "#615b43");
  text(round.best + "연속", 305, 1061, 68, "#2d402d");
  text(percent(round.hits, round.turn), 775, 1061, 68, "#2d402d");
  text(round.best === GOAL ? "단골 인정 · 10연속 주문 달성" : "이모님 여기요! · 주문 타이밍 도전", 540, 1167, 36, "#923f31");
  text("MEMEZIP.ME", 540, 1250, 28, "#615b43");
  return canvas;
}

ui.call.addEventListener("click", call);
ui.again.addEventListener("click", () => {
  start();
  ui.call.focus();
});
ui.sound.addEventListener("click", () => {
  records.muted = !records.muted;
  saveRecords();
  updateRecords();
});
ui.download.addEventListener("click", () => {
  makeCertificate().toBlob(blob => {
    if (!blob) {
      ui["save-status"].textContent = "이미지를 만들지 못했어요. 한 번 더 눌러 주세요.";
      ui["save-status"].hidden = false;
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "memezip-call-bell-certificate.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, "image/png");
});
window.addEventListener("keydown", event => {
  if (event.code !== "Space" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  if (![document.body, document.documentElement, ui.call].includes(event.target)) return;
  event.preventDefault();
  if (!event.repeat) call();
});
document.addEventListener("visibilitychange", () => {
  if (mode !== "active" && mode !== "feedback") return;
  if (document.hidden) {
    cancelAnimationFrame(frame);
    pauseStarted = performance.now();
    return;
  }
  const elapsed = performance.now() - pauseStarted;
  if (Number.isFinite(elapsed)) {
    round.busyStart += elapsed;
    round.goldStart += elapsed;
    round.goldEnd += elapsed;
    if (mode === "feedback") round.resumeAt += elapsed;
  }
  pauseStarted = undefined;
  frame = requestAnimationFrame(tick);
});

updateRecords();
showPhase("idle");
