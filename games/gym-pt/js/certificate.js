// K-헬스장 PT 지옥 — 1080×1350 '3대 측정 기록증' PNG 생성기

import { getGradeInfo } from './stages.js?v=224893b8';
import { getSummaryStats } from './storage.js?v=224893b8';

export function renderCertificateCanvas(save, customNickname) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const stats = getSummaryStats(save);
  const grade = getGradeInfo(stats.totalBig3Kg, stats.clearedCount, stats.totalStars);
  const nickname = (customNickname || save.nickname || '득근회원').trim().slice(0, 12) || '득근회원';
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  const serialNo = `CG-${String(stats.totalBig3Kg).padStart(3, '0')}-${String(stats.totalStars).padStart(2, '0')}S`;

  // Background — dark gym iron & certificate paper frame
  ctx.fillStyle = '#111418';
  ctx.fillRect(0, 0, W, H);

  // Outer industrial hazard frame
  ctx.strokeStyle = '#ff9f1c';
  ctx.lineWidth = 8;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, W - 108, H - 108);

  // Subtle top bar accent
  ctx.fillStyle = '#ff9f1c';
  ctx.fillRect(54, 54, W - 108, 16);

  // Header
  ctx.fillStyle = '#ff9f1c';
  ctx.font = '800 28px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('철근휘트니스 본점 · 호랑이 관장 공식 발행', W / 2, 134);

  ctx.fillStyle = '#f5f3ed';
  ctx.font = '900 72px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  ctx.fillText('3대 측정 기록증', W / 2, 224);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 24px monospace';
  ctx.fillText(`HELL PT OFFICIAL RECORD  |  NO. ${serialNo}  |  ${dateStr}`, W / 2, 272);

  // Divider line
  ctx.strokeStyle = '#2d3642';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(90, 304);
  ctx.lineTo(W - 90, 304);
  ctx.stroke();

  // Member & Grade Panel
  roundRect(ctx, 90, 336, W - 180, 176, 18);
  ctx.fillStyle = '#1a1f27';
  ctx.fill();
  ctx.strokeStyle = '#2e3744';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Left: Member Name
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 22px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  ctx.fillText('측정 회원명', 132, 386);

  ctx.fillStyle = '#f5f3ed';
  ctx.font = '900 46px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  ctx.fillText(`${nickname} 회원님`, 132, 444);

  ctx.fillStyle = grade.color;
  ctx.font = '800 26px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  ctx.fillText(grade.title, 132, 488);

  // Right: Rank Badge Circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(870, 424, 62, 0, Math.PI * 2);
  ctx.fillStyle = '#12151a';
  ctx.fill();
  ctx.strokeStyle = grade.color;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = grade.color;
  ctx.font = '900 58px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(grade.rank, 870, 444);
  ctx.restore();

  // Big 3 Total Hero Box
  roundRect(ctx, 90, 540, W - 180, 214, 20);
  ctx.fillStyle = '#151920';
  ctx.fill();
  ctx.strokeStyle = '#c8ff2e';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#c8ff2e';
  ctx.font = '800 26px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  ctx.fillText('공식 3대 측정 합계 (TOTAL)', W / 2, 592);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 112px monospace';
  ctx.fillText(`${stats.totalBig3Kg} kg`, W / 2, 706);

  // Three Individual Lifts Bar Breakdown
  const lifts = [
    { label: '스쿼트 (SQUAT)', val: save.squatKg, max: 220, color: '#c8ff2e' },
    { label: '벤치프레스 (BENCH)', val: save.benchKg, max: 160, color: '#ff9f1c' },
    { label: '턱걸이·코어 환산 (PULL & CORE)', val: save.coreKg, max: 220, color: '#38bdf8' }
  ];

  lifts.forEach((item, idx) => {
    const y = 796 + idx * 92;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 24px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.fillText(item.label, 96, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = item.color;
    ctx.font = '900 28px monospace';
    ctx.fillText(`${item.val} kg`, W - 96, y);

    // Track
    roundRect(ctx, 96, y + 16, W - 192, 26, 10);
    ctx.fillStyle = '#1f252f';
    ctx.fill();
    const ratio = Math.min(1, Math.max(0.08, item.val / item.max));
    roundRect(ctx, 96, y + 16, (W - 192) * ratio, 26, 10);
    ctx.fillStyle = item.color;
    ctx.fill();
  });

  // Stats Row (3 cards)
  const cards = [
    { label: 'PT 캠페인 완주', value: `${stats.clearedCount} / 10`, sub: `획득 별 ★ ${stats.totalStars} / 30` },
    { label: '무한 득근 최고', value: `${save.endlessBestReps} 회`, sub: `최고 ${save.endlessBestScore.toLocaleString()}점` },
    { label: '퍼펙트 정확도', value: `${stats.accuracy}%`, sub: `누적 ${save.totalReps}회 수행` }
  ];
  cards.forEach((c, i) => {
    const cx = 90 + i * 310;
    const cy = 1074;
    roundRect(ctx, cx, cy, 280, 126, 14);
    ctx.fillStyle = '#191e26';
    ctx.fill();
    ctx.strokeStyle = '#2d3643';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 20px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.fillText(c.label, cx + 140, cy + 36);

    ctx.fillStyle = '#f5f3ed';
    ctx.font = '900 36px monospace';
    ctx.fillText(c.value, cx + 140, cy + 82);

    ctx.fillStyle = '#c8ff2e';
    ctx.font = '700 18px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
    ctx.fillText(c.sub, cx + 140, cy + 110);
  });

  // Footer Trainer Comment + Red Official Stamp
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 20px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  ctx.fillText(`호랑이 관장 소견: "${grade.comment}"`, 94, 1252, 740);

  ctx.fillStyle = '#64748b';
  ctx.font = '700 20px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  ctx.fillText('K-헬스장 PT 지옥: 득근 타이밍 생존기', 94, 1292);

  // Red Korean Stamp Seal (마호랑 인)
  ctx.save();
  ctx.translate(924, 1244);
  ctx.rotate(-0.14);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 5;
  roundRect(ctx, -64, -36, 128, 72, 10);
  ctx.stroke();
  ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.font = '900 20px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(grade.stamp, 0, -4);
  ctx.font = '800 17px "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  ctx.fillText('관장 마호랑 인', 0, 22);
  ctx.restore();

  return canvas;
}

export function downloadCertificatePng(save, customNickname) {
  const canvas = renderCertificateCanvas(save, customNickname);
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = 'k-gym-pt-3big-record.png';
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return { width: canvas.width, height: canvas.height, dataUrl };
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}
