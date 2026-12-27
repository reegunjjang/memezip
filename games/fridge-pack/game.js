'use strict';
const $ = id => document.getElementById(id);

/* ---------- 장본 것 ---------- */
const FOODS = {
  melon:  {name:'수박',   color:'#3fa34d', shapes:[['##','##']]},
  milk:   {name:'우유팩', color:'#f4f7ff', shapes:[['###'],['##']]},
  egg:    {name:'계란판', color:'#d9b27c', shapes:[['###','###']]},
  kimchi: {name:'김치통', color:'#e8483b', shapes:[['#.','#.','##'],['.#','.#','##'],['#.','##']]},
  banchan:{name:'반찬통', color:'#8e7ce0', shapes:[['###','.#.'],['.##','##.'],['##.','.##']]},
  sauce:  {name:'양념통', color:'#f2b233', shapes:[['#']]}
};
// [가로, 세로, 막힌 칸 수]
const ROUNDS = [[4,4,0],[4,5,0],[5,5,0],[5,5,1],[5,6,0],[6,6,1],[6,6,0],[6,7,2],[7,7,1],[7,8,2]];

const cellsOf = rows => rows.flatMap((r,y)=>[...r].flatMap((c,x)=>c==='#'?[[x,y]]:[]));
function norm(cells){
  const mx=Math.min(...cells.map(c=>c[0])), my=Math.min(...cells.map(c=>c[1]));
  return cells.map(([x,y])=>[x-mx,y-my]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
}
const rotateCells = cells => norm(cells.map(([x,y])=>[-y,x]));
const keyOf = cells => cells.join(';');

/* 라운드마다 같은 문제(시드 고정): 냉장고를 조각으로 빈틈없이 분할 */
function rng(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function makeLevel(i){
  const [W,H,blocks]=ROUNDS[i], rand=rng(7919*(i+1)+13);
  const options=[];
  for(const [type,f] of Object.entries(FOODS)) for(const s of f.shapes){
    let c=norm(cellsOf(s)); const seen=new Set();
    for(let r=0;r<4;r++){ if(!seen.has(keyOf(c))){seen.add(keyOf(c));options.push({type,cells:c});} c=rotateCells(c); }
  }
  const weight={melon:1.2,milk:.8,egg:.7,kimchi:1.3,banchan:1.2,sauce:.08};
  const limit={melon:Math.max(1,Math.round(W*H/16)),egg:Math.max(1,Math.round(W*H/22)),sauce:i<2?2:1,milk:Math.ceil(W*H/12)};
  for(let attempt=0;attempt<500;attempt++){
    const grid=Array(W*H).fill(0), walls=[], count={}, out=[];
    while(walls.length<blocks){const k=Math.floor(rand()*W*H); if(!grid[k]){grid[k]=1;walls.push(k);}}
    let steps=0;
    const fill=()=>{
      const k=grid.indexOf(0); if(k<0) return true;
      if(++steps>4000) return false;
      const x0=k%W, y0=(k/W)|0;
      const perType={}; options.forEach(o=>perType[o.type]=(perType[o.type]||0)+1);
      const order=options.map(o=>[Math.pow(rand(),perType[o.type]/weight[o.type]),o]).sort((a,b)=>b[0]-a[0]);
      for(const [,o] of order){
        if((count[o.type]||0)>=(limit[o.type]??99)) continue;
        const ax=o.cells[0][0];
        const at=o.cells.map(([x,y])=>[x0+x-ax,y0+y]);
        if(!at.every(([x,y])=>x>=0&&x<W&&y<H&&!grid[y*W+x])) continue;
        at.forEach(([x,y])=>grid[y*W+x]=1); count[o.type]=(count[o.type]||0)+1; out.push({type:o.type,at});
        if(fill()) return true;
        at.forEach(([x,y])=>grid[y*W+x]=0); count[o.type]--; out.pop();
      }
      return false;
    };
    if(!fill()) continue;
    const pieces=out.map((p,id)=>{
      const cells=norm(p.at);
      const sol={x:Math.min(...p.at.map(c=>c[0])),y:Math.min(...p.at.map(c=>c[1])),key:keyOf(cells)};
      let start=cells; for(let r=Math.floor(rand()*4);r>0;r--) start=rotateCells(start);
      return {id,type:p.type,cells:start,sol,pos:null};
    });
    for(let j=pieces.length-1;j>0;j--){const r=Math.floor(rand()*(j+1));[pieces[j],pieces[r]]=[pieces[r],pieces[j]];}
    return {W,H,walls,pieces};
  }
  throw new Error('level '+i);
}

/* ---------- 그리기 (전부 직접 그린 그림) ---------- */
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function circle(g,x,y,r,fill){g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,7);g.fill();}
function drawPiece(g,type,cells,ox,oy,s){
  const has=new Set(cells.map(String)), f=FOODS[type], m=Math.max(1,s*.06);
  // 외곽선 → 속 순서로 칠해 한 덩어리로 보이게
  for(const [pad,color] of [[m,'#243042'],[m+Math.max(1,s*.05),f.color]]){
    g.fillStyle=color;
    for(const [x,y] of cells){
      const px=ox+x*s, py=oy+y*s;
      rr(g,px+pad,py+pad,s-pad*2,s-pad*2,s*.2);g.fill();
      const R=has.has(String([x+1,y])), D=has.has(String([x,y+1]));
      if(R) g.fillRect(px+s*.5,py+pad,s,s-pad*2);
      if(D) g.fillRect(px+pad,py+s*.5,s-pad*2,s);
      if(R&&D&&has.has(String([x+1,y+1]))) g.fillRect(px+s*.5,py+s*.5,s,s);
    }
  }
  const w=(Math.max(...cells.map(c=>c[0]))+1)*s, h=(Math.max(...cells.map(c=>c[1]))+1)*s;
  if(type==='melon'){
    const cx=ox+w/2, cy=oy+h/2, r=Math.min(w,h)*.38;
    circle(g,cx,cy,r,'#57c05a');
    g.strokeStyle='#1e6b30';g.lineWidth=r*.13;g.lineCap='round';
    for(const k of [-.55,0,.55]){g.beginPath();g.moveTo(cx+k*r*.5,cy-r*.85);g.quadraticCurveTo(cx+k*r*1.7,cy,cx+k*r*.5,cy+r*.85);g.stroke();}
    return;
  }
  for(const [x,y] of cells){
    const px=ox+x*s, py=oy+y*s, cx=px+s/2, cy=py+s/2;
    if(type==='egg'){circle(g,cx,cy,s*.3,'#b98a52');g.fillStyle='#fff8e8';g.beginPath();g.ellipse(cx,cy-s*.02,s*.19,s*.25,0,0,7);g.fill();}
    else if(type==='milk'){g.fillStyle='#4a90e2';rr(g,px+s*.25,py+s*.38,s*.5,s*.36,s*.08);g.fill();g.fillStyle='#cfe0ff';g.beginPath();g.moveTo(px+s*.25,py+s*.36);g.lineTo(cx,py+s*.17);g.lineTo(px+s*.75,py+s*.36);g.fill();circle(g,cx,py+s*.56,s*.08,'#fff');}
    else if(type==='kimchi'){g.fillStyle='#ff8a6c';rr(g,px+s*.2,py+s*.2,s*.6,s*.6,s*.14);g.fill();circle(g,px+s*.4,py+s*.44,s*.11,'#c5281c');circle(g,px+s*.6,py+s*.58,s*.13,'#c5281c');circle(g,px+s*.62,py+s*.38,s*.07,'#7bbf4a');}
    else if(type==='banchan'){circle(g,cx,cy,s*.3,'#d9d2ff');const c=['#5fae4e','#f0a33a','#7a4b32'][(x+y*2)%3];for(const [dx,dy] of [[-.1,-.04],[.11,-.07],[.02,.12]])circle(g,cx+dx*s,cy+dy*s,s*.09,c);}
    else {g.fillStyle='#c6422f';rr(g,px+s*.34,py+s*.18,s*.32,s*.14,s*.04);g.fill();g.fillStyle='#fff3c4';rr(g,px+s*.24,py+s*.32,s*.52,s*.48,s*.12);g.fill();circle(g,cx,py+s*.56,s*.12,'#f2b233');}
  }
}

/* ---------- 소리 ---------- */
let actx=null, muted=false;
try{muted=localStorage.getItem('fridge.mute')==='1';}catch(e){}
function tone(f1,f2,dur,type='sine',vol=.25,delay=0){
  if(muted) return;
  try{
    actx=actx||new (window.AudioContext||window.webkitAudioContext)();
    if(actx.state==='suspended') actx.resume();
    const t=actx.currentTime+delay, o=actx.createOscillator(), a=actx.createGain();
    o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(a);a.connect(actx.destination);o.start(t);o.stop(t+dur);
  }catch(e){}
}
const sfx={
  in:()=>{tone(220,760,.09,'sine',.3);tone(1200,500,.04,'triangle',.15,.08);},
  out:()=>tone(600,240,.08,'sine',.18),
  rot:()=>tone(500,720,.05,'square',.06),
  no:()=>tone(150,90,.14,'sawtooth',.12),
  clear:()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,.16,'triangle',.2,i*.09))
};

