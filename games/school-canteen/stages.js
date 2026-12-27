/* Handcrafted Stage 1~10 + Infinite Speedrun Generator
 * Original school canteen items only (no real brands/trademarks).
 */
(function (global) {
  'use strict';

  const SNACKS = {
    pizza: {
      id: 'pizza',
      name: '피자빵',
      icon: '🍕',
      color: '#e87a24',
      price: '1,200원'
    },
    choco: {
      id: 'choco',
      name: '초코우유',
      icon: '🍫',
      color: '#6e4028',
      price: '900원'
    },
    skewer: {
      id: 'skewer',
      name: '떡꼬치',
      icon: '🍢',
      color: '#d93829',
      price: '1,000원'
    }
  };

  /* Helper to construct base school floor: Classroom (left), Corridor (mid), Canteen (right) */
  function createBaseLayout(width, height, opts) {
    const classX = 270;
    const canteenX = width - 236;
    const wallT = 18;
    const doorTopY = opts.doorTopY ?? 150;
    const doorBotY = opts.doorBotY ?? (height - 165);
    const doorH = 98;

    const walls = [
      // Outer perimeter
      { x: 0, y: 0, w: width, h: wallT, kind: 'outer' },
      { x: 0, y: height - wallT, w: width, h: wallT, kind: 'outer' },
      { x: 0, y: 0, w: wallT, h: height, kind: 'outer' },
      { x: width - wallT, y: 0, w: wallT, h: height, kind: 'outer' },
      // Classroom divider wall with front door (top) and back door (bottom)
      { x: classX, y: wallT, w: 16, h: Math.max(20, doorTopY - wallT), kind: 'wall' },
      { x: classX, y: doorTopY + doorH, w: 16, h: Math.max(20, doorBotY - (doorTopY + doorH)), kind: 'wall' },
      { x: classX, y: doorBotY + doorH, w: 16, h: Math.max(20, height - wallT - (doorBotY + doorH)), kind: 'wall' },
      // Canteen counter on the far right (solid behind pickup zones)
      { x: width - 92, y: 92, w: 74, h: height - 184, kind: 'counter' }
    ];

    // Classroom desks (2 columns x 3 rows, with generous walkways)
    const desks = [];
    const deskW = 54;
    const deskH = 38;
    const colXs = [60, 152];
    const rowYs = [132, 266, 400];
    if (height >= 640) rowYs.push(516);
    const seatRow = opts.seatRow ?? 1;
    const seatCol = opts.seatCol ?? 0;

    let seat = { x: colXs[0] + 27, y: rowYs[1] + 19, w: deskW, h: deskH };
    rowYs.forEach((ry, rIdx) => {
      colXs.forEach((cx, cIdx) => {
        if (rIdx === seatRow && cIdx === seatCol) {
          seat = { x: cx + deskW / 2, y: ry + deskH / 2, rx: cx, ry: ry, w: deskW, h: deskH };
        } else {
          desks.push({ x: cx, y: ry, w: deskW, h: deskH, kind: 'desk' });
        }
      });
    });

    // Snack pickup booths in front of canteen counter
    const boothX = width - 134;
    const midY = Math.floor(height / 2);
    const stations = [
      { snackId: 'pizza', x: boothX, y: midY - 150, radius: 42 },
      { snackId: 'choco', x: boothX, y: midY, radius: 42 },
      { snackId: 'skewer', x: boothX, y: midY + 150, radius: 42 }
    ];

    return {
      width,
      height,
      classX,
      canteenX,
      walls: walls.concat(desks, opts.extraWalls || []),
      seat,
      spawn: { x: seat.x, y: seat.y + 42 },
      stations
    };
  }

  /* Helper for crowd student path */
  function crowd(x1, y1, x2, y2, speed, phase = 0, quote = '') {
    return { x1, y1, x2, y2, speed, phase, quote, radius: 15 };
  }

  /* Helper for student council prefect */
  function prefect(x1, y1, x2, y2, speed, viewDist, viewAngle, opts = {}) {
    return {
      x1, y1, x2, y2, speed,
      viewDist: viewDist || 145,
      viewAngle: viewAngle || 0.44,
      spin: opts.spin || 0,
      baseAngle: opts.baseAngle ?? null,
      phase: opts.phase || 0,
      isChief: !!opts.isChief,
      radius: 16
    };
  }

  const STAGES = [
    // STAGE 1: Tutorial — Pizza bread only, light crowd, 1 wet puddle
    {
      id: 1,
      title: '1학년 첫 매점 도전',
      shortTitle: '첫 매점',
      tip: '매점에서 피자빵을 사고 수업 종 전에 내 자리로 돌아오세요!',
      timeLimit: 34,
      requiredSnacks: ['pizza'],
      layout: createBaseLayout(1100, 620, {
        seatRow: 1, seatCol: 0,
        extraWalls: [
          { x: 520, y: 260, w: 96, h: 42, kind: 'locker' }
        ]
      }),
      crowds: [
        crowd(410, 120, 410, 490, 95, 0.1, '매점 가냐?'),
        crowd(695, 490, 695, 130, 105, 0.4, '피자빵 남았나?')
      ],
      prefects: [],
      puddles: [
        { x: 565, y: 420, rx: 52, ry: 32 }
      ],
      buckets: [
        { x: 505, y: 405, r: 16 }
      ],
      sweepers: [],
      carts: []
    },

    // STAGE 2: Pizza + Choco Milk, 1 Prefect appears!
    {
      id: 2,
      title: '선도부 첫 등장!',
      shortTitle: '선도부 주의',
      tip: '빨간 완장 선도부의 시야를 피해 피자빵과 초코우유를 사세요!',
      timeLimit: 36,
      requiredSnacks: ['pizza', 'choco'],
      layout: createBaseLayout(1140, 620, {
        seatRow: 0, seatCol: 0,
        extraWalls: [
          { x: 480, y: 200, w: 120, h: 38, kind: 'locker' },
          { x: 680, y: 370, w: 120, h: 38, kind: 'locker' }
        ]
      }),
      crowds: [
        crowd(385, 110, 385, 510, 110, 0.2, '초코우유 품절 직전!'),
        crowd(630, 115, 630, 480, 115, 0.7, '어이쿠 미안!'),
        crowd(825, 490, 825, 140, 105, 0.3, '줄 서세요~')
      ],
      prefects: [
        prefect(470, 315, 760, 315, 85, 140, 0.44, { phase: 0.1 })
      ],
      puddles: [
        { x: 540, y: 485, rx: 54, ry: 30 }
      ],
      buckets: [
        { x: 465, y: 475, r: 16 }
      ],
      sweepers: [],
      carts: []
    },

    // STAGE 3: Cleaning time! Puddles + Sweeper + Choco & Skewer
    {
      id: 3,
      title: '대걸레 미끄럼 주의보',
      shortTitle: '청소 시간',
      tip: '물웅덩이는 대시로 뛰어넘을 수 있습니다! 청소 당번도 조심!',
      timeLimit: 38,
      requiredSnacks: ['choco', 'skewer'],
      layout: createBaseLayout(1160, 620, {
        seatRow: 2, seatCol: 0,
        extraWalls: [
          { x: 460, y: 120, w: 42, h: 165, kind: 'locker' },
          { x: 670, y: 335, w: 42, h: 175, kind: 'locker' }
        ]
      }),
      crowds: [
        crowd(380, 130, 380, 500, 120, 0.0, '바닥 미끄러워!'),
        crowd(810, 130, 810, 500, 120, 0.5, '떡꼬치 소스 최고!')
      ],
      prefects: [
        prefect(570, 145, 570, 465, 92, 138, 0.42, { phase: 0.25 })
      ],
      puddles: [
        { x: 420, y: 390, rx: 58, ry: 34 },
        { x: 635, y: 185, rx: 62, ry: 34 },
        { x: 750, y: 445, rx: 54, ry: 32 }
      ],
      buckets: [
        { x: 515, y: 380, r: 16 },
        { x: 720, y: 175, r: 16 }
      ],
      sweepers: [
        { x1: 525, y1: 295, x2: 775, y2: 295, speed: 115, phase: 0, w: 44, h: 24 }
      ],
      carts: []
    },

    // STAGE 4: Full 3-Snack Combo! Central Locker Divider + 2 Prefects
    {
      id: 4,
      title: '매점 3종 풀코스 오픈런',
      shortTitle: '3종 풀코스',
      tip: '피자빵·초코우유·떡꼬치 3종을 모두 챙겨서 복귀하세요!',
      timeLimit: 40,
      requiredSnacks: ['pizza', 'choco', 'skewer'],
      layout: createBaseLayout(1200, 640, {
        seatRow: 1, seatCol: 1,
        extraWalls: [
          { x: 465, y: 280, w: 160, h: 42, kind: 'locker' },
          { x: 715, y: 280, w: 150, h: 42, kind: 'locker' }
        ]
      }),
      crowds: [
        crowd(385, 110, 385, 530, 125, 0.1, '3종 세트 간다!'),
        crowd(668, 100, 668, 535, 120, 0.6, '비켜주세요!'),
        crowd(910, 520, 910, 120, 125, 0.3, '오늘 피자빵 뜨끈함')
      ],
      prefects: [
        prefect(450, 175, 840, 175, 100, 145, 0.44, { phase: 0.0 }),
        prefect(840, 445, 450, 445, 100, 145, 0.44, { phase: 0.5 })
      ],
      puddles: [
        { x: 550, y: 115, rx: 50, ry: 28 },
        { x: 785, y: 525, rx: 52, ry: 28 }
      ],
      buckets: [
        { x: 465, y: 520, r: 16 },
        { x: 850, y: 115, r: 16 }
      ],
      sweepers: [],
      carts: []
    },

    // STAGE 5: Corridor Crowd Rush Wave
    {
      id: 5,
      title: '복도 인파 대이동',
      shortTitle: '인파 대이동',
      tip: '쉬는시간 5분 경과! 몰려드는 인파 사이를 대시로 빠져나가세요!',
      timeLimit: 42,
      requiredSnacks: ['pizza', 'choco', 'skewer'],
      layout: createBaseLayout(1220, 640, {
        seatRow: 0, seatCol: 1,
        extraWalls: [
          { x: 485, y: 160, w: 40, h: 120, kind: 'locker' },
          { x: 485, y: 380, w: 40, h: 120, kind: 'locker' },
          { x: 760, y: 245, w: 40, h: 155, kind: 'locker' }
        ]
      }),
      crowds: [
        crowd(385, 100, 385, 540, 140, 0.0, '매점 열렸다!'),
        crowd(430, 540, 430, 100, 140, 0.45, '뛰어 뛰어!'),
        crowd(595, 100, 595, 540, 145, 0.2, '야 나도 하나만!'),
        crowd(675, 540, 675, 100, 145, 0.7, '실내화 날아간다!'),
        crowd(870, 100, 870, 540, 138, 0.35, '거스름돈 챙겨!')
      ],
      prefects: [
        prefect(560, 320, 710, 320, 95, 142, 0.46, { phase: 0.1 }),
        prefect(825, 150, 825, 490, 105, 138, 0.44, { phase: 0.6 })
      ],
      puddles: [
        { x: 635, y: 170, rx: 52, ry: 28 },
        { x: 635, y: 470, rx: 52, ry: 28 }
      ],
      buckets: [
        { x: 540, y: 318, r: 16 }
      ],
      sweepers: [],
      carts: []
    },

    // STAGE 6: Great Cleaning Day Gauntlet
    {
      id: 6,
      title: '대청소의 날 복도 돌파',
      shortTitle: '대청소 돌파',
      tip: '복도 전역이 물바다! 대걸레 당번과 양동이를 피해 돌파하세요!',
      timeLimit: 42,
      requiredSnacks: ['pizza', 'choco', 'skewer'],
      layout: createBaseLayout(1240, 660, {
        seatRow: 2, seatCol: 1,
        extraWalls: [
          { x: 455, y: 235, w: 120, h: 36, kind: 'locker' },
          { x: 660, y: 385, w: 120, h: 36, kind: 'locker' },
          { x: 830, y: 170, w: 36, h: 130, kind: 'locker' }
        ]
      }),
      crowds: [
        crowd(385, 110, 385, 550, 125, 0.1, '바닥 닦았는데!'),
        crowd(935, 550, 935, 110, 135, 0.5, '미끄러지지 마!')
      ],
      prefects: [
        prefect(585, 140, 585, 520, 105, 145, 0.44, { phase: 0.0 }),
        prefect(795, 535, 795, 330, 95, 142, 0.46, { phase: 0.5 })
      ],
      puddles: [
        { x: 445, y: 130, rx: 58, ry: 32 },
        { x: 520, y: 475, rx: 64, ry: 34 },
        { x: 700, y: 205, rx: 64, ry: 34 },
        { x: 730, y: 530, rx: 56, ry: 30 },
        { x: 895, y: 360, rx: 52, ry: 34 }
      ],
      buckets: [
        { x: 430, y: 360, r: 16 },
        { x: 620, y: 310, r: 16 },
        { x: 825, y: 485, r: 16 }
      ],
      sweepers: [
        { x1: 420, y1: 325, x2: 745, y2: 325, speed: 125, phase: 0.2, w: 46, h: 24 },
        { x1: 645, y1: 110, x2: 910, y2: 110, speed: 135, phase: 0.7, w: 46, h: 24 }
      ],
      carts: []
    },

    // STAGE 7: Joint Student Council Crackdown (3 Prefects + Cover Lockers)
    {
      id: 7,
      title: '선도부 합동 집중 단속',
      shortTitle: '선도부 단속',
      tip: '사물함 뒤에 몸을 숨기면 선도부 시야를 피할 수 있습니다!',
      timeLimit: 44,
      requiredSnacks: ['pizza', 'choco', 'skewer'],
      layout: createBaseLayout(1260, 660, {
        seatRow: 1, seatCol: 0,
        extraWalls: [
          { x: 450, y: 180, w: 44, h: 110, kind: 'locker' },
          { x: 450, y: 375, w: 44, h: 110, kind: 'locker' },
          { x: 640, y: 270, w: 96, h: 46, kind: 'locker' },
          { x: 830, y: 165, w: 44, h: 120, kind: 'locker' },
          { x: 830, y: 380, w: 44, h: 120, kind: 'locker' }
        ]
      }),
      crowds: [
        crowd(385, 110, 385, 550, 130, 0.2, '선도부 떴다!!'),
        crowd(945, 550, 945, 110, 135, 0.6, '조용히 걸어!')
      ],
      prefects: [
        prefect(555, 125, 555, 535, 112, 155, 0.46, { phase: 0.0 }),
        prefect(760, 535, 760, 125, 112, 155, 0.46, { phase: 0.45 }),
        prefect(560, 125, 800, 125, 100, 148, 0.44, { phase: 0.25 })
      ],
      puddles: [
        { x: 685, y: 445, rx: 56, ry: 30 }
      ],
      buckets: [
        { x: 685, y: 185, r: 16 }
      ],
      sweepers: [],
      carts: []
    },

    // STAGE 8: Senior Rush + Rolling Milk Carts!
    {
      id: 8,
      title: '급식 카트 & 3학년 러시',
      shortTitle: '급식 카트',
      tip: '복도를 가로지르는 급식 카트 궤도를 읽고 타이밍 좋게 돌파하세요!',
      timeLimit: 44,
      requiredSnacks: ['pizza', 'choco', 'skewer'],
      layout: createBaseLayout(1280, 680, {
        seatRow: 3, seatCol: 0,
        extraWalls: [
          { x: 520, y: 250, w: 120, h: 38, kind: 'locker' },
          { x: 750, y: 390, w: 120, h: 38, kind: 'locker' }
        ]
      }),
      crowds: [
        crowd(385, 100, 385, 570, 148, 0.0, '3학년 지나간다!'),
        crowd(445, 570, 445, 100, 148, 0.5, '피자빵 싹쓸이!'),
        crowd(965, 110, 965, 570, 150, 0.25, '먼저 살게!')
      ],
      prefects: [
        prefect(505, 145, 860, 145, 115, 150, 0.45, { phase: 0.1 }),
        prefect(860, 525, 505, 525, 115, 150, 0.45, { phase: 0.6 })
      ],
      puddles: [
        { x: 580, y: 375, rx: 55, ry: 30 },
        { x: 810, y: 270, rx: 55, ry: 30 }
      ],
      buckets: [
        { x: 685, y: 335, r: 16 }
      ],
      sweepers: [],
      carts: [
        { x1: 350, y1: 210, x2: 960, y2: 210, speed: 225, phase: 0.0, w: 56, h: 32 },
        { x1: 960, y1: 465, x2: 350, y2: 465, speed: 235, phase: 0.45, w: 56, h: 32 }
      ]
    },

    // STAGE 9: 3 Minutes Before Bell Hell (Corridor Maze + All Hazards)
    {
      id: 9,
      title: '종 치기 3분 전 지옥도',
      shortTitle: '3분 전 지옥',
      tip: '앞문·뒷문 동선을 전략적으로 선택해 최단 루트로 왕복하세요!',
      timeLimit: 46,
      requiredSnacks: ['pizza', 'choco', 'skewer'],
      layout: createBaseLayout(1300, 680, {
        seatRow: 0, seatCol: 0,
        extraWalls: [
          { x: 460, y: 120, w: 38, h: 175, kind: 'locker' },
          { x: 460, y: 390, w: 38, h: 175, kind: 'locker' },
          { x: 665, y: 215, w: 38, h: 250, kind: 'locker' },
          { x: 865, y: 120, w: 38, h: 165, kind: 'locker' },
          { x: 865, y: 395, w: 38, h: 165, kind: 'locker' }
        ]
      }),
      crowds: [
        crowd(385, 110, 385, 570, 152, 0.1, '종 치기 3분 전!'),
        crowd(580, 560, 580, 120, 148, 0.4, '뒤에 선생님 온다!'),
        crowd(785, 120, 785, 560, 152, 0.7, '매점 문 닫는다!'),
        crowd(985, 560, 985, 120, 150, 0.25, '떡꼬치 하나요!')
      ],
      prefects: [
        prefect(545, 165, 545, 515, 118, 155, 0.45, { phase: 0.0 }),
        prefect(760, 515, 760, 165, 118, 155, 0.45, { phase: 0.5 }),
        prefect(930, 150, 930, 530, 110, 145, 0.43, { phase: 0.25 })
      ],
      puddles: [
        { x: 565, y: 340, rx: 56, ry: 32 },
        { x: 775, y: 340, rx: 56, ry: 32 }
      ],
      buckets: [
        { x: 684, y: 125, r: 16 },
        { x: 684, y: 555, r: 16 }
      ],
      sweepers: [
        { x1: 525, y1: 95, x2: 830, y2: 95, speed: 145, phase: 0.3, w: 46, h: 24 }
      ],
      carts: [
        { x1: 350, y1: 605, x2: 990, y2: 605, speed: 245, phase: 0.2, w: 56, h: 32 }
      ]
    },

    // STAGE 10: Final Stage — Legend of the 10-Minute Recess!
    {
      id: 10,
      title: '전설의 쉬는시간 마스터',
      shortTitle: '최종 보스',
      tip: '선도부장과 전 구역 장애물 총출동! 완주하면 전설의 상장이 열립니다!',
      timeLimit: 48,
      requiredSnacks: ['pizza', 'choco', 'skewer'],
      layout: createBaseLayout(1340, 700, {
        seatRow: 2, seatCol: 0,
        extraWalls: [
          { x: 465, y: 200, w: 115, h: 38, kind: 'locker' },
          { x: 465, y: 455, w: 115, h: 38, kind: 'locker' },
          { x: 700, y: 318, w: 120, h: 42, kind: 'locker' },
          { x: 900, y: 185, w: 38, h: 125, kind: 'locker' },
          { x: 900, y: 395, w: 38, h: 125, kind: 'locker' }
        ]
      }),
      crowds: [
        crowd(385, 100, 385, 595, 158, 0.0, '전교생 출동!!'),
        crowd(635, 595, 635, 100, 158, 0.35, '피자빵 마지막 1개!'),
        crowd(855, 100, 855, 595, 158, 0.7, '실내화 터보 가동!'),
        crowd(1020, 595, 1020, 100, 155, 0.2, '종 친다 빨리!!')
      ],
      prefects: [
        // Chief Prefect patrolling center corridor with wider sightline
        prefect(580, 340, 860, 340, 128, 172, 0.50, { phase: 0.0, isChief: true }),
        prefect(470, 125, 845, 125, 122, 152, 0.45, { phase: 0.35 }),
        prefect(845, 570, 470, 570, 122, 152, 0.45, { phase: 0.75 })
      ],
      puddles: [
        { x: 520, y: 340, rx: 56, ry: 32 },
        { x: 760, y: 210, rx: 56, ry: 30 },
        { x: 760, y: 480, rx: 56, ry: 30 }
      ],
      buckets: [
        { x: 635, y: 245, r: 16 },
        { x: 635, y: 445, r: 16 }
      ],
      sweepers: [
        { x1: 425, y1: 270, x2: 655, y2: 270, speed: 145, phase: 0.1, w: 46, h: 24 }
      ],
      carts: [
        { x1: 350, y1: 165, x2: 1015, y2: 165, speed: 245, phase: 0.0, w: 56, h: 32 },
        { x1: 1015, y1: 525, x2: 350, y2: 525, speed: 255, phase: 0.5, w: 56, h: 32 }
      ]
    }
  ];

  /* Deterministic-feel dynamic generator for Infinite Speedrun rounds */
  function generateSpeedrunStage(round) {
    const r = Math.max(1, round);
    const width = Math.min(1340, 1140 + Math.min(r - 1, 6) * 32);
    const height = 640;
    const seatRow = (r - 1) % 3;
    const seatCol = (r % 2);

    const patterns = [
      [
        { x: 485, y: 240, w: 120, h: 38, kind: 'locker' },
        { x: 720, y: 365, w: 120, h: 38, kind: 'locker' }
      ],
      [
        { x: 500, y: 150, w: 40, h: 140, kind: 'locker' },
        { x: 720, y: 340, w: 40, h: 150, kind: 'locker' }
      ],
      [
        { x: 560, y: 295, w: 150, h: 42, kind: 'locker' }
      ]
    ];

    const extraWalls = patterns[(r - 1) % patterns.length];
    const layout = createBaseLayout(width, height, { seatRow, seatCol, extraWalls });

    const allSnacks = ['pizza', 'choco', 'skewer'];
    const requiredSnacks = r === 1 ? ['pizza', 'choco'] : allSnacks.slice();

    const speedBoost = Math.min(85, (r - 1) * 10);
    const crowds = [];
    const crowdCount = Math.min(6, 2 + Math.floor(r * 0.7));
    const quotes = ['스피드런 실화?!', '비켜 비켜!', '매점 뚫었다!', '종 치기 직전!', '실내화 연기 난다!'];
    for (let i = 0; i < crowdCount; i++) {
      const cx = 375 + ((width - 660) * (i + 0.5)) / crowdCount;
      const topFirst = i % 2 === 0;
      crowds.push(crowd(
        cx, topFirst ? 105 : height - 105,
        cx, topFirst ? height - 105 : 105,
        115 + speedBoost + (i % 3) * 12,
        (i * 0.27) % 1,
        quotes[i % quotes.length]
      ));
    }

    const prefects = [];
    const prefectCount = Math.min(3, 1 + Math.floor((r - 1) / 2));
    for (let i = 0; i < prefectCount; i++) {
      const py = 165 + i * 155;
      prefects.push(prefect(
        450, Math.min(height - 120, py),
        width - 320, Math.min(height - 120, py),
        95 + speedBoost * 0.7,
        Math.min(172, 138 + r * 4),
        0.45,
        { phase: (i * 0.38) % 1, isChief: r >= 5 && i === 0 }
      ));
    }

    const puddles = [];
    const puddleCount = Math.min(4, 1 + Math.floor(r / 2));
    for (let i = 0; i < puddleCount; i++) {
      puddles.push({
        x: 455 + ((i * 175) % (width - 690)),
        y: 135 + ((i * 190) % (height - 250)),
        rx: 52,
        ry: 30
      });
    }

    const buckets = r >= 2 ? [{ x: 540, y: height - 125, r: 16 }] : [];
    const sweepers = r >= 3
      ? [{ x1: 430, y1: 315, x2: width - 320, y2: 315, speed: 120 + speedBoost * 0.6, phase: 0.2, w: 46, h: 24 }]
      : [];
    const carts = r >= 4
      ? [{ x1: 350, y1: (r % 2 === 0 ? 115 : height - 115), x2: width - 270, y2: (r % 2 === 0 ? 115 : height - 115), speed: 215 + speedBoost * 0.7, phase: 0.1, w: 56, h: 32 }]
      : [];

    // Tighter time limit per round in speedrun, plus time carry-over handled in engine
    const timeLimit = Math.max(22, 34 - Math.min(10, (r - 1) * 1.2));

    return {
      id: r,
      title: `무한 스피드런 ROUND ${r}`,
      shortTitle: `ROUND ${r}`,
      tip: `라운드 ${r}! 빠르게 3종 간식을 사고 교실로 복귀해 연승을 이어가세요!`,
      timeLimit,
      requiredSnacks,
      layout,
      crowds,
      prefects,
      puddles,
      buckets,
      sweepers,
      carts
    };
  }

  global.CANTEEN_SNACKS = SNACKS;
  global.CANTEEN_STAGES = STAGES;
  global.generateSpeedrunStage = generateSpeedrunStage;
})(window);
