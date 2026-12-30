-- Rig de muestra. Los dos puntos de cada antebrazo representan codo y puño.
-- Cada clave guarda peso, torsión, mirada, codos, puños y apoyos en el espacio del banco.
local R={}
R.__index=R
local v,cf,ang,deg=Vector3.new,CFrame.new,CFrame.Angles,math.rad
local x,y,z=Vector3.xAxis,Vector3.yAxis,Vector3.zAxis
local sin,cos,abs=math.sin,math.cos,math.abs
local function rot(a,b,c) return ang(0,deg(b),0)*ang(deg(a),0,deg(c)) end
local function pose(center,torso,head,e1,f1,e2,f2,feet,tilts)
    return {center,torso,head,e1,f1,e2,f2,feet,tilts}
end
-- feet = pie derecho / avance derecho / pie izquierdo / avance izquierdo.
local rest=pose(v(0,3.005,0),v(-4,-14,1),v(1,12,0),
    v(1.44,3.57,.22),v(1.64,1.81,-.32),v(-1.36,3.48,-.33),v(-1.26,1.89,-1.16),
    { .78,.31,-.73,-.32},{-6,-28,-8, 4,5,7})
local load=pose(v(0,2.63,.02),v(-18,-15,4),v(-20,8,-5),
    v(1.39,2.42,-.03),v(.67,3.57,-1.34),v(-1.28,2.35,-.36),v(-.42,3.36,-1.52),
    {.92,.4,-.82,-.44},{-23,-28,-12,19,9,13})
local open=pose(v(0,3.12,-.04),v(7,2,0),v(12,-5,0),
    v(1.26,3.49,.26),v(2.13,1.98,-.34),v(-1.33,3.52,.11),v(-2.1,1.99,-.53),
    {.82,.22,-.77,-.23},{-6,-28,-9,5,12,10})
local power=pose(v(.02,2.965,0),v(-5,-9,-2),v(-8,6,1),
    v(1.37,3.35,.37),v(1.94,1.71,-.29),v(-1.29,3.43,-.21),v(-1.57,1.95,-1.13),
    {.84,.32,-.78,-.3},{-10,-23,-10,8,9,9})
local wind=pose(v(.09,2.77,.19),v(-11,-55,-10),v(4,41,6),
    v(.88,3.78,1.61),v(1.87,4.84,.48),v(-.8,3.13,-1.12),v(-.52,2.36,-2.38),
    {.94,.65,-.64,-.55},{-12,-54,-11,17,-8,6})
local wind2=pose(v(-.09,2.83,-.22),v(-21,12,14),v(7,-16,-6),
    v(1.5,3.34,-.92),v(.18,3.05,-2.52),v(-1.55,2.72,.52),v(-1.8,1.28,.8),
    {1.02,.61,-.75,-.79},{-22,7,-9,11,28,9})
local cut=pose(v(-.26,2.59,-.54),v(-22,61,8),v(-6,-37,-4),
    v(.16,2.81,-1.84),v(-1.48,1.83,-1.54),v(-1.05,2.49,.47),v(-2.31,3.29,1.32),
    {.9,.79,-.86,-1.06},{-32,33,4,15,51,12})
local upcut=pose(v(.18,3.16,-.38),v(1,-48,-14),v(2,29,4),
    v(1.24,4.23,.2),v(.82,5.42,-1.09),v(-1.17,3.28,-.9),v(-.27,1.79,-1.5),
    {.89,.51,-.81,-.72},{-13,-26,-6,7,9,8})
local catch=pose(v(.12,3.14,.14),v(10,13,11),v(28,-17,4),
    v(1.31,4.45,-.38),v(.94,6.15,-.58),v(-1.38,3.37,.42),v(-1.51,1.89,-.42),
    {.83,.24,-.73,-.29},{-4,-11,-10,6,18,12})
local point=pose(v(-.17,2.78,-.18),v(-16,33,7),v(-4,-25,-5),
    v(.72,3.51,-1.26),v(.11,3.16,-3.12),v(-1.12,3.18,.75),v(-1.93,1.92,.52),
    {.94,.55,-.85,-.6},{-19,4,-12,18,29,11})
local jump=pose(v(.24,3.41,.1),v(3,-38,-9),v(-23,21,0),
    v(.83,4.06,1.06),v(1.94,5.74,.52),v(-1.08,3.35,-.85),v(-.81,2.52,-2.2),
    {.84,.39,-.68,-.25},{-14,-22,-6,13,9,8})
local slam=pose(v(-.01,1.59,-.29),v(-47,34,7),v(-11,-21,5),
    v(.63,1.95,-1.31),v(.32,.19,-1.75),v(-1.16,1.93,.48),v(-2.61,2.69,.54),
    {.84,1.13,-.86,-1.11},{-76,9,-1,12,17,9})
