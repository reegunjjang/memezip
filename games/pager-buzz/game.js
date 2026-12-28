"use strict";

const get = (id) => document.getElementById(id);
const scene = get("scene");
const action = get("action");
const sound = get("sound");
const totalRounds = 7;
const windowMs = 1000;
const recordKey = "pager-buzz.record";
const muteKey = "pager-buzz.muted";

function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The game still works if the browser blocks local storage.
  }
}

let best = load(recordKey, null);
let muted = load(muteKey, false) === true;
let audio;
let gain;
let noise;
let timer;
let phase = "idle";
let round = 0;
let times = [];
let mistakes = 0;
let cueTime = 0;
let tapped = false;
let finalResult;

function updateSound() {
  sound.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  sound.setAttribute("aria-label", muted ? "음소거 해제" : "음소거");
  sound.setAttribute("aria-pressed", String(muted));
  if (gain) gain.gain.setValueAtTime(muted ? 0 : 0.32, audio.currentTime);
}

function unlockAudio() {
  if (muted) return;
  try {
    if (!audio) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audio = new Audio();
      gain = audio.createGain();
      gain.connect(audio.destination);
      noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      updateSound();
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {
    // Text and motion also signal every playable cue.
  }
}

function play(kind) {
  if (muted || audio?.state !== "running") return;
  const now = audio.currentTime;
  const voices = {
    other: [[178, 110, 0, .14, "triangle", .3], [160, 95, .19, .12, "triangle", .22]],
    phone: [[880, 880, 0, .09, "sine", .35], [1175, 1175, .11, .13, "sine", .28]],
    caught: [[470, 230, 0, .095, "triangle", .36], [970, 560, .055, .07, "sine", .22]],
    drop: [[132, 48, 0, .24, "triangle", .42], [60, 43, .16, .16, "sine", .23]],
    finish: [[523, 523, 0, .14, "sine", .32], [659, 659, .12, .17, "sine", .28], [784, 784, .25, .28, "sine", .25]]
  };
  if (kind === "real") {
    const motor = audio.createBufferSource();
    const band = audio.createBiquadFilter();
    const envelope = audio.createGain();
    motor.buffer = noise;
    band.type = "bandpass";
    band.frequency.value = 340;
    band.Q.value = .9;
    motor.connect(band).connect(envelope).connect(gain);
    envelope.gain.setValueAtTime(.001, now);
    for (let i = 0; i < 5; i++) {
      envelope.gain.linearRampToValueAtTime(.53, now + i * .1 + .018);
      envelope.gain.exponentialRampToValueAtTime(.012, now + i * .1 + .092);
    }
    motor.start(now);
    motor.stop(now + .5);
    activeBuzz = motor;
    motor.onended = () => {
      if (activeBuzz === motor) activeBuzz = null;
    };
    return;
  }
  for (const [from, to, delay, duration, wave, volume] of voices[kind]) {
    const osc = audio.createOscillator();
    const envelope = audio.createGain();
    const start = now + delay;
    osc.type = wave;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + duration);
    envelope.gain.setValueAtTime(.001, start);
    envelope.gain.linearRampToValueAtTime(volume, start + .008);
    envelope.gain.exponentialRampToValueAtTime(.001, start + duration);
    osc.connect(envelope).connect(gain);
    osc.start(start);
    osc.stop(start + duration);
  }
}

let activeBuzz = null;
function updateHud() {
  get("round").textContent = (round || "–") + " / " + totalRounds;
  get("caught").textContent = times.length;
  get("best").textContent = best ? best.score.toLocaleString("ko-KR") + "점" : "–";
}

function show(next, title, hint) {
  if (phase === "real" && activeBuzz) {
    activeBuzz.stop();
    activeBuzz = null;
  }
  phase = next;
  scene.dataset.phase = next;
  get("cue").textContent = title;
  get("hint").textContent = hint;
  tapped = false;
}

function after(delay, callback) {
  clearTimeout(timer);
  timer = setTimeout(callback, delay);
}

function start() {
  clearTimeout(timer);
  unlockAudio();
  round = 0;
  times = [];
  mistakes = 0;
  finalResult = null;
  get("results").hidden = true;
  get("downloadStatus").hidden = true;
  action.textContent = "낚아채기";
  nextRound();
}

function nextRound() {
  round++;
  updateHud();
  // Every round includes a decoy. A second decoy can come before the real bell in later rounds.
  const first = Math.random() < .5 ? "other" : "phone";
  const decoys = [first];
  if (round >= 4 && Math.random() < .6) decoys.push(first === "other" ? "phone" : "other");
  waitForCue(decoys, 1350 + Math.random() * 600);
}

