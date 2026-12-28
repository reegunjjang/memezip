"use strict";

const rounds = [
  { name: "기본 비닐 빨대", material: "비닐은 살짝만 튕겨도 뚫려요.", colors: ["#38856b", "#ffd0bd"], width: 17, pop: [29, 76], peel: [31, 74], speed: 28 },
  { name: "종이 포장 빨대", material: "종이 이음새가 빡빡해 조금 더 힘이 필요해요.", colors: ["#c86951", "#eee2bb"], width: 19, pop: [45, 82], peel: [41, 78], speed: 33 },
  { name: "종이 빨대", material: "빨대도 종이라 젖은 것처럼 쉽게 꺾여요.", colors: ["#9c554a", "#f7cfc4"], width: 15, pop: [25, 58], peel: [24, 55], speed: 34 },
  { name: "버블티 굵은 빨대", material: "굵은 빨대는 포장 입구를 넓게 열어야 해요.", colors: ["#8067a0", "#ded1f3"], width: 34, pop: [54, 91], peel: [55, 89], speed: 39 },
  { name: "자바라 빨대", material: "주름이 걸리니 천천히 빼야 해요.", colors: ["#3888a5", "#cbeced"], width: 20, pop: [34, 72], peel: [30, 56], speed: 42, ribbed: true },
  { name: "얇은 커피 빨대", material: "힘을 조금만 줘도 휘는 가느다란 빨대예요.", colors: ["#825948", "#eec9a8"], width: 11, pop: [20, 50], peel: [25, 48], speed: 45 },
  { name: "이중 비닐 빨대", material: "첫 겹은 세게, 속껍질은 가볍게 빼세요.", colors: ["#78863f", "#e0e99d"], width: 23, pop: [58, 85], peel: [46, 68], speed: 49 }
];

const $ = (id) => document.getElementById(id);
const meter = $("meter");
const board = $("board");
const action = $("action");
const bestKey = "memezip.straw-unwrap.best";
const muteKey = "memezip.straw-unwrap.muted";
let best = Number(read(bestKey)) || 0;
let muted = read(muteKey) === "1";
let audioContext;
let noiseBuffer;
let index = 0;
let score = 0;
let results = [];
let phase = "idle";
let phaseStart = 0;
let transition;
let gesture = null;
let puncturePoints = 0;

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function save(key, value) {
  try { localStorage.setItem(key, String(value)); return true; } catch { return false; }
}

function updateBest() {
  document.querySelectorAll("[data-best]").forEach((label) => {
    label.textContent = best ? "최고 기록 " + best + "점" : "최고 기록 없음";
  });
}

function updateMute() {
  $("mute").setAttribute("aria-pressed", muted);
  $("mute").textContent = muted ? "🔇 소리 꺼짐" : "🔊 소리 켜짐";
}

function soundContext() {
  if (muted) return null;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  audioContext ||= new Audio();
  if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  return audioContext;
}

function sound(kind) {
  const ctx = soundContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  function tone(frequency, delay, duration, volume, slide = frequency) {
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    const at = now + delay;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, at);
    oscillator.frequency.exponentialRampToValueAtTime(slide, at + duration);
    envelope.gain.setValueAtTime(volume, at);
    envelope.gain.exponentialRampToValueAtTime(0.001, at + duration);
    oscillator.connect(envelope).connect(ctx.destination);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.01);
  }
  function noise(delay, duration, frequency, volume) {
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const envelope = ctx.createGain();
    const at = now + delay;
    source.buffer = noiseBuffer;
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    envelope.gain.setValueAtTime(volume, at);
    envelope.gain.exponentialRampToValueAtTime(0.001, at + duration);
    source.connect(filter).connect(envelope).connect(ctx.destination);
    source.start(at, Math.random() * 0.4, duration);
  }
  if (kind === "rustle") {
    noise(0, 0.09, 3100, 0.14);
    noise(0.07, 0.11, 4200, 0.12);
  } else if (kind === "pop") {
    noise(0, 0.055, 5300, 0.23);
    tone(440, 0, 0.085, 0.19, 140);
  } else if (kind === "peel") {
    noise(0, 0.17, 3400, 0.29);
    tone(320, 0.025, 0.15, 0.12, 690);
    tone(784, 0.16, 0.14, 0.09);
    tone(1175, 0.24, 0.22, 0.08);
  } else if (kind === "bend") {
    noise(0, 0.12, 1700, 0.32);
    tone(215, 0.025, 0.15, 0.16, 76);
  } else if (kind === "finish") {
    tone(523, 0, 0.17, 0.09);
    tone(659, 0.09, 0.18, 0.09);
    tone(784, 0.18, 0.25, 0.09);
  }
}

function show(id) {
  for (const screen of ["intro", "game", "results"]) $(screen).hidden = screen !== id;
}

