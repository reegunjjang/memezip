"use strict";

const byId = (id) => document.getElementById(id);
const ui = Object.fromEntries([
  "sound", "time", "score", "combo", "stock", "boxNo", "paper", "feedback",
  "intro", "start", "result", "resultTitle", "resultStats", "certificate", "retry",
  "tensionText", "angleText", "tensionMark", "angleMark", "bestScore", "bestCombo",
  "saveStatus"
].map((id) => [id, byId(id)]));

const RECORD_KEY = "tissue-pull-record-v1";
const SOUND_KEY = "tissue-pull-muted-v1";
const ROUND_MS = 60000;
const SHEETS = 8;
const TARGET = 128;
const MIN_SPEED = 0.2;
const MAX_SPEED = 0.6;
const MAX_ANGLE = 20;
const KEY_SPEED = 0.37;
let record = loadRecord();
let muted = readStorage(SOUND_KEY) === "true";
let audioContext;
let round = null;
let frame = 0;
let pull = null;
let saveGeneration = 0;

function readStorage(key) {
  try { return localStorage.getItem(key); }
  catch { return null; }
}

function writeStorage(key, value) {
  try { localStorage.setItem(key, value); }
  catch { /* The round still works when browser storage is disabled. */ }
}

function loadRecord() {
  try {
    const saved = JSON.parse(readStorage(RECORD_KEY));
    return {
      score: Number.isSafeInteger(saved?.score) && saved.score > 0 ? saved.score : 0,
      combo: Number.isSafeInteger(saved?.combo) && saved.combo > 0 ? saved.combo : 0
    };
  } catch {
    return { score: 0, combo: 0 };
  }
}

function syncSound() {
  ui.sound.setAttribute("aria-pressed", String(muted));
  ui.sound.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
}

function armAudio() {
  if (muted || !window.AudioContext) return;
  try {
    audioContext ||= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  } catch { /* Sound is optional for gameplay. */ }
}

function playPaper(kind) {
  if (muted || audioContext?.state !== "running") return;
  const duration = kind === "tear" ? 0.13 : 0.24;
  const buffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * duration), audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  let grain = 0;
  for (let i = 0; i < data.length; i += 1) {
    const position = i / data.length;
    const noise = Math.random() * 2 - 1;
    grain = grain * 0.83 + noise * 0.17;
    const flutter = kind === "double" ? 0.63 + 0.37 * Math.cos(position * 12) : 1;
    data[i] = (grain * 0.68 + noise * 0.25) * Math.sin(Math.PI * position ** 0.53) * flutter;
  }
  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(kind === "tear" ? 3100 : 1500, now);
  filter.frequency.exponentialRampToValueAtTime(710, now + duration);
  gain.gain.value = 0.31;
  source.connect(filter).connect(gain).connect(audioContext.destination);
  source.start(now);
}

function renderRecord() {
  ui.bestScore.textContent = record.score;
  ui.bestCombo.textContent = record.combo;
}

function renderRound() {
  ui.score.textContent = round.score;
  ui.combo.textContent = round.combo;
  ui.stock.classList.toggle("last", round.stock === 1);
  ui.stock.textContent = round.stock === 1 ? "마지막 1장 · +20점" : `상자에 ${round.stock}장`;
  ui.boxNo.textContent = `${round.box}번째 상자`;
}

function renderTime(now) {
  const seconds = Math.max(0, Math.ceil((round.endsAt - now) / 1000));
  if (seconds !== round.seconds) {
    round.seconds = seconds;
    ui.time.firstChild.nodeValue = seconds;
    ui.time.classList.toggle("urgent", seconds <= 10);
  }
}

function announce(message, tone = "") {
  ui.feedback.textContent = message;
  ui.feedback.dataset.tone = tone;
}

function startRound() {
  cancelAnimationFrame(frame);
  saveGeneration += 1;
  releasePull();
  armAudio();
  round = { active: true, endsAt: performance.now() + ROUND_MS, seconds: null,
    score: 0, clean: 0, combo: 0, best: 0, box: 1, stock: SHEETS };
  ui.intro.hidden = true;
  ui.result.hidden = true;
  ui.saveStatus.textContent = "";
  ui.certificate.disabled = false;
  ui.paper.disabled = false;
  ui.paper.focus({ preventScroll: true });
  announce("티슈를 잡고 위로 쭉!", "");
  renderRound();
  renderTime(performance.now());
  frame = requestAnimationFrame(tick);
}

function tick(now) {
  if (!round.active) return;
  renderTime(now);
  if (now >= round.endsAt) {
    endRound();
    return;
  }

  if (pull?.input === "keyboard") {
    const keyboardTime = Math.max(now, pull.lastAt);
    updatePull(0, -KEY_SPEED * (keyboardTime - pull.startedAt), keyboardTime);
  } else if (pull && now - pull.lastAt > 120) {
    renderMeters(0, pull.angle);
  }
  frame = requestAnimationFrame(tick);
}

