"use strict";

const prompts = [
  ["속담", "가는 말이 고와야 오는 말이 곱다"],
  ["일상 밈", "퇴근 오 분 전에는 시계가 멈춘다"],
  ["속담", "티끌 모아 태산"],
  ["일상 밈", "배달이 출발하면 현관 소리에 예민해진다"],
  ["속담", "등잔 밑이 어둡다"],
  ["일상 밈", "눈 감았다 뜨니 알람이 세 개 밀렸다"],
  ["속담", "고래 싸움에 새우 등 터진다"],
  ["일상 밈", "간식은 방금 먹었지만 지금도 들어간다"],
  ["속담", "우물 안 개구리"],
  ["일상 밈", "빨래를 개면 고양이가 다시 펼친다"],
  ["속담", "백지장도 맞들면 낫다"],
  ["일상 밈", "냉장고를 다시 열어도 반찬은 그대로다"],
  ["속담", "하늘의 별 따기"],
  ["일상 밈", "할 일 목록에 목록 쓰기를 넣었다"],
  ["속담", "아는 길도 물어 가라"],
  ["일상 밈", "산책을 나왔는데 빵 봉지가 늘었다"],
];
const seconds = 30;
const storageKey = "korean-speed-type.v1";
const doubleVowels = new Set([9, 10, 11, 14, 15, 16, 19]);
const doubleFinals = new Set([3, 5, 6, 9, 10, 11, 12, 13, 14, 15, 18]);
const get = (id) => document.getElementById(id);
const entry = get("entry");
const fill = get("fill");
const promptNode = get("prompt");
const hint = "띄어쓰기까지 맞으면 다음 문장이 나와요. 끝 글자가 조합 중이면 Enter.";
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(storageKey)) || {};
} catch {}
const store = () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
  } catch {}
};

let playing = false;
let composing = false;
let previous = "";
let index = 0;
let earned = 0;
let attempted = 0;
let mistakes = 0;
let deadline = 0;
let timer = 0;
let commitTimer = 0;
let audioContext;
let report;
let letters = [];
let target = "";

function taps(character) {
  const syllable = character.codePointAt(0) - 0xac00;
  if (syllable < 0 || syllable > 11171) return 1;
  const vowel = Math.floor(syllable / 28) % 21;
  const final = syllable % 28;
  return 2 + Number(doubleVowels.has(vowel)) + Number(final !== 0) + Number(doubleFinals.has(final));
}

function setMetric(id, value, unit) {
  const node = get(id);
  const suffix = document.createElement("small");
  suffix.textContent = unit;
  node.replaceChildren(String(value), suffix);
}

function showBest() {
  get("best").textContent = saved.best ? `${saved.best.speed}타/분 · ${saved.best.accuracy}%` : "—";
}

function showSound() {
  get("sound").textContent = saved.sound ? "효과음 끄기" : "효과음 켜기";
  get("sound").setAttribute("aria-pressed", String(Boolean(saved.sound)));
}

function unlockSound() {
  if (!saved.sound || !window.AudioContext) return;
  audioContext ??= new AudioContext();
  if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
}

function beep(notes) {
  if (!saved.sound || audioContext?.state !== "running") return;
  notes.forEach((frequency, i) => {
    const start = audioContext.currentTime + i * 0.075;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.065, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.12);
  });
}

function showPrompt() {
  const [kind, phrase] = prompts[index % prompts.length];
  target = phrase;
  get("kind").textContent = kind;
  get("count").textContent = `완성 ${index}문장`;
  letters = [];
  const words = target.match(/\S+ ?/g).map((word) => {
    const block = document.createElement("span");
    block.className = "word";
    for (const character of word) {
      const span = document.createElement("span");
      span.textContent = character;
      letters.push(span);
      block.append(span);
    }
    return block;
  });
  promptNode.replaceChildren(...words);
  if (playing) mark("");
}

function mark(value) {
  letters.forEach((letter, i) => {
    letter.className = i < value.length
      ? (value[i] === target[i] ? "correct" : "wrong")
      : (i === value.length ? "current" : "");
  });
}

function prefixTaps(value) {
  let score = 0;
  for (let i = 0; i < value.length && target[i] === value[i]; i++) score += taps(value[i]);
  return score;
}

function accuracy() {
  return attempted ? Math.round(100 * (attempted - mistakes) / attempted) : 0;
}

function refresh() {
  const remaining = Math.max(0, deadline - performance.now());
  setMetric("time", Math.ceil(remaining / 1000), "초");
  fill.style.transform = `scaleX(${remaining / (seconds * 1000)})`;
  const elapsed = Math.max(1000, seconds * 1000 - remaining);
  setMetric("speed", Math.round((earned + prefixTaps(previous)) * 60000 / elapsed), "타/분");
  setMetric("accuracy", accuracy(), "%");
  if (!remaining) finish();
}

function commit() {
  if (!playing || composing) return;
  if (performance.now() >= deadline) {
    refresh();
    return;
  }
  const value = entry.value.normalize("NFC").slice(0, target.length + 12);
  const confirmed = value === target + " " ? target : value;
  let first = 0;
  while (first < confirmed.length && previous[first] === confirmed[first]) first++;
  let suffix = 0;
  while (suffix < confirmed.length - first && suffix < previous.length - first &&
    confirmed.at(-1 - suffix) === previous.at(-1 - suffix)) suffix++;
  for (let i = first; i < confirmed.length - suffix; i++) {
    const count = taps(confirmed[i]);
    attempted += count;
    if (confirmed[i] !== target[i]) mistakes += count;
  }
  previous = confirmed;
  if (confirmed === target) {
    earned += prefixTaps(target);
    previous = "";
    entry.value = "";
    index++;
    entry.setAttribute("aria-invalid", "false");
    get("hint").textContent = hint;
    showPrompt();
    get("announcement").textContent = `${index}문장 완성. 다음 문장. ${target}`;
    beep([660, 880]);
  } else {
    mark(confirmed);
    const wrong = !target.startsWith(confirmed);
    entry.setAttribute("aria-invalid", String(wrong));
    get("hint").textContent = wrong ? "표시된 부분을 고친 뒤 계속 입력하세요." : hint;
  }
  refresh();
}

