'use strict';
const $ = id => document.getElementById(id), body = document.body, KEY = 'bingsu-tower-v1', kr = n => Math.round(n).toLocaleString('ko-KR');
const Save = (() => {
  const base = () => ({ stars: Array(10).fill(0), best: Array(10).fill(0), bank: 0, ups: {}, inf: { money: 0, served: 0, time: 0 }, tot: { served: 0, S: 0, perfect: 0, tall: 0, falls: 0 }, nick: '', mute: false, seen: {} }); let d = base();
  try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && Array.isArray(r.stars)) { d = Object.assign(d, r); d.inf = Object.assign(base().inf, r.inf); d.tot = Object.assign(base().tot, r.tot); } } catch (e) { /* 저장 없음 */ }
  return { d, put() { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* 사생활 보호 모드 */ } } };
})();
const D = Save.d, starSum = () => D.stars.reduce((a, b) => a + b, 0), open = n => n === 1 || D.stars[n - 2] > 0, infOpen = () => D.stars[2] > 0, nextNo = () => { for (let n = 1; n <= 10; n++) if (!D.stars[n - 1]) return n; return 10; };
let sim = null, stage = STAGES[0], last = 0, acc = 0, holding = false, holdBy = '', keys = {}, dumpAt = 0, newsAt = 0, ending = 0, slipKey = '', demo = 0;

/* 작은 그림 */
const icon = (cv, w, h, fn) => { const d = Math.min(3, window.devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'); g.scale(d, d); fn(g); return cv; };
const topIcon = (g, k, w, h) => { const T = TOP[k], s = Math.min((w - 4) / (T.hw * 2 + 6), (h - 4) / ((k === 'milk' ? 30 : T.h) + 6)); g.save(); g.translate(w / 2, k === 'milk' ? h * 0.3 : h / 2 + T.h * s / 2); g.scale(s, s); PAINT[k](g); g.restore(); };
const thumbs = {}; const thumb = k => thumbs[k] || (thumbs[k] = icon(document.createElement('canvas'), 48, 32, g => topIcon(g, k, 48, 32)).toDataURL());
const learnIcon = (g, k, w, h) => {
  if (TOP[k]) return topIcon(g, k, w, h); g.translate(w / 2, h / 2);
  if (ICEC[k]) { const c = ICEC[k]; rr(g, -17, -17, 34, 34, 6); fs(g, c[0], C.ink, 2.4); g.fillStyle = c[1]; g.fillRect(-9, -13, 6, 26); g.fillStyle = c[2]; g.fillRect(3, -13, 5, 26); }
  else if (k === 'big') { g.translate(0, h / 2 - 2); const b = sample({ ice: 'milk', big: true, layers: ['pat'] }), s = h / 190; g.scale(s, s); drawBingsu(g, b, { lite: true }); }
  else if (k === 'freezer') { rr(g, -15, -21, 30, 42, 4); fs(g, '#f7fbfa', C.ink, 2.4); rr(g, -10, -11, 20, 27, 3); fs(g, '#bfe4ee', C.ink, 2); }
  else if (k === 'heat') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.628; g.moveTo(Math.cos(a) * 14, Math.sin(a) * 14); g.lineTo(Math.cos(a) * 19, Math.sin(a) * 19); } fs(g, 0, '#ff7a3d', 3); oval(g, 0, 0, 10, 10); fs(g, '#ff7a3d', C.ink, 2.4); }
  else if (k === 'truck') { const L = View.L; View.L = { winH: 90 }; g.scale(0.6, 0.6); g.translate(5, -58); View.truck(g, 0); View.L = L; }
  else { poly(g, [[4, -20], [-13, 4], [-2, 4], [-5, 20], [13, -5], [2, -5]]); fs(g, '#ffd23a', C.ink, 2.4); }
};

