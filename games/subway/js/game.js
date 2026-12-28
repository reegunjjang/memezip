import { LEVELS, REALS, FAKES, OTHER_FAILS, STAY_LINES, RIVAL_LINES, WIN_LINES, STAND_AGAIN, STILL_STAND, gradeOf } from './data.js?v=7f0674f4';
import { CAST, PASSENGERS, Rig, backView } from './rig.js?v=7f0674f4';
import { writeScript, planRivals, rnd, pick, shuffle } from './plan.js?v=7f0674f4';
import { Scene } from './scene.js?v=7f0674f4';
import { sfx, unlock, setMuted, isMuted, setSpeed, suspend, resume } from './audio.js?v=7f0674f4';
import { makeCard } from './card.js?v=7f0674f4';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

const ui = Object.fromEntries(['stage', 'car', 'seats', 'me', 'straps', 'ledName', 'ledMsg', 'route', 'score', 'goal', 'combo', 'coach', 'bubbles', 'sheet', 'shTitle', 'shWhy', 'shFake', 'nextBtn', 'doors', 'title', 'levels', 'startBtn', 'nextPlate', 'result', 'goBtn', 'toast', 'ccBtn', 'muteBtn'].map((i) => [i, $(i)]));
const scene = new Scene($('view'));
const rivalEls = [$('rival'), $('rival2')];

export const G = { phase: 'title', level: 0, round: 0, t: 0, seats: [], target: -1, me: null, since: 0, rivals: [], score: 0, combo: 0, maxCombo: 0, results: [], fooled: {}, cc: store.get('seat.cc') === '1' };
/* ---------- 레벨과 저장 ---------- */
// best[i]: 레벨 i의 최고 착석 수 (도전 전이면 null)
const saved = (() => { try { const p = JSON.parse(store.get('seat.progress')); if (Array.isArray(p.best)) return p.best; } catch {} return []; })();
const best = LEVELS.map((l, i) => (Number.isInteger(saved[i]) && saved[i] >= 0 ? Math.min(saved[i], l.stations.length) : null));
const cleared = (i) => best[i] !== null && best[i] >= LEVELS[i].goal;
export const reached = () => { let i = 0; while (i < LEVELS.length - 1 && cleared(i)) i++; return i; };
const LV = () => LEVELS[G.level];
const ST = () => LV().stations[G.round];
const STOPS = () => LV().stations.length;
function roundRules() {
  const l = LV(), q = STOPS() > 1 ? G.round / (STOPS() - 1) : 0;
  return { dur: l.dur[0] + (l.dur[1] - l.dur[0]) * q, reals: l.reals, fakes: l.fakes, bluff: l.bluff && G.round > 0 };
}
let clock = 0, last = 0, speed = 0, sway = 0, swayV = 0, clackAt = 0, dim = { u: 76, w: 390, h: 700, aw: 100, ah: 218 };

