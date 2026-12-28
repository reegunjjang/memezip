"use strict";

const boxes = [
  { name: "종이 테이프", tip: "첫 상자는 여유 있어요. 가운데를 따라 당겨 보세요.", seconds: 1.24, tolerance: 25, lift: 1.55 },
  { name: "반투명 테이프", tip: "박스가 살짝 가벼워요. 급하게 잡아채면 들려요.", seconds: 1.16, tolerance: 23, lift: 1.45 },
  { name: "보강 테이프", tip: "비스듬하면 금방 찢어져요. 직선으로 당기세요.", seconds: 1.10, tolerance: 19, lift: 1.47 },
  { name: "가벼운 상자", tip: "일정한 속도로 당겨서 상자가 들리지 않게 하세요.", seconds: 1.30, tolerance: 21, lift: 1.30 },
  { name: "마지막 상자", tip: "각도와 속도, 둘 다 끝까지 유지하세요.", seconds: 1.12, tolerance: 17, lift: 1.36 }
];
const recordKey = "tape-peel-best-v1";
const muteKey = "tape-peel-muted-v1";
const $ = (id) => document.getElementById(id);
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

const saved = read(recordKey);
let best = saved !== null && /^(100|[0-9]{1,2})$/.test(saved) ? Number(saved) : null;
let muted = read(muteKey) === "true";
let audio;
let tapeNoise;
let noiseBuffer;
let round = 0;
let results = [];
let pull = null;
let result = null;

function audioReady() {
  const Engine = window.AudioContext || window.webkitAudioContext;
  if (muted || !Engine) return false;
  audio ??= new Engine();
  if (audio.state === "suspended") audio.resume().catch(() => {});
  return true;
}

function startNoise() {
  try {
    if (!audioReady()) return;
    if (!noiseBuffer) {
      noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let scrape = 0;
      for (let i = 0; i < data.length; i++) {
        scrape = .7 * scrape + .3 * (Math.random() * 2 - 1);
        data[i] = scrape * (.35 + .65 * Math.random());
      }
    }
    const source = audio.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2400;
    filter.Q.value = .55;
    const gain = audio.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(audio.destination);
    tapeNoise = { source, filter, gain };
    source.start();
  } catch {
    // Play remains available when audio output cannot start.
  }
}

function moveNoise(pace) {
  if (!tapeNoise || muted) return;
  const time = audio.currentTime;
  tapeNoise.filter.frequency.setTargetAtTime(1050 + 1500 * clamp(pace, 0, 2), time, .025);
  tapeNoise.gain.gain.setTargetAtTime(clamp(pace * .43, 0, .55), time, .03);
}

function stopNoise() {
  if (!tapeNoise) return;
  const time = audio.currentTime;
  tapeNoise.gain.gain.setTargetAtTime(0, time, .021);
  tapeNoise.source.stop(time + .12);
  tapeNoise = null;
}

function accent(success) {
  try {
    if (!audioReady()) return;
    const time = audio.currentTime;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = success ? "triangle" : "sawtooth";
    tone.frequency.setValueAtTime(success ? 410 : 175, time);
    tone.frequency.exponentialRampToValueAtTime(success ? 690 : 54, time + .14);
    gain.gain.setValueAtTime(.08, time);
    gain.gain.exponentialRampToValueAtTime(.001, time + .16);
    tone.connect(gain).connect(audio.destination);
    tone.start(time);
    tone.stop(time + .17);
  } catch {
    // The game does not depend on audio output.
  }
}

function renderSound() {
  $("sound").textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  $("sound").setAttribute("aria-pressed", String(muted));
}

function renderBest() {
  $("best").textContent = best === null ? "—" : `${best}점`;
}

