"use strict";

const dishes = [
  { name: "밥", style: "rice", speed: 57 },
  { name: "국", style: "soup", speed: 77 },
  { name: "반찬", style: "side", speed: 67 }
];
const portions = [
  { name: "조금만", level: 26 },
  { name: "정량", level: 53 },
  { name: "산더미", level: 81 }
];
const customers = [
  "수업 끝나자마자 달려왔어요.",
  "오늘은 국부터 먹을래요.",
  "친구 식판 보고 주문 바꿨어요.",
  "운동장 두 바퀴 뛰고 왔어요.",
  "제가 마지막이에요. 잘 먹겠습니다!"
];
const roundCount = customers.length;
const recordKey = "tray-scoop-best-v1";
const muteKey = "tray-scoop-muted-v1";
const $ = (id) => document.getElementById(id);

function readStorage(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

const previousBest = readStorage(recordKey);
const parsedBest = Number(previousBest);
let best = previousBest !== null && Number.isFinite(parsedBest) && parsedBest >= 0 && parsedBest <= 100
  ? parsedBest : null;
let muted = readStorage(muteKey) === "true";
let audio;
let round;
let tickets;
let scores;
let slots;
let holding = null;
let result;

function renderSound() {
  $("sound").setAttribute("aria-pressed", String(muted));
  $("sound-label").textContent = muted ? "소리 꺼짐" : "소리 켜짐";
}

function playSound(kind) {
  if (muted) return;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  try {
    audio ??= new AudioEngine();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const sounds = {
      scoop: [480, 235, 0.12, "triangle"],
      serve: [305, 535, 0.15, "sine"],
      spill: [155, 56, 0.24, "triangle"],
      finish: [460, 720, 0.22, "sine"]
    };
    const [start, end, duration, wave] = sounds[kind];
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    const time = audio.currentTime;
    tone.type = wave;
    tone.frequency.setValueAtTime(start, time);
    tone.frequency.exponentialRampToValueAtTime(end, time + duration);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(0.14, time + 0.013);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    tone.connect(gain).connect(audio.destination);
    tone.start(time);
    tone.stop(time + duration);
  } catch {
    // Audio is optional when the browser cannot create an output.
  }
}

function shuffle(values) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function newGame() {
  round = 0;
  scores = [];
  result = null;
  tickets = dishes.map(() => shuffle([...portions, ...shuffle(portions).slice(0, 2)]));
  $("summary").hidden = true;
  $("station").hidden = false;
  renderRound();
}

function renderRound() {
  $("round").textContent = `${round + 1} / ${roundCount}`;
  $("student").textContent = customers[round];
  $("queue").replaceChildren(...customers.map((_, i) => {
    const dot = document.createElement("span");
    dot.className = i === round ? "current" : i < round ? "past" : "";
    return dot;
  }));
  $("order").replaceChildren();
  $("tray").replaceChildren();
  slots = dishes.map((dish, index) => {
    const target = tickets[index][round];
    const line = document.createElement("li");
    const food = document.createElement("span");
    const amount = document.createElement("strong");
    food.textContent = dish.name;
    amount.textContent = target.name;
    line.append(food, amount);
    $("order").append(line);

    const button = document.createElement("button");
    button.type = "button";
    button.className = `slot ${dish.style}`;
    button.style.setProperty("--target", `${target.level}%`);
    button.setAttribute("aria-label", `${dish.name} ${target.name} 배식`);
    button.innerHTML = '<span class="dish-label"></span><span class="meter" aria-hidden="true"><span class="fill"></span><span class="target"><span>주문선</span></span></span><span class="slot-note">길게 누르기</span>';
    button.querySelector(".dish-label").textContent = dish.name;
    const slot = { dish, target, button, score: null, spill: false };
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !event.isPrimary || !begin(slot, event.pointerId)) return;
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("pointerup", (event) => release(slot, event.pointerId));
    button.addEventListener("pointercancel", (event) => cancel(slot, event.pointerId));
    button.addEventListener("lostpointercapture", (event) => cancel(slot, event.pointerId));
    button.addEventListener("contextmenu", (event) => event.preventDefault());
    button.addEventListener("keydown", (event) => {
      if (event.code !== "Space" && event.code !== "Enter") return;
      event.preventDefault();
      if (!event.repeat) begin(slot, event.code);
    });
    button.addEventListener("keyup", (event) => {
      if (event.code !== "Space" && event.code !== "Enter") return;
      event.preventDefault();
      release(slot, event.code);
    });
    button.addEventListener("blur", () => {
      if (typeof holding?.input === "string") cancel(slot, holding.input);
    });
    $("tray").append(button);
    return slot;
  });
  $("progress").textContent = "0 / 3 완료";
  $("status").textContent = "식판 칸을 길게 눌러 배식을 시작하세요.";
  $("next").hidden = true;
}

