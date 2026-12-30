local Pluma=(function()
-- Pinceles de energía. Sólo texturas del propio cliente, sin descargar activos.
-- Las curvas se dibujan en las coordenadas de una sola pieza invisible y compartida.
local P={}
P.__index=P
local V,X,Y,Z=Vector3.new,Vector3.xAxis,Vector3.yAxis,Vector3.zAxis
local cero=Vector3.zero
local sin,cos,abs,min,max,sqrt,floor,clamp=math.sin,math.cos,math.abs,math.min,math.max,math.sqrt,math.floor,math.clamp
local mat=CFrame.fromMatrix
local color,blanco,negro=Color3.fromRGB,Color3.fromRGB(255,254,255),Color3.fromRGB(6,3,21)
local function eje(p,v,d,n)
    local r=d>.00001 and v/d or Y
    local up=n and n-r*r:Dot(n) or r:Cross(abs(r.Y)>.944 and Z or Y)
    if up.Magnitude<.0001 then up=r:Cross(abs(r.Y)>.944 and Z or Y) end
    up=up.Unit
    return mat(p,r,up,r:Cross(up))
end
-- Emisión, intensidad, desplazamiento óptico, opacidad por punto de la pluma.
-- La base es opaca para conservar la saturación junto al blanco ya expuesto.
local formas={
    {.00,.59,-.033,{.54,.95,1,.97,.89,.73,.27}},  -- sombra
    {.03,.93,0,{.63,.96,1,1,.99,.94,.47}},       -- laca
    {.21,1.37,.013,{.81,.98,1,1,1,.91,.43}},     -- color
    {.38,1.57,.027,{.66,.95,1,1,1,.95,.55}},     -- filo
    {.12,1.76,.04,{.64,1,1,1,1,.95,.47}},        -- luz
    {.88,1.44,-.054,{0,.17,.34,.29,.19,.11,0}},   -- reflejo
    {.05,.92,-.021,{.017,.87,1,.72,.98,.55,0}},  -- mancha
    {.08,1.16,.026,{0,.95,.15,.78,.17,.61,0}},   -- esquirlas
    {.14,1.62,.018,{0,.85,1,.11,.78,.21,0}},     -- briznas
    {.13,.85,-.05,{0,.26,.83,.92,.79,.43,0}},    -- contorno ahumado
    {.06,1.35,.007,{.77,.76,.99,.97,.95,.71,.21}}, -- esmalte
    {.01,1.04,.051,{1,1,1,1,1,1,1}},             -- costura
}
local builtin="rbxasset://textures/particles/"
formas[13]={.63,2.17,-.077,{.15,.47,.93,.93,.8,.48,.11},nil,builtin.."smoke_main.dds"}
formas[14]={.28,2.03,-.025,{.37,.78,1,1,.87,.77,.20},nil,builtin.."fire_main.dds"}
formas[15]={.08,.57,-.079,{.21,.69,1,1,.89,.74,.17},nil,builtin.."smoke_main.dds"}
formas[16]={.49,2.2,-.032,{.01,.85,1,1,.96,.87,.15},nil,builtin.."fire_sparks_main.dds"}
formas[17]={.62,2.17,-.081,{.03,.66,.89,1,.86,.67,.03},nil,"rbxasset://textures/ui/InGameMenu/BackgroundGlow.png"}
formas[18]={.01,1.18,.022,{0,.65,1,.9,1,.82,0}}
local kp=NumberSequenceKeypoint.new
local paleta={}
local numColores=0
local function solido(c)
    local q=paleta[c]
    if not q then
        if numColores>=224 then table.clear(paleta) numColores=0 end
        q=ColorSequence.new(c) paleta[c]=q numColores+=1
    end
    return q
end
for i,s in formas do
    local l={}
    for j=1,16 do
        local a={}
        for n,v in s[4] do a[n]=kp((n-1)/6,clamp(1-v*j/16,0,1)) end
        l[j]=NumberSequence.new(a)
    end
    s[5]=l
end
-- Límite explícito también para combinaciones de nueve capas simultáneas.
local function ancho(w) return clamp(w,.001,99) end
local function nuevo(pin)
    local a,b,x=Instance.new("Attachment"),Instance.new("Attachment"),Instance.new("Beam")
    a.Name="Raíz" b.Name="Punta" x.Name="Pincel"
    a.Parent=pin b.Parent=pin
    x.Attachment0=a x.Attachment1=b
    x.Enabled=false x.LightInfluence=0 x.TextureSpeed=0
    x.TextureMode=Enum.TextureMode.Stretch x.TextureLength=1
    x.Parent=pin
    return {a=a,b=b,x=x}
end
function P.new(pin)
    return setmetatable({pin=pin,items={},n=0,prev=0,max=0,scale=1},P)
end
function P:inicio(low,scale,tope)
    self.low=low
    self.scale=scale or 1
    self.n=0 self.max=tope
end
function P:fin()
    for i=self.n+1,self.prev do self.items[i].x.Enabled=false end
    self.prev=self.n
end
function P:trazo(a,b,c,d,w,e,col,op,id,seg,normal)
    if op<.033 or self.n>=self.max or w+e<.007 then return end
    local S=self.scale
    local u,v=b-a,d-c
    local du,dv=u.Magnitude,v.Magnitude
    if du<1e-6 then u=d-a du=u.Magnitude end
    if dv<1e-6 then v=d-a dv=v.Magnitude end
    if du<1e-6 or dv<1e-6 then return end
    local idx=self.n+1
    self.n=idx
    local p=self.items[idx]
    if not p then p=nuevo(self.pin) self.items[idx]=p end
    local beam=p.x
    p.a.CFrame=eje(a*S,u,du,normal)
    p.b.CFrame=eje(d*S,v,dv,normal)
    if p.u~=du*S then p.u=du*S beam.CurveSize0=p.u end
    if p.v~=dv*S then p.v=dv*S beam.CurveSize1=p.v end
    w=ancho(w*S) e=ancho(e*S)
    if p.w~=w then p.w=w beam.Width0=w end
    if p.e~=e then p.e=e beam.Width1=e end
    if p.col~=col then p.col=col beam.Color=solido(col) end
    local face=not normal
    if p.face~=face then p.face=face beam.FaceCamera=face end
    local m=seg or 8
    if self.low and m>6 then m=max(6,floor(m*.77)) end
    m=max(m,6)
    if p.seg~=m then p.seg=m beam.Segments=m end
    local style=formas[id]
    local k=clamp(floor(op*16+.5),1,16)
    if p.id~=id then
        if p.textura~=style[6] then p.textura=style[6] beam.Texture=style[6] or "" end
        p.id=id
        beam.LightEmission=style[1] beam.Brightness=style[2] beam.ZOffset=style[3]
        p.k=0
    end
    if p.k~=k then p.k=k beam.Transparency=style[5][k] end
    if idx>self.prev then beam.Enabled=true end
end
-- Segmento recto con punta, incluso visto casi de perfil.
function P:tajo(a,b,w,e,col,op,id)
    local l=(b-a)*.3333333
    self:trazo(a,a+l,b-l,b,w,e,col,op,id or 4,6)
end
-- División de De Casteljau. Entre las dos mitades cambia el ancho, no la tangente.
function P:hoja(a,b,c,d,w,mid,col,op,id,plano,fin)
    if w<.004 or op<.04 or self.n>=self.max then return end
    local ab=a:Lerp(b,mid)
    local bc=b:Lerp(c,mid)
    local cd=c:Lerp(d,mid)
    local abc=ab:Lerp(bc,mid)
    local bcd=bc:Lerp(cd,mid)
    local s=abc:Lerp(bcd,mid)
    self:trazo(a,ab,abc,s,.001,w,col,op,id,6,plano)
    self:trazo(s,bcd,cd,d,w,fin or .001,col,op,id,8,plano)
end
-- Lanza con hueco de sombra y dos motas. El centro no es una imagen plana.
function P:brillo(p,u,v,l,w,c,a,m)
    if a<.046 or l<.038 or self.n>=self.max then return end
    local L,H=u*l,v*l*m
    self:tajo(p,p+L,w,.001,c[4],a,4)
    self:tajo(p,p-L*.679,w,.001,c[4],a,4)
    self:tajo(p,p+H,w*1.196,.001,blanco,a,5)
    self:tajo(p,p-H*.73,w*1.196,.001,blanco,a,5)
    if not self.low then
        self:tajo(p,p+L*1.31,w*3.93,.001,c[7],a*.78,6)
        self:tajo(p,p-L*.95,w*3.93,.001,c[7],a*.75,6)
    end
end
-- Media pincelada con rebabas que siguen el mismo eje. Tonos de la paleta del golpe.
function P:garra(a,b,c,d,w,pal,op,side,z)
    if w<.014 or op<.043 or self.n>=self.max then return end
    local h=side*w
    local v=z or .34
    self:hoja(a,b+h*.15,c-h*.09,d,w*1.26,v,pal[6],op*.87,1)
    self:hoja(a,b,c,d,w,v,pal[7],op,2)
    self:hoja(a,b+h*.31,c+h*.18,d,w*.53,v,pal[2],op,3)
    self:hoja(a:Lerp(b,.142),b+h*.42,c+h*.27,d,w*.236,v,pal[4],op*.99,5)
    if self.low then return end
    self:trazo(a+h*.35,b+h*.88,c+h*.29,d+h*.11,w*.163,.001,pal[3],op*.93,9,13)
    self:trazo(a-h*.16,b-h*.98,c-h*.37,d-h*.057,w*.21,.001,pal[3],op*.87,8,13)
    self:hoja(a,b,c,d,w*2.03,v,pal[3],op*.66,6)
end
return P

end)()
-- Alternativa nativa. Usa Beam, Attachment y PointLight. Sin permisos de malla ni imágenes.
-- Sin textura plana. El contorno se compone de curvas cónicas desparejas en el espacio.
local T={}
T.__index=T
local V,cf,up=Vector3.new,CFrame.new,Vector3.yAxis
local min,max,abs,cos,sin,pi,clamp=math.min,math.max,math.abs,math.cos,math.sin,math.pi,math.clamp
local function base(p,u)
    local n=u.Magnitude
    local a=n>.00001 and u/n or up
    local b=a:Cross(abs(a.Y)>.97 and Vector3.xAxis or up).Unit
    return CFrame.fromMatrix(p,a,b,a:Cross(b)),n
