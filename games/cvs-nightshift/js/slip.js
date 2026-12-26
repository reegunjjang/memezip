/* 공유용 1080x1350 편의점 야간 시급 명세서 */
(function (root) {
  'use strict';
  const NS = root.NS, A = NS.Art, W = 1080, H = 1350, K = '#1d2233';
  const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';
  const load = (s, w, h) => new Promise((ok, no) => {
    const im = new Image(); im.onload = () => ok(im); im.onerror = no;
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace('<svg ', `<svg width="${w}" height="${h}" `));
  });
  function verdict(r) {
    const s = r.stats;
    if (r.endless) return r.night >= 8 ? ['편의점의 전설', '점장님이 가게를 물려주신답니다'] : r.night >= 5 ? ['해 뜨는 걸 잊은 자', '대타의 대타의 대타까지 뛰었다'] : r.night >= 3 ? ['대타 전문 요원', '문자 한 통에 또 나왔다'] : ['하룻밤의 추억', '내일은 꼭 쉬겠다고 다짐했다'];
    if (!r.cleared) return r.why === 'mental' ? ['멘탈 폐기 완료', '유통기한: 오늘 새벽까지'] : ['점장님 면담 예정', '열심히는 했다. 열심히는'];
    if (r.day === 10) return r.stars === 3 ? ['새벽의 지배자', '본사에서 동상을 세운다는 소문'] : ['월말 생존자', '택배 산에서 걸어 나온 사람'];
    if (r.stars === 3) return s.miss ? ['걸어다니는 포스기', '실수도 했지만 아무도 못 봤다'] : ['무결점 야간 요정', '손님들이 존댓말을 쓰기 시작했다'];
    if (s.idBlock >= 2) return ['민증 감별사', '스물한 살의 눈빛만 봐도 안다'];
    if (s.haggle >= 2) return ['50원의 수호자', '봉투값만큼은 양보하지 않았다'];
    if (s.miss >= 6) return ['그래도 출근은 했다', '출근한 게 제일 대단한 일이다'];
    return r.stars === 2 ? ['믿고 맡기는 새벽', '점장님이 드디어 이름을 외웠다'] : ['생존형 알바', '여섯 시까지 서 있었으면 됐다'];
  }
  async function draw(r) {
    if (document.fonts && document.fonts.load) await Promise.all(['80px CvsSign', '700 30px CvsUI', '500 30px CvsUI', '30px CvsLcd'].map((f) => document.fonts.load(f, '야간 시급 명세서 0123'))).catch(() => {});
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#1a2140'; x.fillRect(0, 0, W, H);
    // 뒤쪽 간판 띠와 별
    x.fillStyle = '#ffe9a8'; for (let i = 0; i < 46; i++) { const px = (i * 397) % W, py = (i * 211) % 900; x.globalAlpha = .25 + (i % 5) * .13; x.fillRect(px, py, 5, 5); } x.globalAlpha = 1;
    x.fillStyle = '#2a8f7c'; x.fillRect(0, 1130, W, 220); x.fillStyle = '#ff7355'; x.fillRect(0, 1130, W, 30); x.fillStyle = K; x.fillRect(0, 1124, W, 8);
    const face = await load(A.person(A.ALBA, r.cleared || r.endless ? (r.stars === 3 ? 'happy' : 'tired') : 'angry'), 340, 446);
    const owl = await load(A.owl('#2a8f7c'), 84, 84);
    // 종이
    const L = 90, R = 990, top = 56, bot = 1240;
    x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 40; x.shadowOffsetY = 16; x.beginPath(); x.moveTo(L, top + 14);
    for (let i = 0; i <= 30; i++) x.lineTo(L + i * 30, top + (i % 2 ? 0 : 16)); x.lineTo(R, bot);
    for (let i = 30; i >= 0; i--) x.lineTo(L + i * 30, bot + (i % 2 ? 16 : 0)); x.closePath(); x.fillStyle = '#fffdf4'; x.fill(); x.restore();
    const t = (s, px, py, f, col, al) => { x.font = f; x.fillStyle = col || K; x.textAlign = al || 'left'; x.textBaseline = 'alphabetic'; x.fillText(s, px, py); };
    const dash = (y) => { x.strokeStyle = K; x.lineWidth = 3; x.setLineDash([12, 9]); x.beginPath(); x.moveTo(L + 50, y); x.lineTo(R - 50, y); x.stroke(); x.setLineDash([]); };
    const a = L + 54, b = R - 54;
    x.drawImage(owl, a - 4, 104, 84, 84);
    t('부엉이24', a + 96, 164, '60px CvsSign', '#2a8f7c');
    t(r.date, b, 138, '26px CvsLcd', '#5b6178', 'right'); t(r.endless ? '무한 야간' : r.day + '일차 · ' + r.name, b, 176, '26px CvsLcd', '#5b6178', 'right');
    t('편의점 야간 시급 명세서', W / 2, 272, '74px CvsSign', K, 'center'); dash(306);
    let y = 358; const row = (k, v, col, note) => { t(k, a, y, '500 34px CvsUI', K); if (note) { const w = x.measureText(k).width; t(note, a + w + 14, y, '24px CvsLcd', '#8a8fa3'); } t(v, b, y, '34px CvsLcd', col || K, 'right'); y += 52; };
    const s = r.stats, base = r.endless ? NS.WAGE * NS.HOURS * (r.night - 1) + Math.round(NS.WAGE * NS.HOURS * r.part) : Math.round(NS.WAGE * NS.HOURS * r.part);
    const total = base + r.gross - r.cut;
    row('기본급', won(base), K, '시급 ' + NS.WAGE.toLocaleString('ko-KR') + '원');
    row('친절 · 업무 수당', '+' + won(r.gross), '#1f7a68');
    row('실수 차감', r.cut ? '-' + won(r.cut) : '0원', r.cut ? '#d23c2c' : K, r.cut ? s.miss + '건' : '무결점');
    row('야간 할증', '0원', '#8a8fa3', '5인 미만이라서요');
    row('멘탈 치료비', '지원 안 됨', '#8a8fa3');
    dash(y - 18); y += 48;
    t('실수령액', a, y + 6, '46px CvsSign', K); t(won(total), b, y + 14, '92px CvsSign', '#d23c2c', 'right'); y += 50; dash(y); y += 52;
    const cells = [['응대', s.served + '명'], ['바코드', s.scans + '개'], ['최고 콤보', s.maxCombo + '회']];
    const extra = [['민증 적발', s.idBlock, '건'], ['택배', s.parcel, '개'], ['폐기', s.disposed, '개'], ['도시락', s.heat, '개'], ['봉투 사수', s.haggle, '회'], ['행사 처리', s.promo, '건'], ['진상 진정', s.talk, '명']].filter((e) => e[1]).sort((p, q) => q[1] - p[1]).slice(0, 3).map((e) => [e[0], e[1] + e[2]]);
    cells.concat(extra).forEach((e, i) => { const cx = a + (i % 3) * 270, cy = y + ((i / 3) | 0) * 88; t(e[0], cx, cy, '500 26px CvsUI', '#5b6178'); t(e[1], cx, cy + 42, '40px CvsSign', K); });
    y += (extra.length ? 2 : 1) * 88 + 4; dash(y);
    // 총평 도장
    const v = verdict(r); y = Math.max(y + 60, 960);
    t('점장 총평', a, y, '500 28px CvsUI', '#5b6178'); t(v[0], a, y + 72, '66px CvsSign', K); t(v[1], a, y + 120, '500 29px CvsUI', '#3d4359');
    if (!r.endless) for (let i = 0; i < 3; i++) { const im = await load(A.star(i < r.stars).replace('currentColor', '#b8bccb'), 60, 60); x.drawImage(im, a + i * 66, y + 142, 58, 58); }
    else t(r.night + '번째 밤까지 버팀', a, y + 184, '34px CvsLcd', '#d23c2c');
    // 알바생이 종이 앞으로
    x.drawImage(face, 706, 948, 316, 414);
    x.fillStyle = '#fff'; t('밈집 · 새벽 편의점 야간 알바 생존기', a - 30, 1312, '34px CvsSign', '#fff');
    return { canvas: c, total, verdict: v };
  }
  NS.Slip = { draw, won, verdict };
})(window);
