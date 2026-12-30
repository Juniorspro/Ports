import json,urllib.request,urllib.parse,sys
from concurrent.futures import ThreadPoolExecutor as T
B='https://apis.roblox.com/toolbox-service/v1/'
def g(u):
    try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20))
    except Exception as e: return {'err':str(e)[:80]}
c=g(B+'items/details?assetIds=9120675895')['data'][0]['creator']; CI,CT=c['id'],c['type']
def f(k):
    r=g(B+'marketplace/3?limit=12&keyword=%s&creatorTargetId=%s&creatorType=%s'%(urllib.parse.quote(k),CI,CT)); ids=[str(d['id']) for d in r.get('data',[])]
    d=g(B+'items/details?assetIds='+','.join(ids)) if ids else {}
    return k,r.get('totalResults'),[(x['asset']['id'],x['asset']['name'][:62],x['asset'].get('duration')) for x in d.get('data',[])]
print(CI,CT)
with T(5) as p:
    for k,n,l in p.map(f,sys.argv[1:]):
        print('==',k,n)
        for a in l: print('  ',*a)
