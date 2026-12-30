import json,urllib.request,urllib.parse,time,concurrent.futures as cf
B='https://apis.roblox.com/toolbox-service/v1/'
def g(u):
    for i in range(4):
        try: return json.load(urllib.request.urlopen(u,timeout=12))
        except Exception as e:
            if '429' in str(e): time.sleep(2+2*i)
            else: time.sleep(.5)
    return {}
Q=['aura loop','fire roar loop','flame loop','flamethrower','furnace roar','rocket engine rumble','jet engine roar','fireball','energy hum','electric arc','tesla coil','electricity buzz','wind howl strong','torch flame','gas burner','plasma','force field','power up charge','magic loop','blast furnace','large fire','afterburner','rumble low','sci fi energy']
def bus(q):
    r=g(B+'marketplace/3?limit=30&keyword='+urllib.parse.quote(q)+'&includeOnlyVerifiedCreators=true'); return q,[x['id'] for x in r.get('data',[])]
R={}
with cf.ThreadPoolExecutor(4) as p:
    for q,l in p.map(bus,Q): R[q]=l
ids=sorted({i for l in R.values() for i in l}); D={}
def det(L): return g(B+'items/details?assetIds='+','.join(map(str,L))).get('data',[])
with cf.ThreadPoolExecutor(3) as p:
    for l in p.map(det,[ids[i:i+30] for i in range(0,len(ids),30)]):
        for x in l: a=x['asset']; D[a['id']]=(a['name'],a.get('duration'),x['creator']['name'])
json.dump({'R':R,'D':D},open('lib.json','w')); print(len(ids),len(D))
for q,l in R.items():
    print('##',q); 
    for i in l:
        d=D.get(i)
        if d and d[2] in('ProSoundEffects','Roblox') and (d[1] or 0)>=4: print('  ',i,d[1],d[0][:60])
