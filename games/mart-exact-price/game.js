(() => {
'use strict';
const TARGET = 9900, LIMIT = 10000, GAP = 122;
const MODES = [
  { name: '순한맛', speed: 68, count: 24 },
  { name: '보통맛', speed: 84, count: 28 },
  { name: '매운맛', speed: 112, count: 32 }
];
const CATALOG = [
  ['🥛','흰우유',1800,2900],['🥚','계란 10구',2500,3900],['🍜','봉지라면',700,1300],['🍪','버터쿠키',900,2200],
  ['🍫','초콜릿',800,2000],['🍌','바나나',2000,3500],['🧻','두루마리휴지',1500,3500],['🪥','칫솔',900,2500],
  ['🧼','세수비누',700,1800],['🥤','탄산음료',900,2200],['💧','생수',400,1100],['🍙','삼각김밥',900,1700],
  ['🍢','어묵',1500,3000],['🍞','식빵',2000,3400],['🍦','아이스크림',500,1500],['🧅','양파 한망',1000,2800],
  ['🥔','햇감자',1500,3000],['🐟','참치캔',1500,2800],['🥟','냉동만두',2800,4500],['🧽','수세미',500,1500],
  ['🔋','건전지',1000,3000],['🧦','양말',500,2000],['🍬','박하사탕',300,1200],['🥒','오이',500,1500],
  ['🍊','감귤 한봉',2000,3900],['🧃','팩주스',600,1800]
];
const $ = id => document.getElementById(id);
const won = n => n.toLocaleString('ko-KR') + '원';

/* 저장 (차단 환경에서도 게임은 동작) */
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('mart9900.' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mart9900.' + k, JSON.stringify(v)); } catch {} }
};

/* 효과음 */
let muted = store.get('muted', false), ac;
function tone(freq, dur, type = 'square', delay = 0, vol = .08) {
  if (muted) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  } catch {}
}
const sfx = {
  scan: () => tone(1760, .09),
  remove: () => tone(440, .1, 'triangle', 0, .12),
  key: () => tone(950, .04, 'square', 0, .05),
  win: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, .18, 'triangle', i * .09, .14)),
  fail: () => { tone(196, .25, 'sawtooth'); tone(147, .4, 'sawtooth', .2); }
};