function drawTrail() {
  $("roundTrail").replaceChildren(...rounds.map((round, i) => {
    const item = document.createElement("li");
    const outcome = results[i];
    item.textContent = outcome ? (outcome.clean ? "✓" : "×") : String(i + 1);
    item.className = outcome ? (outcome.clean ? "passed" : "missed") : i === index ? "active" : "";
    item.setAttribute("aria-label", round.name + (outcome ? " " + outcome.label : ""));
    if (!outcome && i === index) item.setAttribute("aria-current", "step");
    return item;
  }));
}

function start() {
  clearTimeout(transition);
  index = 0;
  score = 0;
  results = [];
  $("downloadStatus").textContent = "";
  show("game");
  roundStart();
  action.focus({ preventScroll: true });
}

function roundStart() {
  const round = rounds[index];
  puncturePoints = 0;
  $("roundNumber").textContent = "라운드 " + (index + 1) + " / " + rounds.length;
  $("roundName").textContent = round.name;
  $("score").textContent = score + "점";
  $("status").textContent = "";
  $("motionMark").textContent = "";
  board.style.setProperty("--tube", round.colors[0]);
  board.style.setProperty("--wrap", round.colors[1]);
  board.style.setProperty("--width", round.width + "px");
  board.classList.toggle("ribbed", Boolean(round.ribbed));
  drawTrail();
  setPhase("pop");
  sound("rustle");
}

function setPhase(next) {
  phase = next;
  phaseStart = performance.now();
  gesture = null;
  action.removeAttribute("aria-disabled");
  const pop = next === "pop";
  const round = rounds[index];
  const [low, high] = round[next];
  board.dataset.view = pop ? "sealed" : "peel";
  $("phaseStamp").textContent = pop ? "01 / 톡" : "02 / 쏙";
  $("phaseTitle").textContent = pop ? "입구를 톡 뚫기" : "한 번에 쏙 빼기";
  $("phaseHint").textContent = pop
    ? "초록 칸에서 버튼을 누르거나 오른쪽으로 짧게 튕기세요. " + round.material
    : "초록 칸에서 버튼을 누르거나 오른쪽으로 길게 당기세요. 너무 급하면 빨대가 꺾여요.";
  action.textContent = pop ? "톡 튕기기 · Space" : "쏙 벗기기 · Space";
  meter.style.setProperty("--low", low + "%");
  meter.style.setProperty("--high", (100 - high) + "%");
  renderMeter(0);
}

function marker(time) {
  const travel = ((Math.max(0, time - phaseStart)) / 1000 * rounds[index].speed) % 200;
  return 100 - Math.abs(100 - travel);
}

function renderMeter(value) {
  meter.style.setProperty("--value", value + "%");
}

function dragValue(delta, elapsed) {
  const distance = Math.max(0, delta);
  const speed = distance / Math.max(70, elapsed);
  if (phase === "pop") return Math.min(100, distance * 0.75 + speed * 22);
  return Math.min(100, distance * 0.31 + speed * 36);
}

function frame(time) {
  if (phase === "pop" || phase === "peel") {
    renderMeter(gesture?.dragged ? dragValue(gesture.distance, time - gesture.at) : marker(time));
  }
  requestAnimationFrame(frame);
}

function precision(value, low, high, max) {
  const middle = (high + low) / 2;
  return Math.round(max * (1 - 0.4 * Math.abs(value - middle) / ((high - low) / 2)));
}

function commit(value) {
  if (phase !== "pop" && phase !== "peel") return;
  const pop = phase === "pop";
  const [low, high] = rounds[index][phase];
  renderMeter(value);
  if (value < low) {
    closeRound(pop ? "입구가 안 뚫림" : "껍질이 걸림", false, false);
  } else if (value > high) {
    closeRound("빨대가 꺾임", false, true);
  } else if (pop) {
    puncturePoints = precision(value, low, high, 30);
    sound("pop");
    setPhase("peel");
    $("motionMark").textContent = "톡!";
    $("status").textContent = "입구가 뚫렸어요. 이제 한 번에 쏙!";
  } else {
    closeRound("깔끔하게 성공", true, false, precision(value, low, high, 70));
  }
}

function closeRound(label, clean, bent, peelPoints = 0) {
  const points = puncturePoints + peelPoints;
  score += points;
  results.push({ label, clean, points });
  phase = "between";
  drawTrail();
  $("score").textContent = score + "점";
  $("status").textContent = label + " · +" + points + "점";
  $("motionMark").textContent = clean ? "쏙!" : bent ? "꺾!" : "앗!";
  if (clean || bent) board.dataset.view = clean ? "clean" : "bend";
  sound(clean ? "peel" : bent ? "bend" : "rustle");
  action.setAttribute("aria-disabled", "true");
  action.textContent = index === rounds.length - 1 ? "결과 집계 중…" : "다음 빨대 준비 중…";
  transition = setTimeout(() => {
    index++;
    if (index === rounds.length) finish();
    else roundStart();
  }, 1150);
}

