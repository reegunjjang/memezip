/* Fictional container catalog & procedural stage generator (zero real brands) */
(function () {
  const TYPES = {
    yogurt: {
      id: 'yogurt',
      label: '요거트',
      shape: 'round',
      rx: 138,
      ry: 138,
      rimWidth: 16,
      baseTension: 0.92,
      baseAngleTol: 0.56,
      accent: '#2563eb',
      chipBg: '#eff6ff',
      flavors: [
        {
          name: '아침쏙 플레인',
          lidTop: '#60a5fa',
          lidAccent: '#1d4ed8',
          fill: '#fffdf8',
          fill2: '#f4efe4',
          swirl: '#ebe4d5',
          specks: null,
          badge: 'PLAIN'
        },
        {
          name: '딸기쏙 요거트',
          lidTop: '#fb7185',
          lidAccent: '#be123c',
          fill: '#fff0f3',
          fill2: '#ffd6df',
          swirl: '#f9bccb',
          specks: '#e11d48',
          badge: 'BERRY'
        },
        {
          name: '블루베리쏙',
          lidTop: '#a78bfa',
          lidAccent: '#5b21b6',
          fill: '#f5f0ff',
          fill2: '#e4d8ff',
          swirl: '#cbb8fb',
          specks: '#5b21b6',
          badge: 'PURPLE'
        }
      ]
    },
    jelly: {
      id: 'jelly',
      label: '컵젤리',
      shape: 'jelly',
      rx: 132,
      ry: 132,
      rimWidth: 15,
      baseTension: 0.98,
      baseAngleTol: 0.48,
      accent: '#ea580c',
      chipBg: '#fff7ed',
      flavors: [
        {
          name: '탱글 복숭아',
          lidTop: '#fdba74',
          lidAccent: '#c2410c',
          fill: '#ffd9be',
          fill2: '#ff9e73',
          swirl: '#ffeede',
          specks: 'bubble',
          badge: 'PEACH'
        },
        {
          name: '상큼 포도',
          lidTop: '#c084fc',
          lidAccent: '#6b21a8',
          fill: '#e9d5ff',
          fill2: '#a855f7',
          swirl: '#f3e8ff',
          specks: 'bubble',
          badge: 'GRAPE'
        },
        {
          name: '톡톡 유자',
          lidTop: '#fde047',
          lidAccent: '#a16207',
          fill: '#fef9c3',
          fill2: '#facc15',
          swirl: '#fffde7',
          specks: 'bubble',
          badge: 'YUJA'
        }
      ]
    },
    pudding: {
      id: 'pudding',
      label: '푸딩',
      shape: 'pudding',
      rx: 136,
      ry: 136,
      rimWidth: 18,
      baseTension: 1.08,
      baseAngleTol: 0.50,
      accent: '#b45309',
      chipBg: '#fffbeb',
      flavors: [
        {
          name: '몽글 커스터드',
          lidTop: '#fbbf24',
          lidAccent: '#92400e',
          fill: '#fef08a',
          fill2: '#f59e0b',
          swirl: '#78350f',
          specks: 'caramel',
          badge: 'CUSTARD'
        },
        {
          name: '진한 말차푸딩',
          lidTop: '#4ade80',
          lidAccent: '#166534',
          fill: '#d9f99d',
          fill2: '#65a30d',
          swirl: '#365314',
          specks: 'caramel',
          badge: 'MATCHA'
        },
        {
          name: '달콤 흑당푸딩',
          lidTop: '#d6a575',
          lidAccent: '#713f12',
          fill: '#f7e5cc',
          fill2: '#c08552',
          swirl: '#451a03',
          specks: 'caramel',
          badge: 'BROWN'
        }
      ]
    },
    family: {
      id: 'family',
      label: '대용량 팩',
      shape: 'rect',
      rx: 170,
      ry: 132,
      rimWidth: 20,
      baseTension: 1.14,
      baseAngleTol: 0.46,
      accent: '#0f766e',
      chipBg: '#f0fdfa',
      flavors: [
        {
          name: '든든 패밀리팩',
          lidTop: '#2dd4bf',
          lidAccent: '#0f766e',
          fill: '#ffffff',
          fill2: '#e8f4f2',
          swirl: '#d1e7e3',
          specks: null,
          badge: '900g'
        },
        {
          name: '빅 그릭팩',
          lidTop: '#38bdf8',
          lidAccent: '#0369a1',
          fill: '#fdfef9',
          fill2: '#e9eff5',
          swirl: '#d4dfea',
          specks: null,
          badge: '1.2kg'
        }
      ]
    }
  };

  const WIN_COMMENTS = [
    '뚜껑에 한 방울도 안 묻음!',
    '은박지 수거 박물관 전시 감',
    '이건 유네스코 무형문화유산',
    'ASMR 장인 강림하셨습니다',
    '방금 소리 진짜 찰졌다…',
    '외과의사급 손목 스냅!',
    '완벽 그 자체 퐁!'
  ];

  const FAIL_COMMENTS = [
    { title: '손잡이만 똑 떨어짐', sub: '결국 숟가락으로 뚫어서 먹었습니다.' },
    { title: '가장자리만 찢어짐', sub: '한 겹 남은 비닐과 눈싸움 시작…' },
    { title: '삐딱 대참사 발생', sub: '대각선으로 뜯으면 안 된다고 했잖아요.' },
    { title: '요거트 공중 부양!', sub: '셔츠에 흰 방울이 예술적으로 튀었습니다.' },
    { title: '장력 초과 폭발', sub: '조금만 더 천천히 당길걸 그랬어요.' }
  ];

  function getRank(streak) {
    if (streak <= 0) return { title: '뚜껑 찢김 피해자', badge: '도전 시작' };
    if (streak <= 2) return { title: '은박지 입문자', badge: '새싹' };
    if (streak <= 4) return { title: '아침 간식 생존자', badge: '평범' };
    if (streak <= 7) return { title: '무결점 개봉 기사', badge: '우수' };
    if (streak <= 11) return { title: '뚜껑 외과의사', badge: '장인' };
    if (streak <= 16) return { title: '전설의 퐁 마스터', badge: '전설' };
    return { title: '인간 개봉기 (국보급)', badge: '신화' };
  }

  function makeStage(stageNum) {
    // Stage 1: yogurt, 2: jelly, 3: pudding, 4: yogurt, 5: family boss, then rich mix
    let typeKey;
    if (stageNum === 1) typeKey = 'yogurt';
    else if (stageNum === 2) typeKey = 'jelly';
    else if (stageNum === 3) typeKey = 'pudding';
    else if (stageNum === 4) typeKey = 'yogurt';
    else if (stageNum % 5 === 0) typeKey = 'family';
    else {
      const pool = ['yogurt', 'jelly', 'pudding', 'yogurt', 'pudding', 'jelly'];
      typeKey = pool[(stageNum + Math.floor(Math.random() * 2)) % pool.length];
    }

    const t = TYPES[typeKey];
    const flavor = t.flavors[(stageNum - 1 + (stageNum > 4 ? Math.floor(Math.random() * t.flavors.length) : 0)) % t.flavors.length];
    const diff = Math.min(1.65, (stageNum - 1) * 0.085);

    // Peel direction: mostly straight up, gently tilted left/right after stage 1
    let angleDeg = -90;
    if (stageNum >= 2) {
      const choices = typeKey === 'family' ? [-90, -82, -98] : [-90, -104, -76, -96, -84];
      angleDeg = choices[(stageNum * 3) % choices.length];
    }
    const peelAngle = (angleDeg * Math.PI) / 180;

    // Sticky heat-seal zones along peel progress [start, end, extraResist]
    const stickyZones = [];
    if (typeKey === 'yogurt') {
      if (stageNum >= 4) {
        stickyZones.push({ start: 0.62, end: 0.78, mult: 1.5 + diff * 0.15 });
      } else {
        stickyZones.push({ start: 0.56, end: 0.68, mult: 1.32 });
      }
    } else if (typeKey === 'jelly') {
      stickyZones.push({ start: 0.34, end: 0.46, mult: 1.45 + diff * 0.12 });
      if (stageNum >= 6) {
        stickyZones.push({ start: 0.74, end: 0.86, mult: 1.55 + diff * 0.1 });
      }
    } else if (typeKey === 'pudding') {
      stickyZones.push({ start: 0.28, end: 0.42, mult: 1.6 + diff * 0.12 });
      stickyZones.push({ start: 0.68, end: 0.83, mult: 1.72 + diff * 0.15 });
    } else if (typeKey === 'family') {
      stickyZones.push({ start: 0.18, end: 0.32, mult: 1.65 + diff * 0.1 });
      stickyZones.push({ start: 0.48, end: 0.60, mult: 1.55 + diff * 0.12 });
      stickyZones.push({ start: 0.76, end: 0.90, mult: 1.85 + diff * 0.14 });
    }

    // Angle wobble intensifies slightly on jelly & high streaks
    const wobbleAmp = (typeKey === 'jelly' ? 0.18 : typeKey === 'family' ? 0.14 : 0.09) + Math.min(0.18, diff * 0.09);

    return {
      stageNum,
      type: typeKey,
      label: t.label,
      shape: t.shape,
      rx: t.rx,
      ry: t.ry,
      rimWidth: t.rimWidth,
      accent: t.accent,
      chipBg: t.chipBg,
      flavor,
      peelAngle,
      angleDeg,
      tensionScale: t.baseTension + diff * 0.32,
      angleTol: Math.max(0.32, t.baseAngleTol - diff * 0.10),
      stickyZones,
      wobbleAmp,
      peelDistance: t.ry * 1.72
    };
  }

  window.CupCatalog = {
    TYPES,
    WIN_COMMENTS,
    FAIL_COMMENTS,
    getRank,
    makeStage
  };
})();
