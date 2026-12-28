"use strict";

const ui = Object.fromEntries(
  ["room", "round", "best", "marks", "room-label", "result", "rank", "total", "result-info",
    "download", "controls", "zone", "needle", "status", "action", "sound", "download-status"]
    .map(id => [id, document.getElementById(id)])
);
const ctx = ui.room.getContext("2d");
const travel = 54;
const levels = [
  { speed: 1.85, zone: 11, coast: .13, hint: "1단 · 초록 구간을 향할 때 눌러요." },
  { speed: 2.12, zone: 9, coast: .16, hint: "1단 · 반대쪽에서 출발해요." },
  { speed: 2.42, zone: 7.5, coast: .19, hint: "2단 · 누른 뒤에도 조금 더 돌아요." },
  { speed: 2.70, zone: 6, coast: .20, hint: "2단 · 사무실 선풍기가 더 빨라요." },
  { speed: 2.92, zone: 5, coast: .21, wobble: .18, hint: "3단 · 중간에 회전 속도가 바뀌어요." },
  { speed: 3.22, zone: 4, coast: .22, wobble: .22, hint: "3단 · 초록 구간이 더 좁아졌어요." },
  { speed: 3.48, zone: 3, coast: .23, wobble: .24, hint: "마지막 · 가운데보다 살짝 일찍!" }
];
const roundLimit = 7000;
const resultTime = 830;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let audio;
let muted = readSaved("muted") === "true";
let best = Number(readSaved("best")) || 0;
let phase = "ready";
let round = 0;
let roundStart = 0;
let coastStart = 0;
let coastOrigin = 0;
let coastDistance = 0;
let feedbackStart = 0;
let stoppedAt = 0;
let angle = -39;
let results = [];

function readSaved(key) {
  try {
    return localStorage.getItem("fan-aim." + key);
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    localStorage.setItem("fan-aim." + key, value);
  } catch {
    // The game remains playable when the browser blocks storage.
  }
}

function enableAudio() {
  if (muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!audio) {
    const context = new Audio();
    const master = context.createGain();
    const wind = context.createGain();
    const filter = context.createBiquadFilter();
    const noise = context.createBufferSource();
    const sample = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = sample.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = sample;
    noise.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = 490;
    wind.gain.value = 0;
    noise.connect(filter).connect(wind).connect(master).connect(context.destination);
    noise.start();
    audio = { context, master, wind, filter };
  }
  if (audio.context.state === "suspended") audio.context.resume().catch(() => {});
  refreshAudio();
}

function refreshAudio() {
  if (!audio) return;
  const now = audio.context.currentTime;
  audio.master.gain.setTargetAtTime(muted || document.hidden ? 0 : .65, now, .025);
  const running = phase === "sweep" || phase === "coast" || phase === "feedback";
  audio.wind.gain.setTargetAtTime(running ? .12 + round * .009 : 0, now, .09);
  audio.filter.frequency.setTargetAtTime(420 + round * 60, now, .09);
}

function effect(kind) {
  if (!audio || muted) return;
  const { context, master } = audio;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  const sounds = {
    click: [780, 120, .055, "triangle"],
    hit: [500, 830, .16, "sine"],
    near: [400, 530, .12, "sine"],
    miss: [190, 115, .17, "triangle"]
  };
  const [from, to, length, wave] = sounds[kind];
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(from, now);
  oscillator.frequency.exponentialRampToValueAtTime(to, now + length);
  gain.gain.setValueAtTime(.001, now);
  gain.gain.exponentialRampToValueAtTime(.17, now + .013);
  gain.gain.exponentialRampToValueAtTime(.001, now + length);
  oscillator.connect(gain).connect(master);
  oscillator.start(now);
  oscillator.stop(now + length);
}

function showSound() {
  ui.sound.setAttribute("aria-pressed", String(muted));
  ui.sound.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  refreshAudio();
}

function showMarks() {
  ui.marks.replaceChildren();
  for (let i = 0; i < levels.length; i++) {
    const mark = document.createElement("li");
    const result = results[i];
    if (result) {
      mark.className = result.kind;
      mark.textContent = { hit: "✓", near: "±", miss: "×" }[result.kind];
      mark.setAttribute("aria-label", (i + 1) + "라운드 " + result.label + " " + result.score + "점");
    } else {
      if (i === round) mark.className = "current";
      mark.setAttribute("aria-label", (i + 1) + "라운드 대기");
    }
    ui.marks.append(mark);
  }
}

function motion(now) {
  const seconds = Math.max(0, (now - roundStart) / 1000);
  const { speed, wobble = 0 } = levels[round];
  const oscillation = seconds * speed + wobble * Math.sin(seconds * 4.1) - .94;
  const direction = round % 2 === 0 ? 1 : -1;
  return {
    angle: direction * travel * Math.sin(oscillation),
    velocity: direction * travel * Math.cos(oscillation) * (speed + wobble * 4.1 * Math.cos(seconds * 4.1))
  };
}

function showRound() {
  ui.round.textContent = (round + 1) + " / " + levels.length;
  ui.zone.style.width = (levels[round].zone / travel * 92) + "%";
  showMarks();
}

