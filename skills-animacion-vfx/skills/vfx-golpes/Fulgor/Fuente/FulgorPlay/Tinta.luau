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
-- Los números están en studs y segundos de escena. Las curvas viven en el espacio del sujeto.
local T={}
T.__index=T
local CF,V,mat,clamp=CFrame.new,Vector3.new,Enum.Material,math.clamp
local x,y,z=Vector3.xAxis,Vector3.yAxis,Vector3.zAxis
local zero=Vector3.zero
local function frame(p,v,d)
    local axis=(d<1e-5) and y or v/d
    local side=axis:Cross(math.abs(axis.Y)>.946 and x or y).Unit
    return CFrame.fromMatrix(p,axis,side,axis:Cross(side))
end
local function localPart(name,root)
    local q=Instance.new("Part")
    q.Name=name
    q.Anchored=true
    q.CanCollide=false
    q.CanQuery=false
    q.CanTouch=false
    q.CastShadow=false
    q.Transparency=1
    q.Size=V(.1,.1,.1)
    q.Parent=root
    return q
end
local function avoidNaN(v)
    return math.max(.001,math.min(120,v))
end
local function fadeSequence(src,frac)
    local points={}
    for k,v in src.Keypoints do
        points[k]=NumberSequenceKeypoint.new(v.Time,1-frac*(1-v.Value),0)
    end
    return NumberSequence.new(points)
end

-- Recorte de lectura. Sólo en ángulos donde el fondo del aura pasa delante del avatar.
-- La máscara se calcula en el plano del cuerpo. No se gira la figura para mirar al visor.
local function sourceAt(keys,t)
    if t<=0 then return keys[1].Value end
    local p=keys[1]
    for i=2,#keys do
        local n=keys[i]
        if n.Time>=t then return p.Value+(n.Value-p.Value)*(t-p.Time)/(n.Time-p.Time) end
        p=n
    end
    return p.Value
end
local function cover(m,p,w)
    local pos=p-m.origin
    local front=pos:Dot(m.view)
    if front<=.06 then return 0 end
    local x=math.abs(pos:Dot(m.right))
    local y=math.abs(pos:Dot(m.up))
    local pad=math.min(.96,w*.31)
    if x>3.07+pad or y>3.81+pad then return 0 end
    local d=math.min(3.02+pad-x,3.83+pad-y,front+.38)
    return math.floor(clamp(d*1.63*m.gain,0,1)*3+.5)
end
function T:occlusion(cam,subject,origin)
    local away=cam-subject
    if away.Magnitude<.08 then self.cut=nil;return end
    local v=origin:VectorToObjectSpace(away.Unit)
    local forward=math.max(v.Z,math.abs(v.Y)-.43)
    if forward<-.17 then self.cut=nil;return end
    local r=V(v.Z,0,-v.X)
    if r.Magnitude<.03 then r=x else r=r.Unit end
    local m=self.cut or {}
    m.view=v;m.up=v:Cross(r)
    m.right=r;m.origin=origin:PointToObjectSpace(subject)
    m.gain=clamp((forward+.17)*3.7,0,1)
    self.cut=m
end
local function maskKey(c,p,a,b,q,start,finish)
    if not c then return 0 end
    local A=cover(c,p,start)
    local D=cover(c,q,finish)
    local B=cover(c,(p*8+a*12+b*6+q)/27,(start*2+finish)*.3333333)
    local C=cover(c,(p+a*6+b*12+q*8)/27,(start+finish*2)*.3333333)
    return A+4*B+16*C+64*D
end
local cutLevels={1,.385,.05,0}
local function clipped(cache,level,code)
    if code==0 then return cache.alpha[level] end
    local id=code*17+level
    if not cache.mask then
        cache.mask={};cache.samples={}
        local keys=cache.source.Transparency.Keypoints
        for j=0,6 do cache.samples[j]=1-sourceAt(keys,j/6) end
    end
    local item=cache.mask[id]
    if not item then
        local vals={}
        local last=0
        for j=0,3 do
            local i=code%4
            local v=2*j
            if j>0 then
                vals[v]=NumberSequenceKeypoint.new((v-1)/6,1-cache.samples[v-1]*(level/16)*cutLevels[math.max(i,last)+1],0)
            end
            vals[v+1]=NumberSequenceKeypoint.new(j/3,1-cache.samples[v]*(level/16)*cutLevels[i+1],0)
            last=i
            code=math.floor(code/4)
        end
        item=NumberSequence.new(vals)
        cache.mask[id]=item
    end
    return item
end

