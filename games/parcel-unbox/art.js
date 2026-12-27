'use strict';
// 내용물 4종과 상자 그림 (모두 캔버스로 직접 그림)
const Art = (() => {
  const ITEMS = [
    { id: 'glass', name: '유리컵' },
    { id: 'figure', name: '한정판 감자장군 피규어' },
    { id: 'vase', name: '도자기 화분' },
    { id: 'orb', name: '수정 구슬' }
  ];
  function item(c, type, x, y, r, broken) {
    c.save(); c.translate(x, y); c.scale(r / 50, r / 50);
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.beginPath(); c.arc(0, 0, 50, 0, 7); c.fill();
    c.setLineDash([9, 7]); c.lineWidth = 4; c.strokeStyle = '#d93a2b'; c.stroke(); c.setLineDash([]);
    c.lineWidth = 4; c.strokeStyle = '#3a2a1a'; c.lineJoin = 'round';
    const shape = (fill, pts) => { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke(); };
    const dot = (fill, dx, dy, rr) => { c.fillStyle = fill; c.beginPath(); c.arc(dx, dy, rr, 0, 7); c.fill(); c.stroke(); };
    if (type === 'glass') {
      shape('#a8e4f5', [[-22, -30], [22, -30], [15, 30], [-15, 30]]);
      c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-12, -20); c.lineTo(-8, 18); c.stroke();
    } else if (type === 'figure') {
      shape('#c8553d', [[-20, 34], [-14, 2], [14, 2], [20, 34]]);
      dot('#e8b865', 0, -13, 20);
      shape('#2f5d50', [[-20, -24], [0, -40], [20, -24]]);
      c.fillStyle = '#3a2a1a'; c.fillRect(-10, -16, 5, 5); c.fillRect(5, -16, 5, 5); c.fillRect(-9, -5, 18, 4);
    } else if (type === 'vase') {
      shape('#6fbf5a', [[0, -38], [10, -14], [-10, -14]]);
      shape('#6fbf5a', [[-24, -28], [-2, -14], [-16, -8]]);
      shape('#6fbf5a', [[24, -28], [2, -14], [16, -8]]);
      shape('#e3794a', [[-26, -10], [26, -10], [17, 32], [-17, 32]]);
    } else {
      shape('#8a5a2b', [[-22, 34], [22, 34], [14, 18], [-14, 18]]);
      dot('#b9a0ff', 0, -6, 27); dot('#fff', -10, -16, 6);
    }
    if (broken) {
      c.strokeStyle = '#111'; c.lineWidth = 5; c.beginPath();
      for (let i = 0; i < 7; i++) { const a = i * .9 + .3; c.moveTo(0, 0); c.lineTo(Math.cos(a + .25) * 22, Math.sin(a + .25) * 22); c.lineTo(Math.cos(a) * 48, Math.sin(a) * 48); }
      c.stroke();
    }
    c.restore();
  }
  function box(c, W, H, seed) {
    c.fillStyle = '#6b5235'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#c99a62'; c.fillRect(22, 18, W - 44, H - 36);
    c.strokeStyle = '#8f693d'; c.lineWidth = 4; c.strokeRect(22, 18, W - 44, H - 36);
    // 골판지 결
    let s = seed * 997 + 13;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    c.fillStyle = 'rgba(110,76,38,.18)';
    for (let i = 0; i < 260; i++) c.fillRect(24 + rnd() * (W - 60), 20 + rnd() * (H - 44), 3 + rnd() * 9, 2);
    // 송장
    c.save(); c.translate(seed % 2 ? 40 : W - 208, H - 112); c.rotate(seed % 2 ? -.04 : .04);
    c.globalAlpha = .85; c.fillStyle = '#fffdf5'; c.fillRect(0, 0, 168, 78);
    c.fillStyle = '#222'; c.font = 'bold 16px sans-serif'; c.textAlign = 'left';
    c.fillText('두근두근 택배', 10, 22);
    c.font = '12px sans-serif'; c.fillText('받는 분: 지갑이 가벼운 분', 10, 40);
    for (let i = 0, x = 10; x < 155; i++) { const w = 1 + rnd() * 4; c.fillRect(x, 48, w, 22); x += w + 2; }
    c.restore();
  }
  return { ITEMS, item, box };
})();
