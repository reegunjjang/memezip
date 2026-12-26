'use strict';
/* K-도파민 중독 진단서: 1080x1350 캔버스 한 장이 화면 표시와 PNG 저장에 함께 쓰입니다. */
(function () {
  const D = 'DPDisplay, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif', M = 'DPSerif, "Nanum Myeongjo", "AppleMyungjo", serif', INK = '#1d1b18', RED = '#d3121f', SUB = '#5a5348';
  DP.cardFonts = () => Promise.all(['40px DPDisplay', '40px DPSerif'].map(f => document.fonts.load(f, '도파민 진단서 0123').catch(() => {})));
  DP.drawCard = function (cv, r, who) {
    const g = cv.getContext('2d'), W = 1080, H = 1350, X = 84, R = W - 84;
    const T = (s, x, y, size, o = {}) => { let z = size; do { g.font = z + 'px ' + (o.f || M); if (!o.max || g.measureText(s).width <= o.max) break; z -= 2; } while (z > 12); g.fillStyle = o.c || INK; g.textAlign = o.a || 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); return g.measureText(s).width; };
    const line = (x1, y1, x2, y2, w, c) => { g.strokeStyle = c || INK; g.lineWidth = w || 2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    /* 두 줄이 되면 길이를 고르게 나눕니다 */
    const cut = (t, max) => { const out = []; let l = ''; for (const w of t.split(' ')) { const n = l ? l + ' ' + w : w; if (l && g.measureText(n).width > max) { out.push(l); l = w; } else l = n; } out.push(l); return out; };
    const wrap = (t, x, y, size, max, lh) => { g.font = size + 'px ' + M; const n = cut(t, max).length; let m = max; while (m > 200 && cut(t, m - 10).length === n) m -= 10; const ls = cut(t, m); ls.forEach((q, k) => T(q, x, y + k * lh, size)); return y + (ls.length - 1) * lh; };
    const d = r.dx;
    g.fillStyle = '#fbf9f2'; g.fillRect(0, 0, W, H);
    /* 용지 무늬와 이중 테두리 */
    g.strokeStyle = 'rgba(211,18,31,.055)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(W / 2, 760, 60 + i * 52, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(36, 36, W - 72, H - 72); g.lineWidth = 1.5; g.strokeRect(47, 47, W - 94, H - 94);

    T('발급번호 ' + r.no, X, 102, 28, { c: SUB }); T('도파민의원 디지털중독과', R, 102, 28, { c: SUB, a: 'right' });
    T('K-도파민 중독 진단서', W / 2, 194, 78, { a: 'center', max: R - X });
    line(X, 226, R, 226, 3);
    T('성명', X, 276, 32, { c: SUB }); T(who || '익명의 엄지', X + 92, 276, 38, { max: 360 }); T('발급일', 590, 276, 32, { c: SUB }); T(r.date, R, 276, 36, { a: 'right' });
    line(X, 300, R, 300, 1.5);

    T('병명', X, 350, 32, { c: SUB });
    T(d.name, W / 2, 462, 128, { f: D, c: RED, a: 'center', max: R - X - 10 });
    /* 뇌 나이 / 집중력 */
    g.fillStyle = INK; g.fillRect(X, 506, (R - X) / 2 - 8, 150); g.fillRect(W / 2 + 8, 506, (R - X) / 2 - 8, 150);
    T('뇌 나이', X + 26, 554, 33, { c: '#efe9da' }); T('만 ' + d.age + '세', W / 2 - 34, 636, 80, { f: D, c: '#ffd400', a: 'right' });
    T('집중 유지 시간', W / 2 + 34, 554, 33, { c: '#efe9da' }); T(d.focus, R - 28, 636, 80, { f: D, c: '#ffd400', a: 'right', max: 380 });

    /* 검사 수치 */
    const cells = [['걸린 시간', DP.dur(r.time)], ['총 클릭 수', DP.fmt2(r.clicks) + '회'], ['해금한 자극', r.stim + ' / 16개'], ['최고 콤보', DP.fmt2(r.combo) + '연타'], ['봇이 대신 누름', DP.fmt2(r.autos) + '회'], ['"5분만 더"', r.more + '회']];
    const cw = (R - X) / 3; cells.forEach((c, i) => { const x = X + (i % 3) * cw, y = 676 + Math.floor(i / 3) * 104; T(c[0], x + 16, y + 40, 30, { c: SUB }); T(c[1], x + 16, y + 88, 43, { f: D, max: cw - 28 }); if (i % 3) line(x, y + 12, x, y + 92, 1.5, '#cfc8b8'); });
    line(X, 780, R, 780, 1.5, '#cfc8b8'); line(X, 884, R, 884, 3);

    /* 도파민 분비 그래프: 실제 플레이 기록 */
    const gy = 916, gh = 124; T('도파민 분비 기록', X, gy + 14, 29, { c: SUB });
    const s = r.samples.length > 1 ? r.samples : [0, 0], mx = Math.max(...s, 1), end = R - 170, Y = v => gy + gh - 4 - (Math.log1p(v) / Math.log1p(mx)) * (gh - 26);
    line(X, gy + gh, R, gy + gh, 1.5, '#cfc8b8'); g.beginPath(); s.forEach((v, i) => { const x = X + (end - X) * i / (s.length - 1); i ? g.lineTo(x, Y(v)) : g.moveTo(x, Y(v)); }); if (!d.clean) g.lineTo(end + 2, gy + gh - 4); g.lineTo(R, gy + gh - 4); g.strokeStyle = RED; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke();
    T(d.clean ? '평온' : '전원 끔', R, gy + gh - 18, 29, { a: 'right' });

    T('소견', X, 1100, 32, { c: SUB }); const y2 = wrap(d.note, X + 92, 1100, 34, R - X - 92, 45);
    T('처방', X, y2 + 56, 32, { c: SUB }); T(d.rx, X + 92, y2 + 56, 34, { max: R - X - 92 - 165 });

    /* 직인 */
    g.save(); g.translate(R - 72, 1218); g.rotate(-.12); g.globalAlpha = .86; g.strokeStyle = RED; g.lineWidth = 7; g.strokeRect(-62, -62, 124, 124); T('도파민', 0, -8, 40, { f: D, c: RED, a: 'center' }); T('원장인', 0, 40, 40, { f: D, c: RED, a: 'center' }); g.restore();
    const host = /^(localhost|127\.|\[?::1|$)/.test(location.hostname) || /^[\d.]+$/.test(location.hostname) ? '' : location.host;
    T('재미로 만든 풍자 게임이며 의학적 진단이 아닙니다.', X, 1280, 26, { c: SUB }); if (host) T(host, X, 1246, 26, { c: SUB });
    cv.setAttribute('aria-label', 'K-도파민 중독 진단서. 병명 ' + d.name + ', 뇌 나이 만 ' + d.age + '세, ' + cells.map(c => c[0] + ' ' + c[1]).join(', '));
  };
  DP.fmt2 = n => n < 100000 ? n.toLocaleString('ko-KR') : DP.fmt(n);
})();
