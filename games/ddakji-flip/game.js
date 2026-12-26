"use strict";

const byId = (id) => document.getElementById(id);
const arena = byId("arena");
const action = byId("action");
const prompt = byId("prompt");
const sound = byId("sound");
const certificate = byId("certificate");
const target = arena.querySelector(".target");

const opponents = [
  { name: "우유팩 딱지", colors: ["#ec8e28", "#ffe288", "#ffce4e", "#e7a333"], angle: 43, power: 57, width: 31, period: 1950 },
  { name: "신문지 딱지", colors: ["#afa695", "#fff9e6", "#e1d7ba", "#c7bba2"], angle: 35, power: 65, width: 25, period: 1690 },
  { name: "코팅 딱지", colors: ["#2b9783", "#b2f4b2", "#72daa0", "#54ba85"], angle: 61, power: 72, width: 20, period: 1450 },
  { name: "황금 왕딱지", colors: ["#b8791c", "#fff1a3", "#eeba37", "#d59025"], angle: 56, power: 83, width: 15, period: 1240 },
];

const meters = ["angle", "power"].map((id) => ({
  element: byId(id),
  result: byId(id).querySelector("output"),
  position: 0,
}));
const storageKey = "memezip-ddakji-best";
let best = 0;
let muted = false;
try {
  best = Math.max(0, Number.parseInt(localStorage.getItem(storageKey), 10) || 0);
  muted = localStorage.getItem("memezip-ddakji-muted") === "true";
} catch {
  // Play is available when the browser blocks local storage.
}

let streak = 0;
let phase = "ready";
let opponent;
let started = 0;
let frame;
let angleHit = false;
let audioContext;
let noise;

function save(key, value) {
  try { localStorage.setItem(key, String(value)); } catch { /* Storage is optional. */ }
}

function showSound() {
  sound.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  sound.setAttribute("aria-pressed", String(!muted));
}

function prepareAudio() {
  if (muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!audioContext) {
    audioContext = new Audio();
    noise = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * .12), audioContext.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
}

function slapSound(flipped) {
  if (muted || !audioContext) return;
  const now = audioContext.currentTime;
  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const envelope = audioContext.createGain();
  source.buffer = noise;
  filter.type = "bandpass";
  filter.frequency.value = flipped ? 1850 : 920;
  filter.Q.value = .68;
  envelope.gain.setValueAtTime(.001, now);
  envelope.gain.exponentialRampToValueAtTime(.65, now + .004);
  envelope.gain.exponentialRampToValueAtTime(.001, now + .115);
  source.connect(filter).connect(envelope).connect(audioContext.destination);
  source.start(now);
  const thump = audioContext.createOscillator();
  const thumpGain = audioContext.createGain();
  thump.frequency.setValueAtTime(168, now);
  thump.frequency.exponentialRampToValueAtTime(58, now + .09);
  thumpGain.gain.setValueAtTime(.22, now);
  thumpGain.gain.exponentialRampToValueAtTime(.001, now + .09);
  thump.connect(thumpGain).connect(audioContext.destination);
  thump.start(now);
  thump.stop(now + .1);
}

function displayScores() {
  byId("streak").textContent = streak;
  byId("best").textContent = best;
}

function displayAction(label, message, disabled = false) {
  action.firstElementChild.textContent = label;
  action.disabled = disabled;
  prompt.textContent = message;
}

function setNeedle(meter, position) {
  meter.position = position;
  meter.element.style.setProperty("--pos", position + "%");
}

function chooseOpponent() {
  const base = opponents[Math.min(streak, opponents.length - 1)];
  const extra = Math.max(0, streak - 3);
  opponent = {
    ...base,
    width: Math.max(8, base.width - extra * .65),
    period: Math.max(790, base.period - extra * 41),
    angle: extra ? 33 + (extra * 13) % 35 : base.angle,
    power: extra ? 65 + (extra * 7) % 20 : base.power,
  };
  byId("opponent").textContent = extra ? base.name + " +" + extra : base.name;
  opponent.colors.forEach((color, index) => target.style.setProperty("--tile-" + "abcd"[index], color));
  meters.forEach((meter, index) => {
    meter.center = index ? opponent.power : opponent.angle;
    meter.element.style.setProperty("--left", meter.center - opponent.width / 2 + "%");
    meter.element.style.setProperty("--width", opponent.width + "%");
    meter.element.classList.toggle("active", index === 0);
    meter.result.textContent = "";
    setNeedle(meter, 0);
  });
}

function animate(time) {
  const meter = meters[phase === "power" ? 1 : 0];
  const progress = ((time - started) / opponent.period) % 2;
  setNeedle(meter, (1 - Math.abs(1 - Math.max(0, progress))) * 100);
  frame = requestAnimationFrame(animate);
}

