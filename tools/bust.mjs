/* games/ 복사본의 그림·JS·CSS·글꼴 주소에 ?v=해시를 붙입니다. 같은 이름으로 파일을 바꿔도 Cloudflare 에 옛 것이 남지 않습니다.
   게임마다 해시 하나를 써서 같은 모듈이 두 주소로 두 번 실행되지 않게 합니다. 여러 번 돌려도 결과는 같습니다 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const GAMES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'games');
const ASSET = /\.(?:js|mjs|css|png|jpe?g|webp|gif|svg|woff2|mp3|ogg|wav|json)$/i;
const strip = (s) => s.replace(/(\.(?:js|mjs|css|png|jpe?g|webp|gif|svg|woff2|mp3|ogg|wav|json))\?v=[0-9a-f]{8}/gi, '$1');
let games = 0, links = 0;

for (const id of fs.readdirSync(GAMES)) {
  if (id.startsWith('wf-')) continue;
  const dir = path.join(GAMES, id);
  const files = fs.readdirSync(dir, { recursive: true }).filter((f) => fs.statSync(path.join(dir, f)).isFile()).sort();
  const text = new Map(files.filter((f) => /\.(html|css|js|mjs)$/.test(f)).map((f) => [f, strip(fs.readFileSync(path.join(dir, f), 'utf8'))]));
  const hash = crypto.createHash('sha1');
  for (const f of files) hash.update(f).update(text.get(f) ?? fs.readFileSync(path.join(dir, f)));
  const v = `?v=${hash.digest('hex').slice(0, 8)}`;
  const has = new Set(files);
  for (const [f, body] of text) {
    /* HTML·CSS 주소는 그 파일 기준, JS 안의 주소는 import 는 그 파일 기준, 나머지는 게임 첫 화면 기준입니다 */
    const at = (base, ref) => has.has(path.normalize(path.join(base, ref)));
    const own = path.dirname(f);
    const mark = (base) => (all, pre, ref, post) => (ASSET.test(ref) && !/^(?:[a-z]+:|\/|#)/i.test(ref) && at(base, ref) ? (links++, pre + ref + v + post) : all);
    let next = body;
    if (f.endsWith('.html')) next = next.replace(/(\s(?:src|href)=["'])([^"'?#<>]+)(["'])/g, mark(own));
    if (f.endsWith('.html') || f.endsWith('.css')) next = next.replace(/(url\(\s*["']?)([^"'()?#]+)(["']?\s*\))/g, mark(own));
    if (/\.(js|mjs|html)$/.test(f)) {
      next = next.replace(/((?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'])(\.{1,2}\/[^"'?]+)(["'])/g, mark(own));
      next = next.replace(/(\.src\s*=\s*["'])([^"'?#]+\.(?:png|jpe?g|webp|gif|svg|mp3|ogg|wav))(["'])/g, mark('.'));
    }
    fs.writeFileSync(path.join(dir, f), next);
  }
  games++;
}
console.log(`게임 ${games}종의 파일 주소 ${links}곳에 캐시 해시를 붙였습니다`);
