"use strict";
const $ = id => document.getElementById(id);
const SNACKS = [
  { icon: "🍮", name: "푸딩", pts: 100, desc: "가볍다. 돌아가는 길 평소대로", speed: 1, zone: 1 },
  { icon: "🍖", name: "족발 접시", pts: 250, desc: "랩이 바스락! 바늘이 빨라짐", speed: 1.3, zone: 1 },
  { icon: "🍉", name: "수박 반 통", pts: 400, desc: "무거워서 휘청. 초록 칸이 좁아짐", speed: 1.08, zone: 0.7 }
];
const LIMIT = 60; // 한 밤 제한(초). 화면 시계로는 2:00 → 3:00
const meter = $("meter"), mc = meter.getContext("2d");

const S = {
  mode: "title", night: 1, noise: 0, time: 0, fam: "sleep", famT: 3,
  dir: "go", total: 8, step: 0, shown: 0, creaky: new Set(), foot: 0, anim: 0, cool: 0,
  needle: 0, needleDir: 1, zc: 0.5, zw: 0.14, door: 0, hinge: "g", hingeT: 1, holding: false, squeakT: 0,
  snack: null, woke: false, run: null, nightCreaks: 0, nightPerfects: 0
};
function newRun() { return { cleared: 0, creaks: 0, steps: 0, perfects: 0, silent: 0, score: 0, loot: [] }; }

function loadBest() {
  try { return Object.assign({ night: 0, score: 0, grade: "", rank: 0 }, JSON.parse(localStorage.getItem("tiptoe.best") || "{}")); }
  catch (e) { return { night: 0, score: 0, grade: "", rank: 0 }; }
}
function gradeOf(r) {
  const rate = r.steps ? r.creaks / r.steps : 1;
  if (!r.cleared) return { rank: 1, letter: "F", name: "현행범", color: "#8a8f9e", line: "냉장고 근처도 못 가고 가족회의 소집" };
  if (r.creaks === 0) return { rank: 6, letter: "S", name: "무소음 닌자", color: "#c9962b", line: "집 안의 누구도 당신의 존재를 모른다" };
  if (rate <= 0.07) return { rank: 5, letter: "A", name: "고양이 발", color: "#2f9e68", line: "마룻바닥이 당신 편이다" };
  if (rate <= 0.15) return { rank: 4, letter: "B", name: "양말 암살자", color: "#2e79c7", line: "가끔 삐걱, 그래도 배는 채웠다" };
  if (rate <= 0.28) return { rank: 3, letter: "C", name: "삐걱 견습생", color: "#b4641e", line: "내일 아침 '어제 뭔 소리 났지?' 예정" };
  return { rank: 2, letter: "D", name: "마룻바닥 지휘자", color: "#c23b4a", line: "걷는 게 아니라 연주를 하고 다닌다" };
}
function saveBest() {
  const b = loadBest(), r = S.run, g = gradeOf(r);
  const fresh = r.cleared > b.night;
  b.night = Math.max(b.night, r.cleared); b.score = Math.max(b.score, r.score);
  if (r.cleared && g.rank > b.rank) { b.rank = g.rank; b.grade = `${g.letter} ${g.name}`; }
  try { localStorage.setItem("tiptoe.best", JSON.stringify(b)); } catch (e) {}
  return fresh;
}
function showBest() {
  const b = loadBest();
  $("best").textContent = b.night ? `내 기록: ${b.night}번째 밤 돌파 · ${b.grade} · ${b.score.toLocaleString("ko-KR")}점` : "아직 기록 없음. 오늘 밤이 데뷔전.";
}

let toastTimer = 0;
function toast(msg, color = "#fff") {
  const el = $("toast"); el.textContent = msg; el.style.color = color;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.textContent = "", 1000);
}
function overlay(id) { document.querySelectorAll(".overlay").forEach(o => o.classList.toggle("show", o.id === id)); }

const baseSpeed = () => Math.min(1.25, 0.6 + 0.075 * (S.night - 1));
const baseZone = () => Math.max(0.085, 0.15 - 0.009 * (S.night - 1));