function endRound() {
  round.active = false;
  releasePull();
  ui.paper.disabled = true;
  ui.resultStats.textContent = `${round.score}점 · 한 장씩 ${round.clean}번 · 최장 ${round.best}연속`;
  ui.result.hidden = false;
  ui.resultTitle.focus({ preventScroll: true });
}

function ready() {
  if (!round?.active) return false;
  const now = performance.now();
  if (now < round.endsAt) return true;
  renderTime(now);
  endRound();
  return false;
}

function beginPull(input, x, y) {
  const now = performance.now();
  pull = { input, x, y, startedAt: now, lastAt: now, lastRise: 0, lastDx: 0, lastDy: 0, furthest: 0, angle: 0, speed: 0, jerk: false };
  announce("");
  armAudio();
}

function renderMeters(speed, angle, active = true) {
  const tension = Math.min(100, 125 * speed);
  ui.tensionMark.style.setProperty("--level", `${tension}%`);
  ui.angleMark.style.setProperty("--level", `${Math.min(100, angle * 100 / 60)}%`);
  ui.tensionText.textContent = active ? (speed > MAX_SPEED ? "너무 빠름" : speed < MIN_SPEED ? "조금 더 빠르게" : "적당함") : "대기";
  ui.angleText.textContent = `${Math.round(angle)}°`;
}

function updatePull(dx, dy, now) {
  const rise = Math.max(0, -dy);
  const distance = Math.hypot(dx, dy);
  pull.furthest = Math.max(distance, pull.furthest);
  pull.angle = distance >= 8 ? Math.atan2(Math.abs(dx), -dy) * 180 / Math.PI : 0;
  const elapsed = Math.max(10, now - pull.lastAt);
  const advance = rise - pull.lastRise;
  const sample = pull.input === "keyboard" ? KEY_SPEED : Math.max(0, advance / elapsed);
  pull.speed = now - pull.lastAt > 120 ? sample : pull.speed * 0.55 + sample * 0.45;
  pull.jerk ||= advance >= 22 && sample > 1.35;
  ui.paper.style.setProperty("--x", `${Math.min(80, Math.max(-80, dx))}px`);
  ui.paper.style.setProperty("--y", `${Math.min(0, Math.max(-TARGET, dy))}px`);
  ui.paper.style.setProperty("--tilt", `${Math.min(24, Math.max(-24, dx * 0.38))}deg`);
  renderMeters(pull.speed, pull.angle);

  let crossingAt = now;
  if (rise >= TARGET && advance > 0) {
    const fraction = (TARGET - pull.lastRise) / advance;
    crossingAt = pull.lastAt + (now - pull.lastAt) * fraction;
  }
  pull.lastAt = now;
  pull.lastRise = rise;
  pull.lastDx = dx;
  pull.lastDy = dy;
  if (rise < TARGET) return;

  const average = TARGET / Math.max(1, crossingAt - pull.startedAt);
  if (pull.jerk || average > MAX_SPEED) settle("tear");
  else if (pull.angle > MAX_ANGLE) settle(round.stock > 1 ? "double" : "angle");
  else if (average < MIN_SPEED) settle("loose");
  else settle("clean");
}

function releasePull() {
  const input = pull?.input;
  pull = null;
  if (typeof input === "number" && ui.paper.hasPointerCapture(input)) {
    ui.paper.releasePointerCapture(input);
  }
  for (const property of ["--x", "--y", "--tilt"]) ui.paper.style.removeProperty(property);
  renderMeters(0, 0, false);
}

function settle(outcome) {
  releasePull();
  if (outcome === "clean") {
    const last = round.stock === 1;
    round.combo += 1;
    round.clean += 1;
    round.best = Math.max(round.combo, round.best);
    const points = 10 + Math.min(15, (round.combo - 1) * 2) + (last ? 20 : 0);
    round.score += points;
    round.stock -= 1;
    announce(last ? `마지막 한 장! +${points}점` : `딱 한 장! +${points}점`);
    playPaper("clean");
    if (round.score > record.score || round.best > record.combo) {
      record.score = Math.max(round.score, record.score);
      record.combo = Math.max(round.best, record.combo);
      writeStorage(RECORD_KEY, JSON.stringify(record));
      renderRecord();
    }
  } else {
    round.combo = 0;
    const messages = {
      tear: "찢어졌다! 조금 더 천천히.",
      double: "두 장이 딸려왔다! 위로 똑바로.",
      angle: "모서리에 걸렸다! 위로 똑바로.",
      loose: "힘이 풀렸다! 한 번에 쭉.",
      early: "아직 덜 나왔어요! 조금 더 위로."
    };
    if (outcome === "tear") round.stock -= 1;
    if (outcome === "double") round.stock -= 2;
    announce(messages[outcome], "miss");
    if (outcome === "tear" || outcome === "double") playPaper(outcome);
  }

  if (round.stock <= 0) {
    round.stock = SHEETS;
    round.box += 1;
  }
  renderRound();
}

