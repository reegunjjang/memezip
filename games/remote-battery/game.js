'use strict';
(() => {
const $ = s => document.querySelector(s);
const BEST_KEY = 'remote-battery-best', MUTE_KEY = 'remote-battery-mute';
const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch {} }
};

// size: 칸 규격 / slots: 칸 수 / good,dead: 새것·불량 수 / bad: 불량 유형 / odd: 규격 다른 새 건전지 / marks: 칸의 +/- 표시
const ROUNDS = [
  {name:'거실 TV 리모컨', size:'AA', slots:2, good:2, dead:2, bad:['flat'], odd:0, time:14, marks:true,  scene:'👩‍❤️‍👨', line:'"사실… 내가 너의…"'},
  {name:'안방 에어컨 리모컨', size:'AAA', slots:2, good:2, dead:2, bad:['leak','flat'], odd:0, time:12, marks:true, scene:'🥵❄️', line:'"범인은 바로 이 안에…"'},
  {name:'셋톱박스 리모컨', size:'AA', slots:2, good:2, dead:2, bad:['rust','flat'], odd:1, time:11, marks:true, scene:'👵💸', line:'"이 봉투 받고 헤어져"'},
  {name:'선풍기 리모컨', size:'AAA', slots:2, good:2, dead:3, bad:['dent','flat','leak'], odd:1, time:10, marks:false, scene:'🕵️🚪', line:'"문 뒤에 있는 사람은…!"'},
  {name:'사운드바 리모컨', size:'AA', slots:3, good:3, dead:2, bad:['flat','rust'], odd:1, time:11, marks:false, scene:'👶🧬', line:'"유전자 검사 결과는…"'},
  {name:'빔프로젝터 리모컨', size:'AAA', slots:3, good:3, dead:3, bad:['flat'], odd:1, time:11, marks:false, scene:'⚽🥅', line:'"연장 후반, 마지막 슛!"'},
  {name:'만능 통합 리모컨', size:'AA', slots:4, good:4, dead:3, bad:['flat','leak','dent','rust'], odd:1, time:14, marks:false, scene:'💍😭', line:'"최종회… 대답은?"'}
];

