'use strict';
(() => {
const LEN = 220, TARGET = 22, CUTS = 9, MIN_GAP = 3;
const ROUNDS = [
  { name:'원조김밥',   speed:80,  shake:0,  wobble:0,   pass:50, fill:['#ffc928','#ee7a2f','#3f8f46','#f4a6a0'] },
  { name:'참치김밥',   speed:105, shake:0,  wobble:0,   pass:52, fill:['#d9b48f','#ffc928','#3f8f46','#ee7a2f'] },
  { name:'돈까스김밥', speed:125, shake:6,  wobble:0,   pass:55, fill:['#b9692b','#e9b665','#3f8f46','#ffc928'] },
  { name:'치즈김밥',   speed:140, shake:9,  wobble:.2,  pass:58, fill:['#ffdd57','#ffb300','#ee7a2f','#3f8f46'] },
  { name:'땡초김밥',   speed:160, shake:12, wobble:.3,  pass:60, fill:['#d8362a','#ffc928','#3f8f46','#d8362a'] }
];
const roundCfg = n => n <= 5 ? ROUNDS[n-1] : { ...ROUNDS[(n-1)%5], name:'특 ' + ROUNDS[(n-1)%5].name,
  speed:160+(n-5)*12, shake:Math.min(18,12+(n-5)), wobble:.3, pass:62 };

const $ = id => document.getElementById(id);
const canvas = $('board'), ctx = canvas.getContext('2d');
const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch {} }
};
let best = Number(store.get('gimbap.best')) || 0;
let muted = store.get('gimbap.muted') === '1';
let state = 'intro', round = 1, cfg = roundCfg(1), cuts = [], clock = 0, travel = 0, last = 0;
let W = 0, H = 0, result = null, resultAt = 0, chopAt = -1e9, cardUrl = '';

