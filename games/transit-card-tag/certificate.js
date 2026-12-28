/* 1080×1350 Certificate PNG Generator for 「지하철 개찰구 교통카드 0.1초 태그 러시」 */
(function () {
  'use strict';

  const FONT_STACK = "'Noto Sans CJK KR', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Pretendard', sans-serif";

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function getRankInfo(score, passed) {
    if (score >= 4200 || passed >= 28) {
      return {
        grade: 'S+',
        title: '환승의 신 · 0.1초 전설',
        subtitle: '뒤에 줄 선 시민들이 박수갈채를 보냈습니다.',
        badgeColor: '#059669',
        accent: '#10b981',
        stampText: '초고속통과'
      };
    }
    if (score >= 2800 || passed >= 20) {
      return {
        grade: 'S',
        title: '출근길 개찰구 스피드왕',
        subtitle: '막힘없는 무정차 태그로 8시 47분 열차 탑승 성공!',
        badgeColor: '#0284c7',
        accent: '#0ea5e9',
        stampText: '우수통과'
      };
    }
    if (score >= 1800 || passed >= 14) {
      return {
        grade: 'A',
        title: '지갑 스캔 프로 직장인',
        subtitle: '사원증과 도서관증의 함정을 가볍게 돌파했습니다.',
        badgeColor: '#d97706',
        accent: '#f59e0b',
        stampText: '통과인증'
      };
    }
    if (score >= 900 || passed >= 8) {
      return {
        grade: 'B',
        title: '분주한 환승러',
        subtitle: '가끔 삐빅 소리가 났지만 무사히 출근했습니다.',
        badgeColor: '#7c3aed',
        accent: '#8b5cf6',
        stampText: '무사출근'
      };
    }
    return {
      grade: 'C',
      title: '삐빅 알람 메이커',
      subtitle: '내일 아침엔 교통카드를 미리 꺼내두고 나가세요.',
      badgeColor: '#dc2626',
      accent: '#ef4444',
      stampText: '재도전권장'
    };
  }

  function renderCertificateCanvas(stats) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const rank = stats.rank || getRankInfo(stats.score, stats.passed);

    // Cream certificate paper background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#f8fafc');
    bgGrad.addColorStop(0.5, '#f0fdf4');
    bgGrad.addColorStop(1, '#ecfeff');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric subway line grid watermark
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.045)';
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Outer metro-line decorative double frame
    roundRect(ctx, 42, 42, W - 84, H - 84, 34);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    roundRect(ctx, 64, 64, W - 128, H - 128, 24);
    ctx.lineWidth = 4;
    ctx.strokeStyle = rank.accent;
    ctx.stroke();

    // Multi-line color ribbon at top inside frame
    const ribbonColors = ['#10b981', '#0ea5e9', '#f59e0b', '#ef4444'];
    const segW = (W - 140) / ribbonColors.length;
    ribbonColors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(70 + i * segW, 70, segW + 1, 18);
    });

    // Top issuer pill
    roundRect(ctx, W / 2 - 190, 126, 380, 50, 25);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('도시철도 출근본부 · 공식 인증', W / 2, 151);

    // Certificate main heading
    ctx.fillStyle = '#0f172a';
    ctx.font = `900 58px ${FONT_STACK}`;
    ctx.fillText('출근길 개찰구 스피드왕', W / 2, 242);

    ctx.fillStyle = rank.badgeColor;
    ctx.font = `900 48px ${FONT_STACK}`;
    ctx.fillText('인 증 서', W / 2, 306);

    // Horizontal divider with NFC dot
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(140, 356);
    ctx.lineTo(W / 2 - 46, 356);
    ctx.moveTo(W / 2 + 46, 356);
    ctx.lineTo(W - 140, 356);
    ctx.stroke();

    ctx.fillStyle = rank.accent;
    ctx.beginPath();
    ctx.arc(W / 2, 356, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 18px ${FONT_STACK}`;
    ctx.fillText('삑', W / 2, 357);

    // Grade medal circle
    const medCx = W / 2;
    const medCy = 492;
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.beginPath();
    ctx.arc(medCx, medCy, 96, 0, Math.PI * 2);
    ctx.fillStyle = rank.badgeColor;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(medCx, medCy, 82, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.fillText('최종 등급', medCx, medCy - 40);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 76px ${FONT_STACK}`;
    ctx.fillText(rank.grade, medCx, medCy + 16);

    // Earned title & citation
    ctx.fillStyle = '#0f172a';
    ctx.font = `900 40px ${FONT_STACK}`;
    ctx.fillText(rank.title, W / 2, 646);

    ctx.fillStyle = '#475569';
    ctx.font = `500 27px ${FONT_STACK}`;
    ctx.fillText(rank.subtitle, W / 2, 696);

    // Stats grid box
    const gx = 106;
    const gy = 744;
    const gw = W - 212;
    const gh = 304;
    roundRect(ctx, gx, gy, gw, gh, 26);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    const fastestText = stats.fastestMs && stats.fastestMs < 99999
      ? `${(stats.fastestMs / 1000).toFixed(2)}초`
      : '-';

    const cells = [
      { label: '최종 점수', value: `${stats.score.toLocaleString()}점`, color: '#34d399' },
      { label: '개찰구 통과', value: `${stats.passed}회`, color: '#38bdf8' },
      { label: '최고 연속 콤보', value: `${stats.maxCombo}x`, color: '#fbbf24' },
      { label: '최단 태그 속도', value: fastestText, color: '#f8fafc' },
      { label: '돌발 상황 해결', value: `${stats.eventsCleared}회`, color: '#a78bfa' },
      { label: '삐빅 실수 횟수', value: `${stats.mistakes}회`, color: '#fb7185' }
    ];

    const colW = gw / 3;
    const rowH = gh / 2;
    cells.forEach((cell, idx) => {
      const c = idx % 3;
      const r = Math.floor(idx / 3);
      const cx = gx + c * colW + colW / 2;
      const cy = gy + r * rowH + rowH / 2;

      if (c > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx + c * colW, gy + 24);
        ctx.lineTo(gx + c * colW, gy + gh - 24);
        ctx.stroke();
      }
      if (r === 1) {
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx + 24, gy + rowH);
        ctx.lineTo(gx + gw - 24, gy + rowH);
        ctx.stroke();
      }

      ctx.fillStyle = '#94a3b8';
      ctx.font = `600 22px ${FONT_STACK}`;
      ctx.fillText(cell.label, cx, cy - 28);

      ctx.fillStyle = cell.color;
      ctx.font = `900 40px ${FONT_STACK}`;
      ctx.fillText(cell.value, cx, cy + 22);
    });

    // Citation paragraph
    ctx.fillStyle = '#334155';
    ctx.font = `600 25px ${FONT_STACK}`;
    ctx.fillText('위 시민은 「지하철 개찰구 교통카드 0.1초 태그 러시」에서', W / 2, 1094);
    ctx.fillText('인파의 압박을 이겨내고 탁월한 카드 선별 능력을 증명하였기에', W / 2, 1130);
    ctx.fillText('이 인증서를 수여합니다.', W / 2, 1166);

    // Date & best record footer
    const now = new Date();
    const dateStr = `${now.getFullYear()}년 ${String(now.getMonth() + 1).padStart(2, '0')}월 ${String(now.getDate()).padStart(2, '0')}일`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.fillText(`발급일: ${dateStr}`, 108, 1218);

    ctx.fillStyle = '#0f172a';
    ctx.font = `900 22px ${FONT_STACK}`;
    ctx.fillText(`최고 기록: ${stats.bestScore.toLocaleString()}점`, 108, 1252);

    // Official red stamp (slightly tilted)
    ctx.save();
    ctx.translate(894, 1206);
    ctx.rotate(-0.14);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 49, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.textAlign = 'center';
    ctx.font = `900 21px ${FONT_STACK}`;
    ctx.fillText('개찰구', 0, -17);
    ctx.font = `900 17px ${FONT_STACK}`;
    ctx.fillText(rank.stampText, 0, 9);
    ctx.font = `800 15px ${FONT_STACK}`;
    ctx.fillText('인증', 0, 30);
    ctx.restore();

    // Watermark centered cleanly above bottom frame
    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = `700 19px ${FONT_STACK}`;
    ctx.fillText('memezip.me · 밈집 사이드 아케이드', W / 2 + 40, 1252);

    return canvas;
  }

  function downloadCertificate(stats) {
    const canvas = renderCertificateCanvas(stats);
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `transit-card-certificate-${stats.score}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return { canvas, dataUrl, width: canvas.width, height: canvas.height };
  }

  window.TransitCertificate = {
    getRankInfo,
    renderCertificateCanvas,
    downloadCertificate
  };
})();
