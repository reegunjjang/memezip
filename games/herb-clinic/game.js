/* 진행: 메뉴, 스테이지, 손님, 저장, 입력 */
(function () {
  'use strict';
  const D = window.HC, A = window.HCArt, S = window.HCAudio, St = window.HCSteps;
  const $ = function (id) { return document.getElementById(id); };
  const KEY = 'herb-clinic-v1', PASS = 60, STARS = [60, 78, 91];
  const pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  const shuffle = function (a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const between = function (r) { return r[0] + Math.floor(Math.random() * (r[1] - r[0] + 1)); };
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- 저장 ---- */
  const blank = function () { return { stars: Array(10).fill(0), best: Array(10).fill(0), served: 0, endless: 0, endlessServed: 0, muted: false, name: '' }; };
  let save = blank();
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (r && typeof r === 'object') {
      for (let i = 0; i < 10; i++) { save.stars[i] = Math.max(0, Math.min(3, Math.floor(Number(r.stars && r.stars[i])) || 0)); save.best[i] = Math.max(0, Math.min(100, Number(r.best && r.best[i]) || 0)); }
      ['served', 'endless', 'endlessServed'].forEach(function (k) { save[k] = Math.max(0, Math.floor(Number(r[k])) || 0); });
      save.muted = r.muted === true; save.name = typeof r.name === 'string' ? r.name.slice(0, 10) : '';
    }
  } catch (e) { save = blank(); }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
  const total = function () { return save.stars.reduce(function (a, b) { return a + b; }, 0); };
  const unlocked = function (i) { return i === 0 || save.stars[i - 1] > 0; };
  const rank = function () { const t = total(); return D.RANKS.filter(function (r) { return t >= r.min; }).pop(); };

  const STAR = '<path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/>';
  const starSvg = function (n) { let o = ''; for (let i = 0; i < 3; i++) o += '<svg viewBox="0 0 24 24" aria-hidden="true"' + (i < n ? ' class="on"' : '') + '>' + STAR + '</svg>'; return o; };
  const HEART = '<path d="M12 21C5 15.4 2 12 2 7.9 2 4.9 4.3 3 6.9 3 9 3 11 4.2 12 6.2 13 4.2 15 3 17.1 3 19.7 3 22 4.900 22 7.900 22 12 19 15.400 12 21z"/>';
  const SND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z"/>', ON = '<path d="M16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/></svg>', OFF = '<path d="M17 9.500l5 5M22 9.500l-5 5"/></svg>';

  function paintMute() {
    document.querySelectorAll('.js-mute').forEach(function (b) { b.innerHTML = SND + (save.muted ? OFF : ON); b.setAttribute('aria-pressed', String(save.muted)); b.setAttribute('aria-label', save.muted ? '소리 켜기' : '소리 끄기'); });
  }
  function toggleMute() { save.muted = !save.muted; S.unlock(); S.setMuted(save.muted); store(); paintMute(); if (!save.muted) S.play('click'); }

  /* ---- 메뉴 ---- */
  function nextStage() { for (let i = 0; i < 10; i++) if (!save.stars[i]) return i; return 9; }
  function paintMenu() {
    const n = nextStage(), all = save.stars.every(Boolean);
    $('starTotal').textContent = '별 ' + total() + ' / 30';
    $('btnStart').textContent = total() ? (all ? '10일차 다시 진료' : (n + 1) + '일차 이어서 진료') : '진료 시작';
    $('stageGrid').innerHTML = D.STAGES.map(function (s, i) {
      const u = unlocked(i);
      return '<button class="drawer" type="button" data-stage="' + i + '"' + (u ? '' : ' disabled') + ' aria-label="' + (i + 1) + '일차 ' + s.name + (u ? ', 별 ' + save.stars[i] + '개' : ', 잠김') + '"><span class="no">' + (i + 1) + '</span><span><span class="nm">' + s.name + '</span><span class="st">' + (u ? starSvg(save.stars[i]) : '잠긴 서랍') + '</span></span></button>';
    }).join('');
    $('btnEndless').innerHTML = '<span class="no">무한</span><span><span class="nm">무한 진료</span><span class="st">' + (save.endless ? '최고 ' + save.endless + '점, 손님 ' + save.endlessServed + '명' : '하트 세 개가 떨어질 때까지') + '</span></span>';
  }
  function paintSign() {
    const c = $('signArt'), w = c.clientWidth, h = c.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (!w) return;
    c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k);
    const sh = Math.max(24, h * 0.14), r = Math.min(w * 0.115, h * 0.285), x = w - r * (w > 700 ? 2.6 : 1.72), y = h - sh * 0.72 - r * 0.82;
    g.fillStyle = '#94502f'; g.fillRect(0, h - sh, w, sh); g.fillStyle = '#ad6540'; g.fillRect(0, h - sh, w, 3);
    g.strokeStyle = 'rgba(251,248,238,.4)'; g.lineWidth = r * 0.11; g.lineCap = 'round';
    [-0.34, 0.02, 0.36].forEach(function (d, i) { const yy = y - r * (1.25 + (i % 2) * 0.16); g.beginPath(); g.moveTo(x + d * r, yy); g.bezierCurveTo(x + (d - 0.22) * r, yy - r * 0.22, x + (d + 0.22) * r, yy - r * 0.34, x + d * r, yy - r * 0.58); g.stroke(); });
    A.pot(g, x, y, r, {});
    const hs = sh * 0.42, ids = D.HERB_IDS, step = hs * 2.6, cnt = Math.min(12, Math.floor((x - r * 1.5 - 20) / step));
    for (let i = 0; i < cnt; i++) A.herb(g, ids[i], 26 + hs + i * step, h - sh * 0.5, hs, i);
  }

  /* ---- 진행 상태 ---- */
  let run = null, G = null, step = null, playing = false, raf = 0, last = 0, delay = 0, after = null, serveT = 0, toastT = 0, shakeT = 0, lastSec = -1;
  const cv = $('cv'), ctx = cv.getContext('2d');

  function resize() {
    if ($('play').hidden) { paintSign(); return; }
    const v = $('view'), w = v.clientWidth, h = v.clientHeight, k = Math.min(2, devicePixelRatio || 1);
    if (!w || !h) return;
    cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    if (G) { G.dpr = k; G.W = w; G.H = h; }
    if (step) { step.layout(w, h); draw(); }
  }

  function endlessCfg(n) {
    const lv = Math.min(9, 1 + Math.floor(n / 2)), c = Object.assign({}, D.STAGES[lv]);
    c.t = Math.max(58, c.t - Math.max(0, n - 14) * 1.5); return c;
  }
  function start(stage) {
    S.unlock(); S.setMuted(save.muted);
    document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); });
    run = { stage: stage, endless: stage < 0, idx: 0, lives: stage < 0 ? 3 : 2, max: stage < 0 ? 3 : 2, res: [], points: 0, streak: 0, faces: shuffle(D.PEOPLE), cases: shuffle(D.CASES) };
    if (!run.endless) { run.cfg = D.STAGES[stage]; run.cab = shuffle(shuffle(D.HERB_IDS).slice(0, run.cfg.d)); }
    $('menu').hidden = true; $('play').hidden = false; document.documentElement.classList.add('playing'); $('served').hidden = true;
    playing = true; newCustomer();
    if (!run.endless) toast(run.cfg.tip); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function newCustomer() {
    if (run.endless) { run.cfg = endlessCfg(run.idx); run.cab = shuffle(shuffle(D.HERB_IDS).slice(0, run.cfg.d)); }
    const c = run.cfg, kase = run.cases[run.idx % run.cases.length];
    const rx = shuffle(run.cab).slice(0, between(c.h)).map(function (id) { const h = D.HERBS[id]; return { id: id, ko: h.ko, han: h.han, pw: h.pw, target: Math.round(h.pw * between(h.n) * 10) / 10, done: false, score: 0 }; });
    G = {
      cfg: c, cabinet: run.cab, dpr: 1, kbd: G ? G.kbd : false,
      cust: { p: run.faces[run.idx % run.faces.length], tang: kase.tang, say: kase.say, rx: rx, time: c.t, limit: c.t, wrong: 0, part: {} },
      toast: toast, sync: sync, done: stepDone, burnt: function () { leave('burnt'); },
      wrong: function () { G.cust.wrong++; G.cust.time -= 3; },
      fireInput: function (v) { $('fire').value = Math.round(v * 100); },
      urge: function (on) { $('btnLid').classList.toggle('urge', on); },
      shake: function () { if (!reduced || !reduced.matches) shakeT = 0.35; }
    };
    $('custFace').innerHTML = A.person(G.cust.p, 'calm'); $('custWho').textContent = G.cust.p.who; $('custSay').textContent = G.cust.say;
    $('rxTitle').textContent = G.cust.tang; lastSec = -1; after = null; delay = 0;
    paintHud(); setStep(0);
  }
  function setStep(i) {
    G.at = i; if (step) step.release();
    step = [St.Weigh, St.Brew, St.Pack][i](G);
    ['ctlWeigh', 'ctlBrew', 'ctlPack'].forEach(function (id, k) { $(id).hidden = k !== i; });
    $('steps').childNodes.forEach(function (li, k) { li.className = k < i ? 'done' : k === i ? 'on' : ''; if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    $('keyHint').innerHTML = [
      '<b>방향키</b>서랍 고르기<br><b>스페이스</b>열기, 누르면 붓기<br><b>백스페이스</b>덜기<br><b>엔터</b>담기',
      '<b>방향키</b>불 조절<br><b>스페이스</b>뚜껑 열기',
      '<b>← →</b>봉지 옮기기<br><b>스페이스</b>누르면 따르기, 접기'
    ][i];
    sync(); resize();
  }
  function stepDone(score) {
    G.cust.part[['weigh', 'brew', 'pack'][G.at]] = score;
    if (G.at < 2) { const n = G.at + 1; if (n === 2) S.play('phase'); wait(0.55, function () { setStep(n); }); } else serve();
  }
  function wait(s, fn) { delay = s; after = fn; }

  function serve() {
    const c = G.cust, p = c.part, bonus = c.time / c.limit > 0.4 ? 4 : c.time / c.limit > 0.2 ? 2 : 0;
    const sc = Math.round(Math.max(0, Math.min(100, p.weigh * 0.4 + p.brew * 0.35 + p.pack * 0.25 - c.wrong * 4 + bonus)));
    const mood = sc >= 90 ? 'great' : sc >= 75 ? 'good' : sc >= 50 ? 'soso' : 'bad';
    run.res.push({ s: sc, p: p }); save.served++;
    if (mood === 'bad') { run.lives--; run.streak = 0; } else { run.streak = sc >= 75 ? run.streak + 1 : 0; run.points += sc + Math.max(0, run.streak - 1) * 5; }
    if (run.endless) keepEndless();
    store(); S.play(mood === 'bad' ? 'leave' : 'chime');
    card(sc, { great: '명의', good: '합격', soso: '보통', bad: '불만' }[mood], pick(D.LINES[mood]), mood === 'great' || mood === 'good' ? 'great' : mood === 'bad' ? 'bad' : 'calm',
      '<dl><dt>저울질</dt><dd>' + Math.round(p.weigh) + '</dd><dt>달이기</dt><dd>' + Math.round(p.brew) + '</dd><dt>포장</dt><dd>' + Math.round(p.pack) + '</dd>' + (c.wrong ? '<dt>엉뚱한 서랍</dt><dd>-' + c.wrong * 4 + '</dd>' : '') + (bonus ? '<dt>빠른 조제</dt><dd>+' + bonus + '</dd>' : '') + '</dl>');
  }
  function leave(why) {
    if (serveT > 0 || !playing) return;
    if (step) step.release(); G.urge(false);
    run.lives--; run.streak = 0; run.res.push({ s: 0, p: null }); S.play('leave');
    card(0, '이탈', pick(D.LINES[why]), 'bad', '<p style="margin:12px 0 8px">' + (why === 'late' ? '시간이 다 됐어요.' : '약을 태웠어요.') + ' 하트가 하나 줄었습니다.</p>');
  }
  function card(sc, seal, line, face, body) {
    serveT = 3.6; after = null; delay = 0;
    $('custFace').innerHTML = A.person(G.cust.p, face); $('custSay').textContent = line;
    $('served').innerHTML = '<span class="card" style="display:block"><span class="big"><span>' + (sc ? sc + '점' : '다음 기회에') + '</span><span class="seal">' + seal + '</span></span>' + body + '<small>눌러서 넘기기</small></span>';
    $('served').hidden = false; paintHud();
  }
  function advance() {
    if (serveT <= 0 || serveT > 3.15) return;
    serveT = 0; $('served').hidden = true; run.idx++;
    if (run.lives <= 0 || (!run.endless && run.idx >= run.cfg.c)) finish(); else newCustomer();
  }
  function keepEndless() { if (run.points > save.endless) { save.endless = run.points; run.record = true; } save.endlessServed = Math.max(save.endlessServed, run.idx + 1); }

  function finish() {
    playing = false; cancelAnimationFrame(raf); if (step) step.release();
    const avg = run.res.length ? Math.round(run.res.reduce(function (a, r) { return a + r.s; }, 0) / (run.endless ? run.res.length : run.cfg.c)) : 0;
    const ok = run.res.filter(function (r) { return r.p; }), mean = function (k) { return ok.length ? Math.round(ok.reduce(function (a, r) { return a + r.p[k]; }, 0) / ok.length) : 0; };
    let stats = '', next = $('btnNext'), again = $('btnAgain'), clear = false, stars = 0;
    if (run.endless) {
      $('resTitle').textContent = '오늘 진료 끝'; $('resStars').hidden = true;
      $('resLine').textContent = run.record ? '최고 기록이에요. 셔터 내리고 쉬세요.' : '최고 기록은 ' + save.endless + '점이에요.';
      stats = '<dt>점수</dt><dd>' + run.points + '점</dd><dt>약을 받아 간 손님</dt><dd>' + ok.length + '명</dd>';
      next.hidden = false; next.textContent = '다시 진료'; again.hidden = true;
    } else {
      clear = run.lives > 0 && avg >= PASS; stars = clear ? STARS.filter(function (s) { return avg >= s; }).length : 0;
      if (clear) { save.stars[run.stage] = Math.max(save.stars[run.stage], stars); save.best[run.stage] = Math.max(save.best[run.stage], avg); store(); }
      $('resStars').hidden = false; $('resStars').innerHTML = starSvg(stars); $('resStars').setAttribute('aria-label', '별 ' + stars + '개');
      $('resTitle').textContent = clear ? (run.stage + 1) + '일차 진료 완료' : '오늘은 여기까지';
      $('resLine').textContent = clear ? (stars === 3 ? '골목에 소문이 쫙 났어요.' : '별 하나 더는 평균 ' + STARS[stars] + '점부터예요.') : run.lives <= 0 ? '하트가 다 떨어졌어요. 바로 다시 해 보세요.' : '평균 ' + PASS + '점을 넘겨야 해요.';
      next.hidden = clear && run.stage === 9; next.textContent = clear ? (run.stage + 2) + '일차 열기' : '바로 다시 도전'; again.hidden = !clear; again.textContent = run.stage === 9 ? '10일차 다시 하기' : '이 날 다시 하기';
      stats = '<dt>평균 점수</dt><dd>' + avg + '점</dd>';
    }
    stats += '<dt>저울질</dt><dd>' + mean('weigh') + '</dd><dt>달이기</dt><dd>' + mean('brew') + '</dd><dt>포장</dt><dd>' + mean('pack') + '</dd>';
    $('resStats').innerHTML = stats; $('btnResCert').hidden = !(clear || run.endless);
    run.clear = clear; $('dlgResult').showModal();
    if (clear) for (let i = 0; i < stars; i++) setTimeout(function () { S.play('star', i); }, 180 * i); else if (!run.endless) S.play('wrong');
  }
  function home() {
    playing = false; cancelAnimationFrame(raf); if (step) step.release(); step = null; run = null; serveT = 0;
    document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); });
    $('play').hidden = true; $('menu').hidden = false; document.documentElement.classList.remove('playing'); paintMenu(); paintSign(); window.scrollTo(0, 0);
  }
  function pause() { if (!playing || $('dlgPause').open) return; playing = false; cancelAnimationFrame(raf); if (step) step.release(); document.querySelectorAll('.down').forEach(function (b) { b.classList.remove('down'); }); $('dlgPause').showModal(); }
  function resume() { if ($('dlgPause').open) $('dlgPause').close(); if (!run || playing) return; playing = true; last = performance.now(); raf = requestAnimationFrame(loop); }

  /* ---- 화면 갱신 ---- */
  function toast(m, kind) { const t = $('toast'); t.textContent = m; t.className = 'toast on ' + (kind || ''); toastT = 1.7; }
  function paintHud() {
    $('hudStage').textContent = run.endless ? '무한 진료' : (run.stage + 1) + '일차 ' + run.cfg.name;
    $('hudCount').textContent = run.endless ? run.points + '점' : '손님 ' + Math.min(run.idx + 1, run.cfg.c) + '/' + run.cfg.c;
    let o = ''; for (let i = 0; i < run.max; i++) o += '<svg viewBox="0 0 24 24" aria-hidden="true"' + (i < run.lives ? ' class="on"' : '') + '>' + HEART + '</svg>';
    $('hudLives').innerHTML = o; $('hudLives').setAttribute('aria-label', '남은 하트 ' + Math.max(0, run.lives) + '개');
  }
  function sync() {
    if (!step || !G) return;
    const now = step.id === 'weigh' ? step.now() : null;
    $('rxList').innerHTML = G.cust.rx.map(function (r) { return '<li class="' + (r.done ? 'done' : r.id === now ? 'now' : '') + '">' + r.ko + (G.cfg.han ? ' <small>' + r.han + '</small>' : '') + ' ' + r.target + 'g</li>'; }).join('');
    $('hint').textContent = step.hint();
    if (step.id === 'weigh') { $('btnPut').disabled = $('btnTake').disabled = !step.canPut(); }
    if (step.id === 'brew') $('btnLid').disabled = step.cooling();
    if (step.id === 'pack') { const f = step.mode() !== 'pour'; $('btnFlow').textContent = f ? '봉지 접기' : '꾹 눌러 따르기'; $('btnLeft').disabled = $('btnRight').disabled = f; }
  }
  function draw() {
    const k = G.dpr; ctx.setTransform(k, 0, 0, k, 0, 0);
    if (shakeT > 0) ctx.translate(Math.sin(shakeT * 70) * 7 * shakeT, 0);
    step.draw(ctx);
  }
  function loop(ts) {
    if (!playing) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000)); last = ts;
    if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
    if (shakeT > 0) shakeT -= dt;
    if (serveT > 0) { serveT -= dt; if (serveT <= 0) { serveT = 0.01; advance(); } if (!playing) return; }
    else {
      if (!after) {
        const c = G.cust; c.time -= dt; const s = Math.max(0, Math.ceil(c.time)), k = Math.max(0, c.time / c.limit);
        $('patBar').style.transform = 'scaleX(' + k.toFixed(3) + ')';
        if (s !== lastSec) { lastSec = s; $('patSec').textContent = s + '초'; $('patBar').parentNode.classList.toggle('low', k < 0.22); }
        if (c.time <= 0) { leave('late'); }
      }
      if (serveT <= 0) step.update(dt);
      if (after && (delay -= dt) <= 0) { const f = after; after = null; f(); }
    }
    if (step) draw();
  }

  /* ---- 입력 ---- */
  function pos(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  const live = function () { return playing && step && serveT <= 0 && !after; };
  let pid = null;
  cv.addEventListener('pointerdown', function (e) { if (e.button > 0 || pid !== null) return; S.unlock(); G && (G.kbd = false); if (!live()) return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) {} const p = pos(e); step.down(p[0], p[1]); e.preventDefault(); });
  cv.addEventListener('pointermove', function (e) { if (e.pointerId !== pid || !step) return; const p = pos(e); step.move(p[0], p[1]); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { cv.addEventListener(n, function (e) { if (e.pointerId !== pid) return; pid = null; if (step) step.up(); }); });

  function holdBtn(b) {
    const off = function () { b.classList.remove('down'); if (step) step.hold(false, 'btn'); };
    b.addEventListener('pointerdown', function (e) { if (e.button > 0 || !live()) return; S.unlock(); G.kbd = false; b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch (x) {} step.hold(true, 'btn'); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, off); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  holdBtn($('btnPour')); holdBtn($('btnFlow'));
  function act(id, fn) { $(id).addEventListener('click', function () { if (live()) fn(); if (!G || !G.kbd) $(id).blur(); }); }
  act('btnTake', function () { step.take(); }); act('btnPut', function () { step.put(); });
  act('btnLid', function () { step.lid(); });
  act('btnLeft', function () { step.step(-1); }); act('btnRight', function () { step.step(1); });
  $('fire').addEventListener('input', function () { if (step && step.id === 'brew') step.setFire(this.value / 100); });
  $('fire').addEventListener('pointerup', function () { this.blur(); });
  $('served').addEventListener('click', advance);
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target.tagName, typing = tag === 'INPUT' && e.target.type === 'text';
    if (typing) return;
    const k = e.key, code = e.code;
    if (code === 'KeyM' && !e.repeat) { toggleMute(); return; }
    if (document.querySelector('dialog[open]')) { if (code === 'KeyP' && $('dlgPause').open) resume(); return; }
    if ($('play').hidden) return;
    if (code === 'KeyP' || k === 'Escape') { e.preventDefault(); pause(); return; }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'Backspace', 'Delete', '-'].indexOf(k) < 0) return;
    if (serveT > 0) { e.preventDefault(); if (!e.repeat && (k === ' ' || k === 'Enter')) advance(); return; }
    if (tag === 'BUTTON' && (k === ' ' || k === 'Enter') && e.target.matches(':focus-visible')) {
      if (!e.target.classList.contains('hold')) return;
      e.preventDefault(); if (!e.repeat && live()) step.hold(true, 'btn'); return;
    }
    if (tag === 'INPUT' && k.indexOf('Arrow') === 0) return;
    e.preventDefault(); if (!live()) return; S.unlock(); G.kbd = true;
    const rep = step.id === 'brew' && k.indexOf('Arrow') === 0 || k === 'Backspace';
    if (e.repeat && !rep) return;
    step.key(k); sync();
  });
  document.addEventListener('keyup', function (e) { if (step) { step.keyup(e.key); if ((e.key === ' ' || e.key === 'Enter') && e.target.classList && e.target.classList.contains('hold')) step.hold(false, 'btn'); } });
  window.addEventListener('blur', function () { if (step) step.release(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });

  $('stageGrid').addEventListener('click', function (e) { const b = e.target.closest('[data-stage]'); if (b && !b.disabled) { S.unlock(); S.setMuted(save.muted); S.play('drawer'); start(Number(b.dataset.stage)); } });
  $('btnStart').addEventListener('click', function () { start(nextStage()); });
  $('btnEndless').addEventListener('click', function () { start(-1); });
  $('btnHow').addEventListener('click', function () { $('dlgHow').showModal(); });
  $('btnPause').addEventListener('click', pause);
  $('btnResume').addEventListener('click', resume);
  $('dlgPause').addEventListener('cancel', function (e) { e.preventDefault(); resume(); });
  $('dlgResult').addEventListener('cancel', function (e) { e.preventDefault(); home(); });
  $('btnRetry').addEventListener('click', function () { start(run.stage); });
  $('btnQuit').addEventListener('click', home); $('btnHome').addEventListener('click', home);
  $('btnNext').addEventListener('click', function () { start(run.endless ? -1 : run.clear ? run.stage + 1 : run.stage); });
  $('btnAgain').addEventListener('click', function () { start(run.stage); });
  document.querySelectorAll('.js-mute').forEach(function (b) { b.addEventListener('click', toggleMute); });
  document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { b.closest('dialog').close(); }); });

  /* ---- 인증서 ---- */
  let certCv = null, certJob = 0;
  async function paintCert() {
    const job = ++certJob, d = new Date();
    const c = await window.HCCert.render({ name: save.name || '이름 없는 원장', rank: rank().name, stars: total(), served: save.served, endless: save.endless, date: d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일' });
    if (job !== certJob) return; certCv = c; $('certImg').src = c.toDataURL('image/png');
  }
  function openCert() { $('certName').value = save.name; $('dlgCert').showModal(); paintCert(); }
  $('btnCert').addEventListener('click', openCert); $('btnResCert').addEventListener('click', openCert);
  $('certName').addEventListener('input', function () { save.name = this.value.trim().slice(0, 10); store(); paintCert(); });
  $('btnSaveCert').addEventListener('click', async function () {
    await paintCert(); if (!certCv) return;
    certCv.toBlob(function (b) {
      if (!b) return; const u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = 'herb-clinic-certificate.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); S.play('chime');
    }, 'image/png');
  });

  $('steps').innerHTML = $('steps').innerHTML.replace(/>\s+</g, '><').trim();
  S.setMuted(save.muted); paintMute(); paintMenu(); paintSign();
  new ResizeObserver(resize).observe($('view')); window.addEventListener('resize', resize);
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('700 30px "HC Sign"', '藥감초甘草'), document.fonts.load('700 20px "HC Text"', '감초')]).then(function () { paintSign(); if (step) resize(); }).catch(function () {});

  // 점검용 읽기 전용 상태
  window.HerbClinic = { debug: function () { return JSON.parse(JSON.stringify({ playing: playing, stage: run && run.stage, idx: run && run.idx, lives: run && run.lives, res: run && run.res, points: run && run.points, serve: serveT, waiting: !!after, time: G && G.cust.time, step: step && step.id, s: step && step.debug(), save: save })); } };
})();
