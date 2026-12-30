import json,urllib.request,urllib.parse,concurrent.futures as cf,time,os,subprocess,sys
B='https://apis.roblox.com/toolbox-service/v1/'
def g(u):
    for i in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'curl/8'}),timeout=12))
        except Exception as e: time.sleep(2+2*i if '429' in str(e) else .5)
    return {}
Q=json.load(open(sys.argv[1]))
def cand(q):
    ids=[]; c=""
    for _ in range(4):
        d=g(B+"marketplace/3?keyword=%s&limit=30%s"%(urllib.parse.quote(q),"&cursor="+urllib.parse.quote(c) if c else "")); ids+=[x["id"] for x in d.get("data",[])]; c=d.get("nextPageCursor")
        if not c or sum(1836000000<=i<=1850000000 or 9038000000<=i<=9130000000 for i in ids)>=14: break
    ids=[i for i in ids if 1836000000<=i<=1850000000 or 9038000000<=i<=9130000000]; out=[]
    if ids:
        d=g(B+'items/details?assetIds='+','.join(map(str,ids)))
        for x in d.get('data',[]):
            if x.get('creator',{}).get('id') in (1,7462895450) or 'APM' in str(x.get('creator',{}).get('name')): a=x['asset']; out.append([a['id'],a['name'][:64],a.get('duration') or 0])
    return out
L=[(k,q) for k,v in Q.items() for q in v['q']]
with cf.ThreadPoolExecutor(4) as ex: R=list(ex.map(lambda t:cand(t[1]),L))
o={}
for (k,q),r in zip(L,R):
    d0,d1=Q[k].get('d',[0,6]); n=0
    for a in r:
        if d0<=a[2]<=d1 and n<Q[k].get('n',5) and all(a[0]!=b[0] for b in o.get(k,[])): o.setdefault(k,[]).append(a); n+=1
json.dump(o,open(sys.argv[2],'w'),ensure_ascii=False)
def baja(i):
    f=f'lib/{i}.ogg'
    if not os.path.exists(f) or os.path.getsize(f)<500: subprocess.run(['curl','-sL','-m','40','-A','curl/8','-o',f,f'https://assetdelivery.roblox.com/v1/asset/?id={i}'])
    return os.path.getsize(f) if os.path.exists(f) else 0
I=sorted({a[0] for v in o.values() for a in v})
with cf.ThreadPoolExecutor(6) as ex: S=list(ex.map(baja,I))
print(len(L),'busquedas',len(I),'sonidos', sum(s<500 for s in S),'fallidos'); print({k:len(v) for k,v in o.items()})