end
local function copia(f,p)
    local x=Instance.new(f)
    x.Parent=p
    return x
end
local alpha={}
for i=1,4 do
    local a=({.97,.91,.99,.28})[i]
    local k=NumberSequenceKeypoint.new
    alpha[i]=NumberSequence.new({k(0,1-a*.93),k(.53,1-a),k(.93,1-a*.83),k(1,1-a*.06)})
end
function T.new(E)
    local self=setmetatable({E=E,stock={},n=0,cambios={},cantos={}},T)
    local pin=Instance.new("Part")
    pin.Size=V(.05,.05,.05)
    pin.Name="Pincel nativo"
    pin.Anchored=true pin.Transparency=1 pin.CanCollide=false pin.CanTouch=false
    pin.CanQuery=false pin.CastShadow=false pin.CFrame=cf()
    pin.Parent=E.caja
    self.pin=pin
    self.sellos={} self.prevSellos=0 self.tamano=0 self.maxSellos=25
    self.pluma=Pluma.new(pin)
    return self
end
function T:curva(a,b,c,d,ancho,punta,estilo,col)
    local eco=self.E.trazoEco
    if ancho+punta<.013 or self.n>=(eco and 98 or 148) or (eco and estilo==4 and ancho<1.8) then return end
    local i=self.n+1
    self.n=i
    local h=self.stock[i]
    if not h then
        local a0,a1=copia("Attachment",self.pin),copia("Attachment",self.pin)
        local beam=copia("Beam",self.pin)
        beam.Attachment0=a0 beam.Attachment1=a1
        beam.FaceCamera=true beam.LightInfluence=0 beam.TextureSpeed=0
        h={a=a0,b=a1,f=beam}
        self.stock[i]=h
    end
    local beam=h.f
    local f,m=base(a,b-a)
    local g,n=base(d,d-c)
    h.a.CFrame=f h.b.CFrame=g
    beam.CurveSize0=m beam.CurveSize1=n
    beam.Width0=max(ancho,.002) beam.Width1=max(punta,.002)
    if h.estilo~=estilo or h.eco~=eco then
        h.eco=eco
        h.estilo=estilo
        beam.LightEmission=({.03,.28,.68,1})[estilo]
        beam.Brightness=({.55,1.75,2.85,2.2})[estilo]
        beam.Transparency=alpha[estilo]
        beam.Segments=eco and (estilo==4 and 4 or 6) or (estilo==4 and 6 or 10)
        beam.ZOffset=({-.043,0,.036,.067})[estilo]
    end
    if h.col~=col then h.col=col beam.Color=ColorSequence.new(col) end
    if not beam.Enabled then beam.Enabled=true end
end
function T:pincel(p,a,b,c,w,col,borde)
    if w<.012 then return end
    if borde then self:curva(p,a,b,c,w*1.25,.05*w,1,col.osc) end
    self:curva(p,a,b,c,w,w*.014,2,col.col)
    self:curva(p,a,b,c,w*.38,.002,3,col.nuc)
    if w>.29 then self:curva(p,a,b,c,w*1.81,w*.07,4,col.col) end
end
function T:arco(origen,x,y,a,b,w,col,f)
    local ax,ay,bx,by=cos(a),sin(a),cos(b),sin(b)
    local p=origen+x*ax+y*ay
    local q=origen+x*bx+y*by
    local k=4/3*math.tan((b-a)*.25)
    local j=p+(y*ax-x*ay)*k
    local h=q-(y*bx-x*by)*k
    if f then self:pincel(p,j,h,q,w,col,true)
    else self:curva(p,j,h,q,w,.005,2,col.cla) end
