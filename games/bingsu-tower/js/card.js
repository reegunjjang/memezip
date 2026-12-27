'use strict';
/* 1080x1350 공유용 인증서 */
const Card = {
  make(o) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), F = (s, f) => { g.font = f ? `${f} ${s}px Plex, sans-serif` : `${s}px Gasoek, sans-serif`; }, T = (s, x, y, col, al) => { g.fillStyle = col; g.textAlign = al || 'center'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); }, fit = (s, z, w, f) => { do { F(z, f); z -= 2; } while (g.measureText(s).width > w && z > 20); };
    /* 타일 벽과 차양 */
    g.fillStyle = C.mint; g.fillRect(0, 0, 1080, 1350); const r = seeded(8); for (let y = 0; y < 1350; y += 54) for (let x = 0; x < 1080; x += 54) { const v = r(); g.fillStyle = v < 0.12 ? '#93cdba' : v < 0.24 ? '#bbe6d8' : '#a9dccb'; rr(g, x + 2, y + 2, 50, 50, 5); g.fill(); }
    g.fillStyle = 'rgba(34,102,93,.3)'; rr(g, 62, 82, 972, 1226, 20); g.fill(); rr(g, 52, 66, 976, 1226, 20); fs(g, '#fffaf0', C.ink, 6); rr(g, 76, 150, 928, 1118, 8); fs(g, 0, C.red, 3); rr(g, 84, 158, 912, 1102, 5); fs(g, 0, C.red, 1.5);
    for (let i = 0; i < 12; i++) { const x = 18 + i * 87; g.beginPath(); g.moveTo(x, 28); g.lineTo(x + 87, 28); g.lineTo(x + 87, 104); g.quadraticCurveTo(x + 43.5, 146, x, 104); g.closePath(); fs(g, i % 2 ? '#fffaf0' : C.red, C.ink, 5); }
    F(92); T('빙수 명인 인증서', 540, 262, C.patD); 
    /* 탑 */
    const n = clamp(o.tall, 1, 9), all = ['pat', 'inj', 'mango', 'wafer', 'berry', 'tteok'], lay = n === 1 ? ['pat'] : [...['pat', 'inj', 'milk', 'mango', 'wafer', 'berry', 'wafer', 'inj'].slice(0, n - 1), 'cream'], b = sample({ ice: 'milk', big: true, layers: lay });
    g.save(); rr(g, 118, 300, 844, 452, 14); g.clip(); const q = g.createLinearGradient(0, 300, 0, 752); q.addColorStop(0, '#8ed6ef'); q.addColorStop(1, '#eef9ef'); g.fillStyle = q; g.fillRect(118, 300, 844, 452); g.save(); g.translate(790, 400); g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.moveTo(Math.cos(a) * 58, Math.sin(a) * 58); g.lineTo(Math.cos(a) * 74, Math.sin(a) * 74); } fs(g, 0, '#fff0b5', 8); oval(g, 0, 0, 46, 46); fs(g, '#ffdf6e'); g.restore();
    soft(g, [[60, 760], [160, 610], [330, 570], [470, 640], [660, 580], [840, 610], [1020, 760]]); fs(g, '#7fbf9b'); g.fillStyle = '#e4ebea'; g.fillRect(118, 716, 844, 40); g.beginPath(); g.moveTo(118, 716); g.lineTo(962, 716); fs(g, 0, C.ink, 4);
    for (const [k, x] of [['granny', 226], ['cat', 846]]) { g.save(); g.translate(x, 716); g.scale(1.5, 1.5); PEOPLE[k](g, 'happy', 1); g.restore(); }
    const h = RIM + b.places(0).topY + 16, s = Math.min(1.42, 392 / h); g.save(); g.translate(540, 736); g.scale(s, s); drawBingsu(g, b, { lv: o.bowl }); g.restore(); g.restore(); rr(g, 118, 300, 844, 452, 14); fs(g, 0, C.ink, 5);
    /* 이름과 등급 */
    F(30, 600); T('성명', 128, 838, C.mintX, 'left'); fit(o.nick, 68, 560); T(o.nick, 214, 848, C.ink, 'left'); g.beginPath(); g.moveTo(124, 872); g.lineTo(790, 872); fs(g, 0, C.ink, 3);
    fit(o.rank, 62, 640); T(o.rank, 126, 958, C.redD, 'left'); F(27, 600); T('위 사람은 녹기 전에 쌓고, 무너지기 전에 내어', 126, 1012, C.ink, 'left'); T('골목의 여름을 책임졌기에 이 증서를 드립니다.', 126, 1050, C.ink, 'left');
    /* 도장 */
    g.save(); g.translate(872, 940); g.rotate(-0.13); oval(g, 0, 0, 84, 84); fs(g, 0, C.red, 8); oval(g, 0, 0, 70, 70); fs(g, 0, C.red, 3); F(46); T('빙수', 0, -4, C.red); T('명인', 0, 46, C.red); g.restore();
    /* 기록 */
    const st = [['별', o.stars + ' / 30'], ['낸 그릇', o.served + '그릇'], ['최고 층수', o.tall + '층'], ['딱! 횟수', o.perfect + '번']]; st.forEach(([a, v], i) => { const x = 118 + i * 213.5; rr(g, x, 1082, 203, 106, 10); fs(g, i % 2 ? '#c9ebdf' : '#ffe5a6', C.ink, 3); F(23, 600); T(a, x + 101, 1116, C.ink); fit(v, 42, 180); T(v, x + 101, 1168, C.patD); });
    F(25, 600); T(o.endless ? `무한 빙수 최고 매출 ${o.endless.toLocaleString('ko-KR')}원` : '무한 빙수 도전 전', 126, 1236, C.mintX, 'left'); T(`${o.date} · 밈집 동네 빙수집`, 954, 1236, C.mintX, 'right'); return c;
  }
};
