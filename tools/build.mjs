/* 밈집 오락실 페이지 만들기: node tools/build.mjs
   games-data.js 를 읽어 index.html, play/<id>/index.html, 안내 페이지, sitemap.xml 을 다시 씁니다.
   만들어진 HTML을 직접 고치지 말고 이 파일이나 games-data.js 를 고치세요. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { mascot, coin, icon, cabinet } from './art.mjs';
import { FLASH, POPULAR, LATEST, SUBS } from './config.mjs';
import '../games-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://memezip.me';
const MAIL = 'contact@memezip.me';
const DATE = '2026년 12월 28일';
const all = [...globalThis.MEMEZIP_GAMES].sort((a, b) => a.rank - b.rank);
/* 꺼 둔 플래시는 목록·추천·sitemap·게임 수 어디에도 넣지 않습니다 */
const games = all.filter((g) => FLASH || !g.flash), off = all.filter((g) => !FLASH && g.flash);
const main = games.filter((g) => !g.mini && !g.flash), minis = games.filter((g) => g.mini), flashes = games.filter((g) => g.flash);
const subOf = Object.fromEntries(Object.entries(SUBS).flatMap(([k, [, ids]]) => ids.split(' ').map((id) => [id, k])));
const lost = minis.filter((g) => !subOf[g.id]);
if (lost.length) throw new Error(`tools/config.mjs SUBS 에 분류가 없는 미니게임: ${lost.map((g) => g.id).join(' ')}`);
const is60 = (g) => g.mini && /(^|[^0-9])60초/.test([g.time, ...g.badges].join(' '));
const label = (g) => (g.mini ? SUBS[subOf[g.id]][0] : g.categoryLabel);
const fresh = games.filter((g) => g.badges.includes('NEW'));
const by = Object.fromEntries(games.map((g) => [g.id, g]));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const out = (file, text) => { const f = path.join(ROOT, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text.replace(/\n\s*\n/g, '\n')); };
/* 파일이 바뀌면 주소도 바뀌게 해서 옛 캐시가 남지 않게 합니다 */
const v = (f) => `${f}?v=${crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8)}`;
const url = (g) => `/play/${g.id}/`;

const thumbs = (id) => `/${v(`thumbs/${id}.webp`)}`;
const badge = (b) => `<b class="badge${/HOT|BEST/.test(b) ? ' hot' : b === 'NEW' ? ' new' : b === 'FLASH' ? ' flash' : ''}">${esc(b)}</b>`;
const like = (g) => `<button class="like" type="button" data-like="${g.id}" aria-pressed="false" aria-label="${esc(g.title)} 좋아요">${icon('heart')}</button>`;

const head = ({ title, desc, link, image = `/${v('og.png')}`, ld, preload = '' }) => `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${link}">
<meta name="theme-color" content="#16244f">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="밈집 오락실">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${link}">
<meta property="og:image" content="${SITE}${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}${image}">
<link rel="icon" href="/${v('favicon.svg')}" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/galmuri11-bold.woff2" as="font" type="font/woff2" crossorigin>
${preload}<link rel="stylesheet" href="/${v('assets/portal.css')}">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>`;

const footer = `<footer class="foot"><div class="wrap">
<nav aria-label="사이트 안내"><a href="/about.html">오락실 소개</a><a href="/terms.html">이용약관</a><a href="/privacy.html"><b>개인정보처리방침</b></a><a href="mailto:${MAIL}">문의·게임 제보</a></nav>
<p>밈집 오락실의 게임은 모두 무료이며 설치와 회원가입이 필요 없습니다. 기록은 지금 쓰는 브라우저에만 저장됩니다.</p>
<p>© 2026 밈집 오락실 (memezip.me)</p>
</div></footer>`;

const slim = `<header class="slim"><div class="wrap"><a class="slim-logo" href="/">${mascot()}<b><em>밈집</em> 오락실</b></a><nav aria-label="주요 메뉴"><a href="/#hot">인기 BEST</a><a href="/#new">새 게임</a><a href="/">전체 게임</a></nav></div></header>`;
const scripts = (own) => `<script src="/${v('assets/catalog.js')}"></script>
<script src="/${v('assets/portal.js')}"></script>
${own ? `<script src="/${v(own)}"></script>` : ''}`;

/* ---------- 브라우저가 읽는 가벼운 목록 (설명 글은 각 페이지에 이미 있습니다) ---------- */
const catalog = games.map((g) => ({
  id: g.id, title: g.title, short: g.short, shortDesc: g.shortDesc, category: g.category, categoryLabel: label(g), rank: g.rank,
  ...(g.mini ? { mini: true, sub: subOf[g.id] } : {}), ...(g.flash ? { flash: true } : {}), ...(is60(g) ? { s60: true } : {}), ...(g.badges.includes('NEW') ? { fresh: true } : {}),
  time: g.time, keywords: g.keywords,
  img: [thumbs(g.id), ...Array.from({ length: g.frames }, (_, i) => `/${v(`thumbs/${g.id}-${i + 1}.webp`)}`)]
}));
out('assets/catalog.js', `/* tools/build.mjs 가 만듭니다. 직접 고치지 마세요 */\nwindow.MEMEZIP_GAMES=${JSON.stringify(catalog)};\n`);

