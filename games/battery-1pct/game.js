"use strict";

const levels = [
  { name: "책상 위", hint: "단자 정중앙을 노려요", scene: "desk", time: 6, speed: 0.98, range: 151, aim: 26 },
  { name: "등교 직전", hint: "손이 조금 빨라져요", scene: "morning", time: 5.7, speed: 1.32, range: 163, aim: 23 },
  { name: "불 끈 침대", hint: "손전등이 비추는 곳을 봐요", scene: "bed", time: 5.6, speed: 1.52, range: 156, aim: 22 },
  { name: "출근길 지하철", hint: "폰도 좌우로 흔들려요", scene: "train", time: 5.3, speed: 1.66, range: 169, aim: 21 },
  { name: "막차 급정거", hint: "폰이 크게 흔들려요", scene: "train", time: 5, speed: 1.83, range: 177, aim: 19 },
  { name: "새벽 3시", hint: "손전등이 케이블을 따라가요", scene: "bed", time: 4.7, speed: 2.10, range: 165, aim: 17 },
  { name: "진동 폭주", hint: "단자가 짧게 떨려요", scene: "buzz", time: 4.5, speed: 2.27, range: 176, aim: 16 },
  { name: "책상 밑 멀티탭", hint: "초록 표시의 콘센트에 맞춰요", scene: "strip", time: 4.3, speed: 2.42, range: 180, aim: 15 },
  { name: "발에 걸린 멀티탭", hint: "멀티탭도 좌우로 밀려요", scene: "strip", time: 4, speed: 2.62, range: 183, aim: 14 },
  { name: "마지막 1%", hint: "흔들리는 검은방의 멀티탭", scene: "final", time: 3.7, speed: 2.83, range: 189, aim: 13 },
];

const canvas = document.querySelector("#scene");
const ctx = canvas.getContext("2d");
const ui = Object.fromEntries(
  ["stage", "timer", "best", "meter", "overlay", "overlay-tag", "overlay-title", "overlay-note", "location", "hint", "action", "save", "mute", "status"]
    .map((id) => [id, document.getElementById(id)]),
);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const storage = {
  read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  write(key, value) {
    try { localStorage.setItem(key, value); } catch { /* The current game still works without storage. */ }
  },
};
const bestKey = "battery-1pct-best";
const muteKey = "battery-1pct-muted";
const lime = "#dfff58";
const palette = {
  desk: ["#3b2959", "#624783"], morning: ["#643951", "#9d5a67"],
  bed: ["#34274f", "#4b3a69"], train: ["#253359", "#4b5e91"],
  buzz: ["#522e60", "#814887"], strip: ["#40344c", "#665476"], final: ["#3b303d", "#5c4c68"],
};
let state = "ready";
let index = 0;
let cleared = 0;
let best = Math.max(0, Math.min(10, Number.parseInt(storage.read(bestKey), 10) || 0));
let muted = storage.read(muteKey) === "yes";
let start = 0;
let celebrationStart = 0;
let phase = 0;
let pose = { target: 320, cable: 196, time: 0 };
let raf = 0;
let audioContext;

function rect(x, y, w, h, radius, color, c = ctx) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  c.fill();
}

function line(points, color, width, c = ctx) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (const point of points.slice(1)) c.lineTo(...point);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke();
}

function bolt(x, y, size, color, c = ctx) {
  const points = [[.54, 0], [.09, .55], [.43, .55], [.34, 1], [.91, .39], [.55, .39]];
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([u, v], i) => c[i === 0 ? "moveTo" : "lineTo"](x + u * size, y + v * size));
  c.closePath();
  c.fill();
}

function setSoundLabel() {
  ui.mute.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  ui.mute.setAttribute("aria-pressed", String(muted));
}

function enableSound() {
  if (muted) return;
  try {
    audioContext ||= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  } catch { /* Sound is optional on browsers without Web Audio. */ }
}

function sound(kind) {
  if (muted || audioContext?.state !== "running") return;
  const notes = kind === "win" ? [784, 1047, 1319] : [220, 138];
  notes.forEach((frequency, i) => {
    const startAt = audioContext.currentTime + i * .076;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = kind === "win" ? "sine" : "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.001, startAt);
    gain.gain.exponentialRampToValueAtTime(.17, startAt + .017);
    gain.gain.exponentialRampToValueAtTime(.001, startAt + .25);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + .26);
  });
}

