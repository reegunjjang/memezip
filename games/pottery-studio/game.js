'use strict';
const $ = (id) => document.getElementById(id), icon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const KEY = 'pottery-studio-v1', scene = $('scene'), ctx = scene.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- 저장 ---------- */
const fresh = () => ({ stars: Array(10).fill(0), best: Array(10).fill(0), pots: Array(10).fill(null), made: 0, endless: { count: 0, score: 0 }, muted: false, name: '', run: null });
function load() {
  const d = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY)); if (!s) return d;
    for (let i = 0; i < 10; i++) { d.stars[i] = clamp(+s.stars?.[i] || 0, 0, 3); d.best[i] = clamp(+s.best?.[i] || 0, 0, 100); const p = s.pots?.[i]; if (p && Array.isArray(p.r) && p.r.length === ROWS && p.H > 20 && p.rgb) d.pots[i] = p; }
    d.made = +s.made || 0; d.endless = { count: +s.endless?.count || 0, score: +s.endless?.score || 0 }; d.muted = !!s.muted; d.name = String(s.name || '').slice(0, 12);
    if (s.run && ['shape', 'mix', 'paint', 'fire'].includes(s.run.phase) && s.run.r?.length === ROWS) d.run = s.run;
  } catch (e) { /* 저장이 깨졌으면 새로 시작한다 */ }
  return d;
}
let save = load();
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 저장 공간이 막혀 있어도 게임은 계속된다 */ } };
const open = (i) => i === 0 || save.stars[i - 1] > 0;
const total = () => save.stars.reduce((a, b) => a + b, 0);
const pack = (r) => Array.from(r, (v) => Math.round(v * 10) / 10);

/* ---------- 상태 ---------- */
const G = { phase: 'home', mode: 'stage', order: null, r: null, H: 0, rot: 0, sc: {}, cov: null, second: false, end: null, lock: 0 };
const ptr = { down: false, x: 0, y: 0, id: null, inside: false }, keys = new Set();
let view = { w: 0, h: 0, S: 1, cx: 0, by: 0, dpr: 1 }, back = null, bits = [], clock = 0, painter = new PotPainter(), quality = 2;

/* ---------- 진열장 ---------- */
const starRow = (n) => [0, 1, 2].map((i) => `<svg class="${i < n ? 'on' : ''}" aria-hidden="true"><use href="#i-star"/></svg>`).join('');
function home() {
  G.phase = 'home'; Sound.quiet(); $('work').hidden = true; $('home').hidden = false; document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  const next = STAGES.findIndex((s, i) => open(i) && !save.stars[i]), sum = total(), box = $('shelf'); box.textContent = '';
  STAGES.forEach((s, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), cv = document.createElement('canvas'), ok = open(i);
    b.type = 'button'; b.className = 'slot' + (i === next ? ' now' : ''); b.disabled = !ok; cv.width = 200; cv.height = 200;
    b.innerHTML = `<b>${s.name}</b><span class="st">${ok ? starRow(save.stars[i]) : ''}</span>`; b.setAttribute('aria-label', `${i + 1}단계 ${s.name}, ${ok ? (save.stars[i] ? `별 ${save.stars[i]}개, 최고 ${save.best[i]}점` : '새 주문') : '잠김'}`);
    const p = save.pots[i];
    stillPot(cv, p ? { ...p, fired: 1, maxS: 0.92 } : ok ? { r: s.r, H: s.H, clay: CLAY.dry, maxS: 0.92 } : { r: s.r, H: s.H, flat: '#17342f', maxS: 0.92 }, 8);
    b.append(cv); if (!ok) b.insertAdjacentHTML('beforeend', `<svg class="lock" aria-hidden="true"><use href="#i-lock"/></svg>`);
    b.onclick = () => begin('stage', i); li.append(b); box.append(li);
  });
  const li = document.createElement('li'); li.className = 'catbox'; li.innerHTML = `<button class="cat" type="button" aria-label="공방 고양이">${CAT(false)}</button>`; box.append(li);
  const cat = li.firstChild; cat.onclick = () => { Sound.start(); Sound.meow(); cat.innerHTML = CAT(true); cat.classList.remove('up'); void cat.offsetWidth; cat.classList.add('up'); $('homeSay').textContent = '저 고양이는 직원입니다. 하는 일은 없어요.'; clearTimeout(cat.t); cat.t = setTimeout(() => { cat.innerHTML = CAT(false); cat.classList.remove('up'); }, 2600); };
  $('me').innerHTML = person('potter', sum > 5 ? 'happy' : 'calm');
  const run = save.run, PH = { shape: '빚기', mix: '유약 섞기', paint: '유약 칠하기', fire: '굽기' };
  $('homeSay').textContent = run ? '만들던 그릇이 그대로 있어요. 마르기 전에 이어서 할까요?' : sum === 0 ? '첫 손님이 찻잔을 주문했어요. 흙은 천천히 달래야 해요.' : next < 0 ? (sum === 30 ? '별 서른 개! 이제 가마가 저를 먼저 알아봐요.' : '주문은 다 나갔어요. 별이 모자란 그릇을 다시 빚어 볼까요?') : `다음 주문은 ${STAGES[next].name}. ${STAGES[next].n}단계예요.`;
  const st = $('start'), idx = next < 0 ? Math.max(0, save.stars.findIndex((v) => v < 3)) : next;
  if (run) { st.innerHTML = `이어서 하기<small>${run.mode === 'endless' ? '무한 주문 ' + (run.end.count + 1) + '번째' : run.n + '단계'} ${run.name}, ${PH[run.phase]}</small>`; st.onclick = resume; }
  else { st.textContent = sum ? `${idx + 1}단계 빚으러 가기` : '첫 그릇 빚기'; st.onclick = () => begin('stage', idx); }
  $('endlessBest').textContent = save.endless.count ? `최고 ${save.endless.count}그릇, ${save.endless.score}점` : '깨진 그릇 3개면 문 닫기';
  $('starSum').textContent = `별 ${sum} / 30`;
}
$('endless').onclick = () => begin('endless');