local rise=pose(v(-.1,2.22,-.38),v(-29,24,5),v(9,-18,-2),
    v(.82,2.49,-.92),v(.66,.86,-1.63),v(-1.05,2.44,.17),v(-1.61,1.75,-1.26),
    {.86,.96,-.83,-.78},{-47,7,-5,16,18,11})
local draw=pose(v(0,2.84,.09),v(6,5,0),v(25,-5,0),
    v(1.67,3.31,.17),v(1.02,4.94,-.73),v(-1.61,3.31,.09),v(-1.03,4.94,-.72),
    {.87,.23,-.83,-.26},{-10,-21,-11,6,13,11})
local lift=pose(v(0,3.22,.09),v(9,-1,0),v(34,0,0),
    v(1.54,4.26,-.05),v(.87,5.98,-.76),v(-1.52,4.26,-.1),v(-.92,5.98,-.68),
    {.77,.27,-.84,-.22},{-6,-18,-8,6,12,9})
local segments={
    {{0,rest},{.17,load},{.30,open},{.57,power},{2.58,power},{2.85,rest}},
    {{0,rest},{.24,wind},{.3,wind},{.394,wind2},{.51,cut},{.63,cut},{.755,wind2},{.855,upcut},{1.01,upcut},{1.50,power},{1.88,rest}},
    {{0,rest},{.23,load},{.43,catch},{.69,catch},{.78,point},{.9,wind2},{1.15,point},{1.8,power},{2.18,rest}},
    {{0,rest},{.22,load},{.51,jump},{.594,jump},{.724,slam},{.82,slam},{1.17,slam},{1.59,rise},{2.11,power},{2.46,rest}},
    {{0,rest},{.36,open},{.85,draw},{1.28,lift},{1.52,lift},{1.68,load},{1.81,open},{2.03,power},{2.63,power},{3.16,rest}},
}
function R.new(model)
    local self=setmetatable({model=model,parts={},extra={}},R)
    for _,p in model:GetDescendants() do
        if p:IsA("BasePart") then
            self.parts[p]=p.Transparency
            local host=p:GetAttribute("Parte")
            if host then
                table.insert(self.extra,{part=p,host=model[host],offset=p:GetAttribute("Local"),light=p:GetAttribute("Luz")})
            end
        end
    end
    return self
end
function R:visible(on)
    for p,a in pairs(self.parts) do p.Transparency=on and a or 1 end
end
local function leg(p,pivot,px,pz,r,offset,up)
    local q=rot(r[offset],r[offset+1],r[offset+2])
    local height=abs(q.YVector.Y)+abs(q.XVector.Y)*.49+abs(q.ZVector.Y)*.515
    p.CFrame=pivot*cf(px+q.YVector.X*.79,height+.015+up,pz+q.YVector.Z*.82)*q
end
local function arm(part,pivot,e,f,stretch)
    local axis=e-f
    if axis.Magnitude<.06 then axis=y else axis=axis.Unit end
    local right=axis:Cross(math.abs(axis.Z)>.9 and y or z).Unit
    local size=2+stretch
    part.Size=v(1-stretch*.17,size,1-stretch*.18)
    part.CFrame=pivot*CFrame.fromMatrix((e+f)*.5,right,axis,right:Cross(axis))
    return (e+f)*.5-axis*(size*.5)
end
local function ramp(t,a,b)return math.clamp((t-a)/(b-a),0,1)end
function R:sample(id,t,pivot,accent,aura)
    local keys=segments[id];local p,q=keys[1],keys[1]
    local real=t
    if id==1 and aura then t=math.min(t,2.17) end
    for n=2,#keys do p=keys[n-1];q=keys[n];if t<=q[1] then break end end
    local g=ramp(t,p[1],q[1])
    g=g*g*(3-2*g)
    local function vec(n)return p[2][n]:Lerp(q[2][n],g) end
    local function mix(n)
        local t={}
        for k,a in p[2][n] do t[k]=a+(q[2][n][k]-a)*g end
        return t
    end
    local model=self.model
    local drift=(aura and id==1) and sin(real*1.6)*1.63 or 0
    local bt=sin(real*4.1)*.043
    local torso=vec(2)
    local head=vec(3)
    local base=cf(vec(1)+v(0,bt,0))*rot(torso.X,torso.Y+drift,torso.Z)
    local spin=(id==2 and (math.max(0,1-abs(t-.385)/.087)+math.max(0,1-abs(t-.747)/.084)) or 0)
    local hit=id==4 and math.max(0,1-abs(t-.65)/.065) or 0
    local jumpY=id==4 and math.max(0,1-((t-.505)/.178)^2)*.48 or 0
    local feet=mix(8);local angles=mix(9)
    model.Torso.CFrame=pivot*base
    model.Head.CFrame=pivot*base*cf(0,1.553,-.027)*rot(head.X+bt*41,head.Y+drift,head.Z)
    leg(model["Right Leg"],pivot,feet[1],feet[2],angles,1,jumpY)
    leg(model["Left Leg"],pivot,feet[3],feet[4],angles,4,jumpY)
    local h0=arm(model["Right Arm"],pivot,vec(4)+y*bt,vec(5)+y*bt,.95*spin+.5*hit)
    local h1=arm(model["Left Arm"],pivot,vec(6)+y*bt,vec(7)+y*bt,.18*spin)
    for _,e in self.extra do
        local localCF=e.offset
        if e.host==model["Right Arm"] then localCF=cf(0,-(spin*.36+hit*.18),0)*localCF end
        e.part.CFrame=e.host.CFrame*localCF
        if e.light then e.part.Color=accent end
    end
    return h0,h1
