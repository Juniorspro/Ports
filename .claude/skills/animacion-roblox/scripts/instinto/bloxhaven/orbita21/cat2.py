"""cat2.py salida modo id|palabra… : lámina de miniaturas. modo ids: por número · ropa: camisas y pantalones clásicos de cualquiera · pelo: pelo hecho por Roblox"""
import sys,json,urllib.request as u,urllib.parse as q,io,concurrent.futures as cf
from PIL import Image,ImageDraw
H={'User-Agent':'Mozilla/5.0'}
def b(x): return u.urlopen(u.Request(x,headers=H),timeout=25).read()
out,modo=sys.argv[1:3]; L=[]
def bus(k):
    try:
        if modo=='ids': d=json.loads(b(f'https://thumbnails.roblox.com/v1/assets?size=150x150&format=Png&assetIds={k}')); return [(int(k),k,'')]
        z=dict(Keyword=k,Limit=30); z.update(dict(Category=3,Subcategory=56 if 'pant' not in k else 57) if modo=='ropa' else dict(AssetTypeIds=41,CreatorTargetId=1,CreatorType='User') if modo=='pelo' else dict(Category=11))
        d=json.loads(b('https://catalog.roblox.com/v1/search/items/details?'+q.urlencode(z))); return [(x['id'],x['name'],x.get('creatorName')) for x in d.get('data',[])[:15] if x.get('itemType')=='Asset']
    except Exception as e: print(k,e); return []
with cf.ThreadPoolExecutor(6) as ex:
    for r in ex.map(bus,sys.argv[3:]): L+=[x for x in r if x[0] not in [z[0] for z in L]]
    T={}
    for i in range(0,len(L),50):
        for z in json.loads(b('https://thumbnails.roblox.com/v1/assets?size=150x150&format=Png&assetIds='+','.join(str(x[0]) for x in L[i:i+50])))['data']: T[z['targetId']]=z.get('imageUrl')
    I=list(ex.map(lambda x:b(T[x[0]]) if T.get(x[0]) else None,L))
W=9; R=-(-len(L)//W); S=Image.new('RGB',(W*156,R*176),(236,236,240)); D=ImageDraw.Draw(S)
for i,(a,n,t) in enumerate(L):
    x,y=i%W*156,i//W*176
    if I[i]: im=Image.open(io.BytesIO(I[i])).convert('RGBA'); S.paste(im,(x+3,y),im)
    D.text((x+4,y+150),f'{a} {str(t)[:10]}',fill=(0,0,0)); D.text((x+4,y+161),n[:25].encode('latin1','ignore').decode('latin1'),fill=(60,60,60))
S.save(out,quality=88); print(len(L))
