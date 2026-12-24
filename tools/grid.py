# grid.py <폴더> <직업> <출력> <시간들> [칸수]: 시간 순서대로 한 장에
import sys
from PIL import Image
d,j,o,T=sys.argv[1:5];n=int(sys.argv[5]) if len(sys.argv)>5 else 5;T=T.split(',');w,h=384,216
Z=Image.new('RGB',(n*w,-(-len(T)//n)*h))
for i,t in enumerate(T): Z.paste(Image.open(f'{d}/{j}_{t}.png').convert('RGB').resize((w,h)),(i%n*w,i//n*h))
Z.save(o)
