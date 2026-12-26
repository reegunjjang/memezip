(() => {
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function getRankPalette(gradeCode) {
    if (gradeCode === 'S+') return { primary: '#22e58a', secondary: '#ffd23f', seal: '#ffd23f' };
    if (gradeCode === 'S' || gradeCode === 'A') return { primary: '#22e58a', secondary: '#38bdf8', seal: '#22e58a' };
    if (gradeCode === 'B' || gradeCode === 'C') return { primary: '#ffd23f', secondary: '#38bdf8', seal: '#ffd23f' };
    return { primary: '#ff4d5a', secondary: '#ffd23f', seal: '#ff4d5a' };
  }

  function renderCertificateCanvas(record, colorFn) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const palette = getRankPalette(record.gradeCode);

    // Background gradient
    const bg = ctx.createRadialGradient(W / 2, 560, 40, W / 2, 620, 820);
    bg.addColorStop(0, '#141c2c');
    bg.addColorStop(1, '#080b11');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Precision grid
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 54) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 54) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Outer frame
    roundRect(ctx, 42, 42, W - 84, H - 84, 34);
    ctx.fillStyle = 'rgba(13, 18, 28, 0.72)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.primary;
    ctx.stroke();

    roundRect(ctx, 58, 58, W - 116, H - 116, 24);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.stroke();

    // Header
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.primary;
    ctx.font = '700 24px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText('K-수전증 정밀 검정 협회 · 공식 인증서', W / 2, 128);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 54px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText('K-컴퍼스 인증서', W / 2, 196);

    ctx.fillStyle = '#8f9bb3';
    ctx.font = '600 22px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText('K-COMPASS PRECISION CIRCLE CERTIFICATE', W / 2, 236);

    // Drawing Replay Zone
    const cx = W / 2;
    const cy = 540;
    const previewR = 210;

    // Radar rings
    [0.5, 0.75, 1.0, 1.25].forEach((m) => {
      ctx.beginPath();
      ctx.arc(cx, cy, previewR * m, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Ideal dashed circle
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([12, 12]);
    ctx.arc(cx, cy, previewR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // User's actual stroke scaled cleanly to previewR
    const pts = record.points || [];
    const scale = record.refRadius > 0 ? previewR / record.refRadius : 1;
    if (pts.length >= 2) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const segColor = colorFn(b.err);
        ctx.beginPath();
        ctx.moveTo(cx + a.dx * scale, cy + a.dy * scale);
        ctx.lineTo(cx + b.dx * scale, cy + b.dy * scale);
        ctx.strokeStyle = segColor;
        ctx.shadowColor = segColor;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 10;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }

    // Center dot
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Official Stamp Seal
    ctx.save();
    ctx.translate(W - 220, 415);
    ctx.rotate(-0.18);
    ctx.beginPath();
    ctx.arc(0, 0, 84, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(9, 11, 16, 0.85)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = palette.seal;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.seal;
    ctx.stroke();
    ctx.fillStyle = palette.seal;
    ctx.textAlign = 'center';
    ctx.font = '900 44px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText(record.gradeCode, 0, 8);
    ctx.font = '700 18px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText('공식 판정', 0, 38);
    ctx.restore();

    // Hero Score
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.primary;
    ctx.font = '900 128px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText(`${record.score.toFixed(1)}%`, W / 2, 900);

    // Grade title & witty comment
    roundRect(ctx, 270, 932, 540, 56, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText(`${record.gradeCode} · ${record.gradeTitle}`, W / 2, 970);

    ctx.fillStyle = '#dbe4f3';
    ctx.font = '600 26px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText(record.comment, W / 2, 1044);

    // Metrics Cards
    const metrics = [
      { label: '최고 기록', value: `${record.bestScore.toFixed(1)}%` },
      { label: '소요 시간', value: `${record.durationSec.toFixed(2)}초` },
      { label: '최대 반경 오차', value: `±${record.maxDevPct.toFixed(1)}%` }
    ];
    const boxW = 290;
    const gap = 24;
    const startX = (W - (boxW * 3 + gap * 2)) / 2;
    metrics.forEach((m, idx) => {
      const bx = startX + idx * (boxW + gap);
      const by = 1094;
      roundRect(ctx, bx, by, boxW, 114, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#8f9bb3';
      ctx.font = '600 20px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      ctx.fillText(m.label, bx + boxW / 2, by + 42);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 34px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      ctx.fillText(m.value, bx + boxW / 2, by + 88);
    });

    // Footer
    const dateStr = new Date().toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    ctx.fillStyle = '#64748b';
    ctx.font = '600 20px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    ctx.fillText(`발급일 ${dateStr}  |  완벽한 원 그리기 (K-수전증 테스트) · memezip.me`, W / 2, 1272);

    return canvas;
  }

  function downloadCertificate(record, colorFn, onDone) {
    const canvas = renderCertificateCanvas(record, colorFn);
    const filename = `k-compass-certificate-${record.score.toFixed(1)}.png`;

    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (!blob) {
          fallbackDownload(canvas, filename, onDone);
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        if (onDone) onDone(filename);
      }, 'image/png');
    } else {
      fallbackDownload(canvas, filename, onDone);
    }
  }

  function fallbackDownload(canvas, filename, onDone) {
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (onDone) onDone(filename);
  }

  window.CertGenerator = {
    renderCertificateCanvas,
    downloadCertificate
  };
})();
