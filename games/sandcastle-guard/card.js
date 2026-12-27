'use strict';
// 모래성 그리기(게임·상장 공용)와 1080×1350 상장 PNG
function drawCastle(c, cx, ground, floors, scale, progress = 0) {
  const fh = 30 * scale;
  const width = i => Math.max(90, 190 - i * 3) * Math.max(scale, 0.8);
  c.lineWidth = Math.max(1.5, 3 * scale);
  c.strokeStyle = '#9a6b2a';
  const block = (w, y, h, fill) => {
    c.fillStyle = fill; c.fillRect(cx - w / 2, y, w, h); c.strokeRect(cx - w / 2, y, w, h);
  };
  block(width(0) + 26 * scale, ground - 10 * scale, 10 * scale, '#d9a04a');
  let y = ground - 10 * scale;
  for (let i = 0; i < floors; i++) {
    const w = width(i); y -= fh;
    block(w, y, fh, i % 2 ? '#e9bb66' : '#f2c977');
    c.fillStyle = '#8a5a20';
    const n = w > 110 * scale ? 3 : w > 70 * scale ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const x = cx + (k - (n - 1) / 2) * w / (n + 0.5);
      c.beginPath(); c.arc(x, y + fh * 0.45, 5 * scale, Math.PI, 0); c.rect(x - 5 * scale, y + fh * 0.45, 10 * scale, 9 * scale); c.fill();
    }
  }
  const top = width(Math.max(0, floors - 1));
  if (progress > 0) block(width(floors) * progress, y - fh * 0.6, fh * 0.6, '#f8dc9d');
  if (floors) {
    for (let k = 0; k < 4; k++) {
      const tw = top / 7, x = cx - top / 2 + k * (top - tw) / 3;
      if (!progress) { c.fillStyle = '#f2c977'; c.fillRect(x, y - 10 * scale, tw, 10 * scale); c.strokeRect(x, y - 10 * scale, tw, 10 * scale); }
    }
    const py = y - (progress ? fh * 0.6 : 10 * scale);
    c.beginPath(); c.moveTo(cx, py); c.lineTo(cx, py - 46 * scale); c.stroke();
    c.fillStyle = '#e4572e';
    c.beginPath(); c.moveTo(cx, py - 46 * scale); c.lineTo(cx + 34 * scale, py - 36 * scale); c.lineTo(cx, py - 26 * scale); c.fill();
  }
}
function rankOf(f) {
  if (f >= 40) return '전설의 해변 대건축가';
  if (f >= 32) return '파도도 비켜가는 성주';
  if (f >= 23) return '모래 장인';
  if (f >= 14) return '삽질 유망주';
  if (f >= 6) return '두꺼비집 졸업생';
  return '모래 한 줌 견습생';
}
function makeCard(r) {
  const cv = document.createElement('canvas');
  cv.width = 1080; cv.height = 1350;
  const c = cv.getContext('2d');
  const F = 'system-ui,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  const text = (t, y, size, color = '#4a3318', weight = 800) => {
    c.fillStyle = color; c.font = `${weight} ${size}px ${F}`; c.textAlign = 'center';
    c.fillText(t, 540, y, 900);
  };
  c.fillStyle = '#fff4d8'; c.fillRect(0, 0, 1080, 1350);
  c.strokeStyle = '#b8862f'; c.lineWidth = 18; c.strokeRect(36, 36, 1008, 1278);
  c.lineWidth = 4; c.strokeRect(66, 66, 948, 1218);
  text('모래성 건축가 상장', 200, 88);
  text(rankOf(r.floors), 290, 52, '#e4572e');
  c.fillStyle = '#8fd6ef'; c.fillRect(140, 340, 800, 540);
  c.fillStyle = '#eecb84'; c.fillRect(140, 820, 800, 60);
  c.save(); c.beginPath(); c.rect(140, 340, 800, 540); c.clip();
  drawCastle(c, 540, 830, r.floors, Math.min(1.8, 440 / (r.floors * 30 + 70)));
  c.restore();
  text(`${r.floors}층`, 1000, 110, '#e4572e', 900);
  text(`${r.survived ? '60초 생존 성공' : r.time.toFixed(1) + '초 생존'} · 파도 ${r.blocked}번 완벽 방어 · 아슬 보너스 ${r.perfect}회`, 1070, 34);
  text(r.survived ? '위 사람은 거센 파도 앞에서도 성을 지켜냈기에' : '위 사람은 파도에 휩쓸릴지언정 삽을 놓지 않았기에', 1140, 34, '#6b512f', 500);
  text('이 상장을 수여합니다.', 1190, 34, '#6b512f', 500);
  text('밈집 해변건축위원회 · memezip.me', 1255, 30, '#8a6a3a', 700);
  return cv;
}
