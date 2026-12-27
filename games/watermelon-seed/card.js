/* 1080x1350 '수박씨 사격 기록증' 생성 */
(function (root) {
  'use strict';
  var FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
  var GRADES = [
    [30, '전설의 씨앗포', '동네 평상에 동상이 세워질 실력'],
    [24, '원두막 명사수', '참외밭 너머까지 씨를 배송함'],
    [17, '평상 저격수', '옆자리 가족이 긴장하기 시작함'],
    [9, '마루 사수', '접시는 넘겼다, 이제 마당이다'],
    [0, '턱받이 견습생', '씨앗이 주인 곁을 떠나기 싫어함']
  ];
  function grade(d) { for (var i = 0; i < GRADES.length; i++) if (d >= GRADES[i][0]) return GRADES[i]; }

  function make(data) {
    var cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
    var c = cv.getContext('2d'), g = grade(data.best), i;
    function text(t, x, y, size, color, weight, align) {
      c.font = (weight || 900) + ' ' + size + 'px ' + FONT; c.fillStyle = color; c.textAlign = align || 'center'; c.fillText(t, x, y);
    }
    c.fillStyle = '#1f8a4c'; c.fillRect(0, 0, 1080, 1350);
    c.fillStyle = '#0f5c31'; for (i = 0; i < 1080; i += 90) c.fillRect(i, 0, 34, 1350);
    c.fillStyle = '#fff8e6'; c.fillRect(48, 48, 984, 1254);
    c.strokeStyle = '#ff5a5f'; c.lineWidth = 10; c.strokeRect(72, 72, 936, 1206);
    c.lineWidth = 3; c.strokeRect(88, 88, 904, 1174);
    text('대한 평상 수박씨 뱉기 협회 (가상)', 540, 160, 32, '#1f8a4c', 700);
    text('수박씨 사격 기록증', 540, 260, 84, '#173322');
    text('최장 비거리', 540, 340, 36, '#7b7154', 700);
    text(data.best.toFixed(2) + 'm', 540, 500, 170, '#d9333f');
    text('「 ' + g[1] + ' 」', 540, 600, 62, '#173322');
    text(g[2], 540, 655, 32, '#7b7154', 600);
    data.shots.forEach(function (s, n) {
      var y = 710 + n * 90;
      c.fillStyle = n % 2 ? '#f3ead0' : '#e8f5d9'; c.fillRect(150, y, 780, 76);
      text((n + 1) + '발', 185, y + 50, 34, '#173322', 800, 'left');
      text(s.distance.toFixed(2) + 'm', 320, y + 50, 36, '#173322', 900, 'left');
      text(s.angle + '° · ' + (s.wind >= 0 ? '순풍 ' : '역풍 ') + Math.abs(s.wind).toFixed(1), 530, y + 50, 28, '#7b7154', 600, 'left');
      text(s.score + '점', 895, y + 50, 34, s.bonus ? '#d9333f' : '#173322', 900, 'right');
    });
    text('총점', 150, 1070, 36, '#7b7154', 700, 'left');
    text(data.total + '점', 150, 1145, 76, '#173322', 900, 'left');
    text(data.date, 150, 1215, 30, '#7b7154', 600, 'left');
    root.Render.spitter(c, 585, 1215, 1.6, 30, 0.8, false);
    root.Render.seed(c, 690, 1055, 14, -0.5);
    c.save(); c.translate(840, 1140); c.rotate(-0.2);
    c.strokeStyle = '#d9333f'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 90, 0, Math.PI * 2); c.stroke();
    text('씨앗', 0, -4, 44, '#d9333f'); text('공인', 0, 48, 44, '#d9333f'); c.restore();
    text('memezip.me · 너도 뱉어 봐', 540, 1248, 24, '#1f8a4c', 700);
    return cv;
  }
  root.Card = { make: make, grade: grade };
})(this);
