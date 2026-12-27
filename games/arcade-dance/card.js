// 1080x1350 '오락실 댄스머신 랭킹 카드' PNG Generator (Pure Canvas, Zero External Assets)

(function (global) {
  'use strict';

  const CARD_W = 1080;
  const CARD_H = 1350;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function formatDateKR(date) {
    const d = date || new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}.${mm}.${dd} ${hh}:${mi}`;
  }

  function drawMiniPad(ctx, cx, cy, size) {
    const half = size / 2;
    const cell = size / 3;
    const gap = 8;

    // Metal plate backdrop
    roundRect(ctx, cx - half - 14, cy - half - 14, size + 28, size + 28, 22);
    ctx.fillStyle = '#192133';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#48587a';
    ctx.stroke();

    const pads = [
      { gx: 0, gy: 0, arrow: '↖', color: '#ff3b5c', text: '#fff' },
      { gx: 2, gy: 0, arrow: '↗', color: '#ff3b5c', text: '#fff' },
      { gx: 1, gy: 1, arrow: '●', color: '#ffc83d', text: '#1a1100' },
      { gx: 0, gy: 2, arrow: '↙', color: '#00d4ff', text: '#041924' },
      { gx: 2, gy: 2, arrow: '↘', color: '#00d4ff', text: '#041924' }
    ];

    pads.forEach((p) => {
      const px = cx - half + p.gx * cell + gap / 2;
      const py = cy - half + p.gy * cell + gap / 2;
      const pw = cell - gap;
      roundRect(ctx, px, py, pw, pw, 12);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.font = '900 30px "Noto Sans KR", system-ui, sans-serif';
      ctx.fillStyle = p.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.arrow, px + pw / 2, py + pw / 2 + 2);
    });
  }

  function renderRankingCard(options) {
    const { mode, nickname, lastRun, saveData } = options;
    const canvas = document.createElement('canvas');
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const ctx = canvas.getContext('2d');

    const safeNick = (nickname || '동네고수').trim().slice(0, 10) || '동네고수';
    const isSummary = mode === 'summary' || !lastRun;

    // Compute campaign totals
    let totalStars = 0;
    let clearedCount = 0;
    let totalBestScore = 0;
    const stages = global.ArcadeTracks.CAMPAIGN_STAGES;
    stages.forEach((st) => {
      const rec = saveData.stages[st.id];
      if (rec) {
        totalStars += rec.stars || 0;
        if (rec.cleared) clearedCount++;
        totalBestScore += rec.bestScore || 0;
      }
    });

    // 1. Background Cabinet Gradient + Subtle Diagonal Grid
    const bgGrad = ctx.createLinearGradient(0, 0, 0, CARD_H);
    bgGrad.addColorStop(0, '#131a2b');
    bgGrad.addColorStop(0.48, '#0c101b');
    bgGrad.addColorStop(1, '#14192a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    // Glow accents
    const topGlow = ctx.createRadialGradient(220, 120, 10, 220, 120, 480);
    topGlow.addColorStop(0, 'rgba(255, 59, 92, 0.26)');
    topGlow.addColorStop(1, 'rgba(255, 59, 92, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    const rightGlow = ctx.createRadialGradient(880, 320, 10, 880, 320, 500);
    rightGlow.addColorStop(0, 'rgba(0, 212, 255, 0.22)');
    rightGlow.addColorStop(1, 'rgba(0, 212, 255, 0)');
    ctx.fillStyle = rightGlow;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    // Outer Steel Frame
    roundRect(ctx, 32, 32, CARD_W - 64, CARD_H - 64, 34);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#3f4f73';
    ctx.stroke();

    roundRect(ctx, 46, 46, CARD_W - 92, CARD_H - 92, 26);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 200, 61, 0.45)';
    ctx.stroke();

    // 2. Top Marquee Banner
    roundRect(ctx, 72, 74, CARD_W - 144, 132, 20);
    const mqGrad = ctx.createLinearGradient(72, 74, CARD_W - 72, 206);
    mqGrad.addColorStop(0, '#27324e');
    mqGrad.addColorStop(1, '#192136');
    ctx.fillStyle = mqGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffc83d';
    ctx.stroke();

    ctx.fillStyle = '#ffc83d';
    ctx.font = '900 22px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('K-ARCADE UNIT #03 · OFFICIAL SCORE TICKET', 104, 96);

    ctx.fillStyle = '#fff7e8';
    ctx.font = '900 44px "Noto Sans KR", system-ui, sans-serif';
    ctx.fillText('동네 오락실 리듬 스텝', 104, 134);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#00d4ff';
    ctx.font = '800 22px monospace';
    ctx.fillText(formatDateKR(new Date()), CARD_W - 104, 100);
    ctx.fillStyle = '#9aa7c4';
    ctx.font = '700 20px "Noto Sans KR", system-ui, sans-serif';
    ctx.fillText('발판 10곡 정복', CARD_W - 104, 152);

    // 3. Player & Track Header Card
    roundRect(ctx, 72, 232, CARD_W - 144, 240, 24);
    ctx.fillStyle = 'rgba(23, 30, 48, 0.92)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#364363';
    ctx.stroke();

    // Left text block
    ctx.textAlign = 'left';
    const badgeText = isSummary
      ? '10곡 캠페인 종합 인증서'
      : lastRun.mode === 'infinite'
        ? `무한 챌린지 · WAVE ${lastRun.wave}`
        : `STAGE ${String(lastRun.stageId).padStart(2, '0')} · ${lastRun.cleared ? 'CLEAR' : 'CHALLENGE'}`;

    roundRect(ctx, 104, 260, 340, 42, 10);
    ctx.fillStyle = isSummary ? '#ffc83d' : lastRun.cleared ? '#39ff88' : '#ff3b5c';
    ctx.fill();
    ctx.fillStyle = isSummary || (lastRun && lastRun.cleared) ? '#0a140f' : '#fff';
    ctx.font = '900 22px "Noto Sans KR", monospace, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, 122, 281);

    ctx.textBaseline = 'top';
    ctx.fillStyle = '#9aa7c4';
    ctx.font = '700 24px "Noto Sans KR", system-ui, sans-serif';
    ctx.fillText(`PLAYER · ${safeNick}`, 104, 320);

    const headline = isSummary
      ? clearedCount === 10
        ? '동네 오락실 발판의 제왕!'
        : `10곡 정복 진행중 (${clearedCount}/10)`
      : lastRun.title;

    ctx.fillStyle = '#fff7e8';
    ctx.font = '900 40px "Noto Sans KR", system-ui, sans-serif';
    ctx.fillText(headline.slice(0, 17), 104, 360);

    const subMeta = isSummary
      ? `총 누적 스텝 ${(saveData.totalSteps || 0).toLocaleString()}회 · 무한 최고 ${(saveData.infinite.bestScore || 0).toLocaleString()}점`
      : `${lastRun.bpm} BPM · 배속 ${lastRun.speed}x · 피버 ${lastRun.feverCount}회 발동`;
    ctx.fillStyle = '#00d4ff';
    ctx.font = '700 22px "Noto Sans KR", monospace, sans-serif';
    ctx.fillText(subMeta, 104, 420);

    // Right Grade / Star Stamp
    const stampRank = isSummary
      ? totalStars >= 28 ? 'SSS' : totalStars >= 22 ? 'S' : clearedCount >= 5 ? 'A' : clearedCount >= 1 ? 'B' : 'NEW'
      : lastRun.rank;

    roundRect(ctx, CARD_W - 296, 258, 196, 188, 22);
    ctx.fillStyle = '#101624';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = stampRank === 'FAIL' ? '#ff3b5c' : '#ffc83d';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = stampRank === 'FAIL' ? '#ff3b5c' : '#ffc83d';
    ctx.font = '900 84px monospace';
    ctx.fillText(stampRank, CARD_W - 198, 336);

    const starStr = isSummary
      ? `★ ${totalStars}/30`
      : '★'.repeat(lastRun.stars || 0) + '☆'.repeat(3 - (lastRun.stars || 0));
    ctx.font = isSummary ? '900 28px monospace' : '900 38px "Noto Sans KR", sans-serif';
    ctx.fillStyle = '#ffc83d';
    ctx.fillText(starStr, CARD_W - 198, 412);

    // 4. Big Score Display Strip
    roundRect(ctx, 72, 496, CARD_W - 144, 176, 24);
    const scGrad = ctx.createLinearGradient(72, 496, CARD_W - 72, 672);
    scGrad.addColorStop(0, '#1e2740');
    scGrad.addColorStop(1, '#141b2d');
    ctx.fillStyle = scGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#43557a';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#9aa7c4';
    ctx.font = '800 22px monospace';
    ctx.fillText(isSummary ? 'CAMPAIGN TOTAL SCORE' : 'FINAL SCORE', 108, 522);

    const bigScore = isSummary ? totalBestScore : lastRun.score;
    ctx.fillStyle = '#ffc83d';
    ctx.font = '900 76px monospace';
    ctx.fillText(String(bigScore).padStart(7, '0'), 104, 560);

    // Side metrics inside score box
    const sideMetrics = isSummary
      ? [
          { label: '정복 스테이지', val: `${clearedCount} / 10` },
          { label: '무한 최고 콤보', val: `${saveData.infinite.bestCombo || 0}` }
        ]
      : [
          { label: '정확도', val: `${lastRun.accuracy.toFixed(1)}%` },
          { label: '최대 콤보', val: `${lastRun.maxCombo} COMBO` }
        ];

    sideMetrics.forEach((m, idx) => {
      const mx = CARD_W - 360;
      const my = 524 + idx * 66;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9aa7c4';
      ctx.font = '700 20px "Noto Sans KR", sans-serif';
      ctx.fillText(m.label, mx, my);
      ctx.fillStyle = '#fff7e8';
      ctx.font = '900 30px monospace';
      ctx.fillText(m.val, mx, my + 24);
    });

    // 5. Middle Section: Judge Breakdown (Single Run) OR 10-Stage Clear Board (Summary)
    roundRect(ctx, 72, 698, 616, 360, 24);
    ctx.fillStyle = 'rgba(20, 26, 42, 0.92)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#364363';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#00d4ff';
    ctx.font = '900 24px "Noto Sans KR", monospace, sans-serif';
    ctx.fillText(isSummary ? '10곡 스테이지 정복 현황' : '스텝 판정 리포트', 104, 724);

    if (!isSummary) {
      const j = lastRun.judges;
      const totalN = Math.max(1, j.PERFECT + j.GREAT + j.GOOD + j.MISS);
      const rows = [
        { name: 'PERFECT', val: j.PERFECT, color: '#ffc83d' },
        { name: 'GREAT', val: j.GREAT, color: '#00d4ff' },
        { name: 'GOOD', val: j.GOOD, color: '#39ff88' },
        { name: 'MISS', val: j.MISS, color: '#ff3b5c' }
      ];

      rows.forEach((row, idx) => {
        const ry = 780 + idx * 64;
        ctx.fillStyle = row.color;
        ctx.font = '900 24px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(row.name, 104, ry);

        // Bar background
        roundRect(ctx, 250, ry + 4, 300, 24, 12);
        ctx.fillStyle = '#0d1220';
        ctx.fill();

        const ratio = Math.min(1, row.val / totalN);
        if (ratio > 0) {
          roundRect(ctx, 250, ry + 4, Math.max(20, 300 * ratio), 24, 12);
          ctx.fillStyle = row.color;
          ctx.fill();
        }

        ctx.textAlign = 'right';
        ctx.fillStyle = '#fff7e8';
        ctx.font = '900 26px monospace';
        ctx.fillText(String(row.val), 654, ry);
      });
    } else {
      // 2-column 10-stage mini grid
      stages.forEach((st, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = 100 + col * 286;
        const by = 770 + row * 54;
        const rec = saveData.stages[st.id];

        roundRect(ctx, bx, by, 272, 44, 10);
        ctx.fillStyle = rec && rec.cleared ? 'rgba(57, 255, 136, 0.12)' : 'rgba(255, 255, 255, 0.04)';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = rec && rec.cleared ? 'rgba(57, 255, 136, 0.45)' : '#2c364f';
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#00d4ff';
        ctx.font = '900 18px monospace';
        ctx.fillText(`S${String(st.id).padStart(2, '0')}`, bx + 12, by + 22);

        ctx.fillStyle = '#fff7e8';
        ctx.font = '700 17px "Noto Sans KR", sans-serif';
        ctx.fillText(st.title.slice(0, 7), bx + 54, by + 22);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffc83d';
        ctx.font = '900 18px "Noto Sans KR", monospace, sans-serif';
        const stStars = rec ? '★'.repeat(rec.stars || 0) + '☆'.repeat(3 - (rec.stars || 0)) : '🔒';
        ctx.fillText(stStars, bx + 260, by + 22);
      });
    }

    // 6. Right Decorative 5-Panel Pad Visual
    roundRect(ctx, 712, 698, 296, 360, 24);
    ctx.fillStyle = 'rgba(20, 26, 42, 0.92)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#364363';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#9aa7c4';
    ctx.font = '800 20px monospace';
    ctx.fillText('5-STEP PAD', 860, 724);

    drawMiniPad(ctx, 860, 886, 204);

    ctx.fillStyle = '#ffc83d';
    ctx.font = '800 18px monospace';
    ctx.fillText('Q · E · S · Z · C', 860, 1020);

    // 7. Bottom Hall-of-Fame Ticket Footer + Retro Barcode
    roundRect(ctx, 72, 1084, CARD_W - 144, 174, 24);
    ctx.fillStyle = '#111726';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#394769';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffc83d';
    ctx.font = '900 24px "Noto Sans KR", sans-serif';
    ctx.fillText(`캠페인 진행도: ${clearedCount}/10곡 정복 · ★ ${totalStars}/30`, 104, 1112);

    ctx.fillStyle = '#9aa7c4';
    ctx.font = '700 20px "Noto Sans KR", monospace, sans-serif';
    ctx.fillText(
      `무한 챌린지 최고: ${(saveData.infinite.bestScore || 0).toLocaleString()}점 (WAVE ${saveData.infinite.bestWave || 0})`,
      104,
      1152
    );

    ctx.fillStyle = '#6f7e9e';
    ctx.font = '700 18px monospace';
    const serial = `ARCADE-STEP-${String(bigScore % 99999).padStart(5, '0')}-KR`;
    ctx.fillText(`TICKET NO. ${serial}`, 104, 1200);

    // Stylized barcode on right
    const bxStart = CARD_W - 310;
    const byStart = 1116;
    const pattern = [4, 2, 6, 2, 3, 5, 2, 4, 2, 6, 3, 2, 5, 2, 4, 3, 6, 2, 3, 4, 2, 5];
    let curX = bxStart;
    ctx.fillStyle = '#fff7e8';
    pattern.forEach((w, i) => {
      if (i % 2 === 0) {
        ctx.fillRect(curX, byStart, w * 2.2, 86);
      }
      curX += w * 2.4;
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9aa7c4';
    ctx.font = '700 16px monospace';
    ctx.fillText('1080×1350 RANK CARD', bxStart + 92, 1212);

    const dataUrl = canvas.toDataURL('image/png');
    return {
      canvas,
      dataUrl,
      width: CARD_W,
      height: CARD_H,
      download(filename) {
        const name = filename || 'arcade-dance-rank-card.png';
        try {
          const base64 = dataUrl.split(',')[1];
          const bin = atob(base64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const blob = new Blob([bytes], { type: 'image/png' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = name;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
        } catch (_) {
          const a = document.createElement('a');
          a.href = dataUrl;
          a.download = name;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
      }
    };
  }

  global.ArcadeRankCard = {
    CARD_W,
    CARD_H,
    renderRankingCard
  };
})(window);