/* 화면 전환 */
function show(s) { body.dataset.screen = s; const hud = s === 'play' || s === 'pause' || s === 'intro' || s === 'result'; if (hud) body.dataset.hud = 1; else delete body.dataset.hud; layout(); if (s !== 'play') { release(); Snd.hush(); Snd.music(false); } if (s === 'title') titleUI(); if (s === 'stages') stagesUI(); if (s === 'shop') shopUI(); if (s === 'cert') certUI(); }
function layout() { const title = !body.dataset.hud; View.theme = title ? 0 : themeOf(stage); View.size(title); $('hall').style.setProperty('--win', View.L.winH + 'px'); }
const themeOf = s => s.endless ? 2 : s.no >= 9 ? 2 : s.no >= 5 ? 1 : 0;
function titleUI() { const n = nextNo(), all = D.stars[9] > 0; $('bGo').textContent = starSum() ? (all ? '대회 다시 나가기' : `${n}일째 문 열기`) : '문 열기'; $('bEnd').disabled = !infOpen(); $('bEnd').textContent = infOpen() ? '무한 빙수' : '무한 (3일째 뒤)'; }
const starsHTML = (n, m = 3) => Array.from({ length: m }, (_, i) => `<svg class="${i < n ? 'on' : ''}"><use href="#i-star"/></svg>`).join('');
function stagesUI() {
  $('stSum').textContent = `별 ${starSum()} / 30`; const b = $('board'); b.textContent = '';
  for (const s of STAGES) { const o = open(s.no), el = document.createElement('button'); el.className = 'dish' + (o && !D.stars[s.no - 1] ? ' now' : ''); el.disabled = !o; el.innerHTML = `<b>${s.no}</b><div><strong>${s.name}</strong><small>${o ? (D.best[s.no - 1] ? `최고 ${kr(D.best[s.no - 1])}원` : `목표 ${kr(s.goal)}원`) : `${s.no - 1}일째 목표를 채우면 열려요`}</small></div>${o ? `<div class="stars">${starsHTML(D.stars[s.no - 1])}</div>` : '<svg><use href="#i-lock"/></svg>'}`; el.onclick = () => { tap(); intro(s); }; b.append(el); }
  const el = document.createElement('button'); el.className = 'dish inf'; el.disabled = !infOpen(); el.innerHTML = `<b>끝없이</b><div><strong>무한 빙수</strong><small>${infOpen() ? (D.inf.money ? `최고 ${kr(D.inf.money)}원, ${D.inf.served}그릇` : '하트 다섯 개가 다 녹을 때까지') : '3일째 목표를 채우면 열려요'}</small></div>${infOpen() ? '' : '<svg><use href="#i-lock"/></svg>'}`; el.onclick = () => { tap(); intro(ENDLESS); }; b.append(el);
}
const upIcon = (g, k, lv) => { g.save(); if (k === 'bowl') { g.translate(52, 86); g.scale(0.42, 0.42); drawBowl(g, lv); } else if (k === 'motor') { g.translate(38, 88); g.scale(0.42, 0.42); drawMachine(g, { drop: 20, lv, ang: 0.4 }); } else if (k === 'hand') { g.translate(52, 34); g.beginPath(); g.moveTo(0, -34); g.lineTo(0, 0); fs(g, 0, C.ink, 4); g.beginPath(); g.moveTo(0, 4); g.lineTo(-30, 28); g.moveTo(0, 4); g.lineTo(30, 28); fs(g, 0, C.ink, 3); rr(g, -14, -10, 28, 18, 4); fs(g, '#f6b92b', C.ink, 2.4); g.save(); g.translate(0, 56); g.scale(0.8, 0.8); PAINT.inj(g); g.restore(); } else if (k === 'chair') { g.beginPath(); g.moveTo(52, 30); g.lineTo(52, 92); fs(g, 0, C.ink, 5); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(52, 10); const a = -44 + i * 22; g.quadraticCurveTo(52 + a * 0.8, 18, 52 + a, 44); g.quadraticCurveTo(52 + a + 11, 36, 52 + a + 22, 44); g.quadraticCurveTo(52 + (a + 22) * 0.8, 18, 52, 10); fs(g, i % 2 ? '#fffaf0' : C.red, C.ink, 2.2); } rr(g, 14, 70, 28, 7, 3); fs(g, '#2f9a8c', C.ink, 2.2); g.beginPath(); g.moveTo(18, 77); g.lineTo(14, 92); g.moveTo(38, 77); g.lineTo(42, 92); g.moveTo(16, 70); g.lineTo(12, 50); fs(g, 0, C.ink, 3.4); } else { g.translate(52, 52); g.rotate(-0.12); rr(g, -42, -26, 84, 52, 6); fs(g, '#ffe5a6', C.ink, 2.6); for (let i = 0; i < 10; i++) { oval(g, -30 + (i % 5) * 15, -8 + (i / 5 | 0) * 19, 6, 6); fs(g, i < 3 + lv * 2 ? C.red : '#fffaf0', C.ink, 1.8); } } g.restore(); };
function shopUI() {
  $('bank').textContent = `${kr(D.bank)}원`; const u = $('ups'); u.textContent = '';
  for (const k in UPS) { const U = UPS[k], lv = D.ups[k] || 0, li = document.createElement('li'), cost = U.cost[lv]; li.innerHTML = `<canvas></canvas><div><strong>${U.name}</strong><span class="lv">${[0, 1, 2].map(i => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span><p>${U.desc[Math.min(2, lv)]}</p></div>`; const b = document.createElement('button'); b.className = 'btn'; b.textContent = lv > 2 ? '다 갖췄어요' : `${kr(cost)}원`; b.disabled = lv > 2 || D.bank < cost; b.onclick = () => { if (D.bank < cost) return; D.bank -= cost; D.ups[k] = lv + 1; Save.put(); Snd.wake(); Snd.play('S'); shopUI(); }; li.append(b); icon(li.firstChild, 104, 104, g => upIcon(g, k, Math.min(3, lv + (lv < 3 ? 1 : 0)))); u.append(li); }
}
function intro(s) {
  stage = s; sim = null; show('intro'); $('inDay').textContent = s.endless ? '끝없는 영업' : `영업 ${s.no}일째`; $('inName').textContent = s.name; $('inNews').textContent = s.news; const ul = $('inLearn'); ul.textContent = '';
  for (const k of s.learn) { const li = document.createElement('li'), c = document.createElement('canvas'), t = document.createElement('div'); icon(c, 60, 44, g => learnIcon(g, k, 60, 44)); t.innerHTML = `<b>${LEARN[k][0]}</b><span>${LEARN[k][1]}</span>`; li.append(c, t); ul.append(li); }
  $('inGoal').textContent = s.endless ? (D.inf.money ? `최고 ${kr(D.inf.money)}원` : '첫 기록을 세워 보세요') : `목표 ${kr(s.goal)}원, ${s.time}초 영업`; prep();
}
/* 영업 준비 */
function prep() {
  sim = new Sim(stage, D.ups); View.lv = D.ups.bowl || 0; View.lvm = D.ups.motor || 0; View.fx = []; View.cam.m = 0; View.cam.jib = 0; View.heat = View.night = 0; View.tags.clear(); slipKey = ''; ending = 0; dumpAt = 0; acc = 0; $('news').hidden = $('coach').hidden = $('chain').hidden = true; $('news').className = '';
  $('hName').textContent = stage.endless ? '무한' : stage.no + '일째'; const bar = $('hBar'); bar.querySelectorAll('em').forEach(e => e.remove()); if (!stage.endless) for (const m of STAR) { const e = document.createElement('em'); e.style.left = Math.min(99, m / STAR[2] * 100) + '%'; if (m < STAR[2]) bar.append(e); }
  $('hHearts').innerHTML = Array(5).fill('<svg><use href="#i-heart"/></svg>').join(''); dock(); iceUI(); hud(true); slip();
}
function start() { if (!sim || sim.over || sim.t > 0) prep(); Snd.wake(); Snd.play('bell'); show('play'); Snd.music(true); last = 0; }
function dock() {
  const t = $('tray'); t.textContent = ''; for (const k of TOPS) { const has = stage.tops.includes(k), b = document.createElement('button'); b.className = 'top' + (has ? '' : ' none'); b.dataset.k = k; b.disabled = !has; b.setAttribute('aria-label', has ? TOP[k].name : '빈 통'); if (has) { b.innerHTML = `<canvas></canvas><span>${TOP[k].name}</span><kbd>${TOP[k].key}</kbd>`; const w = View.L.wide ? 92 : 66, h = View.L.wide ? 54 : 38; const c = icon(b.firstChild, w, h, g => topIcon(g, k, w, h)); c.style.aspectRatio = `${w}/${h}`; } t.append(b);
    b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); pickTop(k, 'tray'); }); b.addEventListener('click', e => { if (e.detail === 0) { pickTop(k, ''); } }); }
  $('bBox').disabled = !stage.freezer; $('boxT').textContent = stage.freezer ? '냉동고' : '4일째';
}
function iceUI() { const I = $('ices'), l = stage.ices; I.textContent = ''; I.hidden = !l; if (!l) return; l.forEach((k, i) => { const b = document.createElement('button'); b.className = 'icebtn'; b.dataset.k = k; b.innerHTML = `<i style="background:${ICEC[k][0]}"></i>${ICE[k].name}<kbd>${'ASD'[i]}</kbd>`; b.onclick = () => { if (sim) sim.setIce(k); }; I.append(b); }); }

