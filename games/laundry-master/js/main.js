// 화면 연결: 입력 → 엔진 → 그림·소리·저장
const $ = (id) => document.getElementById(id), KEY = 'laundry-master.v1', won = (n) => Math.round(n).toLocaleString('ko-KR');
const STAR = '<svg viewBox="0 0 20 20"><path d="M10 1l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L10 14.9 4.4 18l1.3-6.2L1 7.5l6.3-.7z"/></svg>';
const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21C4 15 2 11 2 7.5A5.5 5.5 0 0 1 12 5a5.5 5.5 0 0 1 10 2.5C22 11 20 15 12 21z"/></svg>';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fresh = () => ({ stars: Array(10).fill(0), best: Array(10).fill(0), endless: { money: 0, done: 0 }, total: { done: 0, perfect: 0, burn: 0 }, name: '', muted: false });
let save = fresh();
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === 'object') { const f = fresh(), num = (v) => (Number.isFinite(v) && v > 0 ? v : 0); save = { ...f, ...d, stars: f.stars.map((_, i) => Math.min(3, num((d.stars || [])[i]))), best: f.best.map((_, i) => num((d.best || [])[i])), endless: { ...f.endless, ...d.endless }, total: { ...f.total, ...d.total }, name: String(d.name || '').slice(0, 10) }; } } catch { /* 저장이 막힌 브라우저에서도 게임은 된다 */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 위와 같음 */ } };
const sum = () => save.stars.reduce((a, b) => a + b, 0), open = (n) => n === 1 || save.stars[n - 2] > 0, gearNow = () => Object.fromEntries(GEAR.map((g) => [g.id, sum() >= g.need]));

const cv = $('cv'), cx = cv.getContext('2d'); let W = 0, H = 0, D = 1, wall = null, fit = null, washRects = [], banner = null;
let g = null, screen = 'title', paused = false, now = 0, last = 0, shake = 0, warnAt = 0, stageNow = null, endAt = 0;
let ptr = { x: 180, y: 200, down: false, seen: false, key: false }, path = [], keys = new Set(), parts = [], floats = [], flyers = [], ang = 0, sig = '';
const vis = () => screen === 'play' && !document.querySelector('.modal.open');

function layout() {
  W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * D); cv.height = Math.round(H * D);
  wall = Art.mk(W * D, H * D); const x = wall.getContext('2d'); x.scale(D, D); Art.wall(x, W, H); banner = null; measure();
}
function measure() {
  if (screen !== 'play') return; const r = $('work').getBoundingClientRect(), s = Math.min((r.width - 12) / 350, (r.height - 14) / 396); fit = { r: { x: r.left, y: r.top, w: r.width, h: r.height }, s, x: r.left + r.width / 2 - 180 * s, y: r.top + r.height / 2 - 200 * s };
  washRects = [...$('wash').children].map((b) => { const q = b.getBoundingClientRect(); const w = Math.min(q.width, q.height * 1.02); return { x: q.left + (q.width - w) / 2, y: q.top, w, h: q.height }; });
}
const toG = (x, y) => { const o = g && g.cur, k = o && o.shrink ? 0.76 : 1; return [((x - fit.x) / fit.s - 180) / k + 180, ((y - fit.y) / fit.s - 200) / k + 200]; };

function go(s) { screen = s; document.body.dataset.screen = s; if (s === 'map') drawMap(); if (s === 'title') titleLine(); if (s !== 'play') Sound.flow(0, false, 0, 0); if (s === 'map') $('map').scrollTop = 0; }
function show(id) { document.querySelectorAll('.modal.open').forEach((m) => m.classList.remove('open')); if (id) { $(id).classList.add('open'); const b = $(id).querySelector('.btn.red'); if (b && id !== 'cert') b.focus({ preventScroll: true }); } else if (document.activeElement) document.activeElement.blur(); ptr.down = false; ptr.key = false; keys.clear(); path = []; }
function titleLine() {
  const n = nextStage(); $('titleLine').textContent = sum() === 30 ? '별 30개, 특급 명인 자격증을 받아 가세요' : save.stars[9] ? `별 ${sum()}개, ${n.no}단계에 별이 남아 있어요` : sum() ? `별 ${sum()}개, 다음은 ${n.no}단계 ${n.n}` : '문지르고, 빨고, 태우지 말고 다리세요'; $('startBtn').textContent = sum() ? '이어서 영업' : '셔터 올리기'; $('endlessBtn').disabled = !save.stars[2];
}
function nextStage() { const i = save.stars.findIndex((s) => !s); if (i >= 0) return STAGES[i]; const j = save.stars.findIndex((s) => s < 3); return STAGES[j < 0 ? 9 : j]; }

