'use strict';
(function () {
  const $ = id => document.getElementById(id), B = document.body, UP = DP.UP, A = DP.audio, SC = DP.scenes, fmt = DP.fmt;
  const pick = a => a[Math.floor(Math.random() * a.length)], store = { get(k) { try { return localStorage.getItem('dp-' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('dp-' + k, v); } catch (e) { /* 저장 못 해도 게임은 됩니다 */ } } };
  const small = matchMedia('(max-width: 860px)');
  const G = { pts: 0, earned: 0, clicks: 0, autos: 0, combo: 0, best: 0, lastClick: -9, own: new Set(), t: 0, sec: 0, bucket: 0, samples: [], more: 0, spins: 0, boost: 0, fast: false, done: 0, gauge: 0, phase: 'play', frenzy: false, fakes: 0, days: 1, betting: 0, spinning: false, idle: 0 };
  let calm = store.get('calm') !== null ? store.get('calm') === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches, muted = store.get('mute') === '1';
  const timers = { talk: 2, box: 3, chat: 0, don: 0, news: 0, hud: 0, more: 0, scene: 0, bot: 0, hype: 0 };
  const has = id => G.own.has(id);

  /* ---------- 경제 ---------- */
  const mult = () => (G.fast ? 2 : 1) * (G.boost > G.t ? 2 : 1), comboX = () => has('combo') ? 1 + Math.min(G.combo, 100) / 50 : 1;
  const base = () => UP.reduce((s, u) => s + (has(u.id) && u.c || 0), 1), perClick = () => Math.round(base() * comboX() * mult());
  const perSec = () => UP.reduce((s, u) => s + (has(u.id) && u.s || 0), 0) * mult() + (has('bot') ? base() * mult() * 8 : 0);
  const chunk = s => Math.round((perSec() + base() * mult() * 5) * s);
  function earn(n) { G.pts += n; G.earned += n; G.bucket += n; if (G.own.size === 16) G.done += n; }

  /* ---------- 클릭 ---------- */
  const btn = $('btn');
  function hit(x, y) {
    if (G.phase !== 'play') return;
    G.clicks++; G.combo = G.t - G.lastClick < 1.3 ? G.combo + 1 : 1; G.lastClick = G.t; G.best = Math.max(G.best, G.combo);
    const n = perClick(); earn(n); const top = btn.getBoundingClientRect().top; float('+' + fmt(n), x, top + 14); A.pop(has('combo') ? G.combo : 0);
    if (G.clicks === 1) { $('bar').hidden = false; $('leave').hidden = true; }
    if (!G.own.size && DP.FIRST_SAY[G.clicks]) say(DP.FIRST_SAY[G.clicks]);
    if (has('combo') && G.combo > 1) { const c = $('cbN'); c.textContent = G.combo; c.classList.toggle('k', G.combo > 999); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); $('cbX').textContent = '콤보 x' + comboX().toFixed(1); $('combo').classList.add('on'); if (G.combo % 50 === 0) { A.win(); float(G.combo + ' 콤보!', x, top - 60, 'big'); chat('와 ' + G.combo + '콤보', true); } }
    if (has('streak') && G.clicks % 30 === 0) { G.days++; $('stN').textContent = G.days + '일'; }
    timers.hype = Math.min(1, timers.hype + .12); hud();
  }
  btn.addEventListener('pointerdown', e => { if (e.button) return; const r = btn.getBoundingClientRect(); hit(e.clientX || r.left + r.width / 2, e.clientY || r.top); });
  btn.addEventListener('click', e => { if (e.detail === 0) { const r = btn.getBoundingClientRect(); hit(r.left + r.width / 2, r.top + 10); } });
  btn.addEventListener('keydown', e => { if (e.repeat) e.preventDefault(); });
  btn.addEventListener('contextmenu', e => e.preventDefault());

  function float(txt, x, y, cls) {
    const box = $('floats'); if (box.childElementCount > 22) box.firstChild.remove();
    const w = $('world').getBoundingClientRect(), el = document.createElement('span'); el.className = 'fl ' + (cls || ''); el.textContent = txt; box.append(el);
    const px = Math.max(8, Math.min(w.width - el.offsetWidth - 8, x - w.left - el.offsetWidth / 2 + (Math.random() - .5) * 110)), py = y - w.top - 24;
    el.animate([{ transform: `translate(${px}px,${py}px) scale(.7)`, opacity: 1 }, { transform: `translate(${px}px,${py - 34}px) scale(1.1)`, opacity: 1, offset: .3 }, { transform: `translate(${px}px,${py - (calm ? 40 : 100)}px)`, opacity: 0 }], { duration: cls ? 1300 : 800, easing: 'ease-out' }).onfinish = () => el.remove();
  }
  let sayT = 0; function say(s) { $('say').textContent = s; sayT = G.t; }

  /* ---------- 상점 ---------- */
  let shopKey = '';
  function shop() {
    if (!G.own.size && G.earned < 11) return;
    $('shop').hidden = false; $('shopN').textContent = G.own.size + '/16';
    const left = UP.filter(u => !has(u.id)).slice(0, 3), key = left.map(u => u.id).join();
    if (key !== shopKey) {
      shopKey = key; const L = $('shopList'); L.textContent = '';
      left.forEach((u, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'it'; b.dataset.id = u.id; const lock = i === 2;
        b.innerHTML = `<span class="ic"><svg><use href="#i-${u.id}"/></svg></span><span><b></b><small class="d"></small></span><span class="pr"><span></span><small></small></span><i></i>`;
        b.querySelector('b').textContent = lock ? '다음 자극' : u.n; b.querySelector('.d').textContent = lock ? '앞의 것을 먼저 해금하세요' : u.d; b.querySelector('.pr span').textContent = fmt(u.cost); b.querySelector('.pr small').textContent = lock ? '' : u.fx;
        if (lock) b.classList.add('lock'); b.onclick = () => buy(u, lock); L.append(b);
      });
      if (!left.length) { const p = document.createElement('p'); p.className = 'done'; p.textContent = '품절입니다. 세상의 자극을 전부 사셨습니다. 게이지가 다 찰 때까지 누르세요.'; L.append(p); }
      if (small.matches) L.scrollLeft = 0;
    }
    for (const b of $('shopList').querySelectorAll('.it')) { const u = UP.find(x => x.id === b.dataset.id), can = G.pts >= u.cost && !b.classList.contains('lock'); b.classList.toggle('can', can); b.setAttribute('aria-disabled', String(!can)); b.lastChild.style.transform = `scaleX(${Math.min(1, G.pts / u.cost)})`; }
  }
  function buy(u, lock) {
    if (G.phase !== 'play' || has(u.id)) return;
    if (lock) return say('순서가 있습니다. 중독에도 단계가 있거든요.');
    if (G.pts < u.cost) return say('도파민이 ' + fmt(Math.ceil(u.cost - G.pts)) + ' 모자랍니다. 더 누르세요.');
    G.pts -= u.cost; G.own.add(u.id); say(u.say); B.classList.add('has-' + u.id);
    if (u.id === 'sound') { $('btnMute').hidden = false; if (!muted) A.start(); }
    if (u.id === 'speed') { $('btnSpeed').hidden = false; setFast(true); }
    const tier = Math.ceil(G.own.size / 4); B.dataset.tier = tier; B.dataset.lv = tier;
    $('gauge').hidden = false; for (const [k, el] of [['badge', 'btnBadge'], ['streak', 'streak'], ['slime', 'phone'], ['subway', 'phBot'], ['chart', 'chart'], ['news', 'ticker'], ['wheel', 'wheel'], ['live', 'live'], ['chat', 'chat'], ['neon', 'neon']]) if (k === u.id) $(el).hidden = false;
    if (u.id === 'news') ticker(); if (u.id === 'wheel') SC.wheel($('cvWheel')); if (u.id === 'live') donate(); if (u.id === 'bot') hands();
    if (has('badge')) for (const m of document.querySelectorAll('.mod:not([hidden])')) if (!m.querySelector('.n-badge') && (m.id === 'phone' || m.id === 'chart' || m.id === 'chat')) { const s = document.createElement('span'); s.className = 'n-badge'; s.setAttribute('aria-hidden', 'true'); s.textContent = pick(['99+', '999+', '482']); m.style.position = 'relative'; m.append(s); }
    A.buy(); music(); timers.hype = 1; chat('방금 ' + u.n + ' 산 거 실화냐', true); hud(true);
  }
  const music = () => A.music(has('sound') ? Math.max(0, Math.ceil(G.own.size / 4) - (G.own.size < 5 ? 1 : 0)) : 0, G.fast);

  /* ---------- 화면 숫자 ---------- */
  function hud() {
    $('pts').textContent = fmt(G.pts); const ps = perSec(); $('rate').hidden = !ps; $('rate').textContent = '초당 +' + fmt(ps);
    const s = '+' + fmt(perClick()); if ($('btnN').textContent !== s) $('btnN').textContent = s;
    if (has('badge')) $('btnBadge').textContent = G.clicks > 999 ? '999+' : G.clicks;
    const n = G.own.size, nx = UP.find(u => !has(u.id)); G.gauge = Math.max(G.gauge, n < 16 ? n * 5 + 4 * Math.min(1, G.pts / nx.cost) * (n ? 1 : 0) : 80 + 20 * Math.min(1, G.done / DP.FINAL_EARN));
    const p = Math.floor(G.gauge + 1e-6); $('gPct').textContent = p + '%'; $('gFill').style.transform = `scaleX(${G.gauge / 100})`; $('gauge').setAttribute('aria-valuenow', p); $('gState').textContent = DP.STATES.filter(x => p >= x[0]).pop()[1];
    shop(); if (p >= 100 && !G.frenzy) frenzy();
  }
  function frenzy() { G.frenzy = true; B.classList.add('frenzy'); A.alarm(); say('폭주했습니다. 더 살 것도, 더 볼 것도 없습니다.'); chat('도파민 100% ㄷㄷㄷ', true); for (let i = 0; i < 3; i++) { talk(); box(); } timers.more = 5; }

  /* ---------- 까톡 / 택배 ---------- */
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }, icon = id => { const s = el('span', 'ic'); s.innerHTML = `<svg><use href="#${id}"/></svg>`; return s; };
  let lastTalk; function talk() {
    const L = $('toasts'), max = small.matches ? (innerHeight < 720 ? 1 : 2) : innerHeight < 780 ? 1 : innerHeight < 960 ? 2 : 3; while (L.childElementCount >= max) L.firstChild.remove(); G.fakes++;
    let t; do t = pick(DP.TALK); while (t === lastTalk); lastTalk = t; const [who, msg] = t, b = el('button', 'tst'), m = el('span'); b.type = 'button'; m.append(el('b', '', who + (msg[0] === '님' ? msg.slice(0, 1) : '')), el('span', '', msg[0] === '님' ? msg.slice(2) : msg)); b.append(icon('i-talk'), m, el('em', '', '지금'));
    b.onclick = e => { const n = chunk(3); earn(n); A.coin(); float('읽음 +' + fmt(n), e.clientX || innerWidth / 2, e.clientY || 120, 'blue'); b.remove(); }; L.append(b); A.talk(); setTimeout(() => b.remove(), 5200);
  }
  function box() {
    const L = $('popups'), max = small.matches ? (G.frenzy ? 2 : 1) : G.frenzy ? 4 : 2; if (L.childElementCount >= max) L.firstChild.remove(); G.fakes++;
    const [it, why] = pick(DP.BOX), d = el('div', 'parcel'), h = el('header', '', ''), p = el('p', '', it), r = el('div'), y = el('button', '', '받고 행복해지기'), n = el('button', '', pick(DP.BOX_NO));
    const ic = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), us = document.createElementNS('http://www.w3.org/2000/svg', 'use'); us.setAttribute('href', '#i-box'); ic.append(us); h.append(ic, '로켓펑 배송 도착'); p.append(el('small', '', why)); y.type = n.type = 'button'; r.append(y, n); d.append(h, p, r); L.append(d);
    y.onclick = e => { const v = chunk(5); earn(v); A.coin(); float('개봉 +' + fmt(v), e.clientX || innerWidth / 2, e.clientY || 200, 'blue'); d.remove(); }; n.onclick = () => { say('이성을 되찾으셨습니다. 3초 정도요.'); d.remove(); };
    /* 핵심 버튼과 상점은 가리지 않는 자리 찾기 */
    const W = $('world').getBoundingClientRect(), w = d.offsetWidth, H = d.offsetHeight, avoid = ['btnWrap', 'shop', 'bar', 'wheel'].map(i => $(i)).filter(e => !e.hidden).map(e => e.getBoundingClientRect()); let bestP = [10, 80], bestO = 1e12;
    for (let i = 0; i < 40; i++) { const x = 12 + Math.random() * (W.width - w - 24), yy = 70 + Math.random() * Math.max(10, W.height - H - 90); let o = 0; avoid.forEach((a, k) => { const ox = Math.min(x + w, a.right - W.left + 10) - Math.max(x, a.left - W.left - 10), oy = Math.min(yy + H, a.bottom - W.top + 10) - Math.max(yy, a.top - W.top - 10); if (ox > 0 && oy > 0) o += ox * oy * (k ? 1 : 6); }); if (o < bestO) { bestO = o; bestP = [x, yy]; if (!o) break; } }
    d.style.left = bestP[0] + 'px'; d.style.top = bestP[1] + 'px'; A.door(); setTimeout(() => d.remove(), 8500);
  }

  /* ---------- 채팅 / 방송 / 속보 ---------- */
  const COL = ['#ff9d9d', '#ffd23f', '#7be0a3', '#7cc4ff', '#ffb27a', '#f59ad0'];
  function chat(txt, me) { if (!has('chat')) return; const L = $('chatList'), li = el('li', me ? 'me' : ''), n = el('b', '', pick(DP.CHAT_NAMES)); n.style.color = pick(COL); li.append(n, txt || pick(DP.CHAT)); L.append(li); while (L.childElementCount > 26) L.firstChild.remove(); }
  function donate() { $('lvDon').textContent = pick(DP.DON); $('lvView').textContent = fmt(1024 + G.clicks * 37) + '명'; timers.hype = 1; }
  function ticker() { const r = $('tkRun'), a = [...DP.NEWS].sort(() => Math.random() - .5); r.textContent = ''; for (const t of [...a, ...a]) r.append(el('span', '', t)); }

  /* ---------- 풀매수 ---------- */
  $('btnBet').onclick = () => { if (G.betting || G.phase !== 'play') return; const amt = Math.floor(G.pts / 2); if (amt < 1) return; G.pts -= amt; G.betting = amt; G.betEnd = G.t + 4; G.betWin = Math.random() < .58; SC.coin.bias = G.betWin ? .75 : -.7; $('btnBet').disabled = true; A.coin(); hud(); };
  function bet() {
    if (!G.betting) return; const l = G.betEnd - G.t; if (l > 0) { $('btnBet').textContent = '존버 중… ' + Math.ceil(l) + '초'; return; }
    const r = G.betWin ? .4 + Math.random() * .8 : -(.25 + Math.random() * .4), back = Math.round(G.betting * (1 + r)); G.pts += back; if (r > 0) { G.earned += back - G.betting; G.bucket += back - G.betting; } G.betting = 0; SC.coin.bias = 0;
    const q = $('chart').getBoundingClientRect(); float((r > 0 ? '떡상 +' : '떡락 ') + Math.round(r * 100) + '%', q.left + q.width / 2, q.top + 60, r > 0 ? 'big' : 'big blue'); r > 0 ? A.win() : A.lose(); say(r > 0 ? '떡상했습니다. 실력이라고 믿으세요.' : '떡락했습니다. 장기투자였던 걸로 하죠.'); $('btnBet').disabled = false; $('btnBet').textContent = small.matches ? '풀매수 (절반)' : '풀매수 (보유 도파민 절반)';
  }

  /* ---------- 룰렛 ---------- */
  let ang = 0;
  $('btnSpin').onclick = () => {
    if (G.spinning || G.phase !== 'play') return; G.spinning = true; G.spins++; const i = Math.floor(Math.random() * 8), a0 = ang, a1 = (Math.floor(ang / 360) + (calm ? 1 : 5)) * 360 + 360 - i * 45 + (Math.random() - .5) * 30; ang = a1; $('btnSpin').disabled = true; $('whMsg').textContent = '두근두근';
    const ms = G.fast ? 2000 : 3000, t0 = performance.now(); let lt = 0; $('cvWheel').animate([{ transform: `rotate(${a0}deg)` }, { transform: `rotate(${a1}deg)` }], { duration: ms, easing: 'cubic-bezier(.15,.6,.15,1)', fill: 'forwards' });
    const tk = setInterval(() => { const p = (performance.now() - t0) / ms, k = Math.floor((1 - Math.pow(1 - p, 3)) * 34); if (k !== lt) { lt = k; A.tick(); } }, 30);
    setTimeout(() => { clearInterval(tk); G.spinning = false; if (G.phase !== 'play') return; $('btnSpin').disabled = false; const w = DP.WHEEL[i], q = $('wheel').getBoundingClientRect(), at = [q.left + q.width / 2, q.top + 20]; let m = '꽝! 아깝다';
      if (w.k === 'jack') { const n = chunk(35); earn(n); m = '잭팟!!'; float('잭팟 +' + fmt(n), ...at, 'big'); A.win(); chat('잭팟 뭐임 ㅋㅋㅋ', true); } else if (w.k === 'bonus') { const n = chunk(10); earn(n); m = '보너스'; float('+' + fmt(n), ...at, 'big'); A.coin(); } else if (w.k === 'boost') { G.boost = G.t + 10; m = '10초간 2배'; A.win(); } else if (w.k === 'talk') { m = '까톡 폭탄'; for (let j = 0; j < 4; j++) setTimeout(() => G.phase === 'play' && talk(), j * 300); } else if (w.k === 'box') { m = '택배 폭탄'; for (let j = 0; j < 3; j++) setTimeout(() => G.phase === 'play' && box(), j * 550); } else A.lose();
      $('whMsg').textContent = m; hud(); }, ms + 60);
  };

  /* ---------- 자동 클릭 봇 ---------- */
  const HANDS = [];
  function hands() { for (let i = 0; i < 4; i++) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-hand'); s.append(u); $('hands').append(s); HANDS.push(s); } }
  function moveHands() { if (!HANDS.length) return; const R = btn.offsetWidth / 2; HANDS.forEach((s, i) => { const a = i * Math.PI / 2 + .5 + (calm ? 0 : G.t * .5), k = R * (.72 - (Math.sin(G.t * 12 + i * 1.6) > .2 && !calm ? .14 : 0)); s.style.transform = `translate(${R + Math.cos(a) * k - 8}px,${R + Math.sin(a) * k - 4}px)`; }); }

  /* ---------- 도구 버튼 ---------- */
  function setFast(v) { G.fast = v; $('btnSpeed').setAttribute('aria-pressed', String(v)); B.style.setProperty('--spd', v ? '.5' : '1'); music(); hud(); }
  function setMute(v, keep) { muted = v; A.mute(v); $('btnMute').setAttribute('aria-pressed', String(v)); $('btnMute').setAttribute('aria-label', v ? '소리 켜기' : '음소거'); $('muteUse').setAttribute('href', v ? '#i-muted' : '#i-sound'); if (!keep) store.set('mute', v ? '1' : '0'); if (!v && has('sound') && !A.ready && G.phase === 'play') { A.start(); music(); } }
  function setCalm(v, keep) { calm = v; B.classList.toggle('calm', v); $('btnCalm').setAttribute('aria-pressed', String(v)); if (!keep) store.set('calm', v ? '1' : '0'); }
  $('btnSpeed').onclick = () => setFast(!G.fast); $('btnMute').onclick = () => setMute(!muted); $('btnCalm').onclick = () => setCalm(!calm); setCalm(calm, true); setMute(muted, true);
  addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M' || e.key === 'ㅡ') && has('sound') && e.target.tagName !== 'INPUT') setMute(!muted); });
  document.addEventListener('visibilitychange', () => A.hide(document.hidden));

  /* ---------- 디톡스 ---------- */
  function openDetox() { if (G.phase !== 'play' || !$('detox').hidden) return; if (G.more) { const m = DP.MORE[Math.min(G.more, DP.MORE.length) - 1]; $('dtT').textContent = m[0]; $('dtD').textContent = m[1]; $('btnMore').textContent = m[2]; } $('detox').hidden = false; $('btnDetox').focus({ preventScroll: true }); }
  $('btnMore').onclick = () => { G.more++; $('detox').hidden = true; $('btnOff').hidden = false; timers.more = 20; say(pick(['네, 5분만이요. 압니다.', '그럴 줄 알았습니다.', '5분 추가. 총합은 세지 않겠습니다. (셉니다)'])); btn.focus({ preventScroll: true }); };
  $('btnDetox').onclick = finish; $('btnOff').onclick = openDetox;
  $('leave').onclick = () => { G.phase = 'over'; $('world').hidden = true; B.classList.add('over'); quiet(['버튼을 누르지 않으셨네요.', '이 게임에서 가장 어려운 엔딩입니다.']); };

  function finish() {
    if (G.phase !== 'play') return; G.phase = 'over'; flush(); $('detox').hidden = true; A.off(); B.classList.add('offing'); document.title = 'K-도파민 폭주 클리커';
    setTimeout(() => { $('world').hidden = true; for (const i of ['toasts', 'popups', 'floats', 'chatList']) $(i).textContent = ''; $('crt').hidden = false; }, 350);
    setTimeout(() => $('crt').classList.add('dawn'), 1900);
    setTimeout(() => { B.classList.remove('offing', 'frenzy'); B.classList.add('over'); $('crt').hidden = true; quiet(['조용하죠.', DP.dur(G.t) + ' 동안 ' + DP.fmt2(G.clicks) + '번 눌렀습니다.', '그동안 온 알림 ' + G.fakes + '개는 전부 가짜였습니다.']); }, 4200);
  }
  function quiet(lines) {
    $('end').hidden = false; const Q = $('quiet'); let i = 0, tm; const nextL = () => { clearTimeout(tm); if (i >= lines.length) { document.removeEventListener('pointerdown', nextL); return report(); } Q.textContent = ''; Q.append(el('p', '', lines[i++])); tm = setTimeout(nextL, 3000); }; nextL(); document.addEventListener('pointerdown', nextL);
  }
  let R = null;
  async function report() {
    const now = new Date(), p2 = n => String(n).padStart(2, '0'); R = { time: G.t, clicks: G.clicks, autos: G.autos, combo: G.best, stim: G.own.size, more: G.more, spins: G.spins, samples: G.samples.slice(), date: now.getFullYear() + '. ' + (now.getMonth() + 1) + '. ' + now.getDate() + '.', no: 'DP-' + p2(now.getMonth() + 1) + p2(now.getDate()) + '-' + String(1000 + Math.floor(Math.random() * 9000)) }; if (!G.own.size && !G.clicks) R.time = G.idle;
    R.dx = DP.diagnose(R); await DP.cardFonts(); $('quiet').hidden = true; $('rTitle').textContent = R.dx.clean ? '아무 이상 없습니다' : '진단서가 나왔습니다'; $('rNote').textContent = R.dx.clean ? '나가서 하던 일을 하셔도 좋습니다.' : '병명은 “' + R.dx.name + '”입니다. 저장해서 친구에게 보여 준 다음, 잠깐 창밖을 보세요.'; DP.drawCard($('card'), R, ''); $('result').hidden = false;
    try { if (navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })) $('btnShare').hidden = false; } catch (e) { /* 공유 미지원 */ }
  }
  $('who').oninput = () => DP.drawCard($('card'), R, $('who').value.trim());
  const blob = () => new Promise((ok, no) => $('card').toBlob(b => b ? ok(b) : no(new Error('PNG')), 'image/png')), NAME = 'K-도파민-중독-진단서.png';
  $('btnSave').onclick = async () => { if ($('btnSave').disabled) return; $('btnSave').disabled = true; $('btnSave').textContent = '저장 중…'; try { const u = URL.createObjectURL(await blob()), a = el('a'); a.href = u; a.download = NAME; B.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); $('btnSave').textContent = '저장했습니다. 한 번 더 저장'; } catch (e) { $('btnSave').textContent = '저장하지 못했습니다. 다시 시도'; } $('btnSave').disabled = false; };
  $('btnShare').onclick = async () => { try { await navigator.share({ files: [new File([await blob()], NAME, { type: 'image/png' })], title: 'K-도파민 중독 진단서', text: '내 병명은 “' + R.dx.name + '”, 뇌 나이 만 ' + R.dx.age + '세.' }); } catch (e) { if (e.name !== 'AbortError') $('btnShare').textContent = '공유하지 못했습니다. PNG로 저장해 주세요'; } };
  $('btnAgain').onclick = () => location.reload();

  /* ---------- 메인 루프 ---------- */
  function flush() { G.samples.push(Math.round(G.bucket / Math.max(.2, G.sec))); G.bucket = 0; G.sec = 0; if (G.samples.length > 400) G.samples = G.samples.filter((_, i) => i % 2); }
  const every = (k, dt, s, f) => { timers[k] -= dt; if (timers[k] <= 0) { timers[k] = typeof s === 'function' ? s() : s; f(); } };
  let last = performance.now();
  const loop = () => { if (G.phase === 'play') { tick(performance.now()); draw(); requestAnimationFrame(loop); } };
  /* 화면 갱신이 느린 기기에서도 게임 시간은 제 속도로 */
  setInterval(() => { if (!document.hidden && performance.now() - last > 90) tick(performance.now()); }, 50);
  function tick(now) {
    if (G.phase !== 'play') return; const dt = Math.min(.25, (now - last) / 1000); last = now;
    if (!G.clicks) { G.idle += dt; if (G.idle > 20 && $('leave').hidden) $('leave').hidden = false; return; }
    G.t += dt; G.sec += dt; const fz = G.frenzy ? .5 : 1, pause = !$('detox').hidden;
    let inc = UP.reduce((s, u) => s + (has(u.id) && u.s || 0), 0) * mult() * dt; if (inc) earn(inc);
    if (has('bot')) { timers.bot += dt * 8; while (timers.bot >= 1) { timers.bot--; G.autos++; const n = base() * mult(); earn(n); if (G.autos % 6 === 0) { const r = btn.getBoundingClientRect(); float('+' + fmt(n), r.left + r.width * Math.random(), r.top + r.height * .3); btn.classList.toggle('hit'); } } moveHands(); }
    if (G.combo && G.t - G.lastClick > 1.3) { G.combo = 0; $('combo').classList.remove('on'); }
    timers.hype = Math.max(0, timers.hype - dt * .35);
    if (has('talk') && !pause) every('talk', dt, () => (2.6 + Math.random() * 3) * fz, talk); if (has('box') && !pause) every('box', dt, () => (6 + Math.random() * 5) * fz, box);
    if (has('chat')) every('chat', dt, () => (.35 + Math.random() * .5) * (calm ? 2.5 : 1), () => chat()); if (has('live')) every('don', dt, 5, donate); if (G.frenzy && !pause) every('more', dt, 20, openDetox); bet();
    every('hud', dt, .1, () => { hud(); if (has('chart')) { $('chPrice').textContent = fmt(SC.coin.p) + '원'; const p = SC.coinPct(); $('chPct').textContent = (p >= 0 ? '+' : '') + p + '%'; $('chPct').className = p < 0 ? 'dn' : ''; } if (sayT && G.t - sayT > 7 && G.own.size) { $('say').textContent = G.boost > G.t ? '10초간 모든 수입 2배!' : ''; sayT = 0; } }); every('news', dt, 1, () => { if (has('badge')) document.title = '(' + (G.clicks > 999 ? '999+' : G.clicks) + ') 도파민'; });
    if (G.sec >= 2) flush();
    timers.scene += dt;
  }
  function draw() {
    if (G.phase !== 'play' || !G.clicks) return; const sp = (G.fast ? 2 : 1) * (calm ? .4 : 1);
    if (timers.scene > .03) { const d = Math.min(.25, timers.scene) * sp; timers.scene = 0; T += d; if (has('slime')) { const n = SC.feed($('cvSlime'), T); if (n !== capN) { capN = n; $('phCap').textContent = DP.CAPS[n % DP.CAPS.length]; $('phLike').textContent = fmt(12000 + n * 8731); } } if (has('subway')) { SC.subway($('cvSubway'), T, d); $('subScore').textContent = Math.floor(T * 42).toLocaleString('ko-KR') + 'm'; } if (has('chart')) SC.chart($('cvChart'), d); if (has('live')) SC.live($('cvLive'), T, timers.hype); }
  }
  let T = 0, capN = -1; DP.cardFonts(); requestAnimationFrame(loop);
})();