function beginRound(now) {
  phase = "sweep";
  roundStart = now;
  angle = motion(now).angle;
  ui.status.textContent = levels[round].hint;
  ui["room-label"].textContent = round < 3 ? "한여름 거실" : "한여름 사무실";
  ui.action.textContent = "회전 멈추기";
  ui.action.disabled = false;
  showRound();
  refreshAudio();
}

function start(now) {
  results = [];
  round = 0;
  ui.result.hidden = true;
  ui.controls.hidden = false;
  ui["download-status"].hidden = true;
  beginRound(now);
}

function brake(now) {
  const current = motion(now);
  coastOrigin = current.angle;
  coastDistance = current.velocity * levels[round].coast * .5;
  coastDistance *= Math.max(0, 1 - Math.abs(current.angle) / travel * .30);
  coastStart = now;
  phase = "coast";
  ui.status.textContent = "딸깍! 관성으로 조금 더 도는 중…";
  ui.action.textContent = "회전 고정 중";
  ui.action.disabled = true;
  effect("click");
}

function record(now, expired = false) {
  stoppedAt = angle;
  const error = Math.abs(stoppedAt);
  const limit = levels[round].zone;
  let kind = "miss";
  let label = "바람 놓침";
  let score = 0;
  if (expired) {
    label = "시간 초과";
  } else if (error <= limit) {
    kind = "hit";
    label = "정면!";
    score = Math.round(100 - 20 * error / limit);
  } else if (error <= limit * 2.5) {
    kind = "near";
    label = "옆바람";
    score = Math.round(75 - 45 * (error - limit) / (limit * 1.5));
  }
  results.push({ kind, label, score });
  phase = "feedback";
  feedbackStart = now;
  ui.action.disabled = true;
  ui.action.textContent = "다음 라운드 준비 중";
  ui.status.textContent = expired ? label + " · 0점" : label + " · " + error.toFixed(1) + "° · " + score + "점";
  showMarks();
  effect(kind);
}

function finish() {
  phase = "done";
  const total = results.reduce((sum, result) => sum + result.score, 0);
  const hits = results.filter(result => result.kind === "hit").length;
  const rank = hits >= 6 ? "정면 바람 장인" : hits >= 3 ? "여름바람 고수" : "옆바람 단골";
  if (total > best) {
    best = total;
    save("best", best);
  }
  ui.best.textContent = best + "점";
  ui.rank.textContent = rank;
  ui.total.textContent = total + "점";
  ui["result-info"].textContent = "정면 " + hits + " / " + levels.length + "회 · 최고 " + best + "점";
  ui.result.hidden = false;
  ui.controls.hidden = true;
  ui.action.textContent = "바로 재도전";
  ui.action.disabled = false;
  refreshAudio();
}

function act() {
  if (phase !== "ready" && phase !== "done" && phase !== "sweep") return;
  enableAudio();
  const now = performance.now();
  if (phase === "sweep") {
    if (now - roundStart >= roundLimit) record(now, true);
    else brake(now);
  } else {
    effect("click");
    start(now);
  }
}

function tick(now) {
  if (phase === "sweep") {
    angle = motion(now).angle;
    if (now - roundStart >= roundLimit) record(now, true);
  } else if (phase === "coast") {
    const elapsed = Math.max(0, now - coastStart);
    const duration = levels[round].coast * 1000;
    const progress = Math.min(1, elapsed / duration);
    angle = Math.max(-travel, Math.min(travel, coastOrigin + coastDistance * (2 * progress - progress * progress)));
    if (progress === 1) record(now);
  } else if (phase === "feedback" && now - feedbackStart >= resultTime) {
    if (round + 1 === levels.length) finish();
    else {
      round++;
      beginRound(now);
    }
  }
  ui.needle.style.left = (4 + (angle + travel) / (2 * travel) * 92) + "%";
  const playing = phase === "sweep" || phase === "coast" || phase === "feedback";
  drawRoom(ctx, angle, reducedMotion.matches || !playing ? 740 : now, round >= 3,
    !reducedMotion.matches && playing, Math.abs(angle) <= levels[round].zone);
  requestAnimationFrame(tick);
}

ui.action.addEventListener("click", act);
document.addEventListener("keydown", event => {
  if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey ||
      (event.target.closest("button") && event.target !== ui.action)) return;
  event.preventDefault();
  if (!event.repeat) act();
});
document.addEventListener("visibilitychange", refreshAudio);
ui.sound.addEventListener("click", () => {
  muted = !muted;
  save("muted", muted);
  if (!muted) {
    enableAudio();
    effect("click");
  }
  showSound();
});
ui.download.addEventListener("click", () => {
  const total = results.reduce((sum, result) => sum + result.score, 0);
  const hits = results.filter(result => result.kind === "hit").length;
  const image = makeCertificate(ui.rank.textContent, total, hits, best);
  image.toBlob(blob => {
    if (!blob) {
      ui["download-status"].textContent = "PNG를 만들 수 없어요. 저장 버튼을 다시 눌러 주세요.";
      ui["download-status"].hidden = false;
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "선풍기-정면-고정-상장.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, "image/png");
});

ui.best.textContent = best + "점";
showSound();
showRound();
requestAnimationFrame(tick);
