"""desde S/nube: python3 ../ui3/sube.py  → sube dibujos y mallas del instinto; ids en ui3/ids.json"""
import sys,os,json,glob,struct,hashlib,time,requests,re,numpy as np; sys.path.insert(0,'.'); from concurrent.futures import ThreadPoolExecutor
from pimg import sube; from nube import *; D='../ui3/'; J=D+'ids.json'; I=json.load(open(J)) if os.path.exists(J) else {}
h=lambda f:hashlib.sha1(open(f,'rb').read()).hexdigest()[:10]
def img(f):
    if 'lengua' in f: return
    k=os.path.basename(f).split('.')[0]; s=h(f)
    if I.get(k,[0,0])[1]==s: return
    for _ in range(4):
        i,r=sube(f,'instinto '+k)
        if i: I[k]=[int(i),s]; print(k,i); return
        print(k,r.status_code,r.text[:120]); time.sleep(5)
with ThreadPoolExecutor(5) as e: list(e.map(img,sorted(glob.glob(D+'arte/*')+glob.glob(D+'arte_n/*'))))
json.dump(I,open(J,'w'))
Q=[f for f in sorted(glob.glob(D+'malla/*.npz')) if I.get('m_'+os.path.basename(f)[:-4],[0,0])[1]!=h(f)]; bl=b''; ix=[]
for f in Q: z=np.load(f); ix.append([os.path.basename(f)[:-4],len(bl),len(z['p']),len(z['i'])]); bl+=z['p'].astype('<f4').tobytes()+z['n'].astype('<f4').tobytes()+z['u'].astype('<f4').tobytes()+z['i'].astype('<u4').tobytes()
if Q:
    USU=int(re.search(r'USU=\d+,\d+,(\d+)',open('../puesto/pagina.py').read())[1]); C=json.dumps(dict(L=ix,usu=USU)).encode(); C+=b' '*((-len(C))%4); z=struct.pack('<I',len(C))+C+bl
    r=requests.post(f'{B}universes/{U}/luau-execution-session-task-binary-inputs',headers=H,json={'size':len(z)},timeout=60); j=r.json(); requests.put(j['uploadUri'],data=z,headers={'Content-Type':'application/octet-stream'},timeout=200)
    src='''local ent=({...})[1].BinaryInput; local HS,AS=game:GetService("HttpService"),game:GetService("AssetService"); local n0=buffer.readu32(ent,0); local J=HS:JSONDecode(buffer.readstring(ent,4,n0)); local b0=4+n0; local f=buffer.readf32; local ids,mal={},{}
for _,q in J.L do local o=b0+q[2]; local nv,nt=q[3],q[4]; local m=AS:CreateEditableMesh(); local P,N,W={},{},{}; local on,ou,oi=o+nv*12,o+nv*24,o+nv*32
for k=0,nv-1 do P[k]=m:AddVertex(Vector3.new(f(ent,o+k*12),f(ent,o+k*12+4),f(ent,o+k*12+8))); N[k]=m:AddNormal(Vector3.new(f(ent,on+k*12),f(ent,on+k*12+4),f(ent,on+k*12+8))); W[k]=m:AddUV(Vector2.new(f(ent,ou+k*8),f(ent,ou+k*8+4))) end
for k=0,nt-1 do local a,b,c=buffer.readu32(ent,oi+k*12),buffer.readu32(ent,oi+k*12+4),buffer.readu32(ent,oi+k*12+8); local ok,t=pcall(function() return m:AddTriangle(P[a],P[b],P[c]) end); if ok and t then m:SetFaceNormals(t,{N[a],N[b],N[c]}); m:SetFaceUVs(t,{W[a],W[b],W[c]}) end end
for _=1,20 do local ok,r,id=pcall(function() return AS:CreateAssetAsync(m,Enum.AssetType.Mesh,{Name="instinto "..q[1],Description="Bloxhaven Heroes",CreatorId=J.usu,CreatorType=Enum.AssetCreatorType.User}) end); if ok and r==Enum.CreateAssetResult.Success then ids[q[1]]=id break end; mal[q[1]]=tostring(r); task.wait(1) end; m:Destroy() end
return {ids=ids,mal=mal}'''
    p=tira(src,seg=280,entrada=j['path']); q=espera(p,300,3); o=((q.get('output') or {}).get('results') or [{}])[0]; print(q.get('state'),str(q.get('error'))[:300],o)
    for f in Q:
        k=os.path.basename(f)[:-4]
        if o.get('ids',{}).get(k): I['m_'+k]=[int(o['ids'][k]),h(f)]
json.dump(I,open(J,'w')); print(len(I),'listos')
