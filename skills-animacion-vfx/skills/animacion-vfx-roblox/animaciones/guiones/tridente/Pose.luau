--!optimize 2
-- El cuerpo tiene masa. Actuacion dice qué quiere hacer; acá se simula cómo le sale:
-- el tronco manda y cada pieza lo persigue con su resorte, llega tarde, se pasa y vuelve.
-- Sólo en los contactos la pose escrita se cumple exacta. Lo apoyado (pies, manos en el piso, arma clavada) no se mueve.
-- Se simula una vez a 240 pasos por segundo y queda guardado a 120: después se puede ir a cualquier cuadro, para adelante o para atrás.
local M={}
local cf,v,A=CFrame.new,Vector3.new,CFrame.Angles
local rad,sin,cos,abs,max,min,clamp,floor=math.rad,math.sin,math.cos,math.abs,math.max,math.min,math.clamp,math.floor
local pi=math.pi
local Y,CERO=v(0,1,0),Vector3.zero
local K
-- Tramos continuos: entre uno y otro la pantalla está en negro.
local tramos={{0,549.5},{760,1026},{1076,1700}}
M.fin=1700
local function marco(p)
    return A(0,rad(p[5]),0)*A(0,0,rad(p[6]))*A(rad(p[7]),0,0)*A(0,rad(p[8]),0)
end
local function ficha(m,s)
    return {cf=m,sz=s,inicio=m*v(0,s.Y*.5,0),punta=m*v(0,-s.Y*.5,0)}
end
local function alto(m,sx,sy,sz)
    return abs(m.RightVector.Y)*sx+abs(m.UpVector.Y)*sy+abs(m.LookVector.Y)*sz
end
-- Giro mínimo que lleva la dirección a sobre la dirección b.
local function hacia(a,b)
    local c=clamp(a:Dot(b),-1,1)
    if c>.99999 then return CFrame.identity end
    local e=a:Cross(b)
    if e.Magnitude<1e-4 then e=a:Cross(v(.31,.2,.93)) end
    return CFrame.fromAxisAngle(e.Unit,math.acos(c))
end
----------------------------------------------------------------- resortes
-- frecuencia, amortiguación, atraso máximo. Más baja la frecuencia = más pesada la pieza.
local pesos={
    lugar={36,.62,.6},giro={30,.50,40},alto={34,.46,.4},cabeza={20,.42,60},
    manoD={18,.40,1.5},codoD={25,.46,1.1},manoI={16,.38,1.6},codoI={23,.46,1.2},torD={16,.45,90},torI={15,.45,90},
    pieD={32,.50,1.2},pieI={29,.48,1.2},agarre={32,.62,.8},punta={24,.46,3.2}
}
local function perseguir(S,n,u,fijo)
    if not S then return u,CERO end
    local r=S[n]
    if not r then r={x=u,v=S.vel and S.vel[n] or CERO,u=u} S[n]=r return u,r.v end
    local q=pesos[n]
    local w,z=q[1],q[2]
    local u0=r.u
    local dt=1/240
    for k=1,2 do
        local m=u0:Lerp(u,k*.5)
        r.v+=((m-r.x)*(w*w)-r.v*(2*z*w))*dt
        r.x+=r.v*dt
    end
    local d=r.x-u
    if d.Magnitude>q[3] then r.x=u+d.Unit*q[3] end
    if fijo>0 then
        local p=if fijo>=.999 then 1 else 1-(1-fijo)^.25
        r.x=r.x:Lerp(u,p)
        r.v=r.v:Lerp((u-u0)*(120*.5),p)
    end
    r.u=u
    return r.x,r.v
end
-- Cuánto manda la pose escrita alrededor de cada contacto.
local function contacto(f)
    local cuerpo,arma=0,0
    for _,g in K.golpes do
        local d=f-g[1]
        local w=0
        if d<=0 and d>-6 then w=if d>-2 then 1+d*.14 elseif d>-4 then .72+(d+2)*.185 else .35+(d+4)*.175
        elseif d>0 and d<6 then w=if d<2 then 1-d*.275 elseif d<4 then .45-(d-2)*.165 else .12-(d-4)*.06 end
        cuerpo=max(cuerpo,w*g[2]) arma=max(arma,w*g[3])
    end
    return cuerpo,arma
