# pack.py <게임폴더> <출력폴더>: 시험판을 올리기 쉽게 js는 하나로, 그림은 꾸러미 몇 개로 묶어요 (공개판에는 쓰지 않아요)
import sys,os,re,base64,json,shutil
src,out=sys.argv[1:3]; shutil.rmtree(out,ignore_errors=True); os.makedirs(out)
M={'png':'image/png','webp':'image/webp','jpg':'image/jpeg','jpeg':'image/jpeg','gif':'image/gif','svg':'image/svg+xml'}
packs=[[]];size=0
for d,_,fs in sorted(os.walk(src+'/img')):
  for f in sorted(fs):
    p=os.path.join(d,f);e=f.rsplit('.',1)[-1]
    if e not in M: continue
    b=f'data:{M[e]};base64,'+base64.b64encode(open(p,'rb').read()).decode()
    if size+len(b)>12e6: packs.append([]);size=0
    packs[-1].append((os.path.relpath(p,src),b));size+=len(b)
for i,L in enumerate(packs): open(f'{out}/pack{i}.js','w').write('window.PACK=Object.assign(window.PACK||{},'+json.dumps(dict(L))+');')
h=open(src+'/index.html').read()
js=re.findall(r'<script src="(js/[^"]+)"></script>',h); first=True
def one(m):
  global first
  if not first: return ''
  first=False
  return ''.join(f'<script src="pack{i}.js"></script>\n' for i in range(len(packs)))+'<script src="patch.js"></script>\n'+''.join(f'<script src="{j}"></script>\n' for j in js) if len(js)<0 else ''.join(f'<script src="pack{i}.js"></script>\n' for i in range(len(packs)))+'<script src="patch.js"></script>\n<script src="all.js"></script>'
h=re.sub(r'<script src="js/[^"]+"></script>',one,h); open(out+'/index.html','w').write(h)
open(out+'/patch.js','w').write("{const d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{...d,set(v){d.set.call(this,PACK[String(v).split('?')[0]]||v)}})}\n")
open(out+'/all.js','w').write('\n;\n'.join(open(f'{src}/{j}').read() for j in js))
for f in os.listdir(src):
  if f.startswith(('NOTICE','LICENSE')): shutil.copy(f'{src}/{f}',out)
if os.path.isdir(src+'/fonts'): shutil.copytree(src+'/fonts',out+'/fonts')