/* ---------- 소리 ---------- */
let ac = null, muted = store.get(MUTE_KEY) === '1';
function audio(){
  if (muted) return null;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch { return null; }
  return ac;
}
function tone(f, dur, type='sine', vol=.15, when=0, to){
  const a = audio(); if (!a) return;
  const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, vol, freq, when=0){
  const a = audio(); if (!a) return;
  const b = a.createBuffer(1, Math.ceil(a.sampleRate*dur), a.sampleRate), d = b.getChannelData(0);
  for (let i=0;i<d.length;i++) d[i] = (Math.random()*2-1) * (1 - i/d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(a.destination); s.start(a.currentTime + when);
}
const sfx = {
  slide(){ noise(.22,.5,1400); tone(180,.06,'square',.08,.2); },
  pick(){ tone(620,.05,'triangle',.1); },
  flip(){ tone(480,.07,'triangle',.12,0,900); },
  click(){ noise(.03,.7,3000); tone(240,.07,'square',.12,.015); tone(900,.06,'sine',.1,.02); },
  spring(){ tone(330,.35,'sine',.2,0,1300); tone(700,.25,'triangle',.08,.05,240); },
  wrong(){ tone(140,.25,'sawtooth',.14,0,90); },
  tv(){ noise(.3,.3,5000); tone(200,.25,'sine',.15,0,1600); [523,659,784].forEach((f,i)=>tone(f,.25,'triangle',.12,.22+i*.09)); },
  miss(){ [392,330,262].forEach((f,i)=>tone(f,.3,'triangle',.14,i*.16)); },
  tick(){ tone(1200,.03,'square',.05); }
};
function drawMute(){ $('#mute').textContent = muted ? '🔇' : '🔊'; $('#mute').setAttribute('aria-pressed', muted); }
$('#mute').onclick = () => { muted = !muted; store.set(MUTE_KEY, muted?'1':'0'); if (muted && ac) ac.suspend(); else sfx.pick(); drawMute(); };

/* ---------- 그림 ---------- */
const HUES = ['#2f80ed','#8e5bd9','#e07a1f','#14948a','#c0477a'];
function batterySVG(b){
  const R = b.dir === 'R', aaa = b.size === 'AAA';
  const h = aaa ? 30 : 46, w = aaa ? 138 : 150, x = (170-w)/2, y = (52-h)/2;
  const nub = R ? x+w : x-7;
  let s = `<svg viewBox="0 0 170 52" preserveAspectRatio="xMidYMid meet">
  <rect x="${nub}" y="${26-h*.2}" width="7" height="${h*.4}" rx="2" fill="#d9dbe3"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${b.hue}"/>
  <rect x="${R?x+w-20:x}" y="${y}" width="20" height="${h}" rx="4" fill="#c9a14a"/>
  <rect x="${R?x:x+w-10}" y="${y}" width="10" height="${h}" rx="4" fill="#b8bac4"/>
  <rect x="${x+4}" y="${y+2}" width="${w-8}" height="${h*.18}" rx="3" fill="#fff" opacity=".25"/>
  <text x="${R?x+w-10:x+10}" y="32" font-size="18" font-weight="900" text-anchor="middle" fill="#1d1d24">+</text>
  <text x="${R?x+22:x+w-22}" y="32" font-size="18" font-weight="900" text-anchor="middle" fill="#fff">−</text>
  <text x="66" y="30" font-size="12" font-weight="800" text-anchor="middle" fill="#fff">${b.size}</text>
  <rect x="86" y="${26-8}" width="34" height="16" rx="3" fill="#111"/>`;
  const full = b.kind !== 'flat';
  // 녹·누액·찌그러짐은 잔량창이 초록이어도 불량
  for (let i=0;i<3;i++) if (full || i===0) s += `<rect x="${89+i*10}" y="21" width="8" height="10" fill="${full?'#4ee06a':'#ff4545'}"/>`;
  const end = R ? x+8 : x+w-8;
  if (b.kind === 'leak') s += `<g fill="#f1f7e8" stroke="#9fb58a">${[[0,y+h-4,8],[9,y+h-2,6],[-7,y+h-9,6],[3,y+h-13,4]].map(([dx,cy,r])=>`<circle cx="${end+(R?dx:-dx)}" cy="${cy}" r="${r}"/>`).join('')}</g>`;
  if (b.kind === 'rust') s += `<g fill="#8a3d12">${[[28,.3,6],[37,.62,4],[46,.25,3],[108,.85,6],[118,.9,4],[25,.7,4]].map(([px,py,r])=>`<circle cx="${x+px}" cy="${y+h*py}" r="${r}"/>`).join('')}</g>`;
  if (b.kind === 'dent') s += `<path d="M${x+34} ${y-1} L${x+48} ${y+h*.55} L${x+64} ${y-1}Z" fill="#6b4a32"/><path d="M${x+34} ${y} L${x+48} ${y+h*.55} L${x+64} ${y} M${x+48} ${y+h*.55} l-6 ${h*.4}" stroke="#111" stroke-width="2.5" fill="none"/>`;
  return s + '</svg>';
}
// dir: 건전지 + 가 향해야 하는 방향. 스프링은 반대쪽(−)
function slotSVG(dir, marks, size){
  const R = dir === 'R', sx = R ? 6 : 164, k = R ? 1 : -1;
  let coil = `M${sx} 26`;
  for (let i=0;i<5;i++) coil += ` L${sx+k*(i*3+3)} ${i%2?40:12}`;
  coil += ` L${sx+k*18} 26`;
  return `<svg viewBox="0 0 170 52" preserveAspectRatio="xMidYMid meet">
  <path d="${coil}" stroke="#d9dbe3" stroke-width="3" fill="none" stroke-linejoin="round"/>
  <rect x="${R?163:3}" y="16" width="4" height="20" fill="#c9a14a"/>
  ${marks?`<text x="${R?146:24}" y="32" font-size="17" text-anchor="middle" fill="#ffd23f">+</text><text x="${R?30:140}" y="32" font-size="17" text-anchor="middle" fill="#8d89a8">−</text>`:''}
  <text x="${R?120:50}" y="46" font-size="9" text-anchor="middle" fill="#66637d">${size}</text></svg>`;
}

/* ---------- 게임 ---------- */
let S = null, raf = 0, timers = [], drag = null;
const rnd = a => a[Math.random()*a.length|0];
const shuffle = a => { for (let i=a.length-1;i>0;i--){ const j=Math.random()*(i+1)|0; [a[i],a[j]]=[a[j],a[i]]; } return a; };
const later = (fn,ms) => timers.push(setTimeout(fn,ms));
function say(t){ $('#msg').textContent = t; }
function anim(el, c){ el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }

function makeRound(cfg){
  const mk = (size, kind, good) => ({size, kind, good, hue:rnd(HUES), dir:rnd(['L','R']), used:false});
  const list = [];
  for (let i=0;i<cfg.good;i++) list.push(mk(cfg.size,'ok',true));
  for (let i=0;i<cfg.dead;i++) list.push(mk(cfg.size, cfg.bad[i%cfg.bad.length], false));
  for (let i=0;i<cfg.odd;i++) list.push(mk(cfg.size==='AA'?'AAA':'AA','ok',false));
  const first = Math.random()<.5 ? 'R' : 'L';
  const slots = Array.from({length:cfg.slots},(_,i)=>({dir: i%2 ? (first==='R'?'L':'R') : first, full:false}));
  return {bats:shuffle(list), slots};
}
function start(){
  timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); endDrag();
  S = {r:0, score:0, hearts:3, mistakes:0, cleared:0, used:0, combo:0, phase:'', sel:-1};
  $('#start').hidden = true; $('#end').hidden = true;
  audio(); loadRound();
  raf = requestAnimationFrame(loop);
}
function loadRound(){
  const cfg = ROUNDS[S.r], d = makeRound(cfg);
  Object.assign(S, {bats:d.bats, slots:d.slots, sel:-1, phase:'closed', left:cfg.time, miss:0, last:performance.now(), tick:4});
  $('#tv').className = 'off';
  $('#scene').textContent = cfg.scene;
  $('#subtitle').textContent = `${cfg.line} 직전에 꺼짐!`;
  $('#rname').textContent = `${cfg.name} · ${cfg.size} ${cfg.slots}개`;
  const lid = $('#lid'); lid.style.transition = 'none'; lid.classList.remove('open'); lid.style.transform=''; void lid.offsetWidth; lid.style.transition = '';
  say(S.r === 0 ? '뒷뚜껑부터 열어요!' : `${cfg.size} ${cfg.slots}개! 뚜껑 열기`);
  render(); hud();
}
function hud(){
  $('#hRound').textContent = `${S.r+1}/7 라운드`;
  $('#hHearts').textContent = '❤️'.repeat(S.hearts) + '🖤'.repeat(3-S.hearts);
  $('#hScore').textContent = `${S.score}점`;
}
function render(){
  const cfg = ROUNDS[S.r];
  $('#slots').innerHTML = S.slots.map((s,i)=>`<div class="slot${s.full?' full':''}" data-s="${i}">${s.full?batterySVG(s.full):slotSVG(s.dir,cfg.marks,cfg.size)}<span class="key">${'QWER'[i]}</span></div>`).join('');
  $('#slots').classList.toggle('quad', S.slots.length > 3);
  $('#tray').innerHTML = S.bats.map((b,i)=>`<button type="button" class="bat${b.used?' used':''}${S.sel===i?' sel':''}" data-b="${i}" aria-label="${i+1}번 ${b.size} 건전지, ${b.kind==='ok'?'잔량 3칸':{flat:'잔량 1칸',leak:'누액',rust:'녹',dent:'찌그러짐'}[b.kind]}, 플러스 ${b.dir==='R'?'오른쪽':'왼쪽'}"><span class="num">${i+1}</span>${batterySVG(b)}</button>`).join('');
}
function paintSel(){ document.querySelectorAll('.bat').forEach((el,i)=>el.classList.toggle('sel', i===S.sel)); }
function openLid(){
  if (!S || S.phase !== 'closed') return;
  S.phase = 'play'; $('#lid').classList.add('open'); sfx.slide();
  say('멀쩡한 건전지를 골라 끼워요');
}
function select(i){
  if (!S || S.phase !== 'play' || !S.bats[i] || S.bats[i].used) return;
  S.sel = i; sfx.pick(); paintSel();
}
function flip(){
  if (!S || S.phase !== 'play') return;
  const b = S.bats[S.sel];
  if (!b) return say('뒤집을 건전지를 먼저 골라요');
  b.dir = b.dir === 'R' ? 'L' : 'R'; sfx.flip(); render();
}
function penalty(slot, text, sound){
  S.mistakes++; S.miss++; S.combo = 0; S.left -= 1.2; say(`${text} (-1.2초)`); sound();
  const el = document.querySelector(`.slot[data-s="${slot}"]`); if (el) anim(el,'shake');
}
function insert(slot){
  if (!S || S.phase !== 'play') return;
  const s = S.slots[slot], b = S.bats[S.sel];
  if (!s || s.full) return;
  if (!b) return say('건전지를 먼저 골라요');
  if (b.size !== ROUNDS[S.r].size) return penalty(slot, b.size==='AAA'?'헐렁! AAA라 안 맞아요':'뚱뚱! AA라 안 들어가요', sfx.wrong);
  if (!b.good) return penalty(slot, {flat:'방전 건전지예요!',leak:'으악, 누액!',rust:'녹슬었어요!',dent:'찌그러졌어요!'}[b.kind], sfx.wrong);
  if (b.dir !== s.dir) return penalty(slot, '팅! 극성이 반대 (F·다시 누르기)', sfx.spring);
  s.full = b; b.used = true; S.sel = -1; sfx.click();
  S.combo++; S.score += 50 + Math.min(S.combo,10)*5; say(S.combo>2?`딸깍! ${S.combo}연속`:'딸깍!');
  render(); hud();
  anim(document.querySelector(`.slot[data-s="${slot}"]`),'pop');
  if (S.slots.every(x=>x.full)) clearRound();
}
function clearRound(){
  S.phase = 'done'; endDrag();
  const bonus = Math.round(Math.max(0,S.left)*30) + (S.miss?0:150);
  S.score += bonus; S.cleared++; S.used += ROUNDS[S.r].time - Math.max(0,S.left); hud();
  say(`${S.miss?'성공':'퍼펙트'}! +${bonus}점`);
  later(()=>{ $('#lid').classList.remove('open'); sfx.slide(); }, 220);
  later(()=>{ $('#tv').className=''; $('#subtitle').textContent = `📺 ${ROUNDS[S.r].line}`; sfx.tv(); }, 520);
  later(next, 1650);
}
function timeout(){
  S.phase = 'done'; endDrag(); S.left = 0; S.hearts--; S.combo = 0; S.used += ROUNDS[S.r].time;
  $('#subtitle').textContent = '😱 그 사이 장면이 지나갔다…';
  $('#tv').className = ''; $('#scene').textContent = '🔚🫠';
  say('놓쳤다! 가족: "아 뭐 해~"'); sfx.miss(); anim($('#remote'),'shake'); hud();
  later(next, 1600);
}
function next(){
  if (S.hearts <= 0 || S.r >= ROUNDS.length-1) return finish();
  S.r++; loadRound();
}
function loop(now){
  if (!S || S.phase === 'end') return;
  if (S.phase === 'play' || S.phase === 'closed'){
    S.left -= Math.min(.25, Math.max(0,(now - S.last)/1000));
    if (S.left < S.tick && S.left > 0){ S.tick--; sfx.tick(); }
    if (S.left <= 0) timeout();
  }
  S.last = now;
  $('#bar').style.transform = `scaleX(${Math.max(0,S.left)/ROUNDS[S.r].time})`;
  $('#secs').textContent = `명장면까지 ${Math.max(0,S.left).toFixed(1)}초`;
  raf = requestAnimationFrame(loop);
}

