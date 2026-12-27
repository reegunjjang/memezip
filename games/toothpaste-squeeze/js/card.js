'use strict';
const Card = (() => {
  function draw(cv, r) {
    const c = cv.getContext('2d'), F = Art.FONT;
    c.fillStyle = '#fbf3dc'; c.fillRect(0, 0, 1080, 1350);
    c.strokeStyle = '#0e7c86'; c.lineWidth = 22; c.strokeRect(36, 36, 1008, 1278);
    c.strokeStyle = '#c9a23b'; c.lineWidth = 6; c.strokeRect(68, 68, 944, 1214);
    c.textAlign = 'center';
    const text = (s, y, size, color, weight = 900) => { c.fillStyle = color; c.font = `${weight} ${size}px ${F}`; c.fillText(s, 540, y, 880); };
    text('제 ' + r.no + ' 호', 140, 30, '#7b6a3a', 700);
    text('대한민국 절약왕 인증서', 245, 74, '#10333a');
    text('치약 마지막 한 방울 끝까지 짜기', 305, 34, '#0e7c86', 700);
    text('칭호', 390, 30, '#7b6a3a', 700);
    text(r.rank, 470, 68, '#c4242a');
    text('절약률', 560, 36, '#10333a', 700);
    text(r.rate + '%', 735, 190, '#0e7c86');
    text('이 튜브로 버틸 수 있는 날  ' + r.days + '일', 825, 46, '#10333a');
    r.rounds.forEach((q, i) => {
      const x = 180 + i * 180;
      c.fillStyle = q.score >= 80 ? '#0e7c86' : q.score > 0 ? '#e39a1c' : '#c4242a';
      Art.rr(c, x - 78, 880, 156, 128, 24); c.fill();
      c.fillStyle = '#fff'; c.font = `700 26px ${F}`; c.fillText(i + 1 + '라운드', x, 920);
      c.font = `900 ${q.fail ? 46 : 52}px ${F}`; c.fillText(q.fail || q.score + '점', x, 982);
    });
    text('위 사람은 치약 한 방울도 허투루 넘기지 않고', 1090, 34, '#10333a', 600);
    text(r.rate >= 70 ? '알뜰 정신을 온몸으로 증명하였기에 이를 인증함.' : '앞으로 아껴 쓰겠다고 다짐하였기에 일단 발급함.', 1140, 34, '#10333a', 600);
    c.textAlign = 'left'; c.fillStyle = '#10333a'; c.font = `700 30px ${F}`; c.fillText(r.date, 110, 1232);
    c.textAlign = 'right'; c.fillText('밈집 절약협회 (가상)', 830, 1232);
    c.save(); c.translate(915, 1205); c.rotate(-0.12); c.strokeStyle = c.fillStyle = 'rgba(205,35,40,.88)'; c.lineWidth = 7;
    c.beginPath(); c.arc(0, 0, 62, 0, 7); c.stroke(); c.textAlign = 'center'; c.font = `900 34px ${F}`; c.fillText('절약', 0, -4); c.fillText('인정', 0, 34); c.restore();
    c.textAlign = 'center'; c.fillStyle = '#7b6a3a'; c.font = `600 22px ${F}`; c.fillText('재미로 만든 게임 인증서 · memezip.me', 540, 1272);
  }
  function save(cv) {
    cv.toBlob(b => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = 'toothpaste-saving-king.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  }
  return { draw, save };
})();