function waitForCue(decoys, delay) {
  show("wait", "카페가 조용합니다", "내 벨이 울리면 버튼을 누르세요.");
  after(delay, () => {
    const fake = decoys.shift();
    if (!fake) {
      cueTime = performance.now();
      show("real", "드르륵! 내 벨이다!", "테이블 끝에 닿기 전에 낚아채세요!");
      play("real");
      after(windowMs, drop);
      return;
    }
    show(fake, fake === "other" ? "드르륵… 옆 테이블 벨" : "띵동… 휴대폰 알림", "이 알림은 흘려보내세요.");
    play(fake);
    after(550, () => waitForCue(decoys, 850 + Math.random() * 800));
  });
}

function endRound() {
  after(800, round === totalRounds ? finish : nextRound);
}

function drop() {
  show("drop", "앗, 바닥으로!", "1초가 지났어요.");
  play("drop");
  endRound();
}

function grab() {
  if (phase === "idle" || phase === "finish") {
    start();
    return;
  }
  if (phase === "real") {
    const elapsed = performance.now() - cueTime;
    if (elapsed >= windowMs) {
      drop();
      return;
    }
    const ms = Math.round(elapsed);
    times.push(ms);
    scene.style.setProperty("--catch-position", (29 + elapsed / windowMs * 55) + "%");
    show("caught", "턱! 잡았다", ms + "ms 만에 낚아챘어요.");
    updateHud();
    play("caught");
    endRound();
    return;
  }
  if (["wait", "other", "phone"].includes(phase) && !tapped) {
    tapped = true;
    mistakes++;
    get("hint").textContent = phase === "wait" ? "너무 빨랐어요. 성급한 터치 −150점." : "페이크에 속았어요. −150점.";
  }
}

function finish() {
  const count = times.length;
  const score = Math.max(0, times.reduce((sum, ms) => sum + 1200 - ms, 0) - mistakes * 150);
  const fastest = count ? Math.min(...times) : null;
  finalResult = { count, score, fastest, mistakes };
  const newBest = !best || score > best.score;
  if (newBest) {
    best = finalResult;
    save(recordKey, best);
  }
  updateHud();
  show("finish", count === totalRounds ? "진동벨 구조 완료!" : "카페 영업 종료", newBest ? "최고 기록을 저장했어요." : "한 잔 더? 바로 재도전할 수 있어요.");
  get("stats").textContent = score.toLocaleString("ko-KR") + "점 · " + count + "/7 성공 · 오입력 " + mistakes + "회" +
    (fastest === null ? "" : " · 최고 반응 " + fastest + "ms");
  get("results").hidden = false;
  action.textContent = "바로 재도전";
  play("finish");
}

function downloadCertificate() {
  if (!finalResult) return;
  const { score, count, mistakes, fastest } = finalResult;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const ink = "#20342a";
  const cream = "#f5ebd3";
  const orange = "#f9a060";
  const label = (value, y, size, weight = 700, color = ink) => {
    ctx.font = weight + " " + size + 'px system-ui, "Noto Sans CJK KR", sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.fillText(value, 540, y);
  };
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = cream;
  ctx.fillRect(66, 60, 948, 1230);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(91, 85, 898, 1180);
  for (const x of [66, 1014]) {
    for (let y = 140; y < 1250; y += 78) {
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  label("카페 주문표  № 07", 187, 33);
  label("진동벨 구조 인증서", 302, 72, 900);
  label("테이블 끝에서 기록한 7라운드", 370, 33, 600);
  ctx.save();
  ctx.translate(540, 515);
  ctx.rotate(-.15);
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.roundRect(-90, -65, 180, 130, 22);
  ctx.fill();
  ctx.fillStyle = orange;
  ctx.fillRect(-62, -43, 23, 11);
  ctx.font = "800 40px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = cream;
  ctx.fillText("내 벨", 0, 27);
  ctx.restore();
  label(score.toLocaleString("ko-KR") + "점", 775, 115, 900);
  label(count + " / 7  구조 성공", 866, 49, 800);
  label(fastest === null ? "최고 반응 —" : "최고 반응 " + fastest + "ms", 954, 38);
  label("오입력 " + mistakes + "회", 1010, 34, 600);
  ctx.fillStyle = orange;
  ctx.fillRect(265, 1080, 550, 3);
  label("벨 낚아채기", 1171, 50, 900);
  const status = get("downloadStatus");
  status.hidden = true;
  canvas.toBlob((blob) => {
    if (!blob) {
      status.hidden = false;
      status.textContent = "인증서를 만들지 못했어요. 저장 버튼을 다시 눌러 주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "pager-buzz-certificate.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, "image/png");
}

action.addEventListener("click", grab);
sound.addEventListener("click", () => {
  muted = !muted;
  save(muteKey, muted);
  updateSound();
  unlockAudio();
});
get("download").addEventListener("click", downloadCertificate);
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest("button:not(#action), a, input, textarea, select, [contenteditable]")) return;
  event.preventDefault();
  if (!event.repeat) grab();
});

updateHud();
updateSound();