/* ---------- 주문 시작 ---------- */
function begin(mode, i = 0) {
  Sound.start(); G.mode = mode; G.i = i; G.end = mode === 'endless' ? { count: 0, score: 0, lives: 3 } : null; take();
}
/* 흙덩이: 주문보다 낮고 뭉툭하게 시작한다 */
const lump = (o) => { let m = 0; for (const v of o.r) m += v / ROWS; return { H: o.H * 0.74, r: Float32Array.from({ length: ROWS }, (_, k) => { const t = k / (ROWS - 1); return clamp(m * 1.12 + 5, 30, 66) * (1 + 0.1 * Math.sin(t * 3.1) - 0.1 * t); }) }; };
function take(same) {
  G.order = same || (G.mode === 'endless' ? hydrate(endlessOrder(G.end.count)) : STAGES[G.i]);
  G.sc = {}; G.second = false; G.cov = G.rows = G.rgb = G.fall = null; G.mix = [0, 0, 0, 0, 0]; G.rot = 0; Object.assign(G, lump(G.order)); show(); phase('shape');
}
function show() {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close()); $('home').hidden = true; $('work').hidden = false;
  const o = G.order; $('jobName').textContent = G.end ? `${G.end.count + 1}번째 ${o.name}` : `${o.n}단계 ${o.name}`;
  $('lives').hidden = !G.end; if (G.end) { $('lives').innerHTML = [0, 1, 2].map((k) => `<svg class="${k < G.end.lives ? '' : 'off'}"><use href="#i-cup"/></svg>`).join(''); $('lives').setAttribute('role', 'img'); $('lives').setAttribute('aria-label', `남은 기회 ${G.end.lives}번`); }
  $('who').innerHTML = person(o.who); $('say').textContent = o.say; $('want').setAttribute('aria-label', `주문한 ${o.name} 완성 그림`);
  drawWant();
}
function drawWant() {
  const o = G.order, w = $('want'), b = w.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!o || b.width < 10) return;
  w.width = Math.round(b.width * d); w.height = Math.round(b.height * d); stillPot(w, { r: o.r, H: o.H, rgb: o.rgb, rows: wantRows(o), fired: 1 }, Math.min(w.width, w.height) * 0.08);
}
const wantRows = (o) => Array.from({ length: ROWS }, (_, i) => { const t = i / (ROWS - 1); return (o.foot && t < 0.07) || (o.bare && t >= o.bare[0] && t <= o.bare[1]) ? 0 : 1; });
function keep() {
  const o = G.order; save.run = { mode: G.mode, i: G.i, n: o.n, name: o.name, phase: G.phase, r: pack(G.r), H: Math.round(G.H * 10) / 10, sc: G.sc, mix: G.mix, rows: G.rows, second: G.second, end: G.end, order: G.mode === 'endless' ? { ...o, r: undefined, rgb: undefined } : null }; store();
}
function resume() {
  const s = save.run; if (!s) return home(); Sound.start();
  try { G.mode = s.mode; G.i = s.i || 0; G.end = s.end; G.order = s.mode === 'endless' ? hydrate(s.order) : STAGES[G.i]; G.r = Float32Array.from(s.r); G.H = s.H; G.sc = s.sc || {}; G.mix = s.mix || [0, 0, 0, 0, 0]; G.rows = s.rows; G.cov = G.rgb = G.fall = null; G.rot = 0; G.second = s.second; show(); phase(s.phase); } catch (e) { save.run = null; store(); home(); }
}

/* ---------- 단계 전환 ---------- */
const ORDER = ['shape', 'mix', 'paint', 'fire'];
const meter = (id, name, c) => `<div class="meter"><span>${name}<em id="${id}T" style="font-style:normal"></em></span><i id="${id}" style="--c:${c}"></i></div>`;
const setM = (id, v, text) => { const e = $(id); if (e) { e.style.setProperty('--v', clamp(v, 0, 1).toFixed(3)); $(id + 'T').textContent = text; } };
function phase(p) {
  G.phase = p; $('work').dataset.phase = p; G.t = 0; G.lock = 0; bits = []; ptr.down = false; keys.clear(); Sound.quiet(); setTip('');
  [...$('steps').children].forEach((li, k) => { li.className = k < ORDER.indexOf(p) ? 'ok' : k === ORDER.indexOf(p) ? 'now' : ''; if (k === ORDER.indexOf(p)) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  const o = G.order, d = $('dock'), hard = o.hard;
  if (p === 'shape') {
    G.sh = { moist: 1, wob: 0, water: 3, grab: null, kh: G.H * 0.6, kb: false, gain: lerp(0.36, 0.74, hard), dry: 1 / lerp(48, 33, hard), assist: lerp(0.8, 0.25, hard), match: 0, move: 0 };
    d.innerHTML = `<div class="meters">${meter('mMoist', '촉촉함', '#2f6fb2')}${meter('mWob', '흔들림', '#e5532d')}</div><div class="row"><button class="btn" id="bWater" type="button"></button><button class="btn main" id="bDone" type="button">모양 완성</button></div>`;
    $('bWater').onclick = water; $('bDone').onclick = endShape; waterLabel(); scene.setAttribute('aria-label', '물레 위의 흙. 방향키로 옆선을 다듬고 W, S로 높이를 바꿉니다.');
  } else if (p === 'mix') {
    G.mix = G.mix || [0, 0, 0, 0, 0];
    d.innerHTML = `<div class="scoops" id="scoops"></div><div class="jars">${o.jars.map((j, k) => `<button class="jar" type="button" data-j="${j}"><i style="background:rgb(${POWDERS[j].rgb});color:${j === 0 || j === 4 ? '#17302d' : '#fff'}">0</i>${POWDERS[j].name}</button>`).join('')}</div><div class="row"><button class="btn" id="bRinse" type="button">그릇 비우기</button><button class="btn main" id="bDone" type="button">이 색으로 칠하기</button></div>`;
    d.querySelectorAll('.jar').forEach((b) => { b.onclick = () => scoop(+b.dataset.j); }); $('bRinse').onclick = rinse; $('bDone').onclick = endMix; scene.setAttribute('aria-label', '왼쪽은 주문한 색, 오른쪽은 지금 섞은 색'); mixed();
  } else if (p === 'paint') {
    G.rgb = blend(G.mix); G.cov = new Float32Array(ROWS * TURNS); G.want = wantRows(o); G.edge = G.want.map((v, k) => G.want[k - 1] !== undefined && G.want[k - 1] !== v || G.want[k + 1] !== undefined && G.want[k + 1] !== v);
    G.pt = { load: 1, y: G.H * 0.55, on: false, sc: 0, stain: 0, thick: 0 };
    d.innerHTML = `<div class="meters">${meter('mCov', '칠한 정도', '#2f8f6f')}${meter('mLoad', '남은 유약', '#2f6fb2')}</div><button class="btn main" id="bDone" type="button">칠 완성</button>`; $('bDone').onclick = endPaint; scene.setAttribute('aria-label', '돌아가는 그릇. 위아래 방향키로 붓을 옮기고 스페이스로 칠합니다.');
  } else if (p === 'fire') {
    G.rgb = blend(G.mix); if (!G.rows) G.rows = Array(ROWS).fill(1);
    G.fr = kiln(o); d.innerHTML = `<div class="meters">${meter('mCrack', '금', '#e5532d')}${meter('mProg', '굽기', '#b57f12')}</div><button class="btn hold" id="bHold" type="button">불 때기<small>누르면 뜨거워지고 놓으면 식어요</small></button>`;
    const b = $('bHold'); b.onpointerdown = (e) => { e.preventDefault(); Sound.start(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* 이미 뗀 손가락 */ } G.fr.hold = true; }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (G.fr) G.fr.hold = false; }; b.oncontextmenu = (e) => e.preventDefault(); scene.setAttribute('aria-label', '가마와 온도표. 스페이스를 누르고 있으면 온도가 오릅니다.');
  }
  size(); keep();
}
function setTip(s, bad) { const t = $('tip'); if (t.textContent !== s) t.textContent = s; t.hidden = !s; t.classList.toggle('bad', !!bad); }
function pass(k, v, next, name) {
  G.sc[k] = v; G.lock = 1; Sound.quiet(); Sound.done(); const p = $('pop'); p.innerHTML = `${v}점<small>${name}</small>`; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); $('dock').querySelectorAll('button').forEach((b) => { b.disabled = true; });
  later(() => { G.phase = next; phase(next); }, 1000);
}
let waits = []; const later = (f, ms) => waits.push({ f, t: ms / 1000 });