function amountAt(pour, time) {
  return Math.max(0, (time - pour.start) * pour.slot.dish.speed / 1000);
}

function setLevel(slot, value) {
  slot.button.style.setProperty("--level", `${Math.min(100, value)}%`);
}

function begin(slot, input) {
  if (holding || slot.score !== null) return false;
  const pour = { slot, input, start: performance.now(), frame: 0 };
  holding = pour;
  slot.button.classList.add("is-active");
  slot.button.querySelector(".slot-note").textContent = "주문선에서 떼기";
  playSound("scoop");

  function tick(time) {
    const value = amountAt(pour, time);
    setLevel(slot, value);
    if (value > 100) settle(pour, value);
    else pour.frame = requestAnimationFrame(tick);
  }

  pour.frame = requestAnimationFrame(tick);
  return true;
}

function clearHold(pour) {
  cancelAnimationFrame(pour.frame);
  holding = null;
  pour.slot.button.classList.remove("is-active");
}

function release(slot, input) {
  if (holding?.slot !== slot || holding.input !== input) return;
  settle(holding, amountAt(holding, performance.now()));
}

function cancel(slot, input) {
  if (holding?.slot !== slot || holding.input !== input) return;
  clearHold(holding);
  setLevel(slot, 0);
  slot.button.querySelector(".slot-note").textContent = "길게 누르기";
}

function settle(pour, value) {
  const { slot } = pour;
  clearHold(pour);
  setLevel(slot, value);
  const difference = Math.abs(value - slot.target.level);
  slot.spill = value > 100;
  slot.score = slot.spill ? 0 : Math.max(0, Math.round(100 - Math.max(0, difference - 2) * 2.6));
  const feedback = slot.spill ? "넘쳤어요" : slot.score === 100 ? "딱 맞았어요" : value < slot.target.level ? "조금 부족" : "조금 많음";
  slot.button.classList.toggle("is-spill", slot.spill);
  slot.button.querySelector(".slot-note").textContent = `${feedback} · ${slot.score}%`;
  slot.button.setAttribute("aria-label", `${slot.dish.name} ${feedback} ${slot.score}%`);
  slot.button.disabled = true;
  playSound(slot.spill ? "spill" : "serve");

  const completed = slots.filter((item) => item.score !== null).length;
  $("progress").textContent = `${completed} / 3 완료`;
  $("status").textContent = `${slot.dish.name} ${feedback} · 정확도 ${slot.score}%`;
  if (completed === dishes.length) {
    $("next").textContent = round === roundCount - 1 ? "결과 보기" : "다음 식판";
    $("next").hidden = false;
  }
}

