'use strict';
(() => {
const TOTAL = 60, PENALTY = 4, BEST_KEY = 'memezip.keyring-match.best', MUTE_KEY = 'memezip.keyring-match.mute';
// keys: 열쇠 수, diff: 가짜가 정답과 다른 톱니 칸 수, step: 깊이 차이, extra: 끝/세로줄만 다른 가짜 허용
const ROUNDS = [
  {keys:4, diff:3, step:2, story:'1번 문: 공동현관. 아직은 여유롭다.'},
  {keys:5, diff:2, step:2, story:'2번 문: 중문. 장바구니 손잡이가 손가락을 판다.'},
  {keys:6, diff:2, step:1, story:'3번 문: 우리 집 현관… 근데 다 똑같이 생겼다?'},
  {keys:6, diff:1, step:2, extra:true, story:'4번 문: 보조 자물쇠. 두부가 으깨지기 직전.'},
  {keys:8, diff:1, step:1, extra:true, swing:true, story:'5번 문: 손이 떨려 꾸러미가 흔들린다!'},
  {keys:8, diff:1, step:1, extra:true, swing:true, story:'6번 문: 창고 문. 택배를 먼저 넣자.'},
  {keys:10, diff:1, step:1, extra:true, dark:true, story:'7번 문: 화장실 급함. 센서등까지 말썽.'}
];
const $ = s => document.querySelector(s);
const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch {} }
};
const rnd = n => Math.floor(Math.random()*n);
const shuffle = a => { for (let i=a.length-1;i>0;i--){ const j=rnd(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; };

/* ---------- 소리 ---------- */
let ac = null, muted = store.get(MUTE_KEY) === '1';
function audio(){
  if (muted) return null;
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  ac = ac || new C();
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(freq, dur, type='sine', vol=.15, delay=0, slide=0){
  const a = audio(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t+dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t+dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t+dur+.02);
}
const sfx = {
  jingle(){ for (let i=0;i<7;i++) tone(2200+rnd(2600), .09, 'triangle', .07, i*.035+Math.random()*.02); },
  insert(){ tone(900,.05,'square',.08); tone(600,.06,'square',.08,.07); tone(1400,.04,'square',.06,.15); },
  unlock(){ tone(160,.1,'square',.2); tone(110,.18,'square',.22,.11); [784,988,1319].forEach((f,i)=>tone(f,.18,'sine',.12,.22+i*.08)); },
  fail(){ tone(190,.28,'sawtooth',.16,0,70); },
  end(win){ (win?[523,659,784,1047]:[392,330,262,196]).forEach((f,i)=>tone(f,.25,'triangle',.14,i*.14)); }
};
function paintMute(){ $('#mute').textContent = muted?'🔇':'🔊'; $('#mute').setAttribute('aria-pressed', muted); $('#mute').setAttribute('aria-label', muted?'소리 켜기':'음소거'); }
function toggleMute(){ muted = !muted; store.set(MUTE_KEY, muted?'1':'0'); paintMute(); if (muted && ac) ac.suspend(); else sfx.jingle(); }

/* ---------- 열쇠 모양 ---------- */
// spec = {teeth:[5개 깊이 0~3], tip:0~2, groove:0~2}
function bladePath(s){
  let d = 'M17 0 H45';
  s.teeth.forEach((v,i) => { const y = 6+i*18, x = 45-v*5; d += ` L45 ${y} L${x} ${y+5} L${x} ${y+11} L45 ${y+16}`; });
  d += ' L45 98';
  d += [' L31 112 L17 98', ' C45 116 17 116 17 98', ' L41 112 L31 102 L21 112 L17 98'][s.tip];
  return d + ' Z';
}
function grooveMarkup(s, color){
  const xs = [[23], [28], [21,27]][s.groove];
  return xs.map(x => `<path d="M${x} 6 V94" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`).join('');
}
const HEADS = [
  '<circle cx="31" cy="28" r="24"/>',
  '<rect x="8" y="6" width="46" height="45" rx="9"/>',
  '<path d="M31 3 L54 16 V41 L31 54 L8 41 V16Z"/>',
  '<ellipse cx="31" cy="29" rx="27" ry="21"/>'
];
const COLORS = ['#d8a93c','#b9c2cf','#c97b4a','#d9605a','#4f9fd6','#63b37a'];
function keySVG(k){
  return `<svg viewBox="0 0 62 172" aria-hidden="true"><g fill="${k.color}" stroke="#0007" stroke-width="1.5">${HEADS[k.head]}</g>
  <circle cx="31" cy="17" r="6" fill="#1d2738"/><rect x="15" y="49" width="32" height="8" rx="2" fill="${k.color}" stroke="#0007"/>
  <g transform="translate(0 56)"><path class="blade" d="${bladePath(k.spec)}" fill="#dfe4ec" stroke="#5b6576" stroke-width="1.2"/><g class="groove">${grooveMarkup(k.spec,'#6c778a')}</g></g></svg>`;
}
function slotSVG(spec){
  return `<svg viewBox="4 -8 54 130" role="img" aria-label="자물쇠 홈 모양"><path class="blade" d="${bladePath(spec)}" fill="#171008" stroke="#6b4a10" stroke-width="2"/><g class="groove">${grooveMarkup(spec,'#f0c75e')}</g></svg>`;
}
const sig = s => s.teeth.join('') + s.tip + s.groove;
function makeSpecs(r){
  const answer = {teeth:Array.from({length:5},()=>rnd(4)), tip:rnd(3), groove:rnd(3)};
  const seen = new Set([sig(answer)]), out = [answer];
  while (out.length < r.keys){
    const d = {teeth:answer.teeth.slice(), tip:answer.tip, groove:answer.groove};
    if (r.extra && out.length === 1) d.tip = (d.tip+1+rnd(2))%3;
    else if (r.extra && out.length === 2) d.groove = (d.groove+1+rnd(2))%3;
    else shuffle([0,1,2,3,4]).slice(0,r.diff).forEach(i => {
      const options = [d.teeth[i]-r.step, d.teeth[i]+r.step].filter(v => v>=0 && v<=3);
      d.teeth[i] = options[rnd(options.length)];
    });
    if (!seen.has(sig(d))){ seen.add(sig(d)); out.push(d); }
  }
  return {answer, specs: shuffle(out)};
}

/* ---------- 진행 ---------- */
let g = null, last = 0, pending = [], darkTimer = 0;
const later = (fn, ms) => pending.push(setTimeout(fn, ms));
function clearPending(){ pending.forEach(clearTimeout); pending = []; }
const say = (t, color='#f4efe4') => { $('#msg').textContent = t; $('#msg').style.color = color; };
const getBest = () => { try { const b = JSON.parse(store.get(BEST_KEY)); return b && Number.isFinite(b.score) ? b : null; } catch { return null; } };
const bestText = () => { const b = getBest(); return b ? `최고 기록 ${b.score.toLocaleString()}점 · 문 ${b.doors}/7` : '아직 기록 없음'; };

function start(){
  clearPending();
  last = performance.now();
  g = {round:0, left:TOTAL, miss:0, doors:0, phase:'pick', dir:1, dark:0};
  $('#intro').hidden = true; $('#result').hidden = true;
  if (document.activeElement) document.activeElement.blur();
  loadRound(); hud();
}
function loadRound(){
  const r = ROUNDS[g.round], {answer, specs} = makeSpecs(r);
  g.phase = 'pick'; g.answer = sig(answer); g.dir = Math.random()<.5?-1:1; darkTimer = 1.6;
  g.keys = specs.map(spec => ({spec, head:rnd(HEADS.length), color:COLORS[rnd(COLORS.length)]}));
  $('#story').textContent = r.story;
  $('#slot').innerHTML = slotSVG(answer); $('#slot').className = '';
  $('#plate').className = ''; $('#turnbox').hidden = true;
  const box = $('#keys'), cols = r.keys<=4 ? 4 : r.keys<=6 ? 3 : r.keys<=8 ? 4 : 5;
  box.style.gridTemplateColumns = `repeat(${cols},1fr)`;
  box.classList.toggle('swing', !!r.swing);
  box.innerHTML = g.keys.map((k,i) => `<button type="button" class="key" data-i="${i}" aria-label="${i+1}번 열쇠">${keySVG(k)}<em>${(i+1)%10}</em></button>`).join('');
  setDark(false); say('홈과 똑같은 열쇠를 고르세요'); sfx.jingle();
}
function pick(i){
  if (!g || g.phase !== 'pick' || g.dark) return;
  const el = $(`.key[data-i="${i}"]`);
  if (!el || el.classList.contains('bad')) return;
  const k = g.keys[i];
  if (sig(k.spec) !== g.answer){
    el.classList.add('bad','shake'); g.miss++; g.left = Math.max(0, g.left-PENALTY);
    sfx.fail(); vibrate(80);
    say(['덜컥! 안 들어간다 −4초','그건 사무실 서랍 열쇠 −4초','억지로 넣지 마세요 −4초','옛날 자취방 열쇠잖아 −4초'][rnd(4)], '#ff8a80');
    hud(); if (g.left <= 0) finish(false);
    return;
  }
  g.phase = 'turn'; el.classList.add('used'); setDark(false);
  const s = $('#slot');
  s.querySelector('.blade').setAttribute('fill', k.color);
  s.querySelector('.groove').innerHTML = grooveMarkup(k.spec, '#3b2a09');
  s.className = 'inserted';
  $('#turnhint').textContent = g.dir === 1 ? '↻ 오른쪽으로!' : '↺ 왼쪽으로!';
  $('#turnbox').hidden = false;
  say('쏙! 이제 돌리세요', '#8ff0b3'); sfx.insert();
}
function turn(d){
  if (!g || g.phase !== 'turn') return;
  if (d !== g.dir){ g.left = Math.max(0, g.left-1); sfx.fail(); vibrate(60); say('그쪽은 잠기는 방향! −1초', '#ff8a80'); hud(); if (g.left<=0) finish(false); return; }
  g.phase = 'open'; g.doors++;
  $('#slot').className = `turned${d}`; $('#plate').className = 'open'; $('#turnbox').hidden = true;
  say('철컥! 열렸다 🎉', '#ffe27a'); sfx.unlock(); vibrate(30);
  later(() => { if (g.doors === ROUNDS.length) finish(true); else { g.round++; loadRound(); hud(); } }, 750);
}
function vibrate(ms){ if (navigator.vibrate && !muted) navigator.vibrate(ms); }
function setDark(on){
  if (!g) return;
  g.dark = on ? 1 : 0; $('#dark').classList.toggle('on', on);
}
function hud(){
  $('#round').textContent = `${g.round+1}/7`;
  $('#time').textContent = g.left.toFixed(1);
  $('#timebar i').style.transform = `scaleX(${g.left/TOTAL})`;
  $('#timebar').classList.toggle('low', g.left < 15);
}
function finish(win){
  clearPending(); g.phase = 'done'; setDark(false); sfx.end(win);
  const score = g.doors*1000 + (win ? Math.round(g.left*100) : 0) - Math.min(g.miss*150, g.doors*500);
  const best = getBest(), isNew = score > 0 && (!best || score > best.score);
  if (isNew) store.set(BEST_KEY, JSON.stringify({score, doors:g.doors}));
  g.result = {win, score, doors:g.doors, miss:g.miss, used:TOTAL-g.left};
  drawCert(g.result);
  $('#bestResult').textContent = isNew ? `🏆 새 최고 기록 ${score.toLocaleString()}점!` : bestText();
  $('#result').hidden = false; $('#bestIntro').textContent = bestText();
}
function rank(r){
  if (r.win && r.miss === 0 && r.used < 30) return ['인간 마스터키', '눈 감고도 우리 집 열쇠를 찾는 경지'];
  if (r.win && r.miss <= 2) return ['현관 프리패스', '두부 한 모 으깨지 않고 무사 귀가'];
  if (r.win) return ['끝내 귀가한 자', '열쇠를 다 꽂아 보긴 했지만 집에는 들어감'];
  if (r.doors >= 4) return ['복도 장기 체류자', '문 앞에서 택배와 함께 비를 구경함'];
  return ['열쇠집 VIP 후보', '오늘은 열쇠 아저씨를 부르는 것이 빠름'];
}
function drawCert(r){
  const c = $('#cert').getContext('2d'), [title, desc] = rank(r);
  const font = (size, w=700) => `${w} ${size}px system-ui,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif`;
  const text = (t,y,size,color,w) => { c.font = font(size,w); c.fillStyle = color; c.fillText(t,540,y,900); };
  c.fillStyle = '#fbf4e2'; c.fillRect(0,0,1080,1350);
  c.strokeStyle = '#b98a2f'; c.lineWidth = 26; c.strokeRect(35,35,1010,1280);
  c.lineWidth = 4; c.strokeRect(68,68,944,1214);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  text('현 관 문  개 방  인 증 서', 160, 50, '#7a5a1c', 800);
  text(r.win ? '상 장' : '위 로 장', 285, 120, '#2b2118', 900);
  c.save(); c.translate(540,500); c.strokeStyle = c.fillStyle = '#c8952f';
  c.lineWidth = 34; c.beginPath(); c.arc(-130,0,76,0,7); c.stroke();
  c.fillRect(-60,-22,300,44); c.fillRect(150,20,30,60); c.fillRect(205,20,35,40); c.restore();
  text(title, 690, 92, '#a8362c', 900);
  text(desc, 780, 38, '#4a3b2a');
  text(`${r.score.toLocaleString()}점`, 920, 110, '#2b2118', 900);
  text(`연 문 ${r.doors}/7 · 헛손질 ${r.miss}번 · ${r.used.toFixed(1)}초`, 1025, 42, '#4a3b2a');
  text('위 사람은 비 오는 날 열쇠꾸러미 앞에서', 1120, 36, '#4a3b2a', 500);
  text(r.win ? '침착함을 잃지 않았기에 이 상장을 드립니다.' : '최선을 다했기에 따뜻한 위로를 드립니다.', 1170, 36, '#4a3b2a', 500);
  text('밈집 memezip.me', 1245, 34, '#7a5a1c', 800);
}
function savePNG(){
  $('#cert').toBlob(b => {
    if (!b) return;
    const a = document.createElement('a'), url = URL.createObjectURL(b);
    a.href = url; a.download = 'keyring-match-certificate.png';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, 'image/png');
}

/* ---------- 입력 ---------- */
$('#start').addEventListener('click', start);
$('#retry').addEventListener('click', start);
$('#save').addEventListener('click', savePNG);
$('#mute').addEventListener('click', toggleMute);
$('#keys').addEventListener('click', e => { const b = e.target.closest('.key'); if (b) pick(+b.dataset.i); });
document.querySelectorAll('[data-turn]').forEach(b => b.addEventListener('click', () => turn(+b.dataset.turn)));
$('#dark').addEventListener('click', () => { setDark(false); darkTimer = 3.2; });
let sx = null;
$('#lock').addEventListener('pointerdown', e => { sx = e.target.closest('button') ? null : e.clientX; if (sx !== null) $('#lock').setPointerCapture(e.pointerId); });
$('#lock').addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX-sx) > 40) turn(e.clientX > sx ? 1 : -1); sx = null; });
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM') return toggleMute();
  const playing = g && g.phase !== 'done';
  if (!playing){
    if (e.code === 'KeyR' && g) start();
    else if ((e.code === 'Enter' || e.code === 'Space') && e.target.tagName !== 'BUTTON'){ e.preventDefault(); start(); }
    return;
  }
  if (g.dark){ e.preventDefault(); setDark(false); darkTimer = 3.2; return; }
  if (/^[0-9]$/.test(e.key)) pick((+e.key+9)%10);
  else if (e.code === 'ArrowLeft') turn(-1);
  else if (e.code === 'ArrowRight') turn(1);
});