end
local hojas={
    foco="rbxasset://textures/ui/InGameMenu/BackgroundGlow.png",
    polvo="rbxasset://textures/particles/smoke_main.dds",
    estrella="rbxasset://textures/particles/sparkles_main.dds",
    ondas="rbxasset://textures/particles/explosion01_shockwave_main.dds",
    ascua="rbxasset://textures/particles/fire_sparks_main.dds",
}
function T:sello(hoja,pos,w,h,ang,c,alpha,lum)
    if w<.02 or h<.02 or alpha<.016 or self.tamano>=self.maxSellos then return end
    local k=self.tamano+1
    self.tamano=k
    local d=self.sellos[k]
    if not d then
        local at=copia("Attachment",self.pin)
        local pan=Instance.new("BillboardGui")
        pan.Name="Destello"
        pan.Adornee=at pan.LightInfluence=0 pan.AlwaysOnTop=false
        pan.ResetOnSpawn=false pan.ClipsDescendants=false pan.Enabled=false
        local icon=Instance.new("ImageLabel")
        icon.Name="Pincel" icon.BackgroundTransparency=1
        icon.BorderSizePixel=0 icon.Size=UDim2.fromScale(1,1)
        icon.Parent=pan
        pan.Parent=self.pin
        d={at=at,pan=pan,icon=icon}
        self.sellos[k]=d
    end
    local icon=d.icon
    if d.hoja~=hoja then icon.Image=hojas[hoja] d.hoja=hoja end
    if d.c~=c then icon.ImageColor3=c d.c=c end
    if d.al~=alpha then icon.ImageTransparency=clamp(1-alpha,0,1) d.al=alpha end
    if d.lum~=lum then d.pan.Brightness=lum or 1 d.lum=lum end
    if d.ang~=ang then icon.Rotation=ang or 0 d.ang=ang end
    d.at.Position=pos
    d.pan.Size=UDim2.fromScale(w,h)
    if not d.encendido then d.pan.Enabled=true d.encendido=true end
end
function T:limpia()
    self.tamano=0
    self.fuego=nil
    table.clear(self.cambios)
    self:fin(0)
    self.pluma:inicio(false,1,0) self.pluma:fin()
end
function T:fin(desde)
    for i=desde+1,self.visibles or 0 do self.stock[i].f.Enabled=false end
    self.visibles=desde self.n=0
    for i=self.tamano+1,self.prevSellos do
        local item=self.sellos[i]
        item.pan.Enabled=false item.encendido=false
    end
    self.prevSellos=self.tamano self.tamano=0
end
function T:dispara(key,col,p,dir,z,k,o)
    local r=dir:Cross(up)
    if r.Magnitude<.04 then r=Vector3.xAxis else r=r.Unit end
    if #self.cambios>=3 then table.remove(self.cambios,1) end
    table.insert(self.cambios,{tiempo=0,n=key,col=col,p=p,d=dir,r=r,z=z,k=k,y=o.y,hd=o.hd})
    if o.hd then return end
    self.E.luz({p=p,col=col.luz,b=4.9,r=17*z,T=.27,al=function(u)return (1-u)^1.8 end})
    if k==3 then self.E.impacto(.045) end
end
local function fluye(t)
    return 1-(1-clamp(t,0,1))^2.4
end

-- La raíz sigue a los pies, las puntas ceden con la velocidad lateral.
function T:llama(col,datos)
    local viva={col=col,datos=datos,t=0}
    self.fuego=viva
    return function() if self.fuego==viva then self.fuego=nil end end
end
-- Se dibuja junto al kit de golpe si está disponible. La geometría sigue siempre al contacto.
local floor=math.floor
local function fr(x) return clamp(x,0,1) end
local function impulso(t,ini,tope,fin)
    return fluye((t-ini)/(tope-ini))*(1-fr((t-tope)/(fin-tope)))^1.37
end
local function ruido(a,b) return sin(a*17.262+b*93.73+.481)*6172.733%1 end
local function caida(t) return 1-fr(t)^2 end
local function colorido(x)
    local c=x.col
    local a=c.osc:Lerp(c.col,.45)
    local b=c.col:Lerp(c.nuc,.237)
    return {a,b,c.col,c.nuc,c.cla,c.osc,c.col}
end
-- Contraluz con pigmento denso, sin lavar el centro cuando sube el detalle gráfico.
local function estampa(h,o,x,y,w,z)
    local B,C=h.B,h.C
    if z<.04 then return end
    B:tajo(o-y*.61,o+y*.55,w*1.25,w,C[3],z*.85,17)
    B:tajo(o-x*.54,o+x*.46,w*.66,w*.923,C[3],z,13)
end
-- El extremo de la llama y la marca de arrastre quedan desfasados.
local function onda(h,a,b,c,d,w,edge,alpha,s)
    local B,C=h.B,h.C
    local m=w*h.z
    if m<.028 or alpha<.054 or B.n>=B.max then return end
    B:garra(a,b,c,d,m,C,alpha,edge,s)
    if B.low then return end
    B:trazo(a,b,c,d,m*3.75,m*1.857,C[3],alpha,13,12)
    local off=edge*m
    B:trazo(a-off*.55,b-off*.87,c-off*.53,d-off*.153,m*.36,.005,C[1],alpha,8,9)
    B:trazo(a+off*.51,b+off*.74,c+off*.61,d+off*.212,m*.13,.001,C[4],alpha*.937,9,10)
end
local function eco(h,a,b,c,d,w,f,br)
    local pal,B=h.C,h.B
    local W=w*h.z
    if W<.012 or f<.038 or B.n>=B.max then return end
    B:hoja(a,b,c,d,W,.38,br and pal[3] or pal[1],f,br and 3 or 2)
    B:hoja(a,b,c,d,W*(br and .415 or .54),.38,br and pal[4] or pal[3],f,br and 5 or 9)
    if not B.low then B:trazo(a,b,c,d,W*2.89,W*.47,pal[3],f*.8,6,8) end
end
-- Presión de contacto. Se abren dos ejes quebrados en el primer golpe de luz.
local function contacto(h,o,t,r,giro)
    local B,C,hd=h.B,h.C,h.hd
    local z=h.z*r
    local u=fr(t/.316)
    local k=impulso(t,-.012,.057,.287)*(hd and .71 or 1)
    if k<.025 then return end
    local x=(h.X*cos(giro)+h.Y*sin(giro))*z
    local y=(h.Y*cos(giro)-h.X*sin(giro))*z
    local p=o+h.eye*min(1.48,z*1.54)
    local expo=clamp(1.01-1.49*u,.27,1)*k
    h.T:sello("foco",p,9.75*z,8.71*z,giro*57.3,C[3],k*.94,2.36)
    h.T:sello("polvo",p,3.8*z,3.26*z,84*u,C[3],k*.9,2.29)
    h.T:sello("estrella",p+h.eye*.13,5.78*z,5.34*z,giro*57.3,C[4],k*.9,2.23)
    h.T:sello("foco",p+h.eye*.174,4.6*z,3.46*z,91,C[4],expo*.93,1.39)
    h.T:sello("ascua",p+h.eye*.069,9.51*z,7.78*z,u*16,C[4],k*.97,2.25)
    local e=fluye(u*2.62)
    estampa(h,p,x*8.4,y*5.12,z*6.69,k)
    for i=1,(B.low and 5 or 10) do
        local a=2.4*i+giro
        local d=x*cos(a)+y*sin(a)
        local v=y*cos(a)-x*sin(a)
        local l=(1.23+ruido(i,6)*2.21)*(.62+e*.71)
        local w=(.57+ruido(i,4)*1.039)*k*z
        local j=p-d*.15
        local q=p+d*l+v*.37*sin(i*3.1)
        B:tajo(j,q,w,.001,C[6],k,1)
        B:tajo(j,q-v*.067,w*.832,.001,C[3],k,2)
        if not B.low then B:tajo(j,q-d*.49,w*.425,.001,i%2==0 and C[4] or C[2],k,5) end
    end
    local h1=(2.32+1.971*e)
    B:brillo(p+h.eye*.075,x,y,h1,.649*k*z,C,k,.681)
    B:tajo(p-x*1.7,p+x*h1,z*k*.73,.001,C[4],k,5)
    B:tajo(p-y*1.67,p+y*h1*.737,z*k*.83,.001,C[4],k,5)