function average(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function nextRound() {
  if (slots.some((slot) => slot.score === null)) return;
  scores.push(slots.map(({ score, spill }) => ({ score, spill })));
  round++;
  if (round === roundCount) showResult();
  else {
    renderRound();
    slots[0].button.focus({ preventScroll: true });
  }
}

function percent(value) {
  return `${value.toFixed(1)}%`;
}

function renderBest() {
  $("best").textContent = best === null ? "—" : percent(best);
}

function showResult() {
  const values = scores.flat();
  const accuracy = Math.round(average(values.map(({ score }) => score)) * 10) / 10;
  const record = best === null || accuracy > best;
  const spills = values.filter(({ spill }) => spill).length;
  let recordNote = "";
  if (record) {
    best = accuracy;
    recordNote = saveStorage(recordKey, best) ? "새 최고 기록 · " : "이 기기에서 기록 저장 불가 · ";
    renderBest();
  }
  result = { accuracy, spills, rounds: scores.map((items) => average(items.map(({ score }) => score))) };
  $("score").textContent = percent(accuracy);
  $("score-note").textContent = `${recordNote}평균 정확도 · 흘림 ${spills}회`;
  $("breakdown").replaceChildren(...result.rounds.map((value, i) => {
    const line = document.createElement("li");
    const score = document.createElement("strong");
    score.textContent = percent(value);
    line.append(`${i + 1}라운드`, score);
    return line;
  }));
  $("save-status").hidden = true;
  $("station").hidden = true;
  $("summary").hidden = false;
  $("result-title").focus({ preventScroll: true });
  playSound("finish");
}

function drawCertificate(data) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const ink = "#183a2c";
  const paper = "#fff8e4";
  const gold = "#ffd66b";

  function panel(x, y, width, height, radius, color) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function label(value, x, y, size, weight, color = ink) {
    ctx.font = `${weight} ${size}px system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1080, 1350);
  panel(48, 48, 984, 1254, 40, paper);
  panel(75, 75, 930, 282, 26, gold);
  label("밈집 급식실", 540, 137, 33, 800);
  label("급식실 에이스", 540, 224, 70, 950);
  label("인증서", 540, 305, 70, 950);
  label("5명 배식 평균 정확도", 540, 436, 36, 800);
  label(percent(data.accuracy), 540, 557, 130, 950);
  panel(345, 643, 390, 65, 30, "#dce9d8");
  label(`15칸 배식 · 흘림 ${data.spills}회`, 540, 678, 31, 800);

  data.rounds.forEach((value, i) => {
    const y = 775 + i * 71;
    panel(115, y, 850, 55, 12, i % 2 ? "#efe9d7" : "#e5ecdb");
    label(`${i + 1}라운드`, 246, y + 30, 30, 750);
    label(percent(value), 834, y + 30, 33, 850);
  });

  label("급식 아주머니 정량 배식 챌린지", 540, 1216, 32, 850);
  return canvas;
}

function downloadCertificate() {
  if (!result) return;
  const button = $("download");
  const status = $("save-status");
  button.disabled = true;
  status.hidden = true;

  function done(message) {
    button.disabled = false;
    status.hidden = false;
    status.textContent = message;
  }

  try {
    drawCertificate(result).toBlob((blob) => {
      if (!blob) {
        done("인증서를 만들지 못했어요. 다시 시도해 주세요.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = "급식실 에이스 인증서.png";
      link.href = url;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      done("PNG 다운로드를 시작했어요.");
    }, "image/png");
  } catch {
    done("인증서를 만들지 못했어요. 다시 시도해 주세요.");
  }
}

$("sound").addEventListener("click", () => {
  muted = !muted;
  saveStorage(muteKey, String(muted));
  renderSound();
  if (!muted) playSound("serve");
});
$("next").addEventListener("click", nextRound);
$("download").addEventListener("click", downloadCertificate);
$("replay").addEventListener("click", () => {
  newGame();
  slots[0].button.focus({ preventScroll: true });
});
window.addEventListener("blur", () => {
  if (holding) cancel(holding.slot, holding.input);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && holding) cancel(holding.slot, holding.input);
});
renderSound();
renderBest();
newGame();
