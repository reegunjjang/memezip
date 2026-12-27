/**
 * 1080×1350 '하차벨 장인 인증서' PNG 생성기 (Pure Canvas 2D)
 */
(function (global) {
  const FONT = '"Pretendard", "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const MONO = '"Noto Sans Mono CJK KR", ui-monospace, Menlo, monospace';

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function makeSerial(summary) {
    const base = Math.abs(
      (summary.totalScore * 31) +
      ((summary.avgMs || 999) * 17) +
      (summary.goldenCount * 1031)
    ) % 900000 + 100000;
    const modeTag = summary.mode === 'rush' ? 'RSH' : 'NRM';
    return `MZ777-${modeTag}-${base}`;
  }

  function drawOfficialSeal(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.18);

    ctx.strokeStyle = 'rgba(185, 28, 28, 0.88)';
    ctx.fillStyle = 'rgba(220, 38, 38, 0.08)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r - 11, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(185, 28, 28, 0.9)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillText('777번 공식', 0, -28);
    ctx.font = `900 32px ${FONT}`;
    ctx.fillText('하차벨', 0, 4);
    ctx.font = `900 26px ${FONT}`;
    ctx.fillText('인 증', 0, 38);
    ctx.restore();
  }

  function drawBusIcon(ctx, x, y, w, h) {
    ctx.save();
    ctx.translate(x, y);
    roundRect(ctx, 0, 0, w, h, 14);
    ctx.fillStyle = '#15803d';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    // 창문
    roundRect(ctx, 10, 10, w - 20, h * 0.42, 7);
    ctx.fillStyle = '#dcfce7';
    ctx.fill();

    // 노선 번호
    ctx.fillStyle = '#14532d';
    ctx.font = `900 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('777', w / 2, 10 + h * 0.21 + 1);

    // 헤드라이트
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(16, h - 14, 6, 0, Math.PI * 2);
    ctx.arc(w - 16, h - 14, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawStopBellBadge(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    // 노란 베젤
    roundRect(ctx, -64, -36, 128, 72, 18);
    ctx.fillStyle = '#eab308';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#a16207';
    ctx.stroke();

    // 빨간 버튼
    roundRect(ctx, -52, -26, 104, 52, 12);
    const grad = ctx.createLinearGradient(0, -26, 0, 26);
    grad.addColorStop(0, '#f87171');
    grad.addColorStop(1, '#dc2626');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STOP', 0, 1);
    ctx.restore();
  }

  function generateCertificateCanvas(canvas, summary) {
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // 1. 바깥 배경 (딥 그린 버스 감성)
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#0f3d2e');
    bgGrad.addColorStop(0.5, '#14532d');
    bgGrad.addColorStop(1, '#09241b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 은은한 도트 패턴
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    for (let y = 24; y < H; y += 36) {
      for (let x = 24; x < W; x += 36) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. 인증서 본체 종이 카드
    const pad = 48;
    roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 34);
    const paperGrad = ctx.createLinearGradient(0, pad, 0, H - pad);
    paperGrad.addColorStop(0, '#fffdf4');
    paperGrad.addColorStop(1, '#fef9e7');
    ctx.fillStyle = paperGrad;
    ctx.fill();

    // 이중 금색/초록 테두리
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#d97706';
    ctx.stroke();

    roundRect(ctx, pad + 22, pad + 22, W - (pad + 22) * 2, H - (pad + 22) * 2, 22);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#15803d';
    ctx.stroke();

    // 상단 초록 리본 헤더
    roundRect(ctx, 110, 96, W - 220, 74, 37);
    ctx.fillStyle = '#14532d';
    ctx.fill();
    drawBusIcon(ctx, 128, 108, 66, 50);

    ctx.fillStyle = '#fef08a';
    ctx.font = `900 28px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('777번 초록달빛버스 타이밍 검증위원회', W / 2 + 26, 134);

    // 3. 인증서 메인 타이틀
    ctx.fillStyle = '#0f172a';
    ctx.font = `900 68px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('하차벨 장인 인증서', W / 2, 250);

    // 장식 STOP 벨 배지
    drawStopBellBadge(ctx, W / 2, 326);

    // 발급 대상 / 날짜
    const nick = (summary.nickname || '무명 승객').trim() || '무명 승객';
    const modeLabel = summary.mode === 'rush' ? '막차 러시(고수)' : '출근길(보통)';
    const dateStr = summary.dateStr || new Date().toLocaleDateString('ko-KR');

    ctx.fillStyle = '#475569';
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText(`성명:  ${nick}   |   코스: ${modeLabel}   |   ${dateStr}`, W / 2, 408);

    // 4. 등급 + 히어로 기록 카드
    roundRect(ctx, 104, 444, W - 208, 210, 26);
    const heroGrad = ctx.createLinearGradient(104, 444, W - 104, 654);
    heroGrad.addColorStop(0, '#14532d');
    heroGrad.addColorStop(1, '#166534');
    ctx.fillStyle = heroGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    // 등급 원형 엠블럼
    ctx.save();
    ctx.beginPath();
    ctx.arc(218, 549, 72, 0, Math.PI * 2);
    const medalGrad = ctx.createLinearGradient(150, 480, 286, 618);
    medalGrad.addColorStop(0, '#fef08a');
    medalGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = medalGrad;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#7f1d1d';
    ctx.font = `900 58px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(summary.rank, 218, 552);
    ctx.restore();

    // 등급 제목 & 점수
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fef08a';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText('공식 판정 등급', 322, 495);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 46px ${FONT}`;
    ctx.fillText(summary.rankTitle, 322, 548);

    ctx.fillStyle = '#bbf7d0';
    ctx.font = `800 26px ${MONO}`;
    const avgTxt = summary.avgMs !== null ? `${summary.avgMs}ms` : '기록없음';
    ctx.fillText(`총점 ${summary.totalScore.toLocaleString()}점  ·  평균 ${avgTxt}`, 322, 606);

    // 5. 3개 세부 지표 박스
    const boxY = 684;
    const boxH = 118;
    const gap = 22;
    const boxW = (W - 208 - gap * 2) / 3;
    const stats = [
      { label: '최단 반응속도', val: summary.fastestMs !== null ? `${summary.fastestMs}ms` : '-', color: '#0f172a' },
      { label: '황금 0.1초 적중', val: `${summary.goldenCount} / 5회`, color: '#b45309' },
      { label: '최고 선빵 기록', val: summary.bestLeadMs !== null ? (summary.bestLeadMs >= 0 ? `+${summary.bestLeadMs}ms` : `${summary.bestLeadMs}ms`) : '-', color: '#15803d' },
    ];

    stats.forEach((s, idx) => {
      const x = 104 + idx * (boxW + gap);
      roundRect(ctx, x, boxY, boxW, boxH, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#cbd5e1';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      ctx.font = `800 21px ${FONT}`;
      ctx.fillText(s.label, x + boxW / 2, boxY + 38);

      ctx.fillStyle = s.color;
      ctx.font = `900 34px ${MONO}`;
      ctx.fillText(s.val, x + boxW / 2, boxY + 80);
    });

    // 6. 정거장별 기록 타임라인
    const tableX = 104;
    const tableY = 832;
    const tableW = W - 208;
    const tableH = 264;
    roundRect(ctx, tableX, tableY, tableW, tableH, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#14532d';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillText('정거장별 하차벨 승부 기록', tableX + 26, tableY + 34);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('나 vs 라이벌', tableX + tableW - 26, tableY + 34);

    const rounds = summary.rounds || [];
    const maxBarMs = 600;
    rounds.forEach((r, i) => {
      const ry = tableY + 58 + i * 39;

      // 배경 줄무늬
      if (i % 2 === 1) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(tableX + 12, ry - 4, tableW - 24, 34);
      }

      // 번호 + 정류장명
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      ctx.font = `800 20px ${FONT}`;
      ctx.fillText(`${i + 1}. ${r.stop}`, tableX + 24, ry + 14);

      // 막대 비교 (내 반응)
      const barX = tableX + 310;
      const barW = 240;
      roundRect(ctx, barX, ry + 4, barW, 18, 9);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();

      if (r.playerMs !== null) {
        const pw = Math.max(12, Math.min(barW, (r.playerMs / maxBarMs) * barW));
        roundRect(ctx, barX, ry + 4, pw, 18, 9);
        ctx.fillStyle = r.tier === 'golden' ? '#f59e0b' : (r.tier === 'fail' ? '#ef4444' : '#16a34a');
        ctx.fill();
      }

      // 라이벌 마커 선
      const rPos = Math.max(8, Math.min(barW - 2, (r.rivalMs / maxBarMs) * barW));
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(barX + rPos - 2, ry + 1, 4, 24);

      // 판정 + 수치
      ctx.textAlign = 'right';
      ctx.font = `800 19px ${MONO}`;
      const timeStr = r.playerMs !== null ? `${r.playerMs}ms / ${r.rivalMs}ms` : `실패 / ${r.rivalMs}ms`;
      ctx.fillStyle = '#334155';
      ctx.fillText(timeStr, tableX + tableW - 140, ry + 14);

      // 짧은 배지
      const badgeColor =
        r.tier === 'golden' ? '#b45309' :
        r.tier === 'fast' ? '#15803d' :
        r.tier === 'win' ? '#0369a1' : '#b91c1c';
      ctx.fillStyle = badgeColor;
      ctx.font = `900 19px ${FONT}`;
      ctx.fillText(r.shortLabel, tableX + tableW - 24, ry + 14);
    });

    // 7. 한줄 밈 총평 + 직인
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e293b';
    ctx.font = `800 24px ${FONT}`;
    const quip = summary.quip || '오늘도 777번 버스에서 전설을 썼습니다.';
    // 긴 문장은 2줄 자동 줄바꿈
    const maxQuipWidth = 650;
    const words = quip.split(' ');
    let line = '';
    let qy = 1152;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxQuipWidth && line) {
        ctx.fillText(`“${line}`, 108, qy);
        line = words[i];
        qy += 34;
      } else {
        line = test;
      }
    }
    if (qy === 1152) {
      ctx.fillText(`“${line}”`, 108, qy);
    } else {
      ctx.fillText(`${line}”`, 108, qy);
    }

    drawOfficialSeal(ctx, W - 190, 1170, 74);

    // 8. 하단 푸터 + 일련번호
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(104, 1236);
    ctx.lineTo(W - 104, 1236);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.font = `700 20px ${MONO}`;
    ctx.fillText(`NO. ${makeSerial(summary)}`, 108, 1268);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#15803d';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillText('memezip.me · 밈집 사이드 게임', W - 108, 1268);

    return canvas;
  }

  global.BusCert = { generateCertificateCanvas };
})(window);
