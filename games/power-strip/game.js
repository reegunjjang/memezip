"use strict";

const plugs = {
  elbow: { name: "L자 플러그", mark: "L", color: "#9a436d", cells: [[0, 0], [1, 0], [0, 1]] },
  fast: { name: "고속 충전기", mark: "⚡", color: "#5038c5", cells: [[0, 0], [1, 0]] },
  slim: { name: "미니 플러그", mark: "··", color: "#267567", cells: [[0, 0]] },
  brick: { name: "노트북 벽돌", mark: "▤", color: "#343147", cells: [[0, 0], [1, 0], [2, 0]] },
  timer: { name: "타이머 콘센트", mark: "◷", color: "#b04f31", cells: [[-1, 0], [0, 0], [1, 0], [0, 1]] },
  offset: { name: "계단형 어댑터", mark: "≋", color: "#38658b", cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  dock: { name: "대형 충전 허브", mark: "•••", color: "#60478d", cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
};

const rounds = [
  { name: "침대 옆 · 6구", cols: 3, pieces: [["elbow", 0], ["fast", 0], ["slim", 0]] },
  { name: "책상 밑 · 6구", cols: 3, pieces: [["brick", 1], ["slim", 0], ["fast", 1]] },
  { name: "공유 책상 · 8구", cols: 4, pieces: [["offset", 1], ["elbow", 0], ["slim", 0]] },
  { name: "주방 구석 · 8구", cols: 4, fixed: [7], pieces: [["timer", 2], ["elbow", 1]] },
  { name: "거실 뒤편 · 8구", cols: 4, pieces: [["dock", 1], ["slim", 0], ["elbow", 2]] },
  { name: "작업실 총정리 · 8구", cols: 4, pieces: [["brick", 1], ["elbow", 0], ["fast", 1]] },
];

const get = (id) => document.getElementById(id);
const ui = Object.fromEntries([
  "game", "play", "result", "result-title", "result-label", "result-time", "download-status",
  "mute", "time", "best", "round-count", "round-name", "progress", "strip", "board",
  "power", "status", "placed-count", "tray", "rotate", "restart", "retry", "download",
].map((id) => [id, get(id)]));

const storage = {
  read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  write(key, value) {
    try { localStorage.setItem(key, value); } catch { /* The current game still works. */ }
  },
};
const bestKey = "memezip.power-strip.best-ms";
const muteKey = "memezip.power-strip.mute";
const savedBest = Number(storage.read(bestKey));
let best = Number.isFinite(savedBest) && savedBest > 0 ? savedBest : 0;
let muted = storage.read(muteKey) === "1";
let roundIndex = 0;
let pieces = [];
let selected = null;
let hover = null;
let drag = null;
let startTime = null;
let finishTime = null;
let timer = null;
let nextRound = null;
let locked = false;
let misses = 0;
let audioContext;
let shapeLayer;
let ghostLayer;

function currentRound() {
  return rounds[roundIndex];
}

function formatTime(ms) {
  const tenths = Math.floor(ms / 100);
  const minutes = String(Math.floor(tenths / 600)).padStart(2, "0");
  const seconds = String(Math.floor(tenths / 10) % 60).padStart(2, "0");
  return minutes + ":" + seconds + "." + tenths % 10;
}

function sound(effect) {
  if (muted || !window.AudioContext) return;
  try {
    audioContext ??= new AudioContext();
    audioContext.resume().catch(() => {});
    const sequences = {
      snap: [[410, 0, .045, "square"], [210, .035, .075, "triangle"]],
      error: [[181, 0, .12, "triangle"]],
      turn: [[530, 0, .045, "sine"]],
      power: [[160, 0, .08, "triangle"], [690, .07, .13, "sine"]],
      complete: [[523, 0, .19, "sine"], [659, .10, .20, "sine"], [784, .20, .24, "sine"], [1047, .31, .29, "triangle"]],
    };
    for (const [hz, offset, duration, type] of sequences[effect]) {
      const start = audioContext.currentTime + offset;
      const wave = audioContext.createOscillator();
      const volume = audioContext.createGain();
      wave.type = type;
      wave.frequency.value = hz;
      volume.gain.setValueAtTime(.001, start);
      volume.gain.exponentialRampToValueAtTime(.13, start + .009);
      volume.gain.exponentialRampToValueAtTime(.001, start + duration);
      wave.connect(volume).connect(audioContext.destination);
      wave.start(start);
      wave.stop(start + duration);
    }
  } catch { /* Audio availability never blocks play. */ }
}

function updateMute() {
  ui.mute.setAttribute("aria-pressed", String(muted));
  ui.mute.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
}

function startClock() {
  if (startTime !== null) return;
  startTime = performance.now();
  timer = setInterval(() => { ui.time.textContent = formatTime(performance.now() - startTime); }, 90);
}

function announce(message, tone = "") {
  ui.status.textContent = message;
  ui.status.dataset.tone = tone;
}

function rotatedCells(piece) {
  return plugs[piece.type].cells.map(([x, y]) => {
    for (let i = 0; i < piece.turn; i++) [x, y] = [-y, x];
    return [x, y];
  });
}

function footprint(piece, socket) {
  const { cols } = currentRound();
  const x = socket % cols;
  const y = Math.floor(socket / cols);
  return rotatedCells(piece).map(([dx, dy]) => [x + dx, y + dy]);
}

function conflict(piece, socket) {
  const { cols, fixed = [] } = currentRound();
  const candidates = footprint(piece, socket);
  if (candidates.some(([x, y]) => x < 0 || x >= cols || y < 0 || y >= 2)) {
    return "어댑터가 멀티탭 밖으로 나가요. 방향을 돌려 보세요.";
  }
  const occupied = new Set(fixed);
  for (const other of pieces) {
    if (other !== piece && other.socket !== null) {
      for (const [x, y] of footprint(other, other.socket)) occupied.add(y * cols + x);
    }
  }
  return candidates.some(([x, y]) => occupied.has(y * cols + x))
    ? "삑! 옆 어댑터에 걸렸어요. 다른 구멍을 골라 보세요."
    : "";
}

function shape(piece, container, cellWidth, cellHeight, centerX, centerY, units, pinButton = false) {
  const cells = rotatedCells(piece);
  const spec = plugs[piece.type];
  container.style.setProperty("--part", spec.color);
  container.style.setProperty("--part-ink", "#fff");
  const position = (element, x, y, width, height) => {
    element.style.left = x + units;
    element.style.top = y + units;
    if (width !== undefined) {
      element.style.width = width + units;
      element.style.height = height + units;
    }
  };
  const inset = units === "%" ? 3 : 1;
  const radius = units === "%" ? "10px" : "4px";
  const has = (x, y) => cells.some(([dx, dy]) => dx === x && dy === y);
  for (const [x, y] of cells) {
    const tile = document.createElement("span");
    tile.className = "tile";
    const sides = [!has(x - 1, y), !has(x, y - 1), !has(x + 1, y), !has(x, y + 1)];
    const [l, t, r, b] = sides.map((edge) => edge ? inset : 0);
    position(tile, centerX + (x - .5) * cellWidth + l, centerY + (y - .5) * cellHeight + t,
      cellWidth - l - r, cellHeight - t - b);
    tile.style.borderRadius = [[0, 1], [1, 2], [2, 3], [3, 0]]
      .map(([a, b]) => sides[a] && sides[b] ? radius : "0").join(" ");
    container.append(tile);
  }
  const pin = document.createElement(pinButton ? "button" : "span");
  pin.className = "pin";
  pin.textContent = spec.mark;
  position(pin, centerX, centerY);
  if (pinButton) {
    pin.type = "button";
    pin.dataset.piece = piece.id;
    pin.setAttribute("aria-label", spec.name + " 빼기");
  }
  container.append(pin);
}

function smallShape(piece, container) {
  const cells = rotatedCells(piece);
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const size = 12;
  const center = (values) => (Math.min(...values) + Math.max(...values)) / 2;
  shape(piece, container, size, size, 28 - center(xs) * size, 18 - center(ys) * size, "px");
}

function gridShape(piece, socket, layer, clickable) {
  const { cols } = currentRound();
  const group = document.createElement("div");
  group.className = "overlay";
  shape(piece, group, 100 / cols, 50, (socket % cols + .5) * 100 / cols,
    (Math.floor(socket / cols) + .5) * 50, "%", clickable);
  layer.append(group);
}

function drawGhost() {
  ghostLayer.replaceChildren();
  ghostLayer.classList.toggle("bad", selected !== null && hover !== null && Boolean(conflict(pieces[selected], hover)));
  if (!locked && selected !== null && hover !== null) gridShape(pieces[selected], hover, ghostLayer, false);
}

function updatePieces() {
  shapeLayer.replaceChildren();
  for (const piece of pieces) {
    const card = ui.tray.children[piece.id];
    card.classList.toggle("installed", piece.socket !== null);
    card.setAttribute("aria-pressed", String(selected === piece.id));
    card.querySelector(".preview").replaceChildren();
    smallShape(piece, card.querySelector(".preview"));
    if (piece.socket !== null) gridShape(piece, piece.socket, shapeLayer, true);
  }
  const filled = pieces.filter((piece) => piece.socket !== null).length;
  const ready = filled === pieces.length;
  ui["placed-count"].textContent = filled + " / " + pieces.length;
  ui.power.classList.toggle("ready", ready);
  ui.power.setAttribute("aria-disabled", String(!ready || locked));
  ui.rotate.disabled = selected === null || locked;
  drawGhost();
}

function buildRound() {
  const { name, cols, pieces: definitions, fixed = [] } = currentRound();
  pieces = definitions.map(([type, turn], id) => ({ id, type, turn, socket: null }));
  selected = hover = null;
  locked = false;
  ui.strip.classList.remove("on");
  ui["round-count"].textContent = "라운드 " + String(roundIndex + 1).padStart(2, "0") + " / 06";
  ui["round-name"].textContent = name;
  ui.progress.replaceChildren(...rounds.map((_, index) => {
    const dot = document.createElement("li");
    if (index < roundIndex) dot.className = "done";
    if (index === roundIndex) {
      dot.className = "current";
      dot.setAttribute("aria-current", "step");
    }
    dot.setAttribute("aria-label", (index + 1) + "라운드");
    return dot;
  }));
  ui.board.style.setProperty("--cols", cols);
  ui.board.replaceChildren();
  for (let i = 0; i < cols * 2; i++) {
    const socket = document.createElement("button");
    socket.type = "button";
    socket.className = "socket";
    socket.dataset.socket = i;
    socket.setAttribute("aria-label", (i + 1) + "번 소켓" + (fixed.includes(i) ? " (고정 플러그)" : ""));
    if (fixed.includes(i)) socket.classList.add("fixed");
    const face = document.createElement("span");
    face.className = "socket-face";
    socket.append(face);
    ui.board.append(socket);
  }
  shapeLayer = document.createElement("div");
  ghostLayer = document.createElement("div");
  shapeLayer.className = "overlay";
  ghostLayer.className = "overlay ghost";
  ghostLayer.setAttribute("aria-hidden", "true");
  ui.board.append(shapeLayer, ghostLayer);
  ui.tray.replaceChildren(...pieces.map((piece) => {
    const button = document.createElement("button");
    button.className = "card";
    button.type = "button";
    button.dataset.piece = piece.id;
    const preview = document.createElement("span");
    preview.className = "preview";
    preview.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.textContent = plugs[piece.type].name;
    button.append(preview, label);
    return button;
  }));
  announce(fixed.length ? "회색 플러그는 고정돼 있어요. 나머지 어댑터를 꽂으세요." : "트레이에서 꽂을 어댑터를 골라 보세요.");
  updatePieces();
}

function selectPiece(id) {
  if (locked) return;
  startClock();
  selected = id;
  updatePieces();
  announce(plugs[pieces[id].type].name + " 선택. 동그란 표시가 꽂히는 위치예요.");
}

function removePiece(id) {
  if (locked) return;
  pieces[id].socket = null;
  selectPiece(id);
  ui.tray.children[id].focus({ preventScroll: true });
}

function place(socket) {
  if (locked) return;
  if (selected === null) {
    announce("트레이에서 어댑터를 먼저 골라 주세요.");
    return;
  }
  const piece = pieces[selected];
  const message = conflict(piece, socket);
  if (message) {
    misses++;
    sound("error");
    announce(message, "error");
    return;
  }
  piece.socket = socket;
  selected = hover = null;
  updatePieces();
  sound("snap");
  announce(pieces.every((plug) => plug.socket !== null) ? "모두 꽂았어요. 왼쪽 전원 스위치를 켜세요!" : "철컥! 다음 어댑터를 골라 주세요.", "success");
}

function rotate() {
  if (selected === null || locked) return;
  const piece = pieces[selected];
  if (piece.socket !== null) {
    piece.socket = null;
    ui.tray.children[piece.id].focus({ preventScroll: true });
  }
  piece.turn = (piece.turn + 1) % 4;
  updatePieces();
  sound("turn");
  announce(plugs[piece.type].name + " · " + piece.turn * 90 + "°");
}

function finish() {
  clearInterval(timer);
  finishTime = Math.max(1, Math.round(performance.now() - startTime));
  const personalBest = !best || finishTime < best;
  if (personalBest) {
    best = finishTime;
    storage.write(bestKey, best);
  }
  ui.best.textContent = formatTime(best);
  ui.time.textContent = formatTime(finishTime);
  ui["result-label"].textContent = personalBest ? "6 / 6 라운드 완료 · 최고 기록" : "6 / 6 라운드 완료";
  ui["result-time"].textContent = formatTime(finishTime) + " · 간섭 " + misses + "회";
  ui.play.hidden = true;
  ui.result.hidden = false;
  ui["result-title"].focus();
  sound("complete");
}

function powerOn() {
  if (locked) return;
  if (pieces.some((piece) => piece.socket === null)) {
    announce("전원을 켜려면 트레이의 어댑터를 모두 꽂아 주세요.");
    return;
  }
  locked = true;
  ui.strip.classList.add("on");
  updatePieces();
  announce("전원 연결 완료!", "success");
  if (roundIndex === rounds.length - 1) {
    finish();
    return;
  }
  sound("power");
  nextRound = setTimeout(() => {
    roundIndex++;
    buildRound();
    if (document.activeElement === ui.power) ui.tray.firstElementChild.focus({ preventScroll: true });
  }, 290);
}

function restart() {
  clearTimeout(nextRound);
  clearInterval(timer);
  endDrag();
  roundIndex = misses = 0;
  startTime = finishTime = null;
  ui.time.textContent = "00:00.0";
  ui["download-status"].textContent = "";
  ui.result.hidden = true;
  ui.play.hidden = false;
  buildRound();
  ui.tray.firstElementChild.focus({ preventScroll: true });
}

function certificate() {
  if (finishTime === null) return;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const font = 'system-ui, "Malgun Gothic", sans-serif';
  function line(text, y, size, color, weight = 750) {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + "px " + font;
    ctx.fillText(text, 540, y);
  }
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = "#4832c7";
  ctx.lineWidth = 4;
  ctx.strokeRect(47, 47, 986, 1256);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(60, 60, 960, 1230);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  line("밈집 생활 퍼즐", 153, 30, "#4832c7");
  line("멀티탭 배치 인증서", 278, 69, "#221e2d", 900);
  line("멀티탭 좁은 구멍에 대형 어댑터 다 꽂기", 358, 31, "#665e70");
  ctx.fillStyle = "#e3dcf7";
  ctx.beginPath();
  ctx.arc(540, 566, 133, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#4832c7";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(540, 566, 112, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#4832c7";
  ctx.beginPath();
  for (const [x, y] of [[555, 482], [492, 570], [534, 570], [517, 641], [591, 545], [549, 545]]) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  line("멀티탭 배치 일등 공신", 779, 54, "#221e2d", 900);
  line(formatTime(finishTime), 903, 100, "#4832c7", 900);
  line("6라운드 완료  ·  간섭 " + misses + "회", 999, 34, "#665e70");
  ctx.strokeStyle = "#c5b9dd";
  ctx.beginPath();
  ctx.moveTo(190, 1095);
  ctx.lineTo(890, 1095);
  ctx.stroke();
  line("빈 구멍의 가능성을 끝까지 믿었습니다.", 1168, 31, "#4832c7");

  canvas.toBlob((blob) => {
    if (!blob) {
      ui["download-status"].textContent = "상장 파일을 만들지 못했어요. 버튼을 다시 눌러 주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "power-strip-certificate.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    ui["download-status"].textContent = "상장 PNG를 준비했어요.";
  }, "image/png");
}

function socketAt(x, y) {
  const hit = document.elementFromPoint(x, y);
  const socket = hit?.closest("[data-socket]");
  if (socket) return Number(socket.dataset.socket);
  const bounds = ui.board.getBoundingClientRect();
  if (x < bounds.left || x >= bounds.right || y < bounds.top || y >= bounds.bottom) return null;
  const { cols } = currentRound();
  return Math.floor((y - bounds.top) * 2 / bounds.height) * cols
    + Math.floor((x - bounds.left) * cols / bounds.width);
}

function endDrag() {
  if (!drag) return;
  drag.preview?.remove();
  if (ui.game.hasPointerCapture(drag.pointer)) ui.game.releasePointerCapture(drag.pointer);
  drag = null;
}

let suppressClick = false;
ui.game.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  const handle = event.target.closest("[data-piece]");
  if (!handle || locked) return;
  drag = { id: Number(handle.dataset.piece), pointer: event.pointerId, x: event.clientX, y: event.clientY };
});
window.addEventListener("pointermove", (event) => {
  if (!drag || drag.pointer !== event.pointerId) {
    if (event.pointerType === "mouse" && !locked && selected !== null) {
      const socket = socketAt(event.clientX, event.clientY);
      if (socket !== hover) {
        hover = socket;
        drawGhost();
      }
    }
    return;
  }
  if (!drag.preview) {
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 7) return;
    ui.game.setPointerCapture(event.pointerId);
    selectPiece(drag.id);
    drag.preview = document.createElement("div");
    drag.preview.className = "drag-shape";
    drag.preview.setAttribute("aria-hidden", "true");
    smallShape(pieces[drag.id], drag.preview);
    document.body.append(drag.preview);
  }
  hover = socketAt(event.clientX, event.clientY);
  drag.preview.hidden = hover !== null;
  drag.preview.style.left = event.clientX - 28 + "px";
  drag.preview.style.top = event.clientY - 18 + "px";
  drawGhost();
});
window.addEventListener("pointerup", (event) => {
  if (!drag || drag.pointer !== event.pointerId) return;
  if (drag.preview) {
    suppressClick = true;
    const socket = socketAt(event.clientX, event.clientY);
    if (socket !== null) place(socket);
    hover = null;
    drawGhost();
  }
  endDrag();
});
window.addEventListener("pointercancel", (event) => {
  if (drag?.pointer !== event.pointerId) return;
  endDrag();
  hover = null;
  drawGhost();
});

ui.game.addEventListener("click", (event) => {
  if (suppressClick && event.detail !== 0) {
    suppressClick = false;
    return;
  }
  const button = event.target.closest("button");
  if (!button || ui.play.hidden) return;
  if (button.dataset.piece !== undefined) {
    const id = Number(button.dataset.piece);
    if (pieces[id].socket !== null) removePiece(id);
    else selectPiece(id);
  } else if (button.dataset.socket !== undefined) {
    place(Number(button.dataset.socket));
  }
});
document.addEventListener("keydown", (event) => {
  if (ui.play.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key.toLowerCase() === "r" && selected !== null && !locked) {
    event.preventDefault();
    rotate();
  }
  if (event.key === "Escape" && selected !== null && !locked) {
    endDrag();
    selected = hover = null;
    updatePieces();
    announce("어댑터 선택을 해제했어요.");
  }
});

ui.mute.addEventListener("click", () => {
  muted = !muted;
  storage.write(muteKey, muted ? "1" : "0");
  updateMute();
  sound("turn");
});
ui.rotate.addEventListener("click", rotate);
ui.power.addEventListener("click", powerOn);
ui.restart.addEventListener("click", restart);
ui.retry.addEventListener("click", restart);
ui.download.addEventListener("click", certificate);

ui.best.textContent = best ? formatTime(best) : "—";
updateMute();
buildRound();
