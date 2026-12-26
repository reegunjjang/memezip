/* 손님들. 머리 반지름 1을 기준으로 그립니다. */
'use strict';
const LOOK = {
  student: { skin: '#ffdcc2', hair: '#3a2420', top: '#2f4a7a', top2: '#fff' },
  kid: { skin: '#ffd9ba', hair: '#4a2c1c', top: '#ffcf3a', top2: '#2c7fc9' },
  office: { skin: '#f6cfae', hair: '#23201f', top: '#5c6b7c', top2: '#fff' },
  halmae: { skin: '#f3cba8', hair: '#8d8a92', top: '#c23b72', top2: '#ffd4e4' },
  gym: { skin: '#e5a97c', hair: '#1f1a18', top: '#1f242c', top2: '#ff6a3d' },
  mz: { skin: '#ffe0cb', hair: '#e9c97a', top: '#7fae8f', top2: '#f4efe2' },
  dentist: { skin: '#f9d6ba', hair: '#4d3b33', top: '#f7fbfc', top2: '#7cc3cf' },
  bj: { skin: '#ffdfce', hair: '#ff6f91', top: '#3b2a52', top2: '#ffe45c' }
};
function person(c, type, x, y, s, face, t, flip) {
  const L = LOOK[type]; c.save(); c.translate(x, y); c.scale(s * (flip ? -1 : 1), s); c.lineCap = 'round'; c.lineJoin = 'round';
  const ln = (w, col, f) => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); f(); c.stroke(); };
  /* 뒤쪽 머리와 소품 */
  if (type === 'bj') { ln(0.16, '#fff', () => c.arc(0, -0.1, 1.62, 0, TAU)); ln(0.05, 'rgba(255,240,190,.9)', () => c.arc(0, -0.1, 1.76, 0, TAU)); }
  if (type === 'student') { c.fillStyle = L.hair; rr(c, -1.06, -0.8, 2.12, 2.4, 0.8); c.fill(); }
  if (type === 'bj') { c.fillStyle = L.hair; el(c, -1.05, 0.5, 0.42, 0.95, 0.25); c.fill(); el(c, 1.05, 0.5, 0.42, 0.95, -0.25); c.fill(); }
  /* 몸 */
  const bw = type === 'gym' ? 1.75 : type === 'kid' ? 1.05 : 1.32;
  if (type === 'gym') { c.fillStyle = L.skin; el(c, -1.45, 1.75, 0.55, 0.62); c.fill(); el(c, 1.45, 1.75, 0.55, 0.62); c.fill(); }
  c.beginPath(); c.moveTo(-bw, 3.2); c.bezierCurveTo(-bw, 1.5, -bw * 0.8, 1.16, -0.38, 1.02); c.lineTo(0.38, 1.02); c.bezierCurveTo(bw * 0.8, 1.16, bw, 1.5, bw, 3.2); c.closePath(); c.fillStyle = type === 'gym' ? L.skin : L.top; c.fill();
  if (type === 'gym') { c.beginPath(); c.moveTo(-0.95, 3.2); c.lineTo(-0.95, 2.1); c.quadraticCurveTo(-0.62, 1.7, -0.6, 1.08); c.lineTo(-0.36, 1.08); c.quadraticCurveTo(0, 1.75, 0.36, 1.08); c.lineTo(0.6, 1.08); c.quadraticCurveTo(0.62, 1.7, 0.95, 2.1); c.lineTo(0.95, 3.2); c.closePath(); c.fillStyle = L.top; c.fill(); c.fillStyle = L.top2; c.fillRect(-0.95, 2.35, 1.9, 0.14); }
  c.fillStyle = L.skin; rr(c, -0.26, 0.7, 0.52, 0.62, 0.2); c.fill(); c.fillStyle = 'rgba(120,50,30,.18)'; el(c, 0, 0.98, 0.3, 0.12); c.fill();
  if (type === 'student') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-0.62, 1.1); c.lineTo(0, 1.7); c.lineTo(0.62, 1.1); c.lineTo(0.3, 1.02); c.lineTo(0, 1.34); c.lineTo(-0.3, 1.02); c.closePath(); c.fill(); c.fillStyle = '#d3213d'; c.beginPath(); c.moveTo(0, 1.55); c.lineTo(-0.32, 1.4); c.lineTo(-0.32, 1.78); c.lineTo(0.32, 1.4); c.lineTo(0.32, 1.78); c.closePath(); c.fill(); }
  if (type === 'kid') { c.fillStyle = L.top2; c.fillRect(-0.86, 1.3, 0.26, 2); c.fillRect(0.6, 1.3, 0.26, 2); }
  if (type === 'office') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-0.4, 1.02); c.lineTo(0, 1.95); c.lineTo(0.4, 1.02); c.fill(); c.fillStyle = '#a92340'; c.beginPath(); c.moveTo(-0.1, 1.2); c.lineTo(0.1, 1.2); c.lineTo(0.15, 1.85); c.lineTo(0, 2.0); c.lineTo(-0.15, 1.85); c.fill(); ln(0.07, '#2c7fc9', () => { c.moveTo(-0.52, 1.08); c.lineTo(0.42, 2.2); }); rr(c, 0.25, 2.12, 0.42, 0.5, 0.06); c.fillStyle = '#fff'; c.fill(); }
  if (type === 'halmae') { c.fillStyle = L.top2; [[-0.8, 1.6], [0.75, 1.55], [-0.3, 2], [0.35, 2.1], [-0.95, 2.3], [0.95, 2.25]].forEach(p => { for (let i = 0; i < 5; i++) { el(c, p[0] + Math.cos(i * 1.257) * 0.12, p[1] + Math.sin(i * 1.257) * 0.12, 0.08); c.fill(); } }); }
  if (type === 'mz') { c.fillStyle = L.top2; rr(c, -0.7, 1.6, 1.4, 0.5, 0.08); c.fill(); c.fillStyle = '#4a6b56'; c.font = '0.34px ' + FD; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('과제중', 0, 1.87); }
  if (type === 'dentist') { ln(0.06, '#a9c9cf', () => { c.moveTo(0, 1.4); c.lineTo(0, 3); }); c.fillStyle = L.top2; c.beginPath(); c.moveTo(-0.42, 1.03); c.lineTo(0, 1.62); c.lineTo(0.42, 1.03); c.fill(); c.fillStyle = '#fff'; c.font = '0.4px ' + FD; }
  if (type === 'bj') { ln(0.1, L.top2, () => { c.moveTo(-1, 1.7); c.lineTo(-0.5, 3); c.moveTo(1, 1.7); c.lineTo(0.5, 3); }); c.save(); c.translate(1.15, 2.0); c.rotate(0.12); ln(0.1, '#777', () => { c.moveTo(0, 0.4); c.lineTo(0, 1.2); }); rr(c, -0.34, -0.55, 0.68, 1.1, 0.12); c.fillStyle = '#15121c'; c.fill(); el(c, 0, -0.38, 0.08); c.fillStyle = '#e0263f'; c.fill(); c.restore(); }
  /* 머리 */
  c.fillStyle = L.skin; el(c, -0.95, 0.1, 0.18, 0.24); c.fill(); el(c, 0.95, 0.1, 0.18, 0.24); c.fill();
  c.beginPath(); c.moveTo(-0.96, -0.2); c.bezierCurveTo(-1, 0.75, -0.5, 1.06, 0, 1.06); c.bezierCurveTo(0.5, 1.06, 1, 0.75, 0.96, -0.2); c.bezierCurveTo(0.9, -1.15, -0.9, -1.15, -0.96, -0.2); c.fill();
  c.fillStyle = 'rgba(240,90,90,.26)'; el(c, -0.56, 0.42, 0.2, 0.13); c.fill(); el(c, 0.56, 0.42, 0.2, 0.13); c.fill();
  /* 머리카락과 모자 */
  c.fillStyle = L.hair;
  if (type === 'student') {
    c.beginPath(); c.moveTo(-1.05, 0.2); c.bezierCurveTo(-1.2, -1.35, 1.2, -1.35, 1.05, 0.2); c.bezierCurveTo(0.98, -0.2, 0.8, -0.4, 0.62, -0.42); c.lineTo(-0.62, -0.42); c.bezierCurveTo(-0.8, -0.4, -0.98, -0.2, -1.05, 0.2); c.fill();
    rr(c, -0.5, -0.62, 1, 0.38, 0.19); c.fillStyle = '#ff9db4'; c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) { rr(c, -0.42 + i * 0.23, -0.56, 0.1, 0.26, 0.05); c.fill(); }
  } else if (type === 'kid') {
    c.beginPath(); c.moveTo(-1, 0.05); c.bezierCurveTo(-1.02, -0.4, -0.6, -0.5, 0, -0.5); c.bezierCurveTo(0.6, -0.5, 1.02, -0.4, 1, 0.05); c.lineTo(0.8, -0.3); c.lineTo(-0.8, -0.3); c.fill();
    c.beginPath(); c.moveTo(-1.02, -0.4); c.bezierCurveTo(-1, -1.5, 1, -1.5, 1.02, -0.4); c.closePath(); c.fillStyle = '#2c7fc9'; c.fill(); rr(c, -0.95, -0.52, 1.9, 0.26, 0.13); c.fillStyle = '#1d5c96'; c.fill(); el(c, 0, -0.84, 0.24); c.fillStyle = '#fff'; c.fill(); c.fillStyle = '#d3213d'; c.font = '0.32px ' + FD; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('학', 0, -0.82);
  } else if (type === 'office') {
    c.beginPath(); c.moveTo(-1.02, 0.02); c.bezierCurveTo(-1.2, -1.3, 1.15, -1.4, 1.02, 0.02); c.bezierCurveTo(0.95, -0.3, 0.85, -0.45, 0.72, -0.5); c.quadraticCurveTo(-0.1, -0.32, -0.55, -0.66); c.quadraticCurveTo(-0.9, -0.4, -1.02, 0.02); c.fill();
  } else if (type === 'halmae') {
    for (let i = 0; i < 12; i++) { const a = Math.PI + i / 11 * Math.PI; el(c, Math.cos(a) * 0.92, -0.18 + Math.sin(a) * 0.78, 0.31); c.fill(); }
    c.beginPath(); c.moveTo(-1.1, -0.42); c.quadraticCurveTo(0, -0.95, 1.1, -0.42); c.quadraticCurveTo(1.35, -0.02, 1.08, 0.02); c.quadraticCurveTo(0, -0.36, -1.08, 0.02); c.quadraticCurveTo(-1.35, -0.02, -1.1, -0.42); c.fillStyle = 'rgba(90,40,130,.8)'; c.fill(); ln(0.08, 'rgba(255,255,255,.45)', () => { c.moveTo(-0.7, -0.45); c.quadraticCurveTo(-0.2, -0.62, 0.2, -0.6); });
  } else if (type === 'gym') {
    c.beginPath(); c.moveTo(-0.96, -0.2); c.bezierCurveTo(-0.98, -1.12, 0.98, -1.12, 0.96, -0.2); c.bezierCurveTo(0.7, -0.62, -0.7, -0.62, -0.96, -0.2); c.fill(); c.fillStyle = L.top2; rr(c, -0.98, -0.52, 1.96, 0.2, 0.08); c.fill();
  } else if (type === 'mz') {
    c.beginPath(); c.moveTo(-1.08, 0.3); c.bezierCurveTo(-1.3, -1.4, 1.3, -1.4, 1.08, 0.3); c.quadraticCurveTo(0.95, -0.1, 0.8, -0.3); c.lineTo(0.35, -0.24); c.lineTo(0.12, -0.42); c.lineTo(-0.2, -0.2); c.lineTo(-0.45, -0.4); c.lineTo(-0.8, -0.16); c.quadraticCurveTo(-0.98, 0, -1.08, 0.3); c.fill(); c.fillStyle = '#5a4327'; c.beginPath(); c.moveTo(-0.45, -0.97); c.quadraticCurveTo(0, -0.7, 0.45, -0.97); c.quadraticCurveTo(0, -1.12, -0.45, -0.97); c.fill();
    ln(0.17, '#eceff1', () => c.arc(0, -0.1, 1.12, Math.PI * 1.08, Math.PI * 1.92)); c.fillStyle = '#eceff1'; rr(c, -1.3, -0.25, 0.38, 0.68, 0.16); c.fill(); rr(c, 0.92, -0.25, 0.38, 0.68, 0.16); c.fill();
  } else if (type === 'dentist') {
    c.beginPath(); c.moveTo(-1, 0); c.bezierCurveTo(-1.12, -1.25, 1.12, -1.25, 1, 0); c.bezierCurveTo(0.9, -0.5, 0.3, -0.62, -0.2, -0.6); c.bezierCurveTo(-0.7, -0.55, -0.9, -0.35, -1, 0); c.fill(); ln(0.08, '#5b6b73', () => { c.moveTo(-0.96, -0.42); c.quadraticCurveTo(0, -0.72, 0.96, -0.42); }); el(c, 0.05, -0.66, 0.24); c.fillStyle = '#dff3fa'; c.fill(); ln(0.06, '#7f98a3', () => c.arc(0.05, -0.66, 0.24, 0, TAU)); el(c, 0.05, -0.66, 0.07); c.fillStyle = '#5b6b73'; c.fill();
  } else if (type === 'bj') {
    c.beginPath(); c.moveTo(-1.06, 0.2); c.bezierCurveTo(-1.25, -1.4, 1.25, -1.4, 1.06, 0.2); c.quadraticCurveTo(0.95, -0.3, 0.4, -0.5); c.quadraticCurveTo(-0.3, -0.45, -0.75, -0.25); c.quadraticCurveTo(-0.98, -0.1, -1.06, 0.2); c.fill(); [-0.62, 0.62].forEach(p => { el(c, p, -1.08, 0.34); c.fillStyle = L.hair; c.fill(); el(c, p, -0.86, 0.14, 0.08); c.fillStyle = '#ffe45c'; c.fill(); });
  }
  /* 표정 */
  const ink = '#3b1a1f', blink = (t * 0.37 + x * 0.013) % 1 < 0.035;
  const eye = (f) => [-0.36, 0.36].forEach(f);
  if (face === 'perfect' || face === 'good') {
    eye(e => ln(0.1, ink, () => c.arc(e, 0.2, 0.15, Math.PI * 1.1, Math.PI * 1.9)));
    if (face === 'perfect') { c.beginPath(); c.arc(0, 0.44, 0.27, 0, Math.PI); c.closePath(); c.fillStyle = '#8f1d2c'; c.fill(); el(c, 0, 0.64, 0.14, 0.07); c.fillStyle = '#ff8b95'; c.fill(); } else ln(0.08, ink, () => c.arc(0, 0.42, 0.2, 0.2, Math.PI - 0.2));
  } else if (face === 'lumpy') {
    eye(e => { ln(0.09, ink, () => { c.moveTo(e - 0.13, 0.02); c.lineTo(e + 0.13, 0.26); c.moveTo(e + 0.13, 0.02); c.lineTo(e - 0.13, 0.26); }); });
    rr(c, -0.32, 0.42, 0.64, 0.4, 0.14); c.fillStyle = '#7a1424'; c.fill(); c.fillStyle = '#fff'; c.fillRect(-0.24, 0.43, 0.15, 0.15); c.fillRect(0.1, 0.43, 0.15, 0.15); const f = (t * 0.9) % 1; c.save(); c.translate(0.1 + f * 0.7, 0.7 + f * f * 1.2 - f * 0.6); c.rotate(f * 7); rr(c, -0.1, -0.1, 0.2, 0.22, 0.05); c.fillStyle = '#fff'; c.fill(); ln(0.035, '#9bb', () => c.rect(-0.1, -0.1, 0.2, 0.22)); c.restore();
  } else if (face === 'runny') {
    eye(e => { el(c, e, 0.16, 0.1, 0.12); c.fillStyle = ink; c.fill(); }); ln(0.08, ink, () => { c.moveTo(-0.26, 0.56); c.quadraticCurveTo(-0.13, 0.44, 0, 0.56); c.quadraticCurveTo(0.13, 0.68, 0.26, 0.56); }); c.fillStyle = 'rgba(247,180,66,.9)'; rr(c, -0.2, 0.6, 0.12, 0.42, 0.06); c.fill(); rr(c, 0.1, 0.6, 0.12, 0.6, 0.06); c.fill();
  } else if (face === 'burnt') {
    eye(e => ln(0.1, ink, () => { c.moveTo(e - 0.14, 0.16); c.lineTo(e + 0.14, 0.16); })); el(c, 0, 0.6, 0.16, 0.12); c.fillStyle = '#2a0f0a'; c.fill();
  } else {
    const mad = face === 'leave' || face === 'mad', wary = face === 'wary';
    if (blink) eye(e => ln(0.08, ink, () => { c.moveTo(e - 0.12, 0.17); c.lineTo(e + 0.12, 0.17); })); else eye(e => { el(c, e, 0.16, 0.11, 0.14); c.fillStyle = ink; c.fill(); el(c, e - 0.03, 0.11, 0.04); c.fillStyle = '#fff'; c.fill(); });
    if (mad) { eye(e => ln(0.1, ink, () => { c.moveTo(e - Math.sign(e) * 0.18, -0.02); c.lineTo(e + Math.sign(e) * 0.16, -0.18); })); ln(0.09, ink, () => c.arc(0, 0.78, 0.22, Math.PI * 1.15, Math.PI * 1.85)); }
    else if (wary) ln(0.08, ink, () => { c.moveTo(-0.18, 0.6); c.lineTo(0.18, 0.56); });
    else ln(0.08, ink, () => c.arc(0, 0.46, 0.17, 0.25, Math.PI - 0.25));
  }
  if (type === 'office') { ln(0.07, '#2a2a30', () => { c.rect(-0.62, -0.03, 0.5, 0.38); c.rect(0.12, -0.03, 0.5, 0.38); c.moveTo(-0.12, 0.1); c.lineTo(0.12, 0.1); }); }
  if (type === 'halmae' && !face) ln(0.04, 'rgba(120,60,40,.5)', () => { c.arc(-0.42, 0.5, 0.25, 2.2, 3.4); c.moveTo(0.67, 0.5); c.arc(0.42, 0.5, 0.25, -0.2, 0.9); });
  c.restore();
}
