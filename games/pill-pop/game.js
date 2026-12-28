"use strict";

const rounds = [
  { name: "둥근 정제", shape: "round", edge: 2, low: 45, high: 74, time: 1520 },
  { name: "말랑 연질캡슐", shape: "soft", edge: 3, low: 52, high: 77, time: 1510 },
  { name: "반쪽 정제", shape: "half", edge: 1, low: 37, high: 59, time: 1330 },
  { name: "분할선 정제", shape: "split", edge: 0, low: 53, high: 73, time: 1420 },
  { name: "작은 연질캡슐", shape: "soft", edge: 2, low: 46, high: 64, time: 1280 },
  { name: "잘 부서지는 반쪽 정제", shape: "half", edge: 3, low: 34, high: 50, time: 1230 },
  { name: "은박이 두꺼운 정제", shape: "split", edge: 1, low: 65, high: 81, time: 1430 },
];
const messages = {
  clean: "톡! 손바닥에 쏙",
  caught: "아슬아슬하게 받았어요",
  weak: "힘이 약해 은박이 안 열렸어요",
  crush: "바삭! 너무 세게 눌렀어요",
  drop: "휙! 각도가 빗나갔어요",
};
const names = ["위쪽", "오른쪽", "아래쪽", "왼쪽"];
const arrowKeys = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
const storage = {
  get(key) { try { return localStorage.getItem("pill-pop:" + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem("pill-pop:" + key, value); } catch {} },
};
const get = (id) => document.getElementById(id);
const scene = get("scene").getContext("2d");
const buttons = [...get("edges").querySelectorAll("button")];
const dots = rounds.map(() => get("trail").appendChild(document.createElement("li")));
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
let best = Math.max(0, Math.min(700, Number(storage.get("best")) || 0));
let muted = storage.get("muted") === "1";
let audio;
let effectBus;
let phase = "intro";
let index = 0;
let results = [];
let holding = null;
let outcome = null;
let frame = 0;
let currentPressure = 0;
let roundTimer;
let award;

function roundRect(ctx, x, y, w, h, radius, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function pill(ctx, x, y, shape, angle = 0, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  const soft = shape === "soft";
  const width = soft ? 89 : 63;
  const gradient = ctx.createLinearGradient(0, -27, 0, 29);
  gradient.addColorStop(0, soft ? "#ffcf86" : "#fff6e9");
  gradient.addColorStop(.52, soft ? "#ef9d48" : "#f6b7ad");
  gradient.addColorStop(1, soft ? "#bb5b2a" : "#bf675b");
  ctx.lineWidth = 2;
  ctx.shadowColor = "#233f3b49";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 5;
  if (shape === "half") {
    const half = new Path2D("M -30 -14 L 30 -14 A 31 31 0 0 1 -30 -14 Z");
    ctx.fillStyle = gradient;
    ctx.fill(half);
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = "#a65c50";
    ctx.stroke(half);
  } else {
    roundRect(ctx, -width / 2, -27, width, 54, 27, gradient, soft ? "#a35630" : "#a65c50");
    ctx.shadowColor = "transparent";
    if (shape === "split") {
      ctx.strokeStyle = "#b66253";
      ctx.beginPath();
      ctx.moveTo(1, -21);
      ctx.lineTo(1, 21);
      ctx.stroke();
    }
    ellipse(ctx, -width * .19, -13, 9, 3, "#fff9e7a8");
  }
  ctx.restore();
}

const hand = new Path2D("M 219 389 C 195 375 180 361 173 344 L 152 302 Q 146 289 156 285 Q 165 280 174 292 L 202 328 L 183 272 Q 177 255 190 251 Q 201 247 207 262 L 226 311 L 219 254 Q 217 237 230 236 Q 241 235 244 251 L 257 307 L 260 259 Q 262 243 275 245 Q 286 245 285 262 L 286 320 Q 308 300 328 301 C 344 301 351 316 339 324 C 326 331 316 343 306 359 Q 291 383 274 389 L 274 418 L 219 418 Z");

function drawHand(ctx) {
  ctx.save();
  ctx.translate(56, 55);
  const skin = ctx.createLinearGradient(169, 260, 320, 398);
  skin.addColorStop(0, "#ffccab");
  skin.addColorStop(.58, "#f3a386");
  skin.addColorStop(1, "#db8067");
  ctx.lineWidth = 2.5;
  ctx.shadowColor = "#26463e30";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = skin;
  ctx.fill(hand);
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "#934d42";
  ctx.stroke(hand);
  ctx.strokeStyle = "#a854487c";
  ctx.lineWidth = 2;
  ctx.stroke(new Path2D("M 205 341 Q 231 322 264 340 M 231 357 Q 250 348 274 359 M 270 337 Q 287 320 303 320"));
  ctx.restore();
}

const tear = new Path2D("M -41 -5 L -28 -16 L -33 -30 L -11 -27 L -3 -39 L 9 -28 L 29 -32 L 30 -17 L 43 -8 L 32 7 L 37 23 L 16 22 L 6 38 L -9 26 L -27 31 L -27 13 Z");

function drawPack(ctx, popped) {
  const angle = (holding ? (holding.edge === 1 ? -1 : 1) * currentPressure * .00045 : 0) - .08;
  ctx.save();
  ctx.translate(282, 145);
  ctx.rotate(angle);
  const foil = ctx.createLinearGradient(-110, -62, 105, 65);
  for (const [stop, color] of [[0, "#839996"], [.2, "#fafffa"], [.44, "#b7c8c4"], [.58, "#edf4eb"], [1, "#8a9d99"]]) {
    foil.addColorStop(stop, color);
  }
  ctx.lineWidth = 2;
  ctx.shadowColor = "#183c3b58";
  ctx.shadowBlur = 15;
  ctx.shadowOffsetY = 9;
  roundRect(ctx, -145, -59, 290, 118, 18, foil, "#536f6b");
  ctx.shadowColor = "transparent";
  ctx.save();
  ctx.clip();
  for (let x = -142; x < 149; x += 7) {
    for (let y = -56; y <  lineEnd; y += 7) {
      ellipse(ctx, x + (y % 2 ? 2 : 0), y, 1, .7, "#496c664b");
    }
  }
  ctx.restore();
  for (const x of [-95, 95]) {
    ellipse(ctx, x, 0, 40, 43, "#78959180");
    ellipse(ctx, x, -2, 36, 38, "#eaf0e776");
    ellipse(ctx, x, 1, 28, 30, "#a7bdb666");
  }
  const shrink = 1 - currentPressure * .0015;
  ctx.scale(shrink, shrink);
  ellipse(ctx, 0, 2, 55, 51, "#718b85");
  ellipse(ctx, 0, -1, 51, 47, "#eef8eb");
  ellipse(ctx, 0, 1, 45, 42, "#96b2a96b");
  if (popped) {
    ctx.fillStyle = "#294b44";
    ctx.fill(tear);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#e1ebe2";
    ctx.stroke(tear);
    ctx.strokeStyle = "#7f9d94";
    ctx.lineWidth = 1;
    ctx.stroke(new Path2D("M -40 -5 L -50 -13 M 29 -32 L 35 -44 M 32 7 L 48 15 M 6 38 L 0 47"));
  } else {
    pill(ctx, 0, 0, rounds[index].shape, rounds[index].shape === "soft" ? -.3 : .22);
    ellipse(ctx, -13, -27, 17, 3, "#fffc");
  }
  ctx.restore();
}
const lineEnd = 60;

function drawScene(now) {
  const ctx = scene;
  ctx.clearRect(0, 0, 600, 400);
  ctx.fillStyle = "#dbece4";
  ctx.fillRect(0, 0, 600, 400);
  for (let y = 12; y < 400; y += 16) {
    for (let x = 12; x < 600; x += 16) ellipse(ctx, x, y, 1, 1, "#5b877b44");
  }
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#56827970";
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.moveTo(282, 43);
  ctx.lineTo(282, 365);
  ctx.stroke();
  ctx.setLineDash([]);
  drawHand(ctx);
  const popped = outcome && outcome.kind !== "weak";
  drawPack(ctx, popped);
  if (!popped) return;
  const t = reduceMotion.matches ? 1 : Math.min(1, (now - outcome.at) / 455);
  const travel = 1 - (1 - t) ** 2;
  const arc = Math.sin(Math.PI * travel) * 59;
  if (outcome.kind === "crush") {
    for (let i = 0; i < 8; i++) {
      const x = 282 + (i - 3.5) * travel * 14;
      const y = 151 + travel * (118 + (i % 3) * 32) - arc;
      pill(ctx, x, y, "half", i * travel, .13 + (i % 3) * .034);
    }
  } else {
    const missed = outcome.kind === "drop";
    const x = 282 + travel * (missed ? (outcome.edge === 3 ? 360 : -340) : 10);
    const y = 149 + travel * (missed ? 280 : 180) - arc;
    pill(ctx, x, y, rounds[index].shape, -.25 + travel * (missed ? 3.5 : .57), .84);
  }
}

function unlockAudio() {
  if (muted) return;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    if (!audio) {
      audio = new Context();
      effectBus = audio.createGain();
      effectBus.gain.value = .58;
      effectBus.connect(audio.destination);
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {}
}

function sound(kind, delay = 0) {
  if (muted || !effectBus) return;
  const start = audio.currentTime + delay;
  if (kind === "foil" || kind === "crush") {
    const duration = kind === "foil" ? .105 : .19;
    const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * duration), audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const ratio = i / data.length;
      data[i] = (Math.random() * 2 - 1) * (1 - ratio) ** 1.8 * (i % 1100 < 330 ? 1 : .24);
    }
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = kind === "foil" ? 3300 : 1950;
    filter.Q.value = .7;
    source.buffer = buffer;
    source.connect(filter).connect(effectBus);
    source.start(start);
  } else {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const frequency = { land: 410, drop: 190, weak: 135, finish: 1040 }[kind];
    const duration = kind === "finish" ? .35 : .12;
    oscillator.type = kind === "finish" ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * .61, start + duration);
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(.29, start + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(gain).connect(effectBus);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }
}

function syncMute() {
  get("mute").textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  get("mute").setAttribute("aria-pressed", String(muted));
  if (effectBus) effectBus.gain.value = muted ? 0 : .58;
}

function setPressure(value) {
  currentPressure = value;
  const percent = Math.round(value);
  get("pressure").value = percent;
  get("reading").textContent = percent + "%";
  get("fill").style.width = value + "%";
  get("needle").style.left = "min(" + value + "%, calc(100% - 3px))";
}

function animate(now) {
  if (holding) setPressure(Math.min(100, (now - holding.at) / rounds[index].time * 100));
  drawScene(now);
  if (holding || (outcome && now - outcome.at < 455 && !reduceMotion.matches)) {
    frame = requestAnimationFrame(animate);
  } else {
    frame = 0;
  }
}

function redraw() {
  if (!frame) frame = requestAnimationFrame(animate);
}

function updateRound() {
  const round = rounds[index];
  get("round").textContent = String(index + 1).padStart(2, "0") + " / 07";
  get("type").textContent = round.name;
  get("target").style.left = round.low + "%";
  get("target").style.width = (round.high - round.low) + "%";
  buttons.forEach((button, edge) => {
    button.disabled = phase !== "ready";
    button.toggleAttribute("data-correct", edge === round.edge);
    button.setAttribute("aria-label", names[edge] + " 가장자리" + (edge === round.edge ? ", 목표" : ""));
  });
  dots.forEach((dot, i) => {
    const result = results[i];
    dot.className = result?.kind || (i === index ? "active" : "");
    dot.setAttribute("aria-label", (i + 1) + "라운드 " + (result ? messages[result.kind] : i === index ? "진행 중" : "대기"));
    if (phase !== "finished" && i === index) dot.setAttribute("aria-current", "step");
    else dot.removeAttribute("aria-current");
  });
}

function resetGame() {
  unlockAudio();
  clearTimeout(roundTimer);
  phase = "ready";
  index = 0;
  results = [];
  holding = null;
  outcome = null;
  get("start").hidden = true;
  get("result").hidden = true;
  get("edges").hidden = false;
  get("download-note").hidden = true;
  showRound();
  buttons[rounds[index].edge].focus({ preventScroll: true });
}

function showRound() {
  outcome = null;
  phase = "ready";
  get("outcome").textContent = "";
  setPressure(0);
  updateRound();
  get("hint").textContent = names[rounds[index].edge] + "을 꾹 누르고, 힘이 초록 구간에 오면 떼세요.";
  redraw();
}

function press(edge, input) {
  if (phase !== "ready") return false;
  unlockAudio();
  phase = "holding";
  holding = { edge, input, at: performance.now() };
  buttons[edge].setAttribute("data-holding", "");
  redraw();
  return true;
}

function release(input, cancelled = false) {
  if (!holding || input !== holding.input) return;
  const { edge, at } = holding;
  holding = null;
  buttons[edge].removeAttribute("data-holding");
  if (cancelled) {
    phase = "ready";
    setPressure(0);
    redraw();
    return;
  }

  const round = rounds[index];
  const value = Math.min(100, (performance.now() - at) / round.time * 100);
  const correct = edge === round.edge;
  const distance = round.low - value;
  let kind;
  let points = 0;
  if (value > round.high) kind = "crush";
  else if (distance > 7 || (!correct && distance > 0)) kind = "weak";
  else if (!correct) kind = "drop";
  else if (distance > 0) { kind = "caught"; points = 55; }
  else { kind = "clean"; points = 100; }

  phase = "feedback";
  outcome = { kind, edge, at: performance.now() };
  results.push({ kind, points });
  setPressure(value);
  get("outcome").textContent = messages[kind];
  get("outcome").dataset.kind = kind;
  get("hint").textContent = messages[kind] + (points ? " +" + points + "점" : "");
  const focusedEdge = buttons.includes(document.activeElement);
  updateRound();
  if (kind === "weak" || kind === "crush") sound(kind);
  else {
    sound("foil");
    sound(kind === "drop" ? "drop" : "land", .31);
  }
  redraw();
  roundTimer = setTimeout(() => {
    if (index + 1 === rounds.length) finish();
    else {
      index++;
      showRound();
      if (focusedEdge && document.activeElement === document.body) {
        buttons[rounds[index].edge].focus({ preventScroll: true });
      }
    }
  }, 890);
}

function finish() {
  phase = "finished";
  const score = results.reduce((sum, result) => sum + result.points, 0);
  const caught = results.filter((result) => result.points > 0).length;
  const clean = results.filter((result) => result.kind === "clean").length;
  const newBest = score > best;
  if (newBest) {
    best = score;
    storage.set("best", best);
    get("best").textContent = best;
  }
  award = {
    score, caught, clean, newBest, date: new Date(),
    title: score === 700 ? "은박지 손맛 장인상" : score >= 400 ? "손바닥 착지상" : "은박지 도전상",
  };
  get("award").textContent = award.title;
  get("total").textContent = score + " / 700";
  get("breakdown").textContent = "손바닥 착지 " + caught + "개 · 깔끔한 착지 " + clean + "개" + (newBest ? " · 신기록!" : "");
  get("hint").textContent = "다시 도전하면 첫 라운드부터 시작해요.";
  get("edges").hidden = true;
  get("result").hidden = false;
  get("award").focus({ preventScroll: true });
  updateRound();
  sound("finish");
}

function saveAward() {
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const ctx = card.getContext("2d");
  const font = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillStyle = "#f5f4e9";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.lineWidth = 4;
  roundRect(ctx, 49, 49, 982, 1252, 22, "#dbece4", "#182c2a");
  for (let x = 82; x < 1010; x += 20) {
    for (let y = 82; y < 1290; y += 20) ellipse(ctx, x, y, 1.4, 1.4, "#7fa89b76");
  }
  ctx.save();
  ctx.translate(540, 339);
  ctx.rotate(-.11);
  roundRect(ctx, -217, -104, 434, 208, 32, "#a8c0b9", "#182c2a");
  for (const x of [-130, 0, 130]) {
    ellipse(ctx, x, 0, 55, 58, "#718d86");
    ellipse(ctx, x, -4, 50, 52, "#dbece4");
  }
  pill(ctx, 0, -12, "split", -.16, 2.02);
  ctx.restore();
  ctx.fillStyle = "#182c2a";
  ctx.textAlign = "center";
  ctx.font = "800 30px " + font;
  ctx.fillText("손끝 오락실  ·  알약 꺼내기 인증서", 540, 143);
  roundRect(ctx, 105, 485, 870, 620, 25, "#fffef4", "#182c2a");
  ctx.fillStyle = "#086247";
  ctx.font = "900 72px " + font;
  ctx.fillText(award.title, 540, 653, 775);
  ctx.fillStyle = "#182c2a";
  ctx.font = "900 147px ui-monospace, monospace";
  ctx.fillText(String(award.score), 540, 847);
  ctx.font = "700 32px " + font;
  ctx.fillText("700점 만점", 540, 906);
  ctx.fillText("손바닥 착지 " + award.caught + "/7  ·  깔끔한 착지 " + award.clean + "/7", 540, 1013, 800);
  ctx.font = "700 25px " + font;
  ctx.fillText(award.date.toLocaleDateString("ko-KR") + (award.newBest ? "   ·   새 최고 기록" : ""), 540, 1195);

  card.toBlob((blob) => {
    const note = get("download-note");
    if (!blob) {
      note.hidden = false;
      note.textContent = "PNG를 만들지 못했어요. 다시 눌러 주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "pill-pop-" + award.score + ".png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }, "image/png");
}

buttons.forEach((button, edge) => {
  button.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (press(edge, event.pointerId)) {
      event.preventDefault();
      try { button.setPointerCapture(event.pointerId); } catch {}
    }
  });
  button.addEventListener("pointerup", (event) => release(event.pointerId));
  button.addEventListener("pointercancel", (event) => release(event.pointerId, true));
  button.addEventListener("lostpointercapture", (event) => release(event.pointerId, true));
  button.addEventListener("contextmenu", (event) => event.preventDefault());
});

function edgeForKey(event) {
  if (arrowKeys.includes(event.key)) return arrowKeys.indexOf(event.key);
  if (event.key === " " || event.key === "Enter") return buttons.indexOf(document.activeElement);
  return -1;
}

document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const edge = edgeForKey(event);
  if (edge < 0 || (phase !== "ready" && phase !== "holding")) return;
  event.preventDefault();
  if (!event.repeat) press(edge, event.key);
});
document.addEventListener("keyup", (event) => {
  if (holding?.input !== event.key) return;
  event.preventDefault();
  release(event.key);
});
window.addEventListener("blur", () => { if (holding) release(holding.input, true); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden && holding) release(holding.input, true);
});
get("mute").addEventListener("click", () => {
  muted = !muted;
  storage.set("muted", muted ? "1" : "0");
  syncMute();
  unlockAudio();
});
get("start").addEventListener("click", resetGame);
get("again").addEventListener("click", resetGame);
get("save").addEventListener("click", saveAward);
get("best").textContent = best;
syncMute();
updateRound();
redraw();
