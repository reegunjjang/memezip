/* 전부 코드로 그린 오리지널 SVG 그림. 외부 이미지 없음. */
(function (root) {
  'use strict';
  const NS = root.NS = root.NS || {};
  const K = '#1d2233';
  const st = (w) => `stroke="${K}" stroke-width="${w || 3}" stroke-linejoin="round" stroke-linecap="round"`;
  const svg = (vb, body, cls) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${cls ? ` class="${cls}"` : ''} aria-hidden="true" focusable="false">${body}</svg>`;
  const SKIN = [['#ffdcc2', '#f3bd9d'], ['#fbd0ae', '#eab08a'], ['#eebd95', '#d99e74'], ['#f3b795', '#df9471']];

  /* ---------- 사람 ---------- */
  function hairBack(l) {
    const c = l.hc;
    return {
      bob: `<path d="M48 92C44 46 72 28 100 28s56 18 52 64c-1 24 2 38-6 48H54c-8-10-5-24-6-48Z" fill="${c}" ${st()}/>`,
      pony: `<path d="M136 58c30-6 44 22 34 50-5 16-2 26-14 34 0-20-14-34-22-48Z" fill="${c}" ${st()}/>`,
      bun: `<circle cx="100" cy="26" r="20" fill="${c}" ${st()}/><path d="M88 22c6-8 18-8 24 0" fill="none" ${st(2.5)} opacity=".45"/>`,
      perm: `<path d="M52 100c-16-8-14-28-4-34-6-18 10-32 24-30 8-16 34-20 46-6 18-6 34 8 30 26 14 8 14 32-2 40Z" fill="${c}" ${st()}/>`
    }[l.hair] || '';
  }
  function hairFront(l) {
    const c = l.hc;
    const f = {
      messy: `<path d="M50 92c-6-34 10-58 34-60l-4-10 18 8 12-12 4 14c26 2 42 26 36 60-6-4-8-14-12-22-6 6-14 8-22 6l4-10c-10 8-20 12-32 10l4-8c-10 8-20 8-26 6-6 4-10 10-16 18Z" fill="${c}" ${st()}/>`,
      part: `<path d="M51 90c-6-36 14-58 48-58 36 0 54 24 50 58-6-2-8-14-12-24-20 0-40-4-52-16-4 14-18 22-26 22-4 4-6 12-8 18Z" fill="${c}" ${st()}/>`,
      slick: `<path d="M51 86c-6-36 16-56 50-56 32 0 52 20 48 56-6-4-8-12-10-20-26-14-56-14-78 0-2 8-4 16-10 20Z" fill="${c}" ${st()}/><path d="M70 50c18-10 42-12 62-2M66 60c22-12 48-12 70-2" fill="none" stroke="#fff" stroke-width="2.5" opacity=".28" stroke-linecap="round"/>`,
      bowl: `<path d="M50 94c-8-38 14-64 50-64s58 26 50 64l-8-14c-28 6-56 6-84 0Z" fill="${c}" ${st()}/>`,
      bob: `<path d="M50 96c-4-38 16-62 50-62 32 0 54 22 50 62-10-8-14-20-16-32-22 14-48 16-70 12-4 8-8 14-14 20Z" fill="${c}" ${st()}/>`,
      perm: `<path d="M54 84c-8-10 0-22 10-22 0-12 16-18 24-10 6-10 22-10 28 0 10-6 24 2 22 12 12 0 16 14 8 22-10 2-14-8-20-10-8 6-18 4-22-2-8 6-18 4-22 0-6 8-20 8-28 10Z" fill="${c}" ${st()}/>`,
      thin: `<path d="M50 96c-4-10-4-20 2-26 6 4 8 14 6 24ZM150 96c4-10 4-20-2-26-6 4-8 14-6 24Z" fill="${c}" ${st()}/><path d="M78 46c8-12 34-14 48-2M84 40c10-8 26-8 36 0" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>`,
      pony: `<path d="M51 90c-6-36 14-58 48-58 36 0 56 24 50 56-8-2-12-12-14-22-14 12-28 4-34-4-10 14-28 18-40 16-4 4-6 8-10 12Z" fill="${c}" ${st()}/>`,
      bun: `<path d="M51 88c-4-34 16-54 49-54s53 20 49 54c-8-4-12-16-14-26-24-8-46-8-70 0-2 10-6 22-14 26Z" fill="${c}" ${st()}/>`,
      cap: '', helmet: ''
    }[l.hair] || '';
    let hat = '';
    if (l.hair === 'helmet') hat = `<path d="M44 92c-6-44 20-70 56-70s62 26 56 70l-10 4c-2-14-6-22-10-26-24-8-48-8-72 0-4 4-8 12-10 26Z" fill="${c}" ${st()}/><path d="M92 23h16v42H92z" fill="#fff" opacity=".85"/><path d="M62 72c24-10 52-10 76 0" fill="none" ${st(5)}/>`;
    if (l.hair === 'cap' || l.cap) hat = `<path d="M50 74c-4-32 20-50 50-50s54 18 50 50Z" fill="${l.cap}" ${st()}/><path d="M44 78c18-14 82-16 116-2 4 8-4 12-12 10-32-8-62-8-92 0-10 2-16-2-12-8Z" fill="${l.cap}" ${st()}/><path d="M100 24v20" ${st(2.5)} opacity=".4"/>`;
    if (l.headtie) hat += `<path d="M51 74c30-12 68-12 98 0l-1 11c-30-12-66-12-96 0Z" fill="${l.tie}" ${st()}/><path d="M146 78c14 0 18 14 12 30l-9-4c0-10-2-18-8-22Z" fill="${l.tie}" ${st()}/>`;
    return f + hat;
  }
  function body(l) {
    const c = l.top, base = `<path d="M18 262c-2-52 14-84 52-92 18-4 42-4 60 0 38 8 54 40 52 92Z" fill="${c}" ${st(3.5)}/>`;
    const sh = `<path d="M18 262c-2-52 14-84 52-92-18 26-22 60-20 92Z" fill="#000" opacity=".12"/>`;
    const x = {
      hood: `<path d="M58 178c10-22 74-22 84 0-6 22-26 30-42 30s-36-8-42-30Z" fill="${c}" ${st()}/><path d="M66 180c12 20 56 20 68 0" fill="#000" opacity=".22"/><path d="M84 206v24M116 206v24" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
      shirt: `<path d="M74 168l26 28 26-28 10 10-20 34-16-14-16 14-20-34Z" fill="#fff" ${st()}/><path d="M92 198h16l-3 12 8 44-13 12-13-12 8-44Z" fill="${l.tie}" ${st(2.5)}/>`,
      suit: `<path d="M74 168l26 30 26-30 6 6-32 88-32-88Z" fill="#fff" ${st()}/><path d="M92 196h16l-3 12 6 40-11 12-11-12 6-40Z" fill="${l.tie}" ${st(2.5)}/><path d="M70 170l-10 28 16 6-8 12 32 48M130 170l10 28-16 6 8 12-32 48" fill="none" ${st()}/>`,
      jacket: `<path d="M72 168c4 12 52 12 56 0l10 12-14 20H76l-14-20Z" fill="${c}" ${st()}/><path d="M100 196v66" ${st()}/><path d="M22 226c12-6 28-6 34 0M144 226c8-6 22-6 34 0" stroke="#ffe9a8" stroke-width="7" stroke-linecap="round"/>`,
      knit: `<path d="M70 170c8 14 52 14 60 0l6 10c-10 18-62 18-72 0Z" fill="#fff" opacity=".9" ${st()}/><path d="M34 216h132M28 236h144" stroke="#fff" stroke-width="5" stroke-dasharray="8 9" opacity=".6"/>`,
      vest: `<path d="M74 168l26 34 26-34" fill="#f4efe2" ${st()}/><path d="M66 172l20 90M134 172l-20 90" fill="none" ${st()}/><path d="M126 218h30v20h-30zM44 218h30v20H44z" fill="#000" fill-opacity=".14" ${st(2.5)}/>`,
      apron: `<path d="M70 200h60l12 62H58Z" fill="#fff3d6" ${st()}/><path d="M74 172v30M126 172v30" ${st(5)}/><path d="M82 226h36v18H82z" fill="#fff" ${st(2.5)}/>`,
      alba: `<path d="M74 168l26 34 26-34" fill="#fff" ${st()}/><path d="M66 172l22 90M134 172l-22 90" fill="none" ${st()}/><rect x="124" y="204" width="32" height="18" rx="3" fill="#fff" ${st(2.5)}/><path d="M130 211h20M130 216h12" stroke="${K}" stroke-width="2"/><path d="M26 236c10-4 24-4 32 0M142 236c8-4 22-4 32 0" stroke="#ff7355" stroke-width="7" stroke-linecap="round"/>`
    }[l.kind] || '';
    return base + sh + x;
  }
  function face(l, mood) {
    const eye = (x) => `<ellipse cx="${x}" cy="98" rx="5.2" ry="6.6" fill="${K}"/><circle cx="${x + 1.8}" cy="95.5" r="1.8" fill="#fff"/>`;
    const brow = l.brow ? 5 : 3.6;
    const g = {
      calm: `${eye(80)}${eye(120)}<path d="M70 83c5-4 12-4 17-1M113 82c5-3 12-3 17 1" fill="none" ${st(brow)}/><path d="M91 124c5 3 13 3 18 0" fill="none" ${st(3.2)}/>`,
      happy: `<path d="M72 100c3-9 14-9 17 0M111 100c3-9 14-9 17 0" fill="none" ${st(4)}/><path d="M69 81c5-5 13-6 18-2M113 79c5-4 13-3 18 2" fill="none" ${st(brow)}/><path d="M86 117h28c0 20-28 20-28 0Z" fill="#8c2f3b" ${st()}/><path d="M91 130c5-4 13-4 18 0-5 5-13 5-18 0Z" fill="#ff8f7f"/>`,
      angry: `${eye(80)}${eye(120)}<path d="M66 80l22 9M134 80l-22 9" fill="none" ${st(brow + 1.4)}/><path d="M84 130c8-12 24-12 32 0" fill="none" ${st(3.6)}/>`,
      sleepy: `<path d="M71 98c4 5 13 5 17 0M112 98c4 5 13 5 17 0" fill="none" ${st(4)}/><path d="M70 85c5-2 12-2 17 1M113 86c5-3 12-3 17-1" fill="none" ${st(brow)}/><ellipse cx="101" cy="127" rx="7" ry="8" fill="#8c2f3b" ${st()}/><path d="M109 130c5 3 6 12 2 16-5-2-6-10-2-16Z" fill="#a8dcf0" ${st(2)}/>`,
      tired: `<ellipse cx="80" cy="99" rx="8.5" ry="8.5" fill="#fff" ${st(2.5)}/><ellipse cx="120" cy="99" rx="8.5" ry="8.5" fill="#fff" ${st(2.5)}/><circle cx="80" cy="102" r="3.4" fill="${K}"/><circle cx="120" cy="102" r="3.4" fill="${K}"/><path d="M69 98c0-12 22-12 22 0ZM109 98c0-12 22-12 22 0Z" fill="${SKIN[l.skin][1]}" ${st(2.5)}/><path d="M72 113c5 4 12 4 16 0M112 113c5 4 12 4 16 0" fill="none" stroke="#8b6f86" stroke-width="3" stroke-linecap="round"/><path d="M90 128c4-3 7 3 11 0s6-3 10 0" fill="none" ${st(3.2)}/>`
    };
    const one = (m) => `<g class="m m-${m}">${g[m]}</g>`;
    return mood ? g[mood] : one('calm') + one('happy') + one('angry') + one('sleepy');
  }
  function person(l, mood) {
    const [s, d] = SKIN[l.skin];
    const blush = l.blush ? `<g fill="${l.blush > 1 ? '#ef6a5a' : '#ff9c8c'}" opacity="${l.blush > 1 ? .6 : .5}"><ellipse cx="67" cy="113" rx="10" ry="6.5"/><ellipse cx="133" cy="113" rx="10" ry="6.5"/>${l.blush > 1 ? '<ellipse cx="100" cy="109" rx="9" ry="7"/>' : ''}</g>` : '';
    const bags = l.bags ? `<path d="M71 110c5 4 13 4 17 0M112 110c5 4 13 4 17 0" fill="none" stroke="#8b6f86" stroke-width="3.4" stroke-linecap="round" opacity=".7"/>` : '';
    const wr = l.wrinkle ? `<path d="M60 104l-6-3M60 109l-7 1M140 104l6-3M140 109l7 1M82 118l-5 6M118 118l5 6" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/>` : '';
    const gl = l.glasses ? `<g fill="#fff" fill-opacity=".28" ${st(3)}>${l.glasses === 1 ? '<rect x="63" y="86" width="32" height="25" rx="7"/><rect x="105" y="86" width="32" height="25" rx="7"/>' : '<circle cx="79" cy="99" r="16"/><circle cx="121" cy="99" r="16"/>'}<path d="M95 97h10" fill="none"/></g>` : '';
    const sg = l.shades ? `<path d="M60 88h36v10c0 12-30 14-34 0ZM104 88h36l-2 10c-4 14-34 12-34 0Z" fill="${K}" ${st()}/><path d="M94 91h12" ${st(4)}/><path d="M67 93l10 0M111 93l10 0" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/>` : '';
    const mu = l.mustache ? `<path d="M82 119c6-7 14-6 18-2 4-4 12-5 18 2-8 3-13 2-18-1-5 3-10 4-18 1Z" fill="${l.hc}" ${st(2)}/>` : '';
    const sb = l.stubble ? `<path d="M66 122c8 16 58 16 68 0-4 14-18 20-34 20s-30-6-34-20Z" fill="${l.hc}" opacity=".28"/>` : '';
    return svg('0 0 200 262', `${hairBack(l)}${body(l)}<path d="M84 134h32v32c-4 12-28 12-32 0Z" fill="${d}" ${st()}/>
      <path d="M54 92c-12-4-16 20 0 24M146 92c12-4 16 20 0 24" fill="${s}" ${st()}/>
      <path d="M53 88c0-36 20-50 47-50s47 14 47 50c0 34-20 56-47 56S53 122 53 88Z" fill="${s}" ${st(3.5)}/>
      ${sb}${blush}${bags}${wr}<path d="M99 104c-3 5-4 8 1 9" fill="none" stroke="${d}" stroke-width="3.4" stroke-linecap="round"/>${face(l, mood)}${mu}${gl}${sg}${hairFront(l)}${!mood || mood === 'angry' ? '<g class="m m-angry"><path d="M150 34c1 8-2 11-10 11M156 34c-1 8 2 11 10 11M150 62c1-8-2-11-10-11M156 62c-1-8 2-11 10-11" fill="none" stroke="#e23d3d" stroke-width="4.500" stroke-linecap="round"/></g>' : ''}`, 'person');
  }

  /* ---------- 상품 (90x100) ---------- */
  const bar = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r || 0})"><rect width="30" height="18" rx="2" fill="#fff" ${st(2)}/><path d="M5 4v10M8.5 4v10M13 4v10M16 4v10M20.5 4v10M25 4v10" stroke="${K}" stroke-width="1.8"/></g>`;
  const T = (x, y, t, s, c, r) => `<text x="${x}" y="${y}" font-family="CvsSign,sans-serif" font-size="${s}" fill="${c || '#fff'}" text-anchor="middle"${r ? ` transform="rotate(${r} ${x} ${y})"` : ''}>${t}</text>`;
  const carton = (c, c2, art) => `<path d="M22 34l10-20h30l8 20Z" fill="${c2}" ${st()}/><path d="M32 14V8h30v6" fill="#fff" ${st()}/><path d="M20 34h50v58H20Z" fill="${c}" ${st()}/><path d="M60 34h10v58H60z" fill="#000" opacity=".1"/>${art}`;
  const can = (c, c2, art) => `<path d="M24 20l5-8h32l5 8v66l-5 7H29l-5-7Z" fill="${c}" ${st()}/><path d="M29 12h32l5 8H24Z" fill="#dfe6ea" ${st(2.5)}/><path d="M24 82h42l-5 9H29Z" fill="${c2}"/><path d="M31 24v56" stroke="#fff" stroke-width="4" opacity=".4" stroke-linecap="round"/>${art}`;
  const ITEMS = {
    gimbap: [`<path d="M45 10c4 0 6 2 8 5l30 62c4 8 0 14-8 14H15c-8 0-12-6-8-14l30-62c2-3 4-5 8-5Z" fill="#fdfdf8" ${st()}/><path d="M26 56h38l17 28c1 5-2 7-6 7H15c-4 0-7-2-6-7Z" fill="#26352f" ${st(2.5)}/><path d="M34 30h22l5 14H28Z" fill="#ff7355"/>${T(45, 42, '참치', 11)}`, 34, 66],
    dosirak: [`<rect x="4" y="22" width="82" height="60" rx="8" fill="#2a2d3a" ${st()}/><rect x="10" y="28" width="38" height="48" rx="4" fill="#fffaf0"/><circle cx="29" cy="50" r="5" fill="#d1483e"/><rect x="52" y="28" width="28" height="26" rx="4" fill="#a5502f"/><path d="M55 34c6-3 10 5 22 0M55 44c8-4 12 4 22-1" fill="none" stroke="#e08a4e" stroke-width="5" stroke-linecap="round"/><rect x="52" y="58" width="13" height="18" rx="3" fill="#7fae52"/><rect x="68" y="58" width="12" height="18" rx="3" fill="#f7cf55"/><path d="M4 40l82-6v9L4 49Z" fill="#ffc94d" ${st(2)}/>`, 14, 56],
    ramen: [`<path d="M14 24h62l-9 64c-1 4-4 5-7 5H30c-3 0-6-1-7-5Z" fill="#e2483d" ${st()}/><path d="M17 44h56l-4 26H21Z" fill="#ffe9b8"/><path d="M28 56c4-6 8 6 12 0s8 6 12 0 8 6 11 0" fill="none" stroke="#d98b2b" stroke-width="4" stroke-linecap="round"/><ellipse cx="45" cy="23" rx="34" ry="8" fill="#f3f0e6" ${st()}/><path d="M68 18l12-8" ${st()}/>`, 30, 70],
    straw: [carton('#ffb3c1', '#ff8fa5', `<path d="M45 46c12-2 14 10 0 22-14-12-12-24 0-22Z" fill="#e23d56" ${st(2)}/><path d="M38 46l7 3 7-3-7-5Z" fill="#4f9e58"/>`), 28, 70],
    choco: [carton('#9a6244', '#7a4a33', `${T(41, 58, '초코', 17, '#ffe9c9')}`), 26, 68],
    water: [`<path d="M36 8h18v10l8 12v58c0 4-2 6-6 6H34c-4 0-6-2-6-6V30l8-12Z" fill="#d6f0f8" ${st()}/><path d="M35 6h20v9H35z" fill="#2f86c9" ${st()}/><path d="M28 42h34v24H28z" fill="#2f86c9" ${st(2)}/>${T(45, 59, '맑음', 13)}`, 30, 71],
    cola: [can('#c92f3a', '#8f1f2b', T(45, 52, '콜라', 17)), 30, 62],
    beer: [can('#f3b63c', '#c98a1c', `<path d="M30 34h30v24H30z" fill="#fff8e2" ${st(2)}/>${T(45, 51, '맥주', 14, K)}`), 30, 63],
    soju: [`<path d="M37 6h16v22c0 6 9 8 9 18v42c0 4-2 6-6 6H34c-4 0-6-2-6-6V46c0-10 9-12 9-18Z" fill="#3f9a63" ${st()}/><path d="M36 5h18v10H36z" fill="#d9e4dc" ${st()}/><path d="M28 48h34v22H28z" fill="#fff" ${st(2)}/>${T(45, 64, '소주', 14, '#2b6b45')}<path d="M34 50v0M33 76v12" stroke="#fff" stroke-width="4" opacity=".4" stroke-linecap="round"/>`, 30, 73],
    chips: [`<path d="M14 14l6 4 6-4 6 4 6-4 7 4 6-4 7 4 6-4 6 4 6-4c-4 24-4 48 0 74l-6-4-6 4-6-4-7 4-6-4-7 4-6-4-6 4-6-4-6 4c4-26 4-50 0-74Z" fill="#ffcf3f" ${st()}/><ellipse cx="45" cy="44" rx="22" ry="14" fill="#e2483d" ${st(2)}/>${T(45, 49, '감자칩', 13)}<ellipse cx="32" cy="70" rx="8" ry="5" fill="#f5a623" ${st(2)} transform="rotate(-18 32 70)"/>`, 44, 63],
    bar: [`<path d="M6 34l6 5-6 5 6 5-6 5 6 5-6 5h78l-6-5 6-5-6-5 6-5-6-5 6-5Z" fill="#6b3f8f" ${st()} transform="rotate(-10 45 50)"/>${T(44, 56, '초코바', 16, '#ffd45e', -10)}`, 46, 66, -10],
    hotbar: [`<path d="M43 70h5v26h-5z" fill="#e8c48c" ${st(2)}/><rect x="28" y="6" width="34" height="70" rx="17" fill="#c65b33" ${st()}/><path d="M34 22l22 8M34 38l22 8M34 54l22 8" stroke="#8e3417" stroke-width="4" stroke-linecap="round"/><path d="M28 44h34v22c0 14-34 14-34 0Z" fill="#fff" fill-opacity=".85" ${st(2)}/>`, 30, 49],
    coffee: [can('#3b2a26', '#241815', `<circle cx="45" cy="44" r="13" fill="#e9d2a6" ${st(2)}/><path d="M39 44c4-6 8 6 12 0" fill="none" stroke="#6b4a35" stroke-width="3"/>`), 30, 62],
    ice: [`<path d="M41 72h9v22c0 3-9 3-9 0Z" fill="#e8c48c" ${st()}/><path d="M23 30c0-28 44-28 44 0v40c0 4-3 6-6 6H29c-3 0-6-2-6-6Z" fill="#8fd8c5" ${st()}/><path d="M33 28v34M45 24v38M57 28v34" stroke="#fff" stroke-width="4" opacity=".7" stroke-linecap="round"/>`, 30, 50],
    tissue: [`<rect x="12" y="24" width="66" height="60" rx="10" fill="#eef4fb" ${st()}/><ellipse cx="30" cy="54" rx="14" ry="20" fill="#fff" ${st(2.5)}/><ellipse cx="60" cy="54" rx="14" ry="20" fill="#fff" ${st(2.5)}/><ellipse cx="30" cy="54" rx="4" ry="6" fill="#b9c6d6"/><ellipse cx="60" cy="54" rx="4" ry="6" fill="#b9c6d6"/><path d="M12 38h66" stroke="#6aa5dc" stroke-width="6"/>`, 30, 66],
    sand: [`<path d="M8 82L78 14c3-3 6-1 6 3v65c0 4-3 6-6 6H12c-5 0-7-3-4-6Z" fill="#fff4d9" ${st()}/><path d="M24 80l54-52v12L38 80Z" fill="#ffd45e"/><path d="M42 80l36-34v9L52 80Z" fill="#8cc063"/><path d="M56 80l22-20v20Z" fill="#f6e0b0"/>`, 48, 66],
    cure: [`<path d="M34 10h22v12l6 8v56c0 5-3 8-8 8H36c-5 0-8-3-8-8V30l6-8Z" fill="#5a3a22" ${st()}/><path d="M33 7h24v11H33z" fill="#ffc94d" ${st()}/><path d="M28 36h34v32H28z" fill="#ffc94d" ${st(2)}/>${T(45, 51, '깨', 15, K)}${T(45, 65, '수깡', 13, K)}`, 30, 72],
    battery: [`<rect x="10" y="12" width="70" height="78" rx="6" fill="#eef1f4" ${st()}/><path d="M10 12h70v16H10z" fill="#2f86c9" ${st(2)}/><path d="M22 40h14v40H22zM42 40h14v40H42z" fill="#2a2d3a" ${st(2)}/><path d="M22 40h14v12H22zM42 40h14v12H42z" fill="#ffb03a"/><path d="M26 36h6M46 36h6" ${st(4)}/>`, 47, 68]
  };
  function item(sku, o) {
    o = o || {}; const d = ITEMS[sku];
    const tag = o.tag ? `<g transform="translate(${o.tx || 66} 14)"><circle r="17" fill="${o.tag === '1+1' ? '#ff5b45' : '#2563c9'}" ${st(2.5)}/>${T(0, 5, o.tag, 14)}</g>` : '';
    return svg('-4 -4 98 104', `${d[0]}${o.code ? bar(d[1], d[2], d[3]) : ''}${tag}`, 'item');
  }
  /* 바코드가 안 보이는 뒷면: 상품 위에 물음표 스티커 */
  const back = (sku, tag) => svg('-4 -4 98 104', `<g opacity=".92">${ITEMS[sku][0]}</g><g transform="translate(45 60)"><circle r="19" fill="#fff" ${st(2.5)}/><path d="M-9 1a9 9 0 0 1 15-7m0-6v7h-7M9 0A9 9 0 0 1-6 7m0 6V6h7" fill="none" ${st(3)}/></g>${tag ? `<g transform="translate(66 14)"><circle r="17" fill="${tag === '1+1' ? '#ff5b45' : '#2563c9'}" ${st(2.5)}/>${T(0, 5, tag, 14)}</g>` : ''}`, 'item');

  const box = (hue, king) => {
    const c = [['#d9a566', '#c08a4a'], ['#e0b27a', '#c79657'], ['#cf9a5c', '#b27d40']][hue || 0];
    return svg('0 0 100 96', `<path d="M8 26l20-14h64l-14 14Z" fill="${c[0]}" ${st()}/><path d="M78 26l14-14v58L78 88Z" fill="${c[1]}" ${st()}/><path d="M8 26h70v62H8Z" fill="${c[0]}" ${st()}/><path d="M36 26h14v62H36z" fill="#f4e3bd" opacity=".85"/><path d="M36 26l16-14h14L50 26Z" fill="#f4e3bd" ${st(2)}/><rect x="14" y="58" width="30" height="20" rx="2" fill="#fff" ${st(2)}/><path d="M18 64h20M18 70h13" stroke="${K}" stroke-width="2"/><path d="M60 72l6-10 6 10M66 62v18" fill="none" ${st(2.5)}/>`, 'item');
  };
  const bag = svg('0 0 80 90', `<path d="M14 30h52l6 54c-20 6-44 6-64 0Z" fill="#fff" ${st()}/><path d="M24 30V16c0-8 10-8 10 0v14M46 30V16c0-8 10-8 10 0v14" fill="none" ${st(4)}/><circle cx="40" cy="56" r="13" fill="#2a8f7c"/><circle cx="35.500" cy="54" r="4" fill="#fff"/><circle cx="44.500" cy="54" r="4" fill="#fff"/><path d="M38 59l2 3 2-3Z" fill="#ffc94d"/>`);
  const owl = (c) => svg('0 0 100 100', `<path d="M16 14l18 12c10-4 22-4 32 0l18-12c4 18 4 26 2 34 4 28-12 44-36 44S10 76 14 48c-2-8-2-16 2-34Z" fill="${c || '#fff'}"/><circle cx="34" cy="48" r="16" fill="#1d2233"/><circle cx="66" cy="48" r="16" fill="#1d2233"/><circle cx="34" cy="48" r="9" fill="#ffc94d"/><circle cx="66" cy="48" r="9" fill="#ffc94d"/><circle cx="34" cy="48" r="4" fill="#1d2233"/><circle cx="66" cy="48" r="4" fill="#1d2233"/><path d="M43 60h14l-7 13Z" fill="#ff7355"/>`);
  const star = (on) => svg('0 0 40 40', `<path d="M20 3l5.200 11.200 12.200 1.600-9 8.400 2.300 12.100L20 30.400 9.300 36.300l2.300-12.100-9-8.400 12.200-1.600Z" fill="${on ? '#ffc94d' : 'none'}" stroke="${on ? K : 'currentColor'}" stroke-width="2.500" stroke-linejoin="round"/>`);

  /* ---------- 매장 안쪽 배경 ---------- */
  function store() {
    let back = '', taxi = '', door = '', s = `<rect width="1000" height="600" fill="#dfeee6"/>`;
    s += `<rect y="0" width="1000" height="74" fill="#c9ddd5"/>`;
    for (const x of [90, 400, 710]) s += `<path d="M${x} 22h200l14 22h-228Z" fill="#fff" ${st(2.5)}/><path d="M${x - 60} 74h320l60 380h-440Z" fill="#fff" opacity=".1"/>`;
    // 창밖 거리
    s += `<rect x="30" y="74" width="690" height="330" fill="#1a2140" ${st(4)}/>`;
    s += `<circle cx="600" cy="126" r="24" fill="#ffe9a8"/><circle cx="609" cy="119" r="21" fill="#1a2140"/>`;
    s += `<g fill="#28315a"><path d="M232 190h90v214h-90zM330 140h84v264h-84zM424 214h110v190H424zM546 176h76v228h-76zM632 220h86v184h-86z"/></g>`;
    let w = ''; [[246, 206], [282, 206], [246, 246], [346, 160], [382, 200], [346, 240], [440, 236], [500, 276], [562, 196], [596, 236], [562, 276], [650, 244], [684, 284]].forEach(([x, y], i) => { w += `<rect x="${x}" y="${y}" width="18" height="22" rx="2" fill="${i % 4 === 1 ? '#ffc94d' : '#3b4678'}"/>`; }); s += w;
    s += `<path d="M330 128h84v18h-84z" fill="#ff7355"/>${T(372, 143, '24시 찜질방', 14)}`;
    s += `<rect x="232" y="366" width="488" height="38" fill="#2c3354"/><path d="M250 385h40M320 385h40M390 385h40M460 385h40M530 385h40M600 385h40M670 385h40" stroke="#ffe9a8" stroke-width="4" opacity=".6"/>`;
    taxi = `<path d="M0 50v-18l14-4 14-18h48l18 18 20 5v17Z" fill="#ffb03a" ${st(2.5)}/><path d="M32 16h18v13H22ZM55 16h19l13 13H55Z" fill="#bfe3ee"/><rect x="42" y="2" width="20" height="9" rx="2" fill="#fff" ${st(2)}/><circle cx="26" cy="51" r="9" fill="#15182a"/><circle cx="92" cy="51" r="9" fill="#15182a"/>`;
    s += `<g transform="translate(700 0) scale(-1 1)" opacity=".2">${T(170, 132, '부엉이24', 50)}</g>`;
    s += `<path d="M232 74v330M476 74v330" ${st(6)}/>`;
    // 자동문 (따로 움직이는 조각)
    back = s; s = `<rect x="42" y="96" width="184" height="318" fill="#141a34" ${st(5)}/>`;
    const leaf = (c, t, f) => svg('0 0 92 316', `<rect x="2" y="2" width="88" height="312" fill="#2b4a5c" ${st(4)}/><path d="M18 14h30L18 90Z" fill="#fff" opacity=".12"/><rect x="16" y="142" width="60" height="30" rx="4" fill="${c}" ${st(2.5)}/>${T(46, 163, t, 15, f)}`);
    door = `<div class="leaf l">${leaf('#ff7355', '당기세요', '#1d2233')}</div><div class="leaf r">${leaf('#fff', '24시간', '#1d2233')}</div>`;
    // 음료 냉장고
    s += `<rect x="736" y="82" width="256" height="360" rx="8" fill="#2a8f7c" ${st(4)}/><rect x="748" y="118" width="232" height="312" fill="#f4fcff" ${st(3)}/>${T(864, 108, '시원한 음료', 22)}`;
    const cs = ['#c92f3a', '#f3b63c', '#3f9a63', '#2f86c9', '#ff8fa5', '#7a4a33', '#8fd8c5'];
    for (let r = 0; r < 4; r++) { for (let i = 0; i < 9; i++) { const x = 757 + i * 24.500, y = 132 + r * 76, c = cs[(i * 3 + r * 2) % 7]; s += r % 2 ? `<rect x="${x}" y="${y + 12}" width="19" height="42" rx="4" fill="${c}"/><rect x="${x + 3}" y="${y + 24}" width="13" height="13" fill="#fff" opacity=".75"/>` : `<path d="M${x + 5} ${y}h9v10l5 7v37h-19v-37l5-7Z" fill="${c}"/><rect x="${x}" y="${y + 26}" width="19" height="13" fill="#fff" opacity=".75"/>`; } s += `<rect x="748" y="${186 + r * 76}" width="232" height="8" fill="#b9d3d8"/>`; }
    s += `<path d="M864 118v312" ${st(4)}/><path d="M770 130l36 0-46 120V150Z" fill="#fff" opacity=".35"/>`;
    // 바닥과 낮은 진열대
    s += `<rect y="414" width="1000" height="186" fill="#c4d8cd"/><path d="M0 470h1000M0 540h1000M160 414L60 600M340 414l-60 186M520 414v186M700 414l60 186M880 414l120 186" stroke="#afc7ba" stroke-width="3"/>`;
    s += `<rect x="256" y="322" width="440" height="130" rx="6" fill="#f7f2e4" ${st(4)}/>`;
    for (let r = 0; r < 2; r++) { for (let i = 0; i < 13; i++) { const x = 266 + i * 32.600, y = 334 + r * 60, c = cs[(i * 2 + r * 3) % 7]; s += (i + r) % 3 ? `<path d="M${x} ${y}h26l-2 6 2 32H${x}l2-32Z" fill="${c}"/><circle cx="${x + 13}" cy="${y + 20}" r="6" fill="#fff" opacity=".8"/>` : `<rect x="${x}" y="${y + 6}" width="26" height="32" rx="3" fill="${c}"/><rect x="${x + 4}" y="${y + 14}" width="18" height="8" fill="#fff" opacity=".8"/>`; } s += `<rect x="256" y="${374 + r * 60}" width="440" height="9" fill="#ff7355"/>`; }
    return svg('0 0 1000 600', back) + `<div class="road">${svg('-2 -2 120 66', taxi, 'taxi')}</div>` + svg('0 0 1000 600', s) + `<div class="doors">${door}</div>`;
  }

  /* ---------- 표지: 새벽 두 시 매장 앞 ---------- */
  const ALBA = { skin: 1, hair: 'messy', hc: '#2c2630', top: '#2a8f7c', kind: 'alba' };
  function front() {
    const inner = (x, y, w, s2, mood, l) => person(l, mood).replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${w * 1.31}" `);
    let s = '';
    s += `<g fill="#222b52"><path d="M-760 330h170v320h-170zM-570 220h140v430h-140zM-400 250h150v400h-150zM-240 180h130v470h-130zM-100 270h120v380h-120zM900 210h140v440H900zM1050 290h120v360h-120zM1180 160h180v490h-180z"/></g>`;
    let w = ''; for (let i = 0; i < 26; i++) { const x = [-380, -340, -220, -180, -80, -40, 920, 960, 1066, 1110, 1200, 1250, 1300][i % 13], y = 300 + ((i * 53) % 190); w += `<rect x="${x}" y="${y}" width="20" height="24" rx="2" fill="${i % 5 === 0 ? '#ffc94d' : '#35407a'}"/>`; } s += w;
    s += `<rect x="-2600" y="640" width="4200" height="600" fill="#2b3157"/><rect x="-2600" y="640" width="4200" height="26" fill="#454d7d"/>`;
    s += `<path d="M90 666h820l150 120H-60Z" fill="#ffeec2" opacity=".28"/><path d="M190 666h620l60 70H130Z" fill="#fff3d0" opacity=".3"/>`;
    // 건물
    s += `<rect x="60" y="150" width="880" height="500" fill="#e9e2cf" ${st(6)}/><rect x="90" y="300" width="820" height="346" fill="#fff6d8" ${st(5)}/>`;
    s += `<rect x="90" y="300" width="820" height="60" fill="#fffdf0"/><path d="M150 318h150M430 318h150M710 318h150" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M150 318h150M430 318h150M710 318h150" stroke="#e9dca8" stroke-width="2" transform="translate(0 9)"/>`;
    // 안쪽 진열대
    const cs = ['#c92f3a', '#f3b63c', '#3f9a63', '#2f86c9', '#ff8fa5', '#7a4a33', '#8fd8c5'];
    for (let r = 0; r < 3; r++) { for (let i = 0; i < 8; i++) s += `<rect x="${606 + i * 35}" y="${376 + r * 62}" width="27" height="40" rx="4" fill="${cs[(i * 3 + r) % 7]}"/><rect x="${611 + i * 35}" y="${390 + r * 62}" width="17" height="10" fill="#fff" opacity=".8"/>`; s += `<rect x="598" y="${416 + r * 62}" width="292" height="8" fill="#c9b98d"/>`; }
    // 카운터와 알바
    s += inner(150, 352, 178, 0, 'tired', ALBA);
    s += `<path d="M96 540h300v106H96Z" fill="#2a8f7c" ${st(5)}/><rect x="90" y="528" width="312" height="22" rx="4" fill="#fffdf0" ${st(5)}/><path d="M96 590h300" stroke="#ff7355" stroke-width="12"/>`;
    s += `<rect x="318" y="470" width="66" height="46" rx="6" fill="#39415f" ${st(4)}/><rect x="326" y="478" width="50" height="26" rx="2" fill="#9ff0c4"/><path d="M350 516v12" ${st(8)}/>`;
    s += item('gimbap').replace('<svg ', '<svg x="108" y="478" width="52" height="56" ') + item('ramen').replace('<svg ', '<svg x="268" y="474" width="50" height="56" ');
    // 자동문
    s += `<rect x="420" y="346" width="170" height="300" fill="#bfe8dc" fill-opacity=".35" ${st(6)}/><path d="M505 346v300" ${st(5)}/><path d="M436 372l38 0-38 84ZM520 372l38 0-38 84Z" fill="#fff" opacity=".6"/><rect x="432" y="488" width="62" height="28" rx="4" fill="#ff7355" ${st(3)}/>${T(463, 508, '어서와요', 15)}`;
    s += `<path d="M596 346v300M90 360h820" ${st(5)}/>`;
    // 간판
    s += `<rect x="40" y="170" width="920" height="120" rx="10" fill="#2a8f7c" ${st(6)}/><rect x="40" y="262" width="920" height="28" fill="#ff7355" ${st(4)}/>`;
    s += owl('#fff').replace('<svg ', '<svg x="288" y="176" width="80" height="80" ') + T(540, 243, '부엉이24', 78);
    s += `<path d="M40 290h920l-20 34H60Z" fill="#fff" opacity=".28"/>`;
    // 바깥 소품: 고양이, 파라솔 의자, 쓰레기통
    s += `<g transform="translate(762 560)"><path d="M0 84V26c0-14 86-14 86 0v58Z" fill="#7d86a8" ${st(5)}/><rect x="-6" y="16" width="98" height="18" rx="6" fill="#59628a" ${st(5)}/><rect x="22" y="46" width="42" height="12" rx="4" fill="#20284a"/>${T(43, 78, '일반', 15)}</g>`;
    s += `<g transform="translate(776 520)"><path d="M8 58c-6-26 6-40 20-42l-2-16 13 9 13-9 0 17c12 8 16 24 12 41Z" fill="#3a3550" ${st(4)}/><circle cx="33" cy="22" r="3.500" fill="#ffc94d"/><circle cx="46" cy="22" r="3.500" fill="#ffc94d"/><path d="M62 54c18 4 24-10 14-18" fill="none" stroke="#1d2233" stroke-width="11" stroke-linecap="round"/><path d="M62 54c18 4 24-10 14-18" fill="none" stroke="#3a3550" stroke-width="6" stroke-linecap="round"/></g>`;
    return s;
  }
  const frontSvg = (vb, par) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="${par}" aria-hidden="true">${front()}</svg>`;

  NS.Art = { person, item, back, box, bag, owl, star, store, frontSvg, ALBA, K, svg };
})(typeof window !== 'undefined' ? window : globalThis);