/* ---------- 루프 & 빗줄기 ---------- */
const rc = $('#rain'), rx = rc.getContext('2d');
const drops = Array.from({length:70}, () => ({x:Math.random(), y:Math.random(), v:.8+Math.random()*.7}));
function resize(){ rc.width = innerWidth; rc.height = innerHeight; }
addEventListener('resize', resize); resize();
let lastRain = 0;
function rain(now){
  const dt = Math.min(.1, (now-lastRain)/1000 || 0); lastRain = now;
  rx.clearRect(0,0,rc.width,rc.height); rx.strokeStyle = '#8fb6d8'; rx.beginPath();
  for (const d of drops){ d.y = (d.y+d.v*dt)%1; const x=d.x*rc.width, y=d.y*rc.height; rx.moveTo(x,y); rx.lineTo(x-4,y+18); }
  rx.stroke();
  requestAnimationFrame(rain);
}
// 타이머는 화면 프레임과 무관하게 실제 시간으로 계산. 탭이 숨겨지면 멈춘다.
function tick(){
  const now = performance.now(), dt = Math.min(1, (now-last)/1000); last = now;
  if (document.hidden || !g || (g.phase !== 'pick' && g.phase !== 'turn')) return;
  g.left = Math.max(0, g.left-dt); hud();
  if (ROUNDS[g.round].dark && g.phase === 'pick'){
    darkTimer -= dt;
    if (darkTimer <= 0){
      if (g.dark){ setDark(false); darkTimer = 3.2; } else { setDark(true); darkTimer = 1.1; }
    }
  }
  if (g.left <= 0) finish(false);
}
addEventListener('visibilitychange', () => { last = performance.now(); });
setInterval(tick, 100);
paintMute(); $('#bestIntro').textContent = bestText(); requestAnimationFrame(rain);
})();