/* ---------- 1. 빚기 ---------- */
const waterLabel = () => { $('bWater').innerHTML = `물 뿌리기<small>${G.sh.water}번 남음</small>`; $('bWater').disabled = !G.sh.water; };
function water() { const s = G.sh; if (G.phase !== 'shape' || !s.water || G.lock) return; s.water--; s.moist = Math.min(1, s.moist + 0.55); Sound.start(); Sound.water(); waterLabel(); for (let i = 0; i < 26; i++) bits.push({ k: 'drop', x: view.cx + (Math.random() - 0.5) * 130 * view.S, y: view.by - G.H * view.S - 50 * view.S + Math.random() * 20, vx: 0, vy: 90 + Math.random() * 120, t: 0.9 }); }
const shapeScore = () => { const v = overlap(G.r, G.H, G.order.r, G.order.H); const top = lerp(0.96, 0.98, G.order.hard); return Math.round(100 * clamp((v - 0.62) / (top - 0.62), 0, 1)); };
function stretch(dh) { const h0 = G.H, h = clamp(h0 + dh, 44, 214), k = Math.pow(h0 / h, 0.35); G.H = h; for (let i = 0; i < ROWS; i++) G.r[i] = clamp(G.r[i] * k, 11, 96); }
function stepShape(dt) {
  const s = G.sh, S = view.S, soft = s.moist > 0.02 ? 1 : 0.16; let speed = 0, hand = null; s.moist = Math.max(0, s.moist - s.dry * dt);
  let X = 0, h = 0, mode = null, side = 1;
  if (ptr.down && s.grab) { side = ptr.x < view.cx ? -1 : 1; X = Math.abs(ptr.x - view.cx) / S; h = (view.by - ptr.y) / (S * UP); mode = s.grab; if (mode === 'rim') h -= s.off; }
  const lift = (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0), kx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), ky = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
  if (lift || kx || ky) s.kb = true;
  if (ky) s.kh = clamp(s.kh + ky * 62 * dt, 0, G.H);
  if (!mode && lift) { mode = 'rim'; h = G.H + lift * 6; }
  if (!mode && kx) { mode = 'side'; h = s.kh; X = radiusAt(G.r, G.H, h) + kx * (keys.has('Shift') ? 3 : 7.5); }
  if (mode === 'rim') { let to = h; if (Math.abs(to - G.order.H) < 5 * s.assist + 1) to = G.order.H; const v = clamp((to - G.H) * 5, -52, 52) * soft; stretch(v * dt); speed = Math.abs(v) * 0.75; hand = { rim: true }; }
  if (mode === 'side') {
    h = clamp(h, 0, G.H); const t = h / G.H * G.order.H, goal = radiusAt(G.order.r, G.order.H, Math.min(h, G.order.H)); if (Math.abs(G.H - G.order.H) < 14 && Math.abs(X - goal) < 5 && ptr.down) X = lerp(X, goal, s.assist);
    const cur = radiusAt(G.r, G.H, h), v = clamp((clamp(X, 11, 95) - cur) * 5.5, -62, 62) * soft, wide = 7.5; void t;
    for (let i = 0; i < ROWS; i++) { const d = (G.H * i / (ROWS - 1) - h) / wide; if (d > -3.2 && d < 3.2) G.r[i] = clamp(G.r[i] + v * dt * Math.exp(-0.5 * d * d), 11, 96); }
    // 손이 지나간 자리는 매끈해진다
    const c = Math.round(h / G.H * (ROWS - 1)); for (let i = Math.max(1, c - 4); i <= Math.min(ROWS - 2, c + 4); i++) G.r[i] = lerp(G.r[i], (G.r[i - 1] + G.r[i + 1]) / 2, Math.min(0.5, dt * 2.2));
    speed = Math.abs(v); hand = { h, side };
  }
  s.move = lerp(s.move, mode ? 0.25 + speed / 62 : 0, Math.min(1, dt * 10)); s.hand = hand;
  s.wob = clamp(s.wob + (Math.pow(speed / 62, 1.6) * s.gain * (s.moist < 0.15 ? 1.9 : 1) - (mode ? 0.12 : 0.42)) * dt, 0, 1.01);
  G.rot += dt * 9.5; Sound.wheel(1); Sound.clay(s.move);
  if (mode && !calm.matches && Math.random() < dt * 14 * s.move) bits.push({ k: 'clay', x: view.cx + side * radiusAt(G.r, G.H, h) * S, y: view.by - h * UP * S, vx: side * (30 + Math.random() * 80), vy: -20 - Math.random() * 60, t: 0.6 });
  if (s.wob >= 1) return collapse();
  if ((G.f = (G.f || 0) + 1) % 5 === 0) {
    s.match = shapeScore(); $('readV').textContent = s.match + '%'; $('readL').textContent = '모양 일치'; setM('mMoist', s.moist, s.moist < 0.02 ? '말랐어요' : Math.round(s.moist * 100) + '%'); setM('mWob', s.wob, s.wob > 0.6 ? '위험' : s.wob > 0.3 ? '조심' : '안정');
    const dh = G.order.H - G.H;
    if (s.wob > 0.55) { setTip('흔들려요! 손을 떼고 잠깐 기다려요', true); if (!s.beep || clock - s.beep > 0.5) { s.beep = clock; Sound.warn(); } }
    else if (s.moist < 0.2) setTip(s.water ? '흙이 말라요. 물을 뿌려 주세요' : '물이 없어요. 이대로 마무리해요', s.moist < 0.03);
    else if (Math.abs(dh) > 5) setTip(dh > 0 ? '위쪽 노란 손잡이를 점선 끝까지 끌어 올려요' : '노란 손잡이를 아래로 내려 키를 맞춰요');
    else setTip(s.match >= 90 ? '모양이 딱 맞아요. 완성해도 좋아요' : '점선을 따라 옆면을 천천히 문질러요');
  }
}
function collapse() {
  G.lock = 2; Sound.quiet(); Sound.flop(); setTip('흙이 주저앉았어요!', true); G.fall = { t: 0, r: Float32Array.from(G.r), H: G.H }; save.run = null; $('dock').querySelectorAll('button').forEach((b) => { b.disabled = true; });
  later(() => finish('collapse'), 1100);
}
function endShape() { if (G.phase !== 'shape' || G.lock) return; pass('shape', shapeScore(), 'mix', '모양 완성'); }

