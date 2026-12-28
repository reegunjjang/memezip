"use strict";

function box(ctx, x, y, w, h, color, radius = 0, border) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = color;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function oval(ctx, x, y, rx, ry, color, border, width = 2) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function line(ctx, points, color, width = 2) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.stroke();
}

const roomBackgrounds = [false, true].map(office => {
  const layer = document.createElement("canvas");
  layer.width = 760;
  layer.height = 340;
  const c = layer.getContext("2d");
  const wall = c.createLinearGradient(0, 0, 0, 230);
  wall.addColorStop(0, office ? "#d4e0cc" : "#faeacb");
  wall.addColorStop(1, office ? "#e9ead1" : "#f4d7a8");
  box(c, 0, 0, 760, 240, wall);
  box(c, 0, 230, 760, 110, office ? "#c7bc9d" : "#e9ae7f");
  box(c, 0, 226, 760, 7, office ? "#a4ad99" : "#c9936b");
  for (let x = -230; x <= 980; x += 110) {
    line(c, [[380 + (x - 380) * .52, 234], [x, 340]], office ? "#b0a68a" : "#d69b73", 1);
  }
  c.beginPath();
  c.moveTo(170, 174); c.lineTo(283, 174); c.lineTo(460, 324); c.lineTo(276, 324);
  c.closePath(); c.fillStyle = "#fff7d464"; c.fill();

  box(c, 117, 25, 177, 151, "#f9f0d4", 8, "#617669");
  box(c, 127, 35, 157, 130, "#c9e0dc", 4);
  oval(c, 248, 63, 17, 17, "#f3bf69");
  for (let i = 0; i < 6; i++) {
    const height = 27 + (i * 17 % 49);
    box(c, 127 + i * 26, 165 - height, 26, height, i % 2 ? "#a8c6ae" : "#b6d1bd", 1);
  }
  box(c, 202, 35, 6, 130, "#fbf0d5");
  box(c, 127, 98, 157, 5, "#fbf0d5");
  box(c, 112, 170, 187, 8, "#fcf1d7", 3, "#617669");
  c.beginPath();
  c.moveTo(106, 27); c.lineTo(151, 27); c.quadraticCurveTo(159, 74, 133, 134);
  c.lineTo(125, 157); c.lineTo(98, 159); c.quadraticCurveTo(111, 95, 106, 27);
  c.fillStyle = office ? "#aab88e" : "#d88965"; c.fill();
  line(c, [[101, 23], [306, 23]], "#566b57", 4);

  if (office) {
    box(c, 482, 176, 161, 12, "#b18059", 4, "#54684f");
    box(c, 497, 187, 8, 58, "#766a52", 2);
    box(c, 621, 187, 8, 58, "#766a52", 2);
    box(c, 536, 122, 65, 42, "#445d57", 4);
    box(c, 542, 128, 53, 30, "#a9c9c0", 2);
    box(c, 566, 162, 7, 14, "#445d57", 2);
  } else {
    box(c, 468, 150, 189, 91, "#adbea1", 18, "#597264");
    box(c, 477, 186, 172, 49, "#c4d1af", 12, "#597264");
    box(c, 472, 228, 177, 14, "#8da584", 5, "#597264");
    box(c, 490, 242, 7, 12, "#526656", 2);
    box(c, 625, 242, 7, 12, "#526656", 2);
    box(c, 598, 164, 35, 37, "#edb86f", 10, "#a8764c");
  }
  box(c, 166, 209, 39, 6, "#885f48", 3);
  box(c, 171, 215, 4, 34, "#885f48", 2);
  box(c, 195, 215, 4, 34, "#885f48", 2);
  for (let i = 0; i < 5; i++) {
    const x = 168 + i * 8;
    line(c, [[185, 195], [x, 174 + (i % 2) * 6]], "#4e8761", 3);
    oval(c, x, 177 + (i % 2) * 6, 7, 4, "#80a177");
  }
  box(c, 175, 192, 20, 17, "#cb764f", 3);
  for (let i = 0; i < 480; i++) {
    const x = (i * 157.73) % 760;
    const y = (i * 49.31) % 340;
    box(c, x, y, 1, 1, i % 2 ? "#795a391d" : "#ffffff58");
  }
  return layer;
});

