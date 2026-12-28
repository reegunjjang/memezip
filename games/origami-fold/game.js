"use strict";

const $ = (id) => document.getElementById(id);
const size = 6;
const last = size - 1;
const bestKey = "origami-fold-best";
const folds = {
  vertical: { name: "세로", reflect: (x, y) => [last - x, y], side: (x) => Math.sign(x - last / 2) },
  horizontal: { name: "가로", reflect: (x, y) => [x, last - y], side: (_, y) => Math.sign(y - last / 2) },
  fall: { name: "왼쪽 위에서 오른쪽 아래로 잇는 대각선", reflect: (x, y) => [y, x], side: (x, y) => Math.sign(y - x) },
  rise: { name: "왼쪽 아래에서 오른쪽 위로 잇는 대각선", reflect: (x, y) => [last - y, last - x], side: (x, y) => Math.sign(x + y - last) }
};
const sequence = ["vertical", "horizontal", "fall", "rise", "fall", "vertical", "rise", "horizontal"];
const cells = [];
const axisButtons = [...document.querySelectorAll("#axes button")];
let best = Number(read(bestKey)) || 0;
let muted = read("origami-fold-muted") === "yes";
let audio;
let timer;
let state = { phase: "ready", index: 0, elapsed: 0 };
let puzzles;

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
function seconds(ms) { return (ms / 1000).toFixed(1) + "초"; }
function scored() { return state.elapsed + state.misses * 2000; }
function time() {
  return state.elapsed + (state.phase === "play" ? performance.now() - state.since : 0);
}

function effect(kind) {
  if (muted) return;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    audio ||= new Context();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const length = Math.floor(audio.sampleRate * .19);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const p = i / length;
      data[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * p) * (1 - p);
    }
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = kind === "fold" ? 1500 : 500;
    gain.gain.value = .33;
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start();
  } catch {}
}

function soundLabel() {
  $("sound").textContent = muted ? "소리 켜기" : "음소거";
  $("sound").setAttribute("aria-pressed", String(muted));
}

function newPuzzles() {
  const used = new Set();
  return sequence.map((axis, index) => {
    const fold = folds[axis];
    const sourceSide = index % 2 === 0 ? -1 : 1;
    const options = cells.filter((cell) => fold.side(cell.x, cell.y) === sourceSide &&
      !used.has([axis, cell.x, cell.y].join(":")));
    const { x, y } = options[Math.floor(Math.random() * options.length)];
    used.add([axis, x, y].join(":"));
    const [reflectedX, reflectedY] = fold.reflect(x, y);
    return { axis, fold, source: y * size + x, target: reflectedY * size + reflectedX, sourceSide, guessAxis: index >= 4 };
  });
}

function makeGrid() {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = y * size + x;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cell";
      button.tabIndex = index ? -1 : 0;
      button.addEventListener("click", () => choose(index));
      button.addEventListener("focus", () => {
        cells.forEach((cell) => { cell.button.tabIndex = cell.button === button ? 0 : -1; });
      });
      cells.push({ x, y, index, button });
      $("grid").append(button);
    }
  }
}

function render() {
  const puzzle = puzzles[state.index];
  const hideLine = puzzle.guessAxis && state.phase === "play";
  $("paper").dataset.axis = hideLine ? "none" : puzzle.axis;
  $("axes").hidden = !hideLine;
  for (const button of axisButtons) button.disabled = state.wrongAxes?.has(button.dataset.axis) ?? false;
  $("step").textContent = (state.index + 1) + " / " + sequence.length;
  $("best").textContent = best ? seconds(best) : "기록 없음";
  $("best").title = "실제 시간에 오답 1회당 2초를 더한 기록";
  $("guide").textContent = hideLine ? "별과 마름모가 같은 자리에 포개져야 해요." :
    "길게 그은 점선은 " + puzzle.fold.name + " 접는 선이에요.";
  for (const { x, y, index, button } of cells) {
    const side = puzzle.fold.side(x, y);
    const mark = index === puzzle.source ? "source" : index === state.correct ? "correct" :
      state.wrong?.has(index) ? "wrong" : hideLine && index === puzzle.target ? "target" : "";
    button.dataset.mark = mark;
    button.dataset.side = hideLine ? "" : side === puzzle.sourceSide ? "fold" : side === 0 ? "line" : "";
    button.textContent = { source: "★", correct: "✓", wrong: "×", target: "◆", "": "" }[mark];
    button.disabled = state.phase !== "play" || hideLine;
    button.setAttribute("aria-label", (y + 1) + "행 " + (x + 1) + "열" +
      ({ source: " 별", correct: " 정답", wrong: " 오답", target: " 마름모", "": "" }[mark]));
  }
  updateClock();
}

function updateClock() { $("clock").textContent = seconds(time()); }

function start() {
  puzzles = newPuzzles();
  state = { index: 0, misses: 0, elapsed: 0, phase: "ready", since: 0 };
  $("result").hidden = true;
  $("save-status").textContent = "";
  nextPuzzle(0);
}

