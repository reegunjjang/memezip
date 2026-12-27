(function () {
  'use strict';
  const CA = (window.ClawArcade = window.ClawArcade || {});

  const RARITY_META = {
    common: { label: '일반', color: '#5c7a89', bg: '#eef5f7' },
    rare: { label: '레어', color: '#2b7de9', bg: '#eaf3ff' },
    epic: { label: '에픽', color: '#9b35d6', bg: '#f7ecff' },
    legendary: { label: '전설', color: '#d97706', bg: '#fff5d6' }
  };

  // Helper: rounded rect path
  function rrect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // 22 Original Korean Stationery-Store & Arcade Prizes
  const PRIZES = [
    {
      id: 'bear_brown',
      name: '단추눈 곰돌이',
      rarity: 'common',
      stage: 1,
      points: 120,
      radius: 26,
      shape: 'bear',
      mass: 1.0,
      friction: 0.68,
      restitution: 0.25,
      slip: 0.14,
      comY: 4,
      desc: '문방구 뽑기 입문자의 영원한 첫사랑 곰인형.',
      colors: { main: '#b97a4b', light: '#e8c4a2', accent: '#d94848' }
    },
    {
      id: 'bunny_pink',
      name: '분홍 귀 토끼',
      rarity: 'common',
      stage: 1,
      points: 130,
      radius: 25,
      shape: 'bunny',
      mass: 0.92,
      friction: 0.65,
      restitution: 0.28,
      slip: 0.16,
      comY: 3,
      desc: '긴 귀가 집게에 걸리면 의외로 잘 올라온다.',
      colors: { main: '#f7a6c0', light: '#ffe3ec', accent: '#ff5c8a' }
    },
    {
      id: 'duck_yellow',
      name: '노란 목욕 오리',
      rarity: 'common',
      stage: 1,
      points: 140,
      radius: 24,
      shape: 'duck',
      mass: 0.95,
      friction: 0.56,
      restitution: 0.36,
      slip: 0.22,
      comY: 5,
      desc: '누르면 삑삑 소리 날 것 같은 뽀짝 고무오리.',
      colors: { main: '#ffd23f', light: '#fff2a6', accent: '#f97316' }
    },
    {
      id: 'slime_berry',
      name: '말랑 딸기 슬라임',
      rarity: 'common',
      stage: 2,
      points: 160,
      radius: 25,
      shape: 'slime',
      mass: 0.85,
      friction: 0.42,
      restitution: 0.54,
      slip: 0.28,
      comY: 6,
      desc: '통통 튀어서 턱에 튕겨 나가기도, 운 좋게 들어가기도!',
      colors: { main: '#ff6b8b', light: '#ffc2d1', accent: '#22c55e' }
    },
    {
      id: 'shiba_mochi',
      name: '시바견 찹쌀떡',
      rarity: 'rare',
      stage: 2,
      points: 220,
      radius: 27,
      shape: 'shiba',
      mass: 1.12,
      friction: 0.62,
      restitution: 0.32,
      slip: 0.2,
      comY: 4,
      desc: '볼살이 쭈욱 늘어날 것 같은 동글동글 멍멍이.',
      colors: { main: '#e69f4c', light: '#fff5e6', accent: '#4a3525' }
    },
    {
      id: 'cap_candy',
      name: '불량식품 캡슐',
      rarity: 'common',
      stage: 3,
      points: 150,
      radius: 23,
      shape: 'capsule',
      mass: 0.9,
      friction: 0.24,
      restitution: 0.44,
      slip: 0.42,
      comY: 2,
      desc: '반투명 플라스틱이라 매끈! 퍼펙트 그립으로 잡자.',
      colors: { main: '#ff5d73', light: '#fff5f7', accent: '#fbbf24' }
    },
    {
      id: 'cap_top',
      name: '미니 팽이 캡슐',
      rarity: 'common',
      stage: 3,
      points: 165,
      radius: 23,
      shape: 'capsule',
      mass: 0.94,
      friction: 0.22,
      restitution: 0.46,
      slip: 0.44,
      comY: 2,
      desc: '안에서 팽이가 달그락거리는 파란 캡슐.',
      colors: { main: '#3b82f6', light: '#eff6ff', accent: '#38bdf8' }
    },
    {
      id: 'cap_rainbow',
      name: '무지개 반지 캡슐',
      rarity: 'rare',
      stage: 3,
      points: 260,
      radius: 24,
      shape: 'capsule_gold',
      mass: 1.0,
      friction: 0.2,
      restitution: 0.48,
      slip: 0.48,
      comY: 1,
      desc: '초딩 시절 우정 반지가 들어있는 전설의 캡슐.',
      colors: { main: '#a855f7', light: '#fef3c7', accent: '#f59e0b' }
    },
    {
      id: 'bounce_ball',
      name: '야광 탱탱볼',
      rarity: 'common',
      stage: 4,
      points: 170,
      radius: 22,
      shape: 'ball',
      mass: 0.82,
      friction: 0.32,
      restitution: 0.72,
      slip: 0.34,
      comY: 0,
      desc: '바닥에 닿으면 하늘 끝까지 통통 튀는 문방구 탱탱볼.',
      colors: { main: '#22c55e', light: '#bef264', accent: '#15803d' }
    },
    {
      id: 'glass_marble',
      name: '대왕 유리구슬',
      rarity: 'rare',
      stage: 4,
      points: 250,
      radius: 24,
      shape: 'marble',
      mass: 1.35,
      friction: 0.18,
      restitution: 0.58,
      slip: 0.44,
      comY: 0,
      desc: '묵직하고 반짝여서 구슬치기 에이스로 불리던 왕구슬.',
      colors: { main: '#0ea5e9', light: '#e0f2fe', accent: '#f43f5e' }
    },
    {
      id: 'apollo_box',
      name: '추억의 빨대과자 세트',
      rarity: 'common',
      stage: 5,
      points: 185,
      radius: 25,
      shape: 'box',
      w: 44,
      h: 36,
      mass: 1.05,
      friction: 0.54,
      restitution: 0.2,
      slip: 0.24,
      comY: 2,
      desc: '빨대 끝까지 쭉 빨아먹던 달콤한 불량식품 박스.',
      colors: { main: '#f97316', light: '#ffedd5', accent: '#ec4899' }
    },
    {
      id: 'mini_robot',
      name: '합체 미니 로보트',
      rarity: 'rare',
      stage: 5,
      points: 280,
      radius: 27,
      shape: 'robot',
      w: 46,
      h: 44,
      mass: 1.28,
      friction: 0.58,
      restitution: 0.22,
      slip: 0.26,
      comY: -5,
      desc: '무게중심이 살짝 위쪽! 집게로 톡 치면 멋지게 넘어간다.',
      colors: { main: '#ef4444', light: '#dbeafe', accent: '#facc15' }
    },
    {
      id: 'ddakji_pack',
      name: '황금 딱지 뭉치',
      rarity: 'rare',
      stage: 5,
      points: 240,
      radius: 24,
      shape: 'box',
      w: 48,
      h: 28,
      mass: 1.15,
      friction: 0.46,
      restitution: 0.18,
      slip: 0.28,
      comY: 2,
      desc: '납작해서 들기보다 옆으로 밀치면 쭉쭉 미끄러진다!',
      colors: { main: '#eab308', light: '#fef9c3', accent: '#b91c1c' }
    },
    {
      id: 'figure_box',
      name: '미니 피규어 박스',
      rarity: 'epic',
      stage: 6,
      points: 320,
      radius: 27,
      shape: 'figbox',
      w: 48,
      h: 46,
      mass: 1.18,
      friction: 0.52,
      restitution: 0.18,
      slip: 0.26,
      comY: -3,
      desc: '탑 쌓기 스테이지의 핵심! 위를 건드리면 와르르 무너진다.',
      colors: { main: '#6366f1', light: '#e0e7ff', accent: '#fbbf24' }
    },
    {
      id: 'tamagotchi',
      name: '추억의 알 육성 게임기',
      rarity: 'rare',
      stage: 7,
      points: 290,
      radius: 25,
      shape: 'egg',
      mass: 1.12,
      friction: 0.42,
      restitution: 0.34,
      slip: 0.32,
      comY: 4,
      desc: '수업 시간에 몰래 밥 주던 추억의 전자 펫 게임기.',
      colors: { main: '#14b8a6', light: '#ccfbf1', accent: '#f43f5e' }
    },
    {
      id: 'brick_game',
      name: '레트로 벽돌게임기',
      rarity: 'epic',
      stage: 7,
      points: 350,
      radius: 28,
      shape: 'console',
      w: 46,
      h: 52,
      mass: 1.38,
      friction: 0.5,
      restitution: 0.2,
      slip: 0.3,
      comY: 5,
      desc: '9999 in 1이 적혀 있지만 사실 블록 쌓기가 제일 재밌다.',
      colors: { main: '#f59e0b', light: '#fef3c7', accent: '#1e293b' }
    },
    {
      id: 'cat_cushion',
      name: '치즈냥 쿠션 인형',
      rarity: 'epic',
      stage: 7,
      points: 340,
      radius: 29,
      shape: 'cat',
      mass: 1.2,
      friction: 0.66,
      restitution: 0.35,
      slip: 0.22,
      comY: 4,
      desc: '푹신푹신한 치즈 고양이. 귀 사이를 정중앙으로 노리자!',
      colors: { main: '#fb923c', light: '#fff7ed', accent: '#7c2d12' }
    },
    {
      id: 'pika_plush',
      name: '번개 쥐 인형',
      rarity: 'epic',
      stage: 8,
      points: 360,
      radius: 27,
      shape: 'pika',
      mass: 1.14,
      friction: 0.6,
      restitution: 0.35,
      slip: 0.24,
      comY: 2,
      desc: '볼에 빨간 동그라미가 매력 포인트인 인기 절정 인형.',
      colors: { main: '#facc15', light: '#fef08a', accent: '#ef4444' }
    },
    {
      id: 'space_ship',
      name: '자석 우주선 피규어',
      rarity: 'epic',
      stage: 8,
      points: 380,
      radius: 26,
      shape: 'ufo',
      mass: 1.24,
      friction: 0.28,
      restitution: 0.42,
      slip: 0.36,
      comY: 3,
      desc: '경사면에서 슝 미끄러져 내려가는 은빛 우주선.',
      colors: { main: '#64748b', light: '#38bdf8', accent: '#f43f5e' }
    },
    {
      id: 'unicorn_plush',
      name: '무지개 유니콘 인형',
      rarity: 'epic',
      stage: 9,
      points: 420,
      radius: 28,
      shape: 'unicorn',
      mass: 1.22,
      friction: 0.56,
      restitution: 0.32,
      slip: 0.28,
      comY: 3,
      desc: '가드레일 뒤에 숨어있던 문방구 쇼윈도 에이스 인형.',
      colors: { main: '#f8fafc', light: '#f472b6', accent: '#facc15' }
    },
    {
      id: 'diamond_capsule',
      name: '다이아 시크릿 캡슐',
      rarity: 'legendary',
      stage: 9,
      points: 520,
      radius: 25,
      shape: 'diamond_cap',
      mass: 1.18,
      friction: 0.2,
      restitution: 0.48,
      slip: 0.45,
      comY: 1,
      desc: '반짝이는 다이아 캡슐! 퍼펙트 그립과 흔들기가 필수.',
      colors: { main: '#06b6d4', light: '#ecfeff', accent: '#facc15' }
    },
    {
      id: 'golden_king_boss',
      name: '황금 왕피규어 (BOSS)',
      rarity: 'legendary',
      stage: 10,
      points: 1000,
      radius: 34,
      shape: 'boss',
      w: 56,
      h: 60,
      mass: 1.72,
      friction: 0.5,
      restitution: 0.24,
      slip: 0.32,
      comY: -4,
      isBoss: true,
      desc: '문방구 사장님이 유리장 한가운데 모셔둔 전설의 황금 왕피규어!',
      colors: { main: '#f59e0b', light: '#fef08a', accent: '#dc2626' }
    }
  ];

  const PRIZE_MAP = {};
  PRIZES.forEach((p) => {
    PRIZE_MAP[p.id] = p;
  });

  // Draw any prize centered at (0, 0) with radius/scale
  function drawPrize(ctx, def, scale, time) {
    const s = scale || 1;
    const t = time || 0;
    const c = def.colors;
    const r = def.radius;

    ctx.save();
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const outline = '#33241d';

    switch (def.shape) {
      case 'bear': {
        // Ears
        ctx.fillStyle = c.main;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        [-17, 17].forEach((ex) => {
          ctx.beginPath();
          ctx.arc(ex, -17, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = c.light;
          ctx.beginPath();
          ctx.arc(ex, -17, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = c.main;
        });
        // Body/head plush
        ctx.beginPath();
        ctx.arc(0, 1, r - 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Belly/snout patch
        ctx.fillStyle = c.light;
        ctx.beginPath();
        ctx.ellipse(0, 6, 12, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        // Bowtie
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.moveTo(0, 18);
        ctx.lineTo(-9, 14);
        ctx.lineTo(-9, 22);
        ctx.closePath();
        ctx.moveTo(0, 18);
        ctx.lineTo(9, 14);
        ctx.lineTo(9, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Button eyes
        ctx.fillStyle = outline;
        [-8, 8].forEach((ex) => {
          ctx.beginPath();
          ctx.arc(ex, -4, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(ex - 1, -5, 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = outline;
        });
        // Nose & smile
        ctx.beginPath();
        ctx.ellipse(0, 3, 4, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 7, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        break;
      }

      case 'bunny': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        // Long floppy-cute ears
        [-10, 10].forEach((ex, i) => {
          ctx.save();
          ctx.translate(ex, -20);
          ctx.rotate(i === 0 ? -0.22 : 0.22);
          ctx.fillStyle = c.main;
          ctx.beginPath();
          ctx.ellipse(0, -6, 6.5, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = c.light;
          ctx.beginPath();
          ctx.ellipse(0, -5, 3, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.arc(0, 2, r - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Cheeks
        ctx.fillStyle = c.accent;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(-11, 5, 4.5, 0, Math.PI * 2);
        ctx.arc(11, 5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        // Face
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.arc(-7, -2, 2.8, 0, Math.PI * 2);
        ctx.arc(7, -2, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(0, 3, 2.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'duck': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        ctx.fillStyle = c.main;
        // Tuft
        ctx.beginPath();
        ctx.arc(0, -r + 1, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Round duck body
        ctx.beginPath();
        ctx.arc(0, 1, r - 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Highlight
        ctx.fillStyle = c.light;
        ctx.beginPath();
        ctx.ellipse(-8, -9, 6, 4, -0.5, 0, Math.PI * 2);
        ctx.fill();
        // Wing
        ctx.fillStyle = '#f5b800';
        ctx.beginPath();
        ctx.ellipse(12, 7, 7, 5, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Eyes
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.arc(-7, -3, 2.9, 0, Math.PI * 2);
        ctx.arc(7, -3, 2.9, 0, Math.PI * 2);
        ctx.fill();
        // Orange beak
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.ellipse(0, 4, 8, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'slime': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        // Blob shape
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.moveTo(0, -r + 2);
        ctx.bezierCurveTo(18, -r + 5, r + 2, 4, r - 2, 16);
        ctx.bezierCurveTo(r - 4, 24, -r + 4, 24, -r + 2, 16);
        ctx.bezierCurveTo(-r - 2, 4, -18, -r + 5, 0, -r + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Leaf
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.ellipse(5, -r + 2, 7, 3.5, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Gloss
        ctx.fillStyle = c.light;
        ctx.beginPath();
        ctx.ellipse(-9, -6, 5, 3, -0.6, 0, Math.PI * 2);
        ctx.fill();
        // Cute face
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.arc(-7, 4, 2.7, 0, Math.PI * 2);
        ctx.arc(7, 4, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 8, 4, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
        break;
      }

      case 'shiba': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        // Triangle ears
        [[-15, -14, -0.45], [15, -14, 0.45]].forEach(([ex, ey, rot]) => {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(rot);
          ctx.fillStyle = c.main;
          ctx.beginPath();
          ctx.moveTo(0, -12);
          ctx.lineTo(9, 6);
          ctx.lineTo(-9, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
        // Plump mochi body
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.arc(0, 1, r - 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Cream face mask
        ctx.fillStyle = c.light;
        ctx.beginPath();
        ctx.ellipse(0, 7, 19, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        // Eyebrows
        ctx.fillStyle = c.light;
        ctx.beginPath();
        ctx.arc(-8, -9, 3, 0, Math.PI * 2);
        ctx.arc(8, -9, 3, 0, Math.PI * 2);
        ctx.fill();
        // Eyes & nose
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(-8, -2, 2.8, 0, Math.PI * 2);
        ctx.arc(8, -2, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 4, 3.6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 6.5);
        ctx.lineTo(-4, 10);
        ctx.moveTo(0, 6.5);
        ctx.lineTo(4, 10);
        ctx.stroke();
        break;
      }

      case 'capsule':
      case 'capsule_gold':
      case 'diamond_cap': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        // Top half (translucent dome)
        ctx.fillStyle = c.light;
        ctx.beginPath();
        ctx.arc(0, 0, r, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        // Bottom half (colored shell)
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        // Inner surprise toy silhouette
        ctx.fillStyle = c.accent;
        if (def.shape === 'diamond_cap') {
          ctx.beginPath();
          ctx.moveTo(0, -13);
          ctx.lineTo(10, -4);
          ctx.lineTo(0, 5);
          ctx.lineTo(-10, -4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (def.shape === 'capsule_gold') {
          ctx.beginPath();
          ctx.arc(0, -7, 7, 0, Math.PI * 2);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3.2;
          ctx.stroke();
          ctx.fillStyle = '#ec4899';
          ctx.beginPath();
          ctx.arc(0, -14, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = outline;
          ctx.lineWidth = 2.4;
        } else {
          ctx.beginPath();
          ctx.arc(-5, -7, 5, 0, Math.PI * 2);
          ctx.arc(6, -6, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Seam & outer outline
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();
        // Gloss highlight
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(-9, -10, 6, 3, -0.6, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'ball': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        const grad = ctx.createRadialGradient(-7, -7, 3, 0, 0, r);
        grad.addColorStop(0, c.light);
        grad.addColorStop(0.65, c.main);
        grad.addColorStop(1, c.accent);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Star icon in center
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? 10 : 4.5;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'marble': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        const grad = ctx.createRadialGradient(-8, -8, 2, 0, 0, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, c.light);
        grad.addColorStop(1, c.main);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        // Swirl ribbon inside
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-12, 8);
        ctx.bezierCurveTo(-6, -12, 8, 12, 12, -8);
        ctx.stroke();
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        // Glass gleam
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(-9, -9, 5, 3, -0.7, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'box': {
        const w = def.w || 46;
        const h = def.h || 36;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        ctx.fillStyle = c.main;
        rrect(ctx, -w / 2, -h / 2, w, h, 7);
        ctx.fill();
        ctx.stroke();
        // Label strip
        ctx.fillStyle = c.light;
        rrect(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 4);
        ctx.fill();
        // Retro stripe / emblem
        ctx.fillStyle = c.accent;
        ctx.fillRect(-w / 2 + 6, -4, w - 12, 8);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'robot': {
        const w = def.w || 44;
        const h = def.h || 44;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        // Antenna
        ctx.beginPath();
        ctx.moveTo(0, -h / 2);
        ctx.lineTo(0, -h / 2 - 8);
        ctx.stroke();
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(0, -h / 2 - 9, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Boxy head/torso
        ctx.fillStyle = c.main;
        rrect(ctx, -w / 2, -h / 2, w, h, 8);
        ctx.fill();
        ctx.stroke();
        // Visor
        ctx.fillStyle = c.light;
        rrect(ctx, -w / 2 + 6, -h / 2 + 7, w - 12, 13, 4);
        ctx.fill();
        ctx.stroke();
        // Glowing eyes
        ctx.fillStyle = c.accent;
        ctx.fillRect(-10, -h / 2 + 11, 6, 5);
        ctx.fillRect(4, -h / 2 + 11, 6, 5);
        // Chest dial
        ctx.fillStyle = '#334155';
        rrect(ctx, -12, 3, 24, 13, 3);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(-5, 9.5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(5, 9.5, 3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'figbox': {
        const w = def.w || 48;
        const h = def.h || 46;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        ctx.fillStyle = c.main;
        rrect(ctx, -w / 2, -h / 2, w, h, 7);
        ctx.fill();
        ctx.stroke();
        // Display window
        ctx.fillStyle = c.light;
        rrect(ctx, -w / 2 + 6, -h / 2 + 7, w - 12, h - 18, 4);
        ctx.fill();
        ctx.stroke();
        // Mini chibi figure inside
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(0, -6, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-6, 2, 12, 8);
        // Ribbon star
        ctx.fillStyle = '#fff';
        ctx.fillRect(-w / 2 + 8, h / 2 - 8, w - 16, 4);
        break;
      }

      case 'egg': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.ellipse(0, 1, 21, 25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pixel LCD screen
        ctx.fillStyle = '#d9f99d';
        rrect(ctx, -11, -11, 22, 16, 3);
        ctx.fill();
        ctx.stroke();
        // Tiny pixel pet
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-4, -6, 8, 6);
        ctx.fillRect(-6, -2, 2, 2);
        ctx.fillRect(4, -2, 2, 2);
        // 3 buttons
        ctx.fillStyle = c.accent;
        [-8, 0, 8].forEach((bx) => {
          ctx.beginPath();
          ctx.arc(bx, 13, 3, 0, Math.PI * 2);
          ctx.fill();
        });
        break;
      }

      case 'console': {
        const w = def.w || 44;
        const h = def.h || 50;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        ctx.fillStyle = c.main;
        rrect(ctx, -w / 2, -h / 2, w, h, 8);
        ctx.fill();
        ctx.stroke();
        // Screen
        ctx.fillStyle = '#cbd5e1';
        rrect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, 20, 3);
        ctx.fill();
        ctx.stroke();
        // Tetris blocks on screen
        ctx.fillStyle = c.accent;
        ctx.fillRect(-8, -h / 2 + 16, 6, 6);
        ctx.fillRect(-2, -h / 2 + 16, 6, 6);
        ctx.fillRect(-2, -h / 2 + 10, 6, 6);
        // D-pad & A/B buttons
        ctx.fillStyle = c.accent;
        ctx.fillRect(-13, 6, 10, 4);
        ctx.fillRect(-10, 3, 4, 10);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(9, 10, 4, 0, Math.PI * 2);
        ctx.arc(14, 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'cat': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        // Cat ears
        [[-16, -15, -0.35], [16, -15, 0.35]].forEach(([ex, ey, rot]) => {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(rot);
          ctx.fillStyle = c.main;
          ctx.beginPath();
          ctx.moveTo(0, -12);
          ctx.lineTo(10, 7);
          ctx.lineTo(-10, 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.arc(0, 1, r - 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Forehead tabby stripes
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2.8;
        [-6, 0, 6].forEach((sx) => {
          ctx.beginPath();
          ctx.moveTo(sx, -24);
          ctx.lineTo(sx, -15);
          ctx.stroke();
        });
        // Cream belly/mouth
        ctx.fillStyle = c.light;
        ctx.beginPath();
        ctx.ellipse(0, 9, 16, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        // Happy cat eyes
        ctx.beginPath();
        ctx.arc(-8, -2, 3, 0, Math.PI * 2);
        ctx.arc(8, -2, 3, 0, Math.PI * 2);
        ctx.fillStyle = outline;
        ctx.fill();
        // Whiskers
        ctx.beginPath();
        ctx.moveTo(-21, 3); ctx.lineTo(-12, 4);
        ctx.moveTo(-21, 8); ctx.lineTo(-12, 7);
        ctx.moveTo(21, 3); ctx.lineTo(12, 4);
        ctx.moveTo(21, 8); ctx.lineTo(12, 7);
        ctx.stroke();
        break;
      }

      case 'pika': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        // Pointy black-tipped ears
        [[-13, -17, -0.4], [13, -17, 0.4]].forEach(([ex, ey, rot]) => {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(rot);
          ctx.fillStyle = c.main;
          ctx.beginPath();
          ctx.ellipse(0, -6, 5.5, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = outline;
          ctx.beginPath();
          ctx.ellipse(0, -14, 4, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.arc(0, 2, r - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Red electric cheeks
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(-13, 5, 5.2, 0, Math.PI * 2);
        ctx.arc(13, 5, 5.2, 0, Math.PI * 2);
        ctx.fill();
        // Eyes
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.arc(-8, -3, 3.2, 0, Math.PI * 2);
        ctx.arc(8, -3, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-9, -4, 1.2, 0, Math.PI * 2);
        ctx.arc(7, -4, 1.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'ufo': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        // Glass dome
        ctx.fillStyle = c.light;
        ctx.beginPath();
        ctx.arc(0, -6, 14, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Metal saucer body
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.ellipse(0, 2, 25, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Lights
        ctx.fillStyle = c.accent;
        [-13, 0, 13].forEach((lx) => {
          ctx.beginPath();
          ctx.arc(lx, 2, 3.3, 0, Math.PI * 2);
          ctx.fill();
        });
        break;
      }

      case 'unicorn': {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        // Golden horn
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.moveTo(0, -r - 10);
        ctx.lineTo(6, -r + 6);
        ctx.lineTo(-6, -r + 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Mane
        ctx.fillStyle = c.light;
        ctx.beginPath();
        ctx.arc(-14, -10, 9, 0, Math.PI * 2);
        ctx.arc(14, -10, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // White head
        ctx.fillStyle = c.main;
        ctx.beginPath();
        ctx.arc(0, 2, r - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Eyes & rainbow cheek
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.arc(-8, -2, 3, 0, Math.PI * 2);
        ctx.arc(8, -2, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, 8, 5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'boss': {
        // Golden King Boss Figure with animated aura!
        const pulse = 1 + Math.sin(t * 4) * 0.06;
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, (r + 8) * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = '#5c2d0c';
        ctx.lineWidth = 2.8;
        // Royal red cape behind
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.moveTo(-22, -6);
        ctx.lineTo(-30, 26);
        ctx.lineTo(30, 26);
        ctx.lineTo(22, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Golden armored body
        const grad = ctx.createLinearGradient(-22, -26, 22, 26);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.5, '#f59e0b');
        grad.addColorStop(1, '#b45309');
        ctx.fillStyle = grad;
        rrect(ctx, -24, -22, 48, 48, 14);
        ctx.fill();
        ctx.stroke();

        // Crown on top
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(-16, -20);
        ctx.lineTo(-19, -35);
        ctx.lineTo(-7, -27);
        ctx.lineTo(0, -38);
        ctx.lineTo(7, -27);
        ctx.lineTo(19, -35);
        ctx.lineTo(16, -20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crown gem
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, -25, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // King sunglasses / cool eyes
        ctx.fillStyle = '#1e293b';
        rrect(ctx, -17, -10, 15, 9, 3);
        ctx.fill();
        rrect(ctx, 2, -10, 15, 9, 3);
        ctx.fill();
        ctx.fillRect(-3, -7, 6, 3);
        // Shine on shades
        ctx.fillStyle = '#fff';
        ctx.fillRect(-14, -8, 4, 2);
        ctx.fillRect(5, -8, 4, 2);

        // Golden moustache / smirk
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.ellipse(-6, 7, 7, 3.5, -0.2, 0, Math.PI * 2);
        ctx.ellipse(6, 7, 7, 3.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Belt star
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, 18, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      default: {
        ctx.fillStyle = c.main;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  CA.Prizes = {
    RARITY_META,
    LIST: PRIZES,
    MAP: PRIZE_MAP,
    drawPrize
  };
})();