end
-- Nada queda nunca quieto del todo: ondas lentas que no se repiten juntas.
local function vaiven(f,s,a,b,c)
    local t=f*.5
    local function o(k) return sin(t*.173+s*1.7+k*2.1)*.6+sin(t*.071+s*3.1+k)*.5+sin(t*.31+s*.9+k*4)*.18 end
    return v(a*o(0),b*o(1),c*o(2))
end
----------------------------------------------------------------- piezas
function M.arma(C,f,torso)
    if f>=0 and f<K.nace then return nil end -- no se ve hasta que sale del hueco
    if f>=0 and f<K.agarra then
        local y,t=K.vuelo(C,f)
        return cf(K.hueco[1],y,K.hueco[3])*marco({0,0,0,0,0,173,3,t})
    end
    local b=C.leer(K.tri,f)
    local T=cf(b[2],b[3],b[4])*marco(b)
    local w=C.leer(K.triW,f)[2]
    if w>0 and torso then
        local q=C.leer(K.triL,f)
        local L=torso*cf(q[2],q[3],-q[4])*A(0,rad(q[5]),0)*A(0,0,rad(q[6]))*A(rad(q[7]),0,0)
        T=if w>=1 then L else T:Lerp(L,w)
    end
    return T
end
local function apoyarArma(T)
    -- La punta y el regatón no atraviesan el piso.
    local bajo=min((T*v(0,3.82,0)).Y,(T*v(0,-4.86,0)).Y)+.045
    if bajo<0 then T+=Y*(-bajo) end
    return T
end
local function pierna(b,p,lado,S,n,tp,wc)
    local h=b[9]
    local cadera=p*v(.5*lado,.06,0)
    local pie=v(b[2],b[3],b[4])
    if h>0 then
        local q=p*v(-b[2],b[3],-b[4])
        pie=pie:Lerp(q,h)
        if wc and h<1 then
            -- Mientras baja a buscar el piso, el pie no puede quedar más lejos que el largo de la pierna.
            local d=pie-cadera
            local tope=2.12+.35*(1-h)
            if d.Magnitude>tope then pie=cadera+d.Unit*tope end
        end
    end
    -- Apoyado queda clavado; en el aire la pierna cuelga y llega tarde.
    pie=perseguir(S,n,pie-tp*.85,max(wc or 0,if h>=.98 then 0 else (1-h)^.5))+tp*.85
    local m=A(0,rad(b[5]),0)*A(rad(b[6]),0,rad(b[7]))
    local l=2
    local w=b[8]
    if w>0 then
        local d=cadera-pie
        local u=m.UpVector:Lerp(d.Unit,w).Unit
        -- El bloque conserva su largo: apenas cede. El resto lo tapa la cadera.
        l=2+(clamp(d.Magnitude,1.9,2.22)-2)*w
        local frente=(A(0,rad(b[5]),0)*v(0,0,1)):Lerp(p.LookVector,h)
        local x=u:Cross(-frente)
        if x.Magnitude<.05 then x=u:Cross(p.UpVector) end
        x=x.Unit
        m=CFrame.fromMatrix(Vector3.zero,-x,u,(-x):Cross(u))
    end
    local g=(2/l)^.4
    local centro=(pie+m.UpVector*(l*.5)):Lerp(cadera-m.UpVector*(l*.5),h*h)
    if h<1 then
        local e=alto(m,g*.5,l*.5,g*.5)
        local piso=v(pie.X+m.UpVector.X*l*.5,e+pie.Y,pie.Z+m.UpVector.Z*l*.5)
        centro=centro:Lerp(piso,1-h)
    end
    local e=alto(m,g*.5,l*.5,g*.5)
    if centro.Y<e then centro+=Y*(e-centro.Y) end
    return cf(centro)*m,v(g,l,g)