/* ---------- 화면 배치 ---------- */
function layout() {
  const w = ui.stage.clientWidth, h = ui.stage.clientHeight;
  const u = Math.max(44, Math.min((w - 14) / 5, h / 4.9, 156));
  const wide = w > u * 8.2, adh = wide ? Math.max(66, Math.min(92, h * 0.14)) : h - u * 4.45 > 230 ? 128 : 66;
  const spare = Math.max(0, h - adh - u * 4.45);
  const feet = u * 1.42 + spare * 0.36;
  const aw = Math.min(u * 1.5, ((feet + u) / 262) * 120), ah = (aw * 262) / 120;
  const seatTop = feet + u * 1.45, winh = Math.max(40, h + 16 - adh - seatTop);
  dim = { u, w, h, aw, ah, feet };
  const st = ui.stage.style;
  for (const [k, v] of Object.entries({ '--u': u, '--feet': feet, '--adh': adh, '--winh': winh, '--aw': aw, '--ab': feet + u * 0.62 - ah, '--sl': Math.min(70, winh * 0.24) })) st.setProperty(k, v.toFixed(1) + 'px');
  ui.stage.classList.toggle('wide', wide);
  ui.stage.classList.toggle('roomy', w / 2 - u * 4.05 > 200);
  ui.stage.classList.toggle('short', !wide && adh < 100);
  scene.signY = Math.min(70, winh * 0.24) + 48;
  scene.resize();
  placeActors();
}
const colX = (c) => dim.w / 2 + 8 + (c - 2) * dim.u;
function put(el, col, home) {
  const back = col === null, x = colX(back ? home : col) - dim.aw / 2;
  el.style.transform = `translate(${x.toFixed(1)}px,${back ? (dim.ah * 0.36).toFixed(1) : 0}px) scale(${back ? 1.08 : 1})`;
}
const homes = () => (LV().rivals === 2 ? [0.6, 2.5, 4.1] : [1, 3.2, 4]);
function placeActors() { const h = homes(); put(ui.me, G.me, h[0]); G.rivals.forEach((r, i) => put(r.el, r.col, h[i + 1])); }

/* ---------- 역 하나 준비 ---------- */
function setupRound() {
  const l = LV(), rules = roundRules(), st = ST();
  const cast = G.level === 0 && G.round === 0 ? shuffle(['office', 'student', 'granny', 'mz', 'sleepy']) : shuffle(PASSENGERS).slice(0, 5);
  const asleep = cast.map(() => !!l.asleep && Math.random() < l.asleep);
  const target = Math.floor(Math.random() * 5);
  Object.assign(G, { t: 0, target, me: null, since: 0, late: false, hooked: null, said: 0, dur: rules.dur, script: writeScript(rules, cast, target, !!st.transfer, asleep), dark: l.blackout ? [rnd(0.26, 0.34), rnd(0.58, 0.66)].map((q) => q * rules.dur) : [], darkOff: 0 });
  const plans = planRivals(l.rivals, G.dur, G.script, target, G.level / (LEVELS.length - 1));
  G.rivals = plans.map((moves, i) => ({ el: rivalEls[i], id: i ? 'rival2' : 'rival', col: null, moves, warned: false }));
  ui.seats.replaceChildren();
  G.seats = cast.map((id, i) => {
    const dir = i < 2 ? -1 : i > 2 ? 1 : pick([-1, 1]), rig = new Rig(id, dir);
    if (asleep[i] && rig.base !== 'doze') { rig.f.phone = 0; rig.toBase('sleep'); rig.sync(); rig.update(3, clock); }
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'seat';
    b.setAttribute('aria-label', `${i + 1}번 자리, ${CAST[id].name} 앞에 서기`);
    const cap = document.createElement('span'); cap.className = 'cap';
    const spot = document.createElement('span'); spot.className = 'spot'; spot.textContent = i + 1;
    b.append(spot, rig.el, cap);
    b.addEventListener('click', () => choose(i));
    ui.seats.append(b);
    return { id, rig, dir, el: b, cap, spot, lastFake: null, lastFakeAt: -9 };
  });
  ui.stage.classList.remove('opened', 'dark');
  ui.sheet.hidden = true; ui.bubbles.replaceChildren();
  for (const a of [ui.me, ...rivalEls]) { a.style.opacity = 1; a.classList.remove('alert', 'no', 'hop'); }
  rivalEls.forEach((e, i) => { e.hidden = i >= l.rivals; });
  ui.ledName.textContent = st.name;
  led(`${st.name} 방면으로 출발합니다. 손잡이를 꼭 잡아 주세요.`);
  placeActors(); drawRoute(); hudScore();
}

