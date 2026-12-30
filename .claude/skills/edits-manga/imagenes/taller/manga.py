# python3 manga.py nombre [nombre2 ...]
# rec/<nombre>.png + lazos/<nombre>.json -> capas/<nombre>/: tonos de manga, una capa por parte, relleno detrás y completo.svg
import sys,json,os,numpy as np,cv2,colorsys,vtracer,resvg_py,io
from PIL import Image
def lazos(n):
    f=f'lazos/{n}.json';d=json.load(open(f)) if os.path.exists(f) else dict(capas=[])
    if not d['capas']:print(f'aviso: {n} no tiene lazos ({f}); sale como una sola capa')
    d['capas']=[(c['nombre'],c['lazo'],c['pivote']) for c in d['capas']];return d
LADO=1500
def poli(p,w,h,s=1):
    m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[np.round(np.array(p)/100*[w,h]).astype(np.int32)],1);return m
def suave(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def vector(gris,niv,w,h,ruta=None):
    """posteriza en 'niv' tonos y lo pasa a curvas reales con vtracer; devuelve el ráster a w×h"""
    q=niv[np.abs(gris[...,None]-niv).argmin(-1)];q8=np.round(q*255).astype(np.uint8);q8=cv2.medianBlur(q8,3)
    svg=vtracer.convert_pixels(np.dstack([q8,q8,q8,np.full_like(q8,255)]).tobytes(),q8.shape[1],q8.shape[0],vtracer.Config(hierarchical='stacked',mode='spline',filter_speckle=4,color_precision=8,layer_difference=4,corner_threshold=55,length_threshold=3.5,splice_threshold=45,path_precision=1))
    if ruta:open(ruta,'w').write(svg)
    png=resvg_py.svg_to_bytes(svg_string=svg,width=w,height=h);return np.asarray(Image.open(io.BytesIO(bytes(png))).convert('L')).astype(np.float32)/255
def hacer(n):
    c=lazos(n);im=Image.open(f'rec/{n}.png');k=LADO/max(im.size)
    im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS);a=np.asarray(im).astype(np.float32)/255;rgb,al=a[...,:3],a[...,3];h,w=al.shape
    if c.get('hueco'):
        z=poli(c['hueco'],w,h);al=al*(1-z*(rgb.min(-1)>.93))
    if c.get('corte'):
        y=int(h*c['corte']/100);al=al*np.clip((y-np.arange(h))/30,0,1)[:,None]
    # rellenar color fuera del alfa para que no haya halos
    d=(al<.6).astype(np.uint8);_,lab=cv2.distanceTransformWithLabels(d,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.where(d==0);idx=np.zeros(lab.max()+1,np.int64);idx[lab[ys,xs]]=ys*w+xs;rgb=rgb.reshape(-1,3)[idx[lab]].reshape(h,w,3)
    b8=cv2.bilateralFilter((rgb*255).astype(np.uint8),7,28,5);
    for _ in range(c.get('liso',0)):b8=cv2.bilateralFilter(cv2.medianBlur(b8,5),9,34,6) 
    hsv=cv2.cvtColor(b8,cv2.COLOR_RGB2HSV).astype(np.float32);H,S,V=hsv[...,0]*2,hsv[...,1]/255,hsv[...,2]/255
    Y=cv2.cvtColor(b8,cv2.COLOR_RGB2GRAY).astype(np.float32)/255
    # capas: polígono a mano + GrabCut para pegarlo a las líneas del dibujo
    esc=600/max(w,h);sw,sh=round(w*esc),round(h*esc);chico=cv2.resize(b8[...,::-1],(sw,sh),interpolation=cv2.INTER_AREA);cal=cv2.resize(al,(sw,sh))>.5
    M=[]
    for nom,pol,piv in c['capas']:
        z=poli(pol,sw,sh);e=max(3,round(600*.016));ke=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*e+1,)*2)
        g=np.where(z>0,cv2.GC_PR_FGD,cv2.GC_PR_BGD).astype(np.uint8);g[cv2.erode(z,ke)>0]=cv2.GC_FGD;g[(cv2.dilate(z,ke)==0)|~cal]=cv2.GC_BGD
        try:cv2.grabCut(chico,g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
        except cv2.error:pass
        m=((g==1)|(g==3)).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3)));m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5)))
        q,L,st,_=cv2.connectedComponentsWithStats(m)
        if q>1:m=np.isin(L,[i for i in range(1,q) if st[i,4]>st[1:,4].max()*.02]).astype(np.uint8)
        M.append((nom,cv2.GaussianBlur(cv2.resize(m.astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC),(0,0),2.2)>.5,piv))
    pelo=np.zeros((h,w),bool)
    for nom,m,_ in M:
        if nom=='pelo':pelo|=m
        elif pelo.any():pelo&=~m
    # clases por color
    oscuro=poli(c['oscuro'],w,h)>0 if c.get('oscuro') else None
    azul=(H>185)&(H<290)&(S>.28)
    gi=((H<52)|(H>345))&(S>.70)&(~azul)
    if c.get('ropa_por_color') and oscuro is not None:gi=oscuro&((H>150)|(V<.35)|((H>20)&(S>.45))|((S<.08)))
    if c.get('gris'):gi=(S<.14)&(np.arange(h)[:,None]>h*.47)|((S>.6)&(np.arange(h)[:,None]>h*.86));azul&=False
    if c.get('ropa_amarilla'):gi=(H>30)&(H<60)&(S>.55)
    if c.get('ropa_sola'):gi=poli(c['ropa_sola'],w,h)>0;azul=(H>195)&(H<285)&(S>.35)
    if c.get('ropa'):gi|=(poli(c['ropa'],w,h)>0)
    for pz in c.get('carne',[]):z=poli(pz,w,h)>0;gi&=~z;azul&=~z
    gi&=~pelo;azul&=~pelo;ks=np.ones((5,5),np.uint8)
    gi=cv2.morphologyEx(gi.astype(np.uint8),cv2.MORPH_OPEN,ks);gi=cv2.GaussianBlur(gi.astype(np.float32),(0,0),1.2);az=cv2.GaussianBlur(cv2.morphologyEx(azul.astype(np.uint8),cv2.MORPH_OPEN,ks).astype(np.float32),(0,0),1.2)
    # tonos
    linea=suave(Y,.10,.30)                                             # 0 en las líneas negras del dibujo
    piel=(.40+.34*suave(Y,.38,.62)+.22*suave(Y,.68,.86))*linea
    yp=Y[pelo&(al>.6)];neg=len(yp)>0 and np.median(yp)<.22
    if neg: tp=.035+.62*suave(Y,.20,.60)
    else:   lo,hi=np.percentile(yp,[14,82]) if len(yp) else(.2,.8);tp=.05+.33*suave(Y,lo*.75,lo*1.1+.08)+.56*suave(Y,lo+.35*(hi-lo),hi)
    if c.get('tela') or c.get('liso',0)>=3:Yg=cv2.GaussianBlur(cv2.medianBlur((Y*255).astype(np.uint8),21).astype(np.float32)/255,(0,0),2)
    else:Yg=Y
    tg=.02+(.11*suave(Yg,.30,.62)+.07*suave(Yg,.62,.85))*(.62+.38*cv2.GaussianBlur(linea,(0,0),2.5) if c.get('tela') else .25+.75*linea);ta=.045+.17*suave(Y,.16,.42)+.22*suave(Y,.45,.75)
    t=piel*(1-gi)+tg*gi;t=t*(1-az)+ta*az;pf=cv2.GaussianBlur(pelo.astype(np.float32),(0,0),1.2);t=t*(1-pf)+tp*pf
    niv=np.array([.02,.06,.13,.21,.31,.42,.55,.68,.80,.90,.97],np.float32)
    os.makedirs(f'capas/{n}',exist_ok=True)
    tv=vector(np.clip(t,0,1),niv,w,h,f'capas/{n}/completo.svg')
    cl=np.clip(pf+.5*(1-gi)*(1-az)*(1-pf),0,1)                           # 1 pelo · .5 piel · 0 ropa
    al=suave(cv2.GaussianBlur(al,(0,0),.9),.18,.82)
    sil=cv2.GaussianBlur(al,(0,0),1.0)
    # cuerpo: lo que queda, con relleno detrás de las capas
    info=dict(w=w,h=h,pelo_negro=bool(neg),capas=[]);usado=np.zeros((h,w),bool);fin=[]
    for nom,m,piv in M[::-1]:
        mm=m&~usado;usado|=m;fin.append((nom,mm,piv))
    fin=fin[::-1];ud=cv2.dilate(usado.astype(np.uint8),np.ones((5,5)))>0;borde=cv2.erode((al>.5).astype(np.uint8),np.ones((9,9)))==0;cu=~(usado|(ud&borde));tapa=np.zeros((h,w),np.uint8)
    zz=((cu&(al>.5)).astype(np.uint8));zz=cv2.resize(zz,(w//4,h//4),interpolation=cv2.INTER_NEAREST);R=max(2,int(LADO*c.get('tapa',.11)/4));el=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*R+1,)*2);zz=cv2.copyMakeBorder(zz,R,R,R,R,cv2.BORDER_CONSTANT);zz=cv2.morphologyEx(zz,cv2.MORPH_CLOSE,el)[R:-R,R:-R];cierre=cv2.resize(zz,(w,h),interpolation=cv2.INTER_NEAREST)>0
    for nom,m,_ in fin:
        if nom not in('pelo','cola','puno_atras','cinta','arito'):
            piv=[p for q,_,p in fin if q==nom][0];yy,xx=np.mgrid[:h,:w];tapa|=(m&(cierre|(np.hypot(xx-piv[0]/100*w,yy-piv[1]/100*h)<.06*LADO)))
        else:
            r=cv2.erode(m.astype(np.uint8),np.ones((3,3)));piv=[p for q,_,p in fin if q==nom][0];yy,xx=np.mgrid[:h,:w];cerca=np.hypot(xx-piv[0]/100*w,yy-piv[1]/100*h)<.095*LADO;tapa|=(m&cerca)
    tb=tv.copy();cb=cl.copy();hu=(usado&(al>.5)).astype(np.uint8)
    pe=max(1,LADO//500);tb=cv2.inpaint((cv2.resize(tv,(w//pe,h//pe),interpolation=cv2.INTER_AREA)*255).astype(np.uint8),cv2.resize(cv2.dilate(hu,np.ones((7,7))),(w//pe,h//pe),interpolation=cv2.INTER_NEAREST),4,cv2.INPAINT_TELEA);tb=cv2.resize(tb,(w,h),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
    ropa=cv2.GaussianBlur(np.where(cu,cl<.25,0).astype(np.float32)+0,(0,0),25)/(cv2.GaussianBlur(cu.astype(np.float32),(0,0),25)+1e-3);br=np.zeros((h,w),bool)
    for nom,m,_ in fin:
        if nom not in('pelo',):br|=m
    tb=np.where(cu,tv,np.where(br,np.minimum(tb*.35,.10),.10 if neg else .24));cb=np.where(cu,cl,0)
    ab=al*np.maximum(cv2.GaussianBlur(cu.astype(np.float32),(0,0),1.),cv2.GaussianBlur(tapa.astype(np.float32),(0,0),1.))
    q,L,sta,_=cv2.connectedComponentsWithStats((ab>.4).astype(np.uint8));ok=np.isin(L,[i for i in range(1,q) if sta[i,4]>w*h*.004]);ab=ab*cv2.GaussianBlur(cv2.dilate(ok.astype(np.uint8),np.ones((5,5))).astype(np.float32),(0,0),1.)
    todas=[('cuerpo',tb,cb,np.clip(ab,0,1),(50,70))]
    for nom,m,piv in fin:todas.append((nom,tv,cl,al*suave(cv2.GaussianBlur(cv2.dilate(m.astype(np.uint8),np.ones((3,3))).astype(np.float32),(0,0),1.3),.2,.8),piv))
    for nom,T,C,A,piv in todas:
        q,L,sta,_=cv2.connectedComponentsWithStats((A>.4).astype(np.uint8))
        if nom!='cuerpo' and q>2:ok=np.isin(L,[i for i in range(1,q) if sta[i,4]>sta[1:,4].max()*.02]);A=A*cv2.GaussianBlur(cv2.dilate(ok.astype(np.uint8),np.ones((5,5))).astype(np.float32),(0,0),1.)
        ys,xs=np.where(A>.02);x0,x1,y0,y1=max(0,xs.min()-6),min(w,xs.max()+7),max(0,ys.min()-6),min(h,ys.max()+7)
        o=(np.dstack([T,sil,C,A])[y0:y1,x0:x1]*255).round().astype(np.uint8);cv2.imwrite(f'capas/{n}/{nom}.png',o[...,[2,1,0,3]])
        info['capas'].append(dict(n=nom,x=int(x0),y=int(y0),w=int(x1-x0),h=int(y1-y0),piv=[piv[0]/100*w,piv[1]/100*h]))
    json.dump(info,open(f'capas/{n}/info.json','w'));return n,w,h,neg
if __name__=='__main__':
    for n in sys.argv[1:]:print(*hacer(n),flush=True)