function icon(c, type, col, w, h) { const d = Math.min(3, (devicePixelRatio || 1) * 1.2); c.width = w * d; c.height = h * d; c.getContext('2d').drawImage(Art.garment(type, col, 0.45), 0, 0, c.width, c.height); }
function drawMap() {
  $('starSum').textContent = sum(); const cur = nextStage().no;
  $('cells').replaceChildren(...STAGES.map((s, i) => { const li = document.createElement('li'), b = document.createElement('button'), ok = open(s.no); b.type = 'button'; b.className = 'cell' + (s.no === cur && !save.stars[i] ? ' now' : ''); b.disabled = !ok; b.dataset.stage = s.no;
    b.innerHTML = `<small>${s.no}단계</small><strong>${s.n}</strong><span class="s">${[0, 1, 2].map((k) => STAR.replace('<svg', `<svg class="${save.stars[i] > k ? 'on' : ''}"`)).join('')}</span><canvas></canvas>`; b.setAttribute('aria-label', `${s.no}단계 ${s.n}, ${ok ? `별 ${save.stars[i]}개` : '잠김'}`);
    const t = s.list.split(' ').pop().split(':')[0]; icon(b.querySelector('canvas'), t, i % GARMENTS[t].cols.length, 66, 74); b.onclick = () => { Sound.init(); Sound.play('paper'); brief(s); }; li.append(b); return li; }));
  const e = $('endlessCell'), ok = save.stars[2] > 0; e.disabled = !ok; e.innerHTML = `<strong>무한 영업</strong>${ok ? save.endless.money ? `최고 매출 ${won(save.endless.money)}원, ${save.endless.done}벌 납품` : '하트 세 개로 어디까지 버티나 봅시다' : '3단계를 마치면 열려요'}`;
  $('gearList').innerHTML = GEAR.map((q) => { const on = sum() >= q.need; return `<li class="${on ? 'on' : ''}"><b>${q.n}</b>${q.d}<br>${on ? '<span>장착됨</span>' : `별 ${q.need}개에 받기`}</li>`; }).join('');
}
function brief(s) {
  stageNow = s; $('bNo').textContent = s.endless ? '최고 매출 ' + won(save.endless.money) + '원' : `${s.no}단계 / 손님 ${s.list.split(' ').length}명`; $('bTitle').textContent = s.n; $('bTip').textContent = s.tip;
  $('bNews').replaceChildren(...s.news.map((k) => { const li = document.createElement('li'), c = document.createElement('canvas'), d = document.createElement('div'); c.width = c.height = 132; const x = c.getContext('2d'); x.scale(3, 3); const st = STAINS[k];
    if (st) { x.translate(22, 22); x.scale(0.58, 0.58); const f = new Game(ENDLESS, { seed: 5 }).build('shirt', [k], 9).stains[0]; x.translate(-f.x, -f.y); Art.stain(x, f); } else { const t = { pleat: 'pants', soft: 'blouse' }[k] || (GARMENTS[k] ? k : 'shirt'); if (k === 'steam') { Art.iron(x, 20, 24, 0.42, true, 0, 0, true); Art.cloud(x, 34, 10, 6, 1, '#a9cfe0'); } else x.drawImage(Art.garment(t, 0, 0.5), 2, 0, 40, 44); }
    const a = st ? [st.n, `${DETS[st.det].n}로 문질러요`] : NEWS[k]; d.innerHTML = `<b>${a[0]}</b>${a[1]}`; li.append(c, d); return li; }));
  if (s.endless) $('bGoals').innerHTML = ''; else { const q = new Game(s).goals; $('bGoals').innerHTML = q.map((v, i) => `<li><span>${STAR.repeat(i + 1)}</span>${won(v)}원</li>`).join(''); }
  $('bBack').textContent = '단계 고르기'; show('brief');
}
function start(s) {
  stageNow = s; g = new Game(s, { gear: gearNow(), seed: s.endless ? (Date.now() % 1e6) + 1 : 0 }); parts = []; floats = []; flyers = []; shake = 0; endAt = 0; paused = false; sig = ''; ptr = { x: 180, y: 200, down: false, seen: false, key: false }; TAGS.clear(); $('tags').replaceChildren(); $('speech').classList.remove('on'); $('speech').replaceChildren();
  $('hName').textContent = s.endless ? '무한 영업' : `${s.no}단계 ${s.n}`; $('goal').hidden = !!s.endless; $('goal').querySelectorAll('svg').forEach((q) => q.remove());
  if (!s.endless) g.goals.forEach((v) => $('goal').insertAdjacentHTML('beforeend', STAR.replace('<svg', `<svg style="left:${v / g.goals[2] * 100}%"`)));
  $('wash').replaceChildren(...g.washers.map((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `세탁기 ${i + 1}`); b.onclick = () => { const id = g.washers[i]; if (id) pick(id); }; return b; }));
  const kinds = s.endless ? 5 : s.no >= 6 ? 5 : s.no >= 4 ? 4 : s.no >= 2 ? 3 : 2;
  $('dets').replaceChildren(...DETS.slice(0, kinds).map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'det'; b.style.color = 'inherit'; b.innerHTML = `<svg style="color:${d.c}"><use href="#i-bottle"/></svg><span>${d.n}</span><small>${STAINS[d.s].n.replace('삼겹살 ', '')}용</small><kbd>${i + 1}</kbd>`; b.onclick = () => choose(i); return b; }));
  $('courses').replaceChildren(...COURSES.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = `course c${i}`; b.innerHTML = `<span><svg><use href="#i-tub"/></svg><b>${c.deg}</b></span>${c.n}<kbd>${'ZXC'[i]}</kbd>`; b.setAttribute('aria-label', `${c.n} ${c.deg}도로 세탁기에 넣기`); b.onclick = () => { if (!vis()) return; g.send(i); }; return b; }));
  show(null); go('play'); Sound.init(); Sound.music(s.endless ? 150 : 120 + s.no * 3); measure();
}
const choose = (i) => { if (vis() && g && !g.over && i < $('dets').children.length) { g.choose(i); Sound.play('pump'); } }, pick = (id) => { if (vis() && g) g.select(id); };
function pause(on) { if (!g || g.over || screen !== 'play') return; if (on && !vis()) return; paused = on; show(on ? 'pause' : null); if (on) Sound.flow(0, false, 0, 0); }

