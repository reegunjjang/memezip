"use strict";

const byId = id => document.getElementById(id);
const scene = byId("road").getContext("2d");
const action = byId("action");
const sound = byId("sound");
const download = byId("download");
const roundCount = 5;
const penalty = 1500;
const bestKey = "honk-timing.best.v1";
const muteKey = "honk-timing.muted";
const signalLabels = { red: "정지", amber: "주황불 · 대기", arrow: "좌회전만 · 대기", green: "초록불 · 빵!" };
const colors = { red: "#ff675e", amber: "#ffbf4e", arrow: "#bffc65", green: "#bffc65" };

let mode = "ready";
let currentLight = "red";
let times = [];
let patterns = [];
let timer;
let frame;
let greenAt;
let audio;
let best = readBest();
let muted = readStorage(muteKey) === "true";

function readStorage(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function saveStorage(key, value) {
  try { localStorage.setItem(key, value); } catch { /* The current game still works. */ }
}

function readBest() {
  try {
    const record = JSON.parse(readStorage(bestKey));
    return Number.isInteger(record?.average) && record.average >= 1 && record.average <= penalty
      && typeof record.tier === "string" ? record : null;
  } catch {
    return null;
  }
}

function updateBest() {
  byId("best").textContent = best ? `${best.average} ms · ${best.tier}` : "—";
}

function updateSound() {
  sound.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  sound.setAttribute("aria-pressed", String(muted));
  sound.setAttribute("aria-label", muted ? "소리 켜기" : "음소거");
}

function prepareAudio() {
  if (muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audio ??= new Audio();
    if (audio.state !== "running") audio.resume().catch(() => {});
  } catch { /* Audio support is optional. */ }
}

function honk() {
  prepareAudio();
  if (!audio || muted) return;
  const now = audio.currentTime;
  for (const offset of [0, 0.125]) {
    const start = now + offset;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.103);
    gain.connect(audio.destination);
    for (const frequency of [375, 476]) {
      const oscillator = audio.createOscillator();
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.94, start + 0.103);
      oscillator.connect(gain);
      oscillator.start(start);
      oscillator.stop(start + 0.105);
      oscillator.onended = () => oscillator.disconnect();
    }
    setTimeout(() => gain.disconnect(), 300);
  }
}

