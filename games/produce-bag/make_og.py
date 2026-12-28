from PIL import Image, ImageDraw, ImageFont
W,H=1200,630
im=Image.new('RGB',(W,H),'#173b2c'); d=ImageDraw.Draw(im,'RGBA')
F=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',s,index=1)
# 봉투
d.polygon([(800,120),(1100,120),(1125,330),(1085,560),(815,560),(775,330)],fill=(240,255,248,75),outline=(255,255,255,220),width=4)
d.ellipse((800,85,1100,155),fill=(8,40,28,220),outline=(255,255,255,230),width=4)
for x,y in [(840,230),(1010,200),(900,330),(1040,390),(860,440),(960,480)]:
    d.line([(x,y),(x+20,y+30),(x+6,y+70)],fill=(255,255,255,90),width=3)
for dx,a in [(-40,1),(40,-1)]:
    f=Image.new('RGBA',(90,220),(0,0,0,0)); g=ImageDraw.Draw(f)
    g.rounded_rectangle((15,0,75,220),30,fill='#f2bd96'); g.ellipse((28,14,62,56),fill='#82d7ff')
    f=f.rotate(-28*a,expand=True,resample=Image.BICUBIC); im.paste(f,(int(950+dx-f.width/2),110),f)
d.text((70,90),'채소 코너의 최종 보스',font=F(36),fill='#ffd84d')
d.text((70,165),'마트 비닐봉투',font=F(82),fill='white')
d.text((70,275),'손가락으로',font=F(82),fill='white')
d.text((70,385),'비벼 열기',font=F(82),fill='#ffd84d')
d.text((70,530),'45초 안에 7장, 찢지 않고 열 수 있어?',font=F(32),fill='#cfe8dc')
im.save('og.png')
print(im.size)