// ── 화면 갱신
const TAGS = new Map(), set = (el, k, v) => { if (el[k] !== v) el[k] = v; };
function tagOf(o) { const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span'), i = document.createElement('i'); b.type = 'button'; b.className = 'tag'; icon(c, o.type, o.col, 46, 50); b.append(c, s, i); b.onclick = () => pick(o.id); b._s = s; $('tags').append(b); return b; }
function ui() {
  g.orders.forEach((o) => { let b = TAGS.get(o.id); if (!b) { b = tagOf(o); TAGS.set(o.id, b); } const p = o.left / o.patience, on = g.table === o.id; const lab = o.phase === 'wash' ? `세탁 ${Math.max(1, Math.ceil(o.need - o.sent))}` : o.phase === 'ready' ? '꺼내기' : o.phase === 'iron' ? '다림질' : '얼룩';
    set(b, 'className', `tag ${o.phase}${on ? ' on' : ''}${p < 0.22 ? ' low' : p < 0.5 ? ' mid' : ''}`); set(b._s, 'textContent', lab); const q = p.toFixed(2); if (b._p !== q) { b._p = q; b.style.setProperty('--p', q); b.setAttribute('aria-label', `${GARMENTS[o.type].n}, ${lab}, 남은 인내심 ${Math.round(p * 100)}%`); } });
  TAGS.forEach((b, id) => { if (!g.byId(id)) { b.remove(); TAGS.delete(id); } });
  const o = g.cur, tr = $('tray'), dirt = o ? g.dirt(o) : 0, rough = o ? g.rough(o) : 0; set(tr, 'className', (o && o.phase === 'iron' ? 'iron' : '') + (o && dirt > 0.22 ? ' dirty' : '') + (o ? '' : ' empty'));
  const s = `${g.money}|${g.hearts}|${g.det}|${g.table}|${o && o.phase}|${Math.round(dirt * 100)}|${Math.round(rough * 100)}|${g.pumps}|${g.steamLeft > 0}|${g.stat.done}|${o && o.shrink}`; if (s !== sig) {
    sig = s; $('hMoney').textContent = won(g.money); if (g.goals) { $('goalFill').style.width = Math.min(100, g.money / g.goals[2] * 100) + '%'; $('goal').querySelectorAll('svg').forEach((q, i) => q.classList.toggle('on', g.money >= g.goals[i])); }
    $('hLeft').innerHTML = g.goals ? `남은 옷<b>${g.queue.length + g.orders.length}</b>` : `납품<b>${g.stat.done}</b>`; $('hearts').innerHTML = [0, 1, 2].map((i) => HEART.replace('<svg', `<svg class="${i < g.hearts ? '' : 'x'}"`)).join(''); $('hearts').setAttribute('aria-label', `하트 ${g.hearts}개`);
    [...$('dets').children].forEach((b, i) => { b.classList.toggle('on', i === g.det); b.setAttribute('aria-pressed', i === g.det); });
    const ir = o && o.phase === 'iron', v = !o ? 0 : ir ? 1 - Math.max(0, rough - 0.04) / 0.96 : 1 - dirt; $('barName').textContent = ir ? '펴진 정도' : '얼룩 제거'; $('barFill').style.width = v * 100 + '%'; $('barNum').textContent = o ? Math.floor(v * 100 + 0.01) + '%' : ''; $('doneBtn').classList.toggle('go', !!ir && rough < 0.07);
    $('pumps').innerHTML = Array.from({ length: g.maxPumps }, (_, i) => `<i class="${i < g.pumps ? 'on' : ''}"></i>`).join(''); $('steamBtn').classList.toggle('live', g.steamLeft > 0);
    $('care').innerHTML = !o ? '' : ir ? `${GARMENTS[o.type].n}${GARMENTS[o.type].burn < 1 ? '<em>열에 약함</em>' : ''}` : `<span class="tub"><svg><use href="#i-tub"/></svg><b>${COURSES[o.care].deg}</b></span>${GARMENTS[o.type].n}${o.soft ? '<em>살살!</em>' : ''}`;
  }
  const h = hint(o, dirt, rough); if ($('hint').textContent !== h[0]) $('hint').textContent = h[0]; $('hint').classList.toggle('bad', !!h[1]); $('hint').classList.toggle('dim', ptr.down && ptr.y > 270);
}
let nope = { s: '', t: -9 };
function hint(o, dirt, rough) {
  if (now - nope.t < 1.3) return [nope.s, 1]; if (g.over) return ['']; const no = g.stage.no, early = no === 1 || no === 2;
  if (!o) { const ready = g.orders.some((x) => x.phase !== 'wash'); return [ready ? '위쪽 세탁표를 눌러 옷을 올리세요' : g.orders.length ? '세탁기 도는 중' : '다음 손님을 기다리는 중']; }
  if (o.phase === 'iron') { if (g.heatMax > RULE.warn) return ['타요! 다리미를 옮기세요', 1]; if (!early && !(no === 3 && rough > 0.07) && !(no === 7)) return ['']; if (rough < 0.07) return ['다 펴졌어요. 포장해서 납품!']; if (o.pleats.length && !o.creases.some((c) => c.a > 0)) return ['점선을 따라 밀어 칼주름을 세우세요']; if (no === 7 && o.creases.some((c) => c.hard && c.a > 0)) return ['진한 구김에는 스팀!']; return no === 7 ? [''] : ['구김 위로 다리미를 계속 움직이세요']; }
  if (o.soft && ptr.down && g.speed > RULE.softSpeed) return ['살살! 보풀 생겨요', 1]; if (!early) return ['']; const q = o.stains.find((s) => g.stainLeft(s) > 0.12);
  if (q) { const d = STAINS[q.k]; return [g.det === d.det ? '얼룩 위를 쓱싹쓱싹 문지르세요' : `${d.n}에는 ${DETS[d.det].n}!`]; } return [`라벨이 ${COURSES[o.care].deg}도, ${COURSES[o.care].n}에 넣으세요`];
}
function say(o, mood, head, line, neg) { const el = $('speech'), c = document.createElement('canvas'), d = document.createElement('div'), b = document.createElement('b'); c.width = c.height = 126; const x = c.getContext('2d'); x.scale(3, 3); Art.face(x, 21, 23, 17, o.face, mood); b.textContent = head; d.append(b, `${o.who}: ${line}`); el.replaceChildren(c, d); el.classList.toggle('neg', !!neg); el.classList.add('on'); say.until = now + 2.3; }
say.until = 0;
const one = (a) => a[Math.floor(Math.random() * a.length)], float = (s, x, y, c) => floats.push({ s, x, y, c, t: 0 });
function puffs(x, y, n, sp, r, c) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * sp, vy: -Math.random() * sp * 0.7 - 20, r: r * (0.6 + Math.random() * 0.8), t: 0, life: 0.6 + Math.random() * 0.7, c }); if (parts.length > 130) parts.splice(0, parts.length - 130); }

