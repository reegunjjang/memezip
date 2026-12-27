'use strict';

const rooms = [
  {
    key: 'team', name: '팀장님', avatar: '팀',
    typos: [
      ['오늘 자료 확인 부탁해요.', '자료 확인했습니다. 감시합니다!', '자료 확인했습니다. 감사합니다!'],
      ['오늘 다들 고생 많았어요.', '팀장님도 수고하새요!', '팀장님도 수고하세요!'],
      ['회의실은 제가 잡을까요?', '제가 먼저 예역하겠습니다.', '제가 먼저 예약하겠습니다.'],
      ['오늘은 몇 시에 퇴근해요?', '오늘은 정시 퇴근하겟습니다.', '오늘은 정시 퇴근하겠습니다.'],
      ['발표 자료 준비됐어요?', '발포 자료 준비됐습니다.', '발표 자료 준비됐습니다.']
    ],
    normal: [
      ['오늘 회의 가능해요?', '네, 오후 두 시에 가능합니다.'],
      ['초안 읽어 봤나요?', '읽어 봤습니다. 의견 정리해서 드릴게요.'],
      ['수정본 부탁해요.', '수정본은 오늘 안에 드리겠습니다.']
    ]
  },
  {
    key: 'client', name: '거래처', avatar: '거',
    typos: [
      ['계약서 검토 부탁드립니다.', '네, 계약서 검토 후 회신드리겟습니다.', '네, 계약서 검토 후 회신드리겠습니다.'],
      ['메일에 첨부 부탁드려요.', '천부 파일 확인 부탁드립니다.', '첨부 파일 확인 부탁드립니다.'],
      ['방문 날짜는 정해졌나요?', '일정을 다시 조작하겠습니다.', '일정을 다시 조정하겠습니다.'],
      ['내일 점심 어떠세요?', '네, 식당은 제가 얘약할게요.', '네, 식당은 제가 예약할게요.'],
      ['샘플은 도착했나요?', '네, 잘 밭았습니다.', '네, 잘 받았습니다.']
    ],
    normal: [
      ['오전에 통화 괜찮을까요?', '네, 오전 열 시는 어떠세요?'],
      ['견적서 확인하셨나요?', '견적서 확인했습니다. 감사합니다.'],
      ['다음 주에 뵙겠습니다.', '네, 오시는 길 조심하세요.']
    ]
  },
  {
    key: 'crush', name: '썸 상대', avatar: '썸',
    typos: [
      ['오늘 나랑 만나서 어땠어?', '오늘 진짜 재수 없었어!', '오늘 진짜 재밌었어!'],
      ['집에 도착했어?', '응, 나 방굼 도착했어.', '응, 나 방금 도착했어.'],
      ['어떤 디저트 좋아해?', '난 초코 게이크 좋아해.', '난 초코 케이크 좋아해.'],
      ['내일도 볼까?', '응, 내일도 보고 십어.', '응, 내일도 보고 싶어.'],
      ['무슨 영화 볼까?', '난 로맨스 괜찬아!', '난 로맨스 괜찮아!']
    ],
    normal: [
      ['잘 자. 내일 연락할게.', '응, 너도 잘 자!'],
      ['커피 마시러 갈래?', '좋아! 이번엔 내가 살게.'],
      ['오늘 시간 내 줘서 고마워.', '나도 덕분에 즐거웠어.']
    ]
  }
];

const grades = ['키보드 수습생', '읽씹 회피 신입', '오타 방어 대리', '무사 전송 팀장', '사회생활 만렙'];
const storageKey = 'mimtalk.typo-cancel.v1';
const ui = Object.fromEntries([
  'sound', 'avatar', 'roomName', 'counter', 'incoming', 'compose', 'outgoing', 'timer',
  'fill', 'feedback', 'result', 'grade', 'resultScore', 'action', 'retry', 'download',
  'streak', 'best', 'bestGrade'
].map(id => [id, document.getElementById(id)]));

let record = loadRecord();
let muted = record.muted;
let audioContext;
let rounds = [];
let index = 0;
let correct = 0;
let streak = 0;
let runBest = 0;
let grade = 0;
let phase = 'ready';
let deadline = 0;
let duration = 0;
let frame = 0;

function loadRecord() {
  const fallback = { best: 0, grade: -1, muted: false };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved) return fallback;
    if (Number.isInteger(saved.best) && saved.best >= 0 && saved.best <= 12) fallback.best = saved.best;
    if (Number.isInteger(saved.grade) && saved.grade >= 0 && saved.grade < grades.length) fallback.grade = saved.grade;
    fallback.muted = saved.muted === true;
  } catch {
    // The game remains playable if browser storage is unavailable.
  }
  return fallback;
}

