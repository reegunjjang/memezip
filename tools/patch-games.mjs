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

for (const id of ['ramen', 'samgyeopsal', 'bungeoppang', 'dodge-poop', 'dalgona', 'alt-tab',
  'tanghulu', 'cvs-nightshift', 'claw-arcade', 'delivery-dash', 'holiday-defense', 'hanriver-defense',
  'reaction-f1', 'bunsik-merge', 'perfect-circle', 'elevator-close', 'wallet-mines', 'battery-1pct', 'mosquito-slap', 'gimbap-slice', 'cup-noodle-water', 'call-bell-timing', 'ac-war', 'ddakji-flip']) {
  if (!fs.existsSync(file(id, 'index.html'))) continue;
  edit(id, 'index.html', (html) => {
    const image = `${SITE}/${id}/og.png`;
    html = meta(html, 'name', 'twitter:image', image);
    html = meta(html, 'name', 'twitter:card', 'summary_large_image');
    if (!html.includes('og:image:width')) { html = meta(html, 'property', 'og:image:height', '630'); html = meta(html, 'property', 'og:image:width', '1200'); }
    html = meta(html, 'property', 'og:image', image);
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
console.log('포털용 메타 태그와 표기를 맞췄습니다');
