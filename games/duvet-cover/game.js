"use strict";

const $ = (id) => document.getElementById(id);
const storageKey = "duvet-cover-best-v1";
const marks = [
  { glyph: "●", name: "동그라미", color: "#faecc0" },
  { glyph: "▲", name: "세모", color: "#f9d4c8" },
  { glyph: "◆", name: "마름모", color: "#e3dfef" },
  { glyph: "✚", name: "십자", color: "#e7efcb" }
];
const corners = ["왼쪽 위", "오른쪽 위", "오른쪽 아래", "왼쪽 아래"];
const rounds = [
  { turns: 0, hint: "같은 무늬의 커버 끈과 이불 끈을 하나씩 누르세요." },
  { turns: 3, hint: "커버를 돌려 양쪽 천의 무늬 위치를 맞추세요." },
  { turns: 2, hint: "커버가 반 바퀴 돌아갔어요. 무늬 위치를 먼저 확인하세요." },
  { turns: 1, hint: "이번에는 끈의 색이 같아요. 무늬로 짝을 찾으세요." },
  { turns: 2, hint: "마지막 라운드! 색이 달라졌어요. 무늬와 위치를 확인하세요." }
];
const buttons = {};
const segments = Array.from(document.querySelectorAll(".progress i"));
let state;
let best = readRecord();
let muted = localRead("duvet-cover-muted") === "true";
let audioContext;
let timer;

function localRead(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function localWrite(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function readRecord() {
  try {
    const record = JSON.parse(localRead(storageKey));
    if (record && Number.isFinite(record.elapsed) && record.elapsed >= 0 &&
      Number.isInteger(record.mistakes) && record.mistakes >= 0) return record;
  } catch {}
  return null;
}

function shuffledMarks() {
  const order = [0, 1, 2, 3];
  for (let index = order.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [order[index], order[swap]] = [order[swap], order[index]];
  }
  return order;
}

function seconds(milliseconds) {
  return (milliseconds / 1000).toFixed(1) + "초";
}

function rated(record) {
  return record.elapsed + record.mistakes * 2000;
}

function elapsed() {
  return state.elapsed + (state.phase === "play" ? performance.now() - state.since : 0);
}

function updateClock() {
  $("clock").textContent = seconds(elapsed());
}

function feedback(message, tone = "") {
  $("feedback").textContent = message;
  $("feedback").dataset.tone = tone;
}

function renderSound() {
  $("sound").textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  $("sound").setAttribute("aria-pressed", String(muted));
  $("sound").setAttribute("aria-label", voicedLabel());
}

function voicedLabel() {
  return "음소거 (" + (muted ? "켜짐" : "꺼짐") + ")";
}

function playSound(kind) {
  if (muted) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audioContext ||= new Audio();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
    const duration = kind === "complete" ? .23 : .1;
    const buffer = audioContext.createBuffer(1, Math.floor(audioContext.sampleRate * duration), audioContext.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index++) {
      const progress = index / samples.length;
      const envelope = Math.sin(Math.PI * progress) * (1 - progress);
      const ripple = kind === "tie" ? 1 - Math.abs(Math.sin(progress * Math.PI * 2)) : 1;
      samples[index] = (Math.random() * 2 - 1) * envelope * ripple;
    }
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = { turn: 550, tie: 1550, error: 270, complete: 1250 }[kind];
    filter.Q.value = .7;
    gain.gain.value = kind === "turn" ? .22 : .38;
    source.connect(filter).connect(gain).connect(audioContext.destination);
    source.start();
  } catch {
    // Silent play remains available when the browser cannot start audio.
  }
}

function setupButtons() {
  for (const side of ["cover", "duvet"]) {
    buttons[side] = corners.map((_, position) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "corner";
      button.dataset.position = position;
      button.addEventListener("click", () => selectCorner(side, position));
      $(side).append(button);
      return button;
    });
  }
}

function markAt(side, position) {
  const offset = side === "cover" ? state.turns : 0;
  return state.order[(position - offset + 4) % 4];
}

