// 1080x1350 치킨 명장 인증서
const Cert = (() => {
  const { INK, PAPER, RED, GOLD, F, B, box, text, fit, star, circ } = Art;
  function wrap(c, s, max, font) { c.font = font; const out = []; let line = ''; s.split(' ').forEach((w) => { const n = line ? line + ' ' + w : w; if (c.measureText(n).width > max && line) { out.push(line); line = w; } else line = n; }); out.push(line); return out; }
  // d: { name, stars[10], total, rank, delivered, perfect, many, endless }
  function render(d) {
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const c = cv.getContext('2d');
    c.fillStyle = '#1d5b55'; c.fillRect(0, 0, 1080, 1350); c.strokeStyle = '#184d48'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 1350; i += 72) { c.moveTo(0, i); c.lineTo(1080, i); c.moveTo(i + 36, 0); c.lineTo(i + 36, 1350); } c.stroke();
    box(c, 58, 64, 980, 1246, 18, INK, null); box(c, 48, 52, 984, 1246, 18, PAPER, INK, 6); box(c, 74, 78, 932, 1194, 10, null, RED, 6); box(c, 86, 90, 908, 1170, 6, null, RED, 2);
    Art.awning(c, 48, 52, 984, 92, 13);
    text(c, '치킨 명장 인증서', 540, 224, F(98), RED);
    text(c, '전설의 동네 치킨집 반반무많이 튀김 과정', 540, 304, B(28, 700), '#7a4a34');
    // 왼쪽 닭, 오른쪽 이름
    Art.rooster(c, 222, 530, 116, 1, false);
    const name = (d.name || '이름 없는 튀김꾼').slice(0, 10); text(c, d.rank, 676, 392, F(fit(c, d.rank, 480, 50)), INK);
    text(c, name, 676, 484, F(fit(c, name, 540, 104)), INK); c.fillStyle = RED; c.fillRect(400, 550, 552, 6);
    const body = '위 사람은 반죽과 초벌과 재벌의 이치를 깨치고 양념과 간장 사이에서 중립을 지켰으며 치킨무를 아끼지 않았기에 이 증서를 드립니다.';
    wrap(c, body, 556, B(30, 600)).forEach((l, i) => text(c, l, 400, 596 + i * 43, B(30, 600), '#4a2c1f', 'left'));
    // 기록 네 칸
    const cells = [['내보낸 치킨', `${won(d.delivered)}마리`], ['바삭 완벽', `${won(d.perfect)}마리`], ['반반무많이', `${won(d.many)}번`], ['무한 영업 최고', `${won(d.endless)}원`]];
    cells.forEach(([k, v], i) => { const x = 116 + i * 215; box(c, x, 766, 203, 118, 10, i % 2 ? '#ffe3b0' : '#ffd9c6', INK, 3); text(c, k, x + 101, 798, B(23, 700), '#6b3d29'); text(c, v, x + 101, 844, F(fit(c, v, 180, 42)), INK); });
    // 도장 열 칸
    text(c, '영업 도장', 116, 924, F(32), INK, 'left'); text(c, `별 ${d.total} / 30`, 964, 924, F(32), RED, 'right');
    d.stars.forEach((n, i) => {
      const x = 116 + (i % 5) * 172, y = 948 + Math.floor(i / 5) * 122; box(c, x, y, 160, 110, 8, n ? '#ffeec7' : '#efe2c8', INK, 3);
      if (n) { circ(c, x + 80, y + 45, 33, RED, null); text(c, '닭', x + 80, y + 47, F(40), PAPER); } else text(c, String(i + 1), x + 80, y + 47, F(40), '#c5ad8b');
      for (let k = 0; k < 3; k++) star(c, x + 52 + k * 28, y + 92, 11, k < n ? GOLD : '#dcc9a5', INK, 2);
    });
    const t = new Date(); text(c, `${t.getFullYear()}년 ${t.getMonth() + 1}월 ${t.getDate()}일`, 116, 1222, B(28, 700), '#4a2c1f', 'left'); text(c, '전설의 동네 치킨집', 560, 1222, F(34), INK);
    c.save(); c.translate(772, 1220); c.rotate(-0.1); box(c, -45, -33, 90, 66, 7, null, RED, 5); text(c, '반반', 0, -13, F(28), RED); text(c, '무많이', 0, 16, F(25), RED); c.restore();
    return cv;
  }
  function save(d) {
    return new Promise((res) => render(d).toBlob((b) => {
      const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = '치킨명장인증서.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); res(b);
    }, 'image/png'));
  }
  return { render, save };
})();
