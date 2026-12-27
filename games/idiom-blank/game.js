"use strict";

const byId = (id) => document.getElementById(id);
const storageKey = "k-idiom-blank-v1";
const roundLength = 60_000;
const words = new Set(idioms.map(([word]) => word));
const syllables = [...new Set(idioms.flatMap(([word]) => [...word]))];

const screens = ["home", "play", "result"].map(byId);
const options = byId("options");
const feedback = byId("feedback");
const soundButton = byId("sound");
const keys = ["1", "2", "3", "4"];
const optionButtons = keys.map((key, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "option";
  button.innerHTML = '<span class="key" aria-hidden="true"></span><span class="letter"></span><span aria-hidden="true"></span>';
  button.firstElementChild.textContent = key;
  button.addEventListener("click", () => answer(index));
  options.append(button);
  return button;
});

let records = { score: 0, combo: 0, muted: false };
let audioContext;
let round;

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved) {
    records.score = Number.isSafeInteger(saved.score) && saved.score > 0 ? saved.score : 0;
    records.combo = Number.isSafeInteger(saved.combo) && saved.combo > 0 ? saved.combo : 0;
    records.muted = saved.muted === true;
  }
} catch {
  // Private browsing or unavailable storage still allows a full game.
}
updateRecords();
updateSound();

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(records));
  } catch {
    // Fall back to in-memory records for this page.
  }
}

function updateRecords() {
  byId("best-score").textContent = records.score;
  byId("best-combo").textContent = records.combo;
}

function updateSound() {
  soundButton.textContent = records.muted ? "음소거 켜짐" : "음소거 꺼짐";
  soundButton.setAttribute("aria-pressed", String(records.muted));
}

function prepareAudio() {
  if (records.muted || !window.AudioContext) return;
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  } catch {
    // Sound is optional.
  }
}

function playSound(correct) {
  if (records.muted || audioContext?.state !== "running") return;
  const tones = correct ? [660, 880, 1047] : [155];
  tones.forEach((frequency, index) => {
    const time = audioContext.currentTime + index * 0.075;
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    oscillator.type = correct ? "sine" : "triangle";
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.001, time);
    volume.gain.exponentialRampToValueAtTime(0.12, time + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
    oscillator.connect(volume).connect(audioContext.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.195);
  });
}

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function show(screen) {
  screens.forEach((section) => { section.hidden = section.id !== screen; });
}

function start() {
  prepareAudio();
  round = {
    deck: shuffled(idioms), deadline: performance.now() + roundLength,
    score: 0, correct: 0, combo: 0, maxCombo: 0,
    locked: false, finished: false, interval: 0, advance: 0,
  };
  show("play");
  renderStats();
  nextQuestion();
  byId("question").focus({ preventScroll: true });
  updateClock();
  round.interval = setInterval(updateClock, 40);
}

function renderStats() {
  byId("score").textContent = round.score;
  byId("combo").textContent = round.combo;
}

function updateClock() {
  if (!round || round.finished) return;
  const remaining = Math.max(0, round.deadline - performance.now());
  byId("seconds").textContent = Math.ceil(remaining / 1000);
  byId("seconds").closest(".clock").classList.toggle("urgent", remaining <= 10_000);
  byId("time-fill").style.transform = `scaleX(${remaining / roundLength})`;
  if (remaining === 0) finish(true);
}

function nextQuestion() {
  if (performance.now() >= round.deadline) {
    updateClock();
    return;
  }
  const entry = round.deck.pop();
  if (!entry) {
    finish(false);
    return;
  }

  const [word, clue] = entry;
  const blank = Math.floor(Math.random() * 4);
  const correct = word[blank];
  const distractors = shuffled(syllables).filter((letter) =>
    !words.has(word.slice(0, blank) + letter + word.slice(blank + 1))
  ).slice(0, 3);

  round.question = { word, blank, correct, choices: shuffled([correct, ...distractors]) };
  round.locked = false;
  const question = byId("question");
  question.setAttribute("aria-label", [...word].map((letter, index) => index === blank ? "빈칸" : letter).join(" "));
  question.replaceChildren(...[...word].map((letter, index) => {
    const tile = document.createElement("span");
    tile.textContent = index === blank ? "?" : letter;
    if (index === blank) tile.className = "blank";
    return tile;
  }));
  byId("clue").textContent = clue;
  question.setAttribute("aria-describedby", "clue");

  optionButtons.forEach((button, index) => {
    button.className = "option";
    button.removeAttribute("aria-disabled");
    button.lastElementChild.textContent = "";
    button.querySelector(".letter").textContent = round.question.choices[index];
    button.setAttribute("aria-label", `${keys[index]}번 ${round.question.choices[index]}`);
  });
}

