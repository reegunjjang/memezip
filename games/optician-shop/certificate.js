/**
 * OpticianCertificate - Generates 1080x1350 PNG Certificate ('동네 안경 마이스터 인증서')
 * Pure HTML5 Canvas, zero external assets or fonts.
 */
(function (global) {
  'use strict';

  const CERT_W = 1080;
  const CERT_H = 1350;
  const FONT_STACK = '"Noto Sans CJK KR", "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const SERIF_STACK = '"Noto Serif CJK KR", "Batang", Georgia, serif';

  function computeRank(save) {
    const stars = Object.values(save.stageStars || {}).reduce((a, b) => a + b, 0);
    const infScore = save.infiniteBestScore || 0;
    const streak = save.infiniteMaxStreak || 0;

    if (stars >= 27 || infScore >= 12000 || streak >= 12) {
      return { title: '전설의 광학 마이스터', grade: 'MASTER S+', color: '#0E7C7B' };
    }
    if (stars >= 18 || infScore >= 6500 || streak >= 7) {
      return { title: '동네 안경 마이스터', grade: 'GRADE A', color: '#0E7C7B' };
    }
    if (stars >= 9 || infScore >= 3000 || streak >= 4) {
      return { title: '정밀 검안 전문가', grade: 'GRADE B+', color: '#C97A16' };
    }
    if (stars >= 1 || save.totalCustomersServed >= 1) {
      return { title: '맑은눈 공인 안경사', grade: 'GRADE B', color: '#162A38' };
    }
    return { title: '동네 안경원 수습 안경사', grade: 'ROOKIE', color: '#445866' };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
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

  function drawOpticianCrest(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);

    // Outer double ring
    ctx.strokeStyle = '#0E7C7B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#C97A16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 53, 0, Math.PI * 2);
    ctx.stroke();

    // Precision tick marks on crest
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 53, Math.sin(a) * 53);
      ctx.lineTo(Math.cos(a) * 60, Math.sin(a) * 60);
      ctx.strokeStyle = i % 3 === 0 ? '#162A38' : 'rgba(22,42,56,0.35)';
      ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.2;
      ctx.stroke();
    }

    // Eyeglasses emblem inside crest
    ctx.strokeStyle = '#162A38';
    ctx.lineWidth = 4.2;
    ctx.fillStyle = 'rgba(14, 124, 123, 0.14)';
    ctx.beginPath();
    ctx.arc(-20, 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(20, 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bridge
    ctx.strokeStyle = '#C97A16';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, 1);
    ctx.quadraticCurveTo(0, -6, 6, 1);
    ctx.stroke();

    // Center reticles
    ctx.fillStyle = '#0E7C7B';
    ctx.beginPath();
    ctx.arc(-20, 2, 3, 0, Math.PI * 2);
    ctx.arc(20, 2, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawRedSeal(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.07);

    const size = 112;
    ctx.strokeStyle = '#B91C1C';
    ctx.lineWidth = 4.5;
    roundRectPath(ctx, -size / 2, -size / 2, size, size, 10);
    ctx.stroke();

    ctx.lineWidth = 1.6;
    roundRectPath(ctx, -size / 2 + 7, -size / 2 + 7, size - 14, size - 14, 6);
    ctx.stroke();

    ctx.fillStyle = '#B91C1C';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 23px ${SERIF_STACK}`;
    ctx.fillText('맑은눈', 0, -24);
    ctx.fillText('안경원', 0, 2);
    ctx.font = `700 19px ${SERIF_STACK}`;
    ctx.fillText('인증인', 0, 29);

    ctx.restore();
  }

  function renderCertificate(canvas, save, holderNameInput) {
    canvas.width = CERT_W;
    canvas.height = CERT_H;
    const ctx = canvas.getContext('2d');

    const stars = Object.values(save.stageStars || {}).reduce((a, b) => a + b, 0);
    const clearedCount = Object.keys(save.stageStars || {}).filter((k) => save.stageStars[k] > 0).length;
    const avgAcc = save.totalStepsCompleted > 0
      ? Math.round(save.totalAccuracySum / save.totalStepsCompleted)
      : 0;
    const rank = computeRank(save);
    const holder = (holderNameInput || save.holderName || '동네 안경사').trim() || '동네 안경사';

    // Archival warm paper backdrop
    ctx.fillStyle = '#F6F3EC';
    ctx.fillRect(0, 0, CERT_W, CERT_H);

    // Subtle paper inner card
    ctx.fillStyle = '#FFFDF9';
    roundRectPath(ctx, 44, 44, CERT_W - 88, CERT_H - 88, 18);
    ctx.fill();

    // Outer optical-navy frame border
    ctx.strokeStyle = '#162A38';
    ctx.lineWidth = 6;
    roundRectPath(ctx, 44, 44, CERT_W - 88, CERT_H - 88, 18);
    ctx.stroke();

    // Inner brass hairline border
    ctx.strokeStyle = '#C97A16';
    ctx.lineWidth = 2;
    roundRectPath(ctx, 64, 64, CERT_W - 128, CERT_H - 128, 12);
    ctx.stroke();

    // Optical ruler ticks along top and bottom inner border
    ctx.strokeStyle = 'rgba(14, 124, 123, 0.38)';
    for (let x = 140; x <= CERT_W - 140; x += 20) {
      const tall = (x - 140) % 100 === 0 ? 12 : 6;
      ctx.lineWidth = tall === 12 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, 66);
      ctx.lineTo(x, 66 + tall);
      ctx.moveTo(x, CERT_H - 66);
      ctx.lineTo(x, CERT_H - 66 - tall);
      ctx.stroke();
    }

    // Top Crest
    drawOpticianCrest(ctx, CERT_W / 2, 168);

    // Serial & Shop Label
    ctx.fillStyle = '#0E7C7B';
    ctx.textAlign = 'center';
    ctx.font = `600 22px ${FONT_STACK}`;
    ctx.fillText('맑은눈 안경원 · 정밀 검안 및 광학 피팅 공방', CERT_W / 2, 266);

    // Main Certificate Heading
    ctx.fillStyle = '#162A38';
    ctx.font = `700 58px ${SERIF_STACK}`;
    ctx.fillText('동네 안경 마이스터 인증서', CERT_W / 2, 344);

    // Divider line
    ctx.strokeStyle = 'rgba(22, 42, 56, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, 384);
    ctx.lineTo(CERT_W - 150, 384);
    ctx.stroke();

    // Recipient Block
    ctx.fillStyle = '#6C7E8A';
    ctx.font = `600 22px ${FONT_STACK}`;
    ctx.fillText('수 여 자', CERT_W / 2, 438);

    ctx.fillStyle = '#162A38';
    ctx.font = `700 52px ${FONT_STACK}`;
    ctx.fillText(holder, CERT_W / 2, 504);

    // Rank Badge Pill
    roundRectPath(ctx, CERT_W / 2 - 220, 536, 440, 58, 29);
    ctx.fillStyle = '#EAF4F3';
    ctx.fill();
    ctx.strokeStyle = rank.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = rank.color;
    ctx.font = `700 26px ${FONT_STACK}`;
    ctx.fillText(`${rank.title}  ·  ${rank.grade}`, CERT_W / 2, 574);

    // Citation Copy
    ctx.fillStyle = '#445866';
    ctx.font = `500 24px ${FONT_STACK}`;
    ctx.fillText('위 사람은 시력검사판 초점 교정, 도수·코팅 렌즈 절삭,', CERT_W / 2, 650);
    ctx.fillText('안경다리·코받침 수평 피팅 및 초음파 광택 공정에서', CERT_W / 2, 688);
    ctx.fillText('뛰어난 정밀도를 발휘하였기에 이 인증서를 수여합니다.', CERT_W / 2, 726);

    // 4-Stat Precision Grid
    const stats = [
      { label: '캠페인 별점', value: `${stars} / 30 ★` },
      { label: '클리어 스테이지', value: `${clearedCount} / 10` },
      { label: '무한 모드 최고점', value: `${(save.infiniteBestScore || 0).toLocaleString()}점` },
      { label: '최대 연속 손님', value: `${save.infiniteMaxStreak || 0}명` }
    ];

    const cardW = 420;
    const cardH = 128;
    const gapX = 32;
    const gapY = 24;
    const startX = (CERT_W - (cardW * 2 + gapX)) / 2;
    const startY = 776;

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      ctx.fillStyle = '#F6F3EC';
      roundRectPath(ctx, x, y, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(22, 42, 56, 0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#6C7E8A';
      ctx.font = `600 21px ${FONT_STACK}`;
      ctx.fillText(st.label, x + 28, y + 44);

      ctx.fillStyle = '#162A38';
      ctx.font = `700 38px ${FONT_STACK}`;
      ctx.fillText(st.value, x + 28, y + 96);
    });

    // Secondary summary strip
    const stripY = startY + cardH * 2 + gapY + 24;
    ctx.fillStyle = '#162A38';
    roundRectPath(ctx, startX, stripY, cardW * 2 + gapX, 66, 12);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFDF9';
    ctx.font = `600 22px ${FONT_STACK}`;
    ctx.fillText(
      `누적 응대 손님 ${save.totalCustomersServed || 0}명   ·   평균 작업 정밀도 ${avgAcc}%`,
      CERT_W / 2,
      stripY + 41
    );

    // Date & Signature Footer
    const now = new Date();
    const dateStr = `${now.getFullYear()}년 ${String(now.getMonth() + 1).padStart(2, '0')}월 ${String(now.getDate()).padStart(2, '0')}일`;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#445866';
    ctx.font = `500 22px ${FONT_STACK}`;
    ctx.fillText(`발급일자: ${dateStr}`, startX, 1192);
    ctx.fillStyle = '#162A38';
    ctx.font = `700 28px ${SERIF_STACK}`;
    ctx.fillText('맑은눈 안경원 마이스터 위원회', startX, 1236);

    // Official Red Seal
    drawRedSeal(ctx, CERT_W - startX - 68, 1200);
  }

  function downloadCertificatePng(canvas) {
    const link = document.createElement('a');
    link.download = 'optician-meister-certificate.png';
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  global.OpticianCertificate = {
    CERT_W,
    CERT_H,
    computeRank,
    renderCertificate,
    downloadCertificatePng
  };
})(window);
