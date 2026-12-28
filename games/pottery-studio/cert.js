'use strict';
const svgImage = (svg) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="240" height="240" ')); });
/* 1080×1350 인증서. info: name, stars, made, endless, date, pots(점수순), best */
async function drawCertificate(cv, info) {
  await Promise.all([document.fonts.load(`40px ${SIGN}`, '도자기'), document.fonts.load(`500 40px ${BODY}`, '도자기'), document.fonts.load(`700 40px ${BODY}`, '도자기')]).catch(() => {});
  const face = await svgImage(person('potter', 'happy'));
  cv.width = 1080; cv.height = 1350; const g = cv.getContext('2d');
  g.fillStyle = C.wall; g.fillRect(0, 0, 1080, 1350);
  // 위쪽: 공방 벽과 진열대
  g.fillStyle = C.wall2; for (const [dx, dy] of [[0, 0], [188, 0], [0, 208], [188, 208]]) { const x = 330 + dx + dy * 0.25, y = 196 + dy; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 172, y); g.lineTo(x + 220, y + 192); g.lineTo(x + 48, y + 192); g.fill(); }
  label(g, '도자기 공방 인증서', 540, 118, 104, C.paper, SIGN);
  const by = 628; g.fillStyle = C.wood3; g.fillRect(0, by + 26, 1080, 26); g.fillStyle = C.wood; g.fillRect(0, by - 14, 1080, 42); g.fillStyle = '#dba662'; g.fillRect(0, by - 14, 1080, 6);
  const list = info.pots.length ? info.pots.slice(0, 3) : [{ r: curve([[0, 60], [0.4, 66], [0.85, 58], [1, 40]]), H: 78, clay: CLAY.wet, wet: 1 }], P = new PotPainter();
  const spots = [[540, 400, 370], [214, 262, 270], [866, 262, 270]];
  list.map((p, i) => [p, spots[i]]).reverse().forEach(([p, [x, mh, mw]]) => {
    const S = Math.min(mw / (2 * maxOf(p.r)), mh / (p.H * UP + 2 * TILT * p.r[ROWS - 1])), y = by + (x === 540 ? 8 : 0);
    oval(g, x + 10, y + 6, p.r[0] * S * 1.2, p.r[0] * TILT * S * 1.3 + 3, 'rgba(70,40,15,.45)'); P.paint({ ...p, s: S, fired: p.rgb ? 1 : 0 }).put(g, x, y, S);
  });
  // 아래쪽: 흰 도판
  g.fillStyle = C.paper; g.fillRect(0, 680, 1080, 670); g.fillStyle = '#d5ded8'; g.fillRect(0, 680, 1080, 8);
  const name = info.name || '이름 없는 도예가'; let size = 74; do { size -= 2; g.font = `${size}px ${SIGN}`; } while (g.measureText(name).width > 640 && size > 28);
  if (face) { g.save(); g.beginPath(); g.arc(178, 836, 98, 0, TAU); g.fillStyle = C.mint; g.fill(); g.clip(); g.drawImage(face, 78, 742, 200, 200); g.restore(); }
  label(g, name, 316, 790, size, C.ink, SIGN, 'left'); label(g, rankOf(info.stars), 316, 886, 98, '#b8391a', SIGN, 'left');
  const line = info.made ? [`위 사람은 흙덩이 ${info.made}개를 달래고 불을 견디어`, '금 가지 않은 그릇으로 빚어냈기에 이 증서를 드립니다.'] : ['위 사람은 앞치마를 막 두른 새내기로서', '첫 그릇을 기다리고 있기에 이 증서를 드립니다.'];
  line.forEach((s, i) => label(g, s, 80, 994 + i * 48, 34, C.ink, BODY, 'left', 500));
  [['모은 별', `${info.stars} / 30`], ['최고 점수', info.best ? `${info.best}점` : '아직'], ['무한 주문', `${info.endless}그릇`]].forEach(([k, v], i) => {
    const x = 80 + i * 312; g.fillStyle = '#dfe9e3'; g.fillRect(x, 1092, 296, 124); label(g, k, x + 24, 1126, 27, '#45605a', BODY, 'left', 500); label(g, v, x + 24, 1178, 56, C.ink, SIGN, 'left');
  });
  label(g, info.date, 80, 1268, 29, C.ink, BODY, 'left', 700); label(g, '동네 도자기 공방 · 게임 기록으로 만든 재미용 증서', 80, 1308, 23, '#5a716b', BODY, 'left', 500);
  g.save(); g.translate(942, 822); g.rotate(-0.09); g.strokeStyle = '#c8321c'; g.lineWidth = 7; g.strokeRect(-66, -66, 132, 132); label(g, '가마', 0, -28, 60, '#c8321c', SIGN); label(g, '통과', 0, 32, 60, '#c8321c', SIGN); g.restore();
}