function getPose(time) {
  const level = levels[index];
  let target = 320;
  if (level.scene === "train") target += Math.sin(time * 5 + phase) * (index === 3 ? 25 : 47);
  if (level.scene === "buzz") target += Math.sin(time * 23) * 12 + Math.sin(time * 7) * 17;
  if (index >= 8) target += Math.sin(time * 6 + phase) * (index === 8 ? 32 : 48);
  const swing = Math.sin(time * level.speed * Math.PI + phase);
  const quiver = index >= 6 ? Math.sin(time * 21) * 9 : 0;
  return { target, cable: 320 + swing * level.range + quiver, time };
}

function drawBackground(level, time) {
  const [base, accent] = palette[level.scene];
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 640, 392);
  if (level.scene === "train") {
    rect(19, 24, 602, 178, 20, "#101e37");
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(27, 32, 586, 162, 14);
    ctx.clip();
    for (let i = 0; i < 8; i++) {
      const x = ((i * 104 - time * 230) % 830 + 830) % 830 - 130;
      rect(x, 52 + (i % 3) * 28, 68, 7, 3, accent);
      rect(x + 24, 105 + (i % 2) * 26, 34, 4, 2, "#a4c0f288");
    }
    ctx.restore();
    rect(0, 225, 640, 9, 0, "#9b9ac5");
  } else {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1;
    for (let x = -180; x < 780; x += 40) line([[x, 0], [x + 180, 392]], accent, 1);
    for (let y = 26; y < 392; y += 30) line([[0, y], [640, y]], accent, 1);
  }
  const vignette = ctx.createRadialGradient(320, 190, 105, 320, 190, 370);
  vignette.addColorStop(0, "#140d2000");
  vignette.addColorStop(1, "#120c28bd");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 640, 392);
}

function drawPhone(x, connected) {
  rect(x - 108, 45, 224, 182, 27, "#140f23");
  rect(x - 111, 37, 222, 185, 26, "#bdb0d7");
  rect(x - 106, 41, 212, 176, 23, "#302540");
  rect(x - 94, 52, 188, 144, 16, "#171422");
  rect(x - 19, 60, 38, 7, 4, "#594967");
  rect(x - 26, 91, 49, 24, 6, connected ? lime : "#ff6c88");
  rect(x - 23, 94, 43, 18, 4, "#171422");
  rect(x + 24, 99, 4, 8, 2, connected ? lime : "#ff6c88");
  rect(x - 20, 97, connected ? 37 : 6, 12, 2, connected ? lime : "#ff6c88");
  ctx.fillStyle = connected ? lime : "#ff7893";
  ctx.font = "900 48px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(connected ? "⚡" : "1%", x, 168);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) rect(x + side * (33 + i * 7) - 1.5, 207, 3, 3, 1, "#a79ab7");
  }
  rect(x - 20, 202, 40, 14, 5, lime);
  rect(x - 16, 205, 32, 8, 3, "#191624");
}

function drawStrip(x, connected) {
  rect(x - 141, 95, 286, 142, 24, "#191326");
  rect(x - 144, 85, 288, 146, 24, "#d7c7da");
  rect(x - 136, 93, 272, 130, 18, "#9984ae");
  rect(x - 115, 107, 230, 15, 6, "#302640");
  rect(x - 62, 111, 13, 7, 3, "#ff7893");
  rect(x + 48, 111, 13, 7, 3, connected ? lime : "#5b476d");
  for (const offset of [-84, 0, 84]) {
    rect(x + offset - 29, 135, 58, 64, 27, offset === 0 ? lime : "#665477");
    rect(x + offset - 24, 140, 48, 54, 23, "#332941");
    rect(x + offset - 13, 160, 8, 14, 3, "#161122");
    rect(x + offset + 5, 160, 8, 14, 3, "#161122");
  }
  bolt(x - 7, 204, 14, lime);
}

