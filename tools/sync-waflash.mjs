/* WAFlash 44종(.swf)을 games/wf-<id>/ 로 복사하고 Ruffle 실행 래퍼(index.html)와
   기록 파일(waflash-imported.md, waflash-imported.json)을 생성합니다.
   원본 폴더(/home/droidian/OpenBot/Shared/waflash-games)는 수정하지 않습니다. */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { FLASH } from './config.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = '/home/droidian/OpenBot/Shared/waflash-games';
const CSV = path.join(SRC, '리소스_다운로드_완료_게임.csv');
const GAMES = path.join(ROOT, 'games');
const THUMBS = path.join(ROOT, 'thumbs');
const SITE = 'https://memezip.me';

function parseCsvLine(line) {
  const out = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else {
      if (ch === '"') inQ = true;
      else if (ch === ',') { out.push(cur); cur = ''; }
      else cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function dirSize(p) {
  let total = 0;
  for (const ent of fs.readdirSync(p, { withFileTypes: true })) {
    const fp = path.join(p, ent.name);
    total += ent.isDirectory() ? dirSize(fp) : fs.statSync(fp).size;
  }
  return total;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

if (!fs.existsSync(CSV)) {
  console.log('WAFlash 원본 폴더가 없어 건너뜁니다:', SRC);
  process.exit(0);
}

const raw = fs.readFileSync(CSV, 'utf8').replace(/^\uFEFF/, '');
const lines = raw.split(/\r?\n/).filter((l) => l.trim());
const rows = lines.slice(1).map((line) => {
  const [postId, title, category, originUrl, entryRel, extraCount, extraFiles] = parseCsvLine(line);
  const swfName = path.basename(entryRel.trim());
  const extras = extraFiles ? extraFiles.split('|').map((s) => s.trim()).filter(Boolean) : [];
  return {
    postId: postId.trim(),
    id: `wf-${postId.trim()}`,
    title: title.trim(),
    sourceCategory: category.trim(),
    originUrl: originUrl.trim(),
    entryRel: entryRel.trim(),
    swfName,
    extraCount: Number(extraCount) || extras.length,
    extraFiles: extras
  };
});

const records = [];
for (const r of rows) {
  const srcDir = path.join(SRC, r.postId);
  const dstDir = path.join(GAMES, r.id);
  if (!fs.existsSync(srcDir)) throw new Error(`WAFlash 원본 폴더 없음: ${srcDir}`);

  fs.rmSync(dstDir, { recursive: true, force: true });
  fs.mkdirSync(dstDir, { recursive: true });
  fs.cpSync(srcDir, dstDir, { recursive: true });

  /* 일부 SWF(예: Strimko.swf, soundLib.swf)는 WAFlash 전용 'DMC' 포맷(압축 본문 앞 13B·32B 중복)이라
     복사본에서만 중복 45바이트를 제거하고 표준 'CWS' SWF로 복원해 Ruffle이 정상 실행하도록 합니다 */
  for (const fname of fs.readdirSync(dstDir)) {
    if (!fname.toLowerCase().endsWith('.swf')) continue;
    const fp = path.join(dstDir, fname);
    const buf = fs.readFileSync(fp);
    if (buf.length > 10 && buf[0] === 0x44 && buf[1] === 0x4d && buf[2] === 0x43 && buf[8] === 0x78) {
      const dec = zlib.inflateSync(buf.subarray(8));
      let body = dec;
      if (dec.length > 90 && dec.subarray(0, 13).equals(dec.subarray(13, 26)) && dec.subarray(26, 58).equals(dec.subarray(58, 90))) {
        body = Buffer.concat([dec.subarray(0, 13), dec.subarray(26, 58), dec.subarray(90)]);
      }
      const hdr = Buffer.alloc(8);
      hdr[0] = 0x43; hdr[1] = 0x57; hdr[2] = 0x53; hdr[3] = buf[3];
      hdr.writeUInt32LE(body.length + 8, 4);
      fs.writeFileSync(fp, Buffer.concat([hdr, zlib.deflateSync(body)]));
    }
  }

  /* SWF가 기대하는 하위 폴더 경로로 추가 리소스를 배치합니다 */
  if (fs.existsSync(path.join(dstDir, 'chTotal.txt'))) {
    const sub = path.join(dstDir, 'sChallenges');
    fs.mkdirSync(sub, { recursive: true });
    for (const f of fs.readdirSync(dstDir)) {
      if (f === 'chTotal.txt' || /^sCh\d+\.txt$/i.test(f)) {
        fs.copyFileSync(path.join(dstDir, f), path.join(sub, f));
      }
    }
  }
  if (r.postId === '14769') {
    const sub = path.join(dstDir, 'levels');
    fs.mkdirSync(sub, { recursive: true });
    for (const f of fs.readdirSync(dstDir)) {
      if (/^level\d+\.jpg$/i.test(f)) {
        fs.copyFileSync(path.join(dstDir, f), path.join(sub, f));
      }
    }
  }

  const thumbPng = path.join(THUMBS, `${r.id}.png`);
  if (fs.existsSync(thumbPng)) {
    fs.copyFileSync(thumbPng, path.join(dstDir, 'og.png'));
  }

  const sizeBytes = dirSize(srcDir);
  const swfUrl = encodeURI(r.swfName);
  const wrapper = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(r.title)}</title>
<meta name="description" content="${esc(r.title)} 클래식 플래시게임을 Ruffle 에뮬레이터로 브라우저에서 바로 플레이하세요.">
<meta property="og:title" content="${esc(r.title)}">
<meta property="og:image" content="${SITE}/games/${r.id}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="${SITE}/games/${r.id}/">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/games/${r.id}/og.png">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #0c1430; overflow: hidden; font-family: Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; color: #dbe6fb; }
  #stage { position: relative; width: 100%; height: 100%; display: grid; place-items: center; }
  #stage ruffle-player { width: 100%; height: 100%; display: block; }
  #msg { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; padding: 20px; background: #0c1430; z-index: 2; }
  #msg[hidden] { display: none; }
  #msg b { display: block; font-size: 16px; color: #ffd02e; margin-bottom: 6px; }
  #msg span { font-size: 13px; color: #b8c8e8; }
</style>
<script>
  window.RufflePlayer = window.RufflePlayer || {};
  window.RufflePlayer.config = {
    publicPath: "/assets/ruffle/",
    autoplay: "on",
    unmuteOverlay: "visible",
    letterbox: "on",
    contextMenu: "rightClickOnly",
    splashScreen: false,
    openUrlMode: "deny",
    scale: "showAll",
    forceScale: true,
    quality: "high",
    urlRewriteRules: [
      [/^https?:\\/\\/images\\.hangame\\.co\\.kr\\/.*\\/(SushiJJang_RES\\.swf)$/i, "./$1"],
      [/^https?:\\/\\/flash\\.jr\\.naver\\.com\\/.*\\/(map\\d+\\.xml)$/i, "./$1"],
      [/^https?:\\/\\/fpdownload\\.adobe\\.com\\/.*\\/(textLayout_1\\.0\\.0\\.595\\.swz)$/i, "./$1"]
    ]
  };
</script>
<script src="/assets/ruffle/ruffle.js"></script>
</head>
<body>
<div id="stage">
  <div id="msg"><div><b>클래식 플래시 불러오는 중…</b><span>${esc(r.title)} (${esc(r.swfName)})</span></div></div>
</div>
<script>
  window.addEventListener("DOMContentLoaded", function () {
    var stage = document.getElementById("stage");
    var msg = document.getElementById("msg");
    try {
      var ruffle = window.RufflePlayer && window.RufflePlayer.newest();
      if (!ruffle) throw new Error("Ruffle 런타임을 불러오지 못했습니다.");
      var player = ruffle.createPlayer();
      stage.appendChild(player);
      player.load({ url: ${JSON.stringify(swfUrl)}, base: "./" }).then(function () {
        msg.hidden = true;
      }).catch(function (err) {
        msg.innerHTML = '<div><b>플래시 실행에 실패했어요</b><span>' + String(err && err.message || err) + '</span></div>';
      });
    } catch (e) {
      msg.innerHTML = '<div><b>플래시 에뮬레이터를 시작할 수 없어요</b><span>' + String(e && e.message || e) + '</span></div>';
    }
  });
</script>
</body>
</html>
`;
  /* 꺼 둔 동안에는 실행 코드 없이 안내만 둡니다 (tools/config.mjs 의 FLASH) */
  const resting = wrapper
    .replace(/<meta name="description"[^>]*>\n/, '')
    .replace(/<style>[\s\S]*<\/body>/, () => `<meta name="robots" content="noindex">
<style>body { margin: 0; min-height: 100vh; display: grid; place-items: center; text-align: center; padding: 20px; background: #0c1430; color: #dbe6fb; font-family: sans-serif; } a { color: #ffd02e; }</style>
</head>
<body>
<p>이 게임은 잠시 쉬고 있어요.<br><a href="/" target="_top">밈집 오락실에서 다른 게임 고르기</a></p>
</body>`);
  fs.writeFileSync(path.join(dstDir, 'index.html'), FLASH ? wrapper : resting);

  records.push({
    postId: r.postId,
    portalId: r.id,
    title: r.title,
    sourceCategory: r.sourceCategory,
    entrySwf: r.swfName,
    extraResourceCount: r.extraCount,
    extraResources: r.extraFiles.map((f) => path.basename(f)),
    sizeBytes,
    sizeKB: Math.round(sizeBytes / 1024),
    portalPlayUrl: `/play/${r.id}/`,
    portalGameUrl: `/games/${r.id}/`,
    sourceOriginUrl: r.originUrl,
    sourceLocalPath: `/home/i/Documents/Codex/2026-12-27/https-waflash-org-https-waflash-org/outputs/WAFlash/${r.postId}`
  });
}

const totalBytes = records.reduce((a, b) => a + b.sizeBytes, 0);
const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);

const jsonDoc = {
  recordedAt: day,
  sourceHost: 'i-linux',
  sourceDir: '/home/i/Documents/Codex/2026-12-27/https-waflash-org-https-waflash-org/outputs/WAFlash',
  serverArchiveDir: SRC,
  runtime: '@ruffle-rs/ruffle@0.8.0 (self-hosted at /assets/ruffle/)',
  totalCount: records.length,
  totalSizeMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
  games: records
};
fs.writeFileSync(path.join(ROOT, 'waflash-imported.json'), JSON.stringify(jsonDoc, null, 2) + '\n');

const mdLines = [
  '# WAFlash 클래식 플래시게임 편입 기록',
  '',
  `- **기록일**: ${day}`,
  `- **편입 수량**: 총 ${records.length}종 (원본 리소스 포함 합계 ${(totalBytes / (1024 * 1024)).toFixed(2)} MB)`,
  `- **원본 위치 (i-linux)**: \`/home/i/Documents/Codex/2026-12-27/https-waflash-org-https-waflash-org/outputs/WAFlash\``,
  `- **서버 보관 위치**: \`${SRC}\``,
  `- **포털 배치**: \`클래식 플래시\` 탭 및 전용 선반 (\`/play/wf-<번호>/\`, \`/games/wf-<번호>/\`)`,
  `- **실행 런타임**: \`@ruffle-rs/ruffle@0.8.0\` (외부 CDN 없이 \`assets/ruffle/\` 셀프호스팅)`,
  `- **기계 판독용 목록**: \`waflash-imported.json\``,
  '',
  '## 편입된 44종 전체 목록',
  '',
  '| # | 게시물 번호 | 포털 ID | 제목 | 원본 분류 | 실행 SWF | 추가 리소스 | 용량 | 포털 경로 |',
  '|---:|---:|---|---|---|---|---:|---:|---|',
  ...records.map((r, idx) =>
    `| ${idx + 1} | ${r.postId} | \`${r.portalId}\` | ${r.title.replace(/\|/g, '\\|')} | ${r.sourceCategory} | \`${r.entrySwf}\` | ${r.extraResourceCount}개 | ${r.sizeKB.toLocaleString('ko-KR')} KB | [플레이](${r.portalPlayUrl}) |`
  ),
  '',
  '## 참고',
  '- 이 목록은 기존 오리지널 HTML5 게임(121종)과 구분 관리하기 위해 별도로 기록한 파일입니다.',
  `- 현재 상태: ${FLASH ? '공개' : '비활성화 (tools/config.mjs 의 FLASH=false)'}`,
  '- 추후 일괄 제외가 필요할 경우 `wf-` 접두사 항목(`games/wf-*`, `play/wf-*`, `thumbs/wf-*`, `games-data.js`의 `flash: true` 항목)과 `assets/ruffle/`만 정리하면 됩니다.'
];
fs.writeFileSync(path.join(ROOT, 'waflash-imported.md'), mdLines.join('\n') + '\n');

console.log(`WAFlash 동기화 완료: ${records.length}종 (${(totalBytes / (1024 * 1024)).toFixed(2)} MB) + 기록 파일 생성`);
