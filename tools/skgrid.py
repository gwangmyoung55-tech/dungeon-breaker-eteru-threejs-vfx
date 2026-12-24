# 스킬 시험 그림 모으기: python3 skgrid.py <그림폴더> <나올그림> <시각,..> <갈래-스킬> ... — 가운데만 잘라 보여 줘요 (줄 = 스킬)
import sys
from PIL import Image,ImageDraw
D,o,T=sys.argv[1:4];T=T.split(',');A=sys.argv[4:];w,h=330,200
S=Image.new('RGB',(w*len(T),h*len(A)));d=ImageDraw.Draw(S)
for j,a in enumerate(A):
  for i,t in enumerate(T):
    try:m=Image.open(f'{D}/{a}_{t}.png').convert('RGB')
    except FileNotFoundError:continue
    k=m.width/960;S.paste(m.crop([int(v*k) for v in (225,95,885,495)]).resize((w,h)),(i*w,j*h));d.text((i*w+4,j*h+4),f'{a} {t}',fill='white')
S.save(o)