local function point(root,name)
    local p=Instance.new("Attachment")
    p.Name=name
    p.Parent=root
    return p
end
function T.new(root,set,low,speed)
    local self=setmetatable({},T)
    self.root=root;self.low=low;self.speed=speed
    self.set=set;self.template=set.Origen;self.scale=1
    self.container=Instance.new("Folder")
    self.container.Name="En vivo"
    self.container.Parent=root
    self.pin=localPart("Pincel",self.container)
    self.pluma=Pluma.new(self.pin)
    self.pools={};self.drawn=0;self.t=0
    self.sellos={} self.tamano=0 self.prevSellos=0
    self.parts={};self.debris=0;self.trails={};self.fx={};self.lights={}
    self.event={};self.pivot=CF()
    for _,src in self.template:GetChildren() do
        if src:IsA("Beam") then
            local values={}
            for i=0,16 do values[i]=fadeSequence(src.Transparency,i/16) end
            self.pools[src.Name]={count=0,items={},source=src,alpha=values,
                weight=src.Width0/math.max(.005,src:GetAttribute("AnchoBase") or src.Width0)}
        end
    end
    return self
end
function T:begin(pivot,t)
    if self.pivot~=pivot then self.pivot=pivot;self.pin.CFrame=pivot end
    self.t=t
    self.pluma:inicio(self.low,self.scale,self.punta or (self.low and 91 or 193))
    if self.fx3 then self.fx3:begin(self) end
    self.debris=0;self.drawn=0
    self.limit=self.bufferCuerpo or (self.low and 116 or 302)
    self.tamano=0
    self.maxSellos=self.bufferBrillo or (self.low and 18 or 42)
    for _,cache in pairs(self.pools) do cache.count=0 end
    for _,f in pairs(self.fx) do f.used=false end
    for _,f in pairs(self.trails) do f.used=false end
    for _,f in pairs(self.lights) do f.used=false end
end
-- P, A, B y Q describen una Bézier cúbica. La dirección X de cada extremo controla su tangente.
function T:curve(kind,p,a,b,q,w0,w1,opacity,seg)
    if opacity<.027 or w0+w1<.005 or self.drawn>=self.limit then return end
    if self.low and kind=="Halo" then return end
    local cache=self.pools[kind];local index=cache.count+1
    local unit=self.scale
    if unit~=1 then
        p,a,b,q=p*unit,a*unit,b*unit,q*unit
        w0,w1=w0*unit,w1*unit
    end
    local item=cache.items[index]
    if not item then
        local start=point(self.pin,"A")
        local finish=point(self.pin,"B")
        local beam=cache.source:Clone()
        beam.Attachment0=start;beam.Attachment1=finish
        beam.Parent=self.pin
        item={b=beam,a=start,z=finish,vis=-1,on=false,n=0}
        cache.items[index]=item
    end
    local line=item.b
    self.drawn+=1;cache.count=index
    local u,v=a-p,q-b
    local m,n=u.Magnitude,v.Magnitude
    item.a.CFrame=frame(p,m<1e-5 and q-p or u,m<1e-5 and (q-p).Magnitude or m)
    item.z.CFrame=frame(q,n<1e-5 and q-p or v,n<1e-5 and (q-p).Magnitude or n)
    if item.cm~=m then line.CurveSize0=m;item.cm=m end
    if item.cn~=n then line.CurveSize1=n;item.cn=n end
    local width0,width1=avoidNaN(w0*cache.weight),avoidNaN(w1*cache.weight)
    if item.wa~=width0 then line.Width0=width0;item.wa=width0 end
    if item.wb~=width1 then line.Width1=width1;item.wb=width1 end
    local steps=seg or cache.source.Segments
    if self.low and steps>4 then steps=math.ceil(steps*.68) end
    if item.n~=steps then line.Segments=steps;item.n=steps end
    local vis=clamp(math.floor(.5+opacity*16),1,16)
    local key=maskKey(self.cut,p,a,b,q,w0,w1)
    if item.vis~=vis or item.mask~=key then
        line.Transparency=clipped(cache,vis,key);item.vis=vis;item.mask=key
    end
    if not item.on then line.Enabled=true;item.on=true end
end
function T:line(kind,p,q,w,d,alpha)
    self:curve(kind,p,p,q,q,w,d,alpha,1)
end
function T:sabre(p,a,b,q,w,d,strength)
    self:curve("Halo",p,a,b,q,w*2.4,d*2.2,strength*.86)
    self:curve("Manto",p,a,b,q,w*1.28,d*1.15,strength)
    self:curve("Filo",p,a,b,q,w*.79,d*.6,strength)
    self:curve("Nucleo",p,a,b,q,w*.22,d*.14,strength)
