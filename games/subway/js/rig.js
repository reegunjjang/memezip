// 직접 그린 SVG 승객과 관절 리그. 모든 연기는 목표 자세로 부드럽게 따라가는 방식입니다.

const INK = '#1e2321';
let uid = 0;

const p = (d, fill, w = 3) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const ln = (d, w = 3, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const c = (x, y, r, fill, w = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;
const r = (x, y, w, h, rx, fill, sw = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;
const cloud = (pts, fill) => pts.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${INK}"/>`).join('') + pts.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q - 3}" fill="${fill}"/>`).join('');

const TORSO = 'M15 102 C15 87 28 82 50 82 C72 82 85 87 85 102 L86 153 L14 153Z';

const BAGS = {
  brief: r(24, 126, 52, 34, 5, '#7a4a2b') + p('M41 126 C41 118 59 118 59 126', 'none') + r(45, 136, 10, 8, 2, '#e8b84a', 2.5),
  back: r(24, 120, 52, 42, 13, '#31507a') + r(32, 138, 36, 20, 6, '#3f659a', 2.5) + ln('M44 146 L56 146', 2.5) + p('M43 120 C43 112 57 112 57 120', 'none'),
  black: p('M28 162 C20 146 30 134 40 130 L36 118 C44 122 47 122 50 126 C53 122 56 122 64 118 L60 130 C70 134 80 146 72 162Z', '#2c3134') + ln('M38 142 C36 148 37 152 39 156 M52 138 L52 146', 2.5, '#6a7478') + p('M62 128 L74 108 L79 111 L68 131Z', '#8fbf5a', 2.5),
  cross: r(28, 130, 44, 30, 7, '#d8542f') + p('M28 140 L72 140 L66 150 L34 150Z', '#e9744f', 2.5) + c(50, 149, 3, '#fff', 2),
  neck: r(26, 128, 48, 32, 9, '#575f66') + ln('M34 138 L66 138', 2.5),
  hike: r(25, 118, 50, 44, 12, '#1f7a5c') + ln('M36 118 L36 162 M64 118 L64 162', 3) + r(42, 132, 16, 18, 4, '#f0c33c', 2.5),
  tote: p('M27 126 L73 126 L76 162 L24 162Z', '#f1ead6') + `<text x="50" y="149" text-anchor="middle" font-size="12" font-weight="900" font-family="sans-serif" fill="${INK}">합격</text>`,
  shoulder: p('M24 134 C34 126 66 126 76 134 L72 162 L28 162Z', '#2b2b30') + c(50, 142, 4, '#e8b84a', 2.5),
};

const glasses = (col) => `<g fill="rgba(255,255,255,.25)" stroke="${col}" stroke-width="3"><circle cx="38" cy="52" r="11"/><circle cx="62" cy="52" r="11"/><path d="M49 51 L51 51" /></g>`;

// 승객 도감
export const CAST = {
  office: {
    name: '김대리', skin: '#f3c9a3', top: '#2d3a55', sleeve: '#2d3a55', pants: '#232c40', shoe: '#1b1b1d', bag: 'brief', base: 'phone', prop: 'phone', lid: 0.45,
    acts: ['pocket', 'strap', 'map', 'door', 'knee'], fakes: ['sleep', 'pants', 'tumbler', 'nod', 'bangs'],
    torso: p('M38 82 L50 100 L62 82Z', '#fff') + p('M47 90 L53 90 L56 122 L50 130 L44 122Z', '#c8392b', 2.5) + ln('M38 83 L47 118 M62 83 L53 118', 2.5) ,
    under: ln('M31 62 C34 65 40 65 43 62 M57 62 C60 65 66 65 69 62', 2, '#b98a72'),
    front: p('M18 46 C13 20 34 8 54 10 C76 12 86 26 81 47 C79 38 76 33 71 30 C60 33 44 31 35 24 C32 33 23 34 18 46Z', '#26211f'),
  },
  student: {
    name: '과잠 새내기', skin: '#f6d3b1', top: '#8c2436', sleeve: '#f1ead6', pants: '#4f6c93', shoe: '#f4f4f0', bag: 'back', base: 'phone', prop: 'phone', lid: 0.25, wire: '#f7f7f2',
    acts: ['pocket', 'unplug', 'strap', 'map', 'door', 'knee'], fakes: ['sleep', 'replug', 'pants', 'tumbler', 'nod'],
    torso: ln('M50 84 L50 152', 2.5) + p('M34 82 C40 92 60 92 66 82 L62 80 L38 80Z', '#f1ead6', 2.5) + `<text x="68" y="113" text-anchor="middle" font-size="17" font-weight="900" font-family="sans-serif" fill="#f1ead6">눈</text>`,
    front: p('M15 50 C10 18 32 7 50 7 C68 7 90 18 85 50 C81 52 78 48 77 40 C60 44 40 44 23 40 C22 48 19 52 15 50Z', '#4a2f22'),
    over: glasses(INK),
  },
  granny: {
    name: '뽀글 여사님', skin: '#eebf98', top: '#8a5aa0', sleeve: '#8a5aa0', pants: '#5b4636', shoe: '#c44d6e', bag: 'black', base: 'sit', lid: 0.35,
    acts: ['strap', 'map', 'door', 'knee'], fakes: ['tumbler', 'nod', 'pants', 'bangs'],
    torso: [[28, 98], [44, 108], [62, 96], [74, 110], [30, 122], [54, 124], [74, 134], [40, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#f3c6d8"/><circle cx="${x}" cy="${y}" r="1.7" fill="#f2b632"/>`).join(''),
    under: ln('M27 58 L22 56 M27 62 L22 63 M73 58 L78 56 M73 62 L78 63', 2, '#b98262') + `<circle cx="29" cy="66" r="5" fill="#e88f86" opacity=".55"/><circle cx="71" cy="66" r="5" fill="#e88f86" opacity=".55"/>`,
    back: cloud([[14, 40, 14], [86, 40, 14], [16, 56, 11], [84, 56, 11]], '#6f6a72'),
    front: cloud([[20, 28, 13], [34, 17, 14], [50, 12, 15], [66, 17, 14], [80, 28, 13], [30, 31, 9], [43, 28, 10], [57, 28, 10], [70, 31, 9]], '#6f6a72'),
  },
  mz: {
    name: '이어폰 MZ', skin: '#f8dcc0', top: '#b9d63f', sleeve: '#b9d63f', pants: '#2d2f38', shoe: '#ff7d4d', bag: 'cross', base: 'bop', prop: 'phone', lid: 0.5, wire: '#ffffff',
    acts: ['pocket', 'unplug', 'strap', 'map', 'door'], fakes: ['replug', 'sleep', 'tumbler', 'bangs', 'nod'],
    torso: p('M34 83 C38 98 62 98 66 83 C60 90 40 90 34 83Z', '#93ad2b', 2.5) + ln('M43 95 L43 109 M57 95 L57 106', 2.5) ,
    back: p('M14 36 C8 66 12 84 25 90 L75 90 C88 84 92 66 86 36Z', '#e7a8b8'),
    front: p('M21 34 C22 44 24 48 30 46 C38 42 62 42 70 46 C76 48 78 44 79 34Z', '#e7a8b8', 2.5) + p('M24 32 C25 4 75 4 76 32 L91 43 C70 33 30 33 9 43Z', '#3b4a6b') + r(43, 15, 14, 9, 2, '#fff', 2),
  },
  sleepy: {
    name: '졸린 인턴', skin: '#f3cba8', top: '#8b9296', sleeve: '#8b9296', pants: '#3c4146', shoe: '#dfe3e2', bag: 'neck', base: 'doze', lid: 0.55,
    acts: ['strap', 'map', 'door', 'knee'], fakes: ['pants', 'tumbler', 'nod', 'bangs'],
    torso: ln('M42 92 L42 112 M58 92 L58 110', 3, '#f4f4f0') + r(38, 116, 24, 12, 3, '#fff', 2.5) + `<text x="50" y="125.5" text-anchor="middle" font-size="8.5" font-weight="900" font-family="sans-serif" fill="${INK}">인턴</text>`,
    back: p('M10 52 C6 14 30 2 50 2 C70 2 94 14 90 52 C90 74 78 88 50 88 C22 88 10 74 10 52Z', '#767d81'),
    front: p('M21 40 C24 20 38 14 50 14 C64 14 76 20 79 40 L70 32 L66 42 L56 31 L49 42 L41 31 L34 43 L30 33Z', '#1f1c1b', 2.5),
    under: ln('M30 63 C34 67 40 67 43 63 M57 63 C60 67 66 67 70 63', 2.5, '#a67c74'),
  },
  hiker: {
    name: '등산 가는 분', skin: '#dfa578', top: '#f07a24', sleeve: '#f07a24', pants: '#3a4a45', shoe: '#8d5a30', bag: 'hike', base: 'sit', lid: 0.3,
    acts: ['strap', 'map', 'door', 'knee'], fakes: ['tumbler', 'pants', 'nod', 'bangs'],
    torso: p('M36 82 L64 82 L60 94 L40 94Z', '#1f7a5c', 2.5) + ln('M50 94 L50 152', 2.5) + p('M16 116 L84 116 L84 124 L16 124Z', '#ffe08a', 2.5),
    front: p('M19 48 L19 38 L26 36 L25 48Z M81 48 L81 38 L74 36 L75 48Z', '#7d8386', 2.5) + p('M20 36 C20 6 80 6 80 36Z', '#1f7a5c') + p('M16 36 C30 29 70 29 84 36 C74 43 26 43 16 36Z', '#165b44') + p('M28 24 L48 24 L46 33 L32 33Z M52 24 L72 24 L68 33 L54 33Z', '#20262b', 2.5) + ln('M48 26 L52 26', 2.5),
    under: `<circle cx="29" cy="65" r="5" fill="#cf6d4f" opacity=".6"/><circle cx="71" cy="65" r="5" fill="#cf6d4f" opacity=".6"/>`,
  },
  exam: {
    name: '영단어 공시생', skin: '#f6d3b1', top: '#d9c7a2', sleeve: '#66707c', pants: '#4a4f57', shoe: '#4b9bd0', bag: 'tote', base: 'phone', prop: 'book', lid: 0.4, wire: '#2a2d30',
    acts: ['pocket', 'unplug', 'strap', 'map', 'door', 'knee'], fakes: ['sleep', 'replug', 'tumbler', 'nod', 'pants'],
    torso: ln('M16 104 C34 109 66 109 84 104 M15 122 C34 127 66 127 85 122 M50 84 L50 152', 2.5),
    back: c(50, 4, 13, '#2b2320') ,
    front: p('M18 50 C12 20 32 9 50 9 C68 9 88 20 82 50 C80 36 68 25 50 24 C32 25 20 36 18 50Z', '#2b2320') + ln('M40 6 C46 10 54 10 60 6', 3, '#e4412b'),
    over: glasses('#6b3d1f'),
  },
  roller: {
    name: '헤어롤 직장인', skin: '#fbdcc2', top: '#c08a4e', sleeve: '#c08a4e', pants: '#2b2b30', shoe: '#7c1f2b', bag: 'shoulder', base: 'phone', prop: 'phone', lid: 0.3, hasRoller: true,
    acts: ['pocket', 'roller', 'strap', 'map', 'door'], fakes: ['reroll', 'sleep', 'tumbler', 'nod', 'bangs'],
    torso: p('M38 82 L50 104 L62 82Z', '#f4efe6') + ln('M38 83 L34 112 L50 126 M62 83 L66 112 L50 126 L50 152', 2.5),
    back: p('M15 40 C6 80 12 112 20 118 L80 118 C88 112 94 80 85 40Z', '#1f1b1d'),
    front: p('M18 56 C10 18 34 8 50 8 C66 8 90 18 82 56 C82 40 74 28 64 24 L36 24 C26 28 18 40 18 56Z', '#1f1b1d'),
    under: `<circle cx="30" cy="65" r="5" fill="#f08c8c" opacity=".55"/><circle cx="70" cy="65" r="5" fill="#f08c8c" opacity=".55"/>`,
  },
  me: {
    name: '나', skin: '#f6cfa9', top: '#ffcf33', sleeve: '#ffcf33', pants: '#33507a', shoe: '#f4f4f0', bag: null, base: 'sit', lid: 0.2,
    torso: p('M36 82 C40 96 60 96 64 82Z', '#e0ae12', 2.5) + ln('M44 94 L44 108 M56 94 L56 108', 2.5) + ln('M24 88 L28 150 M76 88 L72 150', 7, '#00743a'),
    front: p('M18 48 C12 20 30 9 48 10 C52 2 58 3 58 9 C76 10 88 24 82 48 L75 34 L67 40 L60 30 L50 39 L42 30 L32 40 L26 34Z', '#5a3a26'),
  },
  rival: {
    name: '롱패딩 옆사람', skin: '#edc19b', top: '#2a2d33', sleeve: '#2a2d33', pants: '#1f2125', shoe: '#e9ece8', bag: null, base: 'sit', lid: 0.45, smug: true,
    torso: ln('M16 104 C34 110 66 110 84 104 M14 124 C34 130 66 130 86 124 M14 142 C34 148 66 148 86 142 M50 84 L50 152', 2.5, '#5c626d') + p('M30 82 C36 92 64 92 70 82 L66 76 L34 76Z', '#3b3f48', 2.5),
    front: p('M19 42 C16 6 84 6 81 42 C70 35 30 35 19 42Z', '#c0432f') + p('M17 44 C16 33 84 33 83 44 C70 39 30 39 17 44Z', '#e05b43') + c(50, 9, 7, '#f4efe6', 2.5),
  },
};
const recolor = (s) => s.replaceAll('#c0432f', '#2f6fa8').replaceAll('#e05b43', '#4b8fca').replaceAll('#2a2d33', '#8a7350').replaceAll('#3b3f48', '#a68c64').replaceAll('#5c626d', '#5e4c30');
CAST.rival2 = { ...CAST.rival, name: '숏패딩 옆사람', top: '#8a7350', sleeve: '#8a7350', torso: recolor(CAST.rival.torso), front: recolor(CAST.rival.front) };
export const PASSENGERS = ['office', 'student', 'granny', 'mz', 'sleepy', 'hiker', 'exam', 'roller'];