end
-- Pose escrita del brazo: antebrazo suelto (s) mezclado con el agarre (b).
local function brazo(s,b,torso,lado,T)
    local W=b[2]
    local P=torso*v(1.5*lado+s[2]*lado,.5+s[3],-s[4])
    local R=torso.Rotation*A(rad(s[5]),0,0)*A(0,0,rad(s[6]*lado))*A(0,rad(s[7]*lado),0)
    local l=s[8]
    local u=R.UpVector
    local q=P-u*(l-.83)
    local x=R.RightVector
    if W>0 then
        local h=v(b[3],b[4],b[5])
        if b[6]>0 and T then h=h:Lerp(T*v(0,b[7],0),b[6]) end
        local d=P-h
        local n=d.Unit
        if b[11]>0 then
            local k=torso:VectorToWorldSpace(v(b[8]*lado,b[9],-b[10]))
            if k.Magnitude>.05 then n=n:Lerp(k.Unit,b[11]).Unit end
        end
        l+=(clamp(d.Magnitude+.45,2,2.45)-l)*W
        q=q:Lerp(h,W)
        u=u:Lerp(n,W)
        if u.Magnitude<.05 then u=n end
        u=u.Unit
        local y=u:Cross(torso.LookVector)
        if y.Magnitude<.15 then y=u:Cross(torso.UpVector) end
        y=y.Unit
        if y:Dot(x)<0 then y=-y end
        x=x:Lerp(y,W)
    end
    x=(x-u*x:Dot(u)).Unit
    return CFrame.fromMatrix(q+u*(l*.5-.33),x,u,x:Cross(u)),l
end
local function soltura(S,m,l,W,tp,n,f,wc)
    local fijo=max(wc or 0,if W>=.98 then 1 else W^3)
    local E,H=m*v(0,l*.5,0),m*v(0,-l*.5,0)
    if S then
        local s=if n=="D" then 2 else 5
        local suelto=(1-W)
        H=perseguir(S,"mano"..n,H-tp*.8+vaiven(f,s,.05,.05,.06)*suelto,fijo)+tp*.8
        E=perseguir(S,"codo"..n,E-tp*.8+vaiven(f,s+3,.03,.03,.04)*suelto,fijo)+tp*.8
        local ant=S["ant"..n] or H
        local vm=(H-ant)*4 -- studs por cuadro de 30
        S["ant"..n]=H
        local d=E-H
        local u=d.Unit
        local rapido=(vm-(tp-(S.tpAnt or tp))*2):Dot(u)
        -- Se estira sólo en lo más rápido y a lo largo del camino.
        local est=1+min(.32,max(0,abs(rapido)-.7)*.24)*suelto
        l=(l+(clamp(d.Magnitude,1.8,2.4)-l)*.5*suelto)*est
        -- El antebrazo gira sobre su eje según cómo viaja la mano.
        local der=S.der or v(-1,0,0)
        local gi=(S["gi"..n] or 0)*.945+(vm:Dot(der)*4.5+vm.Y*2.5)*suelto
        gi=clamp(gi,-70,70)
        S["gi"..n]=gi
        local giro=perseguir(S,"tor"..n,v(gi*suelto,0,0),0).X
        local R=hacia(m.UpVector,u)*m.Rotation*A(0,rad(giro),0)
        m=cf(H+u*(l*.5))*R
    end
    local g=(2/l)^.36
    local e=alto(m,g*.5,l*.5,g*.5)
    if m.Position.Y<e then m+=Y*(e-m.Position.Y) end
    return m,v(g,l,g)
