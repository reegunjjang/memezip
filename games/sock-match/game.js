"use strict";

const $ = (id) => document.getElementById(id);
const socks = [
  ["●", "물방울", "#7ed9ec"], ["◆", "마름모", "#ffd371"], ["▲", "산", "#ff9da8"],
  ["✚", "십자", "#c2aff6"], ["★", "별", "#b2e4a0"], ["☾", "달", "#ffc39a"]
];
const bestKey = "sock-match-best";
let best = Number(read(bestKey)) || 0;
let muted = read("sock-match-muted") === "yes";
let audio;
let timer;
let cards = [];
let started = 0;
let elapsed = 0;
let misses = 0;
let pairs = 0;
let first = null;
let pending = false;
let phase = "ready";
let savedRun = 0;

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
function seconds(ms) { return (ms / 1000).toFixed(1) + "초"; }

function effect(kind) {
  if (muted) return;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    audio ||= new Context();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const at = audio.currentTime;
    const voice = audio.createOscillator();
    const gain = audio.createGain();
    voice.type = kind === "miss" ? "triangle" : "sine";
    voice.frequency.setValueAtTime({ flip: 240, pair: 420, miss: 170 }[kind], at);
    voice.frequency.exponentialRampToValueAtTime({ flip: 140, pair: 740, miss: 95 }[kind], at + .12);
    gain.gain.setValueAtTime(.11, at);
    gain.gain.exponentialRampToValueAtTime(.001, at + .15);
    voice.connect(gain).connect(audio.destination);
    voice.start(at);
    voice.stop(at + .16);
  } catch {}
}

function soundLabel() {
  $("sound").setAttribute("aria-pressed", String(muted));
  $("sound").textContent = muted ? "소리 켜기" : "음소거";
}

function shuffle(values) {
  for (let index = values.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [values[index], values[other]] = [values[other], values[index]];
  }
  return values;
}

function drawCard(card) {
  const [glyph, name, color] = socks[card.kind];
  const shown = card.face !== "back";
  card.button.dataset.face = card.face;
  card.button.setAttribute("aria-label", (card.index + 1) + "번 빨랫감" +
    (shown ? " " + name + " 양말" : "") + (card.face === "done" ? " 짝 완료" : ""));
  card.button.setAttribute("aria-disabled", String(card.face !== "back"));
  card.sock.hidden = !shown;
  card.sock.textContent = glyph;
  card.sock.style.setProperty("--sock", color);
}

function makeBoard(play) {
  const order = play ? shuffle([...socks.keys(), ...socks.keys()]) : [...socks.keys(), ...socks.keys()];
  cards = order.map((kind, index) => {
    const button = document.createElement("button");
    button.className = "tile";
    button.type = "button";
    button.disabled = !play;
    const sock = document.createElement("span");
    sock.className = "sock";
    sock.setAttribute("aria-hidden", "true");
    button.append(sock);
    const card = { kind, index, button, sock, face: "back" };
    button.addEventListener("click", () => flip(card));
    drawCard(card);
    return card;
  });
  $("board").replaceChildren(...cards.map((card) => card.button));
}

function update() {
  $("count").textContent = pairs + " / 6";
  $("clock").textContent = seconds(phase === "play" ? performance.now() - started : elapsed);
  $("best").textContent = best ? seconds(best) : "기록 없음";
}

function start() {
  savedRun++;
  clearInterval(timer);
  misses = 0;
  pairs = 0;
  first = null;
  pending = false;
  phase = "play";
  started = performance.now();
  $("result").hidden = true;
  $("save-status").textContent = "";
  $("start").hidden = true;
  $("status").textContent = "빨랫감 두 개를 골라 무늬를 비교하세요.";
  makeBoard(true);
  cards[0].button.focus({ preventScroll: true });
  timer = setInterval(update, 100);
  update();
}

function flip(card) {
  if (phase !== "play" || pending || card.face !== "back") return;
  card.face = "open";
  drawCard(card);
  if (!first) {
    first = card;
    effect("flip");
    $("status").textContent = socks[card.kind][1] + " 양말과 짝이 될 빨랫감을 고르세요.";
    return;
  }
  const previous = first;
  first = null;
  if (previous.kind === card.kind) {
    previous.face = card.face = "done";
    drawCard(previous);
    drawCard(card);
    pairs++;
    effect("pair");
    if (pairs === socks.length) finish();
    else $("status").textContent = "한 켤레 찾았어요! 남은 짝 " + (6 - pairs) + "켤레.";
    update();
    return;
  }
  misses++;
  pending = true;
  effect("miss");
  $("status").textContent = "다른 무늬예요. 두 자리를 기억하세요. (+2초)";
  setTimeout(() => {
    previous.face = card.face = "back";
    drawCard(previous);
    drawCard(card);
    pending = false;
  }, 560);
}

function finish() {
  elapsed = performance.now() - started;
  phase = "done";
  clearInterval(timer);
  const score = elapsed + misses * 2000;
  let note = "";
  if (!best || score < best) {
    best = score;
    note = write(bestKey, String(best)) ? " · 최고 기록 갱신!" : " · 이번 창에서만 최고 기록 유지";
  }
  $("status").textContent = "양말 여섯 켤레를 모두 찾았어요.";
  $("summary").textContent = "최종 " + seconds(score) + " · 실제 " + seconds(elapsed) + " · 틀린 짝 " + misses + "회 (+2초씩)" + note;
  $("start").textContent = "한 판 더";
  $("start").hidden = false;
  $("result").hidden = false;
  $("result-title").focus();
  $("result").scrollIntoView({ block: "nearest" });
}

async function certificate() {
  const run = savedRun;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#edecf8";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = "#5147a0";
  ctx.lineWidth = 5;
  ctx.strokeRect(55, 55, 970, 1240);
  ctx.textAlign = "center";
  const label = (value, y, size) => {
    ctx.fillStyle = "#252849";
    ctx.font = "bold " + size + 'px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(value, 540, y, 860);
  };
  label("양말 세탁소", 221, 48);
  label("짝 찾기 인증서", 395, 105);
  label("양말 여섯 켤레를 모두 찾았어요", 480, 42);
  socks.forEach(([glyph, , color], index) => {
    const x = 240 + (index % 3) * 300;
    const y = 560 + Math.floor(index / 3) * 135;
    ctx.fillStyle = color;
    ctx.fillRect(x - 74, y, 148, 108);
    ctx.fillStyle = "#252849";
    ctx.font = 'bold 56px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(glyph, x, y + 77);
  });
  label("최종 " + seconds(elapsed + misses * 2000), 1000, 76);
  label("실제 " + seconds(elapsed) + " · 틀린 짝 " + misses + "회", 1090, 38);
  $("save").disabled = true;
  try {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("PNG encoding failed");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "양말-짝-찾기-인증서.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    if (run === savedRun) $("save-status").textContent = "인증서 다운로드를 시작했어요.";
  } catch {
    if (run === savedRun) $("save-status").textContent = "인증서를 만들지 못했어요. 다시 눌러 주세요.";
  } finally {
    $("save").disabled = false;
  }
}

$("sound").addEventListener("click", () => {
  muted = !muted;
  write("sock-match-muted", muted ? "yes" : "no");
  soundLabel();
  if (!muted) effect("pair");
});
$("start").addEventListener("click", start);
$("save").addEventListener("click", certificate);
soundLabel();
makeBoard(false);
update();
