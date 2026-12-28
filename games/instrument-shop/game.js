'use strict';
(() => {
  const $ = s => document.querySelector(s), KEY = 'instrument-shop-v1', { clamp } = Steps;
  const store = { stars: {}, pts: {}, best: 0, served: 0, visits: {}, muted: false, name: '' };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') for (const k in store) if (typeof s[k] === typeof store[k] && s[k] !== null) store[k] = s[k]; } catch (e) { /* 저장이 막힌 곳에서는 이번 판만 기억 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* 위와 같음 */ } };
  const calmQ = matchMedia('(prefers-reduced-motion: reduce)');
  const stars = n => clamp(+store.stars[n] || 0, 0, 3), total = () => JOBS.reduce((s, j) => s + stars(j.id), 0), done = () => JOBS.filter(j => stars(j.id)).length, open = id => id === 1 || stars(id - 1) > 0;
  const starRow = (n, cls) => `<span class="${cls}" role="img" aria-label="별 ${n}개">` + [0, 1, 2].map(i => `<svg class="${i < n ? 'on' : ''}" style="animation-delay:${i * 0.16}s"><use href="#i-star"/></svg>`).join('') + '</span>';
  const won = n => n.toLocaleString('ko-KR') + '원', mmss = s => { s = Math.max(0, Math.ceil(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- 가게 벽 ---------- */
  function hang(j, fixed) { const c = document.createElement('canvas'); c.width = 234; c.height = 588; const g = c.getContext('2d'), s = 548 / 1235; g.fillStyle = '#101a3c'; g.beginPath(); g.roundRect(92, 4, 50, 15, 7); g.fill(); g.translate(117, 24); g.scale(s, s); Art.whole(g, j, fixed ? {} : before(j)); return c; }
  const before = j => ({ broke: j.broke, off: j.off, dirt: j.steps.includes('clean') });
  function home() {
    G.mode = 'home'; G.step = null; Sound.quiet(); closeSheet(); $('#work').hidden = true; $('#home').hidden = false;
    const next = JOBS.find(j => open(j.id) && !stars(j.id)) || JOBS.find(j => stars(j.id) < 3) || JOBS[9];
    $('#rack').replaceChildren(...JOBS.map(j => { const li = document.createElement('li'), b = document.createElement('button'), n = stars(j.id), ok = open(j.id); b.type = 'button'; b.className = 'slot' + (j === next ? ' next' : ''); b.disabled = !ok; b.dataset.id = j.id; b.setAttribute('aria-label', `${j.id}번 ${j.title}${ok ? n ? `, 별 ${n}개` : ', 수리 대기' : ', 잠김'}`); b.innerHTML = `<span class="tag"><b>${j.id}</b>${ok ? starRow(n, 'stars') : '<svg><use href="#i-lock"/></svg>'}</span>`; b.prepend(hang(j, n)); b.onclick = () => startJob(j); li.append(b); return li; }));
    $('#go').innerHTML = `${done() === 10 ? '다시 고치기' : done() ? '이어서 고치기' : '첫 손님 받기'}<small>${next.id}번 ${next.title}</small>`; $('#go').onclick = () => startJob(next); $('#endBest').textContent = store.best ? '최고 ' + won(store.best) : '손님이 끊이지 않아요'; $('#starSum').textContent = `별 ${total()}/30`;
  }

  /* ---------- 진행 ---------- */
  const G = { mode: 'home', job: null, shop: null, step: null, left: 0, si: 0, res: [], endless: null, face: 'ok', faceT: 0 };
  const cv = $('#bench'), g = cv.getContext('2d'), mc = $('#meter'), mg = mc.getContext('2d'), gc = $('#guest'), gg = gc.getContext('2d');
  let W = 0, H = 0, D = 1, bg = null, tex = null; const cam = { x: 0, y: 0, s: 1, r: 0, set: false };
  const env = { get px() { return () => cam.s; }, wide: false, touch: matchMedia('(pointer: coarse)').matches, calm: calmQ.matches, mood(m) { if (G.face !== m) { G.face = m; guest(); } G.faceT = 1.1; }, lose(s) { G.left -= s; $('.due').animate && !env.calm && $('.due').animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 160); } };
  calmQ.addEventListener('change', e => { env.calm = e.matches; });
  function size() {
    if ($('#work').hidden) return; const r = cv.getBoundingClientRect(); D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D); env.wide = W > H * 1.15; const m = mc.getBoundingClientRect(); mc.width = Math.round(m.width * D); mc.height = Math.round(m.height * D); mc.W = m.width; mc.H = m.height;
    back(); cam.set = false; load3(); guest();
  }
  function load3() { if (!G.job) return; const k = clamp(Math.min(W / 344, H / 330) * D, 1, 2.6); tex = Art.body(G.job.inst, G.job.wood, Math.round(k * 5) / 5); }
  function back() {
    bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'), R = rng(5); b.scale(D, D); b.fillStyle = '#2b55c4'; b.fillRect(0, 0, W, H); for (let i = 0; i < W * H / 260; i++) { b.fillStyle = i % 2 ? 'rgba(255,255,255,.055)' : 'rgba(16,26,60,.1)'; b.fillRect(R() * W, R() * H, 1.5 + R() * 3, 1.3); } b.strokeStyle = 'rgba(255,255,255,.28)'; b.lineWidth = 2; b.setLineDash([9, 7]); b.strokeRect(9, 9, W - 18, H - 18); b.setLineDash([]);
    if (W > 640 && H > 340) { /* 소리굽쇠와 줄 봉투 */ b.lineCap = 'round'; for (const [c, w, o] of [['rgba(16,26,60,.35)', 15, 6], ['#101a3c', 15, 0], ['#dfe4ea', 11, 0]]) { b.strokeStyle = c; b.lineWidth = w; b.beginPath(); b.moveTo(52, 60 + o); b.lineTo(52, 142 + o); b.quadraticCurveTo(52, 170 + o, 75, 170 + o); b.quadraticCurveTo(98, 170 + o, 98, 142 + o); b.lineTo(98, 60 + o); b.moveTo(75, 170 + o); b.lineTo(75, 238 + o); b.stroke(); }
      [['#ffd34d', -0.12, 0], ['#ff8fa8', 0.08, 1], ['#fffaf0', -0.03, 2]].forEach(([c, a, i]) => { b.save(); b.translate(W - 76 - i * 7, H - 210 + i * 58); b.rotate(a); b.fillStyle = 'rgba(16,26,60,.35)'; b.fillRect(-43, -34, 90, 76); b.fillStyle = c; b.strokeStyle = '#101a3c'; b.lineWidth = 2; b.fillRect(-45, -40, 90, 76); b.strokeRect(-45, -40, 90, 76); b.lineWidth = 2.4; for (const r of [13, 18, 23]) { b.beginPath(); b.arc(0, -2, r, 0, 7); b.stroke(); } b.restore(); }); }
  }
  function guest() { if (!G.job) return; const r = gc.getBoundingClientRect(); if (!r.width) return; gc.width = r.width * D; gc.height = r.height * D; const s = Math.min(r.width / 176, r.height / (r.height > 220 ? 268 : 196)); gg.setTransform(D, 0, 0, D, 0, 0); gg.clearRect(0, 0, r.width, r.height); gg.translate(r.width / 2 - 100 * s, r.height - (G.endless && r.height < 200 ? 214 : 200) * s); gg.scale(s, s); drawPerson(gg, G.job.who, G.face); }
  function talk(t, m) { $('#say').textContent = t; G.face = m; G.base = m; G.faceT = 0; guest(); }
  function chips() { $('#chips').replaceChildren(...G.job.steps.map((k, i) => { const li = document.createElement('li'); li.className = i < G.res.length ? 'did' : i === G.si ? 'now' : ''; li.textContent = STEP[k] + (i < G.res.length ? ' ' + G.res[i].s : ''); return li; })); }
  function fx(html, node) { if (html !== node.textContent) node.textContent = html; }

  function show(job) { G.job = job; G.res = []; G.si = 0; G.step = null; G.left = job.time; G.lateN = 11; G.shop = Steps.makeShop(job); $('#home').hidden = true; $('#work').hidden = false; $('.bar').classList.remove('late'); $('#act').hidden = true; $('#tray').hidden = true; $('#ref').hidden = true; $('#hint').hidden = false; $('#hint').textContent = ''; $('#till').hidden = !G.endless; $('#when').textContent = job.when + '까지'; chips(); size(); talk(job.ask, 'ok'); clock(); }
  const need = { clean: '때 낀 지판', string: '끊어진 줄', bridge: '밀린 브릿지', tune: '틀어진 음정' };
  function pics(job, fixed, m) { const p = $('#sheet .pic'), a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = 208; a.height = 220; const q = a.getContext('2d'); q.scale(1.1, 1.1); q.translate(-5, 0); drawPerson(q, job.who, m); Art.thumb(b, job, fixed ? {} : before(job), 640, 230, true); b.style.alignSelf = 'center'; p.append(a, b); }
  function startJob(job, now) {
    Sound.start(); G.endless = null; show(job); if (now) { closeSheet(); return begin(); } G.mode = 'sheet';
    sheet(`<h2 id="sheetTitle">${job.title}</h2><p>${job.who.name}: ${job.ask}</p><div class="pic"></div><p><b>손볼 곳</b> ${job.steps.map(k => need[k]).join(', ')}</p><p><b>${job.when}</b> ${mmss(job.time)} 뒤 <b style="margin-left:14px">허용 오차</b> ${job.tol}센트</p><p style="color:var(--soft);font-size:14px">센트는 반음을 100으로 나눈 눈금이에요.</p><div class="acts"><button class="btn main wide" data-a="begin">수리 시작</button><button class="btn wide" data-a="home">가게로</button></div>`); pics(job, false, 'ok');
  }
  function begin() { closeSheet(); Sound.start(); Sound.bell(); load(); }
  function load() { G.step = Steps.make(G.job.steps[G.si], G.shop, env); G.mode = 'play'; G.wait = 0; G.base = 'ok'; G.faceT = Math.max(G.faceT, 0.3); $('#ref').hidden = !G.step.ref; chips(); cv.focus({ preventScroll: true }); tray(); held.clear(); active = null; }
  function tray() { const t = G.step && G.step.tray; if (G.step) G.step.trayNew = false; $('#tray').hidden = !t; if (!t) { $('#tray').replaceChildren(); return; } $('#tray').replaceChildren(...t.map(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pack'; b.dataset.i = o.i; b.innerHTML = `<svg viewBox="0 0 56 40" aria-hidden="true"><g fill="none" stroke="#101a3c" stroke-width="${o.w + 1.6}"><ellipse cx="28" cy="20" rx="19" ry="14"/><path d="M44 26q8 6 9 12"/></g><g fill="none" stroke="${o.col}" stroke-width="${o.w}"><ellipse cx="28" cy="20" rx="19" ry="14"/><path d="M44 26q8 6 9 12"/></g></svg>${o.note}<small>${o.sub}</small>`; b.onclick = () => { if (G.mode === 'play' && G.step.choose) { G.step.choose(o.i); cv.focus({ preventScroll: true }); } }; return b; })); $('#tray').firstChild.focus({ preventScroll: true }); }
  function endStep() { const s = G.step; G.res.push({ k: G.job.steps[G.si], s: s.score, n: s.note || '' }); if (s.score >= 60 && G.job.steps[G.si] !== 'tune') Sound.good(4); chips(); $('#act').hidden = true; $('#tray').hidden = true; $('#ref').hidden = true; G.mode = 'swap'; G.wait = G.si === G.job.steps.length - 1 ? 1.9 : 0.85; G.base = s.score < 60 ? 'sad' : 'happy'; G.face = G.base; guest(); $('#hint').textContent = `${STEP[G.job.steps[G.si]]} ${s.score}점. ${s.note || ''}`; }
  /* 조율은 두 배로 친다 */
  const avg = () => { const w = r => r.k === 'tune' ? 2 : 1; return Math.round(G.res.reduce((a, r) => a + r.s * w(r), 0) / G.res.reduce((a, r) => a + w(r), 0)); }, grade = p => p >= 92 ? 3 : p >= 80 ? 2 : p >= 60 ? 1 : 0;
  function finish() {
    Sound.quiet(); const p = avg(), n = grade(p), job = G.job; if (G.endless) return paid(p); if (n) { if (n > stars(job.id)) store.stars[job.id] = n; store.pts[job.id] = Math.max(p, +store.pts[job.id] || 0); save(); } talk(n ? job.ok : job.bad, n ? 'happy' : 'sad'); G.mode = 'sheet';
    const rows = G.res.map(r => `<li><b>${STEP[r.k]}</b><span>${r.n}</span><b>${r.s}</b></li>`).join(''), nx = JOBS[job.id];
    sheet(`<h2 id="sheetTitle">${n === 3 ? '바늘이 한가운데예요' : n === 2 ? '듣기 좋게 고쳤어요' : n ? '그럭저럭 소리가 나요' : '손님이 고개를 저었어요'}</h2><p>${n ? job.ok : `60점부터 돌려드릴 수 있어요. 이번엔 ${p}점이에요.`}</p><div class="pic"></div>${starRow(n, 'big')}<p>종합 <b>${p}점</b>, ${mmss(G.left)} 남기고 완성</p><ol class="list">${rows}</ol><div class="acts">${n ? (nx ? '<button class="btn main wide" data-a="next">다음 손님</button>' : '<button class="btn main wide" data-a="cert">상장 받기</button>') : ''}<button class="btn ${n ? '' : 'main wide'}" data-a="again">${n ? '다시 고치기' : '바로 다시'}</button><button class="btn ${n ? '' : 'wide'}" data-a="home">가게로</button></div>`); pics(job, n, n ? 'happy' : 'sad'); if (n) for (let i = 0; i < n; i++) setTimeout(() => Sound.star(i), 250 + i * 160); else Sound.fail();
  }
  function late() {
    Sound.quiet(); held.clear(); active = null; if (G.step) G.step.leave(); $('#act').hidden = true; $('#tray').hidden = true; if (G.endless) return paid(0, 1); G.mode = 'sheet'; talk('늦었어요… 그냥 갈게요.', 'sad'); Sound.fail(); const d = G.res.length, n = G.job.steps.length;
    sheet(`<h2 id="sheetTitle">약속 시간이 지났어요</h2><p>${n > 1 ? `${n}가지 중 ${d}가지를 마쳤어요. ` : ''}크게 틀어진 줄은 빠르게 쓸고, 바늘이 가운데에 가까워지면 천천히 움직이세요.</p><div class="acts"><button class="btn main wide" data-a="again">바로 다시</button><button class="btn wide" data-a="home">가게로</button></div>`);
  }

  /* ---------- 무한 수리 ---------- */
  function startEndless() { Sound.start(); closeSheet(); G.endless = { cash: 0, n: 0, bad: 0, run: 0, key: '' }; nextGuest(); begin(); }
  function nextGuest() { const e = G.endless, j = endlessJob(e.n + e.bad, e.key); e.key = j.regular; show(j); const v = (+store.visits[j.regular] || 0) + 1; talk(v > 1 ? `${v}번째 왔어요. ${j.ask}` : j.ask, 'ok'); till(); }
  function till() { const e = G.endless; $('#cash').textContent = won(e.cash); $('#lives').innerHTML = [0, 1, 2].map(i => `<i class="${i < e.bad ? 'on' : ''}"></i>`).join(''); $('#lives').setAttribute('role', 'img'); $('#lives').setAttribute('aria-label', `실망한 손님 ${e.bad}/3`); }
  function paid(p, isLate) {
    const e = G.endless, j = G.job; G.mode = 'swap'; let msg; if (p < 60) { e.bad++; e.run = 0; Sound.fail(); talk(isLate ? '약속 시간 지났잖아요…' : j.bad, 'sad'); msg = `${isLate ? '시간이 지났어요. ' : ''}실망한 손님 ${e.bad}/3`; }
    else { e.run = p >= 85 ? e.run + 1 : 0; const pay = Math.round(4000 * (j.steps.length + 1) * p / 100 * (1 + Math.min(10, e.run) * 0.1) / 100) * 100; e.cash += pay; e.n++; store.served++; store.visits[j.regular] = (+store.visits[j.regular] || 0) + 1; Sound.coin(); talk(j.ok, 'happy'); msg = `${won(pay)} 받았어요.` + (e.run > 1 ? ` 연속 칭찬 ${e.run}번` : ''); }
    if (e.cash > store.best) { store.best = e.cash; e.rec = 1; } save(); till(); $('#hint').textContent = msg; G.wait = 1.6; G.after = e.bad >= 3 ? closeShop : () => { nextGuest(); load(); };
  }
  function closeShop() { const e = G.endless; G.mode = 'sheet'; Sound.bell(); sheet(`<h2 id="sheetTitle">오늘 영업 끝</h2><p>${e.rec && e.cash ? '최고 매출을 새로 썼어요.' : '셔터를 내릴 시간이에요.'}</p><ol class="list"><li><b>매출</b><span></span><b>${won(e.cash)}</b></li><li><b>고친 악기</b><span></span><b>${e.n}대</b></li><li><b>최고 매출</b><span></span><b>${won(store.best)}</b></li></ol><div class="acts"><button class="btn main wide" data-a="again">바로 다시</button><button class="btn" data-a="cert">상장 받기</button><button class="btn" data-a="home">가게로</button></div>`); }

  /* ---------- 창 ---------- */
  function sheet(html) { $('#sheet').innerHTML = html; $('#veil').hidden = false; $('#home').inert = $('#work').inert = true; const b = $('#sheet .main') || $('#sheet'); b.focus({ preventScroll: true }); $('#veil').scrollTop = 0; }
  function closeSheet() { $('#veil').hidden = true; $('#sheet').innerHTML = ''; $('#home').inert = $('#work').inert = false; }
  function pause() { if (G.mode !== 'play' && G.mode !== 'swap') return; G.prev = G.mode; G.mode = 'pause'; held.clear(); active = null; if (G.step) G.step.leave(); Sound.quiet(); sheet(`<h2 id="sheetTitle">잠깐 쉬는 중</h2><p>손님도 기다려 줘요. 남은 시간 ${mmss(G.left)}</p><p>키보드는 방향키로 고르고 조이고, 스페이스로 튕겨요. M은 소리, Esc는 멈춤이에요.</p><div class="acts"><button class="btn main wide" data-a="resume">이어서 하기</button><button class="btn" data-a="again">처음부터</button><button class="btn" data-a="home">가게로</button></div>`); }
  function resume() { closeSheet(); G.mode = G.prev || 'play'; Sound.start(); cv.focus({ preventScroll: true }); }
  function certSheet() {
    G.mode = 'sheet'; const n = done(); if (!n) return sheet('<h2 id="sheetTitle">상장이 아직 비어 있어요</h2><p>첫 악기를 고치면 1080×1350 상장을 받을 수 있어요.</p><div class="acts"><button class="btn main wide" data-a="first">첫 손님 받기</button><button class="btn wide" data-a="home">닫기</button></div>');
    sheet('<h2 id="sheetTitle">조율 장인 상장</h2><canvas id="paper" role="img" aria-label="상장 미리보기"></canvas><label class="field">상장에 넣을 이름<input id="nm" maxlength="10" autocomplete="off" placeholder="이름이나 별명"></label><div class="acts"><button class="btn main wide" data-a="png">PNG 저장</button><button class="btn wide" data-a="home">닫기</button></div>');
    const job = [...JOBS].reverse().find(j => stars(j.id)), p = $('#paper'), i = $('#nm'), go = () => Cert.draw(p, { job, name: store.name, stars: total(), done: n, rank: rankOf(total()), cash: store.best }); i.value = store.name; i.oninput = () => { store.name = i.value.slice(0, 10); save(); go(); }; go(); if (document.fonts) document.fonts.ready.then(() => p.isConnected && go());
  }
  const again = () => G.endless ? startEndless() : startJob(G.job, true);
  const acts = { begin, again, home, resume, cert: certSheet, first: () => { closeSheet(); startJob(JOBS[0]); }, next: () => { closeSheet(); startJob(JOBS[G.job.id]); }, png: async () => { const b = $('#sheet [data-a=png]'); Cert.png = await Cert.save($('#paper')); if (b.isConnected) { b.textContent = '저장했어요'; setTimeout(() => { b.textContent = 'PNG 저장'; }, 1600); } } };
  $('#sheet').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { Sound.start(); Sound.tap(); acts[b.dataset.a](); } });

  /* ---------- 입력 ---------- */
  const held = new Set(); let active = null, lastPt = [0, 0];
  const at = e => { const r = cv.getBoundingClientRect(), sx = e.clientX - r.left - W / 2, sy = e.clientY - r.top - H / 2, c = Math.cos(-cam.r), s = Math.sin(-cam.r); return [(sx * c - sy * s) / cam.s + cam.x, (sx * s + sy * c) / cam.s + cam.y, sx, sy]; };
  const playing = () => G.mode === 'play' && G.step && !G.step.done;
  cv.addEventListener('pointerdown', e => { if (!playing() || active != null || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); Sound.start(); cv.focus({ preventScroll: true }); active = e.pointerId; try { cv.setPointerCapture(active); } catch (x) { /* 합성 이벤트 */ } env.touch = e.pointerType !== 'mouse'; G.step.down(...at(e)); });
  cv.addEventListener('pointermove', e => { if (!playing() || e.pointerId !== active) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of l.length ? l : [e]) if (playing()) G.step.move(...at(q)); });
  const lift = e => { if (e.pointerId !== active) return; active = null; if (playing()) G.step.up(); }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
  const PLAY = new Set(['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']), WASD = { KeyA: 'ArrowLeft', KeyD: 'ArrowRight', KeyW: 'ArrowUp', KeyS: 'ArrowDown' };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') { if (e.code === 'Escape') home(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyM' && !e.repeat) return mute();
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { if (G.mode === 'play' || G.mode === 'swap') pause(); else if (G.mode === 'pause') resume(); else if (!$('#veil').hidden) home(); return; }
    if (e.code === 'KeyR' && !e.repeat && G.job && (G.mode === 'pause' || (G.mode === 'sheet' && $('#sheet [data-a=again]')))) return again();
    if (e.code === 'Tab' && !$('#veil').hidden) { const f = [...$('#sheet').querySelectorAll('button,input')], i = f.indexOf(document.activeElement); if (f.length) { e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } return; }
    const k = WASD[e.code] || e.code; if (!PLAY.has(k) || (G.mode !== 'play' && G.mode !== 'swap')) return; if (G.mode === 'play' && !$('#tray').hidden && document.activeElement === cv) { e.preventDefault(); $('#tray').firstChild.focus(); return; } const f = document.activeElement;
    if (f && f.classList.contains('pack')) { if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); const n = k === 'ArrowLeft' ? f.previousElementSibling : f.nextElementSibling; if (n) n.focus(); } if (k !== 'ArrowUp' && k !== 'ArrowDown') return; } else if (f && f.tagName === 'BUTTON' && (k === 'Enter' || k === 'Space')) return;
    e.preventDefault(); if (!playing()) return; Sound.start(); held.add(k); G.step.key(k, true, e.repeat);
  });
  addEventListener('keyup', e => { const k = WASD[e.code] || e.code; if (held.delete(k) && playing()) G.step.key(k, false); });
  function mute() { Sound.start(); Sound.setMuted(!Sound.muted); store.muted = Sound.muted; save(); soundUi(); if (!Sound.muted) Sound.tap(); }
  function soundUi() { document.querySelectorAll('.sound').forEach(b => { b.setAttribute('aria-label', Sound.muted ? '소리 켜기' : '소리 끄기'); b.querySelector('use').setAttribute('href', Sound.muted ? '#i-off' : '#i-on'); }); }
  document.querySelectorAll('.sound').forEach(b => { b.onclick = mute; }); $('#pause').onclick = pause; $('#endless').onclick = startEndless; $('#cert').onclick = () => { G.job = null; certSheet(); };
  $('#act').onclick = () => { if (playing() && G.step.press) { G.step.press(); cv.focus({ preventScroll: true }); } }; $('#ref').onclick = () => { if (playing() && G.step.ref) { Sound.start(); G.step.ref(); cv.focus({ preventScroll: true }); } };
  addEventListener('blur', () => { held.clear(); active = null; if (playing()) G.step.leave(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); Sound.hidden(document.hidden); });
  new ResizeObserver(() => { size(); if (G.job && G.shop && tex && W && !$('#work').hidden) { camera(0); draw(0); gauge(0); } }).observe($('.bench'));

  /* ---------- 그리기 ---------- */
  let last = 0, clk = '', nb = 0; const nd = { p: -1, v: 0 };
  function clock() { const s = mmss(G.left); if (s !== clk) { clk = s; $('#clock').textContent = s; } $('#fuse').style.transform = `scaleX(${clamp(G.left / G.job.time, 0, 1)})`; const l = Math.ceil(G.left); $('.bar').classList.toggle('late', l <= 10); if (l <= 10 && l < G.lateN && l > 0) { G.lateN = l; Sound.late(); } }
  function camera(dt) { const v = G.step ? G.step.view() : { x: -180, y: -8, w: 360, h: INST[G.job.inst].nutY + 96, rot: false }, vw = v.rot ? v.h : v.w, vh = v.rot ? v.w : v.h, s = Math.min(W / vw, H / vh), x = v.x + v.w / 2, y = v.y + v.h / 2, r = v.rot ? -Math.PI / 2 : 0, k = cam.set && !env.calm ? 1 - Math.exp(-dt * 7) : 1; cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k; cam.s *= Math.pow(s / cam.s, k); cam.r += (r - cam.r) * k; cam.set = true; }
  function draw(t) {
    const shop = G.shop, I = shop.I, st = G.step, kind = st && G.job.steps[G.si]; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(D, 0, 0, D, 0, 0); g.translate(W / 2, H / 2); g.rotate(cam.r); g.scale(cam.s, cam.s); g.translate(-cam.x, -cam.y);
    g.save(); g.translate(10, 26); g.globalAlpha = 0.28; g.fillStyle = '#101a3c'; g.fillRect(I.id === 'gaya' ? -168 : -(I.fb ? I.fb.w0 / 2 + 4 : 46), I.id === 'gaya' ? 10 : 40, I.id === 'gaya' ? 336 : (I.fb ? I.fb.w0 + 8 : 26), I.id === 'gaya' ? 1080 : I.nutY + 300); g.restore();
    if (!I.anj) { if (st && st.knobs) st.knobs(g); else I.posts.forEach((_, i) => Art.knob(g, I, i, shop.ang[i], { W: Art.WOOD[G.job.wood] })); } Art.put(g, tex);
    if (I.one) { if (st && st.knobs) st.knobs(g); else I.posts.forEach((_, i) => Art.knob(g, I, i, shop.ang[i], {})); }
    if (shop.dirt) g.drawImage(shop.dirt.c, -I.fb.w1 / 2, I.fb.y0); if (!I.anj && (kind !== 'bridge' || st.done)) Art.bridge(g, I, -shop.br[0] * 0.45, -shop.br[1] * 0.45);
    if (kind === 'bridge' && !st.done) Art.bridge(g, I, -shop.br[0] * 0.45, -shop.br[1] * 0.45);
    const A = shop.anjs(); if (!shop.bare) { shop.str.forEach((s, i) => { const k = i / (I.n - 1); s.bdy = -(shop.br[0] * (1 - k) + shop.br[1] * k) * 0.45; Art.string(g, I, i, s, A); }); if (I.anj && (kind !== 'tune' || st.done || st.test.mode === 'strum')) shop.str.forEach((s, i) => Art.anj(g, Art.nx(I, i), A[i])); }
    if (!I.one) I.posts.forEach((p, i) => Art.post(g, p[0], p[1], shop.ang[i], I.anj ? 7 : I.id === 'violin' ? 5 : 9)); if (st) { st.draw(g, t); if (st.over) { g.setTransform(D, 0, 0, D, 0, 0); st.over(g, W, H); } }
  }
  function gauge(dt) { const m = G.step ? G.step.meter() : { tol: G.job.tol, on: false, name: INST[G.job.inst].name, txt: '' }, tp = m.on ? m.p : -1.02, k = 1 - Math.exp(-dt * (m.on ? 26 : 5)); nd.p += (tp - nd.p) * k; if (G.mode === 'swap' && G.step && G.step.done) { m.on = false; m.ok = G.step.score >= 60; m.name = `${G.step.score}점`; m.txt = STEP[G.job.steps[G.si]]; } m.p = nd.p; m.inset = mc.W < 290 && !$('#ref').hidden ? 46 : 0; mg.setTransform(D, 0, 0, D, 0, 0); if (mc.W) Art.meter(mg, mc.W, mc.H, m); }
  function step(dt, t) {
    if (G.mode === 'home') return; if (G.mode === 'play' && G.step) {
      const s = G.step; if (s.test && s.test.mode === 'strum') { /* 화음 확인 동안은 시계를 멈춘다 */ } else G.left -= dt; s.tick(dt); if (s.done) endStep(); else if (G.left <= 0) { G.left = 0; clock(); return late(); }
      if (G.mode === 'play') { if (s.trayNew) tray(); const b = s.button; $('#act').hidden = !b; if (b) fx(b, $('#act')); fx(s.hint(), $('#hint')); if (G.faceT > 0) { G.faceT -= dt; if (G.faceT <= 0) { G.face = G.base; guest(); } } } clock();
    } else if (G.mode === 'swap') { G.wait -= dt; if (G.wait <= 0) { if (G.after) { const f = G.after; G.after = null; f(); } else if (++G.si >= G.job.steps.length) { G.si--; finish(); } else load(); } }
    if (G.job && G.shop && !$('#work').hidden && G.mode !== 'pause') { Steps.vibrate(G.shop, dt, env.calm); camera(dt); if (!noDraw) { draw(t); gauge(dt); } }
  }
  function loop(ts) { const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts; if (!shopHold) step(dt, ts / 1000); requestAnimationFrame(loop); }
  let shopHold = false, noDraw = false;
  Sound.setMuted(store.muted); soundUi(); home(); if (document.fonts) document.fonts.ready.then(() => { if (G.mode === 'home') home(); }); requestAnimationFrame(loop);
  window.shopTest = { G, cam, store, step, toScreen(x, y) { const r = cv.getBoundingClientRect(), dx = (x - cam.x) * cam.s, dy = (y - cam.y) * cam.s, c = Math.cos(cam.r), s = Math.sin(cam.r); return [r.left + W / 2 + dx * c - dy * s, r.top + H / 2 + dx * s + dy * c]; }, hold(v, n) { shopHold = v; noDraw = !!n; } };
})();