function renderRound() {
  $("box-number").textContent = `상자 ${round + 1} / ${boxes.length}`;
  $("queue").replaceChildren(...boxes.map((_, i) => {
    const cell = document.createElement("span");
    cell.className = i === round ? "active" : i < round ? results[i].success ? "done" : "failed" : "";
    return cell;
  }));
  $("material").textContent = boxes[round].name;
  $("tip").textContent = boxes[round].tip;
  $("status").textContent = "끝까지 놓지 마세요. 점수는 깔끔도 65%, 속도 35%로 계산해요.";
  $("grip").disabled = false;
  $("grip").hidden = false;
  $("next").hidden = true;
  $("carton").classList.remove("is-torn");
  renderPull();
}

function renderPull(current) {
  const progress = current?.progress ?? 0;
  const x = current?.x ?? 0;
  const tear = clamp(current?.tear ?? 0, 0, 1);
  const lift = clamp(current?.lift ?? 0, 0, 1);
  const pace = current?.pace ?? 0;
  $("grip").style.setProperty("--grip-x", `${clamp(x, -64, 64)}px`);
  $("grip").style.setProperty("--grip-y", `${progress * (current?.length ?? 0)}px`);
  $("tape").style.setProperty("--cut", `${progress * 100}%`);
  $("tape").hidden = progress >= 1;
  $("carton").style.setProperty("--raise", `${-lift * 10}px`);
  $("carton").style.setProperty("--tilt", `${lift * 3}deg`);
  $("tear-bar").style.width = `${tear * 100}%`;
  $("lift-bar").style.width = `${lift * 100}%`;
  $("speed-bar").style.width = `${clamp(pace / 2.35, 0, 1) * 100}%`;
  $("tear-text").textContent = `${Math.round(tear * 100)}%`;
  $("lift-text").textContent = `${Math.round(lift * 100)}%`;
  $("speed-text").textContent = !current ? "대기" : pace < .68 ? "느림" : pace > 1.36 ? "빠름" : "적정";
}

function begin(input, x, y) {
  if (pull || results.length > round) return false;
  const box = boxes[round];
  const time = performance.now();
  const length = $("tape").offsetHeight - 1;
  const current = {
    box, length, input, originX: x, originY: y, x: 0, y: 0,
    progress: 0, travelled: 0, pace: 0, tear: 0, lift: 0, untidy: 0,
    time, began: time, moved: time, distanceError: 0, frame: 0, shift: false
  };
  pull = current;
  $("grip").classList.add("held");
  $("status").textContent = "표시선을 따라 아래로 당기세요.";
  startNoise();

  function tick(now) {
    if (current.input === "Space") {
      const velocity = (current.shift ? 1.22 : .87) * length / (box.seconds * 1000);
      sample(current, 0, current.y + velocity * Math.max(0, now - current.time), now);
    } else if (now - current.moved > 125 && current.pace !== 0) {
      current.pace = 0;
      moveNoise(0);
      renderPull(current);
    }
    if (pull === current) current.frame = requestAnimationFrame(tick);
  }

  current.frame = requestAnimationFrame(tick);
  return true;
}

function sample(current, x, y, time) {
  const dx = x - current.x;
  const dy = y - current.y;
  const { box, length } = current;
  const dt = Math.max(8, time - current.time);
  const nextProgress = clamp(y / length, 0, 1);
  const advance = Math.max(0, nextProgress - current.progress);
  const step = Math.hypot(dx, dy) / length;
  const speed = Math.abs(dy) / dt / (length / (box.seconds * 1000));
  const pace = current.travelled === 0 ? speed : current.pace * .58 + speed * .42;
  const lateral = Math.abs(x) / box.tolerance;
  const angle = Math.abs(dx) / Math.max(Math.abs(dy), 2);
  const angleError = Math.max(0, lateral - .36) + Math.max(0, angle - .3) * .67;
  const backtrack = Math.max(0, -dy) / length;
  current.tear += step * angleError * 1.65 + backtrack * 1.9;
  current.lift += advance * Math.max(0, Math.max(speed * .76, pace) - box.lift) * 1.7;
  current.untidy += advance * (lateral * .56 + Math.min(angle, 2) * .20) + backtrack;
  current.distanceError += advance * Math.min(2, Math.abs(1 - pace));
  current.progress = nextProgress;
  current.travelled += advance;
  if (step > 0) current.moved = time;
  Object.assign(current, { x, y, time, pace });
  moveNoise(pace);
  renderPull(current);

  if (current.tear >= 1) end("각도가 벗어나 테이프가 찢어졌어요.");
  else if (current.lift >= 1) end("너무 빠르게 당겨 박스가 들렸어요.");
  else if (nextProgress === 1) end();
}