/* ---------- 상태 ---------- */
let round=0, level=null, selected=null, hover=null, cell=44, elapsed=0, lastTick=0, running=false, hints=0, drag=null;
const board=$('board'), bg=board.getContext('2d');

function loadBest(){try{return JSON.parse(localStorage.getItem('fridge.best'))||{};}catch(e){return {};}}
function saveBest(cleared){
  const b=loadBest();
  if(cleared>(b.round||0)) b.round=cleared;
  if(cleared===ROUNDS.length && (!b.time||elapsed<b.time)) b.time=elapsed;
  try{localStorage.setItem('fridge.best',JSON.stringify(b));}catch(e){}
}
const fmt = ms => ms<60000 ? (ms/1000).toFixed(1)+'초' : Math.floor(ms/60000)+'분 '+((ms%60000)/1000).toFixed(1)+'초';
function showRecord(){
  const b=loadBest();
  $('record').textContent=b.round?`내 기록: ${b.round}/10 라운드`+(b.time?` · 최단 ${fmt(b.time)}`:''):'아직 기록 없음';
}
function say(t){$('msg').textContent=t;}

function loadRound(i){
  round=i; level=makeLevel(i); selected=null; hover=null;
  $('round').textContent=`${i+1}/${ROUNDS.length}`;
  say(level.walls.length?'얼음 칸(❄)은 못 씁니다. 나머지를 꽉 채우세요':'장본 걸 눌러 고르고, 냉장고 칸을 누르세요');
  layout(); renderTray(); updateTime();
}

