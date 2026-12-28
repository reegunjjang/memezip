'use strict';

const design = {
  id: 'sticker-smooth',
  colors: ['#f8edff', '#302040', '#744eb8', '#e7d5fb', '#ffdf73'],
  keys: ['ArrowRight'],
  keyStep: 50,
  top: '기포 제로 장인',
  mid: '문구실 밀착 고수',
  low: '기포와 친해지는 중',
  certificate: '스티커 밀착 장인 인증서',
  texture: 41,
  frequency: 1750,
  rough: '기포가 남았어요.',
  rounds: [
    ['연습용 라벨', 0, 29, '#ffcdf3'],
    ['민트 별표', 20, 25, '#bdf0d8'],
    ['노랑 띠지', -28, 22, '#ffe596'],
    ['분홍 물결', 31, 19, '#ffc1c4'],
    ['보라 홀로그램', -38, 16, '#d8c0ff']
  ].map(([name, wave, tolerance, color], index) => ({
    name, color,
    steps: [{
      key: 'ArrowRight', x: 1, length: 396, speed: 1.5 - index * .10, tolerance,
      curve: progress => wave * Math.sin(progress * Math.PI * (index >= 3 ? 2 : 1)),
      hint: '왼쪽에서 오른쪽으로 점선을 따라 천천히 밀어요.',
      checkpoints: [.18, .35, .52, .69, .86]
    }]
  })),
  roundResult(score, bubbles) {
    return (bubbles ? '남은 기포 ' + bubbles + '개' : '기포 없이 밀착!') + ' · ' + score + '점';
  },
  draw(c, state) {
    const [, ink, accent, panel, signal] = this.colors;
    const config = this.rounds[state.round];
    const step = config.steps[0];
    const pathY = t => 182 + step.curve(t);
    const distance = state.finished ? 1 : state.travel;
    box(c, 0, 0, 640, 360, 0, panel);
    box(c, 64, 70, 526, 235, 29, '#9b75c6');
    box(c, 54, 59, 526, 235, 29, '#fff8ff', ink);
    box(c, 84, 94, 470, 173, 22, config.color, accent);
    c.save();
    c.beginPath();
    c.roundRect(86, 96, 466, 169, 19);
    c.clip();
    c.fillStyle = '#ffffff73';
    c.fillRect(86, 96, 28 + distance * 396, 169);
    for (let x = 99; x < 550; x += 38) line(c, [[x, 239], [x + 14, 225]], '#ffffff80', 4);
    c.restore();
    line(c, Array.from({length: 41}, (_, i) => [119 + i * 9.9, pathY(i / 40)]), accent, 3, [5, 5]);
    for (const [index, t] of step.checkpoints.entries()) {
      const missed = state.marks.some(mark => mark.at === t);
      if (t <= distance && !missed) continue;
      const x = 119 + t * 396;
      const y = pathY(t) + (index % 2 ? 39 : -38);
      const radius = missed ? 16 : 12 + (index % 3) * 2;
      circle(c, x, y, radius, missed ? '#f291ba' : '#f9e7ff', accent);
      circle(c, x - 4, y - 4, 3, '#fff');
    }
    const x = 119 + distance * 396;
    const centerY = state.finished ? pathY(1) : 182 + state.lateral;
    box(c, x - 13, centerY - 39, 26, 78, 12, signal, ink);
    line(c, [[x - 4, centerY - 18], [x - 4, centerY + 18]], '#fff8d1', 4);
    c.fillStyle = ink;
    c.textAlign = 'left';
    c.font = '800 16px system-ui, sans-serif';
    c.fillText('밀착면', 70, 42);
    c.textAlign = 'right';
    c.fillText(Math.round(distance * 100) + '%', 578, 42);
    c.textAlign = 'center';
    c.font = '750 14px system-ui, sans-serif';
    c.fillText(state.finished ? '밀착 작업 끝' : '손가락 또는 마우스로 오른쪽 →', 320, 332);
  }
};