function renderBoards() {
  for (const side of ["cover", "duvet"]) {
    buttons[side].forEach((button, position) => {
      const mark = markAt(side, position);
      const tied = state.tied.has(mark);
      const selected = state.selection?.side === side && state.selection.position === position;
      const colorIndex = state.round === 4 && side === "cover" ? (mark + 1) % 4 : mark;
      const color = state.round === 3 ? "#fff8e7" : marks[colorIndex].color;
      button.style.setProperty("--patch", color);
      button.textContent = tied ? "✓" : marks[mark].glyph;
      button.disabled = state.phase !== "play" || tied;
      button.dataset.tied = tied;
      button.dataset.wrong = state.wrong?.side === side && state.wrong.position === position;
      button.setAttribute("aria-pressed", String(selected));
      button.setAttribute("aria-label", (side === "cover" ? "커버 " : "이불 ") + corners[position] +
        " " + marks[mark].name + (tied ? " 매듭 완료" : ""));
    });
  }
}

function render() {
  $("round").textContent = (state.round + 1) + " / 5";
  $("ties").textContent = (state.round * 4 + state.tied.size) + " / 20";
  $("best").textContent = best ? seconds(rated(best)) : "기록 없음";
  $("best").title = "실제 시간에 헛매듭 1회당 2초를 더한 기록";
  $("rotate").disabled = state.phase !== "play" || state.tied.size > 0;
  $("action").hidden = state.phase === "play" || state.phase === "done";
  $("action").textContent = state.phase === "between" ? "다음 라운드" : "시작하기";
  segments.forEach((segment, index) => {
    segment.classList.toggle("complete", index < state.round || (index === state.round && state.tied.size === 4));
    segment.classList.toggle("active", index === state.round);
  });
  renderBoards();
  updateClock();
}

function startGame() {
  state = {
    round: 0, order: shuffledMarks(), turns: 0, tied: new Set(), selection: null,
    wrong: null, elapsed: 0, mistakes: 0, since: 0, phase: "ready", saving: false
  };
  $("result").hidden = true;
  $("game").hidden = false;
  startRound(0);
  $("game").scrollIntoView({ block: "nearest" });
}

function startRound(index) {
  state.round = index;
  state.order = shuffledMarks();
  state.turns = rounds[index].turns;
  state.tied.clear();
  state.selection = null;
  state.wrong = null;
  state.phase = "play";
  state.since = performance.now();
  feedback(rounds[index].hint);
  render();
  buttons.cover[0].focus({ preventScroll: true });
  clearInterval(timer);
  timer = setInterval(updateClock, 100);
}

function rotateCover() {
  if (state.phase !== "play" || state.tied.size) return;
  state.turns = (state.turns + 1) % 4;
  state.selection = null;
  state.wrong = null;
  feedback(state.turns ? "커버를 90° 돌렸어요." : "무늬 위치가 맞았어요. 이제 끈을 묶으세요.");
  playSound("turn");
  renderBoards();
}

function selectCorner(side, position) {
  if (state.phase !== "play" || state.tied.has(markAt(side, position))) return;
  const previous = state.selection;
  state.wrong = null;
  if (!previous || previous.side === side) {
    const repeated = previous?.position === position;
    state.selection = repeated ? null : { side, position };
    feedback(repeated ? "끈 선택을 풀었어요." :
      marks[markAt(side, position)].name + " 끈을 잡았어요. 반대쪽 천에서 짝을 누르세요.");
    renderBoards();
    return;
  }

  const candidate = markAt(side, position);
  const sameMark = candidate === markAt(previous.side, previous.position);
  const samePosition = position === previous.position;
  state.selection = null;

  if (!sameMark || !samePosition) {
    state.mistakes++;
    state.wrong = { side, position };
    const message = sameMark ? "무늬는 맞지만 위치가 달라요. 커버를 돌리세요." : "무늬가 달라요. 같은 무늬의 끈을 찾으세요.";
    feedback(message + " (+2초)", "mistake");
    playSound("error");
    renderBoards();
    return;
  }

  state.tied.add(candidate);
  if (state.tied.size === 4) {
    endRound();
    return;
  }

  feedback("매듭 완료! 이 라운드에 " + (4 - state.tied.size) + "개 남았어요.");
  playSound("tie");
  render();
  const next = buttons.cover.find((button) => !button.disabled);
  next.focus({ preventScroll: true });
}