/* ---------- 2. 유약 섞기 ---------- */
const scoops = () => G.mix.reduce((a, b) => a + b, 0), needS = () => G.order.mix.reduce((a, b) => a + b, 0);
function scoop(j) { if (G.phase !== 'mix' || G.lock || !G.order.jars.includes(j)) return; Sound.start(); if (scoops() >= 10) { setTip('그릇이 가득 찼어요. 비우고 다시 섞어요', true); return; } G.mix[j]++; Sound.scoop(j); G.bump = 1; mixed(); keep(); }
function rinse() { if (G.phase !== 'mix' || G.lock) return; G.mix = [0, 0, 0, 0, 0]; Sound.start(); Sound.rinse(); mixed(); keep(); }
function mixed() {
  const n = needS(), m = scoops(), v = colorMatch(blend(G.mix), G.order.rgb); G.mixV = v; let dots = ''; G.mix.forEach((k, j) => { for (let i = 0; i < k; i++) dots += `<i style="background:rgb(${POWDERS[j].rgb})"></i>`; }); for (let i = m; i < n; i++) dots += '<i class="no"></i>';
  $('scoops').innerHTML = `<span>${m} / ${n} 숟갈</span>${dots}`; $('dock').querySelectorAll('.jar').forEach((b) => { b.firstChild.textContent = G.mix[b.dataset.j]; b.setAttribute('aria-label', `${POWDERS[b.dataset.j].name} 한 숟갈 넣기, 지금 ${G.mix[b.dataset.j]}숟갈`); });
  $('bDone').disabled = !m; $('bRinse').disabled = !m; $('readV').textContent = m ? v + '%' : '0%'; $('readL').textContent = '색 일치';
  setTip(!m ? `왼쪽 색이 되도록 가루를 모두 ${n}숟갈 섞어요` : v >= 97 ? '주문한 색이 나왔어요!' : m >= n ? '색이 달라요. 비우고 비율을 바꿔 봐요' : '한 숟갈씩 넣으며 색을 비교해요');
}
function endMix() { if (G.phase !== 'mix' || G.lock || !scoops()) return; G.rows = null; pass('mix', G.mixV, 'paint', '유약 완성'); }

/* ---------- 3. 칠하기 ---------- */
function stepPaint(dt) {
  const p = G.pt, S = view.S, W = 0.36, SPIN = 6.4; G.rot += dt * SPIN; let on = false, phi = 0;
  if (ptr.inside || ptr.down) p.y = clamp((view.by - ptr.y) / (S * UP), -6, G.H + 6);
  const ky = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0); if (ky) { p.y = clamp(p.y + ky * (keys.has(' ') ? 17 : 62) * dt, 0, G.H); p.kb = true; ptr.inside = false; }
  if (keys.has(' ')) { on = true; p.kb = true; p.x = view.cx; }
  if (ptr.down) { const q = radiusAt(G.r, G.H, clamp(p.y, 0, G.H)), X = (ptr.x - view.cx) / S; if (Math.abs(X) < q + 14) { on = true; phi = Math.asin(clamp(X / q, -0.94, 0.94)); } }
  on = on && p.load > 0;
  if (on) {
    // 한 바퀴에 0.85 만큼 쌓인다. 프레임 사이에 돈 만큼 넓게 칠해 빈 줄을 막는다
    const sweep = SPIN * dt, w2 = W + sweep / 2, add = 0.85 * sweep / (2 * w2), cells = Math.ceil(w2 / TAU * TURNS), mid = Math.round((phi + G.rot - sweep / 2) / TAU * TURNS), c = p.y / G.H * (ROWS - 1), half = 8.5 / G.H * (ROWS - 1); let used = 0;
    for (let i = Math.max(0, Math.ceil(c - half - 1)); i <= Math.min(ROWS - 1, c + half + 1); i++) { const e = clamp(half + 1 - Math.abs(i - c), 0, 1); for (let j = -cells; j <= cells; j++) { const k = i * TURNS + (((mid + j) % TURNS) + TURNS) % TURNS; G.cov[k] = Math.min(3.2, G.cov[k] + add * e); used += add * e; } }
    let need = 0; for (const v of G.want) need += v; p.load = Math.max(0, p.load - used / (need * TURNS * lerp(2.9, 2.2, G.order.hard)));
  }
  p.on = on; Sound.wheel(0.4); Sound.brush(on ? 1 : 0);
  if ((G.f = (G.f || 0) + 1) % 5 === 0) {
    paintScore(); setM('mCov', p.done, Math.round(p.done * 100) + '%'); setM('mLoad', p.load, Math.round(p.load * 100) + '%'); $('readV').textContent = Math.round(p.done * 100) + '%'; $('readL').textContent = '고르게 칠함';
    const tapeOn = G.order.foot || G.order.bare;
    if (p.load <= 0) setTip('유약을 다 썼어요. 칠을 마무리해요', true); else if (p.stain > 0.25) setTip('파란 테이프 칸에 유약이 묻었어요', true); else if (p.thick > 0.12) setTip('너무 두꺼운 곳이 있어요. 붓을 계속 움직여요', true);
    else setTip(p.done > 0.95 ? '빈틈없이 발렸어요. 완성해도 좋아요' : tapeOn ? '위아래로 천천히 칠하고 파란 칸은 비워 둬요' : '그릇을 누른 채 위아래로 천천히 칠해요');
  }
}
function paintScore() {
  let good = 0, n = 0, bad = 0, m = 0, thick = 0;
  for (let i = 0; i < ROWS; i++) { if (G.edge[i]) continue; for (let j = 0; j < TURNS; j++) { const c = G.cov[i * TURNS + j]; if (G.want[i]) { n++; good += c > 2.7 ? 0.35 : c > 2.1 ? 0.75 : Math.min(1, c / 0.4); if (c > 2.1) thick++; } else { m++; if (c > 0.3) bad++; } } }
  const p = G.pt; p.done = good / n; p.thick = thick / n; p.stain = m ? bad / m : 0; return Math.round(100 * clamp(p.done * 1.03 - p.stain * 0.35, 0, 1));
}
function endPaint() { if (G.phase !== 'paint' || G.lock) return; const v = paintScore(); G.rows = Array.from({ length: ROWS }, (_, i) => { let s = 0; for (let j = 0; j < TURNS; j++) s += G.cov[i * TURNS + j]; return Math.round(s / TURNS * 100) / 100; }); pass('paint', v, 'fire', '칠 완성'); }

