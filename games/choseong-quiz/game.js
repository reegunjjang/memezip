"use strict";

const initials = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const roundLength = 60_000;
const storageKey = "choseong-quiz-records-v1";
const questionBank = Object.entries(questionGroups).flatMap(([category, entries]) =>
  entries.map(([answer, clue]) => ({ category, answer, clue })),
);
const ui = Object.fromEntries([...document.querySelectorAll("[id]")].map(node => [node.id, node]));
const numberFormat = new Intl.NumberFormat("ko-KR");

let records = readRecords();
let game;
let ticker;
let audio;
let composing = false;

function cleanAnswer(value) {
  return value.normalize("NFC").replace(/[\s\p{P}]/gu, "");
}

function initialOf(letter) {
  const offset = letter.charCodeAt(0) - 0xac00;
  return offset >= 0 && offset < 11172 ? initials[Math.floor(offset / 588)] : letter;
}

function shuffledQuestions() {
  const deck = questionBank.slice();
  for (let index = deck.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[swap]] = [deck[swap], deck[index]];
  }
  return deck;
}

function safeRecord(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function readRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey)) || {};
    return { score: safeRecord(saved.score), combo: safeRecord(saved.combo), sound: saved.sound !== false };
  } catch {
    return { score: 0, combo: 0, sound: true };
  }
}

function showRecords() {
  ui["best-score"].textContent = numberFormat.format(records.score);
  ui["best-combo"].textContent = numberFormat.format(records.combo);
  ui.sound.textContent = records.sound ? "효과음 켜짐" : "효과음 꺼짐";
  ui.sound.setAttribute("aria-pressed", String(records.sound));
}

function saveRecords(soundPreference) {
  const saved = readRecords();
  records.score = Math.max(records.score, saved.score);
  records.combo = Math.max(records.combo, saved.combo);
  records.sound = soundPreference ?? records.sound;
  try {
    if (soundPreference === undefined && localStorage.getItem(storageKey) !== null) {
      records.sound = saved.sound;
    }
    localStorage.setItem(storageKey, JSON.stringify(records));
  } catch {
    // The current round and its records still work when storage is unavailable.
  }
  showRecords();
}

function readyAudio() {
  if (!records.sound) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audio ||= new Audio();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {
    // Keep the quiz playable when audio is unavailable.
  }
}

function playSound(correct) {
  if (!records.sound || audio?.state !== "running") return;
  const notes = correct ? [660, 830, 1047] : [155];
  notes.forEach((frequency, index) => {
    const start = audio.currentTime + index * .09;
    const wave = audio.createOscillator();
    const volume = audio.createGain();
    wave.type = correct ? "sine" : "triangle";
    wave.frequency.setValueAtTime(frequency, start);
    if (!correct) wave.frequency.exponentialRampToValueAtTime(90, start + .15);
    volume.gain.setValueAtTime(.001, start);
    volume.gain.exponentialRampToValueAtTime(.13, start + .013);
    volume.gain.exponentialRampToValueAtTime(.001, start + .21);
    wave.connect(volume).connect(audio.destination);
    wave.start(start);
    wave.stop(start + .22);
  });
}

function showScores() {
  ui.score.textContent = numberFormat.format(game.score);
  ui.combo.textContent = numberFormat.format(game.combo);
}

function feedback(text, warning = false) {
  ui.feedback.textContent = text;
  ui.feedback.classList.toggle("warning", warning);
}

function currentQuestion() {
  return game.deck[game.index % game.deck.length];
}

function renderQuestion() {
  const question = currentQuestion();
  game.hinted = false;
  ui.category.textContent = question.category;
  ui.number.textContent = `${game.index + 1}번 문제`;
  ui.clue.textContent = question.clue;
  ui.tiles.replaceChildren();
  for (const word of question.answer.split(" ")) {
    const group = document.createElement("span");
    group.className = "word";
    for (const letter of word) {
      const tile = document.createElement("span");
      tile.textContent = initialOf(letter);
      group.append(tile);
    }
    ui.tiles.append(group);
  }
  ui.answer.value = "";
  ui.hint.disabled = false;
}

function updateClock() {
  const remaining = Math.max(0, game.deadline - performance.now());
  ui.time.textContent = Math.ceil(remaining / 1000);
  ui["time-bar"].style.transform = `scaleX(${remaining / roundLength})`;
  ui["time-bar"].classList.toggle("urgent", remaining <= 10_000);
  if (!remaining) endRound();
  return remaining > 0;
}

function canPlay() {
  return Boolean(game?.active && updateClock());
}

function startRound() {
  readyAudio();
  const deck = shuffledQuestions();
  game = { deck, index: 0, score: 0, correct: 0, combo: 0, peak: 0, hinted: false, active: true };
  composing = false;
  ui.intro.hidden = true;
  ui.result.hidden = true;
  ui.play.hidden = false;
  feedback("");
  showScores();
  renderQuestion();
  game.deadline = performance.now() + roundLength;
  updateClock();
  clearInterval(ticker);
  ticker = setInterval(updateClock, 60);
  ui.answer.focus({ preventScroll: true });
}

function advance() {
  game.index++;
  if (game.index % game.deck.length === 0) {
    const previous = game.deck.at(-1);
    game.deck = shuffledQuestions();
    if (game.deck[0] === previous) [game.deck[0], game.deck[1]] = [game.deck[1], game.deck[0]];
  }
  renderQuestion();
  ui.answer.focus({ preventScroll: true });
}

