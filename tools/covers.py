#!/usr/bin/env python3
"""카드 표지(thumbs/<id>.webp, 720x378) 만들기: 왼쪽은 큰 제목, 오른쪽은 실제 플레이 화면.
사용: python3 -I tools/covers.py <캡처 폴더> [id ...]
캡처 폴더에는 420x640(1.5배, 630x960) 휴대폰 화면 cap-<id>.png 를 둡니다. 게임 목록은 assets/catalog.js 를 읽습니다."""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.expanduser('~/.local/share/fonts/pretendard/')
W, H, SHOT = 720, 378, 372
INK = (22, 32, 58)
# 분류별 바탕색 (밝은 색에 짙은 글자: 작은 화면에서도 읽힙니다)
COLOR = {'quiz': (255, 208, 46), 'timing': (255, 138, 122), 'life': (110, 220, 186), 'brain': (190, 178, 255),
         'play': (128, 198, 255), 'rush': (255, 170, 84), 'action': (255, 138, 122), 'cook': (255, 188, 92), 'casual': (255, 168, 208)}
# 화면에서 오려 낼 위쪽 위치(0~1). 기본값으로 놀이판이 잘리는 게임만 적습니다
TOP = {'bunsik-merge': 1.0}
DEFAULT_TOP = .5

def font(size, weight='Black'):
    return ImageFont.truetype(f'{FONTS}Pretendard-{weight}.ttf', size)

def wrap(title, f, width):
    lines = []
    for word in title.split():
        if lines and f.getlength(lines[-1] + ' ' + word) <= width: lines[-1] += ' ' + word
        else: lines.append(word)
    return lines

def fit(title, width, height):
    for size in range(84, 39, -2):
        f = font(size); lines = wrap(title, f, width)
        if len(lines) <= 3 and len(lines) * size * 1.14 <= height and all(f.getlength(l) <= width for l in lines):
            # 줄 수가 적어도 글자가 충분히 크면 그대로 씁니다
            return f, lines, size
    f = font(40); return f, wrap(title, f, width), 40

def cover(g, src):
    shot = Image.open(src).convert('RGB')
    sw, sh = shot.size
    ch = round(sw * H / SHOT)
    top = round((sh - ch) * TOP.get(g['id'], DEFAULT_TOP))
    out = Image.new('RGB', (W, H), COLOR[g.get('sub') or g['category']])
    out.paste(shot.crop((0, top, sw, top + ch)).resize((SHOT, H), Image.LANCZOS), (W - SHOT, 0))
    d = ImageDraw.Draw(out)
    d.rectangle((W - SHOT - 6, 0, W - SHOT - 1, H), fill=INK)
    left = W - SHOT - 6
    label = g['categoryLabel']; lf = font(28, 'ExtraBold')
    d.rounded_rectangle((24, 24, 24 + lf.getlength(label) + 28, 72), 8, fill=INK)
    d.text((38, 48), label, font=lf, fill=(255, 255, 255), anchor='lm')
    f, lines, size = fit(g['short'], left - 44, 250)
    y = 90 + (264 - len(lines) * size * 1.14) / 2
    for line in lines:
        d.text((24, y + size * .57), line, font=f, fill=INK, anchor='lm'); y += size * 1.14
    return out

games = {g['id']: g for g in json.loads(open(f'{ROOT}/assets/catalog.js').read().split('window.MEMEZIP_GAMES=', 1)[1].rstrip().rstrip(';'))}
src = sys.argv[1]
ids = sys.argv[2:] or [f[4:-4] for f in sorted(os.listdir(src)) if f.startswith('cap-') and f.endswith('.png')]
for i in ids:
    cover(games[i], f'{src}/cap-{i}.png').save(f'{ROOT}/thumbs/{i}.webp', 'WEBP', quality=82, method=6)
print(len(ids), 'covers')