function rank(count) {
  if (count === 7) return "빨대 껍질 명인";
  if (count >= 5) return "카페 손끝 장인";
  if (count >= 3) return "톡쏙 감각 수습생";
  return "빨대 껍질 입문자";
}

function finish() {
  phase = "finished";
  const count = results.filter((result) => result.clean).length;
  const improved = score > best;
  let persisted = true;
  if (improved) {
    best = score;
    persisted = save(bestKey, best);
  }
  updateBest();
  $("resultTitle").textContent = rank(count);
  $("resultScore").textContent = score + " / 700점";
  $("resultSummary").textContent = "껍질 " + count + " / 7개 한 방에 성공" + (improved ? (persisted ? " · 신기록!" : " · 이번 창의 신기록!") : "");
  $("resultList").replaceChildren(...results.map((result, i) => {
    const row = document.createElement("div");
    const detail = document.createElement("b");
    row.className = "result-row";
    detail.textContent = result.label + " · " + result.points;
    row.append(rounds[i].name, detail);
    return row;
  }));
  show("results");
  $("resultTitle").focus({ preventScroll: true });
  sound("finish");
}

function certificate() {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const clean = results.filter((result) => result.clean).length;
  const ink = "#164a37";
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function centered(text, y, size, weight = 800, color = ink) {
    ctx.textAlign = "center";
    ctx.font = weight + " " + size + 'px system-ui, "Noto Sans CJK KR", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(text, 540, y, 900);
  }
  rect(0, 0, 1080, 1350, "#eae7d9");
  rect(36, 36, 1008, 1278, ink);
  rect(42, 42, 996, 1266, "#f9f7eb");
  rect(72, 72, 936, 274, "#b5e6b5");
  for (let x = 72; x < 1008; x += 34) rect(x, 72, 1, 274, "#9dcda2");
  for (let y = 72; y < 346; y += 34) rect(72, y, 936, 1, "#9dcda2");
  centered("카페 손끝 실험실", 152, 35);
  centered("빨대 껍질 실기 인증서", 249, 70, 900);
  centered(rank(clean), 451, 65, 900);
  centered(score + " / 700점", 552, 93, 900);
  centered("한 방에 벗기기 " + clean + " / 7", 619, 39);
  rect(118, 656, 844, 2, ink);
  results.forEach((result, i) => {
    const y = 718 + i * 58;
    rect(123, y - 32, 42, 41, result.clean ? "#b5e6b5" : "#ffb8aa");
    ctx.fillStyle = ink;
    ctx.font = '700 28px system-ui, "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(i + 1, 144, y);
    ctx.textAlign = "left";
    ctx.fillText(rounds[i].name, 183, y);
    ctx.textAlign = "right";
    ctx.fillText(result.label + " · " + result.points + "점", 950, y);
    rect(118, y + 16, 844, 1, "#bfc6af");
  });
  centered("탁!   쏙!", 1210, 51, 900, "#8d342b");
  canvas.toBlob((blob) => {
    if (!blob) {
      $("downloadStatus").textContent = "PNG를 만들지 못했어요. 저장 버튼을 다시 눌러 주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "빨대-껍질-실기-인증서.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    $("downloadStatus").textContent = "PNG 저장을 요청했어요.";
  }, "image/png");
}

$("mute").addEventListener("click", () => {
  muted = !muted;
  save(muteKey, muted ? 1 : 0);
  updateMute();
  if (!muted) sound("pop");
});
$("start").addEventListener("click", start);
$("replay").addEventListener("click", start);
$("download").addEventListener("click", certificate);

action.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0 || (phase !== "pop" && phase !== "peel")) return;
  gesture = { id: event.pointerId, x: event.clientX, distance: 0, at: performance.now(), dragged: false };
  action.setPointerCapture(event.pointerId);
});

action.addEventListener("pointermove", (event) => {
  if (!gesture || event.pointerId !== gesture.id) return;
  gesture.distance = event.clientX - gesture.x;
  if (Math.abs(gesture.distance) > 12) gesture.dragged = true;
});

action.addEventListener("pointerup", (event) => {
  if (!gesture || event.pointerId !== gesture.id) return;
  const time = performance.now();
  const delta = event.clientX - gesture.x;
  const value = gesture.dragged || Math.abs(delta) > 12 ? dragValue(delta, time - gesture.at) : marker(time);
  gesture = null;
  commit(value);
});

function cancelGesture(event) {
  if (gesture?.id === event.pointerId) gesture = null;
}

action.addEventListener("pointercancel", cancelGesture);
action.addEventListener("lostpointercapture", cancelGesture);
action.addEventListener("click", (event) => {
  if (event.detail === 0 && (phase === "pop" || phase === "peel")) commit(marker(performance.now()));
});
action.addEventListener("keydown", (event) => {
  if (event.repeat && (event.key === " " || event.key === "Enter")) event.preventDefault();
});
updateBest();
updateMute();
requestAnimationFrame(frame);
