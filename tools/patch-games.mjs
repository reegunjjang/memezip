/* games/ 복사본만 포털에 맞게 고칩니다. 원본 게임 폴더는 건드리지 않습니다.
   바꿀 문구를 찾지 못하면 멈춥니다. 원본이 바뀌었다는 뜻이니 아래 규칙을 다시 확인하세요. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://memezip.me/games';
const file = (id, f) => path.join(ROOT, 'games', id, f);
const edit = (id, f, fn) => { const p = file(id, f); fs.writeFileSync(p, fn(fs.readFileSync(p, 'utf8'))); };
const swap = (text, from, to, where) => { if (!text.includes(from)) throw new Error(`${where}: '${from}' 문구가 없습니다`); return text.replaceAll(from, to); };

/* 메타 태그가 있으면 값을 바꾸고 없으면 </title> 뒤에 넣습니다 */
const meta = (html, kind, name, value) => {
  const tag = `<meta ${kind}="${name}" content="${value}">`, re = new RegExp(`<meta ${kind}="${name}" content="[^"]*"\\s*/?>`);
  return re.test(html) ? html.replace(re, () => tag) : html.replace('</title>', () => `</title>\n${tag}`);
};

for (const id of fs.readdirSync(path.join(ROOT, 'games'))) {
  if (!fs.existsSync(file(id, 'index.html'))) continue;
  const hasOg = fs.existsSync(file(id, 'og.png'));
  if (!hasOg) {
    edit(id, 'index.html', (html) => {
      if (!/<link[^>]+rel="icon"/.test(html)) html = html.replace('</title>', () => '</title>\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">');
      return html;
    });
    continue;
  }
  edit(id, 'index.html', (html) => {
    const image = `${SITE}/${id}/og.png`;
    html = meta(html, 'name', 'twitter:image', image);
    html = meta(html, 'name', 'twitter:card', 'summary_large_image');
    if (!html.includes('og:image:width')) { html = meta(html, 'property', 'og:image:height', '630'); html = meta(html, 'property', 'og:image:width', '1200'); }
    html = meta(html, 'property', 'og:image', image);
    /* 새 창으로 열었을 때 favicon.ico 를 찾다가 404가 나지 않게 합니다 */
    if (!/<link[^>]+rel="icon"/.test(html)) html = html.replace('</title>', () => '</title>\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">');
    html = html.replace(/<!--[^>]*og:image[^>]*-->\n?/g, '');
    return meta(html, 'property', 'og:url', `${SITE}/${id}/`);
  });
}

/* 세로로 긴 게임은 PC 플레이어(높이 440~720px)에서 누르는 버튼이 화면 밖으로 밀립니다.
   낮은 화면에서만 제목과 그림을 줄여 버튼까지 한눈에 보이게 합니다 */
const fit = {
  'claw-arcade': '.storefront-awning,.stage-banner{display:none}.arcade-shell{padding-top:6px;padding-bottom:4px}.cabinet{gap:6px;padding-top:8px;padding-bottom:8px}.sideboard{gap:12px}.glass-frame{height:min(515px,calc(100dvh - 260px))}.result-card{zoom:.78}',
  'reaction-f1': 'body{zoom:.92}',
  'battery-1pct': '.mast{padding-bottom:8px}main{width:clamp(400px,calc((100dvh - 325px)*1.63),650px);padding-top:12px}h1{font-size:34px;margin:10px 0 2px}.intro{margin:4px 0 10px}',
  'call-bell-timing': '.game{max-width:clamp(460px,calc((100dvh - 372px)*2.27 + 64px),760px);padding-top:12px}.title{padding:8px 0 10px}.table-label{display:none}h1{font-size:40px}.title p{margin-top:2px}',
  'ddakji-flip': 'main{padding-top:12px}.intro{margin:8px 0 10px}h1{font-size:48px}.intro p{margin:0;font-size:18px}.arena{height:clamp(130px,calc(100dvh - 410px),270px)}'
};
for (const [id, css] of Object.entries(fit)) {
  if (fs.existsSync(file(id, 'index.html'))) edit(id, 'index.html', (html) => swap(html, '</head>', `<style>@media (min-width:600px) and (max-height:800px){${css}}</style>\n</head>`, id));
}

