(() => {
  'use strict';

  const SAVE_KEY = 'cat_cafe_butler_v1';

  const ICON = {
    latte: 0,
    berry: 1,
    matcha: 2,
    treat: 3,
    brush: 4,
    toy: 5,
    pot: 6,
    star: 7,
    heart: 8,
    soundOn: 9,
    soundOff: 10,
    cert: 11,
    map: 12,
    endless: 13,
    play: 14,
    pause: 15,
    lock: 16,
    clock: 17,
    paw: 18,
    home: 19,
    retry: 20,
    save: 21
  };

  const TOOLS = [
    { id: 'latte',  label: '라테', icon: ICON.latte,  kind: 'drink', key: '1' },
    { id: 'berry',  label: '딸기', icon: ICON.berry,  kind: 'drink', key: '2' },
    { id: 'matcha', label: '말차', icon: ICON.matcha, kind: 'drink', key: '3' },
    { id: 'treat',  label: '간식', icon: ICON.treat,  kind: 'cat',   key: '4' },
    { id: 'brush',  label: '빗질', icon: ICON.brush,  kind: 'cat',   key: '5' },
    { id: 'toy',    label: '놀이', icon: ICON.toy,    kind: 'cat',   key: '6' }
  ];

  const TOOL_BY_ID = Object.fromEntries(TOOLS.map(t => [t.id, t]));
  const NEED_LABEL = {
    latte: '라테',
    berry: '딸기라테',
    matcha: '말차라테',
    treat: '간식',
    brush: '빗질',
    toy: '장난감 놀이',
    pot: '화분 저지'
  };

  const CATS = [
    { id: 0, name: '치즈', sprite: 0, fav: 'treat', key: 'A' },
    { id: 1, name: '우유', sprite: 1, fav: 'brush', key: 'S' },
    { id: 2, name: '깜이', sprite: 2, fav: 'toy',   key: 'D' },
    { id: 3, name: '구름', sprite: 3, fav: 'treat', key: 'Z' },
    { id: 4, name: '모카', sprite: 4, fav: 'brush', key: 'X' },
    { id: 5, name: '삼색', sprite: 5, fav: 'pot',   key: 'C' }
  ];

  const TABLE_KEYS = ['Q', 'W', 'E', 'R'];

  const STAGES = [
    {
      num: 1,
      title: '첫 오픈, 설레는 아침',
      desc: '손님을 자리로 안내하고 라테와 간식·빗질부터 익혀요.',
      duration: 50,
      goalGuests: 3,
      goalCats: 3,
      drinks: ['latte'],
      cares: ['treat', 'brush'],
      potChance: 0,
      guestInterval: [4.2, 6.2],
      catInterval: [4.2, 6.4],
      waitPatience: 16,
      orderPatience: 19,
      catPatience: 17,
      potPatience: 10,
      maxCatNeeds: 2
    },
    {
      num: 2,
      title: '장난꾸러기 깨어나다',
      desc: '딸기라테와 실타래 장난감이 새로 열렸어요!',
      duration: 54,
      goalGuests: 4,
      goalCats: 4,
      drinks: ['latte', 'berry'],
      cares: ['treat', 'brush', 'toy'],
      potChance: 0,
      guestInterval: [3.8, 5.8],
      catInterval: [3.8, 5.8],
      waitPatience: 15,
      orderPatience: 18,
      catPatience: 16,
      potPatience: 10,
      maxCatNeeds: 2
    },
    {
      num: 3,
      title: '화분은 건드리지 마!',
      desc: '냥이가 화분을 밀려 하면 도구 없이 바로 눌러 저지하세요!',
      duration: 56,
      goalGuests: 4,
      goalCats: 5,
      drinks: ['latte', 'berry'],
      cares: ['treat', 'brush', 'toy'],
      potChance: 0.32,
      guestInterval: [3.8, 5.6],
      catInterval: [3.4, 5.3],
      waitPatience: 15,
      orderPatience: 18,
      catPatience: 15.5,
      potPatience: 9.5,
      maxCatNeeds: 2
    },
    {
      num: 4,
      title: '말차 향기 가득한 오후',
      desc: '말차라테가 추가되어 세 가지 음료가 모두 열렸어요.',
      duration: 60,
      goalGuests: 5,
      goalCats: 5,
      drinks: ['latte', 'berry', 'matcha'],
      cares: ['treat', 'brush', 'toy'],
      potChance: 0.25,
      guestInterval: [3.4, 5.2],
      catInterval: [3.3, 5.2],
      waitPatience: 14.5,
      orderPatience: 17.5,
      catPatience: 15,
      potPatience: 9,
      maxCatNeeds: 3
    },
    {
      num: 5,
      title: '점심시간 손님 러시',
      desc: '단골 손님들이 몰려와요. 빈 자리가 비지 않게 안내해요.',
      duration: 62,
      goalGuests: 6,
      goalCats: 6,
      drinks: ['latte', 'berry', 'matcha'],
      cares: ['treat', 'brush', 'toy'],
      potChance: 0.28,
      guestInterval: [2.8, 4.6],
      catInterval: [3.1, 4.9],
      waitPatience: 13.5,
      orderPatience: 16.5,
      catPatience: 14.5,
      potPatience: 8.8,
      maxCatNeeds: 3
    },
    {
      num: 6,
      title: '여섯 냥이 간식 쟁탈전',
      desc: '냥이들의 요구가 더 잦아져요. 리듬을 타며 돌봐요.',
      duration: 64,
      goalGuests: 6,
      goalCats: 7,
      drinks: ['latte', 'berry', 'matcha'],
      cares: ['treat', 'brush', 'toy'],
      potChance: 0.3,
      guestInterval: [2.9, 4.6],
      catInterval: [2.6, 4.4],
      waitPatience: 13.5,
      orderPatience: 16,
      catPatience: 13.8,
      potPatience: 8.5,
      maxCatNeeds: 3
    },
    {
      num: 7,
      title: '화분 수비대 긴급 출동',
      desc: '삼색이와 깜이가 유난히 화분을 노려요. 눈을 떼지 마세요!',
      duration: 66,
      goalGuests: 7,
      goalCats: 8,
      drinks: ['latte', 'berry', 'matcha'],
      cares: ['treat', 'brush', 'toy'],
      potChance: 0.42,
      guestInterval: [2.7, 4.3],
      catInterval: [2.4, 4.1],
      waitPatience: 13,
      orderPatience: 15.5,
      catPatience: 13.5,
      potPatience: 8.0,
      maxCatNeeds: 3
    },
    {
      num: 8,
      title: '주말 만석 대행진',
      desc: '음료 주문과 냥이 돌봄이 동시에 쏟아지는 바쁜 주말!',
      duration: 68,
      goalGuests: 8,
      goalCats: 8,
      drinks: ['latte', 'berry', 'matcha'],
      cares: ['treat', 'brush', 'toy'],
      potChance: 0.34,
      guestInterval: [2.4, 3.9],
      catInterval: [2.4, 3.9],
      waitPatience: 12.5,
      orderPatience: 15,
      catPatience: 13,
      potPatience: 7.8,
      maxCatNeeds: 4
    },
    {
      num: 9,
      title: '냥이들의 합동 작전',
      desc: '여섯 마리가 번갈아 애교와 장난을 쳐요. 침착하게 대응해요.',
      duration: 70,
      goalGuests: 8,
      goalCats: 9,
      drinks: ['latte', 'berry', 'matcha'],
      cares: ['treat', 'brush', 'toy'],
      potChance: 0.38,
      guestInterval: [2.3, 3.7],
      catInterval: [2.1, 3.6],
      waitPatience: 12,
      orderPatience: 14.5,
      catPatience: 12.5,
      potPatience: 7.5,
      maxCatNeeds: 4
    },
    {
      num: 10,
      title: '전설의 수석 집사 시험',
      desc: '열흘의 마지막 영업! 통과하면 무한 영업과 임명장이 열려요.',
      duration: 74,
      goalGuests: 9,
      goalCats: 10,
      drinks: ['latte', 'berry', 'matcha'],
      cares: ['treat', 'brush', 'toy'],
      potChance: 0.4,
      guestInterval: [2.1, 3.5],
      catInterval: [2.0, 3.4],
      waitPatience: 11.8,
      orderPatience: 14,
      catPatience: 12.2,
      potPatience: 7.3,
      maxCatNeeds: 4
    }
  ];

  // ---------- Storage ----------
  function defaultSave() {
    return {
      stars: Array(10).fill(0),
      unlocked: 1,
      endlessUnlocked: false,
      bestEndless: { score: 0, time: 0, served: 0, cared: 0 },
      butlerName: '수석 집사',
      muted: false
    };
  }

  function loadSave() {
    const base = defaultSave();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.stars)) {
        for (let i = 0; i < 10; i++) {
          const v = Number(parsed.stars[i]) || 0;
          base.stars[i] = Math.max(0, Math.min(3, Math.floor(v)));
        }
      }
      base.unlocked = Math.max(1, Math.min(10, Number(parsed.unlocked) || 1));
      base.endlessUnlocked = Boolean(parsed.endlessUnlocked) || base.stars[9] > 0;
      if (parsed.bestEndless && typeof parsed.bestEndless === 'object') {
        base.bestEndless = {
          score: Math.max(0, Number(parsed.bestEndless.score) || 0),
          time: Math.max(0, Number(parsed.bestEndless.time) || 0),
          served: Math.max(0, Number(parsed.bestEndless.served) || 0),
          cared: Math.max(0, Number(parsed.bestEndless.cared) || 0)
        };
      }
      if (typeof parsed.butlerName === 'string' && parsed.butlerName.trim()) {
        base.butlerName = parsed.butlerName.trim().slice(0, 14);
      }
      base.muted = Boolean(parsed.muted);
    } catch (_) {
      // Ignore storage failures
    }
    return base;
  }

  let save = loadSave();

  function persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (_) {
      // Ignore quota/private mode errors
    }
  }

  function totalStars() {
    return save.stars.reduce((a, b) => a + b, 0);
  }

  function clearedCount() {
    return save.stars.filter(s => s > 0).length;
  }

  function nextPlayableStage() {
    for (let i = 0; i < 10; i++) {
      if (save.stars[i] === 0 && i + 1 <= save.unlocked) return i + 1;
    }
    return save.unlocked;
  }

  // ---------- Web Audio SFX ----------
  const AudioFX = (() => {
    let ctx = null;

    function ensure() {
      if (save.muted) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          ctx = new AC();
        } catch (_) {
          return null;
        }
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, dur, type = 'sine', vol = 0.12, delay = 0, slideTo = null) {
      const c = ensure();
      if (!c) return;
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.02, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    return {
      click() {
        tone(520, 0.055, 'triangle', 0.08, 0, 620);
      },
      bell() {
        tone(988, 0.22, 'sine', 0.11, 0);
        tone(1319, 0.32, 'sine', 0.11, 0.09);
        tone(1976, 0.24, 'triangle', 0.04, 0.09);
      },
      serve() {
        tone(587, 0.09, 'triangle', 0.11, 0);
        tone(784, 0.09, 'triangle', 0.11, 0.06);
        tone(1047, 0.16, 'sine', 0.12, 0.12);
      },
      meow(pitch = 1) {
        const c = ensure();
        if (!c) return;
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520 * pitch, now);
        osc.frequency.exponentialRampToValueAtTime(840 * pitch, now + 0.09);
        osc.frequency.exponentialRampToValueAtTime(470 * pitch, now + 0.28);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.32);
      },
      purr() {
        tone(660, 0.08, 'sine', 0.09, 0, 790);
        tone(880, 0.12, 'triangle', 0.1, 0.07, 1020);
      },
      potAlert() {
        tone(420, 0.07, 'square', 0.06, 0, 340);
        tone(540, 0.08, 'square', 0.06, 0.09, 460);
      },
      potSave() {
        tone(740, 0.07, 'triangle', 0.12, 0, 1180);
        tone(1180, 0.15, 'sine', 0.12, 0.07, 1480);
      },
      wrong() {
        tone(220, 0.13, 'sawtooth', 0.06, 0, 170);
      },
      miss() {
        tone(340, 0.14, 'sawtooth', 0.08, 0, 230);
        tone(220, 0.22, 'triangle', 0.1, 0.12, 140);
      },
      win() {
        const notes = [523, 659, 784, 1047, 1319];
        notes.forEach((f, i) => tone(f, i === 4 ? 0.32 : 0.12, 'triangle', 0.12, i * 0.085));
      },
      lose() {
        tone(440, 0.16, 'triangle', 0.1, 0, 392);
        tone(392, 0.16, 'triangle', 0.1, 0.16, 330);
        tone(330, 0.32, 'triangle', 0.11, 0.32, 262);
      }
    };
  })();

  // ---------- Sprite & Markup Helpers ----------
  function iconHTML(idx, cls = '') {
    const col = idx % 16;
    const row = 4 + Math.floor(idx / 16);
    const x = ((col / 15) * 100).toFixed(4);
    const y = ((row / 7) * 100).toFixed(4);
    return `<span class="icon${cls ? ' ' + cls : ''}" style="--x:${x}%;--y:${y}%" aria-hidden="true"></span>`;
  }

  function actorHTML(idx, cls = '') {
    const col = idx % 8;
    const row = Math.floor(idx / 8);
    const x = ((col / 7) * 100).toFixed(4);
    const y = ((row / 3) * 100).toFixed(4);
    return `<span class="actor${cls ? ' ' + cls : ''}" style="--x:${x}%;--y:${y}%" aria-hidden="true"></span>`;
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, ch => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  // ---------- DOM Refs ----------
  const $home = document.getElementById('home');
  const $work = document.getElementById('work');
  const $total = document.getElementById('total');
  const $start = document.getElementById('start');
  const $levels = document.getElementById('levels');
  const $endless = document.getElementById('endless');
  const $shift = document.getElementById('shift');
  const $clock = document.getElementById('clock');
  const $lives = document.getElementById('lives');
  const $goals = document.getElementById('goals');
  const $tables = document.getElementById('tables');
  const $cats = document.getElementById('cats');
  const $tip = document.getElementById('tip');
  const $tools = document.getElementById('tools');
  const $panel = document.getElementById('panel');
  const $sheet = document.getElementById('sheet');

  // ---------- Game State ----------
  let game = null;
  let rafId = 0;
  let lastFrame = 0;
  let lastAwardCanvas = null;

  function renderSoundButtons() {
    const icon = save.muted ? iconHTML(ICON.soundOff) : iconHTML(ICON.soundOn);
    const label = save.muted ? '소리 켜기' : '소리 끄기';
    document.querySelectorAll('.sound').forEach(btn => {
      btn.innerHTML = icon;
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', String(save.muted));
    });
  }

  function renderHome() {
    $home.hidden = false;
    $work.hidden = true;
    const stars = totalStars();
    $total.innerHTML = `${iconHTML(ICON.star)} ${stars}/30`;

    const nextStage = nextPlayableStage();
    const startLabel = clearedCount() === 0
      ? '1일차 영업 시작'
      : (clearedCount() === 10 ? '10일차 다시 도전' : `${nextStage}일차 이어서`);
    $start.innerHTML = `${iconHTML(ICON.play)} ${startLabel}`;
    $levels.innerHTML = `${iconHTML(ICON.map)} 단계 선택`;
    $endless.innerHTML = save.endlessUnlocked
      ? `${iconHTML(ICON.endless)} 무한 영업`
      : `${iconHTML(ICON.lock)} 무한 영업`;
    renderSoundButtons();
  }

  // ---------- Build Static Playfield Slots ----------
  let tableEls = [];
  let catEls = [];
  let toolEls = [];

  function initPlayfieldDOM() {
    $tables.innerHTML = '';
    tableEls = [];
    for (let i = 0; i < 4; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'target';
      btn.dataset.slotType = 'table';
      btn.dataset.slotIndex = String(i);
      btn.innerHTML = `
        <span class="bubble" hidden><span class="b-content"></span><span class="bar"><i></i></span></span>
        <span class="actor-wrap"></span>
        <span class="desk">${i === 0 ? '입구' : `${i}번 자리`}</span>
        <kbd>${TABLE_KEYS[i]}</kbd>
      `;
      $tables.appendChild(btn);
      tableEls.push(btn);
    }

    $cats.innerHTML = '';
    catEls = [];
    for (let i = 0; i < 6; i++) {
      const c = CATS[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'target';
      btn.dataset.slotType = 'cat';
      btn.dataset.slotIndex = String(i);
      btn.innerHTML = `
        <span class="bubble" hidden><span class="b-content"></span><span class="bar"><i></i></span></span>
        ${actorHTML(c.sprite)}
        <span class="cname">${c.name}</span>
        <kbd>${c.key}</kbd>
      `;
      $cats.appendChild(btn);
      catEls.push(btn);
    }

    $tools.innerHTML = '';
    toolEls = [];
    TOOLS.forEach(t => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool';
      btn.dataset.tool = t.id;
      btn.innerHTML = `${iconHTML(t.icon)}<span>${t.label}</span><kbd>${t.key}</kbd>`;
      $tools.appendChild(btn);
      toolEls.push(btn);
    });
  }

  // ---------- Start Stage / Endless ----------
  function createRunState(mode, stageNum = 1) {
    const cfg = mode === 'campaign'
      ? STAGES[stageNum - 1]
      : {
          num: 0,
          title: '무한 영업',
          desc: '하트를 모두 잃을 때까지 최고 기록에 도전하세요!',
          duration: 0,
          goalGuests: 0,
          goalCats: 0,
          drinks: ['latte', 'berry', 'matcha'],
          cares: ['treat', 'brush', 'toy'],
          potChance: 0.32,
          guestInterval: [3.2, 4.8],
          catInterval: [3.0, 4.6],
          waitPatience: 14,
          orderPatience: 16.5,
          catPatience: 15,
          potPatience: 8.5,
          maxCatNeeds: 3
        };

    return {
      mode,
      stageNum,
      cfg,
      running: true,
      paused: false,
      ended: false,
      elapsed: 0,
      timeLeft: cfg.duration,
      lives: 3,
      served: 0,
      cared: 0,
      potsSaved: 0,
      score: 0,
      combo: 0,
      selectedTool: null,
      selectedTarget: null, // { type: 'table'|'cat', index: number }
      nextGuestIn: 0.15,
      nextCatIn: 0.9,
      tables: [
        { guest: null }, // 0 = entrance
        { guest: null },
        { guest: null },
        { guest: null }
      ],
      cats: CATS.map(c => ({
        id: c.id,
        need: null,
        patience: 0,
        maxPatience: 1,
        happyUntil: 0,
        dirty: true
      })),
      tableDirty: [true, true, true, true],
      lastPersonSprite: -1
    };
  }

  function startCampaign(stageNum) {
    closePanel();
    const clamped = Math.max(1, Math.min(10, stageNum));
    game = createRunState('campaign', clamped);
    enterWorkScreen();
    setTip(`${clamped}일차: ${game.cfg.title} — 입구 손님을 빈 자리로 안내하세요!`);
  }

  function startEndless() {
    if (!save.endlessUnlocked) {
      openLockedEndlessDialog();
      return;
    }
    closePanel();
    game = createRunState('endless', 0);
    enterWorkScreen();
    setTip('무한 영업 시작! 손님 서빙과 여섯 냥이 돌봄으로 최고 기록에 도전하세요!');
  }

  function enterWorkScreen() {
    $home.hidden = true;
    $work.hidden = false;
    document.querySelector('header [data-do="pause"]').innerHTML = iconHTML(ICON.pause);
    renderSoundButtons();
    updateToolsUI();
    updateHeaderUI();
    for (let i = 0; i < 4; i++) renderTableSlot(i);
    for (let i = 0; i < 6; i++) renderCatSlot(i);
    startLoop();
  }

  function setTip(text) {
    $tip.textContent = text;
  }

  function spawnFloat(el, text, isBad = false) {
    const tag = document.createElement('span');
    tag.className = isBad ? 'good bad' : 'good';
    tag.textContent = text;
    el.appendChild(tag);
    setTimeout(() => tag.remove(), 800);
  }

  function triggerHappy(catIndex) {
    const btn = catEls[catIndex];
    if (!btn) return;
    btn.classList.remove('happy');
    void btn.offsetWidth;
    btn.classList.add('happy');
    setTimeout(() => btn.classList.remove('happy'), 450);
  }

  // ---------- Header & Tools Rendering ----------
  function updateHeaderUI() {
    if (!game) return;
    if (game.mode === 'campaign') {
      $shift.textContent = `${game.stageNum}일차`;
      $clock.innerHTML = `${iconHTML(ICON.clock)} ${formatTime(game.timeLeft)}`;
      const gDone = game.served >= game.cfg.goalGuests;
      const cDone = game.cared >= game.cfg.goalCats;
      $goals.innerHTML = `
        <span class="${gDone ? 'done' : ''}">${iconHTML(ICON.latte)} 손님 ${game.served}/${game.cfg.goalGuests}</span>
        <span class="${cDone ? 'done' : ''}">${iconHTML(ICON.paw)} 냥이 ${game.cared}/${game.cfg.goalCats}</span>
      `;
    } else {
      const wave = 1 + Math.floor(game.elapsed / 25);
      $shift.textContent = `무한 Lv.${wave}`;
      $clock.innerHTML = `${iconHTML(ICON.clock)} ${formatTime(game.elapsed)}`;
      $goals.innerHTML = `
        <span>${iconHTML(ICON.star)} ${game.score}점</span>
        <span>${iconHTML(ICON.latte)} ${game.served}</span>
        <span>${iconHTML(ICON.paw)} ${game.cared}</span>
      `;
    }

    let hearts = '';
    for (let i = 0; i < 3; i++) {
      hearts += iconHTML(ICON.heart, i >= game.lives ? 'empty' : '');
    }
    $lives.innerHTML = hearts;
    $lives.setAttribute('aria-label', `남은 하트 ${game.lives}개`);
  }

  function updateToolsUI() {
    if (!game) return;
    const allowed = new Set([...game.cfg.drinks, ...game.cfg.cares]);
    toolEls.forEach((btn, idx) => {
      const t = TOOLS[idx];
      const enabled = allowed.has(t.id);
      btn.disabled = !enabled;
      btn.classList.toggle('selected', game.selectedTool === t.id);
      btn.setAttribute('aria-pressed', String(game.selectedTool === t.id));
    });
  }

  // ---------- Slot Rendering (Diff-safe) ----------
  function renderTableSlot(i) {
    if (!game) return;
    const btn = tableEls[i];
    const slot = game.tables[i];
    const bubble = btn.querySelector('.bubble');
    const bContent = btn.querySelector('.b-content');
    const actorWrap = btn.querySelector('.actor-wrap');
    const desk = btn.querySelector('.desk');

    const isSelected = game.selectedTarget && game.selectedTarget.type === 'table' && game.selectedTarget.index === i;
    const waitingAtDoor = Boolean(game.tables[0].guest);
    const isFreeHighlight = i > 0 && !slot.guest && waitingAtDoor;

    btn.classList.toggle('selected', Boolean(isSelected));
    btn.classList.toggle('free', Boolean(isFreeHighlight));

    if (slot.guest) {
      actorWrap.innerHTML = actorHTML(slot.guest.sprite);
      bubble.hidden = false;
      if (i === 0) {
        bContent.innerHTML = `<span>자리!</span>`;
        desk.textContent = '대기 중';
        btn.setAttribute('aria-label', '입구 대기 손님, 눌러서 빈 자리로 안내');
      } else {
        const orderIcon = ICON[slot.guest.order];
        bContent.innerHTML = iconHTML(orderIcon);
        desk.textContent = `${i}번 · ${TOOL_BY_ID[slot.guest.order].label}`;
        btn.setAttribute('aria-label', `${i}번 자리 손님, ${NEED_LABEL[slot.guest.order]} 주문`);
      }
      const ratio = Math.max(0, Math.min(1, slot.guest.patience / slot.guest.maxPatience));
      bubble.querySelector('.bar i').style.transform = `scaleX(${ratio.toFixed(3)})`;
      btn.classList.toggle('danger', ratio < 0.3);
    } else {
      actorWrap.innerHTML = '';
      bubble.hidden = true;
      btn.classList.remove('danger');
      desk.textContent = i === 0 ? '입구' : (isFreeHighlight ? '여기로 안내!' : `${i}번 빈 자리`);
      btn.setAttribute('aria-label', i === 0 ? '입구, 비어 있음' : `${i}번 빈 자리`);
    }
    game.tableDirty[i] = false;
  }

  function renderCatSlot(i) {
    if (!game) return;
    const btn = catEls[i];
    const state = game.cats[i];
    const meta = CATS[i];
    const bubble = btn.querySelector('.bubble');
    const bContent = btn.querySelector('.b-content');

    const isSelected = game.selectedTarget && game.selectedTarget.type === 'cat' && game.selectedTarget.index === i;
    btn.classList.toggle('selected', Boolean(isSelected));

    if (state.need) {
      bubble.hidden = false;
      const isPot = state.need === 'pot';
      btn.classList.toggle('pot-urgent', isPot);
      if (isPot) {
        bContent.innerHTML = `${iconHTML(ICON.pot)}<span class="pot-tag">저지!</span>`;
        btn.setAttribute('aria-label', `${meta.name}가 화분을 밀려 함! 바로 눌러 저지`);
      } else {
        bContent.innerHTML = iconHTML(ICON[state.need]);
        btn.setAttribute('aria-label', `${meta.name}, ${NEED_LABEL[state.need]} 필요`);
      }
      const ratio = Math.max(0, Math.min(1, state.patience / state.maxPatience));
      bubble.querySelector('.bar i').style.transform = `scaleX(${ratio.toFixed(3)})`;
      btn.classList.toggle('danger', ratio < 0.3 || isPot);
    } else {
      bubble.hidden = true;
      btn.classList.remove('danger', 'pot-urgent');
      btn.setAttribute('aria-label', `${meta.name}, 편안히 쉬는 중`);
    }
    state.dirty = false;
  }

  function updateBarsFast() {
    if (!game) return;
    for (let i = 0; i < 4; i++) {
      const g = game.tables[i].guest;
      if (!g) continue;
      const ratio = Math.max(0, Math.min(1, g.patience / g.maxPatience));
      const btn = tableEls[i];
      btn.querySelector('.bar i').style.transform = `scaleX(${ratio.toFixed(3)})`;
      btn.classList.toggle('danger', ratio < 0.3);
    }
    for (let i = 0; i < 6; i++) {
      const c = game.cats[i];
      if (!c.need) continue;
      const ratio = Math.max(0, Math.min(1, c.patience / c.maxPatience));
      const btn = catEls[i];
      btn.querySelector('.bar i').style.transform = `scaleX(${ratio.toFixed(3)})`;
      btn.classList.toggle('danger', ratio < 0.3 || c.need === 'pot');
    }
  }

  // ---------- Spawning & Difficulty ----------
  function endlessDifficulty() {
    const wave = Math.floor(game.elapsed / 25);
    const factor = Math.pow(0.92, Math.min(wave, 8));
    return {
      guestMin: Math.max(1.5, 3.1 * factor),
      guestMax: Math.max(2.5, 4.7 * factor),
      catMin: Math.max(1.4, 2.9 * factor),
      catMax: Math.max(2.3, 4.5 * factor),
      waitPatience: Math.max(8.5, 14 - wave * 0.65),
      orderPatience: Math.max(10, 16.5 - wave * 0.7),
      catPatience: Math.max(9.5, 15 - wave * 0.6),
      potPatience: Math.max(5.5, 8.5 - wave * 0.35),
      potChance: Math.min(0.45, 0.28 + wave * 0.03),
      maxCatNeeds: Math.min(5, 3 + Math.floor(wave / 2))
    };
  }

  function spawnGuest() {
    if (game.tables[0].guest) return;
    const hasFreeTable = game.tables.slice(1).some(t => !t.guest);
    if (!hasFreeTable) {
      // Wait briefly until a seat frees up
      game.nextGuestIn = 1.1;
      return;
    }

    let sprite = 8 + Math.floor(Math.random() * 6);
    if (sprite === game.lastPersonSprite) {
      sprite = 8 + ((sprite - 8 + 1 + Math.floor(Math.random() * 4)) % 6);
    }
    game.lastPersonSprite = sprite;

    const waitMax = game.mode === 'endless' ? endlessDifficulty().waitPatience : game.cfg.waitPatience;
    game.tables[0].guest = {
      sprite,
      order: null,
      patience: waitMax,
      maxPatience: waitMax
    };
    AudioFX.bell();
    for (let i = 0; i < 4; i++) game.tableDirty[i] = true;
  }

  function spawnCatNeed() {
    const activeCount = game.cats.filter(c => c.need !== null).length;
    const maxNeeds = game.mode === 'endless' ? endlessDifficulty().maxCatNeeds : game.cfg.maxCatNeeds;
    if (activeCount >= maxNeeds) return;

    const idleCats = game.cats.filter(c => c.need === null);
    if (idleCats.length === 0) return;

    const chosen = pick(idleCats);
    const meta = CATS[chosen.id];
    const potChance = game.mode === 'endless' ? endlessDifficulty().potChance : game.cfg.potChance;
    const cares = game.cfg.cares;

    let need;
    const effectivePotChance = meta.fav === 'pot' ? Math.min(0.62, potChance * 1.4) : potChance;
    if (potChance > 0 && Math.random() < effectivePotChance) {
      need = 'pot';
    } else if (cares.includes(meta.fav) && Math.random() < 0.48) {
      need = meta.fav;
    } else {
      need = pick(cares);
    }

    const maxP = need === 'pot'
      ? (game.mode === 'endless' ? endlessDifficulty().potPatience : game.cfg.potPatience)
      : (game.mode === 'endless' ? endlessDifficulty().catPatience : game.cfg.catPatience);

    chosen.need = need;
    chosen.patience = maxP;
    chosen.maxPatience = maxP;
    chosen.dirty = true;

    if (need === 'pot') {
      AudioFX.potAlert();
      setTip(`앗! ${meta.name}이(가) 화분을 밀려 해요! ${meta.name}을(를) 바로 눌러 저지하세요!`);
    } else {
      AudioFX.meow(0.88 + chosen.id * 0.06);
    }
  }

  // ---------- Player Actions ----------
  function clearSelection() {
    const prevTarget = game.selectedTarget;
    game.selectedTool = null;
    game.selectedTarget = null;
    updateToolsUI();
    if (prevTarget) {
      if (prevTarget.type === 'table') game.tableDirty[prevTarget.index] = true;
      else game.cats[prevTarget.index].dirty = true;
    }
  }

  function seatWaitingGuest(tableIndex) {
    const guest = game.tables[0].guest;
    if (!guest || tableIndex < 1 || tableIndex > 3 || game.tables[tableIndex].guest) return false;

    const order = pick(game.cfg.drinks);
    const orderMax = game.mode === 'endless' ? endlessDifficulty().orderPatience : game.cfg.orderPatience;
    game.tables[tableIndex].guest = {
      sprite: guest.sprite,
      order,
      patience: orderMax,
      maxPatience: orderMax
    };
    game.tables[0].guest = null;
    game.selectedTarget = null;
    AudioFX.bell();
    spawnFloat(tableEls[tableIndex], `${TOOL_BY_ID[order].label} 주문!`);
    setTip(`${tableIndex}번 손님이 ${NEED_LABEL[order]}을(를) 주문했어요!`);
    for (let i = 0; i < 4; i++) game.tableDirty[i] = true;
    return true;
  }

  function serveTable(tableIndex, toolId) {
    const slot = game.tables[tableIndex];
    if (!slot || !slot.guest) return;
    if (slot.guest.order === toolId) {
      slot.guest = null;
      game.served += 1;
      game.combo += 1;
      const bonus = Math.min(60, (game.combo - 1) * 10);
      game.score += 100 + bonus;
      clearSelection();
      AudioFX.serve();
      spawnFloat(tableEls[tableIndex], bonus > 0 ? `서빙 +${100 + bonus}` : '감사해요!');
      setTip(`${TOOL_BY_ID[toolId].label} 서빙 완료! (연속 ${game.combo}콤보)`);
      for (let i = 0; i < 4; i++) game.tableDirty[i] = true;
      updateHeaderUI();
      checkCampaignGoalWin();
    } else {
      AudioFX.wrong();
      spawnFloat(tableEls[tableIndex], '다른 메뉴!', true);
      setTip(`${tableIndex}번 손님은 ${NEED_LABEL[slot.guest.order]}을(를) 기다려요!`);
    }
  }

  function careCat(catIndex, toolId) {
    const cat = game.cats[catIndex];
    const meta = CATS[catIndex];
    if (!cat || !cat.need) return;

    if (cat.need === 'pot') {
      cat.need = null;
      cat.dirty = true;
      game.cared += 1;
      game.potsSaved += 1;
      game.combo += 1;
      const bonus = Math.min(60, (game.combo - 1) * 10);
      game.score += 120 + bonus;
      if (game.selectedTarget && game.selectedTarget.type === 'cat' && game.selectedTarget.index === catIndex) {
        game.selectedTarget = null;
      }
      AudioFX.potSave();
      triggerHappy(catIndex);
      spawnFloat(catEls[catIndex], '화분 사수!');
      setTip(`휴! ${meta.name}의 화분 밀기를 멋지게 막아냈어요!`);
      updateHeaderUI();
      checkCampaignGoalWin();
      return;
    }

    if (cat.need === toolId) {
      cat.need = null;
      cat.dirty = true;
      game.cared += 1;
      game.combo += 1;
      const bonus = Math.min(60, (game.combo - 1) * 10);
      game.score += 80 + bonus;
      clearSelection();
      AudioFX.purr();
      triggerHappy(catIndex);
      spawnFloat(catEls[catIndex], '골골~ 행복!');
      setTip(`${meta.name}이(가) ${NEED_LABEL[toolId]}에 만족했어요!`);
      updateHeaderUI();
      checkCampaignGoalWin();
    } else {
      AudioFX.wrong();
      spawnFloat(catEls[catIndex], '다른 돌봄!', true);
      setTip(`${meta.name}은(는) ${NEED_LABEL[cat.need]}을(를) 원해요!`);
    }
  }

  function handleTableClick(index) {
    if (!game || !game.running || game.paused || game.ended) return;

    if (index === 0) {
      if (!game.tables[0].guest) {
        AudioFX.click();
        setTip('입구가 비어 있어요. 곧 새 손님이 찾아올 거예요!');
        return;
      }
      // If entrance is already selected, auto-seat into first empty table
      if (game.selectedTarget && game.selectedTarget.type === 'table' && game.selectedTarget.index === 0) {
        const freeIdx = [1, 2, 3].find(i => !game.tables[i].guest);
        if (freeIdx) {
          seatWaitingGuest(freeIdx);
          return;
        }
      }
      clearSelection();
      game.selectedTarget = { type: 'table', index: 0 };
      game.tableDirty[0] = true;
      AudioFX.click();
      setTip('빈 자리를 눌러 손님을 안내하세요!');
      return;
    }

    // Table 1..3
    const slot = game.tables[index];
    if (!slot.guest) {
      if (game.tables[0].guest) {
        seatWaitingGuest(index);
      } else {
        AudioFX.click();
        setTip(`${index}번 자리는 비어 있어요.`);
      }
      return;
    }

    // Seated guest exists
    if (game.selectedTool && TOOL_BY_ID[game.selectedTool].kind === 'drink') {
      serveTable(index, game.selectedTool);
      return;
    }

    clearSelection();
    game.selectedTarget = { type: 'table', index };
    game.tableDirty[index] = true;
    AudioFX.click();
    setTip(`${index}번 손님 선택! 아래에서 ${NEED_LABEL[slot.guest.order]} 버튼을 누르세요.`);
  }

  function handleCatClick(index) {
    if (!game || !game.running || game.paused || game.ended) return;
    const cat = game.cats[index];
    const meta = CATS[index];

    if (cat.need === 'pot') {
      careCat(index, 'pot');
      return;
    }

    if (!cat.need) {
      AudioFX.meow(1.0 + index * 0.05);
      triggerHappy(index);
      spawnFloat(catEls[index], '야옹~');
      setTip(`${meta.name}이(가) 기분 좋게 눈을 깜빡여요.`);
      return;
    }

    if (game.selectedTool && TOOL_BY_ID[game.selectedTool].kind === 'cat') {
      careCat(index, game.selectedTool);
      return;
    }

    clearSelection();
    game.selectedTarget = { type: 'cat', index };
    cat.dirty = true;
    AudioFX.click();
    setTip(`${meta.name} 선택! 아래에서 ${NEED_LABEL[cat.need]} 버튼을 누르세요.`);
  }

  function handleToolClick(toolId) {
    if (!game || !game.running || game.paused || game.ended) return;
    const tool = TOOL_BY_ID[toolId];
    if (!tool) return;
    const allowed = new Set([...game.cfg.drinks, ...game.cfg.cares]);
    if (!allowed.has(toolId)) return;

    // If a target is already selected, apply immediately when kinds match
    if (game.selectedTarget) {
      if (game.selectedTarget.type === 'table' && game.selectedTarget.index > 0 && tool.kind === 'drink') {
        serveTable(game.selectedTarget.index, toolId);
        return;
      }
      if (game.selectedTarget.type === 'cat' && tool.kind === 'cat') {
        const cat = game.cats[game.selectedTarget.index];
        if (cat && cat.need) {
          careCat(game.selectedTarget.index, toolId);
          return;
        }
      }
    }

    // Toggle tool selection
    const prevTarget = game.selectedTarget;
    game.selectedTarget = null;
    if (prevTarget) {
      if (prevTarget.type === 'table') game.tableDirty[prevTarget.index] = true;
      else game.cats[prevTarget.index].dirty = true;
    }

    if (game.selectedTool === toolId) {
      game.selectedTool = null;
      AudioFX.click();
      setTip('도구 선택을 해제했어요.');
    } else {
      game.selectedTool = toolId;
      AudioFX.click();
      setTip(
        tool.kind === 'drink'
          ? `${tool.label} 준비 완료! 주문한 손님을 눌러 서빙하세요.`
          : `${tool.label} 준비 완료! 원하는 냥이를 눌러 돌봐주세요.`
      );
    }
    updateToolsUI();
  }

  // ---------- Failure / Win Checks ----------
  function loseHeart(reason, targetEl) {
    game.lives = Math.max(0, game.lives - 1);
    game.combo = 0;
    AudioFX.miss();
    if (targetEl) spawnFloat(targetEl, '앗! -♥', true);
    setTip(reason);
    updateHeaderUI();

    if (game.lives <= 0) {
      if (game.mode === 'campaign') {
        finishCampaign(false, '하트가 모두 소진되었어요. 다시 도전해 볼까요?');
      } else {
        finishEndless();
      }
    }
  }

  function checkCampaignGoalWin() {
    if (!game || game.mode !== 'campaign' || game.ended) return;
    if (game.served >= game.cfg.goalGuests && game.cared >= game.cfg.goalCats) {
      finishCampaign(true);
    }
  }

  function finishCampaign(won, failReason = '') {
    if (!game || game.ended) return;
    game.ended = true;
    game.running = false;
    stopLoop();

    if (won) {
      const stars = Math.max(1, Math.min(3, game.lives));
      const idx = game.stageNum - 1;
      const isNewBest = stars > save.stars[idx];
      if (isNewBest) save.stars[idx] = stars;
      if (game.stageNum < 10 && save.unlocked < game.stageNum + 1) {
        save.unlocked = game.stageNum + 1;
      }
      const justUnlockedEndless = game.stageNum === 10 && !save.endlessUnlocked;
      if (game.stageNum === 10) {
        save.endlessUnlocked = true;
      }
      persistSave();
      AudioFX.win();
      openStageClearDialog(stars, justUnlockedEndless);
    } else {
      AudioFX.lose();
      openStageFailDialog(failReason || '영업 시간이 끝나 목표에 조금 못 미쳤어요.');
    }
  }

  function finishEndless() {
    if (!game || game.ended) return;
    game.ended = true;
    game.running = false;
    stopLoop();

    const isBest = game.score > save.bestEndless.score;
    if (isBest) {
      save.bestEndless = {
        score: game.score,
        time: Math.floor(game.elapsed),
        served: game.served,
        cared: game.cared
      };
      persistSave();
    }
    AudioFX.lose();
    openEndlessResultDialog(isBest);
  }

  // ---------- Main Loop ----------
  let beatId = 0;

  function advanceFrame() {
    if (!game || !game.running) return;
    const now = performance.now();
    const rawDt = (now - lastFrame) / 1000;
    if (rawDt < 0.008) return;
    lastFrame = now;
    const dt = Math.min(0.1, Math.max(0, rawDt));
    if (!game.paused && !game.ended && !document.hidden) {
      stepGame(dt);
    }
  }

  function startLoop() {
    stopLoop();
    lastFrame = performance.now();
    rafId = requestAnimationFrame(tick);
    beatId = setInterval(advanceFrame, 50);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (beatId) {
      clearInterval(beatId);
      beatId = 0;
    }
  }

  function tick() {
    if (!game || !game.running) return;
    advanceFrame();
    if (game && game.running) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function stepGame(dt) {
    const prevSec = Math.floor(game.elapsed);
    const prevLeft = Math.ceil(game.timeLeft);
    game.elapsed += dt;

    if (game.mode === 'campaign') {
      game.timeLeft = Math.max(0, game.timeLeft - dt);
      if (Math.ceil(game.timeLeft) !== prevLeft) {
        updateHeaderUI();
      }
      if (game.timeLeft <= 0) {
        if (game.served >= game.cfg.goalGuests && game.cared >= game.cfg.goalCats) {
          finishCampaign(true);
        } else {
          finishCampaign(false, '영업 시간이 종료되었어요! 목표를 조금만 더 채워 보세요.');
        }
        return;
      }
    } else if (Math.floor(game.elapsed) !== prevSec) {
      updateHeaderUI();
    }

    // Spawn pacing + no-dead-air guarantee
    game.nextGuestIn -= dt;
    const anyGuest = game.tables.some(t => t.guest !== null);
    const needMoreGuests = game.mode === 'endless' || game.served < game.cfg.goalGuests;
    if (!anyGuest && needMoreGuests && game.nextGuestIn > 0.7) {
      game.nextGuestIn = 0.7;
    }
    if (game.nextGuestIn <= 0) {
      spawnGuest();
      const [gMin, gMax] = game.mode === 'endless'
        ? [endlessDifficulty().guestMin, endlessDifficulty().guestMax]
        : game.cfg.guestInterval;
      game.nextGuestIn = randRange(gMin, gMax);
    }

    game.nextCatIn -= dt;
    const anyCatNeed = game.cats.some(c => c.need !== null);
    const needMoreCats = game.mode === 'endless' || game.cared < game.cfg.goalCats;
    if (!anyCatNeed && needMoreCats && game.nextCatIn > 0.75) {
      game.nextCatIn = 0.75;
    }
    if (game.nextCatIn <= 0) {
      spawnCatNeed();
      const [cMin, cMax] = game.mode === 'endless'
        ? [endlessDifficulty().catMin, endlessDifficulty().catMax]
        : game.cfg.catInterval;
      game.nextCatIn = randRange(cMin, cMax);
    }

    // Update guest patience
    for (let i = 0; i < 4; i++) {
      const slot = game.tables[i];
      if (!slot.guest) continue;
      slot.guest.patience -= dt;
      if (slot.guest.patience <= 0) {
        slot.guest = null;
        if (game.selectedTarget && game.selectedTarget.type === 'table' && game.selectedTarget.index === i) {
          game.selectedTarget = null;
        }
        for (let k = 0; k < 4; k++) game.tableDirty[k] = true;
        loseHeart(
          i === 0 ? '입구 손님이 오래 기다려 돌아갔어요!' : `${i}번 손님이 음료를 못 받고 떠났어요!`,
          tableEls[i]
        );
        if (game.ended) return;
      }
    }

    // Update cat patience
    for (let i = 0; i < 6; i++) {
      const cat = game.cats[i];
      if (!cat.need) continue;
      cat.patience -= dt;
      if (cat.patience <= 0) {
        const wasPot = cat.need === 'pot';
        cat.need = null;
        cat.dirty = true;
        if (game.selectedTarget && game.selectedTarget.type === 'cat' && game.selectedTarget.index === i) {
          game.selectedTarget = null;
        }
        const meta = CATS[i];
        loseHeart(
          wasPot ? `와장창! ${meta.name}이(가) 화분을 떨어뜨렸어요!` : `${meta.name}이(가) 삐져서 토라졌어요!`,
          catEls[i]
        );
        if (game.ended) return;
      }
    }

    // Flush dirty slots & smooth bar updates
    for (let i = 0; i < 4; i++) {
      if (game.tableDirty[i]) renderTableSlot(i);
    }
    for (let i = 0; i < 6; i++) {
      if (game.cats[i].dirty) renderCatSlot(i);
    }
    updateBarsFast();
  }

  // ---------- Dialogs ----------
  function showPanel(html) {
    $panel.innerHTML = html;
    if (!$panel.open) {
      $panel.showModal();
    }
  }

  function closePanel() {
    if ($panel.open) $panel.close();
  }

  function openHelpDialog() {
    showPanel(`
      <span class="kicker">집사 매뉴얼</span>
      <h2 id="heading">카페 운영 방법</h2>
      <div class="guide">
        ${iconHTML(ICON.latte)}<div><b>손님 안내 & 서빙</b><br>입구 손님을 빈 자리에 앉히고, 말풍선의 음료를 맞춰 눌러 주세요.</div>
        ${iconHTML(ICON.treat)}<div><b>냥이 돌봄 (간식·빗질·놀이)</b><br>여섯 냥이가 원하는 도구를 골라 챙겨 주세요. (먼저 냥이를 누른 뒤 도구를 눌러도 돼요!)</div>
        ${iconHTML(ICON.pot)}<div><b>화분 밀기 긴급 저지!</b><br>화분 경고가 뜬 냥이는 <b>도구 없이 바로 눌러</b> 화분을 지키세요!</div>
        ${iconHTML(ICON.star)}<div><b>별 3개 & 수석 집사 임명장</b><br>하트 3개를 모두 지키면 별 3개! 10일차를 완료하면 무한 영업과 임명장(1080×1350 PNG)이 열려요.</div>
      </div>
      <small>PC 단축키: 1~6 도구 · Q/W/E/R 입구·테이블 · A/S/D/Z/X/C 고양이 · Space 일시정지</small>
      <button type="button" class="primary" data-do="close-panel">알겠어요!</button>
    `);
  }

  function openStageMapDialog() {
    let grid = '';
    for (let i = 1; i <= 10; i++) {
      const unlocked = i <= save.unlocked;
      const earned = save.stars[i - 1];
      let badge = '';
      if (!unlocked) {
        badge = iconHTML(ICON.lock);
      } else {
        badge = `<span>${iconHTML(ICON.star, earned >= 1 ? '' : 'empty')}${iconHTML(ICON.star, earned >= 2 ? '' : 'empty')}${iconHTML(ICON.star, earned >= 3 ? '' : 'empty')}</span>`;
      }
      grid += `<button type="button" data-do="play-stage" data-stage="${i}" ${unlocked ? '' : 'disabled'} aria-label="${i}일차 ${unlocked ? `별 ${earned}개` : '잠김'}"><b>${i}</b>${badge}</button>`;
    }

    const certBtn = save.endlessUnlocked
      ? `<button type="button" class="primary" data-do="open-cert">${iconHTML(ICON.cert)} 수석 집사 임명장 보기</button>`
      : `<small>10일차를 완료하면 무한 영업과 수석 집사 임명장이 열려요!</small>`;

    showPanel(`
      <span class="kicker">열흘의 영업 일지</span>
      <h2 id="heading">단계 선택 (${totalStars()}/30 ★)</h2>
      <div class="levelgrid">${grid}</div>
      ${certBtn}
      <button type="button" data-do="close-panel">닫기</button>
    `);
  }

  function openLockedEndlessDialog() {
    showPanel(`
      <span class="kicker">무한 영업 잠금</span>
      <h2 id="heading">10일차를 먼저 완료해 주세요</h2>
      <div class="lineup">${CATS.map(c => actorHTML(c.sprite)).join('')}</div>
      <p>열흘간의 카페 영업(1~10단계)을 모두 통과하면 무한 영업 모드와 수석 집사 임명장이 열려요!</p>
      <div class="btn-row">
        <button type="button" class="primary" data-do="start">${iconHTML(ICON.play)} 도전하기</button>
        <button type="button" data-do="close-panel">닫기</button>
      </div>
    `);
  }

  function openPauseDialog() {
    if (!game || game.ended) return;
    game.paused = true;
    showPanel(`
      <span class="kicker">${game.mode === 'campaign' ? `${game.stageNum}일차 영업 중` : '무한 영업 중'}</span>
      <h2 id="heading">잠시 쉬는 시간</h2>
      <p>${game.mode === 'campaign' ? escapeHTML(game.cfg.title) : `현재 점수 ${game.score}점`}</p>
      <button type="button" class="primary" data-do="resume">${iconHTML(ICON.play)} 계속 영업하기</button>
      <div class="btn-row">
        <button type="button" data-do="retry">${iconHTML(ICON.retry)} 다시 시작</button>
        <button type="button" data-do="go-home">${iconHTML(ICON.home)} 홈으로</button>
      </div>
    `);
  }

  function openStageClearDialog(stars, justUnlockedEndless) {
    const isFinal = game.stageNum === 10;
    const starsHTML = `<div class="stars" aria-label="별 ${stars}개">${iconHTML(ICON.star, stars >= 1 ? '' : 'empty')}${iconHTML(ICON.star, stars >= 2 ? '' : 'empty')}${iconHTML(ICON.star, stars >= 3 ? '' : 'empty')}</div>`;
    const lineupHTML = isFinal ? `<div class="lineup">${CATS.map(c => actorHTML(c.sprite)).join('')}</div>` : '';

    const primaryAction = isFinal
      ? `<button type="button" class="primary" data-do="open-cert">${iconHTML(ICON.cert)} 수석 집사 임명장 받기</button>`
      : `<button type="button" class="primary" data-do="play-stage" data-stage="${game.stageNum + 1}">${iconHTML(ICON.play)} ${game.stageNum + 1}일차 영업 시작</button>`;

    const extraBtn = isFinal
      ? `<button type="button" data-do="endless">${iconHTML(ICON.endless)} 무한 영업 도전</button>`
      : '';

    showPanel(`
      <span class="kicker">${isFinal ? '전 단계 영업 완주!' : `${game.stageNum}일차 영업 완료`}</span>
      <h2 id="heading">${isFinal ? '축하합니다, 수석 집사님!' : escapeHTML(game.cfg.title)}</h2>
      ${starsHTML}
      ${lineupHTML}
      <div class="stamp">
        <span>${iconHTML(ICON.latte)} 서빙 ${game.served}</span>
        <span>${iconHTML(ICON.paw)} 돌봄 ${game.cared}</span>
        <span>${iconHTML(ICON.heart)} 하트 ${game.lives}/3</span>
      </div>
      ${justUnlockedEndless ? '<small>무한 영업 모드와 수석 집사 임명장이 열렸어요!</small>' : ''}
      ${primaryAction}
      ${extraBtn}
      <div class="btn-row">
        <button type="button" data-do="retry">${iconHTML(ICON.retry)} 다시 도전</button>
        <button type="button" data-do="go-home">${iconHTML(ICON.home)} 홈으로</button>
      </div>
    `);
  }

  function openStageFailDialog(reason) {
    showPanel(`
      <span class="kicker">${game.stageNum}일차 영업 종료</span>
      <h2 id="heading">아쉬워요, 한 번 더!</h2>
      <p>${escapeHTML(reason)}</p>
      <div class="stamp">
        <span>${iconHTML(ICON.latte)} ${game.served}/${game.cfg.goalGuests}</span>
        <span>${iconHTML(ICON.paw)} ${game.cared}/${game.cfg.goalCats}</span>
      </div>
      <button type="button" class="primary" data-do="retry">${iconHTML(ICON.retry)} 즉시 재도전</button>
      <div class="btn-row">
        <button type="button" data-do="map">${iconHTML(ICON.map)} 단계 선택</button>
        <button type="button" data-do="go-home">${iconHTML(ICON.home)} 홈으로</button>
      </div>
    `);
  }

  function openEndlessResultDialog(isBest) {
    showPanel(`
      <span class="kicker">${isBest ? '새 최고 기록!' : '무한 영업 마감'}</span>
      <h2 id="heading">${game.score.toLocaleString('ko-KR')}점 달성!</h2>
      <div class="stamp">
        <span>${iconHTML(ICON.clock)} ${formatTime(game.elapsed)}</span>
        <span>${iconHTML(ICON.latte)} 서빙 ${game.served}</span>
        <span>${iconHTML(ICON.paw)} 돌봄 ${game.cared}</span>
      </div>
      <small>역대 최고 기록: ${save.bestEndless.score.toLocaleString('ko-KR')}점 (${formatTime(save.bestEndless.time)})</small>
      <button type="button" class="primary" data-do="retry">${iconHTML(ICON.retry)} 무한 영업 재도전</button>
      <button type="button" data-do="open-cert">${iconHTML(ICON.cert)} 수석 집사 임명장 저장</button>
      <button type="button" data-do="go-home">${iconHTML(ICON.home)} 홈으로</button>
    `);
  }

  // ---------- 1080x1350 Chief Cat Butler Certificate PNG ----------
  function getButlerRank(stars) {
    if (stars >= 30) return '전설의 황금 수석 집사';
    if (stars >= 24) return '최우수 수석 집사';
    if (stars >= 18) return '베테랑 수석 집사';
    return '정식 수석 집사';
  }

  async function buildCertificateCanvas(nameText) {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    if (!$sheet.complete) {
      await new Promise(res => {
        $sheet.addEventListener('load', res, { once: true });
        $sheet.addEventListener('error', res, { once: true });
      });
    }

    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const INK = '#482734';
    const EDGE = '#8c4739';
    const PAPER = '#fff4d6';
    const GOLD = '#ffd049';
    const CORAL = '#f65f53';
    const TEAL = '#26938b';

    // Background parchment
    ctx.fillStyle = '#673738';
    ctx.fillRect(0, 0, W, H);

    // Outer cozy frame
    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    roundRect(34, 34, W - 68, H - 68, 36);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Inner double gold border
    roundRect(56, 56, W - 112, H - 112, 24);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#f4a95c';
    ctx.stroke();

    roundRect(74, 74, W - 148, H - 148, 18);
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.strokeStyle = '#d98a52';
    ctx.stroke();
    ctx.setLineDash([]);

    // Cafe awning stripes along top inside frame
    ctx.save();
    roundRect(56, 56, W - 112, 88, 22);
    ctx.clip();
    const stripeW = 68;
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ff7662' : '#fff5ce';
      ctx.fillRect(56 + i * stripeW, 56, stripeW, 74);
      ctx.fillStyle = i % 2 === 0 ? '#c3443f' : '#f2c180';
      ctx.beginPath();
      ctx.arc(56 + i * stripeW + stripeW / 2, 128, stripeW / 2, 0, Math.PI);
      ctx.fill();
    }
    ctx.restore();

    // Helper to draw pixel sprites crisply
    function drawActor(idx, x, y, size) {
      const col = idx % 8;
      const row = Math.floor(idx / 8);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage($sheet, col * 64, row * 64, 64, 64, x, y, size, size);
      ctx.restore();
    }

    function drawIcon(idx, x, y, size) {
      const col = idx % 16;
      const row = 4 + Math.floor(idx / 16);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage($sheet, col * 32, row * 32, 32, 32, x, y, size, size);
      ctx.restore();
    }

    // Header pill badge
    roundRect(W / 2 - 220, 178, 440, 58, 29);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.fillStyle = '#ffefb8';
    ctx.font = '700 28px dot, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('우리 동네 고양이 카페', W / 2, 208);

    // Main Title with retro drop shadow
    ctx.font = '700 84px dot, monospace';
    ctx.fillStyle = '#d98a52';
    ctx.fillText('수석 집사 임명장', W / 2, 314);
    ctx.lineWidth = 10;
    ctx.strokeStyle = INK;
    ctx.strokeText('수석 집사 임명장', W / 2, 306);
    ctx.fillStyle = GOLD;
    ctx.fillText('수석 집사 임명장', W / 2, 306);

    // Subtitle ribbon
    roundRect(W / 2 - 260, 368, 520, 52, 12);
    ctx.fillStyle = CORAL;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#fff9e6';
    ctx.font = '700 25px dot, monospace';
    ctx.fillText('냥이 집사 생존기 공식 인증서', W / 2, 395);

    // Corner stars around title
    drawIcon(ICON.star, 130, 266, 56);
    drawIcon(ICON.star, W - 186, 266, 56);

    // Recipient card
    roundRect(140, 456, W - 280, 152, 20);
    ctx.fillStyle = '#fffdf2';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();

    const cleanName = (nameText || '수석 집사').trim().slice(0, 14) || '수석 집사';
    const stars = totalStars();
    const rank = getButlerRank(stars);

    ctx.fillStyle = EDGE;
    ctx.font = '700 24px dot, monospace';
    ctx.fillText(`임명 칭호 · ${rank}`, W / 2, 496);

    ctx.fillStyle = INK;
    ctx.font = '700 54px dot, monospace';
    ctx.fillText(`${cleanName} 님`, W / 2, 560);

    // Official Commendation Text
    ctx.fillStyle = INK;
    ctx.font = '700 28px dot, monospace';
    const lines = [
      '위 집사는 열흘간의 치열한 카페 영업 속에서',
      '손님들의 음료 주문과 여섯 냥이의 변덕,',
      '그리고 아찔한 화분 위기를 슬기롭게 지켜냈기에',
      '우리 동네 고양이 카페 수석 집사로 임명합니다.'
    ];
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, 668 + idx * 46);
    });

    // Stats Box (3 cards)
    const stats = [
      { icon: ICON.star, label: '누적 별', val: `${stars} / 30` },
      { icon: ICON.paw,  label: '영업 일수', val: `${clearedCount()} / 10일` },
      {
        icon: ICON.endless,
        label: '무한 최고점',
        val: save.bestEndless.score > 0 ? `${save.bestEndless.score.toLocaleString('ko-KR')}점` : '도전 대기'
      }
    ];
    const cardW = 264;
    const gap = 28;
    const startX = (W - (cardW * 3 + gap * 2)) / 2;
    stats.forEach((st, idx) => {
      const cx = startX + idx * (cardW + gap);
      roundRect(cx, 858, cardW, 134, 16);
      ctx.fillStyle = '#ffdea2';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = INK;
      ctx.stroke();
      drawIcon(st.icon, cx + cardW / 2 - 24, 872, 48);
      ctx.fillStyle = EDGE;
      ctx.font = '700 20px dot, monospace';
      ctx.fillText(st.label, cx + cardW / 2, 936);
      ctx.fillStyle = INK;
      ctx.font = '700 28px dot, monospace';
      ctx.fillText(st.val, cx + cardW / 2, 968);
    });

    // 6 Cats + Apron Joy Cat proud lineup
    const catY = 1030;
    const catSize = 116;
    const spacing = 128;
    const lineStart = (W - spacing * 5 - catSize) / 2;
    CATS.forEach((c, idx) => {
      const x = lineStart + idx * spacing;
      // Soft cushion shadow
      ctx.fillStyle = idx % 2 === 0 ? '#f7c181' : '#76c9ab';
      ctx.beginPath();
      ctx.ellipse(x + catSize / 2, catY + catSize - 10, 48, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = EDGE;
      ctx.stroke();
      drawActor(idx === 0 ? 6 : c.sprite, x, catY, catSize);
    });

    // Issue date & Official Red Paw Seal
    const today = new Date();
    const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
    ctx.fillStyle = EDGE;
    ctx.font = '700 24px dot, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`발급일: ${dateStr}`, 124, 1188);
    ctx.fillStyle = INK;
    ctx.font = '700 26px dot, monospace';
    ctx.fillText('우리 동네 고양이 카페 · 냥이 위원회 일동', 124, 1226);

    // Red stamp seal on bottom right
    const sealX = W - 188;
    const sealY = 1200;
    ctx.save();
    ctx.translate(sealX, sealY);
    ctx.rotate(-0.08);
    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, Math.PI * 2);
    ctx.fillStyle = '#fff5ee';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#d13d37';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#d13d37';
    ctx.stroke();
    ctx.fillStyle = '#d13d37';
    ctx.textAlign = 'center';
    ctx.font = '700 20px dot, monospace';
    ctx.fillText('냥이', 0, -10);
    ctx.fillText('인정', 0, 16);
    ctx.restore();

    // Small decorative heart & tea accent cleanly inside recipient card
    drawIcon(ICON.heart, 170, 510, 44);
    drawIcon(ICON.latte, W - 214, 510, 44);

    // Subtle footer line cleanly inside inner dashed border
    ctx.fillStyle = TEAL;
    ctx.textAlign = 'center';
    ctx.font = '700 18px dot, monospace';
    ctx.fillText('CAT CAFE BUTLER CERTIFICATE · 1080×1350', W / 2, 1260);

    lastAwardCanvas = canvas;
    return canvas;
  }

  async function openCertificateDialog() {
    const inEndedGame = Boolean(game && game.ended);
    const footerBtns = inEndedGame
      ? `<div class="btn-row">
           ${save.endlessUnlocked ? `<button type="button" data-do="endless">${iconHTML(ICON.endless)} 무한 영업</button>` : ''}
           <button type="button" data-do="go-home">${iconHTML(ICON.home)} 홈으로</button>
         </div>`
      : `<button type="button" data-do="close-cert">닫기</button>`;

    showPanel(`
      <span class="kicker">공식 인증서 · 1080×1350 PNG</span>
      <h2 id="heading">수석 집사 임명장</h2>
      <img id="award" alt="수석 집사 임명장 미리보기" width="1080" height="1350">
      <div class="cert-form">
        <input id="butlerName" type="text" maxlength="14" value="${escapeHTML(save.butlerName)}" placeholder="집사 이름 입력" aria-label="임명장에 넣을 집사 이름">
        <button type="button" data-do="refresh-cert">적용</button>
      </div>
      <small id="certStatus">이름을 바꾼 뒤 임명장 PNG를 저장해 보세요!</small>
      <button type="button" class="primary" data-do="download-cert">${iconHTML(ICON.save)} 임명장 PNG 저장</button>
      ${footerBtns}
    `);
    await refreshCertificatePreview();
  }

  async function refreshCertificatePreview() {
    const input = document.getElementById('butlerName');
    const name = input ? input.value.trim().slice(0, 14) : save.butlerName;
    if (name) {
      save.butlerName = name;
      persistSave();
    }
    const canvas = await buildCertificateCanvas(save.butlerName);
    const img = document.getElementById('award');
    if (img) {
      img.src = canvas.toDataURL('image/png');
    }
  }

  async function downloadCertificatePNG() {
    const canvas = lastAwardCanvas || await buildCertificateCanvas(save.butlerName);
    const status = document.getElementById('certStatus');
    AudioFX.win();

    if (canvas.toBlob) {
      canvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cat-cafe-butler-certificate.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        if (status) status.textContent = '임명장 PNG (1080×1350) 저장을 시작했어요!';
      }, 'image/png');
    } else {
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'cat-cafe-butler-certificate.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (status) status.textContent = '임명장 PNG (1080×1350) 저장을 시작했어요!';
    }
  }

  // ---------- Global Events ----------
  document.addEventListener('click', e => {
    const doBtn = e.target.closest('[data-do]');
    if (doBtn) {
      const action = doBtn.dataset.do;
      if (action === 'sound') {
        save.muted = !save.muted;
        persistSave();
        renderSoundButtons();
        if (!save.muted) AudioFX.click();
        return;
      }
      if (action === 'help') {
        AudioFX.click();
        openHelpDialog();
        return;
      }
      if (action === 'map') {
        AudioFX.click();
        openStageMapDialog();
        return;
      }
      if (action === 'start') {
        AudioFX.click();
        startCampaign(nextPlayableStage());
        return;
      }
      if (action === 'endless') {
        AudioFX.click();
        startEndless();
        return;
      }
      if (action === 'play-stage') {
        const st = Number(doBtn.dataset.stage) || 1;
        if (st <= save.unlocked) {
          AudioFX.click();
          startCampaign(st);
        }
        return;
      }
      if (action === 'pause') {
        AudioFX.click();
        openPauseDialog();
        return;
      }
      if (action === 'resume') {
        AudioFX.click();
        closePanel();
        if (game && !game.ended) {
          game.paused = false;
          lastFrame = performance.now();
        }
        return;
      }
      if (action === 'retry') {
        AudioFX.click();
        if (game && game.mode === 'endless') startEndless();
        else startCampaign(game ? game.stageNum : nextPlayableStage());
        return;
      }
      if (action === 'go-home') {
        AudioFX.click();
        closePanel();
        stopLoop();
        game = null;
        renderHome();
        return;
      }
      if (action === 'open-cert') {
        AudioFX.click();
        openCertificateDialog();
        return;
      }
      if (action === 'refresh-cert') {
        AudioFX.click();
        refreshCertificatePreview();
        return;
      }
      if (action === 'download-cert') {
        downloadCertificatePNG();
        return;
      }
      if (action === 'close-cert') {
        AudioFX.click();
        closePanel();
        if (!game) renderHome();
        return;
      }
      if (action === 'close-panel') {
        AudioFX.click();
        closePanel();
        return;
      }
    }

    const slotBtn = e.target.closest('[data-slot-type]');
    if (slotBtn) {
      const idx = Number(slotBtn.dataset.slotIndex);
      if (slotBtn.dataset.slotType === 'table') handleTableClick(idx);
      else if (slotBtn.dataset.slotType === 'cat') handleCatClick(idx);
      return;
    }

    const toolBtn = e.target.closest('[data-tool]');
    if (toolBtn) {
      handleToolClick(toolBtn.dataset.tool);
    }
  });

  $panel.addEventListener('input', e => {
    if (e.target && e.target.id === 'butlerName') {
      refreshCertificatePreview();
    }
  });

  $panel.addEventListener('cancel', e => {
    if (game && game.running && game.paused && !game.ended) {
      game.paused = false;
      lastFrame = performance.now();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      if (e.key === 'Enter' && e.target.id === 'butlerName') {
        refreshCertificatePreview();
      }
      return;
    }

    const k = e.key.toUpperCase();
    if (k === 'M') {
      save.muted = !save.muted;
      persistSave();
      renderSoundButtons();
      return;
    }

    if (!game || !game.running || game.ended) return;

    if (e.key === ' ' || e.key === 'Escape') {
      e.preventDefault();
      if (game.paused) {
        closePanel();
        game.paused = false;
        lastFrame = performance.now();
      } else {
        openPauseDialog();
      }
      return;
    }

    if (game.paused) return;

    if (k >= '1' && k <= '6') {
      const idx = Number(k) - 1;
      handleToolClick(TOOLS[idx].id);
      return;
    }

    const tIdx = TABLE_KEYS.indexOf(k);
    if (tIdx !== -1) {
      handleTableClick(tIdx);
      return;
    }

    const cIdx = CATS.findIndex(c => c.key === k);
    if (cIdx !== -1) {
      handleCatClick(cIdx);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game && game.running && !game.paused && !game.ended) {
      openPauseDialog();
    }
  });

  // Expose minimal read-only state & helpers for debugging/QA if needed (no cheat buttons in UI)
  window.__CAT_CAFE__ = {
    getState: () => game,
    getSave: () => save,
    stages: STAGES
  };

  // ---------- Boot ----------
  initPlayfieldDOM();
  renderHome();
})();
