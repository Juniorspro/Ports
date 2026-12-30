import json,re
d=json.load(open('o13/dib2/ids.json')); print(len(d)); p='o13/gojo/Ids.luau'; s=open(p).read()
SOLO=['gj_brasas','gj_lava','gj_cosmos','gj_nublado','gj_rama','gj_manchaA','gj_manchaB','gj_manchaC','gj_hoyo']
for k in SOLO: s=re.sub(rf'\t{k} = \d+,\n','',s)
for k,v in sorted(d.items()):
    if k in SOLO: continue
    if re.search(rf'\b{k} = ',s): s=re.sub(rf'\b{k} = \d+',f'{k} = {v[0]}',s); continue
    s=s.rstrip()[:-1]+f'	{k} = {v[0]},\n}}\n'
open(p,'w').write(s); f='po/libres.json'; L=json.load(open(f)); L+=[str(v[0]) for v in d.values() if str(v[0]) not in L]; json.dump(L,open(f,'w')); print(s.count('gj_'))