end
function T:spark(p,dir,size,opacity,layer)
    local a=p-dir*.23;local b=p+dir*.77
    self:line(layer or "Filo",a,p,.001,size,opacity)
    self:line(layer or "Filo",p,b,size,.001,opacity)
end
-- Inicia una tira preexistente entre dos posiciones. Se limpia al reanudar.
function T:trail(id,a,b)
    local f=self.trails[id]
    if not f then
        local u=point(self.pin,"InicioEstela");local v=point(self.pin,"FinEstela")
        local o=self.template.Barrido:Clone()
        o.Attachment0=u;o.Attachment1=v
        o.Lifetime=o.Lifetime/math.max(.1,self.speed)
        o.Parent=self.pin
        f={beam=o,a=u,b=v}
        self.trails[id]=f
    end
    f.a.Position=a*self.scale;f.b.Position=b*self.scale;f.used=true
    if not f.beam.Enabled then f.beam:Clear();f.beam.Enabled=true end
end
function T:particles(id,class,where,source)
    local f=self.fx[id]
    if not f then
        local u=point(self.pin,id)
        local model=source or self.template.Centro[class]
        local o=model:Clone()
        o.Enabled=false
        o.TimeScale=math.min(1,self.speed)
        o.Rate=model.Rate*(self.low and .48 or 1)
        o.Parent=u
        f={a=u,e=o,origin=model,score=source~=nil}
        self.fx[id]=f
    end
    f.a.Position=where*self.scale;f.used=true
    return f
end
function T:flow(id,class,where)
    local f=self:particles(id,class,where)
    if not f.e.Enabled then f.e.Enabled=true end
end
function T:burst(id,class,when,where,mult)
    if self.t<when or self.event[id] then return end
    self.event[id]=true
    if self.t-when>.21 then return end
    local f=self:particles(id,class,where)
    local n=math.max(1,math.floor((f.e:GetAttribute("Cantidad") or 4)*(mult or 1)*(self.low and .58 or 1)+.5))
    f.e:Emit(math.min(80,n))
end
-- Lee los mismos atributos que el botón Emit FX. Si cae un cuadro
-- se conserva el cruce del evento, aunque se haya pasado su tiempo exacto.
function T:score()
    local timeline=self.template:FindFirstChild("Invocar")
    if not timeline then return end
    for _,src in timeline:GetChildren() do
        if not src:IsA("ParticleEmitter") then continue end
        local start=tonumber(src:GetAttribute("EmitDelay")) or 0
        local duration=tonumber(src:GetAttribute("EmitDuration")) or 0
        local age=self.t-start
        if age<0 then continue end
        local id="Acento"..src.Name
        if self.event[id] then continue end
        local shift=tonumber(src:GetAttribute("Vertical")) or 0
        if duration>0 and age>=duration then self.event[id]=true;continue end
        local f=self:particles(id,src.Name,y*(2.83+shift),src)
        if duration>0 then f.e.Enabled=true
        else
            self.event[id]=true
            local n=tonumber(src:GetAttribute("EmitCount")) or 1
            if age<.24 then f.e:Emit(clamp(math.floor(n*(self.low and .47 or 1)+.5),1,100)) end
        end
    end
end
function T:glow(id,pos,intensity,range,color)
    if intensity<=.02 then return end
    local f=self.lights[id]
    if not f then
        local u=point(self.pin,"Luz")
        local o=self.template.Centro.Rebote:Clone();o.Parent=u
        f={u=u,o=o,amount=o.Brightness}
        self.lights[id]=f
    end
    f.used=true
    f.u.Position=pos*self.scale;f.o.Brightness=clamp(intensity*f.amount*(self.lighting or 1),0,9)
    if color then f.o.Color=color end
    if range then f.o.Range=range*self.scale end
    f.o.Enabled=true
end
function T:solid(cf,size,color,alpha,round,flat)
    if alpha<.025 or size.X<.012 or size.Y<.012 or self.debris>=(self.low and 23 or 56) then return end
    self.debris+=1
    local k=self.debris;local e=self.parts[k]
    if not e then
        e=localPart("Fragmento",self.container)
        self.parts[k]=e
    end
    e.Shape=round and Enum.PartType.Ball or Enum.PartType.Block
    e.Material=flat and mat.SmoothPlastic or mat.Neon
    e.Color=color
    e.Size=size*self.scale
    e.CFrame=self.pivot*(cf+cf.Position*(self.scale-1))
    if self.cut then alpha*=cutLevels[cover(self.cut,cf.Position*self.scale,size.X*self.scale)+1] end
    e.Transparency=clamp(1-alpha,0,1)
