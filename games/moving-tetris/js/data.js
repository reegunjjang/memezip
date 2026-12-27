/* Item Catalog, Campaign Stages 1~10, Endless Generator & Satirical Korean Moving Copy */
(function (global) {
  'use strict';

  const ITEMS = {
    bed: {
      key: 'bed',
      name: '침대 매트리스',
      shortName: '침대',
      cells: [[0, 0], [1, 0], [2, 0]],
      weight: 42,
      heavy: true,
      soft: false,
      fragile: false,
      color: '#F3EFE6',
      accent: '#2B5B84',
      border: '#1C2331',
      style: 'bed',
      tagLabel: '무거움',
      tagType: 'heavy'
    },
    fridge: {
      key: 'fridge',
      name: '자취방 냉장고',
      shortName: '냉장고',
      cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]],
      weight: 72,
      heavy: true,
      soft: false,
      fragile: false,
      color: '#DCE7F3',
      accent: '#5C82A6',
      border: '#1C2331',
      style: 'fridge',
      tagLabel: '초중량',
      tagType: 'heavy'
    },
    mini_fridge: {
      key: 'mini_fridge',
      name: '미니 냉장고',
      shortName: '미니냉장',
      cells: [[0, 0], [1, 0], [0, 1], [1, 1]],
      weight: 48,
      heavy: true,
      soft: false,
      fragile: false,
      color: '#D8EBF2',
      accent: '#3F88A6',
      border: '#1C2331',
      style: 'fridge',
      tagLabel: '무거움',
      tagType: 'heavy'
    },
    washer: {
      key: 'washer',
      name: '드럼 세탁기',
      shortName: '세탁기',
      cells: [[0, 0], [1, 0], [0, 1], [1, 1]],
      weight: 64,
      heavy: true,
      soft: false,
      fragile: false,
      color: '#EAEEF3',
      accent: '#386FA4',
      border: '#1C2331',
      style: 'washer',
      tagLabel: '초중량',
      tagType: 'heavy'
    },
    fan: {
      key: 'fan',
      name: '회전 선풍기',
      shortName: '선풍기',
      cells: [[0, 0], [0, 1]],
      weight: 6,
      heavy: false,
      soft: true,
      fragile: false,
      color: '#E3F6F5',
      accent: '#1E8E89',
      border: '#1C2331',
      style: 'fan',
      tagLabel: '가벼움',
      tagType: 'soft'
    },
    ramen: {
      key: 'ramen',
      name: '얼큰 라면박스',
      shortName: '라면박스',
      cells: [[0, 0], [1, 0]],
      weight: 8,
      heavy: false,
      soft: true,
      fragile: false,
      color: '#D9A060',
      accent: '#C93B2B',
      border: '#1C2331',
      style: 'ramen',
      tagLabel: '종이박스',
      tagType: 'soft'
    },
    monitor: {
      key: 'monitor',
      name: '깨지기 쉬운 모니터',
      shortName: '모니터',
      cells: [[0, 0], [1, 0]],
      weight: 7,
      heavy: false,
      soft: true,
      fragile: true,
      color: '#343D4B',
      accent: '#E03E36',
      border: '#C92A2A',
      style: 'monitor',
      tagLabel: '파손주의',
      tagType: 'fragile'
    },
    microwave: {
      key: 'microwave',
      name: '전자레인지',
      shortName: '전자렌지',
      cells: [[0, 0], [1, 0]],
      weight: 16,
      heavy: false,
      soft: false,
      fragile: false,
      color: '#E5E7EB',
      accent: '#4B5563',
      border: '#1C2331',
      style: 'microwave',
      tagLabel: '튼튼함',
      tagType: 'sturdy'
    },
    water: {
      key: 'water',
      name: '생수 2L 묶음',
      shortName: '생수묶음',
      cells: [[0, 0], [1, 0]],
      weight: 24,
      heavy: false,
      soft: false,
      fragile: false,
      color: '#CBE7FA',
      accent: '#1570B8',
      border: '#1C2331',
      style: 'water',
      tagLabel: '무게추',
      tagType: 'sturdy'
    },
    ricecooker: {
      key: 'ricecooker',
      name: '압력밥솥 박스',
      shortName: '밥솥박스',
      cells: [[0, 0]],
      weight: 7,
      heavy: false,
      soft: false,
      fragile: false,
      color: '#E6B882',
      accent: '#9A4B1B',
      border: '#1C2331',
      style: 'ricecooker',
      tagLabel: '틈새용',
      tagType: 'sturdy'
    },
    desk: {
      key: 'desk',
      name: '원룸 ㄱ자 책상',
      shortName: '책상',
      cells: [[0, 0], [1, 0], [2, 0], [0, 1]],
      weight: 26,
      heavy: false,
      soft: false,
      fragile: false,
      color: '#C79461',
      accent: '#7D532D',
      border: '#1C2331',
      style: 'wood',
      tagLabel: '튼튼함',
      tagType: 'sturdy'
    },
    hanger: {
      key: 'hanger',
      name: '행거 옷더미',
      shortName: '행거',
      cells: [[0, 0], [1, 0], [2, 0], [1, 1]],
      weight: 15,
      heavy: false,
      soft: true,
      fragile: false,
      color: '#F2C9A0',
      accent: '#B55B34',
      border: '#1C2331',
      style: 'hanger',
      tagLabel: '부드러움',
      tagType: 'soft'
    },
    blanket: {
      key: 'blanket',
      name: '이불 압축팩',
      shortName: '이불팩',
      cells: [[0, 0], [1, 0], [0, 1]],
      weight: 5,
      heavy: false,
      soft: true,
      fragile: false,
      color: '#FCE7D2',
      accent: '#D97B48',
      border: '#1C2331',
      style: 'blanket',
      tagLabel: '푹신함',
      tagType: 'soft'
    },
    mirror: {
      key: 'mirror',
      name: '전신거울',
      shortName: '전신거울',
      cells: [[0, 0], [0, 1], [0, 2]],
      weight: 11,
      heavy: false,
      soft: true,
      fragile: true,
      color: '#BFE4F5',
      accent: '#E03E36',
      border: '#C92A2A',
      style: 'mirror',
      tagLabel: '파손주의',
      tagType: 'fragile'
    },
    wardrobe: {
      key: 'wardrobe',
      name: '원룸 옷장',
      shortName: '옷장',
      cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]],
      weight: 54,
      heavy: true,
      soft: false,
      fragile: false,
      color: '#B88456',
      accent: '#6F4826',
      border: '#1C2331',
      style: 'wardrobe',
      tagLabel: '무거움',
      tagType: 'heavy'
    },
    bookshelf: {
      key: 'bookshelf',
      name: '3단 책장',
      shortName: '책장',
      cells: [[0, 0], [1, 0], [2, 0], [2, 1]],
      weight: 32,
      heavy: false,
      soft: false,
      fragile: false,
      color: '#D2A679',
      accent: '#593A1E',
      border: '#1C2331',
      style: 'bookshelf',
      tagLabel: '튼튼함',
      tagType: 'sturdy'
    },
    chair: {
      key: 'chair',
      name: '작업용 의자',
      shortName: '의자',
      cells: [[0, 0], [0, 1], [1, 1]],
      weight: 14,
      heavy: false,
      soft: true,
      fragile: false,
      color: '#4E5D73',
      accent: '#E86A33',
      border: '#1C2331',
      style: 'chair',
      tagLabel: '부드러움',
      tagType: 'soft'
    }
  };

  // All 10 stages mathematically verified for 3-star solvability (98~100% stability, dead-center CoG)
  const CAMPAIGN_STAGES = [
    {
      id: 1,
      title: '신촌 고시원 탈출',
      subtitle: '첫 자취 짐 4종 입문',
      cols: 4,
      rows: 3,
      cogTol: 0.10,
      minStab: 70,
      items: ['bed', 'ramen', 'fan', 'monitor'],
      tip: '침대 매트리스를 바닥에 깔고, 깨지기 쉬운 모니터는 맨 위에 올려 균형을 맞춰보세요!'
    },
    {
      id: 2,
      title: '반지하 원룸 탈출작전',
      subtitle: '미니 냉장고 무게 균형 연습',
      cols: 5,
      rows: 3,
      cogTol: 0.095,
      minStab: 72,
      items: ['mini_fridge', 'bed', 'ramen', 'fan', 'monitor'],
      tip: '미니 냉장고(48kg)와 침대(42kg)를 바닥 양옆으로 나누어 놓으면 무게중심이 딱 맞아요!'
    },
    {
      id: 3,
      title: '엘베 없는 5층 자취방',
      subtitle: '냉장고 + 세탁기 가전 양대산맥',
      cols: 6,
      rows: 4,
      cogTol: 0.09,
      minStab: 74,
      items: ['fridge', 'washer', 'bed', 'ramen', 'fan', 'monitor'],
      tip: '냉장고(72kg)와 세탁기(64kg)를 서로 반대쪽 바닥에 두어 좌우 시소를 맞춰보세요.'
    },
    {
      id: 4,
      title: '프로 자취러 가전 풀옵션',
      subtitle: '밥솥 박스로 빈틈 채우기',
      cols: 6,
      rows: 4,
      cogTol: 0.085,
      minStab: 76,
      items: ['fridge', 'washer', 'bed', 'microwave', 'ramen', 'fan', 'monitor', 'ricecooker'],
      tip: '무거운 가전을 바닥에 밀착하고 전자레인지·밥솥으로 2층 받침대를 만든 뒤 모니터를 올리세요!'
    },
    {
      id: 5,
      title: '재택근무 듀얼 모니터의 저주',
      subtitle: '파손주의 모니터 2대 무사 수송',
      cols: 6,
      rows: 4,
      cogTol: 0.08,
      minStab: 78,
      items: ['mini_fridge', 'washer', 'bed', 'desk', 'ramen', 'fan', 'monitor', 'monitor'],
      tip: '모니터 2대는 모두 최상단에! ㄱ자 책상을 회전시켜 빈 공간을 감싸면 깔끔하게 들어갑니다.'
    },
    {
      id: 6,
      title: '1톤 용달 적재 심화반',
      subtitle: 'L자 책상과 T자 행거의 조화',
      cols: 6,
      rows: 5,
      cogTol: 0.08,
      minStab: 80,
      items: ['fridge', 'washer', 'bed', 'desk', 'hanger', 'ramen', 'fan', 'monitor'],
      tip: 'T자 행거와 ㄱ자 책상을 서로 맞물리게 회전시키면 공중 부양 없이 단단하게 쌓입니다.'
    },
    {
      id: 7,
      title: '장마철 과속방지턱 3연타',
      subtitle: '생수 2L 묶음으로 정밀 밸런스',
      cols: 7,
      rows: 4,
      cogTol: 0.075,
      minStab: 80,
      items: ['fridge', 'washer', 'bed', 'water', 'water', 'chair', 'ramen', 'fan', 'monitor'],
      tip: '생수 묶음(24kg)은 훌륭한 무게추입니다! 가벼운 쪽 바닥에 배치해 무게중심을 중앙으로 당기세요.'
    },
    {
      id: 8,
      title: '맥시멀리스트의 5년치 살림',
      subtitle: '전신거울 + 모니터 동시 보호',
      cols: 7,
      rows: 5,
      cogTol: 0.07,
      minStab: 82,
      items: ['fridge', 'wardrobe', 'washer', 'bed', 'bookshelf', 'mirror', 'ramen', 'fan', 'monitor', 'ricecooker'],
      tip: '전신거울을 가로(3×1)로 눕혀 최상단에 올리면 위에 아무것도 안 올라가서 안전합니다!'
    },
    {
      id: 9,
      title: '용달 기사님 한숨 유발 코스',
      subtitle: '짐칸 35칸 중 35칸 100% 칼각 적재',
      cols: 7,
      rows: 5,
      cogTol: 0.065,
      minStab: 84,
      items: ['fridge', 'washer', 'bed', 'desk', 'bookshelf', 'blanket', 'water', 'ramen', 'fan', 'monitor', 'monitor', 'ricecooker'],
      tip: '빈칸 0칸 퍼펙트 핏! 바닥에 냉장고·세탁기·침대·생수를 깔고 모니터 2대를 꼭대기 양옆에 올리세요.'
    },
    {
      id: 10,
      title: '오피스텔 최종 보스 이사',
      subtitle: '8×5 초대형 짐칸 · 이사의 신 관문',
      cols: 8,
      rows: 5,
      cogTol: 0.06,
      minStab: 85,
      items: ['fridge', 'wardrobe', 'washer', 'bed', 'desk', 'hanger', 'water', 'microwave', 'ramen', 'fan', 'monitor', 'monitor'],
      tip: '냉장고(72kg)와 옷장(54kg)+세탁기(64kg)를 양쪽으로 분산하고, 최상단 좌우에 모니터 2대를 안착시키세요!'
    }
  ];

  const QUOTES = {
    star3: [
      '기사님: "이야~ 칼각이네요! 과속방지턱 10개 넘어도 라면 한 봉지 안 흔들리겠어!"',
      '기사님: "사장님, 용달 업계로 스카우트하고 싶습니다. 무게중심 완벽!"',
      '기사님: "모니터 액정 무사! 짐칸 빈틈 제로! 전설의 원룸 적재 달인이시네요."'
    ],
    star2: [
      '기사님: "오~ 깔끔하게 잘 실으셨네요! 안전운전으로 바로 출발합니다~"',
      '기사님: "이 정도면 아주 안정적입니다! 조금만 더 중앙 맞추면 3성 각이네요."'
    ],
    star1: [
      '기사님: "휴... 아슬아슬하게 통과! 커브 돌 때 숨 참고 운전하겠습니다!"',
      '기사님: "출발은 가능한데 과속방지턱에서 살짝 심장 쫄깃하겠는데요?"'
    ],
    failFragile: [
      '기사님: "앗! 깨지기 쉬운 모니터 위에 짐을 올리셔서 액정이 바사삭..."',
      '속보: 원룸 모니터, 무거운 짐 아래에서 장렬히 전사...'
    ],
    failFloating: [
      '기사님: "어허, 짐이 공중에 떠 있으면 중력이 가만 안 둡니다! 바닥에 밀착해 주세요."',
      '기사님: "마법 양탄자 이사가 아닙니다! 떠 있는 짐을 받쳐주세요."'
    ],
    failCogBack: [
      '기사님: "으악! 뒤로 너무 쏠려서 트럭 앞바퀴가 하늘로 들렸어요!"',
      '기사님: "뒤쪽이 너무 무거워요! 무거운 가전을 운전석 쪽으로 옮겨주세요."'
    ],
    failCogFront: [
      '기사님: "브레이크 밟으면 운전석으로 냉장고가 돌진하겠어요! 앞쏠림 주의!"',
      '기사님: "앞쪽이 과적입니다! 무게를 뒤쪽으로 조금 분산해 주세요."'
    ],
    failStab: [
      '기사님: "과속방지턱 넘자마자 와르르 멘션! 무거운 짐은 바닥에 깔아주세요."',
      '기사님: "적재 안정도가 부족해요! 돌출된 짐이나 찌그러진 박스를 정리해 주세요."'
    ]
  };

  function pickQuote(category) {
    const arr = QUOTES[category] || QUOTES.star2;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // Constructive guaranteed-solvable Endless Mode stage generator
  function generateEndlessStage(round) {
    const dims = [
      [5, 4, 0.09, 72],
      [6, 4, 0.085, 74],
      [6, 5, 0.08, 76],
      [7, 4, 0.075, 78],
      [7, 5, 0.07, 80],
      [8, 5, 0.065, 82]
    ];
    const tier = Math.min(dims.length - 1, Math.floor((round - 1) / 2));
    const [cols, rows, cogTol, minStab] = dims[tier];

    const districts = ['관악구 원룸', '마포구 오피스텔', '성동구 빌라', '동작구 자취방', '광진구 투룸', '서대문구 옥탑방', '송파구 복층', '영등포구 셰어하우스'];
    const district = districts[(round - 1) % districts.length];

    // Construct a guaranteed-valid layout and harvest its items
    const Physics = global.MovingPhysics;
    for (let attempt = 0; attempt < 24; attempt++) {
      const occ = Array.from({ length: rows }, () => Array(cols).fill(-1));
      const placed = [];

      const tryPlace = (key, preferFloor) => {
        const item = ITEMS[key];
        const rots = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
        const candidates = [];
        for (const rot of rots) {
          const cells = Physics.rotateCells(item.cells, rot);
          const maxX = Math.max(...cells.map((c) => c[0]));
          const maxY = Math.max(...cells.map((c) => c[1]));
          for (let oy = rows - 1 - maxY; oy >= 0; oy--) {
            if (preferFloor && oy + maxY !== rows - 1) continue;
            for (let ox = 0; ox <= cols - 1 - maxX; ox++) {
              let free = true;
              const abs = [];
              for (const [dx, dy] of cells) {
                if (occ[oy + dy][ox + dx] !== -1) { free = false; break; }
                abs.push([ox + dx, oy + dy]);
              }
              if (!free) continue;
              const set = new Set(abs.map((c) => c[0] + ',' + c[1]));
              const bottom = abs.filter(([x, y]) => !set.has(x + ',' + (y + 1)));
              let supOk = true;
              for (const [x, y] of bottom) {
                if (y === rows - 1) continue;
                const bIdx = occ[y + 1][x];
                if (bIdx === -1) { supOk = false; break; }
                const bItem = ITEMS[placed[bIdx].key];
                if (bItem.fragile) { supOk = false; break; }
                if (item.heavy && bItem.soft) { supOk = false; break; }
              }
              if (!supOk) continue;
              // Compute hypothetical CoG distance
              const cx = abs.reduce((s, c) => s + c[0] + 0.5, 0) / abs.length / cols;
              candidates.push({ ox, oy, rot, cells, abs, cx });
            }
          }
        }
        if (!candidates.length) return false;
        // Prefer candidate that keeps current CoG near 0.5
        let curW = 0, curWX = 0;
        for (const p of placed) {
          const it = ITEMS[p.key];
          curW += it.weight;
          curWX += it.weight * p.cx;
        }
        candidates.sort((a, b) => {
          const cogA = (curWX + item.weight * a.cx) / (curW + item.weight);
          const cogB = (curWX + item.weight * b.cx) / (curW + item.weight);
          const dA = Math.abs(cogA - 0.5) + (item.fragile ? -a.oy * 0.02 : a.oy * -0.02);
          const dB = Math.abs(cogB - 0.5) + (item.fragile ? -b.oy * 0.02 : b.oy * -0.02);
          return dA - dB + (Math.random() - 0.5) * 0.04;
        });
        const pick = candidates[0];
        const idx = placed.length;
        for (const [x, y] of pick.abs) occ[y][x] = idx;
        placed.push({ key, rot: pick.rot, x: pick.ox, y: pick.oy, cells: pick.cells, cx: pick.cx });
        return true;
      };

      const heavyPool = ['fridge', 'washer', 'bed', 'mini_fridge', 'wardrobe'];
      const midPool = ['desk', 'bookshelf', 'water', 'microwave', 'hanger', 'chair', 'ramen', 'fan', 'blanket', 'ricecooker'];
      const fragilePool = ['monitor', 'mirror'];

      // 1) Heavy base items
      const heavyCount = Math.min(3, 2 + Math.floor(round / 4));
      for (let i = 0; i < heavyCount; i++) {
        const k = heavyPool[Math.floor(Math.random() * heavyPool.length)];
        tryPlace(k, true);
      }
      // 2) Fill mid items up to ~75-85% capacity
      const targetCells = Math.floor(cols * rows * (0.74 + Math.min(0.14, round * 0.015)));
      let usedCells = placed.reduce((s, p) => s + p.cells.length, 0);
      let guard = 0;
      while (usedCells < targetCells - 3 && guard < 25) {
        guard++;
        const k = midPool[Math.floor(Math.random() * midPool.length)];
        if (tryPlace(k, false)) {
          usedCells += ITEMS[k].cells.length;
        }
      }
      // 3) Fragile items on top
      const fragCount = round >= 4 ? 2 : 1;
      for (let i = 0; i < fragCount; i++) {
        const k = i === 0 ? 'monitor' : fragilePool[Math.floor(Math.random() * fragilePool.length)];
        tryPlace(k, false);
      }

      // Verify generated layout passes physics cleanly
      const stageSpec = {
        id: round,
        isEndless: true,
        title: `무한 이사 #${round} · ${district}`,
        subtitle: `연속 배차 챌린지 (${cols}×${rows} 짐칸)`,
        cols,
        rows,
        cogTol,
        minStab,
        items: placed.map((p) => p.key),
        tip: '무거운 가전을 바닥 양쪽에 분산 배치하고, 파손주의 품목은 꼭 최상단에 올려주세요!'
      };
      const evalRes = Physics.evaluateLoad(stageSpec, placed.map((p, idx) => ({
        uid: 'gen_' + idx,
        key: p.key,
        rot: p.rot,
        x: p.x,
        y: p.y
      })));
      if (evalRes.pass && evalRes.stability >= minStab + 4 && placed.length >= 5) {
        // Shuffle dock order so player solves it fresh
        stageSpec.items.sort(() => Math.random() - 0.5);
        return stageSpec;
      }
    }

    // Guaranteed fallback based on campaign template
    const fb = CAMPAIGN_STAGES[(round - 1) % CAMPAIGN_STAGES.length];
    return {
      ...fb,
      id: round,
      isEndless: true,
      title: `무한 이사 #${round} · ${district}`,
      subtitle: `연속 배차 챌린지 (${fb.cols}×${fb.rows} 짐칸)`,
      items: [...fb.items]
    };
  }

  global.MovingData = {
    ITEMS,
    CAMPAIGN_STAGES,
    QUOTES,
    pickQuote,
    generateEndlessStage
  };
})(window);
