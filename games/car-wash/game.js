'use strict';
const Game = (() => {
  const $ = s => document.querySelector(s), KEY = 'car-wash-v1', { clamp } = Wash;
  const store = { stars: {}, quality: {}, best: 0, washed: 0, coins: 0, gear: {}, muted: false, name: '' };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') for (const k in store) if (typeof s[k] === typeof store[k] && s[k] !== null) store[k] = s[k]; } catch (e) { /* 저장 불가 환경에서는 이번 판만 기억 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* 위와 같음 */ } };
  const calmQ = matchMedia('(prefers-reduced-motion: reduce)');
  const stars = n => clamp(+store.stars[n] || 0, 0, 3) | 0, total = () => JOBS.reduce((s, j) => s + stars(j.id), 0), done = () => JOBS.filter(j => stars(j.id)).length, open = id => id === 1 || stars(id - 1) > 0, gearLv = GEAR.map(() => 0);
  const readGear = () => GEAR.forEach((x, i) => { gearLv[i] = clamp(+store.gear[x.id] || 0, 0, 3) | 0; });
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원', mmss = s => { s = Math.max(0, Math.ceil(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); }, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const starRow = (n, cls) => `<span class="${cls}" role="img" aria-label="별 ${n}개">` + [0, 1, 2].map(i => `<svg class="${i < n ? 'on' : ''}" style="animation-delay:${.15 + i * .2}s"><use href="#i-star"/></svg>`).join('') + '</span>';
  const dark = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 < 140; };
  const face = (cv, n, m) => { const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); Scene.face(g, n, m, cv.width); };
  const G = { mode: 'home', job: null, w: null, left: 0, run: null, pick: null, wait: true, inp: { x: 380, y: 200, down: false, raw: null }, keys: new Set() };
  const cv = $('#stage'), g = cv.getContext('2d'), touchQ = matchMedia('(pointer: coarse)'); let W = 0, H = 0, D = 1, T = { s: 1, x: 0, y: 0 }, bg = null, offset = 0, mood = '', moodT = 0;
  const env = { k: 1, fast: 1600, gear: gearLv, calm: calmQ.matches, hit: k => Sound.hit(k), mood: m => { moodT = 1.6; setMood(m); }, stage: i => stageUI(i) };
  calmQ.addEventListener('change', e => { env.calm = e.matches; });

  /* ---------- 가게 앞 ---------- */
  function home() {
    G.mode = 'home'; G.w = null; G.run = null; Sound.quiet(); closeSheet(); $('#work').hidden = true; $('#home').hidden = false; readGear();
    G.pick = JOBS.find(j => open(j.id) && !stars(j.id)) || JOBS.find(j => stars(j.id) < 3) || JOBS[9]; keys(); show();
    $('#endBest').textContent = store.best ? '최고 ' + won(store.best) : '끝없이 와요'; $('#coins').textContent = won(store.coins); $('#starSum').textContent = `별 ${total()}/30`;
  }
  function keys() {
    $('#keys').replaceChildren(...JOBS.map(j => { const li = document.createElement('li'), b = document.createElement('button'), n = stars(j.id), ok = open(j.id); b.type = 'button'; b.className = 'key'; b.disabled = !ok; b.dataset.id = j.id; b.style.setProperty('--c', j.color); b.style.setProperty('--t', dark(j.color) ? '#fff' : '#0f2a38'); b.setAttribute('aria-label', `${j.id}단계 ${j.title}${ok ? n ? `, 별 ${n}개` : ', 새 손님' : ', 잠김'}`);
      b.innerHTML = `<span class="tag">${ok ? `<b>${j.id}</b>${starRow(n, 'stars')}` : '<svg><use href="#i-lock"/></svg>'}</span>`; b.onclick = () => { Sound.boot(); Sound.hit('tap'); G.pick = j; show(); }; li.append(b); return li; }));
  }
  const DIRT = { sap: '송진', bird: '새똥', bug: '벌레 자국', spot: '물때' };
  function show() {
    const j = G.pick; document.querySelectorAll('.key').forEach(b => b.setAttribute('aria-pressed', b.dataset.id == j.id)); $('#orderWho').textContent = j.who; $('#orderSay').textContent = j.say; face($('#orderFace'), j.face, stars(j.id) ? 'happy' : 'ok');
    $('#orderInfo').textContent = ['제한 ' + mmss(j.limit), j.pollen ? '송홧가루' : '진흙', ...Object.keys(j.dirt).map(k => DIRT[k]), j.hot ? '뙤약볕' : ''].filter(Boolean).join(' · '); $('#go').innerHTML = `${stars(j.id) ? '다시 세차하기' : '세차 시작'}<small>${j.id}단계 ${esc(j.title)}</small>`; bay();
  }
  const shots = new Map();
  function carPic(j, clean) { const k = j.id + (clean ? 'c' : 'd'); if (!shots.has(k)) { const c = document.createElement('canvas'); c.width = Cars.W * 1.6; c.height = Cars.H * 1.6; const q = c.getContext('2d'); q.scale(1.6, 1.6); if (clean) Cars.draw(q, j.car, j.color, true); else new Wash(j, env).drawCar(q); if (shots.size > 6) shots.delete(shots.keys().next().value); shots.set(k, c); } return shots.get(k); }
  function bay() {
    const c = $('#bay'), r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width || G.mode !== 'home') return; c.width = r.width * d; c.height = r.height * d; const q = c.getContext('2d'); q.scale(d, d); const j = G.pick, top = $('.sign').offsetHeight, s = Math.min(r.width / 800, (r.height - top - 10) / (446 - Cars.S[j.car].top + 26)), V = { s, x: r.width / 2 - 380 * s, y: 0 }, room = r.height - top - (446 - Cars.S[j.car].top) * s; V.y = top + room * (room > 90 ? .62 : .5) - Cars.S[j.car].top * s;
    Scene.back(q, r.width, r.height, V, { sign: false, hot: j.hot }); const wide = V.x > 150 && r.height > 520; if (wide) Scene.reel(q, 90, V.y + 60 * s, .9 * Math.min(1.2, s)); q.save(); q.translate(V.x, V.y); q.scale(s, s); q.imageSmoothingQuality = 'high'; q.drawImage(carPic(j, stars(j.id) > 0), 0, 0, Cars.W, Cars.H); if (stars(j.id)) { const t = Cars.S[j.car].top; Scene.spark(q, 640, t + 90, 30); Scene.spark(q, 120, t + 40, 22); } q.restore();
  }

  /* ---------- 작업 화면 ---------- */
  function size() {
    if (G.mode === 'home') { bay(); return; } const r = cv.getBoundingClientRect(); D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; if (!W || !G.w) return; cv.width = Math.round(W * D); cv.height = Math.round(H * D); const t = G.w.s.top, y0 = t - 34, y1 = 502, s = Math.min(W / 790, H / (y1 - y0)), free = H - (y1 - y0) * s; T = { s, x: W / 2 - 380 * s, y: free * .62 - y0 * s }; offset = 36; reach();
    bg = $('#floor'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.scale(D, D); Scene.back(b, W, H, T, { top: t, awning: free > 90, hot: G.job.hot }); if (W > 760 * s + 330) Scene.reel(b, T.x / 2 - 8, T.y + 110 * s, Math.min(1.1, s)); draw();
  }
  /* 손가락이면 도구를 키우고 속도 판정을 넉넉하게 */
  let touch = touchQ.matches; function reach() { env.k = touch ? clamp(.7 / T.s, 1, 1.38) : 1; env.fast = touch ? 1900 : 1700; }
  function draw() { const w = G.w; if (!w || !bg) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(D * T.s, 0, 0, D * T.s, D * T.x, D * T.y); w.draw(g); g.setTransform(D, 0, 0, D, 0, 0);
    let y = 34; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 16px "Wash Text","Noto Sans KR",sans-serif'; for (const t of w.toasts) { const q = g.measureText(t.text).width + 28, a = Math.min(1, (1.5 - t.t) * 5), x = W / 2, up = Math.min(1, t.t * 9); g.globalAlpha = a * up; g.fillStyle = t.bad ? '#b3240f' : '#0f2a38'; g.beginPath(); g.roundRect(x - q / 2, y - 18, q, 36, 9); g.fill(); g.fillStyle = '#fff'; g.fillText(t.text, x, y + 1); g.globalAlpha = 1; y += 42; } }
  function setMood(m) { if (m === mood || !G.job) return; mood = m; face($('#face'), G.job.face, m); }
  const LINES = { bad: ['앗, 방금 그거 흠집 아니죠?', '살살요, 살살!', '도장면이 울고 있어요…'], happy: ['오, 벌써 달라 보여요!', '우와, 때 빠지는 것 좀 봐요.', '이 맛에 손세차 맡기죠.'] };
  function start(job) {
    closeSheet(); G.mode = 'work'; G.job = job; G.left = job.limit; G.wait = true; G.over = false; G.lastBeep = 0; $('#home').hidden = true; $('#work').hidden = false; readGear(); G.w = new Wash(job, env); G.inp = { x: 380, y: G.w.s.top + 60, down: false }; G.keys.clear(); mood = ''; setMood('ok'); $('#who').textContent = job.who; $('#say').textContent = job.say; $('#till').hidden = !G.run;
    if (G.run) { $('#cash').textContent = won(G.run.cash); $('#lives').innerHTML = [0, 1, 2].map(i => `<i class="${i < G.run.lives ? '' : 'off'}"></i>`).join(''); $('#lives').setAttribute('aria-label', `남은 기회 ${G.run.lives}번`); }
    $('#chips').innerHTML = STEPS.map((s, i) => `<li><i></i><svg hidden><use href="#i-check"/></svg><span>${s.name}</span></li>`).join(''); stageUI(0); size(); hud(); cv.focus({ preventScroll: true });
  }
  function stageUI(i) { const s = STEPS[i]; document.querySelectorAll('#chips li').forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'now' : ''; li.querySelector('svg').toggleAttribute('hidden', k >= i); if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); }); let tip = s.tip; if (i === 1 && G.job.dip) tip += ' 미트는 양동이에 헹구세요.'; if (i === 3 && G.job.hot) tip = '볕이 뜨거워 왁스가 빨리 굳어요. 반씩 나눠 바르고 닦으세요.'; if (!touch && i === 0) tip += ' (누른 채 움직이기, 키보드는 방향키와 스페이스)'; $('#hint').textContent = tip; const b = $('#banner'); b.textContent = `${i + 1}. ${s.name}`; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); $('#next').textContent = i === 3 ? '손님께 넘기기' : '다음 공정'; }
  function hud() { const w = G.w, k = clamp(G.left / G.job.limit); $('#clock').textContent = mmss(G.left); $('#fill').style.transform = `scaleX(${k})`; $('.clock').classList.toggle('low', G.left < 20); $('#harm').style.transform = `scaleX(${w.scratch / 100})`; const c = $('#chips').children[w.step]; if (c) c.querySelector('i').style.transform = `scaleX(${w.phase === 'play' ? w.progress : 1})`; $('#next').disabled = !w.canNext; }
  const PAID = q => q / 100;
  function grade(w) { const q = w.quality(), r = G.left / G.job.limit; return { q, n: q >= 92 && r >= .15 ? 3 : q >= 80 ? 2 : 1 }; }
  function finish() {
    if (G.over) return; G.over = true; Sound.quiet(); const w = G.w, j = G.job, { q, n } = grade(w), pay = Math.round(j.pay * PAID(q) * (.7 + n * .1) / 100) * 100; store.coins += pay; store.washed++;
    if (G.run) { G.run.cash += pay; G.run.n++; if (G.run.cash > store.best) store.best = G.run.cash; } else { store.stars[j.id] = Math.max(stars(j.id), n); store.quality[j.id] = Math.max(store.quality[j.id] || 0, q); } save(); G.mode = 'result'; Sound.hit('win'); for (let i = 0; i < n; i++) setTimeout(() => Sound.hit('star'), 650 + i * 200);
    const tip = n === 3 ? '' : q < 92 ? w.scratch > 15 ? '흠집을 줄이면 별이 늘어요.' : w.smears > 2 ? '스퀴지를 되돌리지 않으면 별이 늘어요.' : '구석까지 닦으면 별이 늘어요.' : '시간을 조금만 더 남기면 별 3개예요.', nx = !G.run && JOBS[j.id];
    sheet(`<h2 id="sheetTitle">${G.run ? `${G.run.n}번째 차 완료` : '세차 완료'}</h2><p>${esc(j.who)}: ${esc(j.ok)}</p>${starRow(n, 'stars big')}<canvas class="pic"></canvas><dl><div><dt>완성도</dt><dd>${q}</dd></div><div><dt>흠집</dt><dd>${Math.round(w.scratch)}</dd></div><div><dt>남은 시간</dt><dd>${mmss(G.left)}</dd></div><div><dt>세차비(원)</dt><dd>${pay.toLocaleString('ko-KR')}</dd></div></dl>${tip ? `<p>${tip}</p>` : ''}<div class="row two">${G.run ? '<button class="btn main" data-do="more">다음 차 받기</button><button class="btn" data-do="close">영업 마치기</button><button class="btn" data-do="gear">장비 바꾸기</button>' : `<button class="btn main" data-do="${nx ? 'next' : 'cert'}">${nx ? '다음 손님 받기' : '상장 받기'}</button><button class="btn" data-do="retry">다시 세차</button><button class="btn" data-do="home">열쇠 보관판</button>`}</div>`);
    pic($('#sheet .pic'), w);
  }
  function pic(c, w) { const t = w.s.top - 24; c.width = 780; c.height = Math.round((430 - t) * 1); const q = c.getContext('2d'); Scene.back(q, 780, c.height, { s: 1, x: 10, y: -t }, { sign: false }); q.translate(10, -t); w.drawCar(q); if (w.phase === 'done') { Scene.spark(q, 640, w.s.top + 70, 28); Scene.spark(q, 130, w.s.top + 30, 20); } }
  function lose(why) {
    if (G.over) return; G.over = true; Sound.quiet(); Sound.hit('fail'); G.mode = 'result'; setMood('bad'); const w = G.w, t = why === 'time', msg = t ? `${STEPS[w.step].name} 공정까지 했어요. 약속 시간이 지나 손님이 떠났어요.` : '흠집이 한도를 넘었어요. 손님이 말없이 열쇠를 가져갔어요.';
    if (G.run) { G.run.lives--; G.run.n++; save(); } const end = G.run && G.run.lives <= 0; if (end) return closeRun(msg);
    sheet(`<h2 id="sheetTitle">${t ? '시간이 다 됐어요' : '흠집이 너무 많아요'}</h2><p>${msg}</p><canvas class="pic"></canvas><div class="row two">${G.run ? `<button class="btn main" data-do="more">다음 차 받기<small>남은 기회 ${G.run.lives}번</small></button><button class="btn" data-do="close">영업 마치기</button><button class="btn" data-do="gear">장비 바꾸기</button>` : '<button class="btn main" data-do="retry">바로 다시 하기</button><button class="btn" data-do="gear">장비 바꾸기</button><button class="btn" data-do="home">열쇠 보관판</button>'}</div>`); failPic(w);
  }
  function failPic(w) { const c = $('#sheet .pic'), st = w.step, t = w.s.top - 24; c.width = 780; c.height = 430 - t; const q = c.getContext('2d'); Scene.back(q, 780, c.height, { s: 1, x: 10, y: -t }, { sign: false }); q.translate(10, -t); w.step = st; w.drawCar(q); }
  function closeRun(msg = '') { const r = G.run, nb = r.cash > 0 && r.cash >= store.best; if (nb) store.best = r.cash; save(); G.mode = 'result'; Sound.hit('cash'); sheet(`<h2 id="sheetTitle">오늘 영업 끝</h2><p>${msg}</p><dl style="grid-template-columns:repeat(3,1fr)"><div><dt>맡은 차</dt><dd>${r.n}대</dd></div><div><dt>오늘 매출</dt><dd>${won(r.cash)}</dd></div><div><dt>최고 매출</dt><dd>${won(store.best)}</dd></div></dl>${nb ? '<p><b>최고 매출을 새로 썼어요!</b></p>' : ''}<div class="row two"><button class="btn main" data-do="run">바로 다시 영업</button><button class="btn" data-do="gear">장비 바꾸기</button><button class="btn" data-do="home">열쇠 보관판</button></div>`); }
  const newRun = () => { G.run = { n: 0, lives: 3, cash: 0, rnd: Wash.rng(Date.now() & 0xffffff) }; more(); }, more = () => start(dropIn(G.run.n, G.run.rnd));

  /* ---------- 안내장 ---------- */
  let back = null;
  function sheet(html) { $('#sheet').innerHTML = html; $('#veil').hidden = false; $('#veil').scrollTop = 0; $('#home').inert = $('#work').inert = true; $('#sheet').style.animation = 'none'; void $('#sheet').offsetWidth; $('#sheet').style.animation = ''; ($('#sheet .main') || $('#sheet')).focus({ preventScroll: true }); }
  function closeSheet() { $('#veil').hidden = true; $('#home').inert = $('#work').inert = false; }
  function pause() { if (G.mode !== 'work' || G.w.phase === 'done') return; G.mode = 'pause'; G.inp.down = false; G.keys.clear(); Sound.quiet(); sheet(`<h2 id="sheetTitle">잠시 멈춤</h2><p>${esc(STEPS[G.w.step].tip)}</p><div class="row two"><button class="btn main" data-do="resume">이어서 하기</button>${G.run ? '<button class="btn" data-do="close">영업 마치기</button>' : '<button class="btn" data-do="retry">처음부터</button>'}<button class="btn" data-do="home">열쇠 보관판</button></div>`); }
  function resume() { closeSheet(); G.mode = 'work'; cv.focus({ preventScroll: true }); }
  function gearSheet(ret) {
    back = ret; readGear(); sheet(`<h2 id="sheetTitle">장비 바꾸기</h2><p>가진 돈 <b>${won(store.coins)}</b></p><ul class="kit">${GEAR.map((x, i) => { const l = gearLv[i], c = GEAR_COST[l]; return `<li><b>${x.name}<span class="dots" role="img" aria-label="${l}단계">${[0, 1, 2].map(k => `<i class="${k < l ? 'on' : ''}"></i>`).join('')}</span></b><p>${x.desc}</p><button class="btn" data-buy="${i}" ${l > 2 || store.coins < c ? 'disabled' : ''}>${l > 2 ? '최고 장비' : won(c)}</button></li>`; }).join('')}</ul><div class="row"><button class="btn main" data-do="gearback">${ret ? '다음 차 받기' : '닫기'}</button></div>`);
  }
  function buy(i) { const l = gearLv[i], c = GEAR_COST[l]; if (l > 2 || store.coins < c) return; store.coins -= c; store.gear[GEAR[i].id] = l + 1; save(); Sound.hit('cash'); gearSheet(back); const b = $(`[data-buy="${i}"]`); if (b && !b.disabled) b.focus(); }
  function certSheet() {
    if (G.mode !== 'home') home(); const best = [...JOBS].reverse().find(j => stars(j.id)) || JOBS[0], n = total(); sheet(`<h2 id="sheetTitle">세차 상장</h2><label>상장에 넣을 이름<input id="nm" maxlength="14" autocomplete="off" placeholder="비워도 괜찮아요"></label><canvas id="certPic" role="img" aria-label="상장 미리보기"></canvas><div class="row two"><button class="btn main" data-do="png">PNG로 저장</button><button class="btn" data-do="shut" style="grid-column:1/-1">닫기</button></div>`);
    const paint = () => Cert.draw($('#certPic'), { name: store.name, rank: RANKS.find(r => n >= r[0])[1], job: best, done: done(), stars: n, best: store.best }); $('#nm').value = store.name; $('#nm').oninput = e => { store.name = e.target.value; save(); paint(); }; paint(); if (document.fonts) document.fonts.ready.then(() => $('#certPic') && paint());
  }
  const DO = { next: () => start(JOBS[G.job.id]), retry: () => start(G.job), home, more, run: newRun, close: () => closeRun(), resume, cert: certSheet, shut: closeSheet, gear: () => gearSheet(G.run && G.run.lives > 0 ? 1 : 0), gearback: () => back ? more() : G.mode === 'home' ? closeSheet() : home(), png: async () => { const b = await Cert.save($('#certPic')); Game.lastPng = { size: b.size, type: b.type, w: $('#certPic').width, h: $('#certPic').height }; Sound.hit('gleam'); const m = $('#sheet .main'); if (m) m.textContent = '저장했어요'; } };
  $('#sheet').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Sound.boot(); if (b.dataset.buy) return buy(+b.dataset.buy); Sound.hit('tap'); DO[b.dataset.do](); });

  /* ---------- 입력 ---------- */
  const at = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, w = (a, b) => [(a - T.x) / T.s, (b - T.y) / T.s], raw = w(x, y), B = Wash.BUCKET, dip = G.w && G.w.step === 1 && G.job.dip && Math.hypot(raw[0] - B.x, raw[1] - B.y) < B.r + 10; const p = e.pointerType === 'touch' && !dip ? w(x, y - offset) : raw; G.inp.x = clamp(p[0], -20, 780); G.inp.y = clamp(p[1], 0, 510); };
  let pid = null; const go = () => { if (G.wait) G.wait = false; };
  cv.addEventListener('pointerdown', e => { if (G.mode !== 'work' || pid !== null || e.button > 0) return; e.preventDefault(); Sound.boot(); cv.focus({ preventScroll: true }); pid = e.pointerId; if (touch !== (e.pointerType === 'touch')) { touch = !touch; reach(); } try { cv.setPointerCapture(pid); } catch (x) { /* 합성 이벤트 */ } at(e); G.w.last = null; G.inp.down = true; go(); });
  cv.addEventListener('pointermove', e => { if (G.mode === 'work' && (pid === null || e.pointerId === pid)) at(e); });
  const up = e => { if (e.pointerId !== pid) return; pid = null; G.inp.down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up); cv.addEventListener('contextmenu', e => e.preventDefault());
  const MOVE = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return; if (e.code === 'KeyM' && !e.repeat) return toggleMute(); if (e.code === 'Escape' || e.code === 'KeyP') { if (G.mode === 'work') pause(); else if (G.mode === 'pause') resume(); else if (G.mode === 'home') closeSheet(); return; }
    if (G.mode !== 'work') return; if (MOVE[e.code]) { e.preventDefault(); G.keys.add(e.code); Sound.boot(); } if (e.target !== cv && e.target !== document.body) return; if (e.code === 'Space') { e.preventDefault(); Sound.boot(); if (!e.repeat) { G.inp.down = true; G.kd = true; go(); } } if (e.code === 'Enter' && !e.repeat) { e.preventDefault(); G.w.next(); } if (e.code === 'KeyR' && G.w.step === 1 && G.job.dip && G.w.phase === 'play' && G.w.mitt > .02) G.w.dip();
  });
  addEventListener('keyup', e => { G.keys.delete(e.code); if (e.code === 'Space' && G.kd) { G.kd = false; G.inp.down = false; } });
  addEventListener('blur', () => { G.keys.clear(); if (G.mode === 'work') pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.suspend(); } else Sound.resume(); });
  function muteUI() { document.querySelectorAll('.sound').forEach(b => { b.querySelector('use').setAttribute('href', store.muted ? '#i-off' : '#i-on'); b.setAttribute('aria-label', store.muted ? '소리 켜기' : '소리 끄기'); }); Sound.mute(store.muted); }
  function toggleMute() { store.muted = !store.muted; save(); Sound.boot(); muteUI(); if (!store.muted) Sound.hit('tap'); }
  document.querySelectorAll('.sound').forEach(b => { b.onclick = toggleMute; }); $('#pause').onclick = pause; $('#next').onclick = () => { Sound.boot(); if (G.w && G.mode === 'work') G.w.next(); cv.focus({ preventScroll: true }); };
  const tap = f => () => { Sound.boot(); Sound.hit('tap'); f(); }; $('#go').onclick = tap(() => start(G.pick)); $('#endless').onclick = tap(newRun); $('#gear').onclick = tap(() => gearSheet(0)); $('#cert').onclick = tap(certSheet);

  /* ---------- 진행 ---------- */
  function step(dt) {
    const w = G.w; if (G.keys.size) { let x = 0, y = 0; for (const k of G.keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1]; } const h = Math.hypot(x, y) || 1, v = 620 * dt; G.inp.x = clamp(G.inp.x + x / h * v, 0, 760); G.inp.y = clamp(G.inp.y + y / h * v, 20, 480); }
    w.tick(dt, G.inp); Sound.levels(w.lev); if (w.phase === 'play' && !G.wait) { G.left -= dt; const c = Math.ceil(G.left); if (c <= 10 && c > 0 && c !== G.lastBeep) { G.lastBeep = c; Sound.hit('beep'); } } if (moodT > 0) { moodT -= dt; if (moodT <= 0) setMood('ok'); }
    if (mood !== G.lastMood) { if (LINES[mood]) $('#say').textContent = LINES[mood][Math.random() * 3 | 0]; G.lastMood = mood; } hud(); if (w.over === 'done') finish(); else if (w.over === 'scratch') lose('scratch'); else if (G.left <= 0 && w.phase === 'play') { if (w.step === 3 && w.canNext) w.next(); else lose('time'); }
  }
  let prev = 0; function frame(t) { const dt = Math.min(.05, (t - prev) / 1000 || 0); prev = t; if (G.mode === 'work') { step(dt); draw(); } requestAnimationFrame(frame); }
  addEventListener('resize', size); new ResizeObserver(size).observe($('.stage')); muteUI(); home(); requestAnimationFrame(frame); if (document.fonts) document.fonts.ready.then(() => { shots.clear(); size(); });
  return { G, store, start, home, step, draw, env };
})();
