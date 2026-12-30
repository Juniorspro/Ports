-- Coreografía R6 local. El bloque de brazo cubre el codo y el puño.
-- Las rotaciones de la mirada son relativas al pecho. Las piernas se apoyan por el extremo.
local P={}
P.__index=P
local V,C,A=Vector3.new,CFrame.new,CFrame.Angles
local clamp,sin,cos,rad,pi=math.clamp,math.sin,math.cos,math.rad,math.pi
local y,z=Vector3.yAxis,Vector3.zAxis
local Z=Vector3.zero
local function rot(v) return A(0,rad(v.Y),0)*A(rad(v.X),0,rad(v.Z)) end
local function ease(t) t=clamp(t,0,1) return t*t*(3-2*t) end
local function remap(t,a,b) return ease((t-a)/(b-a)) end
-- Orden de una pose: centro, pecho, cuello, codo / puño derecho e izquierdo, talones y giros.
local guard={
 V(0,2.96,0),V(-6,-22,-1),V(4,19,0),
 V(1.29,2.84,.14),V(.86,4.14,-1.19), V(-1.45,2.92,-.64),V(-.72,4.08,-1.94),
 V(.92,0,.58),V(-12,-40,-11), V(-.76,0,-.65),V(13,-6,5)}
local coil={
 V(.13,2.66,.17),V(-19,-42,-9),V(11,32,7),
 V(1.21,2.86,1.16),V(1.27,2.26,-.56), V(-1.17,2.84,-.89),V(-.12,3.87,-1.98),
 V(.95,0,.65),V(-28,-48,-10),V(-.82,0,-.88),V(21,7,12)}
local drop={
 V(.2,2.43,-.17),V(-21,-26,-14),V(18,26,7),
 V(1.39,2.42,.59),V(1.17,1.95,-1.15),V(-1.2,2.81,-1),V(-.36,3.75,-2.32),
 V(.98,0,.77),V(-43,-32,-9),V(-.87,0,-1.34),V(25,4,9)}
local hook={
 V(-.11,2.98,-.97),V(-13,27,6),V(16,-24,-4),
 V(.64,2.53,-2.46),V(.11,4.03,-4.14),V(-1.42,2.78,-.07),V(-1.74,2.91,-1.88),
 V(.81,.17,.49),V(-32,5,-6),V(-.82,0,-1.37),V(8,17,7)}
local endhook={
 V(-.19,3.19,-1.27),V(8,49,12),V(4,-32,-7),
 V(.07,4.12,-2.56),V(-.62,5.93,-2.7),V(-1.43,3.26,-.65),V(-2.38,1.81,.31),
 V(.69,.34,.29),V(-37,18,-7),V(-.87,0,-1.47),V(5,23,6)}
local jab={
 V(-.18,2.83,-1.13),V(-16,39,5),V(6,-25,-3),
 V(.78,3.57,-2.36),V(.14,3.67,-4.31),V(-1.16,2.81,-.47),V(-1.37,3.99,-1.88),
 V(.94,.15,.42),V(-41,9,-7),V(-.84,0,-1.55),V(9,21,11)}
local backhand={
 V(.11,2.79,-.97),V(-18,-32,-6),V(7,28,5),
 V(1.31,2.92,-.46),V(1.11,3.96,-1.98),V(-.92,3.47,-2.27),V(-.01,3.7,-4.17),
 V(.94,.09,.42),V(-37,-12,-13),V(-.88,0,-1.47),V(11,-14,6)}
local sweep={
 V(-.14,2.7,-1.17),V(-24,68,15),V(14,-38,-7),
 V(-.43,3.29,-2.34),V(-2.39,2.81,-2.93),V(-1.02,2.76,.36),V(-2.23,2.41,1.56),
 V(.84,.11,.41),V(-47,28,-14),V(-.89,0,-1.48),V(6,43,12)}
local above={
 V(.17,3.01,-.51),V(11,-32,-8),V(-26,22,4),
 V(.99,4.64,.73),V(.4,6.27,-.16),V(-1.27,3.23,-1.03),V(-.59,2.58,-2.56),
 V(.85,.23,.58),V(-36,-19,-14),V(-.64,.31,-1.26),V(27,4,8)}