function end(failure) {
  const current = pull;
  if (!current) return;
  pull = null;
  cancelAnimationFrame(current.frame);
  stopNoise();
  const grip = $("grip");
  grip.classList.remove("held");
  if (typeof current.input === "number" && grip.hasPointerCapture(current.input)) {
    grip.releasePointerCapture(current.input);
  }
  const success = !failure;
  const elapsed = (performance.now() - current.began) / 1000;
  const cleanliness = success ? Math.round(clamp(100 - current.untidy * 76 - current.tear * 57 - current.lift * 25, 0, 100)) : 0;
  const durationError = Math.abs(Math.log(Math.max(elapsed, .05) / current.box.seconds));
  const speedScore = success ? Math.round(clamp(100 - durationError * 34 - current.distanceError * 35, 0, 100)) : 0;
  const score = Math.round(cleanliness * .65 + speedScore * .35);
  results.push({ success, cleanliness, speedScore, score });
  $("carton").classList.toggle("is-torn", Boolean(failure?.includes("찢어")));
  grip.disabled = true;
  grip.hidden = success;
  $("status").textContent = failure || `한 번에 쫙! 깔끔도 ${cleanliness} · 속도 ${speedScore} · ${score}점`;
  $("next").textContent = round === boxes.length - 1 ? "결과 보기" : "다음 상자";
  $("next").hidden = false;
  accent(success);
}

function abandonInput() {
  if (pull) end("손을 놓아 테이프가 끊겼어요.");
}

function handlePointerMove(event) {
  if (pull?.input !== event.pointerId) return;
  const coalesced = event.getCoalescedEvents?.();
  for (const point of coalesced?.length ? coalesced : [event]) {
    if (!pull) break;
    sample(pull, point.clientX - pull.originX, point.clientY - pull.originY, point.timeStamp);
  }
}

const grip = $("grip");
grip.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0 || !begin(event.pointerId, event.clientX, event.clientY)) return;
  grip.setPointerCapture(event.pointerId);
});
grip.addEventListener("pointermove", handlePointerMove);
grip.addEventListener("pointerup", (event) => {
  if (pull?.input !== event.pointerId) return;
  if (event.clientY - pull.originY >= pull.length) handlePointerMove(event);
  abandonInput();
});
grip.addEventListener("pointercancel", (event) => {
  if (pull?.input === event.pointerId) abandonInput();
});
grip.addEventListener("lostpointercapture", (event) => {
  if (pull?.input === event.pointerId) abandonInput();
});
grip.addEventListener("contextmenu", (event) => event.preventDefault());
grip.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    if (!event.repeat && begin("Space", 0, 0)) pull.shift = event.shiftKey;
  } else if (pull?.input === "Space" && event.key === "Shift") pull.shift = true;
});
grip.addEventListener("keyup", (event) => {
  if (pull?.input !== "Space") return;
  if (event.code === "Space") {
    event.preventDefault();
    abandonInput();
  } else if (event.key === "Shift") pull.shift = false;
});
grip.addEventListener("blur", () => {
  if (pull?.input === "Space") abandonInput();
});
window.addEventListener("blur", abandonInput);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) abandonInput();
});

function average(key) {
  return Math.round(results.reduce((total, entry) => total + entry[key], 0) / results.length);
}

