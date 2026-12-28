#!/usr/bin/env bash
set -euo pipefail

ROOT="/home/droidian/OpenBot/Shared/memezip-portal"
GAMES="$ROOT/games"
mkdir -p "$GAMES"

copy_game() {
  local src="$1"
  local dst="$2"
  if [ -f "$src/index.html" ]; then
    rm -rf "$dst"
    mkdir -p "$dst"
    cp -r "$src/." "$dst/"
    find "$dst" -maxdepth 2 \( -name '*.zip' -o -name 'QA*' -o -name '*.log' -o -name '*.md' -o -name 'verify.cjs' -o -name '.*' \) -exec rm -rf {} + 2>/dev/null || true
    echo "SYNCED: $dst"
  else
    echo "SKIPPED (not ready): $src"
  fi
}

copy_game "/home/droidian/OpenBot/Shared/snowman-maker" "$GAMES/snowman"
copy_game "/home/droidian/OpenBot/Shared/meme-games/ten-second-chaos" "$GAMES/ten-second"
copy_game "/home/droidian/OpenBot/Shared/meme-games/cat-push-defense" "$GAMES/cat-defense"
copy_game "/home/droidian/OpenBot/Shared/meme-games/somaek-master" "$GAMES/somaek"
copy_game "/home/droidian/OpenBot/Shared/meme-games/k-password-hell" "$GAMES/k-password"
copy_game "/home/droidian/OpenBot/Shared/meme-games/subway-seat" "$GAMES/subway"
copy_game "/home/droidian/OpenBot/Shared/meme-games/dopamine-clicker" "$GAMES/dopamine"
copy_game "/home/droidian/OpenBot/Shared/meme-games/ramen-tycoon" "$GAMES/ramen"
copy_game "/home/droidian/OpenBot/Shared/meme-games/samgyeopsal-grill" "$GAMES/samgyeopsal"
copy_game "/home/droidian/OpenBot/Shared/meme-games/bungeoppang-tycoon" "$GAMES/bungeoppang"
copy_game "/home/droidian/OpenBot/Shared/meme-games/dodge-poop" "$GAMES/dodge-poop"
copy_game "/home/droidian/OpenBot/Shared/meme-games/dalgona-cut" "$GAMES/dalgona"
copy_game "/home/droidian/OpenBot/Shared/meme-games/alt-tab-survivor" "$GAMES/alt-tab"
copy_game "/home/droidian/OpenBot/Shared/meme-games/tanghulu-craft" "$GAMES/tanghulu"

# 원본 폴더 이름과 게임 id가 같은 단계별 게임
for id in cvs-nightshift claw-arcade delivery-dash holiday-defense hanriver-defense \
  pcbang-tycoon parking-master tteokbokki-cart last-train-run ticketing-war coin-karaoke \
  arcade-dance bakery-oven banchan-market bathhouse-master bingsu-tower bug-hunter \
  cafe-rush camping-fire cat-cafe chicken-fryer exam-awake fishing-master \
  flower-shop gukbap-master gym-pt hair-salon highway-toll jjajang-wok \
  laundry-master mole-arcade moving-tetris night-taxi school-canteen ski-slope; do
  copy_game "/home/droidian/OpenBot/Shared/meme-games/$id" "$GAMES/$id"
done

# 짧은 미니게임은 원본 폴더 이름과 게임 id가 같습니다
for id in reaction-f1 bunsik-merge perfect-circle elevator-close wallet-mines battery-1pct mosquito-slap gimbap-slice cup-noodle-water call-bell-timing ac-war ddakji-flip \
  color-eye-test bus-stop-bell egg-fry-timing crosswalk-sprint parcel-unbox lunch-pinball red-light-k watermelon-seed coin-flick salary-2048 bungeo-sort korean-speed-type \
  alkkagi-duel arcade-hoop balloon-dart bill-insert bottle-flip cafeteria-snake cake-divide chopstick-split choseong-quiz coin-spin coin-tower cup-stacking \
  dart-bullseye domino-chain dumpling-flip exact-slider fridge-pack gonggi-master honk-timing hotteok-press idiom-blank jegi-kick jump-rope-double mart-exact-price \
  memory-maze monday-breaker noodle-lift number-memory paper-plane reverse-arrow rhythm-bpm rps-lose sandcastle-guard screen-film soda-can-open speed-1to25 \
  straight-line subway-balance sushi-stack three-min-sense tiptoe-snack toothpaste-squeeze tuho-arrow typo-cancel umbrella-wind watermelon-cut yasik-memory yogurt-lid; do
  copy_game "/home/droidian/OpenBot/Shared/meme-games/$id" "$GAMES/$id"
done

# 12월 28일 추가분 (원본 폴더 이름 = 게임 id)
for id in apartment-water aquarium-route barcode-scan bike-repair blind-angle boiled-egg-peel bubble-wrap car-wash \
  cinema-manager clock-stop coin-slot comic-rental dinner-split doorlock-code duvet-cover earphone-untangle \
  egg-carton fan-aim film-roll floor-cancel frame-workshop grain-mill group-chat-reply hanger-untangle \
  harbor-crane hardware-store herb-clinic ice-cup-pour instrument-shop jewelry-bench karaoke-remote k-dialect-quiz \
  keyring-match kimchi-lid k-proverb-quiz k-spelling-quiz label-erase leather-atelier library-sorter microwave-stop \
  milk-carton morning-alarm mosquito-coil neighborhood-pharmacy night-market office-slang-quiz optician-shop origami-fold \
  pager-buzz paper-jam pencil-sharpen pet-grooming photo-studio pill-pop plate-slide post-office \
  pottery-studio power-strip print-shop produce-bag rainy-clothesline ramen-packet recycle-sort remote-battery \
  ricecake-shop sauce-bottle self-gas-pump shoelace-tie shoe-repair shower-temp snack-bag-open sock-match \
  spot-diff-han stamp-carver stapler-punch stationery-shop sticker-smooth stove-flame straw-unwrap subway-driver \
  tailor-shop tangerine-peel tape-peel thread-needle tissue-pull toast-catch traffic-conductor transit-card-tag \
  tray-scoop triangle-kimbap under-sofa usb-plug-in vending-shake watchmaker-shop woodshop-craft zipper-rescue; do
  copy_game "/home/droidian/OpenBot/Shared/meme-games/$id" "$GAMES/$id"
done

# 게임 원본에 남아 있는 배포 주소 자리표시(SITE_URL)를 실제 주소로 바꿉니다
for page in "$GAMES"/*/index.html; do
  sed -i "s#SITE_URL#https://memezip.me/games/$(basename "$(dirname "$page")")#g" "$page"
done

# WAFlash 클래식 플래시 44종(.swf)을 복사하고 Ruffle 래퍼·기록 파일을 갱신합니다
node "$ROOT/tools/sync-waflash.mjs"

# 공유 이미지 주소와 포털 표기를 복사본에만 반영합니다
node "$ROOT/tools/patch-games.mjs"

# 홈, 플레이어, 안내 페이지, sitemap.xml 을 다시 만듭니다
node "$ROOT/tools/build.mjs"

# 게임 안의 그림·JS·CSS 주소에 ?v=내용해시를 붙여 Cloudflare 캐시에 옛 파일이 남지 않게 합니다
node "$ROOT/tools/bust.mjs"