/* ---------- 4. 굽기 ---------- */
function kiln(o) {
  const hd = o.hard, dur = lerp(19, 31, hd), amp = lerp(0, 0.05, hd), ks = [[0, 0.1], [0.08, 0.12], [0.3, 0.5], [0.42, 0.68], [0.56, 0.9], [0.76, 0.9], [1, 0.3]], n = 2 + Math.round(hd * 4), ph = Math.random() * 6;
  const mid = (t) => { const p = clamp(t / dur, 0, 1); let i = 0; while (i < ks.length - 2 && p > ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1], u = (p - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], u * u * (3 - 2 * u) * 0.6 + u * 0.4) + amp * Math.sin(p * n * TAU + ph) * smooth(0.06, 0.2, p); };
  const gusts = []; for (let i = 0; i < (o.wind || 0); i++) gusts.push({ t: dur * (0.25 + 0.6 * (i + 0.25 + Math.random() * 0.5) / o.wind), d: Math.random() < 0.5 ? -1 : 1, hit: false });
  return { t: 0, dur, mid, half: lerp(0.105, 0.056, hd), T: 0.1, v: 0, hold: false, crack: 0, inT: 0, all: 0, trace: [], gusts, inside: true, rate: lerp(1, 1.35, hd), heat: 0, go: false };
}
function stepFire(dt) {
  const f = G.fr, on = f.hold || ptr.down || keys.has(' ') || keys.has('Enter');
  // 처음 누를 때까지 기다려 준다
  if (!f.go) { if (on) f.go = true; else { f.inside = true; setTip('불 때기를 누르면 가마가 시작돼요'); fireRead(f); Sound.fire(0.12); return; } }
  f.t += dt; let push = 0; for (const e of f.gusts) { if (!e.hit && f.t >= e.t) { e.hit = true; Sound.wind(); } if (f.t >= e.t && f.t < e.t + 0.7) push += e.d * 0.9; }
  f.v += ((on ? 0.3 : -0.27) * f.rate - f.v) * Math.min(1, dt * 3.4) + push * dt; f.T += f.v * dt; if (f.T < 0.03) { f.T = 0.03; f.v = Math.max(0, f.v); } if (f.T > 1.06) { f.T = 1.06; f.v = Math.min(0, f.v); }
  const d = Math.abs(f.T - f.mid(f.t)) - f.half; f.inside = d <= 0; f.dir = f.T > f.mid(f.t) ? 1 : -1; f.heat = lerp(f.heat, on ? 1 : 0.25, Math.min(1, dt * 5));
  if (f.t > 1.2) { f.all += dt; if (f.inside) f.inT += dt; else { const c0 = f.crack; f.crack += (0.055 + d * 0.95) * dt * lerp(1, 1.25, G.order.hard); if (((c0 * 6) | 0) !== ((f.crack * 6) | 0)) Sound.crack(); } }
  if (!f.trace.length || f.t - f.trace[f.trace.length - 1][0] > 0.08) { f.trace.push([f.t, f.T]); if (f.trace.length > 60) f.trace.shift(); }
  Sound.fire(0.15 + f.T * 0.5 + f.heat * 0.35); if (Math.random() < dt * (3 + f.heat * 9)) Sound.pop();
  if (!calm.matches && Math.random() < dt * (12 + 40 * f.heat)) bits.push({ k: 'fire', x: (Math.random() - 0.5) * 128, y: 98, vx: (Math.random() - 0.5) * 14, vy: -70 - Math.random() * 90 * f.heat, t: 0.9, z: 30 + Math.random() * 34 });
  if (f.crack >= 1) { G.lock = 2; Sound.quiet(); Sound.smash(); setTip('쩍! 그릇이 갈라졌어요', true); $('bHold').disabled = true; save.run = null; later(() => finish('crack'), 1100); return; }
  if (f.t >= f.dur) { G.lock = 1; G.sc.fire = Math.round(100 * clamp(f.inT / f.all * 1.04 - f.crack * 0.3, 0, 1)); Sound.quiet(); $('bHold').disabled = true; setTip('가마 문을 엽니다'); later(() => finish('ok'), 900); return; }
  if ((G.f = (G.f || 0) + 1) % 4 === 0) { fireRead(f); setTip(f.inside ? (f.t < 4 ? '노란 점을 초록 띠 안에 붙들어 두세요' : '좋아요, 그대로') : f.dir > 0 ? '너무 뜨거워요! 손을 떼세요' : '식고 있어요! 불을 때세요', !f.inside); }
}
function fireRead(f) { $('readV').textContent = Math.round(f.T * 1300) + '°'; $('readL').textContent = f.inside ? '적정 온도' : f.dir > 0 ? '너무 높음' : '너무 낮음'; setM('mCrack', f.crack, Math.round(f.crack * 100) + '%'); setM('mProg', f.t / f.dur, `${Math.max(0, Math.ceil(f.dur - f.t))}초 남음`); }