/* 시드 난수: 같은 시드 = 같은 장바구니 */
function rng(a) {
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function makeDeck(seed, mode) {
  const r = rng(seed * 3 + mode);
  const int = n => Math.floor(r() * n);
  const price = c => {
    const raw = c[2] + r() * (c[3] - c[2]);
    if (mode === 0) return Math.round(raw / 100) * 100;
    if (mode === 1) return Math.round(raw / 100) * 100 - [0, 10, 20, 50][int(4)];
    return Math.round(raw / 10) * 10;
  };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const item = (c, p) => ({ e: c[0], n: c[1], p });
  // 정확히 9,900원이 되는 정답 조합을 먼저 숨겨둔다
  let plan;
  while (!plan) {
    const cats = shuffle(CATALOG.slice());
    const picked = cats.slice(0, 4 + int(2)).map(c => item(c, price(c)));
    const rest = TARGET - picked.reduce((s, x) => s + x.p, 0);
    if (mode === 1 && ![0, 50, 80, 90].includes(((rest % 100) + 100) % 100)) continue;
    const last = cats.slice(picked.length).find(c => rest >= c[2] && rest <= c[3]);
    if (last) plan = picked.concat(item(last, rest));
  }
  plan.forEach(x => x.planned = true);
  const deck = plan.slice();
  let bag = [];
  while (deck.length < MODES[mode].count) {
    if (!bag.length) bag = shuffle(CATALOG.slice());
    const c = bag.pop();
    deck.push(item(c, price(c)));
  }
  return shuffle(deck);
}

function gradeOf(total, count) {
  if (!count) return ['F', '빈손 귀가', '장 보러 가서 구경만 하셨네요'];
  if (total > LIMIT) return ['F', '예산 초과', '"손님, 하나 빼드릴까요?"'];
  const d = Math.abs(TARGET - total);
  if (d === 0) return ['SSS', '계산대의 신', '10원도 안 틀림. 사람 맞아요?'];
  if (d <= 50) return ['S', '인간 바코드', '머릿속에 계산기 내장'];
  if (d <= 150) return ['A', '알뜰살뜰 고수', '장바구니 좀 들어본 솜씨'];
  if (d <= 400) return ['B', '동네 장보기 달인', '거의 다 왔어요'];
  if (d <= 1500) return ['C', '감으로 담는 사람', '암산보다 느낌파'];
  return ['D', '지갑이 남아도는 손님', '아직 한참 더 담을 수 있었어요'];
}

let mode = 0, seed = 0, deck = [], cart = [], els = [], dist = 0, last = 0, raf = 0;
let phase = 'start', closing = 0, run = 0, result = null, challenge = null;

function show(id) {
  for (const s of ['start', 'play', 'result']) $(s).hidden = s !== id;
  $(id).scrollTop = 0;
}
function goHome() {
  run++; phase = 'start'; cancelAnimationFrame(raf);
  document.querySelectorAll('#modes button').forEach(b => {
    const best = store.get('best' + b.dataset.mode, null);
    b.querySelector('i').textContent = best ? `최고 ${best.grade} · ${won(best.total)}` : '기록 없음';
  });
  $('challenge').hidden = !challenge;
  if (challenge) $('challenge').textContent = `📮 도전장 도착! ${MODES[challenge.mode].name}을 누르면 친구와 같은 장바구니`;
  show('start');
}
function start(m, s) {
  run++; mode = m; cancelAnimationFrame(raf);
  seed = s ?? (challenge && challenge.mode === m ? challenge.seed : 1 + Math.floor(Math.random() * 999999));
  challenge = null;
  deck = makeDeck(seed, mode); cart = []; dist = 0; closing = 0; last = 0; phase = 'play';
  show('play');
  $('belt').textContent = ''; $('msg').textContent = '가격 보고 암산! 톡 눌러 담으세요';
  els = deck.map((it, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'item';
    b.innerHTML = `<span class="e">${it.e}</span><span class="n">${it.n}</span><span class="p">${it.p.toLocaleString('ko-KR')}</span>`;
    // 움직이는 대상이라 누르는 순간 담는다. click은 키보드 전용
    b.addEventListener('pointerdown', e => { if (e.button === 0) { e.preventDefault(); add(i); } });
    b.addEventListener('click', e => { if (e.detail === 0) add(i); });
    $('belt').append(b);
    return b;
  });
  renderCart(); place();
  raf = requestAnimationFrame(tick);
}
function place() {
  const w = $('belt').clientWidth;
  let left = 0;
  els.forEach((el, i) => {
    const x = w * .62 + i * GAP - dist;
    const off = x < -112 || x > w;
    el.style.transform = `translateX(${x}px)`;
    el.style.visibility = off ? 'hidden' : '';
    if (x > -56 && !deck[i].taken) left++;
  });
  $('left').textContent = left + '개';
  return w * .62 + (els.length - 1) * GAP - dist < -112;
}
function tick(now) {
  if (phase !== 'play') return;
  const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
  last = now;
  if (!closing) {
    dist += MODES[mode].speed * dt;
    if (place()) closing = 8;
  } else {
    const before = Math.ceil(closing);
    closing -= dt;
    const sec = Math.max(0, Math.ceil(closing));
    $('msg').textContent = `🔔 영업 마감! ${sec}초 뒤 자동 계산`;
    if (sec < before) sfx.key();
    if (closing <= 0) return checkout();
  }
  raf = requestAnimationFrame(tick);
}
function add(i) {
  if (phase !== 'play' || deck[i].taken) return;
  deck[i].taken = true; cart.push(i);
  els[i].classList.add('taken');
  sfx.scan(); navigator.vibrate?.(20);
  if (!closing) $('msg').textContent = `삑! ${deck[i].n} ${won(deck[i].p)}`;
  renderCart();
  $('cart').parentElement.scrollTop = 1e4;
}
function renderCart() {
  $('cart').textContent = '';
  cart.forEach(i => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = `${deck[i].e} ${deck[i].n} ✕`;
    b.addEventListener('click', () => {
      if (phase !== 'play') return;
      cart.splice(cart.indexOf(i), 1); deck[i].taken = false; els[i].classList.remove('taken');
      sfx.remove(); renderCart(); place();
    });
    $('cart').append(b);
  });
  $('pay').disabled = !cart.length;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function checkout() {
  if (phase !== 'play') return;
  phase = 'result'; cancelAnimationFrame(raf);
  const me = ++run;
  const items = cart.map(i => deck[i]);
  const total = items.reduce((s, x) => s + x.p, 0);
  const [grade, title, comment] = gradeOf(total, items.length);
  const ok = items.length > 0 && total <= LIMIT, diff = Math.abs(TARGET - total);
  let best = store.get('best' + mode, null);
  const isNew = ok && (!best || diff < best.diff);
  if (isNew) { best = { diff, total, grade }; store.set('best' + mode, best); }
  result = { items, total, grade, title, comment, diff, ok, mode, seed };

  show('result');
  $('rmode').textContent = `${MODES[mode].name} · 장바구니 #${seed}`;
  $('lines').textContent = ''; $('total').textContent = '0원';
  $('verdict').hidden = $('actions').hidden = true; $('toast').textContent = '';
  let sum = 0;
  for (const it of items) {
    await sleep(Math.min(280, 2200 / items.length));
    if (me !== run) return;
    const li = document.createElement('li');
    li.innerHTML = `<span>${it.e} ${it.n}</span><span>${won(it.p)}</span>`;
    $('lines').append(li);
    sum += it.p; $('total').textContent = won(sum); sfx.key();
    $('result').scrollTop = 1e4;
  }
  await sleep(550);
  if (me !== run) return;
  $('grade').textContent = grade;
  $('title').textContent = `${title} — ${comment}`;
  $('diff').textContent = diffText(result);
  $('best').textContent = best ? `${isNew ? '🎉 신기록! ' : ''}${MODES[mode].name} 최고: ${won(best.total)} (${best.grade})` : '아직 성공 기록이 없어요';
  const plan = deck.filter(x => x.planned);
  $('answer').textContent = diff === 0 ? '' : '💡 이렇게 담으면 딱 9,900원: ' + plan.map(x => `${x.e}${x.p.toLocaleString('ko-KR')}`).join(' + ');
  $('answer').hidden = diff === 0;
  $('verdict').hidden = $('actions').hidden = false;
  ok && diff <= 400 ? sfx.win() : sfx.fail();
  $('result').scrollTop = $('lines').offsetHeight;
}
function diffText(r) {
  if (!r.items.length) return '담은 상품이 없어요';
  if (r.total > LIMIT) return `10,000원에서 ${won(r.total - LIMIT)} 초과`;
  if (!r.diff) return '9,900원 정확히 적중!';
  return r.total < TARGET ? `목표까지 ${won(r.diff)} 모자람` : `목표보다 ${won(r.diff)} 넘음 (세이프)`;
}

/* 1080x1350 영수증 PNG */
function drawReceipt(r) {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  const font = (size, weight = 700) => g.font = `${weight} ${size}px system-ui,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif`;
  const text = (s, x, y, align = 'center', color = '#2b1d18') => { g.textAlign = align; g.fillStyle = color; g.fillText(s, x, y); };
  const dash = y => { g.strokeStyle = '#998877'; g.lineWidth = 3; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(120, y); g.lineTo(960, y); g.stroke(); g.setLineDash([]); };
  g.fillStyle = '#e8432e'; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = '#fffdf7'; g.fillRect(70, 50, 940, 1250);
  g.fillStyle = '#e8432e';
  for (let x = 90; x < 1000; x += 44) for (const y of [50, 1300]) { g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fill(); }
  font(64, 900); text('알뜰 장보기 영수증', 540, 155);
  font(32, 500); text(`${MODES[r.mode].name} · 장바구니 #${r.seed} · 목표 9,900원`, 540, 212);
  dash(245);
  // 품목이 많으면 두 단으로
  const cols = r.items.length > 11 ? 2 : 1;
  const rows = Math.max(1, Math.ceil(r.items.length / cols));
  const lh = Math.min(50, 500 / rows);
  const size = Math.min(34, lh * .72) - (cols === 2 ? 3 : 0);
  font(size, 500);
  r.items.forEach((it, i) => {
    const col = Math.floor(i / rows), y = 265 + (i % rows) * lh + lh * .75;
    const x0 = cols === 1 ? 140 : 120 + col * 440, x1 = cols === 1 ? 940 : x0 + 400;
    text(`${it.e} ${it.n}`, x0, y, 'left');
    text(won(it.p), x1, y, 'right');
  });
  if (!r.items.length) text('(텅 빈 장바구니)', 540, 420);
  dash(790);
  font(58, 900); text('합계', 130, 865, 'left'); text(won(r.total), 950, 865, 'right');
  font(36, 700); text(diffText(r), 540, 930, 'center', r.ok ? '#1f7a3d' : '#c42f1c');
  g.save(); g.translate(540, 1040); g.rotate(-.1);
  font(130, 900);
  const w = Math.max(230, g.measureText(r.grade).width + 90);
  g.strokeStyle = '#e8432e'; g.lineWidth = 12; g.strokeRect(-w / 2, -80, w, 160);
  text(r.grade, 0, 46, 'center', '#e8432e');
  g.restore();
  font(48, 900); text(r.title, 540, 1193);
  font(30, 500); text(r.comment, 540, 1240);
  font(25, 500); text('마트 9,900원 장바구니 딱 맞추기 · memezip.me', 540, 1278, 'center', '#776655');
  return c;
}

$('save').addEventListener('click', () => {
  drawReceipt(result).toBlob(blob => {
    if (!blob) { $('toast').textContent = 'PNG 생성에 실패했어요. 다시 눌러주세요.'; return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mart9900-${result.seed}-${result.grade}.png`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    $('toast').textContent = '영수증을 저장했어요';
  }, 'image/png');
});
$('share').addEventListener('click', async () => {
  const r = result;
  const url = `${location.origin}${location.pathname}#m=${r.mode}&s=${r.seed}`;
  const msg = `🛒 9,900원 장바구니 [${MODES[r.mode].name}] 나는 ${won(r.total)} → ${r.grade} "${r.title}". 같은 장바구니로 이겨볼래?\n${url}`;
  try {
    if (navigator.share) { await navigator.share({ text: msg }); return; }
    await navigator.clipboard.writeText(msg);
  } catch (e) {
    if (e.name === 'AbortError') return;
    const t = document.createElement('textarea');
    t.value = msg; document.body.append(t); t.select();
    const done = document.execCommand('copy'); t.remove();
    if (!done) { $('toast').textContent = url; return; }
  }
  $('toast').textContent = '도전장을 복사했어요. 친구에게 붙여넣기!';
});

function paintMute() { $('mute').textContent = muted ? '🔇' : '🔊'; $('mute').setAttribute('aria-pressed', muted); }
$('mute').addEventListener('click', () => { muted = !muted; store.set('muted', muted); paintMute(); sfx.scan(); });
document.querySelectorAll('#modes button').forEach(b => b.addEventListener('click', () => { sfx.scan(); start(+b.dataset.mode); }));
$('pay').addEventListener('click', checkout);
$('retry').addEventListener('click', () => start(mode));
$('home').addEventListener('click', goHome);
document.addEventListener('visibilitychange', () => { last = 0; });

function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  const m = Number(h.get('m')), s = Number(h.get('s'));
  challenge = MODES[m] && h.has('m') && Number.isInteger(s) && s > 0 && s < 1e6 ? { mode: m, seed: s } : null;
}
window.addEventListener('hashchange', () => { readHash(); goHome(); });
readHash(); paintMute(); goHome();
})();
