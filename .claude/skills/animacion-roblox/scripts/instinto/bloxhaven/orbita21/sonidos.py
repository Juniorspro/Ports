import json,urllib.request,urllib.parse,sys,ssl
B='https://apis.roblox.com/toolbox-service/v1/'
def g(u):
    try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20))
    except Exception as e: return {'err':str(e)[:80]}
for k in sys.argv[1:]:
    ids=[]
    for c in ('&creatorTargetId=1&creatorType=1',''):
        r=g(B+'marketplace/3?limit=14&keyword='+urllib.parse.quote(k)+c); ids+=[str(d['id']) for d in r.get('data',[])]
    d=g(B+'items/details?assetIds='+','.join(ids[:28])) if ids else {}
    print('==',k,d.get('err',''))
    for x in d.get('data',[]):
        a=x['asset']; c=x['creator']; print('  ',a['id'],a['name'][:46],'|',a.get('duration'),'s |',c['name'][:16],c.get('isVerifiedCreator'),'|',a.get('hasScripts'),x.get('asset',{}).get('audioDetails',{}).get('audioType') if x.get('asset',{}).get('audioDetails') else '')