end
-- Prueba de arrastre: el pie plantado barre el suelo a la velocidad del
-- banco. La trayectoria sale con el talón alto y recupera en el aire.
local carrera={
    {0,-1.055,0,28},{.125,-.258,0,6},{.24,.475,0,-13},{.327,1.03,.016,-32},
    {.421,1.54,.413,-49},{.558,1.768,1.048,-65},{.697,.852,1.179,-36},
    {.816,-.673,.751,3},{.927,-1.319,.218,26}
}
local function pie(f)
    local n=#carrera
    local j=n
    for i=2,n do if f<carrera[i][1] then j=i-1 break end end
    local a,b,c,d=carrera[(j-2)%n+1],carrera[j],carrera[j%n+1],carrera[(j+1)%n+1]
    local du=(c[1]-b[1])%1
    local t=(f-b[1])/du
    local q=t*t*(3-2*t)
    local m1=(t*(1-t)^2)*du/((c[1]-a[1])%1)
    local m2=((t-1)*t*t)*du/((d[1]-b[1])%1)
    local function hermite(k) return b[k]+(c[k]-b[k])*q+(c[k]-a[k])*m1+(d[k]-b[k])*m2 end
    return f<.315 and -1.055+6.37*f or hermite(2),f<.298 and 0 or math.max(0,hermite(3)),hermite(4)
end
function R:vuelta(t,pivot,accent)
    local paso=(t/.61)%1
    local ciclo=paso*math.pi*2
    local bajada=cos((paso-.124)*math.pi*4)
    local s=cos(ciclo-.34)
    local contrapeso=cos(ciclo-.73)
    local shift=.108*cos(ciclo-1.06)
    local alto=3.01-.168*bajada-.034*sin(ciclo*4)
    local giro=rot(-16+2.31*sin(2*ciclo-.44),-18.7*s-2.7,-4.7+5.08*contrapeso)
    local cuerpo=cf(shift,alto,-.164)*giro
    local model=self.model
    model.Torso.CFrame=pivot*cuerpo
    model.Head.CFrame=pivot*cuerpo*cf(0,1.549,-.097)*rot(12.65+1.27*bajada,14.1*contrapeso-4,3.8-3.9*cos(ciclo-.82))
    local function pasoLado(signo,nom)
        local pret=signo<0 and .5 or 0
        local avance,altura,angle=pie((paso+pret)%1)
        local base=signo*(.568+.047*cos(ciclo*2))+.08*shift
        local inclinacion=rot(angle,signo*(-7.76+angle*.148),signo*(-3.4+4.4*contrapeso*signo))
        local elev=abs(inclinacion.YVector.Y)+.51*(abs(inclinacion.XVector.Y)+abs(inclinacion.ZVector.Y))
        local pies=v(base+.835*inclinacion.YVector.X,altura+.016+elev,avance+.917*inclinacion.YVector.Z)
        model[nom.." Leg"].CFrame=pivot*cf(pies)*inclinacion
        local swing=cos(ciclo-.248)*signo
        local c=math.cos(ciclo-.54)*signo
        local elbow=v(shift+signo*(1.354+.126*c),alto-.334+.358*swing*swing+.088*c,.862*swing-.176)
        local vector=v(signo*(-.174+.146*c),.079-.718*c-.227*(1-c*c),-1+.737*c)
        vector=vector.Unit
        local len=2+.101*math.abs(sin(ciclo-.41))
        local center=elbow+vector*(len*.374)
        local up=-vector
        local right=(x-up*up.X).Unit
        local parte=model[nom.." Arm"]
        parte.Size=v(1,len,1)
        parte.CFrame=pivot*CFrame.fromMatrix(center,right,up)
        return center+vector*(len*.5)
    end
    local der=pasoLado(1,"Right")
    local izq=pasoLado(-1,"Left")
    for _,e in self.extra do
        e.part.CFrame=e.host.CFrame*e.offset
        if e.light then e.part.Color=accent end
    end
    return der,izq
end
return R
