'use strict';
// 1080×1350 언박싱 장인 인증서
const Card = (() => {
  const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",system-ui,sans-serif';
  const GRADES = [
    [1500, '전설의 0.1mm 칼끝', '테이프조차 잘린 줄 모릅니다'],
    [900, '언박싱 무형문화재', '동네 택배가 전부 당신을 기다립니다'],
    [500, '언박싱 장인', '유리컵이 당신 앞에선 안심합니다'],
    [250, '안전 개봉 견습생', '이제 가위를 찾지 않아도 됩니다'],
    [1, '상자 뜯기 새내기', '뽁뽁이를 두 겹 부탁드립니다'],
    [0, '환불 요청의 달인', '판매자에게 사진을 보내야 합니다']
  ];
  const grade = score => GRADES.find(g => score >= g[0]);
  function draw(r) {
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
    const c = cv.getContext('2d'), g = grade(r.score);
    const text = (t, y, size, color, weight, x, max) => { c.fillStyle = color; c.font = `${weight || 800} ${size}px ${FONT}`; c.textAlign = 'center'; c.fillText(t, x || 540, y, max || 900); };
    c.fillStyle = '#c99a62'; c.fillRect(0, 0, 1080, 1350);
    c.fillStyle = '#fff8e8'; c.fillRect(50, 50, 980, 1250);
    c.strokeStyle = '#8a6030'; c.lineWidth = 6; c.strokeRect(78, 78, 924, 1194);
    c.lineWidth = 2; c.strokeRect(92, 92, 896, 1166);
    text('택배 박스 칼질 안전 개봉기', 170, 36, '#8a6030', 700);
    text('언박싱 장인 인증서', 270, 84, '#2b2118', 900);
    text('위 사람의 칼끝을 다음 등급으로 인증합니다', 340, 32, '#6b5a48', 500);
    text(g[1], 450, 72, '#c23b22', 900);
    text(g[2], 515, 34, '#6b5a48', 600);
    // 마지막 상자 기록
    c.save(); c.translate(360, 560); c.drawImage(r.snapshot, 0, 0, 360, 456); c.restore();
    [['점수', r.score], ['무사 개봉', r.boxes + '박스'], ['평균 정확도', r.boxes ? r.accuracy + '%' : '-']].forEach((s, i) => {
      const x = 240 + i * 300;
      text(s[0], 1080, 30, '#6b5a48', 600, x, 280);
      text(String(s[1]), 1145, 58, '#2b2118', 900, x, 280);
    });
    text(r.date + ' · memezip.me', 1225, 30, '#8a6030', 600);
    // 도장
    c.save(); c.translate(860, 930); c.rotate(-.22); c.strokeStyle = '#c23b22'; c.lineWidth = 9;
    c.beginPath(); c.arc(0, 0, 88, 0, 7); c.stroke();
    text(r.boxes ? '개봉' : '파손', -4, 46, '#c23b22', 900, .1, 150);
    text(r.boxes ? '인정' : '주의', 50, 46, '#c23b22', 900, .1, 150);
    c.restore();
    return cv;
  }
  return { draw, grade };
})();
