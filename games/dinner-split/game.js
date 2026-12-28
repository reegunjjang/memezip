'use strict';

const rounds = [
  {
    title: '전원 참석', story: '세 사람이 두 메뉴를 모두 같이 먹었어요.', target: 'A',
    items: [['전골', 24000, 'ABC'], ['모둠전', 12000, 'ABC']],
    options: [8000, 12000, 18000]
  },
  {
    title: '늦은 합류', story: 'D석은 전골을 다 먹은 뒤에 와서 주먹밥과 탄산을 먹었어요.', target: 'D',
    items: [['전골', 36000, 'ABC'], ['주먹밥', 18000, 'ABCD'], ['탄산', 12000, 'BD']],
    options: [10500, 14500, 22500]
  },
  {
    title: '먼저 일어난 사람', story: 'C석은 국수와 만두를 먹고 디저트 전에 먼저 나갔어요.', target: 'C',
    items: [['국수', 48000, 'ABCD'], ['만두', 12000, 'ABC'], ['디저트', 15000, 'ABD']],
    options: [12000, 21000, 16000]
  },
  {
    title: '음료는 반반', story: '네 명이 구이를 먹었어요. 물냉면과 음료는 먹은 사람만 내기로 했어요.', target: 'A',
    items: [['모둠구이', 32000, 'ABCD'], ['물냉면', 18000, 'ACD'], ['과일 음료', 10000, 'AB']],
    options: [14000, 19000, 17000]
  },
  {
    title: '사이드 메뉴 전쟁', story: '메인 접시는 다섯 명이 같이 먹었어요. 나머지는 메뉴마다 손을 든 사람이 달라요.', target: 'B',
    items: [['닭갈비', 45000, 'ABCDE'], ['치즈 토핑', 16000, 'BD'], ['계란찜', 15000, 'ACE'], ['볶음밥', 18000, 'BCE']],
    options: [23000, 17000, 28000]
  },
  {
    title: '바뀐 자리, 바뀐 메뉴', story: '자리는 중간에 바뀌었지만 영수증에는 처음 앉았던 자리로 참여자를 적었어요.', target: 'C',
    items: [['수육', 56000, 'ABCD'], ['비빔국수', 15000, 'ABD'], ['새우전', 16000, 'CD'], ['과일 접시', 12000, 'ABDE']],
    options: [19000, 25000, 22000]
  },
  {
    title: '막판에 나온 영수증', story: '늦게 온 E석의 메뉴만 골라 주세요. 탕은 E석이 도착한 뒤에 나왔어요.', target: 'E',
    items: [['버섯탕', 60000, 'ABCDE'], ['감자전', 24000, 'ABDE'], ['비빔면', 21000, 'BCD'], ['아이스티', 14000, 'CE'], ['추가 사리', 15000, 'ABD']],
    options: [18000, 25000, 30000]
  }
];

const byId = (id) => document.getElementById(id);
const recordKey = 'dinner-split-best';
const soundKey = 'dinner-split-muted';
const price = new Intl.NumberFormat('ko-KR');
const won = (amount) => price.format(amount) + '원';
const seat = (letter) => letter + '석';
const answers = [];
let current = 0;
let muted = readSetting(soundKey) === 'true';
let best = readBest();
let audioContext;

function readSetting(key) {
  try { return localStorage.getItem(key); }
  catch { return null; }
}

function writeSetting(key, value) {
  try { localStorage.setItem(key, String(value)); return true; }
  catch { return false; }
}

function readBest() {
  const value = readSetting(recordKey);
  const score = Number(value);
  return value !== null && Number.isInteger(score) && score >= 0 && score <= rounds.length ? score : null;
}

function shares(round) {
  return round.items.filter(([, , diners]) => diners.includes(round.target))
    .map(([name, amount, diners]) => ({ name, split: amount / diners.length, count: diners.length, amount }));
}

function correctAmount(round) {
  return shares(round).reduce((sum, item) => sum + item.split, 0);
}

function updateSound() {
  byId('sound').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
  byId('sound').setAttribute('aria-pressed', String(muted));
}

