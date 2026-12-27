'use strict';

const FishArt = (() => {
  const kinds = {
    bean: { name: '팥', tone: 'red', light: '#ffd47a', mid: '#e39a40', dark: '#a9502c', ink: '#68351f', center: '#8e2843' },
    cream: { name: '슈크림', tone: 'custard', light: '#fff0a7', mid: '#f6ba62', dark: '#cc742f', ink: '#874627', center: '#fff4a8' },
    burnt: { name: '탄 붕어빵', tone: 'charcoal', light: '#81716a', mid: '#4c4140', dark: '#2c2529', ink: '#21191c', center: '#514149' }
  };

  function path(ctx, definition, fill, stroke, width = 1) {
    const shape = new Path2D(definition);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(shape);
    }
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(shape);
    }
  }

  function dot(ctx, x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function draw(ctx, x, y, width, kind, angle = 0, flip = false) {
    const p = kinds[kind];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale((flip ? -1 : 1) * width / 400, width / 400);
    ctx.translate(-200, -100);
    const outline = 'M 25 111 C 20 84 38 57 79 43 C 113 31 142 36 166 43 Q 197 15 232 25 Q 250 32 253 55 C 281 62 304 78 311 79 Q 334 56 361 53 Q 380 49 373 72 L 360 101 L 376 135 Q 384 153 364 150 Q 330 147 308 123 C 273 153 242 169 204 172 Q 180 190 160 178 L 147 169 C 95 175 37 153 25 111 Z';
    const shell = ctx.createLinearGradient(0, 30, 0, 180);
    shell.addColorStop(0, p.light);
    shell.addColorStop(.56, p.mid);
    shell.addColorStop(1, p.dark);
    ctx.save();
    ctx.translate(1, 8);
    path(ctx, outline, '#190e0d9c');
    ctx.restore();
    path(ctx, outline, shell, p.ink, 8);
    path(ctx, 'M 40 92 Q 55 59 101 51 Q 145 42 171 53 Q 200 27 225 36 M 319 87 Q 339 67 359 65 M 96 151 Q 127 160 150 157', null, p.light, 4);
    path(ctx, 'M 98 51 C 135 72 141 111 115 148 M 318 92 L 351 80 M 319 102 L 354 102 M 317 112 L 351 124 M 196 45 L 215 58 M 211 41 L 232 56', null, p.ink, 4);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5 - row; col++) {
        const sx = 130 + col * 29 + row * 6;
        const sy = 69 + row * 24;
        path(ctx, 'M ' + sx + ' ' + sy + ' q 22 8 3 17', null, p.ink + 'a0', 3);
      }
    }
    for (let n = 0; n < 24; n++) {
      const dx = 59 + (n * 71) % 218;
      const dy = 62 + (n * 29) % 78;
      dot(ctx, dx, dy, 1 + n % 3 / 2, p.dark + '96');
    }
    path(ctx, 'M 203 144 Q 227 122 260 126 Q 262 146 238 154 Q 214 159 203 144 Z', p.center, p.ink, 3);
    path(ctx, 'M 217 144 Q 230 135 245 135', null, kind === 'bean' ? '#d37685' : p.light, 3);
    dot(ctx, 68, 85, 12, p.ink);
    dot(ctx, 66, 82, 4, p.light);
    path(ctx, 'M 34 112 Q 43 115 53 110', null, p.ink, 4);
    if (kind === 'burnt') {
      path(ctx, 'M 160 79 Q 178 73 181 90 M 276 104 Q 289 107 277 118 M 74 127 Q 83 138 96 136', null, '#b29a83', 4);
    }
    ctx.restore();
  }

  function star(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 28, size / 28);
    path(ctx, 'M 0 -28 Q 4 -4 28 0 Q 4 4 0 28 Q -4 4 -28 0 Q -4 -4 0 -28 Z', color);
    ctx.restore();
  }

  function signBackground(ctx, width, height) {
    const glow = ctx.createRadialGradient(width * .5, height * .4, 8, width * .5, height * .5, width * .58);
    glow.addColorStop(0, '#6e331f');
    glow.addColorStop(1, '#251715');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#a76a4080';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, width - 28, height - 28);
    ctx.strokeStyle = '#ab6b3950';
    ctx.strokeRect(21, 21, width - 42, height - 42);
  }

  function hero(canvas, flip) {
    const { width, height } = canvas;
    const ctx = canvas.getContext('2d');
    signBackground(ctx, width, height);
    draw(ctx, 293, 174, 459, 'bean', -.19, flip);
    draw(ctx, 547, 188, 416, 'cream', .24, !flip);
    star(ctx, 112, 89, 13, '#ffc985');
    star(ctx, 722, 75, 19, '#ffe0a3');
    star(ctx, 735, 261, 12, '#f0a653');
    star(ctx, 134, 268, 16, '#f0a653');
    star(ctx, 464, 67, 11, '#cf8043');
  }

  function certificate(data) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    signBackground(ctx, 1080, 1350);
    for (let x = 32; x < 1048; x += 56) {
      ctx.fillStyle = (x - 32) % 112 === 0 ? '#be4936' : '#f7ca8a';
      ctx.fillRect(x, 32, Math.min(56, 1048 - x), 38);
    }
    ctx.fillStyle = '#fff0ce';
    ctx.fillRect(55, 93, 970, 1164);
    ctx.strokeStyle = '#b47146';
    ctx.lineWidth = 3;
    ctx.strokeRect(76, 114, 928, 1122);
    ctx.textAlign = 'center';
    function label(value, y, size, color = '#3d2119') {
      ctx.fillStyle = color;
      ctx.font = 'bold ' + size + 'px system-ui, "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
      ctx.fillText(value, 540, y, 860);
    }
    label('머리파 vs 꼬리파 · 고속 분류', 201, 33, '#86462c');
    label('포장마차 달인 인증서', 318, 78);
    draw(ctx, 400, 489, 520, 'bean', -.16, data.team === 'tail');
    draw(ctx, 698, 516, 455, 'cream', .19, data.team === 'head');
    star(ctx, 871, 396, 21, '#bd672d');
    star(ctx, 198, 572, 19, '#bd672d');
    label(data.teamName + '  ·  ' + data.rank, 691, 44, '#854128');
    label(data.scoreLabel + '점', 846, 125, '#982e25');
    ctx.strokeStyle = '#be8d61';
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(150, 907);
    ctx.lineTo(930, 907);
    ctx.stroke();
    label('성공 ' + data.correct + '개   ·   최대 ' + data.combo + '콤보', 998, 43);
    label('정확도 ' + data.accuracy + '%   ·   최고 ' + data.best + '점', 1072, 35, '#754630');
    label('30초 포장마차', 1194, 32, '#754630');
    return canvas;
  }

  return { kinds, draw, hero, certificate };
})();
