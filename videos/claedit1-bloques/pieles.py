# Pinta las dos skins propias: PNG de 64×64, seis cajas (cabeza, torso, brazos, piernas), todo dibujado a píxeles.
import numpy as np,cv2,colorsys,os
CA={'cab':(0,0,8,8,8),'tor':(16,16,8,4,12),'bd':(40,16,4,4,12),'pd':(0,16,4,4,12),'pi':(16,48,4,4,12),'bi':(32,48,4,4,12)}  # u,v,ancho,fondo,alto
def zona(k,c):
    u,v,w,d,h=CA[k];return{'ar':(u+d,v,w,d),'ab':(u+d+w,v,w,d),'de':(u,v+d,d,h),'fr':(u+d,v+d,w,h),'iz':(u+d+w,v+d,d,h),'at':(u+2*d+w,v+d,w,h)}[c]
def rampa(c):  # cinco tonos: sombra fría → luz cálida
    r=[int(c[k:k+2],16)/255 for k in(1,3,5)];h,l,q=colorsys.rgb_to_hls(*r);o=[]
    for dl,dh,ds in((-.17,.022,-.03),(-.085,.011,0),(0,0,0),(.055,-.010,0),(.11,-.018,-.02)):
        s=q*(.55 if l>.8 else 1);L=min(.98,max(.03,l+dl*(.5+l*(.7 if l<.8 else .3))));o.append([int(255*min(1,max(0,v))+.5) for v in colorsys.hls_to_rgb((h+dh*(1 if .15<h<.7 else -1))%1,L,min(1,max(0,s+ds)))])
    return o
