'use strict';

const byId = (id) => document.getElementById(id);
const field = byId('field');
const ctx = field.getContext('2d');
const scenery = document.createElement('canvas');
scenery.width = field.width;
scenery.height = 1;
const shoot = byId('throw');
const arrowCount = 5;
const gravity = 9.8;
const launchY = 1.3;
const rimY = 0.7;
const angleGoal = 48;
const minAngle = 25;
const maxAngle = 71;
const recordKey = 'moonlight-tuho-record-v1';
const mutedKey = 'moonlight-tuho-muted-v1';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 670px)');

function read(key) {
  try { return localStorage.getItem(key); }
  catch { return null; }
}

function write(key, value) {
  try { localStorage.setItem(key, String(value)); }
  catch { /* The game is playable when storage is unavailable. */ }
}

let best = Math.max(0, Number(read(recordKey)) || 0);
let muted = read(mutedKey) === 'true';
let audio;
let stage, shot, score, streak, longest, hits, angle, power, phaseStart, previousBest;
let distance, wind, idealPower, flight, outcome, trails;
let frameId;

function tone(kind) {
  if (muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const now = audio.currentTime;
    const notes = {
      lock: [[520, 0, .07]],
      throw: [[220, 0, .12]],
      hit: [[660, 0, .19], [880, .07, .23], [1100, .13, .29]],
      miss: [[155, 0, .15]]
    };
    for (const [pitch, delay, length] of notes[kind]) {
      const start = now + delay;
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      oscillator.type = kind === 'hit' ? 'sine' : 'triangle';
      oscillator.frequency.setValueAtTime(pitch, start);
      if (kind === 'throw') oscillator.frequency.exponentialRampToValueAtTime(100, start + length);
      volume.gain.setValueAtTime(.0001, start);
      volume.gain.exponentialRampToValueAtTime(.11, start + .015);
      volume.gain.exponentialRampToValueAtTime(.0001, start + length);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + length + .01);
    }
  } catch { /* Audio support does not affect controls. */ }
}

function syncMute() {
  byId('mute').ariaPressed = String(muted);
  byId('mute').textContent = muted ? '소리 꺼짐' : '소리 켜짐';
}

function updateStats() {
  byId('score').textContent = score;
  byId('best').textContent = best;
  byId('streak').textContent = streak;
  byId('shots').textContent = arrowCount - shot;
}

function trajectory(a, p) {
  const radians = a * Math.PI / 180;
  const speed = 4 + p * .108;
  const vx = speed * Math.cos(radians);
  const vy = speed * Math.sin(radians);
  const rimTime = (vy + Math.sqrt(vy * vy + 2 * gravity * (launchY - rimY))) / gravity;
  return { vx, vy, rimTime };
}

function point(path, t) {
  return { x: path.vx * t + wind * t * t / 2, y: launchY + path.vy * t - gravity * t * t / 2 };
}