/* ---------- 홈 ---------- */
const card = (g, i) => `<article class="card${g.mini ? ' is-mini' : g.flash ? ' is-flash' : ''}${i >= FIRST ? ' later' : ''}" data-id="${g.id}">
<a class="card-link" href="${url(g)}">
<span class="thumb"><img src="${thumbs(g.id)}" alt="${esc(g.title)} 게임 화면" width="720" height="378" loading="lazy"></span>
<span class="badges">${g.badges.map(badge).join('')}</span>
<h3>${esc(g.title)}</h3>
<p class="card-desc">${esc(g.shortDesc)}</p>
</a>
<div class="card-foot"><p class="state" data-state="${g.id}"><span>${esc(label(g))}</span></p>${like(g)}</div>
</article>`;
const pickTile = (id, eager) => { const g = by[id]; return `<li><a href="${url(g)}"><img src="${thumbs(id)}" alt="" width="720" height="378"${eager ? '' : ' loading="lazy"'}><b>${esc(g.short)}</b></a></li>`; };

/* 첫 화면: 인기 6 + 새 게임 6 + 전체 목록 18 = 30개. 나머지는 '더 보기' (링크는 HTML에 모두 있습니다) */
const FIRST = 18;
const picked = new Set([...POPULAR, ...LATEST]);
const rest = main.filter((g) => !picked.has(g.id));
/* 미니게임은 분류를 돌아가며 뽑아 첫 줄부터 골고루 보이게 합니다 */
const lanes = Object.keys(SUBS).map((k) => minis.filter((g) => subOf[g.id] === k && !picked.has(g.id)));
const mixed = [];
while (lanes.some((l) => l.length)) for (const l of lanes) if (l.length) mixed.push(l.shift());
const order = [];
while (rest.length || mixed.length) order.push(...rest.splice(0, 2), ...mixed.splice(0, 1));
order.push(...flashes, ...[...picked].map((id) => by[id]));

const cabs = [['cat-defense', ['#1f9aa6', '#14707c', '#56c8d0']], ['ramen', ['#f0443a', '#b52b27', '#ff8a7a']], ['dodge-poop', ['#f5a51d', '#bf7608', '#ffd277']]];
const ticker = [
  ['', `신작 ${fresh.length}종 입고! 밈집 오락실 게임이 모두 ${games.length}가지가 됐습니다`],
  ['leather-atelier', '동네 가죽 공방 개업, 한 땀 한 땀 지갑을 지어 보세요'],
  ['herb-clinic', '동네 한의원 진료 시작, 저울이 수평이 되면 담으세요'],
  ['usb-plug-in', 'USB는 왜 한 번에 안 꽂힐까요? 60초 도전'],
  ['post-office', '명절 우체국 창구에 등기가 쏟아집니다'],
  ['bakery-oven', '동네 빵집 모닝 러시 개업, 소금빵은 220도 띵 소리에 꺼내세요'],
  ['cafe-rush', '출근길 K-카페 아아 폭주! 얼음 적게·샷 추가·디카페인 주문 밀립니다'],
  ['chicken-fryer', '전설의 동네 치킨집, 반반무많이 튀기고 축구 결승전 주문 폭탄을 버티세요'],
  ['gukbap-master', 'K-국밥집 점심 러시, 끓기 시작하면 10초 안에 집게로 나르세요'],
  ['gym-pt', '호랑이 관장 등장: "회원님, 하나만 더!!" 3대 500 측정 도전'],
  ['hair-salon', '동네 미용실: "진짜 앞머리 딱 1cm만요!" 재채기할 때 가위 떼세요'],
  ['school-canteen', '딩동댕동 쉬는시간 10분! 선도부를 피해 피자빵 사서 복귀하세요'],
  ['arcade-dance', '동네 오락실 리듬 스텝 10곡 정복, 5방향 발판으로 피버 터뜨리기'],
  ['moving-tetris', '1톤 용달 이사 짐 쌓기, 깨지기 쉬운 모니터는 꼭 맨 위에 올리세요'],
  ['pcbang-tycoon', 'PC방 알바 급구. 샷건 치는 손님을 달래 본 분 우대합니다'],
  ['ticketing-war', '10시 정각 티켓팅 대기 중, 0.01초라도 빠르면 튕깁니다'],
  ['alkkagi-duel', '동네 기원 알까기 한 방 승부, 열 판 돌파하고 고수 단증 받으세요'],
  ['gonggi-master', '공기놀이 5단 꺾기 챌린지, 우리 동네 공기왕을 가립니다'],
  ['speed-1to25', '1부터 25까지 초고속 숫자 터치, 0.01초 단위로 독수리 눈 인증'],
  ['typo-cancel', '팀장님께 "감시합니다!" 전송 1초 전, 오타를 막아 사회생활 사수'],
  ['cat-defense', '고양이 방어전 STAGE 10, 전설의 삼색냥이 노트북과 게임기를 노립니다']
];
const tick = ticker.map(([id, t]) => `<a href="${id ? `/play/${id}/` : '/#list'}">${esc(t)}</a>`).join('');
const tabs = [['all', '전체'], ['hot', '인기 BEST'], ['new', '새 게임'], ['mini', '미니게임·테스트'], ...(FLASH ? [['flash', '클래식 플래시']] : []), ['action', '순발력·타이밍'], ['brain', '눈치·두뇌'], ['cook', '요리·장사'], ['casual', '꾸미기·풍자']];
const chips = [['', '전체', minis.length], ['60', '60초 도전', minis.filter(is60).length], ...Object.entries(SUBS).map(([k, [t]]) => [k, t, minis.filter((g) => subOf[g.id] === k).length])];
const homeDesc = `설치도 로그인도 없이 누르면 바로 시작하는 한국 밈 웹게임 오락실. 고양이 방어전, 라면 4구 타이쿤, 동네 빵집, K-카페 아아 폭주, 동네 치킨집, 헬스장 PT 지옥부터 알까기·공기놀이·초성 퀴즈까지 ${games.length}가지 게임을 PC와 휴대폰에서 무료로 즐기세요.`;

