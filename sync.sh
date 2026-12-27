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
  pcbang-tycoon parking-master tteokbokki-cart last-train-run ticketing-war coin-karaoke; do
  copy_game "/home/droidian/OpenBot/Shared/meme-games/$id" "$GAMES/$id"
done

# 짧은 미니게임은 원본 폴더 이름과 게임 id가 같습니다
for id in reaction-f1 bunsik-merge perfect-circle elevator-close wallet-mines battery-1pct mosquito-slap gimbap-slice cup-noodle-water call-bell-timing ac-war ddakji-flip \
  color-eye-test bus-stop-bell egg-fry-timing crosswalk-sprint parcel-unbox lunch-pinball red-light-k watermelon-seed coin-flick salary-2048 bungeo-sort korean-speed-type; do
  copy_game "/home/droidian/OpenBot/Shared/meme-games/$id" "$GAMES/$id"
done

# 게임 원본에 남아 있는 배포 주소 자리표시(SITE_URL)를 실제 주소로 바꿉니다
for page in "$GAMES"/*/index.html; do
  sed -i "s#SITE_URL#https://memezip.me/games/$(basename "$(dirname "$page")")#g" "$page"
done

# 공유 이미지 주소와 포털 표기를 복사본에만 반영합니다
node "$ROOT/tools/patch-games.mjs"

# 홈, 플레이어, 안내 페이지, sitemap.xml 을 다시 만듭니다
node "$ROOT/tools/build.mjs"
