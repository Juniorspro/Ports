import sys,os; S='/tmp/claude-0/s/948791003206/scratchpad/'; os.chdir(S); sys.path.insert(0,S+'o21'); from vig import vigente
v=vigente(); w=int(sys.argv[1])
for a in sys.argv[2:]:
    p,r=a.split(':'); r=r.split(',')
    for b in sorted(v):
        n=b[:-5] if b.endswith('.luau') else b
        if n.endswith(p):
            s=open(v[b]).read().split('\n'); print('##',v[b].replace(S,''),len(s))
            for q in r:
                x,_,y=q.partition('-'); 
                for k in range(int(x),int(y or x)+1):
                    if k<=len(s): print(k,s[k-1][:w])