function endRound() {
  state.elapsed = elapsed();
  clearInterval(timer);
  playSound("complete");
  if (state.round < rounds.length - 1) {
    state.phase = "between";
    feedback("네 귀퉁이 완성! 다음 라운드에서 새 커버를 정리하세요.");
    render();
    $("action").focus({ preventScroll: true });
    return;
  }
  state.phase = "done";
  finishGame();
}

function finishGame() {
  const record = { elapsed: state.elapsed, mistakes: state.mistakes };
  let note = "";
  if (!best || rated(record) < rated(best)) {
    best = record;
    note = localWrite(storageKey, JSON.stringify(record)) ? " · 최고 기록 갱신!" : " · 이번 창에서만 최고 기록 유지";
  }
  render();
  feedback("5라운드 완료");
  $("result-stats").textContent = "최종 " + seconds(rated(record)) + " · 실제 " + seconds(record.elapsed) +
    " · 헛매듭 " + record.mistakes + "회 (+2초씩)" + note;
  $("download-status").textContent = "";
  $("result").hidden = false;
  $("result-title").focus();
  $("result").scrollIntoView({ block: "nearest" });
}

function paintCertificate(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f5f1e7";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = "#879a7e";
  ctx.lineWidth = 3;
  ctx.strokeRect(55, 55, 970, 1240);
  ctx.setLineDash([7, 10]);
  ctx.strokeRect(73, 73, 934, 1204);
  ctx.setLineDash([]);
  ctx.textAlign = "center";
  const write = (text, y, size, color = "#20382d", weight = 800) => {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + 'px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", sans-serif';
    ctx.fillText(text, 540, y, 850);
  };
  ctx.fillStyle = "#243d31";
  ctx.beginPath();
  ctx.arc(540, 238, 73, 0, Math.PI * 2);
  ctx.fill();
  write("✳", 264, 76, "#e9f593");
  write("이불 정리실", 385, 35, "#4d6256");
  write("네 귀퉁이 완성", 495, 103);
  write("이불 커버 매듭 인증서", 565, 52, "#426348");
  ctx.fillStyle = "#dce7c9";
  ctx.fillRect(125, 652, 830, 222);
  write("최종 기록", 723, 34);
  write(seconds(rated(state)), 823, 89);
  write("5라운드 · 20개 매듭 · 헛매듭 " + state.mistakes + "회", 965, 39);
  write("실제 " + seconds(state.elapsed) + "  /  헛매듭 1회당 +2초", 1033, 31, "#4d6256", 500);
  marks.forEach((mark, index) => {
    const x = 360 + index * 120;
    ctx.fillStyle = mark.color;
    ctx.fillRect(x - 36, 1110, 72, 72);
    ctx.fillStyle = "#20382d";
    ctx.font = 'bold 42px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(mark.glyph, x, 1161);
  });
}

async function saveCertificate() {
  if (state.phase !== "done" || state.saving) return;
  const current = state;
  current.saving = true;
  $("certificate").disabled = true;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    paintCertificate(canvas);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("PNG encoding failed");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "이불-커버-매듭-인증서.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    if (current === state) $("download-status").textContent = "인증서 다운로드를 시작했어요.";
  } catch {
    if (current === state) $("download-status").textContent = "인증서를 만들지 못했어요. 다시 눌러 주세요.";
  } finally {
    current.saving = false;
    $("certificate").disabled = false;
  }
}

$("action").addEventListener("click", () => {
  if (state.phase === "ready") startGame();
  else if (state.phase === "between") startRound(state.round + 1);
});
$("rotate").addEventListener("click", rotateCover);
$("replay").addEventListener("click", startGame);
$("certificate").addEventListener("click", saveCertificate);
$("sound").addEventListener("click", () => {
  muted = !muted;
  localWrite("duvet-cover-muted", String(muted));
  renderSound();
  if (!muted) playSound("tie");
});
document.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "r" && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) {
    rotateCover();
  }
});

setupButtons();
state = {
  round: 0, order: [0, 1, 2, 3], turns: 0, tied: new Set(), selection: null,
  wrong: null, elapsed: 0, mistakes: 0, since: 0, phase: "ready", saving: false
};
renderSound();
render();
