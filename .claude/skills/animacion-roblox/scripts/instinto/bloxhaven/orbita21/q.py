import sys,re; sys.path.insert(0,'/tmp/claude-0/s/948791003206/scratchpad/o21')
from vig import vigente
d=vigente(); pat=re.compile(sys.argv[2]); w=int(sys.argv[3]) if len(sys.argv)>3 else 160
for b in sorted(d):
    if re.fullmatch(r'(.*__)?(%s)\.luau'%sys.argv[1],b):
        for i,l in enumerate(open(d[b],errors='ignore').read().split('\n'),1):
            for m in pat.finditer(l):
                a=max(0,m.start()-w//2); print(b[-30:-5].split('__')[-1],i,'…'+l[a:m.end()+w//2].strip())
