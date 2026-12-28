"use strict";

const TARGETS = [1000, 500, 777, 1234, 1500];
const MASK_AFTER = [2400, 2200, 2600, 2500, 2700];
const MAX_MS = 30000;
const BEST_KEY = "clock-stop-best-v1";
const MUTE_KEY = "clock-stop-muted-v1";
const grades = [
  { limit: 5, letter: "S", name: "인간 원자시계" },
  { limit: 15, letter: "A", name: "초침 감별사" },
  { limit: 35, letter: "B", name: "시간 감각 고수" },
  { limit: 75, letter: "C", name: "감각 조율 중" },
  { limit: Infinity, letter: "D", name: "시간 탐험가" }
];
const ids = [
  "best", "sound", "rounds", "play", "roundLabel", "target", "clock", "feedback",
  "action", "actionLabel", "results", "resultTitle", "average", "grade", "gradeName",
  "recordStatus", "certificate", "retry", "saveStatus"
];
const ui = Object.fromEntries(ids.map((id) => [id, document.getElementById(id)]));
let bestRecord = getBest();
let muted = readStorage(MUTE_KEY) === "true";
let audio;
let state = "ready";
let roundIndex = 0;
let results = [];
let startedAt = 0;
let furthestTick = 0;
let lastDigits = null;
let frame = 0;
let deadlineTimer = 0;
let maskTimer = 0;
let hiddenDigits = false;
let downloadVersion = 0;

