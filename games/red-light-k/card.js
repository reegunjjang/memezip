'use strict';
/* 1080×1350 생존 기록증 */
const Card = (() => {
  const RANKS = [
    [0, '출발선 지박령', '한 발짝이 천 리였다'],
    [10, '눈치 새싹', '아직 손가락이 순진하다'],
    [25, '동네 얼음왕', '골목에선 좀 먹힌다'],
    [45, '무궁화 닌자', '술래가 눈을 비비기 시작했다'],
    [70, '그림자 보행자', '움직였다는 증거가 없다'],
    [110, '전설의 1초 멈춤러', '술래가 전학을 고민 중']
  ];
  const rank = m => RANKS.filter(r => m >= r[0]).pop();

  function make(r) {
    const cv = document.createElement('canvas');
    cv.width = 1080; cv.height = 1350;
    const c = cv.getContext('2d'), D = Draw, [, title, line] = rank(r.meters);
    c.fillStyle = '#fff6e6'; c.fillRect(0, 0, 1080, 1350);
    c.strokeStyle = '#d5477f'; c.lineWidth = 14; c.strokeRect(36, 36, 1008, 1278);
    c.lineWidth = 3; c.strokeRect(58, 58, 964, 1234);
    [[92, 92], [988, 92], [92, 1258], [988, 1258]].forEach(p => D.flower(c, p[0], p[1], 46));
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const t = (s, y, px, color, x = 540, w = 800) => { c.font = D.font(px, w); c.fillStyle = color; c.fillText(s, x, y, 900); };
    t('무궁화 꽃이 피었습니다', 156, 44, '#a82a5d');
    t('생 존 기 록 증', 268, 92, '#1b1538');
    t(r.cause, 334, 34, '#6b6486', 540, 600);
    t(`${r.meters.toFixed(1)}m`, 540, 190, '#d5477f');
    t(title, 650, 72, '#1b1538');
    t(`“${line}”`, 712, 34, '#6b6486', 540, 600);
    D.rr(c, 100, 758, 880, 226, 30, '#ffffff');
    const cols = [[`${r.rounds}판`, '술래 터치'], [r.shave === null ? '없음' : `${(r.shave / 1000).toFixed(2)}초`, '가장 아슬한 멈춤'], [`${r.fakes}회`, '페이크 버티기']];
    cols.forEach((v, i) => { const x = 246 + i * 294; t(v[0], 870, 60, '#1b1538', x); t(v[1], 934, 30, '#6b6486', x, 600); });
    D.seeker(c, 330, 1210, 0.8, 1, true);
    D.runner(c, 560, 1210, 1.05, 0, false, '#2fbf8f', !r.timeout);
    c.save(); c.translate(822, 1104); c.rotate(-0.2);
    c.strokeStyle = '#d5173f'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 96, 0, Math.PI * 2); c.stroke();
    t(r.timeout ? '시간' : '딱', -8, 52, '#d5173f', 0); t(r.timeout ? '초과' : '걸림', 52, 52, '#d5173f', 0);
    c.restore();
    t(`${r.date} 발급 · memezip.me`, 1266, 30, '#6b6486', 540, 600);
    return cv;
  }
  return { make, rank };
})();
