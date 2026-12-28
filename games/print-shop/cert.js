'use strict';
const RANK = s => s >= 28 ? '재단의 신' : s >= 20 ? '제본 명장' : s >= 10 ? '숙련 제본사' : '견습 제본사';
function drawCert(cv, save, name) {
  cv.width = 1080; cv.height = 1350; const c = cv.getContext('2d'), { text, box, line } = Art, sum = Object.values(save.stars).reduce((a, b) => a + b, 0), cleared = Object.keys(save.stars).map(Number).sort((a, b) => a - b), e = save.endless;
  c.save(); c.scale(3, 3); Art.mat(c, 0, 0, 360, 450, 20); c.restore();
  c.fillStyle = '#0004'; c.fillRect(104, 78, 916, 1220); for (let i = 3; i > 0; i--) { c.fillStyle = i % 2 ? '#d9dedb' : '#f4f5f2'; c.fillRect(88 + i * 4, 60 + i * 4, 916, 1220); } c.fillStyle = INK.paper; c.fillRect(88, 60, 916, 1220);
  c.strokeStyle = INK.k; c.lineWidth = 3; c.strokeRect(178, 104, 782, 1132); c.lineWidth = 1; c.strokeRect(188, 114, 762, 1112);
  for (let i = 0; i < 30; i++) { const y = 92 + i * 40; Art.dot(c, 126, y, 9, '#0d2b25'); c.beginPath(); c.moveTo(126, y); c.bezierCurveTo(92, y - 28, 42, y - 10, 58, y + 14); c.lineCap = 'round'; c.strokeStyle = '#0005'; c.lineWidth = 15; c.stroke(); c.strokeStyle = INK.m; c.lineWidth = 11; c.stroke(); c.beginPath(); c.moveTo(103, y - 16); c.lineTo(84, y - 18); c.strokeStyle = '#ffffff99'; c.lineWidth = 3.6; c.stroke(); c.lineCap = 'butt'; }
  const X = 569; c.save(); c.globalCompositeOperation = 'multiply'; text(c, '상 장', X - 6, 262, 128, '#5fd0f5', 'center'); text(c, '상 장', X + 6, 268, 128, '#ff8ab9', 'center'); c.restore(); text(c, '상 장', X, 265, 128, INK.k, 'center');
  text(c, RANK(sum), 228, 350, 38, INK.m, 'left'); let nm = (name || '').trim() || '이름 없는 사장님', sz = 60; c.font = '700 60px "Print Text"'; while (sz > 30 && (c.font = `700 ${sz}px "Print Text",sans-serif`, c.measureText(nm).width > 440)) sz -= 2; text(c, nm, 910, 354, sz, INK.k, 'right', 'b'); line(c, [[228, 382], [910, 382]], INK.k, 3);
  ['위 사람은 마감 앞에 선 손님들의 종이를', '모서리 하나 어긋남 없이 가지런히 맞추고,', '재단선을 지켜 반듯하게 자르고,', '스프링을 드르륵 감아 책으로 묶었기에', '이 상장을 드립니다.'].forEach((s, i) => text(c, s, X, 460 + i * 54, 35, INK.k, 'center', 't'));
  const st = [['모은 별', `${sum} / 30`], ['완성한 단계', `${cleared.length} / 10`], ['무한 마감', e.best ? `${e.best}권` : '도전 전']]; st.forEach(([a, b], i) => { const x = 228 + i * 231; box(c, x, 736, 220, 112, 8, i === 0 ? INK.y : '#e6ebe9'); text(c, a, x + 110, 774, 24, INK.k, 'center', 't'); text(c, b, x + 110, 826, 42, INK.k, 'center', 'b'); });
  const ids = cleared.slice(-5).map(i => STAGES[i].jobs[STAGES[i].jobs.length - 1]); const gap = 138; ids.forEach((j, i) => { c.save(); c.translate(X + (i - (ids.length - 1) / 2) * gap, 962); c.rotate((i % 2 ? 1 : -1) * .035); const [w, h] = SIZE[j.size]; Art.book(c, j.cover, Math.min(108 / w, 146 / h), j.coil, { thick: thick(j) }); c.restore(); });
  const d = new Date(); text(c, `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`, 228, 1122, 32, INK.k, 'left', 't'); text(c, '동네 인쇄 제본소', 228, 1180, 48, INK.k);
  c.save(); c.translate(842, 1132); c.rotate(-.09); c.strokeStyle = '#d8232a'; c.lineWidth = 8; c.strokeRect(-62, -62, 124, 124); text(c, '제본', 0, -4, 50, '#d8232a', 'center'); text(c, '완료', 0, 46, 50, '#d8232a', 'center'); c.restore();
}
