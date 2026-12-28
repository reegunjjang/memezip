"use strict";

const $ = id => document.getElementById(id);
const ui = Object.fromEntries(
  "intro board hud stage bag left right verdict controls round location timer limit db volume danger percent progress hint pull launch start result rank summary rounds retry save save-link save-status best mute"
    .split(" ").map(id => [id, $(id)])
);
const timeLimit = 8.3;
const levels = [
  { place: "독서실", scene: "study", kind: "plain", limit: 66, base: 19, color: "#ef9257", hint: "살살 당기고, 위험선에 가까워지면 놓으세요." },
  { place: "독서실", scene: "study", kind: "glue", limit: 66, base: 20, color: "#c0a3f4", hint: "튼튼한 접착면 · 조금 더 힘을 줘야 벌어져요." },
  { place: "영화관", scene: "cinema", kind: "nitrogen", limit: 71, base: 23, color: "#f3ca70", hint: "질소 팽창 · 공기 빼기 신호가 오면 손을 떼세요." },
  { place: "영화관", scene: "cinema", kind: "plain", limit: 63, base: 21, color: "#f58eae", hint: "조용한 장면 · 위험선이 낮아요. 짧게 나눠 당기세요." },
  { place: "새벽 거실", scene: "home", kind: "glue", limit: 61, base: 18, color: "#8ecbd6", hint: "튼튼한 접착면 · 힘을 주다가 위험선 앞에서 놓으세요." },
  { place: "새벽 거실", scene: "home", kind: "nitrogen", limit: 59, base: 16, color: "#d8ee76", hint: "질소 팽창 · 중간에 놓고 공기를 빼세요." }
];
const bestKey = "snack-bag-open.best";
const muteKey = "snack-bag-open.muted";
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
let best = readBest();
let muted = stored(muteKey) === "1";
let phase = "intro";
let index = 0;
let state;
let history = [];
let elapsed = 0;
let lastFrame = 0;
let frame;
let advance;
let certificateUrl;
const pointers = new Map();
const keys = new Set();

function stored(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function store(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Storage can be disabled. */ }
}

function readBest() {
  try {
    const record = JSON.parse(stored(bestKey));
    if (record && Number.isInteger(record.passed) && record.passed >= 0 && record.passed <= 6 &&
        Number.isFinite(record.peak) && record.peak >= 0 && record.peak <= 100 &&
        Number.isFinite(record.time) && record.time > 0) return record;
  } catch { /* Ignore invalid stored data. */ }
  return null;
}

function renderBest() {
  ui.best.textContent = best ? `${best.passed}/6 성공 · 최고 소음 ${best.peak} dB` : "아직 없음";
}

let audio;
let master;
let noiseBuffer;

function unlockAudio() {
  if (muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!audio) {
      audio = new Audio();
      master = audio.createGain();
      master.gain.value = 0.65;
      master.connect(audio.destination);
      noiseBuffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.45), audio.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch { /* The game remains playable without audio. */ }
}

function noise(duration, frequency, gain, type, delay = 0) {
  const now = audio.currentTime + delay;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const envelope = audio.createGain();
  source.buffer = noiseBuffer;
  filter.type = type;
  filter.frequency.value = frequency;
  envelope.gain.setValueAtTime(0.001, now);
  envelope.gain.exponentialRampToValueAtTime(gain, now + 0.013);
  envelope.gain.exponentialRampToValueAtTime(0.001, now + duration);
  source.connect(filter).connect(envelope).connect(master);
  source.start(now);
  source.stop(now + duration + 0.015);
}

function sound(kind) {
  if (muted || audio?.state !== "running") return;
  if (kind === "rustle") noise(0.085, 2300, 0.10, "bandpass");
  if (kind === "hush") noise(0.26, 1750, 0.19, "highpass");
  if (kind === "pop") {
    noise(0.26, 400, 0.47, "lowpass");
    noise(0.11, 1550, 0.25, "highpass", 0.015);
  }
  if (kind === "chime") {
    [540, 715, 890].forEach((frequency, step) => {
      const now = audio.currentTime + step * 0.075;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.type = "sine";
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      tone.connect(gain).connect(master);
      tone.start(now);
      tone.stop(now + 0.20);
    });
  }
}