function flush() {
  for (const e of g.events) { const { o } = e;
    switch (e.t) {
      case 'arrive': Sound.play('bell'); break;
      case 'table': Sound.play('paper'); parts = []; ptr.down = ptr.down && ptr.key; break;
      case 'no': nope = { s: e.why, t: now }; Sound.play('no'); break;
      case 'wash': Sound.play('door'); break;
      case 'washed': Sound.play('ding'); if (o.shrink) say(o, 0, '줄었어요!', '제 옷 아직 크게 입는데요…', 1); else if (o.cold) say(o, 1, '덜 빠졌어요', '물이 너무 찼나 봐요', 1); break;
      case 'crumple': Sound.play('warn'); break;
      case 'unload': Sound.play('door'); break;
      case 'clean': Sound.play('clean'); float('뽀득!', e.q.x, e.q.y, '#15805a'); break;
      case 'spread': Sound.play('spread'); float('번졌다!', e.q.x, e.q.y, '#b32719'); shake = 0.25; break;
      case 'fuzz': Sound.play('fuzz'); float('보풀!', ptr.x, ptr.y - 40, '#b32719'); break;
      case 'pleat': Sound.play('pleat'); float('칼주름!', ptr.x, ptr.y - 50, '#20315c'); break;
      case 'steam': Sound.play('steam'); puffs(ptr.x, ptr.y, 26, 260, 17, '#fff'); break;
      case 'burn': Sound.play('burn'); shake = 0.5; float('앗, 탔다!', ptr.x, ptr.y - 56, '#b32719'); puffs(ptr.x, ptr.y - 20, 16, 130, 13, '#59505a'); if (navigator.vibrate) navigator.vibrate(120); break;
      case 'deliver': { const neg = e.grade === 'bad', head = { perfect: '빳빳!', good: '깔끔', meh: '아쉬움', bad: '변상' }[e.grade], pay = neg ? e.pay ? `-${won(-e.pay)}원` : '' : `+${won(e.pay)}원`; Sound.play(neg ? 'shut' : 'cash', e.combo); if (e.grade === 'perfect') Sound.play('stamp');
        flyers.push({ o, t: 0 }); say(o, e.grade === 'perfect' ? 2 : neg ? 0 : 1, `${head} ${pay}${e.combo > 1 ? `, ${e.combo}연속` : ''}`, one(o.burns.length ? SAY.burn : o.shrink ? SAY.shrink : SAY[e.grade]), neg || e.grade === 'meh'); break; }
      case 'late': Sound.play('shut'); say(o, 0, '손님이 떠났어요', one(SAY.late), 1); shake = 0.3; break;
      case 'over': endAt = now + 1.5; ptr.down = false; Sound.music(0); break;
      default: break;
    } }
  g.events.length = 0;
}
function finish() {
  endAt = 0; const e = g.over, s = g.stage, T = save.total; T.done += g.stat.done; T.perfect += g.stat.perfect; T.burn += g.stat.burn; let best = false, gearNew = null;
  if (s.endless) { best = g.money > save.endless.money; if (best) save.endless = { money: g.money, done: g.stat.done }; } else if (e.stars) { const i = s.no - 1, was = sum(); best = g.money > save.best[i] && save.best[i] > 0; save.best[i] = Math.max(save.best[i], g.money); save.stars[i] = Math.max(save.stars[i], e.stars); gearNew = GEAR.find((q) => was < q.need && sum() >= q.need); } store();
  const n = g.stat.done + g.stat.bad, avg = n ? Math.round(g.stat.qsum / n) : 0;
  $('rStars').innerHTML = s.endless ? '' : [0, 1, 2].map((i) => STAR.replace('<svg', `<svg class="${i < e.stars ? 'on' : ''}" style="animation-delay:${0.2 + i * 0.28}s"`)).join(''); $('rStars').hidden = !!s.endless;
  $('rTitle').textContent = s.endless ? `${won(g.money)}원 벌고 셔터 내림` : !e.stars ? e.why === 'heart' ? '손님이 다 떠났어요' : '매출이 모자라요' : s.no === 10 ? '세탁 명인 합격!' : ['영업 완료', '단골이 생겼어요', '빳빳하게 끝냈어요'][e.stars - 1];
  $('rLine').textContent = gearNew ? `새 장비 ${gearNew.n}: ${gearNew.d}` : best ? '최고 매출을 새로 썼어요' : s.endless ? `최고 매출 ${won(save.endless.money)}원` : e.stars === 3 ? '다림질 선이 살아 있네요' : e.stars ? `별 ${e.stars + 1}개까지 ${won(g.goals[e.stars] - g.money)}원` : e.why === 'heart' ? '급한 손님부터, 다리미는 멈추지 말고!' : `${won(g.goals[0] - g.money)}원만 더 벌면 통과예요`;
  const row = (a, b, c = '') => `<div class="${c}"><dt>${a}</dt><dd>${b}</dd></div>`; $('rBill').innerHTML = row('납품한 옷', `${g.stat.done}벌`) + row('빳빳 판정', `${g.stat.perfect}벌`) + row('평균 완성도', `${avg}점`) + row('태운 옷 자국', `${g.stat.burn}개`) + row('매출', `${won(g.money)}원`, 'sum');
  const next = !s.endless && e.stars && s.no < 10; $('nextBtn').textContent = next ? `${s.no + 1}단계 ${STAGES[s.no].n}` : !s.endless && e.stars ? '자격증 받기' : '다시 도전'; $('nextBtn').onclick = () => { Sound.play('paper'); if (next) brief(STAGES[s.no]); else if (!s.endless && e.stars) certOpen(); else start(s); };
  $('retryBtn').hidden = s.endless || !e.stars; $('rMap').style.gridColumn = $('retryBtn').hidden ? '1/3' : ''; show('result'); Sound.play(e.stars || s.endless ? 'win' : 'lose'); for (let i = 0; i < e.stars; i++) setTimeout(() => Sound.play('star', i), 200 + i * 280);
}

