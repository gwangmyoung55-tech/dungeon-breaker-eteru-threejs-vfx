import sys,json,glob
def L(d): r={}; [r.update(json.load(open(f))) for f in glob.glob(d+'/**/hp.json',recursive=True)]; return r
a,b=L(sys.argv[1]),L(sys.argv[2])
for k in a: print(k,len(a[k]),len(b[k]),'같음' if a[k]==b[k] else '다름',a[k][-1])