function newZone() {
  let w = baseZone() * (S.dir === "back" ? S.snack.zone : 1);
  if (S.creaky.has(S.step)) w *= 0.65;
  S.zw = w; S.zc = 0.18 + Math.random() * 0.64;
}
function startLeg(dir, total) {
  S.dir = dir; S.total = total; S.step = 0; S.shown = 0; S.creaky = new Set();
  for (let i = 1; i < total; i++) if (Math.random() < Math.min(0.4, 0.14 + S.night * 0.03)) S.creaky.add(i);
  S.mode = "walk"; S.cool = 0.3; newZone(); ui();
}
function startNight() {
  Sfx.unlock();
  S.noise = 0; S.time = 0; S.fam = "sleep"; S.famT = 3.2; S.door = 0; S.snack = null; S.woke = false; S.holding = false;
  S.nightCreaks = 0; S.nightPerfects = 0; S.needle = 0; S.needleDir = 1;
  overlay(null); startLeg("go", Math.min(14, 7 + S.night));
  toast(`${S.night}번째 밤. 살금살금…`, "#ffd35a");
}
function startGame() { S.night = 1; S.run = newRun(); startNight(); }

function addNoise(v) {
  S.noise = Math.max(0, Math.min(100, S.noise + v));
  if (S.noise >= 100) gameOver(true);
}

function stepTap() {
  if (S.cool > 0) return;
  S.cool = 0.28; S.foot = 1 - S.foot; S.anim = 0.001;
  if (S.fam === "alert") { // 깨어 있는데 움직임
    S.nightCreaks++; S.run.creaks++; S.run.steps++; Sfx.creak(); toast("들켰다?! 지금은 멈춰!", "#ff6b78");
    return addNoise(45);
  }
  const d = Math.abs(S.needle - S.zc);
  S.run.steps++;
  if (d <= S.zw * 0.4) { S.run.perfects++; S.nightPerfects++; Sfx.perfect(); toast("…(완전 무음)", "#8fffc0"); addNoise(-6); }
  else if (d <= S.zw) { Sfx.soft(); toast("사뿐", "#fff"); addNoise(4); }
  else {
    const masked = S.fam === "snore";
    S.nightCreaks++; S.run.creaks++; Sfx.creak();
    toast(masked ? "삐걱 (코골이에 묻힘)" : "삐 — 걱!", masked ? "#8fd3ff" : "#ff9a5a");
    addNoise((masked ? 11 : 26) + (S.creaky.has(S.step) ? 8 : 0));
    if (S.mode !== "walk") return;
  }
  if (S.dir === "back" && S.snack.speed > 1.2) Sfx.rustle();
  S.step++;
  if (S.step >= S.total) return arrive();
  newZone(); ui();
}

function arrive() {
  if (S.dir === "go") {
    S.mode = "fridge"; S.hinge = "g"; S.hingeT = 1.2; S.holding = false;
    toast("냉장고 도착. 문을 살살…", "#ffd35a"); ui();
  } else nightClear();
}

function openPick() {
  S.mode = "pick"; S.holding = false; ui();
  const box = $("snacks"); box.textContent = "";
  SNACKS.forEach(s => {
    const b = document.createElement("button"); b.type = "button"; b.className = "snack";
    b.innerHTML = `<span>${s.icon}</span><div><b>${s.name}</b><small>${s.desc}</small></div><i>+${s.pts}</i>`;
    b.onclick = () => {
      if (S.mode !== "pick") return;
      S.snack = s; overlay(null); S.famT = Math.max(S.famT, 1.5);
      startLeg("back", Math.min(10, 4 + S.night)); toast(`${s.name} 확보! 방으로 복귀`, "#ffd35a");
    };
    box.appendChild(b);
  });
  overlay("pick");
}

function nightClear() {
  S.mode = "clear";
  const r = S.run, silent = S.nightCreaks === 0;
  const bonus = S.nightPerfects * 10 + (silent ? 200 : 0);
  r.cleared = S.night; r.loot.push(S.snack.icon); r.score += S.snack.pts + bonus; if (silent) r.silent++;
  const fresh = saveBest(); Sfx.win(); ui();
  $("rEyebrow").textContent = fresh ? "🎉 최고 기록 갱신" : "잠입 성공";
  $("rTitle").textContent = `${S.night}번째 밤 돌파 ${S.snack.icon}`;
  $("rBody").textContent = `삐걱 ${S.nightCreaks}번 · 완전 무음 ${S.nightPerfects}걸음\n${silent ? "무소음 보너스 +200! " : ""}누적 ${r.score.toLocaleString("ko-KR")}점\n다음 밤은 바늘이 더 빨라집니다.`;
  resultButtons(false); overlay("result");
}