/* ---------- HUD ---------- */
function led(text) { ui.ledMsg.textContent = text; ui.ledMsg.style.animation = 'none'; void ui.ledMsg.offsetWidth; ui.ledMsg.style.animation = ''; }
function drawRoute() {
  ui.route.style.gridTemplateColumns = `repeat(${STOPS()},1fr)`;
  ui.route.innerHTML = LV().stations.map((s, i) => `<li class="${G.results[i] ? (G.results[i].win ? 'win' : 'lose') : i === G.round ? 'now' : ''}"><i></i>${s.name}</li>`).join('') + '<div id="train" aria-hidden="true"></div>';
  moveTrain(0);
}
function moveTrain(q) {
  const el = $('train'); if (!el) return;
  const w = ui.route.clientWidth - 8, x = 4 + (w / STOPS()) * (G.round - 0.5 + q);
  el.style.transform = `translateX(${Math.max(20, x).toFixed(1)}px)`;
}
function hudScore() { const w = G.results.filter((r) => r.win).length; ui.goal.textContent = w >= LV().goal ? `목표 달성 ${w}번` : `착석 ${w}/${LV().goal}`; $('ledLv').textContent = `LV.${G.level + 1}`; ui.score.textContent = G.score.toLocaleString('ko-KR') + '점'; ui.combo.hidden = G.combo < 2; ui.combo.textContent = G.combo + '연속'; }
let coachT;
function coach(text, ms = 2600) { ui.coach.textContent = text; ui.coach.classList.add('show'); clearTimeout(coachT); coachT = setTimeout(() => ui.coach.classList.remove('show'), ms); }
function caption(seat, text) {
  if (!G.cc && !LV().captions) return;
  seat.cap.textContent = text; seat.cap.classList.add('show'); clearTimeout(seat.capT); seat.capT = setTimeout(() => seat.cap.classList.remove('show'), 2100);
}
function bubble(col, text, high = 0) {
  const b = document.createElement('div'); b.className = 'bubble'; b.textContent = text; ui.bubbles.append(b);
  const x = colX(col) - 8, w = b.offsetWidth, left = Math.max(8, Math.min(dim.w - w - 8, x - w / 2));
  b.style.left = left + 'px'; b.style.setProperty('--tail', Math.max(18, Math.min(w - 18, x - left)) + 'px');
  b.style.bottom = dim.feet + dim.u * 2.45 + high + 'px';
  return b;
}

/* ---------- 플레이 ---------- */
// 자막은 신호와 페이크의 앞부분이 똑같아서 정답을 알려 주지 않습니다
const CAPS = { pocket: '폰을 넣는다', sleep: '폰을 넣는다', unplug: '이어폰을 뺀다', replug: '이어폰을 뺀다', strap: '가방을 만진다', tumbler: '가방을 만진다', map: '노선도를 본다', nod: '노선도를 본다', door: '문 쪽을 본다', bangs: '문 쪽을 본다', knee: '몸을 일으킨다', pants: '몸을 일으킨다', roller: '헤어롤을 뺀다', reroll: '헤어롤을 뺀다' };
const capFor = (s, id) => (CAST[s.id].prop === 'book' ? CAPS[id].replace('폰을', '단어장을').replace('이어단어장을', '이어폰을') : CAPS[id]);

function choose(i) {
  if (G.phase !== 'play' || i === G.me || i < 0 || i > 4) return;
  if (G.rivals.some((r) => r.col === i)) {
    if (i === G.target) G.late = true;
    sfx.blocked(); react(ui.me, 'no'); coach('옆사람이 이미 서 있어요. 한 발 늦었습니다.', 1500); return;
  }
  G.me = i; G.since = G.t; sfx.step();
  G.seats.forEach((s, k) => { s.el.classList.toggle('on', k === i); });
  react(ui.me, 'hop'); placeActors();
  const s = G.seats[i];
  if (i !== G.target && s.lastFake && G.t - s.lastFakeAt < 4 && G.hooked !== s.lastFake) { G.hooked = s.lastFake; G.fooled[s.lastFake] = (G.fooled[s.lastFake] || 0) + 1; }
}
function react(el, cls) { el.classList.remove('hop', 'no'); void el.offsetWidth; el.classList.add(cls); }