/* 조작 */
function pickTop(k, by) { if (body.dataset.screen !== 'play' || !sim) return; Snd.wake(); if (k === 'milk' && sim.hang && sim.hang.k === 'milk') { sim.pouring(true); hold(by || 'key'); return; } const r = sim.pick(k); if (r === 'pick' && k === 'milk' && by) { sim.pouring(true); hold(by); } if (r === 'no') Snd.play('no'); }
const hold = by => { holding = true; holdBy = by; };
function release() { if (!holding) return; holding = false; if (sim) { sim.shave(false); sim.pouring(false); } }
function press(by, x) {
  if (!sim || body.dataset.screen !== 'play') return; Snd.wake(); const b = sim.bowl;
  if (!b.top) { hold(by); sim.shave(true); if (x !== undefined) sim.moveBowl((x - View.L.ox) / View.cam.s); return; }
  if (sim.hang && sim.hang.k === 'milk') { hold(by); sim.pouring(true); } else sim.drop();
}
const cv = $('cv'), rel = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  if (body.dataset.screen !== 'play' || e.button) return; e.preventDefault(); const [x, y] = rel(e), L = View.L;
  if (y < L.winH + 8) { let i = 0, m = 1e9; L.slot.forEach((s, j) => { const d = Math.abs(s - x); if (d < m) { m = d; i = j; } }); if (m < L.sp / 2 + 4) { Snd.wake(); if (sim.sel === i && done()) serve(); else if (sim.select(i)) Snd.play('tap'); } return; }
  try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 합성 이벤트 */ } press('cv', x);
});
cv.addEventListener('pointermove', e => { if (holding && holdBy === 'cv' && sim && !sim.bowl.top) sim.moveBowl((rel(e)[0] - View.L.ox) / View.cam.s); });
addEventListener('pointerup', () => { if (holdBy !== 'key') release(); }); addEventListener('pointercancel', release); addEventListener('blur', () => { keys = {}; release(); }); addEventListener('contextmenu', e => { if (e.target !== $('nick')) e.preventDefault(); });
const done = () => { const o = sim && sim.order, b = sim && sim.bowl; return !!(o && b.top && !sim.fall && b.stack.length === o.layers.length && b.stack.every((p, i) => p.k === o.layers[i])); };
function serve() { if (!sim || body.dataset.screen !== 'play') return; Snd.wake(); Snd.play('bell'); sim.serve(); }
function dump() { if (!sim || !sim.bowl.used) return Snd.play('no'); if (sim.bowl.stack.length > 1 && performance.now() - dumpAt > 1600) { dumpAt = performance.now(); $('bDump').classList.add('sure'); $('bDump').querySelector('span').textContent = '한 번 더!'; return Snd.play('tap'); } dumpAt = 0; unsure(); sim.dump(); }
const unsure = () => { $('bDump').classList.remove('sure'); $('bDump').querySelector('span').textContent = '버리기'; };
const btn = (id, f) => { $(id).onclick = e => { if (body.dataset.screen !== 'play') return; Snd.wake(); f(e); }; };
btn('bDump', dump); btn('bScoop', () => { if (!sim.scoop()) Snd.play('no'); }); btn('bBox', () => { if (!sim.freeze()) Snd.play('no'); }); $('bServe').onclick = serve;
const tap = () => { Snd.wake(); Snd.play('tap'); };
addEventListener('keydown', e => {
  if (e.target === $('nick')) return; const k = e.key, l = k.toLowerCase(), s = body.dataset.screen, c = e.code;
  if (c === 'KeyM' && !e.repeat) return mute(!D.mute); if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (s === 'play') {
    if (k === 'Escape' || c === 'KeyP') { e.preventDefault(); return pause(); }
    if (c === 'ArrowLeft' || c === 'ArrowRight') { keys[c] = 1; e.preventDefault(); return; }
    if (e.repeat) { if (c === 'Space' || k === 'Enter') e.preventDefault(); return; }
    if (c === 'Space') { e.preventDefault(); return press('key'); } if (k === 'Enter') { e.preventDefault(); return serve(); }
    const n = +k; if (n >= 1 && n <= 8) { return pickTop(TOPS[n - 1], TOPS[n - 1] === 'milk' ? 'key' : ''); }
    if (c === 'KeyZ') return void (sim.scoop() || Snd.play('no')); if (c === 'KeyX') return dump(); if (c === 'KeyC') return void (sim.freeze() || Snd.play('no'));
    const q = ['KeyQ', 'KeyW', 'KeyE'].indexOf(c); if (q >= 0) return void sim.select(q); const a = ['KeyA', 'KeyS', 'KeyD'].indexOf(c); if (a >= 0 && stage.ices && stage.ices[a]) return void sim.setIce(stage.ices[a]); return;
  }
  if (k === 'Escape') { if (s === 'pause') resume(); else if (s !== 'title' && s !== 'result') { tap(); show('title'); } }
  else if (k === 'Enter' && e.target === body) { const m = { title: 'bGo', intro: 'bStart', pause: 'bResume', result: 'bNext' }[s]; if (m) { e.preventDefault(); $(m).click(); } }
});
addEventListener('keyup', e => { delete keys[e.code]; if (holding && holdBy === 'key' && (e.code === 'Space' || e.key === '3')) release(); });
function pause() { if (body.dataset.screen !== 'play' || ending) return; show('pause'); $('bResume').focus({ preventScroll: true }); }
function resume() { Snd.wake(); show('play'); Snd.music(true); last = 0; }
function mute(m) { D.mute = m; Save.put(); Snd.mute(m); document.querySelectorAll('.bMute').forEach(b => { b.querySelector('use').setAttribute('href', m ? '#i-off' : '#i-on'); b.setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기'); }); }
$('bPause').onclick = pause; $('bResume').onclick = resume; $('bAgain').onclick = () => { prep(); start(); }; $('bQuit').onclick = () => { tap(); show(stage.endless ? 'title' : 'stages'); }; $('bStart').onclick = start;
$('bGo').onclick = () => { tap(); intro(STAGES[nextNo() - 1]); }; $('bEnd').onclick = () => { tap(); intro(ENDLESS); }; $('bRetry').onclick = () => { tap(); intro(stage); };
document.querySelectorAll('.bMute').forEach(b => b.onclick = () => { mute(!D.mute); Snd.wake(); }); document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { tap(); show(b.dataset.go); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (Snd.ac) Snd.ac.suspend().catch(() => {}); } else if (Snd.ac) Snd.ac.resume().catch(() => {}); });
addEventListener('resize', () => { layout(); if (body.dataset.hud && sim) { dock(); hud(true); } });

/* 영업 중 화면 글자 */
let hv = {};
const put = (id, v) => { if (hv[id] !== v) { hv[id] = v; $(id).textContent = v; } };
function hud(force) {
  if (force) hv = {}; const s = stage, t = s.endless ? sim.t : Math.max(0, s.time - sim.t); put('hTime', !s.endless && t <= 0 ? '마감' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`); put('hMoney', kr(sim.money) + '원'); put('hGoal', s.endless ? `${sim.stat.served}그릇` : View.L.wide ? `목표 ${kr(s.goal)}` : `/ ${s.goal / 10000}만`);
  const q = Math.min(1, s.endless ? sim.money / (D.inf.money || 400000) : sim.money / (s.goal * STAR[2])); if (hv.q !== q) { hv.q = q; $('hBar').firstChild.style.transform = `scaleX(${q})`; }
  if (hv.h !== sim.hearts) { hv.h = sim.hearts;[...$('hHearts').children].forEach((e, i) => e.setAttribute('class', i < sim.hearts ? '' : 'x')); $('hHearts').setAttribute('aria-label', `하트 ${sim.hearts}개`); }
  const ch = sim.chain > 1; $('chain').hidden = !ch; if (ch) put('chain', `명인 ${sim.chain}연속`);
  const rd = done(); if (hv.rd !== rd) { hv.rd = rd; $('bServe').classList.toggle('ready', rd); }
  const ip = !!stage.ices && !sim.bowl.used; if (hv.ip !== ip || hv.ik !== sim.iceKind) { hv.ip = ip; hv.ik = sim.iceKind; $('ices').hidden = !ip; for (const b of $('ices').children) b.classList.toggle('on', b.dataset.k === sim.iceKind); }
  const hk = sim.hang ? sim.hang.k : '', nx = !stage.endless && stage.no < 4 && !hk ? nextTop() : ''; if (hv.hk !== hk || hv.nx !== nx) { hv.hk = hk; hv.nx = nx; for (const b of $('tray').children) { b.classList.toggle('on', b.dataset.k === hk); b.classList.toggle('next', b.dataset.k === nx); } }
  if (hv.box !== sim.box) { hv.box = sim.box; $('bBox').classList.toggle('full', !!sim.box); if (stage.freezer) $('boxT').textContent = sim.box ? '꺼내기' : '냉동고'; if (sim.box) icon($('boxCv'), 48, 48, g => { const h = RIM + sim.box.places(0).topY + 16, q = Math.min(0.2, 46 / h); g.translate(24, 47); g.scale(q, q); drawBingsu(g, sim.box, { lite: true, lv: View.lv }); }); }
  if (dumpAt && performance.now() - dumpAt > 1600) { dumpAt = 0; unsure(); }
}
const wrongAt = () => { const o = sim.order; if (!o) return -1; return sim.bowl.stack.findIndex((p, i) => p.k !== o.layers[i]); };
const nextTop = () => { const o = sim.order, b = sim.bowl; if (!o || (!b.top && (!b.used || b.fill(o.big) < 0.92)) || wrongAt() >= 0) return ''; return o.layers[b.stack.length] || ''; };
function slip() {
  const o = sim.order, b = sim.bowl, k = o ? o.name + sim.sel + sim.cust[sim.sel].id + '|' + b.stack.map(p => p.k).join() + b.ice + b.top : ''; if (k === slipKey) return; slipKey = k; $('slip').hidden = !o; if (!o) return; $('slName').textContent = o.name; const ol = $('slList'); ol.textContent = '';
  const w = wrongAt(); for (let i = o.layers.length - 1; i >= 0; i--) { const li = document.createElement('li'), t = o.layers[i], on = b.stack[i]; li.className = on ? (on.k === t && (w < 0 || i < w) ? 'done' : 'bad') : i === b.stack.length && b.top && w < 0 ? 'next' : ''; li.innerHTML = `<img src="${thumb(t)}" alt=""><span>${TOP[t].name}</span>`; ol.append(li); }
  const li = document.createElement('li'); li.className = 'ice ' + (b.ice ? (b.ice === o.ice ? (b.top ? 'done' : 'next') : 'bad') : 'next'); li.innerHTML = `<i style="background:${ICEC[o.ice][0]}"></i><span>${ICE[o.ice].name}${o.big ? ' 곱빼기' : ''}</span>`; ol.append(li);
}
function coach() {
  const s = sim, b = s.bowl, o = s.order, n = stage.no, first = n === 1 && s.stat.served < 2; if (!o) return first && s.t > 0.5 && !s.cust.some(Boolean) && !s.closed ? (s.came ? '다음 손님을 기다리는 중' : '첫 손님이 오고 있어요') : '';
  if (!b.used) { if (stage.ices && s.iceKind !== o.ice) return `왼쪽에서 ${ICE[o.ice].name} 얼음을 고르세요`; if (s.dark) return '정전! 화면을 연타해서 깎으세요'; return first ? '화면을 꾹 누르면 얼음이 깎여요' : ''; }
  if (b.ice !== o.ice && !b.stack.length) return `이 손님은 ${ICE[o.ice].name} 얼음이에요`;
  if (!b.top) { if (s.dark) return '정전! 화면을 연타해서 깎으세요'; if (!first) return ''; return b.fill(o.big) < 0.92 ? '누른 채 좌우로 움직여 점선까지 채우세요' : `이제 ${TOP[o.layers[0]].name} 통을 누르세요`; }
  if (wrongAt() >= 0) return '주문과 다른 층이 있어요. 한 층 덜기!'; const h = s.hang, truck = s.event && s.event.k === 'truck' && s.event.on; if (truck && n) return '트럭이 지나갈 때까지 기다리세요';
  if (h && h.k === 'milk') return D.seen.milk > 3 ? '' : '꾹 눌러 붓다가 노란 눈금에서 떼세요'; if (h) return first ? '가운데로 올 때 화면을 톡!' : ''; if (done()) return first || !D.seen.serve ? '다 됐어요. 종 치고 내기!' : ''; if (first && !s.fall && o.layers[b.stack.length]) return `${TOP[o.layers[b.stack.length]].name} 통을 누르세요`;
  if (stage.freezer && !D.seen.box && s.cust.filter(c => c && c.state === 'wait').length > 1 && s.t > 20) return '급한 손님이 오면 냉동고에 잠깐 맡기세요'; return '';
}
const NEWS = { heat: '폭염 경보! 두 배로 녹습니다', truck: '덤프트럭 접근! 손을 멈추세요', dark: '두꺼비집이 불안합니다' };
const news = s => { const n = $('news'); n.hidden = true; void n.offsetWidth; n.textContent = s; n.hidden = false; newsAt = 1.9; };

function react(e) {
  View.on(e, sim); switch (e.k) {
    case 'pick': case 'release': case 'miss': case 'topple': case 'scoop': case 'dump': case 'refuse': case 'angry': case 'tamp': case 'crank': case 'melting': case 'come': Snd.play(e.k); break;
    case 'land': e.perf ? Snd.play('perfect', e.row) : Snd.play('land'); break; case 'milk': Snd.play(e.ok ? 'milk' : 'land'); D.seen.milk = (D.seen.milk || 0) + 1; break;
    case 'freeze': Snd.play('freeze'); D.seen.box = 1; break; case 'serve': Snd.play('pay'); if (e.j.g === 'S') Snd.play('S'); D.seen.serve = 1; break; case 'ice': case 'select': if (!e.auto) Snd.play('tap'); break;
    case 'needice': case 'nomilk': case 'full': case 'nobody': case 'notyet': Snd.play('no'); break; case 'warn': Snd.play('warn'); news(NEWS[e.e]); break; case 'event': if (e.e === 'dark') { Snd.play('off'); news('정전! 연타로 깎으세요'); } break; case 'calm': if (e.e === 'dark') news('불 들어왔습니다'); break; case 'close': if (sim.cust.some(Boolean)) news('마감! 남은 손님까지만'); break;
    case 'over': ending = 1.1; break;
  }
}
function finish() {
  const o = sim.over, s = sim.stat, n = stage.no; ending = 0; const T = D.tot; T.served += s.served; T.S += s.S; T.perfect += s.perfect; T.falls += s.falls; T.tall = Math.max(T.tall, s.tall);
  const earn = o.win ? sim.money : Math.round(sim.money / 200) * 100; D.bank += earn; let rec = false;
  if (stage.endless) { rec = sim.money > D.inf.money; if (rec) D.inf = { money: sim.money, served: s.served, time: Math.floor(sim.t) }; } else { rec = sim.money > D.best[n - 1] && D.best[n - 1] > 0; D.best[n - 1] = Math.max(D.best[n - 1], sim.money); D.stars[n - 1] = Math.max(D.stars[n - 1], o.stars); } Save.put();
  show('result'); $('reTop').textContent = stage.endless ? `${Math.floor(sim.t / 60)}분 ${Math.floor(sim.t % 60)}초 버텼습니다` : `영업 ${n}일째 ${o.win ? '장사 끝' : '아쉬운 마감'}`; $('reName').textContent = stage.endless ? (rec ? '새 기록!' : '하트가 다 녹았다') : o.win ? ['', '본전은 했다', '줄 서는 집', '골목의 전설'][o.stars] : '얼음만 남았다';
  $('reStars').innerHTML = stage.endless ? '' : starsHTML(o.stars);[...$('reStars').children].forEach((e, i) => { e.style.animationDelay = i * 0.22 + 0.15 + 's'; if (i < o.stars) setTimeout(() => { if (body.dataset.screen === 'result') Snd.play('star'); }, i * 220 + 170); }); $('reMoney').textContent = kr(sim.money) + '원';
  const need = o.stars < 3 && !stage.endless ? Math.ceil(stage.goal * STAR[o.stars] / 100) * 100 - sim.money : 0; $('reNote').textContent = o.win ? (rec && !stage.endless ? '최고 매출을 새로 썼어요. ' : '') + (need > 0 ? `별 하나 더까지 ${kr(need)}원` : stage.endless ? `탑 최고 ${s.tall}층` : '더 받을 별이 없습니다') : `${o.why}. 번 돈의 절반은 챙겼어요.`;
  $('reStat').innerHTML = [['낸 그릇', s.served], ['명인 그릇', s.S], ['딱! 비율', s.drops ? Math.round(s.perfect / s.drops * 100) + '%' : '0%'], ['최고 층수', s.tall + '층'], ['무너진 토핑', s.falls], ['팁', kr(s.tips)]].map(([a, b]) => `<div><dt>${a}</dt><dd class="num">${b}</dd></div>`).join('');
  const nx = $('bNext'); if (stage.endless) { nx.textContent = '한 판 더'; nx.onclick = () => { tap(); intro(ENDLESS); }; } else if (o.win && n < 10) { nx.textContent = `${n + 1}일째로`; nx.onclick = () => { tap(); intro(STAGES[n]); }; } else if (o.win) { nx.textContent = '인증서 받기'; nx.onclick = () => { tap(); show('cert'); }; } else { nx.textContent = '다시 도전'; nx.onclick = () => { tap(); intro(stage); }; } $('bRetry').hidden = !o.win || !!stage.endless; $('bNext').style.gridColumn = $('bRetry').hidden ? '1/-1' : ''; Snd.play(o.win ? 'win' : 'lose');
}

/* 인증서 */
const nick = () => $('nick').value.trim() || '이름 없는 빙수집', cardData = () => { const t = new Date(); return { nick: nick(), rank: rankOf(starSum()), stars: starSum(), served: D.tot.served, tall: D.tot.tall, perfect: D.tot.perfect, endless: D.inf.money, bowl: D.ups.bowl || 0, date: `${t.getFullYear()}. ${t.getMonth() + 1}. ${t.getDate()}.` }; };
let ceT = 0; function certDraw() { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { $('ceImg').src = Card.make(cardData()).toDataURL('image/png'); }); }
function certUI() { $('nick').value = D.nick; const s = starSum(), nx = RANKS.find(r => r[0] > s); $('ceSum').textContent = `별 ${s} / 30`; $('ceMsg').textContent = nx ? `별 ${nx[0] - s}개를 더 모으면 ‘${nx[1]}’` : '더 오를 곳이 없습니다'; certDraw(); }
$('nick').addEventListener('input', () => { D.nick = $('nick').value.trim(); Save.put(); clearTimeout(ceT); ceT = setTimeout(certDraw, 250); });
$('ceForm').addEventListener('submit', e => { e.preventDefault(); $('nick').blur(); Snd.wake(); const b = $('bSave'); b.disabled = true; document.fonts.ready.then(() => Card.make(cardData()).toBlob(f => { b.disabled = false; if (!f) { $('ceMsg').textContent = '그림을 만들지 못했어요. 다시 눌러 주세요.'; return; } const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = `빙수명인인증서_${nick().replace(/[\\/:*?"<>|\s]+/g, '_')}.png`; body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); $('ceMsg').textContent = '저장했어요. 골목에 자랑하세요.'; Snd.play('S'); }, 'image/png')); });

function frame(now) {
  const dt = last ? clamp((now - last) / 1000, 0, 0.1) : 0; last = now; const s = body.dataset.screen, title = !body.dataset.hud;
  if (s === 'play' && sim) {
    if (keys.ArrowLeft || keys.ArrowRight) sim.moveBowl(sim.bto + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 230 * dt);
    acc += dt; while (acc >= 1 / 60) { acc -= 1 / 60; sim.step(1 / 60); if (sim.ev.length) { const l = sim.ev; sim.ev = []; for (const e of l) react(e); } }
    hud(); slip(); const c = coach(); if (hv.co !== c) { hv.co = c; $('coach').textContent = c; $('coach').hidden = !c; } if (newsAt > 0 && (newsAt -= dt) <= 0) $('news').hidden = true;
    Snd.set('grind', sim.running ? (sim.dark ? 0.25 : 0.4) : 0); Snd.set('cic', View.heat > 0.3 ? 0.06 : 0.022); Snd.set('drip', sim.hang && sim.hang.k === 'milk' && sim.hang.on ? 0.3 : 0); Snd.set('rum', View.truckX >= 0 ? 0.9 : 0);
    if (ending) { ending -= dt; if (ending <= 0) { ending = 0; finish(); } }
  }
  if (s !== 'stages' && s !== 'shop' && s !== 'cert') View.draw(s === 'play' || title ? dt : 0, sim, { title, still: s !== 'play' }); requestAnimationFrame(frame);
}
View.init(cv); mute(D.mute); $('keys').innerHTML = [['Space', '깎기, 떨어뜨리기'], ['← →', '그릇 옮기기'], ['1~8', '토핑 집기'], ['Enter', '내기'], ['Q W E', '손님 고르기'], ['A S D', '얼음 고르기'], ['Z', '한 층 덜기'], ['X', '버리기'], ['C', '냉동고'], ['M', '소리']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
const boot = () => { show('title'); requestAnimationFrame(frame); }; if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load('20px Gasoek', '빙수'), document.fonts.load('700 20px Plex', '빙수'), document.fonts.load('600 20px Plex', '빙수')]), new Promise(r => setTimeout(r, 2500))]).then(boot, boot); else boot();
