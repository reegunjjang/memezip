'use strict';
/* 모든 그림은 캔버스로 직접 그린 오리지널 캐릭터입니다. */
const Draw = (() => {
  const FONT = 'system-ui,-apple-system,"Noto Sans KR","Apple SD Gothic Neo",sans-serif';
  const font = (px, w = 800) => `${w} ${px}px ${FONT}`;

  function circle(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  function ellipse(c, x, y, rx, ry, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
  function rr(c, x, y, w, h, r, fill) {
    c.fillStyle = fill; c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    c.closePath(); c.fill();
  }

  /* 무궁화 꽃 */
  function flower(c, x, y, r, color = '#ff86b3') {
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5 - Math.PI / 2;
      circle(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.55, color);
    }
    circle(c, x, y, r * 0.42, '#b4124f');
    c.strokeStyle = '#ffe27a'; c.lineWidth = Math.max(1.5, r * 0.14); c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 0.2, y - r * 0.55); c.stroke();
    circle(c, x + r * 0.2, y - r * 0.55, r * 0.13, '#ffe27a');
  }

  /* 술래. turn: 0(뒤돌아 있음) ~ 1(정면). 발끝이 (x,y). */
  function seeker(c, x, y, s, turn, angry) {
    c.save(); c.translate(x, y); c.scale(s, s);
    ellipse(c, 0, 0, 62, 13, '#0004');
    rr(c, -30, -62, 22, 62, 9, '#2c2a55'); rr(c, 8, -62, 22, 62, 9, '#2c2a55');
    const sw = 1 - Math.abs(turn - 0.5) * 0.5;
    rr(c, -48 * sw, -150, 96 * sw, 96, 26, '#7b55d9');
    rr(c, -66 * sw, -142, 22, 70, 11, '#6a46c4'); rr(c, 66 * sw - 22, -142, 22, 70, 11, '#6a46c4');
    const hy = -198;
    circle(c, 0, hy, 58, '#ffd2a8');
    if (turn < 0.5) {
      const k = turn / 0.5;
      circle(c, -k * 14, hy - 4, 59 - k * 4, '#3a2418');
      if (k > 0.3) ellipse(c, 44 - (1 - k) * 12, hy + 8, 13 * k, 34 * k, '#ffd2a8');
      if (k > 0.65) circle(c, 45, hy + 2, 6, '#1b1538');
    } else {
      const k = (turn - 0.5) / 0.5, off = (1 - k) * 28;
      c.fillStyle = '#3a2418'; c.beginPath(); c.arc(0, hy - 2, 60, Math.PI * 0.98, Math.PI * 2.02); c.fill();
      rr(c, -60 + off * 0.2, hy - 16, 18, 34, 8, '#3a2418');
      const ex = off;
      if (angry) {
        circle(c, -20 + ex, hy + 8, 13, '#fff'); circle(c, 20 + ex, hy + 8, 13, '#fff');
        circle(c, -20 + ex, hy + 9, 6, '#d5173f'); circle(c, 20 + ex, hy + 9, 6, '#d5173f');
        c.strokeStyle = '#3a2418'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath();
        c.moveTo(-36 + ex, hy - 12); c.lineTo(-8 + ex, hy - 2); c.moveTo(36 + ex, hy - 12); c.lineTo(8 + ex, hy - 2); c.stroke();
      } else {
        circle(c, -20 + ex, hy + 8, 8, '#1b1538'); circle(c, 20 + ex, hy + 8, 8, '#1b1538');
      }
      ellipse(c, ex, hy + 34, angry ? 12 : 8, angry ? 9 : 4, '#8a2d3b');
    }
    flower(c, -34, hy - 48, 19);
    c.restore();
  }

  /* 뒤에서 본 참가자. 발끝이 (x,y). walk: 걸음 위상, moving이 false면 얼음 자세. */
  function runner(c, x, y, s, walk, moving, shirt, down) {
    c.save(); c.translate(x, y); c.scale(s, s);
    ellipse(c, 0, 0, 48, 10, '#0004');
    if (down) { c.translate(0, -26); c.rotate(Math.PI / 2); c.translate(0, 55); }
    const a = moving ? Math.sin(walk) : 0.55, b = moving ? -a : -0.2;
    rr(c, -26, -52 - Math.max(0, a) * 16, 20, 52, 9, '#30427a'); rr(c, 6, -52 - Math.max(0, b) * 16, 20, 52, 9, '#30427a');
    rr(c, -34, -122, 68, 78, 22, shirt);
    rr(c, -50, -116 + a * 12, 18, 54, 9, shirt); rr(c, 32, -116 + b * 12, 18, 54, 9, shirt);
    circle(c, 0, -152, 38, '#2b1b14');
    ellipse(c, -37, -148, 7, 11, '#ffd2a8'); ellipse(c, 37, -148, 7, 11, '#ffd2a8');
    c.restore();
  }

  function tree(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    rr(c, -34, -300, 68, 300, 20, '#7a4a2b');
    [[-95, -330, 90], [90, -325, 88], [0, -390, 115], [-40, -300, 80], [50, -295, 75]].forEach(p => circle(c, p[0], p[1], p[2], '#2f8f63'));
    [[-120, -350], [-40, -430], [70, -400], [130, -320], [10, -340], [-75, -290]].forEach(p => flower(c, p[0], p[1], 20));
    c.restore();
  }

  return { FONT, font, circle, ellipse, rr, flower, seeker, runner, tree };
})();
