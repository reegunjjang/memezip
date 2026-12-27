(() => {
  'use strict';
  const TARGETS = [5000, 7770, 10000, 15000, 30000];
  const PEEK = 2000, MIN_STOP = 600, KEY = 'human-clock-v1';
  // [최대 평균 오차(ms), 등급, 이름, 설명, 색]
  const TIERS = [
    [150, 'SS', '인간 원자시계', '표준시를 당신에게 맞춰야 합니다', '#ffd84d'],
    [400, 'S', '인간 메트로놈', '몸속에 박자기가 들어 있군요', '#7ef0c1'],
    [800, 'A', '믿음직한 수정시계', '약속 시간에 안 늦을 관상', '#6fd3ff'],
    [1500, 'B', '느긋한 모래시계', '대충 맞는데 모래가 좀 샙니다', '#c3a6ff'],
    [3000, 'C', '흐린 날의 해시계', '구름 끼면 시간이 멈추는 편', '#ffa45c'],
    [Infinity, 'D', '차원이 다른 시간 여행자', '당신의 1초는 우리와 다릅니다', '#ff6b7a']
  ];
  const $ = id => document.getElementById(id);
  const screens = ['intro', 'play', 'result', 'final'];
  let round = 0, results = [], state = 'idle', t0 = 0, raf = 0, lockUntil = 0;
  let muted = false, peekTimer = 0, ac = null, certURL = '';

  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} }
  };
  muted = !!store.get().muted;
  const sec = ms => (ms / 1000).toFixed(2);
  const tierOf = avg => TIERS.find(t => avg <= t[0]);

  function beep(freq, dur, when = 0, type = 'square', vol = .08) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when;
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g).connect(ac.destination);
      o.start(t); o.stop(t + dur);
    } catch {}
  }
  function paintMute() {
    $('mute').textContent = muted ? '🔇 소리 끔' : '🔊 소리 켬';
    $('mute').setAttribute('aria-pressed', muted);
  }
  function show(name) {
    screens.forEach(s => $(s).hidden = s !== name);
    lockUntil = performance.now() + 350; // 연타로 화면이 넘어가는 것 방지
  }
  function home() {
    state = 'idle';
    const s = store.get();
    $('best').textContent = s.best != null ? `내 최고 기록: 평균 ${s.best}ms · ${s.tier}` : '';
    $('progress').textContent = '인간 시계 테스트';
    show('intro');
  }
  function ready(msg) {
    state = 'ready';
    cancelAnimationFrame(raf); clearTimeout(peekTimer);
    $('progress').textContent = `ROUND ${round + 1} / ${TARGETS.length}`;
    $('target').textContent = sec(TARGETS[round]) + '초';
    $('clock').classList.remove('hidden-time');
    $('time').textContent = '0.00';
    $('hint').textContent = msg || '시작하면 2초 동안만 시계가 보여요';
    $('act').textContent = '시작';
    $('act').classList.remove('stop');
    show('play');
  }
  function start(at) {
    state = 'running'; t0 = at;
    $('act').textContent = '멈춰!';
    $('act').classList.add('stop');
    $('hint').textContent = '초침 소리를 잘 기억해 두세요';
    // 똑딱은 시계가 보이는 2초 동안만 (이후엔 순수 감각)
    clearTimeout(peekTimer);
    peekTimer = setTimeout(cover, PEEK);
    beep(1500, .05); beep(1100, .05, 1);
    loop();
  }
  function cover() {
    if (state !== 'running' || $('clock').classList.contains('hidden-time')) return;
    $('clock').classList.add('hidden-time');
    $('time').textContent = '?';
    $('hint').textContent = '지금부터는 머릿속으로…';
  }
  function loop() {
    const el = performance.now() - t0;
    if (el < PEEK) $('time').textContent = sec(Math.max(0, el));
    else cover();
    if (el > TARGETS[round] * 2 + 15000) return ready('너무 오래 지났어요. 이 라운드를 다시 해요');
    raf = requestAnimationFrame(loop);
  }
  function stop(at) {
    const el = at - t0;
    if (el < MIN_STOP) return;
    cancelAnimationFrame(raf); clearTimeout(peekTimer);
    state = 'result';
    const target = TARGETS[round], diff = Math.round(el - target), err = Math.abs(diff);
    results.push({ target, time: el, diff, err });
    $('r-label').textContent = `목표 ${sec(target)}초 · 내 기록`;
    $('r-time').textContent = sec(el) + '초';
    $('r-diff').textContent = err === 0 ? '오차 0ms 완벽!' : `${err}ms ${diff > 0 ? '늦음 🐢' : '빠름 🐇'}`;
    const rel = err / target;
    $('r-comment').textContent = rel < .01 ? '소름… 시계 보고 한 거 아니죠?' : rel < .03 ? '거의 기계입니다' : rel < .08 ? '꽤 감이 좋아요' : rel < .2 ? '머릿속 초침이 살짝 삐끗' : '혹시 다른 행성 시간 쓰세요?';
    $('next').textContent = round === TARGETS.length - 1 ? '인증서 받기' : '다음 라운드';
    if (err <= 200) { beep(880, .12, 0, 'triangle', .15); beep(1320, .25, .12, 'triangle', .15); }
    else beep(220, .25, 0, 'sawtooth');
    show('result');
  }
  function finish() {
    state = 'final';
    const avg = Math.round(results.reduce((a, r) => a + r.err, 0) / results.length);
    const tier = tierOf(avg), s = store.get();
    const isBest = s.best == null || avg < s.best;
    s.plays = (s.plays || 0) + 1;
    s.last = { avg, tier: tier[2] };
    if (isBest) { s.best = avg; s.tier = tier[2]; }
    store.set(s);
    certURL = drawCert(avg, tier);
    $('cert').src = certURL;
    $('progress').textContent = isBest ? '🏆 최고 기록!' : '결과 인증서';
    [523, 659, 784, 1046].forEach((f, i) => beep(f, .2, i * .11, 'triangle', .15));
    show('final');
  }
  function drawCert(avg, tier) {
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1350;
    const x = c.getContext('2d'), color = tier[4];
    const text = (str, px, y, fill, weight = 800, at = 540, align = 'center') => {
      x.font = `${weight} ${px}px system-ui,"Apple SD Gothic Neo","Noto Sans KR",sans-serif`;
      x.fillStyle = fill; x.textAlign = align; x.fillText(str, at, y, 940);
    };
    x.fillStyle = '#0b0d17'; x.fillRect(0, 0, 1080, 1350);
    x.strokeStyle = color; x.lineWidth = 10; x.strokeRect(30, 30, 1020, 1290);
    x.lineWidth = 2; x.strokeRect(50, 50, 980, 1250);
    text('HUMAN ATOMIC CLOCK', 30, 130, '#9aa0bd', 700);
    text('인간 원자시계 인증서', 76, 230, '#f4f1e8', 900);
    text(tier[1], 190, 450, color, 900);
    text(tier[2], 68, 555, color, 900);
    text(tier[3], 36, 618, '#f4f1e8', 500);
    text('5라운드 평균 오차', 34, 710, '#9aa0bd', 600);
    text(`${avg.toLocaleString('ko-KR')}ms`, 120, 830, '#ffffff', 900);
    text('목표', 28, 905, '#9aa0bd', 600, 130, 'left');
    text('내 기록', 28, 905, '#9aa0bd', 600, 600, 'right');
    text('오차', 28, 905, '#9aa0bd', 600, 950, 'right');
    results.forEach((r, i) => {
      const y = 970 + i * 58;
      x.fillStyle = '#1b1f33'; x.fillRect(100, y - 40, 880, 50);
      text(sec(r.target) + '초', 34, y - 3, '#f4f1e8', 700, 130, 'left');
      text(sec(r.time) + '초', 34, y - 3, '#f4f1e8', 700, 600, 'right');
      text(`${r.diff > 0 ? '+' : r.diff < 0 ? '−' : '±'}${r.err}ms`, 34, y - 3, color, 800, 950, 'right');
    });
    const d = new Date();
    text(`${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} · 너도 10.00초 맞춰봐 → memezip.me`, 30, 1272, '#9aa0bd', 600);
    return c.toDataURL('image/png');
  }
  function save() {
    const bin = atob(certURL.split(',')[1]);
    const url = URL.createObjectURL(new Blob([Uint8Array.from(bin, ch => ch.charCodeAt(0))], { type: 'image/png' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'human-clock-certificate.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  // 시작/정지는 누르는 순간(pointerdown/keydown)의 시각으로 측정
  function press(at) {
    if (state === 'running') stop(at);
    else if (state === 'ready' && performance.now() >= lockUntil) start(at);
  }
  $('act').addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault(); press(e.timeStamp);
  });
  // 키보드(Enter)로 버튼을 누른 경우
  $('act').addEventListener('click', e => { if (e.detail === 0) press(e.timeStamp); });

  const unlocked = () => performance.now() >= lockUntil;
  $('go').addEventListener('click', () => { if (unlocked()) { round = 0; results = []; beep(1200, .06); ready(); } });
  $('next').addEventListener('click', () => {
    if (!unlocked()) return;
    if (++round < TARGETS.length) ready(); else finish();
  });
  $('retry').addEventListener('click', () => { if (unlocked()) home(); });
  $('save').addEventListener('click', save);
  $('mute').addEventListener('click', () => {
    muted = !muted;
    const s = store.get(); s.muted = muted; store.set(s);
    if (ac) muted ? ac.suspend() : ac.resume();
    paintMute();
  });
  document.addEventListener('keydown', e => {
    if (e.code !== 'Space') return;
    e.preventDefault();
    if (e.repeat) return;
    if (state === 'ready' || state === 'running') return press(e.timeStamp);
    const id = { idle: 'go', result: 'next', final: 'retry' }[state];
    if (id) $(id).click();
  });
  document.addEventListener('keyup', e => { if (e.code === 'Space') e.preventDefault(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'running') ready('화면을 벗어나서 이 라운드는 다시 해요');
  });
  paintMute();
  home();
})();