const MOUTHS = {
  flat: 'M44 68 L56 68', smile: 'M41 66 Q50 75 59 66', smug: 'M42 69 Q53 73 60 64', o: 'M47 68 a3.500 4 0 1 0 7 0 a3.500 4 0 1 0 -7 0',
  frown: 'M42 71 Q50 64 58 71', happy: 'M39 64 Q50 82 61 64 Z', wave: 'M41 68 q3 -4 6 0 t6 0 t6 0',
};

const NUM0 = { hx: 0, hy: 0, hr: 0, tx: 0, ty: 0, px: 0, py: 0, lid: 0.3, brow: 0, lean: 0, stand: 0, feet: 0, heel: 0, bagY: 0, lx: 36, ly: 136, rx: 64, ry: 136, drop: 0 };
const KEYS = Object.keys(NUM0);

const BASES = {
  phone: { ty: 0.75, py: 0.9, hy: 3, rx: 57, ry: 116, lx: 43, ly: 119 },
  bop: { ty: 0.5, py: 0.8, hy: 2, rx: 57, ry: 116, lx: 43, ly: 119 },
  sit: { ty: 0.1, rx: 62, ry: 134, lx: 38, ly: 134 },
  doze: { ty: 0.9, py: 0.6, lid: 1, hy: 6, hr: 9, rx: 58, ry: 138, lx: 42, ly: 138 },
  sleep: { ty: 0.9, py: 0.6, lid: 1, hy: 6, hr: -9, rx: 58, ry: 138, lx: 42, ly: 138 },
  ready: { ty: -0.12, lid: 0.02, brow: 0.7, hy: -2, rx: 66, ry: 138, lx: 34, ly: 138, lean: 0.25 },
  exit: { ty: 0, lid: 0, stand: 1, brow: 0.3, rx: 78, ry: 146, lx: 22, ly: 146 },
  joy: { ty: -0.15, lid: 0, brow: 0.8, hy: -1, rx: 78, ry: 78, lx: 22, ly: 78 },
  smug: { ty: 0, lid: 0.5, brow: 0.2, hr: 5, rx: 62, ry: 126, lx: 38, ly: 126, px: 0.3 },
  beg: { ty: 0.4, lid: 0.55, brow: -0.8, hr: -6, rx: 62, ry: 136, lx: 38, ly: 136 },
};