/* 휴대폰 플레이어는 주소창과 제목 줄 때문에 게임 칸이 더 낮습니다. 버튼이 잘리는 게임만 줄입니다 */
const phone = {
  'holiday-defense': '@media (max-width:680px) and (max-height:680px){body{padding-bottom:6px}header{margin-bottom:6px}section{height:calc(100dvh - 68px);min-height:390px}.mast{margin-top:8px}.splash{max-width:clamp(110px,calc((100dvh - 390px)*1.1),270px)}.menu{gap:7px}.menu button{height:42px}.menu .primary{height:50px}#home{padding-bottom:12px}.deck{padding-bottom:10px}.skill{height:68px}.skill svg{width:26px}}',
  'hanriver-defense': '@media (max-width:389px){.hud-top{gap:4px;padding-left:6px;padding-right:6px}.hud-left,.hud-right{gap:5px}.hud-center{min-width:84px}.icon-btn{width:31px}.stage-pill{padding-left:6px;padding-right:6px}.points-chip .chip-unit{display:none}}',
  'delivery-dash': '@media (min-width:801px) and (max-width:1010px){#hud{width:calc(100% - 392px)}}',
  'claw-arcade': '@media (max-width:599px) and (max-height:660px){.storefront-awning,.stage-banner{display:none}.glass-frame{height:calc(100dvh - 232px)}.result-card{zoom:.78}}'
};
for (const [id, css] of Object.entries(phone)) {
  if (fs.existsSync(file(id, 'index.html'))) edit(id, 'index.html', (html) => swap(html, '</head>', `<style>${css}</style>\n</head>`, id));
}

/* 화면 비율에 맞춰 배치를 바꾸는 게임. PC에서는 게임판을 왼쪽에, 나머지를 오른쪽에 두는 식입니다 */
const layout = {
  'salary-2048': '@media (min-width:700px) and (max-height:900px){body{padding:12px}.sheet{width:min(100%,calc(100dvh + 270px));padding:22px;display:grid;grid-template-columns:minmax(0,calc(100dvh - 74px)) minmax(230px,1fr);grid-template-rows:repeat(7,auto) 1fr;column-gap:24px}.sheet>*{grid-column:2}.board-frame{grid-column:1;grid-row:1/-1;align-self:start}h1 span{display:block}.controls{flex-wrap:wrap}}@media (max-width:599px){.sheet{padding:10px 12px}.letterhead{padding-bottom:6px}.series,.intro{display:none}header{padding:7px 0}h1{font-size:1.35rem}.scorecard{margin-bottom:8px}.scorecard div{padding:5px 9px}.board-frame{width:min(100%,max(236px,calc(100dvh - 276px)));margin:0 auto}.controls{margin:8px 0}}',
  'coin-flick': '@media (min-width:600px) and (max-height:800px){main{width:clamp(300px,calc((100dvh - 226px)*1.2),496px);padding:12px 0}h1{font-size:clamp(24px,5.2vh,38px);margin:8px 0 5px}h1 br{display:none}h1 em{margin-right:.2em}.intro{margin-bottom:9px}}',
  'coin-karaoke': '@media (max-width:599px){.result-grid{grid-template-columns:minmax(0,1fr)}.result-main,.result-card-panel{min-width:0}.nick-row input{min-width:0;width:100%}}@media (max-width:760px),(max-height:700px){.booth-app:has(#screen-play.is-active){height:100dvh;min-height:0;padding-top:8px;padding-bottom:8px}.booth-app:has(#screen-play.is-active) .booth-header{display:none}#screen-play.is-active{min-height:0;gap:8px}#screen-play .monitor-wrap{flex:1 1 0;height:0;min-height:130px}#screen-play .monitor-wrap canvas{position:absolute;inset:0}#screen-play .pad-btn{min-height:50px}.play-code{display:none}}@media (max-width:760px){.play-sub{display:none}}',
  'color-eye-test': '@media (max-width:599px) and (max-height:700px){.game-view .footer-tip{display:none}.board-wrap{min-width:0;max-width:max(200px,calc(100dvh - 340px));margin-left:auto;margin-right:auto}}@media (max-width:599px){.hero-pill,.preview-badge{display:none}.hero-card{padding:16px;gap:12px}.preview-grid{max-width:96px;gap:5px;padding:7px;border-radius:14px}.preview-tile{border-radius:6px}.hero-heading{font-size:23px}.hero-desc{font-size:14px;line-height:1.5;margin:8px 0 12px}.mode-picker{margin-bottom:10px}}@media (max-width:599px) and (max-height:600px){.hero-visual{display:none}}@media (min-width:821px) and (max-height:620px){.hero-card{padding:16px 24px}.hero-pill{display:none}.hero-heading{font-size:29px}.hero-desc{margin:8px 0 12px}.preview-grid{max-width:230px}}@media (min-width:600px) and (max-height:620px){.board-wrap{min-width:0;max-width:max(230px,calc(100dvh - 286px));margin-left:auto;margin-right:auto}}',
  'bus-stop-bell': '@media (min-width:600px) and (max-height:660px){.stage-wrap{min-height:0;height:calc(100dvh - 336px);aspect-ratio:auto}}',
  'egg-fry-timing': '@media (max-height:560px){.canvas-wrap{min-height:150px}.title-kicker,.title-best-row,.doneness-legend{display:none}.title-desc{margin:0 0 8px}}@media (max-width:400px){.topbar,.hud-pills{gap:4px}.brand-dot{display:none}.stat-pill{padding:5px 7px}.icon-btn{flex-shrink:0}}',
  'bungeo-sort': '@media (min-width:600px) and (max-height:680px){.stall{padding:10px 0 6px}.marquee{padding-bottom:8px}h1{font-size:30px}.tagline,footer{display:none}#hero{width:auto;max-width:100%;height:clamp(96px,calc(100dvh - 394px),216px);margin:0 auto}.intro-copy{margin:6px 0}.teams{margin:6px auto}.belt{height:clamp(170px,calc(100dvh - 292px),307px)}}',
  'tteokbokki-cart': '@media (min-width:721px) and (max-height:640px){.play-area{padding:4px 12px 8px;gap:6px}.tip-banner,.cust-line{display:none}.canvas-stage{height:112px}.ing-btn{min-height:60px;padding:3px 4px 4px}.spice-btn{height:38px}.customer-card{padding:7px 10px;gap:5px}.cust-avatar,.cust-avatar svg{width:34px;height:34px}}',
  'korean-speed-type': '@media (min-width:600px) and (max-height:740px){.shell{padding:12px 26px}.masthead{padding-bottom:8px}.hero{padding:12px 0}h1{font-size:clamp(26px,6vh,44px)}h1 br,.keys,.intro{display:none}h1 span{margin-left:.15em}.score{padding:7px}.body{padding:12px 22px 10px}.prompt{min-height:0;margin:8px 0 10px}footer{padding-top:10px}}'
};
for (const [id, css] of Object.entries(layout)) {
  if (fs.existsSync(file(id, 'index.html'))) edit(id, 'index.html', (html) => swap(html, '</head>', `<style>${css}</style>\n</head>`, id));
}

