# siluetas de cada personaje: su pose de pelea en negro, con filo de luz, delante de su aura dibujada. Y las hojas del aura en gris para teñirlas en el juego
import json,sys,numpy as np; from PIL import Image,ImageDraw,ImageFilter,ImageChops
from concurrent.futures import ProcessPoolExecutor
P=json.load(open('o12/poses.json')); N=1536; S=512
E=dict(adoquin=('calle',(222,176,110)),brasas=('bx',(255,122,52)),rafaga=('ka',(158,242,214)),voltio=('tk',(255,226,76)),liana=('cp',(112,226,116)),trompo=('bo',(176,106,255)),volcan=('mt',(255,88,40)),escarcha=('gr',(150,226,255)),coloso=('lu',(206,104,255)),carmesi=('be',(255,46,84)),tridente=(None,(255,52,60)),instinto=(None,(176,226,255)))
T=[(2,2,1),(1.2,1.2,1.2)]+[(1,2,1)]*4
def rx(a): a=np.radians(a); c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): a=np.radians(a); c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a): a=np.radians(a); c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def mano(q): # a mano: torso (incl, giro, ladeo), cabeza, brazos y piernas (adelante, afuera)
    tR=rx(-q['t'][0])@ry(q['t'][1])@rz(q['t'][2]); tp=np.array([0,3+q.get('y',0),0]); o=[(tR,tp)]
    hR=tR@rx(-q['c'][0])@ry(q['c'][1]); o.append((hR,tp+tR@np.array([0,1,0])+hR@np.array([0,.5,0])))
    for s,b in((-1,q['bi']),(1,q['bd'])):
        R=tR@rz(b[1]*s)@rx(b[0]); o.append((R,tp+tR@np.array([s,.5,0])+R@np.array([.5*s,-.5,0])))
    for s,b in((-1,q['pi']),(1,q['pd'])):
        R=tR@rz(b[1]*s)@rx(b[0]); o.append((R,tp+tR@np.array([.5*s,-1,0])+R@np.array([0,-1,0])))
    return o
MANO=dict(tridente=dict(t=(-4,16,-2),c=(14,-10),bi=(-12,24),bd=(38,22),pi=(14,7),pd=(-12,9)),instinto=dict(t=(6,-24,2),c=(-12,26),bi=(18,12),bd=(-16,15),pi=(16,6),pd=(-14,8),y=-.05))
def piezas(k):
    e,_=E[k]
    if e: 
        o=[]
        for c in P[e][0]: c=np.array(c); o.append((c[3:].reshape(3,3),c[:3]))
        L=[(R,p,t) for (R,p),t in zip(o,T)]
    else: L=[(R,p,t) for (R,p),t in zip(mano(MANO[k]),T)]
    if k=='tridente': # el arma en la mano derecha
        R,p,_=L[3]; m=p+R@np.array([0,-1,0]); Rt=ry(16)@rz(-7)
        for c,t in(((0,.1,0),(.2,5.6,.2)),((0,2.8,0),(1.9,.24,.24)),((-.85,3.5,0),(.22,1.6,.2)),((.85,3.5,0),(.22,1.6,.2)),((0,3.7,0),(.26,2.0,.2))): L.append((Rt,m+Rt@np.array(c),t))
    return L
def cuerpo(k):
    L=piezas(k); ang=np.radians(24 if k!='instinto' else -20); d=np.array([np.sin(ang),0,-np.cos(ang)]); cam=np.array([0,3.0,0])+d*21+np.array([0,-1.2,0]); f=np.array([0,3.05,0])-cam; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f)
    fo=2.42 if k!='tridente' else 2.2; col=np.array(E[k][1],float); F=[]
    for R,p,t in L:
        h=np.array(t)/2
        for ax in range(3):
            for s in(-1,1):
                n=R[:,ax]*s; c=p+n*h[ax]
                if np.dot(n,cam-c)<=0: continue
                a,b=[i for i in range(3) if i!=ax]; q=[c+R[:,a]*h[a]*i+R[:,b]*h[b]*j for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]; F.append((np.linalg.norm(cam-c),q,n))
    im=Image.new('RGBA',(N,N)); dr=ImageDraw.Draw(im)
    def pr(x): v=x-cam; z=v@f; return (N/2+v@r/z*N*fo, N*.53-(v@u)/z*N*fo)
    for _,q,n in sorted(F,key=lambda x:-x[0]):
        lado=max(0,n@(r*.9+u*.5)); arr=max(0,n@u); c=np.array([7,9,20])+col*(.05+.13*lado**2+.10*arr); q2=[pr(x) for x in q]; dr.polygon(q2,fill=tuple(int(min(255,v)) for v in c)+(255,))
    return im