function targetPower(a) {
  let low = 0;
  let high = 100;
  for (let i = 0; i < 14; i++) {
    const middle = (low + high) / 2;
    const path = trajectory(a, middle);
    if (point(path, path.rimTime).x < distance) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function zone(name, center, radius) {
  const start = Math.max(0, center - radius);
  const end = Math.min(100, center + radius);
  const element = byId(name + '-target');
  element.style.left = start + '%';
  element.style.width = (end - start) + '%';
}

function aimPower(degrees) {
  idealPower = targetPower(degrees);
  zone('power', idealPower, shot < 2 ? 3.1 : 2.6);
  byId('aim-power').textContent = Math.round(idealPower) + '%';
}

function setStage(next) {
  stage = next;
  phaseStart = performance.now();
  byId('angle-gauge').classList.toggle('active', next === 'angle');
  byId('power-gauge').classList.toggle('active', next === 'power');
}

function nextShot() {
  const distanceOptions = [[5.1, 5.7], [5.8, 6.5], [6.8, 7.5], [7.7, 8.3], [8.1, 8.8]];
  const [near, far] = distanceOptions[shot];
  distance = near + Math.random() * (far - near);
  distance = Math.round(distance * 10) / 10;
  wind = shot === 0 ? 0 : (Math.random() < .5 ? -1 : 1) * (shot + 1) * .17;
  byId('distance').textContent = '거리 ' + distance.toFixed(1) + ' m';
  byId('wind').textContent = wind === 0 ? '바람 고요' : '바람 ' + (wind > 0 ? '→ 순풍' : '← 맞바람') + ' ' + (shot < 3 ? '약' : '중');
  angle = minAngle;
  power = 0;
  flight = null;
  outcome = null;
  trails = [];
  aimPower(angleGoal);
  setStage('angle');
  shoot.disabled = false;
  shoot.textContent = '각도 고정';
  byId('feedback').textContent = shot === 0 ? '금색 구간에 바늘을 맞춰 보세요' : `${shot + 1}번째 화살 준비`;
}

function reset() {
  shot = score = streak = longest = hits = 0;
  previousBest = best;
  byId('result').hidden = true;
  byId('save-status').hidden = true;
  byId('instruction').hidden = false;
  updateStats();
  nextShot();
}

function sweep(now, period) {
  const cycle = ((now - phaseStart) / period % 1 + 1) % 1;
  return 1 - Math.abs(cycle * 2 - 1);
}

function updateGauges(now) {
  if (stage === 'angle') angle = minAngle + (maxAngle - minAngle) * sweep(now, 3500);
  if (stage === 'power') power = 100 * sweep(now, 4050);
  byId('angle').textContent = Math.round(angle) + '°';
  byId('power').textContent = Math.round(power) + '%';
  byId('angle-needle').style.left = ((angle - minAngle) / (maxAngle - minAngle) * 100) + '%';
  byId('power-needle').style.left = power + '%';
}

function launch() {
  if (stage !== 'angle' && stage !== 'power') return;
  // Use the last painted gauge value so the button locks what the player saw.
  if (stage === 'angle') {
    aimPower(angle);
    setStage('power');
    shoot.textContent = '화살 던지기';
    byId('feedback').textContent = `각도 ${Math.round(angle)}° 고정 · 힘을 맞추세요`;
    tone('lock');
    return;
  }
  const path = trajectory(angle, power);
  const offset = point(path, path.rimTime).x - distance;
  const hit = Math.abs(offset) <= (shot < 2 ? .36 : .30);
  const groundTime = (path.vy + Math.sqrt(path.vy ** 2 + 2 * gravity * launchY)) / gravity;
  flight = { path, offset, hit, end: hit ? path.rimTime : groundTime };
  shot++;
  updateStats();
  setStage('flight');
  shoot.disabled = true;
  shoot.textContent = '화살이 날아가는 중';
  byId('feedback').textContent = '';
  tone('throw');
}

function settle() {
  if (flight.hit) {
    hits++;
    streak++;
    longest = Math.max(streak, longest);
    const points = 100 + 25 * (streak - 1);
    score += points;
    if (score > best) {
      best = score;
      write(recordKey, best);
    }
    byId('feedback').textContent = `골인! +${points}점 · ${streak}연속`;
  } else {
    streak = 0;
    byId('feedback').textContent = flight.offset < 0 ? '아깝다! 항아리 앞에 떨어졌어요' : '아깝다! 항아리를 지나쳤어요';
  }
  outcome = { hit: flight.hit, point: point(flight.path, flight.end) };
  tone(flight.hit ? 'hit' : 'miss');
  updateStats();
  setStage('landed');
}

function rank() {
  if (hits === 5) return '투호 명궁';
  if (hits >= 3) return '달빛 궁수';
  if (hits >= 1) return '항아리 사수';
  return '투호 수련생';
}

function endRound() {
  setStage('result');
  shoot.textContent = '경기 종료';
  byId('instruction').hidden = true;
  byId('rank').textContent = rank();
  byId('summary').textContent = `${score}점 · ${hits}/5 골인 · 최장 ${longest}연속` + (score > previousBest ? ' · 새 최고 기록!' : '');
  byId('result').hidden = false;
  byId('again').focus({ preventScroll: true });
  byId('result').scrollIntoView({ block: 'nearest' });
}

function shape(c, color, points) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(...points[0]);
  for (const xy of points.slice(1)) c.lineTo(...xy);
  c.closePath();
  c.fill();
}

function oval(c, x, y, rx, ry, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

function landscape(c, width, height) {
  const sky = c.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#152c39');
  sky.addColorStop(.75, '#476666');
  sky.addColorStop(1, '#3b5147');
  c.fillStyle = sky;
  c.fillRect(0, 0, width, height);
  c.save();
  c.scale(width / 1000, height / 430);
  c.save();
  c.translate(790, 104);
  c.scale(1, width / 1000 * 430 / height);
  const glow = c.createRadialGradient(0, 0, 28, 0, 0, 121);
  glow.addColorStop(0, '#f6d59b48');
  glow.addColorStop(1, '#f6d59b00');
  oval(c, 0, 0, 121, 121, glow);
  oval(c, 0, 0, 37, 37, '#f4dba4');
  oval(c, -11, -8, 13, 5, '#e5c78e70');
  oval(c, 18, 12, 11, 6, '#e5c78e80');
  c.restore();
  for (let i = 0; i < 35; i++) {
    const x = (i * 163 + 89) % 1000;
    const y = 22 + (i * 73) % 151;
    if (Math.hypot(x - 790, y - 104) > 42) oval(c, x, y, i % 6 === 0 ? 2 : 1, 1.2, '#e7dfbd88');
  }
  shape(c, '#4a6468', [[0,262],[73,230],[143,243],[255,182],[282,197],[350,227],[430,270],[530,221],[592,188],[629,211],[704,238],[790,223],[885,176],[925,195],[1000,238],[1000,380],[0,380]]);
  shape(c, '#324f54', [[0,270],[113,208],[142,218],[199,247],[286,274],[348,243],[390,253],[466,287],[571,255],[638,222],[696,244],[794,295],[889,259],[1000,214],[1000,390],[0,390]]);
  shape(c, '#294044', [[0,287],[133,280],[263,312],[395,300],[510,322],[677,284],[793,296],[898,278],[1000,287],[1000,430],[0,430]]);
  const floor = c.createLinearGradient(0, 343, 0, 430);
  floor.addColorStop(0, '#35433e');
  floor.addColorStop(1, '#222d2b');
  shape(c, floor, [[0,366],[139,348],[389,341],[623,344],[840,337],[1000,349],[1000,430],[0,430]]);
  for (let i = 0; i < 48; i++) {
    const x = (i * 233 + 15) % 1000;
    const y = 354 + (i * 31) % 70;
    c.fillStyle = i % 2 ? '#b7aa7c30' : '#15272466';
    c.fillRect(x, y, 4 + i % 9, 1);
  }
  c.restore();
}

function jar(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  oval(c, 0, 57, 39, 8, '#131d20ad');
  const glaze = c.createLinearGradient(-36, 0, 34, 0);
  glaze.addColorStop(0, '#653a31');
  glaze.addColorStop(.36, '#bf8053');
  glaze.addColorStop(.56, '#a86648');
  glaze.addColorStop(1, '#623730');
  c.fillStyle = glaze;
  c.beginPath();
  c.moveTo(-28, 1);
  c.bezierCurveTo(-17, 14, -43, 33, -24, 54);
  c.quadraticCurveTo(0, 62, 24, 54);
  c.bezierCurveTo(43, 33, 17, 14, 28, 1);
  c.closePath();
  c.fill();
  for (const stripe of [15, 42, 47]) {
    c.beginPath();
    c.ellipse(0, stripe, stripe === 15 ? 26 : 29, 4.5, 0, 0, Math.PI);
    c.strokeStyle = '#f2bd7a8e';
    c.lineWidth = 1.7;
    c.stroke();
  }
  for (const offset of [-17, 0, 17]) {
    shape(c, '#f4c684c4', [[offset,22],[offset+5,29],[offset,36],[offset-5,29]]);
  }
  oval(c, 0, 0, 31, 8, '#deb078');
  oval(c, 0, 0, 26, 5.3, '#282321');
  c.restore();
}

function arrow(c, x, y, rotation, size = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  c.scale(size, size);
  shape(c, '#c98168', [[-45,-7],[-30,-2],[-27,0],[-30,2],[-45,7],[-40,0]]);
  c.fillStyle = '#eed7a4';
  c.fillRect(-45, -1.3, 41, 2.6);
  shape(c, '#fff1ce', [[0,0],[-10,-4],[-8,0],[-10,4]]);
  c.restore();
}

function draw(now) {
  const height = narrow.matches ? 650 : 430;
  if (scenery.height !== height) {
    field.height = scenery.height = height;
    landscape(scenery.getContext('2d'), field.width, height);
  }
  const floor = height * .87;
  const unit = narrow.matches ? 82 : 69;
  const x0 = narrow.matches ? 78 : 125;
  const sx = (x) => x0 + x * unit;
  const sy = (y) => floor - y * unit;
  ctx.drawImage(scenery, 0, 0);
  const potX = sx(distance);
  const potY = sy(rimY);
  const jarScale = unit * rimY / 57;
  yardFlag(ctx, 910, floor, wind);
  oval(ctx, x0, floor + 2, 32, 6, '#152220');
  shape(ctx, '#776350', [[x0-25,floor],[x0-16,floor-15],[x0+14,floor-16],[x0+24,floor],[x0+17,floor+4],[x0-20,floor+4]]);
  jar(ctx, potX, potY, jarScale);
  if (stage === 'flight') {
    const t = Math.min((now - phaseStart) / 850, flight.end);
    const tip = point(flight.path, t);
    if (!reduced.matches && (!trails.length || t - trails.at(-1).t > .05)) {
      trails.push({ t, x: tip.x, y: tip.y });
      if (trails.length > 28) trails.shift();
    }
    trails.forEach(({x, y}, i) => oval(ctx, sx(x), sy(y), 1.5 + i / 18, 1.5 + i / 18, '#f9db9f80'));
    const rotation = Math.atan2(gravity * t - flight.path.vy, flight.path.vx + wind * t);
    arrow(ctx, sx(tip.x), sy(tip.y), rotation, 1.12);
    if (t >= flight.end) settle();
  } else if (outcome) {
    const elapsed = now - phaseStart;
    const x = sx(outcome.point.x);
    if (outcome.hit) {
      arrow(ctx, x, potY + 2, 1.15);
      if (!reduced.matches && stage === 'landed') {
        for (let i = 0; i < 11; i++) {
          const radius = 8 + elapsed * .09;
          const r = i * Math.PI * 2 / 11;
          ctx.globalAlpha = Math.max(0, 1 - elapsed / 660);
          oval(ctx, x + Math.cos(r) * radius, potY + Math.sin(r) * radius, 3, 3, '#f8de95');
        }
        ctx.globalAlpha = 1;
      }
    } else {
      arrow(ctx, Math.min(x, 1000), floor - 3, .16);
    }
    if (stage === 'landed' && elapsed > 1130) {
      if (shot === arrowCount) endRound();
      else nextShot();
    }
  } else {
    const a = -angle * Math.PI / 180;
    for (let i = 1; i <= 6; i++) {
      oval(ctx, x0 + 13 * i * Math.cos(a), sy(launchY) + 13 * i * Math.sin(a) + .17 * i * i, 2, 2, '#ffdd9a78');
    }
    arrow(ctx, x0, sy(launchY), a, 1.18);
  }
}

function yardFlag(c, x, y, breeze) {
  c.fillStyle = '#be9d73';
  c.fillRect(x, y - 103, 3, 108);
  oval(c, x + 1.5, y - 105, 4, 4, '#e0b979');
  const d = Math.sign(breeze);
  const tip = d ? d * (31 + Math.abs(breeze) * 17) : 10;
  shape(c, '#cb8b71', [[x+2,y-99],[x+tip,y-105],[x+tip*.8,y-89],[x+2,y-78]]);
}

function animate(now) {
  updateGauges(now);
  draw(now);
  frameId = requestAnimationFrame(animate);
}

function certificate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext('2d');
  landscape(c, 1080, 1350);
  c.fillStyle = '#182b30c9';
  c.fillRect(57, 57, 966, 1236);
  c.strokeStyle = '#dfb679';
  c.lineWidth = 3;
  c.strokeRect(57, 57, 966, 1236);
  c.lineWidth = 1;
  c.strokeRect(72, 72, 936, 1206);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const serif = '"Noto Serif CJK KR", "AppleMyungjo", "Malgun Gothic", serif';
  const sans = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const label = (text, y, font, color) => {
    c.font = font;
    c.fillStyle = color;
    c.fillText(text, 540, y, 870);
  };
  label('달빛 투호장', 167, '700 35px ' + sans, '#edc484');
  label('투호 명궁 상장', 280, '800 94px ' + serif, '#fff0d4');
  c.fillStyle = '#dfb679';
  c.fillRect(238, 361, 604, 2);
  oval(c, 540, 561, 163, 163, '#243b40');
  oval(c, 595, 487, 45, 45, '#f4dba4');
  jar(c, 540, 535, 2.38);
  arrow(c, 518, 541, 1.1, 2.1);
  arrow(c, 555, 543, 1.6, 1.95);
  label(rank(), 786, '800 68px ' + serif, '#fff0d4');
  label(score + '점', 903, '800 94px ' + sans, '#edc484');
  label(`${hits}/5 골인     ·     최장 ${longest}연속`, 1017, '600 39px ' + sans, '#fff0d4');
  label('투호 화살 항아리 골인 챌린지', 1191, '650 29px ' + sans, '#dec4a0');
  return canvas;
}

byId('save').addEventListener('click', async () => {
  if (stage !== 'result') return;
  const button = byId('save');
  const status = byId('save-status');
  button.disabled = true;
  status.hidden = false;
  status.textContent = '상장을 그리는 중…';
  try {
    const card = certificate();
    const blob = await new Promise((resolve) => card.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG encoding failed');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '달빛-투호-명궁-상장.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    if (stage === 'result') status.textContent = '상장 PNG 다운로드를 요청했어요.';
  } catch {
    if (stage === 'result') status.textContent = 'PNG를 만들 수 없어요. 다시 눌러 보세요.';
  } finally {
    button.disabled = false;
  }
});

byId('mute').addEventListener('click', () => {
  muted = !muted;
  write(mutedKey, muted);
  syncMute();
  if (!muted) tone('lock');
});
shoot.addEventListener('click', launch);
byId('again').addEventListener('click', () => {
  reset();
  shoot.focus();
});
document.addEventListener('keydown', (event) => {
  if (event.code !== 'Space' || event.target.closest('button')) return;
  if (stage !== 'angle' && stage !== 'power') return;
  event.preventDefault();
  if (!event.repeat) launch();
});
window.addEventListener('pagehide', () => cancelAnimationFrame(frameId));
window.addEventListener('pageshow', (event) => {
  if (event.persisted) frameId = requestAnimationFrame(animate);
});

zone('angle', (angleGoal - minAngle) / (maxAngle - minAngle) * 100, 7);
syncMute();
reset();
frameId = requestAnimationFrame(animate);