function gameOver(woke) {
  if (S.mode === "over") return;
  S.mode = "over"; S.woke = woke; S.holding = false; S.noise = woke ? 100 : S.noise;
  Sfx.wake(); toast(woke ? "불 켜졌다!" : "3시! 엄마가 화장실 간다!", "#ff6b78"); ui();
  setTimeout(() => {
    saveBest(); showCert(woke ? "가족이 깼습니다" : "시간 초과", woke ? "“너 지금 몇 시인 줄 알아?”" : "복도에서 딱 마주쳤습니다");
  }, 1400);
}

function resultButtons(cert) {
  $("certImg").hidden = !cert; $("save").hidden = !cert; $("again").hidden = !cert;
  $("next").hidden = cert; $("makeCert").hidden = cert; $("rBody").hidden = cert;
}
let certUrl = "";
function showCert(eyebrow, title) {
  S.mode = "cert";
  const cv = drawCert(Object.assign({ grade: gradeOf(S.run) }, S.run));
  $("rEyebrow").textContent = eyebrow; $("rTitle").textContent = title;
  resultButtons(true); $("certImg").removeAttribute("src"); $("save").removeAttribute("href");
  cv.toBlob(b => {
    if (certUrl) URL.revokeObjectURL(certUrl);
    certUrl = URL.createObjectURL(b);
    $("certImg").src = certUrl; $("save").href = certUrl;
  }, "image/png");
  overlay("result");
}

function ui() {
  const walking = S.mode === "walk", fr = S.mode === "fridge";
  $("hNight").textContent = `${S.night}번째 밤`;
  $("goal").textContent = fr ? "냉장고 문 열기" : S.dir === "go" ? `냉장고까지 ${S.total - S.step}걸음` : `내 방까지 ${S.total - S.step}걸음 ${S.snack.icon}`;
  $("action").textContent = fr ? "🧊 꾹 눌러 문 열기" : "👣 살금… 딛기";
  $("hint").textContent = fr ? "초록·노랑에 누르고, 빨강이면 손 떼기" : "바늘이 초록 칸에 왔을 때 누르세요 (PC는 스페이스바)";
  $("action").setAttribute("aria-disabled", String(!(walking || fr)));
}

function update(dt) {
  if (S.mode !== "walk" && S.mode !== "fridge") return;
  S.time += dt; S.cool -= dt;
  if (S.time >= LIMIT) return gameOver(false);
  // 가족 상태
  S.famT -= dt;
  if (S.famT <= 0) {
    if (S.fam === "warn") { S.fam = "alert"; S.famT = 1 + Math.random() * 0.8; }
    else if (S.fam !== "sleep") { S.fam = "sleep"; S.famT = 1.4 + Math.random() * Math.max(1.2, 3.2 - S.night * 0.25); }
    else if (Math.random() < Math.min(0.65, 0.4 + S.night * 0.04)) { S.fam = "warn"; S.famT = Math.max(0.6, 1 - S.night * 0.04); Sfx.warn(); }
    else { S.fam = "snore"; S.famT = 2.2; Sfx.snore(); }
  }
  if (S.fam !== "alert") addNoise(-3.5 * dt);
  if (S.mode === "walk") {
    const sp = baseSpeed() * (S.dir === "back" ? S.snack.speed : 1);
    S.needle += S.needleDir * sp * dt;
    if (S.needle > 1) { S.needle = 2 - S.needle; S.needleDir = -1; }
    if (S.needle < 0) { S.needle = -S.needle; S.needleDir = 1; }
  } else {
    S.hingeT -= dt;
    if (S.hingeT <= 0) {
      if (S.hinge === "g") { S.hinge = "y"; S.hingeT = 0.42; }
      else if (S.hinge === "y") { S.hinge = "r"; S.hingeT = 0.5 + Math.random() * 0.6; }
      else { S.hinge = "g"; S.hingeT = 0.6 + Math.random() * 0.8; }
    }
    if (S.holding) {
      S.door = Math.min(100, S.door + (S.hinge === "r" ? 16 : 36) * dt);
      const loud = (S.hinge === "r" ? 48 : 0) + (S.fam === "alert" ? 60 : 0);
      if (loud) {
        S.squeakT -= dt;
        if (S.squeakT <= 0) { S.squeakT = 0.5; S.nightCreaks++; S.run.creaks++; S.run.steps++; Sfx.squeak(); toast("끼이익!", "#ff9a5a"); }
        addNoise(loud * (S.fam === "snore" ? 0.45 : 1) * dt);
      } else S.squeakT = 0;
      if (S.mode === "fridge" && S.door >= 100) openPick();
    }
  }
}

