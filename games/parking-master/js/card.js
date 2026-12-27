/* 1080x1350 주차 면허증 */
(function () {
  'use strict';
  const PM = window.PM;
  PM.GRADE = [[0, '장롱면허'], [4, '초보운전'], [10, '동네 주차러'], [17, '발렛 지망생'], [24, '주차 장인'], [30, '주차의 신']];
  PM.grade = n => PM.GRADE.filter(g => n >= g[0]).pop()[1];
  const won = PM.won = n => '₩' + Math.round(n).toLocaleString('ko-KR');
  const cond = (s, clean, bill) => s >= 30 ? '조수석 훈수 금지' : bill >= 98000000 ? '비싼 차 옆 주차 금지' : bill >= 2000000 ? '보험 특약 가입 필수' : clean >= 8 ? '창문 열고 한 손 운전 가능' : s >= 10 ? '후방카메라 필수' : '넓은 마트에서만 유효';
  PM.drawCard = function (sv) {
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const c = cv.getContext('2d');
    const stars = Object.values(sv.stars).reduce((a, b) => a + b, 0), clean = Object.values(sv.best).filter(b => b.s === 0).length, F = (s, d) => `${d ? '400' : '700'} ${s}px ${d ? "'Do Hyeon'" : "'Plex KR'"}, sans-serif`;
    // 바닥: 주차장
    c.fillStyle = '#3c4349'; c.fillRect(0, 0, 1080, 1350); const r = PM.mulberry(4); for (let i = 0; i < 9000; i++) { c.fillStyle = r() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.14)'; c.fillRect(r() * 1080, r() * 1350, 2, 2); }
    c.fillStyle = '#f2c230'; c.fillRect(0, 0, 1080, 18); c.fillStyle = '#1d1d1d'; for (let x = -20; x < 1080; x += 60) { c.beginPath(); c.moveTo(x, 18); c.lineTo(x + 18, 0); c.lineTo(x + 48, 0); c.lineTo(x + 30, 18); c.fill(); }
    // 카드
    c.fillStyle = 'rgba(0,0,0,.35)'; PM.Art.rr(c, 52, 66, 988, 1236, 34); c.fill(); c.save(); PM.Art.rr(c, 44, 52, 992, 1236, 34); c.clip(); c.fillStyle = '#eef1e8'; c.fillRect(0, 0, 1080, 1350);
    c.lineWidth = 1.4; for (let k = 0; k < 26; k++) { c.strokeStyle = k % 2 ? 'rgba(29,91,184,.12)' : 'rgba(60,140,110,.13)'; c.beginPath(); for (let x = 40; x <= 1040; x += 10) { const y = 700 + k * 24 + Math.sin(x / 70 + k * .5) * 22 + Math.sin(x / 23 + k) * 5; x === 40 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = '#1d5bb8'; c.fillRect(44, 52, 992, 150); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left';
    c.save(); c.translate(84, 130); c.scale(1, 1.25); c.font = F(84, 1); c.fillText('주차 면허증', 0, 0); c.restore();
    c.textAlign = 'right'; c.font = F(44, 1); c.fillText(stars >= 17 ? '1종 골목' : '2종 마트', 996, 112); c.font = F(23); c.fillStyle = '#cfe0fb'; c.fillText('재미로 만든 증서', 996, 160);
    // 사진 자리: 마지막으로 성공한 주차
    const X = 84, Y = 236, WW = 912, HH = 496, sh = sv.shot, st = sh ? PM.STAGES[sh.id - 1] : PM.STAGES[3], ppm = 58; c.save(); PM.Art.rr(c, X, Y, WW, HH, 14); c.clip();
    const vw = WW / ppm, vh = HH / ppm, V = { x0: st.play[0] / 2 - vw / 2, y0: st.slot.y - vh / 2 }; if (!st.road) V.y0 = st.slot.y < st.play[1] / 2 ? Math.max(-.6, V.y0 + .6) : V.y0 - 1.4; V.x1 = V.x0 + vw; V.y1 = V.y0 + vh;
    c.translate(X, Y); c.scale(ppm, ppm); c.translate(-V.x0, -V.y0); PM.Art.scene(c, sh && sh.n != null ? Object.assign({}, st, { obs: st.obs.map(o => o.neutral ? Object.assign({}, o, { x: sh.n, neutral: false }) : o) }) : st, V, ppm);
    const s = st.slot; c.save(); c.translate(s.x, s.y); c.rotate(s.a); c.strokeStyle = '#2f8bff'; c.lineWidth = .12; c.strokeRect(-s.l / 2, -s.w / 2, s.l, s.w); c.fillStyle = 'rgba(47,139,255,.25)'; c.fillRect(-s.l / 2, -s.w / 2, s.l, s.w); c.restore();
    if (sh) { PM.trail(c, sh.path, 1); const p = { x: sh.pose[0], y: sh.pose[1], a: sh.pose[2] }, q = PM.center(p); PM.Art.car(c, { type: 'kei2', x: q[0], y: q[1], l: PM.CAR.L, w: PM.CAR.W, a: p.a, col: '#e23b2b', me: true, dents: sh.dents }); }
    c.restore(); c.strokeStyle = '#1d5bb8'; c.lineWidth = 6; PM.Art.rr(c, X, Y, WW, HH, 14); c.stroke();
    if (sh) { const tx = `${sh.id}단계 ${st.name}  ${sh.t.toFixed(1)}초, 전후진 ${sh.g}번`; c.font = F(27); c.fillStyle = '#1b2026'; PM.Art.rr(c, X + 18, Y + HH - 74, Math.min(560, c.measureText(tx).width + 40), 56, 8); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(tx, X + 38, Y + HH - 45, 520); }
    // 이름과 등급
    const lab = (t, x, y) => { c.fillStyle = '#4b6a93'; c.textAlign = 'left'; c.font = F(25); c.fillText(t, x, y); };
    lab('성명', 88, 780); c.fillStyle = '#191d22'; c.font = F(54); c.fillText(sv.name || '이름 없는 운전자', 88, 832, 420);
    lab('등급', 540, 780); c.fillStyle = '#d2371f'; c.save(); c.translate(537, 853); c.scale(1, 1.15); c.font = F(80, 1); c.fillText(PM.grade(stars), 0, 0, 450); c.restore();
    c.fillStyle = '#1d5bb8'; c.fillRect(88, 910, 904, 3);
    const E = sv.endless || {}, fs = [['모은 별', `${stars} / 30`], ['무사고 단계', `${clean} / 10`], ['무한 모드', E.n ? `${E.n}대 연속` : '기록 없음'], ['누적 수리비', won(sv.bill || 0)]];
    fs.forEach((f, i) => { const x = i % 2 ? 540 : 88, y = 950 + (i >> 1) * 104; lab(f[0], x, y); c.fillStyle = '#191d22'; c.font = F(46); c.fillText(f[1], x, y + 45, 430); });
    lab('조건', 88, 1162); c.fillStyle = '#191d22'; c.font = F(40); c.fillText(cond(stars, clean, sv.bill || 0), 88, 1206, 620);
    // 도장
    c.save(); c.translate(884, 1172); c.rotate(-.16); c.strokeStyle = c.fillStyle = 'rgba(210,55,31,.86)'; c.lineWidth = 9; PM.Art.rr(c, -92, -76, 184, 152, 20); c.stroke(); c.lineWidth = 3; PM.Art.rr(c, -79, -63, 158, 126, 12); c.stroke(); c.textAlign = 'center'; c.font = F(58, 1); c.fillText('골목', 0, -28); c.fillText('인증', 0, 32); c.restore();
    c.restore();
    c.fillStyle = '#f4f3ec'; c.textAlign = 'center'; c.font = F(27); c.fillText('K-주차의 신   memezip.me', 540, 1325);
    return cv;
  };
})();