end
-- Grieta angular en XZ, con ramal abierto que queda vivo tras el pico.
local function grieta(h,centro,v,amplitud,t,seed,grosor)
    local B,C=h.B,h.C
    if t<=0 or t>.79 then return end
    local l=fluye(t/.297)*amplitud
    local peso=(1-fluye((t-.316)/.531))*grosor
    local u=v:Cross(up)
    local x=centro
    for i=1,4 do
        local e=(i*.25-.06+.11*ruido(seed,i))
        local y=centro+v*e*l+u*l*(ruido(i,seed)*.208-.104)
        local w=(1.197-i*.22)*peso
        B:tajo(x,y,w*2.04,w*1.29,C[6],1,1)
        B:tajo(x,y,w,w*.45,C[3],.96,2)
        if i<=2 and not B.low then
            B:tajo(x,y,w*.41,w*.23,C[4],1,5)
            B:tajo(y,y+v*l*.07+u*l*(i%2==0 and -.157 or .193),w*.66,.001,C[3],1,3)
        end
        x=y
    end
end
-- Piedras de tinta. La sombra y dos caras se construyen con planos en el espacio de impacto.
local function grava(h,p,v,t,s,seed,frente)
    local B,C=h.B,h.C
    local u=fr(t)
    if u>=1 or u<=0 then return end
    local out=fluye(u*.73)
    local eje=v*(.67+out*5.78)+up*(.066+u*(1-u)*(seed%5+4.48))
    local q=p+eje*h.z
    local m=(seed%2==0 and -1 or 1)*s*h.z*(.37+.63*sin(pi*u))
    local av=u*6.83+seed*4.21
    local lateral=(h.X*cos(av)+h.Y*sin(av))*m
    local alto=(h.Y*cos(av)-h.X*sin(av))*m*.71
    B:tajo(q-alto,q+alto*1.52,abs(m)*1.57,abs(m)*1.03,C[6],1,12)
    B:tajo(q-lateral*.627-alto,q-lateral*.332+alto*1.26,abs(m)*.51,abs(m)*.74,C[1],1,12)
    B:tajo(q+alto-lateral*.65,q+alto*1.328+lateral*.44,abs(m)*.59,.006,C[2],1,3)
    if frente then B:tajo(q,q-v*1.09*h.z-up*.81*h.z,abs(m)*.673,.006,C[3],1,8) end
end
local ataques={}
-- Ascendente. El filo sale detrás del puño, roza el estómago y se cierra arriba.
function ataques.gancho(h)
    local t,p,f=h.t,h.o,h.f
    local d,r,y,z=h.D,h.R,h.U,h.z
    local e=fluye(t/.226)
    local a=p-d*(2.98-1.89*fr(t/.49))-y*1.46
    local b=p+y*.322+r*.69-d*2.16
    local c=p+y*5.27-r*1.541+d*3.73*e
    local dest=p+d*5.15*e-y*2.67+r*1.47
    onda(h,a,b,c,dest,1.96*f,h.Y,f,.418)
    local j=p+h.eye*1.121
    local v=r*1.221+y*.532
    local launch=j-v*1.31-d*2.1
    eco(h,launch,j-v*3.566,j+v*1.41+d*2.12,dest+v*1.62,1.039*f,f,true)
    eco(h,launch-v*.26,j-v*4.621,j+v*1.323+d*3.71,dest+v*2.46,.367*f,f,false)
    h.T:sello("polvo",j+d*2.13,6.26*z,5.412*z,28,h.C[3],f*.821,1.73)
    local w=r*1.81
    eco(h,a+w*.25,b-w*1.22,c-w*.48,dest+w*.34,.57*f,f,true)
    eco(h,p-d*2.117+w*.659,p-y*.27+w*2.13,p+d*3.71+w*1.62,p+d*5.27*e-w*.89,.97*f,f,false)
    for i=1,(h.B.low and 3 or 7) do
        local v=r*cos(i*2.4)+y*sin(i*2.4)
        local pos=p+v*(1.01+.26*i)+d*(i%2-1.8+3.32*fr(t/.5))
        local ext=pos+d*(1.08+e*(1.7+2*ruido(i,5)))
        h.B:tajo(pos,ext,z*(.376+.22*sin(i))*f,.001,h.C[3],f,8)
        h.B:tajo(pos,ext-v*.137,z*.124*f,.001,h.C[4],f,4)
    end
    contacto(h,p,t,1.1,1.27)
end
-- Barrida rasante. Primera estela en el tobillo, segunda estela arrastrada por la inercia.
function ataques.barrida(h)
    local t,p,r,d,u,z=h.t,h.p,h.R,h.D,h.U,h.z
    for j=1,3 do
        local a=t-(j-1)*.042
        local f=impulso(a,0,.088,.489)
        if f<.037 then continue end
        local e=fluye(a/.226)
        local radio=4.97+.81*j
        local alt=(.55-j*.377)
        local o=p+u*alt
        local x,y=o+r*(radio*1.067)-d*.674+u*(.31-1.1*j),o+r*(radio*.788)+d*(radio*1.04)+u*.42
        local c,b=o-r*(radio*.556)+d*(radio*1.12)+u*(.22+j*.39),o-r*radio*e+d*(.92+3.8*(1-e))+u*(1.41+.285*j)
        if j==1 then onda(h,x,y,c,b,1.37*f,up,f,.542)
        else eco(h,x+d*.4,y,c,b,1.193*f/j,f,j==2) end
        local v=u*.33*j
        h.B:trazo(x+v,y+v,c+v,b+v,z*.208*f,.002,h.C[4],f,9,16)
    end
    contacto(h,h.o,t,.962,-.18)
    if h.floor then
        local e=fluye(t/.268)
        for i=1,(h.B.low and 4 or 11) do
            local ang=-1.38+i*.302
            local a=r*sin(ang)+d*cos(ang)
            local side=r*cos(ang)-d*sin(ang)
            local q=h.floor+a*4.01
            if i%2==1 then grava(h,q,side.Unit,(t-.011*i)/.457,.247,i,false) end
            h.B:trazo(q,q+a*.633,q+side*1.818+u*.48,q+side*(e*3.139)+u*.36,h.f*.364*z,.002,h.C[3],h.f,8,9)
        end
    end