function playSound(cue) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (muted || !Audio) return;
  try {
    audioContext ||= new Audio();
    audioContext.resume().catch(() => {});
    const cues = { correct: [640, 950], wrong: [245, 160], tap: [480] };
    cues[cue].forEach((frequency, index) => {
      const start = audioContext.currentTime + index * 0.077;
      const note = audioContext.createOscillator();
      const volume = audioContext.createGain();
      note.type = cue === 'wrong' ? 'triangle' : 'sine';
      note.frequency.setValueAtTime(frequency, start);
      volume.gain.setValueAtTime(0.001, start);
      volume.gain.exponentialRampToValueAtTime(0.12, start + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.115);
      note.connect(volume).connect(audioContext.destination);
      note.start(start);
      note.stop(start + 0.12);
    });
  } catch {
    // Audio can be unavailable in a restricted browser.
  }
}

function updateProgress() {
  byId('round-counter').textContent = answers.length === rounds.length
    ? '7 / 7 라운드 완료' : (current + 1) + ' / 7 라운드';
  byId('best').textContent = best === null ? '최고 기록 없음' : '최고 ' + best + ' / ' + rounds.length;
  const markers = rounds.map((_, index) => {
    const marker = document.createElement('span');
    if (answers[index]) marker.className = answers[index].correct ? 'correct' : 'wrong';
    else if (index === current) marker.className = 'current';
    return marker;
  });
  byId('progress').replaceChildren(...markers);
}

function renderRound(focus = false) {
  const round = rounds[current];
  byId('result').hidden = true;
  byId('game').hidden = false;
  byId('round-title').textContent = round.title;
  byId('story').textContent = round.story;
  byId('target').textContent = seat(round.target);
  byId('total').textContent = won(round.items.reduce((sum, [, amount]) => sum + amount, 0));
  const rows = round.items.map(([menu, amount, diners]) => {
    const row = document.createElement('tr');
    const label = document.createElement('th');
    label.scope = 'row';
    label.append(menu);
    const people = document.createElement('span');
    people.className = 'participants';
    [...diners].forEach((diner, index) => {
      if (index) people.append(' · ');
      if (diner === round.target) {
        const highlight = document.createElement('strong');
        highlight.textContent = seat(diner);
        people.append(highlight);
      } else people.append(seat(diner));
    });
    label.append(people);
    const value = document.createElement('td');
    value.textContent = won(amount);
    row.append(label, value);
    return row;
  });
  byId('items').replaceChildren(...rows);
  const options = round.options.map((amount, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    const hint = document.createElement('span');
    hint.textContent = String(index + 1);
    button.append(hint, won(amount));
    button.addEventListener('click', () => choose(index));
    return button;
  });
  byId('options').replaceChildren(...options);
  byId('feedback').replaceChildren();
  byId('next').hidden = true;
  updateProgress();
  if (focus) byId('round-title').focus();
}

function choose(index) {
  if (answers.length !== current || byId('game').hidden) return;
  const round = rounds[current];
  const expected = correctAmount(round);
  const selected = round.options[index];
  const correct = selected === expected;
  answers.push({ correct, expected });
  [...byId('options').children].forEach((button, option) => {
    button.disabled = true;
    if (round.options[option] === expected) button.classList.add('correct');
    else if (option === index) button.classList.add('wrong');
  });
  const heading = document.createElement('strong');
  heading.textContent = (correct ? '정답! ' : '오답. 정산액은 ') + won(expected);
  const explanation = shares(round).map(({ name, split, count, amount }) =>
    name + ' ' + won(amount) + ' ÷ ' + count + '명 = ' + won(split));
  byId('feedback').replaceChildren(heading, explanation.join(' · '));
  const next = byId('next');
  next.firstChild.textContent = current === rounds.length - 1 ? '결과 보기 ' : '다음 영수증 ';
  next.hidden = false;
  next.focus();
  updateProgress();
  playSound(correct ? 'correct' : 'wrong');
}

function grade(score) {
  if (score === rounds.length) return ['정산의 신', '영수증 한 장이면 누구 몫이든 딱 맞혀요.'];
  if (score >= 5) return ['회식 총무 에이스', '복잡한 영수증도 거의 다 맞혔어요.'];
  if (score >= 3) return ['정산 연습생', '메뉴마다 참여자를 다시 보면 더 정확해져요.'];
  return ['영수증 탐정 입문', '참여자에 내 자리가 있는 메뉴부터 찾아봐요.'];
}

function scoreTotal() {
  return answers.filter(({ correct }) => correct).length;
}

