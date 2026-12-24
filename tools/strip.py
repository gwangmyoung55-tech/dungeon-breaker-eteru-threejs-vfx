import sys,glob,os
from PIL import Image,ImageDraw
d,job,out,w=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]) if len(sys.argv)>4 else 480
fs=sorted(glob.glob(f'{d}/{job}_*.png'),key=lambda f:float(os.path.basename(f)[len(job)+1:-4]))
if len(sys.argv)>5: fs=[f for f in fs if os.path.basename(f)[len(job)+1:-4] in sys.argv[5].split(',')]
ims=[Image.open(f).convert('RGB') for f in fs];h=int(ims[0].height*w/ims[0].width);c=4
S=Image.new('RGB',(w*c,h*((len(ims)+c-1)//c)))
for i,(f,m) in enumerate(zip(fs,ims)):
  m=m.resize((w,h));ImageDraw.Draw(m).text((5,5),os.path.basename(f),fill='white');S.paste(m,(i%c*w,i//c*h))
S.save(out)
