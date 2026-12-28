'use strict';
const GRADES = [[27, '시계방 명장'], [20, '태엽 장인'], [10, '동네 수리공'], [0, '견습 수리공']];
const gradeOf = (stars) => GRADES.find(([n]) => stars >= n)[1];
const svgImage = (svg) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });

async function drawCertificate(cv, info) {
  await Promise.all([document.fonts.load(`40px ${SIGN}`, '시계방'), document.fonts.load(`700 40px ${BODY}`, '시계방'), document.fonts.load(`500 40px ${BODY}`, '시계방')]).catch(() => {});
  const portrait = await svgImage(person(MASTER, 'happy'));
  cv.width = 1080; cv.height = 1350;
  const g = cv.getContext('2d'), mid = 540;
  g.fillStyle = C.cobalt; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = C.paper; g.fillRect(30, 30, 1020, 1290);
  // 톱니 무늬 테두리
  g.fillStyle = C.cobalt;
  for (let x = 52; x <= 1028; x += 30.5) { g.fillRect(x - 8, 30, 16, 18); g.fillRect(x - 8, 1302, 16, 18); }
  for (let y = 60; y <= 1290; y += 30.75) { g.fillRect(30, y - 8, 18, 16); g.fillRect(1032, y - 8, 18, 16); }
  g.strokeStyle = C.red; g.lineWidth = 4; g.strokeRect(74, 74, 932, 1202);
  const text = (s, y, font, col = C.ink, x = mid, align = 'center') => { g.font = font; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); };
  text('시계 수리 인증서', 194, `94px ${SIGN}`, C.cobalt);
  // 가운데 시계: 톱니 테를 두른 초상
  const cy = 448;
  for (const [x, y, t, k, a] of [[mid - 258, cy + 74, 24, 'brass', 0.1], [mid + 262, cy + 60, 22, 'out', 0.05], [mid + 236, cy - 118, 14, 'brass', 0.2], [mid - 236, cy - 110, 16, 'drive', 0]]) {
    const s = gearSprite(t, k, false); g.save(); g.translate(x, y); g.rotate(a); g.drawImage(s.cv, -s.half * 1.15, -s.half * 1.15, s.half * 2.3, s.half * 2.3); g.restore();
    circle(g, x, y, 15); g.fillStyle = '#d9264a'; g.fill(); circle(g, x, y, 6); g.fillStyle = '#4d0716'; g.fill();
  }
  circle(g, mid, cy, 192); g.fillStyle = C.brass; g.fill(); circle(g, mid, cy, 178); g.fillStyle = C.jade; g.fill();
  for (let i = 0; i < 12; i++) { const a = i * 30 * RAD; g.beginPath(); g.moveTo(mid + Math.sin(a) * 168, cy - Math.cos(a) * 168); g.lineTo(mid + Math.sin(a) * (i % 3 ? 154 : 146), cy - Math.cos(a) * (i % 3 ? 154 : 146)); g.strokeStyle = '#fff'; g.lineWidth = i % 3 ? 5 : 9; g.stroke(); }
  if (portrait) { g.save(); circle(g, mid, cy, 178); g.clip(); g.drawImage(portrait, mid - 146, cy - 116, 292, 292); g.restore(); }
  // 이름은 칸에 맞게 줄인다
  const name = info.name || '이름 없는 수리공';
  let size = 68; do { g.font = `${size}px ${SIGN}`; size -= 2; } while (g.measureText(name).width > 760 && size > 28);
  text(name, 740, `${size + 2}px ${SIGN}`);
  text(gradeOf(info.stars), 852, `96px ${SIGN}`, C.red);
  const line = info.fixed ? `위 사람은 멈춘 시계 ${info.fixed}개를 다시 째깍거리게 하여` : '위 사람은 확대경을 막 받아 든 새내기로서';
  text(line, 920, `500 31px ${BODY}`); text(info.fixed ? '동네의 시각을 바로잡았기에 이 증서를 드립니다.' : '첫 시계를 기다리고 있기에 이 증서를 드립니다.', 964, `500 31px ${BODY}`);
  // 기록 세 칸
  const cells = [['모은 별', `${info.stars} / 30`], ['하루 오차', info.fixed ? `±${info.error}초` : '측정 전'], ['무한 수리', `${info.endless}개`]];
  g.fillStyle = '#e1eeea'; g.fillRect(118, 1006, 844, 128);
  cells.forEach(([k, v], i) => { const x = 118 + 844 * (i + 0.5) / 3; text(k, 1048, `500 26px ${BODY}`, '#36504b', x); text(v, 1108, `54px ${SIGN}`, C.ink, x); });
  text(info.date, 1200, `500 30px ${BODY}`, C.ink, 118, 'left'); text('동네 시계방 수리공', 1240, `36px ${SIGN}`, C.cobalt, 118, 'left');
  g.save(); g.translate(888, 1204); g.rotate(-0.1); g.strokeStyle = C.red; g.lineWidth = 6; g.strokeRect(-54, -54, 108, 108); text('시계', -4, `47px ${SIGN}`, C.red, 0); text('방인', 42, `47px ${SIGN}`, C.red, 0); g.restore();
  text('게임 기록으로 만든 재미용 증서입니다', 1262, `500 20px ${BODY}`, '#5c716c', 610, 'center');
}
