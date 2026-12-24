# 보스 시험 그림 모으기: python3 bossgrid.py <그림폴더> <나올그림> <시각,시각..> <보스-기술> ...   (줄 = 기술, 칸 = 시각)
import sys
from PIL import Image,ImageDraw
D,o,T=sys.argv[1:4];T=T.split(',');A=sys.argv[4:];w,h=400,250
S=Image.new('RGB',(w*len(T),h*len(A)));d=ImageDraw.Draw(S)
for j,a in enumerate(A):
  for i,t in enumerate(T):
    try:m=Image.open(f'{D}/{a}_{t}.png').convert('RGB').resize((w,h))
    except FileNotFoundError:continue
    S.paste(m,(i*w,j*h));d.text((i*w+4,j*h+36),f'{a} {t}',fill='white')
S.save(o)