function nextPuzzle(index) {
  state.index = index;
  state.phase = "play";
  state.since = performance.now();
  state.wrong = new Set();
  state.wrongAxes = new Set();
  state.correct = null;
  $("action").hidden = true;
  const puzzle = puzzles[index];
  $("status").textContent = puzzle.guessAxis ? "별과 마름모를 포개려면 어느 선을 따라 접어야 할까요?" :
    "별이 닿는 칸을 고르세요. 키보드는 방향키와 Enter로 선택할 수 있어요.";
  render();
  const first = puzzle.guessAxis ? axisButtons[0] : cells[puzzle.source].button;
  first.focus({ preventScroll: true });
  clearInterval(timer);
  timer = setInterval(updateClock, 100);
}

function choose(index) {
  if (state.phase !== "play" || state.wrong.has(index)) return;
  const { source, target, guessAxis } = puzzles[state.index];
  if (guessAxis) return;
  if (index === source) {
    $("status").textContent = "여기서 출발해요. 점선을 건너 반대편을 살펴보세요.";
    return;
  }
  if (index !== target) {
    state.misses++;
    state.wrong.add(index);
    $("status").textContent = "별과 후보 칸이 접는 선에서 같은 거리인지 확인하세요. (+2초)";
    effect("error");
    render();
    return;
  }

  completePuzzle(index);
}

function chooseAxis(axis) {
  if (state.phase !== "play" || state.wrongAxes.has(axis)) return;
  const puzzle = puzzles[state.index];
  if (!puzzle.guessAxis) return;
  if (axis === puzzle.axis) {
    completePuzzle(puzzle.target);
    return;
  }
  state.misses++;
  state.wrongAxes.add(axis);
  $("status").textContent = "두 점 사이를 반으로 가르는 선을 찾아보세요. (+2초)";
  effect("error");
  render();
  axisButtons.find((button) => !button.disabled)?.focus({ preventScroll: true });
}

function completePuzzle(index) {
  state.elapsed = time();
  clearInterval(timer);
  state.correct = index;
  state.phase = state.index === sequence.length - 1 ? "done" : "between";
  effect("fold");
  $("status").textContent = "정답! 종이를 접으면 별과 표시한 칸이 겹쳐요.";
  $("action").textContent = state.phase === "done" ? "한 판 더" : "다음 접기";
  $("action").hidden = false;
  if (state.phase === "done") finish();
  render();
  if (state.phase === "between") $("action").focus({ preventScroll: true });
}

function finish() {
  let note = "";
  if (!best || scored() < best) {
    best = scored();
    note = write(bestKey, String(best)) ? " · 최고 기록 갱신!" : " · 이번 창에서만 최고 기록 유지";
  }
  $("summary").textContent = "최종 " + seconds(scored()) + " · 실제 " + seconds(state.elapsed) +
    " · 오답 " + state.misses + "회 (+2초씩)" + note;
  $("result").hidden = false;
  $("result-title").focus();
  $("result").scrollIntoView({ block: "nearest" });
}

async function certificate() {
  const current = state;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fbf0d9";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = "#785090";
  ctx.lineWidth = 5;
  ctx.strokeRect(55, 55, 970, 1240);
  ctx.textAlign = "center";
  const label = (value, x, y, size) => {
    ctx.fillStyle = "#312147";
    ctx.font = "bold " + size + 'px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(value, x, y, 860);
  };
  label("종이 작업실", 540, 207, 48);
  label("대칭 접기 인증서", 540, 360, 95);
  label("여덟 번의 접기를 모두 맞혔어요", 540, 440, 43);
  ctx.fillStyle = "#eccff1";
  ctx.fillRect(350, 519, 380, 380);
  ctx.beginPath();
  ctx.moveTo(350, 519);
  ctx.lineTo(730, 519);
  ctx.lineTo(730, 899);
  ctx.closePath();
  ctx.fillStyle = "#fffaf1";
  ctx.fill();
  ctx.setLineDash([10, 9]);
  ctx.beginPath();
  ctx.moveTo(350, 519);
  ctx.lineTo(730, 899);
  ctx.stroke();
  ctx.setLineDash([]);
  label("★", 620, 656, 61);
  label("✓", 460, 816, 61);
  label("최종 " + seconds(scored()), 540, 1045, 77);
  label("실제 " + seconds(state.elapsed) + " · 오답 " + state.misses + "회", 540, 1130, 40);
  $("save").disabled = true;
  try {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("PNG encoding failed");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "종이접기-대칭-인증서.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    if (current === state) $("save-status").textContent = "인증서 다운로드를 시작했어요.";
  } catch {
    if (current === state) $("save-status").textContent = "인증서를 만들지 못했어요. 다시 눌러 주세요.";
  } finally {
    $("save").disabled = false;
  }
}

for (const button of axisButtons) button.addEventListener("click", () => chooseAxis(button.dataset.axis));

$("grid").addEventListener("keydown", (event) => {
  const active = cells.find((cell) => cell.button === event.target);
  const offset = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
  if (!active || !offset) return;
  event.preventDefault();
  const x = Math.min(last, Math.max(0, active.x + offset[0]));
  const y = Math.min(last, Math.max(0, active.y + offset[1]));
  cells[y * size + x].button.focus();
});
$("action").addEventListener("click", () => {
  if (state.phase === "between") nextPuzzle(state.index + 1);
  else start();
});
$("sound").addEventListener("click", () => {
  muted = !muted;
  write("origami-fold-muted", muted ? "yes" : "no");
  soundLabel();
  if (!muted) effect("fold");
});
$("save").addEventListener("click", certificate);
makeGrid();
puzzles = newPuzzles();
soundLabel();
render();
