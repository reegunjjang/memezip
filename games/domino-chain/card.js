/* 도미노 설계사 인증서 (1080×1350) */
(function () {
  'use strict';
  const FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  const RANKS = [
    [14000, '전설의 연쇄 건축가'], [13200, '수석 도미노 설계사'], [12000, '1급 도미노 설계사'],
    [10000, '2급 도미노 설계사'], [4000, '도미노 설계 견습생'], [0, '도미노 새싹']
  ];
  const rankOf = score => RANKS.find(r => score >= r[0])[1];

  function domino(x, cx, cy, ang, lean) {
    x.save(); x.translate(cx, cy); x.rotate(lean);
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(-10, -ang + 8, 34, ang);
    x.fillStyle = '#fffaf0'; x.fillRect(-17, -ang, 34, ang);
    x.strokeStyle = '#152238'; x.lineWidth = 4; x.strokeRect(-17, -ang, 34, ang);
    x.beginPath(); x.moveTo(-17, -ang / 2); x.lineTo(17, -ang / 2); x.stroke();
    x.fillStyle = '#152238';
    [[0, -ang * .75], [-6, -ang * .32], [6, -ang * .18]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 4, 0, 7); x.fill(); });
    x.restore();
  }

  function draw(canvas, d) {
    const x = canvas.getContext('2d');
    x.fillStyle = '#152238'; x.fillRect(0, 0, 1080, 1350);
    x.fillStyle = '#fff3d6'; x.fillRect(50, 50, 980, 1250);
    x.strokeStyle = '#c8952c'; x.lineWidth = 10; x.strokeRect(78, 78, 924, 1194);
    x.lineWidth = 3; x.strokeRect(96, 96, 888, 1158);
    x.textAlign = 'center'; x.fillStyle = '#152238';
    const t = (text, y, size, weight, color) => {
      x.font = `${weight || 700} ${size}px ${FONT}`; x.fillStyle = color || '#152238'; x.fillText(text, 540, y, 840);
    };
    t('밈집 도미노 설계원', 195, 34, 700, '#8a6a22');
    t('도미노 설계사 인증서', 295, 82, 900);
    t('위 설계사는 도미노 연쇄 시험에서 다음 실력을 보였기에 인증함', 360, 29, 500, '#4b5873');
    t(d.rank, 500, 78, 900, '#b8452f');
    for (let i = 0; i < 12; i++) domino(x, 190 + i * 62, 700, 110, i < 5 ? 0 : Math.min(1.15, (i - 4) * .19));
    t('점수', 800, 32, 500, '#4b5873');
    t(d.score.toLocaleString('ko-KR'), 910, 118, 900);
    [['통과 라운드', d.cleared + ' / 10'], ['쓰러뜨린 도미노', d.fallen + '개'], ['첫 시도 성공', d.first + '회']].forEach(([k, v], i) => {
      const cx = 260 + i * 280;
      x.font = `500 28px ${FONT}`; x.fillStyle = '#4b5873'; x.fillText(k, cx, 1010);
      x.font = `900 52px ${FONT}`; x.fillStyle = '#152238'; x.fillText(v, cx, 1075);
    });
    t(d.date, 1170, 30, 500, '#4b5873');
    t('memezip.me · 당신도 100개를 울릴 수 있을까?', 1222, 30, 700, '#8a6a22');
    x.save(); x.translate(860, 480); x.rotate(-.25);
    x.strokeStyle = x.fillStyle = 'rgba(184,69,47,.75)'; x.lineWidth = 7;
    x.beginPath(); x.arc(0, 80, 66, 0, 7); x.stroke();
    x.font = `900 34px ${FONT}`; x.fillText('연쇄', 0, 74); x.fillText('확인', 0, 116);
    x.restore();
  }
  window.Card = { draw, rankOf };
})();