function rect(ctx, x, y, width, height, radius, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

function polygon(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function disk(ctx, x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawRoad(ctx, light) {
  const sky = ctx.createLinearGradient(0, 0, 0, 390);
  sky.addColorStop(0, "#213932");
  sky.addColorStop(1, "#859782");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 960, 600);
  disk(ctx, 180, 180, 60, "#a3ad8d");
  polygon(ctx, [[0, 252], [169, 169], [284, 220], [422, 189], [581, 249], [721, 198], [960, 248], [960, 350], [0, 350]], "#516d5e");
  for (const [x, y, w, h] of [[0,228,73,94],[81,207,65,121],[148,251,95,84],[254,229,56,105],[658,247,73,85],[739,202,43,130],[787,231,86,101],[883,190,67,144]]) {
    rect(ctx, x, y, w, h, 3, "#344b43");
    for (let row = y + 13; row < y + h - 10; row += 23) {
      for (let col = x + 11; col < x + w - 8; col += 17) rect(ctx, col, row, 5, 7, 1, "#708675");
    }
  }
  polygon(ctx, [[0, 323], [960, 323], [960, 600], [0, 600]], "#26322f");
  polygon(ctx, [[0, 406], [0, 347], [373, 322], [345, 350]], "#65756a");
  polygon(ctx, [[960, 406], [960, 347], [594, 322], [618, 350]], "#65756a");
  polygon(ctx, [[5, 600], [390, 336], [575, 336], [950, 600]], "#343f3b");
  for (let column = 0; column < 11; column++) {
    const x = 273 + column * 37;
    polygon(ctx, [[x, 375], [x+20, 375], [x+18+(column-5)*5, 405], [x-9+(column-5)*5, 405]], "#b2bbb0");
  }
  polygon(ctx, [[456, 600], [467, 510], [480, 510], [478, 600]], "#d2b46b");
  polygon(ctx, [[159, 600], [316, 464], [323, 464], [193, 600]], "#87978b");
  polygon(ctx, [[795, 600], [636, 464], [629, 464], [760, 600]], "#87978b");

  rect(ctx, 825, 143, 15, 215, 4, "#18221f");
  rect(ctx, 480, 132, 360, 13, 4, "#18221f");
  rect(ctx, 472, 135, 16, 33, 3, "#18221f");
  rect(ctx, 342, 157, 276, 91, 20, "#697c69");
  rect(ctx, 347, 162, 266, 81, 17, "#17221f");
  ["red", "amber", "green", "arrow"].forEach((lamp, index) => {
    const x = 386 + index * 63;
    const on = light === lamp || (light === "arrow" && lamp === "red");
    disk(ctx, x, 202, 26, "#34433b");
    if (lamp === "arrow") {
      ctx.shadowColor = on ? colors[lamp] : "transparent";
      ctx.shadowBlur = on ? 19 : 0;
      polygon(ctx, [[x-17, 202], [x-2, 189], [x-2, 197], [x+16, 197], [x+16, 207], [x-2, 207], [x-2, 215]], on ? colors[lamp] : "#526057");
    } else {
      ctx.shadowColor = on ? colors[lamp] : "transparent";
      ctx.shadowBlur = on ? 23 : 0;
      disk(ctx, x, 202, 19, on ? colors[lamp] : "#4c5b51");
    }
    ctx.shadowBlur = 0;
  });

  const carY = light === "done" ? -26 : 0;
  ctx.save();
  ctx.translate(0, carY);
  ctx.fillStyle = "#202925";
  ctx.beginPath();
  ctx.ellipse(481, 510, 162, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  rect(ctx, 347, 458, 33, 68, 10, "#151d1a");
  rect(ctx, 580, 458, 33, 68, 10, "#151d1a");
  polygon(ctx, [[346, 422], [381, 367], [407, 352], [553, 352], [578, 367], [613, 421]], "#9cae79");
  polygon(ctx, [[376, 415], [400, 371], [560, 371], [584, 415]], "#263d34");
  polygon(ctx, [[395, 403], [411, 376], [503, 376], [477, 403]], "#405b4b");
  rect(ctx, 336, 412, 288, 87, 19, "#a8b880");
  rect(ctx, 336, 479, 288, 22, 10, "#677951");
  rect(ctx, 350, 431, 62, 19, 6, light === "done" ? "#9e4c48" : "#ff7164");
  rect(ctx, 548, 431, 62, 19, 6, light === "done" ? "#9e4c48" : "#ff7164");
  rect(ctx, 448, 466, 64, 17, 4, "#dde0ae");
  ctx.restore();
}

function setSignal(light, label = signalLabels[light]) {
  currentLight = light;
  drawRoad(scene, light);
  byId("signal").dataset.light = light;
  byId("signal").textContent = label;
}

function updateRounds() {
  byId("progress").textContent = `라운드 ${mode === "live" ? times.length + 1 : times.length} / ${roundCount}`;
  byId("rounds").replaceChildren(...Array.from({ length: roundCount }, (_, index) => {
    const item = document.createElement("li");
    const value = document.createElement("span");
    const record = times[index];
    item.append(String(index + 1).padStart(2, "0"), value);
    value.textContent = record ? (record.miss ? "실패" : `${record.ms} ms`) : "—";
    if (record?.miss) item.className = "miss";
    if (mode === "live" && index === times.length) item.className = "active";
    return item;
  }));
}

function present(next, title, detail, button) {
  mode = next;
  byId("headline").textContent = title;
  byId("detail").textContent = detail;
  action.textContent = button;
  action.dataset.mode = next;
  updateRounds();
}

function clearRound() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
}

function beginGame() {
  prepareAudio();
  times = [];
  patterns = [null, null, "amber", "arrow", Math.random() < 0.5 ? "amber" : "arrow"];
  for (let i = patterns.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [patterns[i], patterns[j]] = [patterns[j], patterns[i]];
  }
  download.removeAttribute("href");
  download.hidden = true;
  beginRound();
}

function beginRound() {
  prepareAudio();
  setSignal("red");
  greenAt = undefined;
  present("live", "신호 대기", "동그란 초록불이 켜지면 누르세요.", "빵빵!");
  const fake = patterns[times.length];
  timer = setTimeout(() => {
    if (!fake) {
      showGreen();
      return;
    }
    setSignal(fake);
    timer = setTimeout(() => {
      setSignal("red");
      timer = setTimeout(showGreen, 280 + Math.random() * 470);
    }, 440 + Math.random() * 260);
  }, 660 + Math.random() * 1300);
}

function showGreen() {
  frame = requestAnimationFrame(() => {
    greenAt = performance.now();
    setSignal("green");
    timer = setTimeout(() => finishRound(penalty, "초록불을 놓쳤어요"), penalty);
  });
}

function finishRound(ms, miss = "") {
  clearRound();
  times.push({ ms, miss });
  setSignal("done", miss ? "라운드 실패" : "경적 성공");
  if (times.length === roundCount) {
    finishGame();
    return;
  }
  present("between", miss || `${ms} ms`, miss ? "이번 라운드는 1,500 ms로 계산돼요." : "경적이 제대로 울렸어요.", "다음 라운드");
}

function onAction(eventTime) {
  if (mode === "live") {
    const inputTime = eventTime > 0 && eventTime <= performance.now() ? eventTime : performance.now();
    honk();
    if (greenAt === undefined || inputTime < greenAt) {
      const label = { red: "빨간불 출발!", amber: "주황불에 속았어요!", arrow: "좌회전 신호에 속았어요!" };
      finishRound(penalty, label[currentLight] ?? "초록불보다 빨랐어요!");
    } else if (inputTime - greenAt >= penalty) {
      finishRound(penalty, "초록불을 놓쳤어요");
    } else {
      finishRound(Math.min(penalty - 1, Math.max(1, Math.round(inputTime - greenAt))));
    }
  } else if (mode === "between") {
    beginRound();
  } else {
    beginGame();
  }
}

function finishGame() {
  const average = Math.round(times.reduce((total, record) => total + record.ms, 0) / roundCount);
  const tier = average <= 100 ? "도로 위 번개" : average <= 230 ? "번개 예비군"
    : average <= 380 ? "교차로 단골" : average <= 700 ? "여유 운전석" : "한 박자 쉬고";
  const record = { average, tier };
  if (!best || average < best.average) {
    best = record;
    saveStorage(bestKey, JSON.stringify(best));
    updateBest();
  }
  const misses = times.filter(result => result.miss).length;
  present("finished", `${average} ms`, `${tier} · 성공 ${roundCount - misses}/${roundCount}`, "다시 도전");
  download.href = makeCard(record, times);
  download.hidden = false;
}

function makeCard(record, results) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const size = 1080;
  ctx.fillStyle = "#15211c";
  ctx.fillRect(0, 0, size, canvas.height);
  ctx.strokeStyle = "#82936c";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 1024, 1294);
  ctx.textAlign = "center";
  function line(value, y, font, color) {
    ctx.font = font + ' system-ui, "Malgun Gothic", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(value, 540, y, 930);
  }
  line("초록불 0.1초 빵빵 클락션 챌린지", 105, "700 32px", "#d5e6ca");
  line("도로 위 번개 인증서", 210, "900 78px", "#c3fd60");
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(68, 253, 944, 364, 24);
  ctx.clip();
  ctx.translate(68, 236);
  ctx.scale(944 / 960, 0.67);
  drawRoad(ctx, "green");
  ctx.restore();
  line("5라운드 평균 반응속도", 688, "700 32px", "#cad9c9");
  line(`${record.average} ms`, 838, "900 136px", "#f4f7e9");
  rect(ctx, 267, 884, 546, 86, 18, "#c3fd60");
  line(record.tier, 943, "900 48px", "#15211c");
  for (const [index, result] of results.entries()) {
    const x = 76 + index * 188;
    rect(ctx, x, 1030, 176, 122, 13, "#283a30");
    ctx.font = "700 26px system-ui, sans-serif";
    ctx.fillStyle = "#afc0ad";
    ctx.fillText(String(index + 1).padStart(2, "0"), x + 88, 1073);
    ctx.font = "800 29px system-ui, sans-serif";
    ctx.fillStyle = result.miss ? "#ffb7a4" : "#f4f7e9";
    ctx.fillText(`${result.ms} ms`, x + 88, 1120);
  }
  line("페이크에 속지 말고 동그란 초록불에 빵!", 1254, "700 31px", "#c1d0ba");
  return canvas.toDataURL("image/png");
}

sound.addEventListener("click", () => {
  muted = !muted;
  saveStorage(muteKey, String(muted));
  updateSound();
  if (!muted) prepareAudio();
});

action.addEventListener("pointerdown", event => {
  if (mode !== "live" || !event.isPrimary || event.button !== 0) return;
  action.dataset.handledPointer = "yes";
  onAction(event.timeStamp);
});
action.addEventListener("pointercancel", () => delete action.dataset.handledPointer);
action.addEventListener("click", event => {
  const handled = action.dataset.handledPointer;
  delete action.dataset.handledPointer;
  if (!handled || event.detail === 0) onAction(event.timeStamp);
});
action.addEventListener("pointerdown", event => {
  if (mode !== "live" && event.isPrimary) delete action.dataset.handledPointer;
}, { capture: true });

document.addEventListener("keydown", event => {
  if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest("a, button:not(#action)")) return;
  event.preventDefault();
  if (!event.repeat) onAction(event.timeStamp);
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden || mode !== "live") return;
  clearRound();
  setSignal("red", "일시 정지");
  present("between", "일시 정지", "돌아오면 이 라운드를 처음부터 진행해요.", "라운드 계속");
});

setSignal("red");
updateBest();
updateSound();
updateRounds();