end
-- La clavada comprime el eje vertical. El pisotón abre una estrella de fallas desde el pie.
local function quiebre(h,plano)
    local t,z,p=h.t,h.z,h.floor or h.o-up*h.z*1.45
    if plano then p+=h.R*.112 end
    local o=p+up*(.056*z)
    local x,y=Vector3.xAxis*z,Vector3.zAxis*z
    local alto=up*z
    local f=impulso(t,0,.132,.541)
    local golpe=fluye(t/.216)
    if not plano then
        local v=h.D
        local lateral=h.R
        local init=p-v*(6.81-4.16*fr(t/.42))
        onda(h,init-lateral*1.11,init+lateral*.446-v*.92,p-lateral*.56-v*3.3,p+v*.238,1.67*f,lateral.Unit,f,.79)
        eco(h,init+lateral*.67,init+lateral*1.89+v*1.23,p+lateral*.43-v*1.09,p,.69*f,f,true)
    end
    contacto(h,p+alto*(plano and .83 or 1.18),t,plano and 1.34 or .95,plano and .117 or 1.485)
    local B,C=h.B,h.C
    local n=(B.low and 5 or 8)
    for i=1,n do
        local ang=i*2.4+(plano and 0 or .6)
        local u=x*cos(ang)+y*sin(ang)
        local v=y*cos(ang)-x*sin(ang)
        local s=(plano and 1 or .77)*(.841+.36*ruido(i,9))
        local start=o+u*.3
        local rim=o+u*(5.571*golpe*s)+alto*.072
        local altura=plano and (1.14+1.997*ruido(i,5)) or 2.03+3.08*ruido(i,6)
        local q=rim+alto*altura*golpe-v*.375
        local m=start+alto*.581+u*1.19+v*.349
        local b=o+u*(2.51*golpe*s)+alto*(altura*.346)-v*1.091
        local w=f*(1.03+.46*ruido(i,2))*z
        if i<=2 then
            onda(h,start,m,b,q,w/z,up,f,.379)
        else
            eco(h,start,m,b,q,w/z,f,i%2==0)
        end
        if not B.low then
            B:trazo(o+u,m-v*.336,b+u*.58,q+u*.75+alto*.64,w*2.56,w*2.31,C[3],f*.96,13,9)
            B:trazo(start,m,b-v*.49,q+alto*.49,w*.35,.003,C[4],f,8,9)
        end
    end
    for i=1,(B.low and 4 or 9) do
        local ang=i*2.4
        local u=x*cos(ang)+y*sin(ang)
        local v=y*cos(ang)-x*sin(ang)
        grava(h,p+u*.989,(u+v*.4).Unit,(t-i*.009)/(.46+.31*ruido(i,2)),.25+.36*ruido(i,6),i,i%2==0)
    end
    for i=1,(B.low and 3 or 7) do
        local ang=2.4*i
        local u=x*cos(ang)+y*sin(ang)
        grieta(h,o,u.Unit,(plano and 6.971 or 4.97)*z*(.65+.57*ruido(i,4)),t-.011*i,i,(plano and .421 or .31)*z)
    end
end
function ataques.pisoton(h) quiebre(h,true) end
function ataques.clavada(h) quiebre(h,false) end

-- Alternancia de puños, cada uno con su propio reloj de contacto y recuperación.
function ataques.rafaga(h)
    local t,p,r,y,d=h.t,h.p,h.R,h.U,h.D
    local B,C=h.B,h.C
    local sep=.063
    local a=min(8,floor(t/sep))
    for i=a,max(0,a-4),-1 do
        local edad=t-i*sep
        local dir=i%2==0 and -1 or 1
        local f=impulso(edad,-.01,.061,.26)
        local e=fluye(edad/.132)
        local s=r*dir*(.61+.874*ruido(i,1))
        local g=y*(sin(i*1.971)*1.28)
        local fin=p+s*.963+g+d*(.658+ruido(i,5))+h.eye*(1.31+.274*dir)
        local inicial=p-d*(4.863-.532*sin(i))+s*2.034+g*1.39
        local cabeza=fin+d*(2.09*e-.971)
        local a0=inicial:Lerp(fin,min(.98,edad*3.6))
        local b=a0+s*1.158+y*.71
        local c=fin+d*1.24-g*.643+s*.24
        local ancho=f*(i==8 and 1.94 or 1.29)
        if i==a then
            contacto(h,fin,edad,i==8 and 1.23 or .873,dir*.461)
            onda(h,a0,b,c,cabeza,ancho,s.Unit,f,.61)
        else
            eco(h,a0,b,c,cabeza,ancho,f,i%2==1)
        end
        for j=1,(B.low and 3 or 6) do
            local v=(r*cos(j*2.4)+y*sin(j*2.4))
            local cola=a0+v*j*.145
            B:trazo(cola,b+v,c+v*.474,cabeza+v*.47,ancho*.152*h.z,.001,j%2==0 and C[3] or C[4],f,9,8)
        end
        if not B.low then
            local lx=cabeza-h.eye*.137
            B:trazo(lx-s*1.4,lx,s*.3+lx,lx+s*1.635,ancho*3.977,ancho*2.982,C[3],f,13,9)
            B:brillo(lx+h.eye*.314,h.X,h.Y,h.z*.849,h.z*.156,C,f,1.36)
        end
    end
end
-- Hélices abiertas. La rotación encierra el puño, la punta conserva el eje de avance.
function ataques.taladro(h)
    local t,p,d,u,r=h.t,h.p,h.D,h.U,h.R
    local z=h.z
    local B,C=h.B,h.C
    local avance=fluye(t/.337)
    local f=impulso(t,0,.113,.599)
    local largo=.541+8.789*avance
    local fin=p+d*largo
    local punta=fin+d*1.74
    local o=p+d*(-1.12+4.43*fr(t/.654))
    B:tajo(o,punta,z*2.63*f,.001,C[6],f,1)
    B:tajo(o,punta,z*1.633*f,.001,C[3],f,2)
    B:tajo(o,punta,z*.681*f,.001,C[4],f,4)
    for i=1,(B.low and 3 or 5) do
        local ang=i*2.0944+8.72*t+i*.031
        local rad=i<=3 and 2.59 or 3.442
        local v=(u*cos(ang)+r*sin(ang))*rad
        local s=(r*cos(ang)-u*sin(ang))*rad
        local centro=o:Lerp(fin,.508)-v*.693
        local a=o+v
        local b=o+s*1.37+v+d*largo*.196
        local c=centro+s*1.28-d*largo*.077
        local t1=centro-s*1.04+d*largo*.124
        local t2=fin-s*.752+v*.3
        local punta=fin+v*.21+d*.79
        if i<=3 then
            onda(h,a,b,c,centro,1.05*f,v.Unit,f,.437)
            eco(h,centro,t1,t2,punta,.88*f,f,true)
        else
            eco(h,a,b,c,centro,.32*f,f,false)
            eco(h,centro,t1,t2,punta,.27*f,f,true)
        end
        B:trazo(a+v*.199,b+s*.27,c+s*.166,centro-v*.193,z*.273*f,.003,C[2],f,8,13)
    end
    contacto(h,p+d*.25,t,.921,.114)
    if t>.14 then contacto(h,fin,t-.139,.733,.391) end