out('index.html', `${head({
  title: `밈집 오락실 | 누르면 바로 시작하는 무료 밈 ${FLASH ? '플래시게임' : '웹게임'} 모음`, desc: homeDesc, link: '/',
  ld: { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', name: '밈집 오락실', alternateName: 'MEMEZIP', url: SITE + '/', inLanguage: 'ko', description: homeDesc },
    { '@type': 'ItemList', itemListElement: games.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.title, url: SITE + url(g) })) }] }
})}
<body class="home">
<a class="skip" href="#list">게임 목록으로 건너뛰기</a>
<header>
<div class="marquee"><div class="wrap">
<div class="sign">
<div class="sign-logo">${mascot('class="mascot" aria-hidden="true"')}<h1><em>밈집</em> <span>오락실</span></h1></div>
<p>옛날 플래시게임 하던 그 기분 그대로.<br>설치도 로그인도 없이, 누르면 바로 시작합니다.</p>
<button class="btn coin-btn" type="button" data-draw>${coin()}<span>아무 게임!</span></button>
</div>
<div class="cabs" aria-label="간판 게임">
${cabs.map(([id, c]) => `<a class="cab" href="/play/${id}/">${cabinet(c)}<b>${esc(by[id].short)}</b><span class="cab-screen"><img src="${thumbs(id)}" data-id="${id}" alt="" width="720" height="378"></span></a>`).join('\n')}
</div>
</div></div>
<div class="led"><div class="wrap"><b>알림</b><div class="led-view"><div class="led-run"><span>${tick}</span><span aria-hidden="true">${tick.replaceAll('<a ', '<a tabindex="-1" ')}</span></div></div><button id="tickerStop" type="button" aria-pressed="false" aria-label="전광판 멈추기">${icon('pause')}${icon('play')}</button></div></div>
</header>
<nav class="bar" aria-label="게임 찾기"><div class="wrap">
<div class="tabs" role="group" aria-label="카테고리">${tabs.map(([id, t], i) => `<button class="tab" type="button" data-cat="${id}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
<form id="searchForm" class="search" role="search"><label class="sr" for="search">게임 검색</label><input id="search" type="search" placeholder="게임 이름 검색" autocomplete="off" enterkeyhint="search"><button type="submit" aria-label="검색">${icon('search')}</button></form>
</div></nav>
<div class="wrap cols">
<main id="list">
<div id="featured">
<section aria-labelledby="popTitle"><div class="list-head"><h2 id="popTitle">인기 게임</h2><p>밈집지기 선정</p></div>
<ul class="strip">${POPULAR.map((id, i) => pickTile(id, i < 3)).join('')}</ul></section>
<section aria-labelledby="newTitle"><div class="list-head"><h2 id="newTitle">새 게임</h2><p><a href="#new">모두 보기</a></p></div>
<ul class="strip">${LATEST.map((id) => pickTile(id)).join('')}</ul></section>
</div>
<div class="list-head"><h2 id="listTitle">전체 게임</h2><span id="listCount" role="status">${games.length}개</span></div>
<div id="subs" class="subs" role="group" aria-label="미니게임 분류" hidden>${chips.map(([k, t, n]) => `<button type="button" data-sub="${k}" aria-pressed="${!k}">${t} <small>${n}</small></button>`).join('')}</div>
<div class="grid" id="mainGrid">
${order.map(card).join('\n')}
</div>
<button id="more" class="btn more-btn" type="button" hidden>더 보기</button>
<noscript><style>.card.later{display:flex}</style></noscript>
<div id="empty" class="empty" hidden>${mascot()}<p><b>'<span id="emptyWord"></span>' 게임은 아직 없어요</b></p><button id="emptyReset" class="btn" type="button">전체 게임 보기</button></div>
<div class="tiles">
<button id="drawTile" class="tile tile-draw" type="button" data-draw>${coin()}<b>뭐 할지 모르겠다면</b><span>동전 넣고 아무 게임 뽑기</span></button>
<a id="ideaTile" class="tile tile-idea" href="mailto:${MAIL}?subject=${encodeURIComponent('밈집 게임 제보')}">${mascot()}<b>다음 게임, 뭐가 좋을까요?</b><span>아이디어 보내기</span></a>
</div>
</main>
<aside aria-label="추천과 내 기록">
<section class="box today"><h2>오늘의 추천 픽 <small id="todayDate"></small></h2><a id="todayLink" href="${url(games[0])}"><img id="todayImg" src="${thumbs(games[0].id)}" alt="" width="720" height="378"><b id="todayName">${esc(games[0].title)}</b><span id="todayDesc">${esc(games[0].shortDesc)}</span></a></section>
<section class="box side-mini"><h2>기록 재기 좋은 미니게임</h2><ul class="recent">
${['reaction-f1', 'perfect-circle', 'number-memory', 'speed-1to25', 'color-eye-test'].map((id) => by[id]).map((g) => `<li><a class="mini" href="${url(g)}"><img src="${thumbs(g.id)}" alt="" width="80" height="42" loading="lazy"><span><b>${esc(g.short)}</b><small data-record="${g.id}">${esc(g.time)}</small></span></a></li>`).join('\n')}
</ul></section>
<section class="box"><h2>최근 내가 한 게임</h2><ul id="recentList" class="recent"></ul><p id="recentEmpty" class="box-empty">아직 없어요. 게임을 시작하면 여기에 쌓입니다.</p></section>
</aside>
</div>
<section class="about"><div class="wrap">
<h2>밈집 오락실은 이런 곳이에요</h2>
<div class="about-cols">
<div><h3>쉬는 시간에 하던 그 게임들처럼</h3><p>컴퓨터실에서 선생님 몰래 하던 플래시게임을 기억하시나요? 썸네일을 누르면 바로 시작되고, 규칙은 3초면 알 수 있고, 한 판은 금방 끝나는 게임들이었습니다. 밈집 오락실은 그 가벼움을 지금의 브라우저로 옮겨 온 곳입니다.</p></div>
<div><h3>한국 사람이라 웃긴 게임</h3><p>노트북을 미는 고양이, 2호선 빈자리 눈치싸움, 회식 자리의 삼겹살 굽기, 부장님 몰래 누르는 알트탭, 새벽 편의점 카운터와 명절 잔소리, 10시 정각 티켓팅과 동네 빵집·국밥집·치킨집까지. 누구나 한 번쯤 겪은 장면을 게임으로 만들었습니다. 결과는 영수증, 성적표, 자격증, 진단서 같은 이미지로 저장해 친구에게 보낼 수 있습니다.</p></div>
<div><h3>기록은 내 기기에만</h3><p>몇 단계까지 깼는지, 최근에 무슨 게임을 했는지는 지금 쓰는 브라우저에만 저장됩니다. 회원가입이 없으니 다른 기기로 옮겨지지는 않지만, 대신 이름도 이메일도 묻지 않습니다. 브라우저의 사이트 데이터를 지우면 기록도 함께 사라집니다.</p></div>
</div>
<details class="guide-all"><summary>게임별 한 줄 공략 ${games.length}개 펼치기</summary>
<dl class="oneline">${games.map((g) => `<div><dt><a href="${url(g)}">${esc(g.title)}</a></dt><dd><b>${esc(g.tips[0][0])}.</b> ${esc(g.tips[0][1])}</dd></div>`).join('\n')}</dl></details>
</div></section>
${footer}
<dialog id="draw" class="draw" aria-labelledby="drawTitle"><div class="draw-in">
<button id="drawClose" class="draw-x" type="button" aria-label="닫기">${icon('close')}</button>
<h2 id="drawTitle">아무 게임 뽑기</h2>
<div class="draw-win"><div id="reel" class="reel"></div></div>
<div class="draw-slot">${coin('class="drop" aria-hidden="true"')}<i></i></div>
<p id="drawName" role="status"></p>
<div class="draw-act"><button id="drawAgain" class="btn ghost" type="button">다시 뽑기</button><a id="drawGo" class="btn" href="/" hidden>바로 하기</a></div>
</div></dialog>
${scripts('assets/home.js')}
</body>
</html>
`);

/* ---------- 플레이어 ---------- */
for (const g of games) {
  /* 게임마다 다른 추천이 나오도록 자기 다음 순위부터 늘어놓습니다 */
  const after = (list) => [...list.filter((x) => x.rank > g.rank), ...list.filter((x) => x.rank < g.rank)];
  const big = after(main), small = after(minis), retro = after(flashes);
  const near = g.flash ? [retro, big, small] : g.mini ? [small, big] : [big, small];
  const others = [];
  /* 단계별 게임과 미니게임·플래시를 번갈아 놓아 골고루 발견하게 합니다 */
  while (near.some((l) => l.length)) for (const l of near) if (l.length) others.push(l.shift());
  out(`play/${g.id}/index.html`, `${head({
    title: `${g.title} 바로 하기 | 밈집 오락실`, desc: `${g.shortDesc} 설치 없이 무료로 바로 플레이하고, 조작법과 공략도 확인하세요.`, link: url(g), image: `/${v(`thumbs/${g.id}.png`)}`,
    ld: { '@context': 'https://schema.org', '@type': 'VideoGame', name: g.title, url: SITE + url(g), image: `${SITE}/${v(`thumbs/${g.id}.png`)}`, description: g.intro[0], genre: g.categoryLabel, inLanguage: 'ko', gamePlatform: 'Web browser', applicationCategory: 'Game', operatingSystem: 'Any', isAccessibleForFree: true, publisher: { '@type': 'Organization', name: '밈집 오락실', url: SITE + '/' } }
  })}
<body class="play" data-game="${g.id}">
<a class="skip" href="#gameFrame">게임으로 건너뛰기</a>
${slim}
<div class="wrap play-cols">
<main>
<div class="tools">
<a class="tool" href="/" title="오락실 홈" aria-label="오락실 홈">${icon('back')}<span>오락실 홈</span></a>
<h1>${esc(g.title)}</h1>
<div class="tool-set">
<button id="wide" class="tool only-wide" type="button" aria-pressed="false">${icon('wide')}<span>극장 모드</span></button>
<button id="full" class="tool only-wide" type="button" data-full>${icon('full')}<span>전체화면</span></button>
<button id="restart" class="tool" type="button" title="다시 시작">${icon('redo')}<span>다시 시작</span></button>
<button id="copy" class="tool" type="button" title="링크 복사">${icon('copy')}<span aria-live="polite">링크 복사</span></button>
<a class="tool" href="/games/${g.id}/" target="_blank" rel="noopener" title="새 창으로">${icon('out')}<span>새 창으로</span></a>
</div>
</div>
<button class="btn full-now" type="button" data-full>${icon('full')}<span>전체화면으로 바로 플레이</span></button>
<div id="shell" class="shell">
<div class="leave-bar"><b>${esc(g.short)}</b><button id="leave" type="button">${icon('close')}<span>전체화면 끝내기</span></button></div>
<div class="screen"><p class="loading" aria-hidden="true">${coin()}<span>게임 불러오는 중</span></p><iframe id="gameFrame" src="/games/${g.id}/" title="${esc(g.title)} 게임" allow="autoplay; fullscreen; clipboard-write"></iframe></div>
</div>
<div class="under"><p class="state" data-state="${g.id}"><span>${esc(label(g))}</span></p><p class="badges">${g.badges.map(badge).join('')}</p>${like(g)}</div>
<article class="guide">
<h2>조작법</h2>
<dl class="keys">${g.controls.map(([k, t]) => `<div><dt>${esc(k)}</dt><dd>${esc(t)}</dd></div>`).join('')}<div><dt>길이</dt><dd>${esc(g.time)}</dd></div></dl>
<h2>어떤 게임인가요?</h2>
${g.intro.map((p) => `<p>${esc(p)}</p>`).join('\n')}
<h2>공략 팁</h2>
<ol class="tips">${g.tips.map(([t, d]) => `<li><b>${esc(t)}</b><p>${esc(d)}</p></li>`).join('\n')}</ol>
<p>${esc(g.extra)}</p>
${g.faq && g.faq.length ? `<h2>자주 묻는 질문</h2>\n<dl class="faq">${g.faq.map(([q, a]) => `<div><dt>${esc(q)}</dt><dd>${esc(a)}</dd></div>`).join('\n')}</dl>` : ''}
</article>
</main>
<aside class="more" aria-labelledby="moreTitle">
<h2 id="moreTitle">이 게임도 재밌어요!</h2>
<ul id="moreList">
${others.slice(0, 18).map((x) => `<li data-id="${x.id}"><a href="${url(x)}"><img src="${thumbs(x.id)}" alt="" width="720" height="378" loading="lazy"><b>${esc(x.title)}</b></a><p class="state" data-state="${x.id}"><span>${esc(label(x))}</span></p></li>`).join('\n')}
</ul>
</aside>
</div>
${footer}
${scripts('assets/play.js')}
</body>
</html>
`);
}

/* 꺼 둔 게임의 주소는 실행 화면 대신 안내 페이지가 됩니다 */
for (const g of off) {
  out(`play/${g.id}/index.html`, `${head({ title: '잠시 쉬는 게임 | 밈집 오락실', desc: '이 게임은 지금 쉬고 있습니다. 밈집 오락실 홈에서 다른 게임을 골라 보세요.', link: url(g), preload: '<meta name="robots" content="noindex">\n' })}
<body>
${slim}
<main class="wrap doc"><h1>이 게임은 잠시 쉬고 있어요</h1>
<p>점검 중이라 지금은 실행할 수 없습니다. 홈에서 다른 게임을 골라 보세요.</p>
<p><a class="btn" href="/">오락실 홈으로</a></p>
</main>
${footer}
</body>
</html>
`);
}

/* 예전 주소 play.html?g=<id> 로 들어와도 같은 게임이 열립니다 */
out('play.html', `${head({ title: '게임 고르기 | 밈집 오락실', desc: homeDesc, link: '/' })}
<body>
${slim}
<main class="wrap doc"><h1>게임 고르기</h1><ul>${games.map((g) => `<li><a href="${url(g)}">${esc(g.title)}</a>: ${esc(g.shortDesc)}</li>`).join('')}</ul></main>
${footer}
<script>(function(){var ids=${JSON.stringify(games.map((g) => g.id))},id=new URLSearchParams(location.search).get('g');if(id!==null||location.search)location.replace(ids.indexOf(id)>=0?'/play/'+id+'/':'/');})();</script>
</body>
</html>
`);

/* ---------- 안내 페이지 ---------- */
const doc = (file, title, desc, body, robots = '') => out(file, `${head({ title: `${title} | 밈집 오락실`, desc, link: '/' + file, preload: robots })}
<body>
${slim}
<main class="wrap doc"><h1>${title}</h1>
${body}
</main>
${footer}
</body>
</html>
`);

doc('about.html', '오락실 소개', '밈집 오락실은 설치와 회원가입 없이 바로 즐기는 한국 밈 웹게임 모음입니다. 어떤 게임이 있는지, 어떻게 운영하는지 소개합니다.', `
<p>밈집 오락실(memezip.me)은 누르면 바로 시작되는 짧은 웹게임을 모아 둔 무료 오락실입니다. '밈집'은 밈이 모여 사는 집이라는 뜻입니다. 지붕에 조이스틱이 달린 집이 마스코트예요.</p>
<h2>왜 만들었나요?</h2>
<p>2000년대 학교 컴퓨터실에는 플래시게임이 있었습니다. 주소 하나만 알면 누구나 할 수 있었고, 규칙을 설명해 줄 필요도 없었습니다. 플래시는 사라졌지만 그 즐거움은 지금도 유효하다고 생각합니다. 그래서 요즘 브라우저에서 바로 돌아가는 방식으로, 한국에 살면 한 번쯤 웃게 되는 장면들을 게임으로 만들고 있습니다.</p>
<h2>지금 할 수 있는 게임</h2>
<p>단계를 깨 나가는 게임 ${main.length}가지, 규칙 하나로 짧게 끝나는 미니게임·테스트 ${minis.length}가지${FLASH ? `, 추억의 클래식 플래시 ${flashes.length}가지` : ''}가 있습니다.</p>
<ul>${games.map((g) => `<li><a href="${url(g)}">${esc(g.title)}</a><br>${esc(g.intro[0])}</li>`).join('\n')}</ul>
<h2>이렇게 만듭니다</h2>
<ul>
<li>설치 파일, 회원가입, 결제가 없습니다.</li>
<li>PC와 휴대폰에서 모두 할 수 있게 만듭니다.</li>
<li>결과는 이미지로 저장해 친구와 나눌 수 있게 합니다.</li>
<li>단계와 기록은 이용자의 브라우저에만 저장합니다.</li>
</ul>
<h2>자주 묻는 질문</h2>
<h3>기록이 사라졌어요</h3>
<p>브라우저의 사이트 데이터를 지우거나 시크릿 모드로 접속하면 기록이 남지 않습니다. 다른 기기나 다른 브라우저로도 이어지지 않습니다.</p>
<h3>소리가 안 나요</h3>
<p>브라우저는 화면을 한 번 누르기 전까지 소리를 막습니다. 게임을 시작한 뒤에도 조용하다면 게임 안의 스피커 버튼과 기기 음량을 확인해 주세요.</p>
<h3>아이폰에서 전체화면이 조금 달라요</h3>
<p>아이폰 브라우저는 웹페이지의 전체화면을 제한합니다. 그래서 주소창을 뺀 나머지 화면을 가득 채우는 방식으로 대신 보여 드립니다.</p>
<h2>문의와 게임 제보</h2>
<p>오류를 발견했거나 만들어 줬으면 하는 게임이 있다면 <a href="mailto:${MAIL}">${MAIL}</a>로 알려 주세요. 어떤 게임에서, 어떤 기기로 할 때 생긴 일인지 함께 적어 주시면 더 빨리 확인할 수 있습니다.</p>`);

doc('privacy.html', '개인정보처리방침', '밈집 오락실이 어떤 정보를 저장하고 저장하지 않는지, 광고 쿠키와 브라우저 저장소를 어떻게 다루는지 안내합니다.', `
<p class="date">시행일: ${DATE}</p>
<p>밈집 오락실(${SITE}, 이하 '사이트')은 이용자의 개인정보를 소중히 여기며 관련 법령을 따릅니다.</p>
<h2>1. 수집하는 개인정보</h2>
<p>사이트에는 회원가입, 로그인, 결제 기능이 없습니다. 이름, 이메일, 전화번호처럼 이용자를 알아볼 수 있는 정보를 직접 수집하거나 운영자의 서버에 저장하지 않습니다. 이메일로 문의하신 경우에는 답변을 위해 보내신 주소와 내용을 확인합니다.</p>
<h2>2. 브라우저 저장소(localStorage)</h2>
<p>다음 정보는 이용자가 쓰는 브라우저 안에만 저장되며 외부로 전송되지 않습니다.</p>
<ul>
<li>게임별 단계, 별점, 최고 기록, 도전 횟수, 소리와 언어 설정</li>
<li>최근에 한 게임과 플레이한 시각, 좋아요를 누른 게임</li>
<li>게임별 결과 인증서·자격증·상장·성적표·정산표에 이용자가 직접 적은 이름이나 닉네임</li>
<li>K-월급 승진 게임에서 하던 판, 게임에서 모은 돈과 산 물건</li>
<li>데굴데굴 눈사람에서 만들던 눈사람과 엽서 문구</li>
</ul>
<p>브라우저 설정에서 이 사이트의 데이터를 지우면 언제든 모두 삭제됩니다.</p>
<h2>3. 게임에 입력한 내용</h2>
<p>결과 카드에 적는 이름이나 문구, K-비밀번호 지옥과 초고속 받아쓰기에 입력한 글자는 화면 안에서만 쓰이고 전송되지 않습니다. 그래도 실제로 사용하는 비밀번호는 입력하지 마세요.</p>
<h2>4. 접속 기록과 방문 통계</h2>
<ul>
<li>사이트는 운영자의 서버에서 제공되며, 모든 접속은 Cloudflare를 거칩니다. Cloudflare는 전달과 보안을 위해 방문자의 IP 주소, 브라우저 정보 같은 접속 정보를 처리할 수 있습니다.</li>
<li>어떤 페이지가 얼마나 열리는지 알기 위해 Cloudflare Web Analytics를 사용합니다. 쿠키나 브라우저 저장소를 쓰지 않는 방문 통계이며, 운영자는 개인을 알아볼 수 없는 합계 수치를 봅니다.</li>
<li>운영자의 서버는 접속 기록(액세스 로그)을 남기지 않도록 설정되어 있습니다.</li>
<li>서버를 옮기는 동안에는 일부 접속이 이전 호스팅인 GitHub Pages로 연결될 수 있으며, 이 경우 GitHub이 IP 주소 등 접속 기록을 처리할 수 있습니다.</li>
</ul>
<p>자세한 내용은 <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener">Cloudflare 개인정보 보호정책</a>과 <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">GitHub 개인정보 보호정책</a>에서 확인할 수 있습니다.</p>
<h2>5. 광고와 쿠키</h2>
<ul>
<li>사이트는 운영을 위해 Google AdSense 등 제3자 광고를 게재할 수 있습니다.</li>
<li>Google을 포함한 제3자 광고 사업자는 쿠키를 사용해 이용자가 이 사이트나 다른 사이트를 방문한 기록을 바탕으로 광고를 보여 줄 수 있습니다.</li>
<li>맞춤 광고는 <a href="https://adssettings.google.com/" target="_blank" rel="noopener">Google 광고 설정</a>에서 끌 수 있고, 다른 사업자의 맞춤 광고는 <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener">aboutads.info</a>에서 거부할 수 있습니다.</li>
<li>Google이 정보를 사용하는 방식은 <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">Google 파트너 사이트 안내</a>에 나와 있습니다.</li>
<li>브라우저 설정에서 쿠키 저장을 거부할 수 있으며, 거부해도 게임을 이용하는 데 문제가 없습니다.</li>
</ul>
<h2>6. 외부 링크</h2>
<p>사이트에서 연결된 외부 사이트의 개인정보 처리에는 해당 사이트의 방침이 적용됩니다.</p>
<h2>7. 방침 변경</h2>
<p>내용이 바뀌면 이 페이지의 시행일을 고치고 바뀐 내용을 안내합니다.</p>
<h2>8. 문의</h2>
<p>개인정보와 관련한 문의는 <a href="mailto:${MAIL}">${MAIL}</a>로 보내 주세요.</p>`);

doc('terms.html', '이용약관', '밈집 오락실을 이용할 때 적용되는 약관입니다. 이용 방법, 결과 이미지 사용, 금지 행위, 책임 범위를 안내합니다.', `
<p class="date">시행일: ${DATE}</p>
<p>이 약관은 밈집 오락실(${SITE}, 이하 '사이트')이 제공하는 게임과 콘텐츠를 이용할 때 적용됩니다. 사이트를 이용하면 이 약관에 동의한 것으로 봅니다.</p>
<h2>1. 서비스 내용</h2>
<p>사이트는 브라우저에서 바로 실행되는 게임을 무료로 제공합니다. 회원가입과 유료 결제는 없으며, 운영을 위해 광고가 게재될 수 있습니다.</p>
<h2>2. 게임 기록</h2>
<p>단계와 기록은 이용자의 브라우저에 저장됩니다. 브라우저 데이터를 지우거나 기기를 바꾸면 기록이 사라질 수 있고, 운영자는 이를 복구할 수 없습니다. 게임이 업데이트되면서 기록이 초기화될 수도 있습니다.</p>
<h2>3. 결과 이미지와 공유</h2>
<p>게임에서 저장한 영수증, 성적표, 자격증, 엽서 등의 이미지는 개인 소셜 미디어나 대화방에 자유롭게 올릴 수 있습니다. 플레이 영상과 방송도 환영합니다. 출처로 memezip.me를 적어 주시면 고맙겠습니다.</p>
<h2>4. 저작권</h2>
<p>사이트의 게임, 그림, 글, 코드에 관한 권리는 밈집 오락실 또는 정당한 권리자에게 있습니다. 게임 파일을 복제해 다른 곳에서 배포하거나 판매하려면 먼저 허락을 받아야 합니다. 사이트에 쓰인 글꼴은 각각의 공개 라이선스를 따릅니다.</p>
<h2>5. 하지 말아야 할 일</h2>
<ul>
<li>사이트에 과도한 부하를 주거나 정상적인 운영을 방해하는 일</li>
<li>게임을 변조해 악성 코드를 넣거나 밈집 오락실을 사칭해 배포하는 일</li>
<li>자동화된 방법으로 광고를 클릭하거나 노출을 늘리는 일</li>
<li>결과 이미지를 이용해 다른 사람을 괴롭히거나 속이는 일</li>
</ul>
<h2>6. 풍자와 허구</h2>
<p>게임에 나오는 인물, 알림, 시세, 진단서, 자격증, 인증서와 반응속도 같은 테스트 등급은 재미를 위한 것이며 실제 효력이 없습니다. 술을 소재로 한 게임은 음주를 권하지 않습니다. 실제 음주는 법정 연령 이상만 할 수 있습니다.</p>
<h2>7. 책임의 범위</h2>
<p>사이트는 게임을 있는 그대로 제공합니다. 오류가 없도록 노력하지만 모든 기기와 브라우저에서 항상 정상 작동한다고 보장하지는 않습니다. 관련 법령이 허용하는 범위에서, 무료 서비스 이용으로 생긴 손해에 대해 고의나 중대한 과실이 없는 한 책임을 지지 않습니다.</p>
<h2>8. 서비스와 약관의 변경</h2>
<p>게임을 추가하거나 고치거나 중단할 수 있습니다. 약관이 바뀌면 이 페이지의 시행일을 고쳐 안내합니다.</p>
<h2>9. 문의</h2>
<p>이 약관은 대한민국 법률을 따릅니다. 문의는 <a href="mailto:${MAIL}">${MAIL}</a>로 보내 주세요.</p>`);

doc('404.html', '여기엔 오락기가 없어요', '찾는 페이지가 없습니다. 밈집 오락실 홈에서 다른 게임을 골라 보세요.', `
<p>주소가 바뀌었거나 없어진 페이지입니다. 대신 이런 게임은 어떠세요?</p>
<ul>${games.map((g) => `<li><a href="${url(g)}">${esc(g.title)}</a></li>`).join('')}</ul>
<p><a class="btn" href="/">오락실 홈으로</a></p>`, '<meta name="robots" content="noindex">\n');

/* ---------- 그 밖의 파일 ---------- */
out('favicon.svg', mascot());
const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...games.map(url), '/about.html', '/terms.html', '/privacy.html'].map((p) => `  <url><loc>${SITE}${p}</loc><lastmod>${day}</lastmod></url>`).join('\n')}
</urlset>
`);
console.log(`만들었습니다: 홈, 플레이어 ${games.length}개, 쉬는 게임 안내 ${off.length}개, 안내 페이지, sitemap (${day})`);