/* ---------- sound ---------- */
let ac = null;
function audio(){
  if (muted) return null;
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  ac = ac || new C();
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(freq, dur, vol, type='sine', delay=0, end=freq){
  const a = audio(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq,t); o.frequency.exponentialRampToValueAtTime(end,t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t+dur);
}
function chop(){
  const a = audio(); if (!a) return;
  const n = Math.floor(a.sampleRate*.05), buf = a.createBuffer(1,n,a.sampleRate), d = buf.getChannelData(0);
  for (let i=0;i<n;i++) d[i] = (Math.random()*2-1) * Math.pow(1-i/n,4);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = .6;
  s.connect(f).connect(g).connect(a.destination); s.start();
  tone(190,.09,.5,'sine',0,70);
}

/* ---------- motion ---------- */
function knifeMM(){ // triangle wave, -6mm .. 226mm
  const span = LEN+12, p = travel % (span*2);
  return (p < span ? p : span*2-p) - 6;
}
function shakeMM(){ return cfg.shake ? cfg.shake*(Math.sin(clock*4.3)*.75 + Math.sin(clock*9.1)*.25) : 0; }
function advance(now){
  const dt = Math.min(.05, Math.max(0,(now-last)/1000)); last = now;
  if (state !== 'play') return;
  clock += dt;
  travel += dt * cfg.speed * (1 + cfg.wobble*Math.sin(clock*2.7));
}

/* ---------- game ---------- */
function hud(){
  $('hRound').textContent = round;
  $('hCuts').textContent = cuts.length + '/' + CUTS;
  $('hPass').textContent = cfg.pass;
  $('hBest').textContent = best ? best.toFixed(1) : '-';
}
function show(id){ for (const p of ['intro','play','result']) $(p).hidden = p !== id; }
function banner(t){ $('banner').textContent = t; }
function startRound(n){
  round = n; cfg = roundCfg(n); cuts = []; clock = 0; travel = 0; result = null; state = 'play';
  last = performance.now();
  show('play'); hud(); banner(n+'라운드 · '+cfg.name+(cfg.shake?' · 도마 흔들!':''));
}
function cut(){
  if (state !== 'play') return;
  advance(performance.now());
  const x = knifeMM() - shakeMM(); // position on the roll
  if (x < MIN_GAP || x > LEN-MIN_GAP){ banner('허공을 갈랐어요!'); tone(500,.08,.15,'triangle'); return; }
  if (cuts.some(c => Math.abs(c-x) < MIN_GAP)){ banner('거긴 이미 썰었어요'); tone(300,.1,.15,'square'); return; }
  cuts.push(x); chopAt = performance.now(); chop();
  if (navigator.vibrate) navigator.vibrate(12);
  banner(['탁!','탁!','타닥!','좋아요','절반 왔다','탁!','집중…','거의 다!'][cuts.length-1] || '');
  hud();
  if (cuts.length === CUTS) finish();
}
function grade(s){
  return s>=93?'신의 칼각':s>=85?'꼬다리 장인':s>=75?'분식집 에이스':s>=62?'동네 분식집 견습생':s>=45?'알바 1일차':'옆구리 터짐';
}
function judge(list){
  const edges = [0, ...list.slice().sort((a,b)=>a-b), LEN];
  const widths = edges.slice(1).map((v,i)=>v-edges[i]);
  const errs = widths.map(w=>Math.abs(w-TARGET));
  const mae = errs.reduce((a,b)=>a+b,0)/errs.length;
  const even = Math.max(0, 100 - mae*9);
  const L = widths[0], R = widths[9];
  const kko = Math.max(0, 100 - (Math.abs(L-TARGET)+Math.abs(R-TARGET)+Math.abs(L-R))*4);
  const score = Math.round((even*.85 + kko*.15)*10)/10;
  return { widths, errs, mae, even, kko, score, ratio:L/R, max:Math.max(...errs), grade:grade(score) };
}
function finish(){
  result = judge(cuts); resultAt = performance.now(); state = 'done';
  const pass = result.score >= cfg.pass, record = result.score > best;
  if (record){ best = result.score; store.set('gimbap.best', String(best)); }
  Object.assign(result, { pass, record, round, name:cfg.name, fill:cfg.fill });
  hud(); banner('');
  $('verdict').textContent = (record?'🏆 신기록! ':'') + result.grade + (pass?' · 통과':' · 폐업 위기');
  $('score').textContent = result.score.toFixed(1)+'점';
  $('detail').textContent = `평균 오차 ${result.mae.toFixed(1)}mm · 최대 ${result.max.toFixed(1)}mm · 꼬다리 비율 ${result.ratio.toFixed(2)} : 1`;
  $('next').textContent = pass ? '다음 라운드' : '1라운드부터';
  setTimeout(()=>{ if (state==='done'){ show('result'); (pass?[523,659,784]:[330,247]).forEach((f,i)=>tone(f,.18,.2,'triangle',i*.11)); } }, 500);
}

/* ---------- drawing ---------- */
function rr(c,x,y,w,h,r){
  r = Math.max(0,Math.min(r,w/2,h/2));
  c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
}
function wood(c,w,h){
  c.fillStyle = '#d9a566'; c.fillRect(0,0,w,h);
  c.strokeStyle = 'rgba(120,70,25,.22)'; c.lineWidth = 2;
  for (let y=14;y<h;y+=23){ c.beginPath(); c.moveTo(0,y); c.bezierCurveTo(w*.3,y-7,w*.6,y+9,w,y-2); c.stroke(); }
}
function segment(c,x,y,w,h){ // side view of a piece of gimbap
  const g = c.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,'#101c13'); g.addColorStop(.3,'#3a5740'); g.addColorStop(.55,'#1d3323'); g.addColorStop(1,'#0a120c');
  c.fillStyle = 'rgba(60,30,10,.28)'; rr(c,x+2,y+8,w,h,9); c.fill();
  c.fillStyle = g; rr(c,x,y,w,h,9); c.fill();
  c.fillStyle = 'rgba(255,240,200,.35)';
  for (let i=0;i<w/14;i++){ c.fillRect(x+6+i*14, y+h*.2+((i*7)%5), 2, 2); }
}
function slice(c,x,y,r,fill){ // cross section
  const dot=(dx,dy,rad,col)=>{ c.fillStyle=col; c.beginPath(); c.arc(x+dx*r,y+dy*r,rad*r,0,7); c.fill(); };
  dot(0,0,1,'#14241a'); dot(0,0,.83,'#fffaf0');
  dot(-.25,-.2,.27,fill[0]); dot(.27,-.17,.24,fill[1]); dot(.02,.3,.25,fill[2]); dot(.08,-.02,.17,fill[3]);
}
function knife(c,x,top,edge){
  c.fillStyle = '#4b2a17'; rr(c,x-9,top,18,46,7); c.fill();
  c.fillStyle = '#c9a24b'; c.fillRect(x-7,top+44,14,6);
  const g = c.createLinearGradient(x-8,0,x+8,0);
  g.addColorStop(0,'#8d98a3'); g.addColorStop(.5,'#ffffff'); g.addColorStop(1,'#a8b2bd');
  c.fillStyle = g; c.beginPath(); c.moveTo(x-7,top+50); c.lineTo(x+7,top+50); c.lineTo(x+5,edge-16); c.lineTo(x,edge); c.lineTo(x-5,edge-16); c.fill();
}
function draw(now){
  wood(ctx,W,H);
  const scale = Math.min((W-24)/(LEN+24), 3), rollW = LEN*scale, rh = Math.min(96, H*.27);
  const x0 = (W-rollW)/2, y = H*.55 - rh/2;
  if (state === 'done'){
    const p = Math.min(1,(now-resultAt)/500), gap = 3*p;
    let at = 0;
    result.widths.forEach((w,i)=>{
      const px = x0 + at*scale + (i-4.5)*gap, pw = w*scale - 1; at += w;
      segment(ctx,px,y-30,Math.max(2,pw),rh*.8);
      const cx = px+pw/2, r = Math.max(5,Math.min(pw/2+2,17));
      slice(ctx,cx,y-30+rh*.8+30,r,result.fill);
      const e = result.errs[i];
      ctx.fillStyle = e<=1.5?'#14602a':e<=4?'#7a4a00':'#a3140c';
      ctx.font = `800 ${W<460?11:14}px system-ui,sans-serif`; ctx.textAlign = 'center';
      ctx.fillText(w.toFixed(1), cx, y-30+rh*.8+66+(i%2)*(W<460?14:0));
    });
    ctx.fillStyle = '#3b2410'; ctx.font = '700 13px system-ui,sans-serif';
    ctx.fillText('조각별 두께 (mm) · 목표 22.0', W/2, 24);
    return;
  }
  const off = shakeMM()*scale;
  ctx.fillStyle = 'rgba(60,30,10,.12)'; rr(ctx,x0-10+off,y-12,rollW+20,rh+32,12); ctx.fill();
  const edges = [0, ...cuts.slice().sort((a,b)=>a-b), LEN];
  for (let i=0;i<edges.length-1;i++){
    const a = x0+off+edges[i]*scale, b = x0+off+edges[i+1]*scale;
    segment(ctx, a+(i?1.2:0), y, b-a-(i?1.2:0)-(i<edges.length-2?1.2:0), rh);
  }
  if (state === 'play'){
    const kx = x0 + knifeMM()*scale, down = Math.max(0, 1-(now-chopAt)/130);
    ctx.strokeStyle = 'rgba(200,30,20,.55)'; ctx.setLineDash([4,5]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(kx,y-6); ctx.lineTo(kx,y+rh+14); ctx.stroke(); ctx.setLineDash([]);
    const top = Math.max(38, y-150);
    knife(ctx,kx,top+down*24, y-8+down*(rh+12));
  }
}
function resize(){
  const r = canvas.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio||1);
  W = r.width; H = r.height;
  const w = Math.round(W*d), h = Math.round(H*d);
  if (canvas.width !== w || canvas.height !== h){ canvas.width = w; canvas.height = h; }
  ctx.setTransform(d,0,0,d,0,0);
}
function loop(now){ advance(now); resize(); draw(now); requestAnimationFrame(loop); }