end

-- Los cortes se intersecan con un retardo. Quedan fragmentos de tinta a cada lado del filo.
function ataques.corte(h)
    local t,p,d,r,u=h.t,h.o,h.D,h.R,h.U
    for i=1,2 do
        local sig=i==1 and -1 or 1
        local a=t-(i-1)*.052
        local f=impulso(a,0,.052,.447)
        if f<.03 then continue end
        local e=fluye(a/.14)
        local s=(d*.742+r*.673)*(.978+sig*.152)
        local l=u*.755*sig+s*.937
        local v=u*.725-s*.546*sig
        local start=p-l*(4.476-1.32*e)
        local b=p-l*1.628-v*1.221
        local c=p+l*2.674-v*.36
        local q=p+l*(5.452*e)+v*.863
        onda(h,start,b,c,q,1.221*f,v.Unit,f,.476)
        eco(h,start-v*.832,b-v*.448,c-v*.978,q-v*(1.021+.782*e),.469*f,f,false)
        eco(h,start+v*.627,b+v*.944,c+v*.442,q+v*.247,.174*f,f,true)
        for j=1,(h.B.low and 4 or 10) do
            local signo=j%2==0 and -1 or 1
            local m=ruido(j,5)*6.791-3.18
            local n=p+l*m+v*signo*(.36+e*(.25+ruido(j,i)))
            h.B:tajo(n,n+l*(.61+ruido(i,j)*1.448)-v*.25,h.z*f*(.102+.279*ruido(j,6)),.001,j%3==1 and h.C[2] or h.C[3],f,8)
        end
    end
    contacto(h,p,t,.931,.741)
end
-- El golpe de pared contrapone los nervios de entrada a un rebote en abanico.
function ataques.choque(h)
    local t,p,d,r,u=h.t,h.o,h.D,h.R,h.U
    local B,C=h.B,h.C
    local f=impulso(t,.012,.11,.519)
    local j=fluye(t/.259)
    local e=fluye(t/.22)
    local q=p+d*.11
    contacto(h,q,t,1.096,1.317)
    for i=1,(B.low and 5 or 9) do
        local a=2.4*i
        local v=r*cos(a)+u*sin(a)
        local s=u*cos(a)-r*sin(a)
        local k=3.91+ruido(2,i)*2.14
        local medio=p+v*(1.74*j)-d*.538
        local b=medio+v*(1.615*j)+s*.614+d*(3.91*j)
        local fin=q+v*(k*e)+d*(2.23+1.6*j)+s*.611
        if i<=3 then onda(h,p-v*.15,medio,b,fin,1.097*f,s.Unit,f,.441)
        else eco(h,p,medio,b,fin,.665*f,f,i%2==0) end
        if i%2==0 then eco(h,p,medio-d*.283,b-d*3,fin-d*5,.462*f,f,false) end
        B:trazo(p-v*.382,medio,b,fin+s*1.03,h.z*3.49*f,h.z*2.74*f,C[3],f,13,9)
    end
    for j=1,6 do
        local v=r*cos(2.4*j)+u*sin(2.4*j)
        grava(h,p+v*.418,(v+d).Unit,(t-.021*j)/.513,.374,j,j%2==1)
    end
end
-- Se hunde el escudo y vuelve. Alrededor del bloqueo quedan lascas angulosas y grietas cortas.
function ataques.bloqueo(h)
    local t,p,d,r,u=h.t,h.o,h.D,h.R,h.U
    local B,C=h.B,h.C
    local k=h.z
    local f=impulso(t,-.016,.092,.561)
    local ab=fluye(t/.19)
    local deform=math.exp(-((t-.076)/.057)^2)
    local centro=p+d*(.18+.86*deform)
    for i=1,6 do
        local ang=i*pi/3+.031
        local v=r*cos(ang)+u*sin(ang)
        local s=u*cos(ang)-r*sin(ang)
        local v1=r*cos(ang+pi/3)+u*sin(ang+pi/3)
        local co=2.131+ab*1.486+.088*sin(2.4*i)
        local a=p+v*co+d*(.94+deform*.26)
        local b=p+v1*co+d*(.94+deform*.26)
        local q=a:Lerp(b,.45)-d*.613
        local w=k*f*(.613+.361*ruido(i,3))
        B:trazo(a,q-s*.467,q+s*.567,b,w*1.27,.006,C[6],f,1,9)
        B:trazo(a,q-s*.467,q+s*.567,b,w,.041,C[3],f,2,9)
        B:trazo(a,q-s*.467,q+s*.567,b,w*.46,.002,C[4],f,4,9)
        B:tajo(centro,v*1.21+centro,w*1.93,.12,C[3],f*.62,6)
        B:trazo(a,a-v*1.13-d*.76,centro+v*.87-d*.7,centro,w*2.211,.443,C[3],f,13,9)
        local j=q-v*.979+d*.361
        local l=centro+v*.87+s*.259-d*.13
        B:tajo(q,j,w*.346,.065,C[3],f,4)
        B:tajo(j,l,.173*f,.005,C[2],f,3)
        if i%2==1 then eco(h,l,j-s*.07,q,a+v*.27,.137*f,f,true) end
        if B.low then continue end
        local g=a+v*.32-d*.091
        B:tajo(g,a+v*.617+s*1.225-d*.362,w*.246,.001,C[3],f,9)
        B:tajo(g,g-d*2.111+v*.473,.348*f,.001,C[3],f,8)
        B:brillo(g,s.Unit,v.Unit,.52*k,.113*k,C,f,.782)
    end
    contacto(h,centro,t,.832,.622)
    for i=1,9 do
        local v=r*cos(i*2.4)+u*sin(i*2.4)
        local a=p+v*(1.331+ab*1.279)
        local fin=a-d*(1.281+ab*3.121)+v*1.621
        B:tajo(a,fin,k*.285*f,.001,C[3],f,9)
        B:tajo(a,fin-d*.39,k*.096*f,.002,C[4],f,4)
    end
end
-- Resaca despega en el piso y dobla la cresta hacia el rival. La espuma tiene vida independiente.
function ataques.resaca(h)
    local t,p,d,u,r,z=h.t,h.o,h.D,h.U,h.R,h.z
    local a=h.floor or p-u*3.19
    local av=fluye(t/.261)
    local f=impulso(t,.005,.144,.632)
    local B,C=h.B,h.C
    for j=1,(B.low and 2 or 4) do
        local sig=(j%2==0 and 1 or -1)
        local off=r*(j*.512*sig)
        local q=a-d*2.19+off*.21+u*.143
        local v=a+d*(3.15+j*.659)+off*.534+u*.137
        local b=a+d*(5.79*av)+u*(6.541*av)+off*1.25
        local crest=a+d*(2.538*av)+u*((8.387-j*.413)*av)+off
        local tip=p+d*(.507+.99*av)-u*(.435-.53*j)+off*.679
        local w=f*(j==1 and 2.614 or j==2 and 1.26 or .684)
        if j==1 or j==2 then
            onda(h,q,v,b,crest,w,up,f,.441)
        else
            eco(h,q,v,b,crest,w,f,j==3)
        end
        eco(h,crest,crest-d*3.259+u*1.374,tip-d*3.41+u*1.649,tip,w*.62,f,j~=2)
        B:trazo(q,v,b,crest,w*2.831*z,w*2.763*z,C[3],f*.89,13,13)
        B:trazo(q,v-d*.593,b-d*.821,crest-d*.66,w*.281*z,.002,C[4],f,9,13)
        for i=1,4 do
            local phase=fr((t-.057-.024*i)/(.406+.04*i))
            local g=max(0,sin(pi*phase))
            local pos=crest+(off*.273-d*(1+1.877*ruido(i,j)))*phase+up*(g*1.367-phase^2*3.43)*z
            B:tajo(pos,pos-off*.121+u*(.277+.65*g),g*z*(.18+.26*ruido(i,j)),.002,i%2==0 and C[3] or C[4],f,8)
        end
    end
    contacto(h,p,t,.87,1.321)