end
local function vuelta(a) return (a+180)%360-180 end
----------------------------------------------------------------- combate
-- En los combos manda el brazo derecho: el arma cuelga de esa mano y la izquierda busca
-- sola el lugar del asta que le queda cómodo. Si no llega, suelta.
local NADA={0,0,0,0,0,0,0,0,0,0,0}
local function puno(m,sz) return m.Position-m.UpVector*(sz.Y*.5-.33) end
local function combate(x,f,S,torso,tp,cfs,szs,wc,wa)
    local C=x.Curva
    local tarde=S and f-S.desde>8
    local bD,bI=C.leer(K.sD,if tarde then f-1 else f),C.leer(K.sI,if tarde then f-2.5 else f)
    local m,l=brazo(bD,NADA,torso,1,nil)
    cfs[3],szs[3]=soltura(S,m,l,0,tp,"D",f,wa)
    if not K.ar then
        m,l=brazo(bI,NADA,torso,-1,nil)
        cfs[4],szs[4]=soltura(S,m,l,0,tp,"I",f,wc)
        return nil
    end
    local o=C.leer(K.ar,f)
    local ag=o[5]
    local mano=puno(cfs[3],szs[3])
    local R=A(0,rad(o[2]),0)*A(0,0,rad(o[6] or 0))*A(rad(o[3]),0,0)*A(0,rad(o[4]),0)
    local w=0
    if K.cl then
        local q=C.leer(K.cl,f)
        w=q[2]
    end
    local d0=R*v(0,3.8,0)
    local d1=perseguir(S,"punta",d0,max(wa,w))
    R=hacia(d0.Unit,d1.Unit)*R
    local T=cf(mano)*R*cf(0,-ag,0)
    if w>0 then
        local q=C.leer(K.cl,f)
        local L=cf(q[3],q[4],q[5])*A(0,rad(q[6]),0)*A(0,0,rad(q[7]))*A(rad(q[8]),0,0)*A(0,rad(q[9]),0)
        T=if w>=1 then L else T:Lerp(L,w)
    end
    local antes=T.Position.Y
    if not K.sinPiso then T=apoyarArma(T) end
    local corr=max(w,clamp((T.Position.Y-antes)/.35,0,1))
    if corr>0 then
        m,l=brazo(bD,{0,corr,0,0,0,1,ag,0,0,0,0},torso,1,T)
        local g=(2/l)^.36
        cfs[3],szs[3]=m,v(g,l,g)
    end
    -- La otra mano: recorre el asta y se queda donde el brazo llega sin estirarse de más.
    local gi=C.leer(K.gI,f)
    local W=gi[2]
    local hombro=torso*v(-1.5,.5,0)
    local mejor,costo,dist=gi[3],1e9,9
    if W>0 then
        for i=-14,14 do
            local s=clamp(gi[3]+i*.14,-4.5,1.9)
            local d=(T*v(0,s,0)-hombro).Magnitude
            local c=(s-gi[3])^2*.12+max(0,d-1.9)^2*5+max(0,1.35-d)^2*3+max(0,.8-abs(s-ag))^2*3
            if c<costo then mejor,costo,dist=s,c,d end
        end
        if S then
            S.agI=if S.agI then S.agI+(mejor-S.agI)*.16 else mejor
            mejor=S.agI
            dist=(T*v(0,mejor,0)-hombro).Magnitude
        end
        local k=clamp((dist-2.12)/.6,0,1)
        W*=1-k*k*(3-2*k)
    end
    m,l=brazo(bI,{0,W,0,0,0,1,mejor,0,0,0,0},torso,-1,T)
    cfs[4],szs[4]=soltura(S,m,l,W,tp,"I",f,0)
    return T
