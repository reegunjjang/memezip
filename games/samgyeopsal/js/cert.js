/* K-회식 고기굽기 자격증 (1080x1350 PNG) */
(function () {
  'use strict';
  const A = window.Art, SERIF = '"Gowun Batang", "Nanum Myeongjo", "Noto Serif KR", serif', NAME = '"Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", sans-serif', RED = '#cf2318', GREEN = '#0f6b43';
  const GRADES = { SS: ['특급', '집게를 넘겨줄 사람이 없음'], S: ['1급', '부장님이 먼저 쌈을 싸 줌'], A: ['2급', '옆 테이블에서 스카우트 제의'], B: ['3급', '태워도 표정은 태연함'], C: ['수습', '아직은 가위만 허락됨'], F: ['압수', '집게를 조용히 내려놓으세요'] };
  function draw(r) {
    const cv = document.createElement('canvas'), W = cv.width = 1080, H = cv.height = 1350, c = cv.getContext('2d'), g = GRADES[r.grade];
    c.fillStyle = '#e6f3ea'; c.fillRect(0, 0, W, H); c.lineWidth = 1.6; // 위조 방지 무늬
    for (let i = 0; i < 46; i++) { c.strokeStyle = i % 2 ? '#cbe5d4' : '#d6e6f0'; c.beginPath(); for (let x = 0; x <= W; x += 14) { const y = i * 31 - 20 + Math.sin(x * .011 + i * .42) * 34 + Math.sin(x * .029 - i * .3) * 11; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
    c.strokeStyle = GREEN; c.lineWidth = 12; c.strokeRect(34, 34, W - 68, H - 68); c.lineWidth = 3; c.strokeRect(54, 54, W - 108, H - 108);
    for (const p of [[54, 54], [W - 54, 54], [54, H - 54], [W - 54, H - 54]]) { c.save(); c.translate(p[0], p[1]); c.rotate(.785); c.fillStyle = GREEN; c.fillRect(-19, -19, 38, 38); c.fillStyle = '#fff'; c.fillRect(-8, -8, 16, 16); c.restore(); }
    const t = (s, x, y, z, o) => { o = o || {}; c.fillStyle = o.col || '#17211c'; c.textAlign = o.align || 'left'; c.textBaseline = 'alphabetic'; let k = z; do { c.font = (o.bold ? 'bold ' : '') + k + 'px ' + (o.font || SERIF); k -= 2; } while (o.max && c.measureText(s).width > o.max && k > 16); c.fillText(s, x, y); return c.measureText(s).width; };
    const d = r.date, p2 = (v) => String(v).padStart(2, '0'), ymd = d.getFullYear() + '. ' + p2(d.getMonth() + 1) + '. ' + p2(d.getDate()) + '.';
    t('제 ' + d.getFullYear() + '-' + String(r.best).padStart(2, '0') + String(r.perfect % 10000).padStart(4, '0') + ' 호', 96, 118, 28); t('회식 전용', W - 96, 118, 28, { align: 'right', col: RED });
    t('K-회식', W / 2, 196, 54, { align: 'center', col: GREEN, font: A.SIGN }); t('고기굽기 자격증', W / 2, 312, 118, { align: 'center', font: A.SIGN, col: '#17211c' });
    // 증명사진
    const px = 96, py = 374, pw = 300, ph = 384; c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip(); c.fillStyle = r.grade === 'F' ? '#9fb0b8' : '#6fb4e8'; c.fillRect(px, py, pw, ph); c.translate(px + pw / 2 - 26, py + ph + 4); c.scale(1.26, 1.26); A.drawGuest(c, 'me', { mood: r.grade === 'F' ? 'yuck' : r.grade === 'C' ? 'worry' : 'happy', t: 0, brow: 7 }); c.save(); c.translate(94, -18); c.rotate(.06); A.tongs(c, .12); c.restore(); c.restore(); c.strokeStyle = '#17211c'; c.lineWidth = 5; c.strokeRect(px, py, pw, ph);
    const fx = 436, vx = 984; let y = 416; const row = (a, b, o) => { t(a, fx, y, 32, { col: '#3f574a' }); t(b, vx, y, (o && o.z) || 44, Object.assign({ align: 'right', max: 360 }, o)); c.strokeStyle = '#8fb39f'; c.lineWidth = 2; c.beginPath(); c.moveTo(fx, y + 20); c.lineTo(vx, y + 20); c.stroke(); y += 78; };
    row('성명', r.name || '불판 막내', { font: NAME, bold: 1, z: 42 }); row('최고 돌파', r.best ? 'STAGE ' + r.best : '도전 중', { font: A.UI, col: RED, z: 50 }); row('완벽하게 구운 고기', r.perfect.toLocaleString('en-US') + '점', { font: A.UI, z: 50 }); row('태운 고기', r.burnt.toLocaleString('en-US') + '점', { font: A.UI, z: 50 }); row('취득일', ymd, { font: A.UI, z: 42 });
    // 등급
    c.fillStyle = GREEN; c.fillRect(96, 812, W - 192, 150); t('등급', 128, 902, 42, { col: '#bfe6cf' }); const gw = t(g[0], 252, 926, 112, { font: A.SIGN, col: '#ffe14d' }); t(g[1], 252 + gw + 34, 901, 42, { font: A.UI, col: '#fff', max: 984 - 252 - gw - 60 });
    const n = r.best ? '위 사람은 회식이 끝날 때까지 집게를 놓지 않고' : '위 사람은 집게를 들었으나 아직 한 판도 끝내지 못해'; t(n, W / 2, 1036, 38, { align: 'center', max: 880 }); t(r.best ? '동료의 고기를 구워 냈으므로 이 증서를 드립니다.' : '재도전을 권하며 이 증서를 드립니다.', W / 2, 1092, 38, { align: 'center', max: 880 });
    t('전국집게협회장', W / 2 - 40, 1206, 58, { align: 'center' }); c.save(); c.translate(W / 2 + 226, 1184); c.rotate(-.08); c.strokeStyle = RED; c.lineWidth = 8; A.rr(c, -56, -56, 112, 112, 12); c.stroke(); t('집게', 0, -4, 46, { align: 'center', col: RED }); t('대장', 0, 43, 46, { align: 'center', col: RED }); c.restore();
    t('이 자격증은 회식 자리에서만 유효하며, 다음 회식에도 고기를 굽게 됩니다.', W / 2, 1272, 25, { align: 'center', col: '#3f574a', max: 860 });
    // 기름 자국
    for (const q of [[884, 1086, 60], [842, 1140, 20], [168, 1150, 34]]) { A.ell(c, q[0], q[1], q[2], q[2] * .92); c.fillStyle = 'rgba(214,150,40,.13)'; c.fill(); c.strokeStyle = 'rgba(190,120,30,.2)'; c.lineWidth = 3; c.stroke(); }
    return cv;
  }
  window.Cert = { draw, GRADES };
})();