function layout(){
  if(!level) return;
  const desk=matchMedia('(min-width:900px) and (min-height:560px)').matches;
  const maxW=Math.min(innerWidth,520)-46;
  const maxH=desk?innerHeight-230:Math.max(220,innerHeight*.4);
  cell=Math.floor(Math.min(desk?454/level.W:maxW/level.W, maxH/level.H, 68));
  const d=devicePixelRatio||1;
  board.style.width=level.W*cell+'px'; board.style.height=level.H*cell+'px';
  board.width=level.W*cell*d; board.height=level.H*cell*d;
  bg.setTransform(d,0,0,d,0,0);
  drawBoard();
}

function occupancy(skip){
  const map=new Map();
  level.walls.forEach(k=>map.set(k,'wall'));
  for(const p of level.pieces) if(p.pos&&p!==skip) p.cells.forEach(([x,y])=>map.set((p.pos.y+y)*level.W+p.pos.x+x,p));
  return map;
}
function fits(p,x,y){
  const occ=occupancy(p);
  return p.cells.every(([cx,cy])=>{const a=x+cx,b=y+cy;return a>=0&&b>=0&&a<level.W&&b<level.H&&!occ.has(b*level.W+a);});
}
/* 누른 칸을 포함하면서 들어가는 위치 (첫 칸 기준 우선) */
function snapAt(p,gx,gy){
  for(const [cx,cy] of p.cells) if(fits(p,gx-cx,gy-cy)) return {x:gx-cx,y:gy-cy};
  return null;
}

