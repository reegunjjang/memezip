'use strict';
/* 1080×1350 상장 */
const Cert = (() => {
  const Y = '#f2c414', K = '#15181f', R = '#c4202b';
  function draw(cv, d) {
    cv.width = 1080; cv.height = 1350; const g = cv.getContext('2d');
    const t = (s, x, y, px, col = K, al = 'center', fam = '"Booth Text"', w = 700) => { g.font = `${w} ${px}px ${fam},"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif`; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, x, y); return g.measureText(s).width; };
    const sign = '"Booth Sign"';
    g.fillStyle = Y; g.fillRect(0, 0, 1080, 1350); g.fillStyle = K; g.fillRect(0, 0, 1080, 148); g.fillStyle = R; g.fillRect(0, 148, 1080, 12);
    t('동네 구두 수선방', 540, 102, 74, Y, 'center', sign, 400);
    g.fillStyle = '#fcfcf9'; g.beginPath(); g.roundRect(56, 212, 968, 1082, 18); g.fill();
    /* 광낸 구두가 비치는 진열대 */
    g.save(); g.beginPath(); g.roundRect(56, 212, 968, 430, [18, 18, 0, 0]); g.clip();
    const b = g.createLinearGradient(0, 212, 0, 642); b.addColorStop(0, '#93abb5'); b.addColorStop(0.72, '#7c96a2'); b.addColorStop(0.721, '#4d6672'); b.addColorStop(1, '#2f424d'); g.fillStyle = b; g.fillRect(56, 212, 968, 430);
    const j = d.job, s = Art.S[j.shoe], k = Math.min(1, 300 / (457 - s.top + 24)), px = 540 - 395 * k, py = 556 - 457 * k;
    g.save(); g.globalAlpha = 0.22; g.translate(px, 556 + 457 * k); g.scale(k, -k); Art.shoe(g, j.shoe, j.color, { state: 'shine', shadow: false }); g.restore();
    g.save(); g.translate(px, py); g.scale(k, k); Art.shoe(g, j.shoe, j.color, { state: 'shine', shadow: false, sewn: j.steps.includes('stitch') }); g.restore();
    Art.sparkle(g, px + (s.toe[0] + 44) * k, py + (s.toe[1] - 44) * k, 44); Art.sparkle(g, px + 100 * k, py + (s.top + 6) * k, 26); g.restore();
    /* 글 */
    t('상  장', 540, 752, 84, K, 'center', sign, 400);
    const nm = (d.name || '').trim(); const line = nm ? nm : '이름 없는 수선공';
    t(d.rank, 540, 818, 38, R);
    let px2 = 58; g.font = `700 ${px2}px sans-serif`; while (g.measureText(line).width > 780 && px2 > 30) g.font = `700 ${--px2}px sans-serif`; t(line, 540, 896, px2, K, 'center', '"Apple SD Gothic Neo"');
    g.fillStyle = '#d8dcdc'; g.fillRect(250, 918, 580, 3);
    ['위 사람은 역 앞 수선방에서 닳은 굽을 바로 세우고', '터진 곳을 꿰매고 얼굴이 비치도록 광을 내어', '손님들이 제 열차를 타게 하였기에 이 상을 드립니다.'].forEach((s, i) => t(s, 540, 974 + i * 46, 31, '#2d343c', 'center', '"Booth Text"', 500));
    /* 기록 */
    [['고친 구두', d.done + '/10'], ['받은 별', d.stars + '/30'], ['단골 매출', d.cash.toLocaleString('ko-KR') + '원']].forEach(([a, b], i) => { const x = 236 + i * 304; t(a, x, 1122, 26, '#56626a', 'center', '"Booth Text"', 500); t(b, x, 1168, 44, K, 'center', sign, 400); if (i) { g.fillStyle = '#d8dcdc'; g.fillRect(x - 154, 1098, 2, 74); } });
    const D = new Date(); t(`${D.getFullYear()}년 ${D.getMonth() + 1}월 ${D.getDate()}일`, 110, 1256, 29, '#2d343c', 'left', '"Booth Text"', 500); t('구두 수선방 주인', 836, 1256, 33, K, 'right');
    g.save(); g.translate(906, 1244); g.rotate(-0.1); g.strokeStyle = R; g.lineWidth = 6; g.beginPath(); g.roundRect(-44, -44, 88, 88, 10); g.stroke(); t('수선', 0, -4, 34, R, 'center', sign, 400); t('완료', 0, 32, 34, R, 'center', sign, 400); g.restore();
    return cv;
  }
  const blob = cv => new Promise(r => cv.toBlob(r, 'image/png'));
  async function save(cv) { const b = await blob(cv), a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = '구두수선방-상장.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return b; }
  return { draw, save };
})();