local hammer={
 V(-.06,2.19,-1.89),V(-44,20,9),V(-1,-16,-4),
 V(.39,3.42,-2.69),V(.16,2.21,-4.51), V(-1.49,2.45,-1.39),V(-2.44,3.21,-.03),
 V(.81,.1,-.07),V(-57,10,-9),V(-.95,0,-2.28),V(13,29,9)}
local kneel={
 V(-.19,1.96,-1.88),V(-41,28,13),V(9,-24,-6),
 V(.42,1.94,-2.98),V(-.07,.47,-4.09),V(-1.51,2.46,-1.43),V(-2.49,2.82,-.11),
 V(.69,0,-.02),V(-73,5,-6),V(-1.07,0,-2.49),V(16,28,8)}
local close={
 V(.06,2.75,.11),V(-15,-9,1),V(5,7,-1),
 V(1.46,2.39,-.16),V(-.14,3.96,-1.46),V(-1.46,2.56,-.67),V(.14,3.63,-2.13),
 V(.89,0,.68),V(-22,-27,-8),V(-.83,0,-.79),V(18,8,6)}
local palms={
 V(0,2.76,-1.22),V(-21,4,1),V(13,-5,0),
 V(1.27,3.11,-1.94),V(.61,3.82,-3.85),V(-1.24,3.21,-2.02),V(-.54,3.6,-3.91),
 V(.93,.19,.42),V(-43,-7,-13),V(-.87,0,-1.44),V(13,17,13)}
local cross={
 V(-.03,2.92,-1.07),V(-13,8,8),V(4,-5,-5),
 V(1.11,3.24,-2.23),V(-.36,4.07,-3.74),V(-1.14,3.46,-1.97),V(.28,2.91,-3.66),
 V(1.01,.15,.49),V(-34,-11,-14),V(-.96,0,-1.67),V(11,16,16)}
local spread={
 V(-.09,3.01,-1.14),V(9,15,5),V(-14,-11,-8),
 V(1.78,3.94,-1.12),V(3.14,5.03,-1.47),V(-1.82,3.59,-1.1),V(-3.39,2.7,-1.46),
 V(1.01,.03,.36),V(-28,-7,-13),V(-.96,0,-1.63),V(13,24,11)}
local kneeUp={
 V(-.44,3.13,-.57),V(7,-38,-7),V(-9,32,7),
 V(1.21,3.47,-.17),V(.51,4.57,-1.36),V(-1.63,3.28,-.97),V(-1.07,2.67,-2.47),
 V(1.13,1.05,-.84),V(-32,-32,-21),V(-.81,0,-.8),V(5,-21,0)}
local stamp={
 V(.11,2.52,-1.1),V(-21,9,9),V(-13,-8,-5),
 V(1.49,3.21,-1.43),V(2.62,2.08,-.42),V(-1.41,2.67,-.82),V(-2.69,3.54,-1.61),
 V(.76,0,-2.26),V(18,9,-8),V(-.81,0,-.08),V(-27,-19,12)}
local displace={
 V(-.06,3.02,.42),V(23,17,11),V(16,-11,-9),
 V(1.49,3.36,.26),V(2.87,2.78,-.76),V(-1.25,3.01,.81),V(-1.69,3.43,-1.09),
 V(.89,.22,.72),V(19,-29,-19),V(-.81,.17,-.63),V(32,8,16)}
local fold={
 V(.07,2.09,.24),V(-39,-24,11),V(-12,18,-9),
 V(1.43,1.69,.28),V(.48,1.91,-1.43),V(-1.49,2.21,-.26),V(-1.07,.89,-1.41),
 V(.94,0,.97),V(-51,-31,-12),V(-.83,0,-.73),V(20,4,12)}
local retract={
 V(-.04,2.79,-.84),V(-17,12,5),V(8,-3,-6),
 V(1.37,2.64,-1.22),V(.64,3.92,-2.71),V(-1.58,2.71,-.88),V(-1.13,3.79,-2.31),
 V(.94,0,.48),V(-34,-14,-12),V(-.81,0,-1.27),V(10,10,7)}
