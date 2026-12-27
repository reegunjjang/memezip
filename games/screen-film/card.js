// 1080x1350 필름 장인 인증서
(function () {
  'use strict';
  const FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';

  window.drawCertificate = function (r) {
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1350;
    const g = c.getContext('2d');
    const text = (t, x, y, size, color, weight) => {
      g.font = `${weight || 800} ${size}px ${FONT}`;
      g.fillStyle = color || '#2a2118';
      g.textAlign = 'center';
      g.fillText(t, x, y);
    };
    g.fillStyle = '#fbf4df'; g.fillRect(0, 0, 1080, 1350);
    g.strokeStyle = '#b48a2c'; g.lineWidth = 16; g.strokeRect(34, 34, 1012, 1282);
    g.lineWidth = 3; g.strokeRect(62, 62, 956, 1226);
    text('대한기포박멸협회 (가상)', 540, 140, 34, '#8a6a1f', 700);
    text('필름 장인 인증서', 540, 240, 86);
    text(r.title, 540, 350, 58, '#c2410c', 900);
    text('남은 기포', 540, 440, 34, '#6b5d4a', 700);
    text(r.bubble.toFixed(1) + '%', 540, 620, 190, r.bubble === 0 ? '#0f766e' : '#2a2118', 900);

    // 내가 붙인 폰 모습
    const px = 160, py = 690, pw = 250, ph = 470;
    r.drawPhone(g, px, py, pw, ph);

    const rows = [
      ['위치 오차', r.off.toFixed(1) + ' mm'],
      ['각도 오차', r.angle.toFixed(1) + '°'],
      ['문지른 시간', r.time.toFixed(1) + '초'],
      ['장인 점수', r.score + '점']
    ];
    rows.forEach((row, i) => {
      const y = 750 + i * 115;
      g.textAlign = 'left'; g.font = `700 34px ${FONT}`; g.fillStyle = '#6b5d4a'; g.fillText(row[0], 500, y);
      g.textAlign = 'right'; g.font = `900 46px ${FONT}`; g.fillStyle = '#2a2118'; g.fillText(row[1], 930, y);
      g.fillStyle = '#dccfa8'; g.fillRect(500, y + 28, 430, 3);
    });

    g.save(); g.translate(880, 1195); g.rotate(-0.22);
    g.strokeStyle = '#c0362c'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 68, 0, 7); g.stroke();
    text(r.bubble === 0 ? '무결점' : '재도전', 0, 13, 36, '#c0362c', 900);
    g.restore();
    text('"너는 몇 %야?"', 450, 1215, 44, '#2a2118', 900);
    text('memezip.me · 보호필름 기포 없이 붙이기', 540, 1268, 28, '#8a6a1f', 700);
    return c;
  };
})();