end
-- Fauces. Dos mandíbulas cóncavas se cierran y las puntas continúan por inercia.
function ataques.fauces(h)
    local t,p,r,u,d,z=h.t,h.o,h.R,h.U,h.D,h.z
    local B,C=h.B,h.C
    local f=impulso(t,-.003,.113,.572)
    local e=fluye(t/.257)
    local cierre=fluye((t-.051)/.154)
    local run=d*.92+r*.47
    for _,s in {-1,1} do
        local frente=r*(s*.67)
        local v=(u*.931-r*.11-d*.16)*s
        local a=p-run*(3.51-1.14*e)+v*(3.68-2.461*cierre)
        local b=p-run*.467+v*(4.077-1.187*cierre)
        local c=p+run*3.671+v*(5.361-cierre*1.431)+frente
        local q=p+run*(4.068*e)+v*(2.536-4.112*cierre)+frente*.44
        onda(h,a,b,c,q,1.41*f,v.Unit,f,.396)
        eco(h,a+v*.546,b+v*.624,c+v*.991,q+v*1.34,.413*f,f,true)
        for j=1,(B.low and 3 or 5) do
            local g=.23+j*.086
            local o=(a*(1-g)^3+b*3*g*(1-g)^2+c*3*g*g*(1-g)+q*g^3)
            local l=(.69+.758*cos(j*3)^2)*(.77+cierre*1.461)
            local tip=o-v*l+run*1.086
            B:trazo(o,o+run*.69,tip+v*.84,tip,z*f*.673,.001,C[6],f,1,8)
            B:trazo(o,o+run*.934,tip+v*.59,tip,z*f*.476,.001,C[3],f,3,8)
            B:trazo(o,o+run*.964,tip+v*.71,tip,z*f*.19,.001,C[4],f,5,8)
        end
    end
    contacto(h,p,t-.048,1.139,.08)
end
-- Ruptura. La presión abre un vacío negro y deja una fisura intensamente iluminada a mano alzada.
function ataques.ruptura(h)
    local t,p,r,u,d,z=h.t,h.o,h.R,h.U,h.D,h.z
    local B,C=h.B,h.C
    local f=impulso(t,.005,.127,.617)
    local e=fluye(t/.264)
    local a=p-d*1.41+u*.871
    local fin=p+d*(9.148*e)-u*.475
    local centro=a:Lerp(fin,.264)
    for j=1,(B.low and 2 or 4) do
        local sig=j%2==0 and 1 or -1
        local v=(j<=2 and u+r*.572 or r-u*.463)*sig
        local w=j<=2 and 1.181 or .431
        local altura=(2+.491*j)*e
        local k=a+v*(.53*e)
        local b=a+v*(altura*1.573)+d*.613
        local c=centro+v*(altura*.716)+d*4.118
        local q=fin+v*(.54*e)
        if j<=2 then
            B:hoja(k,b-v*.83,c-v*.31,q,3.268*z*f,.41,C[6],f,1)
            onda(h,k,b,c,q,f*w,v.Unit,f,.374)
        else
            eco(h,k,b,c,q,w*f,f,true)
        end
        B:trazo(k,b+v*.79,c+v*1.13,q+v*.37,.409*z*f,.001,C[3],f,8,14)
    end
    local prev=a
    for j=1,9 do
        local i=floor(t*15)%6
        local sign=j%2==0 and 1 or -1
        local q=a:Lerp(fin,j/9)+u*(sign*.647*ruido(i,j))+r*.67*ruido(j,5)
        local m=(1.251-j*.096)*f*z
        B:tajo(prev,q,m,.409*m,C[3],f,2)
        B:tajo(prev,q,m*.427,.211*m,C[4],f,5)
        if j%2==1 then
            local n=q+u*(1.157*sign)+d*.573
            B:tajo(q,n,m*.326,.091,C[2],f,3)
            B:tajo(n,n+d*1.37+u*.217,m*.226,.002,C[3],f,3)
        end
        prev=q
    end
    contacto(h,p,t,.855,-.114)
    if t>.128 then contacto(h,fin,t-.128,.76,.138) end
end

-- Se llama en el reloj de juego. En cámara lenta la misma fase de tinta dura más fotogramas.
function T:accion(x)
    local n=x.n
    local fn=ataques[n]
    local t,z=x.tiempo,x.z
    if not fn or t>=.891 then return end
    local cam=workspace.CurrentCamera
    if not cam then return end
    local cf=cam.CFrame
    local p,d,r=x.p,x.d,x.r
    local v=r:Cross(d)
    if v.Magnitude<.002 then v=Vector3.zAxis else v=v.Unit end
    local o=p
    if n=="barrida" then o+=d*3.49 end
    if n=="pisoton" and x.y then o=V(p.X,x.y+.59,p.Z) end
    local eye=cf.Position-o
    if eye.Magnitude<.004 then eye=-cf.LookVector else eye=eye.Unit end
    x.C=x.C or colorido(x)
    local h=x.H or {}
    x.H=h
    h.T=self h.B=self.pluma h.C=x.C h.t=t h.o=o h.p=p h.z=z h.k=x.k h.hd=x.hd
    h.X=cf.RightVector h.Y=cf.UpVector h.eye=eye
    h.R=r*z h.D=d*z h.U=v*z
    h.floor=x.y and V(p.X,x.y+.068,p.Z)
    h.f=impulso(t,0,.086,.523)
    fn(h)
    local brush=h.B
    local rem=fr((t-.028)/.591)
    if not x.hd and rem>0 and rem<1 then
        local K=h.C
        local bajo=n=="pisoton" or n=="clavada"
        local altura=bajo and (h.floor or o) or o
        local escala=bajo and 1.23 or .97
        local alcance=fluye(rem*1.437)*escala
        local a=impulso(t,0,.106,.521)
        self:sello("foco",altura+up*(bajo and .754 or 0),12.65*z,8.47*z,11,K[3],a*.778,2.51)
        self:sello("ascua",altura+up*(bajo and 2.04 or .711),10.64*z,9.26*z,13*rem,K[3],a*.96,2.511)
        for i=1,(brush.low and 3 or 7) do
            local l=2.39*i
            local axis=bajo and V(cos(l),.141,sin(l)) or h.X*cos(l)+h.Y*sin(l)+eye*.123
            local n0=altura+axis*(1.491+ruido(i,9)*4.655)*alcance*z+up*(bajo and .287 or .03)*z
            local w=(.88+1.51*ruido(i,7))*(.77+1.246*alcance)*z
            local k=ruido(i,6)
            self:sello("polvo",n0,w,w*(.417+.65*k),-l*57.29+rem*16,K[3],a*.737,1.98)
            if i%2==0 then self:sello("estrella",n0+axis*.624,w*.677,w*.485,l*50,K[4],a*.823,1.89) end
        end
    end