function playTick(dt) {
  const st = ST(), dur = G.dur;
  const before = G.t; G.t += dt;
  const q = Math.min(1, G.t / dur);
  while (G.script[0] && G.script[0].t <= G.t) {
    const a = G.script.shift(), s = G.seats[a.seat];
    s.rig.play(a.id, (n) => sfx[n] && sfx[n]());
    caption(s, capFor(s, a.id));
    if (a.real) (s.reals ||= []).push(a.id); else { s.lastFake = a.id; s.lastFakeAt = G.t; }
  }
  if (G.said < 1 && q > 0.42) {
    G.said = 1; sfx.notice();
    led(`이번 역은 ${st.name}, ${st.name}역입니다. ` + (st.transfer ? `${st.transfer}으로 갈아타실 분은 눈치껏 내리시기 바랍니다.` : '갈아탈 노선은 없습니다. 자리도 없습니다.'));
  }
  if (G.said < 2 && q > 0.8) { G.said = 2; sfx.arrive(); led('잠시 후 정차합니다. 자리 선점 마감 임박.'); if (G.me === null) coach('문 열리기 전에 한 명 앞에 서야 해요!', 2200); }
  const left = dur - G.t;
  if (left < 3 && Math.ceil(left) !== Math.ceil(dur - before) && left > 0) sfx.tick();
  // 옆사람
  for (const r of G.rivals) {
    const m = r.moves[0];
    if (!m) continue;
    if (!r.warned && G.t > m.t - 1.15) { r.warned = true; r.el.classList.add('alert'); sfx.alert(); }
    if (G.t > m.t) {
      r.moves.shift(); r.warned = false; r.el.classList.remove('alert');
      if (G.me === m.col) { r.col = null; react(r.el, 'no'); coach('어깨로 막아냈다! 옆사람 퇴각.', 1500); }
      else if (!G.rivals.some((o) => o !== r && o.col === m.col)) { r.col = m.col; react(r.el, 'hop'); sfx.step(); }
      placeActors();
    }
  }
  if (G.dark.length && G.t > G.dark[0]) { G.dark.shift(); G.darkOff = G.t + 1.2; ui.stage.classList.add('dark'); sfx.power(); led('절전 운행 구간입니다. 객실 조명이 잠시 꺼집니다.'); }
  if (G.darkOff && G.t > G.darkOff) { G.darkOff = 0; ui.stage.classList.remove('dark'); }
  // 86% 지점부터 감속, 승강장이 미끄러져 들어옵니다
  const b = q < 0.86 ? 0 : (q - 0.86) / 0.14;
  speed = Math.min(1, G.t / 1.1) * (1 - b);
  moveTrain(q);
  if (q >= 1) { G.phase = 'reveal'; speed = 0; reveal(); }
  return q < 0.86 ? Infinity : ((0.14 * dur) / 2) * 900 * (1 - b) * (1 - b) * (LV().speed || 1);
}