function drawBoard(){
  const {W,H}=level;
  bg.clearRect(0,0,W*cell,H*cell);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    bg.fillStyle=(x+y)%2?'#eefaff':'#fbfeff';
    rr(bg,x*cell+1,y*cell+1,cell-2,cell-2,6);bg.fill();
  }
  for(const k of level.walls){
    const x=(k%W)*cell, y=Math.floor(k/W)*cell;
    bg.fillStyle='#7fa9c4';rr(bg,x+2,y+2,cell-4,cell-4,8);bg.fill();
    bg.fillStyle='#fff';bg.font=`${cell*.55}px system-ui`;bg.textAlign='center';bg.textBaseline='middle';bg.fillText('❄',x+cell/2,y+cell/2);
  }
  for(const p of level.pieces) if(p.pos) drawPiece(bg,p.type,p.cells,p.pos.x*cell,p.pos.y*cell,cell);
  const active=drag&&drag.moved?drag.piece:selected;
  if(active&&hover){
    const at=drag&&drag.moved?(fits(active,hover.x,hover.y)?hover:null):snapAt(active,hover.x,hover.y);
    const pos=at||hover;
    bg.globalAlpha=.45;
    if(at) drawPiece(bg,active.type,active.cells,pos.x*cell,pos.y*cell,cell);
    else {bg.fillStyle='#ff3b30';for(const [x,y] of active.cells){rr(bg,(pos.x+x)*cell+3,(pos.y+y)*cell+3,cell-6,cell-6,6);bg.fill();}}
    bg.globalAlpha=1;
  }
}

function pieceCanvas(p,s){
  const w=Math.max(...p.cells.map(c=>c[0]))+1, h=Math.max(...p.cells.map(c=>c[1]))+1, d=devicePixelRatio||1;
  const c=document.createElement('canvas');
  c.width=w*s*d;c.height=h*s*d;c.style.width=w*s+'px';c.style.height=h*s+'px';
  const g=c.getContext('2d');g.scale(d,d);drawPiece(g,p.type,p.cells,0,0,s);
  return c;
}
function renderTray(){
  const tray=$('tray'); tray.textContent='';
  const rest=level.pieces.filter(p=>!p.pos);
  $('left').textContent=rest.length;
  const s=innerWidth>=900?26:level.pieces.length>9?16:20;
  for(const p of rest){
    const b=document.createElement('div');
    b.className='piece'+(p===selected?' sel':'');
    b.setAttribute('role','button');b.tabIndex=0;b.dataset.id=p.id;
    b.setAttribute('aria-label',FOODS[p.type].name);
    b.appendChild(pieceCanvas(p,s));
    b.addEventListener('pointerdown',e=>startDrag(e,p,false));
    b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(p);}});
    tray.appendChild(b);
  }
}
function refresh(){renderTray();drawBoard();}
function select(p){selected=p;say(`${FOODS[p.type].name} 선택! 넣을 칸을 누르세요 (다시 누르면 회전)`);refresh();}

function rotate(){
  const p=drag?drag.piece:selected;
  if(!p){say('먼저 장본 걸 하나 고르세요');return;}
  p.cells=rotateCells(p.cells); sfx.rot();
  if(drag){drag.gx=drag.gy=0;if(drag.moved){makeGhost();moveDrag(drag.last);}}
  refresh();
}
function place(p,pos){
  p.pos=pos; selected=null; hover=null; sfx.in();
  say(`쏙! ${FOODS[p.type].name} 들어갔습니다`);
  refresh(); checkClear();
}

