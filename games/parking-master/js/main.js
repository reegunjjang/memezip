/* 화면 흐름, 입력, 그리기 */
(function () {
  'use strict';
  const PM = window.PM, A = PM.Art, S = PM.Snd, CAR = PM.CAR, $ = id => document.getElementById(id), B = document.body, TAU = Math.PI * 2;
  const bg = $('bg'), fx = $('fx'), bc = bg.getContext('2d', { alpha: false }), c = fx.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'parking-master-v1', RED = '#e23b2b';
  let sv = { stars: {}, best: {}, bill: 0, endless: {}, name: '', mute: false, back: true, guide: true };
  try { Object.assign(sv, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) {} };
  const starsAll = () => Object.values(sv.stars).reduce((a, b) => a + b, 0), open = id => id === 1 || !!sv.stars[id - 1], endlessOpen = () => !!sv.stars[3];
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const G = PM.game = { mode: 'title', W: null, st: PM.TITLE, E: null };
  let W = 0, H = 0, dpr = 1, cam = { x: 0, y: 0, k: 30 }, shake = 0, bub = [], dust = [], hint = false, hintUsed = false, beepT = 0, honkT = 0, sayT = 0, late = false, clock = 0, demo = null, raf = 0, last = 0, acc = 0, dark = null;

  // ── 화면 크기와 배경 ─────────────────────
  function layout() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    for (const v of [bg, fx]) { v.width = Math.round(W * dpr); v.height = Math.round(H * dpr); }
    const [w, h] = G.st.play, land = W > H; let t = 0, b = H, l = 0, r = W;
    if (G.st === PM.TITLE) { cam.k = Math.min(W / 11, H / (land ? 19 : 22)); cam.x = W / 2 - 5.5 * cam.k; cam.y = land ? 0 : Math.max(0, (H - 24 * cam.k) * .2); }
    else {
      if (!land) { t = $('hud').offsetHeight; b = H - $('dash').offsetHeight; document.documentElement.style.setProperty('--dh', $('dash').offsetHeight + 'px'); document.documentElement.style.setProperty('--hh', t + 'px'); }
      else { l = W < 1000 ? $('hud').offsetWidth * .5 : 0; r = W - l * .3; }
      cam.k = Math.min((r - l) / w, (b - t) / h); cam.x = l + (r - l - w * cam.k) / 2; cam.y = t + (b - t - h * cam.k) / 2;
    }
    bg.style.translate = fx.style.translate = '';
    paintBg();
  }
  function paintBg() {
    const k = cam.k, V = { x0: -cam.x / k, y0: -cam.y / k, x1: (W - cam.x) / k, y1: (H - cam.y) / k };
    bc.setTransform(k * dpr, 0, 0, k * dpr, cam.x * dpr, cam.y * dpr); A.scene(bc, G.st, V, k * dpr);
    if (G.st === PM.TITLE) { const h1 = A.roadText(bc, 'K-주차의', 4.35, 3.35, 6.5, 1.85, '#f6f5ee', 11); A.roadText(bc, '신', 4.35, 3.35 + h1 / 2 + 2.35, 4.6, 1.02, '#f2c230', 12); }
    dark = null;
  }

  // ── 진행 ──────────────────────────────
  function screen(n) { B.dataset.screen = n; B.dataset.play = G.mode === 'play' || ['pause', 'result'].includes(n) ? '1' : '0'; }
  function load(st) {
    G.st = st; G.W = new PM.World(st); bub = []; dust = []; hint = false; hintUsed = false; late = false; honkT = 0; sayT = 2; acc = 0; clearInput();
    $('bHint').setAttribute('aria-pressed', 'false'); $('bHint').hidden = !!st.endless;
    $('hNo').textContent = st.endless ? '∞' : st.id; $('hName').textContent = st.name; $('hSub').textContent = st.sub; $('hPar').textContent = st.endless ? '남은 시간' : `목표 ${st.par}초`;
    $('tip').textContent = st.tip; $('tip').classList.toggle('gone', !st.tip); $('tip').classList.toggle('up', !!st.road); $('tip').classList.toggle('hi', st.obs.some(o => o.neutral)); $('push').hidden = !st.obs.some(o => o.neutral);
    if (document.activeElement) document.activeElement.blur(); hudDents(); layout(); S.rain(st.rain);
  }
  function play(id) { S.init(); G.E = null; G.mode = 'play'; screen('play'); load(PM.STAGES[id - 1]); }
  function endless() {
    if (!endlessOpen()) { home(false); return; }
    S.init(); G.E = { n: 0, score: 0, time: 60, scr: 0, bill: 0, seed: (Math.random() * 1e9) | 0, one: 0 }; G.mode = 'play'; screen('play'); nextEndless();
  }
  function nextEndless() { const E = G.E, st = PM.gen(E.n, PM.mulberry(E.seed + E.n * 7919)); load(st); G.W.scr = E.scr; hudDents(); if (E.n === 0) { $('tip').textContent = '60초에서 시작. 한 대 넣을 때마다 시간이 늘어납니다.'; $('tip').classList.remove('gone'); } }
  function retry() { S.click(); G.E ? endless() : play(G.st.id); }
  function home(map) { S.hush(); G.mode = map ? 'map' : 'title'; G.E = null; if (map) { drawMap(); } else { G.st = PM.TITLE; G.W = null; bub = []; startDemo(); $('bEndless0').disabled = !endlessOpen(); $('bEndless0').textContent = endlessOpen() ? '무한 모드' : '무한 모드 (3단계 후)'; } screen(map ? 'map' : 'title'); if (!map) layout(); }
  function pause() { if (G.mode !== 'play' || G.W.done) return; G.mode = 'pause'; S.hush(); clearInput(); $('oBack').checked = sv.back; $('oGuide').checked = sv.guide; $('oSnd').checked = !sv.mute; screen('pause'); $('bGo').focus({ preventScroll: true }); }
  function resume() { G.mode = 'play'; screen('play'); S.rain(G.st.rain); last = 0; if (document.activeElement) document.activeElement.blur(); }

  const star = '<path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5L7 14.3 1.8 9.3l7.1-.9z"/>';
  const starsHTML = n => `<span class="st" role="img" aria-label="별 ${n}개">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'y' : ''}">${star}</svg>`).join('')}</span>`;
  const headline = g => g === 0 ? '한 방에 넣었습니다' : g <= 2 ? '깔끔하게 들어갔습니다' : g <= 5 ? '들어가긴 했습니다' : `${g + 1}번 만에 넣었습니다`;
  function comment(w, st) {
    if (w.scr) return `옆에서 다 봤습니다. 수리비 ${PM.won(w.bill)} 나왔습니다.`;
    if (w.gears === 0) return '관리소장님이 박수를 쳤습니다.';
    if (w.t > st.par) return '뒤차는 이미 시동을 껐습니다.';
    const m = Math.min(w.ss.left, w.ss.right); if (m < .12) return '조수석은 창문으로 내리셔야 합니다.';
    if (w.ss.deg < 1) return '자로 잰 듯 반듯합니다.';
    return pick(['내릴 때 문콕 조심하세요.', '전화번호판 꺼내 두세요.', '이제 시동 끄고 한숨 쉬세요.']);
  }
  function parked() {
    const w = G.W, st = G.st; S.stamp(); S.engine(0, 0, false);
    if (G.E) {
      const E = G.E, clean = w.scr === E.scr; E.bill += w.bill; E.scr = w.scr; E.n++; if (w.gears === 0) E.one++;
      const add = Math.max(11, Math.round(26 - E.n * 1.2)) + (w.gears === 0 ? 5 : 0); E.time += add; E.score += 100 + (clean ? 50 : 0) + Math.max(0, 5 - w.gears) * 20;
      say(st.slot.x, st.slot.y - 1.4, `${headline(w.gears).replace(' 넣었습니다', '!').replace('깔끔하게 들어갔습니다', '깔끔!').replace('들어가긴 했습니다', '통과!')} +${add}초`, 1.4, 1); S.win(2);
      setTimeout(() => { if (G.E === E && G.mode === 'play') nextEndless(); else if (G.E === E && G.mode === 'pause') E.pend = true; }, 1000); return;
    }
    const inTime = w.t <= st.par && !hintUsed, n = 1 + (w.scr === 0) + inTime, old = sv.best[st.id];
    sv.stars[st.id] = Math.max(sv.stars[st.id] || 0, n); sv.bill += w.bill; const rec = !old || w.t < old.t;
    sv.best[st.id] = { t: Math.min(w.t, old ? old.t : 1e9), g: Math.min(w.gears, old ? old.g : 1e9), s: Math.min(w.scr, old ? old.s : 9) };
    const nq = w.obs.find(o => o.neutral), f2 = v => Math.round(v * 100) / 100, step = Math.ceil(w.path.length / 160);
    sv.shot = { id: st.id, pose: [f2(w.s.x), f2(w.s.y), Math.round(w.s.a * 1e3) / 1e3], path: w.path.filter((p, i) => i % step === 0 || i === w.path.length - 1).map(p => p.map(f2)), t: w.t, g: w.gears, dents: w.dents.map(d => d.map(f2)), n: nq ? f2(nq.x) : null }; save();
    const lastOne = st.id === PM.STAGES.length, cm = v => Math.max(0, Math.round(v * 100));
    setTimeout(() => {
      if (G.W !== w) return; S.win(n); G.mode = 'result';
      $('ticket').className = 'ticket'; $('ticket').innerHTML = `<div class="top"><span>${st.id}단계 ${st.name}</span>${starsHTML(n)}</div><h2 id="rH">${lastOne ? '골목을 접수했습니다' : headline(w.gears)}</h2><p class="say">${lastOne && !w.scr ? '이제 어디든 넣을 수 있습니다. 면허증을 받아 가세요.' : comment(w, st)}</p>
        <dl><dt>긁은 횟수</dt><dd class="${w.scr ? 'no' : 'ok'}">${w.scr ? w.scr + '번' : '무사고'}</dd><dt>걸린 시간</dt><dd class="${inTime ? 'ok' : 'no'}">${w.t.toFixed(1)}초 / 목표 ${st.par}초${rec && old ? ' (신기록)' : ''}</dd>${hintUsed ? '<dt>모범 경로</dt><dd class="no">봤으니 시간 별은 없음</dd>' : ''}<dt>전후진 바꾸기</dt><dd>${w.gears}번</dd><dt>좌우 여유</dt><dd>${cm(w.ss.left)}cm, ${cm(w.ss.right)}cm</dd><dt>삐뚤어진 각도</dt><dd>${w.ss.deg.toFixed(1)}도</dd></dl>
        <div class="btns"><button type="button" class="sign" data-a="${lastOne ? 'lic' : 'next'}">${lastOne ? '면허증 받기' : '다음 칸으로'}</button><button type="button" class="line" data-a="re">다시</button><button type="button" class="line" data-a="map">목록</button>${lastOne ? '' : '<button type="button" class="line" data-a="lic">면허증</button>'}</div>`;
      screen('result'); $('ticket').querySelector('.sign').focus({ preventScroll: true });
      if (H >= W) { const free = H - $('ticket').offsetHeight - 26, sy = cam.y + st.slot.y * cam.k, d = Math.min(0, free * .56 - sy); bg.style.translate = fx.style.translate = `0 ${Math.round(d)}px`; }
    }, 850);
  }
  function fail(why) {
    const w = G.W, st = G.st, E = G.E; if (G.mode !== 'play') return; G.mode = 'result'; w.done = true; S.hush(); S.lose(); clearInput();
    let h, p, dl;
    if (E) {
      E.bill += w.bill; sv.bill += E.bill; const o = sv.endless, rec = E.score > (o.score || 0); sv.endless = { n: Math.max(E.n, o.n || 0), score: Math.max(E.score, o.score || 0) };
      h = why === 'time' ? '골목이 막혔습니다' : '보험사가 출동했습니다'; p = E.n ? `${E.n}대를 연속으로 넣었습니다.${rec ? ' 최고 기록입니다.' : ''}` : '한 대도 못 넣었습니다. 마트부터 다시 가시죠.';
      dl = `<dt>점수</dt><dd>${E.score.toLocaleString()}점</dd><dt>한 방에 넣은 차</dt><dd>${E.one}대</dd><dt>최고 기록</dt><dd>${sv.endless.n}대, ${sv.endless.score.toLocaleString()}점</dd><dt>수리비</dt><dd>${PM.won(E.bill)}</dd>`;
    } else { sv.bill += w.bill; h = why === 'time' ? '뒤차 운전자가 내렸습니다' : '세 번 긁었습니다'; p = why === 'time' ? '걸어오고 있습니다. 일단 자리를 피하세요.' : '차는 두고 명함만 꽂고 가세요.'; dl = `<dt>수리비 청구액</dt><dd>${PM.won(w.bill)}</dd><dt>버틴 시간</dt><dd>${w.t.toFixed(1)}초</dd><dt>전후진 바꾸기</dt><dd>${w.gears}번</dd>`; }
    save(); $('ticket').className = 'ticket bad'; $('ticket').innerHTML = `<div class="top"><span>${E ? '무한 모드' : st.id + '단계 ' + st.name}</span><span>주차 실패 안내</span></div><h2 id="rH">${h}</h2><p class="say">${p}</p><dl>${dl}</dl><div class="btns"><button type="button" class="sign" data-a="re">다시 도전</button>${E ? '' : '<button type="button" class="line" data-a="hint">모범 경로 보고 하기</button>'}<button type="button" class="line" data-a="map">목록</button>${E ? '<button type="button" class="line" data-a="lic">면허증</button>' : ''}</div>`;
    setTimeout(() => { if (G.mode === 'result' && G.W === w) { screen('result'); $('ticket').querySelector('.sign').focus({ preventScroll: true }); } }, 550);
  }
  $('ticket').addEventListener('click', e => { const a = e.target.dataset && e.target.dataset.a; if (!a) return; if (a === 're') retry(); else { S.click(); if (a === 'next') play(G.st.id + 1); else if (a === 'map') home(true); else if (a === 'lic') license('map'); else if (a === 'hint') { play(G.st.id); toggleHint(); } } });

  function drawMap() {
    if (!drawMap.pics) { const mk = v => { const k = document.createElement('canvas'); k.width = v ? 200 : 440; k.height = v ? 440 : 200; const x = k.getContext('2d'); x.translate(k.width / 2, k.height / 2); x.scale(95, 95); A.car(x, { x: 0, y: 0, l: CAR.L, w: CAR.W, a: v ? -Math.PI / 2 : 0, col: RED, me: true }); return `url(${k.toDataURL()})`; }, cn = () => { const k = document.createElement('canvas'); k.width = k.height = 120; const x = k.getContext('2d'); x.translate(60, 60); x.scale(150, 150); for (const [f, r] of [['#d8481f', 0], ['#f06a2f', .24], ['#fff', .17], ['#f06a2f', .11], ['#c23c17', .04]]) { x.fillStyle = f; if (!r) { A.rr(x, -.3, -.3, .6, .6, .06); x.fill(); } else { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); } } return `url(${k.toDataURL()})`; }; drawMap.pics = { h: mk(0), v: mk(1), c: cn() }; }
    const P = drawMap.pics, now = PM.STAGES.find(s => !sv.stars[s.id] && open(s.id)); $('mapStars').textContent = `별 ${starsAll()}/30`;
    $('slots').innerHTML = PM.STAGES.map(s => { const o = open(s.id), d = !!sv.stars[s.id]; return `<li><button type="button" class="spot${s === now ? ' now' : ''}" data-id="${s.id}" ${o ? '' : 'disabled'} aria-label="${s.id}단계 ${s.name}, ${s.sub}${o ? '' : ', 잠김'}"><b><i>${s.id}</i>${s.name}</b><span class="pic"></span>${o ? starsHTML(sv.stars[s.id] || 0) : ''}</button></li>`; }).join('');
    [...$('slots').querySelectorAll('.spot')].forEach((b, i) => { const id = i + 1, p = b.querySelector('.pic'), d = !!sv.stars[id]; p.style.setProperty('--pic', d ? P.h : open(id) ? 'none' : P.c); p.style.setProperty('--picv', d ? P.v : open(id) ? 'none' : P.c); if (!open(id)) p.style.backgroundSize = 'auto 46px'; });
    $('bEndless').disabled = !endlessOpen(); $('bEndless').textContent = endlessOpen() ? (sv.endless.n ? `무한 모드 (최고 ${sv.endless.n}대)` : '무한 모드') : '무한 모드 (3단계 후)';
  }
  $('slots').addEventListener('click', e => { const b = e.target.closest('.spot'); if (b && !b.disabled) { S.init(); S.click(); play(+b.dataset.id); } });

  // ── 면허증 ─────────────────────────────
  let licFrom = 'title', licCv = null, nT = 0;
  function license(from) { S.init(); S.hush(); licFrom = from; G.mode = 'license'; $('nick').value = sv.name; $('licMsg').textContent = ''; $('bShare').hidden = !(navigator.canShare && navigator.share); screen('license'); renderLic(); }
  function renderLic() { document.fonts.ready.then(() => { licCv = PM.drawCard(sv); $('licImg').src = licCv.toDataURL('image/png'); }); }
  $('nick').addEventListener('input', () => { sv.name = $('nick').value.trim().slice(0, 10); save(); clearTimeout(nT); nT = setTimeout(renderLic, 250); });
  const blob = () => { clearTimeout(nT); licCv = PM.drawCard(sv); const b = atob(licCv.toDataURL('image/png').split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: 'image/png' }); };
  $('bSave').onclick = () => { S.click(); const b = blob(), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '주차면허증.png'; B.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); $('licMsg').textContent = '면허증을 저장했습니다.'; S.stamp(); };
  $('bShare').onclick = async () => { S.click(); const f = new File([blob()], 'parking-license.png', { type: 'image/png' }); try { if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'K-주차의 신', text: `내 주차 등급은 '${PM.grade(starsAll())}'` }); else $('licMsg').textContent = '이 브라우저는 이미지 공유를 못 합니다. 저장을 눌러 주세요.'; } catch (e) { if (e.name !== 'AbortError') $('licMsg').textContent = '공유하지 못했습니다. 저장을 눌러 주세요.'; } };
  $('bBack').onclick = () => { S.click(); home(licFrom === 'map'); };

  // ── 입력 ──────────────────────────────
  const keys = {}, ped = { fwd: 0, rev: 0, brake: 0 }, wh = { on: false, id: 0, val: 0, a: 0, latch: false, trip: 0 };
  function clearInput() { for (const k in keys) keys[k] = 0; for (const k in ped) ped[k] = 0; wh.on = false; wh.latch = false; document.querySelectorAll('.ped').forEach(b => b.classList.remove('on')); }
  const MAPK = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'b' };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' && e.target.type === 'text') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (G.mode === 'play') {
      const k = MAPK[e.code]; if (k) { e.preventDefault(); if (!keys[k]) keys[k] = 1; if (k === 'l' || k === 'r') wh.latch = false; return; }
      if (e.repeat) return;
      if (e.code === 'KeyQ') shove(-1); else if (e.code === 'KeyE') shove(1); else if (e.code === 'KeyH') toggleHint(); else if (e.code === 'KeyR') retry(); else if (e.code === 'KeyF') horn(); else if (e.code === 'KeyP' || e.code === 'Escape') pause();
    } else if (G.mode === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); unpause(); }
    if (e.code === 'KeyM' && !e.repeat) toggleMute();
  });
  addEventListener('keyup', e => { const k = MAPK[e.code]; if (k) keys[k] = 0; });
  addEventListener('blur', clearInput); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  document.addEventListener('contextmenu', e => { if (e.target.closest && !e.target.closest('#licImg,#nick')) e.preventDefault(); });
  document.querySelectorAll('.ped').forEach(b => { const p = b.dataset.p; b.addEventListener('pointerdown', e => { e.preventDefault(); S.init(); try { b.setPointerCapture(e.pointerId); } catch (x) {} ped[p] = 1; b.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { ped[p] = 0; b.classList.remove('on'); }); });
  const wheel = $('wheel'), LOCK = 150 * PM.D, wAng = e => { const r = wheel.getBoundingClientRect(); return [Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2), Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / r.width]; };
  wheel.addEventListener('pointerdown', e => { if (wh.on || !G.W) return; e.preventDefault(); S.init(); try { wheel.setPointerCapture(e.pointerId); } catch (x) {} const q = wAng(e); wh.on = true; wh.id = e.pointerId; wh.a = q[0]; wh.val = G.W.s.steer / CAR.MAX; wh.trip = 0; wh.mid = q[1] < .17; });
  wheel.addEventListener('pointermove', e => { if (!wh.on || e.pointerId !== wh.id) return; const q = wAng(e); if (q[1] < .07) return; const d = PM.norm(q[0] - wh.a); wh.a = q[0]; wh.trip += Math.abs(d); if (wh.mid && wh.trip < .5) return; wh.val = Math.max(-1, Math.min(1, wh.val + d / LOCK)); });
  const wUp = e => { if (!wh.on || e.pointerId !== wh.id) return; wh.on = false; if (wh.mid && wh.trip < .5 && e.type === 'pointerup') horn(); wh.latch = e.pointerType === 'mouse'; };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) wheel.addEventListener(n, wUp);
  wheel.addEventListener('dblclick', () => { wh.latch = false; });
  function horn() { S.horn(.3, true); if (G.mode === 'play') say(...PM.center(G.W.s), '빵!', .7, 2); if (Math.random() < .5) setTimeout(() => npc(pick(['조용히 좀 하세요!', '애 깨요!', '누구 차예요?'])), 500); }
  function shove(d) { const o = G.W && G.W.obs.find(q => q.neutral); if (o && G.mode === 'play' && G.W.push(o, d)) { S.push(); say(o.x, o.y - .6, pick(['영차!', '으쌰!', '왜 이렇게 무거워']), .8, 2); } }
  $('push').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { shove(+b.dataset.d); b.blur(); } });
  fx.addEventListener('pointerdown', e => { if (G.mode !== 'play') return; S.init(); const x = (e.clientX - cam.x) / cam.k, y = (e.clientY - cam.y) / cam.k, o = G.W.obs.find(q => q.neutral); if (o && Math.abs(x - o.x) < 2.7 && Math.abs(y - o.y) < 1.4) shove(x < o.x ? 1 : -1); const L = G.W.obs.find(q => q.locked); if (L && Math.abs(x - L.x) < 2.5 && Math.abs(y - L.y) < 1.2) say(L.x, L.y - .6, '사이드가 채워져 있습니다', 1.5, 2); });
  function toggleHint() { if (G.mode !== 'play' || G.E) return; hint = !hint; if (hint) { hintUsed = true; if (!G.st.route) G.st.route = route(PM.GUIDE[G.st.id], G.st); } $('bHint').setAttribute('aria-pressed', hint); S.click(); }
  function toggleMute(v) { sv.mute = v == null ? !sv.mute : v; save(); S.mute(sv.mute); B.classList.toggle('muted', sv.mute); $('bMute').setAttribute('aria-label', sv.mute ? '소리 켜기' : '소리 끄기'); $('oSnd').checked = !sv.mute; }
  function unpause() { S.click(); resume(); if (G.E && G.E.pend) { G.E.pend = false; nextEndless(); } }
  $('bHint').onclick = () => { toggleHint(); $('bHint').blur(); }; $('bMute').onclick = () => { S.init(); toggleMute(); $('bMute').blur(); }; $('bPause').onclick = pause;
  $('bGo').onclick = unpause; $('bRe').onclick = retry; $('bQuit').onclick = () => { S.click(); home(true); };
  $('oBack').onchange = e => { sv.back = e.target.checked; save(); }; $('oGuide').onchange = e => { sv.guide = e.target.checked; save(); }; $('oSnd').onchange = e => toggleMute(!e.target.checked);
  $('bStart').onclick = () => { S.init(); S.click(); if (!sv.stars[1]) play(1); else home(true); }; $('bHome').onclick = () => { S.click(); home(false); };
  $('bEndless').onclick = $('bEndless0').onclick = () => { S.init(); S.click(); endless(); }; $('bLic').onclick = () => { S.click(); license('map'); }; $('bLic0').onclick = () => license('title');
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layout, 80); });

  function input() {
    const f = keys.u || ped.fwd, r = keys.d || ped.rev, st = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
    return { gas: f && !r ? 1 : r && !f ? -1 : 0, brake: !!(keys.b || ped.brake), st, abs: wh.on ? wh.val : null, back: sv.back && !wh.latch };
  }

  // ── 말풍선 ─────────────────────────────
  function say(x, y, t, life, slot) { bub = bub.filter(b => b.s !== slot); bub.push({ x, y, t, life: life || 1.6, age: 0, s: slot || 0 }); }
  const NPC = { 1: [15.2, 6.7], 2: [15.4, 7.2], 3: [.7, 7.1], 4: [12.2, 10.6], 5: [.95, 6.4], 6: [8.55, 1.9], 7: [15.3, 9], 8: [1.6, 10.5], 9: [10, 7.6], 10: [8.5, 1.9] };
  function npcPos() { const p = NPC[G.st.id]; if (!p || !G.W) return null; const q = PM.center(G.W.s), dx = p[0] - q[0], dy = p[1] - q[1], d = Math.hypot(dx, dy) || 1, k = Math.max(0, 2.6 - d); return [p[0] + dx / d * k, p[1] + dy / d * k]; }
  function npc(t) { if (G.mode !== 'play' || !G.W) return; const p = npcPos() || PM.center(G.W.s); say(p[0], p[1] - .3, t, 1.7, 1); sayT = 2.4; }
  function hudDents() { const n = G.W ? G.W.scr : 0;[...$('hDents').children].forEach((d, i) => d.classList.toggle('x', i >= 3 - n)); $('hDents').setAttribute('aria-label', `남은 긁힘 기회 ${Math.max(0, 3 - n)}번`); }

  function events(w) {
    for (const [k, d] of w.ev.splice(0)) {
      if (k === 'scrape') { S.scrape(d.sp); shake = calm ? 0 : .3; hudDents(); say(d.x, d.y, `${pick(d.b.t)} ${PM.won(d.b.won)}`, 2, 2); for (let i = 0; i < 14; i++) dust.push({ x: d.x, y: d.y, vx: (Math.random() - .5) * 5, vy: (Math.random() - .5) * 5, t: .5, c: i % 3 ? '#ffd15c' : '#fff' }); if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate(60); } catch (e) {} if (w.scr >= 3) fail('scr'); else setTimeout(() => npc(pick(['어어어!!', '거기 차 있어요!', '소리 들었죠?'])), 350); }
      else if (k === 'parked') parked();
      else if (k === 'gear') { S.gear(); if (w.gears === 6) npc('핸들 반대로요, 반대로!'); else if (w.gears === 11) npc('제가 넣어 드릴까요?'); }
      else if (k === 'edge') say(...PM.center(w.s), '그쪽은 막혔습니다', 1.5, 2);
      else if (k === 'wrong') npc('앞코가 반대입니다. 돌려서 넣어 주세요');
      else if (k === 'bump') S.bump();
      else if (k === 'mopedIn') S.toot();
      else if (k === 'moped') { S.toot(); say(d.x, d.y, pick(['치킨 식어요!', '지나갈게요!', '빵빵!']), 1.2, 3); }
    }
  }
  function tick(dt) {
    const w = G.W, st = G.st, I = input(); let left = dt;
    while (left > 1e-6 && !w.done) { const h = Math.min(1 / 120, left); w.step(h, I); left -= h; } events(w); if (G.mode !== 'play') return;
    if (w.moved && w.t > .6) $('tip').classList.add('gone');
    S.engine(w.s.v, I.gas, !w.done); beepT -= dt; sayT -= dt; honkT -= dt;
    if (!w.done) {
      const n = w.near[0], rev = I.gas < 0 || w.s.v < -.05;
      if ((rev || n < .5) && n < 1.7 && Math.abs(w.s.v) > .03 && beepT <= 0) { S.beep(n < .35); beepT = n < .2 ? .09 : n < .35 ? .16 : n < .7 ? .28 : .5; }
      if (rev && sayT <= 0 && Math.abs(w.s.v) > .3) npc(n < .3 ? '스톱! 스톱!' : pick(['오라이~', '오라이 오라이~', '더 더 더~']));
      if (st.slope && !I.gas && !I.brake && w.s.v < -.5 && sayT <= 0) npc('밀린다! 브레이크!');
      if (G.E) { if (w.moved || G.E.n) G.E.time -= dt; if (G.E.time <= 0) { G.E.time = 0; fail('time'); } }
      else if (st.limit && w.t >= st.limit) fail('time');
      else if (w.t > st.par && honkT <= 0 && w.t < st.par + 32) { if (!late) { late = true; npc('뒤에 차 밀렸어요!'); } S.horn(.45); honkT = 5; }
    }
    // 윗줄
    const E = G.E, v = E ? E.time : w.t, q = E ? Math.min(1, E.time / 60) : Math.max(0, 1 - w.t / (st.limit || st.par)); $('hTime').textContent = v.toFixed(1); $('hBar').style.transform = `scaleX(${q})`; $('hBar').closest('.meter').dataset.l = q > .5 ? 0 : q > .2 ? 1 : 2;
    $('wheelG').setAttribute('transform', `rotate(${(w.s.steer / CAR.MAX * 150).toFixed(1)})`); $('wheel').setAttribute('aria-valuenow', Math.round(w.s.steer / CAR.MAX * 100));
  }

  // ── 그리기 ─────────────────────────────
  PM.trail = function (x, path, a) { x.lineCap = 'round'; x.lineJoin = 'round'; for (const s of [-1, 1]) { x.strokeStyle = `rgba(24,26,30,${.34 * a})`; x.lineWidth = .17; x.beginPath(); path.forEach((p, i) => { const X = p[0] - Math.sin(p[2]) * s * .72, Y = p[1] + Math.cos(p[2]) * s * .72; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); } };
  function route(seg, st) { const w = new PM.World(st), s = { x: w.s.x, y: w.s.y, a: w.s.a }, out = []; for (const [d, k, len] of seg) { const n = Math.round(len / .1); for (let i = 0; i < n; i++) { const e = d * .1, da = e / CAR.WB * Math.tan(k * CAR.MAX); s.x += Math.cos(s.a + da / 2) * e; s.y += Math.sin(s.a + da / 2) * e; s.a += da; out.push({ x: s.x, y: s.y, a: s.a, d, k }); } } return out; }
  function drawRoute(R) {
    let i = 0, n = 0; while (i < R.length) {
      let j = i; while (j < R.length && R[j].d === R[i].d) j++; const f = R[i].d > 0, off = CAR.C; c.strokeStyle = f ? '#fff' : '#ffb020'; c.lineWidth = .13; c.setLineDash([.32, .22]); c.beginPath(); for (let k = i; k < j; k++) { const X = R[k].x + Math.cos(R[k].a) * off, Y = R[k].y + Math.sin(R[k].a) * off; k > i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); c.setLineDash([]);
      const e = R[j - 1], q = PM.center(e); n++; c.save(); c.translate(q[0], q[1]); c.rotate(e.a); c.strokeStyle = f ? 'rgba(255,255,255,.85)' : 'rgba(255,176,32,.95)'; c.lineWidth = .07; A.rr(c, -CAR.L / 2, -CAR.W / 2, CAR.L, CAR.W, .4); c.stroke(); c.restore(); c.fillStyle = f ? '#fff' : '#ffb020'; c.beginPath(); c.arc(q[0], q[1], .42, 0, TAU); c.fill(); c.fillStyle = '#1b2026'; c.font = "400 .58px 'Do Hyeon'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, q[0], q[1] + .03); i = j;
    }
  }
  function drawSlot(w, sl) {
    const ss = w ? w.ss : null, ok = ss && ss.all && !ss.wrong; c.save(); c.translate(sl.x, sl.y); c.rotate(sl.a); const L = sl.l, Q = sl.w, p = .5 + .5 * Math.sin(clock * 3.4);
    c.fillStyle = ok ? 'rgba(52,190,120,.5)' : `rgba(40,128,255,${.34 + p * .12})`; c.fillRect(-L / 2, -Q / 2, L, Q); if (w && w.hold > 0) { c.fillStyle = 'rgba(80,235,150,.65)'; c.fillRect(-L / 2, -Q / 2, L * Math.min(1, w.hold / .9), Q); }
    c.strokeStyle = ok ? '#7dffb8' : '#fff'; c.lineWidth = .1; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(a * (L / 2 - .7), b * (Q / 2 - .05)); c.lineTo(a * (L / 2 - .05), b * (Q / 2 - .05)); c.lineTo(a * (L / 2 - .05), b * (Q / 2 - .6)); c.stroke(); }
    c.fillStyle = '#fff'; if (sl.face) { c.globalAlpha = .92; c.beginPath(); c.moveTo(L / 2 - .5, 0); c.lineTo(L / 2 - 1.35, -.62); c.lineTo(L / 2 - 1.35, -.22); c.lineTo(L / 2 - 2.1, -.22); c.lineTo(L / 2 - 2.1, .22); c.lineTo(L / 2 - 1.35, .22); c.lineTo(L / 2 - 1.35, .62); c.fill(); }
    c.rotate(-sl.a); c.font = "400 1.35px 'Do Hyeon'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 0, sl.face ? (Math.sin(sl.a) > 0 ? -1.1 : 1.1) : .06); c.restore();
  }
  function drawAim(w, I) {
    const s = w.s, d = I.gas || (s.v < -.05 ? -1 : s.v > .05 ? 1 : w.gasDir || 1), y = CAR.W / 2, x0 = d > 0 ? CAR.L - CAR.RO : -CAR.RO; let q = { x: s.x, y: s.y, a: s.a }; const P = [[], []];
    for (let i = 0; i <= 22; i++) { for (const k of [0, 1]) { const Y = k ? y : -y; P[k].push([q.x + Math.cos(q.a) * x0 - Math.sin(q.a) * Y, q.y + Math.sin(q.a) * x0 + Math.cos(q.a) * Y]); } const e = d * .15; q.x += Math.cos(q.a) * e; q.y += Math.sin(q.a) * e; q.a += e / CAR.WB * Math.tan(s.steer); }
    const cs = d < 0 ? ['#ff4a35', '#ffc52e', '#4fd48a'] : ['rgba(255,255,255,.95)', 'rgba(255,255,255,.7)', 'rgba(255,255,255,.4)']; c.lineCap = 'butt'; c.lineWidth = .085;
    [[0, 5], [5, 12], [12, 22]].forEach(([a, b], i) => { c.strokeStyle = cs[i]; c.beginPath(); for (const L of P) { c.moveTo(...L[a]); for (let j = a + 1; j <= b; j++) c.lineTo(...L[j]); } if (i) { c.moveTo(...P[0][b]); c.lineTo(...P[1][b]); } c.stroke(); });
  }
  function me(s, o) { const q = PM.center(s); A.car(c, Object.assign({ x: q[0], y: q[1], l: CAR.L, w: CAR.W, a: s.a, steer: s.steer || 0, col: RED, me: true }, o)); }
  function nightMask(w) {
    const q = 4; if (!dark) { dark = document.createElement('canvas'); dark.width = Math.ceil(W / q); dark.height = Math.ceil(H / q); } const x = dark.getContext('2d'), k = cam.k / q; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, dark.width, dark.height); x.fillStyle = 'rgba(10,16,34,.66)'; x.fillRect(0, 0, dark.width, dark.height); x.setTransform(k, 0, 0, k, cam.x / q, cam.y / q); x.globalCompositeOperation = 'destination-out';
    const glow = (a, b, r, al) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(0,0,0,${al})`); g.addColorStop(.45, `rgba(0,0,0,${al * .6})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };
    const beam = (a, b, r, len, al) => { x.save(); x.translate(a, b); x.rotate(r); const g = x.createLinearGradient(0, 0, len, 0); g.addColorStop(0, `rgba(0,0,0,${al})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -.6); x.lineTo(len, -2.8); x.lineTo(len, 2.8); x.lineTo(0, .6); x.fill(); x.restore(); };
    const s = w.s, f = CAR.L - CAR.RO; beam(s.x + Math.cos(s.a) * f, s.y + Math.sin(s.a) * f, s.a, 7, .85); glow(...PM.center(s), 3.6, .75); glow(s.x - Math.cos(s.a) * 2, s.y - Math.sin(s.a) * 2, 2.6, .5);
    const [a, b] = G.st.road; for (const [X, Y] of [[a - .6, 3], [a - .6, 14.6], [b + .6, 8.6], [b + .6, 19]]) glow(X, Y, 5, .72); glow(G.st.slot.x, G.st.slot.y, 3.6, .4);
    for (const m of w.mov) if (m.on) { beam(m.x, m.y, m.a, 5, .7); glow(m.x, m.y, 1.8, .7); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(dark, 0, 0, dark.width * q, dark.height * q);
    if (!calm) { c.strokeStyle = 'rgba(190,212,240,.34)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 70; i++) { const X = (i * 97.3 + clock * 60) % (W + 40) - 20, Y = (i * 61.7 + clock * (760 + i % 5 * 60)) % (H + 40) - 20; c.moveTo(X, Y); c.lineTo(X + 1.5, Y + 15); } c.stroke(); }
  }
  function bubbles(dt) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.font = "400 17px 'Do Hyeon'"; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const b of bub) { b.age += dt; const k = Math.min(1, b.age / .12), w = c.measureText(b.t).width + 22, x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, cam.x + b.x * cam.k)), top = W > H ? 24 : $('hud').offsetHeight + 24, y = Math.max(top, cam.y + b.y * cam.k - 26 - 6 * k), bad = b.s === 2; c.globalAlpha = Math.min(1, (b.life - b.age) / .2 + .01) * k; c.fillStyle = bad ? '#1b2026' : '#fff'; A.rr(c, x - w / 2, y - 16, w, 32, 8); c.fill(); c.beginPath(); const tx = Math.max(x - w / 2 + 14, Math.min(x + w / 2 - 14, cam.x + b.x * cam.k)); c.moveTo(tx - 7, y + 15); c.lineTo(tx, y + 24); c.lineTo(tx + 7, y + 15); c.fill(); c.fillStyle = bad ? '#fff' : '#191d22'; c.fillText(b.t, x, y + 1); c.globalAlpha = 1; }
    bub = bub.filter(b => b.age < b.life);
  }
  function startDemo() { const R = route(PM.GUIDE[0], PM.TITLE); demo = { R, t: 0, st: 0 }; }
  function drawTitle(dt) {
    const D = demo, R = D.R; drawSlot(null, PM.TITLE.slot); D.t += dt; let i = 0, t = calm ? 99 : D.t; // 방향 바꿀 때 잠깐 멈춤
    let T = 0; for (i = 0; i < R.length - 1; i++) { const ch = R[i + 1].d !== R[i].d; T += .055 + (ch ? .7 : 0); if (T > t) break; }
    const p = R[i], end = i >= R.length - 1; D.st += (p.k * CAR.MAX - D.st) * Math.min(1, dt * 7); PM.trail(c, R.slice(0, i + 1).filter((_, j) => j % 2 === 0).map(q => [q.x, q.y, q.a]), .8); me({ x: p.x, y: p.y, a: p.a, steer: end ? 0 : D.st }, { brakeOn: end, revOn: p.d < 0 && !end }); if (D.t > T + 3.2 && !calm) { D.t = 0; D.st = 0; }
  }
  function frame(ts) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, last ? (ts - last) / 1000 : .016); last = ts; clock += dt;
    if (G.mode === 'map' || G.mode === 'license') return;
    if (G.mode === 'play') tick(dt);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, fx.width, fx.height); shake = Math.max(0, shake - dt); const j = shake * 14, sx = (Math.random() - .5) * j, sy = (Math.random() - .5) * j; bg.style.transform = shake ? `translate(${sx}px,${sy}px)` : '';
    c.setTransform(cam.k * dpr, 0, 0, cam.k * dpr, (cam.x + sx) * dpr, (cam.y + sy) * dpr);
    if (G.st === PM.TITLE) { drawTitle(dt); return; }
    const w = G.W; if (!w) return; const I = input(); drawSlot(w, w.slot); PM.trail(c, w.path.concat([[w.s.x, w.s.y, w.s.a]]), .75); if (hint && G.st.route) drawRoute(G.st.route); if (sv.guide && !w.done) drawAim(w, I);
    for (const o of w.obs) if (o.neutral) A.car(c, o);
    const p = npcPos(); if (p) { const q = PM.center(w.s); A.person(c, p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]), clock); }
    me(w.s, { dents: w.dents, brakeOn: I.brake || !I.gas, revOn: I.gas < 0 || w.s.v < -.05, lamp: G.st.theme === 'night' }); for (const m of w.mov) if (m.on) A.moped(c, m, clock);
    if (!w.done && w.near[0] < 1) { const n = w.near, k = n[0] < .25 ? '#ff4a35' : n[0] < .55 ? '#ffc52e' : '#4fd48a', an = Math.atan2(n[2] - n[4], n[1] - n[3]); c.strokeStyle = k; c.lineWidth = .09; for (let i = 0; i < (n[0] < .25 ? 3 : n[0] < .55 ? 2 : 1); i++) { c.beginPath(); c.arc(n[3] - Math.cos(an) * .3, n[4] - Math.sin(an) * .3, .5 + i * .2, an - .7, an + .7); c.stroke(); } }
    for (const d of dust) { d.t -= dt; d.x += d.vx * dt; d.y += d.vy * dt; c.fillStyle = d.c; c.globalAlpha = Math.max(0, d.t * 2); c.fillRect(d.x - .05, d.y - .05, .1, .1); } c.globalAlpha = 1; dust = dust.filter(d => d.t > 0);
    if (G.st.theme === 'night') nightMask(w); bubbles(dt);
  }

  S.mute(sv.mute); B.classList.toggle('muted', sv.mute);
  Promise.race([document.fonts.load("400 40px 'Do Hyeon'", '주차'), new Promise(r => setTimeout(r, 2500))]).then(() => { home(false); raf = requestAnimationFrame(frame); G.ready = true; });
})();
