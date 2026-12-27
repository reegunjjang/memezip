/* 1~25 초고속 숫자 터치 - 1080×1350 '독수리 눈 인증서' PNG 생성기 */
(function (global) {
  'use strict';

  const WIDTH = 1080;
  const HEIGHT = 1350;
  const FONT_FAMILY = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "Pretendard", sans-serif';

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function wrapKoreanText(ctx, text, maxWidth) {
    const words = String(text || '').split(' ');
    const lines = [];
    let current = '';
    for (let i = 0; i < words.length; i++) {
      const candidate = current ? current + ' ' + words[i] : words[i];
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawEagleEyeEmblem(ctx, cx, cy, scale, accentColor, badgeColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // 외곽 날개 셰브런
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 96, -12);
      ctx.lineTo(side * 128, -26);
      ctx.moveTo(side * 102, 4);
      ctx.lineTo(side * 138, 0);
      ctx.moveTo(side * 94, 20);
      ctx.lineTo(side * 124, 26);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 정밀 조준선 원
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 눈 윤곽 (매서운 독수리 눈 형태)
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-88, 2);
    ctx.bezierCurveTo(-48, -54, 48, -54, 88, 2);
    ctx.bezierCurveTo(48, 52, -48, 52, -88, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 홍채 그라데이션
    const irisGrad = ctx.createRadialGradient(0, -4, 4, 0, 0, 34);
    irisGrad.addColorStop(0, '#fde047');
    irisGrad.addColorStop(0.55, badgeColor);
    irisGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(0, 2, 31, 0, Math.PI * 2);
    ctx.fill();

    // 홍채 링
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, 31, 0, Math.PI * 2);
    ctx.stroke();

    // 동공
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 2, 14, 0, Math.PI * 2);
    ctx.fill();

    // 반짝임 하이라이트
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-11, -9, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10, 10, 3, 0, Math.PI * 2);
    ctx.fill();

    // 눈썹 엣지 라인
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-94, -10);
    ctx.quadraticCurveTo(0, -68, 94, -10);
    ctx.stroke();

    ctx.restore();
  }

  function drawOfficialStamp(ctx, cx, cy, color, dateStr) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.18);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.86;

    // 바깥 원
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();

    // 안쪽 원
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 15px ' + FONT_FAMILY;
    ctx.fillText('MEMEZIP', 0, -24);

    ctx.font = '900 24px ' + FONT_FAMILY;
    ctx.fillText('공식인증', 0, 1);

    ctx.font = '700 13px ' + FONT_FAMILY;
    ctx.fillText(dateStr, 0, 26);

    ctx.restore();
  }

  function renderCertificate(canvas, payload) {
    const target = canvas || document.createElement('canvas');
    target.width = WIDTH;
    target.height = HEIGHT;
    const ctx = target.getContext('2d');

    const {
      mode,
      tier,
      nickname,
      totalMs,
      pureMs,
      mistakes,
      bestMs,
      isNewBest,
      splits,
      accuracy,
      avgPerTileMs,
      dateStr,
    } = payload;

    const accent = mode.accent;
    const tierBadge = tier.badge;

    // 배경: 따뜻한 아이보리 인증서 용지 + 미세 그라데이션
    const bgGrad = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    bgGrad.addColorStop(0, '#fffdf7');
    bgGrad.addColorStop(0.5, '#f8fafc');
    bgGrad.addColorStop(1, '#eef2ff');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 은은한 방사형 워터마크
    ctx.save();
    ctx.translate(WIDTH / 2, 430);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.045;
    ctx.lineWidth = 2;
    for (let r = 120; r <= 520; r += 80) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 90, Math.sin(ang) * 90);
      ctx.lineTo(Math.cos(ang) * 560, Math.sin(ang) * 560);
      ctx.stroke();
    }
    ctx.restore();

    // 외곽 이중 프레임
    roundRectPath(ctx, 36, 36, WIDTH - 72, HEIGHT - 72, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    roundRectPath(ctx, 56, 56, WIDTH - 112, HEIGHT - 112, 24);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = accent;
    ctx.stroke();

    // 코너 장식 브래킷
    ctx.strokeStyle = tierBadge;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const corners = [
      [56, 56, 1, 1],
      [WIDTH - 56, 56, -1, 1],
      [56, HEIGHT - 56, 1, -1],
      [WIDTH - 56, HEIGHT - 56, -1, -1],
    ];
    corners.forEach(([x, y, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * 28, y + dy * 58);
      ctx.lineTo(x + dx * 28, y + dy * 28);
      ctx.lineTo(x + dx * 58, y + dy * 28);
      ctx.stroke();
    });

    // 상단 인증 번호 헤더
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const serial = 'NO. MZ-' + dateStr.replace(/\./g, '') + '-' + String(Math.floor(totalMs) % 9000 + 1000);
    ctx.fillStyle = '#64748b';
    ctx.font = '700 22px ' + FONT_FAMILY;
    ctx.fillText('MEMEZIP OPTICAL LAB  ·  ' + serial, WIDTH / 2, 118);

    // 모드 알약 배지
    const pillW = 240;
    const pillH = 48;
    roundRectPath(ctx, WIDTH / 2 - pillW / 2, 146, pillW, pillH, 24);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px ' + FONT_FAMILY;
    ctx.fillText(mode.label + ' 부문', WIDTH / 2, 170);

    // 메인 타이틀
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 72px ' + FONT_FAMILY;
    ctx.fillText('독수리 눈 인증서', WIDTH / 2, 260);

    // 서브 카피
    ctx.fillStyle = '#475569';
    ctx.font = '600 26px ' + FONT_FAMILY;
    ctx.fillText('초고속 1~' + mode.max + ' 숫자 스캔 능력 공식 감정 결과', WIDTH / 2, 318);

    // 독수리 눈 벡터 엠블럼
    drawEagleEyeEmblem(ctx, WIDTH / 2, 424, 1.08, accent, tierBadge);

    // 성명 / 닉네임 라인
    ctx.fillStyle = '#64748b';
    ctx.font = '700 24px ' + FONT_FAMILY;
    ctx.fillText('수 여 자', WIDTH / 2, 528);

    const safeName = (nickname && nickname.trim()) ? nickname.trim().slice(0, 14) : '무명 독수리';
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 44px ' + FONT_FAMILY;
    ctx.fillText(safeName, WIDTH / 2, 578);

    // 밑줄
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(300, 614);
    ctx.lineTo(780, 614);
    ctx.stroke();

    // 기록 메인 박스
    const boxX = 104;
    const boxY = 648;
    const boxW = WIDTH - 208;
    const boxH = 264;
    roundRectPath(ctx, boxX, boxY, boxW, boxH, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = tier.border;
    ctx.stroke();

    // 티어 배지 (박스 상단 걸쳐서 배치)
    const tierPillText = tier.code + ' 등급 · ' + tier.name;
    ctx.font = '900 28px ' + FONT_FAMILY;
    const tierPillW = Math.max(320, ctx.measureText(tierPillText).width + 64);
    roundRectPath(ctx, WIDTH / 2 - tierPillW / 2, boxY - 26, tierPillW, 54, 27);
    ctx.fillStyle = tierBadge;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(tierPillText, WIDTH / 2, boxY + 1);

    // 대형 기록 숫자
    const timeText = global.SpeedTiers.formatTime(totalMs);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 124px ' + FONT_FAMILY;
    ctx.fillText(timeText + '초', WIDTH / 2, boxY + 128);

    // 신기록/순수기록 라인
    const subParts = [];
    if (isNewBest) subParts.push('★ 개인 신기록 갱신');
    subParts.push('예상 상위 ' + tier.estPercent + '%');
    if (mistakes > 0) {
      subParts.push('순수 ' + global.SpeedTiers.formatTime(pureMs) + '초 + 페널티');
    }
    ctx.fillStyle = isNewBest ? '#d97706' : '#475569';
    ctx.font = '800 25px ' + FONT_FAMILY;
    ctx.fillText(subParts.join('  ·  '), WIDTH / 2, boxY + 214);

    // 코멘트 문구
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 25px ' + FONT_FAMILY;
    const commentLines = wrapKoreanText(ctx, '“' + tier.comment + '”', 820);
    commentLines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, WIDTH / 2, 960 + idx * 36);
    });

    // 4칸 상세 스탯
    const statY = 1008;
    const statH = 98;
    const gap = 16;
    const cardW = (boxW - gap * 3) / 4;
    const stats = [
      { label: '최고 기록', value: global.SpeedTiers.formatTime(bestMs) + '초' },
      { label: '평균 속도', value: global.SpeedTiers.formatTime(avgPerTileMs) + '초/개' },
      { label: '정확도', value: accuracy + '%' },
      { label: '오타 횟수', value: mistakes + '회' },
    ];
    stats.forEach((st, i) => {
      const sx = boxX + i * (cardW + gap);
      roundRectPath(ctx, sx, statY, cardW, statH, 18);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#e2e8f0';
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = '700 20px ' + FONT_FAMILY;
      ctx.fillText(st.label, sx + cardW / 2, statY + 31);

      ctx.fillStyle = '#0f172a';
      ctx.font = '900 29px ' + FONT_FAMILY;
      ctx.fillText(st.value, sx + cardW / 2, statY + 67);
    });

    // 구간별 페이스 바 차트
    if (Array.isArray(splits) && splits.length > 0) {
      const chartX = boxX;
      const chartY = 1134;
      const chartW = 630;
      const maxSplit = Math.max(1, ...splits.map((s) => s.ms));

      ctx.textAlign = 'left';
      ctx.fillStyle = '#475569';
      ctx.font = '800 18px ' + FONT_FAMILY;
      ctx.fillText('구간별 스캔 속도 (초)', chartX, chartY);

      const barGap = 12;
      const barW = (chartW - barGap * (splits.length - 1)) / splits.length;
      splits.forEach((s, i) => {
        const bx = chartX + i * (barW + barGap);
        const maxBarH = 44;
        const bh = Math.max(10, Math.round((s.ms / maxSplit) * maxBarH));
        const by = chartY + 18 + (maxBarH - bh);

        roundRectPath(ctx, bx, by, barW, bh, 8);
        ctx.fillStyle = s.isFastest ? accent : '#cbd5e1';
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.fillStyle = s.isFastest ? accent : '#334155';
        ctx.font = '800 17px ' + FONT_FAMILY;
        ctx.fillText(global.SpeedTiers.formatTime(s.ms) + 's', bx + barW / 2, chartY + 79);

        ctx.fillStyle = '#64748b';
        ctx.font = '600 15px ' + FONT_FAMILY;
        ctx.fillText(s.label, bx + barW / 2, chartY + 100);
      });
    }

    // 공식 인증 도장
    drawOfficialStamp(ctx, 886, 1178, '#dc2626', dateStr);

    // 푸터 (내부 프레임 안쪽에 여유 있게 배치)
    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = '700 19px ' + FONT_FAMILY;
    ctx.fillText('발급일 ' + dateStr + '  ·  밈집(memezip.me)  ·  1~25 초고속 숫자 터치', WIDTH / 2, 1266);

    return target;
  }

  function downloadCertificate(payload, filename) {
    const canvas = renderCertificate(null, payload);
    const safeName = filename || 'eagle-eye-certificate-' + payload.mode.id + '-' + global.SpeedTiers.formatTime(payload.totalMs) + 's.png';

    return new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (!blob) {
            resolve({ ok: false, filename: safeName });
            return;
          }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = safeName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          resolve({ ok: true, filename: safeName, size: blob.size });
        }, 'image/png');
      } else {
        const dataUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = safeName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        resolve({ ok: true, filename: safeName, size: dataUrl.length });
      }
    });
  }

  global.SpeedCard = {
    WIDTH,
    HEIGHT,
    renderCertificate,
    downloadCertificate,
  };
})(window);