function answer(index) {
  if (!round || round.finished || round.locked) return;
  if (performance.now() >= round.deadline) {
    updateClock();
    return;
  }

  round.locked = true;
  prepareAudio();
  const { word, blank, correct, choices } = round.question;
  const right = choices[index] === correct;
  if (right) {
    round.correct += 1;
    round.combo += 1;
    round.maxCombo = Math.max(round.maxCombo, round.combo);
    round.score += 100 + Math.min(round.combo - 1, 10) * 20;
  } else {
    round.combo = 0;
  }

  renderStats();
  playSound(right);
  const question = byId("question");
  question.setAttribute("aria-label", word);
  const tile = question.children[blank];
  tile.textContent = correct;
  tile.classList.add("revealed");
  optionButtons.forEach((button, choice) => {
    button.setAttribute("aria-disabled", "true");
    if (choices[choice] === correct) {
      button.classList.add("correct");
      button.lastElementChild.textContent = "✓";
    } else if (choice === index) {
      button.classList.add("wrong");
      button.lastElementChild.textContent = "×";
    }
  });
  feedback.className = `feedback ${right ? "good" : "bad"}`;
  feedback.textContent = `${right ? "정답" : "오답"} · ${word}`;
  round.advance = setTimeout(nextQuestion, right ? 330 : 670);
}

function finish(timedOut) {
  round.finished = true;
  clearInterval(round.interval);
  clearTimeout(round.advance);
  const newRecord = round.score > records.score || round.maxCombo > records.combo;
  records.score = Math.max(records.score, round.score);
  records.combo = Math.max(records.combo, round.maxCombo);
  persist();
  updateRecords();
  byId("final-score").textContent = round.score;
  byId("final-correct").textContent = round.correct;
  byId("final-combo").textContent = round.maxCombo;
  byId("result-note").textContent = newRecord ? "새로운 개인 기록을 세웠어요!" :
    timedOut ? "60초가 지났어요." : "모든 문제를 풀었어요.";
  feedback.textContent = "";
  byId("save-status").textContent = "";
  show("result");
  byId("result-title").focus({ preventScroll: true });
}

function certificate() {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext("2d");
  const ink = "#263b33";
  const red = "#973e31";
  const serif = '"Noto Serif CJK KR", Batang, AppleMyungjo, serif';
  const sans = '"Noto Sans CJK KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  const gradient = context.createRadialGradient(540, 505, 0, 540, 675, 820);
  gradient.addColorStop(0, "#fff9e9");
  gradient.addColorStop(1, "#eee1bd");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1080, 1350);
  context.strokeStyle = ink;
  context.lineWidth = 4;
  context.strokeRect(42, 42, 996, 1266);
  context.strokeStyle = "#ad9366";
  context.lineWidth = 2;
  context.strokeRect(59, 59, 962, 1232);

  function print(text, x, y, size, color = ink, family = serif) {
    context.font = `bold ${size}px ${family}`;
    context.fillStyle = color;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, x, y);
  }

  print("◆", 540, 155, 33, red);
  print("K-사자성어 · 60초 과거 시험", 540, 229, 36, red, sans);
  print("장원급제", 540, 379, 143);
  print("사 자 성 어   상 장", 540, 505, 47, ink, sans);

  context.strokeStyle = "#b7a17a";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(140, 607);
  context.lineTo(940, 607);
  context.moveTo(140, 818);
  context.lineTo(940, 818);
  context.stroke();

  [
    ["최종 점수", round.score],
    ["정답 수", round.correct],
    ["최대 콤보", round.maxCombo],
  ].forEach(([label, value], index) => {
    const x = 275 + index * 265;
    print(label, x, 669, 31, ink, sans);
    print(String(value), x, 751, 61);
  });

  print("위 응시자의 도전 기록을 이 상장에 담습니다.", 540, 895, 32, ink, sans);
  const date = new Intl.DateTimeFormat("ko-KR", { dateStyle: "long" }).format(new Date());
  print(date, 540, 960, 27, "#686451", sans);

  context.save();
  context.translate(540, 1120);
  context.rotate(-Math.PI / 24);
  context.strokeStyle = red;
  context.lineWidth = 4;
  context.strokeRect(-65, -65, 130, 130);
  context.lineWidth = 2;
  context.strokeRect(-57, -57, 114, 114);
  print("壯元", 0, -25, 39, red);
  print("及第", 0, 24, 39, red);
  context.restore();
  return canvas;
}

byId("start").addEventListener("click", start);
byId("replay").addEventListener("click", start);
soundButton.addEventListener("click", () => {
  records.muted = !records.muted;
  updateSound();
  if (records.muted && audioContext?.state === "running") audioContext.suspend().catch(() => {});
  if (!records.muted) prepareAudio();
  persist();
});

byId("save").addEventListener("click", () => {
  const status = byId("save-status");
  const link = document.createElement("a");
  link.href = certificate().toDataURL("image/png");
  link.download = "사자성어-장원급제-상장.png";
  document.body.append(link);
  link.click();
  link.remove();
  status.textContent = "상장 다운로드를 요청했어요.";
});

document.addEventListener("keydown", (event) => {
  const index = keys.indexOf(event.key);
  if (index === -1 || !round || round.finished || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  if (!event.repeat) answer(index);
});
