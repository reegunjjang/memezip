'use strict';

const SubwayArt = (() => {
  const ink = '#241b30';
  const cream = '#fff2dc';
  const pink = '#ff789c';
  const lime = '#e2ff80';

  function box(c, x, y, w, h, color, radius = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, radius);
    c.fill();
  }

  function ellipse(c, x, y, rx, ry, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    c.fill();
  }

  function line(c, points, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(...points[0]);
    for (const point of points.slice(1)) c.lineTo(...point);
    c.stroke();
  }

  function text(c, value, x, y, size, color, align = 'left') {
    c.fillStyle = color;
    c.font = '900 ' + size + 'px system-ui, sans-serif';
    c.textAlign = align;
    c.fillText(value, x, y);
  }

  function passenger(c, x, y, scale, coat, skin, lean, player = false) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    const sway = lean * 42;
    ellipse(c, 0, 5, 49, 10, '#231b2c88');
    for (const side of [-1, 1]) {
      const foot = 30 * side;
      line(c, [[side * 15 + sway * .45, -57], [foot + sway * .21, -28], [foot, -7]], ink, 24);
      line(c, [[foot - 8, -3], [foot + 10, -3]], player ? lime : '#846682', 11);
    }
    c.translate(sway * .45, -53);
    c.rotate(lean * .28);
    box(c, -34, -82, 68, 91, ink, 22);
    box(c, -30, -79, 60, 81, coat, 20);
    line(c, [[-24, -65], [-39, -44], [-45, -30]], ink, 15);
    line(c, [[24, -65], [39, -43], [45, -27]], ink, 15);
    ellipse(c, -45, -28, 7, 8, skin);
    ellipse(c, 45, -26, 7, 8, skin);
    if (player) {
      line(c, [[-14, -75], [11, -45], [25, -17]], ink, 7);
      box(c, 3, -39, 24, 28, lime, 5);
    }
    ellipse(c, 0, -104, 29, 33, ink);
    ellipse(c, 1, -99, 25, 25, skin);
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(-1, -113, 24, 14, -.12, 0, Math.PI * 2);
    c.fill();
    ellipse(c, -8, -100, 2.6, 4, ink);
    ellipse(c, 11, -100, 2.6, 4, ink);
    if (player && Math.abs(lean) > .55) ellipse(c, 2, -87, 5, 6, ink);
    else line(c, [[-2, -87], [6, -87]], ink, 2);
    c.restore();
  }

  function train(c, t = 0, tilt = 0, lean = 0, brake = false) {
    c.save();
    c.translate(360, 185);
    c.rotate(tilt);
    c.translate(-360, -185);
    box(c, -30, -27, 780, 424, '#372940');
    box(c, -20, 38, 760, 222, '#8c6489', 20);
    box(c, -20, 248, 760, 160, '#594460');
    const windows = [16, 141, 273, 365, 462, 590];
    for (const x of windows) {
      const w = x === 273 || x === 365 ? 82 : 112;
      box(c, x, 84, w, 103, '#4f3454', 13);
      box(c, x + 6, 90, w - 12, 91, '#35263d', 9);
      c.save();
      c.beginPath();
      c.roundRect(x + 7, 91, w - 14, 89, 9);
      c.clip();
      for (let i = 0; i < 5; i++) {
        const streak = ((i * 41 - t * 150) % 190 + 190) % 190;
        box(c, x + streak - 36, 104 + (i % 3) * 22, 31, 3, i % 3 ? '#704867' : '#f1ae87', 2);
      }
      c.restore();
    }
    line(c, [[360, 55], [360, 247]], '#4e3954', 4);
    box(c, 301, 60, 118, 16, ink, 4);
    box(c, 315, 66, 90, 4, brake ? pink : lime, 2);
    line(c, [[0, 251], [720, 251]], '#c88aab', 4);
    for (let x = -300; x <= 1020; x += 125) line(c, [[360 + (x - 360) * .47, 251], [x, 393]], '#6e5271', 2);
    line(c, [[-20, 48], [740, 48]], '#f0a4b8', 5);
    for (let x = 50; x <= 700; x += 89) {
      const end = x + tilt * 160 + Math.sin(t * 6 + x) * Math.min(t * 4, 4);
      line(c, [[x, 50], [end, 61], [end - 8, 76], [end + 8, 76], [end, 61]], cream, 3);
    }
    passenger(c, 78, 304, .83, '#b06d9b', '#d99c89', tilt * 5);
    passenger(c, 163, 290, .94, '#d99882', '#ffd0a3', tilt * 4);
    passenger(c, 249, 307, .88, '#8f8eb6', '#b67c77', tilt * 3);
    passenger(c, 621, 303, .95, '#ad7798', '#ffc49a', tilt * 5);
    passenger(c, 541, 292, .86, '#85a696', '#efb09b', tilt * 4);
    passenger(c, 471, 308, .9, '#d18796', '#b67c77', tilt * 3);
    passenger(c, 360, 340, 1.38, pink, '#ffceab', lean, true);
    if (Math.abs(lean) > .55) {
      const x = 360 + lean * 110;
      line(c, [[x, 150], [x + 11, 139]], lime, 4);
      line(c, [[x + 3, 162], [x + 17, 161]], lime, 4);
    }
    c.restore();
  }

  function certificate(seconds, stops, rank) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const c = canvas.getContext('2d');
    box(c, 0, 0, 1080, 1350, ink);
    for (let x = -110; x < 1100; x += 48) {
      line(c, [[x, 0], [x + 70, 70]], '#5b3b5b', 13);
      line(c, [[x, 1280], [x + 70, 1350]], '#5b3b5b', 13);
    }
    box(c, 54, 57, 972, 1236, cream, 36);
    box(c, 97, 99, 200, 48, ink, 24);
    text(c, '●  만원행', 197, 133, 25, lime, 'center');
    text(c, '지하철 하체', 102, 243, 86, ink);
    text(c, '코어 인증서', 102, 332, 86, '#9f385f');
    c.save();
    c.beginPath();
    c.roundRect(98, 370, 884, 455, 24);
    c.clip();
    c.translate(98, 370);
    c.scale(884 / 720, 455 / 370);
    train(c, 1, -.034, .65);
    c.restore();
    box(c, 98, 856, 884, 70, ink, 14);
    text(c, rank, 540, 903, 37, lime, 'center');
    text(c, '생존 시간', 150, 999, 29, '#7b4565');
    text(c, '버틴 정거장', 585, 999, 29, '#7b4565');
    text(c, seconds.toFixed(1) + '초', 150, 1087, 69, ink);
    text(c, stops + '역', 585, 1087, 69, ink);
    for (let x = 109; x < 975; x += 27) box(c, x, 1144, 13, 3, '#9b6482', 2);
    text(c, '손잡이 없이 몇 정거장 버틸래?', 540, 1226, 34, ink, 'center');
    return canvas;
  }

  return { train, certificate };
})();