local blocking={
 V(.03,2.79,.08),V(-17,12,-5),V(6,-6,3),
 V(.91,2.77,-1.53),V(-.29,4.37,-1.88), V(-.87,2.87,-1.22),V(.14,4.51,-1.83),
 V(.92,0,.68),V(-20,-19,-12),V(-.84,0,-.87),V(16,15,6)}
local kick={
 V(-.56,3.07,-.91),V(17,56,18),V(-16,-43,-12),
 V(.32,3.1,-2.33),V(-1.49,3.77,-1.99),V(-1.88,3.32,-.21),V(-2.64,2.91,1.56),
 V(.18,2.78,-4.08),V(84,7,-6),V(-.81,0,-.95),V(-3,61,5)}
local kickEnd={
 V(-.83,2.94,-.99),V(9,92,14),V(-6,-55,-12),
 V(-1.46,3.44,-1.93),V(-2.92,4.27,-1.35),V(-1.09,2.99,.49),V(-1.38,1.96,1.98),
 V(-2.52,2.05,-3.06),V(74,43,-11),V(-.82,0,-.97),V(-6,78,-4)}
-- f=0 corresponde al contacto del efecto. Los intervalos cortos son el barrido del golpe.
local keys={
 {{-24,guard},{-12,coil},{-6,drop},{0,hook},{6,endhook},{13,endhook},{28,retract},{54,guard}},
 {{-24,guard},{-13,kneeUp},{-6,kneeUp},{0,kick},{7,kickEnd},{15,stamp},{27,retract},{51,guard}},
 {{-24,guard},{-15,close},{-7,above},{-4,above},{0,hammer},{5,kneel},{14,kneel},{31,retract},{51,guard}},
 {{-24,guard},{-9,coil},{-4,drop},{0,jab},{4,retract},{7,backhand},{10,retract},{13,jab},{16,retract},{19,backhand},{22,retract},{26,jab},{29,retract},{33,palms},{40,retract},{60,guard}},
 {{-24,guard},{-12,coil},{-5,drop},{0,jab},{6,palms},{12,palms},{23,retract},{48,guard}},
 {{-24,guard},{-14,close},{-7,above},{0,jab},{7,sweep},{13,sweep},{25,retract},{53,guard}},
 {{-24,guard},{-17,coil},{-11,palms},{-5,jab},{0,sweep},{14,retract},{46,guard}},
 {{-24,guard},{-9,coil},{-5,coil},{0,jab},{3,jab},{12,backhand},{22,retract},{51,guard}},
 {{-24,guard},{-16,close},{-8,kneeUp},{-4,kneeUp},{0,stamp},{9,stamp},{22,retract},{47,guard}},
 {{-24,guard},{-13,coil},{-5,drop},{0,hook},{9,spread},{14,spread},{26,retract},{48,guard}},
 {{-24,guard},{-13,spread},{-6,spread},{0,cross},{5,cross},{10,close},{19,retract},{48,guard}},
 {{-24,guard},{-11,close},{-5,coil},{0,palms},{6,palms},{13,spread},{26,retract},{50,guard}},
}
local function mezcla(a,b,g)
    if a==b or g<=0 then return a end
    if g>=1 then return b end
    local q=table.create(#a)
    for i,x in a do q[i]=x:Lerp(b[i],g) end
    return q
end
local function muestra(lista,f)
    for i=2,#lista do
        local a,b=lista[i-1],lista[i]
        if f<=b[1] then
            local t=clamp((f-a[1])/(b[1]-a[1]),0,1)
            return mezcla(a[2],b[2],.12*t+.88*ease(t))
        end
    end
    return lista[#lista][2]
end
local function leg(part,basis,foot,angles)
    local q=rot(angles)
    local height=math.abs(q.YVector.Y)+math.abs(q.XVector.Y)*.495+math.abs(q.ZVector.Y)*.5
    local lean=q.YVector*.82
    local p=foot+V(lean.X,height+.012,lean.Z)
    part.CFrame=basis*C(p)*q
end
local function arm(part,basis,a,b,smear)
    local ab=a-b
    local len=math.max(.04,ab.Magnitude)
    local u=ab/len
    if len==.04 then u=y end
    local right=u:Cross(math.abs(u.Z)>.92 and y or z).Unit
    local length=clamp(len,1.83,2.28)+smear
    part.Size=V(1-.11*smear,length,1-.12*smear)
    part.CFrame=basis*CFrame.fromMatrix(b+u*length*.5,right,u,right:Cross(u))
    return length
end
local function figura(r,basis,k,breath,accent,stretch,stretch2)
    local m=r.model
    local torso=C(k[1]+y*breath)*rot(k[2])
    m.Torso.CFrame=basis*torso
    m.Head.CFrame=basis*torso*C(0,1.549,-.032)*rot(k[3]+V(breath*21,0,0))
    leg(m["Right Leg"],basis,k[8],k[9])
    leg(m["Left Leg"],basis,k[10],k[11])
    local u=arm(m["Right Arm"],basis,k[4]+y*breath,k[5]+y*breath,stretch)
    local v=arm(m["Left Arm"],basis,k[6]+y*breath,k[7]+y*breath,stretch2)
    for _,det in r.extra do
        local extra=det.offset
        if det.host==m["Right Arm"] then extra=C(0,(2-u)*.5,0)*extra
        elseif det.host==m["Left Arm"] then extra=C(0,(2-v)*.5,0)*extra end
        det.part.CFrame=det.host.CFrame*extra
        if det.light then det.part.Color=accent end
    end
end
local function placa(parent,color,size,offset)
    local p=Instance.new("Part")
    p.Name="Placa"
    p.Anchored=true p.CastShadow=false p.CanQuery=false p.CanCollide=false p.CanTouch=false
    p.Size=size p.Color=color p.CFrame=offset p.Material=Enum.Material.SmoothPlastic
    p.Parent=parent
end
function P.new(kit,rig,clase)
    local base=kit.Centro.CFrame
    local rival=rig.model:Clone()
    rival.Name="R6 · Oponente"
    local col=Color3.fromRGB
    for _,o in rival:GetDescendants() do
        if o:IsA("BasePart") then
            if o.Name=="Head" then o.Color=col(255,188,156)
            elseif o.Name=="Torso" then o.Color=col(166,46,71)
            elseif o.Name:find("Arm") then o.Color=col(228,79,84)
            elseif o.Name:find("Leg") then o.Color=col(66,42,67)
            elseif not o:GetAttribute("Luz") then o.Color=col(32,12,29) end
        end
    end
    local wall=Instance.new("Folder")
    wall.Name="Pared de choque"
    for i=-3,3 do
        for j=0,2 do
            local g=(i+j+3)%3*4
            placa(wall,col(65+g,81+g,105+g),V(3.96,3.94,.52),base*C(i*4,2+j*4,-7.69))
        end
    end
    return setmetatable({rig=rig,kit=kit,base=base,rival=clase.new(rival),pared=wall},P)
end
function P:activar(activa)
    self.rival.model.Parent=activa and self.kit or nil
    if not activa then
        self.pared.Parent=nil
        for _,r in {"Left Arm","Right Arm"} do self.rig.model[r].Size=V(1,2,1) end
    end
end
function P:contacto(i)
    local p,d=V(0,3.65,-4.23),-z
    if i==1 then p=V(.08,4.04,-4.11) d=V(0,.94,-.34)
    elseif i==2 then p=V(-.43,3.27,-.87)
    elseif i==3 then p=V(.16,2.23,-4.44) d=V(.01,-.95,-.3)
    elseif i==4 then p=V(0,3.7,-4.09)
    elseif i==5 then p=V(.1,3.57,-3.39)
    elseif i==7 then p=V(0,3.96,-7.37) d=z
    elseif i==8 then p=V(0,3.69,-2.93)
    elseif i==9 then p=V(.76,1.53,-2.22)
    elseif i==10 then p=V(.11,3.89,-4.03)
    elseif i>=11 then p=V(-.01,3.58,-3.83) end
    return self.base:PointToWorldSpace(p),self.base:VectorToWorldSpace(d.Unit)
end
local function ataque(i,f)
    local a=muestra(keys[i],f)
    if i==2 and f>=-6 and f<=7 then
        local k=table.clone(a)
        local u=remap(f,-6,0)
        local w=remap(f,0,7)
        local ang=rad(68*(1-u)-49*w)
        local radio=1.53+1.74*u-.19*w
        k[8]=V(-.34+radio*sin(ang)+.52*u,1.05+1.73*u-.73*w,-.86-radio*cos(ang))
        k[9]=V(-32+116*u-10*w, -32+39*u+36*w,-21+15*u-5*w)
        return k
    end
    return a
end
local function reaccion(i,f,k)
    local m=guard
    local empuje,subida,roll,giro=0,0,0,0
    local pot=.52+k*.24
    if i==8 then
        m=mezcla(guard,blocking,remap(f,-15,-2)-remap(f,16,41))
        empuje=.53*(remap(f,0,5)-remap(f,12,39))*pot
        giro=6*empuje
        return m,empuje,0,0,giro
    end
    if i==7 then
        local va=remap(f,-10,-1)-remap(f,4,15)*.23-remap(f,26,58)*.77
        empuje=1.48*va
        m=mezcla(guard,displace,remap(f,-11,-4)-remap(f,5,13))
        m=mezcla(m,fold,remap(f,5,16)-remap(f,21,48))
        return m,empuje,.65*va*(1-remap(f,4,17)),9*va,0
    end
    if i==3 then
        m=mezcla(guard,fold,remap(f,-5,2)-remap(f,18,41))
        empuje=.91*pot*(remap(f,0,8)-remap(f,22,57))
        return m,empuje,0,-12*empuje,10*empuje
    end
    if i==4 and f>=0 and f<32 then
        local tap=math.max(0,sin((f%6)/6*pi))
        return mezcla(guard,displace,.38+.52*tap),.09+.31*tap,0,7*sin(f*.52),9*cos(f*.54)
    end
    if i==4 then f-=32 end
    local launch=(i==1 or i==10)
    local fall=launch and 32 or 24
    local power=remap(f,i==9 and 3 or 0,launch and 7 or 5)
    local slow=remap(f,fall-10,fall+1)
    local rebote=remap(f,fall-5,fall+2)-remap(f,fall+3,fall+18)
    local push=remap(f,0,fall-5)-remap(f,fall+3,fall+30)
    local parte=clamp(f/fall,0,1)
    local altura=4*parte*(1-parte)
    m=mezcla(guard,displace,power*(1-slow))
    m=mezcla(m,fold,.68*rebote)
    empuje=pot*(launch and 1.7 or i==12 and 3.65 or i==9 and 1.07 or 2.27)*push
    subida=(launch and 2.73 or i==9 and 1.48 or .56)*altura*pot
    roll=(i==2 and -23 or i==11 and -16 or 9)*power*(1-slow)
    giro=(i==2 and 43 or -18)*power*(1-slow)
    return m,empuje,subida,roll,giro
end
function P:posar(i,t,k,c)
    local f=t*60-24
    local r,empuje,subida,roll,giro=reaccion(i,f,k)
    local m=ataque(i,f)
    local asc=i==3 and .91*math.max(0,1-((f+6.4)/6.2)^2) or 0
    local base=self.base
    local wall=i==7 and self.kit or nil
    if self.pared.Parent~=wall then self.pared.Parent=wall end
    local protagonista=base*C(0,asc,0)
    local rival=base*C(0,subida,-(i==8 and 5.72 or 4.89)-empuje)*A(0,pi+rad(giro),rad(roll))
    local estira=.73*math.max(0,1-math.abs(f+2.2)/3.3)
    if i==4 and f>0 and f<35 then estira=.47*math.max(0,1-math.abs((f+2)%6-3)/3) end
    if i==2 or i==9 then estira=0 end
    figura(self.rig,protagonista,m,sin(5*t)*.028,c,estira,estira*((i==11 or i==12 or i==4) and 1 or .21))
    figura(self.rival,rival,r,sin(6*t+.62)*.031,Color3.fromRGB(255,87,62),0,0)
    return protagonista:PointToWorldSpace(m[1]-V(0,m[1].Y,0))
end
function P:destruir()
    self.rival.model:Destroy()
    self.pared:Destroy()
end
return P
