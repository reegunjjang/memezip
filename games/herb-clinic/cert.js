/* 1080x1350 인증서 */
(function () {
  'use strict';
  const A = window.HCArt, C = A.C;
  function fit(g, text, max, size, fam) { let s = size; do { g.font = '700 ' + s + 'px ' + fam; s -= 2; } while (g.measureText(text).width > max && s > 20); }

  async function render(info) {
    if (document.fonts) { try { await Promise.all([document.fonts.load('700 40px "HC Sign"', '동네 명의 藥'), document.fonts.load('700 30px "HC Text"', '원장'), document.fonts.load('500 30px "HC Text"', '원장')]); } catch (e) {} }
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    const g = c.getContext('2d');
    g.fillStyle = C.lacquer; g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = C.paper; g.fillRect(34, 34, 1012, 1282);
    g.strokeStyle = C.red; g.lineWidth = 6; g.strokeRect(58, 58, 964, 1234);
    g.lineWidth = 2; g.strokeRect(70, 70, 940, 1210);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = C.red; g.font = '700 118px ' + A.SIGN; g.fillText('인 증 서', 540, 222);
    g.fillStyle = C.ink; g.font = '700 40px ' + A.TEXT; g.fillText('동네 한의원 원장', 540, 316);
    fit(g, info.name, 820, 92, A.SIGN); g.fillText(info.name, 540, 424);
    g.fillStyle = C.jade; g.fillRect(180, 466, 720, 104);
    g.fillStyle = '#fff'; fit(g, info.rank, 660, 60, A.SIGN); g.fillText(info.rank, 540, 538);
    g.fillStyle = C.ink; g.font = '500 35px ' + A.TEXT;
    g.fillText('위 사람은 약재를 조각 단위로 달고,', 540, 648);
    g.fillText('약탕기를 넘치지 않게 달였으며,', 540, 700);
    g.fillText('봉지마다 고르게 담았기에 이 증서를 드립니다.', 540, 752);
    // 조제대
    g.fillStyle = C.wall; g.fillRect(96, 800, 888, 250);
    g.fillStyle = '#b97443'; g.fillRect(96, 1008, 888, 42);
    A.pot(g, 330, 944, 84, {});
    [0, 1, 2].forEach(function (i) { A.pouch(g, 520 + i * 104, 852, 88, 164, 1, 1, {}); });
    ['daechu', 'gamcho', 'jinpi', 'gugija', 'insam'].forEach(function (id, i) { A.herb(g, id, 838 + (i % 3) * 48, 1000 - Math.floor(i / 3) * 34, 27, i); });
    // 기록
    const st = [['모은 별', info.stars + ' / 30'], ['돌본 손님', info.served + '명'], ['무한 진료', info.endless ? info.endless + '점' : '기록 없음']];
    st.forEach(function (s, i) {
      const x = 250 + i * 290; g.fillStyle = '#62544c'; g.font = '700 29px ' + A.TEXT; g.fillText(s[0], x, 1100);
      g.fillStyle = C.ink; g.font = '700 46px ' + A.TEXT; g.fillText(s[1], x, 1154);
    });
    g.font = '500 30px ' + A.TEXT; g.textAlign = 'left'; g.fillStyle = C.ink; g.fillText(info.date, 112, 1232);
    g.font = '500 22px ' + A.TEXT; g.fillStyle = '#62544c'; g.fillText('재미로 드리는 게임 인증서입니다', 390, 1231);
    g.save(); g.translate(918, 1220); g.rotate(-0.1); g.strokeStyle = C.red; g.lineWidth = 7; g.strokeRect(-44, -44, 88, 88);
    g.fillStyle = C.red; g.textAlign = 'center'; g.font = '700 36px ' + A.SIGN; g.fillText('동네', 0, -5); g.fillText('한방', 0, 33); g.restore();
    return c;
  }
  window.HCCert = { render: render };
})();
