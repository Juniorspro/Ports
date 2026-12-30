"""empaca.py <carpeta con c_*.pkl> : pasa las animaciones cocinadas al formato chico del visor (web/clips/*.bin) y arma web/clips.json con los textos del índice.
Cada cuadro de cada cuerpo son 6 bloques de 8 enteros de 16 bits: giro (4), posición (3) y largo. Con cámara, 8 más por cuadro. Con arma, 7 más."""
import sys,os,re,json,glob,pickle,unicodedata; import numpy as np
from scipy.spatial.transform import Rotation as Ro
W=os.path.dirname(os.path.abspath(__file__)); AN=W+'/../skills/animacion-vfx-roblox/animaciones/'; T=open(AN+'README.md',encoding='utf8').read()
TX={}; G=[]; h2=h3=''
slug=lambda s: re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()).strip('-')
NUE={'b':'Combo de brazos','l':'Combo de piernas','g':'Guardia','p':'Pasadas con la cabeza baja'}; NOT={}
for l in T.split('\n'):
    if l.startswith('## '): h2=l[3:].strip(); h3=''
    elif l.startswith('### '): h3=l[4:].strip()
    elif m:=re.match(r'\| \[`([^`]+)`\]\(clips/([^)]+)\.rbxm\) \| ([\d.]+)[^|]*\| (.*) \|$',l): TX[m[2].replace('%20',' ')]=(h2,h3,m[1],m[4].strip())
    elif l.startswith('**Mirá') or (h2=='Combos nuevos' and h3 and l and l[0].isalpha() and h3 not in NOT): NOT.setdefault(h3 or h2,l)
SE={}; h2=''
for l in T.split('\n'):
    if l.startswith('## '): h2=l[3:].strip()
    elif h2 in('Semiultis','Ultis cinemáticas') and (m:=re.match(r'### (.+?) «(.+?)»: (.*)',l)): SE[('semis' if h2=='Semiultis' else 'ultis')+'/'+m[1].upper()]=(h2,m[1],m[2],m[3])
def q16(R): q=Ro.from_matrix(np.asarray(R).reshape(-1,3,3)).as_quat().reshape(R.shape[:-2]+(4,)); return q
def sigue(q): # mismo signo cuadro a cuadro, para poder interpolar sin vueltas
    for i in range(1,len(q)): s=np.sign((q[i]*q[i-1]).sum(-1,keepdims=True)); q[i]*=np.where(s==0,1,s)
    return q
O=[]; tot=0
for f in sorted(glob.glob(sys.argv[1]+'/c_*.pkl')):
    for k,v in pickle.load(open(f,'rb')).items():
        fam,n=k.split('/',1); C=v['c']; N=len(C[0][0]); esc=max([np.abs(c[1]).max() for c in C]+([np.abs(v['cam'][:,:3]).max()] if 'cam' in v else [])+[8])*1.01/32767; B=[]
        for R,p,l in C: R,p,l=[np.asarray(x)[:,:6] for x in(R,p,l)]; B.append(np.concatenate([sigue(q16(np.asarray(R)))*32767,np.asarray(p)/esc,np.asarray(l)[...,None]*4096],-1).reshape(N,48))
        e=dict(id=slug(k),f=fam,n=n,N=N,fps=v['fps'],c=len(C),e=round(esc,7))
        if 'cam' in v: c=v['cam']; B.append(np.c_[c[:,:3]/esc,sigue(q16(c[:,3:12].reshape(-1,3,3)))*32767,c[:,12]*8192]); e['cam']=1; e['k']=v['cortes']
        if fam=='tridente': R,p,_=C[0]; B.append(np.c_[np.asarray(p)[:,6]/esc,sigue(q16(np.asarray(R)[:,6]))*32767]); e['arma']=1
        if v['ci']: e['ci']=1
        R,p,l=[np.asarray(x)[:,:6] for x in C[0]]; tip=p-R[...,1]*np.asarray(l)[...,None]
        if v['h']:
            ha,mi=[],[]
            for i,h in enumerate(v['h']):
                h=min(h,N-1); ha.append(h)
                if 'mi' in v: mi.append(v['mi'][i]); continue
                a=max(0,h-3); lar=np.linalg.norm(tip[h,2:]-p[h,0],axis=-1); vel=np.linalg.norm(tip[h,2:]-tip[a,2:],axis=-1); mi.append(int(2+(lar*(.6+vel)).argmax()))
            e['h']=ha; e['m']=mi; e['z']=[round(float(x),2) for x in v.get('fz',[1.35 if (i==len(ha)-1 and len(ha)>1) else 1.05 for i in range(len(ha))])]
        if k in TX: g2,g3,nn,d=TX[k]; e['g']=g3 or g2; e['s']=re.sub(r'`','',d)
        elif k in SE: g2,g3,nn,d=SE[k]; e['g']=g2; e['t']=f'{g3} «{nn}»'; e['s']=d[0].upper()+d[1:]
        else: e['g']=fam.capitalize(); e['s']=NUE.get(n[0],'') if fam!='tridente' else n.split('_',1)[-1].replace('levantada','Levantada desde abajo').replace('garrocha','Salto con garrocha').replace('corte','Corte ancho').replace('torbellino','Torbellino').replace('embestida','Embestida').replace('picada','Picada desde el aire').replace('correr','Correr con el arma').replace('guardia','Guardia')
        b=np.concatenate([x.reshape(-1) for x in B])
        assert np.abs(b).max()<32768,(k,np.abs(b).max()); b=np.round(b).astype('<i2'); open(f'{W}/clips/{e["id"]}.bin','wb').write(b.tobytes()); tot+=b.nbytes; O.append(e)
assert len({e['id'] for e in O})==len(O)
json.dump(dict(notas=NOT,clips=O),open(W+'/clips.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':')); print(len(O),round(tot/1e6,2),'MB; sin texto:',[e['id'] for e in O if not e.get('s')][:9])
