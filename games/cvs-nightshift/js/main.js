/* 화면, 입력, 저장 */
(function () {
  'use strict';
  const NS = window.NS, A = NS.Art, S = NS.Snd, $ = (id) => document.getElementById(id);
  const KEY = 'cvs-nightshift-v1';
  const save = Object.assign({ stars: Array(10).fill(0), best: Array(10).fill(0), open: 1, endBest: 0, endNight: 0, wallet: 0, perks: {}, met: {}, mute: false }, read());
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 저장이 막힌 브라우저에서도 플레이는 된다 */ } }
  const won = NS.Slip.won, el = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };
  const stars = (n) => [0, 1, 2].map((i) => A.star(i < n)).join('');

  let sh = null, cfg = null, paused = false, last = 0, raf = 0, flashT = 0, cus = new Map(), slip = null, wasCleared = false;

  /* ---------- 화면 이동 ---------- */
  function go(s) {
    if (s !== 'game') { stop(); hideModal(); }
    document.body.dataset.screen = s;
    if (s === 'title') title(); if (s === 'map') map(); if (s === 'shop') shop(); if (s === 'dex') dex();
  }
  function title() {
    const done = save.stars.filter(Boolean).length, n = Math.min(10, save.open);
    $('startBtn').textContent = done >= 10 ? '10일차 다시 출근' : done ? n + '일차 출근하기' : '첫 출근하기';
    $('titleLine').textContent = done >= 10 ? '열흘을 다 버텼습니다. 이제 끝나지 않는 밤이 기다립니다.' : done ? done + '일을 버텼습니다. 오늘 밤도 카운터에는 나 혼자.' : '새벽 두 시, 카운터에는 나 혼자. 여섯 시까지 멘탈을 지키세요.';
    $('endlessBtn').classList.toggle('dim', !endlessOpen());
  }
  const endlessOpen = () => save.stars[4] > 0;
  function map() {
    $('starSum').textContent = '별 ' + save.stars.reduce((a, b) => a + b, 0) + '/30';
    $('days').innerHTML = NS.DAYS.map((d, i) => { const lock = d.n > save.open; return `<button class="day${d.boss && !lock ? ' boss' : ''}${d.n === save.open && !save.stars[i] ? ' now' : ''}" type="button" data-day="${d.n}"${lock ? ' disabled' : ''}><i>${d.n}일차</i><b>${d.name}</b><small>${lock ? '전날 근무를 마치면 열림' : d.tag + (save.best[i] ? '<br>최고 ' + won(save.best[i]) : '')}</small>${lock ? '' : `<span class="stars" role="img" aria-label="별 ${save.stars[i]}개">${stars(save.stars[i])}</span>`}</button>`; }).join('')
      + `<button class="day wide" type="button" data-day="0"${endlessOpen() ? '' : ' disabled'}><i>무한 야간</i><small>${endlessOpen() ? (save.endNight ? '최고 ' + save.endNight + '번째 밤, ' + won(save.endBest) : '멘탈이 바닥날 때까지 퇴근 없음') : '5일차를 마치면 열림'}</small></button>`;
  }
  function shop() {
    $('wallet').textContent = won(save.wallet);
    $('goods').innerHTML = NS.PERKS.map((p) => `<div class="good"><b>${p.name}</b><p>${p.desc}</p><button class="btn" type="button" data-buy="${p.id}"${save.perks[p.id] || save.wallet < p.price ? ' disabled' : ''}>${save.perks[p.id] ? '사용 중' : won(p.price)}</button></div>`).join('');
  }
  function dex() {
    const k = Object.keys(NS.FOLK); $('dexSum').textContent = k.filter((x) => save.met[x]).length + '/' + k.length;
    $('folks').innerHTML = k.map((x) => { const f = NS.FOLK[x], m = save.met[x]; return `<div class="folk${m ? '' : ' no'}"><div class="pic">${A.person(f.look, x === 'boss3' ? 'sleepy' : x === 'banmal' ? 'angry' : 'calm')}</div><div><b>${m ? f.name : '아직 못 만남'}</b><p>${m ? f.memo : '근무하다 보면 언젠가 옵니다.'}</p></div></div>`; }).join('');
  }

  /* ---------- 모달 ---------- */
  function modal(html, cls) { const c = $('card'); c.className = 'card ' + (cls || ''); c.innerHTML = html; $('modal').hidden = false; c.scrollTop = 0; c.focus({ preventScroll: true }); }
  function hideModal() { $('modal').hidden = true; $('card').innerHTML = ''; }
  const ART = {
    scan: () => A.item('gimbap', { code: 1 }) + A.back('cola') + A.bag, promo: () => A.item('cola', { tag: '1+1', code: 1 }) + A.item('cola', { tag: '1+1', code: 1 }) + A.item('choco', { tag: '2+1', code: 1 }),
    heat: () => A.item('dosirak', { code: 1 }) + A.person(NS.FOLK.rider.look, 'happy'), id: () => A.person(NS.FOLK.teen.look, 'calm') + A.item('beer', { code: 1 }) + A.item('soju', { code: 1 }),
    drunk: () => A.person(NS.FOLK.boss3.look, 'sleepy') + A.person(NS.FOLK.banmal.look, 'angry'), parcel: () => A.box(0) + A.person(NS.FOLK.parcel.look, 'happy') + A.box(1),
    shelf: () => A.item('gimbap') + A.item('sand') + A.item('dosirak'), haggle: () => A.person(NS.FOLK.bagman.look, 'angry') + A.bag + A.person(A.ALBA, 'tired'),
    sv: () => A.person(NS.FOLK.sv.look, 'calm'), boss: () => A.box(0) + A.person(A.ALBA, 'tired') + A.box(2) + A.item('gimbap'), endless: () => A.person(A.ALBA, 'tired')
  };
  function brief(n) {
    const d = n ? NS.DAYS[n - 1] : NS.ENDLESS; stop(); document.body.dataset.screen = 'game'; build(d); draw(true);
    modal(`<p class="sub">${n ? n + '일차 인수인계' : '무한 야간 인수인계'}</p><h2>${d.name}</h2><div class="art">${ART[d.fresh]()}</div><ul>${d.intro.map((t) => `<li>${t}</li>`).join('')}</ul>
      ${n ? `<div class="goals">${d.goal.map((g, i) => `<span>${A.star(true)}${i ? '' : ''}${won(g)}</span>`).join('')}</div>` : ''}
      <p class="keysHelp">${keyHelp(d)}</p>
      <div class="stack"><button class="btn big" type="button" data-m="start" data-n="${n}">근무 시작</button><button class="btn" type="button" data-m="map">근무표로</button></div>`);
  }
  function keyHelp(d) {
    const k = ['Space 바코드', 'Enter 결제', d.promo ? '1·2 행사' : '', '3 봉투', d.alc ? '4 신분증' : '', d.ovens ? 'Q·W 전자레인지' : '', d.shelf ? 'A S D Z X C 폐기' : '', 'P 일시정지'];
    return '키보드: ' + k.filter(Boolean).join(', ');
  }
  function pause() {
    if (!sh || sh.over || paused || !$('modal').hidden) return; paused = true; S.music(false);
    modal(`<p class="sub">잠깐 창고 정리 중</p><h2>일시정지</h2><p class="keysHelp" style="margin-top:12px">${keyHelp(cfg)}</p><div class="stack" style="margin-top:16px"><button class="btn big" type="button" data-m="resume">계속 근무</button><button class="btn" type="button" data-m="retry">처음부터 다시</button><button class="btn" type="button" data-m="map">근무표로</button></div>`);
  }
  function resume() { if (!paused) return; paused = false; hideModal(); S.boot(); S.music(true); last = 0; }

  /* ---------- 근무 준비 ---------- */
  function build(d) {
    cfg = d; wasCleared = d.n ? save.stars[d.n - 1] > 0 : true; slip = null;
    sh = new NS.Shift(d, { perks: save.perks, emit: on }); NS.game = sh;
    cus.clear(); ['people', 'floats', 'items', 'lines', 'ovens', 'shelf', 'keys'].forEach((k) => { $(k).innerHTML = ''; });
    $('panel').hidden = true; $('bubble').className = 'bubble'; $('banner').className = 'banner'; $('flash').className = 'flash'; $('counter').classList.remove('drunk'); $('store').classList.remove('open');
    $('sum').textContent = '0'; $('sumL').textContent = '합계'; line('어서 오세요');
    $('dayName').textContent = d.n ? d.n + '일차 ' + (innerWidth > 760 ? d.name : '') : '1번째 밤';
    if (sh.ovens.length) $('ovens').innerHTML = sh.ovens.map((o, i) => `<button class="oven" type="button" data-act="oven" data-i="${i}" aria-label="전자레인지 ${i + 1}"><span class="win">${A.item('dosirak')}</span><span class="tx">비었음</span><span class="tm"><i></i></span></button>`).join('');
    if (sh.shelf.length) sh.shelf.forEach((s, i) => { $('shelf').appendChild(el(`<button class="sl" type="button" data-act="bin" data-i="${i}"></button>`)); slot(i); });
    $('rear').classList.toggle('none', !sh.ovens.length && !sh.shelf.length);
    const tg = Object.keys(sh.tags);
    $('note').innerHTML = `<b>오늘의 메모</b>${d.n === 1 ? d.intro.map((x) => `<p>${x}</p>`).join('') : ''}${tg.length ? ['1+1', '2+1'].map((t) => `<p>${t}: ${tg.filter((x) => sh.tags[x] === t).map((x) => NS.SKU[x].name).join(', ')}</p>`).join('') : ''}${d.alc ? `<p>술: ${NS.CUTOFF}년생까지</p>` : ''}${d.parcel ? '<p>택배: 2kg 소, 5kg 중, 10kg 대</p>' : ''}${d.shelf ? '<p>시계가 유통기한을 넘으면 폐기</p>' : ''}`;
    $('track').querySelectorAll('u').forEach((u) => u.remove());
    if (d.n) d.goal.forEach((g) => { const u = el(`<u>${A.star(false)}</u>`); u.style.left = (g / d.goal[2]) * 100 + '%'; u.dataset.g = g; $('track').appendChild(u); });
    keys(); mental();
  }
  function start(n) {
    hideModal(); if (!sh || sh.over || sh.t > 0 || (cfg.n || 0) !== +n) build(+n ? NS.DAYS[n - 1] : NS.ENDLESS);
    paused = false; document.body.dataset.screen = 'game'; S.boot(); S.music(true);
    banner(cfg.n ? cfg.n + '일차 근무 시작' : '무한 야간 시작'); last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; paused = false; S.music(false); if (sh) sh.over = true; }
  function loop(now) {
    raf = requestAnimationFrame(loop); if (paused || !sh) { last = now; return; }
    let dt = last ? Math.min(.6, (now - last) / 1000) : 0; last = now;
    while (dt > 0 && !sh.over) { const s = Math.min(dt, .05); sh.update(s); dt -= s; }
    draw();
  }

  /* ---------- 매 프레임 갱신 ---------- */
  const set = (n, k, v) => { if (n['_' + k] !== v) { n['_' + k] = v; if (k === 'text') n.textContent = v; else if (k === 'sx') n.style.transform = `scaleX(${v})`; else if (k === 'cls') n.className = v; } };
  const hhmm = (m) => String(((m / 60) | 0) % 24).padStart(2, '0') + ':' + String((m | 0) % 60).padStart(2, '0');
  function draw(force) {
    set($('clock'), 'text', hhmm(sh.clock));
    set($('score'), 'text', won(sh.score)); set($('combo'), 'text', sh.combo > 1 ? sh.combo + '콤보' : '');
    const top = cfg.n ? cfg.goal[2] : Math.max(save.endBest, 60000); set($('fill'), 'sx', Math.min(1, sh.score / top).toFixed(3));
    $('track').querySelectorAll('u').forEach((u) => { const v = sh.score >= +u.dataset.g; if (u._on !== v) { u._on = v; u.className = v ? 'on' : ''; u.innerHTML = A.star(v); if (v && !force) { S.play('star'); flash('별 획득!', 'nice'); } } });
    const f = sh.front;
    if (f) { const r = Math.max(0, f.pat / f.max); set($('pat'), 'sx', r.toFixed(3)); const c = 'pat' + (r < .3 ? ' low' : r < .6 ? ' mid' : ''); set($('pat').parentNode, 'cls', c); if (!f.sleep && !f.mood) moodOf(f, r < .3 || (sh.overlay && sh.overlay.type !== 'id') ? 'angry' : 'calm'); }
    sh.queue.forEach((c, i) => { if (!i) return; const n = cus.get(c.id); if (n) set(n.qp, 'sx', Math.max(0, c.qpat / c.qmax).toFixed(2)); });
    sh.waiting.forEach((c) => { const n = cus.get(c.id); if (n) set(n.qp, 'sx', Math.max(0, c.wpat / c.wmax).toFixed(2)); });
    sh.ovens.forEach((o, i) => {
      const n = $('ovens').children[i], rdy = o.s === 'cook' && o.t >= NS.COOK, want = o.s === 'idle' && sh.pending.length > 0;
      set(n, 'cls', 'oven' + (o.s === 'burnt' ? ' burnt' : rdy ? ' ready' : o.s === 'cook' ? ' cook' : want ? ' want' : '') + (n._co ? ' coach' : ''));
      set(n.children[1], 'text', o.s === 'burnt' ? '닦기' : rdy ? '꺼내기!' : o.s === 'cook' ? Math.ceil(NS.COOK - o.t) + '초' : want ? '돌리기' : '비었음');
      set(n.children[2].firstChild, 'sx', (o.s !== 'cook' ? 0 : rdy ? 1 - (o.t - NS.COOK) / (sh.burnAt - NS.COOK) : o.t / NS.COOK).toFixed(2));
    });
    const p = sh.overlay; if (p && !$('panel').hidden) { const t = $('panel').querySelector('.time i'); if (t) set(t, 'sx', Math.max(0, 1 - p.t / p.max).toFixed(3)); if (p.type === 'tug') { const b = $('panel').querySelector('.bg'); if (b) b.style.transform = `translateX(${((p.pos - .5) * 74).toFixed(1)}%)`; } }
    coach();
  }
  function moodOf(c, m) { const n = cus.get(c.id); if (n && n.dataset.mood !== m) n.dataset.mood = m; }

  /* 첫 손님까지는 다음에 누를 곳을 알려준다 */
  let coachEl = null;
  function uncoach() { if (coachEl) { coachEl.classList.remove('coach'); coachEl._co = 0; } coachEl = null; }
  function coach() {
    let t = null; const f = sh.front, st = sh.stats;
    if (!wasCleared && !sh.overlay) {
      const bin = cfg.n === 7 && !st.disposed && sh.shelf.findIndex((s) => s.s === 'expired'), ov = cfg.n === 3 && !st.heat ? sh.ovens.findIndex((o) => (o.s === 'cook' && o.t >= NS.COOK) || (o.s === 'idle' && sh.pending.length)) : -1;
      if (bin !== false && bin >= 0) t = $('shelf').children[bin];
      else if (ov >= 0) t = $('ovens').children[ov];
      else if (f && (st.served < (cfg.n === 1 ? 2 : 1) || (cfg.n === 2 && !st.promo && hasSet(f)) || (cfg.n === 4 && f.idc && !f.idOk && !f.F.old) || (cfg.n === 6 && st.parcel < 2 && f.boxes.length))) {
        if (f.sleep) t = null; else if (f.items.some((i) => !i.done)) t = $('items').querySelector('.it:not(.done)');
        else if (f.boxes.some((b) => !b.done)) t = f.boxes.some((b) => b.on) ? null : $('items').querySelector('.it:not(.done)');
        else if (hasSet(f)) t = $('keys').querySelector(`[data-tag="${hasSet(f)}"]`);
        else if (f.idc && !f.idOk) t = $('keys').querySelector('[data-act=id]');
        else if (f.bag === 'yes' && !f.gave) t = $('keys').querySelector('[data-act=bag]');
        else t = document.querySelector('.key.pay');
      }
    }
    if (t === coachEl) return; uncoach(); coachEl = t; if (t) { t.classList.add('coach'); t._co = 1; }
  }
  const hasSet = (f) => ['1+1', '2+1'].find((g) => !f.promoOk[g] && f.items.filter((i) => i.tag === g).length >= (g === '1+1' ? 2 : 3)) || '';

  /* ---------- 부분 그리기 ---------- */
  function slot(i) {
    const s = sh.shelf[i], n = $('shelf').children[i]; n.className = 'sl ' + s.s;
    n.innerHTML = A.item(s.kind) + `<span>${s.s === 'empty' ? '진열중' : s.s === 'expired' ? '폐기!' : s.exp >= 360 ? '내일' : hhmm(s.exp)}</span>`;
    n.setAttribute('aria-label', NS.SKU[s.kind].name + (s.s === 'expired' ? ' 유통기한 지남, 폐기' : s.s === 'empty' ? ' 진열 중' : ' 유통기한 ' + hhmm(s.exp)));
  }
  function mental(hit) {
    const cm = sh.mental <= 3 ? 'angry' : 'tired'; if ($('cctv')._m !== cm) { $('cctv')._m = cm; $('cctv').innerHTML = A.person(A.ALBA, cm) + '<b>CAM 02</b><i>알바 멘탈 감시 중</i>'; }
    const n = sh.maxMental / 2; $('mental').innerHTML = Array.from({ length: n }, (_, i) => { const v = sh.mental - i * 2; return `<svg viewBox="0 0 24 22"><path d="M12 20S2 14 2 7.500A5 5 0 0 1 12 5a5 5 0 0 1 10 2.500C22 14 12 20 12 20Z" fill="${v >= 2 ? '#ff5b45' : '#3b4678'}" stroke="#fff" stroke-width="1.800"/>${v === 1 ? '<path d="M12 20S2 14 2 7.500A5 5 0 0 1 12 5Z" fill="#ff5b45"/>' : ''}</svg>`; }).join('');
    $('mental').setAttribute('aria-label', '멘탈 ' + sh.mental / 2 + '칸 남음');
    if (hit) { $('mental').classList.remove('hit'); void $('mental').offsetWidth; $('mental').classList.add('hit'); }
  }
  function keys() {
    const f = sh.front, box = f && f.boxes.length, c = cfg; let h = '';
    if (box) h = [['S', '소', '2kg까지'], ['M', '중', '5kg까지'], ['L', '대', '10kg까지'], ['X', '불가', '10kg 초과']].map((k, i) => `<button class="key ${'dbca'[i]}" type="button" data-act="label" data-size="${k[0]}">${k[1]}<small>${k[2]}</small></button>`).join('');
    else {
      if (c.promo) h += ['1+1', '2+1'].map((t, i) => `<button class="key ${'ab'[i]}${f && f.promoOk[t] ? ' used' : ''}" type="button" data-act="promo" data-tag="${t}">${t}<small>행사</small></button>`).join('');
      h += `<button class="key c${f && f.gave ? ' used' : ''}" type="button" data-act="bag">봉투<small>50원</small></button>`;
      if (c.alc) h += `<button class="key d${f && f.idOk ? ' used' : ''}" type="button" data-act="id">신분증<small>${NS.CUTOFF}년생</small></button>`;
    }
    uncoach(); $('keys').innerHTML = h;
  }
  function line(a, b, cls) { const n = el(`<div class="${cls || ''}"><span></span><span></span></div>`); n.children[0].textContent = a; n.children[1].textContent = b || ''; const L = $('lines'); L.insertBefore(n, L.firstChild); while (L.children.length > 9) L.lastChild.remove(); }
  function sum() {
    const f = sh.front; if (!f) return; let v = 0; f.items.forEach((i) => { if (i.done) v += NS.SKU[i.sku].price; });
    for (const t of ['1+1', '2+1']) if (f.promoOk[t]) v -= NS.SKU[f.items.find((i) => i.tag === t).sku].price;
    if (f.gave) v += 50; $('sumL').textContent = '합계'; $('sum').textContent = v.toLocaleString('ko-KR');
  }
  function goodsOf(f) {
    const n = f.items.map((it) => { const b = el(`<button class="it in" type="button" data-act="scan" data-id="${it.uid}"></button>`); face(b, it); return b; })
      .concat(f.boxes.map((b, i) => { const e = el(`<button class="it in" type="button" data-act="box" data-i="${i}" aria-label="택배 상자">${A.box(b.hue)}</button>`); b.el = e; return e; }));
    $('items').replaceChildren(...n); n.forEach((e, i) => { e.style.animationDelay = i * 45 + 'ms'; });
  }
  function face(b, it) { b.innerHTML = it.back ? A.back(it.sku, it.tag) : A.item(it.sku, { code: 1, tag: it.tag }); b.setAttribute('aria-label', NS.SKU[it.sku].name + (it.tag ? ' ' + it.tag : '') + (it.back ? ' 뒤집기' : ' 스캔')); }
  function place() {
    const X = [42, 17, 3, -9]; sh.queue.forEach((c, i) => { const n = cus.get(c.id); if (!n) return; n.style.setProperty('--x', X[i] === undefined ? -20 : X[i]); n.style.setProperty('--s', [1, .84, .76, .7][i] || .7); n.style.zIndex = 3 - i < 0 ? 0 : 3 - i; n.classList.toggle('front', !i); n.classList.toggle('q', !!i); });
    sh.waiting.forEach((c, i) => { const n = cus.get(c.id); if (!n) return; n.style.setProperty('--x', 72 + i * 13); n.style.setProperty('--s', .66); n.style.zIndex = 2; n.classList.remove('front'); n.classList.add('q'); });
  }
  function bubble(f) {
    const b = $('bubble'); if (!f) { b.classList.remove('on'); return; }
    $('say').textContent = f.sleep ? '음냐... zzz' : f.say; let w = '';
    if (f.sleep) w = '<span>톡톡 눌러 깨우기</span>';
    else { if (f.bag !== 'no') w += `<span class="${f.gave ? 'ok' : ''}">${f.bag === 'haggle' ? '봉투 공짜로' : '봉투 주세요'}</span>`; if (f.hot) w += `<span class="${f.heated ? 'ok' : ''}">데워 주세요</span>`; if (f.boxes.length) w += `<span>택배 ${f.boxes.filter((x) => !x.done).length}개</span>`; }
    $('wants').innerHTML = w; b.classList.add('on');
  }
  function flash(t, c) { const f = $('flash'); f.textContent = t; f.className = 'flash on ' + (c || ''); clearTimeout(flashT); flashT = setTimeout(() => { f.classList.remove('on'); }, c === 'tip' ? 1200 : 1700); }
  function float(t) { const n = el('<span class="fl"></span>'); n.textContent = t; const F = $('floats'); if (F.children.length > 2) F.firstChild.remove(); n.style.bottom = F.children.length * 34 + 'px'; F.appendChild(n); setTimeout(() => n.remove(), 1000); }
  function banner(t, warn) { const b = $('banner'); b.textContent = t; b.className = 'banner' + (warn ? ' warn' : ''); void b.offsetWidth; b.classList.add('on'); }

  function panel(o) {
    const p = $('panel'); uncoach(); if (!o) { p.hidden = true; p.innerHTML = ''; return; }
    p.className = 'panel ' + o.type; const time = '<div class="time"><i></i></div>';
    if (o.type === 'id') { const c = o.card, z = (n) => String(n).padStart(2, '0'); p.innerHTML = `<h3>앞에 있는 손님이 맞나요?</h3><div class="idc"><div class="ph">${A.person(NS.FOLK[c.face].look, 'calm')}</div><div><small>생년월일</small><b>${c.year}.${z(c.mon)}.${z(c.day)}</b><em>${NS.CUTOFF}년생까지 판매</em></div></div><div class="two"><button class="key a" type="button" data-act="judge" data-v="0">판매 거절<kbd>←</kbd></button><button class="key d" type="button" data-act="judge" data-v="1">판매 가능<kbd>→</kbd></button></div>`; }
    else if (o.type === 'tug') p.innerHTML = `${time}<h3></h3><div class="rope"><span class="l">손님</span><span class="r">나</span><div class="bg">${A.bag}</div></div><button class="key mash" type="button" data-act="tug">50원입니다 <kbd>Space 연타</kbd></button>`;
    else p.innerHTML = `${time}<h3></h3><div class="reps">${o.a.map((a, i) => `<button class="rep" type="button" data-act="reply" data-i="${i}"><kbd>${i + 1}</kbd><span></span></button>`).join('')}</div>`;
    if (o.type === 'tug') p.querySelector('h3').textContent = '"' + o.line + '" 연타로 봉투를 지키세요!';
    if (o.type === 'talk') { p.querySelector('h3').textContent = '"' + o.q + '"'; o.a.forEach((a, i) => { p.querySelectorAll('.rep span')[i].textContent = a.s; }); }
    p.hidden = false;
  }

  /* ---------- 로직 사건 → 화면과 소리 ---------- */
  const DENY = { none: '손님이 아직 안 왔어요', sleep: '잠든 손님부터 톡톡 깨우세요', bagdone: '봉투는 이미 담았어요', promodone: '행사는 이미 적용됐어요', scanfirst: '행사 상품을 전부 찍고 눌러요', iddone: '확인이 끝난 손님이에요', noalcohol: '술이 없는 손님이에요', label: '저울 위 상자부터 처리하세요', weighfirst: '상자를 저울에 먼저 올려요', noparcel: '택배 손님이 아니에요', unscanned: '아직 안 찍은 상품이 있어요', unweighed: '접수 안 한 상자가 있어요', nofood: '데울 도시락이 없어요', cold: '아직 차가워요' };
  function on(t, d) {
    if (!sh && t !== 'x') return; const f = sh.front;
    switch (t) {
      case 'enter': {
        const c = d.cu, n = el(`<div class="cu q" data-mood="${c.sleep ? 'sleepy' : 'calm'}">${A.person(c.F.look)}<div class="qp"><i></i></div></div>`); n.qp = n.querySelector('.qp i'); n.style.setProperty('--x', -28); n.style.setProperty('--s', .7);
        if (c.F.look) $('people').appendChild(n); cus.set(c.id, n); void n.offsetWidth; place(); S.play('door'); $('store').classList.add('open'); setTimeout(() => $('store').classList.remove('open'), 900); save.met[c.type] = 1; break;
      }
      case 'front': $('counter').classList.toggle('drunk', d.cu.type === 'boss3'); $('lines').innerHTML = ''; goodsOf(d.cu); keys(); bubble(d.cu); sum(); break;
      case 'flip': { const b = $('items').querySelector(`[data-id="${d.it.uid}"]`); if (b) { face(b, d.it); b.classList.remove('in'); b.classList.add('flip'); } S.play('flip'); break; }
      case 'scan': { const b = $('items').querySelector(`[data-id="${d.it.uid}"]`); if (b) gone(b); laser(); S.play('beep'); line(NS.SKU[d.it.sku].name, NS.SKU[d.it.sku].price.toLocaleString('ko-KR')); sum(); if (d.it.sku === 'dosirak' && f.hot) flash('전자레인지에 돌려 주세요', 'tip'); break; }
      case 'bag': S.play('bag'); line('봉투', '50'); sum(); keys(); bubble(f); break;
      case 'promo': line(d.tag + ' 행사', '적용', 'pr'); sum(); keys(); S.play('good'); break;
      case 'overlay': if (d) { S.play(d.type === 'id' ? 'flip' : 'warn'); if (d.type !== 'id' && f) moodOf(f, 'angry'); } else if (f && f.pat > 0) moodOf(f, 'calm'); panel(d); break;
      case 'idok': S.play('good'); keys(); break;
      case 'block': S.play('stamp'); flash('딱 걸렸어요. 판매 거절!', 'nice'); break;
      case 'poke': { const n = f && cus.get(f.id); if (n) { n.classList.remove('poke'); void n.offsetWidth; n.classList.add('poke'); } S.play('tap'); break; }
      case 'awake': moodOf(f, 'calm'); bubble(f); break;
      case 'tug': S.play('tug'); break;
      case 'tugwin': f.say = '...젊은 사람이 야무지네'; bubble(f); keys(); sum(); S.play('win'); break;
      case 'calm': f.say = '크흠, 계산이나 해 줘'; bubble(f); S.play('good'); break;
      case 'meh': f.say = '대답이 영 시원찮네'; bubble(f); S.play('deny'); break;
      case 'weigh': d.b.el.classList.remove('in'); d.b.el.classList.add('on'); d.b.el.insertAdjacentHTML('beforeend', `<span class="kg">${d.b.kg.toFixed(1)}kg</span>`); $('sumL').textContent = '무게'; $('sum').textContent = d.b.kg.toFixed(1) + 'kg'; line('저울', d.b.kg.toFixed(1) + 'kg'); S.play('box'); break;
      case 'label': gone(d.b.el); S.play('stamp'); line({ S: '소형 접수', M: '중형 접수', L: '대형 접수', X: '접수 불가' }[d.b.size], d.b.kg.toFixed(1) + 'kg'); $('sum').textContent = f.boxes.filter((b) => !b.done).length + '개'; $('sumL').textContent = '남은 상자'; bubble(f); break;
      case 'lucky': flash('민증 안 봤는데 성인이었어요. 휴', 'tip'); break;
      case 'paid': S.play('pay'); $('items').replaceChildren(); bubble(null); break;
      case 'wait': { const n = cus.get(d.cu.id); if (n && !n.querySelector('.tray')) n.insertAdjacentHTML('beforeend', '<div class="tray">도시락 대기</div>'); moodOf(d.cu, 'calm'); d.cu.mood = 1; place(); break; }
      case 'leave': {
        const n = cus.get(d.cu.id); cus.delete(d.cu.id); if (!sh.front || sh.front === d.cu || !sh.queue.includes(sh.front)) { if (!sh.queue.length || !sh.queue[0].ready) { $('items').replaceChildren(); bubble(null); keys(); } }
        if (n) { n.dataset.mood = d.mood === 'happy' ? 'happy' : 'angry'; n.classList.remove('front'); setTimeout(() => { n.style.setProperty('--x', d.mood === 'happy' ? 128 : 124); }, 160); setTimeout(() => n.remove(), 800); } place(); break;
      }
      case 'cook': S.play('oven'); break;
      case 'ding': S.play('ding'); break;
      case 'serve': S.play('good'); if (d.quick) flash('김 모락모락 완벽해요', 'nice'); if (f && f === d.cu) bubble(f); break;
      case 'boom': S.play('boom'); break;
      case 'clean': S.play('bag'); break;
      case 'expired': case 'restock': slot(d.i); break;
      case 'dispose': slot(d.i); S.play('trash'); break;
      case 'stolen': slot(d.i); break;
      case 'waste': slot(d.i); S.play('bad'); flash('아직 멀쩡한 건데! 500원 차감'); break;
      case 'heal': mental(); float('멘탈 반 칸 회복'); break;
      case 'pay': float('+' + won(d.v) + ' ' + d.why); break;
      case 'miss': S.play('bad'); mental(true); flash(d.why); if (f) moodOf(f, 'angry'); if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(60); break;
      case 'deny': S.play('deny'); flash(DENY[d.why] || '', 'tip'); break;
      case 'event': S.play('warn'); banner({ drunk: '불금 회식 3차 도착!', expire: '월말 폐기 대방출!', king: '택배왕 등장. 상자 ' + d.n + '개!', sv: '점검원이 떴다는 소문...' }[d.type], true); break;
      case 'night': S.play('warn'); $('dayName').textContent = d.n + '번째 밤'; banner('[문자] 대타 좀 부탁해요'); sh.shelf.forEach((_, i) => slot(i)); break;
      case 'over': setTimeout(finish, d.why === 'time' ? 700 : 900); if (d.why === 'time') { S.play('door'); banner('06:00 교대 완료!'); } else banner('멘탈 붕괴', true); break;
    }
  }
  function gone(b) { b.classList.remove('in', 'on', 'coach'); b.classList.add('done'); setTimeout(() => b.classList.add('fold'), 200); }
  function laser() { const l = $('laser'); l.classList.remove('on'); void l.offsetWidth; l.classList.add('on'); }

  /* ---------- 결과 ---------- */
  async function finish() {
    const my = sh; if (document.body.dataset.screen !== 'game') return; cancelAnimationFrame(raf); raf = 0; S.music(false);
    const now = new Date(), r = { day: cfg.n, name: cfg.name, endless: !!cfg.endless, night: my.night, why: my.why, cleared: my.cleared, stars: my.stars, stats: my.stats, gross: my.gross, cut: my.cut, score: my.score, part: Math.min(1, my.t / my.cfg.dur), date: `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}` };
    let rec = false;
    if (r.endless) { rec = my.score > save.endBest; save.endBest = Math.max(save.endBest, my.score); save.endNight = Math.max(save.endNight, my.night); save.wallet += my.score; }
    else if (r.cleared) { const i = cfg.n - 1; rec = my.score > save.best[i]; save.best[i] = Math.max(save.best[i], my.score); save.stars[i] = Math.max(save.stars[i], my.stars); save.open = Math.max(save.open, Math.min(10, cfg.n + 1)); save.wallet += my.score; }
    store(); S.play(r.cleared || r.endless ? 'win' : 'lose');
    let img = null; try { img = await NS.Slip.draw(r); } catch (e) { img = null; }
    if (sh !== my || document.body.dataset.screen !== 'game') return;
    slip = img; S.play('print');
    const fail = !r.cleared && !r.endless, head = r.endless ? r.night + '번째 밤까지 버텼어요' : r.cleared ? (cfg.n === 10 ? '열흘 완주!' : cfg.n + '일차 근무 완료') : r.why === 'mental' ? '멘탈 붕괴 퇴근' : '수당 목표 미달';
    const why = fail ? (r.why === 'mental' ? '마지막 한 방: ' + my.lastMiss : `목표까지 ${won(cfg.goal[0] - my.score)} 모자랐어요`) : '수당 ' + won(my.score) + (rec ? ' · 최고 기록!' : r.cleared && my.stars < 3 ? ` · 다음 별까지 ${won(cfg.goal[my.stars] - my.score)}` : '');
    modal(`<div class="shot">${img ? `<img alt="야간 시급 명세서" src="${img.canvas.toDataURL('image/png')}">` : ''}</div>
      <div><h2>${head}</h2>${r.endless ? '' : `<div class="big3" role="img" aria-label="별 ${r.stars}개">${[0, 1, 2].map((i) => A.star(i < r.stars).replace('<svg ', `<svg style="animation-delay:${.3 + i * .18}s" `).replace('viewBox', 'class="pop" viewBox')).join('')}</div>`}<p class="why"></p>
      <div class="stack" style="margin-top:14px">${r.cleared && cfg.n < 10 ? `<button class="btn big" type="button" data-m="next">${cfg.n + 1}일차 출근</button>` : ''}<button class="btn${r.cleared && cfg.n < 10 ? '' : ' big'}" type="button" data-m="retry">바로 다시 하기</button>
      <div class="pair"><button class="btn" type="button" data-m="png">명세서 저장</button><button class="btn" type="button" data-m="share">공유하기</button></div><button class="btn" type="button" data-m="map">근무표로</button></div></div>`, 'res wideRes');
    $('card').querySelector('.why').textContent = why; $('card').dataset.name = `야간시급명세서_${r.endless ? '무한야간' : cfg.n + '일차'}.png`;
  }
  const blob = () => new Promise((ok) => slip.canvas.toBlob(ok, 'image/png'));
  async function png() { if (!slip) return; const b = await blob(), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = $('card').dataset.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  async function share(btn) {
    if (!slip) return; const text = `[야간 시급 명세서] 실수령액 ${won(slip.total)}. 점장 총평: ${slip.verdict[0]}`, url = location.href.split('#')[0];
    try {
      const file = new File([await blob()], $('card').dataset.name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: text + ' ' + url }); return; }
      if (navigator.share) { await navigator.share({ text, url }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text + ' ' + url); btn.textContent = '문구 복사됨'; } catch (e) { png(); btn.textContent = '이미지 저장됨'; }
  }

  /* ---------- 입력 ---------- */
  function act(d) {
    if (!sh || sh.over || paused || !$('modal').hidden) return;
    switch (d.act) {
      case 'scan': sh.scan(+d.id); break; case 'box': sh.weigh(+d.i); break; case 'pay': sh.checkout(); break; case 'bag': sh.addBag(); break;
      case 'promo': sh.promo(d.tag); break; case 'id': sh.askId(); break; case 'judge': sh.judge(d.v === '1'); break; case 'label': sh.label(d.size); break;
      case 'tug': sh.tug(); break; case 'reply': sh.reply(+d.i); break; case 'oven': sh.oven(+d.i); break; case 'bin': sh.dispose(+d.i); break; case 'wake': sh.wake(); break;
    }
  }
  const G = $('game');
  G.addEventListener('pointerdown', (e) => {
    if (e.button) return; S.boot(); const b = e.target.closest('[data-act]'); if (b) { act(b.dataset); return; }
    if (e.target.closest('.stage') && sh && sh.front && sh.front.sleep) act({ act: 'wake' });
  });
  G.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && e.detail === 0) act(b.dataset); else if (b) b.blur(); });
  $('pauseBtn').addEventListener('click', pause);
  $('muteBtn').addEventListener('click', () => { S.boot(); setMute(!save.mute); $('muteBtn').blur(); });
  function setMute(v) { save.mute = v; store(); S.mute(v); $('muteBtn').setAttribute('aria-pressed', v); $('muteBtn').setAttribute('aria-label', v ? '소리 켜기' : '소리 끄기'); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.go || d.m || d.day || d.buy) { S.boot(); S.play('tap'); }
    if (d.go) go(d.go); else if (d.day) brief(+d.day);
    else if (d.buy) { const p = NS.PERKS.find((x) => x.id === d.buy); if (!save.perks[p.id] && save.wallet >= p.price) { save.wallet -= p.price; save.perks[p.id] = 1; store(); shop(); S.play('pay'); } }
    else if (d.m === 'start') start(d.n); else if (d.m === 'resume') resume(); else if (d.m === 'map') go('map');
    else if (d.m === 'retry') { const n = cfg.n; stop(); start(n); } else if (d.m === 'next') brief(cfg.n + 1); else if (d.m === 'png') png(); else if (d.m === 'share') share(b);
  });
  $('startBtn').addEventListener('click', () => { S.boot(); brief(Math.min(10, save.open)); });
  $('endlessBtn').addEventListener('click', () => { S.boot(); if (endlessOpen()) brief(0); else { $('titleLine').textContent = '무한 야간은 5일차를 마치면 열립니다.'; } });
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code;
    if (k === 'KeyM') { if (!e.repeat) setMute(!save.mute); return; }
    const inGame = document.body.dataset.screen === 'game';
    if (!$('modal').hidden) {
      if ((k === 'KeyP' || k === 'Escape') && paused) resume();
      else if (k === 'KeyR' && $('card').querySelector('[data-m=retry]')) $('card').querySelector('[data-m=retry]').click();
      else if (k === 'Enter' && document.activeElement === $('card')) { const b = $('card').querySelector('.btn.big'); if (b) { e.preventDefault(); b.click(); } }
      return;
    }
    if (!inGame) { if (k === 'Escape') go('title'); return; }
    if (!sh || sh.over) return; if (k === 'KeyP' || k === 'Escape') { pause(); return; }
    const ae = document.activeElement; if ((k === 'Enter' || k === 'Space') && ae && ae.tagName === 'BUTTON' && ae.matches(':focus-visible')) return;
    const o = sh.overlay, f = sh.front, num = /^(Digit|Numpad)[1-4]$/.test(k) ? +k.slice(-1) : 0; let a = null;
    if (k === 'Space') { e.preventDefault(); if (o && o.type === 'tug') { if (!e.repeat) a = { act: 'tug' }; } else if (!o && !e.repeat) a = f && f.sleep ? { act: 'wake' } : { act: 'scan', id: 0 }; }
    else if (k === 'Enter') { e.preventDefault(); if (!o && !e.repeat) a = { act: 'pay' }; }
    else if (e.repeat) return;
    else if (o && o.type === 'id' && (k === 'ArrowLeft' || k === 'ArrowRight')) a = { act: 'judge', v: k === 'ArrowRight' ? '1' : '0' };
    else if (o && o.type === 'talk' && num && num < 4) a = { act: 'reply', i: num - 1 };
    else if (!o && num) { if (f && f.boxes.length) a = { act: 'label', size: 'SMLX'[num - 1] }; else if (num < 3) { if (cfg.promo) a = { act: 'promo', tag: num === 1 ? '1+1' : '2+1' }; } else if (num === 3) a = { act: 'bag' }; else if (cfg.alc) a = { act: 'id' }; }
    else if ('KeyQ KeyW'.includes(k)) a = { act: 'oven', i: k === 'KeyQ' ? 0 : 1 };
    else { const i = ['KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyX', 'KeyC'].indexOf(k); if (i >= 0) a = { act: 'bin', i }; }
    if (a) { S.boot(); act(a); }
  });
  addEventListener('keyup', (e) => { if (e.code === 'Space' && document.body.dataset.screen === 'game' && $('modal').hidden && !(document.activeElement && document.activeElement.matches('button:focus-visible'))) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  document.addEventListener('dblclick', (e) => e.preventDefault());

  /* ---------- 시작 ---------- */
  $('store').innerHTML = A.store();
  function cover() { const wide = innerWidth >= 760 && innerWidth > innerHeight; $('frontArt').innerHTML = wide ? A.frontSvg('-590 -30 1470 830', 'xMaxYMax meet') : A.frontSvg('60 -1310 880 2500', 'xMidYMax slice'); }
  let cv = 0; cover(); addEventListener('resize', () => { clearTimeout(cv); cv = setTimeout(cover, 120); });
  setMute(!!save.mute); title();
})();
