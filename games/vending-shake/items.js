/* Original fictional drinks/snacks catalog, vector renderers & 5 round layouts */
(function (global) {
  'use strict';

  /* 100% fictional brand names — zero real trademarks or brands */
  const ITEMS = {
    yuzu: {
      id: 'yuzu', name: '유자팡', shape: 'can',
      body: '#ffd43b', dark: '#d49a00', accent: '#fff4bd', label: '유자팡', sub: 'SPARK',
      textColor: '#3a2500', icon: '🍋',
    },
    cider: {
      id: 'cider', name: '톡톡사이다', shape: 'can',
      body: '#2ed4b5', dark: '#0e967f', accent: '#c9fff4', label: '톡톡', sub: 'SODA',
      textColor: '#053a31', icon: '✦',
    },
    cola: {
      id: 'cola', name: '번개콜', shape: 'can',
      body: '#e03e52', dark: '#8c1626', accent: '#ffe169', label: '번개콜', sub: 'ZAP',
      textColor: '#fff', icon: '⚡',
    },
    peach: {
      id: 'peach', name: '복숭톡', shape: 'can',
      body: '#ff8da1', dark: '#c9506b', accent: '#ffe9ee', label: '복숭톡', sub: 'ADE',
      textColor: '#4c1122', icon: '●',
    },
    coffee: {
      id: 'coffee', name: '잠깨샷', shape: 'can',
      body: '#5a3a29', dark: '#2e1b12', accent: '#f3c68a', label: '잠깨샷', sub: 'SHOT',
      textColor: '#fff4e0', icon: '◈',
    },
    pear: {
      id: 'pear', name: '꿀배수', shape: 'can',
      body: '#74c0fc', dark: '#2972b3', accent: '#e7f5ff', label: '꿀배수', sub: 'SWEET',
      textColor: '#0d3154', icon: '✿',
    },
    milk: {
      id: 'milk', name: '별빛밀크', shape: 'carton',
      body: '#f2f5ff', dark: '#b6c4e8', accent: '#6b85e8', label: '별빛', sub: 'MILK',
      textColor: '#223060', icon: '★',
    },
    potato: {
      id: 'potato', name: '바삭감자', shape: 'bag',
      body: '#ffcf48', dark: '#d28b00', accent: '#ff6045', label: '바삭', sub: 'CHIP',
      textColor: '#4d2200', icon: '▲',
    },
    ring: {
      id: 'ring', name: '매콤링', shape: 'bag',
      body: '#ff7b3b', dark: '#b83c0c', accent: '#ffe07d', label: '매콤링', sub: 'HOT',
      textColor: '#fff', icon: '◎',
    },
    choco: {
      id: 'choco', name: '우주초코', shape: 'bag',
      body: '#6e52c7', dark: '#3f2885', accent: '#ffd966', label: '우주', sub: 'CHOCO',
      textColor: '#fff', icon: '☾',
    },
    gold: {
      id: 'gold', name: '황금에너지', shape: 'can', bonusGold: true,
      body: '#ffcb2b', dark: '#b87400', accent: '#fff9d6', label: '1+1', sub: 'GOLD',
      textColor: '#3f2300', icon: '★',
    },
  };

  /* Coordinate space inside canvas: 460 x 580 */
  /* Showcase glass: x=54..352, y=90..418 (width=298, height=328) */
  /* Shelves: row 0 y=184, row 1 y=288, row 2 y=392 */
  /* Slot Xs: col 0 x=104, col 1 x=170, col 2 x=236, col 3 x=302 */
  const ROUNDS = [
    {
      round: 1,
      name: '1R 입문 걸림',
      desc: '가볍게 좌우 타이밍 톡톡!',
      alarmRate: 0.92,
      coolRate: 21,
      cursorSpeed: 1.05,
      sweetWidth: 0.28,
      sensorSweep: false,
      timeBonus: 4,
      items: [
        { type: 'cider', role: 'upper', row: 0, col: 1, resistance: 45, loose: true },
        { type: 'yuzu', role: 'target', row: 1, col: 1, resistance: 100, startTilt: 0.22 },
      ],
      decor: [
        { type: 'cola', row: 0, col: 0 },
        { type: 'pear', row: 0, col: 2 },
        { type: 'peach', row: 0, col: 3 },
        { type: 'coffee', row: 1, col: 0 },
        { type: 'milk', row: 1, col: 2 },
        { type: 'potato', row: 1, col: 3 },
        { type: 'ring', row: 2, col: 0 },
        { type: 'choco', row: 2, col: 1 },
        { type: 'cider', row: 2, col: 2 },
        { type: 'cola', row: 2, col: 3 },
      ],
    },
    {
      round: 2,
      name: '2R 도미노 1+1',
      desc: 'Space로 위 칸 캔을 떨어뜨려 보세요!',
      alarmRate: 1.04,
      coolRate: 19,
      cursorSpeed: 1.22,
      sweetWidth: 0.25,
      sensorSweep: false,
      timeBonus: 4,
      items: [
        { type: 'gold', role: 'upper', row: 0, col: 2, resistance: 42, loose: true },
        { type: 'cola', role: 'target', row: 1, col: 2, resistance: 135, startTilt: -0.26 },
        { type: 'peach', role: 'target', row: 2, col: 2, resistance: 120, startTilt: 0.18 },
      ],
      decor: [
        { type: 'yuzu', row: 0, col: 0 },
        { type: 'pear', row: 0, col: 1 },
        { type: 'milk', row: 0, col: 3 },
        { type: 'coffee', row: 1, col: 0 },
        { type: 'cider', row: 1, col: 1 },
        { type: 'ring', row: 1, col: 3 },
        { type: 'potato', row: 2, col: 0 },
        { type: 'choco', row: 2, col: 1 },
        { type: 'yuzu', row: 2, col: 3 },
      ],
    },
    {
      round: 3,
      name: '3R 스프링 반동',
      desc: '과자 봉지가 탄력 있게 버팁니다!',
      alarmRate: 1.12,
      coolRate: 17.5,
      cursorSpeed: 1.38,
      sweetWidth: 0.23,
      sensorSweep: false,
      timeBonus: 5,
      items: [
        { type: 'cider', role: 'upper', row: 0, col: 1, resistance: 48, loose: true },
        { type: 'potato', role: 'target', row: 1, col: 1, resistance: 165, springBack: 11, startTilt: 0.30 },
        { type: 'pear', role: 'target', row: 2, col: 3, resistance: 145, springBack: 9, startTilt: -0.25 },
      ],
      decor: [
        { type: 'peach', row: 0, col: 0 },
        { type: 'cola', row: 0, col: 2 },
        { type: 'gold', row: 0, col: 3 },
        { type: 'milk', row: 1, col: 0 },
        { type: 'yuzu', row: 1, col: 2 },
        { type: 'coffee', row: 1, col: 3 },
        { type: 'choco', row: 2, col: 0 },
        { type: 'ring', row: 2, col: 1 },
        { type: 'cola', row: 2, col: 2 },
      ],
    },
    {
      round: 4,
      name: '4R 경비 순찰 모드',
      desc: '붉은 스캔 빛이 지나갈 땐 살살!',
      alarmRate: 1.24,
      coolRate: 16.5,
      cursorSpeed: 1.52,
      sweetWidth: 0.22,
      sensorSweep: true,
      timeBonus: 5,
      items: [
        { type: 'gold', role: 'upper', row: 0, col: 0, resistance: 46, loose: true },
        { type: 'coffee', role: 'target', row: 1, col: 0, resistance: 170, springBack: 10, startTilt: -0.28 },
        { type: 'yuzu', role: 'upper', row: 0, col: 2, resistance: 48, loose: true },
        { type: 'ring', role: 'target', row: 2, col: 2, resistance: 185, springBack: 12, startTilt: 0.30 },
      ],
      decor: [
        { type: 'peach', row: 0, col: 1 },
        { type: 'pear', row: 0, col: 3 },
        { type: 'cider', row: 1, col: 1 },
        { type: 'milk', row: 1, col: 2 },
        { type: 'potato', row: 1, col: 3 },
        { type: 'cola', row: 2, col: 0 },
        { type: 'choco', row: 2, col: 1 },
        { type: 'coffee', row: 2, col: 3 },
      ],
    },
    {
      round: 5,
      name: '5R 전설의 대연쇄',
      desc: '3개 동시 걸림! 위 칸 2연속 폭격 찬스!',
      alarmRate: 1.32,
      coolRate: 16,
      cursorSpeed: 1.66,
      sweetWidth: 0.21,
      sensorSweep: true,
      timeBonus: 0,
      items: [
        { type: 'gold', role: 'upper', row: 0, col: 1, resistance: 46, loose: true },
        { type: 'cola', role: 'upper', row: 0, col: 2, resistance: 50, loose: true },
        { type: 'choco', role: 'target', row: 1, col: 1, resistance: 195, springBack: 13, startTilt: 0.32 },
        { type: 'milk', role: 'target', row: 1, col: 2, resistance: 185, springBack: 12, startTilt: -0.26 },
        { type: 'peach', role: 'target', row: 2, col: 2, resistance: 195, springBack: 13, startTilt: 0.28 },
      ],
      decor: [
        { type: 'yuzu', row: 0, col: 0 },
        { type: 'pear', row: 0, col: 3 },
        { type: 'coffee', row: 1, col: 0 },
        { type: 'cider', row: 1, col: 3 },
        { type: 'potato', row: 2, col: 0 },
        { type: 'ring', row: 2, col: 1 },
        { type: 'gold', row: 2, col: 3 },
      ],
    },
  ];

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* Draws one beverage/snack item centered at (0, 0), approx size 36x56 */
  function drawItemSprite(ctx, typeId, scale, opts) {
    const it = ITEMS[typeId] || ITEMS.yuzu;
    const s = scale || 1;
    const alpha = opts && opts.alpha !== undefined ? opts.alpha : 1;
    ctx.save();
    ctx.scale(s, s);
    ctx.globalAlpha = alpha;

    if (it.bonusGold) {
      ctx.shadowColor = 'rgba(255, 208, 56, 0.72)';
      ctx.shadowBlur = 12;
    }

    if (it.shape === 'can') {
      const w = 34;
      const h = 54;
      // Can body gradient
      const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      g.addColorStop(0, it.dark);
      g.addColorStop(0.28, it.body);
      g.addColorStop(0.55, it.accent);
      g.addColorStop(0.75, it.body);
      g.addColorStop(1, it.dark);

      roundRect(ctx, -w / 2, -h / 2 + 3, w, h - 6, 5);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Top & bottom metallic rims
      ctx.fillStyle = '#dde5ee';
      roundRect(ctx, -w / 2 + 1, -h / 2, w - 2, 6, 2.5);
      ctx.fill();
      ctx.fillStyle = '#b9c6d6';
      roundRect(ctx, -w / 2 + 2, h / 2 - 5, w - 4, 5, 2);
      ctx.fill();

      // Diagonal accent band
      ctx.save();
      roundRect(ctx, -w / 2, -h / 2 + 3, w, h - 6, 5);
      ctx.clip();
      ctx.fillStyle = it.accent;
      ctx.globalAlpha = alpha * 0.42;
      ctx.beginPath();
      ctx.moveTo(-w / 2 - 4, 8);
      ctx.lineTo(w / 2 + 4, -14);
      ctx.lineTo(w / 2 + 4, -2);
      ctx.lineTo(-w / 2 - 4, 20);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Gloss strip
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.fillRect(-w / 2 + 5, -h / 2 + 7, 4, h - 16);

      // Label text
      ctx.fillStyle = it.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 9px "Noto Sans CJK KR", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(it.label, 0, -2);
      ctx.font = '800 6.8px sans-serif';
      ctx.fillText(it.sub, 0, 10);
      ctx.font = '9px sans-serif';
      ctx.fillText(it.icon, 0, -14);
    } else if (it.shape === 'carton') {
      const w = 34;
      const h = 56;
      // Roof
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2 + 12);
      ctx.lineTo(-w / 2 + 7, -h / 2);
      ctx.lineTo(w / 2 - 7, -h / 2);
      ctx.lineTo(w / 2, -h / 2 + 12);
      ctx.closePath();
      ctx.fillStyle = it.dark;
      ctx.fill();
      ctx.fillStyle = '#dde6ff';
      ctx.fillRect(-w / 2 + 5, -h / 2 - 1, w - 10, 4);

      // Body
      const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      g.addColorStop(0, '#dfe7fa');
      g.addColorStop(0.5, it.body);
      g.addColorStop(1, '#c5d2f2');
      ctx.fillStyle = g;
      roundRect(ctx, -w / 2, -h / 2 + 11, w, h - 12, 3);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Accent stripe
      ctx.fillStyle = it.accent;
      ctx.fillRect(-w / 2, -2, w, 18);

      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 1.2;
      roundRect(ctx, -w / 2, -h / 2 + 11, w, h - 12, 3);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = it.accent;
      ctx.font = '11px sans-serif';
      ctx.fillText(it.icon, 0, -10);
      ctx.fillStyle = '#fff';
      ctx.font = '900 9.5px "Noto Sans CJK KR", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(it.label, 0, 5);
      ctx.font = '700 6.5px sans-serif';
      ctx.fillText(it.sub, 0, 14);
    } else {
      /* Puffy snack bag */
      const w = 40;
      const h = 56;
      const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      g.addColorStop(0, it.dark);
      g.addColorStop(0.3, it.body);
      g.addColorStop(0.65, it.body);
      g.addColorStop(1, it.dark);

      roundRect(ctx, -w / 2, -h / 2 + 4, w, h - 8, 8);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Crimped top & bottom edges
      ctx.fillStyle = it.dark;
      ctx.fillRect(-w / 2 + 1, -h / 2, w - 2, 6);
      ctx.fillRect(-w / 2 + 1, h / 2 - 6, w - 2, 6);

      // Serrated highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(-w / 2 + 6, -h / 2 + 8, 6, h - 18);

      // Center circle emblem
      ctx.beginPath();
      ctx.arc(0, 1, 13, 0, Math.PI * 2);
      ctx.fillStyle = it.accent;
      ctx.fill();

      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1.2;
      roundRect(ctx, -w / 2, -h / 2 + 4, w, h - 8, 8);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = it.textColor;
      ctx.font = '900 8.5px "Noto Sans CJK KR", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(it.label, 0, 0);
      ctx.font = '800 6.2px sans-serif';
      ctx.fillText(it.sub, 0, 9);
      ctx.fillStyle = '#fff';
      ctx.font = '9px sans-serif';
      ctx.fillText(it.icon, 0, -16);
    }

    ctx.restore();
  }

  global.VendingData = {
    ITEMS,
    ROUNDS,
    drawItemSprite,
    roundRect,
  };
})(window);