end

-- Destellos y esquirlas ligeras, orientadas por el vector de salida.
function T:pinta(x)
    local h=x.H
    if not h then return end
    local name=x.n
    local B,C,t=h.B,h.C,x.tiempo
    local u=(name=="rafaga" and max(0,t-.412) or t)/.591
    if u>=1 then return end
    local d=h.D*.28
    if name=="clavada" or name=="pisoton" then d=up*h.z*.762 end
    local p=h.o
    if name=="clavada" and h.floor then p=h.floor+up*.69 end
    local z=h.z
    local F=(1-u)^1.352
    for i=1,(B.low and 12 or 24) do
        local g=3.73*i
        local v=(h.X*cos(g)+h.Y*sin(g)+h.eye*cos(i*2.81)*.281)*z+d
        local l=1.174+fluye(u*1.186)*(2.96+ruido(39,i)*4.061)
        local inicio=p+v*l-up*(u*u*3.45*z)
        local fin=inicio+v*(.64+1.941*ruido(3,i))*F
        local w=z*F*(.065+ruido(7,i)*.191)
        self:curva(inicio,inicio+v*.47,fin-v*.16,fin,w,.001,2,i%3==2 and C[2] or C[3])
        if i%2==1 then self:curva(inicio,inicio+v*.42,fin-v*.24,fin-v*.071,w*.46,.001,3,C[4]) end
    end
end

-- La reserva arrastra solamente la punta. La raíz nace de la planta de los pies.
function T:brasa(dt)
    local f=self.fuego
    local st=f.datos
    f.t+=dt
    local t,c,p=f.t,f.col,st.p
    local lag=(st.v or Vector3.zero)*.057
    if lag.Magnitude>2.1 then lag=lag.Unit*2.1 end
    local target=st.ataca and 1 or 0
    f.pulso=(f.pulso or 0)+(target-(f.pulso or 0))*(1-math.exp(-dt*(st.ataca and 24 or 9)))
    local presion=f.pulso
    local I=clamp(st.I or .75,.17,1.58)
    local tallo=(st.alto or 1)*fluye(t*5.8)*(.87+.15*I+.26*presion)
    local view=workspace.CurrentCamera.CFrame
    local eye=-view.LookVector
    local der=V(view.RightVector.X,0,view.RightVector.Z)
    if der.Magnitude<.05 then der=Vector3.xAxis else der=der.Unit end
    local fondo=up:Cross(der)
    local brush=self.pluma
    local eco=brush.low
    local n=eco and 6 or 10
    local col={c.osc,c.cla,c.col,c.nuc,c.cla,c.osc,c.col}
    local tinta=c.osc:Lerp(c.col,.38)
    for i=1,n do
        local signo=i%2==1 and -1 or 1
        -- Las dos bocas interiores van detrás del tórax cuando la cámara está a su altura.
        local k=math.ceil(i/2)
        local a=(t*(1.39+.31*sin(2.51*i))+.712*i)%1
        local amt=sin(pi*a)
        local u=sin(3.32*t+i*2.34)
        local offset=.46*sin(t*2.21+i)*(.56+.31*k)
        local side=der*signo
        local radial=side*(k==1 and .845 or k==4 and .46 or .954)+fondo*(k==1 and .38 or k==4 and .98 or k==3 and -.28 or .035)
        local r=radial.Unit
        local lejos=clamp(1.27-max(0,r:Dot(eye))*.9,0,1)
        local front=k==3
        local alpha=clamp(I*(.631+amt*.827)*lejos,0,1)
        local h=(k==4 and 7.37 or k==1 and 6.51 or front and 2.85 or 4.77)*tallo*(.71+.472*a+.162*u)
        local ancho=(front and .689 or 1.18)*(.77+.343*I)*(.59+.421*amt)*(.99+presion*.27)
        local vuelo=r*(.851+1.05*amt)
        local a0=p+r*(.822+offset*.32)+up*(.075+a*.383)
        local b0=p+r*(2.97+1.06*amt)+up*(h*.227)+fondo*(u*.63)-lag*.25
        local c0=p+r*(1.75+offset)+up*(h*.414)+side*(.27+.803*sin(i*1.42+t*6.71))-lag*.62
        local d0=p+r*(2.157+u*.93)+fondo*(.28+.72*offset)+up*h-lag
        if front then
            b0+=side*.88 c0+=side*.762 d0+=side*.881
        end
        if k>=2 then alpha*=clamp(amt*2.42,0,1) end
        local fuerza=front and .64 or 1
        local A=alpha*fuerza
        brush:trazo(a0,b0,c0,d0,ancho*3.25,ancho*1.023,c.col,A*.88,13,10)
        brush:hoja(a0,b0,c0,d0,ancho*1.39,.35,c.osc,A*.91,1)
        brush:hoja(a0,b0,c0+side*.27,d0,ancho*1.047,.388,tinta,A,7)
        brush:hoja(a0,b0+side*.17,c0+side*.295,d0,ancho*.639,.419,c.col,A,2)
        local borde=side*.16*ancho
        brush:hoja(a0,b0+borde*2.4,c0+borde*2.63,d0,ancho*.19,.39,c.cla,A*.97,3)
        if not eco or i<=2 then
            local fragmento=a0:Lerp(b0,.31)
            brush:trazo(a0,b0+borde*3.28,c0+borde*2.97,d0,ancho*.11,.001,c.nuc,A*.92,9,12)
            brush:trazo(fragmento,b0+vuelo*.64,c0+vuelo*.372,d0+vuelo*.463+up*.76,ancho*.296,.004,c.col,A*.81,8,12)
            brush:trazo(a0,b0+vuelo*.65,c0+vuelo*.438,d0+up*.893,ancho*2.15,ancho*2.25,c.col,A,16,13)
            local tip=d0+up*(.51+.76*a)+r*.181
            brush:tajo(tip,tip+side*.114+up*(.42+amt*.39),ancho*.107,.002,c.cla,A*.81,4)
            if not front and k==2 then brush:brillo(tip,der,up,.361,.108,col,A*.91,1.6) end
        end
    end
end
function T:paso(dt)
    local eco=self.E.trazoEco
    self.pluma:inicio(eco,1,eco and 98 or 197)
    if self.fuego then self:brasa(dt) end
    local items=self.cambios
    for i=#items,1,-1 do
        local x=items[i]
        x.tiempo+=dt
        if x.tiempo>=.94 then table.remove(items,i) else
            if self.accion then self:accion(x) end
            if not x.hd then self:pinta(x) end
        end
    end
    self:fin(self.n)
    self.pluma:fin()
end
return T