/* 붕어빵: 다른 회사의 기존 게임 이름과 겹치지 않게 '겨울 붕어빵 포장마차'로 씁니다 */
if (fs.existsSync(file('bungeoppang', 'index.html'))) {
  const id = 'bungeoppang', name = '겨울 붕어빵 포장마차';
  edit(id, 'index.html', (html) => {
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${name}</title>`);
    for (const [k, n] of [['property', 'og:title'], ['property', 'og:site_name'], ['name', 'twitter:title']]) html = meta(html, k, n, name);
    html = swap(html, '<p>동네 포장마차</p><h1>겨울 붕어빵 <span>타이쿤</span></h1>', '<p>동네 맛집</p><h1>겨울 붕어빵 <span>포장마차</span></h1>', id);
    return html;
  });
  edit(id, 'js/card.js', (js) => swap(js, '겨울 붕어빵 타이쿤', name, `${id}/js/card.js`));
  fs.copyFileSync(path.join(ROOT, 'thumbs/bungeoppang.png'), file(id, 'og.png'));
  for (const f of ['index.html', 'js/card.js', 'js/game.js', 'js/core.js', 'js/art.js']) if (fs.readFileSync(file(id, f), 'utf8').includes('타이쿤')) throw new Error(`${id}/${f}에 옛 이름이 남아 있습니다`);
}

/* 실존 상표·브랜드·인물명을 복사본에서만 일반·패러디 표현으로 바꿉니다 */
const brandSwaps = [
  ['mosquito-slap', 'game.js', [['아디다스 모기', '삼선 줄무늬 모기']]],
  ['reaction-f1', 'game.js', [['페르스타펜도 긴장할 클러치 스타트.', '우승 후보도 긴장할 클러치 스타트.']]],
  ['cup-noodle-water', 'game.js', [['짜파게티급', '짜장라면급']]],
  ['gimbap-slice', 'game.js', [['김밥천국 견습생', '동네 분식집 견습생']]],
  ['holiday-defense', 'game.js', [['임영웅 특집 콘서트', '트로트 특집 콘서트']]],
  ['hanriver-defense', 'js/stages.js', [['새우깡 갈매기', '새우과자 갈매기'], ['새우깡 냄새 포착', '새우과자 냄새 포착']]],
  ['claw-arcade', 'js/prizes.js', [
    ['추억의 아폴로 세트', '추억의 빨대과자 세트'],
    ['다마고치 알 게임기', '추억의 알 육성 게임기'],
    ['사실 테트리스가 제일 재밌다.', '사실 블록 쌓기가 제일 재밌다.']
  ]],
  ['cat-defense', 'index.html', [['맥북', '노트북']]],
  ['cat-defense', 'js/i18n.js', [
    ['맥북·닌텐도', '노트북·게임기'],
    ["buds: '에어팟'", "buds: '무선 이어폰'"],
    ["console: '닌텐도'", "console: '휴대용 게임기'"],
    ["phone: '아이폰'", "phone: '스마트폰'"],
    ["laptop: '맥북'", "laptop: '노트북'"],
    ['MacBook and Nintendo', 'Laptop and handheld'],
    ["buds: 'AirPods'", "buds: 'Earbuds'"],
    ["console: 'Nintendo'", "console: 'Handheld'"],
    ["phone: 'iPhone'", "phone: 'Phone'"],
    ["laptop: 'MacBook'", "laptop: 'Laptop'"]
  ]],
  ['alt-tab', 'game.js', [["'유튜브'", "'동영상'"]]],
  ['crosswalk-sprint', 'index.html', [['인스타 스토리', 'SNS 스토리']]],
  ['crosswalk-sprint', 'js/game.js', [['인스타 스토리', 'SNS 스토리']]],
  ['arcade-dance', 'index.html', [['동네 오락실 리듬 펌프', '동네 오락실 리듬 스텝']]],
  ['arcade-dance', 'card.js', [['동네 오락실 리듬 펌프', '동네 오락실 리듬 스텝']]],
  ['fridge-pack', 'index.html', [['냉장고 테트리스', '냉장고 정리왕']]],
  ['fridge-pack', 'game.js', [['냉장고 테트리스', '냉장고 정리왕']]],
  ['moving-tetris', 'index.html', [
    ['K-이사 트럭 테트리스', 'K-이사 트럭 짐 쌓기'],
    ['테트리스 적재', '칼각 적재'],
    ['원룸 테트리스 장인', '원룸 적재 장인']
  ]],
  ['moving-tetris', 'js/data.js', [
    ['1톤 용달 테트리스 심화반', '1톤 용달 적재 심화반'],
    ['원룸 테트리스 달인이시네요', '원룸 적재 달인이시네요']
  ]],
  ['moving-tetris', 'js/game.js', [['원룸 테트리스 장인', '원룸 적재 장인']]],
  ['moving-tetris', 'styles.css', [['K-이사 트럭 테트리스', 'K-이사 트럭 짐 쌓기']]],
  ['moving-tetris', 'js/audio.js', [['K-이사 트럭 테트리스', 'K-이사 트럭 짐 쌓기']]],
  ['moving-tetris', 'js/certificate.js', [
    ['프로 원룸 용달 테트리스 기사', '프로 원룸 용달 적재 기사'],
    ['원룸 테트리스 장인', '원룸 적재 장인'],
    ['K-이사 트럭 테트리스', 'K-이사 트럭 짐 쌓기']
  ]]
];
for (const [id, rel, pairs] of brandSwaps) {
  if (!fs.existsSync(file(id, rel))) continue;
  edit(id, rel, (txt) => pairs.reduce((acc, [from, to]) => swap(acc, from, to, `${id}/${rel}`), txt));
}
for (const id of ['arcade-dance', 'fridge-pack', 'moving-tetris']) {
  const cleanThumb = path.join(ROOT, 'thumbs', `${id}.png`);
  if (fs.existsSync(cleanThumb) && fs.existsSync(file(id, 'index.html'))) {
    fs.copyFileSync(cleanThumb, file(id, 'og.png'));
  }
}

/* 공개 전 마지막 확인: 상대 주소 og 이미지, 자리표시, 내부망 주소, 금지 상표가 남아 있으면 멈춥니다 */
const bannedBrand = /아디다스 모기|페르스타펜|짜파게티|김밥천국|임영웅|새우깡|추억의 아폴로|다마고치|리듬 펌프|냉장고 테트리스|트럭 테트리스|용달 테트리스|원룸 테트리스/;
for (const id of fs.readdirSync(path.join(ROOT, 'games'))) {
  const html = fs.readFileSync(file(id, 'index.html'), 'utf8');
  for (const m of html.matchAll(/<meta (?:property|name)="(og:image|twitter:image)" content="([^"]*)"/g)) if (!m[2].startsWith(`${SITE}/${id}/`)) throw new Error(`${id}: ${m[1]} 주소가 ${m[2]} 입니다`);
  for (const f of fs.readdirSync(path.join(ROOT, 'games', id), { recursive: true })) {
    if (!/\.(html|js|css|json|webmanifest)$/.test(f)) continue;
    const txt = fs.readFileSync(file(id, f), 'utf8');
    const bad = txt.match(/SITE_URL|https?:\/\/(?:localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/);
    if (bad) throw new Error(`${id}/${f}: '${bad[0]}' 가 남아 있습니다`);
    const brand = txt.match(bannedBrand);
    if (brand) throw new Error(`${id}/${f}: 상표 문구 '${brand[0]}' 가 남아 있습니다`);
  }
}
console.log('포털용 메타 태그와 표기를 맞췄습니다');
