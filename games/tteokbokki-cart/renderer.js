'use strict';

window.RENDERER = (() => {
  // Crisp inline SVG badges for ingredients (zero external assets)
  function ingredientSVG(id, size = 34) {
    const s = size;
    switch (id) {
      case 'tteok':
        return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">
          <g transform="rotate(-18 24 24)">
            <rect x="7" y="13" width="28" height="10" rx="5" fill="#fff5e4" stroke="#cf2e1d" stroke-width="2.4"/>
            <path d="M13 17h15" stroke="#ff9a76" stroke-width="2" stroke-linecap="round"/>
          </g>
          <g transform="rotate(14 26 30)">
            <rect x="11" y="25" width="28" height="10" rx="5" fill="#ffe8cc" stroke="#cf2e1d" stroke-width="2.4"/>
            <path d="M17 29h14" stroke="#ff825c" stroke-width="2" stroke-linecap="round"/>
          </g>
          <circle cx="35" cy="14" r="2.2" fill="#e53524"/>
          <circle cx="11" cy="34" r="1.8" fill="#46a34c"/>
        </svg>`;
      case 'eomuk':
        return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">
          <line x1="10" y1="39" x2="38" y2="9" stroke="#a66c38" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M15 31 C11 26, 21 23, 18 18 C15 13, 27 15, 29 11 C33 15, 36 21, 31 24 C26 27, 34 31, 25 35 C20 37, 17 34, 15 31 Z" fill="#f3c47a" stroke="#9e6224" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="23" cy="21" r="1.5" fill="#c9893e"/>
          <circle cx="27" cy="28" r="1.5" fill="#c9893e"/>
        </svg>`;
      case 'egg':
        return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">
          <ellipse cx="24" cy="25" rx="15" ry="18" fill="#fffef9" stroke="#d9b98b" stroke-width="2.4"/>
          <ellipse cx="24" cy="28" rx="8.5" ry="9" fill="#ffad1f" stroke="#df7a08" stroke-width="1.6"/>
          <ellipse cx="21.5" cy="24.5" rx="2.8" ry="2.2" fill="#ffe28a" opacity="0.85"/>
        </svg>`;
      case 'twigim':
        return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">
          <path d="M10 31 C10 21, 20 14, 33 13 C38 13, 41 18, 37 24 C32 32, 22 36, 13 35 Z" fill="#f7b93e" stroke="#b3680e" stroke-width="2.4"/>
          <path d="M35 15 L43 10 L40 19 Z" fill="#e65025" stroke="#9c290c" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="19" cy="25" r="2.2" fill="#ffd978"/>
          <circle cx="26" cy="21" r="2" fill="#ffd978"/>
          <circle cx="24" cy="29" r="1.8" fill="#d98614"/>
          <circle cx="31" cy="24" r="1.7" fill="#d98614"/>
        </svg>`;
      case 'sundae':
        return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">
          <ellipse cx="19" cy="28" rx="11" ry="8.5" transform="rotate(-14 19 28)" fill="#4a343b" stroke="#23161b" stroke-width="2.2"/>
          <ellipse cx="19" cy="27.5" rx="7.5" ry="5.5" transform="rotate(-14 19 27.5)" fill="#70535c"/>
          <circle cx="16" cy="27" r="1.3" fill="#d8c3c8"/>
          <circle cx="21" cy="29" r="1.2" fill="#d8c3c8"/>
          <ellipse cx="30" cy="21" rx="11" ry="8.5" transform="rotate(14 30 21)" fill="#593f47" stroke="#23161b" stroke-width="2.2"/>
          <ellipse cx="30" cy="20.5" rx="7.5" ry="5.5" transform="rotate(14 30 20.5)" fill="#7d5d67"/>
          <circle cx="28" cy="19" r="1.4" fill="#e2d0d4"/>
          <circle cx="33" cy="21.5" r="1.3" fill="#e2d0d4"/>
          <circle cx="30" cy="23" r="1.1" fill="#5da653"/>
        </svg>`;
      default:
        return '';
    }
  }

  function spiceSVG(spiceId, size = 20) {
    if (spiceId === 'mild') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3C9 7 6 10 6 14a6 6 0 0 0 12 0c0-4-3-7-6-11z" fill="#ff9838" stroke="#b8430b" stroke-width="1.6"/>
        <circle cx="10.5" cy="14.5" r="1.7" fill="#ffe1a8"/>
      </svg>`;
    }
    if (spiceId === 'medium') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M15.5 4.5c2 0 3.5 1.4 3.5 3.2 0 5.5-4.8 11.8-11.5 12.8-1.5.2-2.5-.8-2-2.2 1.2-3.2 4.8-5.5 6.8-9.5.7-1.5 1.5-4.3 3.2-4.3z" fill="#e53524" stroke="#851109" stroke-width="1.6"/>
        <path d="M15.5 4.5c.3-1.4 1.2-2.2 2.4-2.5" fill="none" stroke="#368c44" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2c2.8 3.6 6.5 6.3 6.5 11.2A6.5 6.5 0 0 1 5.5 13.2C5.5 9.8 7.6 7.4 9 5.8c.2 2 1.2 2.9 2.2 2.6C10.5 6.2 11 3.7 12 2z" fill="#d91828" stroke="#61070f" stroke-width="1.5"/>
      <path d="M12 10c1.4 1.7 3 3.1 3 5.2a3 3 0 0 1-6 0c0-1.9 1.3-3.4 3-5.2z" fill="#ffca3a"/>
    </svg>`;
  }

  function customerAvatarSVG(customer, patienceRatio, reaction) {
    const isAngry = reaction === 'wrong' || patienceRatio < 0.28;
    const isHappy = reaction === 'happy';
    const browY = isAngry ? 24 : 22;
    const leftBrow = isAngry ? 'M17 22 L23 25' : 'M17 22 Q20 20 23 22';
    const rightBrow = isAngry ? 'M35 22 L29 25' : 'M29 22 Q32 20 35 22';
    const mouth = isHappy
      ? '<path d="M21 33 Q26 39 31 33" fill="none" stroke="#7a2c24" stroke-width="2.4" stroke-linecap="round"/>'
      : isAngry
        ? '<path d="M21 36 Q26 32 31 36" fill="none" stroke="#7a2c24" stroke-width="2.4" stroke-linecap="round"/>'
        : '<path d="M22 34 Q26 36.5 30 34" fill="none" stroke="#7a2c24" stroke-width="2.2" stroke-linecap="round"/>';
    const crown = customer.vip
      ? '<path d="M17 12 L20 6 L26 10 L32 6 L35 12 Z" fill="#facc15" stroke="#b45309" stroke-width="1.5" stroke-linejoin="round"/>'
      : '';
    const blush = isHappy || customer.prefersLava
      ? '<circle cx="17.5" cy="31" r="2.4" fill="#ff7d7d" opacity="0.55"/><circle cx="34.5" cy="31" r="2.4" fill="#ff7d7d" opacity="0.55"/>'
      : '';

    return `<svg width="46" height="46" viewBox="0 0 52 52" aria-hidden="true">
      <circle cx="26" cy="26" r="24" fill="${customer.vip ? '#fff4cc' : '#ffefe0'}" stroke="${customer.vip ? '#eab308' : '#e5c4a1'}" stroke-width="2"/>
      <path d="M11 47 C13 38, 39 38, 41 47 Z" fill="${customer.shirt}"/>
      <circle cx="26" cy="26" r="13.5" fill="${customer.skin}"/>
      <path d="M12.5 24 C12.5 13, 39.5 13, 39.5 24 C36 18, 16 18, 12.5 24 Z" fill="${customer.hair}"/>
      ${crown}
      ${blush}
      <path d="${leftBrow}" fill="none" stroke="${customer.hair}" stroke-width="2" stroke-linecap="round"/>
      <path d="${rightBrow}" fill="none" stroke="${customer.hair}" stroke-width="2" stroke-linecap="round"/>
      <circle cx="20.5" cy="${browY + 4.5}" r="2.1" fill="#1e1b18"/>
      <circle cx="31.5" cy="${browY + 4.5}" r="2.1" fill="#1e1b18"/>
      ${mouth}
    </svg>`;
  }

  // Live animated cooking griddle & green melamine plate canvas
  class PlateCanvas {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.bubbles = [];
      this.steam = [];
      this.floats = [];
      this.splash = 0;
      this.platePop = 0;
      this.time = 0;

      for (let i = 0; i < 14; i++) {
        this.bubbles.push({
          x: Math.random(),
          y: Math.random(),
          r: 2 + Math.random() * 5,
          phase: Math.random() * Math.PI * 2,
          speed: 1.5 + Math.random() * 2.2
        });
      }
      for (let i = 0; i < 10; i++) {
        this.steam.push({
          x: 0.25 + Math.random() * 0.5,
          y: Math.random(),
          r: 8 + Math.random() * 14,
          speed: 0.22 + Math.random() * 0.25,
          drift: (Math.random() - 0.5) * 0.08
        });
      }
    }

    triggerSplash() {
      this.splash = 1;
    }

    triggerPop() {
      this.platePop = 1;
    }

    addFloat(text, color = '#fff7ed') {
      this.floats.push({
        text,
        color,
        x: 0.5 + (Math.random() - 0.5) * 0.28,
        y: 0.48,
        life: 1.0
      });
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    render(dt, state) {
      this.resize();
      const ctx = this.ctx;
      const W = this.canvas.width;
      const H = this.canvas.height;
      if (!W || !H) return;

      this.time += dt;
      this.splash = Math.max(0, this.splash - dt * 3.5);
      this.platePop = Math.max(0, this.platePop - dt * 4.5);

      ctx.clearRect(0, 0, W, H);

      // Stainless steel counter background with warm pojangmacha lamp glow
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, state.fever ? '#3e1e10' : '#261e1d');
      bgGrad.addColorStop(0.55, state.fever ? '#4c2614' : '#312827');
      bgGrad.addColorStop(1, '#1d1716');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Brushed metal horizontal lines
      ctx.strokeStyle = 'rgba(255, 240, 220, 0.045)';
      ctx.lineWidth = Math.max(1, H * 0.004);
      for (let y = H * 0.12; y < H; y += H * 0.14) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Left mini bubbling broth pan (visual atmosphere)
      const panX = W * 0.16;
      const panY = H * 0.56;
      const panRx = W * 0.125;
      const panRy = H * 0.34;
      ctx.save();
      ctx.fillStyle = '#5a5f66';
      ctx.beginPath();
      ctx.ellipse(panX, panY, panRx + 5, panRy + 5, 0, 0, Math.PI * 2);
      ctx.fill();
      const potGrad = ctx.createRadialGradient(panX - panRx * 0.2, panY - panRy * 0.2, 4, panX, panY, panRx);
      potGrad.addColorStop(0, state.fever ? '#ff4d1a' : '#df2f1c');
      potGrad.addColorStop(1, '#7a0d08');
      ctx.fillStyle = potGrad;
      ctx.beginPath();
      ctx.ellipse(panX, panY, panRx, panRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated bubbles in pot
      for (let i = 0; i < 6; i++) {
        const b = this.bubbles[i];
        const t = (this.time * b.speed + b.phase) % (Math.PI * 2);
        const r = Math.max(1.5, Math.sin(t) * b.r * (H / 160));
        if (r > 1.8) {
          ctx.fillStyle = 'rgba(255, 180, 120, 0.55)';
          ctx.beginPath();
          ctx.arc(panX + (b.x - 0.5) * panRx * 1.2, panY + (b.y - 0.5) * panRy * 1.1, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Right mini golden fryer basket (visual atmosphere)
      const fryX = W * 0.84;
      const fryY = H * 0.56;
      const fryRx = W * 0.12;
      const fryRy = H * 0.32;
      ctx.save();
      ctx.fillStyle = '#4f545c';
      ctx.beginPath();
      ctx.roundRect(fryX - fryRx, fryY - fryRy, fryRx * 2, fryRy * 2, H * 0.1);
      ctx.fill();
      const oilGrad = ctx.createLinearGradient(fryX, fryY - fryRy, fryX, fryY + fryRy);
      oilGrad.addColorStop(0, '#f3b738');
      oilGrad.addColorStop(1, '#b8720c');
      ctx.fillStyle = oilGrad;
      ctx.beginPath();
      ctx.roundRect(fryX - fryRx + 5, fryY - fryRy + 5, fryRx * 2 - 10, fryRy * 2 - 10, H * 0.08);
      ctx.fill();
      // Sizzle sparkles
      for (let i = 6; i < 12; i++) {
        const b = this.bubbles[i];
        const pulse = Math.abs(Math.sin(this.time * (b.speed + 1.4) + b.phase));
        ctx.fillStyle = `rgba(255, 250, 210, ${0.25 + pulse * 0.55})`;
        ctx.beginPath();
        ctx.arc(fryX + (b.x - 0.5) * fryRx * 1.3, fryY + (b.y - 0.5) * fryRy * 1.2, 2 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Center hero: Classic Korean Green Melamine Snack Plate (초록 분식 접시)
      const cx = W * 0.5;
      const cy = H * 0.56;
      const scalePop = 1 + this.platePop * 0.055;
      const rx = W * 0.255 * scalePop;
      const ry = H * 0.37 * scalePop;

      ctx.save();
      // Soft plate shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + H * 0.055, rx * 1.03, ry * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();

      // Outer green melamine rim
      const plateGrad = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
      plateGrad.addColorStop(0, '#2bb884');
      plateGrad.addColorStop(0.55, '#198c61');
      plateGrad.addColorStop(1, '#105c40');
      ctx.fillStyle = plateGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner plate recess
      ctx.fillStyle = '#e5f4ec';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.84, ry * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();

      // Selected spice broth pool inside plate
      const spice = state.plate.spice
        ? window.GAME_DATA.SPICES.find((s) => s.id === state.plate.spice)
        : null;

      if (spice) {
        const sScale = 0.8 + this.splash * 0.08;
        const sauceGrad = ctx.createRadialGradient(
          cx - rx * 0.14,
          cy - ry * 0.14,
          rx * 0.08,
          cx,
          cy,
          rx * 0.82
        );
        sauceGrad.addColorStop(0, spice.brothTop);
        sauceGrad.addColorStop(1, spice.brothBottom);
        ctx.fillStyle = sauceGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * sScale, ry * (sScale - 0.05), 0, 0, Math.PI * 2);
        ctx.fill();

        // Glossy sheen
        ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.beginPath();
        ctx.ellipse(cx - rx * 0.22, cy - ry * 0.2, rx * 0.25, ry * 0.12, -0.22, 0, Math.PI * 2);
        ctx.fill();

        // Lava chili flakes
        if (spice.id === 'lava') {
          ctx.fillStyle = '#ffca3a';
          for (let i = 0; i < 8; i++) {
            const ang = i * 0.8 + Math.sin(this.time * 2 + i) * 0.1;
            const rr = (0.25 + (i % 3) * 0.16);
            ctx.beginPath();
            ctx.arc(cx + Math.cos(ang) * rx * rr, cy + Math.sin(ang) * ry * rr * 0.8, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        // Subtle prompt ring when plate is empty
        ctx.strokeStyle = 'rgba(25, 140, 97, 0.28)';
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.65, ry * 0.58, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw plated ingredients nicely arranged on the plate
      const items = [];
      for (const [id, qty] of Object.entries(state.plate.items)) {
        for (let k = 0; k < qty; k++) items.push(id);
      }

      const positions = [
        { dx: -0.32, dy: -0.1 },
        { dx: 0.26, dy: -0.14 },
        { dx: 0.0, dy: 0.15 },
        { dx: -0.26, dy: 0.22 },
        { dx: 0.32, dy: 0.18 },
        { dx: 0.0, dy: -0.24 },
        { dx: -0.05, dy: -0.02 }
      ];

      items.forEach((id, idx) => {
        const pos = positions[idx % positions.length];
        const ix = cx + pos.dx * rx;
        const iy = cy + pos.dy * ry;
        this.drawPlatedItem(ctx, id, ix, iy, Math.min(rx, ry) * 0.42);
      });

      // Green onion garnish when spice + at least 1 item are present
      if (spice && items.length > 0) {
        ctx.fillStyle = '#5cd666';
        for (let i = 0; i < 5; i++) {
          const gx = cx + ((i - 2) * rx * 0.14);
          const gy = cy + Math.sin(i * 1.9) * ry * 0.2;
          ctx.beginPath();
          ctx.ellipse(gx, gy, rx * 0.032, ry * 0.038, i * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();

      // Rising warm steam particles
      ctx.save();
      for (const s of this.steam) {
        s.y -= dt * s.speed * (state.fever ? 1.5 : 1);
        if (s.y < -0.1) {
          s.y = 0.85;
          s.x = 0.32 + Math.random() * 0.36;
        }
        const alpha = Math.sin(Math.max(0, Math.min(1, s.y)) * Math.PI) * (spice ? 0.17 : 0.08);
        ctx.fillStyle = state.fever
          ? `rgba(255, 224, 150, ${alpha})`
          : `rgba(255, 248, 240, ${alpha})`;
        ctx.beginPath();
        ctx.arc((s.x + Math.sin(this.time * 2 + s.r) * 0.02) * W, s.y * H, s.r * (H / 160), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Floating feedback popups
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        f.life -= dt * 1.15;
        f.y -= dt * 0.34;
        if (f.life <= 0) {
          this.floats.splice(i, 1);
          continue;
        }
        const fontSize = Math.round(H * 0.14);
        ctx.font = `800 ${fontSize}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
        ctx.globalAlpha = Math.min(1, f.life * 1.5);
        ctx.strokeStyle = 'rgba(20, 10, 8, 0.85)';
        ctx.lineWidth = Math.max(3, fontSize * 0.18);
        ctx.strokeText(f.text, f.x * W, f.y * H);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x * W, f.y * H);
      }
      ctx.restore();
    }

    drawPlatedItem(ctx, id, x, y, r) {
      ctx.save();
      ctx.translate(x, y);
      if (id === 'tteok') {
        ctx.rotate(-0.32);
        ctx.fillStyle = '#fff3de';
        ctx.strokeStyle = '#c82918';
        ctx.lineWidth = Math.max(2, r * 0.11);
        ctx.beginPath();
        ctx.roundRect(-r * 0.95, -r * 0.36, r * 1.9, r * 0.72, r * 0.35);
        ctx.fill();
        ctx.stroke();
      } else if (id === 'eomuk') {
        ctx.fillStyle = '#f2bf72';
        ctx.strokeStyle = '#995c1e';
        ctx.lineWidth = Math.max(2, r * 0.1);
        ctx.beginPath();
        ctx.moveTo(-r * 0.85, r * 0.25);
        ctx.quadraticCurveTo(-r * 0.4, -r * 0.75, 0, -r * 0.15);
        ctx.quadraticCurveTo(r * 0.45, -r * 0.7, r * 0.85, r * 0.25);
        ctx.quadraticCurveTo(0, r * 0.65, -r * 0.85, r * 0.25);
        ctx.fill();
        ctx.stroke();
      } else if (id === 'egg') {
        ctx.fillStyle = '#fffef9';
        ctx.strokeStyle = '#d4b484';
        ctx.lineWidth = Math.max(1.8, r * 0.09);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.72, r * 0.86, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffae19';
        ctx.beginPath();
        ctx.arc(0, r * 0.1, r * 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (id === 'twigim') {
        ctx.rotate(-0.2);
        ctx.fillStyle = '#f7b93e';
        ctx.strokeStyle = '#ad630c';
        ctx.lineWidth = Math.max(2, r * 0.1);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.96, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e54d22';
        ctx.beginPath();
        ctx.moveTo(r * 0.85, -r * 0.1);
        ctx.lineTo(r * 1.25, -r * 0.35);
        ctx.lineTo(r * 1.15, r * 0.22);
        ctx.closePath();
        ctx.fill();
      } else if (id === 'sundae') {
        ctx.fillStyle = '#4e363e';
        ctx.strokeStyle = '#23151a';
        ctx.lineWidth = Math.max(2, r * 0.1);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.82, r * 0.6, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#755661';
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.04, r * 0.56, r * 0.38, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dfd0d4';
        ctx.beginPath();
        ctx.arc(-r * 0.18, -r * 0.08, r * 0.1, 0, Math.PI * 2);
        ctx.arc(r * 0.18, r * 0.06, r * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  return {
    ingredientSVG,
    spiceSVG,
    customerAvatarSVG,
    PlateCanvas
  };
})();
