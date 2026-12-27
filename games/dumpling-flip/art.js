'use strict';
/* 만두 그림: 게임 화면과 인증서가 함께 씁니다. */
const Art = (() => {
  const stops = [[0,[246,236,212]],[.55,[244,214,150]],[1,[233,154,28]],[1.14,[176,92,22]],[1.35,[48,30,22]]];
  // cook: 0 = 생만두, 1 = 황금빛, 1.35 = 새까맘
  function crust(cook) {
    let i = 1;
    while (i < stops.length - 1 && cook > stops[i][0]) i++;
    const [a, ca] = stops[i - 1], [b, cb] = stops[i];
    const t = Math.max(0, Math.min(1, (cook - a) / (b - a)));
    return 'rgb(' + ca.map((v, k) => Math.round(v + (cb[k] - v) * t)).join(',') + ')';
  }
  // 중심(0,0), 반폭 r인 반달 만두
  function dumpling(c, r, top, base, face) {
    c.save();
    c.lineJoin = 'round';
    const body = () => {
      c.beginPath();
      c.moveTo(-r, r * .28);
      c.bezierCurveTo(-r * .95, -r * .55, -r * .45, -r * .72, 0, -r * .72);
      c.bezierCurveTo(r * .45, -r * .72, r * .95, -r * .55, r, r * .28);
      c.quadraticCurveTo(r * .6, r * .66, 0, r * .66);
      c.quadraticCurveTo(-r * .6, r * .66, -r, r * .28);
      c.closePath();
    };
    body(); c.fillStyle = top; c.fill();
    c.save(); body(); c.clip();
    c.fillStyle = base;               // 팬에 닿았던 면
    c.beginPath(); c.ellipse(0, r * .55, r * .92, r * .4, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.25)';
    c.beginPath(); c.ellipse(-r * .35, -r * .34, r * .3, r * .12, -.5, 0, 7); c.fill();
    c.restore();
    body(); c.strokeStyle = '#6b3b1d'; c.lineWidth = r * .065; c.stroke();
    c.lineCap = 'round'; c.lineWidth = r * .045;
    for (let i = -3; i <= 3; i++) {   // 주름
      const x = i * r * .19, y = -r * .66 + i * i * r * .028;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + r * .09, y + r * .09, x + r * .03, y + r * .2); c.stroke();
    }
    if (face) {
      c.fillStyle = c.strokeStyle = '#3a1d0f';
      for (const s of [-1, 1]) {
        c.beginPath();
        if (face === 'burnt') {
          c.strokeStyle = '#f4ead2';
          const x = s * r * .28, d = r * .08;
          c.moveTo(x - d, -d); c.lineTo(x + d, d); c.moveTo(x + d, -d); c.lineTo(x - d, d); c.stroke();
        } else if (face === 'happy') {
          c.arc(s * r * .28, r * .02, r * .09, Math.PI, 0); c.stroke();
        } else { c.arc(s * r * .28, 0, r * .065, 0, 7); c.fill(); }
      }
      c.beginPath();
      if (face === 'happy') c.arc(0, r * .08, r * .11, 0, Math.PI);
      else if (face === 'burnt') c.arc(0, r * .24, r * .1, Math.PI, 0);
      else c.arc(0, r * .14, r * .06, 0, 7);
      c.stroke();
    }
    c.restore();
  }
  return { crust, dumpling };
})();