async function reveal() {
  const st = ST(), T = G.target, s = G.seats[T], win = G.me === T, my = G.me === null ? null : G.seats[G.me];
  swayV += 26;
  G.seats.forEach((x) => { x.cap.classList.remove('show'); x.el.tabIndex = -1; });
  rivalEls.forEach((e) => e.classList.remove('alert')); ui.stage.classList.remove('dark'); ui.coach.classList.remove('show');
  sfx.door(); ui.stage.classList.add('opened'); led(`${st.name}역입니다. 출입문 열립니다. 발 빠짐과 눈치에 주의하세요.`);
  await wait(420);
  s.rig.act = null; s.rig.toBase('exit'); Object.assign(s.rig.f, { phone: 0, tumbler: 0, coil: 0, rollerHand: 0, zzz: 0 }); s.rig.sync();
  s.rig.el.style.setProperty('--dx', s.dir * (dim.w * 0.62 + dim.u) + 'px'); s.rig.el.classList.add('leave'); s.el.style.zIndex = 4;
  await wait(1150);
  s.el.style.zIndex = '';
  // 자리를 가져가는 사람: 이미 그 앞에 섰던 옆사람, 없으면 아무나 (LV.1은 어디선가 나타난 사람)
  const thief = G.rivals.find((r) => r.col === T) || (G.rivals.length ? pick(G.rivals) : null);
  const sit = new Rig(win ? 'me' : thief ? thief.id : 'rival'); sit.f.mouth = win ? 'happy' : 'smug';
  sit.toBase(win ? 'joy' : 'smug'); sit.f.mouth = win ? 'happy' : 'smug'; sit.sync(); sit.update(3, clock);
  sit.el.classList.add('popin');
  if (win) { ui.me.style.opacity = 0; } else if (thief) { put(thief.el, T); await wait(190); thief.el.style.opacity = 0; }
  s.el.append(sit.el); s.newRig = sit;
  let reasonHit = null, gain = 0;
  if (win) {
    G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
    gain = Math.round(((1000 + 500 * (1 - G.since / G.dur)) * (1 + 0.2 * (G.combo - 1))) / 10) * 10;
    G.score += gain; sfx.sit(G.combo); bubble(T, pick(WIN_LINES));
  } else {
    G.combo = 0; sfx.steal(); bubble(T, pick(RIVAL_LINES)); react(ui.me, 'no');
    if (G.late) reasonHit = 'late'; else if (my) reasonHit = my.lastFake || 'hunch';
    if (reasonHit && G.hooked !== reasonHit) G.fooled[reasonHit] = (G.fooled[reasonHit] || 0) + 1;
  }
  G.results.push({ win }); drawRoute(); moveTrain(1); hudScore();
  await wait(800);
  if (!win && my) { const over = Math.abs(G.me - T) < 3 ? 74 : 0; bubble(G.me, my.lastFake ? FAKES[my.lastFake].line : pick(STAY_LINES), over); await wait(500); }
  ui.sheet.classList.toggle('win', win);
  ui.shTitle.textContent = win ? `착석 성공! +${gain.toLocaleString('ko-KR')}점` : G.me === null ? '멍때리다 놓쳤습니다' : G.late ? '한 발 늦었습니다' : '속았습니다';
  ui.shWhy.textContent = `내린 사람은 ${CAST[s.id].name}. 단서: ${(s.reals || []).map((r) => (CAST[s.id].prop === 'book' && r === 'pocket' ? '단어장을 가방에 넣음' : REALS[r])).join(', ')}`;
  const f = reasonHit && FAKES[reasonHit];
  ui.shFake.hidden = win || G.me === null;
  ui.shFake.textContent = f ? `당한 페이크: ${f.name}` : reasonHit === 'late' ? '알아챈 건 맞았는데 옆사람 발이 더 빨랐어요.' : `${my ? CAST[my.id].name : ''}, 아무 신호도 안 보냈어요.`;
  ui.nextBtn.textContent = G.round < STOPS() - 1 ? '다음 역으로' : '성적표 받기';
  ui.sheet.hidden = false; G.phase = 'sheet'; ui.nextBtn.focus({ preventScroll: true });
}