end
-- Si no hay permiso de imágenes editables, las mismas articulaciones aún
-- pueden sostener una capa de luz, vapor y fragmentos del cliente de Roblox.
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
        local at=point(self.pin,"Grano")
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
    d.at.Position=pos*self.scale
    d.pan.Size=UDim2.fromScale(w*self.scale,h*self.scale)
    if not d.encendido then d.pan.Enabled=true d.encendido=true end
end
function T:finish()
    self.pluma:fin()
    for i=self.tamano+1,self.prevSellos do
        local d=self.sellos[i]
        d.pan.Enabled=false d.encendido=false
    end
    self.prevSellos=self.tamano
    if self.fx3 then self.fx3:finish() end
    for _,c in pairs(self.pools) do
        local all=c.items
        for i=c.count+1,#all do
            local t=all[i]
            if not t.on then break end
            t.b.Enabled=false;t.on=false
        end
    end
    for i=self.debris+1,#self.parts do self.parts[i].Transparency=1 end
    for _,f in pairs(self.fx) do if not f.used and f.e.Enabled then f.e.Enabled=false end end
    for _,f in pairs(self.trails) do if not f.used and f.beam.Enabled then f.beam.Enabled=false end end
    for _,f in pairs(self.lights) do if not f.used and f.o.Enabled then f.o.Enabled=false end end
end
function T:clear()
    self:begin(self.pivot,0)
    self:finish()
    for _,f in pairs(self.fx) do f.e:Clear() end
    for _,f in pairs(self.trails) do f.beam:Clear() end
    table.clear(self.event)
end
function T:rate(v)
    self.speed=v
    for _,f in pairs(self.fx) do f.e.TimeScale=math.min(1,v) end
    for _,f in pairs(self.trails) do f.beam.Lifetime=self.template.Barrido.Lifetime/math.max(.1,v) end
end
function T:move(pivot)
    if self.pivot==pivot then return end
    if self.fx3 then self.fx3:move(pivot) end
    if self.debris>0 then
        local shift=pivot*self.pivot:Inverse()
        for i=1,self.debris do local b=self.parts[i];b.CFrame=shift*b.CFrame end
    end
    self.pivot=pivot;self.pin.CFrame=pivot
end
-- Recolorear sin crear otra copia de las curvas que se están viendo.
function T:palette(set)
    if set==self.set then return end
    self.template=set.Origen;self.set=set
    for name,cache in pairs(self.pools) do
        local src=self.template[name]
        cache.mask=nil;cache.samples=nil
        cache.source=src
        cache.weight=src.Width0/math.max(.005,src:GetAttribute("AnchoBase") or src.Width0)
        for i=0,16 do cache.alpha[i]=fadeSequence(src.Transparency,i/16) end
        for _,it in cache.items do
            local b=it.b
            b.Color=src.Color;b.Texture=src.Texture;b.TextureMode=src.TextureMode
            b.TextureSpeed=src.TextureSpeed;b.TextureLength=src.TextureLength
            b.Brightness=src.Brightness;b.LightInfluence=src.LightInfluence
            b.LightEmission=src.LightEmission;b.FaceCamera=src.FaceCamera
            it.vis=-1;it.n=0
        end
    end
    for _,f in pairs(self.fx) do
        local model=(f.score and self.template.Invocar or self.template.Centro)[f.origin.Name]
        f.e:Clear()
        f.e.Color=model.Color;f.e.Texture=model.Texture
        f.e.Rate=model.Rate*(self.low and .48 or 1)
        f.e.Size=model.Size;f.e.Speed=model.Speed;f.e.Lifetime=model.Lifetime
        f.e.Transparency=model.Transparency;f.e.Brightness=model.Brightness
        f.origin=model
    end
    for _,z in pairs(self.lights) do
        local l=self.template.Centro.Rebote
        z.amount=l.Brightness;z.o.Color=l.Color
    end
    for _,z in pairs(self.trails) do
        z.beam:Clear()
        z.beam.Color=self.template.Barrido.Color
        z.beam.Lifetime=self.template.Barrido.Lifetime/self.speed
    end
end
function T:detail(low)
    self.low=low
    for _,f in pairs(self.fx) do f.e.Rate=f.origin.Rate*(low and .48 or 1) end
end
function T:destroy()
    if self.container then self.container:Destroy();self.container=nil end
end
return T
