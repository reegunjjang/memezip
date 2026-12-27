'use strict';
/* 모든 그림은 여기서 SVG 문자열로 그린다. 외부 이미지 없음. */
const Art = (() => {
  const O = '#1b212c', SK = '#f6cfa8', SK2 = '#e8b184';
  const P = (d, f, x = '') => `<path d="${d}" fill="${f}" stroke="${O}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
  const L = (d, w = 2.6, c = O, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const F = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
  const C = (x, y, r, f, s = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${s ? `stroke="${O}" stroke-width="2.6"` : ''}/>`;
  const E = (x, y, a, b, f, s = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${s ? `stroke="${O}" stroke-width="2.6"` : ''}/>`;
  const R = (x, y, w, h, r, f, s = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${s ? `stroke="${O}" stroke-width="2.6"` : ''}/>`;
  const HEAD = 'M-21 45C-21 23 21 23 21 45C21 62 12 71 0 71C-12 71 -21 62 -21 45Z';
  const BODY = 'M-35 116C-36 88 -22 77 0 77C22 77 36 88 35 116Z';

  const set = (c = '#2f3947', cup = '#d8392b') => L('M-24 46C-26 14 26 14 24 46', 6, O) + L('M-24 46C-26 14 26 14 24 46', 2.4, c) + R(-29, 40, 10, 18, 5, cup) + R(19, 40, 10, 18, 5, cup) + L('M-24 58C-22 68 -14 68 -9 66', 2.4);
  const LOOK = {
    kid: { shirt: '#ffcf3a', skin: '#f9d6b2', back: '', front: P('M-24 48C-28 14 28 14 24 48L18 47C17 38 -17 38 -18 47Z', '#2a2320'),
      body: L('M-12 84C-6 92 6 92 12 84', 2.6) + F('M-20 96h40v6h-40z', '#e8632b') },
    student: { shirt: '#27406b', back: '', front: P('M-23 44C-27 18 -14 12 -6 17C0 9 18 12 18 19C26 22 25 34 22 44C18 38 17 34 12 32C4 38 -8 36 -14 32C-17 36 -19 40 -23 44Z', '#1f1c22') + set('#3b4657', '#2c9c8f'),
      body: P('M-10 78L0 98L10 78Z', '#fff') + P('M-3 82h6l3 20h-12z', '#b8352f') },
    univ: { shirt: '#8a94a0', back: P('M-30 84C-32 66 32 66 30 84C20 92 -20 92 -30 84Z', '#737d89'), front: P('M-24 46C-30 20 -12 10 2 15C18 9 30 24 23 46C20 40 20 36 14 33C10 39 2 34 -2 37C-8 33 -14 40 -18 36Z', '#6b4326'),
      over: C(-9, 49, 7.5, '#ffffff66') + C(9, 49, 7.5, '#ffffff66') + L('M-2 48h4'), body: L('M-6 86v12M6 86v12', 2.2, '#fff') },
    office: { shirt: '#f4f6f8', back: '', front: P('M-22 42C-26 20 -10 13 4 15C20 15 26 28 22 42C19 38 18 32 13 28C2 32 -8 28 -12 26C-18 30 -20 36 -22 42Z', '#2b2a30') + L('M-10 17C-12 22 -12 24 -12 26', 2),
      over: E(-9, 58, 4, 2, '#f0a183') + E(9, 58, 4, 2, '#f0a183'), body: P('M-5 79h10l-2 8l5 24l-8 8l-8 -8l5 -24z', '#2f6fb3') },
    vet: { shirt: '#4c5a3a', skin: '#e9b98d', back: '', front: P('M-24 38C-24 14 24 14 24 38C10 32 -10 32 -24 38Z', '#c9402f') + P('M-9 34a9 7 0 0 1 18 0', SK2) + set('#59616e', '#4a525e'),
      over: F('M-14 57C-10 54 10 54 14 57C15 68 8 72 0 72C-8 72 -15 68 -14 57Z', '#4b3a31') + '<g class="mo2"></g>', body: L('M-20 88l8 12M20 88l-8 12', 3, '#33402a') },
    streamer: { shirt: '#ffffff', back: P('M-26 78C-34 40 -24 16 0 16C24 16 34 40 26 78C18 82 -18 82 -26 78Z', '#ff8a5c'), front: P('M-23 46C-28 18 28 18 23 46C18 40 14 34 10 30C4 38 -12 40 -23 46Z', '#ff9d73') + P('M-22 26L-20 6L-6 17Z', '#2c9c8f') + P('M22 26L20 6L6 17Z', '#2c9c8f') + set('#2c9c8f', '#2c9c8f'),
      body: F('M-22 92h44v5h-44z', '#2c9c8f') + F('M-24 102h48v5h-48z', '#2c9c8f') },
    aunt: { shirt: '#d9415d', back: [[-22, 30], [-26, 44], [-22, 58], [22, 30], [26, 44], [22, 58]].map(a => C(a[0], a[1], 10, '#4a2f28')).join(''), front: [[-16, 24], [-6, 18], [6, 18], [16, 24], [-20, 34], [20, 34], [0, 25], [-9, 28], [9, 28]].map(a => C(a[0], a[1], 8, '#5c3a30')).join(''),
      over: C(-24, 60, 3.4, '#ffd23f') + C(24, 60, 3.4, '#ffd23f'), body: [[-18, 92], [-4, 88], [12, 92], [20, 104], [-10, 104], [4, 102]].map(a => C(a[0], a[1], 3.4, '#ffd9a0', 0)).join('') },
    night: { shirt: '#3a4250', skin: '#e9d3bb', back: P('M-30 78C-36 20 -14 10 0 10C14 10 36 20 30 78Z', '#3a4250'), front: P('M-20 42C-20 26 20 26 20 42L15 38L10 43L4 37L-2 43L-8 37L-13 43Z', '#26242a') + L('M-23 72C-29 26 -10 17 0 17C10 17 29 26 23 72', 3, '#525c6d'),
      over: F('M-14 54q5 4 10 0zM4 54q5 4 10 0z', '#7a6f86'), body: L('M-5 84v14M5 84v14', 2.2, '#c9ced6') },
    hopper: { shirt: '#4fa03c', back: P('M-30 80C-36 20 -14 12 0 12C14 12 36 20 30 80Z', '#5fb548') + L('M-10 14C-14 2 -22 0 -27 4M10 14C14 2 22 0 27 4', 3) + C(-27, 4, 3.6, '#ffd23f') + C(27, 4, 3.6, '#ffd23f'), front: P('M-23 44C-23 24 23 24 23 44C10 36 -10 36 -23 44Z', '#5fb548') + C(-13, 24, 6, '#fff') + C(13, 24, 6, '#fff') + C(-12, 25, 2.4, O, 0) + C(12, 25, 2.4, O, 0), body: '' },
    boss: { shirt: '#c9402f', skin: '#efbd92', back: '', front: P('M-24 50C-28 42 -26 32 -21 31C-20 38 -20 44 -19 50ZM24 50C28 42 26 32 21 31C20 38 20 44 19 50Z', '#3a3533') + L('M-10 27C-4 24 6 24 11 28', 2.2, '#3a3533'), over: P('M-13 60C-8 54 -2 57 0 58C2 57 8 54 13 60C8 62 -8 62 -13 60Z', '#3a3533'),
      body: P('M-20 79L-8 116L-34 116C-35 94 -30 84 -20 79ZM20 79L8 116L34 116C35 94 30 84 20 79Z', '#3f4c3a') + R(-28, 98, 12, 10, 2, '#59694f') },
    alba: { shirt: '#ffffff', back: P('M-24 62C-30 34 -22 20 0 20C22 20 30 34 24 62Z', '#33261f'), front: P('M-22 44C-22 30 -12 30 -4 33C4 30 22 30 22 44L25 36C25 10 -25 10 -25 36Z', '#33261f') + P('M-25 34C-25 8 25 8 25 34C10 28 -10 28 -25 34Z', '#ffd23f') + P('M-25 34C-10 26 10 26 25 34C31 38 28 41 24 39C10 34 -10 34 -24 39C-28 41 -31 38 -25 34Z', '#e9a91c'), body: P('M-22 82L-14 78L-12 92H12L14 78L22 82L27 116H-27Z', '#2c9c8f') + R(-9, 98, 18, 9, 2, '#fff') }
  };

  const eye = (x, y = 49) => E(x, y, 3, 4, O);
  const FACE = {
    idle: L('M-13 43q4-3 8 0M5 43q4-3 8 0', 2.2) + E(-9, 51, 2.8, 3.6, O) + E(9, 51, 2.8, 3.6, O) + L('M-4 62q4 2 8 0', 2.4),
    happy: L('M-14 50q5-6 10 0M4 50q5-6 10 0', 2.8) + P('M-7 58h14c0 9 -14 9 -14 0z', '#a3282a') + E(-14, 57, 4, 2.4, '#f59a86') + E(14, 57, 4, 2.4, '#f59a86'),
    wait: L('M-15 43l10 1M15 41l-10 3', 2.6) + eye(-9, 51) + eye(9, 51) + L('M-15 48h11M4 48h11', 2.4) + L('M-6 63q3-3 6 0t6 0', 2.4),
    mad: L('M-15 41l11 5M15 41l-11 5', 3.2) + eye(-9, 51) + eye(9, 51) + L('M-7 65q7-7 14 0', 2.8),
    rage: C(-9, 49, 6.4, '#fff') + C(9, 49, 6.4, '#fff') + C(-8, 50, 2.2, O, 0) + C(8, 50, 2.2, O, 0) + L('M-17 38l14 7M17 38l-14 7', 4) + P('M-10 58h20c3 11 -23 11 -20 0z', '#8c1f22') + F('M-8 59h16v3h-16z', '#fff') + L('M13 27l5 4l-5 3M21 26l-3 5l5 2', 2.4, '#d8392b'),
    sleep: L('M-14 50q5 4 10 0M4 50q5 4 10 0', 2.6) + E(0, 62, 4, 3, '#8c3b34', 1) + P('M6 63c4 0 5 8 2 10c-4 1 -5 -6 -2 -10z', '#a9def0', 'stroke-width="1.6"'),
    sly: L('M-15 44q5-4 11 0M4 44q5-4 11 0', 2.6) + L('M-14 51h9M5 51h9', 3) + C(-7, 52, 1.8, O, 0) + C(12, 52, 1.8, O, 0) + L('M-7 60q8 7 15-2', 2.8)
  };
  const face = keys => keys.map(k => `<g class="f f-${k}">${FACE[k]}</g>`).join('');

  /* 상반신. faces에 넣은 표정만 그린다 */
  function bust(id, faces) {
    const k = LOOK[id], sk = k.skin || SK, beard = id === 'vet';
    return (k.back || '') + P(BODY, k.shirt) + (k.body || '') + R(-7, 64, 14, 15, 4, sk) + C(-22, 49, 5, sk) + C(22, 49, 5, sk) + `<g class="face">${P(HEAD, sk)}` + `<path class="flush" d="${HEAD}" fill="#e2412f"/>` + (beard ? k.over : '') + face(faces) + (beard ? '' : k.over || '') + '</g>' + k.front;
  }
  const ALL = ['idle', 'happy', 'wait', 'mad', 'rage', 'sleep'];
  const kboard = `<g class="kb">${P('M-40 8L40 8L44 24L-44 24Z', '#e9e4d6')}${[12, 17].map(y => L(`M-36 ${y}H36`, 3, '#59616e', 'stroke-dasharray="4 4"')).join('')}${L('M-16 21H16', 3, '#59616e')}${C(-41, 18, 7.5, SK)}${C(41, 18, 7.5, SK)}</g>`;
  const arms = c => `<g class="arms">${L('M-28 92C-46 78 -46 48 -41 22M28 92C46 78 46 48 41 22', 14, O)}${L('M-28 92C-46 78 -46 48 -41 22M28 92C46 78 46 48 41 22', 9, c)}</g>`;

  const chair = P('M40 116V38C40 14 100 14 100 38V116Z', '#343d4b') + P('M50 116V42C50 26 90 26 90 42V116Z', '#c9402f') + F('M66 30h8v86h-8z', '#fff3') + R(56, 34, 28, 13, 5, '#1f2631');
  const monitor = n => `<g class="mon">${P('M62 110h16v8h-16z', '#39424f')}${R(30, 82, 80, 33, 5, '#2b3440')}${F('M34 86h72v4h-72z', '#3b4657')}<path class="led" d="M38 110h64" stroke-width="2.6" stroke-linecap="round"/><text x="70" y="106" text-anchor="middle" class="num">${n}</text></g>`;
  const junk = [
    `<g class="j j3">${P('M22 100h24l-3 16h-18z', '#c9402f')}${E(34, 100, 12, 4, '#5a3521', 1)}${L('M40 98l12 -14M43 99l13 -12', 2.4)}</g>`,
    `<g class="j j2">${P('M88 92l20 -3l3 27h-20z', '#d9ecf2')}${F('M91 104l18 -2l2 13h-18z', '#c9772e')}${L('M99 90l5 -14', 3, '#d8392b')}</g>`,
    `<g class="j j1">${P('M50 114l5 -14l11 4l8 -7l6 10l9 1l-3 8z', '#f4ead2')}${L('M58 108l8 -2M70 108l7 2', 2, '#b59b6b')}</g>`].join('');
  const desk = R(-400, 114, 940, 12, 0, '#8a6446');

  function seat(n) {
    return `<svg viewBox="0 0 140 122" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g class="chair">${chair}</g><g class="who"></g>${monitor(n)}${desk}<g class="junk">${junk}</g></svg>`;
  }
  const guest = id => `<g transform="translate(70 0)"><g class="bob">${id === 'hopper' ? bust(id, ['sly', 'mad']) : arms(LOOK[id].shirt) + bust(id, ALL) + kboard}</g></g>`;

  /* 단독 초상: 도감, 카드, 안내창 */
  function portrait(id, mood = 'idle', opt = {}) {
    const list = [mood];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${opt.box || '-46 0 92 112'}" ${opt.size || ''} aria-hidden="true"><g>${mood === 'rage' ? arms(LOOK[id].shirt) : ''}${bust(id, list).replace('class="flush"', `opacity="${mood === 'rage' ? .42 : 0}"`)}${mood === 'rage' ? kboard : ''}</g></svg>`.replace(/ class="(f f-\w+|arms|kb)"/g, '');
  }

  const noodle = L('M12 22q5-6 9 0t9 0t7 0M13 26q5-5 8 0t9 0t6-1', 2.6, '#3a2015');
  const icon = {
    ramen: P('M5 20H43C43 34 36 42 24 42C12 42 5 34 5 20Z', '#d8392b') + E(24, 20, 19, 7, '#5b3320', 1) + noodle + E(31, 18, 6, 3.8, '#fff') + E(31, 17.5, 2.8, 2, '#ffb52e') + L('M12 34q12 6 24 0', 2.2, '#ff8b73') + L('M34 14L44 3M30 13L40 2', 2.6, '#b88a55'),
    dog: L('M24 30V46', 6, O) + L('M24 30V45', 3, '#e8c48b') + P('M14 14C14 0 34 0 34 14V26C34 38 14 38 14 26Z', '#d98a32') + F('M18 13C18 7 21 5 23 5V32C19 31 18 28 18 25Z', '#f0ad54') + L('M18 12l12 4l-12 5l12 5l-10 4', 3.2, '#d8392b'),
    tea: P('M10 12H38L34 44H14Z', '#e4f3f6') + F('M12.5 19H35.500L33 42H15Z', '#c9772e') + R(16, 21, 9, 8, 2, '#f3d9ae', 0) + R(24, 27, 8, 8, 2, '#eac693', 0) + P('M8 8H40V13H8Z', '#fff') + L('M26 8L31 0', 3.4, '#d8392b'),
    cash: P('M3 12H45V37H3Z', '#7fc08a') + L('M8 17H40V32H8Z', 1.8, '#3d7f4b') + C(24, 24.500, 7, '#e9f6e4') + L('M20 22l2 6l2-5l2 5l2-6', 1.8, '#2c6a3a'),
    zzz: `<text x="24" y="33" text-anchor="middle" font-size="26" class="px" fill="${O}">Zz</text>`,
    boom: P('M24 2L30 13L43 8L38 20L47 28L34 31L35 44L24 36L13 44L14 31L1 28L10 20L5 8L18 13Z', '#ffd23f') + `<text x="24" y="30" text-anchor="middle" font-size="16" class="px" fill="#b3261c">쾅</text>`
  };
  const ico = (k, c = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" class="ico ${c}" aria-hidden="true">${icon[k]}</svg>`;

  const pot = `<svg viewBox="0 0 90 72" aria-hidden="true"><g class="flame">${[26, 38, 50, 62].map((x, i) => `<path class="fl fl${i % 2}" d="M${x - 5} 66C${x - 7} 58 ${x} 58 ${x} 50C${x + 2} 58 ${x + 7} 58 ${x + 5} 66Z" fill="#4aa8e0"/>`).join('')}</g>${L('M14 67H76', 5)}
    ${P('M4 28h12v8h-12zM74 28h12v8h-12z', '#e0b13c')}${P('M12 24H78L73 56C72 60 18 60 17 56Z', '#f2c94c')}${F('M17 30H26L30 55H21Z', '#fbe08a')}${E(45, 24, 33, 10, '#d9a52f', 1)}
    <g class="w water">${E(45, 25, 28, 7.5, '#b9dfe8')}${C(34, 24, 3, '#fff', 0)}${C(46, 27, 3.6, '#fff', 0)}${C(58, 23, 2.6, '#fff', 0)}</g>
    <g class="w raw">${E(45, 25, 28, 7.5, '#e9c56c')}${L('M22 24q6-5 11 0t11 0t11 0t11 0M26 29q6-4 10 0t10 0t14-1', 2.4, '#b98a30')}</g>
    <g class="w sauce">${E(45, 25, 28, 7.5, '#5b3320')}${L('M22 24q6-5 11 0t11 0t11 0t11 0M26 29q6-4 10 0t10 0t14-1', 2.6, '#2b150c')}</g>
    <g class="w bad">${P('M18 26C12 6 26 10 30 4C40 -2 52 -2 60 6C70 8 78 14 72 26C64 34 26 34 18 26Z', '#d8c08c')}${L('M24 18q8-6 14 0t14 0t14 0M26 26q8-5 12 0t12 0t14 0', 2.4, '#9c7f45')}</g>
    <g class="chop">${L('M46 22L70 -4M52 24L78 0', 5, O)}${L('M46 22L70 -4M52 24L78 0', 2.4, '#d9a066')}</g>
    <g class="steam">${L('M34 12q-5-5 0-9M46 10q-5-5 0-9M58 12q-5-5 0-9', 2.6, '#ffffffb0')}</g></svg>`;
  const fry = `<svg viewBox="0 0 90 72" aria-hidden="true">${P('M10 30H80V62C80 66 10 66 10 62Z', '#aeb6bf')}${F('M15 34H26V62H15Z', '#d6dbe0')}${R(28, 46, 34, 12, 3, '#39424f')}<path class="lamp" d="M34 52h22" stroke-width="4" stroke-linecap="round"/>${E(45, 30, 35, 9, '#7a4a1c', 1)}${E(45, 31, 30, 6.5, '#e0982c')}
    <g class="food"><g class="cook">${L('M66 8L82 -2', 6, O)}${L('M66 8L82 -2', 3, '#e8c48b')}<path class="skin" d="M22 26C16 20 22 12 30 13L62 6C70 6 74 14 66 18L34 28C30 30 25 29 22 26Z" stroke="${O}" stroke-width="2.6"/>${L('M28 19L58 10', 3, '#ffffff66')}</g></g>
    <g class="bub">${C(26, 31, 2.6, '#fff3c9', 0)}${C(40, 34, 3, '#fff3c9', 0)}${C(56, 32, 2.4, '#fff3c9', 0)}${C(66, 29, 2.6, '#fff3c9', 0)}</g><g class="smoke">${L('M34 6q-8-6 0-12M48 4q-8-6 0-12M60 4q-8-6 0-12', 4, '#3a3f47')}</g></svg>`;
  const tea = `<svg viewBox="0 0 90 150" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${P('M12 6H78V60H12Z', '#2c9c8f')}${F('M12 6H26V60H12Z', '#49b8aa')}${R(24, 14, 42, 28, 3, '#f6efd9')}<text x="45" y="26" text-anchor="middle" class="px" font-size="9" fill="${O}">얼음동동</text><text x="45" y="37" text-anchor="middle" class="px" font-size="9" fill="#c9402f">아이스티</text>${P('M38 60h14v10h-14z', '#d6dbe0')}
    <path class="stream" d="M45 70V134" stroke="#c9772e" stroke-width="7"/>
    <clipPath id="cupc"><path d="M22 82H68L62 138H28Z"/></clipPath>${F('M22 82H68L62 138H28Z', '#e4f3f6cc')}<g clip-path="url(#cupc)"><rect class="lvl" x="18" y="82" width="54" height="56" fill="#c9772e"/>${R(33, 118, 11, 10, 2, '#f3d9ae', 0)}${R(46, 108, 11, 10, 2, '#eac693', 0)}</g>
    <path class="zone" d="M20 84.500H70M21.500 95H68.500" fill="none" stroke="#1f9d55" stroke-width="2.4" stroke-dasharray="5 3"/><path d="M21 85H69L68 94.500H22Z" fill="#3ddc8455"/>${L('M22 82L28 138H62L68 82', 2.8)}${P('M8 138H82V146H8Z', '#59616e')}
    <g class="spill">${P('M10 140C14 128 30 134 34 138C42 130 60 130 66 137C76 132 84 138 80 146H12Z', '#c9772e')}</g></svg>`;
  const router = `<svg viewBox="0 0 110 70" aria-hidden="true">${L('M20 40V8M90 40V8M55 40V4', 7, O)}${L('M20 40V8M90 40V8M55 40V4', 3, '#59616e')}${R(6, 36, 98, 28, 6, '#f3efe3')}${[24, 40, 56, 72].map((x, i) => `<circle class="rl rl${i}" cx="${x}" cy="50" r="4.500"/>`).join('')}</svg>`;
  return { seat, guest, portrait, ico, icon, pot, fry, tea, router, bust, kboard, arms, LOOK, O };
})();
