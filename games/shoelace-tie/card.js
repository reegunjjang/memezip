'use strict';
function drawCertificate(run) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  const F = (w, s) => `${w} ${s}px Pretendard,"Noto Sans KR","Noto Sans CJK KR",sans-serif`;
  const text = (t, px, py, w, s, col = '#2b2420') => { x.font = F(w, s); x.fillStyle = col; x.textAlign = 'center'; x.fillText(t, px, py, 940); };
  x.fillStyle = '#fbf4e4'; x.fillRect(0, 0, 1080, 1350);
  x.strokeStyle = '#b8892f'; x.lineWidth = 16; x.strokeRect(30, 30, 1020, 1290);
  x.lineWidth = 3; x.strokeRect(56, 56, 968, 1238);
  text('현관 매듭 협회 (가상)', 540, 130, 600, 32, '#8a6a2a');
  text('신발끈 대칭 인증서', 540, 225, 900, 74);
  // ribbon
  x.strokeStyle = '#e2553f'; x.lineWidth = 22; x.lineCap = 'round';
  for (const s of [-1, 1]) {
    x.beginPath(); x.moveTo(540, 350); x.bezierCurveTo(540 + s * 190, 240, 540 + s * 210, 440, 540, 350); x.stroke();
    x.beginPath(); x.moveTo(540, 350); x.quadraticCurveTo(540 + s * 40, 410, 540 + s * 100, 460); x.stroke();
  }
  text(run.title, 540, 560, 900, 62, '#c4451f');
  text(`${run.score} / 700점`, 540, 680, 900, 104);
  text(`누적 좌우 오차 ${run.err}mm · 칼각 ${run.perfect}켤레`, 540, 748, 600, 36, '#5c5044');
  run.rounds.forEach((r, i) => {
    const y = 840 + i * 52;
    x.font = F(600, 32); x.fillStyle = '#2b2420';
    x.textAlign = 'left'; x.fillText(`${i + 1}. ${r.name}`, 170, y);
    x.textAlign = 'right'; x.fillText(r.diff === 0 ? '0mm 칼각' : `${r.diff}mm 차이`, 910, y);
  });
  text('나보다 대칭 잘 맞출 수 있어?', 540, 1230, 800, 36);
  text(new Date().toLocaleDateString('ko-KR') + ' · 신발끈 양쪽 똑같은 길이로 묶기', 540, 1275, 500, 26, '#746657');
  return c;
}