/* ---------- 결과 상장 ---------- */
function rank(){
  if (S.cleared === 7 && S.mistakes === 0) return ['리모컨의 신','눈 감고도 +/- 를 맞추는 경지'];
  if (S.cleared === 7) return ['거실의 구원자','최종회를 지켜낸 가문의 영웅'];
  if (S.cleared >= 5) return ['건전지 숙련공','서랍 속 새 건전지를 꿰뚫는 눈'];
  if (S.cleared >= 3) return ['뒷뚜껑 견습생','일단 뚜껑은 누구보다 잘 엽니다'];
  return ['리모컨 두드리기 장인','건전지 빼서 굴리면 될 줄 알았던 분'];
}
function best(){ try { return JSON.parse(store.get(BEST_KEY)) || null; } catch { return null; } }
function showBest(){
  const b = best();
  document.querySelectorAll('.best').forEach(e=>e.textContent = b ? `🏆 최고 기록 ${b.score}점 (${b.cleared}/7)` : '아직 최고 기록이 없어요');
}
function drawCert(isNew){
  const c = $('#cert').getContext('2d'), [title, desc] = rank();
  const F = '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
  const text = (t,y,size,color='#3a2a14',weight=800) => { c.font=`${weight} ${size}px ${F}`; c.fillStyle=color; c.textAlign='center'; c.fillText(t,540,y,900); };
  c.fillStyle='#fff6df'; c.fillRect(0,0,1080,1350);
  c.strokeStyle='#b8860b'; c.lineWidth=22; c.strokeRect(35,35,1010,1280);
  c.lineWidth=4; c.strokeRect(68,68,944,1214);
  text('제 2026-AA 호',140,30,'#8a7350',600);
  text('상    장',270,116,'#7a1f1f',900);
  text(title,420,76);
  text(desc,490,36,'#6a5533',600);
  // 건전지 그림
  c.fillStyle='#d9dbe3'; c.fillRect(760,575,36,60);
  c.fillStyle='#2f80ed'; c.fillRect(280,540,480,130);
  c.fillStyle='#c9a14a'; c.fillRect(670,540,90,130);
  c.fillStyle='#111'; c.fillRect(420,575,160,60);
  for (let i=0;i<3;i++){ const on = S.cleared===7 || i < Math.ceil(S.cleared/3); c.fillStyle = on?'#4ee06a':'#333'; c.fillRect(430+i*50,585,40,40); }
  c.font=`900 56px ${F}`; c.fillStyle='#111'; c.fillText('+',715,625); c.fillStyle='#fff'; c.fillText('−',330,622);
  text(`${S.score.toLocaleString('ko-KR')}점`,810,130,'#d6244a',900);
  if (isNew) text('★ 최고 기록 경신 ★',862,32,'#d6244a');
  text(`지켜낸 명장면  ${S.cleared} / 7`,945,46);
  text(`잘못 끼운 횟수  ${S.mistakes}회  ·  교체 시간 ${S.used.toFixed(1)}초`,1012,36,'#6a5533',700);
  text('위 사람은 클라이맥스 직전 리모컨이 꺼지는 위기에도',1100,32,'#3a2a14',600);
  text('침착하게 건전지를 갈아 끼웠기에 이 상장을 드립니다.',1145,32,'#3a2a14',600);
  text('밈집 거실평화위원회',1232,40);
  c.strokeStyle='#d6244a'; c.lineWidth=6; c.beginPath(); c.arc(820,1218,48,0,7); c.stroke();
  c.font=`900 30px ${F}`; c.fillStyle='#d6244a'; c.fillText('밈집',820,1229);
}
function finish(){
  S.phase = 'end'; cancelAnimationFrame(raf); endDrag();
  const prev = best(), isNew = !prev || S.score > prev.score;
  if (isNew) store.set(BEST_KEY, JSON.stringify({score:S.score, cleared:S.cleared}));
  showBest(); drawCert(isNew); $('#end').hidden = false; $('#end').scrollTop = 0;
}
$('#save').onclick = () => $('#cert').toBlob(blob => {
  if (!blob) return;
  const a = document.createElement('a'), url = URL.createObjectURL(blob);
  a.href = url; a.download = `remote-battery-${S.score}.png`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 4000);
}, 'image/png');
$('#go').onclick = start;
$('#again').onclick = start;
$('#flip').onclick = flip;

