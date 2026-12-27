/* 수박씨 물리: 중력 + 공기저항(바람 상대속도). 브라우저와 node 검증 겸용 */
(function (root) {
  'use strict';
  var G = 9.8, K = 0.022, H0 = 1.3, DT = 1 / 120;

  /* 호흡 게이지(0~1) → 실제 힘. 1 이상이면 사레 */
  function breathPower(p) {
    if (p >= 1) return { eff: 0.22, label: '사레 들림!', perfect: false, cough: true };
    if (p >= 0.8 && p <= 0.93) return { eff: 1.05, label: '완벽한 호흡!', perfect: true, cough: false };
    return { eff: p, label: p < 0.5 ? '숨이 모자라…' : p < 0.8 ? '괜찮은 호흡' : '살짝 과호흡', perfect: false, cough: false };
  }

  /* 궤적 전체를 미리 계산. 착지 후 두 번 통통 튄 뒤 멈춘다 */
  function simulate(angleDeg, eff, wind) {
    var v = 7 + 15 * eff, a = angleDeg * Math.PI / 180;
    var x = 0, y = H0, vx = v * Math.cos(a), vy = v * Math.sin(a);
    var path = [{ x: x, y: y }], bounces = 0, hits = [], maxY = y;
    for (var i = 0; i < 4000; i++) {
      var rx = vx - wind, sp = Math.sqrt(rx * rx + vy * vy);
      vx += -K * sp * rx * DT;
      vy += (-G - K * sp * vy) * DT;
      x += vx * DT; y += vy * DT;
      if (y > maxY) maxY = y;
      if (y <= 0) {
        y = 0; hits.push(path.length); bounces++;
        if (bounces > 2) { path.push({ x: x, y: 0 }); break; }
        vy = -vy * 0.22; vx *= 0.3;
      }
      path.push({ x: x, y: y });
    }
    return { path: path, hits: hits, distance: Math.max(0, x), maxY: maxY, time: path.length * DT, dt: DT };
  }

  function targetBonus(distance, target) {
    var d = Math.abs(distance - target);
    if (d <= 0.5) return { pts: 300, label: '정중앙 명중!' };
    if (d <= 1.5) return { pts: 150, label: '과녁 명중!' };
    if (d <= 3) return { pts: 50, label: '아슬아슬!' };
    return { pts: 0, label: '' };
  }

  var api = { breathPower: breathPower, simulate: simulate, targetBonus: targetBonus, H0: H0 };
  if (typeof module !== 'undefined') module.exports = api; else root.Physics = api;
})(this);
