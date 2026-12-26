(() => {
  'use strict';

  const { ITEMS } = window.BunsikItems;
  const { WORLD_W, WORLD_H, DANGER_Y, SPAWN_Y, DANGER_LIMIT_SEC } = window.BunsikPhysics;

  const spriteCache = new Map();

  function drawCuteFace(ctx, x, y, scale, blushColor = 'rgba(235, 95, 80, 0.45)') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Rosy cheeks
    ctx.fillStyle = blushColor;
    ctx.beginPath();
    ctx.ellipse(-7, 2.2, 2.6, 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(7, 2.2, 2.6, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#2B170C';
    ctx.beginPath();
    ctx.arc(-4.2, -0.5, 1.65, 0, Math.PI * 2);
    ctx.arc(4.2, -0.5, 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Eye highlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-4.7, -1.1, 0.55, 0, Math.PI * 2);
    ctx.arc(3.7, -1.1, 0.55, 0, Math.PI * 2);
    ctx.fill();

    // Smile
    ctx.strokeStyle = '#2B170C';
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 1.1, 2.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.restore();
  }

  function drawBunsikArtwork(ctx, tier, r) {
    const def = ITEMS[tier];
    ctx.save();

    // Outer circle base with crisp comic/sticker outline
    ctx.beginPath();
    ctx.arc(0, 0, r - 1.2, 0, Math.PI * 2);
    ctx.fillStyle = def.color;
    ctx.fill();
    ctx.lineWidth = Math.max(1.8, r * 0.065);
    ctx.strokeStyle = def.ring;
    ctx.stroke();

    // Clip interior for clean illustration
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
    ctx.clip();

    switch (tier) {
      case 0: {
        // 메추리알 (Quail Egg)
        const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        grad.addColorStop(0, '#FFFDF9');
        grad.addColorStop(1, '#E9D5BC');
        ctx.fillStyle = grad;
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Speckled spots
        ctx.fillStyle = '#8B6244';
        const spots = [[-0.45, -0.35, 0.2], [0.42, -0.45, 0.16], [-0.52, 0.32, 0.18], [0.48, 0.28, 0.22], [0.05, -0.58, 0.14]];
        spots.forEach(([sx, sy, sr]) => {
          ctx.beginPath();
          ctx.ellipse(sx * r, sy * r, sr * r, sr * r * 0.78, sx, 0, Math.PI * 2);
          ctx.fill();
        });
        drawCuteFace(ctx, 0, r * 0.14, r / 17);
        break;
      }

      case 1: {
        // 어묵 (Fishcake Skewer)
        const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.3, r * 0.1, 0, 0, r);
        grad.addColorStop(0, '#FBE2B4');
        grad.addColorStop(1, '#E2A75A');
        ctx.fillStyle = grad;
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Wooden skewer line
        ctx.strokeStyle = '#B57B45';
        ctx.lineWidth = r * 0.14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.88);
        ctx.lineTo(0, r * 0.9);
        ctx.stroke();

        // Wavy folded eomuk ribbon
        ctx.fillStyle = '#F7CA82';
        ctx.strokeStyle = '#A86424';
        ctx.lineWidth = r * 0.08;
        ctx.beginPath();
        ctx.moveTo(-r * 0.56, -r * 0.52);
        ctx.quadraticCurveTo(r * 0.52, -r * 0.32, -r * 0.45, 0);
        ctx.quadraticCurveTo(r * 0.56, r * 0.25, -r * 0.48, r * 0.58);
        ctx.lineTo(r * 0.46, r * 0.58);
        ctx.quadraticCurveTo(-r * 0.35, r * 0.22, r * 0.48, 0);
        ctx.quadraticCurveTo(-r * 0.35, -r * 0.3, r * 0.45, -r * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Green onion flecks
        ctx.fillStyle = '#4B9447';
        ctx.beginPath();
        ctx.arc(-r * 0.46, -r * 0.15, r * 0.1, 0, Math.PI * 2);
        ctx.arc(r * 0.46, r * 0.38, r * 0.09, 0, Math.PI * 2);
        ctx.fill();

        drawCuteFace(ctx, 0, r * 0.06, r / 20);
        break;
      }

      case 2: {
        // 떡 (Spicy Tteokbokki Rice Cake)
        const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
        grad.addColorStop(0, '#FF6D42');
        grad.addColorStop(1, '#C92C14');
        ctx.fillStyle = grad;
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Two plump crossed rice cakes
        for (const [ang, ox, oy] of [[-0.45, -r * 0.14, -r * 0.05], [0.35, r * 0.15, r * 0.14]]) {
          ctx.save();
          ctx.translate(ox, oy);
          ctx.rotate(ang);
          ctx.fillStyle = '#FFF4E6';
          ctx.strokeStyle = '#E04422';
          ctx.lineWidth = r * 0.08;
          ctx.beginPath();
          ctx.roundRect(-r * 0.46, -r * 0.2, r * 0.92, r * 0.4, r * 0.18);
          ctx.fill();
          ctx.stroke();
          // Spicy glaze tip
          ctx.fillStyle = 'rgba(229, 57, 25, 0.32)';
          ctx.beginPath();
          ctx.roundRect(-r * 0.42, -r * 0.16, r * 0.84, r * 0.14, r * 0.1);
          ctx.fill();
          ctx.restore();
        }

        // Sesame seeds
        ctx.fillStyle = '#FFF3C4';
        for (const [sx, sy] of [[-0.45, -0.45], [0.48, -0.35], [-0.42, 0.52], [0.44, 0.46]]) {
          ctx.beginPath();
          ctx.ellipse(sx * r, sy * r, r * 0.06, r * 0.035, sx, 0, Math.PI * 2);
          ctx.fill();
        }

        drawCuteFace(ctx, 0, r * 0.06, r / 23, 'rgba(255, 220, 180, 0.5)');
        break;
      }

      case 3: {
        // 만두 (Crispy Fried Mandu)
        ctx.fillStyle = '#FFF3DB';
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Crescent dumpling body
        const grad = ctx.createLinearGradient(0, -r * 0.6, 0, r * 0.6);
        grad.addColorStop(0, '#FDE09E');
        grad.addColorStop(0.7, '#EEAF52');
        grad.addColorStop(1, '#C97828');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#8F4D16';
        ctx.lineWidth = r * 0.07;

        ctx.beginPath();
        ctx.moveTo(-r * 0.72, r * 0.18);
        ctx.quadraticCurveTo(0, -r * 0.78, r * 0.72, r * 0.18);
        ctx.quadraticCurveTo(0, r * 0.58, -r * 0.72, r * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Pleats along top edge
        ctx.strokeStyle = '#A86220';
        ctx.lineWidth = r * 0.045;
        for (let i = -3; i <= 3; i++) {
          const px = i * r * 0.16;
          const py = -r * 0.34 + Math.abs(i) * r * 0.075;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px * 0.85, py + r * 0.14);
          ctx.stroke();
        }

        drawCuteFace(ctx, 0, r * 0.1, r / 26);
        break;
      }

      case 4: {
        // 김밥 (Gimbap Cross-section)
        // Outer nori
        ctx.fillStyle = '#252422';
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Rice ring
        ctx.fillStyle = '#FFFDF8';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
        ctx.fill();

        // Rice texture dots
        ctx.fillStyle = '#EDE4D3';
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 5) {
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65, r * 0.06, 0, Math.PI * 2);
          ctx.fill();
        }

        // Fillings
        // Yellow pickled radish
        ctx.fillStyle = '#FFD13B';
        ctx.beginPath();
        ctx.roundRect(-r * 0.42, -r * 0.38, r * 0.38, r * 0.34, r * 0.08);
        ctx.fill();

        // Pink ham
        ctx.fillStyle = '#F7848E';
        ctx.beginPath();
        ctx.roundRect(r * 0.05, -r * 0.36, r * 0.36, r * 0.3, r * 0.08);
        ctx.fill();

        // Green spinach
        ctx.fillStyle = '#4B9B4F';
        ctx.beginPath();
        ctx.arc(-r * 0.24, r * 0.22, r * 0.22, 0, Math.PI * 2);
        ctx.fill();

        // Orange carrot
        ctx.fillStyle = '#F26B27';
        ctx.beginPath();
        ctx.roundRect(r * 0.04, r * 0.04, r * 0.34, r * 0.26, r * 0.08);
        ctx.fill();

        // Brown burdock
        ctx.fillStyle = '#804B27';
        ctx.beginPath();
        ctx.arc(r * 0.02, -r * 0.02, r * 0.14, 0, Math.PI * 2);
        ctx.fill();

        // Sesame specks on nori
        ctx.fillStyle = '#F8DDA4';
        for (const [sx, sy] of [[-0.65, -0.58], [0.64, -0.6], [0.68, 0.56], [-0.62, 0.6]]) {
          ctx.beginPath();
          ctx.arc(sx * r, sy * r, r * 0.04, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 5: {
        // 순대 (Sundae)
        ctx.fillStyle = '#FCECD8';
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Plate rim
        ctx.strokeStyle = '#387A61';
        ctx.lineWidth = r * 0.09;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
        ctx.stroke();

        // Three sundae slices
        const slices = [
          [-r * 0.24, -r * 0.18, r * 0.33],
          [r * 0.26, -r * 0.12, r * 0.31],
          [-r * 0.02, r * 0.25, r * 0.34]
        ];
        slices.forEach(([sx, sy, sr]) => {
          ctx.fillStyle = '#4B2830';
          ctx.strokeStyle = '#2B1318';
          ctx.lineWidth = r * 0.045;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#7A4853';
          ctx.beginPath();
          ctx.arc(sx, sy, sr * 0.72, 0, Math.PI * 2);
          ctx.fill();

          // Dangmyeon glass noodle dots
          ctx.fillStyle = '#EBDAD2';
          for (const [dx, dy] of [[-0.28, -0.15], [0.22, -0.25], [0.05, 0.24], [-0.2, 0.25], [0.3, 0.12]]) {
            ctx.beginPath();
            ctx.arc(sx + dx * sr, sy + dy * sr, sr * 0.11, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        // Salt & chili flake pinch
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.48, r * 0.42, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D63820';
        ctx.beginPath();
        ctx.arc(r * 0.49, r * 0.41, r * 0.05, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 6: {
        // 라볶이 (Rabokki Bowl)
        // Melamine bowl rim
        ctx.fillStyle = '#23201E';
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Spicy red broth
        const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.84);
        grad.addColorStop(0, '#FF5C33');
        grad.addColorStop(1, '#B8230D');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.83, 0, Math.PI * 2);
        ctx.fill();

        // Wavy ramen noodles
        ctx.strokeStyle = '#F7CA52';
        ctx.lineWidth = r * 0.095;
        ctx.lineCap = 'round';
        for (let row = -2; row <= 2; row++) {
          const y = row * r * 0.22;
          ctx.beginPath();
          for (let x = -r * 0.56; x <= r * 0.56; x += r * 0.14) {
            const wy = y + Math.sin(x * 0.14 + row) * r * 0.08;
            if (x === -r * 0.56) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.stroke();
        }

        // Half boiled egg
        ctx.save();
        ctx.translate(r * 0.32, -r * 0.26);
        ctx.fillStyle = '#FFFDF7';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.24, r * 0.19, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFB82E';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Tteok piece
        ctx.fillStyle = '#FFF2DF';
        ctx.beginPath();
        ctx.roundRect(-r * 0.5, -r * 0.44, r * 0.36, r * 0.18, r * 0.08);
        ctx.fill();

        // Green scallion rings
        ctx.strokeStyle = '#5BB34E';
        ctx.lineWidth = r * 0.055;
        for (const [gx, gy] of [[-0.36, 0.35], [0.34, 0.34], [0, -0.48]]) {
          ctx.beginPath();
          ctx.arc(gx * r, gy * r, r * 0.08, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }

      case 7: {
        // 돈까스 (Crispy Tonkatsu Platter)
        ctx.fillStyle = '#FFFDF6';
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Shredded green cabbage mound
        ctx.fillStyle = '#97D469';
        ctx.beginPath();
        ctx.arc(-r * 0.36, -r * 0.38, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6FB543';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc((-0.48 + i * 0.1) * r, (-0.42 + (i % 2) * 0.1) * r, r * 0.08, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cherry tomato
        ctx.fillStyle = '#EA3E28';
        ctx.beginPath();
        ctx.arc(-r * 0.48, r * 0.25, r * 0.14, 0, Math.PI * 2);
        ctx.fill();

        // Crispy cutlet slices
        ctx.save();
        ctx.rotate(-0.22);
        const katsuGrad = ctx.createLinearGradient(-r * 0.5, -r * 0.3, r * 0.6, r * 0.5);
        katsuGrad.addColorStop(0, '#E8A543');
        katsuGrad.addColorStop(1, '#BD6D1E');
        ctx.fillStyle = katsuGrad;
        ctx.strokeStyle = '#7C420E';
        ctx.lineWidth = r * 0.05;
        ctx.beginPath();
        ctx.roundRect(-r * 0.52, -r * 0.24, r * 1.08, r * 0.68, r * 0.24);
        ctx.fill();
        ctx.stroke();

        // Slice lines
        ctx.strokeStyle = '#8F4F14';
        ctx.lineWidth = r * 0.035;
        for (let x = -0.26; x <= 0.3; x += 0.26) {
          ctx.beginPath();
          ctx.moveTo(x * r, -r * 0.22);
          ctx.lineTo(x * r, r * 0.42);
          ctx.stroke();
        }

        // Rich brown tonkatsu sauce zigzag
        ctx.strokeStyle = '#4B2312';
        ctx.lineWidth = r * 0.085;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.4, -r * 0.04);
        ctx.lineTo(-r * 0.18, r * 0.22);
        ctx.lineTo(0, -r * 0.04);
        ctx.lineTo(r * 0.2, r * 0.24);
        ctx.lineTo(r * 0.4, -r * 0.02);
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 8: {
        // 치킨 (Crispy Fried Chicken)
        ctx.fillStyle = '#FFECC8';
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Pickled chicken-mu cube in corner
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#DFD4BC';
        ctx.lineWidth = r * 0.03;
        ctx.beginPath();
        ctx.roundRect(-r * 0.62, -r * 0.54, r * 0.24, r * 0.24, r * 0.05);
        ctx.fill();
        ctx.stroke();

        // Two drumsticks / wings
        const drawDrumstick = (cx, cy, ang, baseCol, darkCol) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(ang);
          // Bone handle
          ctx.fillStyle = '#FFF9EE';
          ctx.strokeStyle = '#C9B493';
          ctx.lineWidth = r * 0.03;
          ctx.beginPath();
          ctx.roundRect(r * 0.18, -r * 0.09, r * 0.36, r * 0.18, r * 0.08);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(r * 0.52, -r * 0.06, r * 0.08, 0, Math.PI * 2);
          ctx.arc(r * 0.52, r * 0.06, r * 0.08, 0, Math.PI * 2);
          ctx.fill();

          // Meaty crispy part
          const g = ctx.createRadialGradient(-r * 0.15, -r * 0.12, r * 0.06, 0, 0, r * 0.46);
          g.addColorStop(0, baseCol);
          g.addColorStop(1, darkCol);
          ctx.fillStyle = g;
          ctx.strokeStyle = '#732B09';
          ctx.lineWidth = r * 0.045;
          ctx.beginPath();
          ctx.ellipse(-r * 0.08, 0, r * 0.38, r * 0.27, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        };

        drawDrumstick(-r * 0.04, -r * 0.14, -0.45, '#F5A338', '#C66417');
        drawDrumstick(r * 0.06, r * 0.24, 0.38, '#EA6428', '#A8320D');

        // Sesame seeds
        ctx.fillStyle = '#FFF6D1';
        for (const [sx, sy] of [[-0.18, -0.22], [0.04, -0.1], [-0.08, 0.22], [0.14, 0.3]]) {
          ctx.beginPath();
          ctx.arc(sx * r, sy * r, r * 0.032, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 9: {
        // 왕족발 (King Jokbal Platter)
        // Festive dark tray background
        ctx.fillStyle = '#2B1E18';
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Fresh green lettuce leaves bed
        ctx.fillStyle = '#5BB34B';
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.34, 0, Math.PI * 2);
          ctx.fill();
        }

        // Main glossy braised jokbal mound
        const meatGrad = ctx.createRadialGradient(-r * 0.15, -r * 0.18, r * 0.1, 0, 0, r * 0.65);
        meatGrad.addColorStop(0, '#D46E42');
        meatGrad.addColorStop(0.55, '#9F4222');
        meatGrad.addColorStop(1, '#5D200E');
        ctx.fillStyle = meatGrad;
        ctx.strokeStyle = '#3F1407';
        ctx.lineWidth = r * 0.045;
        ctx.beginPath();
        ctx.arc(0, r * 0.04, r * 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tender sliced meat arcs
        ctx.strokeStyle = '#F2C19E';
        ctx.lineWidth = r * 0.045;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.arc(0, r * 0.08 + i * r * 0.14, r * 0.38 - Math.abs(i) * r * 0.06, 0.25, Math.PI - 0.25);
          ctx.stroke();
        }

        // Garlic slices & ssamjang
        ctx.fillStyle = '#FFF5D6';
        ctx.beginPath();
        ctx.ellipse(-r * 0.36, -r * 0.28, r * 0.12, r * 0.08, 0.4, 0, Math.PI * 2);
        ctx.ellipse(r * 0.36, -r * 0.26, r * 0.11, r * 0.08, -0.3, 0, Math.PI * 2);
        ctx.fill();

        // Crown / 왕 badge shimmer
        ctx.fillStyle = '#FFD34E';
        ctx.beginPath();
        ctx.moveTo(-r * 0.22, -r * 0.42);
        ctx.lineTo(-r * 0.15, -r * 0.6);
        ctx.lineTo(0, -r * 0.48);
        ctx.lineTo(r * 0.15, -r * 0.6);
        ctx.lineTo(r * 0.22, -r * 0.42);
        ctx.closePath();
        ctx.fill();
        break;
      }
    }

    // Subtle top glossy highlight for tactile 2D sticker shine
    const gloss = ctx.createRadialGradient(-r * 0.34, -r * 0.38, r * 0.05, -r * 0.3, -r * 0.3, r * 0.65);
    gloss.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gloss;
    ctx.beginPath();
    ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  function getSprite(tier, displayRadius) {
    const bucket = Math.round(displayRadius);
    const key = `${tier}_${bucket}`;
    if (spriteCache.has(key)) return spriteCache.get(key);

    const scale = 3; // Crisp on Retina/HiDPI
    const size = Math.ceil((bucket + 4) * 2 * scale);
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);
    ctx.translate(bucket + 4, bucket + 4);
    drawBunsikArtwork(ctx, tier, bucket);

    spriteCache.set(key, c);
    return c;
  }

  function drawItemIcon(canvas, tier) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    drawBunsikArtwork(ctx, tier, Math.min(w, h) * 0.44);
    ctx.restore();
  }

  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.particles = [];
      this.popups = [];
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this._resizeCanvas();
    }

    _resizeCanvas() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.canvas.width = Math.round(WORLD_W * this.dpr);
      this.canvas.height = Math.round(WORLD_H * this.dpr);
    }

    spawnMergeBurst(x, y, tier, labelText, isMaxClear = false) {
      const def = ITEMS[tier];
      const count = isMaxClear ? 34 : 16;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = (isMaxClear ? 130 : 75) + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 35,
          size: (isMaxClear ? 5.5 : 3.5) + Math.random() * 3.5,
          color: i % 3 === 0 ? '#FFD147' : (i % 2 === 0 ? def.color : '#FF5A36'),
          life: 1,
          decay: isMaxClear ? 1.15 : 1.75
        });
      }

      if (labelText) {
        this.popups.push({
          x: Math.max(55, Math.min(WORLD_W - 55, x)),
          y: Math.max(40, y - 10),
          text: labelText,
          color: isMaxClear ? '#D94126' : '#3B2314',
          life: 1,
          scale: isMaxClear ? 1.3 : 1
        });
      }
    }

    updateEffects(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= 38 * dt;
        pop.life -= 0.95 * dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }
    }

    render(world, state) {
      const ctx = this.ctx;
      const dpr = this.dpr;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Background (warm melamine tray interior)
      ctx.fillStyle = '#FFFBF2';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Subtle kitchen tile lines inside tray
      ctx.strokeStyle = 'rgba(217, 150, 88, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 42; gx < WORLD_W; gx += 42) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, WORLD_H);
        ctx.stroke();
      }
      for (let gy = 42; gy < WORLD_H; gy += 42) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(WORLD_W, gy);
        ctx.stroke();
      }

      // Subtle watermark
      ctx.save();
      ctx.fillStyle = 'rgba(190, 145, 95, 0.11)';
      ctx.font = '700 44px "Jua", "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('밈집분식', WORLD_W / 2, WORLD_H * 0.54);
      ctx.restore();

      // Drop zone header tint above danger line
      ctx.fillStyle = 'rgba(255, 240, 219, 0.48)';
      ctx.fillRect(0, 0, WORLD_W, DANGER_Y);

      // 2. Danger Line
      const dangerRatio = Math.min(1, world.dangerTimer / DANGER_LIMIT_SEC);
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = world.isDanger ? 3 : 2;
      ctx.strokeStyle = world.isDanger
        ? `rgba(217, 36, 20, ${0.65 + 0.35 * Math.sin(performance.now() * 0.015)})`
        : 'rgba(217, 65, 38, 0.42)';
      ctx.beginPath();
      ctx.moveTo(0, DANGER_Y);
      ctx.lineTo(WORLD_W, DANGER_Y);
      ctx.stroke();
      ctx.restore();

      if (dangerRatio > 0.12) {
        ctx.fillStyle = 'rgba(217, 36, 20, 0.85)';
        ctx.fillRect(0, DANGER_Y - 3, WORLD_W * dangerRatio, 3);
      }

      // 3. Guideline + Ghost + Pending Drop Item
      if (!world.gameOver && state.canDrop && state.currentTier !== null) {
        const def = ITEMS[state.currentTier];
        const r = def.radius;
        const x = Math.max(r + 2, Math.min(WORLD_W - r - 2, state.aimX));
        const targetY = world.findDropTargetY(x, r);

        // Vertical dashed guideline
        ctx.save();
        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = 'rgba(130, 82, 48, 0.38)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, SPAWN_Y + r);
        ctx.lineTo(x, targetY);
        ctx.stroke();
        ctx.restore();

        // Landing ghost ring
        ctx.save();
        ctx.strokeStyle = 'rgba(217, 65, 38, 0.25)';
        ctx.fillStyle = 'rgba(244, 162, 54, 0.08)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, targetY, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Ready-to-drop item at top
        const sprite = getSprite(state.currentTier, r);
        const drawSize = (r + 4) * 2;
        ctx.save();
        ctx.translate(x, SPAWN_Y);
        ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        ctx.restore();
      }

      // 4. Physics Bodies
      for (let i = 0; i < world.bodies.length; i++) {
        const b = world.bodies[i];
        const sprite = getSprite(b.tier, b.r);
        const drawSize = (b.r + 4) * 2;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        ctx.scale(b.scale, b.scale);
        ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);

        if (b.hitFlash > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${b.hitFlash * 0.48})`;
          ctx.beginPath();
          ctx.arc(0, 0, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Merge Particles
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. Floating Score / Combo Popups
      for (let i = 0; i < this.popups.length; i++) {
        const pop = this.popups[i];
        ctx.save();
        ctx.globalAlpha = Math.min(1, pop.life * 1.3);
        ctx.font = `700 ${Math.round(18 * pop.scale)}px "Jua", "Noto Sans KR", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#FFFDF8';
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  window.BunsikRenderer = {
    drawBunsikArtwork,
    drawItemIcon,
    GameRenderer
  };
})();