def tinte(g,a,col):
    c=np.array(col,float)/255; l=g[...,None]; osc=c*.55; cla=c*.25+.75; m=np.where(l<.55,osc+(c-osc)*(l/.55),c+(cla-c)*((l-.55)/.45)); return np.dstack([np.clip(m*255,0,255),a*255]).astype('uint8')
def hojas():
    R=[]
    for i in range(1,5):
        a=np.asarray(Image.open(f'ui3/arte/fuego{i}.png').convert('RGBA')).astype(float)/255; g=a[...,:3]@[.30,.45,.25]; g=np.clip((g-.12)/.80,0,1); R.append((g,a[...,3]))
    return R
def uno(k):
    i=list(E).index(k); col=E[k][1]; H=hojas(); g,a=H[i%4]; x,y=(i//4%2)*512,((i//2)%2)*512
    L=Image.new('RGBA',(N,N))
    em=Image.open(f'o12/dib/e_{k}.png').convert('RGBA').resize((1180,1180),Image.LANCZOS); al=em.getchannel('A').point(lambda v:int(v*.46)); em.putalpha(al); em=em.filter(ImageFilter.GaussianBlur(3))
    halo=Image.new('L',(N,N)); ImageDraw.Draw(halo).ellipse((230,170,N-230,N-230),fill=170); halo=halo.filter(ImageFilter.GaussianBlur(150)); L.paste(Image.new('RGBA',(N,N),col+(255,)),(0,0),halo); L.alpha_composite(em,((N-1180)//2,130))
    fl=Image.fromarray(tinte(g[y:y+512,x:x+512],a[y:y+512,x:x+512],col)); fl=fl.crop(fl.getbbox()); w=1240; fl=fl.resize((w,int(N*.93)),Image.LANCZOS); L.alpha_composite(fl,((N-w)//2,int(N*.05)))
    b=cuerpo(k); m=b.getchannel('A'); br=m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(5)); L.paste(Image.new('RGBA',(N,N),tuple(int(v*.35+255*.65) for v in col)+(255,)),(0,0),br); L.alpha_composite(b)
    # lenguas chicas por delante de los pies
    f2=Image.fromarray(tinte(g[y:y+512,x:x+512],a[y:y+512,x:x+512],col)); f2=f2.crop(f2.getbbox()).transpose(Image.FLIP_LEFT_RIGHT).resize((1000,300),Image.LANCZOS); f2.putalpha(f2.getchannel('A').point(lambda v:int(v*.8))); L.alpha_composite(f2,((N-1040)//2,N-345))
    o=L.resize((S,S),Image.LANCZOS); q=np.asarray(o).copy(); e=np.linspace(0,1,S); v=np.clip(np.minimum(np.minimum(e,1-e)[None,:],np.minimum(e+.03,1-e)[:,None])/.05,0,1); q[...,3]=(q[...,3]*v).astype('uint8'); Image.fromarray(q).save(f'o12/sil/s_{k}.png'); return k
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e: print(list(e.map(uno,E)))
    for i,(g,a) in enumerate(hojas(),1): # a_: gris para teñir · b_: sólo los claros
        Image.fromarray(np.dstack([(np.clip(.35+g*.75,0,1)*255)]*3+[a*255]).astype('uint8')).save(f'o12/sil/a_llama{i}.png'); hi=np.clip((g-.62)/.3,0,1)*a; Image.fromarray(np.dstack([np.full_like(g,255)]*3+[hi*255]).astype('uint8')).save(f'o12/sil/b_llama{i}.png')
    W=Image.new('RGB',(256*6,512),(16,28,60))
    for i,k in enumerate(E): im=Image.open(f'o12/sil/s_{k}.png').resize((256,256)); W.paste(im,(i%6*256,i//6*256),im)
    W.save('o12/h_sil.jpg')
