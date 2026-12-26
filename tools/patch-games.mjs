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
  const tag = `<meta ${kind}="${name}" content="${value}">`, re = new RegExp(`<meta ${kind}="${name}" content="[^"]*">`);
  return re.test(html) ? html.replace(re, () => tag) : html.replace('</title>', () => `</title>\n${tag}`);
};

for (const id of ['ramen', 'samgyeopsal', 'bungeoppang', 'dodge-poop', 'dalgona', 'alt-tab']) {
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