/* ---------- 입력: 탭·드래그·키보드 ---------- */
function slotAt(x,y){ const el = document.elementFromPoint(x,y); const s = el && el.closest('.slot'); return s ? +s.dataset.s : -1; }
function endDrag(){
  if (drag && drag.ghost) drag.ghost.remove();
  drag = null; document.querySelectorAll('.slot.aim').forEach(e=>e.classList.remove('aim'));
}
$('#tray').addEventListener('pointerdown', e => {
  const el = e.target.closest('.bat'); if (!el || !S || S.phase !== 'play' || e.button > 0 || drag) return;
  e.preventDefault();
  const i = +el.dataset.b, was = S.sel === i;
  drag = {id:e.pointerId, i, was, x:e.clientX, y:e.clientY, ghost:null};
  if (!was) select(i);
});
window.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.ghost){
    if (Math.hypot(e.clientX-drag.x, e.clientY-drag.y) < 10) return;
    drag.ghost = document.createElement('div'); drag.ghost.className='ghost'; drag.ghost.innerHTML = batterySVG(S.bats[drag.i]);
    document.body.appendChild(drag.ghost);
  }
  drag.ghost.style.left = e.clientX+'px'; drag.ghost.style.top = e.clientY+'px';
  const at = slotAt(e.clientX,e.clientY);
  document.querySelectorAll('.slot').forEach((s,i)=>s.classList.toggle('aim', i===at));
});
window.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; endDrag();
  if (d.ghost){ const at = slotAt(e.clientX,e.clientY); if (at >= 0) insert(at); }
  else if (d.was) flip();
});
window.addEventListener('pointercancel', endDrag);
// 키보드로 버튼을 눌렀을 때(Enter/Space)는 click 이 detail 0 으로 온다
$('#tray').addEventListener('click', e => { const el = e.target.closest('.bat'); if (el && e.detail === 0){ const i=+el.dataset.b; S.sel===i ? flip() : select(i); const n = document.querySelector(`.bat[data-b="${i}"]`); if (n) n.focus(); } });
$('#slots').addEventListener('click', e => { const s = e.target.closest('.slot'); if (s) insert(+s.dataset.s); });
let lidY = null;
const lid = $('#lid');
lid.addEventListener('pointerdown', e => { lidY = e.clientY; try { lid.setPointerCapture(e.pointerId); } catch {} });
lid.addEventListener('pointermove', e => { if (lidY !== null && S && S.phase==='closed') lid.style.transform = `translateY(${Math.max(0,e.clientY-lidY)}px)`; });
const lidUp = () => { if (lidY === null) return; lidY = null; lid.style.transform=''; openLid(); };
lid.addEventListener('pointerup', lidUp);
lid.addEventListener('pointercancel', () => { lidY = null; lid.style.transform=''; });
lid.addEventListener('click', openLid);
document.addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const onButton = e.target.closest && e.target.closest('button');
  if (e.code === 'KeyR' && S && S.phase === 'end') return start();
  if (!S || S.phase === 'end'){ if ((e.code==='Enter'||e.code==='Space') && !onButton && !$('#start').hidden){ e.preventDefault(); start(); } return; }
  if ((e.code === 'Space' || e.code === 'ArrowDown') && S.phase === 'closed'){ e.preventDefault(); openLid(); return; }
  if (e.code === 'KeyF') return flip();
  if (/^[1-9]$/.test(e.key)) return select(e.key-1);
  const q = ['KeyQ','KeyW','KeyE','KeyR'].indexOf(e.code); if (q >= 0) insert(q);
});
document.addEventListener('visibilitychange', () => { if (S) S.last = performance.now(); endDrag(); });

drawMute(); showBest();
window.__rb = () => S && JSON.parse(JSON.stringify(S)); // 검증용 읽기 전용 상태
})();