async function next() {
  if (G.phase !== 'sheet') return;
  G.phase = 'shift'; sfx.close();
  const won = G.results[G.round].win;
  if (G.round === STOPS() - 1) { showPlate('nextPlate'); $('npStep').textContent = LV().name; $('npName').textContent = '성적표'; $('npWhy').textContent = '눈치를 채점하고 있습니다.'; ui.doors.classList.remove('open'); await finish(); return; }
  G.round++;
  plate(won ? pick(STAND_AGAIN) : pick(STILL_STAND));
  ui.doors.classList.remove('open');
  await wait(780); setupRound(); await wait(1450); openDoors();
}
function showPlate(name) { for (const k of ['title', 'nextPlate', 'result']) ui[k].hidden = k !== name; }
function plate(why) {
  const st = ST();
  $('npNo').textContent = st.no; $('npStep').textContent = `LV.${G.level + 1} ${LV().name} · ${G.round + 1}/${STOPS()}`; $('npName').textContent = st.name; $('npWhy').textContent = why;
  showPlate('nextPlate');
}
async function openDoors() {
  sfx.door(); ui.doors.classList.add('open');
  await wait(620); G.phase = 'play';
  if (G.round > 0) return;
  if (G.level === 0) coach('다섯 명을 지켜보다가, 내릴 것 같은 사람을 누르세요', 3600);
  else if (G.level === 1) coach('자막 없이 갑니다. 어려우면 오른쪽 위 자막을 켜세요', 3000);
}
async function start(level) {
  if (G.phase !== 'title' && G.phase !== 'result') return;
  if (level > reached()) return;
  G.phase = 'shift'; unlock();
  Object.assign(G, { level, round: 0, score: 0, combo: 0, maxCombo: 0, results: [], fooled: {} });
  paintLine(); plate(LV().tip); setupRound();
  await wait(1900); openDoors();
}

/* ---------- 레벨 고르기 ---------- */
const LOCK = '<svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><path d="M6 9V6.5a4 4 0 0 1 8 0V9" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="4" y="9" width="12" height="8" rx="2" fill="currentColor"/></svg>';
let chosen = 0;
function paintLine(i = G.level) { const c = LEVELS[i].line, s = $('app').style; s.setProperty('--line', c.color); s.setProperty('--line-d', c.dark); $('lineNo').textContent = c.no; }
function drawLevels() {
  paintLine(chosen);
  const top = reached();
  ui.levels.innerHTML = LEVELS.map((l, i) => {
    const state = i > top ? 'locked' : cleared(i) ? 'done' : 'open';
    const say = state === 'locked' ? '잠김' : state === 'done' ? `클리어, 최고 ${gradeOf(best[i], l.stations.length).g}급` : '도전 가능';
    return `<li class="${state}"><button type="button" data-lv="${i}" aria-pressed="${i === chosen}" aria-label="레벨 ${i + 1} ${l.name}, ${say}">${state === 'locked' ? LOCK : i + 1}</button><span aria-hidden="true">${state === 'done' ? gradeOf(best[i], l.stations.length).g + '급' : ''}</span></li>`;
  }).join('');
  const l = LEVELS[chosen], locked = chosen > top;
  $('lvName').textContent = `LV.${chosen + 1} ${l.name}`;
  $('lvInfo').textContent = locked ? `LV.${chosen}${[1, 3, 6].includes(chosen) ? '을' : '를'} 클리어하면 열립니다.` : `${l.stations.length}정거장 중 ${l.goal}번 앉으면 클리어 · ${l.rule}`;
  $('lvBest').textContent = `도달 레벨 LV.${top + 1}` + (best[chosen] !== null ? ` · 이 레벨 최고 ${best[chosen]}/${l.stations.length}` : '');
  ui.startBtn.textContent = locked ? '아직 잠겨 있어요' : `LV.${chosen + 1} 탑승하기`; ui.startBtn.disabled = locked;
  $('how').hidden = best.some((b) => b !== null);
}
function toTitle(level) {
  G.phase = 'title'; chosen = Math.min(level, LEVELS.length - 1); drawLevels(); showPlate('title'); ui.doors.classList.remove('open');
  ui.stage.classList.remove('dark'); ui.startBtn.focus({ preventScroll: true });
}