function onPointerMove(event) {
  if (pull?.input !== event.pointerId || !ready()) return;
  const samples = event.getCoalescedEvents?.() || [];
  for (const sample of samples.length ? samples : [event]) {
    const now = Math.min(performance.now(), Math.max(pull.lastAt, sample.timeStamp));
    updatePull(sample.clientX - pull.x, sample.clientY - pull.y, now);
    if (!pull) break;
  }
}

ui.paper.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !event.isPrimary || pull || !ready()) return;
  event.preventDefault();
  ui.paper.setPointerCapture(event.pointerId);
  beginPull(event.pointerId, event.clientX, event.clientY);
});
ui.paper.addEventListener("pointermove", onPointerMove);
ui.paper.addEventListener("pointerup", (event) => {
  if (pull?.input !== event.pointerId || !ready()) return;
  if (pull.lastDx !== event.clientX - pull.x || pull.lastDy !== event.clientY - pull.y) {
    onPointerMove(event);
  }
  if (!pull) return;
  if (pull.furthest >= 12) settle("early");
  else {
    releasePull();
    announce("눌러서 위로 쭉 당기세요.");
  }
});
for (const name of ["pointercancel", "lostpointercapture"]) {
  ui.paper.addEventListener(name, (event) => {
    if (pull?.input === event.pointerId) releasePull();
  });
}
ui.paper.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowUp") return;
  event.preventDefault();
  if (!pull && !event.repeat && ready()) beginPull("keyboard", 0, 0);
});
ui.paper.addEventListener("keyup", (event) => {
  if (event.key !== "ArrowUp" || pull?.input !== "keyboard" || !ready()) return;
  const now = performance.now();
  updatePull(0, -KEY_SPEED * (now - pull.startedAt), now);
  if (pull) settle("early");
});
window.addEventListener("blur", () => { if (pull) releasePull(); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden && pull) releasePull();
  if (!document.hidden && round?.active) ready();
});

function certificateBlob(stats) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const ink = "#193b31";
  const sans = 'system-ui, "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
  const line = (value, y, size, color = ink, weight = 800, x = 540) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${sans}`;
    ctx.fillText(value, x, y, 900);
  };
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#f8efdc";
  ctx.fillRect(32, 32, 1016, 1286);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 60, 960, 1230);
  ctx.textAlign = "center";
  line("각티슈 딱 1장만 뽑기", 145, 33);
  line("손끝 장인 인증서", 265, 89);
  ctx.fillStyle = "#ffac7c";
  ctx.fillRect(390, 409, 300, 36);
  ctx.fillStyle = "#ff885a";
  ctx.fillRect(390, 445, 300, 114);
  ctx.fillStyle = "#ad4833";
  ctx.fillRect(656, 445, 34, 114);
  ctx.beginPath();
  ctx.ellipse(540, 430, 77, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fffef0";
  ctx.beginPath();
  for (const [x, y] of [[472, 430], [466, 355], [510, 363], [551, 338], [613, 354], [605, 430]]) {
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  line("한 장", 518, 38, ink, 900, 515);
  line("60초 최종 점수", 654, 30);
  line(`${stats.score}점`, 810, 132);
  ctx.strokeStyle = "#849487";
  ctx.beginPath();
  ctx.moveTo(134, 859);
  ctx.lineTo(946, 859);
  ctx.stroke();
  line("한 장씩 성공", 945, 32, ink, 750, 330);
  line("최장 연속", 945, 32, ink, 750, 750);
  line(`${stats.clean}번`, 1032, 63, ink, 900, 330);
  line(`${stats.best}연속`, 1032, 63, ink, 900, 750);
  ctx.fillStyle = "#eafa82";
  ctx.fillRect(160, 1105, 760, 77);
  line(`최고 점수 ${record.score}점  ·  최장 연속 ${record.combo}회`, 1156, 33);
  line("손끝 오락실 / 60초 챌린지", 1243, 24, ink, 680);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

async function saveCertificate() {
  const generation = ++saveGeneration;
  const stats = round;
  ui.certificate.disabled = true;
  try {
    await document.fonts.ready;
    if (generation !== saveGeneration) return;
    const blob = await certificateBlob(stats);
    if (generation !== saveGeneration) return;
    if (!blob) throw new Error("Canvas export failed");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "손끝-장인-인증서.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    ui.saveStatus.textContent = "인증서 PNG 다운로드를 시작했어요.";
  } catch {
    if (generation === saveGeneration) ui.saveStatus.textContent = "인증서를 저장하지 못했어요. 다시 눌러 주세요.";
  } finally {
    if (generation === saveGeneration) ui.certificate.disabled = false;
  }
}

ui.sound.addEventListener("click", () => {
  muted = !muted;
  writeStorage(SOUND_KEY, String(muted));
  syncSound();
  armAudio();
});
ui.start.addEventListener("click", startRound);
ui.retry.addEventListener("click", startRound);
ui.certificate.addEventListener("click", saveCertificate);
syncSound();
renderRecord();