function startMeter(index) {
  phase = index ? "power" : "angle";
  meters.forEach((meter, i) => meter.element.classList.toggle("active", i === index));
  started = performance.now();
  displayAction(index ? "내리치기!" : "각도 고정", index
    ? (angleHit ? "각도 성공! 이제 파워를 맞춰요." : "각도가 빗나갔어요. 파워를 확인해 보세요.")
    : "바늘이 노란 구간에 들어오면 각도를 고정해요.");
  frame = requestAnimationFrame(animate);
}

function lockMeter(index) {
  cancelAnimationFrame(frame);
  const meter = meters[index];
  const hit = Math.abs(meter.position - meter.center) <= opponent.width / 2;
  meter.result.textContent = hit ? "성공" : "빗나감";
  meter.element.classList.remove("active");
  return hit;
}

function finish(powerHit) {
  phase = "impact";
  const flipped = angleHit && powerHit;
  const newBest = flipped && streak + 1 > best;
  if (flipped) {
    streak++;
    if (newBest) {
      best = streak;
      save(storageKey, best);
    }
  }
  displayScores();
  byId("impact").textContent = flipped ? "짝!" : "툭!";
  arena.classList.add("hit", flipped ? "win" : "miss");
  slapSound(flipped);
  displayAction("타격 중", flipped ? "뒤집었다!" : "딱지가 버텼어요.", true);
  window.setTimeout(() => {
    phase = flipped ? "next" : "over";
    if (flipped) {
      displayAction("다음 딱지", newBest ? "신기록! " + streak + "연승" : streak + "연승! 다음 상대에 도전해요.");
    } else {
      displayAction("다시 도전", streak + "승으로 종료 · " + (!angleHit && !powerHit ? "각도와 파워 실패" : !angleHit ? "각도 실패" : "파워 실패"));
      certificate.hidden = false;
      makeCertificate();
    }
  }, 670);
}

function play() {
  if (phase === "impact") return;
  prepareAudio();
  if (phase === "angle") {
    angleHit = lockMeter(0);
    startMeter(1);
  } else if (phase === "power") {
    finish(lockMeter(1));
  } else {
    if (phase === "over") streak = 0;
    certificate.hidden = true;
    arena.classList.remove("hit", "win", "miss");
    displayScores();
    chooseOpponent();
    startMeter(0);
  }
}

function makeCertificate() {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f8f0dc";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#ddccaa";
  for (let y = 18; y < 1350; y += 14) {
    for (let x = 14; x < 1080; x += 14) ctx.fillRect(x + (y % 3), y, 2, 2);
  }
  ctx.strokeStyle = "#202b29";
  ctx.lineWidth = 5;
  ctx.strokeRect(53, 53, 974, 1244);
  ctx.lineWidth = 2;
  ctx.strokeRect(69, 69, 942, 1212);

  function label(value, y, size, color = "#202b29", weight = 800) {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + 'px system-ui, "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(value, 540, y, 890);
  }

  function paper(x, y, spin, colors) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    ctx.fillStyle = "#202b29";
    ctx.fillRect(-99, -98, 205, 208);
    colors.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(-95 + i % 2 * 95, -95 + Math.floor(i / 2) * 95, 95, 95);
    });
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = "#282f397d";
    ctx.lineWidth = 4;
    ctx.strokeRect(-56, -56, 112, 112);
    ctx.fillStyle = "#fff4cdad";
    ctx.fillRect(-27, -27, 54, 54);
    ctx.restore();
  }

  label("밈집 오락실", 155, 34, "#2045ab");
  label("동네 딱지왕 상장", 258, 85);
  paper(476, 460, -.23, ["#9bc4ff", "#426bdd", "#2950b7", "#6589f1"]);
  paper(626, 485, .22, ["#ffe288", "#ffce4e", "#e7a333", "#ec8e28"]);
  label("이번 연승", 650, 37, "#526056");
  label(streak + "승", 769, 143, "#2045ab", 900);
  label("최고 기록  " + best + "승", 904, 46);
  ctx.strokeStyle = "#a8946b";
  ctx.beginPath();
  ctx.moveTo(179, 975);
  ctx.lineTo(901, 975);
  ctx.stroke();
  label("딱지치기 파워 & 각도 승부", 1057, 36);
  label(new Intl.DateTimeFormat("ko-KR", { dateStyle: "long" }).format(new Date()), 1129, 30, "#526056", 650);
  label("memezip.me", 1193, 29, "#2045ab");
  certificate.href = canvas.toDataURL("image/png");
}

action.addEventListener("click", play);
sound.addEventListener("click", () => {
  muted = !muted;
  save("memezip-ddakji-muted", muted);
  showSound();
  prepareAudio();
});
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target instanceof Element && event.target !== action && event.target.closest("button, a, input, textarea, select, [contenteditable]")) return;
  event.preventDefault();
  if (!event.repeat) play();
});
showSound();
displayScores();
chooseOpponent();
