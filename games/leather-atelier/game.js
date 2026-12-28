'use strict';
const Game = (() => {
  const $ = s => document.querySelector(s), KEY = 'leather-atelier-v1', { clamp, lerp } = Craft;
  const store = { stars: {}, pts: {}, works: {}, best: 0, bestN: 0, run: {}, muted: false, name: '' };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') for (const k in store) if (typeof s[k] === typeof store[k] && s[k] !== null) store[k] = s[k]; } catch (e) { /* 저장이 막힌 환경에서는 이번 판만 기억한다 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* 위와 같음 */ } };
  const calmQ = matchMedia('(prefers-reduced-motion: reduce)');
  const stars = n => clamp(+store.stars[n] || 0, 0, 3), total = () => JOBS.reduce((s, j) => s + stars(j.id), 0), done = () => JOBS.filter(j => stars(j.id)).length, open = id => id === 1 || stars(id - 1) > 0;
  const won = n => n.toLocaleString('ko-KR') + '원', mmss = s => { s = Math.max(0, Math.ceil(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
  const starRow = (n, cls = 'stars') => `<span class="${cls}" role="img" aria-label="별 3개 중 ${n}개">` + [0, 1, 2].map(i => `<svg class="${i < n ? 'on' : ''}" style="animation-delay:${0.25 + i * 0.16}s"><use href="#i-star"/></svg>`).join('') + '</span>';
  const DPR = () => Math.min(2, devicePixelRatio || 1);

  /* 작품을 작게 접어 저장했다가 다시 편다 */
  const pack = w => ({ d: Array.from(w.dev).filter((_, i) => i % 3 === 0).map(v => Math.round(v * 2)), h: w.holes.map(v => Math.round(v)), c: w.scars.map(v => Math.round(v)), t: w.ten.map(v => Math.round(v * 50)), k: Array.from(w.thick).filter((_, i) => i % 3 === 0).map(v => Math.round(v * 10)) });
  function unpack(p, j) { try { const N = j.o.N, un = (a, k) => Float32Array.from({ length: N }, (_, i) => { const f = i / 3, u = f | 0, v = a[(u + 1) % a.length] ?? 0; return ((a[u] ?? 0) + (v - (a[u] ?? 0)) * (f - u)) / k; }); if (!p || !p.d.length || p.h.length < 2) return null; return { dev: un(p.d, 2), holes: p.h, scars: p.c || [], ten: p.t.map(v => v / 50), thick: un(p.k, 10) }; } catch (e) { return null; } }
  const workOf = j => unpack(store.works[j.id], j) || Art.sample(j);

  /* ---------- 공방 앞 ---------- */
  const BELT = -0.62;
  function thumb(cv, j, state, w, h) { const D = DPR(); cv.width = w * D; cv.height = h * D; const g = cv.getContext('2d'); g.scale(D, D); if (j.hw === 'buckle') { const s = Math.min(w / 690, h / 530); g.translate(w / 2 + 20 * s, h / 2 - 14 * s); g.rotate(BELT); g.scale(s, s); return state === 'made' ? Art.piece(g, j, workOf(j), { hw: 1 }) : Art.paperPattern(g, j, state === 'locked', s); }
    if (state === 'made') { Art.fitTo(g, j, 8, 4, w - 16, h - 14, 0.9); Art.piece(g, j, workOf(j), { hw: 1 }); } else { const b = j.o.box, s = Math.min((w - 20) / (b[2] - b[0]), (h - 24) / (b[3] - b[1]), 0.72); g.translate(w / 2 - (b[0] + b[2]) / 2 * s, h / 2 - (b[1] + b[3]) / 2 * s); g.scale(s, s); Art.paperPattern(g, j, state === 'locked', s); } }
  const nextJob = () => JOBS.find(j => open(j.id) && !stars(j.id)) || JOBS.find(j => stars(j.id) < 3) || JOBS[9];
  function home() {
    G.mode = 'home'; G.step = null; Sound.quiet(); close(); $('#work').hidden = true; $('#home').hidden = false; const n = nextJob(), all = done() === 10;
    $('#slip').innerHTML = `<p class="who">${n.who}</p><h2>${n.title}</h2><p class="ask">${n.ask}</p><canvas aria-hidden="true"></canvas><button type="button" class="btn main" id="go">${all ? '다시 만들기' : done() ? '이어서 만들기' : '첫 주문 받기'}</button>`; $('#go').onclick = () => begin(n);
    $('#shelf').replaceChildren(...JOBS.map(j => { const li = document.createElement('li'), b = document.createElement('button'), s = stars(j.id), ok = open(j.id); b.type = 'button'; b.className = 'order' + (j === n ? ' next' : ''); b.disabled = !ok; b.dataset.id = j.id; b.setAttribute('aria-label', `${j.id}번 ${j.title}, ${!ok ? '잠김' : s ? `별 ${s}개` : '주문 대기'}`); b.innerHTML = `<canvas aria-hidden="true"></canvas><span><b>${j.id}. ${j.title}</b><span class="sub">${!ok ? '<svg><use href="#i-lock"/></svg>' : s ? starRow(s) : '주문 대기'}</span></span>`; b.onclick = () => j === n ? begin(j) : order(j); li.append(b); return li; }));
    const r = store.run, live = r.n > 0; $('#endless').innerHTML = `무한 주문<small>${live ? `${r.n}건째, ${won(r.cash)}` : store.best ? '최고 ' + won(store.best) : '실수 세 번까지'}</small>`; $('#cert').innerHTML = `상장 보기<small>별 ${total()}/30</small>`; $('#home').scrollTop = 0; paint();
  }
  function paint() {
    if (G.mode !== 'home') return; const c = $('#sign'), r = c.getBoundingClientRect(); if (!r.width) return; const two = r.height > 140; Art.sign(c, r.width, r.height, two ? ['동네', '가죽 공방'] : ['동네 가죽 공방'], DPR(), two ? 52 : Math.min(44, r.width / 8.4));
    const n = nextJob(), sc = $('#slip canvas'); thumb(sc, n, 'made', 104, 112); document.querySelectorAll('.order').forEach(b => { const j = JOBS[b.dataset.id - 1], cv = b.querySelector('canvas'), q = cv.getBoundingClientRect(); thumb(cv, j, b.disabled ? 'locked' : stars(j.id) ? 'made' : 'open', q.width, q.height); });
  }

  /* ---------- 작업대 ---------- */
  const cv = $('#bench'), g = cv.getContext('2d'), held = new Set();
  const env = { S: 1, W: 0, H: 0, held, rand: Math.random, get touch() { return matchMedia('(pointer: coarse)').matches; }, get calm() { return calmQ.matches; }, pop: (x, y, t, ok) => G.pops.push({ x, y, t, ok, a: 0 }), kick: n => { if (!calmQ.matches) G.kick = n; }, buzz: n => { if (!store.muted && navigator.vibrate) try { navigator.vibrate(n); } catch (e) { /* 진동이 없는 기기 */ } }, label };
  /* 자주 안 바뀌는 가죽 면은 한 번만 그려 두고 다시 쓴다 */
  const layers = {};
  env.layer = (g, name, key, b, paint) => {
    const q = clamp(G.step.maxS * D, 1, 3), L = layers[name] || (layers[name] = { c: document.createElement('canvas') }), k = `${key}|${q}|${b}`;
    if (L.key !== k) { L.key = k; L.c.width = Math.ceil((b[2] - b[0]) * q); L.c.height = Math.ceil((b[3] - b[1]) * q); L.g = L.c.getContext('2d'); L.g.setTransform(q, 0, 0, q, -b[0] * q, -b[1] * q); paint(L.g); }
    g.drawImage(L.c, b[0], b[1], L.c.width / q, L.c.height / q); return L.g;
  };
  let round = 0;
  const G = { mode: 'home', job: null, work: null, step: null, si: 0, res: [], left: 0, wait: 0, run: null, going: false, pops: [], kick: 0, cam: null };
  let W = 0, H = 0, D = 1;
  function size() { if ($('#work').hidden) return; const r = cv.getBoundingClientRect(); D = DPR(); W = env.W = r.width; H = env.H = r.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D); G.cam = null; seam(); }
  function label(g, t, ok) { g.font = '700 15px "Atelier Text",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(t).width + 18; g.fillStyle = ok ? Art.PAPER : '#ffd24a'; g.beginPath(); g.roundRect(-w / 2, -14, w, 28, 8); g.fill(); g.fillStyle = Art.INK; g.fillText(t, 0, 1); }
  function camera(dt) {
    const s = G.step, b = s.box, bw = b[2] - b[0] + (s.kind ? 60 : 0), bh = b[3] - b[1] + (s.kind ? 70 : 0), S = clamp(Math.min(W / bw, H / bh), s.minS, s.maxS), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, f = s.done ? [cx, cy] : s.focus;
    const axis = (c, half, size, p) => size <= half * 2 ? c : clamp(p, c - size / 2 + half, c + size / 2 - half), z = s.done ? Math.min(S, W / bw, H / bh) : S, t = { S: z, x: s.free && !s.done ? f[0] : axis(cx, W / 2 / z, bw, f[0]), y: s.free && !s.done ? f[1] : axis(cy, H / 2 / z, bh, f[1]) };
    if (!G.cam || env.calm && !s.free) G.cam = t; else { const k = Math.min(1, dt * (s.kind === 2 ? 9 : 6)); for (const q in t) G.cam[q] = lerp(G.cam[q], t[q], k); } env.S = G.cam.S;
  }
  function draw(dt) {
    const s = G.step; if (!s) return; camera(dt); const c = G.cam, sh = G.kick * Math.sin(performance.now() / 12); G.kick = Math.max(0, G.kick - dt * 30);
    g.setTransform(D * c.S, 0, 0, D * c.S, D * (W / 2 - c.x * c.S), D * (H / 2 - c.y * c.S + sh)); const x = c.x - W / 2 / c.S, y = c.y - H / 2 / c.S; Art.mat(g, x - 4, y - 8, x + W / c.S + 4, y + H / c.S + 8, 1 / c.S); g.save(); s.draw(g); g.restore();
    g.setTransform(D, 0, 0, D, 0, 0); G.pops = G.pops.filter(p => (p.a += dt) < 1.1).slice(-1); for (const p of G.pops) { const px = clamp((p.x - c.x) * c.S + W / 2, 80, W - 80), py = clamp((p.y - c.y) * c.S + H / 2 + 88 - (env.calm ? 0 : Math.min(1, p.a * 5) * 10), 30, H - 24); g.save(); g.globalAlpha = Math.min(1, (1.1 - p.a) * 4); g.translate(px, py); label(g, p.t, p.ok); g.restore(); }
  }
  /* 진행 띠: 한 공정에 다섯 땀 */
  let seamKey = '';
  function seam() {
    const c = $('#seam'), r = c.getBoundingClientRect(); if (!r.width) return; const part = G.step ? G.step.progress : 0, n = G.si * 5 + Math.floor(clamp(part, 0, 1) * 5 + 0.02), key = n + '/' + r.width; if (key === seamKey) return; seamKey = key; c.width = r.width * D; c.height = r.height * D; const q = c.getContext('2d'); q.scale(D, D); Art.leather(q, () => { q.beginPath(); q.roundRect(0, 1, r.width, r.height - 2, 8); }, '#cb8b4c', [0, 0, r.width, r.height]);
    const st = (r.width - 24) / 20; for (let i = 0; i <= 20; i++) Art.hole(q, 12 + i * st, r.height / 2, 0, 0.7); for (let i = 0; i < Math.min(20, n); i++) Art.stitch(q, [12 + i * st, r.height / 2], [12 + (i + 1) * st, r.height / 2], '#fff', 1, 4.4);
  }
  let hintNow = null, clockNow = null;
  const hint = (t, tip) => { if (t === hintNow) return; const h = $('#hint'); h.setAttribute('aria-live', tip ? 'polite' : 'off'); h.classList.toggle('count', !tip); h.textContent = hintNow = t; };
  function chrome() {
    const s = G.step; if (!s) return; seam(); const c = mmss(G.left); if (c !== clockNow) { $('#clock b').textContent = clockNow = c; const late = G.left <= 15; $('#clock').classList.toggle('late', late); if (late && G.going && G.mode === 'play' && G.left > 0) Sound.late(Math.ceil(G.left)); }
    const a = $('#act'), end = s.kind === 3 && s.canEnd && s.load > 0.3, label = s.done || !s.action ? '' : end ? '마감 끝내기' : s.action; if (a.textContent !== label) { a.textContent = label; a.classList.toggle('big', label === '탁'); } a.hidden = !label; G.mode === 'swap' ? hint(G.hold, 1) : s.hint ? hint(s.hint, 1) : hint(s.count);
  }

  function begin(job) { Sound.start(); Sound.door(); close(); if (!job.endless) G.run = null; G.job = job; round++; G.work = { id: round }; G.res = []; G.si = 0; G.left = job.time; G.going = false; G.pops = []; seamKey = ''; $('#home').hidden = true; $('#work').hidden = false; load(); size(); cv.focus({ preventScroll: true }); }
  function load() { held.clear(); ptr = null; G.step = Craft.make(G.si, G.job, G.work, env); G.mode = 'play'; $('#slipNote').hidden = true; $('#steps').replaceChildren(...STEP.map((t, i) => { const li = document.createElement('li'); li.textContent = t; if (i === G.si) { li.className = 'now'; li.setAttribute('aria-current', 'step'); } return li; })); }
  function stepDone() { const s = G.step; G.res.push({ s: s.score, n: s.note }); held.clear(); ptr = null; Sound.quiet(); Sound.done(s.score); G.mode = 'swap'; G.wait = 1.35; G.hold = G.si < 3 ? `다음은 ${STEP[G.si + 1]}이에요.` : '쇠장식을 달고 있어요.'; $('#slipNote').innerHTML = `<b>${STEP[G.si]} ${s.score}점</b><span>${s.note}</span>`; $('#slipNote').hidden = false; }
  const avg = () => Math.round(G.res.reduce((a, r) => a + r.s, 0) / 4), grade = p => p >= 90 ? 3 : p >= 78 ? 2 : p >= 60 ? 1 : 0;

  /* ---------- 쪽지 ---------- */
  let back = null;
  function sheet(html, wide) { const s = $('#sheet'); if ($('#veil').hidden) back = document.activeElement; s.className = wide ? 'wide' : ''; s.innerHTML = html; $('#veil').hidden = false; $('#veil').scrollTop = 0; $('#home').inert = $('#work').inert = true; const f = s.querySelector('.main') || s; f.focus({ preventScroll: true }); return s; }
  function close() { $('#veil').hidden = true; $('#home').inert = $('#work').inert = false; if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; }
  const act = (id, fn) => { const b = $(id); if (b) b.onclick = () => { Sound.start(); Sound.tap(); fn(); }; };
  function picture(c, j, w, h = 420) { c.width = 720; c.height = h; const q = c.getContext('2d'); Art.mat(q, 0, 0, 720, h); q.save(); Art.fitTo(q, j, 60, 34, 600, h - 74, 1.6); Art.piece(q, j, w, { hw: 1 }); q.restore(); }
  function order(j) { G.mode = 'sheet'; sheet(`<h2 id="sheetTitle">${j.title}</h2><p><b>${j.who}</b></p><p>${j.ask}</p><canvas class="pic" style="margin-top:12px" aria-hidden="true"></canvas><p>${j.n}땀, 제한 시간 ${mmss(j.time)}${store.pts[j.id] ? `, 최고 ${store.pts[j.id]}점` : ''}</p><div class="acts"><button type="button" class="btn main" id="a1">재단 시작</button><button type="button" class="btn" id="a2" style="grid-column:1/-1">목록으로</button></div>`); picture($('#sheet .pic'), j, stars(j.id) ? workOf(j) : Art.sample(j), 380); act('#a1', () => begin(j)); act('#a2', home); }
  function finish() {
    const p = avg(), n = grade(p), j = G.job; G.mode = 'sheet'; if (G.run) return paid(p, n);
    const better = n && p >= (+store.pts[j.id] || 0); if (n) { store.stars[j.id] = Math.max(n, stars(j.id)); if (better) { store.pts[j.id] = p; store.works[j.id] = pack(G.work); } save(); }
    const nx = JOBS[j.id], title = n === 3 ? '흠잡을 데가 없어요' : n === 2 ? '단단하게 잘 나왔어요' : n ? '쓸 만하게 나왔어요' : '손님이 고개를 저었어요';
    sheet(`<canvas class="pic" role="img" aria-label="완성한 ${j.title}"></canvas><div><h2 id="sheetTitle">${title}</h2>${starRow(n, 'stars big')}<p>${n ? j.ok : j.bad} ${n ? '' : '60점부터 납품할 수 있어요.'}</p>${rows(p)}<div class="acts">${n ? nx ? `<button type="button" class="btn main" id="a1">다음 주문<small>${nx.title}</small></button>` : '<button type="button" class="btn main" id="a1">상장 받기</button>' : '<button type="button" class="btn main" id="a1">바로 다시 만들기</button>'}${n ? '<button type="button" class="btn" id="a2">다시 만들기</button>' : ''}<button type="button" class="btn" id="a3"${n ? '' : ' style="grid-column:1/-1"'}>목록으로</button></div></div>`, true);
    picture($('#sheet .pic'), j, G.work, innerWidth >= 720 ? 640 : innerHeight < 720 ? 300 : 420); act('#a1', () => n ? nx ? order(nx) : cert(j) : begin(j)); act('#a2', () => begin(j)); act('#a3', home); cheer(n);
  }
  const rows = p => `<ol class="rows">${G.res.map((r, i) => `<li><b>${STEP[i]}</b><span>${r.n}</span><b>${r.s}</b></li>`).join('')}<li><b>평균</b><span></span><b>${p}</b></li></ol>`;
  function cheer(n) { if (!n) return Sound.fail(); Sound.chime(); for (let i = 0; i < n; i++) setTimeout(() => Sound.star(i), 650 + i * 160); }
  function timeUp() {
    Sound.quiet(); held.clear(); ptr = null; const j = G.job; G.mode = 'sheet'; if (G.run) { G.res = null; return paid(0, 0, true); }
    sheet(`<h2 id="sheetTitle">약속 시간이 지났어요</h2><p>기다리던 손님이 먼저 가셨어요. ${G.si ? STEP[G.si - 1] + '까지 끝냈으니 다음엔 더 빨리 할 수 있어요.' : '이번엔 칼을 조금 더 빨리 밀어 보세요.'}</p><div class="acts"><button type="button" class="btn main" id="a1">바로 다시 만들기</button><button type="button" class="btn" id="a3" style="grid-column:1/-1">목록으로</button></div>`); act('#a1', () => begin(j)); act('#a3', home); Sound.fail();
  }
  function pause() { if (G.mode !== 'play' && G.mode !== 'swap') return; const was = G.mode; if (G.step.up) G.step.up(); held.clear(); ptr = null; G.mode = 'pause'; Sound.quiet(); sheet(`<h2 id="sheetTitle">잠깐 쉬는 중</h2><p>${G.job.title}, ${STEP[G.si]} 하던 중이에요. 시간도 멈췄어요.</p><div class="acts"><button type="button" class="btn main" id="a1">계속하기</button><button type="button" class="btn" id="a2">처음부터 다시</button><button type="button" class="btn" id="a3">목록으로</button></div>`); act('#a1', () => { close(); G.mode = was; cv.focus({ preventScroll: true }); }); act('#a2', () => begin(G.job)); act('#a3', home); }

  /* ---------- 무한 주문 ---------- */
  function deal(n, seed) {
    const r = Art.rng(seed + n * 7919), pick = a => a[r() * a.length | 0]; for (let i = 0; i < 6; i++) r(); const pool = n < 3 ? JOBS.slice(0, 5) : JOBS, base = pick(pool), dye = pick(Object.keys(DYES)), w = pick(WALK), d = Math.min(1, n / 12);
    return ready({ id: 100 + n, endless: true, shape: base.shape, dye, title: base.title, who: w[0], ask: w[1], ok: '', bad: '', pitch: base.pitch, bw: lerp(0.17, 0.1, d), beat: lerp(0.5, 0.38, d), jit: lerp(9, 17, d), hard: lerp(1, 1.8, d), rush: Math.max(0.62, 1.05 - n * 0.03) });
  }
  function endless() { Sound.start(); if (!(store.run.n > 0)) { store.run = { n: 1, cash: 0, miss: 0, seed: Math.random() * 1e6 | 0 }; save(); } nextWalk(); }
  function nextWalk() { const r = G.run = store.run, j = deal(r.n, r.seed); G.mode = 'sheet'; sheet(`<h2 id="sheetTitle">${r.n}번째 주문</h2><p><b>${j.who}</b></p><p>${j.ask}</p><canvas class="pic" style="margin-top:12px" aria-hidden="true"></canvas><p>${j.title}, ${j.n}땀, 제한 시간 ${mmss(j.time)}</p><p>번 돈 ${won(r.cash)}, 남은 실수 ${3 - r.miss}번</p><div class="acts"><button type="button" class="btn main" id="a1">재단 시작</button><button type="button" class="btn" id="a2">그만 받기</button><button type="button" class="btn" id="a3">목록으로</button></div>`); picture($('#sheet .pic'), j, Art.sample(j), 340); act('#a1', () => begin(j)); act('#a2', shut); act('#a3', home); }
  function paid(p, n, late) {
    const r = G.run, j = G.job, pay = n ? Math.round((8000 + j.n * 420 + j.o.L * 7) * Math.pow(p / 100, 1.4) * (n === 3 ? 1.3 : 1) / 100) * 100 : 0; r.cash += pay; r.n++; if (!n) r.miss++; const over = r.miss >= 3; store.run = r; best(r); save(); if (over) return shut(late);
    sheet(`${late ? '' : '<canvas class="pic" aria-hidden="true"></canvas>'}<div><h2 id="sheetTitle">${n ? '납품했어요' : late ? '약속 시간이 지났어요' : '받지 않고 가셨어요'}</h2>${late ? '' : starRow(n, 'stars big')}<p class="cash">${n ? '+' + won(pay) : '0원'}</p><p>모은 돈 ${won(r.cash)}, 남은 실수 ${3 - r.miss}번</p>${late ? '' : rows(p)}<div class="acts"><button type="button" class="btn main" id="a1">다음 주문</button><button type="button" class="btn" id="a2">그만 받기</button><button type="button" class="btn" id="a3">목록으로</button></div></div>`, !late); if (!late) picture($('#sheet .pic'), j, G.work, innerWidth >= 720 ? 640 : innerHeight < 720 ? 300 : 420); act('#a1', nextWalk); act('#a2', shut); act('#a3', home); if (n) Sound.coin(); cheer(n);
  }
  function best(r) { if (r.cash > store.best) { store.best = r.cash; store.bestN = r.n - 1; } }
  function shut() { const r = G.run || store.run; best(r); store.run = {}; G.run = null; save(); G.mode = 'sheet'; sheet(`<h2 id="sheetTitle">오늘 영업 끝</h2><p>주문 ${Math.max(0, (r.n || 1) - 1)}건을 받았어요.</p><p class="cash">${won(r.cash || 0)}</p><p>최고 기록 ${won(store.best)}</p><div class="acts"><button type="button" class="btn main" id="a1">다시 문 열기</button><button type="button" class="btn" id="a2">상장 보기</button><button type="button" class="btn" id="a3">목록으로</button></div>`); act('#a1', endless); act('#a2', () => cert()); act('#a3', home); }

  /* ---------- 상장 ---------- */
  const rank = n => n >= 28 ? '동네 명장' : n >= 20 ? '가죽 장인' : n >= 10 ? '공방 식구' : '견습생';
  function cert(j) {
    G.mode = 'sheet'; const made = JOBS.filter(x => stars(x.id));
    if (!made.length) { sheet('<h2 id="sheetTitle">아직 납품한 작품이 없어요</h2><p>주문을 한 건 끝내면, 직접 만든 작품이 그려진 상장을 이미지로 받을 수 있어요.</p><div class="acts"><button type="button" class="btn main" id="a1">첫 주문 받기</button><button type="button" class="btn" id="a3" style="grid-column:1/-1">목록으로</button></div>'); act('#a1', () => begin(JOBS[0])); act('#a3', home); return; }
    j = j && !j.endless ? j : made.reduce((a, b) => (store.pts[b.id] || 0) >= (store.pts[a.id] || 0) ? b : a);
    sheet(`<canvas id="certPic" role="img" aria-label="상장 미리보기"></canvas><div><h2 id="sheetTitle">상장이 나왔어요</h2><p>직접 자르고 꿰맨 모양 그대로 들어가요.</p><label for="nm">받는 사람</label><input id="nm" maxlength="12" autocomplete="off" placeholder="이름 없는 장인"><div class="acts"><button type="button" class="btn main" id="a1">PNG로 저장</button>${made.length > 1 ? '<button type="button" class="btn" id="a2">다른 작품 넣기</button>' : ''}<button type="button" class="btn" id="a3"${made.length > 1 ? '' : ' style="grid-column:1/-1"'}>목록으로</button></div></div>`, true);
    const c = $('#certPic'), nm = $('#nm'); nm.value = store.name; const go = () => Cert.draw(c, { job: j, work: workOf(j), name: nm.value, rank: rank(total()), done: done(), stars: total(), best: store.best }); go(); nm.oninput = () => { store.name = nm.value; save(); go(); };
    act('#a1', async () => { G.lastPng = await Cert.save(c); $('#a1').textContent = '저장했어요'; setTimeout(() => { const b = $('#a1'); if (b && b.textContent === '저장했어요') b.textContent = 'PNG로 저장'; }, 1800); }); act('#a2', () => { j = made[(made.indexOf(j) + 1) % made.length]; go(); }); act('#a3', home);
  }

  /* ---------- 입력 ---------- */
  let ptr = null; const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, wake = () => { Sound.start(); G.going = true; };
  cv.addEventListener('pointerdown', e => { if (G.mode !== 'play' || ptr || e.button) return; wake(); const [x, y] = at(e); ptr = { id: e.pointerId, x, y }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 캡처가 안 되는 입력 */ } G.step.down(x, y); e.preventDefault(); cv.focus({ preventScroll: true }); });
  cv.addEventListener('pointermove', e => { if (!ptr || e.pointerId !== ptr.id || G.mode !== 'play') return; const [x, y] = at(e); G.step.move(x - ptr.x, y - ptr.y, x, y); ptr.x = x; ptr.y = y; });
  const lift = e => { if (!ptr || e.pointerId !== ptr.id) return; ptr = null; if (G.mode === 'play') G.step.up(); }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
  const press = () => { if (G.mode !== 'play') return; wake(); if (G.step.kind === 3 && $('#act').textContent === '마감 끝내기') G.step.end(); else G.step.press(); };
  $('#act').addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); press(); }); $('#act').addEventListener('click', e => { if (!e.detail) press(); });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input')) return; const k = e.key;
    if (k === 'm' || k === 'M' || k === 'ㅡ') return mute();
    if (k === 'Escape') { if (G.mode === 'pause') $('#a1').click(); else if (G.mode === 'sheet') $('#a3')?.click(); else pause(); return; }
    if (k === 'Tab' && !$('#veil').hidden) { const f = [...$('#sheet').querySelectorAll('button,input')], i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
    if (G.mode !== 'play' || e.target.closest?.('.bar') || !(k === ' ' || k === 'Enter' || k.startsWith('Arrow'))) return;
    e.preventDefault(); wake(); if ((k === ' ' || k === 'Enter') && !e.repeat && G.step.action) return press(); held.add(k === 'Enter' ? ' ' : k);
  });
  addEventListener('keyup', e => held.delete(e.key === 'Enter' ? ' ' : e.key)); addEventListener('blur', () => held.clear());
  function mute(v = !store.muted) { store.muted = v; Sound.setMuted(v); save(); document.querySelectorAll('[data-mute]').forEach(b => { b.innerHTML = `<svg><use href="#i-${v ? 'off' : 'on'}"/></svg>`; b.setAttribute('aria-label', v ? '소리 켜기' : '소리 끄기'); b.setAttribute('aria-pressed', v); }); }
  document.querySelectorAll('[data-mute]').forEach(b => b.onclick = () => { mute(); Sound.start(); Sound.tap(); }); $('#pause').onclick = pause; $('#endless').onclick = endless; $('#cert').onclick = () => { Sound.start(); cert(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); Sound.hidden(document.hidden); });
  let rz = 0; new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (r.width && (Math.abs(r.width - W) > 0.5 || Math.abs(r.height - H) > 0.5)) size(); }).observe(cv);
  addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { size(); paint(); }); });

  /* ---------- 시간 ---------- */
  let prev = 0;
  function tick(now) {
    const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now; requestAnimationFrame(tick);
    if (G.mode === 'play') { if (G.going) { G.left -= dt; if (G.left <= 0) { G.left = 0; chrome(); return timeUp(); } } G.step.update(dt); if (G.step.done) stepDone(); }
    else if (G.mode === 'swap') { G.step.update(dt); G.wait -= dt; if (G.wait <= 0) { if (G.si < 3) { G.si++; load(); } else { finish(); return; } } }
    else return; draw(dt); chrome();
  }
  mute(store.muted); home(); requestAnimationFrame(tick); if (document.fonts) document.fonts.ready.then(paint);
  return { G, env, store, home, begin, deal, cert, size, tick };
})();
