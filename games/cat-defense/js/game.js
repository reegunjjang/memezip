(function () {
  'use strict';
  const A = window.Art, t = I18N.t, $ = (id) => document.getElementById(id), { lerp, clamp } = A;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
  const store = { get(k) { try { return localStorage.getItem('catpush.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('catpush.' + k, v); } catch (e) { /* 저장소가 막힌 앱 내 브라우저 */ } } };
  const cv = $('game'), ctx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOME = 150, EDGE = 292, LAND = 296, HEART = '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 27C5 19 3 14 3 9.500C3 5.500 6 3 9.500 3C12.500 3 15 5 16 7.500C17 5 19.500 3 22.500 3C26 3 29 5.500 29 9.500C29 14 27 19 16 27Z"/><path class="crack" d="M17 7l-4 6 6 4-4 7"/></svg>';

  let W = 800, H = 1100, S = 1, TY = 640, bg = null;
  let phase = 'title', before = null, clock = 0, slow = 0, shake = 0, zoom = 1, zoomT = 1, hush = 0;
  let cat = A.newCat('cheese'), face = 'smug', look = [0, .2], tilt = 0, bubble = null, blinkAt = 2;
  let act = null, gap = 1, fakes = 0, hints = 2, G = null, resultCanvas = null, resultBlob = null;
  const pawT = [{ x: -58, y: -20, beans: 0 }, { x: 58, y: -20, beans: 0 }];
  const sg = (s) => (s ? 1 : -1);
  let lanes, hands, parts = [], floats = [], litter = [];

  let mode = 'stage', stageNo = 1;                                    // mode: 'stage' | 'endless'
  const stg = () => (G.stage ? STAGES[G.stage - 1] : null);
  const readJSON = (k, d) => { try { const v = JSON.parse(store.get(k)); return v || d; } catch (e) { return d; } };
  let stars = readJSON('stars', []); if (!Array.isArray(stars)) stars = []; stars = STAGES.map((x, i) => clamp(Math.floor(+stars[i]) || 0, 0, 3));
  const cleared = () => { let n = 0; while (n < 10 && stars[n] > 0) n++; return n; };   // 이어서 깬 가장 높은 단계
  const nextUp = () => Math.min(10, cleared() + 1), starSum = () => stars.reduce((a, b) => a + b, 0);
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  /* 스테이지 영수증은 오늘 도전한 판을 모두 합친다 */
  function today() { const v = readJSON('today', null); return v && v.day === dayKey() && Array.isArray(v.broken) && Array.isArray(v.saved) ? v : { day: dayKey(), broken: [], saved: [], whiffs: 0, tries: 0 }; }
  function addToday() { const v = today(); v.broken = v.broken.concat(G.broken).slice(-400); v.saved = v.saved.concat(G.saved).slice(-1500); v.whiffs += G.whiffs; v.tries++; todayMem = v; store.set('today', JSON.stringify(v)); }
  let todayMem = null;

  function fresh(stage) {
    G = { stage: stage || 0, goal: stage ? STAGES[stage - 1].goal : 0, acts: 0, defended: 0, combo: 0, maxCombo: 0, perfect: 0, mental: 3, broken: [], saved: [], whiffs: 0, row: 0, tier: 'cheese', comboPop: 0 };
    lanes = [0, 1].map((s) => ({ s, id: null, off: 0, offT: 0, mode: 'empty', t: 0, pop: 0, wait: .15 + s * .12 }));
    hands = [0, 1].map(() => ({ k: 0, up: 0, limp: 0, shame: 0, stun: 0, x: 330, y: -46, rot: 0 }));
    parts = []; floats = []; litter = []; act = null; bubble = null; slow = shake = hush = 0; pow = null; zoom = zoomT = 1; fakes = 0; hints = stage ? (stage === 1 ? 3 : 0) : 2;
  }
  function chooseItem(other) {
    const n = G.defended, cheap = ['water', 'ramen', 'mug', 'cake', 'plant'], dear = ['robot', 'buds', 'console', 'phone', 'laptop'];
    const st = stg(); if (st) { const pool = st.items.filter((x) => x !== other); return !pool.length ? st.items[0] : !G.saved.includes(st.items[0]) && Math.random() < .6 && pool.includes(st.items[0]) ? st.items[0] : pick(pool); }
    let id; do { id = pick(Math.random() < clamp(.3 + n * .012, 0, .68) ? dear : cheap); } while (id === other); return id;
  }

  /* ---------- 난이도 ---------- */
  const TIER_K = { cheese: 1, tuxedo: .92, calico: .86 };
  const pace = () => stg() ? stg().pace : Math.max(.5, 1 - G.defended * .01) * TIER_K[G.tier];
  // 막을 수 있는 시간: 처음 1초에서 시작해 약 0.24초까지 계속 줄어든다
  const windowSec = (dbl) => stg() ? stg().win * (1 - .1 * Math.min(1, G.defended / G.goal)) + (dbl ? .16 : 0) : .24 + .76 * Math.exp(-G.defended / 17) + (dbl ? .13 : 0);

  /* ---------- 고양이 동작 ---------- */
  const itemX = (l) => sg(l.s) * lerp(HOME, EDGE, l.off);
  const paw = (s, x, y, beans) => { pawT[s].x = x; pawT[s].y = y; pawT[s].beans = beans || 0; };
  const rest = (s) => paw(s, sg(s) * 58, -20, 0);
  const behind = (s, dx, y, beans) => paw(s, itemX(lanes[s]) - sg(s) * (A.ITEMS[lanes[s].id].half + 26 + dx), y, beans);
  const say = (list, d) => { bubble = { text: Array.isArray(list) ? pick(list) : list, t: 0, d: d || .95 }; };
  const live = () => phase === 'play';
  const snd = (n, a, b) => { if (phase !== 'title' && phase !== 'intro') Sound.play(n, a, b); };
  const step = (d, on, up) => ({ d, on, up });

  const lift = (s, d, eyes) => step(d, () => { face = 'smug'; look = eyes === undefined ? [sg(s), .8] : eyes; tilt = look[0] * .06; behind(s, 10, -92, 1); });
  const tok = (s, d) => step(d, () => { const l = lanes[s]; behind(s, -2, -40); l.offT = Math.min(.62, l.offT + rnd(.1, .17)); snd('tok', sg(s) * .6); float(t('tok'), itemX(l), -A.ITEMS[l.id].h - 30, 34, '#fff'); }, (p) => { if (p > .45) behind(s, 14, -56); else behind(s, -2, -40); });
  const stall = (s, d) => step(d, () => { lanes[s].offT = .87; face = 'stare'; look = [0, .1]; tilt = 0; zoomT = calm ? 1 : 1.09; hush = 1; snd('tok', sg(s) * .6); snd('heart'); if (Math.random() < .6) say(t('sayStall'), d * .9); }, (p, dt, a) => { behind(s, 14, -82, 1); a.hb = (a.hb || 0) + dt; if (a.hb > .62) { a.hb = 0; snd('heart'); } });
  const groom = (s, d) => step(d, () => { rest(1 - s); face = 'groom'; look = [0, 0]; tilt = -sg(s) * .1; zoomT = 1; hush = 0; if (Math.random() < .65) say(t('sayGroom'), d); snd('lick'); }, (p) => { paw(s, sg(s) * 26, -168 + Math.sin(clock * 17) * 13, 0); });
  function shove(ss, eyes) {
    const d = windowSec(ss.length > 1);
    const st = step(d, () => {
      face = 'evil'; look = eyes === undefined ? [ss.length > 1 ? 0 : sg(ss[0]), .7] : eyes; zoomT = 1; hush = 0;
      ss.forEach((s) => { const l = lanes[s]; l.mode = 'shove'; l.from = l.off; l.t = 0; l.dur = d; snd('shove', sg(s) * .7); float(ss.length > 1 && !s ? t('dbl') : t('shove'), sg(s) * 246, -A.ITEMS[l.id].h - 64, 54, '#ffd23e', .62, sg(s) * .1); }); snd('mrrp');
    }, () => { ss.forEach((s) => { if (lanes[s].mode === 'shove') behind(s, -4, -38); }); });
    st.shove = ss; return st;
  }

  function nextAct() {
    const n = G.defended, k = pace(), s = Math.random() < .5 ? 0 : 1, o = 1 - s, toks = (a, b) => Array.from({ length: Math.floor(rnd(a, b + .99)) }, () => tok(s, rnd(.2, .32) * Math.max(.7, k)));
    if (phase === 'title') return Math.random() < .5 ? [lift(s, .6), tok(s, .4), tok(s, .4), stall(s, 1.5), groom(s, 1.6)] : [lift(s, .7), groom(s, 1.7)];
    const upBoth = (d) => step(d, () => { face = 'smug'; look = [0, .2]; tilt = 0; behind(0, 10, -96, 1); behind(1, 10, -96, 1); });
    const MAKE = {
      push: () => [lift(s, rnd(.35, .6) * k), shove([s])],
      tok: () => [lift(s, rnd(.35, .6) * k), ...toks(1, 2), shove([s])],
      away: () => [lift(s, rnd(.35, .6) * k, [sg(o), .8]), shove([s], [sg(o), .8])],
      stare: () => [lift(s, .32 * k), ...toks(1, 1), stall(s, rnd(.45, 1.5)), shove([s])],
      sneak: () => [lift(o, .4 * k), groom(o, rnd(.4, .9)), shove([s], [0, .1])],
      double: () => [upBoth(.45 * k + .12), shove([0, 1])],
      split: () => [upBoth(.5 * k + .1), shove([s])],
      chain: () => [upBoth(.45 * k + .12), shove([s]), lift(o, .2), shove([o])],
      groom: () => [lift(s, rnd(.4, .7) * k), ...(G.stage === 3 ? [] : toks(0, 2)), groom(s, rnd(.75, 1.05) * k)],
      bail: () => [lift(s, .32 * k), ...toks(1, 2), stall(s, rnd(.7, 1.2)), groom(s, .8 * k)]
    }, FAKE = { groom: 1, bail: 1 };
    let W8; const st = stg();
    if (st) W8 = st.pats;
    else {
      W8 = n < 2 ? { push: 4.5, tok: 4.5 } : { push: .8, tok: 1.4, groom: 2 };
      if (n >= 4) W8.away = 2; if (n >= 6) W8.stare = 2.2; if (n >= 9) W8.bail = 1;
      if (G.tier !== 'cheese') W8.sneak = 1.8; if (G.tier === 'calico') { W8.double = 2.6; W8.split = 1.2; } if (G.tier === 'calico' && n >= 45) W8.chain = 1.4;
    }
    let c; G.acts++;
    if (st && G.acts === 2) c = st.trick;                                                    // 새 수법은 두 번째 동작에서 꼭 보여 준다
    else { const list = Object.entries(W8).filter((p) => !(FAKE[p[0]] && fakes >= 2)); let q = Math.random() * list.reduce((a, p) => a + p[1], 0); c = list[0][0]; for (const p of list) { q -= p[1]; if (q <= 0) { c = p[0]; break; } } }
    fakes = FAKE[c] ? fakes + 1 : 0; return MAKE[c]();
  }
  function begin(steps) { act = { steps, i: -1, t: 0 }; advance(); }
  function advance() { act.i++; act.t = 0; act.hb = 0; const st = act.steps[act.i]; if (!st) { endAct(); return; } if (st.on) st.on(); }
  function endAct(mood, d) { act = null; rest(0); rest(1); zoomT = 1; hush = 0; tilt = 0; face = mood || 'smug'; look = [0, .2]; gap = d !== undefined ? d : rnd(.2, .5) * pace() + .1; }
  function promote() {
    if (G.stage) return false;
    const want = G.combo >= 20 || G.defended >= 34 ? 'calico' : G.combo >= 9 || G.defended >= 15 ? 'tuxedo' : 'cheese', order = ['cheese', 'tuxedo', 'calico'];
    if (order.indexOf(want) <= order.indexOf(G.tier)) return false;
    const k = order[order.indexOf(G.tier) + 1];
    begin([step(.38, () => { face = 'sulk'; tilt = 0; rest(0); rest(1); }, (p) => { cat.drop = p * p * 380; }),
      step(.45, () => { G.tier = k; cat = A.newCat(k); cat.drop = 380; face = 'evil'; snd('tier'); banner(t('tier')[k], t('tierSub')[k]); }, (p) => { cat.drop = 380 * Math.pow(1 - p, 3); }),
      step(.75, () => { cat.drop = 0; snd('meow'); face = 'smug'; })]);
    act.quiet = true; return true;
  }

  /* ---------- 연출 ---------- */
  function float(text, x, y, size, color, d, rot) { floats.push({ text, x, y, size, color, t: 0, d: d || .55, rot: rot || 0 }); }
  let pow = null, ban = null; function banner(a, b) { ban = { a, b, t: 0 }; }
  function burst(x, y, n, colors, pow, opt) {
    opt = opt || {}; for (let i = 0; i < n; i++) { const a = opt.up ? rnd(-Math.PI * .95, -Math.PI * .05) : rnd(0, A.TAU), v = rnd(.35, 1) * pow, sz = rnd(6, 17) * (opt.size || 1);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(0, 6), vr: rnd(-12, 12), t: 0, d: rnd(.5, 1), c: pick(colors), g: opt.g === undefined ? 1500 : opt.g, floor: opt.floor, star: opt.star, pts: [0, 1, 2, 3].slice(0, Math.random() < .5 ? 3 : 4).map((j) => { const b = j * 1.7 + rnd(0, .8); return [Math.cos(b) * sz, Math.sin(b) * sz * rnd(.5, 1)]; }) }); }
  }

  /* ---------- 판정 ---------- */
  function tap(s) {
    if (phase !== 'play') return;
    const h = hands[s], l = lanes[s]; if (h.stun > 0) return;
    h.up = .24; h.limp = 0;
    if (l.mode === 'shove') { hit(s, l.t / l.dur); return; }
    if (l.mode === 'fall' && l.t < .06) { hit(s, 1); return; }                       // 화면 지연 보정
    if (l.mode !== 'home' || (act && act.quiet)) return;
    const nx = act && act.steps[act.i + 1]; if (nx && nx.shove && nx.shove.includes(s) && act.steps[act.i].d - act.t < .08) { advance(); hit(s, 0); return; }
    whiff(s);
  }
  function hit(s, p) {
    const l = lanes[s], h = hands[s], best = p > .66, x = itemX(l); l.mode = 'return'; l.t = 0; l.from = Math.min(1, l.off); l.offT = 0; h.up = .34;
    G.defended++; G.combo++; G.row = 0; G.maxCombo = Math.max(G.maxCombo, G.combo); G.saved.push(l.id); G.comboPop = 1; if (best) G.perfect++;
    if (hints > 0) hints--;
    snd('block', sg(s) * .5, G.combo); if (best) snd('perfect');
    floats = floats.filter((f) => f.x * sg(s) < 0 || f.y > 0);
    float(best ? t('perfect') : t('block'), sg(s) * 236, -A.ITEMS[l.id].h - 60, best ? 56 : 46, best ? '#ffd23e' : '#fff', .75, sg(s) * -.07);
    burst(x + sg(s) * 40, -50, best ? 14 : 8, ['#fff', '#ffd23e', '#ff86ab'], 520, { g: 300, star: 1 }); shake = Math.max(shake, 7);
    if (!G.stage && G.combo % 20 === 0 && G.mental < 3) { G.mental++; snd('heal'); banner(t('heal')); }
    if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) { /* 미지원 */ }
    const others = act && act.steps[act.i] && act.steps[act.i].shove && lanes.some((q) => q.mode === 'shove');
    if (!others && act && act.steps.slice(act.i + 1).some((x) => x.shove) && !(G.goal && G.defended >= G.goal)) { cat.squash = 1; advance(); }
    else if (!others) { cat.squash = 1; if (Math.random() < .4) say(t('sayHit'), .6); if (best) snd('yowl'); endAct('ouch', rnd(.34, .55) * pace() + .12); }
    hud(); if (G.goal && G.defended >= G.goal) win();
  }
  function whiff(s) {
    const h = hands[s]; G.whiffs++; G.row++; const lost = G.combo; G.combo = 0; h.stun = .55 + Math.min(3, G.row - 1) * .28; h.up = h.stun; h.limp = .01; h.shame = 1;
    float(t('whiff'), sg(s) * 264, -150, 44, '#8fdcff', .8, sg(s) * .08); if (lost > 2) float(t('whiff3'), sg(s) * 264, -196, 32, '#fff', .8);
    snd('whiff', sg(s) * .5); say(t('sayWhiff'), .8); const st = act && act.steps[act.i]; if (!st || !st.shove) { face = 'cute'; look = [sg(s) * .6, -.1]; zoomT = 1; hush = 0; } hud();
  }
  function drop(l) {
    l.mode = 'fall'; l.t = 0; l.x = itemX(l); l.y = 0; l.vx = sg(l.s) * 95; l.vy = -60; l.vr = sg(l.s) * 5.5; if (!calm) slow = .16; 
  }
  function smash(l) {
    const it = A.ITEMS[l.id], x = l.x, price = I18N.price(l.id); G.broken.push(l.id); G.mental = Math.max(0, G.mental - 1); G.combo = 0; G.row = 0;
    snd('crash', sg(l.s) * .6); shake = 26; pow = { x: sg(l.s) * Math.min(Math.abs(x), 318), y: LAND - 34, t: 0 }; burst(x, LAND - 20, calm ? 14 : 30, it.bits, 760, { up: 1, floor: LAND + 60, size: 1.35 }); if (it.wet) burst(x, LAND - 10, 14, [it.wet], 520, { up: 1, floor: LAND + 60, size: .7 });
    float(t('crash'), sg(l.s) * 230, LAND - 120, 70, '#ff5a4d', .95, sg(l.s) * -.1); float('-' + I18N.money(price), sg(l.s) * 222, LAND - 56, 42, '#fff', 1.15);
    for (let i = 0; i < 7; i++) litter.push({ x: x + rnd(-62, 62), y: LAND + rnd(-6, 66), c: pick(it.bits), r: rnd(0, 6), z: rnd(7, 15) }); if (litter.length > 42) litter.splice(0, litter.length - 42);
    l.mode = 'empty'; l.wait = .5; l.id = null; hud(); printSlip(G.broken[G.broken.length - 1]);
    if (navigator.vibrate) try { navigator.vibrate([40, 30, 80]); } catch (e) { /* 미지원 */ }
    if (G.mental <= 0 && phase === 'play') over();
  }
  function over() {
    phase = 'over'; endAct('laugh', 99); say(t('sayOver'), 1.7); Sound.music(false); Sound.play('over'); Sound.play('laugh'); clearTimeout(over.t);
    if (G.stage) { addToday(); over.t = setTimeout(failScreen, 1250); } else over.t = setTimeout(result, 1750);
  }
  function win() {
    phase = 'won'; endAct(G.stage === 10 ? 'ouch' : 'sulk', 99); hush = 0; zoomT = 1; Sound.music(false); Sound.play('win'); say(t('sayHit'), 1.4); ban = null;
    lanes.forEach((l) => { if (l.mode === 'shove') { l.mode = 'return'; l.t = 0; l.from = l.off; } });
    for (const x of [-230, 0, 230]) burst(x, -330, calm ? 5 : 15, ['#ffd23e', '#ff86ab', '#fff', '#5cc3ee'], 620, { g: 700, size: .9 });
    clearTimeout(over.t); over.t = setTimeout(clearScreen, 1500);
  }
  const STAR = '<svg viewBox="0 0 40 38" aria-hidden="true"><path d="M20 3l5.200 10.800 11.800 1.600-8.600 8.200 2.100 11.700L20 29.600 9.500 35.300l2.100-11.700L3 15.400l11.800-1.600z"/></svg>';
  function starRow(el, n) { el.innerHTML = STAR.repeat(3); [...el.children].forEach((e, i) => e.setAttribute('class', i < n ? 'got' : '')); el.setAttribute('role', 'img'); el.setAttribute('aria-label', t('starsOf', { n })); }
  function clearScreen() {
    if (phase !== 'won') return; const n = G.stage, got = Math.max(1, 3 - G.broken.length), rec = stars[n - 1] < got; if (rec) { stars[n - 1] = got; store.set('stars', JSON.stringify(stars)); } addToday();
    G.got = got; phase = 'clear'; parts = []; floats = []; bubble = pow = null; render(); fillClear(); screen('clear');
  }
  function fillClear() { const n = G.stage, d = I18N.money(I18N.sum(G.broken)); starRow($('clearStars'), G.got); $('clearTitle').textContent = n === 10 ? t('allClear') : t('cleared', { n }); $('clearSub').textContent = (n === 10 ? t('allSub') + '. ' : '') + t(G.broken.length ? 'clearSome' : 'clearZero', { d }); $('nextBtn').textContent = n === 10 ? t('endless') : t('nextStage', { n: n + 1 }); }
  function failScreen() { if (phase !== 'over') return; phase = 'fail'; parts = []; floats = []; bubble = pow = null; render(); fillFail(); screen('fail'); }
  function fillFail() { $('failTitle').textContent = t('failed', { n: G.stage }); $('failSub').textContent = t('failSub', { a: G.defended, b: G.goal, c: G.goal - G.defended }); }
  function intro(n) {
    Sound.init(); Sound.play('click'); clearTimeout(over.t); mode = 'stage'; stageNo = n; fresh(n); const st = stg(); cat = A.newCat(st.cat, st.acc); G.tier = st.cat; face = n === 1 ? 'cute' : 'smug'; look = [0, .2]; rest(0); rest(1); phase = 'intro'; fillIntro(); screen('intro');
  }
  function fillIntro() {
    const n = G.stage, st = stg(), tr = t('tricks')[st.trick]; $('introNo').textContent = 'STAGE ' + n + (n === 10 ? ' ' + t('boss') : ''); $('introName').textContent = t('stages')[n - 1]; $('introGoal').textContent = t('goal', { n: st.goal });
    $('introTrick').textContent = tr[0]; $('introTip').textContent = tr[1]; $('introItem').textContent = st.add.map((x) => t('items')[x]).join(', '); $('introItemRow').hidden = n === 10; $('introHow').hidden = n !== 1;
  }
  function openStages() { Sound.init(); Sound.play('click'); phase = 'stages'; fillStages(); screen('stages'); }
  function fillStages() {
    const box = $('grid'), top = nextUp(); box.textContent = ''; $('starSum').textContent = t('starSum', { n: starSum() });
    STAGES.forEach((st, i) => {
      const n = i + 1, open = n <= top, b = document.createElement('button'); b.type = 'button'; b.className = 'cell' + (open ? '' : ' locked') + (n === top && !stars[i] ? ' now' : ''); b.disabled = !open;
      const c = document.createElement('canvas'); c.width = 168; c.height = 150; const x = c.getContext('2d'); x.translate(80, 98); x.scale(.5, .5); x.translate(0, 226); const k = A.newCat(st.cat, st.acc); A.setFace(k, n === 1 ? 'cute' : n === 10 ? 'evil' : 'smug'); k.lookY = .2; A.drawCatHead(x, k, 0);
      if (!open) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#17505a'; x.fillRect(0, 0, 168, 150); }
      const no = document.createElement('b'), nm = document.createElement('span'), sr = document.createElement('i'); no.textContent = n; nm.textContent = open ? t('stages')[i] : t('locked'); if (open) starRow(sr, stars[i]); b.append(no, c, nm, sr); b.onclick = () => intro(n); box.append(b);
    });
  }
  function home() { clearTimeout(over.t); Sound.music(false); fresh(); cat = A.newCat('cheese'); face = 'smug'; look = [0, .2]; rest(0); rest(1); phase = 'title'; words(); screen('title'); }

  const grade = (n) => (n >= 60 ? 'S' : n >= 42 ? 'A' : n >= 28 ? 'B' : n >= 16 ? 'C' : n >= 7 ? 'D' : 'F');
  let last = null;
  function result() {
    if (phase !== 'over') return; const best = +store.get('best') || 0; if (G.defended > best) store.set('best', G.defended);
    last = { defended: G.defended, maxCombo: G.maxCombo, whiffs: G.whiffs, broken: G.broken.slice(), saved: G.saved.slice(), grade: grade(G.defended), cat: G.tier, date: new Date(), newBest: G.defended > best && G.defended > 0 };
    last.mode = 'endless'; last.best = cleared(); last.acc = null; showResult();
  }
  function stageReceipt() {
    const v = todayMem || today(), n = cleared(), st = stg(); last = { mode: 'stage', defended: v.saved.length, maxCombo: 0, whiffs: v.whiffs, tries: v.tries, broken: v.broken.slice(), saved: v.saved.slice(), best: n, grade: n >= 10 ? 'S' : n >= 8 ? 'A' : n >= 6 ? 'B' : n >= 4 ? 'C' : n >= 2 ? 'D' : 'F', cat: st.cat, acc: st.acc, date: new Date(), newBest: false }; showResult();
  }
  function showResult() {
    phase = 'result'; againLabel(); screen('result'); showCard(); Sound.play('print'); 
  }
  const afterStage = () => (G.got && G.stage < 10 ? G.stage + 1 : G.stage);
  function againLabel() { $('againBtn').textContent = last.mode === 'stage' ? t('keepGoing', { n: afterStage() }) : t('again'); }
  function shareVars() { const g = t('grades')[last.grade]; return { d: I18N.money(I18N.sum(last.broken)), g: last.grade, t: g[0], n: last.defended }; }
  function showCard() {
    resultCanvas = Receipt.draw(last); const img = $('card'); img.width = resultCanvas.width; img.height = resultCanvas.height; img.alt = t('alt', shareVars()); img.src = resultCanvas.toDataURL('image/png'); // 길게 눌러 저장용
    resultBlob = null; resultCanvas.toBlob((b) => { resultBlob = b; }, 'image/png'); $('note').textContent = matchMedia('(pointer: coarse)').matches ? t('hold') : '';
  }
  const fileName = () => 'cat-push-receipt-' + last.grade + '-' + last.defended + '.png';
  function save() { if (!resultBlob) return; const a = document.createElement('a'), u = URL.createObjectURL(resultBlob); a.href = u; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); $('note').textContent = t('saved'); }
  async function share() {
    const text = (last.best ? t('shareStage', { n: last.best }) : '') + t('shareText', shareVars()), url = location.origin + location.pathname;
    try {
      if (navigator.share) { const d = { text, url }; if (resultBlob) { const f = new File([resultBlob], fileName(), { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f], text, url })) d.files = [f]; } await navigator.share(d); return; }
      await navigator.clipboard.writeText(text + ' ' + url); $('note').textContent = t('copied');
    } catch (e) { if (e && e.name === 'AbortError') return; const ta = document.createElement('textarea'); ta.value = text + ' ' + url; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* 아래 안내로 대신함 */ } ta.remove(); $('note').textContent = t(ok ? 'copied' : 'shareFail'); }
  }

  /* ---------- 화면 글자 ---------- */
  function screen(n) {
    document.body.dataset.screen = n; const app = $('app'); app.classList.add('guard'); clearTimeout(screen.t); screen.t = setTimeout(() => app.classList.remove('guard'), 380);   // 연타 중 실수로 버튼이 눌리지 않게
    const b = document.querySelector('#' + n + ' .big'); if (b && n !== 'title') b.focus({ preventScroll: true });
  }
  let shown = 0;
  function hud() {
    $('countLabel').textContent = G.stage ? 'STAGE ' + G.stage : t('defended'); $('defended').textContent = G.stage ? G.defended + '/' + G.goal : G.defended; const m = $('mental'); if (!m.children.length) m.innerHTML = HEART.repeat(3); [...m.children].forEach((e, i) => e.setAttribute('class', i < G.mental ? '' : 'lost')); m.setAttribute('aria-label', t('mental') + ' ' + G.mental + '/3');
  }
  let slipT = 0; function printSlip(id) { $('lastItem').textContent = '+ ' + t('items')[id]; $('slip').classList.add('print'); clearTimeout(slipT); slipT = setTimeout(() => $('slip').classList.remove('print'), 1900); }
  function words() {
    document.documentElement.lang = I18N.lang; document.title = t('docTitle'); document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
    $('langBtn').textContent = I18N.lang === 'ko' ? 'English' : '한국어'; $('pauseBtn').setAttribute('aria-label', t('pause')); $('muteBtn').setAttribute('aria-label', t(Sound.muted ? 'unmute' : 'mute'));
    const b = +store.get('best') || 0; $('best').textContent = [starSum() ? t('starSum', { n: starSum() }) : '', b ? t('endless') + ' ' + t('best', { n: b }) : ''].filter(Boolean).join('  ·  '); $('startBtn').textContent = t('goStage', { n: nextUp() }); shown = I18N.sum(G.broken); $('damage').textContent = I18N.money(shown); hud();
  }
  function setMute(v) { Sound.muted = v; store.set('mute', v ? '1' : '0'); document.body.classList.toggle('muted', v); $('muteBtn').setAttribute('aria-pressed', v); $('muteBtn').setAttribute('aria-label', t(v ? 'unmute' : 'mute')); }

  /* ---------- 진행 ---------- */
  function start(m, n) {
    Sound.init(); clearTimeout(over.t); mode = m || 'endless'; const st = mode === 'stage' ? STAGES[(stageNo = n || stageNo) - 1] : null; fresh(st ? stageNo : 0);
    cat = A.newCat(st ? st.cat : 'cheese', st && st.acc); if (st) G.tier = st.cat; $('lastItem').textContent = ''; $('slip').classList.remove('print'); endAct('smug', st ? .95 : 1.25); phase = 'play'; words(); screen('play');
    if (st) banner('STAGE ' + stageNo + (stageNo === 10 ? ' ' + t('boss') : ''), t('goal', { n: st.goal })); else banner(t('ready')); Sound.music(true, 104); setTimeout(() => Sound.play('meow'), 80);
    if (document.activeElement) document.activeElement.blur();
  }
  function pause(on) {
    if (on && (phase === 'play' || phase === 'over')) { if (phase === 'over') return; before = phase; phase = 'pause'; screen('pause'); Sound.music(false); }
    else if (!on && phase === 'pause') { phase = before; screen('play'); Sound.init(); Sound.music(true); lastT = 0; document.activeElement.blur(); }
  }
  function tick(dt) {
    clock += dt;
    const active = ['play', 'title', 'over', 'won', 'intro'].includes(phase);
    if (!active) return;
    lanes.forEach((l) => {
      l.t += dt; l.pop = Math.max(0, l.pop - dt * 4);
      if (l.mode === 'empty') { l.wait -= dt; if (l.wait <= 0 && phase !== 'over') { l.id = chooseItem(lanes[1 - l.s].id); l.off = l.offT = 0; l.mode = 'home'; l.pop = 1; } }
      else if (l.mode === 'home') l.off = lerp(l.off, l.offT, 1 - Math.exp(-22 * dt));
      else if (l.mode === 'shove') { const p = l.t / l.dur; l.off = lerp(l.from, 1, p < 1 ? Math.pow(p, .8) : 1); if (p >= 1) drop(l); }
      else if (l.mode === 'return') { const p = clamp(l.t / .2, 0, 1); l.off = l.from * (1 - (1 - Math.pow(1 - p, 3))); if (p >= 1) { l.off = l.offT = 0; l.mode = 'home'; l.t = 0; if (Math.random() < .6) { l.id = chooseItem(lanes[1 - l.s].id); l.pop = 1; } } }
      else if (l.mode === 'fall') { l.vy += 1900 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.vr *= 1; l.rot = (l.rot || 0) + l.vr * dt; if (l.y > LAND) { l.rot = 0; smash(l); } }
    });
    if (act) {
      const st = act.steps[act.i]; act.t += dt; const p = clamp(act.t / st.d, 0, 1); if (st.up) st.up(p, dt, act);
      if (st.shove) { if (!st.shove.some((s) => lanes[s].mode === 'shove')) { const missed = st.shove.some((s) => lanes[s].mode === 'fall'); if (missed) { snd('laugh'); say(t('sayDrop'), 1.1); } if (phase === 'over') endAct('laugh', 99); else endAct(missed ? 'laugh' : 'ouch', missed ? 1.55 : .4); } }
      else if (act.t >= st.d) advance();
    } else if (phase === 'play' || phase === 'title') {
      gap -= dt; if (gap < .2 && face !== 'smug' && live()) face = 'smug';
      if (gap <= 0 && lanes.every((l) => l.mode === 'home' && l.t > .12)) { if (phase !== 'play' || !promote()) begin(nextAct()); }
    }
    hands.forEach((h, s) => {
      h.stun = Math.max(0, h.stun - dt); h.up = Math.max(0, h.up - dt); h.k = clamp(h.k + (h.up > 0 ? dt / .055 : -dt / .2), 0, 1);
      if (h.stun > 0) h.limp = clamp(h.limp + dt * 7, 0, 1); else { h.limp = clamp(h.limp - dt * 6, 0, 1); h.shame = clamp(h.shame - dt * 3, 0, 1); }
      const l = lanes[s]; h.x = clamp(Math.abs(l.id && l.mode !== 'fall' ? itemX(l) : EDGE) + (l.id ? A.ITEMS[l.id].half : 40) + 24, 236, 332);
    });
    for (const p of parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -.3; p.vx *= .5; p.vr *= .4; } }
    parts = parts.filter((p) => p.t < p.d); floats.forEach((f) => { f.t += dt; }); floats = floats.filter((f) => f.t < f.d);
    if (bubble && (bubble.t += dt) > bubble.d) bubble = null; if (ban && (ban.t += dt) > 1.35) ban = null; if (pow && (pow.t += dt) > .34) pow = null; G.comboPop = Math.max(0, G.comboPop - dt * 5);
    if (phase === 'play') Sound.music(!hush, G.stage ? 98 + G.stage * 5 : 100 + Math.min(50, G.defended));
  }
  function animate(dt) {
    const f = A.FACES[face], e = 1 - Math.exp(-20 * dt); cat.face = face; for (const k of ['open', 'lid', 'brow', 'pupil', 'ear', 'blush']) cat[k] = lerp(cat[k], f[k], e);
    cat.lookX = lerp(cat.lookX, look[0], e); cat.lookY = lerp(cat.lookY, look[1], e); cat.headX = lerp(cat.headX, look[0] * 12, e * .6); cat.tilt = lerp(cat.tilt, tilt + (face === 'laugh' ? Math.sin(clock * 20) * .04 : 0), e * .6);
    cat.headY = Math.sin(clock * 2.4) * 2.5 + (face === 'laugh' ? Math.abs(Math.sin(clock * 11)) * -9 : 0); cat.squash = lerp(cat.squash, 0, e * .5); cat.wag = face === 'evil' ? 9 : hush ? .6 : 2.2;
    blinkAt -= dt; if (blinkAt < 0) blinkAt = rnd(1.8, 4.2); cat.blink = blinkAt < .13 && !hush && face !== 'evil' ? Math.sin(blinkAt / .13 * Math.PI) : 0;
    const pe = 1 - Math.exp(-30 * dt); cat.paws.forEach((p, s) => { p.x = lerp(p.x, pawT[s].x, pe); p.y = lerp(p.y, pawT[s].y, pe); p.beans = pawT[s].beans; p.rot = lerp(p.rot, p.beans ? sg(s) * .12 : 0, pe); });
    zoom = lerp(zoom, zoomT, 1 - Math.exp(-7 * dt)); shake = Math.max(0, shake - dt * 60);
    const goal = I18N.sum(G.broken); if (shown !== goal) { shown = Math.abs(goal - shown) < Math.max(1, goal * .004) ? goal : lerp(shown, goal, 1 - Math.exp(-9 * dt)); $('damage').textContent = I18N.money(shown); }
  }

  /* ---------- 그리기 ---------- */
  function resize() {
    const vw = cv.clientWidth || innerWidth, vh = cv.clientHeight || innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2); S = Math.min(vw / 800, vh / 1100); W = vw / S; H = vh / S; TY = Math.max(620, Math.min(H * .585, H - 470));
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const c = bg.getContext('2d'); c.scale(S * dpr, S * dpr); A.drawRoom(c, W, H, TY); render();
  }
  function drawLane(l) {
    if (!l.id) return; ctx.save();
    if (l.mode === 'fall') { ctx.translate(l.x, l.y - 45); ctx.rotate(l.rot || 0); ctx.translate(0, 45); A.drawItem(ctx, l.id); }
    else {
      const s = sg(l.s), x = itemX(l), tip = clamp((l.off - .8) / .2, 0, 1), sc = 1 - Math.pow(l.pop, 2) * .75, wob = l.mode === 'shove' ? Math.sin(clock * 46) * .025 : hush && l.off > .7 ? Math.sin(clock * 13) * .035 : 0;
      ctx.translate(x, 0); ctx.scale(sc, sc); ctx.rotate(s * tip * tip * .34 + wob); A.drawItem(ctx, l.id); A.drawTag(ctx, I18N.money(I18N.price(l.id)));
    } ctx.restore();
  }
  function render() {
    if (!G) return; const k = cv.width / W; ctx.setTransform(1, 0, 0, 1, 0, 0); if (bg) ctx.drawImage(bg, 0, 0); ctx.setTransform(k, 0, 0, k, 0, 0);
    const sh = calm ? 0 : shake; ctx.save(); ctx.translate(W / 2 + rnd(-sh, sh) * .6, TY + rnd(-sh, sh) * .6); ctx.translate(0, -150); ctx.scale(zoom, zoom); ctx.translate(0, 150);
    A.drawCatBody(ctx, cat, clock); if (cat.drop > 1) { A.drawCatHead(ctx, cat, clock); A.drawCatArms(ctx, cat); }
    A.drawTable(ctx, 296);
    for (const p of litter) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.beginPath(); ctx.moveTo(-p.z, p.z * .5); ctx.lineTo(p.z * .2, -p.z * .7); ctx.lineTo(p.z, p.z * .5); ctx.closePath(); A.fs(ctx, p.c, 3); ctx.restore(); }
    if (cat.drop <= 1) A.drawCatHead(ctx, cat, clock);
    lanes.forEach((l) => { if (l.mode !== 'fall') drawLane(l); });
    if (cat.drop <= 1) A.drawCatArms(ctx, cat);
    lanes.forEach((l) => { if (l.mode === 'fall') drawLane(l); });
    if (phase !== 'title' && phase !== 'intro') {
      const idle = Math.min(H - TY - 70, 430);
      hands.forEach((h, s) => { const e = h.k * h.k * (3 - 2 * h.k), x = sg(s) * lerp(330, h.x, e), y = lerp(idle, -48, e) + (h.k < .02 ? Math.sin(clock * 3 + s) * 5 : 0); ctx.save(); ctx.translate(x + (h.stun > 0 ? Math.sin(clock * 40) * 3 : 0), y); ctx.rotate(-sg(s) * e * .1); A.drawGlove(ctx, sg(s), h.limp, h.shame, H - TY + 200); ctx.restore(); });
    }
    if (pow) {
      const z = clamp(pow.t / .07, .3, 1) * (pow.t > .24 ? (.34 - pow.t) / .1 : 1); ctx.save(); ctx.translate(pow.x, pow.y); ctx.scale(z, z);
      for (const [q, col] of [[150, '#ff5a4d'], [104, '#ffd23e'], [58, '#fffcf0']]) { ctx.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * A.TAU, d = i % 2 ? q * .62 : q * (1 + (i * 7 % 5) * .07); ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d * .82); } ctx.closePath(); A.fs(ctx, col, q === 150 ? 6 : 0); } ctx.restore();
    }
    for (const p of parts) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); const z = p.star ? 1 - p.t / p.d : 1; ctx.scale(z, z); ctx.beginPath(); p.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); A.fs(ctx, p.c, 3.5); ctx.restore(); }
    if (phase === 'play' && hints > 0) guide();
    if (bubble) talk(bubble);
    for (const f of floats) { const p = f.t / f.d, sc = p < .15 ? .6 + p / .15 * .5 : 1.1 - Math.min(.1, (p - .15) * .5); ctx.save(); ctx.globalAlpha = p > .75 ? (1 - p) * 4 : 1; ctx.font = f.size + 'px ' + A.DISPLAY; const hw = ctx.measureText(f.text).width / 2 + f.size * .15; ctx.translate(clamp(f.x, -W / 2 + hw + 8, W / 2 - hw - 8), f.y - p * 26); ctx.rotate(f.rot); ctx.scale(sc, sc); A.outlined(ctx, f.text, 0, 0, f.size, f.color); ctx.restore(); }
    ctx.restore();
    if (hush && !calm) { const g = ctx.createRadialGradient(W / 2, TY - 150, 250, W / 2, TY - 150, Math.max(W, H) * .62); g.addColorStop(0, 'rgba(15,20,35,0)'); g.addColorStop(1, 'rgba(15,20,35,.62)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (phase === 'play' && G.combo > 1 && !ban) { ctx.save(); ctx.translate(W / 2, TY - 448); const z = 1 + G.comboPop * .22; ctx.scale(z, z); ctx.rotate(-.04); A.outlined(ctx, t('combo', { n: G.combo }), 0, 0, Math.min(66, 44 + G.combo * .8), G.combo >= 20 ? '#ff86ab' : G.combo >= 9 ? '#ffd23e' : '#fff'); ctx.restore(); }
    if (ban) { const p = Math.min(1, ban.t / .16), out = ban.t > 1.15 ? (1.35 - ban.t) / .2 : 1; ctx.save(); ctx.globalAlpha = clamp(out, 0, 1); ctx.translate(W / 2, TY - 446); ctx.scale(.7 + p * .3, .7 + p * .3); A.outlined(ctx, ban.a, 0, ban.b ? -20 : 0, 62, '#ffd23e'); if (ban.b) A.outlined(ctx, ban.b, 0, 36, 34, '#fff'); ctx.restore(); }
  }
  function guide() {
    lanes.forEach((l, s) => { const on = l.mode === 'shove', x = sg(s) * 200, y = 158, bob = on ? Math.sin(clock * 24) * 7 : 0; ctx.save(); ctx.translate(x, y + bob); if (!on) ctx.globalAlpha = .92;
      const text = on ? t('now') : t(s ? 'ctlR' : 'ctlL'); ctx.font = (on ? 46 : 28) + 'px ' + A.DISPLAY; const w = ctx.measureText(text).width + 44, h = on ? 76 : 54; A.rr(ctx, -w / 2, -h / 2, w, h, 16); A.fs(ctx, on ? '#d6202c' : '#fffcf0', 5); ctx.fillStyle = on ? '#fff' : A.INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 2); ctx.restore(); });
  }
  function talk(b) {
    const p = Math.min(1, b.t / .1); ctx.save(); ctx.translate(104, -352); ctx.scale(p, p); ctx.font = '34px ' + A.DISPLAY; const w = Math.max(76, ctx.measureText(b.text).width + 44), x = Math.min(-26, W / 2 - 116 - w);
    ctx.beginPath(); ctx.roundRect(x, -66, w, 62, 20); A.fs(ctx, '#fff', 5.5); ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-14, 20); ctx.lineTo(22, -8); ctx.fillStyle = '#fff'; ctx.fill(); A.line(ctx, [-6, -4, -14, 20, 22, -4], A.INK, 5.5); ctx.fillStyle = A.INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.text, x + w / 2, -34); ctx.restore();
  }
  let lastT = 0;
  function frame(now) {
    requestAnimationFrame(frame); let dt = lastT ? (now - lastT) / 1000 : .016; lastT = now; if (['result', 'pause', 'stages', 'clear', 'fail'].includes(phase)) return; dt = Math.min(dt, .1); let g = dt; if (slow > 0) { slow -= dt; g = dt * .35; }
    for (let r = g; r > 0; r -= .02) tick(Math.min(r, .02));   // 느린 기기에서도 판정 간격은 일정하게
    animate(dt); render();
  }

  /* ---------- 입력 ---------- */
  cv.addEventListener('pointerdown', (e) => { if (e.button > 0) return; e.preventDefault(); if (phase === 'play') { Sound.init(); tap(e.clientX < cv.clientWidth / 2 ? 0 : 1); } });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  const LEFT = ['ArrowLeft', 'KeyA', 'KeyF'], RIGHT = ['ArrowRight', 'KeyD', 'KeyJ'];
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code;
    if (c === 'KeyM') return setMute(!Sound.muted);
    if (c === 'Escape' || c === 'KeyP') return pause(phase === 'play');
    if (phase === 'play') { if (LEFT.includes(c)) { e.preventDefault(); tap(0); } else if (RIGHT.includes(c)) { e.preventDefault(); tap(1); } return; }
    if ((c === 'Enter' || c === 'Space') && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); const b = document.querySelector('#' + document.body.dataset.screen + ' .big'); if (b && !$('app').classList.contains('guard')) b.click(); }
  });
  $('startBtn').onclick = () => intro(nextUp()); $('pickBtn').onclick = openStages; $('endlessBtn').onclick = () => start('endless'); $('goBtn').onclick = () => start('stage', G.stage);
  $('nextBtn').onclick = () => (G.stage === 10 ? start('endless') : intro(G.stage + 1)); $('redoBtn').onclick = $('retryBtn').onclick = () => start('stage', G.stage); $('clearRc').onclick = $('failRc').onclick = stageReceipt;
  $('againBtn').onclick = () => { if (last.mode === 'stage') { const n = afterStage(); if (G.got && n !== G.stage) intro(n); else start('stage', n); } else start('endless'); };
  document.querySelectorAll('.toHome').forEach((b) => { b.onclick = home; }); document.querySelectorAll('.toStages').forEach((b) => { b.onclick = openStages; });
  $('resumeBtn').onclick = () => pause(false); $('pauseBtn').onclick = () => pause(phase === 'play'); $('saveBtn').onclick = save; $('shareBtn').onclick = share;
  $('muteBtn').onclick = () => { setMute(!Sound.muted); Sound.init(); Sound.play('click'); if (phase === 'play') $('muteBtn').blur(); };
  $('langBtn').onclick = () => { I18N.lang = I18N.lang === 'ko' ? 'en' : 'ko'; store.set('lang', I18N.lang); words(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Sound.suspend(); } else if (Sound.state === 'suspended') Sound.init(); });
  addEventListener('resize', resize);

  I18N.lang = store.get('lang') || ((navigator.language || 'ko').toLowerCase().startsWith('ko') ? 'ko' : 'en');
  fresh(); setMute(store.get('mute') === '1'); words(); resize(); requestAnimationFrame(frame);
  if (document.fonts) Promise.all(['40px Jua', '30px ReceiptMono', 'bold 30px ReceiptMono'].map((f) => document.fonts.load(f, '가A₩'))).catch(() => {});
  if (location.hash === '#qa') window.__qa = { draw(d) { animate(d); render(); }, begin, fns: { lift, tok, stall, groom, shove }, hands: () => hands, get G() { return G; }, get phase() { return phase; }, lanes: () => lanes, act: () => act, windowSec, tick, tap, start, set(o) { Object.assign(G, o); }, intro, stars: () => stars, cleared, home, card: (r) => Receipt.draw(r), last: () => last, item: () => lanes.map((l) => l.id) };
})();