/* ---------- 결과 ---------- */
let cardBlob = null, cardUrl = null, shareText = '';
async function finish() {
  const lv = LV(), total = STOPS(), wins = G.results.filter((r) => r.win).length, grade = gradeOf(wins, total);
  const before = reached(), clear = wins >= lv.goal, wasClear = cleared(G.level);
  if (best[G.level] === null || wins > best[G.level]) best[G.level] = wins;
  store.set('seat.progress', JSON.stringify({ best }));
  const now = reached(), all = LEVELS.every((_, i) => cleared(i));
  const top = Object.entries(G.fooled).sort((a, b) => b[1] - a[1])[0];
  const fooled = top ? { ...(FAKES[top[0]] || OTHER_FAILS[top[0]]), count: top[1] } : wins === total ? { ...OTHER_FAILS.none, count: 0 } : { name: '속기도 전에 멍때림', card: '속은 게 아닙니다. 그냥 가만히 서 계셨습니다.', count: 0 };
  const [cv] = await Promise.all([makeCard({ level: G.level, lv, clear, reached: now, grade, wins, results: G.results, score: G.score, maxCombo: G.maxCombo, fooled }), wait(850)]);
  cardBlob = await new Promise((r) => cv.toBlob(r, 'image/png'));
  if (cardUrl) URL.revokeObjectURL(cardUrl);
  cardUrl = URL.createObjectURL(cardBlob);
  const img = $('cardImg'); img.src = cardUrl;
  img.alt = `출근길 눈치 성적표. ${grade.g}급 ${grade.title}. 착석 ${wins}/${total}, 도달 레벨 ${now + 1}, ${G.score}점, 가장 많이 속은 페이크는 ${fooled.name}.`;
  $('saveBtn').href = cardUrl;
  const page = location.protocol === 'https:' ? '\n' + location.origin + location.pathname : '';
  shareText = `지하철 빈자리 눈치싸움 LV.${G.level + 1} ${lv.name} ${clear ? '클리어' : '도전'}\n${G.results.map((r) => (r.win ? '🟢' : '❌')).join('')} ${wins}/${total}\n${grade.g}급 ${grade.title}\n가장 많이 속은 페이크: ${fooled.name}${page}`;
  $('resTitle').textContent = clear ? `LV.${G.level + 1} 클리어!` : `LV.${G.level + 1} 실패`;
  $('resSub').textContent = !clear ? `${lv.goal}번 앉아야 하는데 ${wins}번 앉았어요.` : now > before ? `LV.${now + 1} ${LEVELS[now].name} 해금!` : all && !wasClear ? '모든 레벨 정복! 이제 그 자리는 당신 겁니다.' : `${total}번 중 ${wins}번 앉았어요.`;
  const nextLv = clear && G.level < LEVELS.length - 1 ? G.level + 1 : clear ? null : G.level;
  ui.goBtn.textContent = nextLv === null ? '레벨 고르기' : clear ? `LV.${nextLv + 1} 도전` : '다시 도전';
  ui.goBtn.onclick = () => (nextLv === null ? toTitle(G.level) : start(nextLv));
  $('listBtn').hidden = nextLv === null; $('shareBtn').classList.toggle('wide-btn', nextLv === null);
  try { await img.decode(); } catch {}
  showPlate('result'); sfx.stamp(); G.phase = 'result'; $('resTitle').focus({ preventScroll: true });
}
let toastT;
function toast(m) { ui.toast.textContent = m; ui.toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => ui.toast.classList.remove('show'), 2400); }
async function share() {
  const file = new File([cardBlob], 'nunchi-report.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: shareText }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(shareText); toast('결과를 복사했어요. 단톡방에 붙여넣으세요.'); } catch {
    const ta = document.createElement('textarea'); ta.value = shareText; ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); toast(ok ? '결과를 복사했어요. 단톡방에 붙여넣으세요.' : '복사가 막혀 있어요. PNG로 저장해 주세요.');
  }
}