function updateMute() {
  ui.mute.setAttribute("aria-pressed", String(muted));
  ui.mute.textContent = muted ? "효과음 꺼짐" : "효과음 켜짐";
  if (master) master.gain.setValueAtTime(muted ? 0 : 0.65, audio.currentTime);
}

ui.mute.addEventListener("click", () => {
  muted = !muted;
  store(muteKey, muted ? "1" : "0");
  unlockAudio();
  updateMute();
});

function shape(ctx, color, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  points.slice(1).forEach(point => ctx.lineTo(...point));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function bagArt(ctx, x, y, scale, color, opening = 0, force = 0, pressure = 0, burst = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.09 + force * 0.12);
  const split = opening * 46 + force * 14;
  const swell = pressure * 19;
  ctx.fillStyle = "#140d24";
  ctx.beginPath();
  ctx.ellipse(8, 146, 124, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  const foil = ctx.createLinearGradient(-115, -100, 118, 80);
  foil.addColorStop(0, "#ffefb8");
  foil.addColorStop(0.21, color);
  foil.addColorStop(0.78, color);
  foil.addColorStop(1, "#65536c");
  const left = -95 - split;
  const right = 95 + split;
  shape(ctx, foil, [[left,-105],[-110-swell,-43],[-116-swell,70],[-92,121],
    [92,121],[117+swell,73],[110+swell,-43],[right,-105],[0,-105+split*0.8]]);
  shape(ctx, "#21192b", [[left,-105],[-54,-103-split*.35],[24,-104-split*.49],[right,-105],
    [62,-96+split*.53],[0,-105+split*.8],[-66,-92+split*.45]]);
  shape(ctx, "#fff1ba66", [[left+5,-96],[-103-swell,-41],[-112-swell,68],[-86,105],
    [-91-swell,-38],[-70,-81]]);
  shape(ctx, "#35243d34", [[right-4,-94],[100+swell,-40],[111+swell,70],[87,104],
    [96+swell,38],[70,-82]]);
  shape(ctx, "#37233d", [[-100,105],[101,105],[91,123],[-92,123]]);
  shape(ctx, "#37233d", [[left,-109],[0,-108+split*.8],[right,-109],[right-3,-97],
    [0,-97+split*.8],[left+4,-97]]);
  ctx.strokeStyle = "#fff4c460";
  ctx.lineWidth = 1.5;
  for (let rib = -82; rib <= 82; rib += 8) {
    ctx.beginPath();
    ctx.moveTo(rib,110);
    ctx.lineTo(rib,119);
    ctx.stroke();
  }
  const label = ctx.createLinearGradient(0,-54,0,73);
  label.addColorStop(0,"#3e2a53");
  label.addColorStop(1,"#271b38");
  ctx.fillStyle = label;
  ctx.beginPath();
  ctx.roundRect(-78,-55,156,116,13);
  ctx.fill();
  ctx.fillStyle = "#fff3cc";
  ctx.textAlign = "center";
  ctx.font = "900 37px system-ui, sans-serif";
  ctx.fillText("바삭",0,-9);
  ctx.fillStyle = color;
  ctx.font = "850 18px system-ui, sans-serif";
  ctx.fillText("감자칩",0,23);
  for (const [px, py, rotation] of [[-31,72,-.4],[17,71,.25],[53,58,-.4]]) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rotation);
    ctx.fillStyle = "#aa643f";
    ctx.beginPath();
    ctx.ellipse(0,4,27,13,0,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle = "#ffe3a0";
    ctx.beginPath();
    ctx.ellipse(0,0,27,13,0,0,Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = "#d69553";
    for (let line = -4; line <= 4; line += 4) {
      ctx.beginPath();
      ctx.ellipse(0,line,19,4,0,0,Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (burst || opening === 1) {
    const spark = burst ? "#ff858e" : "#e2fa79";
    shape(ctx,spark,[[-133,-126],[-111,-129],[-124,-150]]);
    shape(ctx,spark,[[104,-132],[129,-151],[124,-128]]);
    shape(ctx,spark,[[1,-133],[-5,-151],[9,-154]]);
  }
  ctx.restore();
}

const bag = ui.bag.getContext("2d");

function drawBag() {
  bag.clearRect(0, 0, ui.bag.width, ui.bag.height);
  const level = levels[index];
  const pressure = level.kind === "nitrogen" && !state?.vented ? 1 : 0;
  bagArt(bag, 330, 195, 1.26, level.color, state?.progress ?? 0,
    state?.force ?? 0, pressure, state?.burst);
}

function clearInput() {
  pointers.clear();
  keys.clear();
}

function startRun() {
  unlockAudio();
  clearTimeout(advance);
  cancelAnimationFrame(frame);
  if (certificateUrl) URL.revokeObjectURL(certificateUrl);
  certificateUrl = null;
  ui["save-link"].hidden = true;
  ui["save-status"].textContent = "";
  ui.save.disabled = false;
  index = 0;
  history = [];
  elapsed = 0;
  ui.intro.hidden = ui.launch.hidden = ui.result.hidden = true;
  ui.hud.hidden = ui.controls.hidden = ui.left.hidden = ui.right.hidden = false;
  document.body.classList.remove("finished");
  document.body.classList.add("playing");
  beginRound();
  ui.pull.focus({preventScroll:true});
}

function beginRound() {
  clearInput();
  phase = "play";
  state = {
    remaining: timeLimit, force: 0, progress: 0, db: levels[index].base, peak: 0,
    vented: false, ventTime: 0, pressure: 0, nextRustle: 0, warned: false, burst: false
  };
  const level = levels[index];
  ui.board.dataset.scene = level.scene;
  ui.round.textContent = `라운드 ${index + 1} / ${levels.length}`;
  ui.location.textContent = level.place;
  ui.limit.textContent = `위험선 ${level.limit} dB`;
  ui.danger.style.left = `${level.limit}%`;
  ui.danger.parentElement.style.setProperty("--limit", `${level.limit}%`);
  ui.verdict.hidden = true;
  ui.pull.disabled = false;
  lastFrame = performance.now();
  drawFrame();
  frame = requestAnimationFrame(tick);
}

function drawFrame() {
  const level = levels[index];
  const db = Math.round(state.db);
  const percent = Math.floor(state.progress * 100);
  const danger = state.db >= level.limit - 9;
  const needsVent = level.kind === "nitrogen" && state.progress >= 0.43 && !state.vented;
  ui.board.dataset.alert = String(danger);
  ui.timer.textContent = `${state.remaining.toFixed(1)}초`;
  ui.db.firstChild.nodeValue = `${db} `;
  ui.percent.textContent = `${percent}%`;
  ui.volume.style.width = `${db}%`;
  ui.progress.style.width = `${percent}%`;
  ui.volume.parentElement.setAttribute("aria-valuenow", db);
  ui.progress.parentElement.setAttribute("aria-valuenow", percent);
  const hint = needsVent ? "손을 떼고 질소를 빼세요!" :
    danger ? "쉿! 지금 손을 떼세요." : state.vented ? "공기 뺐어요. 다시 살살 당기세요." : level.hint;
  if (ui.hint.textContent !== hint) ui.hint.textContent = hint;
  drawBag();
}

function tick(now) {
  if (phase !== "play") return;
  const dt = document.hidden ? 0 : clamp((now - lastFrame) / 1000, 0, 0.05);
  lastFrame = now;
  const level = levels[index];
  state.remaining = Math.max(0, state.remaining - dt);
  elapsed += dt;
  const grips = [...pointers.values()];
  const dragging = grips.filter(grip => grip.drag);
  const holding = keys.size > 0 || grips.some(grip => !grip.drag);
  if (holding) {
    state.force = Math.min(1.25, state.force + dt * 0.69);
  } else if (dragging.length) {
    const target = Math.min(1.25, dragging.reduce((force, grip) => force + grip.distance / 95, 0));
    state.force += (target - state.force) * Math.min(1, dt * 17);
  } else {
    state.force = Math.max(0, state.force - dt * 3.2);
  }

  const moving = holding || dragging.length > 0;
  const needsVent = level.kind === "nitrogen" && state.progress >= 0.43 && !state.vented;
  if (needsVent && !moving && state.force < 0.12) {
    state.ventTime += dt;
    if (state.ventTime >= 0.32) {
      state.vented = true;
      sound("hush");
    }
  } else if (needsVent) {
    state.ventTime = 0;
  }

  state.pressure = needsVent && !state.vented && moving
    ? Math.min(13, state.pressure + dt * 28) : 0;
  const rustle = state.force * (2 + 2 * Math.sin(now / 43));
  state.db = clamp(level.base + state.force * 65 + rustle + state.pressure, 0, 100);
  state.peak = Math.max(state.peak, Math.round(state.db));
  if (state.db >= level.limit) {
    state.db = clamp(state.db + 15, 0, 100);
    state.peak = Math.round(state.db);
    state.burst = true;
    return endRound(false, "뻥! 너무 세게 당겼어요.", "pop");
  }

  if (state.db >= level.limit - 9 && !state.warned) {
    state.warned = true;
    sound("hush");
  }
  if (state.db < level.limit - 13) state.warned = false;
  if (moving && state.force > 0.1 && now > state.nextRustle) {
    sound("rustle");
    state.nextRustle = now + 150 - state.force * 70;
  }

  const threshold = level.kind === "glue" ? 0.29 : 0.15;
  const speed = level.kind === "glue" ? 2.75 : 1.45;
  const stop = level.kind === "nitrogen" && !state.vented ? 0.43 : 1;
  if (moving) state.progress = Math.min(stop, state.progress + Math.max(0,state.force - threshold) * dt * speed);
  if (state.progress >= 1) return endRound(true, "바삭. 조용히 열었어요!", "chime");
  if (state.remaining <= 0) return endRound(false, "시간 끝! 봉지가 덜 열렸어요.");
  drawFrame();
  frame = requestAnimationFrame(tick);
}

function endRound(passed, message, effect) {
  phase = "between";
  clearInput();
  history.push({ passed, peak: state.peak });
  drawFrame();
  if (effect) sound(effect);
  ui.pull.disabled = true;
  ui.verdict.hidden = false;
  ui.verdict.textContent = message;
  advance = setTimeout(() => {
    if (index + 1 === levels.length) finishRun();
    else {
      index++;
      beginRound();
    }
  }, 780);
}

function finishRun() {
  phase = "result";
  ui.controls.hidden = ui.hud.hidden = ui.left.hidden = ui.right.hidden = ui.verdict.hidden = true;
  ui.result.hidden = false;
  document.body.classList.remove("playing");
  document.body.classList.add("finished");
  const passed = history.filter(round => round.passed).length;
  const peak = Math.max(...history.map(round => round.peak));
  const time = Math.round(elapsed * 10) / 10;
  const record = { passed, peak, time };
  if (!best || passed > best.passed || (passed === best.passed &&
      (peak < best.peak || (peak === best.peak && time < best.time)))) {
    best = record;
    store(bestKey, JSON.stringify(best));
  }
  renderBest();
  ui.rank.textContent = passed === 6 ? "완벽한 무소음 간식러" : passed >= 4 ? "조용한 간식러" : "바스락 수습생";
  ui.summary.textContent = `${passed}/6 성공 · 최고 소음 ${peak} dB · ${time.toFixed(1)}초`;
  ui.rounds.replaceChildren(...history.map((round, i) => {
    const item = document.createElement("li");
    item.dataset.pass = String(round.passed);
    item.textContent = `${i + 1}R ${round.passed ? "성공" : "실패"} · ${round.peak} dB`;
    return item;
  }));
  ui.rank.focus();
}

for (const [button, direction] of [[ui.pull, 0], [ui.left, -1], [ui.right, 1]]) {
  button.addEventListener("pointerdown", event => {
    if (phase !== "play" || event.button !== 0) return;
    event.preventDefault();
    unlockAudio();
    try { button.setPointerCapture(event.pointerId); } catch { /* Ignore non-active pointer capture. */ }
    pointers.set(event.pointerId, { x: event.clientX, direction, distance: 0, drag: false });
  });
  button.addEventListener("pointermove", event => {
    const grip = pointers.get(event.pointerId);
    if (!grip || !direction) return;
    const distance = (event.clientX - grip.x) * direction;
    if (distance > 5) grip.drag = true;
    grip.distance = Math.max(0, distance);
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(name, event => pointers.delete(event.pointerId));
  }
  button.addEventListener("contextmenu", event => event.preventDefault());
}
const pullKeys = ["Space", "ArrowLeft", "ArrowRight"];
window.addEventListener("keydown", event => {
  if (phase !== "play" || !pullKeys.includes(event.code) || event.target === ui.mute) return;
  event.preventDefault();
  if (!event.repeat) {
    unlockAudio();
    keys.add(event.code);
  }
});
window.addEventListener("keyup", event => {
  if (keys.delete(event.code)) event.preventDefault();
});
window.addEventListener("blur", clearInput);
document.addEventListener("visibilitychange", () => {
  clearInput();
  lastFrame = performance.now();
});
ui.start.addEventListener("click", startRun);
ui.retry.addEventListener("click", startRun);

ui.save.addEventListener("click", () => {
  if (certificateUrl) {
    downloadCertificate();
    return;
  }
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const ctx = card.getContext("2d");
  const background = ctx.createLinearGradient(0,0,1080,1350);
  background.addColorStop(0,"#332749");
  background.addColorStop(1,"#161223");
  ctx.fillStyle = background;
  ctx.fillRect(0,0,1080,1350);
  ctx.strokeStyle = "#e2fa79";
  ctx.lineWidth = 4;
  ctx.strokeRect(43,43,994,1264);
  ctx.strokeStyle = "#8e79a7";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(58,58,964,1234);
  ctx.textAlign = "center";
  const line = (str, y, size, color = "#fff2dc", weight = 850) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px system-ui, sans-serif`;
    ctx.fillText(str,540,y,920);
  };
  line("심야 간식부",151,36,"#e2fa79");
  line("조용한 개봉 인증서",259,82);
  line("과자 봉지 뻥 안 터지게 조용히 뜯기",327,34,"#c9b9dc",650);
  bagArt(ctx,540,626,1.72,levels[5].color,history.at(-1).passed ? 1 : 0);
  line(ui.rank.textContent,967,70,"#e2fa79");
  line(ui.summary.textContent,1047,40);
  const outcomes = history.map((round, i) => `${i + 1}R ${round.passed ? "성공" : "실패"}`);
  line(outcomes.join("   ·   "),1132,28,"#c9b9dc");
  ui.save.disabled = true;
  card.toBlob(blob => {
    if (phase !== "result" || ui.save.disabled === false) return;
    ui.save.disabled = false;
    if (!blob) {
      ui["save-status"].textContent = "이미지를 만들지 못했어요. 다시 눌러 주세요.";
      return;
    }
    certificateUrl = URL.createObjectURL(blob);
    ui["save-link"].href = certificateUrl;
    ui["save-link"].target = "_blank";
    ui["save-link"].rel = "noopener";
    ui["save-link"].hidden = false;
    downloadCertificate();
  }, "image/png");
});

function downloadCertificate() {
  const link = document.createElement("a");
  link.href = certificateUrl;
  link.download = "조용한-개봉-인증서.png";
  link.click();
}

renderBest();
updateMute();
drawBag();
