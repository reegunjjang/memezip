'use strict';
// 1080x1350 '동네 공기왕 상장'
const Cert = (() => {
  const W = 1080, H = 1350;
  const FONT = '"Noto Serif KR","Noto Serif CJK KR","AppleMyungjo",serif';
  function rank(rounds, score) {
    if (rounds >= 5 || score >= 25) return ['전설의 공기왕', '손등에 자석이 달렸다는 소문이 자자하므로'];
    if (rounds >= 3 || score >= 15) return ['동네 공기왕', '놀이터를 평정하는 손놀림을 보였으므로'];
    if (rounds >= 1) return ['골목 공기 고수', '5단 꺾기까지 당당히 완주하였으므로'];
    return ['공기 꿈나무', '돌은 떨어져도 의지는 떨어지지 않았으므로'];
  }
  function stone(g, x, y, r, color) {
    g.save(); g.translate(x, y); g.fillStyle = color; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-r * .2, -r * .35, r * .42, r * .2, -.4, 0, 7); g.fill();
    g.restore();
  }
  function draw(canvas, data) {
    const g = canvas.getContext('2d');
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    g.fillStyle = '#fbf1d6'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#b8862b'; g.lineWidth = 34; g.strokeRect(40, 40, W - 80, H - 80);
    g.lineWidth = 5; g.strokeRect(82, 82, W - 164, H - 164);
    const text = (s, y, size, color, weight) => {
      g.fillStyle = color || '#2b1d14'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${weight || 700} ${size}px ${FONT}`; g.fillText(s, W / 2, y, W - 220);
    };
    const [title, reason] = rank(data.rounds, data.score);
    text('밈집 공기놀이 5단 콤보 챌린지', 165, 36, '#8a6420');
    text('상  장', 290, 140, '#2b1d14', 900);
    text(title, 445, 82, '#c0392b', 900);
    text(data.name, 565, 62);
    g.fillStyle = '#2b1d14'; g.fillRect(300, 610, 480, 4);
    text('위 어린이(였던 사람)는', 690, 40);
    text(reason, 752, 40);
    text('이 상장을 수여합니다.', 814, 40);
    text(`완주 ${data.rounds}라운드  ·  꺾기 ${data.score}년`, 920, 54, '#2f6f4a', 900);
    ['#ff6b4a', '#ffb000', '#3fa66a', '#3b82c4', '#b260c9'].forEach((c, i) => stone(g, 340 + i * 100, 1025, 36, c));
    const d = data.date;
    text(`${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`, 1125, 38);
    text('동네놀이터 공기위원회', 1205, 50, '#2b1d14', 900);
    g.save(); g.translate(870, 1190); g.rotate(-.15); g.strokeStyle = g.fillStyle = 'rgba(200,40,30,.85)';
    g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 62, 0, 7); g.stroke();
    g.font = `900 34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('참잘', 0, -20); g.fillText('했음', 0, 22); g.restore();
  }
  return { W, H, draw, rank, stone };
})();
