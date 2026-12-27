"use strict";
// 1080×1350 '야식 닌자 인증서'
function drawCert(r) {
  const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1350;
  const c = cv.getContext("2d");
  const t = (s, y, size, color, weight = 800, x = 540, align = "center") => {
    c.font = `${weight} ${size}px system-ui,"Apple SD Gothic Neo","Noto Sans KR",sans-serif`;
    c.textAlign = align; c.fillStyle = color; c.fillText(s, x, y, 920);
  };
  const g = c.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, "#0a1030"); g.addColorStop(1, "#1d1440");
  c.fillStyle = g; c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = "#cdd8ff";
  const rnd = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
  for (let i = 0; i < 60; i++) c.fillRect(60 + rnd(i + 1) * 960, 60 + rnd(i + 101) * 280, 3, 3);
  c.strokeStyle = "#ffd35a"; c.lineWidth = 8; c.strokeRect(34, 34, 1012, 1282);
  c.lineWidth = 2; c.strokeRect(52, 52, 976, 1246);
  t("밈집 · 새벽 2시 까치발 야식 잠입", 130, 32, "#9fb0d8", 700);
  t("야식 닌자 인증서", 250, 96, "#ffd35a", 900);
  // 등급 도장
  c.save(); c.translate(540, 500); c.rotate(-0.08);
  c.beginPath(); c.arc(0, 0, 180, 0, 7); c.fillStyle = "#fff5e0"; c.fill();
  c.lineWidth = 16; c.strokeStyle = r.grade.color; c.stroke();
  c.beginPath(); c.arc(0, 0, 150, 0, 7); c.lineWidth = 4; c.stroke();
  t(r.grade.letter, 68, 200, r.grade.color, 900, 0); c.restore();
  t(r.grade.name, 775, 72, "#ffffff", 900);
  t(r.grade.line, 838, 34, "#cbd6f5", 600);
  const rows = [
    ["최고 돌파", r.cleared > 0 ? `${r.cleared}번째 밤` : "첫날 밤에 발각"],
    ["삐걱 횟수", `${r.creaks}번 / ${r.steps}걸음`],
    ["완전 무음 발걸음", `${r.perfects}걸음`],
    ["무소음으로 넘긴 밤", `${r.silent}밤`],
    ["야식 점수", `${r.score.toLocaleString("ko-KR")}점`]
  ];
  rows.forEach(([k, v], i) => {
    const y = 925 + i * 62;
    t(k, y, 34, "#9fb0d8", 700, 130, "left"); t(v, y, 38, "#fff", 800, 950, "right");
    c.fillStyle = "#33406e"; c.fillRect(130, y + 18, 820, 2);
  });
  t(r.loot.length ? "전리품  " + r.loot.slice(-12).join(" ") : "전리품  없음 (빈손)", 1232, 34, "#ffd97a", 700);
  const d = new Date();
  t(`${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}  가족 몰래 발급`, 1283, 24, "#7685ad", 600);
  return cv;
}
