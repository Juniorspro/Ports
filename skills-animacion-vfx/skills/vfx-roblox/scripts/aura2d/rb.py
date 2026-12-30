"""piezas para escribir un .rbxlx"""
import html,numpy as np
f=lambda x:(lambda s:'0' if s in('-0','') else s)(('%.4f'%x).rstrip('0').rstrip('.')); E=lambda s:html.escape(str(s),quote=False); ref=[0]; I3=np.eye(3)
def pr(t,n,v):
    if t in('Vector3','Color3'): return '<%s name="%s">%s</%s>'%(t,n,''.join('<%s>%s</%s>'%(a,f(b) if t=='Vector3' else '%.5f'%b,a) for a,b in zip('XYZ' if t=='Vector3' else 'RGB',v)),t)
    if t=='CF': p,R=v; return '<CoordinateFrame name="%s"><X>%s</X><Y>%s</Y><Z>%s</Z>%s</CoordinateFrame>'%(n,*map(f,p),''.join('<R%d%d>%.6g</R%d%d>'%(i,j,R[i][j],i,j) for i in range(3) for j in range(3)))
    if t=='UD2': return '<UDim2 name="%s"><XS>%g</XS><XO>0</XO><YS>%g</YS><YO>0</YO></UDim2>'%(n,*v)
    if t=='src': return '<ProtectedString name="Source">%s</ProtectedString>'%E(v)
    return '<%s name="%s">%s</%s>'%(t,n,str(v).lower() if t=='bool' else E(v),t)
def it(c,n,ps=(),hijos=''): ref[0]+=1; return '<Item class="%s" referent="R%d"><Properties>%s%s</Properties>%s</Item>\n'%(c,ref[0],pr('string','Name',n),''.join(pr(*p) for p in ps),hijos)
MT={'Plastic':256,'SmoothPlastic':272,'Neon':288,'Wood':512,'WoodPlanks':528,'Concrete':816,'Pavement':836,'Brick':848,'CorrodedMetal':1040,'DiamondPlate':1056,'Foil':1072,'Metal':1088,'Grass':1280,'LeafyGrass':1284,'Fabric':1312,'Ground':1360,'Asphalt':1376,'Glass':1568,'Leather':2309,'Rubber':2311,'Cardboard':2304}
u8=lambda c:4278190080+int(c[0])*65536+int(c[1])*256+int(c[2]); c1=lambda c:[x/255 for x in c]
def parte(n,p,s,c,m='SmoothPlastic',vis=1,R=I3,choca=True,clase='Part',hijos='',ancla=True,extra=()): return it(clase,n,[('bool','Anchored',ancla),('bool','CanCollide',choca),('CF','CFrame',(p,R)),('Vector3','size',s),('Color3uint8','Color3uint8',u8(c)),('token','Material',MT[m]),('float','Transparency',1-vis),('bool','CastShadow',vis>0),('token','TopSurface',0),('token','BottomSurface',0),*extra],hijos)
ms=lambda n,s:it('ModuleScript',n,[('src','x',s)]); CAB='<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" version="4">\n'