function drawRoom(c, angle, time, office = false, wind = true, onTarget = false) {
  c.clearRect(0, 0, 760, 340);
  c.drawImage(roomBackgrounds[Number(office)], 0, 0);
  const sway = Math.sin(angle * Math.PI / 180);
  const headX = 380 + sway * 36;
  const narrow = 1 - Math.abs(sway) * .48;
  oval(c, 380, 272, 89, 14, "#61482727");
  oval(c, 380, 264, 54, 15, "#6d9b86", "#31584b", 3);
  oval(c, 380, 258, 53, 12, "#c6e2c9", "#31584b");
  box(c, 369, 137, 22, 122, "#80ad99", 8, "#31584b");
  box(c, 375, 164, 5, 86, "#d9edcf", 2);
  box(c, 397, 253, 14, 6, "#e59a60", 3, "#31584b");

  if (wind) {
    for (let i = 0; i < 10; i++) {
      const p = (time * .0013 + i * .137) % 1;
      const x = headX + sway * p * 177 + (i % 5 - 2) * (7 + 12 * p);
      const y = 135 + p * 162;
      const length = 8 + p * 14;
      line(c, [[x, y], [x + sway * length, y + length]], onTarget ? "#fffef0dd" : "#fffaf0a8", 2);
    }
  }

  c.save();
  c.translate(headX, 117);
  c.scale(narrow, 1);
  oval(c, -sway * 18, 2, 75, 75, "#69a28e", "#31584b", 3);
  oval(c, 0, 0, 75, 75, "#d5ead0", "#31584b", 4);
  oval(c, 0, 0, 68, 68, "#8bbca6", "#4f826f", 2);
  c.save();
  c.rotate(time * .01);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    c.beginPath();
    c.moveTo(4, -8); c.bezierCurveTo(4, -62, 38, -65, 47, -46);
    c.bezierCurveTo(54, -25, 26, -13, 8, 1); c.closePath();
    c.fillStyle = "#d6ebc3"; c.fill();
    c.strokeStyle = "#5a8e79"; c.lineWidth = 1.5; c.stroke();
  }
  c.restore();
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    line(c, [[13 * Math.cos(a), 13 * Math.sin(a)], [68 * Math.cos(a), 68 * Math.sin(a)]], "#31584b70", 1);
  }
  for (const radius of [35, 52, 64]) oval(c, 0, 0, radius, radius, null, "#31584b78", 1);
  oval(c, 0, 0, 18, 18, "#f3e6bf", "#31584b", 3);
  oval(c, 0, 0, 4, 4, "#e69463");
  c.restore();

  oval(c, 380, 307, 54, 17, onTarget ? "#c5eacc" : "#f9e6be", "#547e69", 2);
  oval(c, 380, 307, 18, 7, null, "#547e69", 2);
  oval(c, 380, 307, 4, 3, "#547e69");
}

function cardText(c, text, x, y, size, color = "#223b32", weight = 800) {
  c.fillStyle = color;
  c.font = weight + " " + size + "px system-ui, 'Noto Sans CJK KR', sans-serif";
  c.fillText(text, x, y);
}

function makeCertificate(rank, total, hits, best) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d");
  box(c, 0, 0, 1080, 1350, "#f8f2e5");
  box(c, 32, 32, 1016, 1286, "#fff8e7", 34, "#315044");
  box(c, 51, 51, 978, 1248, "#fff8e7", 24, "#a4b5a3");
  c.textAlign = "center";
  cardText(c, "여름방학 생활체육", 540, 145, 31, "#52675b");
  cardText(c, "선풍기 정면 고정 상장", 540, 237, 63);
  c.save();
  c.beginPath(); c.roundRect(92, 295, 896, 400, 22); c.clip();
  c.translate(92, 295); c.scale(896 / 760, 400 / 340);
  drawRoom(c, 0, 1200, false, true, true);
  c.restore();
  cardText(c, rank, 540, 810, 58);
  cardText(c, total + "점", 540, 963, 120, "#b44826", 900);
  cardText(c, "정면 " + hits + " / 7   ·   최고 " + best + "점", 540, 1043, 33, "#476050");
  line(c, [[125, 1131], [955, 1131]], "#abbcac");
  cardText(c, "회전 선풍기 내 자리 정면으로 딱 멈추기", 540, 1202, 32);
  cardText(c, "밈집", 540, 1260, 25, "#52675b");
  return canvas;
}
