// 1080×1350 세탁 명인 자격증
const Cert = (() => {
  function rank(d) { if (!d.clear) return d.sum >= 12 ? '예비 명인' : '견습 직원'; return d.sum >= 30 ? '특급 명인' : d.sum >= 24 ? '1급 명인' : d.sum >= 17 ? '2급 명인' : '3급 명인'; }
  function render(d) {
    const W = 1080, H = 1350, c = Art.mk(W, H), x = c.getContext('2d'), { NAVY, RED, PAPER, F, B, text, rr, line } = Art; x.lineJoin = 'round'; x.lineCap = 'round';
    x.fillStyle = '#9cc6bd'; x.fillRect(0, 0, W, H); x.globalAlpha = 0.4; for (let i = -H; i < W; i += 36) line(x, '#fff', 3, i, 0, i + H, H); x.globalAlpha = 1;
    x.fillStyle = 'rgba(32,49,92,.2)'; rr(x, 58, 66, 972, 1232, 22); x.fill(); x.fillStyle = PAPER; rr(x, 52, 54, 976, 1232, 22); x.fill(); x.strokeStyle = NAVY; x.lineWidth = 4; x.setLineDash([18, 13]); rr(x, 78, 80, 924, 1180, 12); x.stroke(); x.setLineDash([]);
    text(x, '빳빳세탁 인증', 140, 142, B(27), NAVY, 'left'); text(x, `제 ${d.no} 호`, 940, 142, B(27), NAVY, 'right');
    text(x, '세탁 명인', 540, 252, F(134), NAVY); text(x, '자격증', 540, 362, F(82), RED);
    // 다린 셔츠와 다리미 문장
    x.save(); x.translate(218, 432); x.scale(0.94, 0.94); x.drawImage(Art.garment('shirt', 1, 1.6), 0, 0, 360, 400); x.restore();
    x.save(); x.translate(716, 612); x.rotate(0.35); Art.iron(x, 0, 0, 2.5, true, 0, 0, true); x.restore(); [[560, 520, 26, 0.95], [604, 452, 34, 0.9], [562, 764, 22, 0.9]].forEach((q) => Art.cloud(x, ...q, '#d3e7ef'));
    x.fillStyle = 'rgba(217,235,229,.9)'; rr(x, 124, 838, 832, 128, 12); x.fill(); x.font = F(66); const nw = x.measureText(d.name).width, fs = Math.min(66, 66 * 480 / Math.max(480, nw)); text(x, d.name, 164, 904, F(fs), NAVY, 'left'); text(x, rank(d), 916, 904, F(52), RED, 'right');
    [['모은 별', `${d.sum} / 30`], ['납품한 옷', `${d.done.toLocaleString()}벌`], ['빳빳 판정', `${d.perfect.toLocaleString()}벌`], ['무한 영업 최고', d.endless ? `${d.endless.toLocaleString()}원` : '도전 전']].forEach(([a, b], i) => { const cx = 124 + i % 2 * 432, y = 1012 + Math.floor(i / 2) * 58; text(x, a, cx + 6, y, B(27), '#5c6a86', 'left'); text(x, b, cx + 394, y, F(34), NAVY, 'right'); });
    text(x, d.burn ? `태워 먹은 옷 ${d.burn}벌은 못 본 걸로 합니다.` : '단 한 벌도 태우지 않았음을 증명합니다.', 130, 1150, B(27), NAVY, 'left'); text(x, d.date, 130, 1206, B(27), NAVY, 'left');
    x.save(); x.translate(868, 1180); x.rotate(-0.14); x.globalAlpha = 0.9; x.strokeStyle = RED; x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 68, 0, Art.TAU); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 57, 0, Art.TAU); x.stroke(); text(x, '빳빳', 0, -17, F(43), RED); text(x, d.clear ? '합격' : '연습중', 0, 25, F(d.clear ? 39 : 31), RED); x.restore(); return c;
  }
  return { render, rank };
})();
