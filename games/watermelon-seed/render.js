/* 캔버스 그리기: 하늘, 마당, 과녁, 뱉기 선수(창작 캐릭터), 수박씨 */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;

  function ellipse(c, x, y, rx, ry, fill, rot) {
    c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fillStyle = fill; c.fill();
  }
  function seed(c, x, y, r, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.beginPath(); c.moveTo(r * 1.5, 0);
    c.quadraticCurveTo(0, r * 1.25, -r, 0); c.quadraticCurveTo(0, -r * 1.25, r * 1.5, 0);
    c.fillStyle = '#20140f'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.stroke();
    ellipse(c, 0, -r * 0.3, r * 0.3, r * 0.18, '#fff9'); c.restore();
  }
  /* 볼빵빵 씨돌이: 밀짚모자를 쓴 오리지널 캐릭터. (x,y)=발, s=배율, puff=볼 부풀림 */
  function spitter(c, x, y, s, angle, puff, cough) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#4a3425'; c.fillRect(-16, -16, 9, 16); c.fillRect(4, -16, 9, 16);
    ellipse(c, -1, -34, 23, 24, '#3d8bd9');
    c.fillStyle = '#fff'; c.fillRect(-20, -38, 38, 5);
    c.save(); c.translate(2, -74); c.rotate(-angle * Math.PI / 180 * 0.45);
    ellipse(c, 0, 0, 26, 25, '#ffd3a8');
    ellipse(c, 12, 8, 8 + puff * 11, 8 + puff * 9, cough ? '#c77bd8' : '#ff9f8f');
    ellipse(c, 6, -5, 3, puff > 0.85 ? 1 : 4, '#222'); ellipse(c, 18, -5, 3, puff > 0.85 ? 1 : 4, '#222');
    ellipse(c, 25, 6, 4, 4, '#a33a3a');
    ellipse(c, -1, -19, 40, 8, '#e9b949'); ellipse(c, -3, -26, 22, 14, '#f3ca5c');
    c.fillStyle = '#e0484f'; c.fillRect(-25, -23, 44, 5);
    c.restore();
    /* 손에 든 수박 조각 */
    c.save(); c.translate(20, -34);
    c.beginPath(); c.arc(0, 0, 17, 0, Math.PI); c.closePath(); c.fillStyle = '#1f8a4c'; c.fill();
    c.beginPath(); c.arc(0, 0, 13, 0, Math.PI); c.closePath(); c.fillStyle = '#ff5a5f'; c.fill();
    ellipse(c, -5, 5, 1.8, 2.6, '#222'); ellipse(c, 5, 6, 1.8, 2.6, '#222');
    ellipse(c, 0, 1, 6, 5, '#ffd3a8'); c.restore();
    c.restore();
  }

  function draw(c, W, H, st) {
    var ppm = Math.max(18, Math.min(W / 15, H / 12));
    var gy = H - Math.max(36, H * 0.14);
    var sx = st.seed ? st.seed.x : 0, sy = st.seed ? st.seed.y : 0;
    var camX = Math.max(0, sx * ppm + 70 - W * 0.55);
    var camY = Math.max(0, sy * ppm - (gy - H * 0.18));
    if (st.peek != null) camX = st.peek * Math.max(0, st.target * ppm + 70 - W * 0.75);
    function X(m) { return 70 + m * ppm - camX; }
    function Y(m) { return gy - m * ppm + camY; }

    var sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#62bdf2'); sky.addColorStop(1, '#d9f4ff');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    ellipse(c, W - 46, 42 + camY * 0.2, 24, 24, '#ffe25a');
    var i, x;
    for (i = 0; i < 4; i++) {
      x = ((i * 197 + 60 - camX * 0.2) % (W + 160) + W + 160) % (W + 160) - 80;
      var cy = 50 + (i % 3) * 38 + camY * 0.4;
      ellipse(c, x, cy, 34, 13, '#fff'); ellipse(c, x + 12, cy - 8, 18, 14, '#fff');
    }
    for (i = -1; i < W / 180 + 2; i++) ellipse(c, i * 180 - (camX * 0.4) % 180, Y(0) + 8, 130, 56, '#9bd27a');
    c.fillStyle = '#69b14a'; c.fillRect(0, Y(0), W, H - Y(0) + 4);
    c.fillStyle = '#c99b63'; c.fillRect(0, Y(0) + 10, W, 8);

    c.textAlign = 'center'; c.font = 'bold 12px system-ui,sans-serif';
    for (var m = 0; m <= 60; m += 5) {
      x = X(m); if (x < -30 || x > W + 30) continue;
      c.fillStyle = '#fff'; c.fillRect(x - 1, Y(0), 2, 16); c.fillText(m + 'm', x, Y(0) + 32);
    }
    /* 과녁 */
    var tx = X(st.target);
    ellipse(c, tx, Y(0) + 2, 3 * ppm, 8, '#fff'); ellipse(c, tx, Y(0) + 2, 1.5 * ppm, 6, '#4aa3df');
    ellipse(c, tx, Y(0) + 2, 0.5 * ppm, 4, '#ff3b47');
    if (tx < W - 10) {
      c.fillStyle = '#5a3b22'; c.fillRect(tx - 1.5, Y(0) - 46, 3, 46);
      c.beginPath(); c.moveTo(tx + 1, Y(0) - 46); c.lineTo(tx + 30, Y(0) - 38); c.lineTo(tx + 1, Y(0) - 28); c.fillStyle = '#ff3b47'; c.fill();
    } else {
      c.fillStyle = '#c0303a'; c.textAlign = 'right'; c.fillText('과녁 ' + st.target.toFixed(1) + 'm ▶', W - 8, Y(0) - 12); c.textAlign = 'center';
    }
    /* 이전 착지 흔적 */
    st.marks.forEach(function (d, n) { seed(c, X(d), Y(0) - 2, 4, 0); c.fillStyle = '#173322'; c.fillText(n + 1, X(d), Y(0) - 10); });

    /* 평상 + 선수 */
    c.fillStyle = '#a8743f'; c.fillRect(X(-2.8), Y(0.25), 3.2 * ppm, 0.25 * ppm);
    var s = Math.max(0.6, ppm * 1.9 / 110);
    var mouthX = X(0), mouthY = Y(root.Physics.H0);
    spitter(c, mouthX - 27 * s, mouthY + 68 * s, s, st.angle, st.puff, st.cough);

    if (st.aim) {
      var a = st.angle * Math.PI / 180;
      c.setLineDash([6, 6]); c.lineWidth = 3; c.strokeStyle = '#c0303a';
      c.beginPath(); c.moveTo(mouthX, mouthY); c.lineTo(mouthX + Math.cos(a) * 80, mouthY - Math.sin(a) * 80); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#173322'; c.textAlign = 'left'; c.fillText(Math.round(st.angle) + '°', mouthX + Math.cos(a) * 86, mouthY - Math.sin(a) * 86);
    }
    if (st.trail.length) {
      st.trail.forEach(function (p, n) { if (n % 6 === 0) ellipse(c, X(p.x), Y(p.y), 2, 2, '#ffffffcc'); });
    }
    if (st.seed) {
      seed(c, X(sx), Y(sy) - 3, 7, st.spin);
      c.fillStyle = '#173322'; c.textAlign = 'center'; c.font = '900 16px system-ui,sans-serif';
      c.fillText(sx.toFixed(1) + 'm', X(sx), Y(sy) - 18);
    }
    /* 바람 깃발 */
    var w = st.wind;
    c.fillStyle = '#ffffffd9'; c.fillRect(8, 8, 132, 40);
    c.fillStyle = '#173322'; c.textAlign = 'left'; c.font = '800 13px system-ui,sans-serif';
    c.fillText(w == null ? '바람 ?' : (w >= 0 ? '순풍 ' : '역풍 ') + Math.abs(w).toFixed(1) + 'm/s', 16, 25);
    if (w != null) {
      c.strokeStyle = w >= 0 ? '#1f8a4c' : '#c0303a'; c.lineWidth = 5; c.beginPath();
      c.moveTo(74, 38); c.lineTo(74 + w * 8, 38); c.stroke();
      c.beginPath(); var d = w >= 0 ? 1 : -1, e = 74 + w * 8;
      c.moveTo(e + d * 7, 38); c.lineTo(e, 32); c.lineTo(e, 44); c.fillStyle = c.strokeStyle; c.fill();
    }
  }
  root.Render = { draw: draw, spitter: spitter, seed: seed };
})(this);