/* ---------- 끌기 / 누르기 ---------- */
function toCell(x,y){const r=board.getBoundingClientRect();return {x:Math.floor((x-r.left)/cell),y:Math.floor((y-r.top)/cell),inside:x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom};}
function startDrag(e,p,fromBoard,grab){
  if(!running||drag||e.button>0) return;
  e.preventDefault();
  drag={piece:p,fromBoard,origin:p.pos,sx:e.clientX,sy:e.clientY,moved:false,id:e.pointerId,
        gx:grab?grab[0]:null,gy:grab?grab[1]:null,touch:e.pointerType!=='mouse',ghost:null,last:e};
}
function makeGhost(){
  if(drag.ghost) drag.ghost.remove();
  drag.ghost=pieceCanvas(drag.piece,cell);drag.ghost.id='ghost';document.body.appendChild(drag.ghost);
}
function moveDrag(e){
  const p=drag.piece;
  const w=Math.max(...p.cells.map(c=>c[0]))+1, h=Math.max(...p.cells.map(c=>c[1]))+1;
  // 손가락에 가리지 않게 터치 때는 조각을 위로 띄움
  const gx=drag.gx==null?w/2:drag.gx+.5, gy=drag.gy==null?h/2:drag.gy+.5;
  const left=e.clientX-gx*cell, top=e.clientY-gy*cell-(drag.touch?cell*1.3:0);
  drag.ghost.style.transform=`translate(${left}px,${top}px)`;
  const r=board.getBoundingClientRect();
  const x=Math.round((left-r.left)/cell), y=Math.round((top-r.top)/cell);
  const near=x>-w&&y>-h&&x<level.W&&y<level.H;
  drag.target=near&&fits(p,x,y)?{x,y}:null;
  hover=near?{x,y}:null;
  drag.ghost.style.opacity=near?.35:.9;
  drawBoard();
}
addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id) return;
  drag.last=e;
  if(!drag.moved){
    if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<8) return;
    drag.moved=true; selected=drag.piece;
    if(drag.fromBoard){drag.piece.pos=null;}
    renderTrayKeep(); makeGhost();
  }
  moveDrag(e);
});
/* 끄는 동안에는 시작 요소를 지우지 않음(터치 이벤트 유지) */
function renderTrayKeep(){
  document.querySelectorAll('.piece').forEach(el=>el.classList.toggle('sel',+el.dataset.id===drag.piece.id));
  $('left').textContent=level.pieces.filter(p=>!p.pos).length;
}
addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id) return;
  const d=drag, p=d.piece; drag=null;
  if(d.ghost) d.ghost.remove();
  if(!d.moved){
    if(d.fromBoard){p.pos=null;sfx.out();select(p);}
    else if(selected===p){p.cells=rotateCells(p.cells);sfx.rot();refresh();}
    else {sfx.rot();select(p);}
    return;
  }
  hover=null;
  if(d.target) return place(p,d.target);
  const c=toCell(e.clientX,e.clientY);
  if(c.inside){ if(d.origin) p.pos=d.origin; sfx.no(); say('거긴 안 들어가요. 돌려 보거나 다른 칸에!'); }
  else sfx.out();
  refresh();
});
addEventListener('pointercancel',()=>{
  if(!drag) return;
  if(drag.ghost) drag.ghost.remove();
  if(drag.origin) drag.piece.pos=drag.origin;
  drag=null;hover=null;refresh();
});
board.addEventListener('pointerdown',e=>{
  if(!running||e.button>0) return;
  const c=toCell(e.clientX,e.clientY), occ=occupancy().get(c.y*level.W+c.x);
  if(occ==='wall'){sfx.no();say('얼음 칸은 못 씁니다 ❄');return;}
  if(occ){startDrag(e,occ,true,[c.x-occ.pos.x,c.y-occ.pos.y]);return;}
  if(!selected){say('아래 장바구니에서 먼저 골라 주세요');return;}
  const pos=snapAt(selected,c.x,c.y);
  if(pos) place(selected,pos); else {sfx.no();say('거긴 안 들어가요. 돌려 보거나 다른 칸에!');}
});
board.addEventListener('pointermove',e=>{if(drag||e.pointerType!=='mouse')return;const c=toCell(e.clientX,e.clientY);hover={x:c.x,y:c.y};drawBoard();});
board.addEventListener('pointerleave',()=>{if(!drag){hover=null;if(level)drawBoard();}});
let pointerKind='mouse';
addEventListener('pointerdown',e=>{pointerKind=e.pointerType;},true);
// 길게 누르기(터치)는 회전하지 않고 메뉴만 막음
addEventListener('contextmenu',e=>{if(e.target.closest('#app')){e.preventDefault();if(running&&pointerKind==='mouse')rotate();}});
addEventListener('keydown',e=>{if(running&&!e.repeat&&(e.code==='KeyR'||e.key==='r'||e.key==='R'))rotate();});