function renderResult() {
  const score = scoreTotal();
  const [title, description] = grade(score);
  const storedBest = readBest();
  best = Math.max(best ?? 0, storedBest ?? 0, score);
  const persisted = writeSetting(recordKey, best);
  byId('game').hidden = true;
  byId('result').hidden = false;
  byId('result-title').textContent = title;
  byId('score').textContent = String(score);
  byId('result-copy').textContent = description;
  byId('save-status').textContent = persisted ? '' : '이 브라우저에서는 최고 기록을 저장할 수 없어요.';
  const review = answers.map(({ correct, expected }, index) => {
    const row = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = rounds[index].title;
    const status = document.createElement('strong');
    status.textContent = correct ? '정답' : '오답';
    status.className = correct ? 'correct' : 'wrong';
    const amount = document.createElement('span');
    amount.textContent = won(expected);
    row.append(label, status, amount);
    return row;
  });
  byId('review').replaceChildren(...review);
  updateProgress();
  byId('result-title').focus();
}

function advance() {
  if (byId('next').hidden || byId('game').hidden) return;
  if (answers.length === rounds.length) renderResult();
  else {
    current += 1;
    renderRound(true);
  }
}

function downloadCertificate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    byId('save-status').textContent = '이 브라우저에서는 인증서 이미지를 만들 수 없어요.';
    return;
  }
  const score = scoreTotal();
  const [title] = grade(score);
  ctx.fillStyle = '#142e27';
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = '#fcf8ed';
  ctx.fillRect(68, 69, 944, 1201);
  for (let x = 68; x < 1012; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 1269);
    ctx.lineTo(x + 16, 1285);
    ctx.lineTo(Math.min(x + 32, 1012), 1269);
    ctx.fill();
  }
  function stamp(text, x, y, size, weight = 700, color = '#202d26') {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px system-ui, "Noto Sans CJK KR", sans-serif';
    ctx.fillText(text, x, y);
  }
  stamp('회식비 더치페이, 누가 얼마?', 128, 159, 37, 700, '#407051');
  stamp('회식 정산 인증서', 128, 253, 70, 900);
  ctx.fillStyle = '#d9f578';
  ctx.fillRect(128, 310, 824, 203);
  stamp(title, 166, 387, 51, 900);
  stamp(score + ' / 7 정답', 166, 469, 57, 800);
  ctx.textAlign = 'right';
  stamp('최고 ' + best + ' / 7', 913, 462, 31, 700, '#407051');
  ctx.textAlign = 'left';
  stamp('메뉴별 참여자로 계산한 라운드별 정산액', 128, 591, 33, 700, '#407051');
  answers.forEach(({ correct, expected }, index) => {
    const y = 641 + index * 72;
    ctx.strokeStyle = '#d9d6c8';
    ctx.beginPath();
    ctx.moveTo(128, y - 12);
    ctx.lineTo(952, y - 12);
    ctx.stroke();
    stamp(String(index + 1).padStart(2, '0'), 128, y + 34, 29, 800, '#536259');
    stamp(rounds[index].title, 205, y + 34, 33);
    stamp(correct ? '정답' : '오답', 682, y + 34, 28, 700, correct ? '#356139' : '#98462f');
    ctx.textAlign = 'right';
    stamp(won(expected), 950, y + 34, 33);
    ctx.textAlign = 'left';
  });
  stamp('회식비 정산 7라운드 완료', 128, 1193, 30, 700, '#407051');
  canvas.toBlob((blob) => {
    if (!blob) {
      byId('save-status').textContent = '인증서 저장에 실패했어요. 한 번 더 눌러 주세요.';
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '회식-정산-인증서.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, 'image/png');
}

byId('sound').addEventListener('click', () => {
  muted = !muted;
  writeSetting(soundKey, muted);
  updateSound();
  playSound('tap');
});
byId('next').addEventListener('click', advance);
byId('restart').addEventListener('click', () => {
  answers.length = 0;
  current = 0;
  renderRound(true);
});
byId('download').addEventListener('click', downloadCertificate);
document.addEventListener('keydown', (event) => {
  if (event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || byId('game').hidden) return;
  if (['1', '2', '3'].includes(event.key) && answers.length === current) {
    event.preventDefault();
    choose(Number(event.key) - 1);
  } else if (event.key === 'Enter' && !byId('next').hidden && !(event.target instanceof HTMLButtonElement)) {
    event.preventDefault();
    advance();
  }
});
updateSound();
renderRound();
