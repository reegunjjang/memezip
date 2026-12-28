'use strict';
/* 1080×1350 상장. 위쪽 작품은 실제로 만든 그대로 그린다 */
const Cert = (() => {
  const SIGN = '"Atelier Sign"', TEXT = '"Atelier Text"', FALL = ',"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
  function draw(cv, d) {
    cv.width = 1080; cv.height = 1350; const g = cv.getContext('2d');
    const t = (s, x, y, px, o = {}) => { const { c = Art.INK, al = 'center', f = TEXT, w = 700, max } = o; const set = p => g.font = `${f === SIGN ? 400 : w} ${p}px ${f}${FALL}`; set(px); while (max && g.measureText(s).width > max && px > 24) set(--px); g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = c; g.fillText(s, x, y); };
    Art.mat(g, 0, 0, 1080, 1350);
    g.save(); if (d.job.hw === 'buckle') { g.translate(560, 292); g.rotate(-0.46); g.scale(1.3, 1.3); } else Art.fitTo(g, d.job, 130, 60, 820, 480, 1.9); Art.piece(g, d.job, d.work, { hw: 1 }); g.restore();
    g.fillStyle = 'rgba(4,16,13,.22)'; g.beginPath(); g.roundRect(54, 592, 980, 712, 22); g.fill(); g.fillStyle = Art.PAPER; g.beginPath(); g.roundRect(48, 580, 984, 712, 22); g.fill();
    Art.seamRect(g, 72, 604, 936, 664, 14, Art.THREAD, 27, 6);
    t('상  장', 540, 714, 84, { f: SIGN }); t(d.rank, 540, 768, 34, { c: '#b84a17' }); t((d.name || '').trim() || '이름 없는 장인', 540, 844, 58, { max: 760 });
    ['위 사람은 동네 가죽 공방에서 칼과 치즐과 두 바늘로', `「${d.job.title}」 등 ${d.done}가지 작품을 끝까지 손으로 지어`, '이웃의 주머니와 허리를 든든하게 하였기에 이 상을 드립니다.'].forEach((s, i) => t(s, 540, 912 + i * 44, 29, { w: 500, max: 860 }));
    [['완성한 주문', d.done + '/10'], ['받은 별', d.stars + '/30'], ['무한 주문 최고', d.best.toLocaleString('ko-KR') + '원']].forEach(([a, b], i) => { const x = 230 + i * 310; t(a, x, 1066, 25, { c: '#4b5c55', w: 500 }); t(b, x, 1112, 42, { f: SIGN, max: 270 }); });
    const D = new Date(); t(`${D.getFullYear()}년 ${D.getMonth() + 1}월 ${D.getDate()}일`, 122, 1216, 28, { al: 'left', w: 500 }); t('동네 가죽 공방', 826, 1216, 36, { al: 'right', f: SIGN });
    g.save(); g.translate(898, 1204); g.rotate(-0.12); g.strokeStyle = '#c8401a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 50, 0, Math.PI * 2); g.stroke(); t('손으로', 0, -3, 29, { c: '#c8401a', f: SIGN }); t('지음', 0, 29, 29, { c: '#c8401a', f: SIGN }); g.restore();
    return cv;
  }
  const blob = cv => new Promise(r => cv.toBlob(r, 'image/png'));
  async function save(cv) { const b = await blob(cv), a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = '가죽공방-상장.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return b; }
  return { draw, save };
})();