/* ---------- 결과 ---------- */
function finish(kind) {
  const o = G.order, s = G.sc, ok = kind === 'ok', pts = ok ? Math.round(s.shape * 0.4 + s.mix * 0.15 + s.paint * 0.15 + s.fire * 0.3) : 0; let star = pts >= 92 ? 3 : pts >= 80 ? 2 : pts >= 60 ? 1 : 0; if (G.second) star = Math.min(2, star);
  const good = star > 0; G.phase = 'result'; Sound.quiet(); save.run = null;
  const potOf = { r: pack(G.r), H: Math.round(G.H * 10) / 10, rgb: G.rgb ? G.rgb.map(Math.round) : null, rows: G.rows, sc: pts };
  let newBest = false;
  if (good) save.made++;
  if (G.end) { if (good) { G.end.count++; G.end.score += pts; } else G.end.lives--; if (G.end.count > save.endless.count || (G.end.count === save.endless.count && G.end.score > save.endless.score)) { newBest = G.end.count > 0; save.endless = { count: G.end.count, score: G.end.score }; } }
  else if (good) { newBest = pts > save.best[G.i] && save.best[G.i] > 0; if (pts >= save.best[G.i]) { save.best[G.i] = pts; save.pots[G.i] = potOf; } save.stars[G.i] = Math.max(save.stars[G.i], star); }
  const over = G.end && G.end.lives <= 0;
  $('rStars').innerHTML = over ? '' : starRow(star); [...$('rStars').children].forEach((e, i) => { e.style.animationDelay = 0.35 + i * 0.28 + 's'; });
  $('rTitle').textContent = kind === 'collapse' ? '흙이 주저앉았어요' : kind === 'crack' ? '가마에서 금이 갔어요' : star === 3 ? '가보로 물려줄 그릇' : star === 2 ? '단골 확정인 그릇' : star === 1 ? '쓸 만한 그릇' : '손님이 조용히 나갔어요';
  $('rWho').innerHTML = person(o.who, good ? 'happy' : 'sad'); $('rSay').textContent = good ? o.good : kind === 'ok' ? o.bad : kind === 'collapse' ? '괜찮아요. 저도 월요일마다 그래요.' : '…방금 무슨 소리 났죠?';
  $('rRows').innerHTML = [['모양', s.shape], ['색', s.mix], ['칠', s.paint], ['굽기', s.fire]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v === undefined ? '·' : v}</dd></div>`).join('');
  $('rNote').textContent = over ? `깨진 그릇이 3개라 오늘은 문을 닫아요. ${G.end.count}그릇, 모두 ${G.end.score}점${newBest ? '. 새 기록이에요!' : '.'}` : ok ? `합계 ${pts}점${newBest && !G.end ? ', 새 최고 기록!' : ''}${G.second ? '. 가마를 다시 켠 그릇은 별 2개까지예요' : ''}${G.end ? `. 지금까지 ${G.end.count}그릇 ${G.end.score}점, 기회 ${G.end.lives}번` : !good ? '. 60점부터 손님이 받아 가요' : ''}` : kind === 'collapse' ? '한 번에 확 밀지 말고, 흔들림이 차면 손을 떼세요.' : '점이 띠 밖으로 나가기 전에 미리 떼고 미리 누르세요.';
  const acts = []; const add = (t, f, main) => acts.push([t, f, main]);
  if (over) { add('무한 주문 다시 열기', () => begin('endless'), true); add('인증서 보기', () => { home(); certOpen(); }); add('진열장으로', home); }
  else if (G.end) { add('다음 주문 받기', resume, true); add('인증서 보기', () => { home(); certOpen(); }); add('진열장으로', home); }
  else if (good) { if (G.i < 9) add(`${G.i + 2}단계 ${STAGES[G.i + 1].name}`, () => begin('stage', G.i + 1), true); else add('공방 인증서 받기', () => { home(); certOpen(); }, true); add('다시 빚기', () => begin('stage', G.i)); add('진열장으로', home); }
  else { add('바로 다시 빚기', () => begin('stage', G.i), true); if (s.paint !== undefined && s.shape >= 40) add('가마만 다시 켜기', () => { G.second = true; delete G.sc.fire; show(); phase('fire'); }); add('진열장으로', home); }
  const box = $('rActs'); box.textContent = ''; acts.forEach(([t, f, main]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (main ? ' main' : ''); b.textContent = t; b.onclick = () => { $('dResult').close(); f(); }; box.append(b); });
  G.res = { o: kind === 'collapse' ? { r: G.r, H: G.H, clay: CLAY.wet, wet: 1 } : { ...potOf, fired: 1, crack: kind === 'crack' ? 0.95 : ok && s.fire < 60 ? 0.3 : 0 }, t: 0 };
  // 무한 주문은 결과 화면에서 나가도 다음 주문부터 이어진다
  if (G.end && !over) { const n = hydrate(endlessOrder(G.end.count)), l = lump(n); save.run = { mode: 'endless', i: 0, n: 0, name: n.name, phase: 'shape', r: pack(l.r), H: l.H, sc: {}, mix: null, rows: null, second: false, end: G.end, order: { ...n, r: undefined, rgb: undefined } }; }
  store(); $('dResult').showModal(); $('dResult').scrollTop = 0; box.firstChild.focus({ preventScroll: true });
  if (good) { Sound.ding(pts / 100); for (let i = 0; i < star; i++) setTimeout(() => Sound.star(i), 420 + i * 280); } else if (ok) Sound.sorry();
}
function drawResult(dt) {
  const cv = $('rPot'), g = cv.getContext('2d'), R = G.res, o = R.o; R.t += dt; g.clearRect(0, 0, 440, 330);
  g.fillStyle = C.wall2; for (const [dx, dy] of [[0, 0], [92, 0], [0, 100], [92, 100]]) { const x = 120 + dx + dy * 0.25, y = 20 + dy; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 84, y); g.lineTo(x + 107, y + 92); g.lineTo(x + 23, y + 92); g.fill(); }
  const S = Math.min(1.42, 270 / (2 * maxOf(o.r)), 292 / (o.H * UP + (o.r[0] + o.r[ROWS - 1]) * TILT)), y = 318 - o.r[0] * TILT * S; oval(g, 226, y + 4, o.r[0] * S * 1.2, o.r[0] * TILT * S * 1.3, 'rgba(8,24,22,.4)');
  painter.paint({ ...o, s: S * 1.15, rot: calm.matches ? 0 : R.t * 0.9 }).put(g, 220, y, S);
}

/* ---------- 화면 크기 ---------- */
function size() {
  if ($('work').hidden) return; const b = scene.parentElement.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), w = b.width, h = b.height; if (w < 10 || h < 10) return;
  scene.width = Math.round(w * dpr); scene.height = Math.round(h * dpr); const tH = G.order ? Math.max(G.order.H, G.H) : 150, v = { w, h, dpr };
  const pad = 44, bot = 58; // 아래 도움말 자리
  v.S = Math.min(w / 262, (h - pad - bot) / (Math.max(tH, 96) * UP + 30 + 62)); v.cx = w / 2; v.by = h - bot - 34 * v.S; const used = (Math.max(tH, 96) * UP + 92) * v.S; v.by -= Math.max(0, (h - pad - bot - used) * 0.38);
  v.tall = h > w * 0.85; view = v;
  if (v.tall) { const kh = (h - 50) * (h < 500 ? 0.42 : 0.48); v.k = { x: w / 2, y: 46 + kh * 0.47, s: Math.min(w / 300, kh / 268) }; const cy = v.k.y + 152 * v.k.s; v.chart = { x: 12, y: cy, w: w - 24, h: h - cy - 52 }; }
  else { const s = Math.min(w * 0.44 / 268, (h - 66) / 270); v.k = { x: w * 0.235, y: h - 158 * s - 8, s }; v.chart = { x: w * 0.47, y: 86, w: w * 0.53 - 16, h: h - 86 - 60 }; }
  drawWant(); back = document.createElement('canvas'); back.width = scene.width; back.height = scene.height; const g = back.getContext('2d'); g.scale(dpr, dpr); if (G.phase === 'fire') kilnBack(g, w, h, v.k); else room(g, w, h, v);
}
new ResizeObserver(size).observe(scene.parentElement);

/* ---------- 그리기 ---------- */
function drawBits(g, dt) {
  for (const b of bits) { b.t -= dt; if (b.k === 'fire') continue; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 420 * dt; g.fillStyle = b.k === 'drop' ? '#a9d8ee' : b.k === 'clay' ? '#a67c60' : b.c; g.beginPath(); g.arc(b.x, b.y, b.k === 'drop' ? 2.4 : 2.8, 0, TAU); g.fill(); } bits = bits.filter((b) => b.t > 0);
}
function draw(dt) {
  const g = ctx, v = view, S = v.S; if (!back) return; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); const qs = clamp(S * v.dpr, 0.8, quality);
  if (G.phase === 'shape') {
    const s = G.sh, o = G.order; wheelDisc(g, v, G.rot);
    if (G.fall) { const f = G.fall; f.t += dt; const u = smooth(0, 0.8, f.t); G.H = lerp(f.H, f.H * 0.34, u); for (let i = 0; i < ROWS; i++) { const t = i / (ROWS - 1); G.r[i] = lerp(f.r[i], (92 - 44 * t) * (1 + 0.09 * Math.sin(i * 1.3)), u); } }
    else { outline(g, o.r, o.H, v.cx, v.by, S); g.fillStyle = 'rgba(243,245,240,.16)'; g.fill(); }
    const w = calm.matches ? 0 : s.wob * s.wob * 0.17, fx = G.fall ? Math.sin(G.fall.t * 9) * 0.12 : 0;
    painter.paint({ r: G.r, H: G.H, s: qs, rot: G.rot, clay: CLAY.wet, wet: 0.35 + s.moist * 0.65 }).put(g, v.cx, v.by, S, Math.sin(G.rot) * w + fx);
    if (!G.fall) {
      g.lineWidth = 3; g.strokeStyle = 'rgba(10,28,25,.55)'; g.setLineDash([]); outline(g, o.r, o.H, v.cx, v.by, S); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.setLineDash([7, 5]); g.stroke(); g.setLineDash([]);
      const ty = v.by - G.H * UP * S - G.r[ROWS - 1] * TILT * S - 17 * S, hot = s.grab === 'rim' && ptr.down; g.fillStyle = hot ? '#ffd672' : C.gold; g.beginPath(); g.roundRect(v.cx - 27 * S, ty - 9 * S, 54 * S, 18 * S, 9 * S); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(v.cx - 4.5 * S, ty + d * 1.8 * S); g.lineTo(v.cx, ty + d * 6 * S); g.lineTo(v.cx + 4.5 * S, ty + d * 1.8 * S); } g.stroke();
      const hd = s.hand; if (hd && !hd.rim) { rib(g, v.cx + hd.side * radiusAt(G.r, G.H, hd.h) * S, v.by - hd.h * UP * S, S, hd.side); }
      else if (s.kb && !ptr.down) { const y = v.by - s.kh * UP * S, q = radiusAt(G.r, G.H, s.kh) * S; rib(g, v.cx + q, y, S, 1); }
    }
  } else if (G.phase === 'mix') {
    const o = G.order, c = blend(G.mix), s2 = Math.min(S * (v.tall ? 0.95 : 0.7), v.w * 0.21 / maxOf(o.r), v.w * 0.21 / maxOf(G.r)), y = v.by + 4 * S, dx = Math.min(v.w * 0.25, 150 * S); G.bump = Math.max(0, (G.bump || 0) - dt * 4);
    [[-dx, o.rgb, '주문한 색'], [dx, c, '섞은 색']].forEach(([x, rgb, n], i) => {
      const k = i ? s2 * (1 + G.bump * 0.05) : s2, r = i ? G.r : o.r, H = i ? G.H : o.H; oval(g, v.cx + x + 5, y + 3, r[0] * k * 1.25, r[0] * TILT * k * 1.3 + 2, 'rgba(70,40,15,.45)');
      painter.paint({ r, H, s: Math.max(0.8, k * v.dpr), clay: CLAY.bisque, rgb: rgb || undefined, fired: rgb ? 1 : 0 }).put(g, v.cx + x, y, k); const ly = y + r[0] * TILT * k + 21; g.fillStyle = C.paper; g.beginPath(); g.roundRect(v.cx + x - 44, ly - 13, 88, 27, 5); g.fill(); label(g, n, v.cx + x, ly + 1, 15, C.ink);
    });
  } else if (G.phase === 'paint') {
    wheelDisc(g, v, G.rot, true); painter.paint({ r: G.r, H: G.H, s: qs, rot: G.rot, clay: CLAY.bisque, rgb: G.rgb, cov: G.cov, ring: 0.03 }).put(g, v.cx, v.by, S);
    const o = G.order; if (o.foot) tape(g, v, G.r, G.H, 0, 0.07); if (o.bare) tape(g, v, G.r, G.H, ...o.bare);
    const p = G.pt, y = v.by - clamp(p.y, 0, G.H) * UP * S; let x = v.cx; if (ptr.inside || ptr.down) { x = ptr.x; } g.save(); brush(g, x, ptr.inside || ptr.down ? clamp(ptr.y, y - 8 * S, y + 60) : y + radiusAt(G.r, G.H, clamp(p.y, 0, G.H)) * TILT * S, S, G.rgb, p.on); g.restore();
  } else if (G.phase === 'fire') {
    const f = G.fr, k = v.k, col = mixCol(f.T + (f.heat - 0.4) * 0.06); g.save(); arch(g, k.x, k.y, k.s, -7); g.clip(); g.fillStyle = `rgb(${col.map((c) => c | 0)})`; g.fillRect(k.x - 90 * k.s, k.y - 110 * k.s, 180 * k.s, 220 * k.s);
    const sp = glowSprite(), flames = (front) => { g.globalCompositeOperation = 'lighter'; for (const b of bits) { if (b.k !== 'fire' || (b.z > 48) !== front) continue; const q = b.z * (0.5 + b.t) * k.s; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = clamp(b.t, 0, 1) * (front ? 0.4 : 0.75); g.drawImage(sp, k.x + b.x * k.s - q / 2, k.y + b.y * k.s - q * 0.7, q, q * 1.5); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
    flames(false); g.fillStyle = '#4a2018'; g.fillRect(k.x - 90 * k.s, k.y + 84 * k.s, 180 * k.s, 20 * k.s); oval(g, k.x, k.y + 82 * k.s, 62 * k.s, 11 * k.s, '#6a3022');
    const fit = Math.min(112 / (2 * maxOf(G.r)), 140 / (G.H * UP + 24)), done = f.t / f.dur; painter.paint({ r: G.r, H: G.H, s: Math.max(0.7, fit * k.s * v.dpr), clay: CLAY.bisque, rgb: G.rgb, rows: G.rows, fired: smooth(0.4, 0.85, done), heat: f.T * 0.95, crack: f.crack * 1.02 }).put(g, k.x, k.y + 80 * k.s, fit * k.s, G.lock === 2 ? 0.05 : 0); flames(true); g.restore();
    chart(g, v.chart, f, clock);
  }
  drawBits(g, dt);
}

/* ---------- 반복 ---------- */
let last = 0, slow = 0; const paused = () => document.hidden || $('dPause').open || $('dCert').open;
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (paused() || G.phase === 'home') return;
  if (G.phase === 'result') { if ($('dResult').open) drawResult(dt); return; }
  clock += dt; G.t += dt; if (waits.length) { const due = []; waits = waits.filter((w) => { w.t -= dt; if (w.t <= 0) { due.push(w.f); return false; } return true; }); due.forEach((f) => f()); if (G.phase === 'result' || G.phase === 'home') return; }
  if (!G.lock) { if (G.phase === 'shape') stepShape(dt); else if (G.phase === 'paint') stepPaint(dt); else if (G.phase === 'fire') stepFire(dt); }
  const t = performance.now(); draw(dt); const c = performance.now() - t; slow = lerp(slow, c, 0.05); if (slow > 14 && quality > 1) quality -= 0.05; else if (slow < 6 && quality < 2.4) quality += 0.01;
}
requestAnimationFrame(tick);

/* ---------- 조작 ---------- */
const at = (e) => { const b = scene.getBoundingClientRect(); ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; };
scene.addEventListener('pointerdown', (e) => {
  if (ptr.down || e.button > 0) return; e.preventDefault(); scene.focus({ preventScroll: true }); Sound.start(); at(e); ptr.id = e.pointerId; try { scene.setPointerCapture(e.pointerId); } catch (x) { /* 이미 뗀 손가락 */ } ptr.down = true; ptr.inside = true;
  if (G.phase === 'shape' && !G.lock) { const s = G.sh, h = (view.by - ptr.y) / (view.S * UP); s.kb = false; const top = G.H + G.r[ROWS - 1] * TILT * 0.75; s.grab = h > top && Math.abs(ptr.x - view.cx) < 62 * view.S ? 'rim' : 'side'; s.off = h - G.H; }
});
scene.addEventListener('pointermove', (e) => { if (ptr.down && e.pointerId !== ptr.id) return; at(e); ptr.inside = e.pointerType === 'mouse' || ptr.down; });
const lift = (e) => { if (e.pointerId !== ptr.id) return; ptr.down = false; if (e.pointerType !== 'mouse') ptr.inside = false; if (G.sh) G.sh.grab = null; };
scene.addEventListener('pointerup', lift); scene.addEventListener('pointercancel', lift); scene.addEventListener('lostpointercapture', lift); scene.addEventListener('pointerleave', () => { if (!ptr.down) ptr.inside = false; }); scene.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('click', (e) => { const b = e.target.closest?.('#dock button'); if (b && e.detail > 0) b.blur(); });
const norm = (k) => (k.length === 1 ? ({ ㅈ: 'w', ㄴ: 's', ㅡ: 'm', ㅔ: 'p' }[k] || k.toLowerCase()) : k);
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return; const k = norm(e.key);
  if (k === 'm') { mute(!save.muted); return; } if (document.querySelector('dialog[open]') || !ORDER.includes(G.phase)) return;
  if (k === 'Escape' || k === 'p') { e.preventDefault(); pause(); return; }
  const btn = e.target.tagName === 'BUTTON' && e.target.id !== 'bHold'; if (btn && (k === ' ' || k === 'Enter')) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', 'Backspace'].includes(k)) e.preventDefault(); Sound.start(); keys.add(k); if (e.repeat) return;
  if (G.phase === 'shape') { if (k === ' ') water(); if (k === 'Enter') endShape(); }
  else if (G.phase === 'mix') { const j = G.order.jars[+k - 1]; if (j !== undefined) scoop(j); if (k === 'Backspace') rinse(); if (k === 'Enter') endMix(); }
  else if (G.phase === 'paint' && k === 'Enter') endPaint();
});
addEventListener('keyup', (e) => { keys.delete(norm(e.key)); if (e.key === 'Shift') keys.delete('Shift'); });
const calmDown = () => { keys.clear(); ptr.down = false; if (G.fr) G.fr.hold = false; };
addEventListener('blur', calmDown);
document.addEventListener('visibilitychange', () => { Sound.hidden(document.hidden); if (document.hidden) { calmDown(); if (ORDER.includes(G.phase) && !G.lock && !document.querySelector('dialog[open]')) pause(); } });
function pause() { if (!ORDER.includes(G.phase) || G.lock) return; calmDown(); Sound.quiet(); $('dPause').showModal(); }
$('pause').onclick = pause; $('pGo').onclick = () => $('dPause').close(); $('pRetry').onclick = () => { $('dPause').close(); if (G.end) take(G.order); else begin('stage', G.i); }; $('pHome').onclick = () => { $('dPause').close(); if (G.phase === 'shape') keep(); home(); };
$('dResult').addEventListener('cancel', (e) => e.preventDefault());

/* ---------- 소리 ---------- */
function mute(v) { save.muted = v; Sound.setMuted(v); store(); document.querySelectorAll('.mute').forEach((b) => { b.innerHTML = icon(v ? 'off' : 'on'); b.setAttribute('aria-label', v ? '소리 켜기' : '소리 끄기'); }); }
document.querySelectorAll('.mute').forEach((b) => { b.onclick = () => { Sound.start(); mute(!save.muted); if (!save.muted) Sound.tap(); }; });

/* ---------- 인증서 ---------- */
let certJob = Promise.resolve();
const certInfo = () => { const d = new Date(), i = save.pots.map((p, k) => p && { ...p, k }).filter(Boolean).sort((a, b) => b.sc - a.sc || b.k - a.k); return { name: save.name.trim(), stars: total(), made: save.made, endless: save.endless.count, best: Math.max(0, ...save.best), date: `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`, pots: i }; };
const certDraw = () => { certJob = certJob.then(() => drawCertificate($('certCv'), certInfo())); return certJob; };
function certOpen() { $('certName').value = save.name; $('certMsg').textContent = ''; $('dCert').showModal(); certDraw(); }
$('certOpen').onclick = () => { Sound.start(); certOpen(); }; $('certClose').onclick = () => $('dCert').close();
let nameT = 0; $('certName').oninput = (e) => { save.name = e.target.value.slice(0, 12); clearTimeout(nameT); nameT = setTimeout(() => { store(); certDraw(); }, 250); };
$('certSave').onclick = async () => {
  clearTimeout(nameT); store(); await certDraw();
  $('certCv').toBlob((b) => { if (!b) { $('certMsg').textContent = '그림을 만들지 못했어요. 한 번 더 눌러 주세요.'; return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '도자기공방_인증서.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); $('certMsg').textContent = '저장했어요. 내려받은 파일을 확인해 주세요.'; Sound.done(); }, 'image/png');
};
mute(save.muted); home(); document.fonts?.ready.then(() => { if (G.phase === 'home') return; size(); });
