'use strict';

const design = {
  id: 'zipper-rescue',
  colors: ['#e5f2ef', '#143e39', '#187365', '#c4e4db', '#f4cc78'],
  keys: ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp'],
  keyStep: 40,
  top: '옷감 구출 명인',
  mid: '믿음직한 수선반',
  low: '수선반 연습생',
  certificate: '옷감 구출 명인 인증서',
  texture: 155,
  frequency: 1080,
  rough: '옷감에 주름이 생겼어요.',
  rounds: [
    ['얇은 안감', 1, 86, 102, 118, '#f1a88b'],
    ['등교 재킷', -1, 99, 112, 130, '#f7bf85'],
    ['두툼한 후드', 1, 109, 135, 138, '#e3a6c6'],
    ['비옷 자락', -1, 120, 135, 149, '#b3c6f6'],
    ['겨울 점퍼', 1, 128, 154, 157, '#ee9d8f']
  ].map(([name, direction, back, cloth, close, color], index) => ({
    name, direction, color,
    steps: [
      { key: 'ArrowDown', y: 1, length: back, speed: .95 - index * .075, tolerance: 22 - index * 2,
        checkpoints: [.32, .72], hint: '지퍼 손잡이를 아래로 살살 내려 걸린 천을 느슨하게 해요.' },
      { key: direction === 1 ? 'ArrowRight' : 'ArrowLeft', x: direction, length: cloth, speed: 1.12 - index * .079, tolerance: 24 - index * 2,
        checkpoints: [.22, .52, .82], hint: '옷감을 ' + (direction === 1 ? '오른쪽' : '왼쪽') + '으로 조심히 빼요.' },
      { key: 'ArrowUp', y: -1, length: close, speed: 1.22 - index * .075, tolerance: 22 - index * 2,
        checkpoints: [.25, .57, .85], hint: '천이 빠졌어요. 지퍼를 위로 올려 잠가요.' }
    ]
  })),
  roundResult(score, marks) {
    return (marks ? '구출 완료 · 생긴 주름 ' + marks + '곳' : '구출 완료 · 옷감 이상 없음') + ' · ' + score + '점';
  },
  draw(c, state) {
    const [, ink, accent, panel, signal] = this.colors;
    const config = this.rounds[state.round];
    const direction = config.direction;
    const retreat = config.steps[0].length;
    const max = 128 + retreat;
    const slide = state.phase === 0 ? 128 + retreat * state.travel :
      state.phase === 1 ? max : max - config.steps[2].length * state.travel;
    const fabric = state.phase === 0 ? 0 : state.phase === 1 ? state.travel : 1;
    const shift = direction * fabric * config.steps[1].length;
    const loose = state.phase === 1 ? state.lateral : 0;
    box(c, 0, 0, 640, 360, 0, panel);
    box(c, 80, 36, 480, 292, 34, '#2a8274', ink, 4);
    box(c, 95, 49, 450, 267, 23, null, '#81bbaf', 2);
    for (let x = 114; x < 536; x += 16) {
      line(c, [[x, 64], [x + 7, 64]], '#9ed3c7', 2);
      line(c, [[x, 301], [x + 7, 301]], '#9ed3c7', 2);
    }
    box(c, 289, 49, 62, 267, 11, '#183d3a');
    for (let y = 61; y < 306; y += 14) {
      const gap = y > slide ? Math.min(17, (y - slide) / 4) : 0;
      box(c, 300 - gap, y, 23, 8, 3, '#dfac58');
      box(c, 318 + gap, y + 6, 22, 8, 3, signal);
    }
    c.save();
    c.translate(320 + shift, 152 + loose);
    c.scale(direction, 1);
    c.beginPath();
    c.moveTo(-19, -15);
    c.bezierCurveTo(16, -49, 50, -39, 104, -56);
    c.lineTo(113, 19);
    c.bezierCurveTo(62, 8, 52, 38, 22, 21);
    c.closePath();
    c.fillStyle = config.color;
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.fill();
    c.stroke();
    line(c, [[39,-24], [71,-24], [94,-35]], '#fff3d3', 3, [4,5]);
    for (const [i, mark] of state.marks.entries()) {
      const x = 5 + i % 4 * 20;
      const y = Math.floor(i / 4) * 11 - 5 + mark.phase * 2;
      line(c, [[x,y], [x+7,y+5], [x+12,y+1]], '#9d4a47', 2);
    }
    c.restore();
    const drift = state.phase === 1 || state.finished ? 0 : state.lateral;
    box(c, 300 + drift, slide - 14, 40, 34, 8, signal, ink);
    box(c, 308 + drift, slide + 10, 24, 41, 7, '#d29c4e', ink);
    box(c, 314 + drift, slide + 25, 12, 16, 4, ink);
    c.fillStyle = '#f4fff9';
    c.textAlign = 'left';
    c.font = '850 16px system-ui, sans-serif';
    c.fillText(state.finished ? '수선 완료' : ['내리기', '옷감 빼기', '올리기'][state.phase], 106, 95);
    c.textAlign = 'right';
    c.fillText('천 상태 ' + Math.max(0, 100 - Math.round(state.damage)) + '%', 533, 95);
    const arrow = state.phase === 1 ? (direction === 1 ? '→' : '←') : state.phase === 0 ? '↓' : '↑';
    if (!state.finished) {
      circle(c, 508, 264, 21, signal, ink);
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.font = '950 26px system-ui, sans-serif';
      c.fillText(arrow, 508, 273);
    }
  }
};
