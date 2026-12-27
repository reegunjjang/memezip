// 메뉴 아이콘(직접 그린 벡터)과 1080x1350 식권 카드
(function (root) {
  'use strict';
  var FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
  var MENUS = [
    { short: '마라탕', full: '얼얼한 마라탕', tip: '오후 업무는 혀가 돌아온 뒤에', kind: 'bowl', soup: '#d5362b', top: ['#4f8f3a', '#f2e2b0', '#7a3b22'] },
    { short: '돈가스', full: '바삭 왕돈가스', tip: '썰어 두고 먹으면 회의에 늦어요', kind: 'cutlet' },
    { short: '제육', full: '불맛 제육볶음', tip: '쌈 싸는 손은 야근을 모른다', kind: 'plate', soup: '#c8412a', top: ['#8c2a17', '#5da046', '#f1e3c2'] },
    { short: '삼김', full: '편의점 삼각김밥', tip: '통장을 지킨 당신, 승리자', kind: 'onigiri' },
    { short: '국밥', full: '뜨끈한 국밥', tip: '든든함이 곧 오후의 결재력', kind: 'bowl', soup: '#e9d9ae', top: ['#5da046', '#a0644a', '#fff6e0'] },
    { short: '찌개', full: '보글 김치찌개', tip: '밥 한 공기 추가는 기본 인권', kind: 'bowl', soup: '#e0561f', top: ['#fff4df', '#9e2f16', '#5da046'] },
    { short: '구내식당', full: '구내식당 특식', tip: '오늘 식판에 무려 후식이 있다', kind: 'tray' }
  ];

  function ell(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); }
  function rr(c, x, y, w, h, r, fill) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fillStyle = fill; c.fill();
  }

  // (x,y) 중심, 가로 약 s 크기
  function icon(c, m, x, y, s) {
    var i, k = s / 100;
    c.save(); c.translate(x, y); c.scale(k, k);
    if (m.kind === 'bowl') {
      c.beginPath(); c.moveTo(-46, -6); c.quadraticCurveTo(-42, 38, 0, 38); c.quadraticCurveTo(42, 38, 46, -6); c.fillStyle = '#33415c'; c.fill();
      ell(c, 0, -6, 46, 17, '#f4f1ea'); ell(c, 0, -6, 40, 13, m.soup);
      for (i = 0; i < 9; i++) ell(c, Math.cos(i * 2.4) * (10 + i * 3), -6 + Math.sin(i * 2.4) * (3 + i), 6, 3.5, m.top[i % 3]);
      c.strokeStyle = 'rgba(120,110,140,.55)'; c.lineWidth = 3; c.lineCap = 'round';
      for (i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 18, -24); c.bezierCurveTo(i * 18 + 8, -30, i * 18 - 8, -36, i * 18, -44); c.stroke(); }
    } else if (m.kind === 'plate') {
      ell(c, 0, 8, 48, 27, '#dfe3ea'); ell(c, 0, 6, 40, 21, '#fff');
      for (i = 0; i < 16; i++) ell(c, Math.cos(i * 2.4) * (4 + i * 1.7), 3 + Math.sin(i * 2.4) * (2 + i * 0.8), 10, 6, i % 3 ? m.soup : m.top[i % 3 + (i % 2)]);
    } else if (m.kind === 'cutlet') {
      ell(c, 0, 8, 48, 28, '#fff'); 
      for (i = 0; i < 4; i++) { rr(c, -32 + i * 15, -12 + i * 2, 13, 30, 6, '#d68a26'); rr(c, -29 + i * 15, -8 + i * 2, 7, 22, 3, '#f3c56a'); }
      ell(c, 30, -6, 12, 10, '#6fae45'); ell(c, -8, 2, 22, 6, '#5a2c17');
    } else if (m.kind === 'onigiri') {
      c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = c.fillStyle = '#fbf8ef';
      c.beginPath(); c.moveTo(0, -34); c.lineTo(36, 28); c.lineTo(-36, 28); c.closePath(); c.stroke(); c.fill();
      rr(c, -17, 6, 34, 30, 3, '#1f3a2e'); ell(c, -10, -4, 3, 3, '#2b1d4a'); ell(c, 10, -4, 3, 3, '#2b1d4a');
    } else {
      rr(c, -48, -32, 96, 66, 10, '#b9c2cc');
      rr(c, -43, -27, 26, 24, 5, '#d5362b'); rr(c, -13, -27, 26, 24, 5, '#5da046'); rr(c, 17, -27, 26, 24, 5, '#f3b33d');
      rr(c, -43, 2, 41, 27, 7, '#fff'); rr(c, 2, 2, 41, 27, 7, '#c9752e');
    }
    c.restore();
  }

  function grade(total) {
    if (total >= 40000) return '점심시간의 전설';
    if (total >= 25000) return '법카를 쥔 팀장급';
    if (total >= 16000) return '메뉴 결정권자 대리';
    if (total >= 8000) return '눈치 100단 주임';
    return '아무거나요 인턴';
  }

  function fit(c, text, x, y, size, max, weight) {
    do { c.font = (weight || 900) + ' ' + size + 'px ' + FONT; size -= 2; } while (c.measureText(text).width > max && size > 20);
    c.fillText(text, x, y);
  }

  // r: {menu,total,combo,best,isNew,date,serial}
  function card(r) {
    var cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
    var c = cv.getContext('2d'), m = MENUS[r.menu], i;
    c.fillStyle = '#2b1d4a'; c.fillRect(0, 0, 1080, 1350);
    for (i = 0; i < 70; i++) ell(c, (i * 397) % 1080, (i * 571) % 1350, 5 + i % 5, 5 + i % 5, 'rgba(255,207,63,.16)');
    rr(c, 70, 70, 940, 1210, 40, '#fff7e3');
    ell(c, 70, 930, 34, 34, '#2b1d4a'); ell(c, 1010, 930, 34, 34, '#2b1d4a');
    c.setLineDash([18, 16]); c.strokeStyle = '#c9b98f'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(125, 930); c.lineTo(955, 930); c.stroke(); c.setLineDash([]);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = '#d5362b'; fit(c, '오늘의 점심 식권', 540, 190, 84, 860);
    c.fillStyle = '#7b6d9c'; fit(c, r.date + '  ·  No.' + r.serial + '  ·  1인 1매', 540, 250, 32, 860, 600);
    ell(c, 540, 470, 180, 180, '#ffe39a');
    icon(c, m, 540, 480, 300);
    c.fillStyle = '#2b1d4a'; fit(c, m.full, 540, 770, 100, 860);
    c.fillStyle = '#6a5b8c'; fit(c, m.tip, 540, 850, 40, 840, 600);
    var cols = [['점수', r.total.toLocaleString('ko-KR')], ['최대 콤보', r.combo + ''], ['최고 기록', r.best.toLocaleString('ko-KR')]];
    for (i = 0; i < 3; i++) {
      var x = 245 + i * 295;
      c.fillStyle = '#7b6d9c'; fit(c, cols[i][0], x, 1010, 34, 270, 600);
      c.fillStyle = '#2b1d4a'; fit(c, cols[i][1], x, 1085, 66, 270);
    }
    rr(c, 190, 1125, 700, 80, 40, '#2b1d4a');
    c.fillStyle = '#ffcf3f'; fit(c, (r.isNew ? '신기록! ' : '') + grade(r.total), 540, 1180, 42, 660);
    c.fillStyle = '#7b6d9c'; fit(c, 'K-직장인 점심메뉴 핀볼 · memezip.me', 540, 1250, 30, 860, 600);
    return cv;
  }

  root.Card = { MENUS: MENUS, FONT: FONT, icon: icon, card: card, grade: grade, rr: rr, ell: ell };
})(this);