/* ---------- 매 프레임 ---------- */
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.2, (now - last) / 1000 || 0); last = now; clock += dt;
  if (G.phase === 'title' || G.phase === 'result') { peek.forEach((r) => r.update(dt, clock)); setSpeed(0); return; }
  let remain = G.phase === 'sheet' || G.phase === 'reveal' ? 0 : Infinity;
  if (G.phase === 'play') remain = playTick(dt); else speed = 0;
  setSpeed(speed);
  scene.draw(dt, speed * (LV().speed || 1), ST(), LV(), remain);
  for (const s of G.seats) { s.rig.update(dt, clock); if (s.newRig) s.newRig.update(dt, clock); }
  if (speed > 0.2 && clock > clackAt) { clackAt = clock + 1.25 / Math.max(0.5, speed); sfx.clack(speed); swayV += rnd(-9, 9); G.jolt = 1; }
  G.jolt = (G.jolt || 0) * Math.exp(-dt * 7);
  swayV += (-sway * 34 - swayV * 1.7) * dt + Math.sin(clock * 1.7) * speed * 14 * dt; sway += swayV * dt;
  if (!calm.matches) {
    ui.car.style.transform = `translate(${(Math.sin(clock * 2.3) * 1.6 * speed).toFixed(2)}px,${(Math.sin(clock * 13) * 0.6 * speed - G.jolt * 4).toFixed(2)}px)`;
    ui.straps.style.setProperty('--sway', Math.max(-24, Math.min(24, sway)).toFixed(2));
  }
}

/* ---------- 준비 ---------- */
ui.me.innerHTML = backView('me');
rivalEls.forEach((e, i) => { e.innerHTML = '<span class="bang">!</span>' + backView(i ? 'rival2' : 'rival'); });
$('crowdL').innerHTML = backView(['#9aa59f', '#5c6965']) + backView(['#84908b', '#4b5753']);
$('crowdR').innerHTML = backView(['#8c9893', '#4b5753']) + backView(['#a3ada7', '#5c6965']);
ui.straps.innerHTML = [6, 23, 40, 60, 77, 94].map((x) => `<div class="strap" style="left:${x}%"></div>`).join('');
const peek = [];
for (const [host, list] of [['glassL', [['office', '24%'], ['mz', '78%']]], ['glassR', [['granny', '22%'], ['sleepy', '77%']]]]) for (const [id, left] of list) { const r = new Rig(id); r.el.style.left = left; $(host).append(r.el); peek.push(r); }
function syncToggles() {
  ui.ccBtn.setAttribute('aria-pressed', G.cc); ui.muteBtn.setAttribute('aria-pressed', isMuted()); ui.muteBtn.setAttribute('aria-label', '소리 끄기');
}
ui.ccBtn.addEventListener('click', () => { G.cc = !G.cc; store.set('seat.cc', G.cc ? '1' : '0'); syncToggles(); coach(G.cc ? '행동 자막을 켰어요' : '행동 자막을 껐어요 (LV.1에서는 항상 나와요)', 1600); });
ui.muteBtn.addEventListener('click', () => { setMuted(!isMuted()); syncToggles(); });
ui.startBtn.addEventListener('click', () => start(chosen));
ui.levels.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; chosen = +b.dataset.lv; drawLevels(); ui.levels.querySelector(`[data-lv="${chosen}"]`).focus(); });
$('listBtn').addEventListener('click', () => toTitle(reached()));
$('quitBtn').addEventListener('click', () => { if (G.phase === 'sheet') { sfx.close(); toTitle(G.level); } });
$('shareBtn').addEventListener('click', share);
$('saveBtn').addEventListener('click', () => toast('성적표를 저장했어요.'));
ui.nextBtn.addEventListener('click', next);
addEventListener('keydown', (e) => {
  if (G.phase !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key >= '1' && e.key <= '5') choose(+e.key - 1);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const d = e.key === 'ArrowLeft' ? -1 : 1; choose(G.me === null ? (d < 0 ? 1 : 3) : G.me + d); }
});
document.addEventListener('visibilitychange', () => (document.hidden ? suspend() : resume()));
new ResizeObserver(layout).observe(ui.stage);
chosen = reached(); G.level = chosen; paintLine(); syncToggles(); drawLevels(); drawRoute(); layout();
requestAnimationFrame(frame);
