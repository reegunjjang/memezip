'use strict';
(() => {
  const $ = s => document.querySelector(s), KEY = 'print-shop-v1', calm = matchMedia('(prefers-reduced-motion:reduce)'), W8 = [.2, .35, .2, .25];
  const save = { stars: {}, score: {}, endless: { best: 0, money: 0 }, mute: false, name: '', books: 0 };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') { for (const k of Object.keys(save)) if (typeof s[k] === typeof save[k] && s[k] !== null) save[k] = s[k]; for (const k of Object.keys(save.stars)) if (!STAGES[k] || !(save.stars[k] >= 1)) delete save.stars[k]; else save.stars[k] = Math.min(3, save.stars[k] | 0); save.endless = { best: +save.endless.best || 0, money: +save.endless.money || 0 }; } } catch { }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
  const G = { mode: 'home', endless: false, si: 0, ji: 0, k: 0, step: null, job: null, jobs: [], log: [], time: 0, total: 1, lives: 3, money: 0, count: 0, mood: 0, rt: 0, pops: [], chips: [], shake: 0, t: 0, guest: 'fresh', idle: 0 };
  const cv = $('#bench'), c = cv.getContext('2d'), gv = $('#guest'), gc = gv.getContext('2d'); let S = 1, cw = 0, ch = 0, dpr = 1, lastTick = 0;
  const cleared = () => Object.keys(save.stars).length, starSum = () => Object.values(save.stars).reduce((a, b) => a + b, 0), open = i => i === 0 || save.stars[i - 1] > 0;
  const star = on => `<svg class="star${on ? ' on' : ''}" aria-hidden="true"><use href="#i-star"/></svg>`, stars = n => [1, 2, 3].map(i => star(i <= n)).join('');
  const fit = (el, w, h) => { const d = Math.min(devicePixelRatio || 1, 2); el.width = Math.round(w * d); el.height = Math.round(h * d); const x = el.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return x; };
  const mmss = t => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

  /* ---------- 공정이 쓰는 도구 ---------- */
  const A = {
    sfx: Sound, hx: 180, pop(x, y, s, good) { G.pops.push({ x, y, s, good, t: 0 }); if (G.pops.length > 5) G.pops.shift(); }, shake(n) { if (!calm.matches) G.shake = Math.max(G.shake, n); },
    chip(x, y, col) { G.chips.push({ x, y, vx: rnd(-50, 50), vy: rnd(-60, 30), col, t: 0 }); },
    tray(opts, pick) { const T = $('#tray'); T.hidden = !opts; T.innerHTML = ''; if (!opts) { cv.focus({ preventScroll: true }); return; } opts.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<canvas></canvas>${o[0]}mm<br>${COIL[o[1]][0]}`; b.setAttribute('aria-label', `${i + 1}번 ${COIL[o[1]][0]} ${o[0]}mm 스프링`); b.onclick = () => pick(i); T.append(b); const w = b.clientWidth - 4, x = fit(b.firstChild, w, w / 1.15), r = 7 + o[0] * 1.15; x.translate(w / 2, w / 2.3); const s = w / 92; x.scale(s, s); Art.coil(x, -22, 11, 0, r, 0, 4, COIL[o[1]][1], false, 4); Art.coil(x, -22, 11, 0, r, 0, 4, COIL[o[1]][1], true, 4); }); },
    trayBad(i) { const b = $('#tray').children[i]; if (b) b.disabled = true; }
  };

  /* ---------- 첫 화면 ---------- */
  function home() {
    G.mode = 'home'; G.step = null; $('#tray').hidden = true; $('#work').hidden = true; $('#home').hidden = false; close(); const next = STAGES.findIndex((_, i) => open(i) && !save.stars[i]), go = $('#go'), ni = next < 0 ? 9 : next;
    go.textContent = next < 0 ? '무한 마감 도전하기' : cleared() ? `${ni + 1}번 주문 받기` : '첫 주문 받기'; go.onclick = () => next < 0 ? intro('e') : intro(ni);
    const L = $('#shelf'); L.innerHTML = ''; const paint = [];
    STAGES.forEach((s, i) => { const li = document.createElement('li'), ok = open(i), n = save.stars[i] || 0, j = s.jobs[s.jobs.length - 1]; li.innerHTML = `<button class="slot" type="button" data-id="${i}"${ok ? '' : ' disabled'} aria-label="${i + 1}단계 ${s.title}, ${ok ? n ? `별 ${n}개` : '도전 가능' : '잠김'}"><canvas></canvas><b>${i + 1}. ${s.title}</b><span>${ok ? stars(n) : '<svg><use href="#i-lock"/></svg>'}</span></button>`; L.append(li); li.firstChild.onclick = () => intro(i); paint.push([li.querySelector('canvas'), (x, w, h) => { x.translate(w / 2 + (n ? 4 : 0), h / 2); const [a, b] = SIZE[j.size], k = Math.min(w * .8 / a, h * .86 / b); x.rotate([-.03, .025, -.015, .03][i % 4]); if (n) Art.book(x, j.cover, k, j.coil, { thick: thick(j) }); else if (ok) { x.fillStyle = '#0003'; x.fillRect(-a * k / 2 + 6, -b * k / 2 + 8, a * k, b * k); for (let q = 4; q >= 0; q--) { x.save(); x.rotate((q % 2 ? 1 : -1) * q * .022); if (q) { x.fillStyle = q % 2 ? '#e2e7e4' : '#fff'; x.fillRect(-a * k / 2, -b * k / 2, a * k, b * k); } else x.drawImage(Art.cover(j.cover), -a * k / 2, -b * k / 2, a * k, b * k); x.restore(); } } else Art.bundle(x, j.cover, k); }]); });
    const more = [['endless', '무한 마감', save.stars[2] ? save.endless.best ? `최고 ${save.endless.best}권` : '도전하기' : '3단계 뒤 열림', !!save.stars[2], (x, w, h) => { x.translate(w / 2, h * .9); const cs = Object.keys(COVER_SIZE); for (let i = 0; i < 9; i++) { const o = Math.sin(i * 2.3) * w * .05; x.fillStyle = '#0003'; x.fillRect(-w * .37 + o + 3, -h * .085 * (i + 1) + 3, w * .74, h * .075); x.fillStyle = save.stars[2] ? COVER_EDGE(cs[i]) : i % 2 ? '#8fb0a5' : '#a9c4bb'; x.fillRect(-w * .37 + o, -h * .085 * (i + 1), w * .74, h * .078); x.fillStyle = '#ffffffcc'; x.fillRect(-w * .37 + o, -h * .085 * (i + 1) + h * .018, w * .74, h * .042); x.fillStyle = '#0002'; x.fillRect(-w * .37 + o, -h * .085 * (i + 1) + h * .038, w * .74, 1); } }, () => intro('e')],
      ['cert', '상장 받기', cleared() ? `별 ${starSum()} / 30` : '1단계 뒤 열림', !!cleared(), (x, w, h) => { x.translate(w / 2, h / 2); x.rotate(.03); const a = w * .72, b = h * .84; x.fillStyle = '#0003'; x.fillRect(-a / 2 + 5, -b / 2 + 7, a, b); x.fillStyle = cleared() ? '#fff' : '#b9ccc4'; x.fillRect(-a / 2, -b / 2, a, b); x.strokeStyle = INK.k; x.lineWidth = 1.5; x.strokeRect(-a / 2 + 6, -b / 2 + 6, a - 12, b - 12); Art.text(x, '상장', 0, -b * .15, a * .3, INK.k, 'center'); x.fillStyle = '#9aa5a1'; for (let i = 0; i < 3; i++) x.fillRect(-a * .3, -b * .02 + i * b * .08, a * (i === 2 ? .36 : .6), 3); x.strokeStyle = '#d8232a'; x.lineWidth = 3; x.strokeRect(a * .12, b * .22, a * .2, a * .2); }, cert]];
    for (const [id, t, sub, ok, fn, act] of more) { const li = document.createElement('li'); li.innerHTML = `<button class="slot" type="button" id="${id}"${ok ? '' : ' disabled'}><canvas></canvas><b>${t}</b><span>${sub}</span></button>`; L.append(li); li.firstChild.onclick = act; paint.push([li.querySelector('canvas'), fn]); }
    for (const [el, fn] of paint) { const w = el.clientWidth, h = el.clientHeight; if (w) fn(fit(el, w, h), w, h); }
  }

  /* ---------- 대화상자 ---------- */
  let back = null;
  function dialog(html, cls = '') { back = back || document.activeElement; const s = $('#sheet'); s.className = cls; s.innerHTML = html; $('#veil').hidden = false; $('#veil').scrollTop = 0; ($('#home').inert = true, $('#work').inert = true); s.focus({ preventScroll: true }); s.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { Sound.ui(); ACT[b.dataset.a](); }); return s; }
  function close() { $('#veil').hidden = true; $('#home').inert = $('#work').inert = false; if (back && back.isConnected && back.offsetParent) back.focus({ preventScroll: true }); back = null; }
  const btn = (a, t, m) => `<button class="btn${m ? ' main' : ''}" type="button" data-a="${a}">${t}</button>`;
  const ACT = { begin: () => begin(), home, again: () => { close(); begin(); }, next: () => intro(G.si + 1), endless: () => intro('e'), cert, close, resume: () => { close(); G.mode = G.was || 'play'; cv.focus({ preventScroll: true }); }, down: download };
  const specRows = j => [['규격', SIZE_NAME[j.size]], ['매수', `${j.sheets}매`], ['재단', `${j.cuts.length}면${j.cuts.some(q => q[1] === 'ruler') ? ' (눈금)' : ''}`], ['스프링', `<i style="background:${COIL[j.coil][1]}"></i>${COIL[j.coil][0]}`]];
  const face = (id, mood) => { const f = $('#sheet .face canvas'); if (f) { const x = fit(f, 84, 84); x.scale(.84, .84); People.draw(x, id, mood, 1); } };
  function intro(i) {
    if (i === 'e') { G.endless = true; dialog(`<h2 id="sheetTitle">무한 마감</h2><div class="face"><canvas></canvas><p>손님이 끝없이 와요. 갈수록 두껍고, 까다롭고, 급합니다. 세 권을 망치면 오늘 영업 끝.</p></div><dl id="spec2"><dt>최고 기록</dt><dd>${save.endless.best}권</dd><dt>최고 매출</dt><dd>${save.endless.money.toLocaleString('ko')}원</dd></dl><div class="row">${btn('begin', '가게 문 열기', 1)}${btn('home', '돌아가기')}</div>`); face('chief', 0); return; }
    G.endless = false; G.si = i; const s = STAGES[i], T = Math.round(s.jobs.reduce((a, j) => a + estimate(j), 0) * s.slack);
    dialog(`<h2 id="sheetTitle">${i + 1}. ${s.title}</h2><div class="face"><canvas></canvas><p>${s.line}</p></div><dl id="spec2">${(s.jobs.length > 1 ? [['주문', `${s.jobs.length}권`], ['매수', s.jobs.map(j => j.sheets + '매').join(' + ')], ['재단 허용 오차', `${s.jobs[0].tol}mm`]] : [...specRows(s.jobs[0]), ['재단 허용 오차', `${s.jobs[0].tol}mm`]]).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}<dt>마감까지</dt><dd>${mmss(T)}</dd></dl><div class="row">${btn('begin', '작업 시작', 1)}${btn('home', '돌아가기')}</div>`); face(s.who, 0);
  }

  /* ---------- 진행 ---------- */
  function begin() {
    back = null; down = false; close(); $('#home').hidden = true; $('#work').hidden = false; G.pops = []; G.chips = []; G.log = []; G.mood = 0; G.ji = 0; G.lives = 3; G.money = 0; G.count = 0; G.t = 0; $('#till').hidden = !G.endless; $('.slip').scrollTop = 0;
    if (G.endless) nextOrder(); else { const s = STAGES[G.si]; G.jobs = s.jobs; G.guest = s.who; $('#who').textContent = s.name; $('#say').textContent = s.line; G.time = G.total = Math.round(s.jobs.reduce((a, j) => a + estimate(j), 0) * s.slack); startJob(s.jobs[0]); } resize();
  }
  function nextOrder() { const o = endlessOrder(G.count + 3 - G.lives); G.guest = o.who; $('#who').textContent = `${o.name} · ${G.count + 4 - G.lives}번째 손님`; $('#say').textContent = o.line; G.time = G.total = o.time; Sound.bell(); till(); startJob(o.job); }
  function till() { $('#cash').textContent = G.money.toLocaleString('ko') + '원'; $('#lives').innerHTML = [0, 1, 2].map(i => `<i class="${i < G.lives ? '' : 'off'}"></i>`).join(''); $('#lives').setAttribute('aria-label', `남은 기회 ${G.lives}번`); }
  function startJob(j) { G.job = j; G.marks = []; G.mood = 0; lastTick = 0; const many = !G.endless && G.jobs.length > 1; $('#spec').innerHTML = (many ? [['주문', `${G.ji + 1} / ${G.jobs.length}권째`]] : []).concat(specRows(j)).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); G.mode = 'play'; setStep(0); }
  function setStep(k) { G.k = k; $('#tray').hidden = true; G.step = new STEP[k](G.job, A); G.idle = 0; chips(); hud(); cv.focus({ preventScroll: true }); if (G.step.start) G.step.start(); }
  function chips() { $('#chips').innerHTML = ['정렬', '재단', '타공', '스프링'].map((n, i) => `<li class="${i < G.marks.length ? G.marks[i].score >= PASS ? 'ok' : 'bad' : i === G.k ? 'now' : ''}"${i === G.k ? ' aria-current="step"' : ''}>${n}${i < G.marks.length ? ' ' + G.marks[i].score : ''}</li>`).join(''); }
  let hs = '', ks = '', as = '', cs = '', gt = 0;
  function hud() {
    const s = G.step; if (s) { if (s.hint !== hs) $('#hint').textContent = hs = s.hint; if (s.keys !== ks) $('#keys').textContent = ks = s.keys; const a = s.act ? s.act.label : ''; if (a !== as) { const b = $('#act'); b.hidden = !a; if (a) b.textContent = a; as = a; } }
    const t = mmss(G.time); if (t !== cs) { $('#clock').innerHTML = `<span>${t}</span>`; cs = t; } $('#fill').style.transform = `scaleX(${clamp(G.time / G.total, 0, 1)})`; $('#work').classList.toggle('late', G.time < 10.5);
  }
  const total = m => Math.round(m.reduce((a, q, i) => a + q.score * W8[i], 0));
  function jobDone() { const sc = total(G.marks); G.log.push({ job: G.job, marks: G.marks, score: sc }); G.mode = 'react'; G.rt = 0; G.step = null; $('#act').hidden = true; as = ''; const ok = sc >= PASS; G.mood = ok ? 1 : -1; ok ? Sound.chime() : Sound.fail(); if (ok) save.books++; $('#hint').textContent = hs = ok ? `${sc}점, 책이 완성됐어요!` : `${sc}점, 이건 못 드리겠어요.`; $('#keys').textContent = ks = ''; if (G.endless) { if (ok) { G.count++; const pay = Math.round((2500 + G.job.sheets * 45 + G.job.cuts.length * 500) * (sc / 80) / 100) * 100 + (G.time > G.total * .35 ? 500 : 0); G.money += pay; A.pop(0, -150, `+${pay.toLocaleString('ko')}원`, 1); } else G.lives--; till(); } store(); }
  function late() { down = false; G.mode = 'react'; G.rt = 0; G.late = true; G.step = null; $('#tray').hidden = true; $('#act').hidden = true; as = ''; G.mood = -1; Sound.fail(); $('#hint').textContent = hs = '마감이 지났어요.'; $('#keys').textContent = ks = ''; if (G.endless) { G.lives--; till(); } }
  function afterReact() { const was = G.late; G.late = false; if (G.endless) return G.lives > 0 ? nextOrder() : endlessEnd(); if (was) return fail('마감이 지났어요', '문서함이 닫혔습니다. 다음엔 정렬을 짧게, 재단을 침착하게 해 보세요.'); if (G.ji + 1 < G.jobs.length) { G.ji++; startJob(G.jobs[G.ji]); } else result(); }
  function merged() { return ['정렬', '재단', '타공', '스프링'].map((n, i) => { const all = G.log.map(l => l.marks[i]), w = all.reduce((a, b) => b.score < a.score ? b : a); return { name: n, score: Math.round(all.reduce((a, b) => a + b.score, 0) / all.length), note: w.note, err: Math.max(...all.map(q => q.err || 0)) }; }); }
  const marksHTML = m => `<ul class="marks">${m.map(q => `<li><b>${q.name}</b><span>${q.note}</span><b>${q.score}</b></li>`).join('')}</ul>`;
  let showT = 0, showJob = null, showErr = 0;
  function showBook(j, err) { showJob = j; showErr = err; showT = 0; }
  function result() {
    const m = merged(), sc = Math.round(G.log.reduce((a, l) => a + l.score, 0) / G.log.length), worst = Math.min(...G.log.map(l => l.score)), s = STAGES[G.si]; if (sc < PASS || worst < PASS) return fail('다시 만들어야 해요', s.bad, m, sc);
    const n = sc >= THREE ? 3 : sc >= TWO ? 2 : 1, first = !save.stars[G.si]; save.stars[G.si] = Math.max(save.stars[G.si] || 0, n); save.score[G.si] = Math.max(save.score[G.si] || 0, sc); store(); G.mode = 'result'; const lastOne = G.si === 9;
    const need = n < 3 ? `별 ${n + 1}개까지 ${(n === 1 ? TWO : THREE) - sc}점` : '흠잡을 데 없는 제본';
    dialog(`<h2 id="sheetTitle">${lastOne && first ? '모두 졸업했어요!' : '제본 완료'}</h2><div class="done"><canvas id="show"></canvas><div><div class="stars" role="img" aria-label="별 ${n}개">${[1, 2, 3].map(i => `<svg class="${i <= n ? 'on' : ''}"><use href="#i-star"/></svg>`).join('')}</div><p class="big">${sc}점<small>${need}</small></p><p>${s.ok}</p></div></div>${marksHTML(m)}<div class="row">${lastOne ? btn('cert', '상장 받기', 1) : btn('next', '다음 주문', 1)}${btn('again', '다시 만들기')}${btn('home', '작업대로')}</div>`, 'good');
    for (let i = 0; i < n; i++) setTimeout(() => Sound.star(i), 220 * i + 120); showBook(G.job, m[1].err);
  }
  function fail(t, line, m, sc) { G.mode = 'result'; dialog(`<h2 id="sheetTitle">${t}</h2><div class="face"><canvas></canvas><p>${line}</p></div>${m ? `<p class="big">${sc}점<small>합격은 권마다 ${PASS}점부터</small></p>${marksHTML(m)}` : ''}<div class="row">${btn('again', '바로 다시 하기', 1)}${btn('home', '작업대로')}</div>`, 'bad'); face(G.guest, -1); }
  function endlessEnd() { G.mode = 'result'; const rec = G.count > save.endless.best; save.endless.best = Math.max(save.endless.best, G.count); save.endless.money = Math.max(save.endless.money, G.money); store(); dialog(`<h2 id="sheetTitle">${rec ? '새 기록!' : '오늘 영업 끝'}</h2><div class="face"><canvas></canvas><p>${G.count ? `${G.count}권을 마감에 맞췄어요. 손끝에 종이 냄새가 뱄습니다.` : '첫 손님부터 만만치 않았네요. 한 권만 더 해 볼까요?'}</p></div><dl id="spec2"><dt>완성</dt><dd>${G.count}권</dd><dt>매출</dt><dd>${G.money.toLocaleString('ko')}원</dd><dt>최고 기록</dt><dd>${save.endless.best}권</dd></dl><div class="row">${btn('again', '바로 다시 열기', 1)}${btn('cert', '상장 받기')}${btn('home', '작업대로')}</div>`, rec ? 'good' : ''); face(G.guest, G.count ? 1 : 0); if (rec) Sound.chime(); }
  function pause() { if (G.mode !== 'play' && G.mode !== 'react') return; G.was = G.mode; G.mode = 'pause'; if (G.step) G.step.up(); down = false; dialog(`<h2 id="sheetTitle">잠시 멈춤</h2><p style="margin:10px 0 16px">시계도 함께 멈췄어요. 종이는 그대로 있습니다.</p><div class="row">${btn('resume', '계속하기', 1)}${btn('again', '처음부터')}${btn('home', '작업대로')}</div>`); }
  function cert() {
    if (!cleared() && !save.endless.best) return; G.mode = 'cert'; const s = dialog(`<h2 id="sheetTitle">제본소 상장</h2><canvas id="certView" role="img" aria-label="상장 미리보기"></canvas><label>상장에 넣을 이름<input id="nm" maxlength="14" autocomplete="off" placeholder="이름 없는 사장님"></label><div class="row">${btn('down', '이미지로 저장', 1)}${btn('home', '작업대로')}</div>`, 'good'); const i = $('#nm'), v = $('#certView'); i.value = save.name; const paint = () => drawCert(v, save, i.value); paint(); i.oninput = () => { save.name = i.value.slice(0, 14); store(); paint(); };
  }
  function download() { $('#certView').toBlob(b => { if (!b) return; const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = '동네-인쇄-제본소-상장.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }, 'image/png'); }

  /* ---------- 입력 ---------- */
  let down = false, pid = null; const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - cw / 2) / S, (e.clientY - r.top - ch / 2) / S]; };
  cv.addEventListener('pointerdown', e => { if (e.button || down || G.mode !== 'play' || !G.step) return; down = true; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch { } G.idle = 0; G.step.down(...pt(e)); });
  cv.addEventListener('pointermove', e => { if (down && e.pointerId === pid && G.step && G.mode === 'play') { G.idle = 0; G.step.move(...pt(e)); } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, e => { if (!down || e.pointerId !== pid) return; down = false; if (G.step) G.step.up(); });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  $('#act').onclick = () => { if (G.mode === 'play' && G.step && G.step.press) { G.step.press(); cv.focus({ preventScroll: true }); } }; $('#pause').onclick = pause;
  const GAME = /^(Arrow|Space$|Enter$|KeyX$|Digit[1-4]$|Numpad[1-4]$)/;
  addEventListener('keydown', e => {
    if (e.code === 'Escape') { if (G.mode === 'play' || G.mode === 'react') pause(); else if (G.mode === 'pause') ACT.resume(); else if (!$('#veil').hidden) home(); return; }
    if (!$('#veil').hidden) { if (e.key === 'Tab') { const f = [...$('#sheet').querySelectorAll('button,input')], i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } return; }
    if (G.mode !== 'play' || !G.step || !GAME.test(e.code) || e.ctrlKey || e.metaKey || e.altKey) return; const b = e.target.closest && e.target.closest('button'); if (b && b.id !== 'act' && (e.code === 'Space' || e.code === 'Enter')) return; e.preventDefault(); if (e.repeat) return; G.idle = 0; G.step.key(e.code, true);
  });
  addEventListener('keyup', e => { if (G.step && GAME.test(e.code)) { if (e.target.id === 'act') e.preventDefault(); G.step.key(e.code, false); } });
  addEventListener('blur', () => { if (G.mode === 'play') pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  const paintMute = () => document.querySelectorAll('.sound').forEach(b => { b.querySelector('use').setAttribute('href', save.mute ? '#i-off' : '#i-on'); b.setAttribute('aria-label', save.mute ? '소리 켜기' : '소리 끄기'); b.setAttribute('aria-pressed', save.mute); });
  document.querySelectorAll('.sound').forEach(b => b.onclick = () => { save.mute = !save.mute; Sound.mute(save.mute); store(); paintMute(); if (!save.mute) Sound.ui(); });

  /* ---------- 그리기 ---------- */
  function resize() { const r = cv.getBoundingClientRect(); if (r.width) { dpr = Math.min(devicePixelRatio || 1, 2); cw = r.width; ch = r.height; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); S = Math.min(cw / 360, ch / 430); A.hx = cw / 2 / S; const g = gv.getBoundingClientRect(); gv.width = g.width * dpr; gv.height = g.height * dpr; } }
  function draw() {
    const V = { x0: -cw / 2 / S - 6, x1: cw / 2 / S + 6, y0: -ch / 2 / S - 6, y1: ch / 2 / S + 6 }, sh = G.shake; c.setTransform(dpr * S, 0, 0, dpr * S, dpr * (cw / 2 + rnd(-sh, sh) * .6), dpr * (ch / 2 + rnd(-sh, sh))); c.imageSmoothingQuality = 'high';
    if (G.step) { G.step.draw(c, V); const g = G.step.ghost; if (g && G.idle > 1.6) { const q = (G.idle - 1.6) % 1.7 / 1.7, u = clamp(q * 1.5 - .15, 0, 1) * (g.length - 1), i = Math.min(g.length - 2, Math.floor(u)), f = ease(u - i), x = lerp(g[i][0], g[i + 1][0], f), y = lerp(g[i][1], g[i + 1][1], f); c.globalAlpha = q < .1 ? q * 10 : q > .85 ? (1 - q) / .15 : 1; Art.dot(c, x, y, 17, '#ffffff66'); c.beginPath(); c.arc(x, y, 17 + (g[0][0] === g[1][0] && g[0][1] === g[1][1] ? q * 14 : 0), 0, TAU); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1; } }
    else if (G.job) { Art.mat(c, V.x0, V.y0, V.x1, V.y1); const [w, h] = SIZE[G.job.size], k = Math.min(230 / w, 280 / h), q = easeOut(Math.min(1, G.rt / .4)); c.save(); c.translate(0, lerp(240, 0, q)); c.rotate(lerp(.3, G.mood < 0 ? .05 : -.03, q)); if (G.late) Art.bundle(c, G.job.cover, k); else Art.book(c, G.job.cover, k, G.job.coil, { thick: thick(G.job), err: G.marks[1] ? G.marks[1].err : 0, flip: G.mood > 0 && G.rt > .55 && G.rt < 1.15 ? Math.sin((G.rt - .55) / .6 * Math.PI) * .8 : 0 }); c.restore(); }
    for (const p of G.chips) { c.fillStyle = p.col; c.fillRect(p.x - 2, p.y - 2, 4, 4); }
    c.textAlign = 'center'; for (const p of G.pops) { const q = p.t / 1.1, z = p.t < .1 ? .7 + p.t * 3 : 1; c.save(); c.globalAlpha = q > .7 ? (1 - q) / .3 : 1; c.font = '700 17px "Print Text",sans-serif'; const w = c.measureText(p.s).width + 20; c.translate(clamp(p.x, -174 + w / 2, 174 - w / 2), Math.max(-198, p.y - easeOut(q) * 20)); c.scale(z, z); Art.box(c, -w / 2, -21, w, 30, 6, p.good ? INK.y : INK.k); Art.text(c, p.s, 0, 0, 17, p.good ? INK.k : '#fff', 'center', 'b'); c.restore(); }
    const gw = gv.width, gh = gv.height; if (gw) { const k = Math.max(gw, gh) / 100, wide = gw > gh * 1.2; gc.setTransform(1, 0, 0, 1, 0, 0); gc.fillStyle = People.P[G.guest].bg; gc.fillRect(0, 0, gw, gh); const s = wide ? gh / 100 : k; gc.setTransform(s, 0, 0, s, wide ? (gw - gh) / 2 : 0, 0); People.draw(gc, G.guest, G.mood || (G.time < 10.5 ? -1 : 0), gt); }
  }
  function tick(dt) {
    gt += dt; if (G.shake) G.shake = G.shake < .1 ? 0 : G.shake * Math.exp(-dt * 14); for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < 1.1); for (const p of G.chips) { p.t += dt; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } G.chips = G.chips.filter(p => p.t < .8);
    if (G.mode === 'play') { G.t += dt; G.idle += dt; G.time -= dt; if (G.time < 10 && Math.ceil(G.time) !== lastTick) { lastTick = Math.ceil(G.time); Sound.tick(); } G.step.update(dt); if (G.step.done) { const { name, score, note, err } = G.step; G.marks.push({ name, score, note, err }); down = false; if (G.k < 3) { setStep(G.k + 1); } else { chips(); jobDone(); } } else if (G.time <= 0) { G.time = 0; hud(); late(); } if (G.step) hud(); }
    else if (G.mode === 'react') { G.rt += dt; if (G.rt > (G.late ? 1 : 1.7)) afterReact(); }
  }
  let prev = 0; function frame(now) { const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; if (!G.manual) for (let n = Math.max(1, Math.ceil(dt / .02)), i = 0; i < n; i++) tick(dt / n); if (!$('#work').hidden) draw(); const sv = $('#show'); if (sv && showJob) { if (!sv.dataset.f) { fit(sv, sv.clientWidth, sv.clientHeight); sv.dataset.f = 1; } showT += dt; const x = sv.getContext('2d'), w = sv.clientWidth, h = sv.clientHeight, [a, b] = SIZE[showJob.size], q = showT % 3.2; x.clearRect(0, 0, w, h); x.save(); x.translate(w / 2 + 3, h / 2); Art.book(x, showJob.cover, Math.min((w - 22) / a, (h - 14) / b), showJob.coil, { thick: thick(showJob), err: showErr, flip: q > 1.6 && q < 2.4 && !calm.matches ? Math.sin((q - 1.6) / .8 * Math.PI) * .75 : 0 }); x.restore(); } requestAnimationFrame(frame); }
  let rz = 0; addEventListener('resize', () => { resize(); clearTimeout(rz); rz = setTimeout(() => { if (G.mode === 'home') home(); }, 120); });
  Sound.mute(save.mute); paintMute(); home(); const redo = () => { for (const k of Object.keys(COVER_SIZE)) Art.forget(k); if (G.mode === 'home') { const f = document.activeElement; home(); if (f && f.id && $('#' + f.id)) $('#' + f.id).focus(); } };
  if (document.fonts) Promise.all(['400 20px "Print Sign"', '500 20px "Print Text"', '700 20px "Print Text"'].map(f => document.fonts.load(f, '제본'))).then(redo, () => { });
  requestAnimationFrame(frame); if (location.hash === '#qa') window.qa = { G, A, tick, draw, save, S: () => S, scr: (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + cw / 2 + x * S, r.top + ch / 2 + y * S]; } };
})();
