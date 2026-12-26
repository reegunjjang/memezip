(function () {
  'use strict';
  const CA = (window.ClawArcade = window.ClawArcade || {});

  // 10-Stage Nostalgic Neighborhood Arcade Campaign
  // World dimensions: 540 x 620. Chute is x: [20..136], floor at y=576.
  const STAGES = [
    {
      id: 1,
      name: '문방구 첫 500원',
      subtitle: '입문 곰인형과 친구들',
      tip: '좌우로 조준 → 하강! 집게가 닫힐 때 중앙 황금 타이밍에 맞추면 꽉 잡혀요.',
      goalCount: 2,
      coins: 6,
      shakes: 3,
      star3CoinsLeft: 3, // 3 coins used or less -> 3 stars
      star2CoinsLeft: 1,
      chuteWallHeight: 68,
      cabinetColor: '#e03e36',
      cabinetAccent: '#ffd166',
      bgTint: '#fff9ed',
      clawStrength: 1.08,
      timingSpeed: 1.0,
      ramps: [],
      guardBar: null,
      spawns: [
        { id: 'bear_brown', x: 215, y: 530 },
        { id: 'bunny_pink', x: 278, y: 530 },
        { id: 'duck_yellow', x: 342, y: 530 },
        { id: 'bear_brown', x: 405, y: 530 },
        { id: 'bunny_pink', x: 462, y: 530 },
        { id: 'duck_yellow', x: 248, y: 478 },
        { id: 'bear_brown', x: 315, y: 478 },
        { id: 'bunny_pink', x: 380, y: 478 }
      ]
    },
    {
      id: 2,
      name: '말랑 오리 & 슬라임 통',
      subtitle: '통통 튀는 찹쌀떡 경품들',
      tip: '말랑 슬라임은 잘 튑니다! 출구 근처에 떨어뜨리거나 흔들기(Shift)로 넘겨보세요.',
      goalCount: 2,
      coins: 6,
      shakes: 3,
      star3CoinsLeft: 3,
      star2CoinsLeft: 1,
      chuteWallHeight: 76,
      cabinetColor: '#ec4899',
      cabinetAccent: '#fbcfe8',
      bgTint: '#fff5f8',
      clawStrength: 1.04,
      timingSpeed: 1.08,
      ramps: [],
      guardBar: null,
      spawns: [
        { id: 'slime_berry', x: 210, y: 535 },
        { id: 'shiba_mochi', x: 275, y: 530 },
        { id: 'duck_yellow', x: 338, y: 535 },
        { id: 'slime_berry', x: 398, y: 535 },
        { id: 'shiba_mochi', x: 460, y: 530 },
        { id: 'shiba_mochi', x: 245, y: 476 },
        { id: 'slime_berry', x: 310, y: 476 },
        { id: 'duck_yellow', x: 372, y: 476 }
      ]
    },
    {
      id: 3,
      name: '미끄러운 캡슐 폭포',
      subtitle: '반투명 뽑기 캡슐 대잔치',
      tip: '캡슐은 매끄러워 미끄러지기 쉬워요! 집게 힘 타이밍을 정확히 맞춰보세요.',
      goalCount: 3,
      coins: 7,
      shakes: 3,
      star3CoinsLeft: 3,
      star2CoinsLeft: 1,
      chuteWallHeight: 84,
      cabinetColor: '#2563eb',
      cabinetAccent: '#93c5fd',
      bgTint: '#f2f8ff',
      clawStrength: 1.02,
      timingSpeed: 1.15,
      ramps: [{ x1: 425, y1: 528, x2: 520, y2: 492 }],
      guardBar: null,
      spawns: [
        { id: 'cap_candy', x: 205, y: 540 },
        { id: 'cap_top', x: 256, y: 540 },
        { id: 'cap_rainbow', x: 308, y: 540 },
        { id: 'cap_candy', x: 360, y: 540 },
        { id: 'cap_top', x: 412, y: 540 },
        { id: 'cap_rainbow', x: 232, y: 492 },
        { id: 'cap_candy', x: 285, y: 492 },
        { id: 'cap_top', x: 340, y: 492 },
        { id: 'cap_rainbow', x: 465, y: 465 }
      ]
    },
    {
      id: 4,
      name: '통통 탱탱볼 & 왕구슬',
      subtitle: '탄성 최강! 굴러가는 손맛',
      tip: '탱탱볼은 잘 튀고 왕구슬은 묵직해요. 흔들기로 턱에 걸친 구슬을 굴려 넣으세요!',
      goalCount: 3,
      coins: 7,
      shakes: 3,
      star3CoinsLeft: 3,
      star2CoinsLeft: 1,
      chuteWallHeight: 86,
      cabinetColor: '#16a34a',
      cabinetAccent: '#bbf7d0',
      bgTint: '#f3fdf5',
      clawStrength: 1.0,
      timingSpeed: 1.18,
      ramps: [],
      guardBar: null,
      spawns: [
        { id: 'bounce_ball', x: 205, y: 540 },
        { id: 'glass_marble', x: 260, y: 540 },
        { id: 'bounce_ball', x: 315, y: 540 },
        { id: 'glass_marble', x: 370, y: 540 },
        { id: 'bounce_ball', x: 425, y: 540 },
        { id: 'glass_marble', x: 472, y: 540 },
        { id: 'glass_marble', x: 236, y: 490 },
        { id: 'bounce_ball', x: 292, y: 490 },
        { id: 'glass_marble', x: 348, y: 490 }
      ]
    },
    {
      id: 5,
      name: '문방구 불량식품 & 로보트',
      subtitle: '박스 밀치기 테크닉 입문',
      tip: '집게 발 한쪽으로 출구 옆 박스를 툭 밀면(밀치기!) 코인 하나로 쏙 떨어져요.',
      goalCount: 3,
      coins: 7,
      shakes: 3,
      star3CoinsLeft: 3,
      star2CoinsLeft: 1,
      chuteWallHeight: 82,
      cabinetColor: '#ea580c',
      cabinetAccent: '#fed7aa',
      bgTint: '#fff7ed',
      clawStrength: 1.0,
      timingSpeed: 1.2,
      ramps: [],
      guardBar: null,
      spawns: [
        { id: 'ddakji_pack', x: 196, y: 542 },
        { id: 'apollo_box', x: 264, y: 540 },
        { id: 'mini_robot', x: 334, y: 536 },
        { id: 'apollo_box', x: 404, y: 540 },
        { id: 'mini_robot', x: 468, y: 536 },
        { id: 'apollo_box', x: 198, y: 498 },
        { id: 'mini_robot', x: 270, y: 486 },
        { id: 'ddakji_pack', x: 342, y: 482 }
      ]
    },
    {
      id: 6,
      name: '아슬아슬 탑 쌓기 머신',
      subtitle: '무너뜨려 쏟아내는 쾌감!',
      tip: '출구 바로 옆 타워를 집게로 건드리거나 흔들면 와르르 무너지며 출구로 쏟아집니다!',
      goalCount: 3,
      coins: 7,
      shakes: 4,
      star3CoinsLeft: 3,
      star2CoinsLeft: 1,
      chuteWallHeight: 78,
      cabinetColor: '#4f46e5',
      cabinetAccent: '#c7d2fe',
      bgTint: '#f5f6ff',
      clawStrength: 1.0,
      timingSpeed: 1.22,
      ramps: [],
      guardBar: null,
      spawns: [
        // Tower 1 right beside chute wall!
        { id: 'figure_box', x: 196, y: 542 },
        { id: 'figure_box', x: 194, y: 492 },
        { id: 'bear_brown', x: 192, y: 442 },
        // Tower 2 center
        { id: 'figure_box', x: 292, y: 542 },
        { id: 'mini_robot', x: 292, y: 492 },
        { id: 'figure_box', x: 292, y: 440 },
        // Tower 3 right
        { id: 'apollo_box', x: 396, y: 542 },
        { id: 'figure_box', x: 396, y: 494 },
        { id: 'shiba_mochi', x: 396, y: 444 }
      ]
    },
    {
      id: 7,
      name: '레트로 게임기 창고',
      subtitle: '무게중심 맞추기 승부',
      tip: '벽돌게임기와 쿠션은 크고 묵직합니다. 정중앙을 조준하고 황금 타이밍을 잡으세요!',
      goalCount: 3,
      coins: 8,
      shakes: 3,
      star3CoinsLeft: 3,
      star2CoinsLeft: 1,
      chuteWallHeight: 92,
      cabinetColor: '#0f766e',
      cabinetAccent: '#99f6e4',
      bgTint: '#f0fdfa',
      clawStrength: 0.98,
      timingSpeed: 1.26,
      ramps: [],
      guardBar: null,
      spawns: [
        { id: 'tamagotchi', x: 205, y: 536 },
        { id: 'brick_game', x: 274, y: 534 },
        { id: 'cat_cushion', x: 348, y: 532 },
        { id: 'tamagotchi', x: 416, y: 536 },
        { id: 'brick_game', x: 472, y: 534 },
        { id: 'cat_cushion', x: 238, y: 476 },
        { id: 'tamagotchi', x: 312, y: 476 },
        { id: 'brick_game', x: 386, y: 474 }
      ]
    },
    {
      id: 8,
      name: '미끄럼 경사판 머신',
      subtitle: '언덕 위에서 출구로 슝!',
      tip: '경사판 위에 있는 우주선과 번개 인형을 톡 치거나 흔들면 출구 방향으로 굴러가요!',
      goalCount: 3,
      coins: 8,
      shakes: 4,
      star3CoinsLeft: 3,
      star2CoinsLeft: 1,
      chuteWallHeight: 88,
      cabinetColor: '#0284c7',
      cabinetAccent: '#bae6fd',
      bgTint: '#f0f9ff',
      clawStrength: 0.98,
      timingSpeed: 1.3,
      // Right-side sloping slide ramp leading right down toward the floor & chute!
      ramps: [
        { x1: 310, y1: 558, x2: 516, y2: 454 }
      ],
      guardBar: null,
      spawns: [
        // Sliding ramp prizes
        { id: 'space_ship', x: 360, y: 500 },
        { id: 'pika_plush', x: 422, y: 468 },
        { id: 'space_ship', x: 478, y: 438 },
        // Open floor prizes (completely reachable from above!)
        { id: 'pika_plush', x: 184, y: 536 },
        { id: 'cat_cushion', x: 244, y: 534 },
        { id: 'pika_plush', x: 292, y: 534 },
        { id: 'cap_rainbow', x: 215, y: 482 }
      ]
    },
    {
      id: 9,
      name: '더블 가드레일 레어관',
      subtitle: '사장님의 철벽 방어를 뚫어라',
      tip: '출구 턱이 높고 보조 가드바가 있어요! 퍼펙트 그립으로 높이 들어 올린 뒤 넘기세요.',
      goalCount: 3,
      coins: 8,
      shakes: 4,
      star3CoinsLeft: 3,
      star2CoinsLeft: 1,
      chuteWallHeight: 106,
      cabinetColor: '#7c3aed',
      cabinetAccent: '#ddd6fe',
      bgTint: '#faf5ff',
      clawStrength: 0.96,
      timingSpeed: 1.35,
      ramps: [],
      guardBar: { x: 156, y: 458, r: 8 },
      spawns: [
        { id: 'unicorn_plush', x: 224, y: 534 },
        { id: 'diamond_capsule', x: 286, y: 538 },
        { id: 'unicorn_plush', x: 348, y: 534 },
        { id: 'diamond_capsule', x: 410, y: 538 },
        { id: 'pika_plush', x: 472, y: 534 },
        { id: 'diamond_capsule', x: 256, y: 482 },
        { id: 'unicorn_plush', x: 322, y: 480 },
        { id: 'diamond_capsule', x: 386, y: 482 }
      ]
    },
    {
      id: 10,
      name: '황금 왕피규어 보스전',
      subtitle: '문방구 전설의 최종 보스!',
      tip: '목표는 단 하나, 황금 왕피규어! 묵직하니 퍼펙트 그립 + 흔들기로 출구까지 끌어오세요!',
      goalCount: 1,
      bossTargetId: 'golden_king_boss',
      coins: 9,
      shakes: 4,
      star3CoinsLeft: 4,
      star2CoinsLeft: 2,
      chuteWallHeight: 94,
      cabinetColor: '#b45309',
      cabinetAccent: '#fde047',
      bgTint: '#fffbeb',
      clawStrength: 1.0,
      timingSpeed: 1.38,
      ramps: [{ x1: 420, y1: 525, x2: 520, y2: 486 }],
      guardBar: { x: 154, y: 472, r: 8 },
      spawns: [
        // Escort treasures
        { id: 'figure_box', x: 215, y: 540 },
        { id: 'diamond_capsule', x: 274, y: 540 },
        // THE GOLDEN KING BOSS (perched grandly center-right)
        { id: 'golden_king_boss', x: 345, y: 470 },
        { id: 'figure_box', x: 345, y: 540 },
        { id: 'unicorn_plush', x: 420, y: 536 },
        { id: 'diamond_capsule', x: 474, y: 454 }
      ]
    }
  ];

  CA.Stages = {
    LIST: STAGES,
    get(id) {
      return STAGES.find((s) => s.id === Number(id)) || STAGES[0];
    }
  };
})();