function showResult() {
  const score = average("score");
  const passed = results.filter((entry) => entry.success).length;
  result = { score, passed, cleanliness: average("cleanliness"), speed: average("speedScore"), rounds: [...results] };
  let newRecord = "";
  if (best === null || score > best) {
    best = score;
    newRecord = write(recordKey, score) ? "새 최고 기록 · " : "기록 저장 불가 · ";
    renderBest();
  }
  $("score").textContent = `${score}점`;
  $("passed").textContent = `상자 ${boxes.length}개 중 ${passed}개 한 번에 성공`;
  $("score-note").textContent = `${newRecord}깔끔도 ${result.cleanliness} · 속도 ${result.speed}`;
  $("breakdown").replaceChildren(...results.map((entry, i) => {
    const item = document.createElement("li");
    const points = document.createElement("strong");
    points.textContent = entry.success ? `${entry.score}점` : "실패 · 0";
    item.append(`${i + 1}번 상자`, points);
    return item;
  }));
  $("station").hidden = true;
  $("summary").hidden = false;
  $("save-status").hidden = true;
  $("result-title").focus({ preventScroll: true });
}

function certificate(data) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const ink = "#203833";
  const cream = "#f9f6eb";
  const mint = "#c5e5d9";
  const yellow = "#f8dc77";

  function panel(x, y, w, h, radius, color) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function text(value, x, y, size, weight, color = ink) {
    ctx.font = `${weight} ${size}px system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1080, 1350);
  panel(48, 48, 984, 1254, 34, cream);
  panel(79, 79, 922, 292, 18, mint);
  panel(474, 58, 132, 109, 6, yellow);
  text("↯", 540, 114, 64, 900);
  text("밈집 언박싱 센터", 540, 211, 40, 800);
  text("언박싱 장인 인증서", 540, 300, 66, 950);
  text(`${data.score}점`, 540, 488, 126, 950);
  panel(273, 573, 534, 56, 24, yellow);
  text(`상자 ${boxes.length}개 중 ${data.passed}개 한 번에 성공`, 540, 603, 32, 830);
  text(`깔끔도 ${data.cleanliness} · 속도 ${data.speed}`, 540, 678, 36, 800);
  data.rounds.forEach((entry, i) => {
    const y = 747 + i * 79;
    panel(116, y, 848, 59, 12, i % 2 === 0 ? "#e4eadd" : "#eee5d1");
    text(`${i + 1}번 상자`, 245, y + 32, 32, 750);
    text(entry.success ? `${entry.score}점` : "실패 · 0점", 824, y + 32, 31, 850);
  });
  text("택배 박스 테이프 안 끊기고 한 번에 뜯기", 540, 1225, 34, 850);
  return canvas;
}

function downloadCertificate() {
  if (!result) return;
  const button = $("download");
  const feedback = $("save-status");
  button.disabled = true;
  feedback.hidden = true;

  function notify(message) {
    button.disabled = false;
    feedback.hidden = false;
    feedback.textContent = message;
  }

  try {
    certificate(result).toBlob((blob) => {
      if (!blob) {
        notify("인증서 생성에 실패했어요. 다시 시도해 주세요.");
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "언박싱 장인 인증서.png";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      notify("PNG 다운로드를 시작했어요.");
    }, "image/png");
  } catch {
    notify("인증서 생성에 실패했어요. 다시 시도해 주세요.");
  }
}

$("sound").addEventListener("click", () => {
  muted = !muted;
  write(muteKey, String(muted));
  if (muted) stopNoise();
  else accent(true);
  renderSound();
});
$("next").addEventListener("click", () => {
  if (results.length !== round + 1) return;
  round++;
  if (round === boxes.length) showResult();
  else {
    renderRound();
    grip.focus({ preventScroll: true });
  }
});
$("replay").addEventListener("click", () => {
  round = 0;
  results = [];
  result = null;
  $("summary").hidden = true;
  $("station").hidden = false;
  renderRound();
  grip.focus({ preventScroll: true });
});
$("download").addEventListener("click", downloadCertificate);
renderBest();
renderSound();
renderRound();
