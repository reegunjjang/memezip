'use strict';
/* 1080×1350 상장 */
const Cert = (() => {
  const K = '#101a3c', B = '#2b55c4', Y = '#ffd34d', R = '#d43d24';
  function draw(cv, d) {
    cv.width = 1080; cv.height = 1350; const g = cv.getContext('2d'), SG = '"Shop Sign"', TX = '"Shop Text"';
    const t = (s, x, y, px, col = K, al = 'center', fam = TX, w = 700) => { g.font = `${w} ${px}px ${fam},"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif`; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, x, y); return g.measureText(s).width; };
    g.fillStyle = B; g.fillRect(0, 0, 1080, 1350); g.fillStyle = 'rgba(16,26,60,.32)'; for (let y = 24; y < 500; y += 36) for (let x = 18; x < 1080; x += 36) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); }
    /* 고친 악기를 눕혀 건다 */
    const b = INST[d.job.inst].box, s = Math.min(1000 / b[3], 400 / b[2]); g.save(); g.translate(540, 262); g.rotate(-Math.PI / 2 + 0.07); g.scale(s, s); g.translate(0, -b[3] / 2); g.save(); g.translate(-16, 10); g.restore(); Art.whole(g, d.job); g.restore();
    g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(48, 512, 984, 790, 20); g.fill(); g.strokeStyle = K; g.lineWidth = 4; g.beginPath(); g.roundRect(68, 532, 944, 750, 10); g.stroke();
    t('상  장', 540, 640, 88, K, 'center', SG, 400); t(d.rank, 540, 704, 38, R);
    const nm = (d.name || '').trim() || '이름 없는 수리공'; let px = 58; g.font = `700 ${px}px sans-serif`; while (g.measureText(nm).width > 760 && px > 30) g.font = `700 ${--px}px sans-serif`; t(nm, 540, 784, px, K, 'center', '"Apple SD Gothic Neo"'); g.fillStyle = Y; g.fillRect(250, 804, 580, 6);
    ['위 사람은 동네 악기 수리점에서 끊어진 줄을 갈고', '틀어진 음을 바늘 한가운데에 세워', '손님들이 제때 연주하게 하였기에 이 상을 드립니다.'].forEach((q, i) => t(q, 540, 864 + i * 47, 32, '#26304f', 'center', TX, 500));
    [['고친 악기', d.done + '/10'], ['받은 별', d.stars + '/30'], ['무한 수리', d.cash.toLocaleString('ko-KR') + '원']].forEach(([a, c], i) => { const x = 236 + i * 304; t(a, x, 1040, 26, '#4b5675', 'center', TX, 500); t(c, x, 1090, 44, K, 'center', SG, 400); if (i) { g.fillStyle = '#dcd8cc'; g.fillRect(x - 153, 1014, 2, 80); } });
    const D = new Date(); t(`${D.getFullYear()}년 ${D.getMonth() + 1}월 ${D.getDate()}일`, 116, 1216, 29, '#26304f', 'left', TX, 500); t('동네 악기 수리점 주인', 812, 1216, 33, K, 'right');
    g.save(); g.translate(894, 1204); g.rotate(-0.1); g.strokeStyle = R; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.stroke(); t('조율', 0, -4, 36, R, 'center', SG, 400); t('완료', 0, 34, 36, R, 'center', SG, 400); g.restore(); return cv;
  }
  const blob = cv => new Promise(r => cv.toBlob(r, 'image/png'));
  async function save(cv) { const b = await blob(cv), a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = '악기수리점-상장.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return b; }
  return { draw, save };
})();