// 연기 대본: [지속 시간, 목표 자세, 상태 변경]
const S = {
  pocket: [[0.45, { ty: 0, py: 0, lid: 0.15 }], [0.65, { rx: 86, ry: 146, ty: 0.35, px: 0.6, py: 0.5 }, { snd: 'rustle' }], [0.2, {}, { phone: 0 }], [0.5, { rx: 66, ry: 138, lx: 34, ly: 138, ty: -0.1, px: 0, py: 0, lid: 0.02, brow: 0.7 }]],
  unplug: [[0.5, { lx: 20, ly: 56, rx: 80, ry: 56, ty: 0.1, py: 0.2, lid: 0.15 }], [0.4, { lx: 42, ly: 108, rx: 58, ry: 108, ty: 0.6, py: 0.8 }, { buds: 'out', phone: 0, snd: 'pop' }], [1.0, { spin: 1 }, { coil: 1 }], [0.4, { rx: 84, ry: 144, ty: 0.2 }], [0.3, { rx: 66, ry: 138, lx: 34, ly: 138, ty: -0.1, py: 0, lid: 0.02 }, { coil: 0 }]],
  strap: [[0.45, { lx: 40, ly: 128, rx: 60, ry: 128, bagY: -5, ty: 0.55, py: 0.7, lid: 0.15 }, { snd: 'rustle' }], [0.4, { rx: 27, ry: 94, tx: -0.3, ty: 0.2 }, { strap: 1, phone: 0 }], [0.25, { bagY: -12, ry: 86 }], [0.25, { bagY: -4, ry: 96 }], [0.25, { bagY: -12, ry: 86 }], [0.4, { bagY: -5, rx: 60, ry: 130, lx: 38, ly: 130, tx: 0, ty: -0.1, py: 0, lid: 0.02, brow: 0.7 }]],
  map: [[0.4, { ty: -1, py: -1, tx: -0.6, px: -0.9, lid: 0, hy: -3 }], [1.3, { tx: 0.6, px: 0.9, rx: 78, ry: 82, count: 1 }, { slow: 1 }], [0.4, { tx: 0, px: 0, ty: -0.8, brow: 1 }], [0.4, { ty: -0.1, py: 0, rx: 66, ry: 138, hy: -2 }]],
  door: [[0.5, { tx: 1, px: 1, ty: -0.1, py: 0, lid: 0, dir: 1 }], [0.35, { tx: 0, px: 0.2 }], [0.65, { tx: 1.1, px: 1, hx: 3, dir: 1, brow: 0.8 }], [0.35, { tx: 0, px: 0, hx: 0 }]],
  knee: [[0.45, { lean: 0.8, ly: 146, lx: 30, rx: 70, ry: 146, ty: 0.1, lid: 0.1, py: 0 }], [1.5, { feet: 1, tap: 1, brow: 0.6 }, { snd: 'tap' }], [0.4, { lean: 0.6, feet: 0.8 }]],
  roller: [[0.5, { rx: 52, ry: 26, ty: -0.1, py: -0.8, lid: 0.1 }], [0.5, { rx: 62, ry: 104, ty: 0.3, py: 0.5 }, { roller: 0, rollerHand: 1, phone: 0, snd: 'pop' }], [0.5, { rx: 40, ry: 34, lx: 36, ly: 138 }, { rollerHand: 0 }], [0.4, { rx: 60, ry: 34 }], [0.3, { rx: 66, ry: 138, py: 0, lid: 0.02 }]],
  // 페이크
  sleep: [[0.45, { ty: 0, py: 0, lid: 0.15 }], [0.65, { rx: 86, ry: 146, ty: 0.35, px: 0.6, py: 0.5 }, { snd: 'rustle' }], [0.45, { rx: 58, ry: 138, lx: 42, ly: 138, ty: 0, px: 0, py: 0 }, { phone: 0 }], [0.6, { lid: 0.6, ty: 0.4 }], [0.9, { lid: 1, ty: 0.9, hy: 7, hr: -9 }, { zzz: 1, mouth: 'o' }]],
  pants: [[0.45, { lean: 0.8, ly: 146, lx: 30, rx: 70, ry: 146, ty: 0.1, lid: 0.1 }], [0.4, { stand: 0.42, lean: 0.3, lx: 18, ly: 140, rx: 82, ry: 140 }, { snd: 'rustle' }], [0.22, { stand: 0.5, ly: 126, ry: 126 }], [0.22, { stand: 0.42, ly: 138, ry: 138 }], [0.25, { stand: 0.52, ly: 122, ry: 122 }], [0.45, { stand: 0, lean: 0, hy: 5, lid: 0.6 }, { snd: 'plop', mouth: 'smile' }], [0.5, {}]],
  tumbler: [[0.45, { lx: 40, ly: 128, rx: 60, ry: 128, bagY: -5, ty: 0.55, py: 0.7, lid: 0.15 }, { snd: 'rustle' }], [0.6, { rx: 56, ry: 140, bagY: 0 }], [0.45, { rx: 62, ry: 104, ty: 0.1, py: 0.4 }, { phone: 0, tumbler: 1 }], [1.1, { rx: 55, ry: 80, ty: -0.7, lid: 0.9, hy: -2 }, { snd: 'gulp' }], [0.5, { rx: 64, ry: 112, ty: 0, lid: 0.4 }, { mouth: 'smile' }], [0.3, { rx: 58, ry: 140 }, { tumbler: 0 }]],
  nod: [[0.5, { ty: -1, py: -1, lid: 0, hy: -3 }], [0.5, { brow: 1 }], [0.25, { ty: 0.6, hy: 4, py: 0 }], [0.25, { ty: -0.2, hy: 0 }], [0.25, { ty: 0.6, hy: 4 }], [0.25, { ty: -0.2, hy: 0 }], [0.3, { ty: 0.6, hy: 4, lid: 0.5 }, { mouth: 'smile' }]],
  replug: [[0.5, { rx: 80, ry: 56, ty: 0.1, py: 0.2, lid: 0.15 }], [0.5, { rx: 64, ry: 92, ty: 0.5, py: 0.7 }, { buds: 'one', snd: 'pop' }], [0.7, { rx: 58, ry: 86 }, { mouth: 'o' }], [0.5, { rx: 80, ry: 56, ty: 0.1 }], [0.5, { lid: 0.7, brow: 0.6 }, { buds: 'in', mouth: 'smile', snd: 'pop' }]],
  bangs: [[0.5, { tx: 1, px: 1, ty: -0.1, py: 0, lid: 0, dir: 1 }], [0.5, { rx: 38, ry: 38, dir: 1 }], [0.35, { rx: 58, ry: 34 }], [0.35, { rx: 40, ry: 36 }], [0.5, { rx: 60, ry: 34, hr: 6 }, { mouth: 'smug' }], [0.3, { tx: 0, px: 0, hr: 0 }]],
  reroll: [[0.5, { rx: 52, ry: 26, ty: -0.1, py: -0.8, lid: 0.1 }], [0.6, { rx: 62, ry: 104, ty: 0.3, py: 0.5 }, { roller: 0, rollerHand: 1, snd: 'pop' }], [0.5, { rx: 52, ry: 26, ty: -0.1, py: -0.8 }], [0.4, { rx: 55, ry: 24 }, { roller: 1, rollerHand: 0 }], [0.5, { ty: 0.5, lid: 0.45 }, { mouth: 'smile' }]],
};
export const actLength = (id) => S[id].reduce((a, s) => a + s[0], 0);
const REAL_IDS = new Set(['pocket', 'unplug', 'strap', 'map', 'door', 'knee', 'roller']);

