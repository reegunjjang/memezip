'use strict';
// 모든 그림은 캔버스로 직접 그립니다. 가상 좌표 390 x 520.
const Art = (() => {
  const W = 390, H = 520, FONT = '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",system-ui,sans-serif';
  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  const CX = 112, TOP = 170, BOT = 478;
  // sq: 밀어 올린 선(0=바닥, 1=목), p: 압력
  function tube(c, sq, p, t, bubbles) {
    const lineY = BOT - (BOT - TOP - 70) * sq;
    const fat = 72 + p * 14;
    c.save();
    if (p > 0.95) c.translate(Math.sin(t * 70) * 3, 0);
    // 납작한 아랫부분
    c.fillStyle = '#c9d8dc'; c.strokeStyle = '#173f47'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(CX - 56, lineY); c.lineTo(CX - 74, BOT); c.lineTo(CX + 74, BOT); c.lineTo(CX + 56, lineY); c.closePath(); c.fill(); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = '#8fa9af';
    for (let y = lineY + 14, i = 0; y < BOT - 14; y += 17, i++) {
      c.beginPath(); c.moveTo(CX - 52, y + (i % 2) * 5); c.lineTo(CX - 8, y - 4); c.lineTo(CX + 50, y + 4 - (i % 3) * 3); c.stroke();
    }
    // 통통한 윗부분
    const g = c.createLinearGradient(CX - fat, 0, CX + fat, 0);
    g.addColorStop(0, '#9fd9d2'); g.addColorStop(0.35, '#ffffff'); g.addColorStop(1, '#7cc3bd');
    c.fillStyle = g; c.strokeStyle = '#173f47'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(CX - 24, TOP);
    c.bezierCurveTo(CX - fat, TOP + 24, CX - fat - 6, lineY - 24, CX - 56, lineY);
    c.quadraticCurveTo(CX, lineY + 10, CX + 56, lineY);
    c.bezierCurveTo(CX + fat + 6, lineY - 24, CX + fat, TOP + 24, CX + 24, TOP);
    c.closePath(); c.fill(); c.stroke();
    // 라벨(가상 상품)
    const mid = (TOP + lineY) / 2 + 6, s = Math.max(0.5, Math.min(1, (lineY - TOP) / 190));
    c.save(); c.translate(CX, mid); c.scale(s, s); c.textAlign = 'center';
    c.fillStyle = '#ff5a5f'; rr(c, -48, -30, 96, 56, 14); c.fill();
    c.fillStyle = '#fff'; c.font = `900 25px ${FONT}`; c.fillText('뽀드득', 0, -3);
    c.font = `700 13px ${FONT}`; c.fillText('가상 치약 120g', 0, 17); c.restore();
    // 공기방울
    (bubbles || []).forEach(b => {
      const y = lineY - 12 - b * (lineY - TOP - 40);
      c.fillStyle = 'rgba(255,255,255,.95)'; c.strokeStyle = '#1b8fd1'; c.lineWidth = 2.5;
      c.beginPath(); c.arc(CX + Math.sin(t * 4 + b * 20) * 5, y, 10, 0, 7); c.fill(); c.stroke();
    });
    // 끝 접착부
    c.fillStyle = '#0e7c86'; rr(c, CX - 80, BOT, 160, 18, 4); c.fill();
    c.strokeStyle = '#7fd0cf'; c.lineWidth = 2;
    for (let x = CX - 72; x < CX + 76; x += 10) { c.beginPath(); c.moveTo(x, BOT + 3); c.lineTo(x, BOT + 15); c.stroke(); }
    // 엄지손가락
    c.save(); c.translate(CX - 6, lineY + 17); c.rotate(-0.08);
    c.fillStyle = '#f2b896'; c.strokeStyle = '#8a4f36'; c.lineWidth = 3;
    rr(c, -102, -17 + p * 3, 160, 40, 20); c.fill(); c.stroke();
    c.fillStyle = '#ffdccb'; rr(c, 24, -10 + p * 3, 26, 18, 8); c.fill(); c.restore();
    // 목과 구부러진 주둥이
    c.strokeStyle = '#173f47'; c.lineCap = 'butt';
    const neck = () => { c.beginPath(); c.moveTo(CX, TOP + 2); c.lineTo(CX, 138); c.quadraticCurveTo(CX, 108, CX + 36, 108); c.lineTo(214, 108); c.quadraticCurveTo(236, 108, 236, 130); c.stroke(); };
    c.lineWidth = 30; neck(); c.strokeStyle = '#f4fbfb'; c.lineWidth = 24; neck();
    c.fillStyle = '#ff5a5f'; rr(c, 220, 128, 32, 12, 3); c.fill();
    c.restore();
  }
  function ribbon(c, x0, len, y, t) {
    if (len <= 0) return;
    const path = () => { c.beginPath(); for (let d = 0; d <= len; d += 4) { const x = x0 + d, yy = y + Math.sin(d / 11) * 3; d ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.lineTo(x0 + len + 0.1, y); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#0e7c86'; c.lineWidth = 21; path(); c.stroke();
    c.strokeStyle = '#8ff0df'; c.lineWidth = 17; path(); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 5; path(); c.stroke();
  }
  // g: 짠 양, lim: 넘침 한계, lo~hi: 합격 범위
  function brush(c, g, lim, lo, hi, flow, t) {
    const x0 = 224, len = 140, y = 232;
    c.fillStyle = '#ffd23f'; c.strokeStyle = '#173f47'; c.lineWidth = 3;
    rr(c, x0 - 14, y + 28, 230, 26, 13); c.fill(); c.stroke();
    c.lineWidth = 3;
    for (let x = x0 - 4; x <= x0 + len + 4; x += 7) {
      c.strokeStyle = ((x - x0 + 4) / 7) % 4 < 2 ? '#3aa0d8' : '#8fcdee';
      c.beginPath(); c.moveTo(x, y + 28); c.lineTo(x, y + 5); c.stroke();
    }
    // 목표 구간
    const a = x0 + len * lo / lim, b = x0 + len * hi / lim;
    c.fillStyle = 'rgba(255,90,95,.22)'; c.fillRect(a, y - 30, b - a, 92);
    c.strokeStyle = '#e8363c'; c.lineWidth = 2; c.setLineDash([5, 4]);
    [a, b].forEach(x => { c.beginPath(); c.moveTo(x, y - 30); c.lineTo(x, y + 62); c.stroke(); });
    c.setLineDash([]);
    c.fillStyle = '#c4242a'; c.textAlign = 'center'; c.font = `900 13px ${FONT}`; c.fillText('여기까지', (a + b) / 2, y + 78);
    c.fillStyle = '#173f47'; c.font = `700 11px ${FONT}`; c.fillText('넘침', x0 + len + 8, y - 34);
    if (flow > 0.005) {
      const tip = x0 + len * Math.min(1, g / lim);
      c.strokeStyle = '#8ff0df'; c.lineWidth = Math.min(13, 4 + flow * 12); c.lineCap = 'round';
      c.beginPath(); c.moveTo(236, 140); c.quadraticCurveTo(238, 180, Math.max(236, tip), y - 4); c.stroke();
    }
    ribbon(c, x0, len * Math.min(1.06, g / lim), y - 4, t);
  }
  function gauge(c, p) {
    const x = 214, y = 330, w = 160, h = 26;
    c.textAlign = 'left'; c.fillStyle = '#10333a'; c.font = `900 14px ${FONT}`; c.fillText('누르는 힘', x, y - 8);
    c.fillStyle = '#fff'; rr(c, x, y, w, h, 13); c.fill();
    c.save(); rr(c, x, y, w, h, 13); c.clip();
    c.fillStyle = '#ffc9cb'; c.fillRect(x + w / 1.2, y, w, h);
    c.fillStyle = p > 1 ? '#e8363c' : p > 0.75 ? '#ff9f1c' : '#1fb5a6'; c.fillRect(x, y, w * Math.min(1, p / 1.2), h);
    c.restore();
    c.strokeStyle = '#173f47'; c.lineWidth = 3; rr(c, x, y, w, h, 13); c.stroke();
    c.textAlign = 'right'; c.fillStyle = '#c4242a'; c.font = `900 12px ${FONT}`; c.fillText('펑!', x + w - 5, y + h + 15);
  }
  function blobs(c, list) {
    list.forEach(b => { c.fillStyle = '#8ff0df'; c.strokeStyle = '#0e7c86'; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); c.stroke(); });
  }
  return { W, H, FONT, rr, tube, brush, gauge, blobs, ribbon };
})();