function readStorage(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function writeStorage(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}

function getBest() {
  try {
    const parsed = JSON.parse(readStorage(BEST_KEY));
    const total = parsed?.total;
    if (!Number.isInteger(total) || total < 0 || total > TARGETS.length * MAX_MS / 10) return null;
    const average = Math.round(total / TARGETS.length);
    return { total, average, grade: gradeFor(average).letter };
  } catch { return null; }
}

function gradeFor(average) {
  return grades.find((grade) => average <= grade.limit);
}

function seconds(hundredths) {
  return (hundredths / 100).toFixed(2);
}

function signed(hundredths) {
  if (hundredths < 0) return `−${seconds(-hundredths)}`;
  return hundredths > 0 ? `+${seconds(hundredths)}` : "0.00";
}

function renderBest() {
  ui.best.textContent = bestRecord ? `${seconds(bestRecord.average)}초 · ${bestRecord.grade}등급` : "기록 없음";
}

function renderSound() {
  ui.sound.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  ui.sound.setAttribute("aria-pressed", String(muted));
}

function armSound() {
  if (muted || !window.AudioContext) return;
  try {
    audio ||= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch { /* The visual controls work even when sound is unavailable. */ }
}

function sound(kind) {
  if (muted || audio?.state !== "running") return;
  const stop = kind === "stop";
  const duration = stop ? 0.10 : 0.038;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  oscillator.type = stop ? "triangle" : "sine";
  oscillator.frequency.setValueAtTime(stop ? 730 : 1850, now);
  oscillator.frequency.exponentialRampToValueAtTime(stop ? 270 : 780, now + duration);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(stop ? 0.11 : 0.065, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
}

const cards = TARGETS.map((target, index) => {
  const card = document.createElement("li");
  const goal = document.createElement("b");
  const error = document.createElement("span");
  goal.textContent = seconds(target);
  card.append(goal, error);
  ui.rounds.append(card);
  return { card, error, index, target };
});

function renderCards() {
  for (const { card, error, index, target } of cards) {
    const entry = results[index];
    const current = index === roundIndex && state !== "finished";
    card.classList.toggle("done", Boolean(entry));
    if (current) card.setAttribute("aria-current", "step");
    else card.removeAttribute("aria-current");
    card.setAttribute("aria-label", `${index + 1}라운드, 목표 ${seconds(target)}초${entry ? `, 오차 ${signed(entry.error)}초` : ""}`);
    error.textContent = entry ? signed(entry.error) : "–";
  }
}

function digits(value) {
  if (lastDigits === value) return;
  lastDigits = value;
  const parts = value === null ? ["--", "--"] : seconds(value).padStart(5, "0").split(".");
  const dot = document.createElement("span");
  dot.textContent = ".";
  ui.clock.classList.toggle("masked", value === null);
  ui.clock.replaceChildren(parts[0], dot, parts[1]);
}

function readyRound() {
  state = "ready";
  digits(0);
  ui.roundLabel.textContent = `${roundIndex + 1} / ${TARGETS.length} 라운드`;
  ui.target.textContent = `${seconds(TARGETS[roundIndex])}초`;
  ui.feedback.textContent = "시작 후 잠깐만 숫자가 보여요.";
  ui.actionLabel.textContent = "시작";
  ui.action.classList.remove("stopping");
  renderCards();
}

function inputTime(event) {
  const now = performance.now();
  return event && event.timeStamp > 0 && event.timeStamp <= now ? event.timeStamp : now;
}

function startClock(at) {
  armSound();
  state = "running";
  startedAt = at;
  furthestTick = 0;
  hiddenDigits = false;
  ui.actionLabel.textContent = "멈추기";
  ui.action.classList.add("stopping");
  ui.feedback.textContent = "스톱워치 작동 중";
  sound("tick");
  maskTimer = setTimeout(hideClock, Math.max(0, startedAt + MASK_AFTER[roundIndex] - performance.now()));
  deadlineTimer = setTimeout(() => stopClock(startedAt + MAX_MS), Math.max(0, startedAt + MAX_MS - performance.now()));
  frame = requestAnimationFrame(updateClock);
}

function hideClock() {
  if (state !== "running" || hiddenDigits) return;
  hiddenDigits = true;
  cancelAnimationFrame(frame);
  digits(null);
  ui.feedback.textContent = "숫자가 가려졌어요. 감으로 멈추세요!";
}

function updateClock(now) {
  if (state !== "running") return;
  const ms = Math.max(0, now - startedAt);
  if (ms >= MAX_MS) {
    stopClock(startedAt + MAX_MS);
    return;
  }
  if (ms >= MASK_AFTER[roundIndex]) {
    hideClock();
    return;
  }
  digits(Math.round(ms / 10));
  const tick = Math.floor(ms / 1000);
  if (tick > furthestTick) {
    furthestTick = tick;
    sound("tick");
  }
  frame = requestAnimationFrame(updateClock);
}

function stopClock(at) {
  if (state !== "running") return;
  state = "stopped";
  clearTimeout(deadlineTimer);
  clearTimeout(maskTimer);
  cancelAnimationFrame(frame);
  const elapsed = Math.round(Math.min(MAX_MS, Math.max(0, at - startedAt)) / 10);
  const target = TARGETS[roundIndex];
  const error = elapsed - target;
  results.push({ target, elapsed, error });
  digits(elapsed);
  let feedback = "정확히 맞췄어요!";
  if (error < 0) feedback = `${seconds(-error)}초 일찍 멈췄어요.`;
  if (error > 0) feedback = `${seconds(error)}초 늦게 멈췄어요.`;
  if (elapsed === MAX_MS / 10) feedback = `30초 자동 정지 · ${signed(error)}초`;
  ui.feedback.textContent = feedback;
  ui.actionLabel.textContent = results.length === TARGETS.length ? "최종 기록 보기" : "다음 라운드";
  ui.action.classList.remove("stopping");
  sound("stop");
  renderCards();
}

function statsFor(entries) {
  const total = entries.reduce((sum, entry) => sum + Math.abs(entry.error), 0);
  const average = Math.round(total / entries.length);
  return { total, average, grade: gradeFor(average) };
}

function checkStoredBest() {
  const saved = getBest();
  if (saved && (!bestRecord || saved.total < bestRecord.total)) {
    bestRecord = saved;
    renderBest();
  }
}

function finishGame() {
  checkStoredBest();
  state = "finished";
  const stats = statsFor(results);
  const isBest = !bestRecord || stats.total < bestRecord.total;
  if (isBest) {
    bestRecord = { total: stats.total, average: stats.average, grade: stats.grade.letter };
    const saved = writeStorage(BEST_KEY, JSON.stringify(bestRecord));
    ui.recordStatus.textContent = saved ? "새 최고 기록을 저장했어요." : "새 최고 기록! 브라우저 저장은 사용할 수 없어요.";
    renderBest();
  } else {
    ui.recordStatus.textContent = `내 최고 기록 ${seconds(bestRecord.average)}초 · ${bestRecord.grade}등급`;
  }
  ui.average.firstChild.nodeValue = seconds(stats.average);
  ui.grade.textContent = stats.grade.letter;
  ui.gradeName.textContent = stats.grade.name;
  ui.saveStatus.hidden = true;
  ui.play.hidden = true;
  ui.results.hidden = false;
  renderCards();
  ui.resultTitle.focus({ preventScroll: true });
}

function next(at) {
  if (state === "running") stopClock(at);
  else if (state === "ready") startClock(at);
  else if (state === "stopped") {
    if (results.length === TARGETS.length) finishGame();
    else {
      roundIndex += 1;
      readyRound();
    }
  } else if (state === "finished") {
    downloadVersion += 1;
    roundIndex = 0;
    results = [];
    ui.results.hidden = true;
    ui.play.hidden = false;
    ui.certificate.disabled = false;
    readyRound();
    ui.action.focus({ preventScroll: true });
  }
}

function buildCertificate(entries, personalBest) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const stats = statsFor(entries);
  const acid = "#e5fa8a";
  const violet = "#d4baff";
  const pale = "#f5f2fa";
  const korean = 'system-ui, "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
  const mono = 'ui-monospace, "DejaVu Sans Mono", monospace';
  const write = (value, x, y, size, options = {}) => {
    const { color = pale, face = korean, align = "center", weight = 750 } = options;
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${face}`;
    ctx.textAlign = align;
    ctx.fillText(value, x, y, 940);
  };
  const gradient = ctx.createLinearGradient(0, 0, 1080, 1350);
  gradient.addColorStop(0, "#362c57");
  gradient.addColorStop(1, "#17172d");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = "#9f85cc";
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 46, 988, 1258);

  ctx.save();
  ctx.translate(540, 463);
  ctx.strokeStyle = "#9f85cc";
  ctx.globalAlpha = 0.48;
  for (let step = 0; step < 60; step += 1) {
    ctx.rotate(Math.PI / 30);
    ctx.beginPath();
    ctx.moveTo(0, step % 5 === 0 ? -190 : -201);
    ctx.lineTo(0, -212);
    ctx.stroke();
  }
  ctx.restore();

  write("스톱워치 5라운드 정밀도 테스트", 540, 140, 33, { color: violet });
  write("인간 원자시계 인증서", 540, 248, 78, { weight: 900 });
  ctx.fillStyle = "#19192f";
  ctx.fillRect(165, 380, 750, 165);
  ctx.strokeStyle = violet;
  ctx.strokeRect(165, 380, 750, 165);
  write(`${seconds(stats.average)}초`, 540, 502, 106, { color: acid, face: mono, weight: 900 });
  write("평균 오차", 540, 602, 31);
  write(`${stats.grade.letter}등급 · ${stats.grade.name}`, 540, 715, 53, { color: violet });

  write("라운드", 156, 802, 30, { align: "left" });
  write("목표 시간", 552, 802, 30);
  write("측정 오차", 923, 802, 30, { align: "right" });
  entries.forEach((entry, index) => {
    const y = 868 + index * 65;
    ctx.fillStyle = index % 2 === 0 ? "#382e53" : "#2c2745";
    ctx.fillRect(137, y - 42, 806, 56);
    write(String(index + 1).padStart(2, "0"), 156, y, 31, { align: "left", face: mono });
    write(`${seconds(entry.target)}초`, 552, y, 32, { color: pale });
    write(`${signed(entry.error)}초`, 922, y, 32, { color: acid, align: "right" });
  });
  const bestLine = `내 최고 기록 ${seconds(personalBest.average)}초 · ${personalBest.grade}등급`;
  write(bestLine, 540, 1237, 33, { color: violet });
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

async function saveCertificate() {
  const version = ++downloadVersion;
  const entries = results;
  ui.certificate.disabled = true;
  ui.saveStatus.hidden = true;
  try {
    await document.fonts.ready;
    if (version !== downloadVersion) return;
    const blob = await buildCertificate(entries, bestRecord);
    if (version !== downloadVersion) return;
    if (!blob) throw new Error("Canvas export failed");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "인간-원자시계-인증서.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    ui.saveStatus.textContent = "인증서 PNG 다운로드를 시작했어요.";
  } catch {
    if (version === downloadVersion) ui.saveStatus.textContent = "인증서를 저장하지 못했어요. 다시 눌러 주세요.";
  } finally {
    if (version === downloadVersion) {
      ui.certificate.disabled = false;
      ui.saveStatus.hidden = false;
    }
  }
}

const onAction = (event) => next(inputTime(event));
ui.action.addEventListener("click", onAction);
ui.retry.addEventListener("click", onAction);
ui.certificate.addEventListener("click", saveCertificate);
ui.sound.addEventListener("click", () => {
  muted = !muted;
  writeStorage(MUTE_KEY, String(muted));
  renderSound();
  armSound();
});
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const control = event.target.closest?.("button, input, textarea, select, a, [contenteditable]");
  if (control && control !== ui.action && control !== ui.retry) return;
  event.preventDefault();
  if (!event.repeat) onAction(event);
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden || state !== "running") return;
  const now = performance.now();
  const elapsed = now - startedAt;
  if (elapsed >= MAX_MS) stopClock(startedAt + MAX_MS);
  else if (elapsed >= MASK_AFTER[roundIndex]) hideClock();
});
window.addEventListener("storage", (event) => {
  if (event.key === BEST_KEY) checkStoredBest();
  if (event.key === MUTE_KEY) {
    muted = readStorage(MUTE_KEY) === "true";
    renderSound();
  }
});

renderSound();
renderBest();
readyRound();