function drawCable(x, y, strip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 49);
  ctx.bezierCurveTo(-9, 108, 58, 126, 64, 188);
  ctx.strokeStyle = "#161127";
  ctx.lineWidth = 16;
  ctx.stroke();
  ctx.strokeStyle = "#a38bd5";
  ctx.lineWidth = 8;
  ctx.stroke();
  rect(-11, 49, 22, 29, 6, "#342849");
  rect(-19, 10, 38, 51, 9, "#191326");
  rect(-15, 11, 30, 45, 7, "#c3aaff");
  rect(-11, 14, 22, 13, 3, "#eee7ff55");
  if (strip) {
    rect(-10, 0, 5, 17, 2, "#f3edf9");
    rect(5, 0, 5, 17, 2, "#f3edf9");
  } else {
    rect(-12, 0, 24, 15, 5, "#f3edf9");
    rect(-8, 4, 16, 4, 2, "#705d8b");
  }
  rect(16, 42, 74, 46, 22, "#281b38");
  rect(12, 37, 74, 43, 21, "#c37e72");
  rect(52, 53, 82, 35, 15, "#c37e72");
  rect(4, 33, 43, 18, 9, "#e6a495");
  line([[39, 58], [53, 58]], "#9a5a58", 2);
  line([[45, 68], [57, 68]], "#9a5a58", 2);
  rect(106, 54, 85, 37, 8, "#7160b6");
  rect(112, 55, 8, 35, 3, "#9f89de");
  ctx.restore();
}

function draw(time = 0) {
  const level = levels[index];
  const strip = level.scene === "strip" || level.scene === "final";
  const connected = state === "charge" || state === "won";
  const { target, cable } = pose;
  drawBackground(level, pose.time);
  if (strip) drawStrip(target, connected);
  else drawPhone(target, connected);
  if (!connected) {
    const y = 244;
    ctx.save();
    ctx.setLineDash([4, 6]);
    line([[target, 221], [target, y - 5]], "#dfff58a0", 2);
    ctx.restore();
    drawCable(cable, y, strip);
  } else {
    drawCable(target, strip ? 164 : 205, strip);
  }
  if (level.scene === "bed" || level.scene === "final") {
    const lamp = ctx.createRadialGradient(cable * .46 + target * .54, 220, 54, cable * .46 + target * .54, 220, 255);
    lamp.addColorStop(0, "#0e091800");
    lamp.addColorStop(.46, "#0e091836");
    lamp.addColorStop(1, "#0e0918f8");
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, 640, 392);
  }
  if (connected) {
    const progress = reduceMotion ? .5 : Math.min(1, time / 720);
    ctx.save();
    ctx.globalAlpha = state === "won" ? 1 : 1 - progress * .65;
    const spread = 35 + progress * 62;
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const point = (r) => [target + Math.cos(angle) * r, 205 + Math.sin(angle) * r];
      line([point(spread), point(spread + 18)], lime, 4);
    }
    bolt(target - 21, 178, 45, lime);
    ctx.restore();
  }
}

function setOverlay(tag, title, note) {
  ui.overlay.hidden = !title;
  if (!title) return;
  ui["overlay-tag"].textContent = tag;
  ui["overlay-title"].textContent = title;
  ui["overlay-note"].textContent = note;
}

function setTimer(remaining) {
  ui.timer.textContent = `${(Math.ceil(remaining * 10) / 10).toFixed(1)}초`;
  ui.meter.style.transform = `scaleX(${remaining / levels[index].time})`;
}

function updateStage() {
  ui.stage.textContent = `${String(index + 1).padStart(2, "0")} / 10`;
  ui.best.textContent = `${best} / 10`;
  ui.location.textContent = levels[index].name;
  ui.hint.textContent = levels[index].hint;
}

function startLevel() {
  state = "play";
  phase = -(0.7 + Math.random() * .6);
  start = performance.now();
  pose = getPose(0);
  updateStage();
  setTimer(levels[index].time);
  setOverlay("", "", "");
  ui.save.hidden = true;
  ui.action.textContent = "충전기 꽂기";
  ui.status.textContent = `${index + 1}단계 시작`;
  draw();
  raf = requestAnimationFrame(tick);
}

function tick(now) {
  if (state === "play") {
    const elapsed = Math.max(0, (now - start) / 1000);
    const remaining = Math.max(0, levels[index].time - elapsed);
    setTimer(remaining);
    if (!remaining) return fail("배터리 0%", "시간 안에 충전기를 꽂지 못했어요.");
    pose = getPose(elapsed);
    draw();
    raf = requestAnimationFrame(tick);
  } else if (state === "charge") {
    const elapsed = now - celebrationStart;
    if (elapsed >= 390) return showSuccess();
    draw(elapsed);
    raf = requestAnimationFrame(tick);
  }
}

