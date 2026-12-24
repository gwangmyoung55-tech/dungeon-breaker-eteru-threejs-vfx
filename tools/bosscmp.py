# 보스 시험 비교: python3 bosscmp.py <원본 기록폴더> <새 기록폴더> — 체력 · 자리 · 난수 흐름이 똑같은지
import sys,json,glob
A,B=[{k:v for f in glob.glob(d+'/trace*.json') for k,v in json.load(open(f)).items()} for d in sys.argv[1:3]]
D=[k for k in A if A[k]!=B.get(k)];print(len(A),'가지 중 다른 것',len(D),D[:8]);sys.exit(bool(D) or len(A)!=len(B))