function armPath(sx, sy, hx, hy, side) {
  const L = 31;
  let dx = hx - sx, dy = hy - sy;
  const d = Math.min(Math.hypot(dx, dy) || 1, L * 2 - 1);
  const h = Math.sqrt(L * L - (d / 2) * (d / 2));
  const len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;
  let nx = -dy, ny = dx;
  if (nx * side < 0) { nx = -nx; ny = -ny; }
  if (Math.abs(nx) < 0.25 && ny < 0) { nx = -nx; ny = -ny; }
  const ex = (sx + hx) / 2 + nx * h * 0.72, ey = (sy + hy) / 2 + ny * h * 0.72;
  return `M${sx} ${sy} L${ex.toFixed(1)} ${ey.toFixed(1)} L${hx.toFixed(1)} ${hy.toFixed(1)}`;
}

export class Rig {
  constructor(id, exitDir = 1) {
    const d = (this.def = CAST[id]);
    this.id = id;
    this.dir = exitDir;
    this.phase = Math.random() * 9;
    const u = 'k' + uid++;
    const arm = (n) => `<path data-r="${n}o" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path data-r="${n}i" fill="none" stroke="${d.sleeve}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`;
    const leg = (n) => `<path data-r="${n}o" fill="none" stroke="${INK}" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/><path data-r="${n}i" fill="none" stroke="${d.pants}" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>`;
    const eye = (x, n) => `<g><clipPath id="${u}${n}"><ellipse cx="${x}" cy="52" rx="7" ry="8"/></clipPath><g data-r="eo${n}"><ellipse cx="${x}" cy="52" rx="7" ry="8" fill="#fff"/><g clip-path="url(#${u}${n})"><circle data-r="pu${n}" cx="${x}" cy="52" r="4" fill="${INK}"/><rect data-r="li${n}" x="${x - 9}" y="26" width="18" height="18" fill="${d.skin}" stroke="${INK}" stroke-width="2.5"/></g><ellipse cx="${x}" cy="52" rx="7" ry="8" fill="none" stroke="${INK}" stroke-width="2.5"/></g><path data-r="ec${n}" d="M${x - 7} 53 Q${x} 59 ${x + 7} 53" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path data-r="br${n}" d="M${x - 7} 38 L${x + 7} 38" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`;
    const book = r(-13, -17, 26, 30, 2, '#2f77b8', 2.5) + `<text x="0" y="1" text-anchor="middle" font-size="8" font-weight="900" font-family="sans-serif" fill="#fff">VOCA</text>`;
    const phone = r(-11, -21, 22, 37, 5, '#f7f5ee', 2.8) + `<rect x="-8" y="-18" width="9" height="14" rx="3" fill="${INK}"/><circle cx="-3.5" cy="-14" r="2" fill="#9fc3d0"/><circle cx="-3.5" cy="-8" r="2" fill="#9fc3d0"/>`;
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    el.setAttribute('viewBox', '0 0 100 232');
    el.setAttribute('class', 'rig');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <g data-r="legs">${leg('ll')}${leg('rl')}
        <g data-r="kn"><ellipse cx="33" cy="164" rx="15" ry="15" fill="${d.pants}" stroke="${INK}" stroke-width="3"/><ellipse cx="67" cy="164" rx="15" ry="15" fill="${d.pants}" stroke="${INK}" stroke-width="3"/><path d="M25 159 Q32 152 40 157 M60 157 Q68 152 75 159" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/></g>
        <g data-r="ls">${p('M22 224 C21 212 28 208 35 208 C43 208 46 213 46 224Z', d.shoe)}</g>
        <g data-r="rs">${p('M54 224 C54 213 57 208 65 208 C72 208 79 212 78 224Z', d.shoe)}</g>
      </g>
      <g data-r="up">
        <g data-r="hb">${d.back || ''}</g>
        ${p(TORSO, d.top)}${d.torso || ''}
        <path data-r="strap" d="M24 88 L74 150" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
        <g data-r="bag">${d.bag ? BAGS[d.bag] : ''}</g>
        <g data-r="head">
          ${c(19, 52, 6, d.skin, 2.5)}${c(81, 52, 6, d.skin, 2.5)}
          ${p('M20 44 C20 21 34 14 50 14 C66 14 80 21 80 44 C80 66 68 79 50 79 C32 79 20 66 20 44Z', d.skin)}
          <g data-r="face">${d.under || ''}${eye(38, 'l')}${eye(62, 'r')}<path data-r="mo" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${d.over || ''}</g>
          <g data-r="hair">${d.front || ''}
            ${d.hasRoller ? `<g data-r="bangs">${p('M34 24 C34 38 40 42 46 40 L48 34 L52 40 C60 42 66 38 66 24Z', '#1f1b1d', 2.5)}</g><g data-r="roller">${r(35, 18, 30, 17, 8, '#f58fb0', 2.5)}${ln('M42 19 L42 34 M50 19 L50 34 M58 19 L58 34', 2, '#c95b80')}</g>` : ''}
          </g>
          <g data-r="tears">${p('M28 62 C24 70 32 70 28 62Z M72 62 C68 70 76 70 72 62Z', '#7cc6ee', 2)}</g>
        </g>
        <path data-r="wo" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path data-r="wi" fill="none" stroke="${d.wire || '#fff'}" stroke-width="2.2" stroke-linecap="round"/>
        ${arm('la')}
        <g data-r="lh">${c(0, 0, 7.5, d.skin, 2.8)}</g>
        ${arm('ra')}
        <g data-r="prop">${d.prop === 'book' ? book : phone}</g>
        <g data-r="tum">${r(-8, -20, 16, 30, 4, '#00a84d', 2.5)}${r(-9, -25, 18, 7, 2, '#f4efe6', 2.5)}</g>
        <g data-r="coil">${`<g fill="none"><circle r="10" stroke="${INK}" stroke-width="6"/><circle r="10" stroke="${d.wire || '#fff'}" stroke-width="2.5"/><path d="M0 -10 L14 4" stroke="${INK}" stroke-width="5"/><path d="M0 -10 L14 4" stroke="${d.wire || '#fff'}" stroke-width="2"/></g>`}</g>
        <g data-r="rolh">${r(-13, -9, 26, 16, 8, '#f58fb0', 2.5)}</g>
        <g data-r="rh">${c(0, 0, 7.5, d.skin, 2.8)}</g>
      </g>
      <g data-r="zzz" font-family="sans-serif" font-weight="900" fill="#fff" stroke="${INK}" stroke-width="4" paint-order="stroke"><text x="78" y="16" font-size="20">z</text><text x="90" y="-2" font-size="15">z</text></g>`;
    this.el = el;
    this.n = {};
    el.querySelectorAll('[data-r]').forEach((e) => (this.n[e.dataset.r] = e));
    this.f = { phone: d.prop && d.base !== 'sit' ? 1 : 0, buds: d.wire ? 'in' : 'none', coil: 0, strap: 0, tumbler: 0, roller: d.hasRoller ? 1 : 0, rollerHand: 0, zzz: d.base === 'doze' ? 1 : 0, mouth: d.smug ? 'smug' : 'flat', tears: 0 };
    this.base = d.base;
    this.act = null;
    this.cur = { ...NUM0 };
    this.goal = {};
    this.toBase();
    Object.assign(this.cur, this.goal);
    this.sync();
    this.draw(0);
  }

  toBase(name) {
    if (name) this.base = name;
    this.goal = { ...NUM0, lid: this.def.lid ?? 0.3, ...BASES[this.base] };
    if (this.base === 'phone' && !this.f.phone && this.def.prop) this.f.phone = 1;
    if (this.base === 'bop' && !this.f.phone) this.f.phone = 1;
    this.f.zzz = this.base === 'doze' || this.base === 'sleep' ? 1 : 0;
    this.f.mouth = this.f.zzz ? 'o' : this.base === 'ready' ? 'flat' : this.def.smug ? 'smug' : 'flat';
    this.k = 11;
    this.mod = {};
  }

  play(id, onSound) {
    this.act = { id, i: -1, left: 0, onSound };
    this.f.zzz = 0;
    if (this.f.mouth === 'o') this.f.mouth = 'flat';
    this.sync();
  }

  step() {
    const a = this.act, script = S[a.id];
    a.i++;
    if (a.i >= script.length) {
      this.act = null;
      if (REAL_IDS.has(a.id)) { this.toBase('ready'); this.f.phone = 0; }
      else if (a.id === 'sleep') this.toBase('sleep');
      else this.toBase(this.base === 'doze' ? 'doze' : undefined);
      this.sync();
      return;
    }
    const [dur, goal, flags] = script[a.i];
    a.left += dur;
    const { spin, tap, count, dir, ...nums } = goal;
    this.mod = { spin, tap, count };
    if (dir && nums.tx) { nums.tx *= this.dir; nums.px *= this.dir; if (nums.hx) nums.hx *= this.dir; }
    Object.assign(this.goal, nums);
    this.k = 13;
    if (flags) {
      const { snd, slow, ...fl } = flags;
      if (slow) this.k = 3.2;
      Object.assign(this.f, fl);
      if (snd && a.onSound) a.onSound(snd);
      this.sync();
    }
  }

  sync() {
    const { n, f } = this;
    const vis = (e, on) => e && e.setAttribute('visibility', on ? 'visible' : 'hidden');
    vis(n.prop, f.phone); vis(n.tum, f.tumbler); vis(n.coil, f.coil); vis(n.strap, f.strap);
    vis(n.rolh, f.rollerHand); vis(n.roller, f.roller); vis(n.bangs, !f.roller); vis(n.tears, f.tears); vis(n.zzz, f.zzz);
    const wire = f.buds === 'in' || f.buds === 'one' || (f.buds === 'out' && !f.coil && this.act);
    vis(n.wo, wire); vis(n.wi, wire);
    n.mo.setAttribute('d', MOUTHS[f.mouth] || MOUTHS.flat);
    n.mo.setAttribute('fill', f.mouth === 'happy' ? '#8c2436' : 'none');
  }

  update(dt, t) {
    if (this.act) {
      this.act.left -= dt;
      let guard = 0;
      while (this.act && (this.act.left <= 0 || this.act.i < 0) && guard++ < 12) {
        if (this.act.i < 0) this.act.left = 0;
        this.step();
      }
    }
    const a = 1 - Math.exp(-this.k * dt);
    for (const key of KEYS) this.cur[key] += (this.goal[key] - this.cur[key]) * a;
    this.draw(t + this.phase);
  }

  draw(t) {
    const q = this.cur, n = this.n, f = this.f, idle = !this.act;
    let hy = q.hy, hr = q.hr, rx = q.rx, ry = q.ry, lx = q.lx, ly = q.ly;
    let heel = 0;
    if (idle && this.base === 'phone') { ry += Math.max(0, Math.sin(t * 5)) * 1.6; }
    if (this.base === 'bop' && f.buds === 'in') { hy += Math.abs(Math.sin(t * 4.2)) * 3.4; hr += Math.sin(t * 4.2) * 3; }
    if (idle && (this.base === 'doze' || this.base === 'sleep')) { const s = (t * 0.42) % 1; hy += s < 0.8 ? s * 9 : (1 - s) * 36; hr += Math.sin(t * 0.8) * 5; }
    if (idle && this.base === 'ready') { heel = Math.max(0, Math.sin(t * 7)) * 2.5; }
    if (idle && this.base === 'joy') { ry += Math.sin(t * 9) * 5; ly -= Math.sin(t * 9) * 5; }
    if (this.mod.tap) heel = Math.max(0, Math.sin(t * 17)) * 5;
    if (this.mod.spin) { rx += Math.cos(t * 14) * 5; ry += Math.sin(t * 14) * 5; }
    if (this.mod.count) ry += Math.sin(t * 13) * 3;
    const breath = Math.sin(t * 1.9) * 0.7;
    const upY = -46 * q.stand + q.lean * 6 + breath;
    n.up.setAttribute('transform', `translate(0 ${upY.toFixed(2)})`);
    const sc = 1 + q.lean * 0.05;
    const headT = `translate(${q.hx.toFixed(2)} ${(hy + q.lean * 5).toFixed(2)}) rotate(${hr.toFixed(2)} 50 80) translate(50 80) scale(${sc.toFixed(3)}) translate(-50 -80)`;
    n.head.setAttribute('transform', headT);
    n.hb.setAttribute('transform', headT);
    n.face.setAttribute('transform', `translate(${(q.tx * 7).toFixed(2)} ${(q.ty * 5).toFixed(2)})`);
    n.hair.setAttribute('transform', `translate(${(q.tx * 1.6).toFixed(2)} ${(q.ty * 2).toFixed(2)})`);
    const blink = idle && q.lid < 0.9 && (t * 0.31) % 1 > 0.972 ? 1 : 0;
    const lid = Math.max(q.lid, blink), closed = lid > 0.88;
    for (const [s, x] of [['l', 38], ['r', 62]]) {
      n['eo' + s].setAttribute('visibility', closed ? 'hidden' : 'visible');
      n['ec' + s].setAttribute('visibility', closed ? 'visible' : 'hidden');
      n['pu' + s].setAttribute('cx', (x + q.px * 3.6).toFixed(2));
      n['pu' + s].setAttribute('cy', (52 + q.py * 3.6).toFixed(2));
      n['li' + s].setAttribute('y', (26 + lid * 16).toFixed(2));
      const o = s === 'l' ? -1 : 1;
      n['br' + s].setAttribute('transform', `translate(0 ${(-q.brow * 3).toFixed(2)}) rotate(${(q.brow < 0 ? q.brow * -14 * o : 0).toFixed(1)} ${x} 38)`);
    }
    n.bag.setAttribute('transform', `translate(0 ${q.bagY.toFixed(2)})`);
    const la = armPath(22, 96, lx, ly, -1), ra = armPath(78, 96, rx, ry, 1);
    n.lao.setAttribute('d', la); n.lai.setAttribute('d', la); n.rao.setAttribute('d', ra); n.rai.setAttribute('d', ra);
    n.lh.setAttribute('transform', `translate(${lx.toFixed(1)} ${ly.toFixed(1)})`);
    const at = `translate(${rx.toFixed(1)} ${ry.toFixed(1)})`;
    n.rh.setAttribute('transform', at);
    n.prop.setAttribute('transform', `translate(${(rx - 7).toFixed(1)} ${(ry - 6).toFixed(1)}) rotate(-4)`);
    n.tum.setAttribute('transform', `translate(${(rx - 4).toFixed(1)} ${ry.toFixed(1)}) rotate(${(q.ty < -0.3 ? -28 : 0)})`);
    n.rolh.setAttribute('transform', `translate(${(rx - 2).toFixed(1)} ${(ry - 8).toFixed(1)})`);
    n.coil.setAttribute('transform', `translate(${((lx + rx) / 2).toFixed(1)} ${((ly + ry) / 2 + 6).toFixed(1)}) rotate(${((t * 700) % 360).toFixed(0)})`);
    if (this.def.wire) {
      const ey = 58 + hy, l = f.buds === 'out' ? `${lx} ${ly}` : `${21 + q.hx} ${ey}`, rr = f.buds === 'in' ? `${79 + q.hx} ${ey}` : `${rx} ${ry}`;
      const w = `M${l} Q30 96 50 104 Q70 96 ${rr} M50 104 Q46 124 58 140`;
      n.wo.setAttribute('d', w); n.wi.setAttribute('d', w);
    }
    const hipY = 154 + upY * 0.98, knee = 162 - 24 * q.stand, ank = 212 - q.feet * 9;
    const L = `M36 ${hipY.toFixed(1)} L34 ${knee.toFixed(1)} L35 ${(ank - heel).toFixed(1)}`, R = `M64 ${hipY.toFixed(1)} L66 ${knee.toFixed(1)} L65 ${ank.toFixed(1)}`;
    n.llo.setAttribute('d', L); n.lli.setAttribute('d', L); n.rlo.setAttribute('d', R); n.rli.setAttribute('d', R);
    n.kn.setAttribute('visibility', q.stand > 0.6 ? 'hidden' : 'visible');
    n.kn.setAttribute('transform', `translate(0 ${(-22 * q.stand + q.lean * 2 - q.feet * 3).toFixed(1)})`);
    n.ls.setAttribute('transform', `translate(0 ${(-q.feet * 9 - heel).toFixed(1)})`);
    n.rs.setAttribute('transform', `translate(0 ${(-q.feet * 9).toFixed(1)})`);
    if (f.zzz) n.zzz.setAttribute('transform', `translate(${(Math.sin(t * 2) * 2).toFixed(1)} ${(-((t * 7) % 9)).toFixed(1)})`);
  }

  // PNG 카드에 그릴 정지 이미지
  toImage(h = 700) {
    const node = this.el.cloneNode(true);
    node.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    node.setAttribute('viewBox', '-22 -22 144 250');
    node.setAttribute('width', Math.round((h * 144) / 250));
    node.setAttribute('height', h);
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(node));
    });
  }
}

// 등지고 서 있는 사람 (나, 옆사람, 배경 승객)
export function backView(kind) {
  if (kind === 'rival2') return recolor(backView('rival'));
  const wrap = (inner) => `<svg class="back" viewBox="0 0 120 262" aria-hidden="true">${inner}</svg>`;
  const legs = (col, shoe) => p('M38 160 L82 160 L80 244 L63 244 L60 182 L57 244 L40 244Z', col) + p('M36 256 C36 244 40 241 48 241 C56 241 58 245 58 256Z', shoe) + p('M62 256 C62 245 64 241 72 241 C80 241 84 244 84 256Z', shoe);
  if (kind === 'me') return wrap(
    legs('#33507a', '#f4f4f0') +
    p('M22 104 C22 84 40 78 60 78 C80 78 98 84 98 104 L94 170 L26 170Z', '#ffcf33') +
    p('M24 100 C12 116 12 142 20 158 L32 154 L34 104Z M96 100 C108 116 108 142 100 158 L88 154 L86 104Z', '#ffcf33') +
    p('M36 92 C36 82 84 82 84 92 L88 152 C88 162 32 162 32 152Z', '#00a84d') + p('M41 122 L79 122 L81 150 L39 150Z', '#008a3f', 2.5) + ln('M54 131 L66 131', 3) + p('M50 84 C50 74 70 74 70 84', 'none') + c(83, 116, 6, '#fff', 2.5) + `<text x="83" y="120" text-anchor="middle" font-size="10" font-weight="900" font-family="sans-serif" fill="#00743a">2</text>` +
    c(27, 44, 6, '#f6cfa9', 2.5) + c(93, 44, 6, '#f6cfa9', 2.5) +
    p('M28 42 C26 16 42 8 56 9 C60 1 67 3 66 9 C82 11 94 20 92 44 C92 66 80 78 60 78 C40 78 28 64 28 42Z', '#5a3a26') + ln('M46 24 C50 18 56 17 60 18 M74 66 L78 60 M46 68 L42 62', 2.5, '#8a5f42'));
  if (kind === 'rival') return wrap(
    p('M44 226 L76 226 L74 246 L46 246Z', '#1f2125') + p('M38 256 C38 244 42 241 49 241 C57 241 58 245 58 256Z', '#e9ece8') + p('M62 256 C62 245 63 241 71 241 C78 241 82 244 82 256Z', '#e9ece8') +
    p('M20 104 C20 84 38 76 60 76 C82 76 100 84 100 104 L98 230 L22 230Z', '#2a2d33') + p('M22 100 C8 118 8 148 16 166 L30 160 L32 106Z M98 100 C112 118 112 148 104 166 L90 160 L88 106Z', '#2a2d33') +
    ln('M31 118 C44 124 76 124 89 118 M30 142 C44 148 76 148 90 142 M29 166 C44 172 76 172 91 166 M24 190 C44 196 76 196 96 190 M24 212 C44 218 76 218 96 212', 2.5, '#5c626d') +
    p('M34 82 C40 106 80 106 86 82 C84 70 36 70 34 82Z', '#3b3f48') +
    c(28, 48, 6, '#edc19b', 2.5) + c(92, 48, 6, '#edc19b', 2.5) + p('M30 46 C30 70 42 78 60 78 C78 78 90 70 90 46Z', '#2b2320') + p('M29 46 C26 4 94 4 91 46Z', '#c0432f') + p('M26 48 C26 38 94 38 94 48 C94 56 26 56 26 48Z', '#e05b43') + c(60, 9, 8, '#f4efe6', 2.5));
  const [coat, hair] = kind;
  return wrap(`<g stroke-opacity=".55">` + legs('#3f4a48', '#333b3a') + p('M20 104 C20 84 38 78 60 78 C82 78 100 84 100 104 L98 186 L22 186Z', coat) + p('M29 44 C26 8 94 8 91 44 C92 68 80 78 60 78 C40 78 28 68 29 44Z', hair) + `</g>`);
}
