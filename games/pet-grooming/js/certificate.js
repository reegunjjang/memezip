/* 1080×1350 인증서와 상장 */
(function () {
  'use strict';
  const PG = window.PG, TAU = Math.PI * 2, INK = '#17324d', RED = '#d9351f';
  const sign = (n) => `${n}px "PG Sign", "PG Text", sans-serif`, text = (n, w) => `${w || 500} ${n}px "PG Text", sans-serif`;
  function fit(g, s, font, size, max) { g.font = font(size); while (g.measureText(s).width > max && size > 14) g.font = font(--size); }
  function star(g, x, y, r, on) {
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath();
    g.lineJoin = 'round'; g.lineWidth = r * 0.12; g.fillStyle = on ? '#f6c12d' : '#e6eef1'; g.strokeStyle = on ? '#b98508' : '#a9bcc6'; g.fill(); g.stroke();
  }
  function frame(g) {
    PG.scene.tiles(g, 1080, 1350, 90);
    g.fillStyle = 'rgba(12,60,66,.25)'; g.fillRect(58, 66, 976, 1236); g.fillStyle = '#fff'; g.fillRect(50, 50, 980, 1250);
    g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(74, 74, 932, 1202); g.lineWidth = 2; g.strokeRect(86, 86, 908, 1178);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  }
  function stamp(g, x, y, a, b) {
    g.save(); g.translate(x, y); g.rotate(-0.16); g.strokeStyle = g.fillStyle = RED; g.globalAlpha = 0.9; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 74, 0, TAU); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 64, 0, TAU); g.stroke();
    g.font = sign(38); g.fillText(a, 0, -4); g.fillText(b, 0, 36); g.restore();
  }
  function foot(g, name, date) {
    g.fillStyle = '#4b6479'; g.font = text(27); g.fillText(date, 540, 1168);
    const who = '원장 ' + (name || '이름 없는 금손'); g.fillStyle = INK; fit(g, who, sign, 50, 560); g.fillText(who, 540, 1228); stamp(g, 868, 1168, '털끝', '확인');
  }
  const today = () => { const d = new Date(); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`; };
  function before(dog, seed) { const q = new PG.Dog(dog, seed, { res: 1.4 }); q.tangle(9, PG.rng(seed)); return q; }

  function stageCard(cv, o) { // {idx, cfg, stars, score, name}
    const g = cv.getContext('2d'), d = o.cfg.dog; g.setTransform(1, 0, 0, 1, 0, 0); frame(g);
    g.fillStyle = INK; g.font = sign(84); g.fillText('미용 완료 인증서', 540, 196);
    g.fillStyle = '#4b6479'; g.font = text(30, 700); g.fillText(`${o.idx + 1}번 손님 · ${d.breed}`, 540, 250);
    const b = before(d, 40 + o.idx), a = new PG.Dog(d, 40 + o.idx, { res: 1.4 });
    const pic = (x, dog, op, cap, col) => { g.fillStyle = '#bfe3da'; g.fillRect(x, 290, 412, 480); g.drawImage(dog.snapshot(412, 480, op), x, 290); g.fillStyle = col; g.fillRect(x, 770, 412, 58); g.fillStyle = '#fff'; g.font = sign(34); g.fillText(cap, x + 206, 811); };
    pic(116, b, { mood: 'scared', nails: 1 }, '맡길 때', INK); pic(552, a, { mood: 'happy', acc: true }, '찾을 때', RED);
    for (let i = 0; i < 3; i++) star(g, 540 + (i - 1) * 92, 886, 38, i < o.stars);
    g.fillStyle = INK; const t = `${d.name}, 만족도 ${o.score}점`; fit(g, t, sign, 66, 820); g.fillText(t, 540, 1000);
    g.fillStyle = '#2f6fd0'; const l = `“${o.stars > 1 ? d.love : d.meh}”`; fit(g, l, sign, 40, 850); g.fillText(l, 540, 1062);
    g.fillStyle = '#4b6479'; g.font = text(26); g.fillText(`보호자 ${d.owner}`, 540, 1106); foot(g, o.name, today());
  }

  function master(cv, o) { // {stars[10], best, name}
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); frame(g);
    const total = o.stars.reduce((a, b) => a + b, 0), done = o.stars.filter(Boolean).length;
    const title = done === 10 ? (total === 30 ? '전설의 가위손 상' : '동네 으뜸 미용사 상') : '성실 미용사 상';
    g.fillStyle = INK; g.font = sign(118); g.fillText('상  장', 540, 224); g.fillStyle = RED; g.font = sign(58); g.fillText(title, 540, 304);
    PG.DOGS.forEach((d, i) => {
      const x = 118 + (i % 5) * 172, y = 350 + Math.floor(i / 5) * 246, on = o.stars[i] > 0; g.fillStyle = on ? '#bfe3da' : '#e6eef1'; g.fillRect(x, y, 156, 156);
      if (on) g.drawImage(new PG.Dog(d, 11 + i, { res: 0.9, step: 8.5 }).portrait(156, 156, { mood: i % 2 ? 'calm' : 'happy', acc: d.acc[0] === 'bow' }), x, y);
      else { g.fillStyle = '#7f95a2'; g.font = sign(30); g.fillText('예약 전', x + 78, y + 88); }
      for (let k = 0; k < 3; k++) star(g, x + 78 + (k - 1) * 34, y + 180, 14, k < o.stars[i]); g.fillStyle = INK; g.font = sign(26); g.fillText(d.name, x + 78, y + 224);
    });
    g.fillStyle = INK; g.font = text(34, 700);
    [`위 사람은 엉킨 털 앞에서 도망치지 않고`, `강아지 손님 ${done}마리를 정성껏 다듬었기에`, `별 ${total}개와 함께 이 상장을 드립니다.`].forEach((l, i) => g.fillText(l, 540, 906 + i * 54));
    g.fillStyle = '#4b6479'; g.font = text(27); g.fillText(o.best ? `무한 예약 최고 기록 ${o.best}마리` : '무한 예약 기록은 아직 없습니다', 540, 1086); foot(g, o.name, today());
  }
  PG.cert = { stageCard, master, ready: () => (document.fonts ? Promise.all(['400 40px "PG Sign"', '500 30px "PG Text"', '700 30px "PG Text"'].map((f) => document.fonts.load(f, '강아지 미용'))).catch(() => {}) : Promise.resolve()) };
})();
