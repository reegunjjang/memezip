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