function endRound() {
  game.active = false;
  clearInterval(ticker);
  const saved = readRecords();
  records.score = Math.max(records.score, saved.score);
  records.combo = Math.max(records.combo, saved.combo);
  const newBest = game.score > records.score || game.peak > records.combo;
  records.score = Math.max(records.score, game.score);
  records.combo = Math.max(records.combo, game.peak);
  saveRecords();
  ui["result-score"].textContent = numberFormat.format(game.score);
  ui["result-correct"].textContent = `${game.correct}문제`;
  ui["result-combo"].textContent = `${game.peak}연속`;
  ui["result-note"].textContent = newBest ? "새 최고 기록!" : "시간이 끝났어요.";
  ui.play.hidden = true;
  ui.result.hidden = false;
  ui["result-title"].focus({ preventScroll: true });
}

function makeCard(round) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const font = 'system-ui, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", sans-serif';
  const ink = "#f5f8ef";
  const lime = "#dbff66";

  function label(value, x, y, size, color = ink, weight = 750) {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  ctx.fillStyle = "#101619";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#303f42";
  for (let x = 22; x < 1080; x += 32) {
    for (let y = 18; y < 1350; y += 32) ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = "#192327";
  ctx.fillRect(64, 64, 952, 1222);
  ctx.fillStyle = lime;
  ctx.fillRect(64, 64, 952, 9);
  label("초성 퀴즈  /  60초 타임어택", 126, 171, 40, lime);
  label("초성 천재 성적표", 126, 310, 91);
  ctx.fillStyle = "#101619";
  ctx.fillRect(126, 379, 828, 302);
  label("이번 판 점수", 168, 468, 34, "#b3c2bd");
  label(numberFormat.format(round.score), 162, 612, 126, lime, 900);
  label("점", 853, 607, 47, lime);
  ctx.fillStyle = "#263639";
  ctx.fillRect(126, 733, 402, 195);
  ctx.fillRect(552, 733, 402, 195);
  label("맞힌 문제", 165, 802, 34, "#b3c2bd");
  label("최고 콤보", 591, 802, 34, "#b3c2bd");
  label(`${round.correct}문제`, 165, 881, 58);
  label(`${round.peak}연속`, 591, 881, 58);
  for (const [index, letter] of Array.from("ㄱㅊㅉㄱ").entries()) {
    const x = 126 + index * 112;
    ctx.fillStyle = "#303d25";
    ctx.fillRect(x, 1011, 95, 95);
    ctx.textAlign = "center";
    label(letter, x + 47.5, 1079, 49, lime, 900);
  }
  ctx.textAlign = "left";
  label("60초 안에 몇 문제 맞힐 수 있을까?", 126, 1190, 38);
  return canvas;
}

ui.start.addEventListener("click", startRound);
ui.retry.addEventListener("click", startRound);
ui.sound.addEventListener("click", () => {
  saveRecords(!records.sound);
  if (records.sound) readyAudio();
});
ui.answer.addEventListener("compositionstart", () => { composing = true; });
ui.answer.addEventListener("compositionend", () => { composing = false; });
ui.answer.addEventListener("keydown", event => {
  if (event.key === "Enter" && (event.isComposing || event.keyCode === 229 || composing)) {
    event.preventDefault();
  }
});
ui["answer-form"].addEventListener("submit", event => {
  event.preventDefault();
  if (!canPlay() || composing) return;
  const answer = cleanAnswer(ui.answer.value);
  if (!answer) {
    feedback("한글 정답을 입력해 주세요.", true);
    ui.answer.focus({ preventScroll: true });
    return;
  }
  if (answer !== cleanAnswer(currentQuestion().answer)) {
    game.combo = 0;
    showScores();
    playSound(false);
    feedback("땡! 다시 맞혀 보세요.", true);
    ui.answer.focus({ preventScroll: true });
    ui.answer.select();
    return;
  }
  game.correct++;
  game.combo++;
  game.peak = Math.max(game.peak, game.combo);
  const earned = (game.hinted ? 70 : 100) + (game.combo - 1) * 25;
  game.score += earned;
  showScores();
  playSound(true);
  feedback(`정답 · +${earned}점`);
  advance();
});
ui.hint.addEventListener("click", () => {
  if (!canPlay() || game.hinted) return;
  game.hinted = true;
  const first = ui.tiles.querySelector(".word > span");
  first.textContent = currentQuestion().answer[0];
  first.classList.add("revealed");
  ui.hint.disabled = true;
  feedback(`첫 글자는 ‘${first.textContent}’ · 정답 기본 70점`);
  ui.answer.focus({ preventScroll: true });
});
ui.pass.addEventListener("click", () => {
  if (!canPlay()) return;
  const answer = currentQuestion().answer;
  game.combo = 0;
  showScores();
  feedback(`패스 · 정답은 ${answer}`, true);
  advance();
});
ui.download.addEventListener("click", () => {
  ui.download.disabled = true;
  makeCard(game).toBlob(blob => {
    ui.download.disabled = false;
    if (!blob) {
      ui["result-note"].textContent = "PNG를 만들 수 없어요. 다시 시도해 주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "초성-천재-성적표.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    ui["result-note"].textContent = "PNG 다운로드를 시작했어요.";
  }, "image/png");
});
window.addEventListener("storage", event => {
  if (event.key === storageKey) {
    records = readRecords();
    showRecords();
  }
});
document.addEventListener("visibilitychange", () => {
  if (game?.active) updateClock();
});
showRecords();