// ── 자격증
const certData = () => { const d = new Date(); return { name: (save.name || '').trim() || '빳빳 명인', sum: sum(), clear: save.stars[9] > 0, done: save.total.done, perfect: save.total.perfect, burn: save.total.burn, endless: save.endless.money, no: String(1000 + sum() * 37 + save.total.perfect * 3).padStart(5, '0'), date: `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일` }; };
let certCanvas = null, certT = 0;
function certDraw() { certCanvas = Cert.render(certData()); $('cImg').src = certCanvas.toDataURL('image/png'); }
function certOpen() { $('cName').value = save.name; $('cNote').textContent = save.stars[9] ? `${Cert.rank(certData())} 등급으로 발급됩니다. 별을 더 모으면 등급이 올라요.` : '지금은 연습용입니다. 10단계를 마치면 합격 도장이 찍혀요.'; certDraw(); show('cert'); }
function certSave() { certDraw(); certCanvas.toBlob((b) => { if (!b) { $('cNote').textContent = '저장이 안 되면 그림을 길게 눌러 저장하세요.'; return; } const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = '세탁명인자격증.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); $('cNote').textContent = '저장했어요. 안 보이면 그림을 길게 눌러 저장하세요.'; Sound.play('stamp'); }, 'image/png'); }

// ── 그리기
function titleArt() {
  const c = Art.mk(1240, 470), x = c.getContext('2d'); x.fillStyle = 'rgba(32,49,92,.16)'; Art.rr(x, 14, 20, 1216, 446, 18); x.fill(); x.fillStyle = Art.PAPER; Art.rr(x, 6, 6, 1220, 446, 18); x.fill(); x.setLineDash([20, 14]); x.strokeStyle = Art.NAVY; x.lineWidth = 4; Art.rr(x, 26, 26, 1180, 406, 10); x.stroke(); x.setLineDash([]);
  Art.text(x, '동네', 232, 178, Art.F(200), Art.RED); Art.text(x, '세탁소', 772, 178, Art.F(248), Art.NAVY); x.fillStyle = Art.NAVY; Art.rr(x, 70, 312, 1092, 94, 8); x.fill(); Art.text(x, '다림질 & 얼룩 제거 마스터', 616, 361, Art.F(66), '#fff'); return c;
}
function drawTitle(x, t) {
  const land = W > H, cw = Math.min(W * 0.94, land ? Math.min(760, H * 1.02) : 560), ch = cw * 470 / 1240, menuH = document.querySelector('.menu').offsetHeight, floor = H - menuH - 14, rs = Math.max(0.3, Math.min(1.05, (floor - ch - 78) / 455)), ry = 52; x.drawImage(wall, 0, 0, W, H); Art.rail(x, W, ry, rs, calm ? 3 : t);
  x.fillStyle = Art.NAVY; x.fillRect(0, floor, W, H - floor); x.fillStyle = Art.RED; x.fillRect(0, floor, W, 7); x.fillStyle = '#c5d6e2'; x.fillRect(0, floor - 9, W, 9);
  const bx = (W - cw) / 2, by = floor - ch - 12, cyc = calm ? 9 : t % 8, p = cyc < 3.2 ? cyc / 3.2 : cyc < 7 ? 1 : 1 - (cyc - 7); banner = banner || titleArt(); Art.banner(x, banner, bx, by, cw, ch, p * 1.15 - 0.05, t);
  const is = cw / 1240 * 3.3, ix = cyc < 3.2 ? bx + cw * p : bx + cw * 0.965, iy = cyc < 3.2 ? by + ch * (0.5 + Math.sin(t * 7) * 0.2) : by + ch * 0.86; if (cyc < 7) { if (cyc < 3.2) for (let i = 0; i < 4; i++) { const k = (t * 1.6 + i / 4) % 1; Art.cloud(x, ix - 10 - k * 40 * is + i * 6, iy - k * 90 * is, (8 + k * 22) * is, 0.75 * (1 - k)); } x.save(); x.translate(ix, iy); x.rotate(cyc < 3.2 ? 1.2 : 0.4); Art.iron(x, 0, 0, is, cyc < 3.2, 0, t, true); x.restore(); }
}
const BENCH = {};
function benchOf(ir) { const k = `${Math.round(fit.r.w)}|${Math.round(fit.r.h)}|${D}`; if (BENCH.k !== k) { BENCH.k = k; [0, 1].forEach((i) => { const c = Art.mk((fit.r.w + 12) * D, (fit.r.h + 16) * D), q = c.getContext('2d'); q.scale(D, D); Art.bench(q, { x: 4, y: 4, w: fit.r.w, h: fit.r.h }, !!i); BENCH[i] = c; }); } return BENCH[ir ? 1 : 0]; }
function drawPlay(x, t, dt) {
  x.drawImage(wall, 0, 0, W, H); if (!fit) return; x.save(); if (shake > 0 && !calm) x.translate((Math.random() - 0.5) * shake * 18, (Math.random() - 0.5) * shake * 18); shake = Math.max(0, shake - dt); const o = g.cur, ir = !!o && o.phase === 'iron'; x.drawImage(benchOf(ir), fit.r.x - 4, fit.r.y - 4, fit.r.w + 12, fit.r.h + 16);
  washRects.forEach((r, i) => Art.washer(x, r.x, r.y, r.w, r.h, g.byId(g.washers[i]), t));
  x.save(); x.beginPath(); x.rect(fit.r.x - 4, 0, fit.r.w + 8, H); x.clip(); x.translate(fit.x, fit.y); x.scale(fit.s, fit.s);
  if (o) { x.save(); if (o.shrink) { x.translate(180, 200); x.scale(0.76, 0.76); x.translate(-180, -200); } Art.order(x, o, fit.s * D, t, !ir);
    const live = ptr.seen, bs = RULE.brushR / 40 * (g.gear.brush ? 1.2 : 1); if (g.contact && !ir && g.speed > 60 && g.det >= 0) { o.foam = o.foam || []; if (o.foam.length < 70) for (let i = 0; i < 2; i++) o.foam.push({ x: ptr.x + (Math.random() - 0.5) * 66, y: ptr.y + (Math.random() - 0.5) * 50, r: 3 + Math.random() * 8, life: 2 + Math.random(), c: DETS[g.det].c }); }
    if (o.foam) { o.foam.forEach((f) => { f.life -= dt; }); o.foam = o.foam.filter((f) => f.life > 0); }
    if (ir && g.contact && Math.random() < 0.4 + g.heatMax) puffs(ptr.x + (Math.random() - 0.5) * 50, ptr.y - 20, 1, 50, 9, g.heatMax > RULE.warn ? '#8d8790' : '#fff');
    parts.forEach((p) => { const k = p.t / p.life; Art.cloud(x, p.x, p.y, p.r * (0.6 + k), 0.7 * (1 - k), p.c); });
    const rest = !live, px = rest ? 292 : ptr.x, py = rest ? 330 : ptr.y; if (ir) Art.iron(x, px, py, 1, ptr.down, g.heatMax, t, g.steamLeft > 0); else Art.brush(x, px, py, bs, ptr.down, g.det, ang); x.restore();
  }
  if (!o) parts.length = 0; parts.forEach((p) => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; }); parts = parts.filter((p) => p.t < p.life);
  flyers.forEach((f) => { f.t += dt; const k = Math.min(1, f.t / 0.42), e = k ** 1.4; x.save(); x.translate(180 + e * 40, 200 - e * 620); x.scale(1 - k * 0.6, 1 - k * 0.6); x.globalAlpha = 1 - Math.max(0, k - 0.7) * 3; x.translate(-180, -200); x.strokeStyle = '#64788e'; x.lineWidth = 5; x.beginPath(); x.arc(180, 2, 12, -2.6, 1.3); x.stroke(); x.drawImage(Art.garment(f.o.type, f.o.col, fit.s * D), 0, 0, 360, 400); x.save(); x.clip(Art.path(f.o.type)); f.o.burns.forEach((b) => Art.scorch(x, b.x, b.y)); f.o.creases.forEach((c) => Art.crease(x, c)); x.restore(); x.fillStyle = 'rgba(210,235,250,.42)'; Art.rr(x, 4, 8, 352, 394, 26); x.fill(); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 4; x.stroke(); x.restore(); }); flyers = flyers.filter((f) => f.t < 0.42);
  floats.forEach((f) => { f.t += dt; const k = f.t / 0.95; x.globalAlpha = Math.max(0, Math.min(1, (1 - k) * 2.4)); x.font = Art.F(34); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.lineJoin = 'round'; x.strokeStyle = '#fff'; const y = f.y - k * 46, fx = Math.max(56, Math.min(304, f.x)); x.strokeText(f.s, fx, y); x.fillStyle = f.c; x.fillText(f.s, fx, y); x.globalAlpha = 1; }); floats = floats.filter((f) => f.t < 0.95);
  x.restore(); x.restore();
}
function feed(dt) {
  const v = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), u = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0), o = g.cur;
  if (v || u) { const k = 330 * dt / Math.hypot(v, u); ptr.x = Math.max(10, Math.min(350, ptr.x + v * k)); ptr.y = Math.max(10, Math.min(390, ptr.y + u * k)); ptr.seen = true; }
  if (keys.has('Space') && o) { ptr.down = ptr.key = true; ptr.seen = true; const bx = ptr.x, by = ptr.y; if (o.phase === 'brush') { const w = o.soft ? 620 : 850; now += 0; ang = Math.sin(now * 14) * 0.18; const a = now * w / 24; path.push([bx + Math.cos(a) * 20, by + Math.sin(a) * 14]); } else path.push([bx, by]); } else if (ptr.key) { ptr.down = ptr.key = false; }
  if (ptr.down && !path.length) path.push([ptr.x, ptr.y]); const inp = { down: ptr.down, path }; path = []; return inp;
}
function frame(ms) {
  const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000)); last = ms; now += dt; cx.setTransform(D, 0, 0, D, 0, 0);
  if (screen === 'title') drawTitle(cx, now); else if (screen === 'map') cx.drawImage(wall, 0, 0, W, H); else if (g) {
    const live = vis() && !paused; if (live && !g.over) { g.step(dt, feed(dt)); flush(); } else path = [];
    if (live || !drawPlay.once) { ui(); drawPlay(cx, now, live ? dt : 0); drawPlay.once = true; } else drawPlay(cx, now, 0);
    if (live) { const o = g.cur, br = o && o.phase === 'brush' && g.contact ? Math.min(1, g.speed / 1100) : 0, iro = !!o && o.phase === 'iron' && g.contact; Sound.flow(br * (0.55 + 0.45 * Math.abs(Math.sin(now * 17))), iro, g.heatMax, g.over ? 0 : g.orders.filter((q) => q.phase === 'wash').length); if (iro && g.heatMax > RULE.warn && now - warnAt > 0.16) { warnAt = now; Sound.play('warn'); } }
    if (say.until && now > say.until) { $('speech').classList.remove('on'); say.until = 0; } if (endAt && now > endAt) finish();
  }
  requestAnimationFrame(frame);
}