/* ---------- 진행 ---------- */
function updateTime(){$('time').textContent=(elapsed/1000).toFixed(1);}
function tick(){
  const now=performance.now();
  if(running&&!document.hidden){elapsed+=now-lastTick;updateTime();}
  lastTick=now;
}
setInterval(tick,100);
document.addEventListener('visibilitychange',()=>{lastTick=performance.now();});
function play(){running=true;lastTick=performance.now();}

function checkClear(){
  if(level.pieces.some(p=>!p.pos)) return;
  tick(); running=false; updateTime(); sfx.clear();
  const done=round+1, last=done===ROUNDS.length;
  saveBest(done); showRecord();
  setTimeout(()=>{
    if(last) return showCert();
    $('clearTitle').textContent=['문 닫힘!','완벽 수납!','빈틈 제로!','엄마도 인정!'][round%4];
    $('clearText').textContent=`${done}라운드 통과 · 누적 ${fmt(elapsed)}`;
    $('clear').hidden=false;
  },450);
}
function hint(){
  if(!running) return;
  // 정답 자리에 없는 조각 하나를 정답대로 넣기 (같은 모양·종류끼리는 서로 대체 가능)
  const at=(p,q)=>p.type===q.type&&p.pos&&p.pos.x===q.sol.x&&p.pos.y===q.sol.y&&keyOf(p.cells)===q.sol.key;
  const open=level.pieces.filter(q=>!level.pieces.some(p=>at(p,q)));
  if(!open.length) return;
  const target=open.sort((a,b)=>b.cells.length-a.cells.length)[0];
  const done=new Set(level.pieces.filter(p=>level.pieces.some(q=>at(p,q))));
  const p=!done.has(target)?target:level.pieces.find(p=>!done.has(p)&&p.type===target.type&&p.cells.length===target.cells.length);
  if(!p) return;
  let c=p.cells; for(let r=0;r<4&&keyOf(c)!==target.sol.key;r++) c=rotateCells(c);
  if(keyOf(c)!==target.sol.key) return;
  p.cells=c; p.pos=null;
  const need=new Set(c.map(([x,y])=>(target.sol.y+y)*level.W+target.sol.x+x));
  for(const o of level.pieces) if(o.pos&&o.cells.some(([x,y])=>need.has((o.pos.y+y)*level.W+o.pos.x+x))) o.pos=null;
  hints++; elapsed+=15000; updateTime();
  place(p,{x:target.sol.x,y:target.sol.y});
}