end
----------------------------------------------------------------- un instante
local function resolver(x,f,S,espera)
    local C=x.Curva
    local r=C.leer(K.cad,f)
    local n=C.leer(K.cab,if S and f-S.desde>8 then f-2.5 else f)
    local wc,wa=contacto(f)
    -- Respira: levanta el pecho, abre los hombros. La fase se acumula para que el ritmo cambie sin saltos.
    local ai=C.leer(K.aire,f)
    local cuanto,fase=ai[2],0
    if espera then cuanto=.9 fase=espera*6.4
    elseif S then S.fase+=ai[3]*2*pi/120 fase=S.fase
    else fase=(M.fase or 0)+ai[3]*2*pi/60*(f-M.fin) end
    local s=sin(fase)
    local aire=cuanto*(s+.22*sin(2*fase+.6))*(1-wc)
    local suave=(1-wc)*(if espera then .5 else 1)
    local t=C.leer(K.temblor,f)[2]
    local tr=t*(.022*sin(f*1.257+.7)+.012*sin(f*.83+2))
    local lento=vaiven(if espera then espera*60 else f,1,1.5,1.2,1.7)*suave
    local corre=vaiven(if espera then espera*60 else f,9,.03,.02,.035)*suave
    local pos=v(r[2]+tr,r[3]+.034*aire+abs(tr)*.4,r[4]+.012*aire)+corre
    local ang=v(r[5]+lento.X,r[6]-2.1*aire+lento.Y+tr*24,r[7]+lento.Z+tr*30)
    if S then
        for _,e in K.envion do
            if f>=e[1] and f-.5<e[1] and S.giro then S.giro.v+=v(e[3],e[2],e[4]) S.lugar.v+=Y*e[5] end
        end
    end
    pos=perseguir(S,"lugar",pos,wc)
    ang=perseguir(S,"giro",ang,wc)
    local apl=perseguir(S,"alto",v(r[8],0,0),wc).X
    apl=clamp(apl,.76,1.16)
    local p=cf(pos)*A(0,rad(180+ang.X),0)*A(-rad(ang.Y),0,rad(ang.Z))
    local h=2*apl
    local ancho=apl^-.5
    local torso=p*cf(0,h*.5,0)
    local tp=torso.Position
    if S then S.der=A(0,rad(180+ang.X),0).RightVector end
    -- La cabeza es la última en llegar y la que más se pasa.
    local cl=vaiven(if espera then espera*60 else f,4,2,1.6,2)*suave
    local ca=perseguir(S,"cabeza",v(n[2]+cl.X,n[3]-1.5*aire+cl.Y+tr*16,n[4]+cl.Z),wc*.25)
    local rel=clamp(vuelta(ca.X-ang.X),-62,62)
    local cabeza=cf((p*cf(0,h-.02,0)).Position)*A(0,rad(180+ang.X+rel),0)*A(-rad(clamp(ca.Y,-84,84)),0,rad(ca.Z))*cf(0,.527,0)
    if K.libre then
        -- Boca abajo o acostado, la cabeza va con el cuello y no con el horizonte.
        local g=(ang.Y+180)%360-180
        local k=clamp((abs(g)-48)/30,0,1)
        if k>0 then cabeza=cabeza:Lerp((p*cf(0,h-.02,0))*A(-rad(clamp(n[3]*.5,-40,40)),0,0)*cf(0,.527,0),k*k*(3-2*k)) end
    end
    local T=not K.libre and M.arma(C,f,torso) or nil
    if T then
        local fijo=max(C.leer(K.fija,f)[2],wa)
        local G=perseguir(S,"agarre",T.Position-tp*.9,fijo)+tp*.9
        local P=perseguir(S,"punta",T*v(0,3.8,0)-tp*.9,fijo)+tp*.9
        if S and fijo<.999 then T=cf(G)*(hacia(T.UpVector,(P-G).Unit)*T.Rotation) end
        T=apoyarArma(T)
    end
    local cfs,szs={torso,cabeza},{v(2*ancho,h,ancho),v(2,1,1)}
    cfs[5],szs[5]=pierna(C.leer(K.pD,f),p,1,S,"pieD",tp,K.libre and wc)
    cfs[6],szs[6]=pierna(C.leer(K.pI,f),p,-1,S,"pieI",tp,K.libre and wc)
    if K.libre then
        T=combate(x,f,S,torso,tp,cfs,szs,wc,wa)
        if S then S.tpAnt=tp end
        return cfs,szs,p,T
    end
    local dD,dI=0,0
    if S and f-S.desde>8 then dD=1 dI=2.5 end
    local bD,bI=C.leer(K.gD,f),C.leer(K.gI,f)
    local m,l=brazo(C.leer(K.sD,f-dD),bD,torso,1,T)
    cfs[3],szs[3]=soltura(S,m,l,bD[2],tp,"D",f)
    m,l=brazo(C.leer(K.sI,f-dI),bI,torso,-1,T)
    cfs[4],szs[4]=soltura(S,m,l,bI[2],tp,"I",f)
    if S then S.tpAnt=tp end
    return cfs,szs,p,T
