'use strict';
const game = createGame({key:'coin-slot',title:'동전 투입구 튕겨 넣기',certificate:'동전 투입 인증서',accent:'#ffd674',dark:'#092c36',light:'#f2f9f5'});
const { $ } = game;
const canvas = $('board');
const ctx = canvas.getContext('2d');
ctx.scale(2, 2);
const start = {x:180, y:249};
const slotY = 59;
const leverage = 2.5;
const slots = [[180,62],[122,56],[235,50],[145,46],[208,42]];
const results = [];
let turn = 0;
let state = 'ready';
let aim = {x:180,y:95};
let drag = null;
let animation = 0;

function points() { return results.reduce((sum, score) => sum + score, 0); }
function bound(value, low, high) { return Math.min(high, Math.max(low, value)); }

function panel(x, y, width, height, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function paint(coin = start, showGuide = state === 'ready') {
  const [slot, width] = slots[turn];
  ctx.clearRect(0,0,360,300);
  panel(0,0,360,300,10,'#103c4a');
  panel(20,17,320,81,11,'#176070');
  panel(slot-width/2-8,slotY-15,width+16,30,8,'#77abb0');
  panel(slot-width/2,slotY-10,width,20,5,'#092c36');
  panel(slot-6,slotY-9,12,18,4,'#a57427');
  ctx.fillStyle = '#c3e0df';
  ctx.font = '700 10px system-ui,sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('투입구',slot,33);
  ctx.strokeStyle = '#3a7480';
  ctx.lineWidth = 1;
  for(let x=40; x<360; x+=40) {
    ctx.beginPath(); ctx.moveTo(x,110); ctx.lineTo(x,290); ctx.stroke();
  }
  if (showGuide) {
    ctx.strokeStyle = '#ffd674';
    ctx.setLineDash([4,6]);
    ctx.beginPath(); ctx.moveTo(start.x,start.y); ctx.lineTo(aim.x,aim.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(aim.x,aim.y,5,0,Math.PI*2); ctx.stroke();
  }
  if (coin) {
    ctx.fillStyle = '#ffd674';
    ctx.strokeStyle = '#915a24';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(coin.x,coin.y,16,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(coin.x,coin.y,11,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle = '#633c1b';
    ctx.font = 'bold 13px system-ui,sans-serif';
    ctx.fillText('1',coin.x,coin.y+4.5);
  }
}

function updateMeter() {
  $('progress').textContent = '동전 ' + (turn+1) + ' / ' + slots.length;
  $('points').textContent = '현재 ' + points() + '점';
}

function adjust(dx, dy) {
  if (state !== 'ready') return;
  aim = {x:bound(aim.x+dx,15,345),y:bound(aim.y+dy,12,278)};
  paint();
}

function position(event) {
  const frame = canvas.getBoundingClientRect();
  return {x:(event.clientX-frame.left)*360/frame.width,y:(event.clientY-frame.top)*300/frame.height};
}

function guideFrom(event) {
  const point = position(event);
  aim = {x:bound(start.x+(point.x-drag.x)*leverage,15,345),
    y:bound(start.y+(point.y-drag.y)*leverage,12,278)};
  paint();
}

canvas.addEventListener('pointerdown', (event) => {
  if (state !== 'ready' || drag || event.button !== 0) return;
  const point = position(event);
  if (Math.hypot(point.x-start.x,point.y-start.y) > 27) return;
  canvas.setPointerCapture(event.pointerId);
  drag = {...point,id:event.pointerId,previous:aim};
});
canvas.addEventListener('pointermove', (event) => {
  if (drag?.id === event.pointerId) guideFrom(event);
});
canvas.addEventListener('pointerup', (event) => {
  if (drag?.id !== event.pointerId) return;
  const { x, y, previous } = drag;
  const end = position(event);
  if (end.y < y-8) {
    guideFrom(event);
    drag = null;
    shoot();
  } else {
    drag = null;
    aim = previous;
    paint();
    if (Math.hypot(end.x-x,end.y-y)>8) $('feedback').textContent = '위쪽 투입구 방향으로 밀어 주세요.';
  }
});
function cancelDrag(event) {
  if (drag?.id !== event.pointerId) return;
  aim = drag.previous;
  drag = null;
  paint();
}
canvas.addEventListener('pointercancel', cancelDrag);
canvas.addEventListener('lostpointercapture', cancelDrag);

function shoot() {
  if (state !== 'ready' || drag) return;
  state = 'flying';
  $('shoot').disabled = true;
  for (const id of ['left','right','less','more']) $(id).disabled = true;
  $('feedback').textContent = '동전이 날아가는 중';
  game.tone('shift');
  const [slot,width] = slots[turn];
  const distance = Math.abs(aim.x-slot);
  const depth = Math.abs(aim.y-slotY);
  const score = depth <= 8 && distance <= 6 ? 3 : depth <= 13 && distance <= width/2 ? 1 : 0;
  const end = {...aim};
  const begin = performance.now();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fly(now) {
    const t = reduced ? 1 : bound((now-begin)/420,0,1);
    const eased = 1-(1-t)**2;
    paint({x:start.x+(end.x-start.x)*eased,y:start.y+(end.y-start.y)*eased},false);
    if (t < 1) { animation = requestAnimationFrame(fly); return; }
    state = 'scored';
    results.push(score);
    if (score) paint(null,false);
    updateMeter();
    $('feedback').textContent = score === 3 ? '가운데 명중! +3점' : score === 1 ? '투입 성공! +1점' :
      depth > 13 ? (end.y > slotY ? '힘이 약했어요.' : '힘이 너무 셌어요.') : '투입구 옆으로 빗나갔어요.';
    $('shoot').hidden = true;
    $('next').textContent = turn === slots.length-1 ? '결과 보기' : '다음 동전';
    $('next').hidden = false;
    $('next').focus();
    game.tone(score ? 'good' : 'bad');
  }
  animation = requestAnimationFrame(fly);
}

function ready() {
  state = 'ready';
  aim = {x:180,y:95};
  $('feedback').textContent = '동전을 위로 밀거나 버튼으로 조준하세요.';
  $('shoot').hidden = $('shoot').disabled = false;
  $('next').hidden = true;
  for (const id of ['left','right','less','more']) $(id).disabled = false;
  updateMeter();
  paint();
}

function summary() {
  const score = points();
  return {grade:score >= 12 ? '동전 명사수' : score >= 6 ? '투입구 달인' : '동전 연습생',
    scoreText:score + ' / 15점', lines:results.map((value,index) => (index+1) + '번째 동전 · ' + value + '점')};
}

function advance() {
  if (state !== 'scored') return;
  if (turn < slots.length-1) {
    turn++;
    ready();
    $('shoot').focus();
    return;
  }
  state = 'finished';
  const result = summary();
  game.record(points());
  $('play').hidden = true;
  $('result').hidden = false;
  $('score').textContent = result.scoreText;
  $('result-copy').textContent = result.grade + ' · ' + results.filter(Boolean).length + '개 투입';
  $('result-title').focus();
}

const shifts = {left:[-6,0],right:[6,0],less:[0,6],more:[0,-6]};
for (const [id, delta] of Object.entries(shifts)) $(id).addEventListener('click', () => adjust(...delta));
$('shoot').addEventListener('click', shoot);
$('next').addEventListener('click', advance);
$('download').addEventListener('click', () => game.download(summary()));
$('restart').addEventListener('click', () => {
  cancelAnimationFrame(animation);
  turn = 0;
  results.length = 0;
  $('play').hidden = false;
  $('result').hidden = true;
  ready();
  $('shoot').focus();
});
document.addEventListener('keydown', (event) => {
  if ($('play').hidden || event.altKey || event.ctrlKey || event.metaKey) return;
  const mapping = {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'more',ArrowDown:'less'};
  if (mapping[event.key]) {
    event.preventDefault();
    adjust(...shifts[mapping[event.key]]);
  } else if (event.code === 'Space' && !event.repeat) {
    if (event.target instanceof HTMLButtonElement && event.target.id !== 'shoot') return;
    event.preventDefault();
    if (state === 'ready') shoot();
    else advance();
  }
});
ready();
