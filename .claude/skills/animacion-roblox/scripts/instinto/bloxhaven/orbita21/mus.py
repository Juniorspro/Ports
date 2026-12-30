import sys; sys.argv=[sys.argv[0]]+sys.argv[1:]
import json,urllib.request,urllib.parse
B='https://apis.roblox.com/toolbox-service/v1/'
def g(u):
    try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20))
    except Exception as e: return {'err':str(e)[:80]}
for k in sys.argv[1:]:
    r=g(B+'marketplace/3?limit=30&minDuration=20&maxDuration=240&keyword=%s'%urllib.parse.quote(k)); ids=[str(d['id']) for d in r.get('data',[])]
    d=g(B+'items/details?assetIds='+','.join(ids[:30])) if ids else {}
    print('==',k)
    for x in d.get('data',[]):
        a=x['asset']; c=x['creator']
        if c['name'] in('APMOfficial','ProSoundEffects','Roblox','DistrokidOfficial','MonstercatOfficial'): print('  ',a['id'],a['name'][:50],a.get('duration'),c['name'],a.get('audioDetails',{}).get('audioType'),str(a.get('audioDetails',{}).get('artist'))[:22],str(a.get('audioDetails',{}).get('musicGenre'))[:20])