// ── 입력
let pid = null;
cv.addEventListener('pointerdown', (e) => { Sound.init(); if (!vis() || !fit || g.over || e.button > 0) return; e.preventDefault(); if (document.activeElement) document.activeElement.blur(); pid = e.pointerId; try { cv.setPointerCapture(pid); } catch { /* 합성 입력 */ } [ptr.x, ptr.y] = toG(e.clientX, e.clientY); ptr.down = ptr.seen = true; ptr.key = false; path = [[ptr.x, ptr.y]]; });
cv.addEventListener('pointermove', (e) => { if (!vis() || !fit || !g) return; if (pid !== null && e.pointerId !== pid) return; if (pid === null && (e.buttons & 1) && !g.over) { pid = e.pointerId; ptr.down = true; ptr.key = false; g.last = null; } else if (pid === null && e.pointerType === 'touch') return; const l = ptr.down && e.getCoalescedEvents ? e.getCoalescedEvents() : []; (l.length ? l : [e]).forEach((q) => { const p = toG(q.clientX, q.clientY); if (ptr.down) path.push(p); const dx = p[0] - ptr.x; ang += (Math.max(-0.3, Math.min(0.3, dx * 0.03)) - ang) * 0.3; [ptr.x, ptr.y] = p; }); ptr.seen = true; });
const lift = (e) => { if (e.pointerId === pid) { pid = null; ptr.down = false; } }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', (e) => e.preventDefault());
function mute(v) { save.muted = v; store(); Sound.init(); Sound.mute(v); $('muteBtn').setAttribute('aria-pressed', v); $('muteBtn').setAttribute('aria-label', v ? '소리 켜기' : '소리 끄기'); }
function turn(d) { const l = g.orders.filter((o) => o.phase !== 'wash'); if (!l.length) return; const i = l.findIndex((o) => o.id === g.table); g.select(l[(i + d + l.length) % l.length].id); }
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') certSave(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code, top = document.querySelector('.modal.open');
  if (k === 'KeyM' && !e.repeat) { mute(!save.muted); return; } if (k === 'Tab' && top) { const f = [...top.querySelectorAll('button,input')].filter((b) => b.offsetParent); const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); return; }
  if (top) { if (k === 'Escape') { if (top.id === 'pause') pause(false); else if (top.id === 'brief') { show(null); go('map'); } else if (top.id === 'cert') certShut(); } else if (k === 'KeyP' && top.id === 'pause') pause(false); else if (k === 'KeyR' && (top.id === 'result' || top.id === 'pause')) start(stageNow); return; }
  if (screen !== 'play') { if (k === 'Escape' && screen === 'map') go('title'); return; } if (!g || g.over) return;
  if (k.startsWith('Arrow') || k === 'Space') { e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); keys.add(k); return; } if (e.repeat) return;
  if (/^(Digit|Numpad)[1-5]$/.test(k)) choose(+k.slice(-1) - 1); else if ('KeyZ KeyX KeyC'.split(' ').includes(k)) g.send('ZXC'.indexOf(k[3])); else if (k === 'KeyF') g.steam(); else if (k === 'Enter' && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) g.deliver(); else if (k === 'KeyA') turn(-1); else if (k === 'KeyS') turn(1); else if (k === 'KeyP' || k === 'Escape') pause(true); else if (k === 'KeyR') start(stageNow);
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); ptr.down = false; pid = null; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Sound.music(0); } }); document.addEventListener('gesturestart', (e) => e.preventDefault());
addEventListener('resize', layout); new ResizeObserver(measure).observe($('work'));
const certShut = () => { show(null); if (screen === 'play') go('map'); };
const tap = (id, f) => $(id).addEventListener('click', () => { Sound.init(); Sound.play('tap'); f(); });
tap('startBtn', () => brief(nextStage())); tap('mapBtn', () => go('map')); tap('endlessBtn', () => brief(ENDLESS)); tap('endlessCell', () => brief(ENDLESS)); tap('certBtn', certOpen); tap('homeBtn', () => go('title'));
tap('goBtn', () => start(stageNow)); tap('bBack', () => { show(null); go('map'); }); tap('pauseBtn', () => pause(true)); tap('resumeBtn', () => { pause(false); Sound.music(stageNow.endless ? 150 : 120 + stageNow.no * 3); }); tap('pRetry', () => start(stageNow)); tap('pMap', () => { show(null); Sound.music(0); go('map'); });
tap('retryBtn', () => start(stageNow)); tap('rMap', () => { show(null); go('map'); }); tap('cClose', certShut); $('saveBtn').addEventListener('click', certSave); $('muteBtn').addEventListener('click', () => mute(!save.muted));
$('steamBtn').addEventListener('click', () => { if (vis()) g.steam(); }); $('doneBtn').addEventListener('click', () => { if (vis()) g.deliver(); });
$('cName').addEventListener('input', () => { save.name = $('cName').value.slice(0, 10); store(); clearTimeout(certT); certT = setTimeout(certDraw, 250); });
mute(save.muted); layout(); titleLine(); if (document.fonts) document.fonts.ready.then(() => { banner = null; });
Promise.all(['Sign', 'Text'].map((f) => document.fonts.load(`20px ${f}`, '동네 세탁소'))).then(() => { banner = null; }).catch(() => {}); requestAnimationFrame((t) => { last = t; frame(t); });
