'use strict';

(() => {
  const SAVE_KEY = 'holiday-defense-save-v1';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const RELATIVES = [
    { id: 0, name: '이모', color: '#ff7260' },
    { id: 1, name: '큰아빠', color: '#4688b8' },
    { id: 2, name: '사촌', color: '#5fa83b' },
    { id: 3, name: '고모', color: '#9c68c7' },
    { id: 4, name: '고모부', color: '#d98a1e' }
  ];

  const SKILLS = [
    {
      id: 0,
      name: '웃어넘기기',
      sub: '회피',
      keys: ['A', '1'],
      cls: 'c0',
      short: '회피',
      replies: [
        '하하~ 조만간 좋은 소식 들려드릴게요!',
        '아유, 다 걱정해 주셔서 감사하죠~',
        '네네~ 요즘 아주 열심히 살고 있어요!',
        '에이~ 농담도 잘하시네 하하!'
      ]
    },
    {
      id: 1,
      name: '센스 받아치기',
      sub: '반격',
      keys: ['S', '2'],
      cls: 'c1',
      short: '반격',
      replies: [
        '축의금 두둑이 모아두셔야 할걸요?',
        '큰아빠 주식 계좌는 좀 파란불 탈출하셨어요?',
        '사랑을 너무 많이 먹어서 살이 올랐어요!',
        '제가 성공하면 제일 먼저 소고기 사드릴게요!'
      ]
    },
    {
      id: 2,
      name: '전 부치기·TV',
      sub: '화제전환',
      keys: ['D', '3'],
      cls: 'c2',
      short: '전환',
      replies: [
        '어머! 동그랑땡 타요! 빨리 뒤집어야 해!',
        '와! TV에 트로트 특집 콘서트 시작했어요!',
        '식혜 시원하게 한 잔씩 더 떠다 드릴게요!',
        '잠깐만요, 거실에 귤 바구니 가져올게요!'
      ]
    }
  ];

  // Authentic Korean holiday nagging pool: [text, recommendedSkillId, preferredRelatives]
  const NAGS = [
    { q: '취업은 언제 할 거니?', s: 0, r: [0, 1, 3] },
    { q: '결혼할 사람은 생겼어?', s: 1, r: [0, 3, 4] },
    { q: '요즘 연봉 얼마 받아?', s: 2, r: [1, 2, 4] },
    { q: '어머, 살 좀 쪘네?', s: 1, r: [0, 2, 3] },
    { q: '얼굴이 왜 이렇게 빠졌어?', s: 0, r: [0, 3] },
    { q: '옆집 철수는 대기업 갔대!', s: 2, r: [1, 3, 4] },
    { q: '사촌 동생은 벌써 승진했더라~', s: 0, r: [2, 3] },
    { q: '공무원 시험은 안 보기로 했니?', s: 1, r: [1, 4] },
    { q: '만나는 사람 사진 좀 보여줘!', s: 2, r: [0, 2, 3] },
    { q: '명절인데 전이나 좀 부쳐라~', s: 2, r: [0, 3] },
    { q: '내 집 마련 계획은 있어?', s: 1, r: [1, 4] },
    { q: '차 안 바꾸니? 국산차 좋던데!', s: 2, r: [1, 2, 4] },
    { q: '애는 언제 가질 생각이니?', s: 0, r: [0, 3, 4] },
    { q: '우리 때는 다 알아서 척척 했어!', s: 0, r: [1, 4] },
    { q: '요즘 애들은 끈기가 부족해~', s: 1, r: [1, 4] },
    { q: '대학원 갈 생각은 없고?', s: 0, r: [2, 3] },
    { q: '적금은 꼬박꼬박 들고 있지?', s: 1, r: [0, 1, 3] },
    { q: '너만 보면 내가 다 걱정이야~', s: 0, r: [0, 3] },
    { q: '소개팅 자리 하나 잡아줄까?', s: 2, r: [0, 2, 3] },
    { q: '주식·코인 같은 거 하지 마라!', s: 1, r: [1, 4] },
    { q: '명절에 용돈은 좀 챙겨 왔니?', s: 2, r: [2, 4] },
    { q: '안색이 안 좋네, 운동 좀 해!', s: 0, r: [0, 2, 3] }
  ];

  const BOSS_NAGS = [
    { q: '취업+결혼+연봉 한 번에 말해 봐!', s: 1 },
    { q: '큰아빠 말 끊지 말고 끝까지 들어!', s: 0 },
    { q: '고모부도 한마디 할게, 집은 샀어?', s: 2 },
    { q: '둘이 합쳐 물어본다! 올해 계획은?', s: 1 },
    { q: '옆집 아들은 벌써 애가 둘이래!', s: 2 },
    { q: '살 쪘네, 일은 잘 돼, 애인은 있어?', s: 0 },
    { q: '명절 최종 질문! 연봉이 얼마라고?', s: 1 }
  ];

  const STAGES = [
    { id: 1, name: '현관 인사', count: 6, dur: 2150, zone: 33, dmg: 14, cast: [2, 0] },
    { id: 2, name: '거실 과일 깎기', count: 7, dur: 2000, zone: 31, dmg: 15, cast: [0, 2] },
    { id: 3, name: '떡국·전 부치기', count: 8, dur: 1860, zone: 29, dmg: 16, cast: [0, 3] },
    { id: 4, name: '친척 총집결', count: 8, dur: 1740, zone: 28, dmg: 16, cast: [2, 0, 3] },
    { id: 5, name: '점심 식탁', count: 10, dur: 1640, zone: 27, dmg: 17, cast: [0, 3, 1] },
    { id: 6, name: '설거지 타임', count: 10, dur: 1540, zone: 26, dmg: 17, cast: [0, 3, 2] },
    { id: 7, name: 'TV 뉴스 논쟁', count: 11, dur: 1460, zone: 25, dmg: 18, cast: [1, 4] },
    { id: 8, name: '커피·한과 타임', count: 11, dur: 1380, zone: 24, dmg: 18, cast: [2, 3, 4] },
    { id: 9, name: '세뱃돈 협상', count: 12, dur: 1300, zone: 23, dmg: 19, cast: [0, 1, 4] },
    { id: 10, name: '큰아빠·고모부 보스', count: 14, dur: 1240, zone: 22, dmg: 20, cast: [1, 4], boss: true }
  ];

  // --- Save / Load (localStorage) ---
  function defaultSave() {
    return {
      unlocked: 1,
      stars: Array(10).fill(0),
      scores: Array(10).fill(0),
      endlessBest: 0,
      endlessScore: 0,
      muted: false
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      const base = defaultSave();
      base.unlocked = Math.max(1, Math.min(10, Number(parsed.unlocked) || 1));
      if (Array.isArray(parsed.stars)) {
        base.stars = base.stars.map((_, i) => Math.max(0, Math.min(3, Number(parsed.stars[i]) || 0)));
      }
      if (Array.isArray(parsed.scores)) {
        base.scores = base.scores.map((_, i) => Math.max(0, Number(parsed.scores[i]) || 0));
      }
      base.endlessBest = Math.max(0, Number(parsed.endlessBest) || 0);
      base.endlessScore = Math.max(0, Number(parsed.endlessScore) || 0);
      base.muted = Boolean(parsed.muted);
      return base;
    } catch {
      return defaultSave();
    }
  }

  let save = loadSave();

  function persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // ignore storage quota errors
    }
  }

  // --- Web Audio Synthesizer ---
  const Sound = (() => {
    let ctx = null;

    function ensure() {
      if (save.muted) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, type, start, dur, vol = 0.16, endFreq = freq) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime + start;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    function noise(start, dur, vol = 0.12, filterFreq = 1800) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime + start;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, t);
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start(t);
    }

    return {
      click() {
        tone(520, 'triangle', 0, 0.06, 0.1, 680);
      },
      perfect(skillId) {
        // 팡! crisp impact + joyful chord
        noise(0, 0.09, 0.18, 2200);
        tone(220, 'triangle', 0, 0.1, 0.22, 640);
        const roots = [587.33, 659.25, 523.25];
        const r = roots[skillId] || 587.33;
        tone(r, 'sine', 0.03, 0.16, 0.18);
        tone(r * 1.25, 'triangle', 0.08, 0.18, 0.15);
        tone(r * 1.5, 'sine', 0.13, 0.24, 0.16);
      },
      good(skillId) {
        if (skillId === 0) {
          tone(440, 'sine', 0, 0.09, 0.14, 590);
          tone(660, 'triangle', 0.06, 0.12, 0.12);
        } else if (skillId === 1) {
          noise(0, 0.06, 0.14, 1600);
          tone(360, 'square', 0, 0.09, 0.1, 560);
          tone(587, 'triangle', 0.05, 0.12, 0.13);
        } else {
          noise(0, 0.12, 0.14, 2800);
          tone(523, 'triangle', 0.02, 0.11, 0.13, 740);
        }
      },
      miss() {
        tone(210, 'sawtooth', 0, 0.18, 0.16, 110);
        tone(155, 'square', 0.08, 0.22, 0.12, 95);
        noise(0, 0.12, 0.12, 700);
      },
      warn() {
        tone(310, 'sine', 0, 0.12, 0.14, 260);
        tone(310, 'sine', 0.16, 0.12, 0.12, 240);
      },
      clear() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => tone(n, 'triangle', i * 0.09, 0.28, 0.16));
      },
      fail() {
        const notes = [392, 349.23, 311.13, 246.94];
        notes.forEach((n, i) => tone(n, 'sawtooth', i * 0.12, 0.26, 0.11, n * 0.92));
      }
    };
  })();

  // --- DOM References ---
  const dom = {
    pad: $('#pad'),
    stars: $('#stars'),
    sound: $('#sound'),
    help: $('#help'),
    pause: $('#pause'),
    home: $('#home'),
    battle: $('#battle'),
    map: $('#map'),
    result: $('#result'),
    splash: $('.splash'),
    titleH1: $('#home h1'),
    start: $('#start'),
    startText: $('#startText'),
    levels: $('#levels'),
    endless: $('#endless'),
    stage: $('#stage'),
    progress: $('#progress'),
    mentalBox: $('.mental'),
    mentalBar: $('.mental .bar i'),
    mentalVal: $('.mental b'),
    room: $('.room'),
    cast: $('#cast'),
    table: $('#table'),
    talk: $('#talk'),
    who: $('#who'),
    question: $('#question'),
    action: $('#action'),
    effect: $('#effect'),
    combo: $('#combo'),
    hint: $('#hint'),
    track: $('#track'),
    zone: $('#zone'),
    marker: $('#marker'),
    skills: $('#skills'),
    mapBack: $('#map .back'),
    tiles: $('#tiles'),
    infinite: $('#infinite'),
    rankpic: $('.rankpic'),
    outcome: $('#outcome'),
    rank: $('#rank'),
    grade: $('#grade'),
    stats: $('#stats'),
    saveBtn: $('#save'),
    nextBtn: $('#next'),
    retryBtn: $('#retry'),
    selectBtn: $('#select'),
    homeBtn: $('#homeBtn'),
    popup: $('#popup'),
    popupContent: $('#content'),
    popupOk: $('#ok'),
    pauseOptions: $('#pauseOptions'),
    againBtn: $('#again'),
    leaveBtn: $('#leave'),
    status: $('#status')
  };

  // --- Game State ---
  let screen = 'home';
  let statusTimer = 0;
  let tickTimer = 0;
  let nextWaveTimer = 0;
  let replyEl = null;

  const run = {
    mode: 'stage', // 'stage' | 'endless'
    stageId: 1,
    stageCfg: STAGES[0],
    mental: 100,
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfects: 0,
    goods: 0,
    misses: 0,
    skillCounts: [0, 0, 0],
    waveIndex: 0,
    totalWaves: 6,
    active: false,
    paused: false,
    phase: 'idle', // 'active' | 'resolve' | 'done'
    lastTick: 0,
    progressPct: 0,
    waveDur: 2000,
    zoneCenter: 55,
    zoneWidth: 32,
    currentWave: null,
    lastNagText: '',
    lastResult: null
  };

  // --- Init Static Art & Controls ---
  function initUI() {
    dom.pad.innerHTML = Art.svg('-36 -26 72 54', Art.pad);
    dom.splash.innerHTML = Art.svg('0 0 605 605', Art.poster);
    dom.titleH1.innerHTML = Art.svg('0 0 515 305', Art.title);
    dom.table.innerHTML = Art.table;

    dom.skills.innerHTML = SKILLS.map(sk => `
      <button type="button" class="skill ${sk.cls}" data-skill="${sk.id}" aria-label="${sk.name} (${sk.sub}, 키 ${sk.keys.join(' 또는 ')})">
        ${Art.svg('-38 -38 76 76', Art.icons[sk.id])}
        <span><strong>${sk.name}</strong><small>${sk.sub}</small></span>
        <kbd>${sk.keys[0]}</kbd>
      </button>
    `).join('');

    renderSoundIcon();
    updateHeader();
    bindEvents();
    showScreen('home');
  }

  function renderSoundIcon() {
    dom.sound.innerHTML = save.muted ? Art.soundOff : Art.soundOn;
    dom.sound.setAttribute('aria-label', save.muted ? '효과음 켜기' : '효과음 끄기');
  }

  function totalStars() {
    return save.stars.reduce((a, b) => a + b, 0);
  }

  function updateHeader() {
    dom.stars.textContent = String(totalStars());
    const nextUnlocked = Math.min(10, save.unlocked);
    const allCleared = save.stars.every(s => s > 0);
    if (allCleared) {
      dom.startText.textContent = '10단계 보스 재도전';
    } else if (nextUnlocked > 1) {
      dom.startText.textContent = `${nextUnlocked}단계 이어하기`;
    } else {
      dom.startText.textContent = '게임 시작';
    }
  }

  function setStatus(msg) {
    dom.status.textContent = msg;
    clearTimeout(statusTimer);
    if (msg) {
      statusTimer = setTimeout(() => {
        if (dom.status.textContent === msg) dom.status.textContent = '';
      }, 3600);
    }
  }

  function showScreen(name) {
    screen = name;
    dom.home.hidden = name !== 'home';
    dom.battle.hidden = name !== 'battle';
    dom.map.hidden = name !== 'map';
    dom.result.hidden = name !== 'result';
    dom.pause.hidden = name !== 'battle';

    if (name !== 'battle') {
      stopLoop();
    }
    if (name === 'home') {
      updateHeader();
    } else if (name === 'map') {
      renderMap();
    }
  }

  // --- Stage Select Map ---
  function starMarkup(count) {
    let html = '<span class="stars" aria-label="별 ' + count + '개">';
    for (let i = 1; i <= 3; i++) {
      html += i <= count ? '<b>★</b>' : '★';
    }
    html += '</span>';
    return html;
  }

  function renderMap() {
    dom.tiles.innerHTML = STAGES.map((st, idx) => {
      const unlocked = st.id <= save.unlocked;
      const earned = save.stars[idx] || 0;
      return `
        <button type="button" class="tile" data-stage="${st.id}" ${unlocked ? '' : 'disabled'}>
          <strong>${st.id}단계</strong>
          <span>${st.name}</span>
          ${unlocked ? starMarkup(earned) : '<span class="lock" aria-label="잠김"></span>'}
        </button>
      `;
    }).join('');

    const bestTxt = save.endlessBest > 0 ? ` (최고 ${save.endlessBest}회 생존)` : '';
    dom.infinite.innerHTML = `<span class="infty">∞</span> 무한 명절 모드${bestTxt}`;
  }

  // --- Battle Engine ---
  function stopLoop() {
    run.active = false;
    run.paused = false;
    clearInterval(tickTimer);
    tickTimer = 0;
    clearTimeout(nextWaveTimer);
  }

  function startStage(stageId) {
    const cfg = STAGES.find(s => s.id === stageId) || STAGES[0];
    run.mode = 'stage';
    run.stageId = cfg.id;
    run.stageCfg = cfg;
    run.totalWaves = cfg.count;
    resetRunState();
    showScreen('battle');
    nextWave();
  }

  function startEndless() {
    run.mode = 'endless';
    run.stageId = 0;
    run.stageCfg = { id: 0, name: '무한 명절', count: Infinity, dur: 1950, zone: 30, dmg: 16, cast: [0, 1, 2, 3, 4] };
    run.totalWaves = Infinity;
    resetRunState();
    showScreen('battle');
    nextWave();
  }

  function resetRunState() {
    stopLoop();
    run.mental = 100;
    run.score = 0;
    run.combo = 0;
    run.maxCombo = 0;
    run.perfects = 0;
    run.goods = 0;
    run.misses = 0;
    run.skillCounts = [0, 0, 0];
    run.waveIndex = 0;
    run.active = true;
    run.paused = false;
    run.phase = 'idle';
    run.lastNagText = '';
    clearReply();
    dom.effect.textContent = '';
    dom.effect.className = '';
    dom.combo.textContent = '';
    dom.room.classList.remove('shake', 'hit', 'perfect');
    updateHud();
  }

  function updateHud() {
    if (run.mode === 'stage') {
      dom.stage.innerHTML = `<b>${run.stageId}단계</b> ${run.stageCfg.name}`;
      dom.progress.textContent = `${Math.min(run.waveIndex, run.totalWaves)} / ${run.totalWaves}`;
    } else {
      dom.stage.innerHTML = `<b>∞ 무한 명절</b> 생존전`;
      dom.progress.textContent = `생존 ${Math.max(0, run.waveIndex - 1)} · 최고 ${Math.max(save.endlessBest, run.waveIndex - 1)}`;
    }
    const m = Math.max(0, Math.min(100, Math.round(run.mental)));
    dom.mentalVal.textContent = String(m);
    dom.mentalBar.style.width = `${m}%`;
    dom.mentalBox.classList.toggle('low', m <= 30);
  }

  function pickWave() {
    const idx = run.waveIndex;
    const isBossStage = run.mode === 'stage' && run.stageCfg.boss;
    const isEndlessDuo = run.mode === 'endless' && idx > 0 && idx % 5 === 0;
    const duo = isBossStage || isEndlessDuo;

    let dur = run.stageCfg.dur;
    let zone = run.stageCfg.zone;
    let dmg = run.stageCfg.dmg;

    if (run.mode === 'endless') {
      const ramp = Math.min(idx - 1, 28);
      dur = Math.max(1060, 1950 - ramp * 32);
      zone = Math.max(20, 30 - Math.floor(ramp / 3));
      dmg = Math.min(22, 16 + Math.floor(ramp / 6));
    } else {
      // Gentle speed-up toward final wave of the stage
      const ratio = run.totalWaves > 1 ? (idx - 1) / (run.totalWaves - 1) : 0;
      dur = Math.round(dur * (1 - ratio * 0.1));
    }

    let nag;
    let castIds;
    let speakerLabel;
    let speakerColor;

    if (duo && (isEndlessDuo || idx >= run.totalWaves - 4 || idx % 2 === 0)) {
      const pool = BOSS_NAGS.filter(n => n.q !== run.lastNagText);
      nag = pool[Math.floor(Math.random() * pool.length)] || BOSS_NAGS[0];
      castIds = [1, 4];
      speakerLabel = '큰아빠·고모부 합동';
      speakerColor = '#d93b2b';
    } else if (duo) {
      const pool = NAGS.filter(n => n.q !== run.lastNagText && (n.r.includes(1) || n.r.includes(4)));
      nag = pool[Math.floor(Math.random() * pool.length)] || NAGS[0];
      castIds = [1, 4];
      const lead = idx % 2 === 1 ? RELATIVES[1] : RELATIVES[4];
      speakerLabel = `${lead.name} (합동 보스)`;
      speakerColor = lead.color;
    } else {
      const allowed = run.stageCfg.cast;
      const matching = NAGS.filter(n => n.q !== run.lastNagText && n.r.some(r => allowed.includes(r)));
      const pool = matching.length ? matching : NAGS;
      nag = pool[Math.floor(Math.random() * pool.length)];
      const validRel = nag.r.filter(r => allowed.includes(r));
      const relId = validRel.length
        ? validRel[Math.floor(Math.random() * validRel.length)]
        : allowed[Math.floor(Math.random() * allowed.length)];
      const rel = RELATIVES[relId];
      castIds = [relId];
      speakerLabel = rel.name;
      speakerColor = rel.color;
    }

    run.lastNagText = nag.q;

    // Slight center variation after Stage 4 for rhythmic freshness
    let center = 56;
    if (run.mode === 'endless' || run.stageId >= 5) {
      const offsets = [-8, -4, 0, 5, 9];
      center = 56 + offsets[(idx + Math.floor(Math.random() * offsets.length)) % offsets.length];
    }

    return {
      q: nag.q,
      skillId: nag.s,
      castIds,
      speakerLabel,
      speakerColor,
      isBoss: duo,
      dur,
      zone,
      center,
      dmg
    };
  }

  function clearReply() {
    if (replyEl) {
      replyEl.remove();
      replyEl = null;
    }
  }

  function showReply(text) {
    clearReply();
    replyEl = document.createElement('div');
    replyEl.className = 'reply';
    replyEl.textContent = `“${text}”`;
    dom.room.appendChild(replyEl);
  }

  function triggerClass(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function nextWave() {
    if (!run.active) return;

    if (run.mode === 'stage' && run.waveIndex >= run.totalWaves) {
      finishRun(true);
      return;
    }

    run.waveIndex += 1;
    clearReply();
    dom.effect.textContent = '';
    dom.effect.className = '';
    const w = pickWave();
    run.currentWave = w;
    run.waveDur = w.dur;
    run.zoneCenter = w.center;
    run.zoneWidth = w.zone;
    run.phase = 'active';
    run.progressPct = 0;
    run.lastTick = performance.now();

    updateHud();

    // Render relative(s)
    dom.cast.innerHTML = Art.castScene(w.castIds, w.isBoss ? 'attack' : 'idle');
    triggerClass(dom.cast, 'pop');

    // Render speech bubble
    dom.talk.classList.toggle('boss', w.isBoss);
    dom.who.textContent = w.speakerLabel;
    dom.who.style.background = w.speakerColor;
    dom.question.textContent = `“${w.q}”`;

    const sk = SKILLS[w.skillId];
    dom.action.className = sk.cls;
    dom.action.innerHTML = `${Art.svg('-38 -38 76 76', Art.icons[sk.id])}<span>${sk.short}</span>`;
    triggerClass(dom.talk, 'pop');

    // Position timing zone
    dom.zone.style.left = `${w.center}%`;
    dom.zone.style.width = `${w.zone}%`;
    dom.marker.style.left = '0%';
    dom.hint.textContent = `박자 맞춰 [${sk.name}] (${sk.keys[0]} / ${sk.keys[1]})`;

    clearInterval(tickTimer);
    tickTimer = setInterval(tick, 16);
  }

  function tick() {
    if (!run.active || run.paused || run.phase !== 'active') return;
    const now = performance.now();
    const dt = Math.max(0, Math.min(60, now - run.lastTick));
    run.lastTick = now;
    run.progressPct = Math.min(100, run.progressPct + (dt / run.waveDur) * 100);
    dom.marker.style.left = `${run.progressPct}%`;

    if (run.progressPct >= 100) {
      resolveWave(-1, 100);
    }
  }

  function handleSkillInput(skillId) {
    if (screen !== 'battle' || !run.active || run.paused || run.phase !== 'active') return;
    const btn = dom.skills.querySelector(`[data-skill="${skillId}"]`);
    if (btn) {
      btn.classList.add('pressed');
      setTimeout(() => btn.classList.remove('pressed'), 120);
    }
    resolveWave(skillId, run.progressPct);
  }

  function resolveWave(chosenSkill, pct) {
    if (run.phase !== 'active') return;
    run.phase = 'resolve';
    clearInterval(tickTimer);
    tickTimer = 0;

    const w = run.currentWave;
    const halfZone = w.zone / 2;
    const perfectHalf = halfZone * 0.44;
    const dist = Math.abs(pct - w.center);

    let outcome = 'miss';
    let label = '';
    let damage = 0;

    if (chosenSkill === -1) {
      outcome = 'timeout';
      label = '잔소리 직격!';
      damage = w.dmg + 2;
    } else if (chosenSkill !== w.skillId) {
      outcome = 'wrong';
      label = '방어 기술 오답!';
      damage = w.dmg;
    } else if (dist <= perfectHalf) {
      outcome = 'perfect';
      label = '팡! 퍼펙트!';
    } else if (dist <= halfZone) {
      outcome = 'good';
      label = '방어 성공!';
    } else {
      outcome = 'timing';
      label = pct < w.center ? '너무 빨랐어!' : '박자가 늦었어!';
      damage = Math.max(10, w.dmg - 2);
    }

    if (outcome === 'perfect' || outcome === 'good') {
      run.combo += 1;
      run.maxCombo = Math.max(run.maxCombo, run.combo);
      run.skillCounts[chosenSkill] += 1;
      const mult = 1 + Math.min(run.combo, 20) * 0.1;

      if (outcome === 'perfect') {
        run.perfects += 1;
        run.score += Math.round(150 * mult);
        if (run.mental < 100) run.mental = Math.min(100, run.mental + 3);
        Sound.perfect(chosenSkill);
        triggerClass(dom.room, 'perfect');
      } else {
        run.goods += 1;
        run.score += Math.round(100 * mult);
        if (run.combo % 5 === 0 && run.mental < 100) {
          run.mental = Math.min(100, run.mental + 4);
        }
        Sound.good(chosenSkill);
      }

      dom.cast.innerHTML = Art.castScene(w.castIds, outcome);
      triggerClass(dom.cast, 'stun');
      triggerClass(dom.zone, 'hit');

      const sk = SKILLS[chosenSkill];
      const reply = sk.replies[Math.floor(Math.random() * sk.replies.length)];
      showReply(reply);

      dom.effect.className = 'show';
      dom.effect.textContent = label;
      triggerClass(dom.effect, 'show');

      if (run.combo >= 2) {
        dom.combo.textContent = `${run.combo} COMBO!`;
        triggerClass(dom.combo, 'bump');
      }
      dom.hint.textContent = outcome === 'perfect' ? '완벽한 반격! 멘탈 +3 회복' : '깔끔하게 넘겼습니다!';
    } else {
      run.misses += 1;
      run.combo = 0;
      run.mental = Math.max(0, run.mental - damage);
      Sound.miss();
      if (run.mental > 0 && run.mental <= 30) {
        setTimeout(() => Sound.warn(), 180);
      }

      dom.cast.innerHTML = Art.castScene(w.castIds, 'miss');
      triggerClass(dom.room, 'shake');
      triggerClass(dom.room, 'hit');
      dom.effect.className = 'miss show';
      dom.effect.textContent = `${label} -${damage}`;
      triggerClass(dom.effect, 'show');
      dom.combo.textContent = '';

      const failReplies = {
        timeout: '어허, 어른 말씀하시는데 대답을 안 해?',
        wrong: '잠깐, 지금 말 돌리는 거니?',
        timing: '어영부영 넘어가려고 하지 마!'
      };
      showReply(failReplies[outcome]);
      dom.hint.textContent = `멘탈 -${damage}! 다음 잔소리에 집중하세요`;
    }

    updateHud();

    const delay = outcome === 'perfect' ? 540 : 620;
    nextWaveTimer = setTimeout(() => {
      if (!run.active) return;
      if (run.mental <= 0) {
        finishRun(false);
      } else {
        nextWave();
      }
    }, delay);
  }

  // --- Finish, Rank & Result Screen ---
  function computeDiagnosis(win) {
    const attempts = Math.max(1, run.perfects + run.goods + run.misses);
    const acc = Math.round(((run.perfects + run.goods) / attempts) * 100);
    const survived = run.mode === 'endless'
      ? Math.max(0, run.waveIndex - (win ? 0 : 1))
      : (win ? run.totalWaves : Math.max(0, run.waveIndex - 1));

    let stars = 0;
    if (run.mode === 'stage' && win) {
      stars = 1;
      if (run.mental >= 60 && acc >= 70) stars = 2;
      if (run.mental >= 80 && acc >= 85) stars = 3;
    }

    let title = '친척집 탈출 시급';
    let prescription = '즉시 안방 이불 속으로 긴급 대피하고, 따뜻한 식혜 2잔을 복용하세요.';

    if (run.mode === 'endless') {
      if (survived >= 20) {
        title = '불멸의 명절 해탈자';
        prescription = '어떤 잔소리도 튕겨내는 경지! 이제 친척들에게 역으로 잔소리해도 됩니다.';
      } else if (survived >= 10) {
        title = '강철멘탈 명절 외교관';
        prescription = '탁월한 화제전환과 미소 유지 능력! 내일도 전 부치기 에이스 예약입니다.';
      } else if (survived >= 5) {
        title = '눈치 100단 서바이버';
        prescription = '무난하게 버텨냈습니다. TV 리모컨을 늘 손 닿는 곳에 두세요.';
      } else {
        title = '멘탈 방전 초보 생존자';
        prescription = '큰아빠와 눈이 마주치기 전에 먼저 귤부터 까서 건네는 훈련이 필요합니다.';
      }
    } else if (win) {
      if (run.stageId === 10 && stars === 3) {
        title = '명절 강철멘탈 전설';
        prescription = '큰아빠·고모부 합동 공격까지 완벽 제압! 대한민국 공식 명절 생존 마스터입니다.';
      } else if (stars === 3) {
        title = '전 부치기 외교관';
        prescription = '완벽한 박자와 센스! 친척들이 오히려 다음 명절을 기다리게 만들었습니다.';
      } else if (stars === 2) {
        title = '눈치 100단 서바이버';
        prescription = '안정적인 멘탈 방어! 웃어넘기기 타이밍만 조금 더 다듬으면 완벽합니다.';
      } else {
        title = '아슬아슬 간신히 생존';
        prescription = '멘탈이 조금 긁혔습니다. 설거지 끝난 뒤 30분 혼자 산책을 처방합니다.';
      }
    }

    const favIdx = run.skillCounts.indexOf(Math.max(...run.skillCounts));
    const favSkill = SKILLS[favIdx] ? SKILLS[favIdx].name : SKILLS[0].name;

    return {
      win,
      mode: run.mode,
      stageId: run.stageId,
      stageName: run.stageCfg.name,
      stars,
      mental: Math.round(run.mental),
      score: run.score,
      maxCombo: run.maxCombo,
      perfects: run.perfects,
      acc,
      survived,
      title,
      prescription,
      favSkill
    };
  }

  function finishRun(win) {
    stopLoop();
    const res = computeDiagnosis(win);
    run.lastResult = res;

    // Save progress
    if (res.mode === 'stage' && win) {
      const idx = res.stageId - 1;
      if (res.stars > save.stars[idx]) save.stars[idx] = res.stars;
      if (res.score > save.scores[idx]) save.scores[idx] = res.score;
      if (res.stageId < 10 && save.unlocked < res.stageId + 1) {
        save.unlocked = res.stageId + 1;
      }
      persistSave();
      Sound.clear();
    } else if (res.mode === 'endless') {
      if (res.survived > save.endlessBest) save.endlessBest = res.survived;
      if (res.score > save.endlessScore) save.endlessScore = res.score;
      persistSave();
      res.survived >= 5 ? Sound.clear() : Sound.fail();
    } else {
      Sound.fail();
    }

    updateHeader();
    renderResult(res);
    showScreen('result');
  }

  function renderResult(res) {
    const goodEnd = res.mode === 'endless' ? res.survived >= 5 : res.win;
    dom.rankpic.innerHTML = Art.rankArt(goodEnd);

    if (res.mode === 'stage') {
      dom.outcome.textContent = res.win
        ? `${res.stageId}단계 · ${res.stageName} 클리어!`
        : `${res.stageId}단계 · ${res.stageName} 멘탈 방전...`;
      dom.grade.innerHTML = starMarkup(res.stars);
    } else {
      dom.outcome.textContent = `무한 명절 · ${res.survived}회 잔소리 방어`;
      dom.grade.innerHTML = `<span class="stars"><b>∞ ${res.survived}회</b></span>`;
    }

    dom.rank.textContent = res.title;
    dom.stats.innerHTML = `
      <span>잔여 멘탈<b>${res.mental}</b></span>
      <span>최대 콤보<b>${res.maxCombo}</b></span>
      <span>정확도<b>${res.acc}%</b></span>
      <span>점수<b>${res.score.toLocaleString()}</b></span>
    `;

    if (res.mode === 'stage' && res.win && res.stageId < 10) {
      dom.nextBtn.hidden = false;
      dom.nextBtn.textContent = `${res.stageId + 1}단계 도전 ›`;
    } else if (res.mode === 'stage' && res.win && res.stageId === 10) {
      dom.nextBtn.hidden = false;
      dom.nextBtn.textContent = '∞ 무한 명절 도전';
    } else {
      dom.nextBtn.hidden = true;
    }
  }

  // --- Popups (Help & Pause) ---
  function openHelp() {
    Sound.click();
    dom.pauseOptions.hidden = true;
    dom.popupOk.textContent = '확인';
    dom.popupContent.innerHTML = `
      <h2>명절 잔소리 방어법</h2>
      <p>친척 말풍선의 <strong>방어 기술</strong>을 보고,<br>노란 리듬 칸에 바늘이 들어올 때 누르세요!</p>
      <div class="tip c0">${Art.svg('-38 -38 76 76', Art.icons[0])}<span><strong>웃어넘기기</strong> (회피)</span><b>A / 1</b></div>
      <div class="tip c1">${Art.svg('-38 -38 76 76', Art.icons[1])}<span><strong>센스 받아치기</strong> (반격)</span><b>S / 2</b></div>
      <div class="tip c2">${Art.svg('-38 -38 76 76', Art.icons[2])}<span><strong>전 부치기·TV</strong> (화제전환)</span><b>D / 3</b></div>
      <p>가운데 <strong>황금 칸</strong>에 맞추면 <b>퍼펙트 반격 + 멘탈 회복!</b></p>
    `;
    dom.popup.showModal();
  }

  function openPause() {
    if (screen !== 'battle' || !run.active || run.paused) return;
    Sound.click();
    run.paused = true;
    clearInterval(tickTimer);
    tickTimer = 0;
    clearTimeout(nextWaveTimer);

    dom.pauseOptions.hidden = false;
    dom.popupOk.textContent = '계속하기';
    const title = run.mode === 'stage' ? `${run.stageId}단계 · ${run.stageCfg.name}` : '무한 명절 모드';
    dom.popupContent.innerHTML = `
      <h2>일시 정지</h2>
      <p>${title}<br>잠시 숨 고르고 다시 방어전에 복귀하세요.</p>
    `;
    dom.popup.showModal();
  }

  function resumeFromPause() {
    if (!run.paused) return;
    run.lastTick = performance.now();
    run.paused = false;
    if (run.phase === 'active') {
      clearInterval(tickTimer);
      tickTimer = setInterval(tick, 16);
    } else if (run.phase === 'resolve') {
      nextWave();
    }
  }

  // --- 1080x1350 Diagnosis Card PNG Export ---
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function svgToImage(svgMarkup) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const encoded = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgMarkup);
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = encoded;
    });
  }

  async function saveDiagnosisPNG() {
    const res = run.lastResult;
    if (!res) return;
    Sound.click();
    setStatus('진단서 PNG(1080×1350) 생성 중...');

    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const font = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif';

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#ffe378');
    bg.addColorStop(1, '#ffb338');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle polka dot pattern
    ctx.fillStyle = 'rgba(209, 98, 38, 0.14)';
    for (let y = 24; y < H; y += 34) {
      for (let x = 24; x < W; x += 34) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Main medical chart paper card
    roundRect(ctx, 48, 48, W - 96, H - 96, 40);
    ctx.fillStyle = '#fff9e4';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#2b2031';
    ctx.stroke();

    // Inner accent frame
    roundRect(ctx, 72, 72, W - 144, H - 144, 28);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#e7c694';
    ctx.stroke();

    // Top badge pill
    roundRect(ctx, 315, 102, 450, 56, 28);
    ctx.fillStyle = '#2b2031';
    ctx.fill();
    ctx.fillStyle = '#ffda60';
    ctx.font = `900 26px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ 밈집 오락실 · 공식 생존 진단서 ✦', W / 2, 131);

    // Main title
    ctx.fillStyle = '#2b2031';
    ctx.font = `900 66px ${font}`;
    ctx.fillText('명절 멘탈 생존 진단서', W / 2, 224);

    // Subtitle + date
    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    const subLabel = res.mode === 'stage'
      ? `${res.stageId}단계 · ${res.stageName}  |  발급일 ${dateStr}`
      : `무한 명절 서바이벌 (${res.survived}회 방어)  |  발급일 ${dateStr}`;
    ctx.fillStyle = '#7a3f34';
    ctx.font = `800 28px ${font}`;
    ctx.fillText(subLabel, W / 2, 282);

    // Illustration panel
    roundRect(ctx, 110, 322, 860, 330, 30);
    const panelBg = ctx.createLinearGradient(110, 322, 970, 652);
    panelBg.addColorStop(0, '#ffe89c');
    panelBg.addColorStop(1, '#ffc857');
    ctx.fillStyle = panelBg;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#2b2031';
    ctx.stroke();

    const goodEnd = res.mode === 'endless' ? res.survived >= 5 : res.win;
    try {
      const artSvg = Art.rankArt(goodEnd).replace('aria-hidden="true"', 'width="320" height="305"');
      const img = await svgToImage(artSvg);
      ctx.drawImage(img, 145, 334, 320, 305);
    } catch {
      // fallback emblem if SVG image fails
      ctx.fillStyle = '#ff5944';
      ctx.beginPath();
      ctx.arc(305, 487, 100, 0, Math.PI * 2);
      ctx.fill();
    }

    // Right side of panel: Rank & Stars
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7a3628';
    ctx.font = `800 28px ${font}`;
    ctx.fillText('최종 진단 등급', 500, 396);

    ctx.fillStyle = '#2b2031';
    ctx.font = `900 50px ${font}`;
    const titleLines = wrapLines(ctx, res.title, 430);
    titleLines.forEach((ln, i) => ctx.fillText(ln, 500, 456 + i * 58));

    // Stars or Endless count
    const starY = 456 + titleLines.length * 58 + 24;
    if (res.mode === 'stage') {
      for (let i = 0; i < 3; i++) {
        ctx.font = `900 66px ${font}`;
        ctx.fillStyle = i < res.stars ? '#ffbf2b' : '#dfcaa0';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#2b2031';
        const sx = 500 + i * 74;
        ctx.strokeText('★', sx, starY);
        ctx.fillText('★', sx, starY);
      }
    } else {
      ctx.font = `900 54px ${font}`;
      ctx.fillStyle = '#ff5944';
      ctx.fillText(`∞ ${res.survived}회 생존`, 500, starY);
    }

    // Stats 2x2 Grid
    const statItems = [
      { k: '잔여 멘탈', v: `${res.mental} / 100`, c: '#ff615f' },
      { k: '최대 콤보', v: `${res.maxCombo} COMBO`, c: '#21bcad' },
      { k: '퍼펙트 · 정확도', v: `${res.perfects}회 (${res.acc}%)`, c: '#ff9f2e' },
      { k: '종합 생존 점수', v: `${res.score.toLocaleString()}점`, c: '#7c73e6' }
    ];

    statItems.forEach((st, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 110 + col * 445;
      const by = 688 + row * 144;
      roundRect(ctx, bx, by, 415, 120, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#2b2031';
      ctx.stroke();

      // Left color stripe
      roundRect(ctx, bx + 14, by + 20, 14, 80, 7);
      ctx.fillStyle = st.c;
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#6f5a64';
      ctx.font = `800 24px ${font}`;
      ctx.fillText(st.k, bx + 46, by + 44);

      ctx.fillStyle = '#2b2031';
      ctx.font = `900 40px ${font}`;
      ctx.fillText(st.v, bx + 46, by + 90);
    });

    // Doctor's Prescription Box
    roundRect(ctx, 110, 990, 860, 196, 26);
    ctx.fillStyle = '#fef1cf';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#2b2031';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#d93b2b';
    ctx.font = `900 28px ${font}`;
    ctx.fillText(`[주치의 처방전] 주력 방어술: ${res.favSkill}`, 148, 1040);

    ctx.fillStyle = '#2b2031';
    ctx.font = `700 30px ${font}`;
    const pLines = wrapLines(ctx, res.prescription, 620);
    pLines.forEach((ln, i) => ctx.fillText(ln, 148, 1094 + i * 44));

    // Official Red Stamp
    ctx.save();
    ctx.translate(868, 1092);
    ctx.rotate(-0.18);
    ctx.strokeStyle = '#d93b2b';
    ctx.fillStyle = 'rgba(217, 59, 43, 0.1)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d93b2b';
    ctx.textAlign = 'center';
    ctx.font = `900 28px ${font}`;
    ctx.fillText(goodEnd ? '생존' : '방전', 0, -14);
    ctx.fillText(goodEnd ? '확인' : '경보', 0, 22);
    ctx.restore();

    // Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6f5a64';
    ctx.font = `800 24px ${font}`;
    ctx.fillText('친척집 서바이벌 · 명절 잔소리 방어전 | 밈집 오락실', W / 2, 1244);

    // Download PNG
    const fileName = `명절-멘탈-생존-진단서-${res.mode === 'stage' ? `${res.stageId}단계` : `무한${res.survived}회`}.png`;
    await new Promise(resolve => {
      canvas.toBlob(blob => {
        if (!blob) {
          const url = canvas.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          a.remove();
          resolve();
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        resolve();
      }, 'image/png');
    });

    setStatus('진단서 PNG(1080×1350)가 저장되었습니다!');
  }

  // --- Event Binding ---
  function bindEvents() {
    dom.sound.addEventListener('click', () => {
      save.muted = !save.muted;
      persistSave();
      renderSoundIcon();
      if (!save.muted) Sound.click();
      setStatus(save.muted ? '효과음을 껐습니다.' : '효과음을 켰습니다.');
    });

    dom.help.addEventListener('click', openHelp);
    dom.pause.addEventListener('click', openPause);

    dom.popupOk.addEventListener('click', () => {
      Sound.click();
      dom.popup.close();
      if (run.paused) resumeFromPause();
    });

    dom.popup.addEventListener('cancel', e => {
      e.preventDefault();
      dom.popup.close();
      if (run.paused) resumeFromPause();
    });

    dom.againBtn.addEventListener('click', () => {
      Sound.click();
      dom.popup.close();
      if (run.mode === 'stage') startStage(run.stageId);
      else startEndless();
    });

    dom.leaveBtn.addEventListener('click', () => {
      Sound.click();
      dom.popup.close();
      showScreen('home');
    });

    dom.start.addEventListener('click', () => {
      Sound.click();
      const allCleared = save.stars.every(s => s > 0);
      startStage(allCleared ? 10 : Math.min(10, save.unlocked));
    });

    dom.levels.addEventListener('click', () => {
      Sound.click();
      showScreen('map');
    });

    dom.endless.addEventListener('click', () => {
      Sound.click();
      startEndless();
    });

    dom.mapBack.addEventListener('click', () => {
      Sound.click();
      showScreen('home');
    });

    dom.tiles.addEventListener('click', e => {
      const btn = e.target.closest('.tile');
      if (!btn || btn.disabled) return;
      Sound.click();
      startStage(Number(btn.dataset.stage));
    });

    dom.infinite.addEventListener('click', () => {
      Sound.click();
      startEndless();
    });

    // Zero-latency touch/pointer handling for the 3 defense buttons
    let lastPointerFire = 0;
    dom.skills.addEventListener('pointerdown', e => {
      const btn = e.target.closest('.skill');
      if (!btn) return;
      e.preventDefault();
      lastPointerFire = performance.now();
      handleSkillInput(Number(btn.dataset.skill));
    });

    // Keyboard activation fallback if button receives synthetic click
    dom.skills.addEventListener('click', e => {
      const btn = e.target.closest('.skill');
      if (!btn) return;
      if (performance.now() - lastPointerFire < 350) return;
      handleSkillInput(Number(btn.dataset.skill));
    });

    dom.saveBtn.addEventListener('click', () => {
      saveDiagnosisPNG().catch(() => setStatus('진단서 저장 중 오류가 발생했습니다.'));
    });

    dom.nextBtn.addEventListener('click', () => {
      Sound.click();
      if (run.mode === 'stage' && run.stageId < 10) {
        startStage(run.stageId + 1);
      } else {
        startEndless();
      }
    });

    dom.retryBtn.addEventListener('click', () => {
      Sound.click();
      if (run.mode === 'stage') startStage(run.stageId);
      else startEndless();
    });

    dom.selectBtn.addEventListener('click', () => {
      Sound.click();
      showScreen('map');
    });

    dom.homeBtn.addEventListener('click', () => {
      Sound.click();
      showScreen('home');
    });

    window.addEventListener('keydown', e => {
      if (dom.popup.open) {
        if (e.key === 'Escape' || e.key === 'Enter') {
          e.preventDefault();
          dom.popup.close();
          if (run.paused) resumeFromPause();
        }
        return;
      }

      if (screen === 'battle') {
        const k = e.key.toLowerCase();
        if (k === 'a' || k === '1') {
          e.preventDefault();
          handleSkillInput(0);
        } else if (k === 's' || k === '2') {
          e.preventDefault();
          handleSkillInput(1);
        } else if (k === 'd' || k === '3') {
          e.preventDefault();
          handleSkillInput(2);
        } else if (k === 'escape' || k === 'p') {
          e.preventDefault();
          openPause();
        }
      } else if (screen === 'result' && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        dom.retryBtn.click();
      }
    });
  }

  initUI();
})();