class Piel:
    def __init__(s,pal,sem=1):s.R=np.full((64,64),'.');s.T=np.full((64,64),2);s.pal={k:rampa(c) for k,c in pal.items()};s.r=np.random.RandomState(sem)
    def pon(s,k,c,filas,ton=None):  # filas: letras; ton: dígitos 0-4 (o espacio = 2). '.' no toca
        u,v,w,h=zona(k,c);f=filas.split('/') if isinstance(filas,str) else filas;t=ton.split('/') if isinstance(ton,str) else ton
        for j,l in enumerate(f):
            assert len(l)==w,(k,c,j,l)
            for i,q in enumerate(l):
                if q!='.':s.R[v+j,u+i]=q;s.T[v+j,u+i]=int(t[j][i]) if t and t[j][i]!=' ' else 2
    def tela(s,k,c,q,f0=0,f1=99,base=2.,pl=(),orilla=.8,gr=.9):  # paño: luz arriba, orillas oscuras, pliegues en diagonal
        u,v,w,h=zona(k,c);f1=min(f1,h)
        for j in range(f0,f1):
            for i in range(w):
                t=base+gr*(.5-(j-f0)/max(1,f1-f0-1))-orilla*(i in(0,w-1))*(s.r.rand()<.7)+(s.r.rand()-.5)*.8
                for a,b,m in pl:t+=m if i==(a+(j-b)//2)%w and b<=j<b+4 else 0
                s.R[v+j,u+i]=q;s.T[v+j,u+i]=int(np.clip(round(t),0,4))
    def pelo(s,k,c,q,largo,f0=0,br=1,fase=0):  # mechones: columnas claras y oscuras, banda de brillo, puntas oscuras
        u,v,w,h=zona(k,c);largo=[largo]*w if np.isscalar(largo) else largo
        for i in range(w):
            m=[2.2,3.2,1.3,2.7,.9,3.0,1.7,2.4][(i*3+fase)%8]
            for j in range(f0,min(h,largo[i])):
                t=m+(.9 if br<=j<=br+1 else 0)-(1. if j>=largo[i]-2 and largo[i]>3 else 0)-.08*j+(s.r.rand()-.5)*.9;s.R[v+j,u+i]=q;s.T[v+j,u+i]=int(np.clip(round(t),0,4))
    def fila(s,k,q,j,t='2222'):
        for c in('de','fr','iz','at'):u,v,w,h=zona(k,c);s.R[v+j,u:u+w]=q;s.T[v+j,u:u+w]=[int(t[i%len(t)]) for i in range(w)]
    def guarda(s,n):
        A=np.zeros((64,64,4),np.uint8)
        for (j,i),q in np.ndenumerate(s.R):
            if q!='.':A[j,i]=s.pal[q][s.T[j,i]]+[255]
        cv2.imwrite(n,A[:,:,[2,1,0,3]]);return A
def gira():  # buzo crema con girasol, pelo castaño, auriculares pintados, cargo azul, zapatillas amarillas
    P=Piel(dict(H='#80481f',s='#f6c49c',w='#ffffff',g='#46b04a',k='#1f6b38',b='#f79f88',m='#c96a54',o='#ff8420',n='#2b2536',c='#fbeccb',d='#dcc597',y='#ffc107',Y='#ff9d0a',t='#6b3812',p='#363c58',P='#262a42',W='#f7f5f0',z='#ffbe14',S='#ff6a1c'),3)
    for c,l in(('fr',4),('at',[8,8,7,8,8,7,8,8]),('de',[8,7,6,5,4,4,5,6]),('iz',[6,5,4,4,5,6,7,8]),('ar',8)):P.pelo('cab',c,'H',l,fase=len(c)+ord(c[0]))
    P.pon('cab','fr','......../......../......../oHHsHHHo/owkssgwo/owgssgwo/obsmmsbo/ssssssss'.replace('kssg','kssk'),'22222222/22222222/22222222/41111114/32222223/22222222/12322321/11222211')
    P.pon('cab','de','......../......../...oo.../..nooo../..nooo../..noon.s/....ssss/.HHsssss','22222222/22222222/22243222/22143222/22132222/22121223/22221222/21111111')
    P.pon('cab','iz','......../......../...oo.../..ooon../..ooon../s.noon../ssss..../sssssHH.','22222222/22222222/22232222/22234122/22223122/32212122/22212222/11111112')
    P.pon('cab','de','...nn.../...nn...');P.pon('cab','iz','...nn.../...nn...');P.pon('cab','ar','......../......../......../nnnnnnnn/oooooooo/......../......../........','2'*8+('/'+'2'*8)*2+'/22222222/23344332'+('/'+'2'*8)*3);P.pon('cab','ab','/'.join(['ssssssss']*8),'/'.join(['11111111']*8))
    for c in('fr','at','de','iz','ar','ab'):P.tela('tor',c,'c',pl=((1,6,-1),(5,8,-1)) if c!='fr' else ())
    P.pon('tor','fr','ddssssdd/cddssddc/..W..W../.y.yy.y./.yYYYYy./yYYttYYy/.YttttY./yYYttYYy/.yYYYYy./.y.yy.y./......../dddddddd'.replace('..yttyy.','.yyttyy.'),'21100112/22111122/22222222/23233232/23333332/32311322/23123132/22211222/22222222/21211212/22222222/12121212')
    P.pon('tor','at','dddddddd/dccccccd/dccccccd/.dccccd./..dddd../......../......../......../......../......../......../dddddddd','11111111/12333321/12333221/21222212/22111122/22222222/22222222/22222222/22222222/22222222/22222222/12121212');P.pon('tor','de','..../'*11+'dddd','2222/'*11+'1212');P.pon('tor','iz','..../'*11+'dddd','2222/'*11+'1212')
    for b in('bd','bi'):
        for c in('fr','at','de','iz','ar'):P.tela(b,c,'c',pl=((1,1,-1),(2,7,-1)))
        P.fila(b,'y',4,'2322');P.fila(b,'y',6,'1221');P.fila(b,'d',9,'1212');P.fila(b,'s',10,'2332');P.fila(b,'s',11,'1221');P.pon(b,'ab','ssss/'*3+'ssss','1111/'*3+'1111')
    for p,ex in(('pd','de'),('pi','iz')):
        for c in('fr','at','de','iz','ar'):P.tela(p,c,'p',0,9,2.1,((1,3,-1),(2,5,1)))
        P.pon(p,ex,'..../..../..../PPPP/pppp/pppp/PppP/..../..../..../..../....','2222/2222/2222/2332/3333/2222/1111/2222/2222/2222/2222/2222');P.fila(p,'P',8,'2121');P.fila(p,'z',9,'3233');P.fila(p,'z',10,'2322');P.fila(p,'W',11,'2222');P.pon(p,'fr','..../'*9+'zWWz/zzzz/WWWW','2222/'*9+'3443/2222/3333');P.pon(p,'ab','SSSS/'*3+'SSSS')
    return P
def noa():  # buzo lavanda con luna, pelo plateado largo pintado sobre cara, hombros y espalda, mangas a rayas
    P=Piel(dict(H='#cfd3f3',s='#f7cdb6',w='#ffffff',v='#9a5cff',V='#4f259e',b='#ffa3bb',m='#d67f93',L='#ffd75e',c='#9d86f2',d='#6a55c9',n='#2a2154',W='#f3f0ff',e='#3a2f6e',B='#e9e2ff',r='#ff86b4',u='#b9a6f5'),5)
    for c,l in(('fr',4),('at',8),('de',8),('iz',8),('ar',8)):P.pelo('cab',c,'H',l,fase=len(c)+ord(c[0]))
    P.pon('cab','fr','.....LL./....LL../.....LL./HHHHHsHH/HwVssVwH/HwvssvwH/HbsmmsbH/HssssssH','22222322/22222322/22222122/12121221/22222222/12222221/22322322/11222211')
    P.pon('cab','de','......../......../......../......../......../......s./......s./......s.','22222222/'*7+'22222212');P.pon('cab','iz','......../......../......../......../......../.s....../.s....../.s......','22222222/'*7+'21222222');P.pon('cab','ab','/'.join(['ssssssss']*8),'/'.join(['11111111']*8))
    for c in('fr','at','de','iz','ar','ab'):P.tela('tor',c,'c',pl=((1,6,-1),(5,8,-1)) if c!='fr' else ())
    P.pon('tor','fr','HdssssdH/HddssddH/HcWccWcH/HccLLccH/HcLLcccH/HcLcccLH/.cLccccH/.cLLccL./..cLLL../......../.dddddd./dddddddd','31100113/42111124/32222223/22233222/32322223/12322231/22222221/22222332/22211122/22222222/22222222/12121212')
    P.pelo('tor','at','H',[9,10,8,11,9,10,11,8],br=3,fase=2);P.pon('tor','at','......../'*11+'dddddddd','22222222/'*11+'12121212');P.pon('tor','de','..../'*11+'dddd','2222/'*11+'1212');P.pon('tor','iz','..../'*11+'dddd','2222/'*11+'1212')
    for b in('bd','bi'):
        for c in('fr','at','de','iz','ar'):P.tela(b,c,'c',0,5,2.2,((1,1,-1),))
        P.fila(b,'d',4,'1212')
        for j,q in((5,'n'),(6,'W'),(7,'n'),(8,'W'),(9,'n')):P.fila(b,q,j,'2322' if q=='n' else '2332')
        P.fila(b,'s',10,'2332');P.fila(b,'s',11,'1221');P.pon(b,'ab','ssss/'*3+'ssss','1111/'*3+'1111')
    for p in('pd','pi'):
        for c in('fr','at','de','iz','ar'):P.tela(p,c,'n',0,4,2.4);P.tela(p,c,'e',4,7,2.);P.tela(p,c,'B',7,11,2.2,gr=.5)
        P.fila(p,'d',3,'2121');P.fila(p,'u',7,'2323');P.fila(p,'u',11,'2121');P.pon(p,'fr','..../'*8+'BrrB/BWWB/BrrB/uuuu','2222/'*8+'2222/2332/2222/2222');P.pon(p,'ab','dddd/'*3+'dddd')
    return P
if __name__=='__main__':
    os.makedirs('tex',exist_ok=True);A=gira().guarda('tex/skin_gira.png');B=noa().guarda('tex/skin_noa.png')
    v=np.concatenate([np.where(X[:,:,3:]>0,X[:,:,:3],(np.indices((64,64)).sum(0)//4%2*20+210)[:,:,None]) for X in(A,B)],1).astype(np.uint8);cv2.imwrite('h/pieles.png',cv2.resize(v[:,:,::-1],None,fx=12,fy=12,interpolation=cv2.INTER_NEAREST))