function saveRecord() {
  try {
    const latest = loadRecord();
    record.best = Math.max(record.best, latest.best);
    record.grade = Math.max(record.grade, latest.grade);
    localStorage.setItem(storageKey, JSON.stringify(record));
  } catch {
    // The record is still available for the current page visit.
  }
}

function updateStats() {
  ui.streak.textContent = streak + '회';
  ui.best.textContent = record.best + '회';
  ui.bestGrade.textContent = grades[record.grade] ?? '기록 없음';
}

function syncSound() {
  ui.sound.textContent = muted ? '소리 켜기' : '소리 끄기';
  ui.sound.setAttribute('aria-pressed', String(muted));
}

function prepareAudio() {
  if (muted) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  audioContext ??= new Audio();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
}

function effect(kind) {
  if (muted || !audioContext) return;
  const time = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = kind === 'cancel' ? 'triangle' : 'sine';
  const [start, end, length] = {
    alert: [680, 1020, .11],
    cancel: [520, 245, .14],
    sent: [480, 700, .09],
    miss: [240, 115, .18]
  }[kind];
  oscillator.frequency.setValueAtTime(start, time);
  oscillator.frequency.exponentialRampToValueAtTime(end, time + length);
  gain.gain.setValueAtTime(.001, time);
  gain.gain.exponentialRampToValueAtTime(.15, time + .012);
  gain.gain.exponentialRampToValueAtTime(.001, time + length);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(time);
  oscillator.stop(time + length);
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeRounds() {
  const extraNormalRoom = Math.floor(Math.random() * rooms.length);
  const decks = rooms.map((room, roomIndex) => {
    const normalCount = roomIndex === extraNormalRoom ? 2 : 1;
    return shuffle([
      ...shuffle(room.typos).slice(0, 4 - normalCount),
      ...shuffle(room.normal).slice(0, normalCount)
    ]).map(([incoming, outgoing, repair]) => ({ room, incoming, outgoing, repair }));
  });
  const order = shuffle(decks);
  return [0, 1, 2, 3].flatMap(position => order.map(deck => deck[position]));
}

function start() {
  if (phase !== 'ready' && phase !== 'done') return;
  prepareAudio();
  rounds = makeRounds();
  index = 0;
  correct = 0;
  streak = 0;
  runBest = 0;
  ui.retry.hidden = true;
  ui.download.hidden = true;
  ui.result.hidden = true;
  ui.action.hidden = false;
  ui.incoming.hidden = false;
  ui.compose.hidden = false;
  updateStats();
  showRound();
  ui.action.focus({ preventScroll: true });
}

function setProgress(progress) {
  ui.fill.style.transform = 'scaleX(' + progress + ')';
  const value = Math.floor(progress * 100);
  if (value % 10 === 0 || value === 100) {
    if (ui.timer.getAttribute('aria-valuenow') !== String(value)) {
      ui.timer.setAttribute('aria-valuenow', String(value));
    }
  }
  ui.timer.dataset.urgent = String(progress >= .72);
}

function showRound() {
  const round = rounds[index];
  phase = 'live';
  ui.roomName.textContent = round.room.name;
  ui.avatar.textContent = round.room.avatar;
  ui.avatar.dataset.room = round.room.key;
  ui.counter.textContent = (index + 1) + ' / ' + rounds.length;
  ui.incoming.textContent = round.incoming;
  ui.outgoing.textContent = round.outgoing;
  ui.outgoing.removeAttribute('data-state');
  ui.feedback.removeAttribute('data-state');
  ui.feedback.textContent = '전송 대기 중';
  ui.action.disabled = false;
  ui.action.textContent = '전송 취소';
  duration = Math.max(1000, 3100 - index * 210);
  setProgress(0);
  deadline = performance.now() + duration;
  effect('alert');
  frame = requestAnimationFrame(tick);
}

function tick(now) {
  if (phase !== 'live') return;
  if (now >= deadline) {
    resolveRound(false);
    return;
  }
  setProgress(Math.max(0, 1 - (deadline - now) / duration));
  frame = requestAnimationFrame(tick);
}

function resolveRound(cancelled) {
  if (phase !== 'live') return;
  const now = performance.now();
  cancelled = cancelled && now < deadline;
  phase = 'feedback';
  cancelAnimationFrame(frame);
  setProgress(cancelled ? Math.max(0, 1 - (deadline - now) / duration) : 1);
  const round = rounds[index];
  const typo = Boolean(round.repair);
  const right = cancelled === typo;
  if (right) {
    correct++;
    if (typo) {
      streak++;
      runBest = Math.max(runBest, streak);
      if (streak > record.best) {
        record.best = streak;
        saveRecord();
      }
    }
  } else {
    streak = 0;
  }
  updateStats();
  ui.outgoing.dataset.state = cancelled ? 'cancelled' : right ? 'sent' : 'bad';
  ui.feedback.dataset.state = right ? 'good' : 'bad';
  if (typo) {
    ui.feedback.textContent = (right ? '오타 방어 성공! ' : '오타가 전송됐어요. ') + '바른 문장: ' + round.repair;
  } else {
    ui.feedback.textContent = right ? '정상 메시지를 보냈어요.' : '정상 메시지를 취소했어요.';
  }
  ui.action.disabled = true;
  ui.action.textContent = cancelled ? '취소 완료' : '전송 완료';
  effect(right ? (cancelled ? 'cancel' : 'sent') : 'miss');
  window.setTimeout(() => {
    index++;
    if (index === rounds.length) finish();
    else showRound();
  }, 900);
}

function finish() {
  phase = 'done';
  grade = [4, 3, 2, 1, 0].find(rank => correct >= [0, 5, 8, 10, 12][rank]);
  record.grade = Math.max(record.grade, grade);
  saveRecord();
  updateStats();
  ui.roomName.textContent = '플레이 결과';
  ui.avatar.textContent = '끝';
  ui.avatar.removeAttribute('data-room');
  ui.counter.textContent = '완료';
  ui.incoming.hidden = true;
  ui.compose.hidden = true;
  ui.result.hidden = false;
  ui.grade.textContent = grades[grade];
  ui.resultScore.textContent = '정확도 ' + correct + ' / ' + rounds.length + ' · 연속 방어 ' + runBest + '회';
  ui.action.hidden = true;
  ui.retry.hidden = false;
  ui.download.hidden = false;
  ui.retry.focus({ preventScroll: true });
}

function cardText(ctx, text, x, y, size, color, weight = 700, maxWidth) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px system-ui, "Noto Sans CJK KR", sans-serif';
  if (maxWidth) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
}