function grade(n){
  if(n===10) return hints===0?'냉장고 정리의 신':'냉장고 정리의 달인';
  return n>=7?'수납 고수':n>=4?'반찬통 조련사':'장보기 새내기';
}
function drawCert(){
  const c=$('certCanvas'), g=c.getContext('2d'), n=running||!level.pieces.every(p=>p.pos)?round:round+1;
  const F='system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  const text=(t,y,size,color='#243042',weight=800)=>{g.fillStyle=color;g.font=`${weight} ${size}px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,540,y,940);};
  g.fillStyle='#ffe9b8';g.fillRect(0,0,1080,1350);
  g.fillStyle='#fff';rr(g,40,40,1000,1270,40);g.fill();
  g.strokeStyle='#d8a23a';g.lineWidth=10;rr(g,70,70,940,1210,26);g.stroke();
  g.lineWidth=3;rr(g,88,88,904,1174,18);g.stroke();
  text('냉장고 정리왕 인증서',170,42,'#8a6a24');
  text(grade(n),280,n===10?98:90,'#e8452f',900);
  text(n===10?'위 사람은 장본 것을 하나도 남기지 않고 다 넣었기에':'위 사람은 냉장고 앞에서 끝까지 버텼기에',375,32,'#556',500);
  text('이 증서를 수여합니다',420,32,'#556',500);
  // 마지막으로 정리한 냉장고
  const s=Math.floor(Math.min(520/level.W,500/level.H)), ox=540-level.W*s/2, oy=480+(500-level.H*s)/2;
  g.fillStyle='#bfe6f7';rr(g,ox-20,oy-20,level.W*s+40,level.H*s+40,24);g.fill();
  for(let y=0;y<level.H;y++)for(let x=0;x<level.W;x++){g.fillStyle='#fbfeff';rr(g,ox+x*s+2,oy+y*s+2,s-4,s-4,8);g.fill();}
  for(const k of level.walls){g.fillStyle='#7fa9c4';rr(g,ox+(k%level.W)*s+3,oy+Math.floor(k/level.W)*s+3,s-6,s-6,10);g.fill();}
  for(const p of level.pieces) if(p.pos) drawPiece(g,p.type,p.cells,ox+p.pos.x*s,oy+p.pos.y*s,s);
  text(`${n} / 10 라운드 클리어`,1055,58);
  text(`기록 ${fmt(elapsed)} · 힌트 ${hints}회`,1125,40,'#445',700);
  text(`${new Date().toLocaleDateString('ko-KR')}  ·  전국 냉장고 정리 협회(가상)`,1192,28,'#889',500);
  text('너희 집 냉장고는 몇 라운드? — memezip.me',1232,28,'#8a6a24',700);
}
function showCert(){
  drawCert(); $('clear').hidden=true;
  $('resume').hidden=!(level.pieces.every(p=>p.pos)&&round+1<ROUNDS.length);
  $('result').hidden=false;
}
function nextRound(){$('clear').hidden=$('result').hidden=true;loadRound(round+1);play();}
function restart(){$('clear').hidden=$('result').hidden=$('start').hidden=true;elapsed=0;hints=0;loadRound(0);play();}

$('go').onclick=()=>{sfx.in();restart();};
$('again').onclick=restart;
$('next').onclick=nextRound;
$('resume').onclick=nextRound;
$('cert').onclick=showCert;
$('rotate').onclick=()=>{if(running)rotate();};
$('hint').onclick=hint;
$('reset').onclick=()=>{if(!running)return;level.pieces.forEach(p=>p.pos=null);selected=null;sfx.out();say('싹 다 꺼냈습니다');refresh();};
function muteUI(){$('mute').textContent=muted?'🔇':'🔊';$('mute').setAttribute('aria-pressed',muted);$('mute').setAttribute('aria-label',muted?'소리 켜기':'소리 끄기');}
$('mute').onclick=()=>{muted=!muted;try{localStorage.setItem('fridge.mute',muted?'1':'0');}catch(e){}muteUI();sfx.in();};
$('save').onclick=()=>{
  $('certCanvas').toBlob(b=>{
    if(!b) return;
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='fridge-god-certificate.png';
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  },'image/png');
};
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(level&&!drag){layout();renderTray();}},100);});

muteUI(); showRecord(); loadRound(0);
