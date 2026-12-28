// 1080x1350 '심야 분식집 매출 정산서' PNG
import * as A from './art.js?v=0c357962';
import { STAGES } from './data.js?v=0c357962';
import { emptyPot } from './engine.js?v=0c357962';

const won = (n) => n.toLocaleString('ko-KR');
export async function makeCard({ rank, best, bowls, sales, perfect, burnt, stars, review }) {
  try { await document.fonts.load('60px Jua', '매출 정산서'); } catch {}
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
  const g = cv.getContext('2d'), T = (s, x, y, z, c, al, max) => A.text(g, s, x, y, z, c, al, max);
  // 밤 골목과 차양
  g.fillStyle = '#1c2c42'; g.fillRect(0, 0, 1080, 1350);
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,233,176,.5)'; g.fillRect(A.hash(i) * 1080, 130 + A.hash(i + 99) * 1200, 4, 4); }
  for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 120, 0); g.lineTo(i * 120 + 120, 0); g.lineTo(i * 120 + 120, 74); g.arc(i * 120 + 60, 74, 60, 0, Math.PI); g.closePath(); g.fillStyle = i % 2 ? '#fff6de' : '#d8321f'; g.fill(); g.lineWidth = 5; g.strokeStyle = A.INK; g.stroke(); }
  // 영수증 용지
  const L = 84, R = 996, Y = 104, B = 1290;
  g.beginPath(); g.moveTo(L, Y); g.lineTo(R, Y); g.lineTo(R, B); const n = 24, w = (R - L) / n; for (let i = 0; i < n; i++) { g.lineTo(R - w * (i + 0.5), B + 22); g.lineTo(R - w * (i + 1), B); } g.closePath(); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 6; g.strokeStyle = A.INK; g.stroke();
  const dash = (y) => { g.save(); g.setLineDash([14, 12]); g.lineWidth = 4; g.strokeStyle = '#b9a88c'; g.beginPath(); g.moveTo(L + 44, y); g.lineTo(R - 44, y); g.stroke(); g.restore(); };
  T('심야 분식집', 540, 166, 40, '#c8301e'); T('매출 정산서', 540, 236, 92, A.INK);
  // 냄비와 등급
  const p = Object.assign(emptyPot(), { state: 'cook', soup: true, cook: 10, t: 12, tops: ['cheese', 'mandu', 'egg', 'pa'].map((id) => ({ id, t: 6 })) });
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(230 + i * 72, 372); g.bezierCurveTo(200 + i * 72, 344, 262 + i * 72, 326, 232 + i * 72, 296); g.lineWidth = 11; g.lineCap = 'round'; g.strokeStyle = '#d9cdb8'; g.stroke(); }
  A.pot(g, 302, 446, 142, p, 1.3, 'mid');
  const good = 'SABC'.includes(rank.g);
  g.save(); g.translate(745, 412); g.rotate(-0.1); g.lineWidth = 11; g.strokeStyle = good ? '#c8301e' : '#5d6b75'; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 97, 0, 7); g.stroke(); T(rank.g, -4, 8, 158, good ? '#c8301e' : '#5d6b75'); g.restore();
  T(rank.title, 540, 618, 66, A.INK, 'center', 840); T(rank.note, 540, 676, 31, '#75624f', 'center', 840); dash(722);
  // 항목
  const name = best < 0 ? '아직 없음' : `${best + 1}단계 ${STAGES[best].name}`;
  [['최고 돌파 스테이지', name], ['끓인 라면', `${won(bowls)}그릇`], ['완벽하게 끓인 라면', `${won(perfect)}그릇`], ['태워 먹은 냄비', `${won(burnt)}개`]].forEach(([a, b], i) => { const y = 768 + i * 58; T(a, L + 48, y, 36, '#75624f', 'left'); T(b, R - 48, y, 40, A.INK, 'right', 470); });
  dash(990); T('총 매출', L + 48, 1040, 50, A.INK, 'left'); T(`${won(sales)}원`, R - 48, 1040, 74, '#c8301e', 'right', 600);
  // 스테이지별 별점
  for (let i = 0; i < 10; i++) { const x = L + 86 + i * 82.2; T(String(i + 1), x, 1104, 27, '#75624f'); for (let k = 0; k < 3; k++) A.star(g, x + (k - 1) * 23, 1138 - (k === 1 ? 5 : 0), 11.5, k < (stars[i] || 0), 2.5); }
  // 리뷰
  A.box(g, L + 44, 1172, R - L - 88, 74, 14, '#fdeec4', 0); T(`오늘의 리뷰  “${review}”`, 540, 1210, 33, A.INK, 'center', 780);
  const d = new Date(); T(`심야 분식집: 라면 4구 타이쿤 · ${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, 540, 1271, 24, '#8a7660');
  return cv;
}