function downloadCard() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#14221b';
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = '#304638';
  for (let x = 36; x < 1080; x += 28) {
    for (let y = 36; y < 1350; y += 28) ctx.fillRect(x, y, 2, 2);
  }
  ctx.beginPath();
  ctx.roundRect(64, 86, 952, 1178, 56);
  ctx.fillStyle = '#e9f6e3';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#bff678';
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(126, 153, 62, 51, [15, 15, 15, 4]);
  ctx.fillStyle = '#294834';
  ctx.fill();
  cardText(ctx, '···', 137, 185, 41, '#bff678', 900);
  cardText(ctx, '밈톡', 207, 189, 34, '#294834', 850);
  cardText(ctx, '사회생활 생존증', 126, 335, 83, '#14221b', 900, 826);
  ctx.fillStyle = '#bff678';
  ctx.beginPath();
  ctx.roundRect(126, 405, 828, 218, 33);
  ctx.fill();
  cardText(ctx, '사회생활 등급', 170, 477, 34, '#294834');
  cardText(ctx, grades[grade], 170, 565, 71, '#14221b', 900, 740);
  const metrics = [
    ['정확도', correct + ' / ' + rounds.length],
    ['이번 연속 방어', runBest + '회'],
    ['최고 연속 방어', record.best + '회']
  ];
  metrics.forEach(([label, value], row) => {
    const y = 747 + row * 118;
    ctx.fillStyle = '#aac2ad';
    ctx.fillRect(126, y - 65, 828, 2);
    cardText(ctx, label, 126, y, 38, '#294834');
    ctx.textAlign = 'right';
    cardText(ctx, value, 954, y, 50, '#14221b', 900);
    ctx.textAlign = 'left';
  });
  cardText(ctx, '메신저 오타 전송 1초 전 취소하기', 126, 1181, 34, '#294834', 700, 828);

  canvas.toBlob(blob => {
    if (!blob) {
      ui.download.textContent = '저장 실패 · 다시 시도';
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '사회생활-생존증.png';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    ui.download.textContent = '생존증 PNG 저장';
  }, 'image/png');
}

ui.action.addEventListener('click', () => {
  if (phase === 'ready') start();
  else resolveRound(true);
});
ui.outgoing.addEventListener('click', () => resolveRound(true));
ui.retry.addEventListener('click', start);
ui.download.addEventListener('click', downloadCard);
ui.sound.addEventListener('click', () => {
  muted = !muted;
  record.muted = muted;
  saveRecord();
  syncSound();
  prepareAudio();
  effect('alert');
});
document.addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target === ui.sound || event.target === ui.download) return;
  event.preventDefault();
  if (event.repeat) return;
  if (phase === 'live') resolveRound(true);
  else if (phase === 'ready' || phase === 'done') start();
});
syncSound();
updateStats();
