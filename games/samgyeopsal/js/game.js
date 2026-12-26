(function () {
  'use strict';
  const A = window.Art, { lerp, clamp } = A, $ = (id) => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
  const store = { get(k) { try { return localStorage.getItem('samgyeop.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('samgyeop.' + k, v); } catch (e) { /* 저장이 막힌 앱 내 브라우저 */ } } };
  const readJSON = (k, d) => { try { return JSON.parse(store.get(k)) || d; } catch (e) { return d; } };
  const cv = $('game'), ctx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, keys = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const RAW = .55, GOLD0 = .72, GOLD1 = 1.02, BURNT = 1.25;                       // 굽기 게이지 경계
  const KEYROW = { 3: ['Q', 'W', 'E'], 4: ['Q', 'W', 'A', 'S'], 5: ['Q', 'W', 'E', 'A', 'S'], 6: ['Q', 'W', 'E', 'A', 'S', 'D'] };

  /* ---------- 저장 ---------- */
  let stars = readJSON('stars', []); if (!Array.isArray(stars)) stars = []; stars = STAGES.map((x, i) => clamp(Math.floor(+stars[i]) || 0, 0, 3));
  const life = Object.assign({ perfect: 0, burnt: 0, served: 0 }, readJSON('life', {})); for (const k in life) life[k] = Math.max(0, Math.floor(+life[k]) || 0);
  const cleared = () => { let n = 0; while (n < 10 && stars[n] > 0) n++; return n; }, nextUp = () => Math.min(10, cleared() + 1), starSum = () => stars.reduce((a, b) => a + b, 0);
  let best = Math.max(0, Math.floor(+store.get('best')) || 0);

  /* ---------- 상태 ---------- */
  let W = 800, H = 1180, S = 1, L = null, wall = null, table = null, plate = null, phase = 'title', clock = 0, G = null, pieces = [], guests = [], floats = [], puffs = [], flying = [], ev = null, shake = 0, swap = 0, lastT = 0, timer = 0;
  const stg = () => STAGES[G.stage - 1];
  /* 무한 모드는 대접한 접시 수로 난도가 오른다 */
  function rules() {
    if (G.stage) return stg(); const n = G.served;
    return { guests: ['maknae', 'dongi', 'gwajang', 'bujang', 'timjang', 'daeri', 'daepyo'], items: n < 6 ? { pork: 1.5, hang: 1 } : n < 14 ? { pork: 1.5, hang: 1, kimchi: 1, garlic: .8 } : { pork: 1.4, hang: 1, kimchi: .8, garlic: .6, beef: 1 },
      slots: n < 8 ? 4 : n < 20 ? 5 : 6, seats: n < 10 ? 3 : 4, rate: .24 + Math.min(.11, n * .0016), pat: 42 - Math.min(20, n * .3), ev: ['thief'].concat(n >= 8 ? ['flame'] : [], n >= 14 ? ['latte'] : [], n >= 20 ? ['toast'] : []), gap: Math.max(4.6, 9 - n * .07), grime: n >= 12 ? .024 : 0 };
  }
  let R = null;
  function fresh(stage) {
    G = { stage: stage || 0, goal: stage ? STAGES[stage - 1].goal : 0, served: 0, perfect: 0, burnt: 0, streak: 0, mind: 100, grime: 0, evT: 5.5, evN: 0, t: 0, guide: stage === 1 ? 0 : 9 };
    R = rules(); pieces = []; floats = []; puffs = []; flying = []; ev = null; shake = swap = 0;
    const n = G.stage ? R.guests.length : R.seats; guests = []; for (let i = 0; i < n; i++) guests.push(seat(i)); place();
  }
  function seat(i) { const type = G.stage ? R.guests[i] : pick(R.guests.filter((x) => !guests.some((g) => g && g.type === x))); return { type, i, order: null, pat: 0, max: 1, wait: .3 + i * (G.stage && G.stage < 3 ? 1.5 : 2.4), mood: '', moodT: 0, x: 0, say: null, blink: rnd(1, 4), hop: 0 }; }
  const picky = (g) => g.type === 'bujang' || g.type === 'daepyo';
  function newOrder(g) {
    let e = Object.entries(R.items); if (picky(g)) e = e.filter((x) => KINDS[x[0]].steps.length > 1 && x[0] !== 'kimchi'); if (g.type === 'daepyo') e = e.map((x) => [x[0], x[0] === 'beef' ? 3 : x[1]]);
    e = e.map((x) => [x[0], x[1] / (1 + guests.filter((q) => q.order === x[0]).length)]); let r = Math.random() * e.reduce((a, x) => a + x[1], 0), k = e[0][0]; for (const x of e) { r -= x[1]; if (r <= 0) { k = x[0]; break; } }
    g.order = k; g.max = g.pat = R.pat * rnd(.92, 1.1); snd('order');
  }
  const snd = (n, a) => { if (phase !== 'title') Sound.play(n, a); };

  /* ---------- 배치 ---------- */
  function layout() {
    const ex = H - 1180, TY = Math.max(480 + ex * .3, W / H >= 1.5 ? 0 : 60 / S + 428), trayY = H - 178 - Math.min(26, ex * .06), top = TY + 36, bot = trayY - 26, gh = Math.min(620, bot - top); L = { TY, trayY, gy: (top + bot) / 2 - 4, gw: 738, gh };
  }
  function slotPos(i, n) { const rows = n === 3 ? [3] : n === 4 ? [2, 2] : n === 5 ? [3, 2] : [3, 3]; let r = 0, k = i; while (k >= rows[r]) { k -= rows[r]; r++; } const cols = rows[r], step = n === 4 ? 330 : 236; return { x: (k - (cols - 1) / 2) * step, y: L.gy - 6 + (r - (rows.length - 1) / 2) * L.gh * .47 }; }
  const slotScale = () => (R.slots === 4 ? 1.24 : R.slots === 3 ? 1.12 : 1.06);
  function trayCells() { const k = Object.keys(R.items), n = k.length + (R.grime ? 1 : 0), w = Math.min(166, 776 / n); return k.concat(R.grime ? ['bell'] : []).map((id, i) => ({ id, x: (i - (n - 1) / 2) * w, y: L.trayY + 78, w })); }
  function place() { if (!L) return; const n = guests.length, step = Math.min(270, Math.min(W - 40, 1040) / Math.max(n, 2.4)); guests.forEach((g, i) => { g.x = (i - (n - 1) / 2) * step; }); }

  /* ---------- 연출 ---------- */
  function float(s, x, y, size, col, d) { floats.push({ s, x, y, size, col, t: 0, d: d || .9 }); }
  function puff(x, y, dark, n) { for (let i = 0; i < (n || 1); i++) if (puffs.length < 46) puffs.push({ x: x + rnd(-50, 50), y: y + rnd(-14, 10), r: rnd(12, 26), t: 0, d: rnd(.8, 1.5), dark }); }
  function say(g, s, d) { g.say = { s, t: 0, d: d || 1.5 }; }
  function mind(v) { if (phase !== 'play') return; G.mind = clamp(G.mind + v, 0, 100); hud(); if (G.mind <= 0) fail(); }
  const SAY = { perfect: ['미쳤다', '이 집 잘하네', '굽기 천재?', '육즙 뭐야', '집게 뺏지 마'], ok: ['음, 먹을 만해', '나쁘지 않네', '괜찮아'], raw: ['피가 보이는데?', '아직 음메 하는데?', '이거 육회야?'], late: ['고기 언제 나와?', '나 집에 간다', '물만 세 잔째'], pickyNo: ['노릇하게 달라니까!', '이게 노릇한 거야?', '다시 구워 와'], thief: ['아 들켰네', '한 점만…', '익은 줄 알았지'], stolen: ['냠. 벌써 먹었지롱', '먼저 먹는 게 임자야'] };
  const LATTE = ['라떼는 말이야…', '내가 신입 땐 말이야…', '요즘 친구들은 참…', '회식이 다 일이야…', '내가 이 불판을 말이야…'];

  /* ---------- 고기 ---------- */
  const cur = (p) => (p.down === 'a' ? p.a : p.b), two = (p) => KINDS[p.kind].steps[0] === 'flip';
  const isBurnt = (p) => Math.max(p.a, p.b) >= BURNT;
  function quality(p) { const v = two(p) ? [p.a, p.b] : [p.a]; if (Math.max(...v) >= BURNT) return 'burnt'; if (Math.min(...v) < RAW) return 'raw'; return v.every((d) => d >= GOLD0 && d <= GOLD1) ? 'perfect' : 'ok'; }
  const nextStep = (p) => (isBurnt(p) ? 'toss' : KINDS[p.kind].steps[p.idx]);
  function put(kind) {
    if (phase !== 'play' || swap > 0) return; const used = pieces.map((p) => p.slot); let i = 0; while (used.includes(i)) i++;
    if (i >= R.slots) { float('불판이 꽉 찼어요', 0, L.trayY - 40, 42, '#fff', .8); return; }
    pieces.push({ kind, slot: i, a: 0, b: 0, down: 'a', idx: 0, cut: false, lock: .16, born: 0, spin: 0, snip: 0, fire: 0, warned: false, smoke: 0 }); const q = slotPos(i, R.slots); puff(q.x, q.y - 20, false, 4); snd('put'); if (G.guide === 0) G.guide = 1;
  }
  function act(p) {
    if (phase !== 'play' || swap > 0 || p.lock > 0) return; const q = slotPos(p.slot, R.slots);
    if (ev && ev.type === 'thief' && ev.p === p) { block(); return; }
    if (p.fire > 0) { p.fire = 0; p.lock = .12; snd('out'); puff(q.x, q.y, false, 6); float('치익!', q.x, q.y - 70, 46, '#bfe9ff', .6); return; }
    const s = nextStep(p);
    if (s === 'toss') { pieces.splice(pieces.indexOf(p), 1); G.burnt++; life.burnt++; G.streak = 0; snd('toss'); float('숯이 됐어요', q.x, q.y - 60, 44, '#ff6a4d'); puff(q.x, q.y, true, 5); mind(-8); return; }
    if (s === 'flip') {
      const d = cur(p); p.down = p.down === 'a' ? 'b' : 'a'; p.spin = 1; p.lock = .2; snd('flip'); puff(q.x, q.y, false, 3);
      if (d >= RAW) { p.idx++; if (d >= GOLD0 && d <= GOLD1) float('노릇!', q.x, q.y - 74, 46, '#ffd62e', .6); if (G.guide === 1) G.guide = 2; } else float('아직 생고기예요', q.x, q.y - 74, 38, '#ffc3c8', .8); return;
    }
    if (s === 'cut') { p.idx++; p.cut = true; p.snip = 1; p.lock = .3; snd('snip'); if (G.guide === 2) G.guide = 3; return; }
    serve(p, q);
  }
  function serve(p, q) {
    const v = quality(p), want = guests.filter((g) => g.order === p.kind).sort((a, b) => (v === 'perfect' ? picky(b) - picky(a) : picky(a) - picky(b)) || a.pat - b.pat)[0];
    pieces.splice(pieces.indexOf(p), 1); if (G.guide === 3) G.guide = 9;
    if (!want) { flying.push({ p, x0: q.x, y0: q.y, x1: 0, y1: H + 60, t: 0 }); float(v === 'raw' ? '주문이 없어요' : '몰래 내가 냠', q.x, q.y - 60, 42, '#fff'); snd('yum'); return; }
    flying.push({ p, x0: q.x, y0: q.y, x1: want.x, y1: L.TY - 96, t: 0 }); const y = L.TY - 22;
    if (v === 'raw') { want.mood = 'yuck'; want.moodT = 1.6; say(want, pick(SAY.raw)); G.streak = 0; float('생고기 -14', want.x, y, 44, '#ff9aa6'); snd('bad'); mind(-14); return; }
    if (picky(want) && v !== 'perfect') { want.mood = 'angry'; want.moodT = 1.6; say(want, pick(SAY.pickyNo)); G.streak = 0; float('민심 -10', want.x, y, 44, '#ff9aa6'); snd('bad'); mind(-10); return; }
    want.order = null; want.wait = rnd(1, 2.2) + (G.stage === 1 ? -.6 : 0); want.mood = 'yum'; want.moodT = 1.5; want.hop = 1; G.served++; life.served++;
    if (v === 'perfect') { G.perfect++; life.perfect++; G.streak++; say(want, pick(SAY.perfect)); float(G.streak > 1 ? '완벽 ' + G.streak + '연속!' : '완벽!', want.x, y, 54, '#ffd62e', 1); snd('serve', G.streak); mind(2); if (G.streak % 5 === 0) { float('쌈 한 입, 민심 +6', 0, L.gy, 56, '#b9f28a', 1.2); mind(6); } } else { G.streak = 0; say(want, pick(SAY.ok)); float('무난', want.x, y, 44, '#fff'); snd('serve', 0); }
    hud(); if (!G.stage) { const o = R; R = rules(); if (o.slots !== R.slots) float('불판 자리 +1', 0, L.gy, 56, '#ffd62e', 1.2); if (R.seats > guests.length) { guests.push(seat(guests.length)); place(); } if (Math.random() < .35) want.leave = 1.4; }
    if (G.goal && G.served >= G.goal) win();
  }

  /* ---------- 방해 요소 ---------- */
  function startEvent() {
    const list = R.ev; if (!list.length || ev) return; const type = G.evN === 0 && G.stage ? list[0] : pick(list), hot = pieces.filter((p) => p.fire <= 0 && !isBurnt(p)); G.evN++;
    if (type === 'thief') { if (!hot.length) return false; const g = guests.find((x) => x.type === 'gwajang') || pick(guests), p = hot.sort((a, b) => (b.a + b.b) - (a.a + a.b))[0]; ev = { type, p, g, t: 0, d: G.stage === 4 ? 2.6 : 2.1 }; say(g, '한 점만…', 1.6); snd('thief'); }
    else if (type === 'flame') { if (!hot.length) return false; const p = pick(hot); p.fire = 4.5; snd('fire'); const q = slotPos(p.slot, R.slots); float('불쇼!', q.x, q.y - 100, 54, '#ff8a2a', .8); if (G.stage === 10 && hot.length > 3) pick(hot).fire = 4.5; }
    else if (type === 'latte') { ev = { type, side: Math.random() < .5 ? -1 : 1, t: 0, d: 7, left: 3, s: pick(LATTE) }; const g = guests.find((x) => x.type === 'bujang') || pick(guests); ev.g = g; snd('talk'); }
    else { ev = { type, t: 0, d: G.stage === 9 ? 2.8 : 2.4 }; snd('bell'); }
    return true;
  }
  function block() { const g = ev.g, q = slotPos(ev.p.slot, R.slots); g.mood = 'worry'; g.moodT = 1.2; say(g, pick(SAY.thief), 1.1); snd('whack'); float('탁!', q.x, q.y - 50, 66, '#ffd62e', .5); shake = calm ? 0 : 7; ev.p.lock = .15; ev = null; }
  function nod() { ev.left--; ev.bump = 1; snd('nod'); float(pick(['네네', '맞습니다', '아 진짜요?', '대단하십니다']), ev.side * 180, L.gy - 150 + rnd(-20, 20), 44, '#fff', .6); if (ev.left <= 0) ev = null; }
  function clink() { ev = null; snd('clink'); shake = calm ? 0 : 6; float('짠!', 0, L.gy, 96, '#ffd62e', .7); mind(1); }
  function bell() { if (phase !== 'play' || swap > 0) return; if (G.grime < .35) { float('아직 쓸 만해요', 0, L.trayY - 40, 40, '#fff', .7); return; } swap = 1.3; snd('bell'); snd('plate'); float('이모가 불판 갈아주는 중', 0, L.trayY - 40, 42, '#fff', 1.2); if (ev && ev.type === 'thief') ev = null; }

  /* ---------- 진행 ---------- */
  function tick(dt) {
    clock += dt; for (const f of floats) f.t += dt; floats = floats.filter((f) => f.t < f.d); for (const p of puffs) { p.t += dt; p.y -= 95 * dt; p.r += 26 * dt; } puffs = puffs.filter((p) => p.t < p.d); for (const f of flying) f.t += dt / .34; flying = flying.filter((f) => f.t < 1);
    guests.forEach((g) => { g.moodT = Math.max(0, g.moodT - dt); g.hop = Math.max(0, g.hop - dt * 2.5); if (g.say && (g.say.t += dt) > g.say.d) g.say = null; g.blink -= dt; if (g.blink < -.12) g.blink = rnd(1.6, 4.5); });
    for (const p of pieces) { p.born = Math.min(1, p.born + dt * 7); p.spin = Math.max(0, p.spin - dt * 5); p.snip = Math.max(0, p.snip - dt * 3); p.lock = Math.max(0, p.lock - dt); }
    if (phase !== 'play' && phase !== 'title') return;
    G.t += dt; if (swap > 0) { swap -= dt; if (swap <= .65) G.grime = 0; }
    else for (const p of pieces) {
      const was = cur(p), r = R.rate * KINDS[p.kind].r * (p.fire > 0 ? 2.3 : 1) * (G.grime >= 1 ? 1.55 : 1) * (p.cut ? .5 : 1), v = Math.min(1.62, was + r * dt); if (p.down === 'a') p.a = v; else p.b = v; p.fire = Math.max(0, p.fire - dt);
      if (was < BURNT && v >= BURNT) { const q = slotPos(p.slot, R.slots); float('탔다!', q.x, q.y - 74, 52, '#ff5a3c'); snd('burn'); } else if (was < 1.08 && v >= 1.08 && !p.warned) { p.warned = true; }
      p.smoke -= dt; if (p.smoke <= 0) { const q = slotPos(p.slot, R.slots); p.smoke = v > 1.1 ? .16 : .75; puff(q.x, q.y - 26, v > 1.1); }
    }
    if (phase === 'title') { demo(); return; }
    if (R.grime) { const was = G.grime; G.grime = Math.min(1, G.grime + dt * R.grime * (.35 + pieces.length * .22)); if (was < 1 && G.grime >= 1) { float('불판이 새까매요!', 0, L.gy, 54, '#ff8a2a', 1.2); snd('burn'); } }
    for (const g of guests) {
      if (g.leave && (g.leave -= dt) <= 0) { const n = seat(g.i); guests[g.i] = n; place(); n.wait = 1; continue; }
      if (!g.order) { if (g.leave) continue; g.wait -= dt; if (g.wait <= 0 && !(G.goal && G.served + guests.filter((x) => x.order).length >= G.goal)) newOrder(g); continue; }
      g.pat -= dt; if (g.pat <= 0) { g.order = null; g.wait = 2; g.mood = 'angry'; g.moodT = 2; say(g, pick(SAY.late), 1.8); G.streak = 0; float('민심 -12', g.x, L.TY - 22, 44, '#ff9aa6'); snd('bad'); mind(-12); if (phase !== 'play') return; }
    }
    if (ev) {
      ev.t += dt; if (ev.bump) ev.bump = Math.max(0, ev.bump - dt * 6);
      if (ev.type === 'thief') { if (!pieces.includes(ev.p)) ev = null; else if (ev.t >= ev.d) { const p = ev.p, g = ev.g, v = quality(p), q = slotPos(p.slot, R.slots); pieces.splice(pieces.indexOf(p), 1); flying.push({ p, x0: q.x, y0: q.y, x1: g.x, y1: L.TY - 96, t: 0 }); ev = null; G.streak = 0; const bad = v === 'raw' || v === 'burnt'; g.mood = bad ? 'yuck' : 'yum'; g.moodT = 1.6; say(g, bad ? pick(SAY.raw) : pick(SAY.stolen)); float(bad ? '배탈, 민심 -8' : '도둑맞음', g.x, L.TY - 22, 44, '#ff9aa6'); snd(bad ? 'bad' : 'yum'); if (bad) mind(-8); } }
      else if (ev.type === 'latte') { if (ev.t >= ev.d) ev = null; } else if (ev.t >= ev.d) { ev = null; float('잔이 민망해요 -10', 0, L.gy, 50, '#ff9aa6', 1.1); snd('bad'); mind(-10); }
    } else { G.evT -= dt; if (G.evT <= 0 && swap <= 0) G.evT = startEvent() === false ? .8 : R.gap * rnd(.85, 1.2); }
  }
  /* 첫 화면: 혼자 구워지는 불판 */
  function demo() { for (const p of pieces.slice()) { const d = cur(p); if (d > .86) { if (p.down === 'a') { p.down = 'b'; p.spin = 1; } else if (!p.cut) { p.cut = true; p.snip = 1; } else if (d > .98) { p.a = p.b = 0; p.down = 'a'; p.cut = false; p.born = 0; } } } }
  function saveLife() { store.set('life', JSON.stringify(life)); }
  const starsNow = () => (G.mind >= 90 ? 3 : G.mind >= 60 ? 2 : 1);
  function win() { phase = 'won'; ev = null; Sound.sizzle(0); Sound.music(false); Sound.play('win'); guests.forEach((g) => { g.mood = 'happy'; g.moodT = 9; g.hop = 1; g.order = null; }); saveLife(); clearTimeout(timer); timer = setTimeout(clearScreen, 1300); }
  function fail() { phase = 'over'; ev = null; Sound.sizzle(0); Sound.music(false); Sound.play('over'); guests.forEach((g) => { g.mood = 'angry'; g.moodT = 9; }); float('집게 압수!', 0, L.gy, 92, '#ff5a3c', 1.4); saveLife(); clearTimeout(timer); timer = setTimeout(G.stage ? failScreen : endless, 1400); }

  /* ---------- 화면 ---------- */
  const STAR = '<svg viewBox="0 0 40 38" aria-hidden="true"><path d="M20 3l5.200 10.800 11.800 1.600-8.600 8.200 2.100 11.700L20 29.600 9.500 35.300l2.100-11.700L3 15.400l11.800-1.600z"/></svg>';
  function starRow(el, n) { el.innerHTML = STAR.repeat(3); [...el.children].forEach((e, i) => e.setAttribute('class', i < n ? 'got' : '')); el.setAttribute('role', 'img'); el.setAttribute('aria-label', '별 ' + n + '개'); }
  function screen(n) { document.body.dataset.screen = n; const app = $('app'); app.classList.add('guard'); clearTimeout(screen.t); screen.t = setTimeout(() => app.classList.remove('guard'), 360); const b = document.querySelector('#' + n + ' .big'); if (b && n !== 'title') b.focus({ preventScroll: true }); }
  let shown = '';
  function hud() {
    const m = Math.round(G.mind); $('stageLabel').textContent = G.stage ? 'STAGE ' + G.stage : '무한 모드'; $('count').textContent = G.stage ? G.served + '/' + G.goal : G.served + '접시'; $('mindNum').textContent = m + '%'; $('mindBar').style.transform = 'scaleX(' + m / 100 + ')'; const k = m >= 60 ? 'good' : m >= 30 ? 'mid' : 'low'; if (k !== shown) { shown = k; $('mind').dataset.k = k; }
  }
  function titleText() { $('startBtn').textContent = 'STAGE ' + nextUp() + ' 굽기'; $('best').textContent = [starSum() ? '별 ' + starSum() + '/30' : '', best ? '무한 모드 최고 ' + best + '접시' : ''].filter(Boolean).join('  ·  '); }
  function home() { clearTimeout(timer); Sound.music(false); Sound.sizzle(0); phase = 'title'; G = null; fresh(3); G.stage = 0; R = Object.assign({}, STAGES[2], { slots: 4, guests: ['maknae', 'bujang', 'gwajang'] }); guests = R.guests.map((type, i) => ({ type, i, x: 0, mood: i === 1 ? 'happy' : '', moodT: 1e9, order: null, hop: 0, blink: 2 + i, say: null })); place(); ['pork', 'pork', 'kimchi', 'hang'].forEach((k, i) => pieces.push({ kind: k, slot: i, a: i === 1 ? .84 : i === 3 ? .8 : .2 + i * .1, b: i === 1 ? .5 : i === 3 ? .7 : 0, down: i % 2 ? 'b' : 'a', idx: 0, cut: i === 3, lock: 0, born: 1, spin: 0, snip: 0, fire: 0, smoke: i * .2 })); titleText(); screen('title'); }
  function intro(n) {
    Sound.init(); Sound.play('click'); clearTimeout(timer); fresh(n); guests.forEach((g) => { g.wait = 1e9; }); phase = 'intro'; const s = stg(); $('introNo').textContent = 'STAGE ' + n; $('introName').textContent = s.name; $('introGoal').textContent = s.goal + '접시'; $('introWho').textContent = s.guests.map((x) => WHO[x]).join(', '); $('introNew').textContent = s.news[0]; $('introTip').textContent = s.news[1]; $('introAddRow').hidden = !s.add.length; $('introAdd').textContent = s.add.map((x) => KINDS[x].name).join(', ');
    screen('intro');
  }
  const WHO = { belly: '내 위장', dongi: '동기', maknae: '막내', daeri: '대리님', gwajang: '과장님', bujang: '부장님', timjang: '팀장님', daepyo: '대표님' };
  function start(n) { Sound.init(); clearTimeout(timer); fresh(n || 0); phase = 'play'; hud(); screen('play'); Sound.music(true); float(n ? n + '단계 회식 시작!' : '끝나지 않는 회식', 0, L.TY - 10, 66, '#ffd62e', 1.3); if (document.activeElement) document.activeElement.blur(); }
  function openStages() {
    Sound.init(); Sound.play('click'); clearTimeout(timer); phase = 'stages'; Sound.sizzle(0); const box = $('menu'), top = nextUp(); box.textContent = ''; $('starSum').textContent = '별 ' + starSum() + '/30';
    STAGES.forEach((s, i) => { const n = i + 1, open = n <= top, b = document.createElement('button'), a = document.createElement('b'), m = document.createElement('span'), d = document.createElement('i'), r = document.createElement('em'); b.type = 'button'; b.className = 'item' + (open ? '' : ' locked') + (n === top && !stars[i] ? ' now' : ''); b.disabled = !open; a.textContent = n; m.textContent = s.name; if (open) starRow(r, stars[i]); else r.textContent = '준비 중'; b.append(a, m, d, r); b.onclick = () => intro(n); box.append(b); }); screen('stages');
  }
  function clearScreen() {
    if (phase !== 'won') return; const n = G.stage, got = starsNow(); if (stars[n - 1] < got) { stars[n - 1] = got; store.set('stars', JSON.stringify(stars)); } G.got = got; phase = 'clear'; floats = []; flying = []; puffs = []; render();
    starRow($('clearStars'), got); $('clearTitle').textContent = n === 10 ? '전설의 집게 등극!' : 'STAGE ' + n + ' 돌파!'; $('clearSub').textContent = got === 3 ? '민심 ' + Math.round(G.mind) + '%. 다음 회식도 확정입니다' : '민심 ' + Math.round(G.mind) + '%. 90%를 넘기면 별 3개'; $('clearPerfect').textContent = G.perfect + '점'; $('clearBurnt').textContent = G.burnt + '점'; $('nextBtn').textContent = n === 10 ? '무한 모드 가기' : '다음: STAGE ' + (n + 1); screen('clear');
  }
  function failScreen() { if (phase !== 'over') return; phase = 'fail'; floats = []; flying = []; render(); $('failTitle').textContent = 'STAGE ' + G.stage + ' 실패'; $('failSub').textContent = G.served + '/' + G.goal + '접시 대접. ' + (G.goal - G.served) + '접시만 더 구우면 돌파'; screen('fail'); }
  function endless() { if (phase !== 'over') return; if (G.served > best) { best = G.served; store.set('best', best); G.rec = true; } openCert(); }

  /* ---------- 자격증 ---------- */
  let nameT = 0, sheet = null, blob = null, ready = null, info = null;
  const gradeOf = (b) => (b >= 10 ? (starSum() >= 27 ? 'SS' : 'S') : b >= 7 ? 'A' : b >= 4 ? 'B' : b >= 1 ? 'C' : 'F');
  function openCert() { phase = 'cert'; const b = cleared(); info = { best: b, perfect: life.perfect, burnt: life.burnt, grade: gradeOf(b), name: ($('nameIn').value || '').trim(), date: new Date() }; $('note').textContent = G && !G.stage && G.served ? '무한 모드 ' + G.served + '접시' + (G.rec ? ' 신기록!' : '') : ''; $('certGo').textContent = G && G.stage ? (G.got && G.stage < 10 ? 'STAGE ' + (G.stage + 1) + ' 굽기' : 'STAGE ' + G.stage + ' 다시 굽기') : '무한 모드 다시'; paintCert(); screen('cert'); Sound.play('stamp'); }
  function paintCert() { info.name = ($('nameIn').value || '').trim(); sheet = Cert.draw(info); const im = $('card'); im.alt = 'K-회식 고기굽기 자격증. ' + (info.best ? 'STAGE ' + info.best + ' 돌파' : '도전 중') + ', 완벽 ' + info.perfect + '점, 태움 ' + info.burnt + '점, 등급 ' + Cert.GRADES[info.grade][0]; im.src = sheet.toDataURL('image/png'); blob = null; const s = sheet; ready = new Promise((ok) => s.toBlob((x) => { if (s === sheet) blob = x; ok(); }, 'image/png')); }
  const fileName = () => 'k-grill-license-stage' + info.best + '.png';
  async function save() { if (nameT) { clearTimeout(nameT); nameT = 0; paintCert(); } for (let i = 0; !blob && i < 5; i++) { $('note').textContent = '자격증 인쇄 중…'; await ready; } if (!blob) { $('note').textContent = '저장하지 못했어요. 그림을 길게 눌러 저장해 주세요'; return; } const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = fileName(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); $('note').textContent = '자격증을 저장했어요'; }
  async function share() {
    const text = 'K-회식 고기굽기 자격증 ' + Cert.GRADES[info.grade][0] + ' 취득. ' + (info.best ? 'STAGE ' + info.best + ' 돌파, ' : '') + '완벽하게 구운 고기 ' + info.perfect + '점, 태운 고기 ' + info.burnt + '점. 넌 몇 급이야?', url = location.origin + location.pathname;
    try { if (navigator.share) { const d = { text, url }; if (blob) { const f = new File([blob], fileName(), { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f], text, url })) d.files = [f]; } await navigator.share(d); return; } await navigator.clipboard.writeText(text + ' ' + url); $('note').textContent = '문구와 링크를 복사했어요'; }
    catch (e) { if (e && e.name === 'AbortError') return; const ta = document.createElement('textarea'); ta.value = text + ' ' + url; document.body.append(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* 아래 안내로 대신함 */ } ta.remove(); $('note').textContent = ok ? '문구와 링크를 복사했어요' : '공유가 막혀 있어요. PNG를 저장해 올려 주세요'; }
  }

  /* ---------- 그리기 ---------- */
  function layer(w, h, k) { const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const x = c.getContext('2d'); x.scale(k, k); return [c, x]; }
  function resize() {
    const vw = cv.clientWidth || innerWidth, vh = cv.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, 2); S = Math.min(vw / 800, vh / 1180); W = vw / S; H = vh / S; layout(); cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); const k = S * dpr; let x;
    [wall, x] = layer(W, L.TY + 60, k); A.drawWall(x, W, L.TY); [table, x] = layer(W, H - L.TY + 10, k); x.translate(0, 10 - L.TY); A.drawTable(x, W, H, L.TY); [plate, x] = layer(L.gw + 80, L.gh + 80, k); x.translate(L.gw / 2 + 40, L.gh / 2 + 40); A.drawGrill(x, L.gw, L.gh); place(); render();
  }
  function icon(c, s, t) {
    A.ell(c, 0, 0, 33, 33); A.fs(c, s === 'toss' ? '#ff5a3c' : s === 'serve' ? '#58b947' : '#fff', 5);
    if (s === 'flip') { c.beginPath(); c.arc(0, 1, 15, -2.6, 1.7); A.fs(c, null, 6); A.poly(c, [-20, -13, -4, -13, -14, 3]); A.fs(c, A.INK, 0); }
    else if (s === 'cut') { c.save(); c.translate(0, -3); c.scale(.3, .3); c.rotate(.5); A.scissors(c, .26 + Math.sin(t * 9) * .1); c.restore(); }
    else if (s === 'serve') { A.line(c, [0, 15, 0, -13], '#fff', 8); A.line(c, [-12, -2, 0, -15, 12, -2], '#fff', 8); }
    else { A.line(c, [-11, -11, 11, 11], '#fff', 8); A.line(c, [11, -11, -11, 11], '#fff', 8); }
  }
  function gauge(c, d) { const w = 164, m = 1.5, X = (v) => -w / 2 + clamp(v / m, 0, 1) * w; A.rr(c, -w / 2 - 4, -11, w + 8, 22, 11); A.fs(c, A.INK, 0); c.save(); A.rr(c, -w / 2, -7, w, 14, 7); c.clip(); for (const [a, b, col] of [[0, RAW, '#ff9aa6'], [RAW, GOLD0, '#ffe9a6'], [GOLD0, GOLD1, '#ffc400'], [GOLD1, BURNT, '#a55a20'], [BURNT, m, '#3a2320']]) { c.fillStyle = col; c.fillRect(X(a), -8, X(b) - X(a) + 1, 16); } c.restore(); const x = X(d); A.poly(c, [x - 11, -24, x + 11, -24, x, -5]); A.fs(c, '#fff', 4); A.line(c, [x, -6, x, 8], '#fff', 4); }
  function drawPieceAt(c, p, q) {
    const sc = slotScale(), d = cur(p), top = two(p) ? (p.down === 'a' ? p.b : p.a) : Math.max(0, p.a), flip = Math.abs(Math.cos(p.spin * Math.PI)), gold = d >= GOLD0 && d <= GOLD1, play = phase === 'play';
    c.save(); c.translate(q.x, q.y - 6 - Math.sin(p.spin * Math.PI) * 46 - (swap > 0 ? 60 : 0)); c.scale(sc * (1.35 - p.born * .35), sc * (1.35 - p.born * .35)); if (gold && play && !calm) c.rotate(Math.sin(clock * 24) * .012);
    if (p.fire > 0) { c.save(); c.translate(0, -14); A.flame(c, clock, 1.3); c.restore(); }
    c.save(); c.fillStyle = 'rgba(0,0,0,.35)'; A.ell(c, 0, 14, 96, 48); c.fill(); c.restore(); c.save(); c.scale(1, .12 + flip * .88);
    A.drawPiece(c, p.kind, two(p) ? Math.max(top, d * .3) : top, p.cut); c.restore();
    if (p.fire > 0) { c.save(); c.translate(0, 34); c.scale(1.08, .5); A.flame(c, clock + 3, 1); c.restore(); A.text(c, '불 끄기!', 0, -8, 40, '#fff'); }
    if (p.snip > 0) { c.save(); c.translate(-60 + (1 - p.snip) * 120, -62); A.scissors(c, .12 + Math.abs(Math.sin(p.snip * 14)) * .34); c.restore(); }
    c.restore(); if (phase === 'title' || swap > 0) return;
    c.save(); c.translate(q.x, q.y + 62 * sc); c.scale(sc, sc); gauge(c, d); c.restore();
    if (phase === 'play') { const s = p.fire > 0 ? '' : nextStep(p); if (s) { c.save(); c.translate(q.x + 84 * sc, q.y - 54 * sc); const ready = s === 'cut' || gold || s === 'toss', z = sc * (ready ? 1 + (calm ? .08 : Math.abs(Math.sin(clock * 7)) * .16) : .8); c.scale(z, z); if (!ready) c.globalAlpha = .75; icon(c, s, clock); c.restore(); } }
    if (keys && phase === 'play') { A.text(c, KEYROW[R.slots][p.slot], q.x - 98 * sc, q.y - 48 * sc, 28, '#fff', { lw: 7 }); }
  }
  function bubble(c, g) {
    const y = L.TY - 366; if (g.say) { c.save(); c.font = '33px ' + A.UI; const w = c.measureText(g.say.s).width + 40, x = clamp(g.x, -W / 2 + w / 2 + 8, W / 2 - w / 2 - 8), z = Math.min(1, g.say.t / .1); c.translate(x, y + 20); c.scale(z, z); A.rr(c, -w / 2, -32, w, 60, 18); A.fs(c, '#fff', 5); A.poly(c, [-10, 26, 14, 26, 2, 46]); A.fs(c, '#fff', 0); A.line(c, [-10, 28, 2, 46, 14, 28], A.INK, 5); A.text(c, g.say.s, 0, 0, 33, A.INK, { lw: 0 }); c.restore(); return; }
    if (!g.order) return; const k = clamp(g.pat / g.max, 0, 1), pk = picky(g), low = k < .28; c.save(); c.translate(g.x + (low && !calm ? Math.sin(clock * 34) * 3 : 0), y); A.rr(c, -72, -58, 144, 112, 20); A.fs(c, pk ? '#ffe98a' : '#fff', 5); A.poly(c, [-11, 52, 13, 52, 1, 74]); A.fs(c, pk ? '#ffe98a' : '#fff', 0); A.line(c, [-11, 54, 1, 74, 13, 54], A.INK, 5);
    c.save(); c.translate(0, pk ? -4 : -14); c.scale(pk ? .52 : .58, pk ? .52 : .58); A.drawPiece(c, g.order, .86, KINDS[g.order].steps.includes('cut')); c.restore(); if (pk) A.text(c, '노릇하게!', 0, -38, 26, '#d92b20', { lw: 0 });
    A.rr(c, -56, 28, 112, 15, 7); A.fs(c, '#d9d4cf', 0); if (k > .02) { A.rr(c, -56, 28, 112 * k, 15, 7); A.fs(c, k > .55 ? '#38a853' : low ? '#e23a2e' : '#ff9d1f', 0); } A.rr(c, -56, 28, 112, 15, 7); A.fs(c, null, 4); c.restore();
  }
  function moodOf(g) { if (g.moodT > 0 && g.mood) return g.mood; if (!g.order) return ''; const k = g.pat / g.max; return k < .28 ? 'angry' : k < .55 ? 'worry' : ''; }
  function drawTray(c) {
    const cells = trayCells(), full = pieces.length >= R.slots; A.rr(c, -W / 2 - 20, L.trayY, W + 40, H - L.trayY + 40, 0); A.fs(c, '#e9553b', 7); c.fillStyle = '#ff7a5c'; c.fillRect(-W / 2, L.trayY + 5, W, 9);
    const need = {}; guests.forEach((g) => { if (g.order) need[g.order] = (need[g.order] || 0) + 1; }); pieces.forEach((p) => { if (!isBurnt(p)) need[p.kind] = (need[p.kind] || 0) - 1; });
    cells.forEach((q, i) => {
      c.save(); c.translate(q.x, q.y - 12);
      if (q.id === 'bell') { const hot = G.grime >= .7, z = hot && !calm ? 1 + Math.abs(Math.sin(clock * 6)) * .07 : 1; c.scale(z, z); A.rr(c, -q.w / 2 + 6, -46, q.w - 12, 92, 20); A.fs(c, hot ? '#ffe14d' : '#fff', 5); A.text(c, '불판', 0, -17, 31, A.INK, { lw: 0 }); A.text(c, '갈기', 0, 13, 31, A.INK, { lw: 0 }); A.rr(c, -q.w / 2 + 20, 28, (q.w - 40) * G.grime, 9, 4); A.fs(c, '#2a1512', 0); }
      else { const w = Math.min(74, q.w / 2 - 5), on = need[q.id] > 0; if (on && !full) { A.ell(c, 0, 4, w + 9, 57); A.fs(c, '#ffe14d', 5); } A.ell(c, 0, 4, w, 48); A.fs(c, '#fff', 5); c.save(); const z = w / 74 * .62; c.translate(0, 6); c.scale(z, z); A.drawPiece(c, q.id, 0, false); c.translate(-8, -26); A.drawPiece(c, q.id, 0, false); c.restore(); }
      if (q.id !== 'bell') A.text(c, KINDS[q.id].name, 0, 76, 31, '#fff', { lw: 8 }); if (keys) A.text(c, q.id === 'bell' ? 'R' : String(i + 1), -q.w / 2 + 19, -46, 27, '#fff', { lw: 7 }); c.restore();
    });
  }
  function drawEvent(c) {
    if (!ev) return;
    if (ev.type === 'thief') { const q = slotPos(ev.p.slot, R.slots), k = clamp(ev.t / ev.d, 0, 1), e = k * k * (3 - 2 * k), x0 = ev.g.x + 50, y0 = L.TY - 70; A.chopsticks(c, x0, y0, lerp(x0, q.x, .25 + e * .75), lerp(y0, q.y - 20, .25 + e * .75)); A.text(c, '쳐내기!', q.x, q.y + 4, 42 + Math.sin(clock * 14) * 4, '#ffd62e'); }
    if (ev.type === 'latte') { const x = ev.side * 186, z = Math.min(1, ev.t / .15) * (1 + (ev.bump || 0) * .05); c.save(); c.translate(x, L.gy - 6); c.scale(z, z); A.rr(c, -178, -L.gh * .45, 356, L.gh * .9, 46); A.fs(c, '#fff', 7); const tx = clamp(ev.g.x - x, -120, 120); A.poly(c, [tx - 26, -L.gh * .45 + 2, tx + 26, -L.gh * .45 + 2, tx, -L.gh * .45 - 52]); A.fs(c, '#fff', 0); A.line(c, [tx - 26, -L.gh * .45, tx, -L.gh * .45 - 52, tx + 26, -L.gh * .45], A.INK, 7); A.text(c, ev.s, 0, -54, 41, A.INK, { lw: 0 }); A.rr(c, -122, 12, 244, 84, 22); A.fs(c, '#38a853', 5); A.text(c, '끄덕 ' + ev.left + '번', 0, 55, 44, '#fff', { lw: 0 }); c.restore(); }
    if (ev.type === 'toast') { const k = 1 - ev.t / ev.d, z = Math.min(1, ev.t / .14); c.save(); c.translate(0, L.gy - 10); c.scale(z, z); A.ell(c, 0, 0, 158, 158); A.fs(c, '#d92b20', 7); c.beginPath(); c.arc(0, 0, 141, -Math.PI / 2, -Math.PI / 2 + A.TAU * k); A.fs(c, null, 15, '#ffe14d'); for (const s of [-1, 1]) { c.save(); c.translate(s * (46 + Math.sin(clock * 8) * 9), 38); c.rotate(s * -.2); c.scale(s * -.82, .82); A.mug(c); c.restore(); } A.text(c, '건배!', 0, 82, 62, '#fff'); c.restore(); }
  }
  const GUIDE = ['아래 접시에서 삼겹살을 올리세요', '바늘이 황금색에 오면 탭! 뒤집기', '뒷면도 황금색이면 탭! 가위질', '한 번 더 탭해서 접시로!'];
  function render() {
    if (!G || !L) return; const k = cv.width / W, sh = shake > 0 ? shake : 0, c = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(wall, 0, 0); c.setTransform(k, 0, 0, k, 0, 0); c.save(); c.translate(W / 2 + rnd(-sh, sh), rnd(-sh, sh));
    guests.forEach((g) => { const m = moodOf(g); c.save(); c.translate(g.x, L.TY + 6 - Math.sin(g.hop * Math.PI) * 24 + Math.sin(clock * 2 + g.i) * 2); c.scale(.96, .96); A.drawGuest(c, g.type, { mood: m, t: clock + g.i, blink: g.blink < 0, lx: clamp(-g.x / 200, -1, 1), ly: 4 }); c.restore(); });
    c.drawImage(table, -W / 2 - 2, L.TY - 10, W + 4, table.height / k);
    const off = swap > .65 ? (1.3 - swap) / .65 : swap > 0 ? -swap / .65 : 0, gx = off * (W * .5 + 460); c.save(); c.translate(gx, 0); c.drawImage(plate, -L.gw / 2 - 40, L.gy - L.gh / 2 - 40, plate.width / k, plate.height / k); c.translate(0, L.gy); if (G.grime) { c.save(); A.rr(c, -L.gw / 2 + 6, -L.gh / 2 + 6, L.gw - 12, L.gh - 12, 54); c.clip(); A.drawGrime(c, L.gw, L.gh, G.grime); c.restore(); } c.restore();
    if (phase !== 'title' && swap <= 0) for (let i = 0; i < R.slots; i++) if (!pieces.some((p) => p.slot === i)) { const q = slotPos(i, R.slots), z = slotScale(); c.save(); c.setLineDash([16, 14]); A.rr(c, q.x - 88 * z, q.y - 44 * z, 176 * z, 88 * z, 26); A.fs(c, null, 4, 'rgba(255,255,255,.28)'); c.restore(); }
    pieces.forEach((p) => drawPieceAt(c, p, slotPos(p.slot, R.slots)));
    for (const p of puffs) { const a = 1 - p.t / p.d; c.globalAlpha = a * (p.dark ? .5 : .34); A.ell(c, p.x, p.y, p.r, p.r); A.fs(c, p.dark ? '#2b2422' : '#fff', 0); } c.globalAlpha = 1;
    if (phase !== 'title') { drawTray(c); guests.forEach((g) => bubble(c, g)); } drawEvent(c);
    for (const f of flying) { const e = f.t, x = lerp(f.x0, f.x1, e), y = lerp(f.y0, f.y1, e) - Math.sin(e * Math.PI) * 90; c.save(); c.translate(x, y); c.scale(1 - e * .45, 1 - e * .45); c.rotate(e * .7); A.drawPiece(c, f.p.kind, Math.max(f.p.a, f.p.b), f.p.cut); c.restore(); }
    if (phase === 'play' && G.guide < 4) { const y = L.gy + (G.guide ? -L.gh * .36 : L.gh * .33); c.font = '38px ' + A.UI; const w = c.measureText(GUIDE[G.guide]).width + 54; A.rr(c, -w / 2, y - 34, w, 68, 20); A.fs(c, '#ffe14d', 5); A.text(c, GUIDE[G.guide], 0, y + 2, 38, A.INK, { lw: 0 }); if (!G.guide) { const b = Math.sin(clock * 6) * 7; A.poly(c, [-20, y + 42 + b, 20, y + 42 + b, 0, y + 70 + b]); A.fs(c, '#ffe14d', 5); } }
    for (const f of floats) { const p = f.t / f.d, z = p < .14 ? .6 + p / .14 * .5 : 1.1 - Math.min(.1, (p - .14) * .5); c.save(); c.globalAlpha = p > .75 ? (1 - p) * 4 : 1; c.font = f.size + 'px ' + A.UI; const hw = c.measureText(f.s).width / 2 + f.size * .15; c.translate(clamp(f.x, -W / 2 + hw + 8, W / 2 - hw - 8), f.y - p * 30); c.scale(z, z); A.text(c, f.s, 0, 0, f.size, f.col); c.restore(); }
    c.restore();
  }
  function frame(now) {
    requestAnimationFrame(frame); let dt = lastT ? (now - lastT) / 1000 : .016; lastT = now; if (['cert', 'pause', 'stages', 'clear', 'fail'].includes(phase)) return; dt = Math.min(dt, .1); for (let r = dt; r > 0; r -= .02) tick(Math.min(r, .02)); shake = Math.max(0, shake - dt * 40);
    if (phase === 'play') Sound.sizzle(swap > 0 ? 0 : Math.min(.34, pieces.length * .075 + (pieces.some((p) => p.fire > 0) ? .1 : 0))); render();
  }

  /* ---------- 입력 ---------- */
  function pause(on) { if (on && phase === 'play') { phase = 'pause'; Sound.sizzle(0); Sound.music(false); screen('pause'); } else if (!on && phase === 'pause') { phase = 'play'; lastT = 0; Sound.init(); Sound.music(true); screen('play'); document.activeElement.blur(); } }
  function hit(x, y) {
    if (ev && ev.type === 'toast' && Math.hypot(x, y - L.gy + 10) < 175) return clink();
    if (ev && ev.type === 'latte' && Math.abs(x - ev.side * 186) < 184 && Math.abs(y - L.gy) < L.gh * .47) return nod();
    if (y >= L.trayY - 4) { const q = trayCells().find((t) => Math.abs(x - t.x) <= t.w / 2); if (q) { if (q.id === 'bell') bell(); else put(q.id); } return; }
    let b = null, bd = 1e9; const rx = R.slots === 4 ? 165 : 118; for (const p of pieces) { const q = slotPos(p.slot, R.slots), dx = Math.abs(x - q.x), dy = Math.abs(y - q.y); if (dx < rx && dy < L.gh * (R.slots === 3 ? .4 : .245) && dx + dy < bd) { b = p; bd = dx + dy; } } if (b) act(b);
  }
  function helpKey() { if (!ev) return; if (ev.type === 'toast') clink(); else if (ev.type === 'latte') nod(); else if (ev.type === 'thief') block(); }
  cv.addEventListener('pointerdown', (e) => { if (e.button > 0) return; e.preventDefault(); if (phase === 'play') { Sound.init(); const r = cv.getBoundingClientRect(); hit((e.clientX - r.left) / S - W / 2, (e.clientY - r.top) / S); } });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return; const ch = (e.key || '').toUpperCase(), k = e.code || (/^[0-9]$/.test(ch) ? 'Digit' + ch : /^[A-Z]$/.test(ch) ? 'Key' + ch : ch === ' ' ? 'Space' : e.key);
    if (k === 'KeyM') return setMute(!Sound.muted); if (k === 'Escape' || k === 'KeyP') return pause(phase === 'play');
    if (phase === 'play') {
      const i = KEYROW[R.slots].indexOf(k.replace('Key', '')); if (i >= 0) { const hid = ev && (ev.type === 'toast' || (ev.type === 'latte' && Math.sign(slotPos(i, R.slots).x) === ev.side)); const p = pieces.find((q) => q.slot === i); if (p && !hid) act(p); }
      else if (/^Digit[1-6]$/.test(k)) { const q = Object.keys(R.items)[+k[5] - 1]; if (q) put(q); } else if (k === 'KeyR' && R.grime) bell(); else if (k === 'Space') { e.preventDefault(); helpKey(); } return;
    }
    if ((k === 'Enter' || k === 'Space') && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); const b = document.querySelector('#' + document.body.dataset.screen + ' .big'); if (b && !$('app').classList.contains('guard')) b.click(); }
  });
  function setMute(v) { Sound.muted = v; store.set('mute', v ? '1' : '0'); document.body.classList.toggle('muted', v); $('muteBtn').setAttribute('aria-pressed', v); $('muteBtn').setAttribute('aria-label', v ? '소리 켜기' : '소리 끄기'); }
  $('startBtn').onclick = () => intro(nextUp()); $('pickBtn').onclick = openStages; $('endlessBtn').onclick = () => start(0); $('goBtn').onclick = () => start(G.stage); $('nextBtn').onclick = () => (G.stage === 10 ? start(0) : intro(G.stage + 1)); $('redoBtn').onclick = $('retryBtn').onclick = () => start(G.stage);
  $('clearCert').onclick = $('failCert').onclick = $('titleCert').onclick = openCert; $('certGo').onclick = () => { if (!G.stage) start(0); else if (G.got && G.stage < 10) intro(G.stage + 1); else start(G.stage); };
  $('saveBtn').onclick = save; $('shareBtn').onclick = share; $('resumeBtn').onclick = () => pause(false); $('pauseBtn').onclick = () => pause(true); $('muteBtn').onclick = () => { setMute(!Sound.muted); Sound.init(); Sound.play('click'); $('muteBtn').blur(); };
  document.querySelectorAll('.toHome').forEach((b) => { b.onclick = home; }); document.querySelectorAll('.toStages').forEach((b) => { b.onclick = openStages; }); $('nameIn').value = (store.get('name') || '').slice(0, 10); $('nameIn').oninput = () => { store.set('name', $('nameIn').value); clearTimeout(nameT); nameT = setTimeout(() => { nameT = 0; paintCert(); }, 220); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Sound.suspend(); } else if (Sound.state === 'suspended') Sound.init(); }); addEventListener('resize', resize);

  layout(); home(); resize(); setMute(store.get('mute') === '1'); requestAnimationFrame(frame);
  if (document.fonts) Promise.all(['40px "Black Han Sans"', '40px "Do Hyeon"', 'bold 40px "Gowun Batang"'].map((f) => document.fonts.load(f, '가A1'))).then(resize).catch(() => {});
  if (location.hash === '#qa') window.__qa = { get G() { return G; }, get R() { return R; }, get phase() { return phase; }, get ev() { return ev; }, set ev(v) { ev = v; }, get W() { return W; }, get S() { return S; }, get L() { return L; }, pieces: () => pieces, guests: () => guests, tick, start, put, act, bell, helpKey, quality, nextStep, cur, slotPos, trayCells, render, startEvent, stars: () => stars, cleared, life, set(o) { Object.assign(G, o); } };
})();
