'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('pan'), ctx = canvas.getContext('2d');
  const touch = matchMedia('(pointer: coarse)').matches;
  const spots = Array.from({ length: 6 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 3;
    return { x: 300 + Math.cos(a) * 182, y: 300 + Math.sin(a) * 182 };
  });
  const MAX_HP = 10; // 반 칸 단위
  let best = 0;
  try { best = Number(localStorage.getItem('dumplingFlip.best')) || 0; } catch (e) {}
  let state = 'ready', S, dumplings = [], fx = [], last = 0, lockUntil = 0, certCanvas = null;

  // 진행 시간에 따라 빨라지고 판정이 좁아짐
  function level() {
    const k = Math.min(1, S.t / 90);
    return {
      beat: .62 - .24 * k,
      cook: 3.1 - 1.5 * k,
      good: Math.max(.2, .48 - .2 * k - Math.max(0, S.t - 90) * .001),
      perfect: .17 - .07 * k
    };
  }
  // 새 면의 황금 시점을 박자 위의 빈칸에 배치
  function schedule(d, delay = 0) {
    const L = level();
    let g = Math.ceil((S.t + delay + L.cook + Math.random() * 1.2) / L.beat) * L.beat;
    while (dumplings.some(o => o !== d && Math.abs(o.gold - g) < L.beat * .9)) g += L.beat;
    Object.assign(d, { start: S.t + delay, gold: g, good: L.good, perfect: L.perfect, cued: false });
  }
  const fresh = (d, delay) => { Object.assign(d, { side: 0, firstColor: null, flip: 0, burnt: 0 }); schedule(d, delay); };

  function start() {
    Sound.init();
    S = { t: 0, score: 0, combo: 0, maxCombo: 0, hp: MAX_HP, perfect: 0, served: 0, burnt: 0, beatAt: 0, beats: 0 };
    dumplings = []; fx = [];
    // 첫 여섯 번은 한 박자씩 차례대로 황금빛이 됨
    spots.forEach((p, i) => {
      dumplings.push({ x: p.x, y: p.y, n: i + 1, side: 0, firstColor: null, flip: 0, burnt: 0, start: 0, gold: 1.9 + i * .62, good: .5, perfect: .18, cued: false });
    });
    state = 'play'; certCanvas = null;
    $('start').hidden = $('result').hidden = true;
    $('app').classList.remove('over');
    if (document.activeElement) document.activeElement.blur();
    Sound.sizzle(true);
    hud();
  }

  function hud() {
    $('score').textContent = (S ? S.score : 0).toLocaleString('ko-KR');
    $('combo').textContent = S ? S.combo : 0;
    $('best').textContent = best.toLocaleString('ko-KR');
    const hp = S ? S.hp : MAX_HP;
    $('hearts').textContent = '●'.repeat(hp >> 1) + (hp % 2 ? '◐' : '') + '○'.repeat((MAX_HP - hp) >> 1);
    $('hearts').setAttribute('aria-label', hp / 2 + '칸');
  }
  const pop = (d, text, color) => fx.push({ x: d.x, y: d.y - 45, text, color, age: 0 });

  function hurt(n) {
    S.combo = 0;
    S.hp = Math.max(0, S.hp - n);
    if (navigator.vibrate) navigator.vibrate(n * 35);
    if (!S.hp) finish();
  }

  function tap(d) {
    if (state !== 'play' || !d || d.burnt || S.t < d.start + .2) return;
    const diff = S.t - d.gold;
    if (diff < -d.good) {                       // 설익음: 그 면은 그대로 익는 중
      if (S.t < (d.earlyUntil || 0)) return;
      d.earlyUntil = S.t + .35;
      pop(d, '아직 설익음!', '#fff'); Sound.early(); hurt(1);
    } else {
      const perfect = Math.abs(diff) <= d.perfect;
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      const pts = (perfect ? 100 : 60) + Math.min(S.combo, 30) * (perfect ? 8 : 4);
      S.score += pts;
      if (perfect) { S.perfect++; Sound.perfect(S.combo); } else Sound.good();
      pop(d, (perfect ? '바삭!! +' : '좋아 +') + pts, perfect ? '#ffd23f' : '#ffe9c2');
      if (perfect && S.combo % 10 === 0 && S.hp < MAX_HP) { S.hp++; fx.push({ x: 300, y: 300, text: '체력 회복!', color: '#9dff9d', age: 0 }); }
      const color = Art.crust(perfect ? 1 : diff < 0 ? .85 : 1.08);
      if (d.side === 0) {
        d.side = 1; d.firstColor = color; d.flip = .28; schedule(d);
      } else {
        S.served++; S.score += 150;
        fx.push({ x: d.x, y: d.y, age: 0, color, base: d.firstColor });
        Sound.serve(); fresh(d, .45);
      }
    }
    hud();
  }
  const urgent = () => dumplings.filter(d => !d.burnt && S.t >= d.start + .2).sort((a, b) => (a.gold - a.good) - (b.gold - b.good))[0];

  function update(dt) {
    S.t += dt;
    if (S.t >= S.beatAt) { Sound.beat(S.beats++); S.beatAt = S.t + level().beat; }
    for (const d of dumplings) {
      d.flip = Math.max(0, d.flip - dt);
      if (d.burnt) { if (S.t >= d.burnt) fresh(d, .2); continue; }
      if (!d.cued && S.t >= d.gold - d.perfect) { d.cued = true; Sound.ready(); }
      if (S.t > d.gold + d.good) {
        d.burnt = S.t + .9; S.burnt++;
        pop(d, '탔다!', '#ff7b54'); Sound.burn(); hurt(2); hud();
        if (state !== 'play') return;
      }
    }
  }

  function finish() {
    state = 'over';
    lockUntil = performance.now() + 900;
    Sound.sizzle(false); Sound.over();
    const record = S.score > best;
    if (record) { best = S.score; try { localStorage.setItem('dumplingFlip.best', best); } catch (e) {} }
    const now = new Date();
    certCanvas = Cert.draw({ score: S.score, perfect: S.perfect, maxCombo: S.maxCombo, served: S.served, burnt: S.burnt, date: `${now.getFullYear()}.${now.getMonth() + 1}.${now.getDate()}` });
    $('certImg').src = certCanvas.toDataURL('image/png');
    $('summary').textContent = `${record ? '🎉 신기록! ' : ''}${S.score.toLocaleString('ko-KR')}점 · ${Cert.rank(S.score)[1]}`;
    $('result').hidden = false;
    $('app').classList.add('over');
    hud();
  }

  function save() {
    if (!certCanvas) return;
    certCanvas.toBlob(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'mandu-certificate.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }, 'image/png');
  }

  function drawPan() {
    ctx.clearRect(0, 0, 600, 600);
    ctx.fillStyle = '#140b08'; ctx.beginPath(); ctx.arc(300, 300, 298, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(250, 220, 40, 300, 300, 290);
    g.addColorStop(0, '#5b4a43'); g.addColorStop(1, '#2a201d');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(300, 300, 282, 0, 7); ctx.fill();
  }
  function drawDumpling(d, now) {
    const t = S ? S.t : 0;
    ctx.save(); ctx.translate(d.x, d.y);
    const wait = d.start - t;
    if (wait > 0) ctx.translate(0, -wait * 160);
    const span = d.gold - d.start;
    // 황금 시점에 1, 타는 순간 1.14 이상
    let cook = d.burnt ? 1.35 : Math.max(0, t - d.start) / span;
    if (!d.burnt && t > d.gold) cook = 1 + (t - d.gold) / d.good * .14;
    const inWindow = !d.burnt && S && t >= d.gold - d.good && wait <= 0;
    const inPerfect = inWindow && Math.abs(t - d.gold) <= d.perfect;

    if (S && !d.burnt && wait <= 0) {          // 타이머 고리
      const total = span + d.good, at = v => -Math.PI / 2 + Math.PI * 2 * v / total;
      const arc = (a, b, color, w) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, 84, at(a), at(b)); ctx.stroke(); };
      arc(0, total, '#0007', 10);
      arc(span - d.good, total, '#a86a12', 10);
      arc(span - d.perfect, span + d.perfect, '#ffd23f', 14);
      arc(0, Math.min(total, t - d.start), inWindow ? '#fff' : '#d9c7b4', 5);
    }
    if (inWindow) {
      ctx.fillStyle = inPerfect ? 'rgba(255,205,50,.45)' : 'rgba(255,170,30,.22)';
      ctx.beginPath(); ctx.arc(0, 0, 76, 0, 7); ctx.fill();
    }
    // 지글지글 기포
    ctx.fillStyle = '#ffd98a88';
    for (let i = 0; i < 7; i++) {
      const p = (now / 500 + i * .37 + d.n) % 1;
      ctx.beginPath(); ctx.arc(-54 + i * 18, 40 + Math.sin(i * 9) * 7, 1 + p * 4, 0, 7); ctx.fill();
    }
    if (inPerfect) ctx.translate(Math.sin(now / 25) * 2.5, 0);
    if (d.flip > 0) {
      const p = 1 - d.flip / .28;
      ctx.translate(0, -Math.sin(p * Math.PI) * 42);
      ctx.scale(1, Math.max(.12, Math.abs(Math.cos(p * Math.PI))));
    }
    const top = d.firstColor || Art.crust(.08);
    Art.dumpling(ctx, 66, d.burnt ? Art.crust(1.3) : top, Art.crust(cook), d.burnt ? 'burnt' : inWindow ? 'happy' : 'calm');
    // 익는 면의 색을 몸통에도 살짝 비춤
    if (!d.burnt && cook > .3) {
      ctx.globalAlpha = Math.min(.45, (cook - .3) * .6);
      ctx.fillStyle = Art.crust(cook);
      ctx.beginPath(); ctx.ellipse(0, 30, 54, 13, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (inWindow) { ctx.font = '900 27px system-ui,sans-serif'; label('지금!', 0, -58, '#ffd23f'); }
    if (!touch) { ctx.font = '700 17px system-ui,sans-serif'; label(d.n, 0, 70, '#fff'); }
    if (d.side && !d.burnt) { ctx.font = '700 16px system-ui,sans-serif'; label('2면', 56, -48, '#ffe9c2'); }
    ctx.restore();
  }
  function label(s, x, y, color) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = '#2b1710'; ctx.strokeText(s, x, y);
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  }

  function frame(now) {
    const dt = Math.max(0, Math.min(.1, (now - last) / 1000 || 0));
    last = now;
    if (state === 'play' && !document.hidden) update(dt);
    if (state !== 'over') {
      drawPan();
      const list = dumplings.length ? dumplings : spots.map((p, i) => ({ ...p, n: i + 1, start: 0, gold: 1, good: 0, side: 0, flip: 0, burnt: 0 }));
      list.forEach(d => drawDumpling(d, now));
      fx = fx.filter(f => (f.age += dt) < .8);
      for (const f of fx) {
        ctx.save(); ctx.globalAlpha = Math.min(1, (0.8 - f.age) * 3);
        if (f.text) { ctx.font = '900 34px system-ui,sans-serif'; label(f.text, Math.max(120, Math.min(480, f.x)), f.y - f.age * 50, f.color); }
        else {                                 // 접시로 날아가는 완성 만두
          const p = f.age / .8;
          ctx.translate(f.x + (560 - f.x) * p * p, f.y + (600 - f.y) * p * p - Math.sin(p * Math.PI) * 120);
          ctx.rotate(p * 6);
          Art.dumpling(ctx, 55 * (1 - p * .5), f.base, f.color, 'happy');
        }
        ctx.restore();
      }
    }
    requestAnimationFrame(frame);
  }

  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (state !== 'play') return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * 600 / r.width, y = (e.clientY - r.top) * 600 / r.height;
    const near = dumplings.map(d => [Math.hypot(d.x - x, d.y - y), d]).sort((a, b) => a[0] - b[0])[0];
    if (near && near[0] < 95) tap(near[1]);
  });
  addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyM') return void mute();
    const onButton = e.target.tagName === 'BUTTON';
    if (state === 'play') {
      if (/^[1-6]$/.test(e.key)) tap(dumplings[e.key - 1]);
      else if (e.code === 'Space' && !onButton) { e.preventDefault(); tap(urgent()); }
    } else if ((e.code === 'Space' || e.code === 'Enter') && !onButton && performance.now() > lockUntil) {
      e.preventDefault(); start();
    }
  });
  function paintMute() {
    $('mute').textContent = Sound.muted ? '🔇' : '🔊';
    $('mute').setAttribute('aria-pressed', Sound.muted);
    $('mute').setAttribute('aria-label', Sound.muted ? '소리 켜기' : '음소거');
  }
  function mute() { Sound.init(); Sound.toggle(); paintMute(); }
  $('mute').addEventListener('click', e => { mute(); e.currentTarget.blur(); });
  $('play').addEventListener('click', start);
  $('retry').addEventListener('click', () => { if (performance.now() > lockUntil) start(); });
  $('save').addEventListener('click', save);
  document.addEventListener('visibilitychange', () => { last = performance.now(); Sound.sizzle(!document.hidden && state === 'play'); });

  // 검증용 (?qa): 상태 읽기와 시간 진행
  if (location.search.includes('qa')) window.__step = sec => { for (let i = 0; i < sec * 60 && state === 'play'; i++) update(1 / 60); };
  if (location.search.includes('qa')) window.__qa = () => ({ state, t: S && S.t, score: S && S.score, hp: S && S.hp, served: S && S.served, d: dumplings.map(d => ({ x: d.x, y: d.y, n: d.n, burnt: !!d.burnt, start: d.start, gold: d.gold, good: d.good })) });
  paintMute(); hud();
  requestAnimationFrame(frame);
})();
