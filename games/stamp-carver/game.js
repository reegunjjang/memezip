(() => {
  'use strict';

  const STORAGE_KEY = 'stamp_carver_v1';
  const G = 48; // 48x48 logical stamp grid
  const FACE_SIZE = 720;
  const CELL = FACE_SIZE / G;
  const FONT_STACK = '900 %spx "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","Nanum Gothic",sans-serif';

  const MATERIALS = {
    jujube: {
      id: 'jujube', name: '대추나무', kind: 'wood',
      base: '#b86a35', light: '#d6894a', dark: '#8d4822', grain: '#9b5226',
      carved: '#6b321a', bevel: '#e5a463', chip: '#ffca69',
      handle: ['#a94323', '#e07736', '#b04b23', '#762720']
    },
    boxwood: {
      id: 'boxwood', name: '회양목', kind: 'wood',
      base: '#d7a85b', light: '#edd086', dark: '#a87b39', grain: '#bd8f47',
      carved: '#89602b', bevel: '#f7dfa0', chip: '#ffe292',
      handle: ['#b97b32', '#ebc06d', '#c68d3f', '#83511f']
    },
    birch: {
      id: 'birch', name: '벽조목', kind: 'wood',
      base: '#8c4b2d', light: '#ad6541', dark: '#622e19', grain: '#71371f',
      carved: '#491f13', bevel: '#c47e54', chip: '#df955f',
      handle: ['#6e2f1e', '#a45736', '#7b3924', '#4d1e15']
    },
    ebony: {
      id: 'ebony', name: '흑단목', kind: 'wood',
      base: '#4f3a36', light: '#6c534d', dark: '#342422', grain: '#3f2c29',
      carved: '#241717', bevel: '#83675f', chip: '#9c7d70',
      handle: ['#3d2927', '#664c47', '#4a3431', '#281818']
    },
    soapstone: {
      id: 'soapstone', name: '청석', kind: 'stone',
      base: '#5c7575', light: '#7b9796', dark: '#3e5354', grain: '#4c6465',
      carved: '#2f4143', bevel: '#99b6b2', chip: '#b9d4cf',
      handle: ['#3d5457', '#6b8a8b', '#4d6769', '#2b3d40']
    },
    marble: {
      id: 'marble', name: '백옥석', kind: 'stone',
      base: '#c7c1b3', light: '#e2dcd0', dark: '#999282', grain: '#b0a999',
      carved: '#7d776a', bevel: '#f4f0e4', chip: '#ebe5d5',
      handle: ['#968f80', '#d1cbbd', '#aca596', '#6d675b']
    },
    amberstone: {
      id: 'amberstone', name: '수산석', kind: 'stone',
      base: '#b88346', light: '#d6a562', dark: '#885a2a', grain: '#9d6c34',
      carved: '#67421f', bevel: '#ebc07e', chip: '#f2ca82',
      handle: ['#8e5d28', '#ce9955', '#a36e34', '#663e1a']
    },
    jade: {
      id: 'jade', name: '비취옥', kind: 'stone',
      base: '#3b7b69', light: '#589e88', dark: '#245648', grain: '#2e6656',
      carved: '#193f36', bevel: '#79beaa', chip: '#9ad6c0',
      handle: ['#26584a', '#4f9680', '#316e5d', '#193e35']
    }
  };

  const STAGES = [
    {
      id: 1, title: '복 막도장', text: '복', shape: 'square', mode: 'relief',
      mat: 'jujube', client: '앞집 세탁소 사장님',
      quote: '명절 감사 봉투에 꾹 찍을 복 도장 하나 시원하게 파주세요!',
      pass: 65, brush: 2.75, burrs: 10, gaugeW: 34, gaugeSpeed: 0.62,
      distractor: 'normal', doubleRim: false
    },
    {
      id: 2, title: '길 원형 음각', text: '길', shape: 'circle', mode: 'intaglio',
      mat: 'boxwood', client: '302호 신혼부부',
      quote: '이사 떡 상자에 찍으려구요. 글자가 하얗게 나오는 음각이 예쁘대요!',
      pass: 68, brush: 2.55, burrs: 12, gaugeW: 31, gaugeSpeed: 0.70,
      distractor: 'normal', doubleRim: false
    },
    {
      id: 3, title: '인 장부 도장', text: '인', shape: 'square', mode: 'relief',
      mat: 'jujube', client: '골목 문구점 아저씨',
      quote: '외상 장부 마감할 때 찍을 도장이 닳았어요. 테두리 선명하게요!',
      pass: 70, brush: 2.5, burrs: 13, gaugeW: 29, gaugeSpeed: 0.76,
      distractor: 'vflip', doubleRim: false
    },
    {
      id: 4, title: '합격 기원 도장', text: '합격', shape: 'square', mode: 'intaglio',
      mat: 'birch', client: '고시원 앞 떡집 이모님',
      quote: '수험생 찹쌀떡 포장에 찍을 합격 도장! 두 글자라 꼼꼼히 파야 해요.',
      pass: 72, brush: 2.3, burrs: 14, gaugeW: 27, gaugeSpeed: 0.84,
      distractor: 'normal', doubleRim: false
    },
    {
      id: 5, title: '확인 청석 도장', text: '확인', shape: 'circle', mode: 'relief',
      mat: 'soapstone', client: '동네 빵집 제빵사',
      quote: '오늘 구운 식빵 검수표에 찍을 돌도장이에요. 돌이라 톡톡 튀니 조심!',
      pass: 74, brush: 2.25, burrs: 15, gaugeW: 25, gaugeSpeed: 0.92,
      distractor: 'invert', doubleRim: false
    },
    {
      id: 6, title: '안심 흑단 도장', text: '안심', shape: 'square', mode: 'intaglio',
      mat: 'ebony', client: '골목 약국 약사님',
      quote: '복약 안내 봉투에 찍을 단단한 흑단 도장, 획이 뭉개지지 않게 부탁해요.',
      pass: 76, brush: 2.15, burrs: 16, gaugeW: 23, gaugeSpeed: 1.00,
      distractor: 'vflip', doubleRim: false
    },
    {
      id: 7, title: '청솔 서예 낙관', text: '청솔', shape: 'circle', mode: 'relief',
      mat: 'soapstone', client: '서예 동호회 총무',
      quote: '화선지 끝에 찍을 낙관입니다. 사포 마감까지 매끈해야 번지지 않아요.',
      pass: 78, brush: 2.05, burrs: 18, gaugeW: 21, gaugeSpeed: 1.08,
      distractor: 'normal', doubleRim: false
    },
    {
      id: 8, title: '만사 백옥 도장', text: '만사', shape: 'square', mode: 'intaglio',
      mat: 'marble', client: '복덕방 어르신',
      quote: '계약서 봉투에 만사형통 기운을 담아 백옥석 음각으로 새겨주시게.',
      pass: 80, brush: 1.95, burrs: 19, gaugeW: 19, gaugeSpeed: 1.16,
      distractor: 'invert', doubleRim: false
    },
    {
      id: 9, title: '평안 쌍선 낙관', text: '평안', shape: 'circle', mode: 'relief',
      mat: 'amberstone', client: '헌책방 주인장',
      quote: '장서표에 찍을 이중 테두리 수산석 낙관이에요. 압력 검수가 핵심이죠!',
      pass: 82, brush: 1.88, burrs: 20, gaugeW: 17, gaugeSpeed: 1.24,
      distractor: 'vflip', doubleRim: true
    },
    {
      id: 10, title: '대길성 명장 옥새', text: '대길성', shape: 'square', mode: 'intaglio',
      mat: 'jade', client: '골목 상인회 회장님',
      quote: '개업 30주년 기념 비취옥 세 글자 도장! 우리 동네 최고 솜씨를 보여주세요!',
      pass: 84, brush: 1.8, burrs: 22, gaugeW: 15, gaugeSpeed: 1.32,
      distractor: 'normal', doubleRim: true
    }
  ];

  const ENDLESS_WORDS = [
    '행운', '대박', '수복', '화목', '정성', '보람', '한결', '가온',
    '다온', '온유', '새벽', '금강', '열쇠', '도장', '마음', '희망',
    '건강', '성공', '초심', '풍년', '길상', '만복', '지혜', '태평'
  ];
  const ENDLESS_CLIENTS = [
    '국수집 주방장', '꽃집 사장님', '이발소 어르신', '동네 화방 손님',
    '만화방 단골', '분식집 이모님', '철물점 기사님', '사진관 작가님',
    '찻집 주인장', '수선집 사장님', '목공방 선생님', '반찬가게 사장님'
  ];
  const ENDLESS_QUOTES = [
    '단골들 선물 포장에 꾹 찍을 도장, 깔끔하게 부탁드려요!',
    '새 장부 첫 장에 찍을 도장이 필요해서 뛰어왔어요.',
    '손맛 살아있는 수제 도장 하나만 믿고 맡겨봅니다!',
    '선명하게 딱 떨어지게 파주시면 소문 많이 낼게요!',
    '오늘 안에 꼭 찍어야 할 서류가 있어서 정성껏 부탁해요!'
  ];

  // --- Persistence ---
  function defaultSave() {
    return {
      unlocked: 1,
      muted: false,
      records: {},
      endless: { bestStreak: 0, bestScore: 0, totalClears: 0 },
      totalStamped: 0
    };
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      return {
        unlocked: Math.max(1, Math.min(STAGES.length, Number(parsed.unlocked) || 1)),
        muted: Boolean(parsed.muted),
        records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
        endless: {
          bestStreak: Number(parsed.endless?.bestStreak) || 0,
          bestScore: Number(parsed.endless?.bestScore) || 0,
          totalClears: Number(parsed.endless?.totalClears) || 0
        },
        totalStamped: Number(parsed.totalStamped) || 0
      };
    } catch (_) {
      return defaultSave();
    }
  }
  let save = loadSave();
  function writeSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  // --- Web Audio API Synthesizer ---
  const SFX = (() => {
    let ctx = null;
    let noiseBuf = null;
    let lastChisel = 0;
    let lastSlip = 0;
    let lastSand = 0;

    function ensure() {
      if (save.muted) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        const len = ctx.sampleRate * 0.6;
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }

    function tone(freq, dur, type = 'triangle', vol = 0.12, endFreq = null, delay = 0) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    function noise(dur, freq, q, vol, type = 'bandpass', delay = 0) {
      const c = ensure();
      if (!c || !noiseBuf) return;
      const t = c.currentTime + delay;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      const flt = c.createBiquadFilter();
      flt.type = type;
      flt.frequency.setValueAtTime(freq, t);
      flt.Q.setValueAtTime(q, t);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt);
      flt.connect(gain);
      gain.connect(c.destination);
      src.start(t, Math.random() * 0.3, dur + 0.02);
    }

    return {
      ui() { tone(540, 0.06, 'triangle', 0.08, 720); },
      chisel(isStone) {
        const now = performance.now();
        if (now - lastChisel < 52) return;
        lastChisel = now;
        if (isStone) {
          noise(0.055, 2900 + Math.random() * 700, 3.2, 0.10);
          tone(1380 + Math.random() * 240, 0.04, 'sine', 0.045, 920);
        } else {
          noise(0.065, 1650 + Math.random() * 450, 2.0, 0.11);
          tone(320 + Math.random() * 80, 0.045, 'triangle', 0.05, 180);
        }
      },
      slip() {
        const now = performance.now();
        if (now - lastSlip < 140) return;
        lastSlip = now;
        tone(175, 0.09, 'sawtooth', 0.06, 110);
      },
      sand() {
        const now = performance.now();
        if (now - lastSand < 75) return;
        lastSand = now;
        noise(0.09, 3400 + Math.random() * 600, 1.4, 0.075, 'highpass');
      },
      ink(step) {
        const base = 260 + step * 55;
        tone(base, 0.09, 'sine', 0.13, base * 1.45);
        noise(0.04, 1200, 1.5, 0.05);
      },
      stamp() {
        tone(140, 0.18, 'sine', 0.22, 48);
        noise(0.08, 650, 1.0, 0.13, 'lowpass');
        tone(290, 0.07, 'triangle', 0.07, 170, 0.04);
      },
      correct() {
        tone(523.25, 0.11, 'triangle', 0.11);
        tone(659.25, 0.16, 'triangle', 0.12, null, 0.09);
      },
      wrong() {
        tone(220, 0.11, 'square', 0.06, 180);
        tone(175, 0.16, 'square', 0.06, 145, 0.1);
      },
      fanfare(stars) {
        if (stars >= 3) {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
            tone(f, 0.24, 'triangle', 0.12, null, i * 0.085));
        } else if (stars >= 1) {
          [440, 554.37, 659.25].forEach((f, i) =>
            tone(f, 0.2, 'triangle', 0.11, null, i * 0.09));
        } else {
          tone(330, 0.16, 'triangle', 0.09, 260, 0);
          tone(246.94, 0.26, 'triangle', 0.09, 196, 0.14);
        }
      }
    };
  })();

  // --- DOM Helpers ---
  const $ = (s, p = document) => p.querySelector(s);
  const el = {
    lobby: $('#lobby'),
    work: $('#work'),
    report: $('#report'),
    start: $('#start'),
    orders: $('#orders'),
    endless: $('#endless'),
    exit: $('#exit'),
    stage: $('#stage'),
    help: $('#help'),
    audio: $('#audio'),
    client: $('#client'),
    number: $('#number'),
    sample: $('#sample'),
    order: $('#order'),
    spec: $('#spec'),
    quote: $('#quote'),
    pass: $('#pass'),
    quality: $('#quality'),
    steps: [...document.querySelectorAll('.bench ol li')],
    guide: $('#guide'),
    hint: $('#hint'),
    choices: $('#choices'),
    board: $('#board'),
    face: $('#face'),
    chips: $('#chips'),
    printing: $('#printing'),
    sheet: $('#sheet'),
    chop: $('#chop'),
    gauge: $('#gauge'),
    target: $('#target'),
    needle: $('#gauge i'),
    foot: $('#foot'),
    verdict: $('#verdict'),
    stars: $('#report .stars'),
    proof: $('#proof'),
    points: $('#points'),
    details: $('#details'),
    note: $('#note'),
    next: $('#next'),
    retry: $('#retry'),
    download: $('#download'),
    modal: $('#modal'),
    modalTitle: $('#modal h2'),
    close: $('#close'),
    contents: $('#contents'),
    toast: $('#toast')
  };

  // Inject stamp imprint canvas into #sheet once
  const imprintCanvas = document.createElement('canvas');
  imprintCanvas.width = 220;
  imprintCanvas.height = 220;
  imprintCanvas.id = 'imprint';
  el.sheet.appendChild(imprintCanvas);

  // Preload boss image for certificate canvas
  const bossImg = new Image();
  bossImg.src = 'boss.png?v=a728e52f';

  // --- Toast ---
  let toastTimer = null;
  function showToast(msg, ms = 2100) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), ms);
  }

  // --- Game State ---
  const state = {
    screen: 'lobby', // 'lobby' | 'work' | 'report'
    mode: 'campaign', // 'campaign' | 'endless'
    stageIdx: 0,
    endlessIdx: 1,
    endlessStreak: 0,
    order: null,
    step: 0, // 0: mirror, 1: carve, 2: sand, 3: ink & stamp
    // Step 0
    mirrorWrong: 0,
    mirrorScore: 15,
    choiceButtons: [],
    // Mask data
    inShape: null,
    isBorder: null,
    idealInk: null, // mirrored ideal raised surface (1=raised/ink, 0=carved)
    shouldCarve: null, // 1=must carve
    shouldCarveTotal: 0,
    raisedTotal: 0,
    carved: null,
    carvedRight: 0,
    carvedWrong: 0,
    // Step 2 (sanding)
    burrs: [],
    // Step 3 (ink & stamp)
    inkCount: 0,
    stampDone: false,
    gaugePos: 0,
    gaugeDir: 1,
    gaugeStart: 35,
    gaugeRaf: 0,
    gaugeLastTime: 0,
    stampAcc: 0,
    // Tool cursor & input
    pointerDown: false,
    lastPt: null,
    cursor: { x: FACE_SIZE / 2, y: FACE_SIZE / 2, visible: false, active: false },
    keys: new Set(),
    keyRaf: 0,
    sandAdvanceTimer: 0,
    // Final report
    lastResult: null
  };

  // --- Stamp Mask Generation ---
  function drawSealText(ctx, text, size, mirrored) {
    ctx.save();
    ctx.clearRect(0, 0, size, size);
    if (mirrored) {
      ctx.translate(size, 0);
      ctx.scale(-1, 1);
    }
    ctx.fillStyle = '#000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = [...text];
    if (chars.length === 1) {
      ctx.font = FONT_STACK.replace('%s', Math.round(size * 0.56));
      ctx.fillText(chars[0], size * 0.5, size * 0.52);
    } else if (chars.length === 2) {
      ctx.font = FONT_STACK.replace('%s', Math.round(size * 0.35));
      ctx.fillText(chars[0], size * 0.5, size * 0.335);
      ctx.fillText(chars[1], size * 0.5, size * 0.695);
    } else {
      ctx.font = FONT_STACK.replace('%s', Math.round(size * 0.295));
      ctx.fillText(chars[0], size * 0.34, size * 0.345);
      ctx.fillText(chars[1], size * 0.66, size * 0.345);
      ctx.fillText(chars[2], size * 0.50, size * 0.695);
    }
    ctx.restore();
  }

  function buildMask(order) {
    const S = 240;
    const off = document.createElement('canvas');
    off.width = S;
    off.height = S;
    const octx = off.getContext('2d');
    drawSealText(octx, order.text, S, true); // Mirrored for carving face!
    const img = octx.getImageData(0, 0, S, S).data;

    const inShape = new Uint8Array(G * G);
    const isBorder = new Uint8Array(G * G);
    const textMask = new Uint8Array(G * G);
    const idealInk = new Uint8Array(G * G);
    const shouldCarve = new Uint8Array(G * G);

    const cx = (G - 1) / 2;
    const cy = (G - 1) / 2;
    const R = G * 0.445;
    const pad = 3;

    for (let gy = 0; gy < G; gy++) {
      for (let gx = 0; gx < G; gx++) {
        const idx = gy * G + gx;
        let inside = false;
        let border = false;
        if (order.shape === 'circle') {
          const dist = Math.hypot(gx - cx, gy - cy);
          inside = dist <= R;
          border = inside && (dist >= R - 2.35 || (order.doubleRim && dist <= R - 3.9 && dist >= R - 5.1));
        } else {
          const dx = Math.abs(gx - cx);
          const dy = Math.abs(gy - cy);
          const half = G / 2 - pad;
          const corner = Math.max(0, dx - (half - 3.5)) ** 2 + Math.max(0, dy - (half - 3.5)) ** 2;
          inside = dx <= half && dy <= half && corner <= 3.5 * 3.5;
          const edgeDist = half - Math.max(dx, dy);
          border = inside && (edgeDist <= 2.2 || (order.doubleRim && edgeDist >= 3.8 && edgeDist <= 4.9));
        }
        inShape[idx] = inside ? 1 : 0;
        isBorder[idx] = border ? 1 : 0;

        // Sample text alpha in block corresponding to (gx, gy)
        const sx0 = Math.floor((gx / G) * S);
        const sy0 = Math.floor((gy / G) * S);
        const sx1 = Math.max(sx0 + 1, Math.floor(((gx + 1) / G) * S));
        const sy1 = Math.max(sy0 + 1, Math.floor(((gy + 1) / G) * S));
        let hits = 0;
        let total = 0;
        for (let py = sy0; py < sy1; py++) {
          for (let px = sx0; px < sx1; px++) {
            total++;
            if (img[(py * S + px) * 4 + 3] > 95) hits++;
          }
        }
        const isTxt = inside && !border && (hits / total) >= 0.34;
        textMask[idx] = isTxt ? 1 : 0;

        if (!inside) {
          idealInk[idx] = 0;
          shouldCarve[idx] = 0;
        } else if (order.mode === 'relief') {
          // 양각: letters & border stay raised (inked), inner empty background is carved
          idealInk[idx] = (isTxt || border) ? 1 : 0;
          shouldCarve[idx] = (!isTxt && !border) ? 1 : 0;
        } else {
          // 음각: background & border stay raised (inked), letters are carved
          idealInk[idx] = isTxt ? 0 : 1;
          shouldCarve[idx] = isTxt ? 1 : 0;
        }
      }
    }

    let shouldCarveTotal = 0;
    let raisedTotal = 0;
    for (let i = 0; i < G * G; i++) {
      if (shouldCarve[i]) shouldCarveTotal++;
      else if (inShape[i]) raisedTotal++;
    }

    // Generate rim burrs for Step 3 sanding
    const burrs = [];
    const count = order.burrs;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (i % 2 ? 0.08 : -0.05);
      let bx, by;
      if (order.shape === 'circle') {
        const rr = R - 0.6;
        bx = cx + Math.cos(a) * rr;
        by = cy + Math.sin(a) * rr;
      } else {
        const half = G / 2 - pad - 0.5;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const m = Math.max(Math.abs(ca), Math.abs(sa));
        bx = cx + (ca / m) * half;
        by = cy + (sa / m) * half;
      }
      burrs.push({
        x: (bx + 0.5) * CELL,
        y: (by + 0.5) * CELL,
        rough: 1,
        angle: a,
        seed: (i * 73 + 17) % 100
      });
    }

    state.inShape = inShape;
    state.isBorder = isBorder;
    state.idealInk = idealInk;
    state.shouldCarve = shouldCarve;
    state.shouldCarveTotal = Math.max(1, shouldCarveTotal);
    state.raisedTotal = Math.max(1, raisedTotal);
    state.carved = new Uint8Array(G * G);
    state.carvedRight = 0;
    state.carvedWrong = 0;
    state.burrs = burrs;
  }

  // --- Stamp Impression Renderer (sample & final proof) ---
  function renderImpression(canvas, order, options = {}) {
    const {
      fromPlayer = false,
      inkStrength = 1,
      sandRatio = 1,
      pressureAcc = 1,
      paperBg = true
    } = options;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    if (paperBg) {
      ctx.fillStyle = '#fff5d8';
      ctx.fillRect(0, 0, W, H);
      // subtle warm paper grain
      ctx.fillStyle = 'rgba(182, 134, 78, 0.09)';
      for (let i = 0; i < 48; i++) {
        const x = (i * 53) % W;
        const y = (i * 97) % H;
        ctx.fillRect(x, y, 3, 2);
      }
    }

    const pad = W * 0.08;
    const size = W - pad * 2;
    const cell = size / G;

    // Effective ink opacity & slight bleed from pressure
    const alphaBase = fromPlayer
      ? Math.max(0.32, Math.min(1, 0.45 + 0.35 * inkStrength + 0.25 * pressureAcc))
      : 0.94;

    ctx.save();
    for (let gy = 0; gy < G; gy++) {
      for (let gx = 0; gx < G; gx++) {
        // Flip horizontally back to normal reading direction when stamping!
        const srcX = G - 1 - gx;
        const idx = gy * G + srcX;
        if (!state.inShape[idx]) continue;

        let inked = false;
        if (fromPlayer) {
          // Raised surface (not carved) picks up red ink!
          inked = state.carved[idx] === 0;
        } else {
          inked = state.idealInk[idx] === 1;
        }
        if (!inked) continue;

        // Deterministic micro paper-grain skip for authentic seal texture
        const h = ((gx * 37 + gy * 91 + order.id * 19) % 100) / 100;
        if (fromPlayer && pressureAcc < 0.72 && h > 0.58 + pressureAcc * 0.42) continue;
        if (!fromPlayer && h > 0.96) continue;

        const isSmudge = fromPlayer && state.shouldCarve[idx] === 1;
        const cellAlpha = isSmudge ? alphaBase * 0.56 : alphaBase;
        const r = Math.round(196 + (h * 18));
        const g = Math.round(35 + (h * 14));
        const b = Math.round(28 + (h * 10));
        ctx.fillStyle = `rgba(${r},${g},${b},${cellAlpha.toFixed(2)})`;
        ctx.fillRect(
          pad + gx * cell - 0.3,
          pad + gy * cell - 0.3,
          cell + 0.7,
          cell + 0.7
        );
      }
    }

    // If player left burrs unsanded, add small rough red edge flecks
    if (fromPlayer && sandRatio < 0.98) {
      state.burrs.forEach((b, i) => {
        if (b.rough <= 0.15) return;
        const fx = pad + (1 - b.x / FACE_SIZE) * size;
        const fy = pad + (b.y / FACE_SIZE) * size;
        ctx.fillStyle = `rgba(182, 32, 26, ${(b.rough * 0.65).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(b.angle) * 3, fy + Math.sin(b.angle) * 3, 2.2 + b.rough * 2.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }

  // --- Step 1 Choice Block Preview Renderer ---
  function renderChoicePreview(canvas, order, variant) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const mat = MATERIALS[order.mat];
    ctx.clearRect(0, 0, W, H);

    // Warm desk backing
    ctx.fillStyle = '#f4d399';
    ctx.fillRect(0, 0, W, H);

    // Block shadow & shape
    const pad = 20;
    const s = W - pad * 2;
    ctx.save();
    ctx.beginPath();
    if (order.shape === 'circle') {
      ctx.arc(W / 2, H / 2, s / 2, 0, Math.PI * 2);
    } else {
      ctx.roundRect(pad, pad, s, s, 16);
    }
    ctx.fillStyle = mat.dark;
    ctx.fill();
    ctx.clip();

    // Surface gradient & grain
    const grad = ctx.createLinearGradient(pad, pad, W - pad, H - pad);
    grad.addColorStop(0, mat.light);
    grad.addColorStop(0.55, mat.base);
    grad.addColorStop(1, mat.dark);
    ctx.fillStyle = grad;
    ctx.fillRect(pad, pad, s, s);

    // Draw the design variant on the stamp block face
    const cell = s / G;
    const invertMode = variant === 'invert';
    for (let gy = 0; gy < G; gy++) {
      for (let gx = 0; gx < G; gx++) {
        let sx = gx;
        let sy = gy;
        if (variant === 'normal') sx = G - 1 - gx; // unmirrored distractor!
        else if (variant === 'vflip') sy = G - 1 - gy; // vertically flipped distractor!
        const idx = sy * G + sx;
        if (!state.inShape[idx]) continue;

        const isCarve = invertMode ? (state.shouldCarve[idx] === 0 && !state.isBorder[idx]) : state.shouldCarve[idx] === 1;
        if (isCarve) {
          ctx.fillStyle = 'rgba(255, 245, 212, 0.72)';
          ctx.fillRect(pad + gx * cell, pad + gy * cell, cell + 0.5, cell + 0.5);
        } else if (state.isBorder[idx]) {
          ctx.fillStyle = 'rgba(55, 27, 27, 0.28)';
          ctx.fillRect(pad + gx * cell, pad + gy * cell, cell + 0.5, cell + 0.5);
        }
      }
    }
    ctx.restore();

    // Crisp outline
    ctx.beginPath();
    if (order.shape === 'circle') {
      ctx.arc(W / 2, H / 2, s / 2, 0, Math.PI * 2);
    } else {
      ctx.roundRect(pad, pad, s, s, 16);
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#371b1b';
    ctx.stroke();
  }

  // --- Main Interactive Carving & Sanding Canvas (#face) ---
  function renderFace() {
    const ctx = el.face.getContext('2d');
    const W = FACE_SIZE;
    const order = state.order;
    const mat = MATERIALS[order.mat];
    ctx.clearRect(0, 0, W, W);

    // Workbench mat background
    ctx.fillStyle = '#d9a466';
    ctx.fillRect(0, 0, W, W);
    // Subtle cutting-mat grid lines
    ctx.strokeStyle = 'rgba(104, 52, 26, 0.14)';
    ctx.lineWidth = 2;
    for (let i = 60; i < W; i += 60) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, W); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(W, i); ctx.stroke();
    }

    const pad = 3 * CELL;
    const blockW = W - pad * 2;
    const cx = W / 2;
    const cy = W / 2;
    const r = G * 0.445 * CELL;

    // 3D drop shadow under stamp block
    ctx.save();
    ctx.beginPath();
    if (order.shape === 'circle') ctx.arc(cx, cy + 14, r + 4, 0, Math.PI * 2);
    else ctx.roundRect(pad - 4, pad + 12, blockW + 8, blockW + 6, 44);
    ctx.fillStyle = 'rgba(46, 19, 14, 0.34)';
    ctx.fill();
    ctx.restore();

    // Block body
    ctx.save();
    ctx.beginPath();
    if (order.shape === 'circle') ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
    else ctx.roundRect(pad, pad, blockW, blockW, 42);
    ctx.fillStyle = mat.base;
    ctx.fill();
    ctx.clip();

    // Base surface gradient
    const g = ctx.createLinearGradient(pad, pad, W - pad, W - pad);
    g.addColorStop(0, mat.light);
    g.addColorStop(0.55, mat.base);
    g.addColorStop(1, mat.dark);
    ctx.fillStyle = g;
    ctx.fillRect(pad, pad, blockW, blockW);

    // Procedural wood grain or stone flecks
    if (mat.kind === 'wood') {
      ctx.strokeStyle = mat.grain;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 3;
      for (let y = pad + 8; y < W - pad; y += 16) {
        ctx.beginPath();
        ctx.moveTo(pad, y);
        ctx.bezierCurveTo(W * 0.33, y + ((y % 32) - 16) * 0.35, W * 0.66, y - ((y % 24) - 12) * 0.35, W - pad, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      for (let i = 0; i < 160; i++) {
        const sx = pad + ((i * 89) % blockW);
        const sy = pad + ((i * 137) % blockW);
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(24,28,32,0.13)';
        ctx.fillRect(sx, sy, 4 + (i % 5), 3 + (i % 4));
      }
    }

    // Draw cells: chalk guide (Step 1 = carve), carved depth, overcut nicks
    const showGuide = state.step === 1;
    for (let gy = 0; gy < G; gy++) {
      for (let gx = 0; gx < G; gx++) {
        const idx = gy * G + gx;
        if (!state.inShape[idx]) continue;
        const x = gx * CELL;
        const y = gy * CELL;

        if (state.carved[idx]) {
          if (state.shouldCarve[idx]) {
            // Properly carved deep gouge
            ctx.fillStyle = mat.carved;
            ctx.fillRect(x, y, CELL + 0.6, CELL + 0.6);
            // Subtle inner shadow top-left if neighbor above/left is raised
            if (gy > 0 && !state.carved[idx - G]) {
              ctx.fillStyle = 'rgba(20, 8, 6, 0.35)';
              ctx.fillRect(x, y, CELL, 3.5);
            }
            if (gx > 0 && !state.carved[idx - 1]) {
              ctx.fillStyle = 'rgba(20, 8, 6, 0.28)';
              ctx.fillRect(x, y, 3.5, CELL);
            }
            // Subtle bevel highlight bottom-right
            if (gy < G - 1 && !state.carved[idx + G]) {
              ctx.fillStyle = 'rgba(255, 240, 200, 0.14)';
              ctx.fillRect(x, y + CELL - 2.5, CELL, 2.5);
            }
          } else {
            // Overcut nick on raised area
            ctx.fillStyle = 'rgba(255, 214, 180, 0.58)';
            ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
            ctx.fillStyle = 'rgba(175, 42, 32, 0.45)';
            ctx.fillRect(x + 3, y + 3, CELL - 6, CELL - 6);
          }
        } else if (showGuide && state.shouldCarve[idx]) {
          // Clear chalk guideline telling player WHERE to carve!
          ctx.fillStyle = 'rgba(255, 248, 216, 0.72)';
          ctx.fillRect(x, y, CELL + 0.4, CELL + 0.4);
          // Subtle diagonal chisel hatch inside guide
          if ((gx + gy) % 2 === 0) {
            ctx.fillStyle = 'rgba(42, 134, 115, 0.22)';
            ctx.fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
          }
        } else if (state.isBorder[idx] && showGuide) {
          ctx.fillStyle = 'rgba(55, 27, 27, 0.12)';
          ctx.fillRect(x, y, CELL, CELL);
        }
      }
    }
    ctx.restore();

    // Crisp outer stamp outline
    ctx.beginPath();
    if (order.shape === 'circle') ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
    else ctx.roundRect(pad, pad, blockW, blockW, 42);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#371b1b';
    ctx.stroke();

    // Step 2 (Sanding): draw rough burrs & polished golden sheen
    if (state.step === 2) {
      for (const b of state.burrs) {
        if (b.rough > 0.04) {
          const rr = 14 + b.rough * 18;
          // Warm amber target ring
          ctx.save();
          ctx.beginPath();
          ctx.arc(b.x, b.y, rr + 6, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 196, 70, ${(0.22 + b.rough * 0.28).toFixed(2)})`;
          ctx.fill();
          ctx.strokeStyle = '#c43b27';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Jagged splinter spikes
          ctx.translate(b.x, b.y);
          ctx.rotate(b.angle);
          ctx.fillStyle = mat.dark;
          ctx.strokeStyle = '#371b1b';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          const sp = 9 + b.rough * 13;
          ctx.moveTo(-sp * 0.4, -10);
          ctx.lineTo(sp, -4);
          ctx.lineTo(sp * 0.5, 1);
          ctx.lineTo(sp * 1.05, 7);
          ctx.lineTo(-sp * 0.4, 11);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else {
          // Polished sparkle dot
          ctx.save();
          ctx.fillStyle = '#fff5b8';
          ctx.strokeStyle = '#2c7764';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Interactive tool cursor (Chisel in Step 1, Sandpaper in Step 2)
    if (state.cursor.visible && (state.step === 1 || state.step === 2)) {
      const { x, y, active } = state.cursor;
      ctx.save();
      ctx.translate(x, y);
      if (state.step === 1) {
        // Carving radius ring
        const br = order.brush * CELL;
        ctx.beginPath();
        ctx.arc(0, 0, br, 0, Math.PI * 2);
        ctx.strokeStyle = active ? '#20a085' : 'rgba(55, 27, 27, 0.72)';
        ctx.lineWidth = active ? 4 : 3;
        ctx.setLineDash(active ? [] : [6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Tilted steel chisel graphic
        ctx.rotate(active ? -0.58 : -0.45);
        ctx.fillStyle = '#e7edf0';
        ctx.strokeStyle = '#371b1b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(14, -26);
        ctx.lineTo(28, -20);
        ctx.lineTo(8, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Wooden handle
        ctx.fillStyle = '#b9532b';
        ctx.beginPath();
        ctx.roundRect(14, -68, 22, 48, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffc14b';
        ctx.fillRect(14, -26, 22, 8);
      } else {
        // Sandpaper pad graphic
        const sr = 38;
        ctx.beginPath();
        ctx.arc(0, 0, sr, 0, Math.PI * 2);
        ctx.strokeStyle = active ? '#20a085' : 'rgba(55, 27, 27, 0.65)';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.rotate(active ? 0.14 : -0.1);
        ctx.fillStyle = '#c4834c';
        ctx.strokeStyle = '#371b1b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(-26, -18, 52, 36, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#734424';
        for (let i = -18; i <= 18; i += 9) {
          ctx.fillRect(i, -10, 4, 4);
          ctx.fillRect(i + 3, 2, 4, 4);
        }
      }
      ctx.restore();
    }
  }

  // --- Chip Particles ---
  let lastChipTime = 0;
  function spawnChip(canvasX, canvasY, isDust = false) {
    const now = performance.now();
    if (now - lastChipTime < (isDust ? 55 : 42)) return;
    lastChipTime = now;
    const mat = MATERIALS[state.order.mat];
    const chip = document.createElement('i');
    const px = (canvasX / FACE_SIZE) * 100;
    const py = (canvasY / FACE_SIZE) * 100;
    chip.style.left = px + '%';
    chip.style.top = py + '%';
    chip.style.background = isDust ? '#fff0be' : mat.chip;
    if (isDust) {
      chip.style.width = '6px';
      chip.style.height = '6px';
      chip.style.borderRadius = '50%';
    }
    const dx = (Math.random() - 0.5) * 66;
    const dy = -14 - Math.random() * 44;
    const rot = (Math.random() - 0.5) * 260;
    chip.style.setProperty('--dx', dx.toFixed(0) + 'px');
    chip.style.setProperty('--dy', dy.toFixed(0) + 'px');
    chip.style.setProperty('--rot', rot.toFixed(0) + 'deg');
    el.chips.appendChild(chip);
    setTimeout(() => chip.remove(), 500);
  }

  // --- Carving & Sanding Actions ---
  function applyCarveAt(cx, cy) {
    const order = state.order;
    const mat = MATERIALS[order.mat];
    const gx0 = cx / CELL;
    const gy0 = cy / CELL;
    const r = order.brush;
    const innerR = r * 0.42; // Smart-edge assist: outer bevel cleanly scoops letter pockets!
    const minX = Math.max(0, Math.floor(gx0 - r - 1));
    const maxX = Math.min(G - 1, Math.ceil(gx0 + r + 1));
    const minY = Math.max(0, Math.floor(gy0 - r - 1));
    const maxY = Math.min(G - 1, Math.ceil(gy0 + r + 1));

    let didRight = false;
    let didWrong = false;
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const dist = Math.hypot(gx + 0.5 - gx0, gy + 0.5 - gy0);
        if (dist > r) continue;
        const idx = gy * G + gx;
        if (!state.inShape[idx] || state.carved[idx]) continue;

        if (state.shouldCarve[idx]) {
          state.carved[idx] = 1;
          state.carvedRight++;
          didRight = true;
        } else if (dist <= innerR) {
          // Only overcut if center of chisel genuinely slips onto raised surface
          state.carved[idx] = 1;
          state.carvedWrong++;
          didWrong = true;
        }
      }
    }

    if (didRight) {
      SFX.chisel(mat.kind === 'stone');
      spawnChip(cx, cy, false);
    } else if (didWrong) {
      SFX.slip();
      spawnChip(cx, cy, false);
    }
    if (didRight || didWrong) {
      updateCarveUI();
    }
  }

  function applySandAt(cx, cy) {
    let sanded = false;
    for (const b of state.burrs) {
      if (b.rough <= 0) continue;
      const dist = Math.hypot(b.x - cx, b.y - cy);
      if (dist <= 48) {
        b.rough = Math.max(0, b.rough - 0.24);
        sanded = true;
      }
    }
    if (sanded) {
      SFX.sand();
      spawnChip(cx, cy, true);
      updateSandUI();
    }
  }

  function strokeSegment(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist / 10));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      if (state.step === 1) applyCarveAt(x, y);
      else if (state.step === 2) applySandAt(x, y);
    }
    renderFace();
  }

  // --- Scoring Helpers ---
  function getCarveMetrics() {
    const cover = state.carvedRight / state.shouldCarveTotal;
    const overcut = state.carvedWrong / Math.max(1, state.raisedTotal);
    const penaltyMul = state.order.id >= 7 ? 1.45 : state.order.id >= 4 ? 1.2 : 0.95;
    const score = Math.max(0, Math.min(45, 45 * Math.min(1, cover / 0.96) - overcut * 55 * penaltyMul));
    return { cover, overcut, score };
  }

  function getSandRatio() {
    if (!state.burrs.length) return 1;
    let done = 0;
    for (const b of state.burrs) done += (1 - b.rough);
    return done / state.burrs.length;
  }

  function updateQualityPreview() {
    const c = getCarveMetrics();
    const s = getSandRatio();
    if (state.step === 0) {
      el.quality.textContent = `도안 ${state.mirrorScore}점`;
    } else if (state.step === 1) {
      el.quality.textContent = `조각 ${Math.round(c.cover * 100)}%`;
    } else if (state.step === 2) {
      el.quality.textContent = `사포 ${Math.round(s * 100)}%`;
    } else {
      el.quality.textContent = `인주 ${state.inkCount}/3`;
    }
  }

  function updateCarveUI() {
    const { cover, overcut } = getCarveMetrics();
    const pct = Math.min(100, Math.round(cover * 100));
    const missPct = Math.round(overcut * 100);
    const bar = el.foot.querySelector('.bar div');
    const stat = el.foot.querySelector('.foot-stat');
    const btn = el.foot.querySelector('button');
    if (bar) bar.style.width = pct + '%';
    if (stat) stat.textContent = `파내기 ${pct}%${missPct > 0 ? ` · 삐끗 ${missPct}%` : ''}`;
    if (btn) {
      btn.disabled = pct < 45;
      btn.className = pct >= 80 ? 'gold mini' : 'green mini';
      btn.textContent = pct >= 92 ? '조각 완료! →' : '조각 완료';
    }
    updateQualityPreview();
  }

  function updateSandUI() {
    const ratio = getSandRatio();
    const pct = Math.round(ratio * 100);
    const bar = el.foot.querySelector('.bar div');
    const stat = el.foot.querySelector('.foot-stat');
    const btn = el.foot.querySelector('button');
    if (bar) bar.style.width = pct + '%';
    if (stat) stat.textContent = `테두리 매끈함 ${pct}%`;
    if (btn) {
      btn.disabled = pct < 50;
      btn.className = pct >= 85 ? 'gold mini' : 'green mini';
      btn.textContent = pct >= 99 ? '사포 완료! →' : '사포 완료';
    }
    updateQualityPreview();
    if (pct >= 100 && !state.sandAdvanceTimer) {
      showToast('테두리가 매끈하게 다듬어졌어요!');
      state.sandAdvanceTimer = setTimeout(() => {
        state.sandAdvanceTimer = 0;
        if (state.screen === 'work' && state.step === 2) enterStep(3);
      }, 420);
    }
  }

  // --- Screen & Step Management ---
  function showScreen(name) {
    state.screen = name;
    el.lobby.hidden = name !== 'lobby';
    el.work.hidden = name !== 'work';
    el.report.hidden = name !== 'report';
    el.exit.hidden = name === 'lobby';
    if (name === 'lobby') {
      el.stage.textContent = '';
      stopLoops();
      updateLobbyButtons();
    }
  }

  function stopLoops() {
    if (state.gaugeRaf) cancelAnimationFrame(state.gaugeRaf);
    state.gaugeRaf = 0;
    if (state.keyRaf) cancelAnimationFrame(state.keyRaf);
    state.keyRaf = 0;
    if (state.sandAdvanceTimer) clearTimeout(state.sandAdvanceTimer);
    state.sandAdvanceTimer = 0;
    state.keys.clear();
  }

  function updateLobbyButtons() {
    const nextStage = Math.min(STAGES.length, save.unlocked);
    const clearedCount = Object.values(save.records).filter(r => r.bestStars > 0).length;
    el.start.textContent = clearedCount >= STAGES.length
      ? '가게 열기 (명장 모드)'
      : clearedCount > 0 ? `${nextStage}단계 이어하기` : '가게 열기';
  }

  function updateAudioIcon() {
    el.audio.innerHTML = `<svg><use href="#${save.muted ? 'mute' : 'sound'}"/></svg>`;
    el.audio.setAttribute('aria-label', save.muted ? '효과음 켜기 (현재 음소거)' : '효과음 끄기');
  }

  function makeEndlessOrder(idx) {
    const matKeys = Object.keys(MATERIALS);
    const word = ENDLESS_WORDS[(idx * 7 + Math.floor(Math.random() * ENDLESS_WORDS.length)) % ENDLESS_WORDS.length];
    const mat = matKeys[(idx * 3 + Math.floor(Math.random() * matKeys.length)) % matKeys.length];
    const shape = (idx + Math.floor(Math.random() * 2)) % 2 === 0 ? 'square' : 'circle';
    const mode = (idx + Math.floor(Math.random() * 2)) % 2 === 0 ? 'relief' : 'intaglio';
    const client = ENDLESS_CLIENTS[(idx * 5 + Math.floor(Math.random() * ENDLESS_CLIENTS.length)) % ENDLESS_CLIENTS.length];
    const quote = ENDLESS_QUOTES[idx % ENDLESS_QUOTES.length];
    const tier = Math.min(10, idx);
    const distractors = ['normal', 'vflip', 'invert'];
    return {
      id: 100 + idx,
      endlessNo: idx,
      title: `${word} 맞춤 도장`,
      text: word,
      shape,
      mode,
      mat,
      client,
      quote,
      pass: Math.min(85, 70 + Math.floor(tier * 1.5)),
      brush: Math.max(1.8, 2.35 - tier * 0.055),
      burrs: Math.min(22, 12 + tier),
      gaugeW: Math.max(14, 28 - tier * 1.3),
      gaugeSpeed: Math.min(1.42, 0.8 + tier * 0.06),
      distractor: distractors[idx % distractors.length],
      doubleRim: idx >= 4 && idx % 3 === 0
    };
  }

  function startOrder(mode, stageIndex) {
    stopLoops();
    state.mode = mode;
    if (mode === 'campaign') {
      state.stageIdx = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
      state.order = STAGES[state.stageIdx];
    } else {
      state.order = makeEndlessOrder(state.endlessIdx);
    }
    const order = state.order;
    const mat = MATERIALS[order.mat];
    buildMask(order);

    // Update receipt & header
    el.stage.textContent = mode === 'campaign'
      ? `${order.id}단계 · ${order.title}`
      : `무한 의뢰 #${state.endlessIdx}${state.endlessStreak ? ` · 연속 ${state.endlessStreak}건` : ''}`;
    el.client.textContent = order.client;
    el.number.textContent = mode === 'campaign'
      ? `의뢰 #${String(order.id).padStart(2, '0')}`
      : `무한 #${String(state.endlessIdx).padStart(2, '0')}`;
    el.order.textContent = `「${order.text}」 ${order.shape === 'circle' ? '원형' : '사각'}`;
    el.spec.textContent = `${mat.name} · ${order.mode === 'relief' ? '양각' : '음각'}`;
    el.quote.textContent = `"${order.quote}"`;
    el.pass.textContent = String(order.pass);

    renderImpression(el.sample, order, { fromPlayer: false });

    // Apply chop handle colors to match material
    el.chop.style.setProperty('--h1', mat.handle[0]);
    el.chop.style.setProperty('--h2', mat.handle[1]);
    el.chop.style.setProperty('--h3', mat.handle[2]);
    el.chop.style.setProperty('--h4', mat.handle[3]);
    el.chop.querySelector('strong').textContent = [...order.text][0] || '印';

    state.mirrorWrong = 0;
    state.mirrorScore = 15;
    state.inkCount = 0;
    state.stampDone = false;
    state.stampAcc = 0;
    state.cursor = { x: FACE_SIZE / 2, y: FACE_SIZE / 2, visible: false, active: false };

    showScreen('work');
    enterStep(0);
  }

  function enterStep(stepIdx) {
    state.step = stepIdx;
    if (state.gaugeRaf) { cancelAnimationFrame(state.gaugeRaf); state.gaugeRaf = 0; }
    if (state.sandAdvanceTimer) { clearTimeout(state.sandAdvanceTimer); state.sandAdvanceTimer = 0; }

    el.steps.forEach((li, i) => {
      li.classList.toggle('current', i === stepIdx);
      li.classList.toggle('done', i < stepIdx);
    });

    el.choices.hidden = stepIdx !== 0;
    el.board.hidden = !(stepIdx === 1 || stepIdx === 2);
    el.printing.hidden = stepIdx !== 3;
    el.chips.innerHTML = '';

    const order = state.order;

    if (stepIdx === 0) {
      // Step 1: Mirror Design Check
      el.guide.textContent = '좌우 반전 도안을 고르세요';
      el.hint.textContent = '도장은 반대로 새겨야 찍었을 때 바르게 나와요! 왼쪽 견본과 좌우가 뒤집힌 도안을 선택하세요.';
      el.choices.innerHTML = '';

      const correctFirst = Math.random() < 0.5;
      const opts = correctFirst
        ? [{ ok: true, variant: 'mirrored' }, { ok: false, variant: order.distractor }]
        : [{ ok: false, variant: order.distractor }, { ok: true, variant: 'mirrored' }];

      state.choiceButtons = opts.map((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const cv = document.createElement('canvas');
        cv.width = 220;
        cv.height = 220;
        renderChoicePreview(cv, order, opt.variant);
        const label = document.createElement('span');
        label.textContent = `${idx + 1}번 도안`;
        btn.append(cv, label);
        btn.addEventListener('click', () => handleChoice(btn, opt.ok, opt.variant));
        el.choices.appendChild(btn);
        return btn;
      });
      el.foot.innerHTML = '<span>클릭·터치 또는 키보드 <b>1 / 2</b> 키로 선택</span>';
      updateQualityPreview();
    } else if (stepIdx === 1) {
      // Step 2: Precision Carving
      el.guide.textContent = order.mode === 'relief'
        ? '조각칼로 밝은 배경 칸을 파내세요'
        : '조각칼로 밝은 글자 획을 파내세요';
      el.hint.textContent = '드래그로 쓱쓱 파내세요 · 키보드: 방향키 이동 + 스페이스 파내기';
      el.foot.innerHTML = `
        <div class="bar"><div style="width:0%"></div></div>
        <span class="foot-stat">파내기 0%</span>
        <button type="button" class="green mini" id="doneCarve" disabled>조각 완료</button>
      `;
      $('#doneCarve', el.foot).addEventListener('click', () => {
        SFX.ui();
        enterStep(2);
      });
      renderFace();
      updateCarveUI();
      startKeyLoop();
    } else if (stepIdx === 2) {
      // Step 3: Edge Sanding
      el.guide.textContent = '사포로 테두리 거스러미를 다듬으세요';
      el.hint.textContent = '테두리의 주황 원 표시를 문질러 매끈하게 갈아주세요 · 키보드: 방향키 + 스페이스';
      el.foot.innerHTML = `
        <div class="bar"><div style="width:0%"></div></div>
        <span class="foot-stat">테두리 매끈함 0%</span>
        <button type="button" class="green mini" id="doneSand" disabled>사포 완료</button>
      `;
      $('#doneSand', el.foot).addEventListener('click', () => {
        SFX.ui();
        enterStep(3);
      });
      renderFace();
      updateSandUI();
      startKeyLoop();
    } else if (stepIdx === 3) {
      // Step 4: Ink Dab & Stamp Inspection
      state.inkCount = 0;
      state.stampDone = false;
      el.chop.classList.remove('down');
      el.chop.style.setProperty('--red', '#79432b');
      imprintCanvas.classList.remove('stamped');
      imprintCanvas.getContext('2d').clearRect(0, 0, imprintCanvas.width, imprintCanvas.height);

      // Set target green window on gauge
      const gw = order.gaugeW;
      const start = Math.round(24 + Math.random() * (52 - gw * 0.5));
      state.gaugeStart = Math.max(12, Math.min(88 - gw, start));
      el.target.style.left = state.gaugeStart + '%';
      el.target.style.width = gw + '%';
      el.needle.style.left = '0%';
      el.gauge.style.opacity = '0.45';

      el.guide.textContent = '인주에 도장을 톡톡 묻히세요';
      el.hint.textContent = '인주 버튼을 3번 눌러 빨간 인주를 골고루 묻히세요 (스페이스 가능)';
      el.foot.innerHTML = '<button type="button" class="ink" id="inkBtn">인주 톡톡 묻히기 (0/3)</button>';
      $('#inkBtn', el.foot).addEventListener('click', handleInkDab);
      updateQualityPreview();
    }
  }

  function handleChoice(btn, ok, variant) {
    if (state.step !== 0) return;
    if (ok) {
      btn.classList.add('right');
      SFX.correct();
      state.choiceButtons.forEach(b => b.disabled = true);
      showToast('정확해요! 좌우 반전 도안 확인 완료');
      setTimeout(() => {
        if (state.screen === 'work' && state.step === 0) enterStep(1);
      }, 360);
    } else {
      state.mirrorWrong++;
      state.mirrorScore = Math.max(3, 15 - state.mirrorWrong * 5);
      btn.classList.remove('wrong');
      void btn.offsetWidth;
      btn.classList.add('wrong');
      SFX.wrong();
      const tip = variant === 'vflip'
        ? '앗, 그건 위아래가 뒤집힌 도안이에요! 좌우 반전을 고르세요.'
        : variant === 'invert'
          ? '앗, 음각·양각이 반대예요! 의뢰서의 파낼 부분을 확인하세요.'
          : '앗, 그대로 새기면 찍었을 때 거꾸로 나와요! 좌우 반전 도안을 고르세요.';
      showToast(tip, 2400);
      updateQualityPreview();
    }
  }

  function handleInkDab() {
    if (state.step !== 3 || state.inkCount >= 3) return;
    state.inkCount++;
    SFX.ink(state.inkCount);
    el.chop.classList.add('down');
    setTimeout(() => el.chop.classList.remove('down'), 120);

    const reds = ['#79432b', '#a83424', '#c92e22', '#e12b20'];
    el.chop.style.setProperty('--red', reds[state.inkCount]);
    updateQualityPreview();

    const btn = $('#inkBtn', el.foot);
    if (state.inkCount < 3) {
      if (btn) btn.textContent = `인주 톡톡 묻히기 (${state.inkCount}/3)`;
    } else {
      startStampGauge();
    }
  }

  function startStampGauge() {
    el.guide.textContent = '초록 구간에서 도장을 꾹 찍으세요!';
    el.hint.textContent = '바늘이 초록 칸 안에 왔을 때 버튼이나 시험지, 스페이스를 누르세요';
    el.gauge.style.opacity = '1';
    el.foot.innerHTML = '<button type="button" class="gold" id="stampBtn">지금 꾹 찍기! (Space)</button>';
    $('#stampBtn', el.foot).addEventListener('click', handleStampPress);

    state.gaugePos = 0;
    state.gaugeDir = 1;
    state.gaugeLastTime = performance.now();

    function tick(now) {
      if (state.screen !== 'work' || state.step !== 3 || state.stampDone) return;
      const dt = Math.min(0.05, (now - state.gaugeLastTime) / 1000);
      state.gaugeLastTime = now;
      state.gaugePos += state.gaugeDir * state.order.gaugeSpeed * 100 * dt;
      if (state.gaugePos >= 100) {
        state.gaugePos = 100;
        state.gaugeDir = -1;
      } else if (state.gaugePos <= 0) {
        state.gaugePos = 0;
        state.gaugeDir = 1;
      }
      el.needle.style.left = state.gaugePos.toFixed(2) + '%';
      state.gaugeRaf = requestAnimationFrame(tick);
    }
    state.gaugeRaf = requestAnimationFrame(tick);
  }

  function handleStampPress() {
    if (state.step !== 3 || state.inkCount < 3 || state.stampDone) return;
    state.stampDone = true;
    if (state.gaugeRaf) { cancelAnimationFrame(state.gaugeRaf); state.gaugeRaf = 0; }

    const btn = $('#stampBtn', el.foot);
    if (btn) btn.disabled = true;

    const gw = state.order.gaugeW;
    const center = state.gaugeStart + gw / 2;
    const half = gw / 2;
    const dist = Math.abs(state.gaugePos - center);
    let acc;
    if (dist <= half) {
      // Inside green zone: 88% ~ 100%
      acc = 1 - (dist / half) * 0.12;
    } else {
      // Outside green zone: decays smoothly
      acc = Math.max(0.25, 0.85 - ((dist - half) / 48) * 0.65);
    }
    state.stampAcc = acc;

    // Stamp animation & real imprint reveal
    el.chop.classList.add('down');
    SFX.stamp();
    renderImpression(imprintCanvas, state.order, {
      fromPlayer: true,
      inkStrength: state.inkCount / 3,
      sandRatio: getSandRatio(),
      pressureAcc: acc,
      paperBg: false
    });
    setTimeout(() => {
      el.chop.classList.remove('down');
      imprintCanvas.classList.add('stamped');
    }, 150);

    setTimeout(() => {
      if (state.screen === 'work' && state.step === 3) finishOrder();
    }, 640);
  }

  function finishOrder() {
    const order = state.order;
    const mirrorPts = state.mirrorScore; // 0..15
    const carve = getCarveMetrics(); // 0..45
    const sandRatio = getSandRatio();
    const sandPts = sandRatio * 20; // 0..20
    const stampPts = (state.inkCount / 3) * 6 + state.stampAcc * 14; // 0..20

    const total = Math.max(0, Math.min(100, Math.round(mirrorPts + carve.score + sandPts + stampPts)));
    const passed = total >= order.pass;
    let stars = 0;
    if (passed) {
      stars = 1;
      if (total >= Math.min(90, order.pass + 8)) stars = 2;
      if (total >= Math.min(95, order.pass + 15) || total >= 92) stars = 3;
    }

    // Save progress
    save.totalStamped++;
    if (state.mode === 'campaign') {
      const rec = save.records[order.id] || { bestScore: 0, bestStars: 0, clears: 0 };
      rec.bestScore = Math.max(rec.bestScore, total);
      rec.bestStars = Math.max(rec.bestStars, stars);
      if (passed) {
        rec.clears++;
        if (order.id >= save.unlocked && order.id < STAGES.length) {
          save.unlocked = order.id + 1;
        }
      }
      save.records[order.id] = rec;
    } else {
      if (passed) {
        state.endlessStreak++;
        save.endless.totalClears++;
        save.endless.bestStreak = Math.max(save.endless.bestStreak, state.endlessStreak);
        save.endless.bestScore = Math.max(save.endless.bestScore, total);
      } else {
        state.endlessStreak = 0;
      }
    }
    writeSave();

    state.lastResult = {
      order,
      mode: state.mode,
      endlessNo: state.endlessIdx,
      endlessStreak: state.endlessStreak,
      total,
      passed,
      stars,
      breakdown: {
        mirror: Math.round(mirrorPts),
        carve: Math.round(carve.score),
        sand: Math.round(sandPts),
        stamp: Math.round(stampPts)
      },
      sandRatio,
      stampAcc: state.stampAcc
    };

    // Populate report UI
    el.verdict.textContent = !passed
      ? `검수 보류! 기준 ${order.pass}점에 조금 못 미쳤어요`
      : stars === 3 ? '완벽 납품! 골목 명장의 솜씨'
        : stars === 2 ? '납품 합격! 손님이 흡족해해요'
          : '납품 통과! 다음엔 더 선명하게';

    el.stars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    el.points.textContent = `${total}점`;
    el.details.innerHTML = [
      ['도안 확인', `${Math.round(mirrorPts)} / 15`],
      ['조각 정밀', `${Math.round(carve.score)} / 45`],
      ['사포 마감', `${Math.round(sandPts)} / 20`],
      ['인주 검수', `${Math.round(stampPts)} / 20`]
    ].map(([k, v]) => `<div class="detail-row"><span>${k}</span><b>${v}</b></div>`).join('');

    const quotes3 = [
      `"와, 인주가 한 점도 안 번지고 쨍하네요! 단골 예약입니다!"`,
      `"역시 이 골목 도장집이 최고예요. 복이 절로 들어오겠어요!"`
    ];
    const quotesOk = [
      `"깔끔하게 잘 나왔네요! 바로 장부에 찍어 써야겠어요."`,
      `"수제 도장 맛이 살아있어요. 다음에도 또 맡길게요!"`
    ];
    const quotesFail = [
      `"음, 글자 획이 살짝 흐리거나 거스러미가 남았어요. 다시 한 번 깎아볼까요?"`,
      `"조금만 더 꼼꼼히 파고 초록 칸에서 꾹 눌러주면 완벽할 거예요!"`
    ];
    const pool = !passed ? quotesFail : stars === 3 ? quotes3 : quotesOk;
    el.note.textContent = pool[total % pool.length];

    renderImpression(el.proof, order, {
      fromPlayer: true,
      inkStrength: state.inkCount / 3,
      sandRatio,
      pressureAcc: state.stampAcc,
      paperBg: true
    });

    if (!passed) {
      el.next.textContent = '바로 다시 도전 ↺';
    } else if (state.mode === 'campaign') {
      el.next.textContent = state.stageIdx + 1 < STAGES.length ? '다음 의뢰 →' : '무한 의뢰 도전 ∞';
    } else {
      el.next.textContent = `다음 무한 의뢰 (#${state.endlessIdx + 1}) →`;
    }

    showScreen('report');
    SFX.fanfare(stars);
  }

  // --- 1080x1350 Award Certificate PNG Generator ---
  function downloadAward() {
    if (!state.lastResult) return;
    SFX.ui();
    const res = state.lastResult;
    const { order, total, stars, passed, breakdown } = res;
    const mat = MATERIALS[order.mat];

    const W = 1080;
    const H = 1350;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');

    // Warm hanji background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fff7de');
    bg.addColorStop(0.5, '#ffefc8');
    bg.addColorStop(1, '#f8e0ae');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle paper fibers
    ctx.fillStyle = 'rgba(176, 128, 72, 0.08)';
    for (let i = 0; i < 180; i++) {
      const x = (i * 173) % W;
      const y = (i * 251) % H;
      ctx.fillRect(x, y, 18 + (i % 24), 2);
    }

    // Traditional double certificate border
    ctx.strokeStyle = '#371b1b';
    ctx.lineWidth = 12;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    ctx.strokeStyle = '#c13326';
    ctx.lineWidth = 6;
    ctx.strokeRect(52, 52, W - 104, H - 104);

    ctx.strokeStyle = '#d3953d';
    ctx.lineWidth = 3;
    ctx.strokeRect(66, 66, W - 132, H - 132);

    // Corner decorative squares
    [[52, 52], [W - 92, 52], [52, H - 92], [W - 92, H - 92]].forEach(([x, y]) => {
      ctx.fillStyle = '#c13326';
      ctx.fillRect(x, y, 40, 40);
      ctx.strokeStyle = '#ffdf8c';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 8, y + 8, 24, 24);
    });

    // Top emblem ribbon
    ctx.fillStyle = '#265955';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 220, 96, 440, 56, 14);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#371b1b';
    ctx.stroke();

    ctx.fillStyle = '#fff3c6';
    ctx.font = '900 28px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('동네 열쇠·도장집 공식 인증', W / 2, 124);

    // Main Certificate Title
    ctx.fillStyle = '#3d1c19';
    ctx.font = '900 66px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText(passed ? '도장 검수 상장' : '도장 검수 기록증', W / 2, 224);

    // Sub-heading: stage / endless + order
    const subText = res.mode === 'campaign'
      ? `제 ${order.id}단계 · ${order.title} (${mat.name} / ${order.mode === 'relief' ? '양각' : '음각'})`
      : `무한 의뢰 #${res.endlessNo} · ${order.title} (${mat.name} / 연속 ${res.endlessStreak}건)`;
    ctx.fillStyle = '#8b4324';
    ctx.font = '700 28px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText(subText, W / 2, 286);

    // Center showcase box for stamped impression
    ctx.fillStyle = '#fff9e8';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 210, 330, 420, 420, 24);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#c89253';
    ctx.stroke();

    // Draw player's actual stamped proof centered
    ctx.drawImage(el.proof, W / 2 - 190, 350, 380, 380);

    // Cat boss medallion at top-right of proof card
    if (bossImg.complete && bossImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(W - 186, 420, 74, 0, Math.PI * 2);
      ctx.fillStyle = '#ffdf88';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#371b1b';
      ctx.stroke();
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bossImg, W - 252, 354, 132, 123);
      ctx.restore();
    }

    // Score & Stars
    ctx.fillStyle = '#c13326';
    ctx.font = '900 84px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText(`${total}점`, W / 2, 822);

    ctx.fillStyle = '#ffaa18';
    ctx.strokeStyle = '#6f3216';
    ctx.lineWidth = 4;
    ctx.font = '900 62px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    ctx.strokeText(starStr, W / 2, 896);
    ctx.fillText(starStr, W / 2, 896);

    // Rank pill
    const rank = !passed ? '수습 조각사 (재도전 권장)'
      : stars === 3 ? '전설의 골목 도장 명장'
        : stars === 2 ? '숙련 골목 도장 장인'
          : '성실한 동네 도장공';
    ctx.fillStyle = passed ? '#ffbf42' : '#d6b68c';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 210, 940, 420, 56, 28);
    ctx.fill();
    ctx.strokeStyle = '#371b1b';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#471e15';
    ctx.font = '900 28px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText(rank, W / 2, 969);

    // 4-step breakdown bars
    const rows = [
      ['도안 확인', breakdown.mirror, 15],
      ['조각 정밀', breakdown.carve, 45],
      ['사포 마감', breakdown.sand, 20],
      ['인주 검수', breakdown.stamp, 20]
    ];
    let ry = 1036;
    rows.forEach(([label, val, max]) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#5a2b1c';
      ctx.font = '700 25px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
      ctx.fillText(label, 148, ry);

      // Bar track
      ctx.fillStyle = '#e5c28a';
      ctx.beginPath();
      ctx.roundRect(300, ry - 14, 520, 26, 13);
      ctx.fill();
      ctx.strokeStyle = '#5b2b1d';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Bar fill
      const fw = Math.max(12, Math.round((val / max) * 514));
      ctx.fillStyle = val / max >= 0.8 ? '#277a66' : '#d96c2b';
      ctx.beginPath();
      ctx.roundRect(303, ry - 11, fw, 20, 10);
      ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = '#3d1c19';
      ctx.font = '900 25px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
      ctx.fillText(`${val} / ${max}`, 932, ry);
      ry += 44;
    });

    // Footer date & shop stamp
    const d = new Date();
    const dateStr = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#754229';
    ctx.font = '700 24px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText(`발급일: ${dateStr} · 누적 납품 ${save.totalStamped}건`, 124, 1248);

    // Small red owner seal at bottom-right
    ctx.strokeStyle = '#c13326';
    ctx.lineWidth = 5;
    ctx.strokeRect(866, 1206, 78, 78);
    ctx.fillStyle = '#c13326';
    ctx.textAlign = 'center';
    ctx.font = '900 30px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    ctx.fillText('명장', 905, 1232);
    ctx.fillText('검수', 905, 1264);

    const filename = res.mode === 'campaign'
      ? `stamp-carver-stage${order.id}-award.png`
      : `stamp-carver-endless${res.endlessNo}-award.png`;

    const dataUrl = cv.toDataURL('image/png');
    window.__lastAward = { width: W, height: H, filename, bytes: Math.round((dataUrl.length * 3) / 4) };

    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('1080×1350 명장 상장 PNG를 저장했어요!');
  }

  // --- Modals (Orders Ledger & Help) ---
  function openOrdersModal() {
    SFX.ui();
    const totalStars = Object.values(save.records).reduce((s, r) => s + (r.bestStars || 0), 0);
    el.modalTitle.textContent = '의뢰 장부 (1~10단계)';
    el.contents.innerHTML = `
      <div class="meta-row">
        <span>획득 별 <b>★ ${totalStars} / 30</b></span>
        <span>무한 최고 연속 <b>${save.endless.bestStreak}건</b></span>
      </div>
      <div id="list"></div>
      <button type="button" class="green" id="modalEndless">∞ 무한 의뢰 바로 시작</button>
    `;
    const list = $('#list', el.contents);
    STAGES.forEach((st, idx) => {
      const unlocked = st.id <= save.unlocked;
      const rec = save.records[st.id];
      const btn = document.createElement('button');
      btn.type = 'button';
      if (!unlocked) {
        btn.disabled = true;
        btn.className = 'locked';
        btn.innerHTML = `<span>${st.id}. ${st.title}</span><small>잠김</small>`;
      } else {
        const starText = rec && rec.bestStars ? '★'.repeat(rec.bestStars) + '☆'.repeat(3 - rec.bestStars) : '도전';
        btn.className = rec && rec.bestStars ? 'cleared' : '';
        btn.innerHTML = `<span>${st.id}. ${st.text} (${st.mode === 'relief' ? '양각' : '음각'})</span><small>${starText}</small>`;
        btn.addEventListener('click', () => {
          SFX.ui();
          el.modal.close();
          startOrder('campaign', idx);
        });
      }
      list.appendChild(btn);
    });
    $('#modalEndless', el.contents).addEventListener('click', () => {
      SFX.ui();
      el.modal.close();
      state.endlessIdx = 1;
      state.endlessStreak = 0;
      startOrder('endless', 0);
    });
    el.modal.showModal();
  }

  function openHelpModal() {
    SFX.ui();
    el.modalTitle.textContent = '동네 도장집 작업 안내';
    el.contents.innerHTML = `
      <p><b>1. 도안 확인</b> : 도장은 찍으면 좌우가 뒤집혀요! 견본 인영과 좌우 반전된 도안을 고르세요. (키보드 <b>1 / 2</b>)</p>
      <p><b>2. 조각칼 파내기</b> : 밝게 표시된 구역을 드래그해서 파내세요. 양각은 배경을, 음각은 글자를 파냅니다.</p>
      <p><b>3. 사포 다듬기</b> : 테두리의 주황 거스러미를 문질러 매끈하게 갈아주세요.</p>
      <p><b>4. 인주 검수</b> : 인주를 3번 톡톡 묻힌 뒤, 바늘이 초록 구간에 올 때 꾹 찍으세요!</p>
      <p><b>조작 안내</b> : 마우스·터치 드래그 모두 지원하며, 키보드는 <b>방향키/WASD + 스페이스</b>로 조각·사포질, <b>엔터</b>로 다음 단계, <b>M</b>으로 음소거할 수 있어요.</p>
    `;
    el.modal.showModal();
  }

  // --- Pointer Events on #face ---
  function getCanvasCoords(e) {
    const rect = el.face.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * FACE_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * FACE_SIZE
    };
  }

  el.face.addEventListener('pointerdown', (e) => {
    if (state.screen !== 'work' || (state.step !== 1 && state.step !== 2)) return;
    e.preventDefault();
    try { el.face.setPointerCapture(e.pointerId); } catch (_) {}
    const pt = getCanvasCoords(e);
    state.pointerDown = true;
    state.lastPt = pt;
    state.cursor = { x: pt.x, y: pt.y, visible: true, active: true };
    strokeSegment(pt.x, pt.y, pt.x, pt.y);
  });

  el.face.addEventListener('pointermove', (e) => {
    if (state.screen !== 'work' || (state.step !== 1 && state.step !== 2)) return;
    const pt = getCanvasCoords(e);
    state.cursor.x = pt.x;
    state.cursor.y = pt.y;
    state.cursor.visible = true;
    if (state.pointerDown && state.lastPt) {
      e.preventDefault();
      strokeSegment(state.lastPt.x, state.lastPt.y, pt.x, pt.y);
      state.lastPt = pt;
    } else {
      renderFace();
    }
  });

  function endPointer() {
    state.pointerDown = false;
    state.lastPt = null;
    state.cursor.active = false;
    if (state.screen === 'work' && (state.step === 1 || state.step === 2)) renderFace();
  }
  el.face.addEventListener('pointerup', endPointer);
  el.face.addEventListener('pointercancel', endPointer);
  el.face.addEventListener('pointerleave', () => {
    if (!state.pointerDown) {
      state.cursor.visible = false;
      if (state.screen === 'work' && (state.step === 1 || state.step === 2)) renderFace();
    }
  });

  // --- Keyboard Loop for Carving & Sanding ---
  function startKeyLoop() {
    if (state.keyRaf) return;
    let last = performance.now();
    function loop(now) {
      if (state.screen !== 'work' || (state.step !== 1 && state.step !== 2)) {
        state.keyRaf = 0;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let dx = 0;
      let dy = 0;
      if (state.keys.has('ArrowLeft') || state.keys.has('KeyA')) dx -= 1;
      if (state.keys.has('ArrowRight') || state.keys.has('KeyD')) dx += 1;
      if (state.keys.has('ArrowUp') || state.keys.has('KeyW')) dy -= 1;
      if (state.keys.has('ArrowDown') || state.keys.has('KeyS')) dy += 1;
      const carving = state.keys.has('Space');

      if (dx !== 0 || dy !== 0 || carving) {
        const len = Math.hypot(dx, dy) || 1;
        const speed = 340;
        const ox = state.cursor.x;
        const oy = state.cursor.y;
        const nx = Math.max(42, Math.min(FACE_SIZE - 42, ox + (dx / len) * speed * dt));
        const ny = Math.max(42, Math.min(FACE_SIZE - 42, oy + (dy / len) * speed * dt));
        state.cursor.x = nx;
        state.cursor.y = ny;
        state.cursor.visible = true;
        state.cursor.active = carving;
        if (carving) {
          strokeSegment(ox, oy, nx, ny);
        } else {
          renderFace();
        }
      }
      state.keyRaf = requestAnimationFrame(loop);
    }
    state.keyRaf = requestAnimationFrame(loop);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && el.modal.open) {
      el.modal.close();
      return;
    }
    if (el.modal.open) return;

    if (e.code === 'KeyM') {
      toggleMute();
      return;
    }

    if (state.screen === 'work') {
      if (state.step === 0) {
        if (e.key === '1' && state.choiceButtons[0]) state.choiceButtons[0].click();
        else if (e.key === '2' && state.choiceButtons[1]) state.choiceButtons[1].click();
        return;
      }
      if (state.step === 1 || state.step === 2) {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(e.code)) {
          e.preventDefault();
          state.keys.add(e.code);
          state.cursor.visible = true;
          if (e.code === 'Space') {
            state.cursor.active = true;
            strokeSegment(state.cursor.x, state.cursor.y, state.cursor.x, state.cursor.y);
          }
          startKeyLoop();
        } else if (e.code === 'Enter') {
          const btn = el.foot.querySelector('button:not(:disabled)');
          if (btn) btn.click();
        }
        return;
      }
      if (state.step === 3 && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        if (state.inkCount < 3) handleInkDab();
        else handleStampPress();
      }
    } else if (state.screen === 'report') {
      if (e.code === 'Enter') el.next.click();
      else if (e.code === 'KeyR') el.retry.click();
    }
  });

  window.addEventListener('keyup', (e) => {
    state.keys.delete(e.code);
    if (e.code === 'Space') state.cursor.active = false;
  });

  // --- Wire UI Buttons ---
  function toggleMute() {
    save.muted = !save.muted;
    writeSave();
    updateAudioIcon();
    if (!save.muted) SFX.ui();
    showToast(save.muted ? '효과음을 음소거했어요' : '효과음을 켰어요', 1400);
  }

  el.audio.addEventListener('click', toggleMute);
  el.help.addEventListener('click', openHelpModal);
  el.orders.addEventListener('click', openOrdersModal);
  el.close.addEventListener('click', () => { SFX.ui(); el.modal.close(); });
  el.modal.addEventListener('click', (e) => { if (e.target === el.modal) el.modal.close(); });

  el.exit.addEventListener('click', () => {
    SFX.ui();
    showScreen('lobby');
  });

  el.start.addEventListener('click', () => {
    SFX.ui();
    const targetIdx = Math.min(STAGES.length - 1, save.unlocked - 1);
    startOrder('campaign', targetIdx);
  });

  el.endless.addEventListener('click', () => {
    SFX.ui();
    state.endlessIdx = 1;
    state.endlessStreak = 0;
    startOrder('endless', 0);
  });

  el.sheet.addEventListener('click', () => {
    if (state.step === 3 && state.inkCount >= 3 && !state.stampDone) {
      handleStampPress();
    }
  });

  el.retry.addEventListener('click', () => {
    SFX.ui();
    if (state.mode === 'campaign') {
      startOrder('campaign', state.stageIdx);
    } else {
      startOrder('endless', 0);
    }
  });

  el.next.addEventListener('click', () => {
    SFX.ui();
    const res = state.lastResult;
    if (!res || !res.passed) {
      // Instant retry on fail
      if (state.mode === 'campaign') startOrder('campaign', state.stageIdx);
      else startOrder('endless', 0);
      return;
    }
    if (state.mode === 'campaign') {
      if (state.stageIdx + 1 < STAGES.length) {
        startOrder('campaign', state.stageIdx + 1);
      } else {
        state.endlessIdx = 1;
        state.endlessStreak = 0;
        startOrder('endless', 0);
      }
    } else {
      state.endlessIdx++;
      startOrder('endless', 0);
    }
  });

  el.download.addEventListener('click', downloadAward);

  // Initialize
  updateAudioIcon();
  updateLobbyButtons();
  showScreen('lobby');
})();
