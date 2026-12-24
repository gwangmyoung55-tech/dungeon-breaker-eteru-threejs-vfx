# 뽑은 그림 → 도트 시트(img/ete) + js/etefx.js에 넣을 표. python3 etesheet.py <rgba폴더> <img/ete>
import sys,os,json
from PIL import Image,ImageEnhance,ImageChops,ImageDraw,ImageFilter
src,out=sys.argv[1:3];os.makedirs(out,exist_ok=True);L=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'etebake.json')));T={}
LV=[0]*22+[60]*34+[120]*44+[190]*60+[255]*96   # 투명도 다섯 단계 (번진 빛이 띠로 보이게)
only=sys.argv[3].split(',') if len(sys.argv)>3 else None   # 셋째 값: 이 이름들만
for k,q in L.items():
  if only and k not in only: continue
  p,n=q['px'],q['n'];b=open(f'{src}/{k}.rgba','rb').read();N=(2*p)**2*4;F=[]
  for i in range(n):
    m=Image.frombytes('RGBA',(2*p,2*p),b[i*N:(i+1)*N]).convert('RGBa').resize((p,p),Image.BOX).convert('RGBA')
    a=m.getchannel('A');m=ImageEnhance.Color(m.convert('RGB')).enhance(q.get('sat',1))
    if q.get('edge'):   # 칸 가장자리에서 빛무리가 네모로 잘리지 않게
      e=Image.new('L',(p,p));ImageDraw.Draw(e).ellipse((p*.07,p*.07,p*.93,p*.93),fill=255);a=ImageChops.multiply(a,e.filter(ImageFilter.GaussianBlur(p*.035)))
    r,g,bl=m.split();r,g,bl=[c.point(lambda v:min(255,round(v/24)*24+(7 if v>240 else 0))) for c in (r,g,bl)];a=a.point(LV);m=Image.merge('RGBA',(r,g,bl,a))
    z=Image.new('RGBA',m.size);z.paste(m,(0,0),a.point(lambda v:255 if v else 0));F.append(z)
  bb=[f.getbbox() for f in F if f.getbbox()];x0,y0=min(q[0] for q in bb),min(q[1] for q in bb);x1,y1=max(q[2] for q in bb),max(q[3] for q in bb)
  w,h=x1-x0,y1-y0;c=5;S=Image.new('RGBA',(w*c,h*(-(-n//c))))
  for i,f in enumerate(F):S.paste(f.crop((x0,y0,x1,y1)),(i%c*w,i//c*h))
  S=S.quantize(q.get('pal',64),method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE);S.save(f'{out}/{k}.png',optimize=True)
  T[k]=dict(w=w,h=h,n=n,cols=c,x0=p//2-x0,y0=p//2-y0);print(k,T[k],os.path.getsize(f'{out}/{k}.png')//1024,'KB')