function fail(title, note) {
  cancelAnimationFrame(raf);
  state = "lost";
  sound("miss");
  setOverlay("POWER OFF", title, note);
  ui.action.textContent = "처음부터 다시";
  ui.save.hidden = false;
  ui.status.textContent = `이번 도전 ${cleared} / 10단계 돌파`;
}

function tryPlug() {
  if (performance.now() - start >= levels[index].time * 1000) {
    setTimer(0);
    return fail("배터리 0%", "시간 안에 충전기를 꽂지 못했어요.");
  }
  if (Math.abs(pose.target - pose.cable) > levels[index].aim) {
    return fail("단자를 빗나갔어요", "케이블이 단자 한가운데 올 때 눌러요.");
  }
  cancelAnimationFrame(raf);
  cleared = index + 1;
  if (cleared > best) {
    best = cleared;
    storage.write(bestKey, String(best));
  }
  updateStage();
  state = "charge";
  ui.action.disabled = true;
  ui.action.textContent = "충전 연결!";
  ui.status.textContent = `${cleared}단계 충전 성공`;
  sound("win");
  celebrationStart = performance.now();
  draw();
  raf = requestAnimationFrame(tick);
}

function showSuccess() {
  const won = cleared === levels.length;
  state = won ? "won" : "between";
  setOverlay("CHARGING", won ? "배터리 1% 생존 완료!" : "충전 연결!", won ? "10단계 전부 돌파했어요." : `다음은 ${levels[index + 1].name}.`);
  ui.action.disabled = false;
  ui.action.textContent = won ? "다시 도전" : "다음 단계";
  ui.save.hidden = !won;
}

function activate() {
  enableSound();
  if (state === "play") return tryPlug();
  if (state === "charge") return;
  if (state === "between") {
    index++;
  } else {
    index = 0;
    cleared = 0;
  }
  startLevel();
}

function saveCard() {
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const g = card.getContext("2d");
  const gradient = g.createLinearGradient(0, 0, 1080, 1350);
  gradient.addColorStop(0, "#392451");
  gradient.addColorStop(1, "#181321");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 1080, 1350);
  for (let x = -600; x < 1080; x += 85) line([[x, 0], [x + 600, 1350]], "#ffffff0d", 2, g);
  rect(65, 64, 950, 1222, 42, "#86739d", g);
  rect(68, 67, 944, 1216, 40, "#241a35", g);
  function label(value, y, size, color, weight = 850) {
    g.textAlign = "center";
    g.fillStyle = color;
    g.font = `${weight} ${size}px system-ui, "Noto Sans CJK KR", sans-serif`;
    g.fillText(value, 540, y);
  }
  label("밈집", 157, 29, "#cbb9da");
  label("배터리 1%", 287, 99, "#ff879e", 950);
  label("생존자 인증서", 390, 80, "#fbf6ed", 950);
  rect(392, 476, 284, 128, 25, lime, g);
  rect(401, 485, 266, 110, 17, "#241a35", g);
  rect(683, 515, 17, 48, 5, lime, g);
  bolt(506, 496, 87, lime, g);
  label(`${cleared} / 10`, 833, 170, lime, 950);
  label("이번 도전 돌파 단계", 900, 42, "#fbf6ed");
  line([[164, 999], [916, 999]], "#5c4772", 2, g);
  label(`최고 기록   ${best} / 10`, 1080, 43, "#e1d3eb");
  label("배터리 1% 충전기 꽂기", 1192, 30, "#cbb9da");
  card.toBlob((blob) => {
    if (!blob) {
      ui.status.textContent = "인증서를 만드는 데 실패했어요. 다시 눌러 주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "battery-1pct-certificate.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    ui.status.textContent = "인증서 PNG 저장을 요청했어요.";
  }, "image/png");
}

ui.mute.addEventListener("click", () => {
  muted = !muted;
  storage.write(muteKey, muted ? "yes" : "no");
  setSoundLabel();
  enableSound();
});
ui.action.addEventListener("click", activate);
ui.save.addEventListener("click", saveCard);
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target === ui.mute || event.target === ui.save) return;
  event.preventDefault();
  if (!event.repeat) activate();
});
setSoundLabel();
updateStage();
setTimer(levels[0].time);
draw();
