# maketrial.py: 비공개 시험판(고르기 버튼 · 예전/새 효과 비교)을 trialpack/에 만들어요. python3 tools/maketrial.py [boss|skill]
import os,shutil,subprocess,sys
K={'boss':('trialboss.js','보스 새 효과 시험판'),'skill':('trialskill.js','스킬 새 효과 시험판')}.get((sys.argv+[''])[1],('trial.js','각성기 새 효과 시험판'))
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));T=R+'/trial';shutil.rmtree(T,ignore_errors=True);os.makedirs(T)
for f in ('js','img','fonts'): shutil.copytree(f'{R}/{f}',f'{T}/{f}')
for f in os.listdir(R):
  if f=='index.html' or f.startswith(('NOTICE','LICENSE-')): shutil.copy(f'{R}/{f}',T)
shutil.copy(R+'/tools/'+K[0],T+'/js/trial.js')
def ed(p,a,b):
  s=open(p,encoding='utf8').read();assert s.count(a)==1,a;open(p,'w',encoding='utf8').write(s.replace(a,b))
ed(T+'/js/etefx.js',"const eteOk = k => !!ETE[k] &&","const eteOk = k => !(typeof TRIAL !== 'undefined' && TRIAL.old) && !!ETE[k] &&")
a='<script src="js/main.js"></script>';ed(T+'/index.html',a,a+'\n<script src="js/trial.js"></script>')
ed(T+'/index.html','<title>던전 브레이커</title>',f'<title>{K[1]}</title>')
subprocess.run(['python3',R+'/tools/pack.py',T,R+'/trialpack'],check=True)
