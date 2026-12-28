'use strict';
(() => {
  const $ = s => document.querySelector(s), KEY = 'shoe-repair-v1', { clamp } = Steps;
  const store = { stars: {}, pts: {}, best: 0, served: 0, visits: {}, muted: false, name: '' };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') for (const k in store) if (typeof s[k] === typeof store[k] && s[k] !== null) store[k] = s[k]; } catch (e) { /* 저장 불가 환경에서는 이번 판만 기억 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* 위와 같음 */ } };
  const calmQ = matchMedia('(prefers-reduced-motion: reduce)'); Steps.calm = calmQ.matches; calmQ.addEventListener('change', e => { Steps.calm = e.matches; });

  const stars = n => clamp(+store.stars[n] || 0, 0, 3), total = () => JOBS.reduce((s, j) => s + stars(j.id), 0), done = () => JOBS.filter(j => stars(j.id)).length;
  const open = id => id === 1 || stars(id - 1) > 0;
  const starRow = (n, cls) => `<span class="${cls}" role="img" aria-label="별 ${n}개">` + [0, 1, 2].map(i => `<svg class="${i < n ? 'on' : ''}" style="animation-delay:${i * 0.16}s"><use href="#i-star"/></svg>`).join('') + '</span>';
  const won = n => n.toLocaleString('ko-KR') + '원', mmss = s => { s = Math.max(0, Math.ceil(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /* ---------- 가게 앞 ---------- */
  function shoePic(cv, job, o, w = 760, crop) { const s = Art.S[job.shoe], top = crop ? s.top - 30 : 40, h = 480 - top; cv.width = w; cv.height = Math.round(w * h / 760); const g = cv.getContext('2d'); g.scale(w / 760, w / 760); g.translate(0, -top); Art.shoe(g, job.shoe, job.color, o); return cv; }
  const before = j => ({ state: j.steps.includes('polish') || j.steps.includes('wash') || j.steps.includes('brush') ? 'dull' : 'wax', worn: j.steps.includes('grind'), torn: j.steps.includes('stitch') });
  const after = j => ({ state: 'shine', sewn: j.steps.includes('stitch'), fresh: j.steps.includes('heel') });
  function home() {
    G.mode = 'home'; Sound.quiet(); closeSheet(); $('#work').hidden = true; $('#home').hidden = false;
    const next = JOBS.find(j => open(j.id) && !stars(j.id)) || JOBS.find(j => stars(j.id) < 3) || JOBS[9];
    $('#shelf').replaceChildren(...JOBS.map(j => {
      const li = document.createElement('li'), b = document.createElement('button'), n = stars(j.id), ok = open(j.id); b.type = 'button'; b.className = 'slot' + (j === next ? ' next' : ''); b.disabled = !ok; b.dataset.id = j.id;
      b.setAttribute('aria-label', `${j.id}번 ${j.title}${ok ? n ? `, 별 ${n}개` : ', 맡겨진 상태' : ', 잠김'}`);
      b.innerHTML = `<span class="tag"><b>${j.id}</b>${ok ? starRow(n, 'stars') : '<svg><use href="#i-lock"/></svg>'}</span>`; b.prepend(shoePic(document.createElement('canvas'), j, n ? after(j) : before(j), 480));
      b.onclick = () => startJob(j); li.append(b); return li;
    }));
    const all = done() === 10; $('#go').innerHTML = `${all ? '다시 고치기' : done() ? '이어서 고치기' : '첫 손님 받기'}<small>${next.id}번 ${next.title}</small>`; $('#go').onclick = () => startJob(next);
    $('#endBest').textContent = store.best ? '최고 ' + won(store.best) : '손님이 끊이지 않아요'; $('#starSum').textContent = `별 ${total()}/30`;
  }

  /* ---------- 진행 ---------- */
  const G = { mode: 'home', job: null, left: 0, step: null, si: 0, res: [], endless: null, env: { touch: matchMedia('(pointer: coarse)').matches, tall: false, k: 1, probe: document.createElement('canvas').getContext('2d') } };
  const cv = $('#bench'), g = cv.getContext('2d'), gc = $('#guest'), gg = gc.getContext('2d');
  let W = 0, H = 0, D = 1, bg = null, T = { s: 1, x: 0, y: 0 };
  function size() {
    if ($('#work').hidden) return; const r = cv.getBoundingClientRect(); D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    G.env.tall = H > W * 1.02; G.env.k = clamp(Math.min(W / 640, 1.4) * D, 0.8, 2); back(); fit(); guest();
  }
  function back() {
    bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.scale(D, D); b.fillStyle = '#7c96a2'; b.fillRect(0, 0, W, H);
    b.strokeStyle = 'rgba(255,255,255,.13)'; b.lineWidth = 1; b.beginPath(); for (let x = W / 2 % 40; x < W; x += 40) { b.moveTo(x, 0); b.lineTo(x, H); } for (let y = H / 2 % 40; y < H; y += 40) { b.moveTo(0, y); b.lineTo(W, y); } b.stroke();
    if (W - H * 1.9 > 190 && H > 330) { const put = (f, x, y, s, r, c) => { b.save(); b.translate(x, y); b.scale(s, s); b.rotate(r); f(b, c); b.restore(); }; put(Art.tools.tin, 66, H - 74, 0.86, 0, '#c4202b'); put(Art.tools.tin, 58, H - 176, 0.72, 0, '#15181f'); put(Art.tools.hammer, W - 60, H - 190, 0.95, 0.12); }
  }
  function fit() { if (!G.step) return; const v = G.step.view, s = Math.min(W / v.w, H / v.h) * 0.97; T = { s, x: W / 2 - (v.x + v.w / 2) * s, y: H / 2 - (v.y + v.h / 2) * s }; }
  let mood = 'ok';
  function guest(m = mood) {
    mood = m; if (!G.job) return; const r = gc.getBoundingClientRect(); if (!r.width) return; gc.width = r.width * D; gc.height = r.height * D; gg.setTransform(D, 0, 0, D, 0, 0); Art.street(gg, r.width, Math.min(r.height, r.width * 0.9 + 60), G.job.id >= 9);
    const big = r.height > r.width; if (big) { const y = Math.min(r.height, r.width * 0.9 + 60); gg.fillStyle = '#2d3f4b'; gg.fillRect(0, y, r.width, r.height); }
    const s = big ? Math.min(r.width / 230, (r.height - 130) / 235) : r.height / 208, x = big ? r.width / 2 - 100 * s : 10, y = big ? r.height - 220 * s : 4; gg.save(); gg.translate(x, y); gg.scale(s, s); Art.person(gg, G.job.who, m); gg.restore();
  }
  const talk = (t, m) => { $('#who').textContent = G.job.who.name; $('#say').textContent = t; guest(m); };
  function chips() { $('#chips').replaceChildren(...G.job.steps.map((k, i) => { const li = document.createElement('li'); li.className = i < G.res.length ? 'did' : i === G.si ? 'now' : ''; li.textContent = STEP[k].name + (i < G.res.length ? ' ' + G.res[i].s : ''); return li; })); }

  function show(job) { G.job = job; G.res = []; G.si = 0; G.step = null; G.left = job.time; G.lateN = 11; $('#home').hidden = true; $('#work').hidden = false; $('.bar').classList.remove('late'); $('#act').hidden = true; $('#hint').textContent = ''; $('#till').hidden = !G.endless; chips(); size(); talk(job.ask, 'ok'); clock(); }
  function startJob(job, now) {
    Sound.start(); G.endless = null; show(job); if (now) { closeSheet(); return begin(); }
    G.mode = 'sheet'; const need = { grind: '한쪽만 닳은 굽', heel: '새 굽과 못질', stitch: '터진 옆 솔기', polish: '메마른 가죽', wash: '찌든 때', brush: '사라진 광택' };
    sheet(`<h2 id="sheetTitle">${job.title}</h2><p>${esc(job.who.name)}: ${job.ask}</p><div class="pic"></div><p><b>손볼 곳</b> ${job.steps.map(k => need[k]).join(', ')}</p><p><b>열차 도착</b> ${mmss(job.time)} 뒤</p><div class="acts"><button class="btn main wide" data-a="begin">수선 시작</button><button class="btn wide" data-a="home">선반으로</button></div>`);
    $('#sheet .pic').append(shoePic(document.createElement('canvas'), job, before(job), 760, 1));
  }
  function begin() { closeSheet(); Sound.start(); Sound.train(); load(); }
  function load() { G.step = Steps.make(G.job.steps[G.si], G.job, G.env); G.mode = 'play'; G.wait = 0; fit(); chips(); cv.focus({ preventScroll: true }); held.clear(); active = null; }
  function endStep() {
    const s = G.step; G.res.push({ k: G.job.steps[G.si], s: s.score, n: s.note || '' }); Sound.stepDone(s.score); chips(); $('#act').hidden = true; $('#hint').textContent = `${s.note || ''}`; G.mode = 'swap'; G.wait = 1.05; if (s.score < 60) guest('sad'); else if (s.score >= 90) guest('happy');
  }
  const avg = () => Math.round(G.res.reduce((a, r) => a + r.s, 0) / G.res.length);
  const grade = p => p >= 90 ? 3 : p >= 78 ? 2 : p >= 60 ? 1 : 0;
  function finish() {
    Sound.quiet(); const p = avg(), n = grade(p), job = G.job;
    if (G.endless) return paid(p);
    if (n) { const up = n > stars(job.id); if (up) store.stars[job.id] = n; store.pts[job.id] = Math.max(p, +store.pts[job.id] || 0); save(); }
    talk(n ? job.ok : job.bad, n ? 'happy' : 'sad'); G.mode = 'sheet';
    const rows = G.res.map(r => `<li><b>${STEP[r.k].name}</b><span>${r.n}</span><b>${r.s}</b></li>`).join('');
    const nx = JOBS[job.id];
    sheet(`<h2 id="sheetTitle">${n === 3 ? '거울처럼 비쳐요' : n === 2 ? '말끔하게 고쳤어요' : n ? '그럭저럭 고쳤어요' : '손님이 고개를 저었어요'}</h2><p>${n ? job.ok : `60점부터 돌려드릴 수 있어요. 이번엔 ${p}점이에요.`}</p><div class="pic"></div>${starRow(n, 'big')}<p>평균 <b>${p}점</b>, ${mmss(G.left)} 남기고 완성</p><ol class="list">${rows}</ol><div class="acts">${n && nx ? '<button class="btn main wide" data-a="next">다음 손님</button>' : n ? '<button class="btn main wide" data-a="cert">상장 받기</button>' : '<button class="btn main wide" data-a="again">바로 다시</button>'}${n ? '<button class="btn" data-a="again">다시 하기</button><button class="btn" data-a="home">선반으로</button>' : '<button class="btn wide" data-a="home">선반으로</button>'}</div>`);
    $('#sheet .pic').append(shoePic(document.createElement('canvas'), job, n ? after(job) : before(job), 760, 1)); if (n) { Sound.chime(); for (let i = 0; i < n; i++) setTimeout(() => Sound.star(i), 700 + i * 160); } else Sound.fail();
  }
  function lateTrain() {
    Sound.quiet(); held.clear(); active = null; if (G.step) G.step.leave(); $('#act').hidden = true;
    if (G.endless) return paid(0, 1);
    G.mode = 'sheet'; talk('열차가… 떠났네요.', 'sad'); Sound.fail(); const d = G.res.length, n = G.job.steps.length;
    sheet(`<h2 id="sheetTitle">열차가 떠났어요</h2><p>${n}가지 중 ${d}가지를 마쳤어요. 조금만 더 서두르면 태울 수 있어요.</p><div class="acts"><button class="btn main wide" data-a="again">바로 다시</button><button class="btn wide" data-a="home">선반으로</button></div>`);
  }

  /* ---------- 무한 단골 ---------- */
  function startEndless() { Sound.start(); G.endless = { cash: 0, n: 0, bad: 0, run: 0, key: '' }; nextGuest(); begin(); }
  function nextGuest() { const e = G.endless, j = regularJob(e.n, e.key); e.key = j.regular; show(j); const v = (+store.visits[j.regular] || 0) + 1; talk(v > 1 ? `${v}번째 왔어요. ${j.ask}` : j.ask, 'ok'); till(); }
  function till() { const e = G.endless; $('#cash').textContent = won(e.cash); $('#lives').innerHTML = [0, 1, 2].map(i => `<i class="${i < e.bad ? 'on' : ''}"></i>`).join(''); $('#lives').setAttribute('aria-label', `실망한 손님 ${e.bad}/3`); }
  function paid(p, late) {
    const e = G.endless, j = G.job; G.mode = 'swap'; G.step = G.step; let msg;
    if (p < 60) { e.bad++; e.run = 0; Sound.fail(); talk(late ? '열차 놓쳤잖아요…' : j.bad, 'sad'); msg = `실망한 손님 ${e.bad}/3`; }
    else { e.run = p >= 85 ? e.run + 1 : 0; const pay = Math.round(3000 * j.steps.length * p / 100 * (1 + Math.min(10, e.run) * 0.1) / 100) * 100; e.cash += pay; e.n++; store.served++; store.visits[j.regular] = (+store.visits[j.regular] || 0) + 1; Sound.coin(); talk(j.ok, 'happy'); msg = `${won(pay)} 받았어요` + (e.run > 1 ? `, 연속 칭찬 ${e.run}번` : ''); }
    if (e.cash > store.best) { store.best = e.cash; e.rec = 1; } save(); till(); $('#hint').textContent = msg; G.wait = 1.5; G.after = e.bad >= 3 ? closeShop : () => { nextGuest(); load(); };
  }
  function closeShop() { const e = G.endless; G.mode = 'sheet'; Sound.train(); sheet(`<h2 id="sheetTitle">오늘 장사 끝</h2><p>${e.rec && e.cash ? '최고 매출을 새로 썼어요.' : '셔터를 내릴 시간이에요.'}</p><ol class="list"><li><b>매출</b><span></span><b>${won(e.cash)}</b></li><li><b>고친 구두</b><span></span><b>${e.n}켤레</b></li><li><b>최고 매출</b><span></span><b>${won(store.best)}</b></li></ol><div class="acts"><button class="btn main wide" data-a="again">바로 다시 열기</button><button class="btn" data-a="cert">상장 받기</button><button class="btn" data-a="home">선반으로</button></div>`); }

  /* ---------- 종이 창 ---------- */
  function sheet(html) { $('#sheet').innerHTML = html; $('#veil').hidden = false; $('#home').inert = $('#work').inert = true; const b = $('#sheet .main') || $('#sheet'); b.focus({ preventScroll: true }); $('#veil').scrollTop = 0; }
  function closeSheet() { $('#veil').hidden = true; $('#sheet').innerHTML = ''; $('#home').inert = $('#work').inert = false; }
  function pause() { if (G.mode !== 'play' && G.mode !== 'swap') return; G.prev = G.mode; G.mode = 'pause'; Sound.quiet(); held.clear(); active = null; if (G.step) G.step.leave(); sheet(`<h2 id="sheetTitle">잠깐 쉬는 중</h2><p>열차도 기다려 줘요. 남은 시간 ${mmss(G.left)}</p><div class="acts"><button class="btn main wide" data-a="resume">이어서 하기</button><button class="btn" data-a="again">처음부터</button><button class="btn" data-a="home">선반으로</button></div>`); }
  function resume() { closeSheet(); G.mode = G.prev || 'play'; Sound.start(); cv.focus({ preventScroll: true }); }
  function certSheet() {
    G.mode = G.job && !$('#work').hidden ? 'sheet' : 'home'; const n = done();
    if (!n) return sheet('<h2 id="sheetTitle">아직 상장이 비어 있어요</h2><p>첫 손님 구두를 고치면 1080×1350 상장을 받을 수 있어요.</p><div class="acts"><button class="btn main wide" data-a="first">첫 손님 받기</button><button class="btn wide" data-a="home">닫기</button></div>');
    sheet('<h2 id="sheetTitle">수선 장인 상장</h2><canvas id="paper" role="img" aria-label="상장 미리보기"></canvas><label class="field">상장에 넣을 이름<input id="nm" maxlength="10" autocomplete="off" placeholder="이름이나 별명"></label><div class="acts"><button class="btn main wide" data-a="png">PNG 저장</button><button class="btn wide" data-a="home">닫기</button></div>');
    const job = [...JOBS].reverse().find(j => stars(j.id)), p = $('#paper'), i = $('#nm'), go = () => Cert.draw(p, { job, name: store.name, stars: total(), done: n, rank: rankOf(total()), cash: store.best }); i.value = store.name; i.oninput = () => { store.name = i.value.slice(0, 10); save(); go(); };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(go); go();
  }
  const again = () => G.endless ? (closeSheet(), startEndless()) : startJob(G.job, true);
  const acts = { begin, again, home, resume, cert: certSheet, first: () => { closeSheet(); startJob(JOBS[0]); }, next: () => { closeSheet(); startJob(JOBS[G.job.id]); }, png: async () => { const b = $('#sheet [data-a=png]'); Cert.png = await Cert.save($('#paper')); if (b.isConnected) { b.textContent = '저장했어요'; setTimeout(() => { b.textContent = 'PNG 저장'; }, 1600); } } };
  $('#sheet').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { Sound.start(); Sound.tap(); acts[b.dataset.a](); } });

  /* ---------- 입력 ---------- */
  const held = new Set(); let active = null;
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - T.x) / T.s, (e.clientY - r.top - T.y) / T.s]; };
  const playing = () => G.mode === 'play' && G.step && !G.step.done;
  cv.addEventListener('pointerdown', e => { if (!playing() || active != null || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); Sound.start(); cv.focus({ preventScroll: true }); active = e.pointerId; try { cv.setPointerCapture(active); } catch (x) { /* 합성 이벤트 */ } G.env.touch = e.pointerType !== 'mouse'; const [x, y] = at(e); G.step.down(x, y, G.env.touch); });
  cv.addEventListener('pointermove', e => { if (!playing() || (active != null && e.pointerId !== active)) return; const list = active != null && e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of list.length ? list : [e]) if (G.step && !G.step.done) G.step.move(...at(q)); });
  const lift = e => { if (e.pointerId !== active) return; active = null; if (G.step && !G.step.done) G.step.up(); };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
  const PLAY = new Set(['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']), WASD = { KeyA: 'ArrowLeft', KeyD: 'ArrowRight', KeyW: 'ArrowUp', KeyS: 'ArrowDown' };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') { if (e.code === 'Escape') home(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyM' && !e.repeat) return mute();
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { if (G.mode === 'play' || G.mode === 'swap') pause(); else if (G.mode === 'pause') resume(); else if (!$('#veil').hidden) home(); return; }
    if (e.code === 'KeyR' && !e.repeat && G.job && (G.mode === 'pause' || (G.mode === 'sheet' && $('#sheet [data-a=again]')))) return again();
    if (e.code === 'Tab' && !$('#veil').hidden) { const f = [...$('#sheet').querySelectorAll('button,input')], i = f.indexOf(document.activeElement); if (f.length) { e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } return; }
    const k = WASD[e.code] || e.code; if (!PLAY.has(k) || (G.mode !== 'play' && G.mode !== 'swap')) return; if (document.activeElement && document.activeElement.tagName === 'BUTTON' && (k === 'Enter' || k === 'Space')) return;
    e.preventDefault(); if (!playing()) return; Sound.start(); held.add(k); G.step.key(k, true, e.repeat);
  });
  addEventListener('keyup', e => { const k = WASD[e.code] || e.code; if (held.delete(k) && G.step && !G.step.done) G.step.key(k, false); });
  function mute() { Sound.start(); Sound.setMuted(!Sound.muted); store.muted = Sound.muted; save(); soundUi(); if (!Sound.muted) Sound.tap(); }
  function soundUi() { document.querySelectorAll('.sound').forEach(b => { b.setAttribute('aria-label', Sound.muted ? '소리 켜기' : '소리 끄기'); b.setAttribute('aria-pressed', Sound.muted); b.querySelector('use').setAttribute('href', Sound.muted ? '#i-off' : '#i-on'); }); }
  document.querySelectorAll('.sound').forEach(b => { b.onclick = mute; }); $('#pause').onclick = pause; $('#endless').onclick = startEndless; $('#cert').onclick = () => { G.job = null; certSheet(); };
  $('#act').onclick = () => { if (playing()) G.step.press(); };
  addEventListener('blur', () => { held.clear(); if (G.step) { G.step.leave(); if (G.step.keys) G.step.keys = {}; if ('sl' in G.step) G.step.sl = G.step.sr = 0; } active = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); Sound.hidden(document.hidden); });
  new ResizeObserver(size).observe($('.bench'));

  /* ---------- 매 프레임 ---------- */
  let shown = '';
  function clock() { const t = G.left / G.job.time, r = $('#rail').clientWidth; $('#train').style.transform = `translateX(${(clamp(1 - t, 0, 1) * Math.max(0, r - 72 - 30)).toFixed(1)}px)`; const s = mmss(G.left); if (s !== shown) { shown = s; $('#clock').textContent = s; } }
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if ($('#work').hidden) return;
    if (G.mode === 'play') {
      const s = G.step; s.update(dt); G.left -= dt; clock();
      if (G.left <= G.lateN - 1 && G.lateN > 1) { G.lateN = Math.ceil(G.left); $('.bar').classList.add('late'); Sound.late(G.lateN); }
      const b = s.done ? '' : s.button || ''; if ($('#act').hidden !== !b) $('#act').hidden = !b; if (b && $('#act').textContent !== b) $('#act').textContent = b;
      if (s.done) endStep(); else if (G.left <= 0) lateTrain(); else { const h = s.hint; if ($('#hint').textContent !== h) $('#hint').textContent = h; }
    } else if (G.mode === 'swap') {
      if (G.step) G.step.tick(dt); G.wait -= dt;
      if (G.wait <= 0) { if (G.after) { const f = G.after; G.after = null; f(); } else if (++G.si < G.job.steps.length) load(); else finish(); }
    }
    draw();
  }
  function draw() {
    if (!bg) return; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); const s = G.step; if (!s) return;
    const sh = s.shake && !calmQ.matches ? s.shake * 6 : 0; g.setTransform(D * T.s, 0, 0, D * T.s, D * (T.x + Math.sin(s.time * 70) * sh), D * T.y); s.draw(g);
    if (G.mode === 'swap' && s.done) { const v = s.view, k = Steps.ease((1.05 - G.wait) / 0.2), cx = v.x + v.w / 2, cy = v.y + v.h / 2; g.save(); g.translate(cx, cy); g.rotate(-0.07); g.scale(1.5 - k * 0.5, 1.5 - k * 0.5); g.globalAlpha = clamp(k * 2, 0, 1); const w = 250; g.fillStyle = s.score >= 60 ? '#fcfcf9' : '#ffe1da'; g.beginPath(); g.roundRect(-w / 2, -74, w, 148, 14); g.fill(); g.strokeStyle = '#c4202b'; g.lineWidth = 7; g.stroke(); g.fillStyle = '#c4202b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '76px "Booth Sign",sans-serif'; g.fillText(s.score, 0, -16); g.font = '700 27px "Booth Text",sans-serif'; g.fillText(s.score >= 95 ? '완벽해요' : s.score >= 80 ? '아주 좋아요' : s.score >= 60 ? '괜찮아요' : '아쉬워요', 0, 44); g.restore(); }
  }
  Sound.setMuted(!!store.muted); soundUi(); home(); requestAnimationFrame(frame);
  window.shoeShop = { G, store, view: () => T };
})();
