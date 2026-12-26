"use strict";

function drawRestaurant(canvas, phase) {
  const ctx = canvas.getContext("2d");
  const looking = ["gold", "success"].includes(phase);
  const carrying = ["busy", "delayed"].includes(phase);
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const oval = (x, y, a, b, color) => {
    ctx.beginPath();
    ctx.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const path = (color, width, draw) => {
    ctx.beginPath();
    draw(ctx);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  };
  const poly = (color, ...points) => {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  const ink = "#303529";
  const skin = "#e0a170";
  const light = "#f5bd87";
  rect(0, 0, 760, 334, "#d3bc85");
  rect(0, 161, 760, 134, "#a39264");
  for (let x = -25; x < 760; x += 42) rect(x, 164, 2, 121, "#93835b");
  for (let y = 164; y < 292; y += 30) rect(0, y, 760, 2, "#948359");
  rect(0, 151, 760, 10, "#746040");

  rect(48, 46, 203, 108, "#68563b");
  rect(55, 52, 189, 96, "#e9dfad");
  ctx.fillStyle = "#474c32";
  ctx.font = "900 21px system-ui, sans-serif";
  ctx.fillText("국밥 · 수육", 69, 82);
  for (let y = 97; y <= 129; y += 16) {
    rect(69, y, 78, 2, "#ac9b69");
    rect(191, y, 36, 2, "#ac9b69");
  }
  rect(542, 41, 170, 116, "#4d4733");
  rect(550, 49, 154, 100, "#435647");
  oval(673, 77, 13, 13, "#e6be72");
  for (let i = 0; i < 6; i++) rect(555 + i * 25, 110 - (i % 3) * 9, 19, 39, "#374539");
  rect(624, 50, 5, 98, "#60533c");
  rect(550, 100, 154, 4, "#60533c");

  const guests = [[65, 222, "#775449"], [153, 231, "#555e48"], [617, 226, "#805844"], [699, 216, "#47584b"]];
  for (const [x, y, coat] of guests) {
    oval(x, y + 46, 48, 41, coat);
    oval(x, y, 28, 32, "#494035");
    oval(x - 4, y + 10, 23, 23, "#bb8d65");
    oval(x + 4, y - 5, 25, 21, "#453c32");
  }
  for (const x of [269, 489]) {
    rect(x - 2, 0, 4, 36, "#554932");
    oval(x, 43, 26, 8, "#765637");
    oval(x, 46, 20, 4, "#f9db8a");
  }

  const x = carrying ? 440 : looking ? 380 : 348;
  if (looking) {
    oval(x, 161, 110, 112, "#e7d895");
    for (const [sx, sy] of [[274, 101], [485, 122], [467, 65]]) {
      path("#fff2b3", 4, p => {
        p.moveTo(sx - 9, sy); p.lineTo(sx + 9, sy);
        p.moveTo(sx, sy - 9); p.lineTo(sx, sy + 9);
      });
    }
  }
  oval(x, 266, 91, 83, ink);
  oval(x, 270, 86, 80, "#7f4540");
  poly("#455b42", [x - 54, 221], [x + 53, 221], [x + 69, 310], [x - 69, 310]);
  path("#e3d1a0", 4, p => {
    p.moveTo(x - 43, 215); p.lineTo(x - 26, 247); p.lineTo(x + 27, 247); p.lineTo(x + 44, 214);
  });
  rect(x - 30, 264, 60, 23, "#657454");
  oval(x, 190, 24, 30, skin);
  oval(x - 3, 117, 56, 55, ink);
  oval(x - 50, 109, 24, 23, ink);
  oval(x - 22, 78, 40, 26, ink);
  oval(x - 48, 151, 12, 14, skin);
  oval(x + 48, 151, 12, 14, skin);
  oval(x, 151, 47, 54, light);
  poly(ink, [x - 49, 138], [x - 51, 107], [x - 24, 88], [x + 26, 92], [x + 49, 113], [x + 49, 137], [x + 29, 109], [x - 2, 120], [x - 32, 117]);
  for (const side of [-1, 1]) {
    const eye = x + side * 17;
    oval(eye + (looking ? 0 : 4), 148, 3.6, 4.8, ink);
    oval(x + side * 30, 164, 8, 4, "#df8c66");
    oval(x + side * 48, 163, 3, 4, "#f3cd64");
  }
  path("#9b5244", 3, p => {
    p.moveTo(x - 9, 176); p.quadraticCurveTo(x, looking ? 188 : 178, x + 10, 175);
  });

  if (carrying) {
    oval(x + 82, 218, 16, 9, skin);
    oval(x + 90, 211, 74, 9, "#464032");
    for (let i = 0; i < 3; i++) {
      oval(x + 54 + i * 34, 202, 15, 9, "#ece0bd");
      oval(x + 54 + i * 34, 197, 15, 5, "#9e613b");
    }
  }
  poly("#715238", [0, 270], [760, 270], [760, 334], [0, 334]);
  poly("#bb8854", [44, 272], [716, 272], [760, 324], [0, 324]);
  rect(0, 323, 760, 8, "#9c683d");
  oval(155, 302, 43, 16, "#805c39");
  oval(155, 297, 43, 15, "#e7d7a6");
  oval(155, 296, 32, 9, "#a14b32");
  for (let i = 0; i < 4; i++) oval(140 + i * 10, 296 - i % 2 * 4, 6, 2, "#de8252");
  oval(589, 298, 54, 19, "#544236");
  oval(589, 292, 54, 18, "#34362a");
  oval(589, 291, 44, 12, "#cc9f66");
  for (let i = 0; i < 5; i++) oval(568 + i * 10, 290 - i % 2 * 4, 5, 1.8, "#5b733e");
  path("#e6c494", 3, p => {
    p.moveTo(455, 309); p.lineTo(508, 296);
    p.moveTo(459, 315); p.lineTo(512, 302);
  });
  for (const steamX of [575, 595, 613]) {
    path("#f9e7b992", 3, p => {
      p.moveTo(steamX, 273); p.bezierCurveTo(steamX - 11, 265, steamX + 9, 257, steamX, 250);
    });
  }
}