function drawMeter() {
  const w = 760, h = 112;
  mc.clearRect(0, 0, w, h);
  mc.fillStyle = "#1b2440"; mc.fillRect(0, 20, w, 72);
  if (S.mode === "fridge") {
    mc.fillStyle = { g: "#3ccf78", y: "#f2c12e", r: "#ff4d5e" }[S.hinge]; mc.fillRect(0, 20, w, 72);
    mc.fillStyle = "rgba(11,16,32,.7)"; mc.fillRect(w * S.door / 100, 20, w, 72);
    mc.fillStyle = "#fff"; mc.font = "900 38px system-ui,sans-serif"; mc.textAlign = "center";
    mc.fillText({ g: "지금 열기", y: "곧 삐걱!", r: "손 떼!" }[S.hinge] + `  ${Math.floor(S.door)}%`, w / 2, 70);
    return;
  }
  const stop = S.fam === "alert";
  mc.fillStyle = stop ? "#6a2330" : "#2f9e62"; mc.fillRect((S.zc - S.zw) * w, 20, S.zw * 2 * w, 72);
  mc.fillStyle = stop ? "#8a2c3c" : "#8fffc0"; mc.fillRect((S.zc - S.zw * 0.4) * w, 20, S.zw * 0.8 * w, 72);
  mc.fillStyle = "#fff"; mc.fillRect(Math.max(0, Math.min(w - 10, S.needle * w - 5)), 6, 10, 100);
  if (stop) { mc.font = "900 40px system-ui,sans-serif"; mc.textAlign = "center"; mc.fillStyle = "#fff"; mc.fillText("✋ 멈춰!", w / 2, 70); }
}

function render(t) {
  Scene.draw(S, t);
  drawMeter();
  const n = Math.round(S.noise);
  $("noiseFill").style.width = n + "%";
  $("noiseFill").style.background = n > 70 ? "#ff4d5e" : n > 40 ? "#f2c12e" : "#5be38b";
  $("noiseNum").textContent = n;
  document.querySelector(".bar").setAttribute("aria-valuenow", n);
  const m = Math.min(60, Math.floor(S.time / LIMIT * 60));
  $("hClock").textContent = m >= 60 ? "새벽 3:00" : `새벽 2:${String(m).padStart(2, "0")}`;
  $("action").classList.toggle("stop", S.fam === "alert" && (S.mode === "walk" || S.mode === "fridge"));
}

let last = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  update(dt);
  S.shown += (S.step - S.shown) * Math.min(1, dt * 10);
  if (S.anim > 0) { S.anim += dt / 0.3; if (S.anim >= 1) S.anim = 0; }
  render(ts / 1000);
  requestAnimationFrame(frame);
}

function press() {
  Sfx.unlock();
  if (S.mode === "walk") stepTap();
  else if (S.mode === "fridge") { if (!S.holding) Sfx.fridge(); S.holding = true; }
  $("action").classList.add("down");
}
function release() { S.holding = false; $("action").classList.remove("down"); }

[$("action"), $("scene")].forEach(el => {
  el.addEventListener("pointerdown", e => { if (e.button > 0) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} press(); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => el.addEventListener(n, release));
});
document.addEventListener("contextmenu", e => { if (e.target.id !== "certImg") e.preventDefault(); });
document.addEventListener("keydown", e => {
  if (e.code !== "Space" && !(e.code === "Enter" && e.target.id === "action")) return;
  // 게임 중이 아니면 포커스된 버튼의 기본 동작을 그대로 둔다
  if (S.mode !== "walk" && S.mode !== "fridge") return;
  if (e.target.id === "mute") return;
  e.preventDefault(); if (!e.repeat) press();
});
document.addEventListener("keyup", e => { if (e.code === "Space" || e.code === "Enter") release(); });
window.addEventListener("blur", release);

$("start").onclick = startGame;
$("again").onclick = startGame;
$("next").onclick = () => { if (S.mode !== "clear") return; S.night++; startNight(); };
$("makeCert").onclick = () => showCert("야식 원정 종료", "배부르게 잠들기");
$("mute").onclick = () => { $("mute").textContent = Sfx.toggle() ? "🔇" : "🔊"; $("mute").blur(); };
$("mute").textContent = Sfx.muted ? "🔇" : "🔊";

S.run = newRun(); showBest();
new ResizeObserver(Scene.resize).observe($("stage"));
Scene.resize();
requestAnimationFrame(frame);
