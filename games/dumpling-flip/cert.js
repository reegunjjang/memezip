'use strict';
/* 1080x1350 인증서 */
const Cert = (() => {
  const ranks = [
    [0, '설익음 견습생', '만두도 당신도 아직 말랑합니다.'],
    [1500, '불판 새내기', '뒤집개를 쥐는 손이 그럴듯합니다.'],
    [4000, '노릇노릇 수련생', '냄새를 맡고 옆집이 기웃거립니다.'],
    [8000, '바삭 기능사', '한입 베면 소리가 먼저 납니다.'],
    [14000, '황금빛 장인', '만두가 스스로 배를 내밉니다.'],
    [22000, '전설의 뒤집개', '팬이 당신에게 존댓말을 씁니다.']
  ];
  const rank = score => ranks.filter(r => score >= r[0]).pop();
  const font = (size, weight = 800) => `${weight} ${size}px system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif`;
  function draw(r) {
    const cv = document.createElement('canvas');
    cv.width = 1080; cv.height = 1350;
    const c = cv.getContext('2d');
    const text = (s, x, y, size, color = '#3a1d0f', weight) => { c.font = font(size, weight); c.fillStyle = color; c.fillText(s, x, y, 900); };
    c.textAlign = 'center';
    c.fillStyle = '#fff6df'; c.fillRect(0, 0, 1080, 1350);
    c.strokeStyle = '#b4661c'; c.lineWidth = 22; c.strokeRect(35, 35, 1010, 1280);
    c.lineWidth = 4; c.strokeRect(68, 68, 944, 1214);
    text('제 ' + String(r.score % 100000).padStart(5, '0') + ' 호', 540, 135, 28, '#9a6a45', 600);
    text('만두 굽기 장인 인증서', 540, 230, 74);
    c.save(); c.translate(540, 440);
    Art.dumpling(c, 210, Art.crust(.6), Art.crust(r.score >= 1500 ? 1 : .5), 'happy');
    c.restore();
    const [, name, line] = rank(r.score);
    text('귀하의 등급', 540, 650, 32, '#9a6a45', 600);
    text(name, 540, 740, 82, '#c4560a', 900);
    text(line, 540, 802, 34, '#6b3b1d', 500);
    text(r.score.toLocaleString('ko-KR') + '점', 540, 930, 108, '#3a1d0f', 900);
    const cells = [['바삭 판정', r.perfect + '회'], ['최대 콤보', r.maxCombo], ['완성 만두', r.served + '개'], ['태운 면', r.burnt + '번']];
    cells.forEach(([k, v], i) => {
      const x = 207 + i * 222;
      c.fillStyle = '#f6e3b4'; c.fillRect(x - 100, 975, 200, 125);
      text(k, x, 1017, 26, '#8a5a35', 600); text(String(v), x, 1076, 46);
    });
    text('위 사람은 타기 직전의 황금빛을 향한', 450, 1165, 31, '#3a1d0f', 500);
    text('집념을 보였기에 이 증서를 드립니다.', 450, 1210, 31, '#3a1d0f', 500);
    text(r.date + ' · 밈집 가상 만두 연구회', 450, 1258, 26, '#9a6a45', 600);
    c.save(); c.translate(900, 1190); c.rotate(-.18);
    c.strokeStyle = '#c4321c'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 70, 0, 7); c.stroke();
    text('바삭', 0, -6, 39, '#c4321c', 900); text('인정', 0, 38, 39, '#c4321c', 900);
    c.restore();
    return cv;
  }
  return { rank, draw };
})();