/* ---------- certificate ---------- */
function makeCard(){
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d'), r = result;
  const text=(t,x,y,size,color='#2b1a10',weight=800)=>{ g.font=`${weight} ${size}px system-ui,"Noto Sans KR",sans-serif`; g.fillStyle=color; g.textAlign='center'; g.fillText(t,x,y); };
  g.fillStyle='#fff6e3'; g.fillRect(0,0,1080,1350);
  g.strokeStyle='#14241a'; g.lineWidth=18; g.strokeRect(30,30,1020,1290);
  g.strokeStyle='#c9a24b'; g.lineWidth=5; g.strokeRect(56,56,968,1238);
  text('제 '+String(new Date().getFullYear())+'-'+String(Math.round(r.score*10)).padStart(4,'0')+' 호',540,128,28,'#8a6a45',600);
  text('김밥 장인 검정증',540,230,82);
  text(`${r.round}라운드 ${r.name} 부문`,540,298,36,'#8a6a45',700);
  text(r.grade,540,430,96,'#b3261e',900);
  text(r.score.toFixed(1)+'점',540,590,150,'#2b1a10',900);
  const stats=[['평균 오차',r.mae.toFixed(1)+'mm'],['최대 오차',r.max.toFixed(1)+'mm'],['꼬다리 좌:우',r.ratio.toFixed(2)+':1']];
  stats.forEach(([k,v],i)=>{ const x=220+i*320; text(k,x,665,30,'#8a6a45',700); text(v,x,718,46); });
  let at=0; const s=4.1, x0=(1080-LEN*s-9*6)/2;
  r.widths.forEach((w,i)=>{
    const px=x0+at*s+i*6, pw=w*s; at+=w;
    segment(g,px,780,Math.max(3,pw),130);
    slice(g,px+pw/2,970,Math.max(8,Math.min(pw/2,42)),r.fill);
    text(w.toFixed(1),px+pw/2,1050+(i%2)*34,27,r.errs[i]<=1.5?'#14602a':r.errs[i]<=4?'#7a4a00':'#a3140c');
  });
  text('위 사람의 눈대중을 이와 같이 검정함',540,1154,36);
  const d=new Date(); text(`${d.getFullYear()}. ${d.getMonth()+1}. ${d.getDate()}.`,540,1206,30,'#8a6a45',600);
  text('전국꼬다리협회장  ·  memezip.me',520,1258,32);
  g.save(); g.translate(930,1190); g.rotate(-.2); g.strokeStyle='#c3271d'; g.lineWidth=7; g.beginPath(); g.arc(0,0,62,0,7); g.stroke();
  text('칼각',0,-4,34,'#c3271d',900); text('인증',0,36,34,'#c3271d',900); g.restore();
  return c;
}
function openCard(){
  if (!result) return;
  makeCard().toBlob(b=>{
    if (!b) return;
    if (cardUrl) URL.revokeObjectURL(cardUrl);
    cardUrl = URL.createObjectURL(b);
    $('cardImg').src = cardUrl; $('download').href = cardUrl; $('modal').hidden = false; $('download').focus();
  },'image/png');
}
const closeCard = () => { $('modal').hidden = true; };

