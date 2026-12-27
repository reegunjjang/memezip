'use strict';
/* 모든 그림을 SVG 문자열로 만든다. 외곽선 없이 면과 아침 그림자만 쓴다 */
const Art = (() => {
  let uid = 0;
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const wrap = (body, vb = '0 0 100 100', cls = '') => `<svg viewBox="${vb}" class="${cls}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

  /* ---------- 손님: 커피 전에는 잿빛, 마시고 나면 제 색 ---------- */
  const HAIR = {
    bowl: ['', 'M28 60C24 28 40 16 60 16s36 12 32 44l-4-8c-14 2-42 2-56 0z'],
    messy: ['', 'M27 56l-5-9 7-3-4-10 10 0 0-11 10 4 6-11 9 7 9-7 5 10 11-3-1 11 9 2-5 9 5 6-9 6-6-12-12 3-10-6-12 6-9-3z'],
    part: ['', 'M29 54C24 30 38 17 58 17c22 0 36 12 33 37l-6-14c-12-1-26-5-34-11-4 8-13 13-19 13z'],
    bun: ['<circle cx="60" cy="12" r="13"/>', 'M29 56C25 30 40 19 60 19s35 11 31 37c-4-12-14-20-31-20S33 44 29 56z'],
    bob: ['<path d="M24 60C20 28 38 14 60 14s40 14 36 46l2 28c-8 5-16 5-20 2H42c-6 3-13 3-20-2z"/>', 'M29 56C26 32 42 20 62 20c20 0 32 14 29 36-10-3-24-8-32-16-6 8-18 14-30 16z'],
    bald: ['<path d="M25 62c-3-12 1-20 5-22l3 26zM95 62c3-12-1-20-5-22l-3 26z"/>', 'M50 20c5-6 16-6 21 0-6-2-15-2-21 0z'],
    crop: ['', 'M29 48C28 26 42 15 60 15s32 11 31 33l-5-9H34z'],
    long: ['<path d="M26 56C20 26 40 12 60 12s40 14 34 44l8 52c-10 5-20 4-24 0H42c-6 4-14 5-24 0z"/>', 'M29 58C24 32 40 18 60 18s36 14 31 40c-3-10-6-16-12-20-8 4-32 4-40 0-4 4-7 10-10 20z'],
    padding: ['<path d="M8 104C6 40 26 4 60 4s54 36 52 100z" class="pad"/>', 'M30 46C30 28 44 20 60 20s30 8 30 26c-8-6-18-8-30-8s-22 2-30 8z'],
    wave: ['', 'M27 56C20 34 34 14 56 15c22-4 40 12 36 40-3-8-8-14-15-17-8 3-22 0-28-6-2 8-16 12-22 24z'],
  };
  function face(mood, g, seed) {
    const ink = '#2b1712', lid = g.skinD;
    if (mood === 'alive') return `<ellipse cx="46" cy="60" rx="6.5" ry="8" fill="${ink}"/><ellipse cx="75" cy="60" rx="6.5" ry="8" fill="${ink}"/><circle cx="48.5" cy="57" r="2.6" fill="#fff"/><circle cx="77.5" cy="57" r="2.6" fill="#fff"/><path d="M38 47q8-6 15-1M68 46q8-5 15 1" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M48 73h26c0 11-6 15-13 15s-13-4-13-15z" fill="#8c2a1c"/><path d="M51 73h20v4H51z" fill="#fff"/><ellipse cx="37" cy="71" rx="6" ry="3.6" fill="#f2452d" opacity=".32"/><ellipse cx="85" cy="71" rx="6" ry="3.6" fill="#f2452d" opacity=".32"/>`;
    if (mood === 'gone') return `<path d="M39 56l12 9m0-9l-12 9M70 56l12 9m0-9l-12 9" stroke="${ink}" stroke-width="3.6" stroke-linecap="round"/><path d="M52 81q9-9 18 0" stroke="${ink}" stroke-width="3.6" fill="none" stroke-linecap="round"/><g class="soul"><path d="M66 80c14 0 10-14 22-18 14-5 24 8 18 19-4 8-14 6-20 9-8 4-16 0-20-10z" fill="#fff" opacity=".92"/><circle cx="92" cy="73" r="2" fill="${ink}"/><circle cx="100" cy="73" r="2" fill="${ink}"/><path d="M94 79h5" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/></g>`;
    const eye = x => `<ellipse cx="${x}" cy="61" rx="8" ry="7" fill="#fff"/><circle cx="${x + 1}" cy="64" r="3.4" fill="${ink}"/><path d="M${x - 9} 62c0-12 18-12 18 0z" fill="${lid}"/><path d="M${x - 7} 71q7 4 14 0" stroke="${g.bag}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    const brow = mood === 'mad' ? `<path d="M36 47l16 6M85 47l-16 6" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>` : `<path d="M37 51l14-2M84 51l-14-2" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>`;
    const mouth = mood === 'mad' ? `<path d="M50 83q11-10 22 0" stroke="${ink}" stroke-width="3.8" fill="none" stroke-linecap="round"/>` : seed % 2 ? `<ellipse cx="61" cy="80" rx="6" ry="4.5" fill="#5a2a22"/>` : `<path d="M52 80h17" stroke="${ink}" stroke-width="3.4" stroke-linecap="round"/>`;
    return eye(46) + eye(75) + brow + mouth;
  }
  function person(id, mood = 'zombie') {
    const c = CUST.find(x => x.id === id), k = mood === 'alive' ? 0 : mood === 'gone' ? .72 : mood === 'mad' ? .3 : .52, ash = x => mix(x, '#93a5b0', k), n = ++uid;
    const skin = ash(c.skin), hair = ash(c.hair), top = ash(c.top), dark = mix(top, '#101828', .25), g = { skinD: mix(skin, '#6b5560', .22), bag: mix(skin, '#5a4a6a', .38) };
    const [back, front] = HAIR[c.style], tilt = mood === 'alive' ? 0 : mood === 'gone' ? 9 : [-4, 3, 0, 5, -3][CUST.indexOf(c) % 5];
    const wear = {
      shirt: `<path d="M44 96l16 16 16-16 6 5-14 18-8-7-8 7-14-18z" fill="${mix(top, '#ffffff', .75)}"/>`,
      suit: `<path d="M44 94l16 36 16-36z" fill="${ash('#fdfaf2')}"/><path d="M60 104l6 6-3 20h-6l-3-20z" fill="${ash(c.tie || '#f2452d')}"/><path d="M42 94l18 36H46L30 102zM78 94l-18 36h14l16-28z" fill="${dark}"/>`,
      hood: `<path d="M32 98c8 16 48 16 56 0l6 8c-12 18-56 18-68 0z" fill="${dark}"/><path d="M50 112v14M70 112v14" stroke="${mix(top, '#ffffff', .8)}" stroke-width="3" stroke-linecap="round"/>`,
      knit: `<path d="M42 95c6 12 30 12 36 0l5 4c-8 16-38 16-46 0z" fill="${mix(top, '#ffffff', .35)}"/>`,
      tee: `<path d="M44 95c4 10 28 10 32 0l4 2c-6 14-34 14-40 0z" fill="${dark}"/>`,
      pad: `<path d="M8 112h104M6 124h108" stroke="${dark}" stroke-width="3"/><path d="M60 98v34" stroke="${mix(top, '#ffffff', .5)}" stroke-width="3"/>`,
    }[c.wear];
    const ears = `<ellipse cx="29" cy="63" rx="6" ry="8" fill="${skin}"/><ellipse cx="91" cy="63" rx="6" ry="8" fill="${g.skinD}"/>`;
    const bk = c.style === 'padding' ? `<path d="M8 104C6 40 26 4 60 4s54 36 52 100z" fill="${top}"/><path d="M19 84C16 44 30 13 60 13s44 31 41 71z" fill="${ash('#d9c3a0')}"/>` : `<g fill="${hair}">${back}</g>`;
    return `<g class="body"><path d="M5 134C5 108 22 94 60 94s55 14 55 40z" fill="${top}"/><path d="M76 95c26 4 39 16 39 39H88c2-16-2-30-12-39z" fill="${dark}" opacity=".55"/></g>
<g transform="rotate(${tilt} 60 92)">${bk}<path d="M50 84h20v14c-4 7-16 7-20 0z" fill="${g.skinD}"/>${ears}<clipPath id="h${n}"><path d="M30 52c0-22 12-32 30-32s31 10 31 32c0 26-12 42-31 42S30 78 30 52z"/></clipPath>
<g clip-path="url(#h${n})"><path d="M20 10h80v90H20z" fill="${skin}"/><path d="M82 10c6 34 0 66-20 86h50V10z" fill="${g.skinD}" opacity=".7"/></g>
${face(mood, g, CUST.indexOf(c))}<path d="${front}" fill="${hair}"/>
${c.glass ? `<g fill="none" stroke="${ash('#2b1712')}" stroke-width="2.6"><rect x="34" y="51" width="23" height="19" rx="7"/><rect x="64" y="51" width="23" height="19" rx="7"/><path d="M57 58h7"/></g>` : ''}
${c.ear ? `<path d="M24 60C22 24 40 9 60 9s38 15 36 51" fill="none" stroke="${ash('#1e4fd6')}" stroke-width="6"/><rect x="17" y="52" width="14" height="24" rx="7" fill="${ash('#1e4fd6')}"/><rect x="89" y="52" width="14" height="24" rx="7" fill="${ash('#163a9e')}"/>` : ''}</g>
${wear}${c.tag ? `<path d="M42 98l17 22 17-22" fill="none" stroke="${ash('#1e4fd6')}" stroke-width="3"/><rect x="51" y="117" width="17" height="17" rx="2" fill="${ash('#ffffff')}"/><rect x="55" y="121" width="9" height="7" fill="${ash('#93a5b0')}"/>` : ''}`;
  }

  /* ---------- 컵과 베이글 ---------- */
  const SPOT = { sink: [[33, 108, 8], [55, 110, -12], [44, 91, 20], [64, 92, 6], [34, 74, -14], [56, 73, 12]], float: [[30, 40, -10], [57, 38, 14], [44, 55, 6], [66, 58, -16], [31, 66, 18], [52, 75, -6]] };
  const cube = (x, y, r, s = 17) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="4" fill="#eaf7fd" opacity=".82"/><path d="M${-s / 2 + 3} ${s / 2 - 4}V${-s / 2 + 3}H${s / 2 - 5}" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${s / 2 - 1} ${-s / 2 + 5}V${s / 2 - 1}H${-s / 2 + 5}z" fill="#9cc6da" opacity=".5"/></g>`;
  function liquid(c) {
    const s = c.shot + c.dec; if (c.water) return s ? [mix('#8a4a22', '#2b120b', s / 2), s > 1 ? '#160805' : '#3a190e'] : ['#bfe3f2', '#a5d5ea'];
    if (c.milk) return s ? [s > 1 ? '#8a5330' : '#b98557', '#fbf3e6'] : ['#ffffff', '#f4ecdf']; return ['#6b3417', '#2b120b'];
  }
  function cup(c, straw) {
    const n = ++uid, s = c.shot + c.dec;
    if (c.fruit) { const [a, b, d] = c.fruit === 'straw' ? ['#f58a9b', '#e34f68', '#ffd3da'] : ['#ffc247', '#f29a1f', '#ffe9b0'];
      return `<path d="M20 34C20 10 80 10 80 34z" fill="#fff" opacity=".55"/><path d="M26 33c2-14 14-9 18-15 6-8 22-2 20 6 8-1 11 5 10 9z" fill="${d}"/>${straw === false ? '' : '<path d="M58 30L68 0h7L65 30z" fill="#1e4fd6"/>'}<path d="M15 32h70l-9 86q-1 6-7 6H31q-6 0-7-6z" fill="${a}"/><path d="M64 32h21l-9 86q-1 6-7 6H58z" fill="${b}" opacity=".6"/><path d="M22 60c14-10 24 10 38 2 8-5 14-5 20-2l-2 14c-14-6-20 8-34 5-8-2-14-4-20-1z" fill="${d}" opacity=".6"/><rect x="11" y="28" width="78" height="8" rx="4" fill="#fff"/>`; }
    if (c.steam) return `<path d="M15 26h70l-9 92q-1 6-7 6H31q-6 0-7-6z" fill="#fbfaf6"/><path d="M62 26h23l-9 92q-1 6-7 6H56z" fill="#cbd7dc" opacity=".7"/><path d="M18 54h64l-5 42H23z" fill="#c98f5a"/><path d="M60 54h22l-5 42H57z" fill="#a56f40"/><ellipse cx="50" cy="26" rx="37" ry="10" fill="#e3eaed"/><ellipse cx="50" cy="26" rx="32" ry="7.6" fill="${s ? '#9a5e35' : '#fffdf6'}"/>${s ? '<path d="M50 32c-9-3-13-7-9-10 3-2 7-1 9 1 2-2 6-3 9-1 4 3 0 7-9 10z" fill="#fff6e6"/>' : ''}<g class="wisp" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"><path d="M38 14q-5-5 0-10"/><path d="M58 13q-5-5 0-10"/></g>`;
    const wetTop = c.water || c.milk ? 34 : s ? 118 - s * 9 : 130, [a, b] = liquid(c), ice = (c.water || c.milk ? SPOT.float : SPOT.sink).slice(0, c.ice * 2);
    return `<linearGradient id="q${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="${c.milk && s ? .5 : .7}" stop-color="${b}"/></linearGradient><clipPath id="c${n}"><path d="M17 22h66l-9 95q-1 5-6 5H32q-5 0-6-5z"/></clipPath>
<path d="M14 20h72l-10 98q-1 6-7 6H31q-6 0-7-6z" fill="#fff" opacity=".5"/><g clip-path="url(#c${n})"><rect class="fill" x="10" y="${wetTop}" width="80" height="100" fill="url(#q${n})"/>${ice.map(p => cube(...p)).join('')}${c.water || c.milk ? `<rect x="10" y="${wetTop}" width="80" height="4" fill="#fff" opacity=".35"/>` : ''}<path d="M66 10h24v120H58z" fill="#0f2a44" opacity=".1"/><path d="M24 26l7 84" stroke="#fff" stroke-width="5" opacity=".55" stroke-linecap="round"/></g>
${straw ? '<path d="M56 60L69 -4h7L63 60z" fill="#f2452d" opacity=".95"/>' : ''}<rect x="10" y="15" width="80" height="8" rx="4" fill="#fff"/><rect x="58" y="15" width="32" height="8" rx="4" fill="#cfdfe6"/>`;
  }
  const bagelTop = (x, y, s = 1, col = '#d08a45') => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="34" ry="25" fill="${col}"/><path d="M10-24c30 6 32 40-6 49 14-16 16-34 6-49z" fill="#8a4c1f" opacity=".35"/><ellipse cx="0" cy="-2" rx="11" ry="7" fill="#7a4420"/><g fill="#fff3d6"><ellipse cx="-20" cy="-8" rx="3" ry="1.8"/><ellipse cx="-14" cy="9" rx="3" ry="1.8"/><ellipse cx="-3" cy="-17" rx="3" ry="1.8"/><ellipse cx="16" cy="-12" rx="3" ry="1.8"/><ellipse cx="21" cy="6" rx="3" ry="1.8"/><ellipse cx="4" cy="16" rx="3" ry="1.8"/></g></g>`;
  const bagel = c => `<ellipse cx="50" cy="108" rx="46" ry="12" fill="#fff"/><ellipse cx="60" cy="110" rx="34" ry="9" fill="#cfdfe6" opacity=".7"/><path d="M16 92c0-14 68-14 68 0v8c0 12-68 12-68 0z" fill="#b87434"/>${c.cream ? '<path d="M13 86c0-10 74-10 74 0 2 8-6 12-12 9-5 7-14 6-18 1-6 6-16 5-20-1-6 4-14 3-16-2-6 1-9-3-8-7z" fill="#fffdf4"/>' : ''}${bagelTop(50, c.cream ? 70 : 77)}`;
  const item = (c, straw) => c.t === 'bagel' ? bagel(c) : cup(c, straw);
  const spec = it => it.k === 'bagel' ? { t: 'bagel', cream: it.cream } : { t: 'cup', ice: it.ice || 0, water: it.k === 'aa', milk: it.k === 'latte', steam: it.k === 'hot', shot: it.decaf ? 0 : it.shot || 0, dec: it.decaf ? it.shot : 0, fruit: it.k === 'straw' || it.k === 'mango' ? it.k : null };
  const pips = n => `<i class="pips">${[1, 2, 3].map(i => `<b class="${i <= n ? 'on' : ''}"></b>`).join('')}</i>`;

  /* ---------- 장비. viewBox 100×76 ---------- */
  const berry = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 14C-14 4-13-8 0-8S14 4 0 14z" fill="#ea4a5f"/><path d="M3-8c12 1 9 14-3 22 4-8 6-15 3-22z" fill="#b92f45"/><path d="M-9-8L0-13l9 5-5 3-4-2-4 2z" fill="#3f8f4e"/><g fill="#ffe1a8"><circle cx="-5" cy="-1" r="1.2"/><circle cx="1" cy="4" r="1.2"/><circle cx="5" cy="-2" r="1.2"/></g></g>`;
  const mangoOne = (x, y, r = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-16 2C-16-12 0-15 11-9s9 20-3 22S-16 14-16 2z" fill="#ffb52e"/><path d="M4-12c14 3 16 20 0 25C10 5 11-4 4-12z" fill="#ea7a2a"/><path d="M8-10l5-6 5 3-6 5z" fill="#3f8f4e"/></g>`;
  const crate = (inner, col) => `${inner}<path d="M10 44h80l-5 30H15z" fill="${col}"/><path d="M62 44h28l-5 30H58z" fill="#2b1712" opacity=".16"/><path d="M12 56h76" stroke="#2b1712" stroke-opacity=".18" stroke-width="3"/>`;
  const group = (body, cupc, n = ++uid) => `<rect x="18" y="0" width="64" height="24" rx="5" fill="${body}"/><rect x="58" y="0" width="24" height="24" rx="5" fill="#0c1f55" opacity=".25"/><path d="M28 24h44l-4 10H32z" fill="#dfe8ec"/><path d="M68 26h28a4 4 0 0 1 0 8H66z" fill="#2b1712"/><path d="M45 34h4v6h-4zM52 34h4v6h-4z" fill="#8fa3ad"/><g class="drip"><path d="M46 40h2.4v22H46zM53 40h2.4v22H53z" fill="#6b3417"/></g><path d="M34 46h33l-3 28H37z" fill="#fff" opacity=".5"/><clipPath id="sg${n}"><path d="M35 47h31l-3 26H38z"/></clipPath><g clip-path="url(#sg${n})"><rect class="shotfill" x="30" y="47" width="40" height="30" fill="${cupc}"/><rect class="shotfill" x="30" y="47" width="40" height="5" fill="#d9924a"/></g>`;
  const GEAR = {
    beans: (n = ++uid) => `<path d="M18 2h64l-6 40-12 14H36L24 42z" fill="#fff" opacity=".35"/><clipPath id="hp${n}"><path d="M20 4h60l-6 37-11 13H37L26 41z"/></clipPath><g clip-path="url(#hp${n})"><g class="beanfill"><rect x="10" y="10" width="80" height="60" fill="#3a1b10"/><g fill="#6d3a1e">${[[24, 14], [38, 18], [52, 13], [66, 18], [78, 13], [30, 28], [46, 30], [60, 27], [72, 31], [38, 42], [54, 42], [66, 44]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4" transform="rotate(${i * 40} ${x} ${y})"/>`).join('')}</g></g></g><rect x="14" y="0" width="72" height="6" rx="3" fill="#dfe8ec"/><path d="M36 56h28v8l10 12H26l10-12z" fill="#dfe8ec"/><path d="M54 56h10v8l10 12H58z" fill="#9fb2bc"/>`,
    g1: () => group('#dfe8ec', '#3a1b10'), g2: () => group('#dfe8ec', '#3a1b10'), dc: () => group('#3fa66b', '#5a3a1e'),
    ice: () => `<path d="M8 30h84l-7 44H15z" fill="#8fc3da"/><path d="M60 30h32l-7 44H56z" fill="#5f9dba"/>${[[24, 26, 8], [42, 20, -14], [60, 25, 12], [77, 28, -6], [33, 36, 20], [52, 37, -8], [70, 39, 16]].map(p => cube(...p, 18)).join('')}<path d="M8 46h84l-4 28H12z" fill="#b9dcea"/><path d="M62 46h30l-4 28H58z" fill="#8fc3da"/><path d="M70 6l22-6 5 6-18 18z" fill="#c2d0d6"/>`,
    water: () => `<path d="M28 6h34q14 0 14 14v8H62v-6H28z" fill="#c2d0d6"/><path d="M50 6h12q14 0 14 14v8H66v-6q0-6-16-7z" fill="#8fa3ad"/><rect x="18" y="2" width="14" height="24" rx="4" fill="#1e4fd6"/><path class="stream" d="M64 28h8v24h-8z" fill="#58b4dd"/><path d="M50 46h36l-4 30H54z" fill="#fff" opacity=".65"/><path d="M52 56h32l-3 18H55z" fill="#58b4dd"/><path d="M70 56h14l-3 18H68z" fill="#2f8fc0"/>`,
    milk: () => `<path d="M30 22l10-16h28l8 16v54H30z" fill="#fff"/><path d="M62 22l6-16 8 16v54H62z" fill="#cbd7dc"/><rect x="38" y="0" width="30" height="8" rx="2" fill="#1e4fd6"/><path d="M30 40h32v22H30z" fill="#1e4fd6"/><path d="M62 40h14v22H62z" fill="#163a9e"/><path d="M46 44c5 6 6 8 6 10a6 6 0 0 1-12 0c0-2 1-4 6-10z" fill="#fff"/>`,
    steam: () => `<g class="wisp" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M34 14q-6-6 0-13"/><path d="M50 14q-6-6 0-13"/></g><path d="M20 22h46l6 54H14z" fill="#c2d0d6"/><path d="M50 22h16l6 54H50z" fill="#8fa3ad"/><path d="M20 22L8 16l4 12z" fill="#c2d0d6"/><path d="M68 32h12q10 0 10 11v8q0 11-10 11h-8" fill="none" stroke="#5c727d" stroke-width="7"/><circle cx="42" cy="50" r="13" fill="#fff"/><path class="needle" d="M42 50V40" stroke="#f2452d" stroke-width="3.4" stroke-linecap="round"/>`,
    blend: (n = ++uid) => `<path d="M28 2h44l-5 46H33z" fill="#fff" opacity=".6"/><clipPath id="bj${n}"><path d="M30 4h40l-5 43H35z"/></clipPath><g clip-path="url(#bj${n})"><g class="mush"><rect x="20" y="14" width="60" height="40" class="mushc"/><path d="M24 22q13-8 26 0t26 0v8q-13 8-26 0t-26 0z" fill="#fff" opacity=".45"/></g></g><rect x="26" y="0" width="48" height="6" rx="3" fill="#2b1712"/><path d="M30 48h40l8 28H22z" fill="#f2452d"/><path d="M56 48h14l8 28H60z" fill="#b92f1c"/><circle cx="46" cy="63" r="6" fill="#fff"/>`,
    straw: () => crate(berry(26, 34, 1.15) + berry(50, 28, 1.3) + berry(74, 34, 1.15) + berry(38, 40) + berry(62, 40), '#e8b87a'),
    mango: () => crate(mangoOne(28, 32, -14) + mangoOne(72, 32, 12) + mangoOne(50, 26, 0, 1.15), '#e8b87a'),
    toast: () => `<g class="pop">${bagelTop(50, 28, .62)}</g><path d="M12 30q0-6 6-6h64q6 0 6 6v42H12z" fill="#fff"/><path d="M60 24h22q6 0 6 6v42H60z" fill="#cbd7dc"/><rect x="22" y="27" width="56" height="5" rx="2.5" fill="#2b1712"/><rect x="8" y="70" width="84" height="6" rx="3" fill="#5c727d"/><rect x="90" y="36" width="8" height="12" rx="3" fill="#2b1712"/><circle class="coil" cx="34" cy="52" r="7" fill="#c2d0d6"/>`,
    cream: () => `<path d="M14 36h72l-7 36q-1 4-6 4H27q-5 0-6-4z" fill="#1e4fd6"/><path d="M60 36h26l-7 36q-1 4-6 4H56z" fill="#163a9e"/><path d="M16 36c0-12 14-8 18-16 6-10 24-8 26 2 10-2 24 2 24 14z" fill="#fffdf4"/><path d="M60 22c10-2 24 2 24 14H58c6-4 6-8 2-14z" fill="#dfe6dc"/><path d="M66 4l8-4 8 26-10 4z" fill="#c2d0d6"/>`,
    trash: () => `<path d="M24 22h52l-5 50q0 4-5 4H34q-5 0-5-4z" fill="#5c727d"/><path d="M58 22h18l-5 50q0 4-5 4H56z" fill="#40535d"/><rect x="18" y="12" width="64" height="9" rx="4" fill="#5c727d"/><rect x="40" y="4" width="20" height="8" rx="3" fill="#40535d"/>`,
  };

  /* ---------- 창밖 출근길 ---------- */
  function street(w = 1200, h = 420) {
    let far = '', near = ''; const r = Logic.rng(42);
    for (let x = -10; x < w;) { const b = 60 + r() * 70, t = 60 + r() * 130; far += `<path d="M${x} ${h}V${t}h${b}v${h}z"/>`; x += b + 6; }
    for (let x = 20; x < w;) { const b = 90 + r() * 80, t = 150 + r() * 110; near += `<path d="M${x} ${h}V${t}h${b}v${h}z" fill="#a9c6d3"/><path d="M${x + b * .7} ${h}V${t}h${b * .3}v${h}z" fill="#94b5c4"/>`; for (let yy = t + 16; yy < h; yy += 26) for (let i = 0; i < 3; i++) if (r() < .7) near += `<rect x="${x + 12 + i * b * .19}" y="${yy}" width="${b * .11}" height="12" fill="#e9f3f6"/>`; x += b + 34 + r() * 50; }
    return wrap(`<rect width="${w}" height="${h}" fill="#d9ebf2"/><circle cx="${w * .2}" cy="80" r="150" fill="#fff3cf" opacity=".7"/><circle cx="${w * .2}" cy="80" r="62" fill="#ffe6a3"/><g fill="#c2dae4">${far}</g>${near}

<path d="M0 0h${w}v14H0z" fill="#f4f8f9"/>${[.25, .5, .75].map(f => `<path d="M${w * f - 6} 0h12v${h}h-12z" fill="#f4f8f9"/><path d="M${w * f + 2} 0h4v${h}h-4z" fill="#c2d0d6"/>`).join('')}<path d="M${w * .12} 0h120L${w * .12 - 80} ${h}h-190zM${w * .6} 0h70l-200 ${h}h-110z" fill="#fff" opacity=".28"/>`, `0 0 ${w} ${h}`, 'street').replace('<svg ', '<svg preserveAspectRatio="xMidYMax slice" ');
  }
  const bus = () => `<div class="bus">${wrap(`<g transform="translate(0 -286)"><rect x="0" y="286" width="250" height="96" rx="14" fill="#1e4fd6"/><path d="M190 286h46q14 0 14 14v82h-60z" fill="#163a9e"/><path d="M14 300h40v34H14zM62 300h40v34H62zM110 300h40v34h-40zM158 300h40v34h-40zM206 300h34v44h-34z" fill="#dff0f7"/><rect y="350" width="250" height="8" fill="#fff"/><circle cx="54" cy="384" r="18" fill="#22303a"/><circle cx="196" cy="384" r="18" fill="#22303a"/></g>`, '0 0 250 118')}</div>`;
  const FOOT = '<svg preserveAspectRatio="xMidYMax meet" ';
  const star = on => wrap(`<path d="M50 6l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 38l31-4z" fill="${on ? '#ffc32e' : '#c9d6dc'}"/>${on ? '<path d="M50 6l13 28 31 4-23 21 6 31-27-15z" fill="#e89a12" opacity=".55"/>' : ''}`, '0 0 100 96', 'star' + (on ? ' on' : ''));

  /* 표지: 커피 위에 뜬 얼음 글자 */
  function hero(layers) {
    const cubeL = (x, y, r, s, ch) => `<g transform="translate(${x} ${y})"><g><g transform="rotate(${r})"><rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s * .16}" fill="#dff2fa" opacity=".93"/><path d="M${s / 2} ${-s * .3}V${s * .34}q0 ${s * .16} ${-s * .16} ${s * .16}H${-s * .3}z" fill="#9cc9de" opacity=".55"/><path d="M${-s * .38} ${s * .22}V${-s * .26}q0-${s * .12} ${s * .12}-${s * .12}h${s * .4}" stroke="#fff" stroke-width="${s * .06}" fill="none" stroke-linecap="round"/>${ch ? `<text x="0" y="${s * .27}" text-anchor="middle" font-family="Bagel" font-size="${s * .74}" fill="#1e4fd6">${ch}</text>` : ''}</g></g></g>`;
    const big = [cubeL(160, 236, -9, 200, '아'), cubeL(392, 246, 8, 200, '아')], box = '-10 -40 580 750';
    return wrap(`<linearGradient id="hq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4a22"/><stop offset=".45" stop-color="#3a190e"/><stop offset="1" stop-color="#1c0b06"/></linearGradient><clipPath id="hc"><path d="M22 60h516l-52 640H74z"/></clipPath>
<path d="M330 330L430-40h34L372 330z" fill="#f2452d"/><path d="M448-40h16L372 330h-14z" fill="#b92f1c"/><path d="M36 70h540l-56 660H92zM20 44h572a17 17 0 0 1 0 34H20z" fill="#2b1712" opacity=".12"/><path d="M10 60h540l-56 660H66z" fill="#fff" opacity=".55"/><g clip-path="url(#hc)"><rect x="0" y="170" width="560" height="560" fill="url(#hq)"/><rect x="0" y="170" width="560" height="10" fill="#d9924a"/>
${cubeL(500, 372, 24, 60)}${cubeL(66, 380, -20, 58)}${cubeL(276, 380, 12, 54)}${layers ? '' : big.join('')}<text x="278" y="568" text-anchor="middle" font-family="Bagel" font-size="212" fill="#fff6e0" stroke="#2d130b" stroke-width="5">폭주</text><text x="278" y="655" text-anchor="middle" font-family="Bagel" font-size="70" letter-spacing="8" fill="#ffc32e">타이쿤</text><path d="M430 40h140v700H380z" fill="#071a30" opacity=".16"/><path d="M62 90l44 540" stroke="#fff" stroke-width="20" opacity=".4" stroke-linecap="round"/></g><rect x="-6" y="34" width="572" height="34" rx="17" fill="#fff"/><path d="M340 34h209a17 17 0 0 1 0 34H330z" fill="#cfdfe6"/>`, box, 'heroSvg') + (layers ? big.map(b => wrap(b, box, 'float')).join('') : '');
  }
  return { wrap, person, cup, bagel, item, spec, pips, GEAR, street, bus, star, hero, mix, face: (id, m) => wrap(person(id, m), '0 0 120 130', 'face').replace('<svg ', FOOT), itemSvg: (c, s) => wrap(item(c, s), '0 -6 100 134', 'cup').replace('<svg ', FOOT) };
})();
