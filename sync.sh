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
    find "$dst" -maxdepth 2 \( -name '*.zip' -o -name 'QA*' -o -name '*.log' -o -name 'verify.cjs' -o -name '.*' \) -exec rm -rf {} + 2>/dev/null || true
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

# 게임 원본에 남아 있는 배포 주소 자리표시(SITE_URL)를 실제 주소로 바꿉니다
for page in "$GAMES"/*/index.html; do
  sed -i "s#SITE_URL#https://memezip.me/games/$(basename "$(dirname "$page")")#g" "$page"
done

# 홈, 플레이어, 안내 페이지, sitemap.xml 을 다시 만듭니다
node "$ROOT/tools/build.mjs"