/* ---------- input ---------- */
function paintMute(){ $('mute').textContent = muted?'🔇 음소거':'🔊 소리'; $('mute').setAttribute('aria-pressed', String(muted)); }
const press = (el, fn) => { // pointerdown for timing, click(detail 0) for keyboard/AT
  el.addEventListener('pointerdown', e=>{ if (e.button === 0){ e.preventDefault(); fn(); } });
  el.addEventListener('click', e=>{ if (e.detail === 0) fn(); });
};
press($('cut'), cut); press(canvas, cut);
$('start').onclick = () => { audio(); startRound(1); };
$('next').onclick = () => { if (result) startRound(result.pass ? round+1 : 1); };
$('cardBtn').onclick = openCard;
$('close').onclick = closeCard;
$('mute').onclick = () => { muted = !muted; store.set('gimbap.muted', muted?'1':'0'); paintMute(); $('mute').blur(); if (!muted) chop(); };
addEventListener('keydown', e=>{
  if (e.code === 'Escape') return closeCard();
  if (e.code !== 'Space') return;
  if (e.target.closest && e.target.closest('#mute,#cardBtn,#close,#download')) return;
  e.preventDefault();
  if (e.repeat || !$('modal').hidden) return;
  if (state === 'play') cut();
  else if (state === 'intro') $('start').click();
  else if (!$('result').hidden) $('next').click();
});
addEventListener('keyup', e=>{ if (e.code === 'Space' && e.target.matches('#cut,#start,#next')) e.preventDefault(); });
addEventListener('visibilitychange', ()=>{ last = performance.now(); });

paintMute(); hud(); requestAnimationFrame(loop);

/* og image renderer: open with ?og */
if (location.search === '?og'){
  const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
  const g = c.getContext('2d'); wood(g,1200,630);
  const t=(s,y,size,col)=>{ g.font=`900 ${size}px system-ui,"Noto Sans CJK KR",sans-serif`; g.textAlign='center'; g.fillStyle=col; g.fillText(s,600,y); };
  t('김밥 칼각 썰기',150,112,'#2b1a10'); t('당신의 눈대중은 몇 mm?',228,46,'#8c1d14');
  for (let i=0;i<10;i++){ const x=75+i*106; segment(g,x,290,96,120); slice(g,x+48,480,48,ROUNDS[0].fill); }
  t('10등분 챌린지 · 꼬다리 장인 도전',595,40,'#2b1a10');
  c.style.cssText='position:fixed;left:0;top:0;width:1200px;height:630px;z-index:9'; document.body.appendChild(c);
}
})();
