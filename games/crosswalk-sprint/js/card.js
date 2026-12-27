/* 1080x1350 '폭주 보행자 기록증' PNG generator */
(function () {
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function formatDate(d) {
    const yy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return yy + '.' + mm + '.' + dd;
  }

  function makeSerial(summary) {
    const seed = Math.abs(
      (summary.steps * 137 + summary.maxCombo * 71 + Math.round((summary.distance || 0) * 19) + summary.cleared * 977)
    );
    const code = String((seed % 9000) + 1000);
    return 'MZ-CS-' + code;
  }

  function getGrade(summary) {
    if (summary.mode === 'onesec') {
      const dist = summary.distance || 0;
      if (dist >= 22) return { stamp: '빛의 속도', color: '#00c462', rank: 'SSS' };
      if (dist >= 16) return { stamp: '출근길 치타', color: '#00b871', rank: 'S' };
      if (dist >= 11) return { stamp: '광속 보행자', color: '#2b82ff', rank: 'A' };
      if (dist >= 7) return { stamp: '지각 면제', color: '#e89b00', rank: 'B' };
      return { stamp: '산책 요원', color: '#ff3e36', rank: 'C' };
    }
    const c = summary.cleared || 0;
    if (c >= 10) return { stamp: '전설의 횡단러', color: '#00c462', rank: 'SSS' };
    if (c >= 6) return { stamp: '신급 각선미', color: '#00b871', rank: 'S' };
    if (c >= 4) return { stamp: '번개 보행자', color: '#2b82ff', rank: 'A' };
    if (c >= 2) return { stamp: '지각 면제', color: '#e89b00', rank: 'B' };
    if (c >= 1) return { stamp: '간신히 세이프', color: '#ff7a00', rank: 'C' };
    return { stamp: '단속 완료', color: '#ff3e36', rank: 'F' };
  }

  function drawSceneSnapshot(ctx, x, y, w, h, summary) {
    ctx.save();
    roundRect(ctx, x, y, w, h, 26);
    ctx.clip();

    // Asphalt sky/road background
    ctx.fillStyle = '#1b242e';
    ctx.fillRect(x, y, w, h);

    // Sidewalks left & right
    ctx.fillStyle = '#404f5f';
    ctx.fillRect(x, y, 108, h);
    ctx.fillRect(x + w - 108, y, 108, h);

    // Tactile yellow blocks
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(x + 92, y, 14, h);
    ctx.fillRect(x + w - 106, y, 14, h);

    // Zebra stripes
    const stripes = 7;
    const sh = h / (stripes * 2 + 1);
    ctx.fillStyle = '#eef2f6';
    for (let i = 0; i < stripes; i++) {
      const sy = y + sh * (i * 2 + 1);
      ctx.fillRect(x + 128, sy, w - 256, sh * 1.05);
    }

    // Center red/green stop signal glow
    const isPass = summary.mode === 'onesec' || summary.cleared >= 1;
    const poleX = x + w - 58;
    const poleY = y + 32;
    ctx.fillStyle = '#11161c';
    roundRect(ctx, poleX - 28, poleY, 56, 112, 14);
    ctx.fill();
    ctx.strokeStyle = '#6c7c8e';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Red light
    ctx.beginPath();
    ctx.arc(poleX, poleY + 32, 18, 0, Math.PI * 2);
    ctx.fillStyle = summary.failReason === 'red' ? '#ff3e36' : '#3a1a1a';
    ctx.fill();
    if (summary.failReason === 'red') {
      ctx.shadowColor = '#ff3e36';
      ctx.shadowBlur = 22;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Green light
    ctx.beginPath();
    ctx.arc(poleX, poleY + 80, 18, 0, Math.PI * 2);
    ctx.fillStyle = summary.failReason === 'red' ? '#173828' : '#00e676';
    ctx.fill();
    if (summary.failReason !== 'red') {
      ctx.shadowColor = '#00e676';
      ctx.shadowBlur = 22;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Runner progress position
    const prog = Math.max(0.16, Math.min(0.88, summary.lastProgress || (isPass ? 0.8 : 0.48)));
    const rx = x + 120 + (w - 255) * prog;
    const ry = y + h * 0.56;

    // Speed lines behind runner
    ctx.strokeStyle = 'rgba(255, 224, 92, 0.55)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const ly = ry - 60 + i * 24;
      const len = 46 + (i % 3) * 34;
      ctx.beginPath();
      ctx.moveTo(rx - 30 - len, ly);
      ctx.lineTo(rx - 22, ly);
      ctx.stroke();
    }

    // Dust puffs
    ctx.fillStyle = 'rgba(245, 247, 250, 0.65)';
    ctx.beginPath();
    ctx.arc(rx - 38, ry + 56, 18, 0, Math.PI * 2);
    ctx.arc(rx - 62, ry + 48, 13, 0, Math.PI * 2);
    ctx.arc(rx - 22, ry + 62, 12, 0, Math.PI * 2);
    ctx.fill();

    // Runner shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(rx, ry + 64, 42, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Articulated comedic runner
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(summary.failReason === 'red' ? 0.08 : 0.24);

    // Legs
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 8);
    ctx.lineTo(-34, 44);
    ctx.lineTo(-54, 34);
    ctx.moveTo(8, 8);
    ctx.lineTo(38, 28);
    ctx.lineTo(24, 56);
    ctx.stroke();

    // Sneakers
    ctx.fillStyle = '#00e676';
    ctx.beginPath();
    ctx.ellipse(-56, 36, 14, 8, -0.3, 0, Math.PI * 2);
    ctx.ellipse(28, 58, 15, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Torso jacket
    ctx.fillStyle = '#ff9800';
    roundRect(ctx, -18, -42, 38, 54, 14);
    ctx.fill();
    ctx.strokeStyle = '#11161c';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Arms
    ctx.strokeStyle = '#ffd1a3';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(12, -26);
    ctx.lineTo(44, -44);
    ctx.moveTo(-12, -22);
    ctx.lineTo(-42, -4);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#ffdcb8';
    ctx.beginPath();
    ctx.arc(4, -66, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#11161c';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Hair / headband
    ctx.fillStyle = '#182028';
    ctx.beginPath();
    ctx.arc(2, -72, 23, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3e36';
    ctx.fillRect(-19, -76, 44, 7);

    // Determined eyes + sweat
    ctx.fillStyle = '#11161c';
    ctx.beginPath();
    ctx.arc(14, -64, 3.5, 0, Math.PI * 2);
    ctx.arc(4, -64, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#53c8ff';
    ctx.beginPath();
    ctx.ellipse(-18, -74, 5, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Camera viewfinder corners
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 4;
    const m = 20;
    const cLen = 28;
    // TL
    ctx.beginPath(); ctx.moveTo(x + m, y + m + cLen); ctx.lineTo(x + m, y + m); ctx.lineTo(x + m + cLen, y + m); ctx.stroke();
    // BL
    ctx.beginPath(); ctx.moveTo(x + m, y + h - m - cLen); ctx.lineTo(x + m, y + h - m); ctx.lineTo(x + m + cLen, y + h - m); ctx.stroke();
    // Label pill
    ctx.fillStyle = summary.failReason === 'red' ? '#ff3e36' : '#00c462';
    roundRect(ctx, x + 22, y + 20, 210, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(summary.failReason === 'red' ? '● 단속 카메라 포착' : '● 광속 통과 포착', x + 36, y + 46);

    // Border frame
    roundRect(ctx, x, y, w, h, 26);
    ctx.strokeStyle = '#18222d';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.restore();
  }

  function generateCardDataUrl(summary) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const grade = getGrade(summary);
    const serial = makeSerial(summary);
    const dateStr = formatDate(new Date());

    // Paper background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#f4f6f0');
    bgGrad.addColorStop(1, '#e8edf2');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Top diagonal hazard stripe band
    ctx.save();
    ctx.fillStyle = '#16202a';
    ctx.fillRect(0, 0, W, 198);
    ctx.beginPath();
    ctx.rect(0, 178, W, 20);
    ctx.clip();
    ctx.fillStyle = '#ffc82c';
    ctx.fillRect(0, 178, W, 20);
    ctx.fillStyle = '#16202a';
    for (let sx = -40; sx < W + 40; sx += 48) {
      ctx.beginPath();
      ctx.moveTo(sx, 198);
      ctx.lineTo(sx + 24, 198);
      ctx.lineTo(sx + 40, 178);
      ctx.lineTo(sx + 16, 178);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Header text
    ctx.fillStyle = '#00e676';
    ctx.font = '800 26px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('도로질서폭주단속본부 · 밈집 공식 발급', 60, 72);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 66px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('폭주 보행자 기록증', 56, 148);

    // Serial pill
    ctx.fillStyle = '#243444';
    roundRect(ctx, W - 266, 46, 208, 46, 23);
    ctx.fill();
    ctx.fillStyle = '#ffc82c';
    ctx.font = '800 24px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(serial, W - 162, 77);
    ctx.textAlign = 'left';

    // Inner certificate card border
    roundRect(ctx, 44, 228, W - 88, H - 320, 32);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#16202a';
    ctx.stroke();

    // Mode tag & Date
    ctx.fillStyle = summary.mode === 'onesec' ? '#ff3e36' : '#00b359';
    roundRect(ctx, 84, 266, 206, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(summary.mode === 'onesec' ? '1초 극한 모드' : '연속 돌파 모드', 187, 299);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#607080';
    ctx.font = '700 24px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('발급일  ' + dateStr, 312, 299);

    // Big main score
    ctx.fillStyle = '#16202a';
    ctx.font = '900 30px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(summary.mode === 'onesec' ? '1.00초 동안 주파한 거리' : '초록불 안에 돌파한 교차로', 84, 384);

    const scoreStr = summary.mode === 'onesec'
      ? Number(summary.distance || 0).toFixed(1)
      : String(summary.cleared || 0);
    const unitStr = summary.mode === 'onesec' ? ' m' : ' 개';

    ctx.fillStyle = '#111820';
    ctx.font = '900 132px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(scoreStr, 78, 514);
    const numW = ctx.measureText(scoreStr).width;
    ctx.fillStyle = '#00b359';
    ctx.font = '900 62px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(unitStr, 78 + numW, 502);

    // Tilted rank stamp
    ctx.save();
    ctx.translate(W - 220, 412);
    ctx.rotate(0.16);
    roundRect(ctx, -138, -74, 276, 148, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = grade.color;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = grade.color;
    ctx.font = '900 58px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(grade.rank, 0, -6);
    ctx.font = '900 31px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(grade.stamp, 0, 44);
    ctx.restore();

    // Snapshot illustration
    drawSceneSnapshot(ctx, 84, 558, W - 168, 290, summary);

    // Meme verdict box
    roundRect(ctx, 84, 876, W - 168, 104, 20);
    ctx.fillStyle = '#fff5d6';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#f2b705';
    ctx.stroke();

    ctx.fillStyle = '#5c4100';
    ctx.font = '800 22px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('단속관 한줄평', 112, 914);
    ctx.fillStyle = '#18222d';
    ctx.font = '900 30px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    const comment = summary.comment || '신호등보다 발이 먼저 나가는 타입입니다.';
    ctx.fillText(comment.length > 26 ? comment.slice(0, 26) + '…' : comment, 112, 956);

    // 4 Stat cells
    const stats = [
      { label: '최고 초당 연타', val: Number(summary.peakTps || 0).toFixed(1) + ' 타/초' },
      { label: '최대 콤보', val: String(summary.maxCombo || 0) + ' 연속' },
      { label: '총 발걸음', val: String(summary.steps || 0) + ' 보' },
      { label: '발 꼬임', val: String(summary.stumbles || 0) + ' 회' }
    ];
    const cw = (W - 168 - 20) / 2;
    const ch = 104;
    stats.forEach(function (st, idx) {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 84 + col * (cw + 20);
      const cy = 1004 + row * (ch + 16);
      roundRect(ctx, cx, cy, cw, ch, 18);
      ctx.fillStyle = '#f1f5f8';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#cfd8e3';
      ctx.stroke();

      ctx.fillStyle = '#5d6e80';
      ctx.font = '700 22px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(st.label, cx + 26, cy + 40);
      ctx.fillStyle = '#111820';
      ctx.font = '900 38px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(st.val, cx + 26, cy + 84);
    });

    // Bottom barcode & footer
    const bx = 60;
    const by = 1272;
    ctx.fillStyle = '#16202a';
    let cur = bx;
    const pattern = [4, 2, 6, 3, 2, 5, 4, 2, 3, 6, 2, 4, 5, 2, 3, 4, 2, 6, 3, 2, 4, 3, 5, 2];
    pattern.forEach(function (p, i) {
      if (i % 2 === 0) ctx.fillRect(cur, by, p * 2, 46);
      cur += p * 2 + 4;
    });

    ctx.fillStyle = '#334455';
    ctx.font = '800 24px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('횡단보도 초록불 1초 연타 달리기  ·  memezip.me', W - 56, 1304);
    ctx.textAlign = 'left';

    return canvas.toDataURL('image/png');
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  window.CS = window.CS || {};
  window.CS.card = {
    generateCardDataUrl,
    downloadDataUrl
  };
})();
