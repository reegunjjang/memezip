// certificate.js — 1080×1350 전설의 동네 사서 인증서 PNG 생성기 (순수 Canvas 2D)

(function (global) {
  'use strict';

  const CERT_WIDTH = 1080;
  const CERT_HEIGHT = 1350;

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

  function evaluateRank(stats) {
    const totalStars = stats.totalStars || 0;
    const bestScore = Math.max(stats.endlessBestScore || 0, stats.sessionScore || 0);
    const maxCombo = Math.max(stats.endlessBestCombo || 0, stats.sessionCombo || 0);

    if (totalStars >= 25 || bestScore >= 6000) {
      return {
        grade: 'S+',
        title: '전설의 동네 사서',
        subtitle: '반납함 폭주마저 3초 컷으로 잠재우는 도서관의 수호신',
        color: '#B83326',
      };
    }
    if (totalStars >= 16 || bestScore >= 3500 || maxCombo >= 20) {
      return {
        grade: 'S',
        title: '수석 반납 분류 장인',
        subtitle: '눈 감고도 KDC 청구기호를 외우는 동네 도서관 에이스',
        color: '#C87D1B',
      };
    }
    if (totalStars >= 8 || bestScore >= 1800 || maxCombo >= 10) {
      return {
        grade: 'A',
        title: '열람실 평화 수호자',
        subtitle: '연체 스탬프와 "쉿!" 한 방으로 열람실을 지키는 정예 사서',
        color: '#1E7A6D',
      };
    }
    if (totalStars >= 3 || bestScore >= 600) {
      return {
        grade: 'B',
        title: '성실한 동네 정사서',
        subtitle: '오늘도 땀 흘려 서가를 지키는 든든한 도서관 지킴이',
        color: '#38547A',
      };
    }
    return {
      grade: 'C',
      title: '새내기 반납 요원',
      subtitle: '반납 도서 3초 분류 대작전에 첫 발을 내디딘 신입 사서',
      color: '#5C5449',
    };
  }

  function renderCertificate(canvas, stats, playerName) {
    canvas.width = CERT_WIDTH;
    canvas.height = CERT_HEIGHT;
    const ctx = canvas.getContext('2d');
    const rank = evaluateRank(stats);
    const displayName = (playerName || '').trim() || '동네 수석 사서';

    // 1. 고급 한지/상장 배경
    const bgGrad = ctx.createLinearGradient(0, 0, CERT_WIDTH, CERT_HEIGHT);
    bgGrad.addColorStop(0, '#FCF8EE');
    bgGrad.addColorStop(0.5, '#F6EFE0');
    bgGrad.addColorStop(1, '#EFE4CD');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CERT_WIDTH, CERT_HEIGHT);

    // 미세한 대각선 워터마크 패턴
    ctx.save();
    ctx.strokeStyle = 'rgba(28, 59, 46, 0.045)';
    ctx.lineWidth = 2;
    for (let i = -CERT_HEIGHT; i < CERT_WIDTH + CERT_HEIGHT; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - CERT_HEIGHT * 0.4, CERT_HEIGHT);
      ctx.stroke();
    }
    ctx.restore();

    // 2. 이중 상장 테두리 (딥 그린 + 브라스 골드)
    ctx.strokeStyle = '#1C3B2E';
    ctx.lineWidth = 18;
    ctx.strokeRect(36, 36, CERT_WIDTH - 72, CERT_HEIGHT - 72);

    ctx.strokeStyle = '#C88A28';
    ctx.lineWidth = 4;
    ctx.strokeRect(62, 62, CERT_WIDTH - 124, CERT_HEIGHT - 124);

    ctx.strokeStyle = 'rgba(28, 59, 46, 0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(74, 74, CERT_WIDTH - 148, CERT_HEIGHT - 148);

    // 네 모서리 장식 코너
    const corners = [
      [74, 74, 1, 1],
      [CERT_WIDTH - 74, 74, -1, 1],
      [74, CERT_HEIGHT - 74, 1, -1],
      [CERT_WIDTH - 74, CERT_HEIGHT - 74, -1, -1],
    ];
    ctx.strokeStyle = '#C88A28';
    ctx.lineWidth = 5;
    corners.forEach(function (c) {
      const [cx, cy, sx, sy] = c;
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * 42);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * 42, cy);
      ctx.stroke();
    });

    // 3. 상단 공식 엠블럼 & 문서 번호
    ctx.fillStyle = '#1C3B2E';
    roundRect(ctx, 315, 114, 450, 52, 26);
    ctx.fill();

    ctx.fillStyle = '#FBF7EE';
    ctx.font = '700 22px "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('동네 도서관 반납관리본부 공식 발급', CERT_WIDTH / 2, 148);

    // 4. 메인 타이틀
    ctx.fillStyle = '#1A2F26';
    ctx.font = '900 66px "Noto Serif CJK KR", "Batang", Georgia, serif';
    ctx.fillText('전설의 동네 사서 인증서', CERT_WIDTH / 2, 256);

    ctx.fillStyle = '#6A5D4D';
    ctx.font = '600 26px "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText('동네 도서관 사서: 반납 도서 3초 분류 대작전', CERT_WIDTH / 2, 304);

    // 황금 구분선
    ctx.strokeStyle = '#C88A28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(190, 342);
    ctx.lineTo(CERT_WIDTH - 190, 342);
    ctx.stroke();

    // 5. 수여자 이름 + 등급 배지 카드
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#D8CCB4';
    ctx.lineWidth = 3;
    roundRect(ctx, 120, 380, CERT_WIDTH - 240, 236, 24);
    ctx.fill();
    ctx.stroke();

    // 등급 원형 인장 (우측)
    const badgeX = 830;
    const badgeY = 498;
    ctx.save();
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 82, 0, Math.PI * 2);
    ctx.fillStyle = rank.color;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#F7E3B5';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 70, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.stroke();

    ctx.fillStyle = '#FFFDF8';
    ctx.font = '900 58px "Noto Sans CJK KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(rank.grade, badgeX, badgeY + 12);
    ctx.font = '700 18px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('사서 등급', badgeX, badgeY + 42);
    ctx.restore();

    // 좌측 이름 & 칭호
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7A6C5B';
    ctx.font = '700 22px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('수여자 성명', 165, 434);

    ctx.fillStyle = '#1A2F26';
    ctx.font = '900 52px "Noto Serif CJK KR", serif';
    ctx.fillText(displayName.slice(0, 12), 165, 498);

    ctx.fillStyle = rank.color;
    ctx.font = '800 30px "Noto Sans CJK KR", sans-serif';
    ctx.fillText('칭호 · ' + rank.title, 165, 550);

    ctx.fillStyle = '#575046';
    ctx.font = '500 20px "Noto Sans CJK KR", sans-serif';
    ctx.fillText(rank.subtitle, 165, 588);

    // 6. 공식 공적 문구
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2B2823';
    ctx.font = '600 28px "Noto Serif CJK KR", serif';
    ctx.fillText('위 사람은 시험기간과 주말 반납 폭주 속에서도', CERT_WIDTH / 2, 682);
    ctx.fillText('흔들리지 않는 눈썰미와 3초 분류 신공으로 연체·훼손·소음을 제압하여', CERT_WIDTH / 2, 726);
    ctx.fillText('우리 동네 도서관의 평화를 수호하였기에 이 인증서를 수여합니다.', CERT_WIDTH / 2, 770);

    // 7. 4대 공식 기록 카드 그리드 (2×2)
    const cards = [
      {
        label: '캠페인 별 획득',
        value: '★ ' + (stats.totalStars || 0) + ' / 30',
        sub: '해금 스테이지 ' + (stats.unlockedStage || 1) + ' / 10',
        accent: '#C88A28',
      },
      {
        label: '최고 기록 점수',
        value: (Math.max(stats.endlessBestScore || 0, stats.sessionScore || 0)).toLocaleString() + '점',
        sub: '무한 최고 ' + (stats.endlessBestScore || 0).toLocaleString() + '점',
        accent: '#C8553D',
      },
      {
        label: '최대 연속 콤보',
        value: Math.max(stats.endlessBestCombo || 0, stats.sessionCombo || 0) + ' COMBO',
        sub: '3초 컷 성공 ' + (stats.totalFastSorts || 0) + '회',
        accent: '#1E7A6D',
      },
      {
        label: '누적 정리 · 정숙 수호',
        value: (stats.totalBooksSorted || 0) + '권',
        sub: '떠드는 이용객 "쉿!" ' + (stats.totalShushes || 0) + '회',
        accent: '#38547A',
      },
    ];

    const gridX = 120;
    const gridY = 824;
    const cardW = 406;
    const cardH = 148;
    const gap = 28;

    cards.forEach(function (card, idx) {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = gridX + col * (cardW + gap);
      const y = gridY + row * (cardH + gap);

      ctx.fillStyle = '#FFFDF8';
      ctx.strokeStyle = '#DDD2BE';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, y, cardW, cardH, 18);
      ctx.fill();
      ctx.stroke();

      // 좌측 컬러 바
      ctx.fillStyle = card.accent;
      roundRect(ctx, x + 16, y + 22, 9, cardH - 44, 4);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#6A6156';
      ctx.font = '700 22px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(card.label, x + 42, y + 48);

      ctx.fillStyle = '#1A2F26';
      ctx.font = '900 40px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(card.value, x + 42, y + 98);

      ctx.fillStyle = '#7C7266';
      ctx.font = '600 19px "Noto Sans CJK KR", sans-serif';
      ctx.fillText(card.sub, x + 42, y + 129);
    });

    // 8. 하단 발급일자 & 직인 도장
    const now = new Date();
    const dateStr =
      now.getFullYear() +
      '년 ' +
      String(now.getMonth() + 1).padStart(2, '0') +
      '월 ' +
      String(now.getDate()).padStart(2, '0') +
      '일';

    ctx.textAlign = 'center';
    ctx.fillStyle = '#4B443B';
    ctx.font = '700 26px "Noto Serif CJK KR", serif';
    ctx.fillText(dateStr, CERT_WIDTH / 2, 1188);

    ctx.fillStyle = '#1A2F26';
    ctx.font = '900 36px "Noto Serif CJK KR", serif';
    ctx.fillText('우 리 동 네 도 서 관 장', CERT_WIDTH / 2 - 42, 1244);

    // 붉은 정사각형 관인 도장
    ctx.save();
    ctx.translate(762, 1216);
    ctx.rotate(-0.08);
    ctx.strokeStyle = '#C93529';
    ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(201, 53, 41, 0.08)';
    roundRect(ctx, -46, -46, 92, 92, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C93529';
    ctx.font = '900 24px "Noto Serif CJK KR", serif';
    ctx.textAlign = 'center';
    ctx.fillText('동네', 0, -14);
    ctx.fillText('도서', 0, 12);
    ctx.fillText('관인', 0, 38);
    ctx.restore();

    return canvas;
  }

  function downloadCertificate(canvas, filename) {
    const link = document.createElement('a');
    link.download = filename || 'legendary-librarian-certificate-1080x1350.png';
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  global.LibraryCertificate = {
    WIDTH: CERT_WIDTH,
    HEIGHT: CERT_HEIGHT,
    evaluateRank: evaluateRank,
    render: renderCertificate,
    download: downloadCertificate,
  };
})(window);
