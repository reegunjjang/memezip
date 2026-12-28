// 1080x1350 '출근길 눈치 성적표' PNG
import { Rig } from './rig.js?v=7f0674f4';

const INK = '#1e2321', RED = '#d8371f', PAPER = '#f4efdf', AMBER = '#ffb52e';
const DISP = '"Black Han Sans","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif';
const BODY = '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif';

const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
function fit(g, text, x, y, max, size, fam, weight = 400) {
  do { g.font = `${weight} ${size}px ${fam}`; size -= 2; } while (g.measureText(text).width > max && size > 16);
  g.fillText(text, x, y);
}
function wrap(g, text, x, y, max, lh) {
  let line = '';
  for (const word of text.split(' ')) { const next = line ? line + ' ' + word : word; if (g.measureText(next).width > max && line) { g.fillText(line, x, y); y += lh; line = word; } else line = next; }
  g.fillText(line, x, y);
}

export async function makeCard({ level, lv, clear, reached, grade, wins, results, score, maxCombo, fooled }) {
  try { await document.fonts.load('80px "Black Han Sans"', '출근길'); } catch {}
  const GREEN = lv.line.color, DARK = lv.line.dark;
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
  const g = cv.getContext('2d');
  g.fillStyle = GREEN; g.fillRect(0, 0, 1080, 1350);
  // 승차권 용지
  g.fillStyle = PAPER; rr(g, 44, 44, 992, 1262, 26); g.fill();
  g.fillStyle = GREEN; for (const x of [44, 1036]) { g.beginPath(); g.arc(x, 916, 26, 0, 7); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 4; g.setLineDash([4, 16]); g.lineCap = 'round'; g.beginPath(); g.moveTo(92, 916); g.lineTo(988, 916); g.stroke(); g.setLineDash([]);
  // 전광판 머리글
  g.fillStyle = INK; rr(g, 84, 84, 912, 124, 14); g.fill();
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = AMBER; g.font = `400 68px ${DISP}`; g.fillText('출근길 눈치 성적표', 122, 149);
  g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = `400 40px ${DISP}`; g.fillText(`LV.${level + 1} ${clear ? '클리어' : '도전'}`, 966, 129);
  g.fillStyle = '#ccd4cf'; fit(g, lv.name, 966, 174, 330, 27, BODY, 700);

  // 순환선 노선도
  const X = 170, Y = 312, W = 740, H = 510, R = 150;
  g.strokeStyle = GREEN; g.lineWidth = 30; rr(g, X, Y, W, H, R); g.stroke();
  const pts = { 3: [[540, Y, 't'], [X + W, 567, 'r'], [X, 567, 'l']], 5: [[400, Y, 't'], [680, Y, 't'], [X + W, 567, 'r'], [540, Y + H, 'b'], [X, 567, 'l']], 7: [[330, Y, 't'], [540, Y, 't'], [750, Y, 't'], [X + W, 567, 'r'], [750, Y + H, 'b'], [330, Y + H, 'b'], [X, 567, 'l']] }[results.length];
  results.forEach((res, i) => {
    const [x, y, side] = pts[i];
    g.beginPath(); g.arc(x, y, 33, 0, 7); g.fillStyle = res.win ? '#fff' : RED; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    if (res.win) { g.strokeStyle = GREEN; g.arc(x, y, 14, 0, 7); } else { g.strokeStyle = '#fff'; g.moveTo(x - 11, y - 11); g.lineTo(x + 11, y + 11); g.moveTo(x + 11, y - 11); g.lineTo(x - 11, y + 11); }
    g.stroke();
    g.font = `800 28px ${BODY}`; g.textAlign = 'center';
    if (side === 'l' || side === 'r') { const tw = g.measureText(lv.stations[i].name).width + 20; g.fillStyle = PAPER; g.fillRect(x - tw / 2, y + 37, tw, 46); }
    g.fillStyle = INK;
    g.fillText(lv.stations[i].name, x, side === 't' ? y - 58 : side === 'b' ? y + 60 : y + 62);
  });
  // 순환선 안쪽: 인물 + 등급
  const rig = new Rig('me');
  const q = wins / results.length, good = q >= 0.55;
  rig.toBase(q >= 0.66 ? 'joy' : q >= 0.4 ? 'sit' : 'beg');
  rig.f.mouth = q >= 0.66 ? 'happy' : q >= 0.4 ? 'smug' : 'wave'; rig.f.tears = q < 0.4 ? 1 : 0;
  rig.sync(); rig.update(3, 0);
  try { const im = await rig.toImage(400); g.drawImage(im, 230, 380, 230, 400); } catch {}
  g.save(); g.translate(645, 508); g.rotate(-0.07);
  g.fillStyle = good ? (lv.line.no === '2' ? GREEN : DARK) : RED; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `400 285px ${DISP}`; g.fillText(grade.g, -42, 106); g.font = `400 92px ${DISP}`; g.fillText('급', 108, 104);
  g.restore();
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = INK; fit(g, grade.title, 645, 676, 430, 66, DISP);
  g.fillStyle = '#4c5652'; g.font = `600 25px ${BODY}`; wrap(g, grade.note, 645, 731, 400, 34);

  // 수치
  const rate = Math.round((wins / results.length) * 100);
  [[`${rate}%`, `착석 성공률 ${wins}/${results.length}`, 200], [`${maxCombo}연속`, '최대 콤보', 427], [score.toLocaleString('ko-KR'), '눈치 점수', 653], [`LV.${reached + 1}`, '도달 레벨', 880]].forEach(([v, l, x]) => {
    g.fillStyle = INK; fit(g, v, x, 990, 205, 66, DISP); g.fillStyle = '#4c5652'; g.font = `700 25px ${BODY}`; g.fillText(l, x, 1046);
  });
  // 가장 많이 속은 페이크
  g.fillStyle = INK; rr(g, 84, 1086, 912, 176, 14); g.fill();
  g.textAlign = 'left'; g.fillStyle = AMBER; g.font = `800 25px ${BODY}`; g.fillText(fooled.count ? `가장 많이 속은 페이크 · ${fooled.count}번` : '가장 많이 속은 페이크', 118, 1122);
  g.fillStyle = '#fff'; fit(g, fooled.name, 118, 1172, 840, 50, DISP);
  g.fillStyle = '#ccd4cf'; fit(g, fooled.card, 118, 1225, 840, 26, BODY, 500);
  g.fillStyle = '#4c5652'; g.textAlign = 'center'; g.font = `700 22px ${BODY}`; const d = new Date(); g.fillText(`지하철 빈자리 눈치싸움 · ${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, 540, 1284);
  return cv;
}