end
-- De las piezas guardadas al muñeco que usan los demás módulos.
local function vestir(x,f,cfs,szs,p,T)
    local a={cadera=p,tridente=T}
    for i=1,6 do a[i]=ficha(cfs[i],szs[i]) end
    for i=3,4 do local q=a[i] q.puno=q.cf.Position-q.cf.UpVector*(q.sz.Y*.5-.33) end
    for i=5,6 do
        local q=a[i]
        q.pie=q.punta
        q.suelo=max(0,q.cf.Position.Y-alto(q.cf,q.sz.X*.5,q.sz.Y*.5,q.sz.Z*.5))
    end
    a.corazon=(cfs[1]*cf(0,.02,-1.16*szs[1].Z)).Position
    return a
end
----------------------------------------------------------------- grabación
local cinta={}
local function grabar(x,j)
    local t=tramos[j]
    local S={desde=t[1],fase=j*1.3}
    local L={}
    local n=floor((t[2]-t[1])*2+.5)
    for i=0,n do
        local cfs,szs,p,T=resolver(x,t[1]+i*.5,S)
        L[i]={cfs,szs,p,T}
    end
    L.n=n
    if j==#tramos then M.fase=S.fase end
    cinta[j]=L
    return L
end
-- Se puede llamar antes de empezar para que no haya un tirón la primera vez.
-- La escena metida en el medio (f negativo) usa sus propias claves y termina en la pose exacta de la toma que sigue.
local aparte
local function grabarCorte(x)
    local Q=x.Corte
    K=x.Actuacion
    local L=cinta[1] or grabar(x,1)
    Q.preparar(x)
    K=Q
    local S={desde=Q.cero,fase=.4}
    local n=Q.dura*2
    aparte={n=n}
    local z=L[floor((Q.corta-tramos[1][1])*2+.5)]
    for i=0,n do
        local cfs,szs,p,T=resolver(x,Q.cero+i*.5,S)
        local k=clamp((i-(n-28))/28,0,1) k=k*k*(3-2*k)
        if k>0 then
            for w=1,6 do cfs[w]=cfs[w]:Lerp(z[1][w],k) szs[w]=szs[w]:Lerp(z[2][w],k) end
            p=p:Lerp(z[3],k) T=T:Lerp(z[4],k)
        end
        aparte[i]={cfs,szs,p,T}
    end
    K=x.Actuacion
end
function M.preparar(x)
    K=x.Actuacion
    if x.Corte and not aparte then grabarCorte(x) end
    for j=1,#tramos do if not cinta[j] then grabar(x,j) end end