function start() {
  clearTimeout(commitTimer);
  playing = true;
  composing = false;
  previous = "";
  index = earned = attempted = mistakes = 0;
  get("result").hidden = true;
  get("play").hidden = false;
  get("start").hidden = true;
  get("download-status").textContent = "";
  get("hint").textContent = hint;
  document.body.classList.add("playing");
  entry.hidden = entry.disabled = false;
  entry.setAttribute("aria-invalid", "false");
  entry.value = "";
  showPrompt();
  get("announcement").textContent = `30초 도전 시작. ${target}`;
  entry.focus({ preventScroll: true });
  unlockSound();
  beep([440, 660]);
  deadline = performance.now() + seconds * 1000;
  refresh();
  timer = setInterval(refresh, 100);
}

function finish() {
  if (!playing) return;
  playing = false;
  clearInterval(timer);
  clearTimeout(commitTimer);
  const speed = (earned + prefixTaps(previous)) * (60 / seconds);
  report = { speed, accuracy: accuracy(), lines: index, date: new Date().toLocaleDateString("ko-KR") };
  const record = speed > 0 && (!saved.best || speed > saved.best.speed ||
    (speed === saved.best.speed && report.accuracy > saved.best.accuracy));
  if (record) {
    saved.best = report;
    store();
  }
  showBest();
  beep([523, 659, 784]);
  document.body.classList.remove("playing");
  entry.disabled = true;
  get("play").hidden = true;
  get("result").hidden = false;
  get("record-badge").textContent = record ? "최고 기록 경신" : "검정 완료";
  get("result-line").textContent = `${report.speed}타/분 · 정확도 ${report.accuracy}% · 완성 ${report.lines}문장`;
  get("result-title").focus();
}

function download() {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const ink = "#211e19";
  const green = "#165544";
  const paper = "#fffaf1";
  function label(value, x, y, size, color = ink, weight = 800) {
    ctx.font = `${weight} ${size}px system-ui, "Noto Sans KR", "Noto Sans CJK KR", sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }
  function block(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  block(0, 0, 1080, 1350, "#f3ebdc");
  for (let x = 18; x < 1080; x += 24) {
    for (let y = 18; y < 1350; y += 24) block(x, y, 2, 2, "#d4c2a8");
  }
  block(65, 78, 970, 1213, ink);
  block(53, 64, 970, 1213, ink);
  block(57, 68, 962, 1205, paper);
  block(57, 68, 962, 116, green);
  label("한글 타자 검정소", 104, 143, 36, paper);
  label(report.date, 761, 142, 29, paper);
  label("K-속담·밈 초고속 받아쓰기", 105, 264, 38, green);
  label("타자 검정 성적표", 101, 370, 82);
  block(103, 411, 870, 4, ink);
  block(103, 451, 870, 317, "#ff613c");
  label("분당 타수", 145, 531, 34);
  const speed = String(report.speed);
  label(speed, 135, 710, 156, ink, 950);
  label("타/분", 154 + ctx.measureText(speed).width, 701, 44);
  for (const [x, heading, value] of [
    [103, "정확도", `${report.accuracy}%`],
    [551, "완성 문장", `${report.lines}문장`],
  ]) {
    block(x, 803, 422, 218, "#e0ebdf");
    label(heading, x + 32, 874, 32, green);
    label(value, x + 28, 974, 64);
  }
  block(103, 1064, 870, 3, ink);
  label("30초 도전 기록", 105, 1136, 34, green);
  label("한글은 자모, 공백은 1타로 계산", 105, 1198, 28, "#595046", 600);
  canvas.toBlob((blob) => {
    if (!blob) {
      get("download-status").textContent = "PNG를 만들지 못했어요. 한 번 더 눌러 주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "타자-검정-성적표.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    get("download-status").textContent = "성적표 PNG 다운로드를 요청했어요.";
  }, "image/png");
}

entry.addEventListener("compositionstart", () => { composing = true; });
entry.addEventListener("compositionend", () => {
  composing = false;
  clearTimeout(commitTimer);
  commitTimer = setTimeout(commit, 0);
});
entry.addEventListener("input", (event) => {
  if (event.isComposing || composing) return;
  clearTimeout(commitTimer);
  commit();
});
entry.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.isComposing && !composing && event.keyCode !== 229) {
    event.preventDefault();
    commit();
  }
});
for (const name of ["paste", "drop"]) entry.addEventListener(name, (event) => event.preventDefault());
entry.addEventListener("beforeinput", (event) => {
  if (event.inputType === "insertFromPaste" || event.inputType === "insertFromDrop") event.preventDefault();
});
get("sound").addEventListener("click", () => {
  saved.sound = !saved.sound;
  store();
  showSound();
  unlockSound();
  beep([660]);
});
get("start").addEventListener("click", start);
get("retry").addEventListener("click", start);
get("download").addEventListener("click", download);
showBest();
showSound();
showPrompt();