end
local ultimo={}
function M.ver(x,f,espera)
    K=x.Actuacion
    if espera then return vestir(x,f,resolver(x,f,nil,espera)) end
    if f<0 and x.Corte then
        if not aparte then grabarCorte(x) end
        local q=clamp((f-x.Corte.cero)*2,0,aparte.n)
        local i=min(floor(q),aparte.n-1)
        local a,b,k=aparte[i],aparte[i+1],q-i
        local c,s={},{}
        for w=1,6 do c[w]=a[1][w]:Lerp(b[1][w],k) s[w]=a[2][w]:Lerp(b[2][w],k) end
        return vestir(x,f,c,s,a[3]:Lerp(b[3],k),a[4]:Lerp(b[4],k))
    end
    f=max(0,f)
    if f>M.fin-60 and not M.fase then grabar(x,#tramos) end
    if f>=M.fin then return vestir(x,f,resolver(x,f,nil)) end
    -- En negro se queda con la punta más cercana.
    local j=1
    while tramos[j+1] and f>(tramos[j][2]+tramos[j+1][1])*.5 do j+=1 end
    local L=cinta[j] or grabar(x,j)
    local q=clamp((f-tramos[j][1])*2,0,L.n)
    local i=min(floor(q),L.n-1)
    local k=q-i
    local a,b=L[i],L[i+1]
    if k<1e-3 then return vestir(x,f,a[1],a[2],a[3],a[4]) end
    local c,s={},{}
    for w=1,6 do c[w]=a[1][w]:Lerp(b[1][w],k) s[w]=a[2][w]:Lerp(b[2][w],k) end
    local T=if a[4] and b[4] then a[4]:Lerp(b[4],k) else a[4] or b[4]
    if f>M.fin-40 then
        -- La última parte pasa de la grabación a la espera sin costura.
        local d,e,g,h=resolver(x,f,nil)
        local z=x.Curva.ease(f,M.fin-40,M.fin)
        for w=1,6 do c[w]=c[w]:Lerp(d[w],z) s[w]=s[w]:Lerp(e[w],z) end
        return vestir(x,f,c,s,a[3]:Lerp(b[3],k):Lerp(g,z),T and h and T:Lerp(h,z) or T)
    end
    return vestir(x,f,c,s,a[3]:Lerp(b[3],k),T)
end
----------------------------------------------------------------- clips de combate
-- Hornea unas claves sueltas. Si G.ciclo, las claves ya vienen repetidas y se guardan sólo las de una vuelta.
function M.hornear(x,G)
    local antes=K
    K=G G.libre=true
    local ini=if G.ciclo then -G.n*2 else 0
    local S={desde=ini,fase=G.fase0 or 0}
    local L={n=G.n*2}
    for i=0,(G.n-ini)*2 do
        local f=ini+i*.5
        local cfs,szs,p,T=resolver(x,f,S)
        if f>=0 then L[floor(f*2+.5)]={cfs,szs,p,T} end
    end
    if G.ciclo then
        -- La costura del ciclo se reparte en los últimos cuadros.
        local a,b=L[0],L.n
        for i=b-12,b do
            local k=(i-(b-12))/12 k=k*k*(3-2*k)
            local q=L[i]
            for w=1,6 do q[1][w]=q[1][w]:Lerp(a[1][w],k) q[2][w]=q[2][w]:Lerp(a[2][w],k) end
            q[3]=q[3]:Lerp(a[3],k) if q[4] then q[4]=q[4]:Lerp(a[4],k) end
        end
    end
    K=antes
    return L
end
-- Un cuadro del clip: piezas sueltas, todavía en el lugar del clip.
function M.cuadro(L,f)
    local q=clamp(f*2,0,L.n)
    local i=min(floor(q),L.n-1)
    local k=q-i
    local a,b=L[i],L[i+1]
    if k<1e-3 then return a end
    local c,s={},{}
    for w=1,6 do c[w]=a[1][w]:Lerp(b[1][w],k) s[w]=a[2][w]:Lerp(b[2][w],k) end
    return {c,s,a[3]:Lerp(b[3],k),a[4] and a[4]:Lerp(b[4],k)}
end
function M.mezclar(a,b,k)
    if k<=0 then return a elseif k>=1 then return b end
    local c,s={},{}
    for w=1,6 do c[w]=a[1][w]:Lerp(b[1][w],k) s[w]=a[2][w]:Lerp(b[2][w],k) end
    return {c,s,a[3]:Lerp(b[3],k),if a[4] and b[4] then a[4]:Lerp(b[4],k) else a[4] or b[4]}
end
-- Lleva un cuadro al mundo y lo deja como lo esperan los demás módulos.
function M.situar(x,q,R)
    local c={}
    for w=1,6 do c[w]=R*q[1][w] end
    return vestir(x,0,c,q[2],R*q[3],q[4] and R*q[4])
end
return M
