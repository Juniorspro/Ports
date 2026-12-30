-- Fulgor: composiciones en el espacio 3D de la figura.
local E={}
local V,C,R=Vector3.new,CFrame.new,CFrame.Angles
local X,Y,Z=Vector3.xAxis,Vector3.yAxis,Vector3.zAxis
local O=Vector3.zero
local pi,sin,cos,sqrt,abs,min,max,exp=math.pi,math.sin,math.cos,math.sqrt,math.abs,math.min,math.max,math.exp
local TAU=2*pi
local red=Color3.fromRGB(251,76,76)
local stone=Color3.fromRGB(61,70,91)
local base=Color3.fromRGB(8,7,24)
local function hash(i,j) return math.sin(71.754*i+47.367*(j or 1)+.212)*4781.063%1 end
local function u(t) return math.clamp(t,0,1) end
local function sm(x) x=u(x);return x*x*(3-2*x) end
local function ramp(x,a,b) return sm((x-a)/(b-a)) end
local function win(t,a,b,c,d) return ramp(t,a,b)*(1-ramp(t,c,d)) end
local function pulse(t,c,w) return math.exp(-((t-c)/w)^2) end
local function dir(a) return X*cos(a)+Z*sin(a) end
local function side(a)return X*(-sin(a))+Z*cos(a) end
local function fine(g,n) return g.low and math.ceil(n*.48) or n end
-- Arco roto de un único trazo. Sus dos radios no tienen por qué coincidir.
local function comma(g,k,at,x,y,start,delta,w0,w1,visible,bump)
    if visible<.024 then return end
    local endA=start+delta
    local d=4/3*math.tan(delta/4)
    local p=at+x*cos(start)+y*sin(start)
    local q=at+x*cos(endA)+y*sin(endA)
    local a=p+(y*cos(start)-x*sin(start))*d
    local b=q-(y*cos(endA)-x*sin(endA))*d
    if bump then a+=bump;b-=bump*.64 end
    g:curve(k,p,a,b,q,w0,w1,visible,13)
end
local function teeth(g,t,o,size,count,k,ang,tilt,alpha)
    local s=fine(g,count)
    for i=1,s do
        local a=ang+TAU*(i+.54*hash(i,8))/s
        local h=dir(a)
        local from=o+h*size*(.22+.23*hash(i,5))
        local dy=Y*(tilt*(hash(i,4)-.12))
        local e=o+(h+dy)*(size*(.64+.68*hash(i,9)))
        g:line(k,from,e,(.02+.073*hash(i,3))*size,.002,alpha*(.38+.62*hash(i,12)))
    end
end
-- Corte de aire rasante: piezas a distintas velocidades, sin una circunferencia cerrada.
local function wake(g,d,pos,dur,range,alpha,seed)
    if d<0 or d>=dur then return end
    local j=d/dur;local k=(1-j)^2
    local r=.28+(1-(1-j)^3)*range
    local a=alpha*(1-j*j)
    local n=fine(g,7)
    for i=1,n do
        local b=i*TAU/n+hash(i,seed)*.42+j*(.6+.43*hash(i,3))
        local length=(TAU/n)*(.26+hash(i,9)*.93)
        local w=(.085+.26*hash(i,seed))*k+.012
        local o=pos+Y*(.056+.17*k*hash(i,4))
        local l=r*(.76+.38*hash(i,seed))
        comma(g,"Filo",o,X*l,Z*l,b,length,w,.001,a)
        if not g.low and i%2==0 then
            comma(g,"Luz",o+Y*.04,X*(l+.06),Z*(l+.06),b+.065,length*.74,.055*k+.02,.002,a)
        end
    end
end
local function spatter(g,d,at,count,dist,height,life,seed)
    if d<0 or d>life*1.25 then return end
    for i=1,fine(g,count) do
        local delay=hash(i,seed+11)*.13
        local f=(d-delay)/(life*(.45+.63*hash(i,seed+2)))
        if f>0 and f<1 then
            local a=hash(i,seed)*TAU
            local vec=dir(a)*(dist*(.27+.77*hash(i,seed+5)))
            local top=height*(.27+.76*hash(i,seed+7))
            local p=at+vec*(1-(1-f)^2)+Y*(top*4*f*(1-f))
            local dv=vec*(.03+.16*(1-f))+Y*top*.6*(1-2*f)
            if p.Y>.02 then
                local w=(.012+hash(i,seed+6)^3*.103)*(1-f*f)
                g:line(i%3==0 and "Nucleo" or i%2==0 and "Hilo" or "Filo",p,p-dv,w,0,1-f^3)
                if i%4==0 and not g.low then
                    g:line("Luz",p+.3*dv,p,w*.12,w,1-f^2)
                end
            end
        end
    end
end
local function star(g,at,sz,w,alpha,rot,k,j)
    if sz<.01 or alpha<.025 then return end
    local a=X*cos(rot)+Y*sin(rot);local b=Y*cos(rot)-X*sin(rot)
    for _,v in {-1,1} do
        g:line(k,at,at+a*sz*v,w,0,alpha)
        g:line(k,at,at+b*sz*v*(j or .71),w*.86,0,alpha)
    end
end
local function spiral(g,t,o,period,phase,width,dest,size,alpha)
    local f=(t/period+phase)%1
    local a=TAU*phase+.25
    local direction=dir(a)
    local p=o+(direction-Y*.15)*size
    local z=direction*size
    local tang=side(a)*size
    local pt=p:Lerp(dest,f)+tang*sin(f*pi)*.49
    local q=p:Lerp(dest,u(f+.22))+tang*sin(u(f+.22)*pi)*.49
    g:curve("Hilo",pt,pt:Lerp(q,.35)+tang*.025,pt:Lerp(q,.62)-z*.023,q,.003,width,alpha*sin(pi*f))
end

-- Un manto con raíces en las caderas, lenguas que se estrangulan y trozos que se separan.
local function flare(g,p,width,height,alpha)
    if alpha<.035 then return end
    local d=Y*height*.5
    g:curve("Resplandor",p-d,p-d*.33,p+d*.33,p+d,width,width,alpha,6)
end
local function bolt(g,p,q,jag,w,seed,alpha,steps,forks)
    if alpha<.035 or w<.004 then return end
    local delta=q-p
    if delta.Magnitude<.04 then return end
    local axis=delta.Unit
    local side=axis:Cross(abs(axis.Z)<.9 and Z or Y).Unit
    local cross=side:Cross(axis)
    local a=p
    local N=g.low and math.max(3,math.floor(steps*.72)) or steps
    for i=1,N do
        local f=i/N
        local r=(i==N and 1 or f+(hash(seed,i+1)-.5)*.61/N)
        local k=sin(pi*r)^.44
        local j=(hash(seed+3,i)*2-1)*jag
        local b=p+delta*r+(side*j+cross*((hash(seed+11,i)-.5)*jag))*k
        if i==N then b=q end
        local m=(1-.71*f)*w*(.87+.46*hash(i,seed+16))
        local u=(b-a)*.024
        if not g.low then g:line("Halo",a-u*1.3,b+u*1.7,m*5,m*3.9,.95*alpha) end
        g:line("Filo",a-u,b+u,m*2.1,m*1.34,alpha*.94)
        g:line("Nucleo",a-u,b+u,m*.76,m*.47,alpha)
        if forks and not g.low and i>1 and i<N and hash(i,seed+18)>.54 then
            local v=side*((hash(i,seed+43)>.5 and 1 or -1)*jag*1.93)
            local x=b+v*.7+axis*(.11+.45*hash(i,seed))
            local y=x+axis*(.15+.3*hash(i+81,seed))-v*.24
            local z=y+v*.8+axis*.57
            g:line("Luz",b,x,m*.51,m*.19,alpha)
            g:line("Hilo",x,y,m*.37,m*.16,.9*alpha)
            g:line("Luz",y,z,m*.23,.001,.9*alpha)
        end
        a=b
    end
end
-- TAJO: dos recorridos oblicuos en distinto plano. El segundo corta el resto del primero.
local function sword(g,dt,dur,id,mid,vec,other)
    if dt<0 or dt>dur then return end
    local f=dt/dur
    local e=1-(1-u(f/.58))^2.22
    local fade=1-ramp(f,.37,1)
    local size=win(f,0,.093,.48,.93)
    local reach=4.95+.45*sin(f*3.14159)
    local a=vec*reach
    local b=other*(2.8+1.2*size)
    local from=.32
    local to=2.86
    local sector=from+(to-from)*e
    local start=from+(sector-from)*ramp(f,.19,.94)*.91
    local length=sector-start
    local w=(.461+.174*id)*size
    local c=mid+Y*(.4-f)*.48-Z*.18
    local front=c+a*cos(sector)+b*sin(sector)
    local back=c+a*cos(start)+b*sin(start)
    local h=(front-c).Unit
    if length>.045 then
        -- Hoja de tinta ancha con filo asimétrico.
        comma(g,"Halo",c,a,b,sector,-length,w*1.62,.002,fade*.72)
        comma(g,"Tinta",c+Z*.12,a*1.01,b*.97,sector,-length,w*1.37,.05,fade)
        comma(g,"Manto",c,a,b,sector,-length,w*.92,.003,fade)
        comma(g,"Filo",c-Z*.051,a*1.04,b*1.049,sector,-length,w*.71,.003,fade)
        comma(g,"Nucleo",c-Z*.08,a*1.087,b*1.103,sector,-length,w*.31,.004,fade)
        comma(g,"Hilo",c-Z*.12,a*1.22,b*1.31,sector-.22,-length*.78,.077*size,.002,fade)
        local l=math.min(.64,length*.48)
        comma(g,"Manto",c,a,b,sector,l,w*.89,.001,fade)
        comma(g,"Luz",c-Z*.08,a*1.087,b*1.103,sector,l,w*.31,.001,fade)
        for n=1,fine(g,16) do
            local offset=.64+.76*hash(n,id)
            local amt=hash(n,7)*.71
            local a0=sector-length*amt
            local s=(.08+.31*hash(n,81))*length
            local v=n%3==0 and "Luz" or "Filo"
            local k=Z*(.7*hash(n,5)-.45)
            local glint=V(.63,.81,0)*sin(7.31*n+id)*.15
            comma(g,v,c+k,a*offset,b*offset,a0,-s,(.028+.23*hash(n,id+2)^3)*size,.003,fade,glint)
        end
        g:trail("filo"..id,front+h*.43,front-h*.19)
        flare(g,front,6,5,fade)
        star(g,front,1.74*size,.195*size,fade,-.35*id,"Nucleo")
        if f<.5 then g:flow("faro"..id,"Ascuas",front) end
    end
end
function E.tajo(g,t,p,q)
    local center=V(.02,2.8,-1.45)
    local punch=pulse(t,.41,.06)+pulse(t,.81,.062)
    local charge=win(t,.05,.25,.28,.39)
    local a=V(.84,.56,.07).Unit
    local b=V(.85,-.51,-.06).Unit
    flare(g,p,4,4,.78*charge)
    star(g,p,1.04*charge,.16,charge,t*3,"Luz")
    if t>.12 and t<.45 or t>.65 and t<.91 then
        g:trail("palma",p+X*.26,p-X*.2)
    end
    sword(g,t-.278,.63,1,center,a,V(.11,.08,-1).Unit)
    sword(g,t-.642,.837,2,center-Z*.42,-b,V(.23,.19,-1).Unit)
    g:glow("golpe",center,.23*charge+1.36*punch,12)
    g:burst("corte1","Ascuas",.38,center-Z*2.03,1.4)
    g:burst("corte2","Chispas",.764,center-Z*2.05,2.1)
    g:burst("corte3","Rafaga",.78,center-Z*2.07,.76)
    for i=1,2 do
        local dt=t-({.39,.76})[i]
        if dt>0 and dt<.89 then
            local f=dt/.89
            local k=(1-f)^2
            local o=center-Z*3.02
            local d=i==1 and a or b
            local r=(3.2+f*4.8)*d
            local pv=o-d*.59
            local m=o+d*.56
            g:line("Filo",pv,o+r,.22*k,0,k)
            g:line("Nucleo",m,o-r,.099*k,0,k)
            spatter(g,dt,o,19,5.24,2.43,.59,11*i)
            if i==2 then
                local hot=pulse(f,.091,.134)
                star(g,o,4.25*hot,.39*hot,hot,.6,"Luz")
                star(g,o,3.48*hot,.21*hot,hot,-.71,"Nucleo")
                flare(g,o,8.2,6.75,.72*hot)
                wake(g,dt-.046,V(0,.03,-1.94),.61,6.4,.75,16)
            end
        end
    end
    return punch*.56
end

-- TRUENO: llamada sobre la palma, descarga y ramas que se abren por el piso.
function E.trueno(g,t,p,q)
    local call=win(t,.11,.49,.61,.779)
    local hit=t-.757
    local contact=V(.12,.085,-3.06)
    local peak=V(-1.42,14.7,-2.18)
    local main=V(.12,4.1,-3.02)
    if call>.02 then
        local seed=math.floor(t*11.5)+9
        local ball=p+Y*.65
        bolt(g,peak,ball,.76,.17,seed,call,8,true)
        for i=1,3 do
            local a=t*(i==3 and -5.7 or 5.1)+i*2.07
            local plane=(dir(i)+Y*.32*i).Unit
            comma(g,"Filo",ball,side(i)*1.39,plane*1.41,a,2.84,.22,.002,call)
            comma(g,"Luz",ball,side(i)*1.37,plane*1.39,a,2.16,.10,.002,call)
        end
        flare(g,ball,5.22,5.67,call)
        star(g,ball,1.68,.29,call,t,"Nucleo")
        g:solid(C(ball),V(.74,.74,.74)*call,Color3.fromRGB(190,250,255),call,true)
        g:glow("carga",ball,.95*call,9)
        if t<.68 then g:flow("dedos","Ascuas",ball) end
    end
    local after=win(hit,-.074,.02,.31,.73)
    if hit>=-.057 and after>.02 then
        local seed=math.floor(hit*16+40)
        local str=1.45*pulse(hit,.039,.076)+.67*pulse(hit,.25,.05)+.44*pulse(hit,.44,.033)
        local w=.16+.29*str
        local joint=main+X*(hash(seed,1)-.5)
        bolt(g,peak,joint,1.36,w,seed,after,7,true)
        bolt(g,joint,contact,.61,w*.9,seed+32,after,5,true)
        bolt(g,p,joint,.38,.11+str*.06,seed*.76,after,5,false)
        if not g.low then
            for s=-1,1,2 do
                local branch=joint:Lerp(peak,.46)+X*(s*1.2)
                local ext=contact+X*(s*(2.3+hash(seed,s)*1.93))+Z*(s*.56)
                bolt(g,branch,ext,1.09,.126,seed+s,after*.84,7,true)
                flare(g,ext,4.1,4.25,after)
            end
        end
        local h=win(hit,-.04,.02,.18,.45)
        g:line("Halo",peak,contact,w*7,w*2.81,h)
        g:line("Luz",contact,peak,.29*h,.002,h)
        flare(g,joint,6.8,12,after)
        flare(g,contact+Y,10,7.6,h)
        star(g,contact+Y*.45,4.2*h,.365,after,-.09,"Nucleo")
        g:glow("foco",joint,.3+str*1.28,16)
    end
    if hit>0 and hit<1.18 then
        local f=hit/1.18
        local a=(1-f)^1.52
        g:glow("suelo",contact+Y*1.22,a*2.05,16)
        for i=1,fine(g,8) do
            local angle=i*TAU/8+hash(i,2)*.64
            local far=contact+dir(angle)*(3.21+hash(i)*4.26)*ramp(f,0,.23)
            if i<4 or hit>.34 then
                bolt(g,contact,far+Y*.016,.52,.106*a,i*35,a,6,false)
            end
        end
        if hit<.74 then g:flow("descarga","Ascuas",contact) end
    end
    g:burst("salto","Rafaga",.768,contact+Y*.5,1.22)
    g:burst("chispa","Chispas",.78,contact+Y*.2,2.42)
    g:burst("tierra","Polvo",.83,contact,.84)
    wake(g,hit,contact,.68,8,.96,3)
    spatter(g,hit,contact,25,6,4.31,.89,27)
    return pulse(hit,.039,.058)*.74+pulse(hit,.26,.047)*.29+pulse(hit,.44,.042)*.08
end
local function corona(g,at,x,y,r,t,amp,count)
    local n=g.low and math.ceil(count*.55) or count
    local a=x*r
    local b=y*r
    local w=r*.14
    for i=1,4 do
        local f=(i-1)*pi*.5+t*.44
        local h=pi*.505
        comma(g,"Halo",at,a*1.02,b*1.02,f,h,w*4.18,w*3.36,amp)
        comma(g,"Manto",at,a*1.037,b*1.037,f,h,w*1.73,w*1.91,amp)
        comma(g,"Filo",at,a*1.026,b*1.026,f,h,w*1.07,w*.84,amp)
        comma(g,"Nucleo",at,a,b,f,h,w*.34,w*.36,amp)
        comma(g,"Hilo",at,a*1.17,b*1.17,f,h*.64,w*.13,0,amp)
        local m=at+a*cos(f)+b*sin(f)
        flare(g,m,r*1.35,r*1.22,amp*.75)
    end
    for j=1,n do
        local f=j*TAU/n+.18*hash(j,43)-t*.24
        local s=.72+.28*math.sin(j*1.68+t*4.1)
        local span=r*(.31+.32*hash(j,60)+.18*hash(j,3))*s
        local dir=x*cos(f)+y*sin(f)
        local tan=y*cos(f)-x*sin(f)
        local start=at+dir*r
        local bend=tan*(span*.56)
        local tip=start+dir*span+tan*(hash(j,11)*.66)
        g:curve(j%3==0 and "Manto" or "Filo",start,start+dir*span*.61-bend,tip-bend*.71,tip,w*(.32+hash(j,6)*.68)*s,0,amp)
        if j%2==0 then
            g:curve("Hilo",start,start+dir*span*.62-bend*.72,tip-bend*.48,tip+dir*.41,w*.13,0,amp)
        end
        if j%4==0 and not g.low then
            local k=tip+dir*.37+tan*.39
            g:spark(k,tan*.28+dir*.66,w*.26,amp,"Luz")
        end
    end
end
local function disc(g,at,a,b,rad,clock,k,gain,seed)
    local r=rad*(1.08+.74*hash(seed,2))
    local f=seed*1.15+clock*(1.35+hash(seed,3)*.8)
    local d=1.05+hash(seed,5)*1.81
    local w=(.041+hash(seed,11)^3*.18)*rad
    local h=sin(clock*1.7+seed)*.02
    local p=a*r
    local q=b*r
    local z=at+Y*(h+.31*hash(seed,1)-.15)
    comma(g,k,z,p,q,f,-d,w,.003,gain)
    comma(g,"Nucleo",z+Y*.054,p,q,f,-d*.7,w*.26,.002,gain*.92)
    if not g.low then comma(g,"Hilo",z-Y*.116,p*1.057,q*1.057,f-.22,-d*.88,w*.13,.002,gain*.83) end
    if seed%3==0 then
        local pos=z+p*cos(f)+q*sin(f)
        flare(g,pos,2.1,2,gain*.84)
        star(g,pos,.66,.086,gain,clock*.7,"Luz")
    end
end
-- ESTALLIDO: caída, fractura radial, corona de fuego y caída balística de piedras.
local function fisuras(g,o,d)
    if d<0 or d>1.55 then return end
    local k=1-ramp(d,.83,1.55)
    local len=ramp(d,0,.21)
    local n=fine(g,10)
    for i=1,n do
        local phi=(i+.79*hash(i,51))*TAU/n
        local m=dir(phi)
        local l=side(phi)
        local old=o
        local reach=(3.2+hash(i,3)*5.1)*len
        for j=1,5 do
            local f=j/5
            local p=o+m*reach*f+l*len*(hash(i,j+3)-.5)*1.43
            local w=(.29-.18*f)*k
            g:line("Tinta",old,p,w*1.8,w*.88,k)
            g:line("Filo",old+Y*.027,p+Y*.027,w*.91,w*.32,k)
            if not g.low and j<=3 then
                g:line("Nucleo",old+Y*.045,p+Y*.045,w*.36,w*.16,k*(1-ramp(d,.064,.69)))
                if j==3 then g:line("Manto",p,p+l*1.6+m*.9,w*.91,0,k) end
            end
            old=p
        end
    end
end
local function roca(g,center,d,i)
    local f=(d-.025-.136*hash(i,91))/(.48+.73*hash(i,63))
    if f<0 or f>1 then return end
    local angle=i*2.405+hash(i,6)*.66
    local m=dir(angle)
    local radius=1.32+hash(i,7)*5.91
    local h=1.12+4.68*hash(i,3)
    local size=(.071+.51*hash(i,4)^2)*(1-ramp(f,.77,1))
    local pt=center+m*(.45+radius*(1-(1-f)^2))+Y*(4*h*f*(1-f)+size*.51)
    g:solid(C(pt)*R(i+f*10,i*2+f*4.8,-f*10.2),V(size*.76,size*1.39,size),i%4==0 and base or stone,1,false,true)
    if f<.57 and not g.low then
        local previous=pt-.09*(m*radius*(1-f)+Y*h*3*(1-2*f))
        g:line("Filo",pt,previous,size*.62,0,.92*(1-f*f))
    end
end
function E.golpe(g,t,p,q)
    local d=t-.724
    local at=V(.32,.101,-1.75)
    local boost=win(t,.18,.5,.68,.745)
    if boost>.019 then
        local endPt=p+V(.17,-.08,-.05)
        g:glow("carga",endPt,boost*.68,9)
        for j=1,fine(g,24) do
            spiral(g,t,at+Y*2.21,.437,j*.358,.087,endPt,4.44,boost)
        end
        g:flow("puño","Ascuas",endPt)
        star(g,endPt,1.52*boost,.26,boost,t*4.76,"Luz")
        flare(g,endPt,7.25,5.5,boost)
        if t>.49 then
            g:trail("caida",p-X*.43,p+X*.44)
            g:curve("Manto",p,p+Y*2,V(3,4,.14),V(2.81,5.37,.46),1.4*boost,0,boost)
            g:curve("Luz",p,p+Y*1.44,V(3.2,4.5,.35),V(3.41,5.7,.13),.58*boost,0,boost)
        end
    end
    local hit=pulse(d,.056,.071)
    local e=win(d,-.024,.059,.188,.528)
    if e>.021 then
        local h=at+Y*.38
        g:glow("centro",h,2.22*hit+e*.8,18)
        star(g,h,8*hit,.93*hit,hit,.15,"Tinta",.81)
        star(g,h-Z*.14,6.9*e,.67*e,e,.08,"Nucleo",.85)
        flare(g,h+Y*1.37,13.3,10,e)
        teeth(g,t,at,6.8,18,"Luz",.58,.76,e)
        if d<.154 then
            local v=V(1,1,1)*(1.13+3.31*ramp(d,0,.14))
            g:solid(C(h),v,Color3.fromRGB(255,248,211),hit,true)
        end
    end
    if d>=0 then
        local rot=.91
        local n=fine(g,12)
        for i=1,n do
            local f=(d-.088*hash(i,2))/(.46+.46*hash(i,45))
            if f>0 and f<1 then
                local a=(i+.45*hash(i,15))*TAU/n+rot
                local m=dir(a)
                local l=side(a)
                local h=(3.6+hash(i,32)*4.58)*(1-.56*max(0,-m.Z))
                local span=1.6+hash(i,33)*3.37
                local growth=1-(1-f)^3.9
                local endpt=at+m*(.8+span*growth)+Y*(h*growth)+l*1.03
                local v=(1-f^2)^2
                local root=at+m*(.36+span*growth*.16)+Y*(f^3*h)
                local j=at+m*(span*(.8+f*.22))+Y*(h*.18*growth)+l*.98
                local k=endpt-m*1.14-Y*(1.37+1.84*hash(i,13))+l*(.76-.54*f)
                local w=(.61+hash(i)*1.6)*v
                g:curve("Manto",root,j,k,endpt,w,.002,v)
                g:curve("Filo",root+Y*.09,j-l*.15,k+Y*.27,endpt+Y*.21,w*.61,0,v)
                g:curve("Nucleo",root+Y*.16,j-l*.29,k+Y*.32,endpt+Y*.07,w*.23,0,v)
                if not g.low then
                    g:curve("Luz",root+m,j+m*1.12,k+m*.53,endpt+m*.86,w*.19,0,v)
                    g:curve("Hilo",root+m*.54,j+m*1.47,k+m*.76,endpt+m*1.13,.063,0,v)
                end
                if i%2==0 then flare(g,j,5.32,5.82,v*.79) end
            end
        end
        for i=1,fine(g,32) do roca(g,at,d,i) end
        g:glow("grietas",at+Y*.34,.43*(1-ramp(d,.38,1.29)),14)
        wake(g,d,at,.59,9.7,.88,3)
        wake(g,d-.108,at,.69,7.49,.93,16)
        spatter(g,d,at,26,7.31,6,.96,78)
        fisuras(g,at,d)
    end
    g:burst("suelo","Polvo",.74,at,2.26)
    g:burst("pedazos","Ascuas",.745,at,3.28)
    g:burst("brasa","Rafaga",.749,at+Y*.36,1.5)
    g:burst("onda","Chispas",.84,at+Y*.67,1.78)
    return hit*.86+pulse(d,.21,.069)*.31
end

function E.eclipse(g,t,p,q)
    local a=win(t,.14,.92,1.54,1.797)
    local d=t-1.81
    local focus=V(0,3.17,-.49)
    local at=focus+Y*((3.75+sin(t*2.97)*.15)*win(t,.21,1.19,1.55,1.81))
    local radius=2.13*a*(1+.095*sin(t*7.83))
    local ax=(X+Y*.21).Unit
    local plane=(Z+Y*.29).Unit
    if a>.026 then
        g:solid(C(at),V(1,1,1)*(1.976*radius),base,1,true)
        flare(g,at+Z*(radius*1.14),radius*6.6,radius*6.2,a)
        local phase=t*1.08+ramp(t,1.41,1.8)*1.63
        corona(g,at-Z*.28,X,Y,radius,phase,a,31)
        for k=1,fine(g,16) do disc(g,at,ax,plane,radius*1.49,phase,k%5==0 and "Luz" or "Filo",a,k) end
        for i=1,2 do
            local finger=i==1 and p or q
            local side=i==1 and 1 or -1
            local edge=at+V(side*1.36,-1.51,0).Unit*radius
            local middle=(finger+edge)*.5
            g:curve("Filo",finger,middle+X*side+Y*.21,edge-Y*.39,edge,.16,.024,a)
            g:curve("Luz",finger,middle+X*side*.81,edge-Y*.49,edge,.048,.005,a)
            g:flow("canal"..i,"Chispas",finger)
            flare(g,finger,3.1,4.5,a)
        end
        g:glow("fuerza",at-Y*2,.76*a,18)
        for i=1,fine(g,32) do
            local phase=(t*(.64+.84*hash(i,2))+hash(i,4))%1
            local phi=i*2.361+.67*t+phase*1.7
            local start=dir(phi)*(2.1+hash(i,5)*5.84)
            local p0=at:Lerp(start+Y*.27,(1-phase)^1.24)
            local l=.058+hash(i,37)^3*.39
            local alpha=a*sin(phase*pi)^.45
            if i%3==1 then
                g:solid(C(p0)*R(t*i,.64*t*i,i),V(l,l*1.16,l*.76),stone,alpha,false,true)
            else
                local off=(p0-at)*.17+side(phi)*.69
                g:line("Hilo",p0,p0+off,l*.47,0,alpha)
            end
        end
    end
    local hit=win(d,-.069,.008,.097,.45)
    local atom=focus-Z*.84
    if hit>.03 then
        local spin=1.14*ramp(d,-.12,.29)
        local flash=pulse(d,.048,.118)
        star(g,atom,11.5*hit,1.78*hit,hit,spin,"Tinta",.67)
        star(g,atom-Z*.21,10.21*hit,1.13*hit,hit,spin,"Filo",.6)
        star(g,atom-Z*.25,8.63*hit,.76*hit,hit,spin,"Nucleo",.68)
        star(g,atom-Z*.27,7*hit,.32*hit,hit,spin+pi*.25,"Luz",.85)
        g:glow("pulso",atom,2.48*flash,17)
        flare(g,atom,16,14,hit)
    end
    if d>0 and d<1.24 then
        local f=d/1.24
        local k=(1-f)^1.56
        for j=1,fine(g,18) do
            local phi=hash(j,2)*TAU
            local r=.91+(1-(1-f)^4)*(4.3+3.35*hash(j,3))
            local x,y=dir(phi)*r,(side(phi)*.58+Y*.81)*r
            local offset=phi+f*2.08
            local tip=atom+x*cos(offset)+y*sin(offset)
            local width=.2+.5*hash(j)*k
            local length=.41+hash(j,8)*1.37
            comma(g,"Manto",atom,x,y,offset,-length,width,0,k)
            comma(g,"Luz",atom+Y*.08,x,y,offset,-length*.86,width*.43,.002,k)
            if j%2==1 then star(g,tip,k*1.31,.103*k,k,t+phi,"Nucleo") end
        end
        wake(g,d,Y*.094,.84,8.56,1,25)
        spatter(g,d,atom,33,7.24,3.24,1.1,11)
    end
    g:burst("nube","Rafaga",1.819,atom,2.14)
    g:burst("suelo","Polvo",1.84,Y*.2,2)
    g:burst("estrellas","Chispas",1.83,atom,4.25)
    g:burst("polvo","Ascuas",1.84,atom,2.4)
    return pulse(d,.025,.097)*.74
end
E.acciones={[2]=E.tajo,[3]=E.trueno,[4]=E.golpe,[5]=E.eclipse}

-- FLUJO | fuego con movimiento interno, porciones delante y detrás del cuerpo.
local rgb,mat,cl=Color3.fromRGB,CFrame.fromMatrix,math.clamp
local nieve=rgb(244,255,255)
local escoria=rgb(9,3,21)
-- fondo, tinte alto, frente, cálido, filo, quemado, tinta
local colores={
    {rgb(12,38,253),rgb(0,224,255),rgb(0,140,255),rgb(123,254,255),rgb(21,253,255),rgb(8,18,87),rgb(10,109,255)},
    {rgb(208,1,42),rgb(255,80,53),rgb(255,26,25),rgb(255,201,129),rgb(255,57,52),rgb(82,0,16),rgb(255,0,33)},
    {rgb(43,0,221),rgb(25,138,255),rgb(21,84,255),rgb(165,234,255),rgb(55,144,255),rgb(18,3,79),rgb(34,67,255)},
    {rgb(249,46,0),rgb(255,205,4),rgb(255,143,0),rgb(255,255,155),rgb(255,183,11),rgb(99,20,1),rgb(255,137,12)},
    {rgb(60,0,182),rgb(210,52,255),rgb(148,11,254),rgb(255,185,253),rgb(248,76,255),rgb(55,6,85),rgb(199,7,255)},
    {rgb(0,102,105),rgb(0,255,167),rgb(8,229,117),rgb(182,255,134),rgb(54,255,149),rgb(0,60,52),rgb(4,240,132)}
}
local function tonos(g) return colores[g.tono or g.set:GetAttribute("Indice") or 1] end
local function flanco(g,r)
    local v=g.vista or -Z
    return r:Dot(v)
end
local function velo(g,r)
    return 1-ramp(flanco(g,r),-.35,.29)
end
local function instante(t,az)
    -- Anticipación hasta 0,15. Sale de un costado antes de franquear el otro.
    local tau=t-.037*cos(az*2.1)
    return ramp(tau,.142,.386),pulse(tau,.354,.095)
end
local function lado(d,n)
    local ax=d:Cross(n)
    if ax.Magnitude<.002 then ax=d:Cross(X) end
    if ax.Magnitude<.002 then ax=d:Cross(Y) end
    return ax.Unit
end
local function brush(g,n,k,p,d,w,face,col,hot,al,br,flip,filo)
    if not g.fx3 or al<.018 or w<=.02 or d.Magnitude<.02 then return false end
    local x=lado(d,face)
    return g.fx3:cel(n,k,mat(p+d*.5,x,d.Unit),w,d.Magnitude,col,hot,al,br,flip,filo)
end
local function suelo(g,n,k,at,w,h,a,c,nuc,al,brillo,flip)
    if not g.fx3 then return end
    local inicio=dir(a)
    return g.fx3:cel(n,k,mat(at,inicio,side(a)),w,h,c,nuc,al,brillo,flip)
end
local function disponibles(g,n)
    return g.fx3 and g.fx3:hay(n)
end
local function inercia(g)
    local v=g.v or O
    return V(-v.X* .064,0,-v.Z* .064)
end
local function escorzo(g,r,altura)
    local z=flanco(g,r)
    return .037+.963*(1-ramp(z,-.085,.64)),altura*(1-.79*ramp(z,-.025,.66))
end
local function brizna(g,t,at,viento,r,h,w,f,i,osc)
    if w<.015 or h<.07 or f<.028 then return end
    local edad=(t*(.84+.59*hash(i,63))+hash(i,47))%1
    local a=sin(i*.65+t*6.37)
    local b=sin(i*.93+t*8.37)
    local s=side(i*2.714-t*.41)
    local d=Y*(h*(.73+.28*sin(t*4+i)))+viento+r*(.44+.5*b)
    local corte=.52+.21*a
    local arc=s*(.36+.39*b)*w
    local p=at
    local q=p+d*corte+arc*.24
    local z=p+d+s*(b*.45)+r*.4
    local ext=s*(w*.47)
    local ow=w*(1.13-.46*edad)
    local cw=w*(.47+.48*abs(b))
    local k=osc and "Carbon" or "Manto"
    local k2=osc and "Tinta" or "Filo"
    g:curve(k,p,p+d*.18+arc,q-arc,q,ow,cw,f)
    g:curve(k,q,q+arc,z-d*.26+arc*1.8,z,cw,.003,f)
    g:curve(k2,p+ext*.19,p+d*.42+arc,q-arc*.68,q+ext*.14,ow*.75,cw*.68,.95*f)
    g:curve("Filo",q+ext*.43,q+arc+ext*.25,z-d*.18+arc*1.64,z,.15*cw,.003,.97*f)
    if not osc then g:curve("Luz",p+ext*.22,p+d*.27+arc*.86,q-arc*.68,q+ext*.28,.28*ow,.006,.96*f) end
    if g.low then return end
    local u=edad*.52+.095
    local pie=p+d*u+ext*.86
    g:curve(k2,pie,pie+d*.12,r*.18+pie+d*.21-arc*.67,pie+d*.28+arc*.16,.2*w,.004,f*sin(edad*pi))
end
-- Trazos pequeños se despegan a ritmos diferentes del fuego grande.
local function escamas(g,t,qty,at,radius,heights,length,f,osc)
    if f<.02 then return end
    for i=1,qty do
        local k=i*2.399963+hash(i,9)
        local a=(hash(i,8)+t*(.63+.87*hash(i,5)))%1
        local theta=k+.79*a+.56*t
        local r=dir(theta)
        local vz=flanco(g,r)
        local y=(.14+.91*a)*heights*(.25+.80*hash(9,i))
        local p=at+r*(radius*(.46+.69*hash(i,4))+.8*sin(a*pi))+Y*y+inercia(g)*a
        local d=Y*(length*(.23+hash(i,3)))+side(theta)*(.26*sin(6*a+i))+r*(.18*a)
        local w=(.018+.139*hash(i,1)^2)*(.29+.71*sin(pi*a))
        local fuerza=f*win(a,.0,.18,.62,1.)*(1-.72*ramp(vz,.61,.91))
        g:curve(i%6==0 and "Manto" or osc and (i%3==1 and "Filo" or "Carbon") or (i%3==1 and "Nucleo" or "Hilo"),p,p+d*.34+r*w*.78,p+d*.70-r*w*1.14,p+d,w,.001,fuerza)
        if w>.09 and i%2==0 then g:line("Luz",p+d*1.33,p+d*1.63,w*.51,.0,fuerza) end
    end
end
local function pie(g,t,tone,op,osc)
    local f=ramp(t,.133,.283)*op
    if f<.014 then return end
    local w=10.11+.42*sin(t*4.7)+pulse(t,.37,.13)*2.16
    if disponibles(g,"rayas") then
        suelo(g,"rayas",0,Y*.056,w,w*1.03,t*1.03,tone[1],tone[5],f*.91,1.55)
        suelo(g,"grieta",0,Y*.038,9.13,9.13,-.71,tone[6],tone[7],f*.95,1.05)
        if not g.low then suelo(g,"halo",0,Y*.031,10.6,10.6,0,tone[1],tone[3],f*.64,1.25) end
    end
    for i=1,fine(g,6) do
        local a=i*2.3999+1.27*t
        local b=(.77*t+hash(i,2))%1
        local r=1.98+b*.81+i*.089
        local k=1.52*sin(b*pi)
        local d=dir(a)
        local v=side(a)
        local p=d*r+Y*(.061+.21*b)
        local q=p+v*k-d*.48*k
        local u=(i%3==1) and "Luz" or "Filo"
        g:curve(u,p,p+v*k*.37,q+v*-.42*k+d*.47*k,q,.003,.116*k,f*sin(pi*b))
        if i%2==0 then
            g:curve(osc and "Carbon" or "Manto",p,p-d*.36+v*.23,p+d*.47+Y*.29,p+d*(.67+.14*i)+Y*(1.11*b+.36),.32*k,.007,f*.92)
        end
    end
    g:glow("Reflejo",Y*.18,(osc and .35 or .45)*f,13.4,tone[7])
end
-- Resplandor por llama y residuos de alta velocidad. Comparte los siete
-- cuadros del pincel alta, los recortes niebla, aro y veta de los golpes.
local function contraluz(g,t,c,osc)
    local b=g.fx3
    if not b or not b:hay("Vela") then return end
    local viento=inercia(g)
    local lim=g.low
    local um=g.look==12
    local cal=g.look==11
    local aurora=g.look==15
    local solar=g.look==13
    local esc=um and 1.31 or (cal and 1.06 or 1)
    local pulso=pulse(t,.331,.077)
    local t0=ramp(t,.151,.304)
    local f=t0*min(1,3.54/(g.grupo or 1))
    if f<.012 then return end
    local dye=um and rgb(14,92,255) or cal and rgb(255,79,0) or aurora and rgb(2,199,195) or c[3]
    local hot=um and rgb(135,253,255) or cal and rgb(255,231,55) or aurora and rgb(117,252,217) or c[2]
    local op=osc and .683 or .946
    if um or solar then op=.851 end
    for i=1,(lim and 5 or 9) do
        local x=i*2.399963+t*.153
        local r,s=dir(x),side(x)
        local w=3.37+1.04*hash(i,51)
        local pulse0=sin(t*4.49+i*2.587)
        local radius=2.41+.57*hash(i,3)+.133*pulse0
        local l=velo(g,r)
        local angle=math.deg(.23*sin(3.28*t+i))
        local len=(7.44+1.05*pulse0+hash(i,7)*1.45)*esc*(.24+.76*f)
        local high=Y*(len*.493)
        local pos=r*radius+high+viento*.39+s*(.343*cos(3.79*t+i))
        local al=l*op*f
        if aurora then pos+=s*1.15*sin(.91*t+1.7*i) end
        if not lim or i%2==0 then
            b:gota("Vela",0,pos,6.67,len*1.45,angle,(osc and c[7] or dye),dye,al*.743,1.78,i%2==0,.73)
        end
        local velocidad=9.93+2.43*hash(i,2)
        -- La columna principal se hace a mano. La flama del kit va del lado
        -- opuesto al ojo, donde perfila el negro y deja libre el centro.
        b:gota("alta",t*velocidad+i*5,pos,w*1.14,len*1.21,angle,dye,hot,al*(osc and .54 or .682),1.64,i%2==0,.91)
        if not lim and i%2==1 then
            local temp=(.614*t+hash(i,52))%1
            local a=sin(pi*temp)
            local br=pos+Y*(temp*2.76)-r*.35
            b:gota("Chorro",i*17+t*27.6,br,w*.94,len*1.17,angle*1.66,hot,nieve,al*a*.83,2.12,i%3==0)
        end
        if um then
            local z=pos+Y*(1.56+.514*sin(t*2.16+i))
            local shade=i%3==0
            b:gota("Pleamar",i*5.7+t*24,z,w*1.46,len*1.103,angle,shade and rgb(9,25,134) or rgb(7,15,20),
                shade and rgb(127,244,255) or rgb(10,65,178),al*.93,shade and 2.17 or 1.21,i%3==2)
        end
    end
    local ojo=g.vista or -Z
    local respira=sin(t*3.28+.35)
    local centro=Y*(3.77+.28*respira)-ojo*1.78
    b:gota("halo",0,centro,15.3,14.87,0,dye,hot,.47*f,1.42,false,.57)
    b:gota("Bruma",0,centro+Y*1.238,14.76,12.97,0,dye,hot,.61*f,1.58)
    local top=Y*(6.851*esc)-ojo*1.079+viento*.64
    b:gota("alta",t*11.76,top,8.36,11.44*esc,6*respira,dye,hot,op*f*(osc and .411 or .624),1.87,false,.76)
    b:gota("Vela",0,top,9.84,10.68,0,dye,hot,f*(osc and .302 or .496),1.59)
    if um or aurora or cal then
        local k=math.floor(t*7.64)%2+1
        local scl=V(.842+.073*respira,.506*esc,.841+.066*respira)
        local piv=C(Y*.036)*R(0,t*(um and -1.23 or aurora and 2.32 or 1.53),0)
        b:malla("helice_roj_"..k,piv,scl,dye,f*(aurora and .282 or .224))
        b:malla("helice_bla_"..k,piv,scl,hot,f*(um and .274 or .234))
        if um then
            b:malla("motas_1",piv,V(.42,.326,.42),nieve,f*.86)
        end
    end
    local n=lim and 7 or 15
    for i=1,n do
        local phase=t*(1.29+.617*hash(i,86))+hash(i,53)
        local u=phase%1
        local k=math.floor(phase)
        local a=TAU*(hash(i+43,k)+u*.091)
        local r,s=dir(a),side(a)
        local e=win(u,0,.147,.611,1)*f
        local rad=2.21+hash(i+182,k)*1.07
        local pos=r*(rad+.993*u)+Y*(.119+u*(1.14+hash(i+67,k)*2.25))+viento*u*.311
        local d=(2.08+1.28*hash(i,k))*(.81+.364*u)
        e*=.353+.647*velo(g,r)
        if solar or cal then d*=1.28 end
        local shade=(osc and hash(i,k)<.64) or cal and hash(i,k)<.29
        b:gota(i%3==2 and "Hoguera" or "Soplo",u*15.8,pos,d,d*(.95+.771*u),37*sin(a*3+u*4.99),
            shade and escoria or dye,shade and c[7] or hot,e,shade and 1.14 or 1.636,i%2==1)
        if i%3==2 then
            local z=pos+(r+s)*u*.52
            b:gota("niebla",u*4,z,d*1.83,d*1.14,t*48+i*74,dye,hot,e*.51,1.47,false,.61)
        end
    end
    local cuenta=lim and 6 or 19
    for i=1,cuenta do
        local t1=t*(.53+.83*hash(i,10))+hash(i,30)
        local u=t1%1
        local k=math.floor(t1)*57
        local theta=TAU*hash(i,k)+u*.31
        local r,s=dir(theta),side(theta)
        local fuerte=u*u
        local top=(7.63+4.59*hash(i,k+9))*esc
        local r0=2.19+1.12*hash(i,k+12)+.43*u
        local pos=r*(r0+.95*fuerte)+Y*(u*top)+s*sin(4*u+i)*.35+viento*u
        local al=f*win(u,.017,.251,.658,1.)*(.23+.77*velo(g,r))
        local ksize=.34+hash(i,k+3)*.83
        local d=ksize*(.64+.72*sin(u*pi))
        if i%5==1 then
            b:gota("Lucero",i,pos,d*1.94,d*1.46,t*41,dye,nieve,al,2.59,i%3==1)
        else
            b:gota(i%2==1 and "Aguja" or "Brasa",1,pos,d,d*(.87+1.36*hash(i,k+5)),18*sin(t*2.41+i),dye,hot,al,2.41)
        end
    end
    if um or cal then
        for i=1,(lim and 3 or 8) do
            local a=i*2.399963+.149*t
            local r=dir(a)
            local v=velo(g,r)
            local tip=r*(2.14+.723*sin(i*3.113+t*3.7))
            local h=(um and 12.23 or 9.45)+.75*sin(i*3+t*7.14)
            local pos=Y*(h*.487)+tip+viento*.61+Z*.108
            local ang=math.deg(math.sin(1.69*t+i)*.144)
            local op=f*(.74+.237*sin(t*7.71+i))*v
            b:gota("Aguja",1,pos,1.63,h*1.054,ang,hot,nieve,op*.88,2.31)
            b:gota("veta",1,pos,.471,h*1.027,ang,dye,hot,op*.84,2.117)
        end
    end
    if b:hay("Retorno") then
        local u=t*.817%1
        local a=win(u,.0,.21,.763,.982)
        local w=9.14+1.36*u+.62*pulso
        
        suelo(g,"Vela",0,Y*.053,w*1.24,w*1.24,.0,dye,hot,f*.674,1.55)
        
    end
end
local function incendio(g,t,osc)
    local color=tonos(g)
    local noche,calor,glaciar=g.look==12,g.look==11,g.look==15
    local n=osc and (g.low and 7 or 11) or (g.low and 6 or 10)
    if (g.grupo or 1)>5 then n=math.ceil(n*.68) end
    local viento=inercia(g)
    local atlas=osc and "Ceniza" or "Pleamar"
    local lleno=disponibles(g,atlas)
    local frente=osc and color[6] or color[1]
    local light=osc and color[7] or color[2]
    if noche then frente=rgb(4,3,15) light=rgb(18,163,255) end
    if calor then frente=rgb(255,18,0) light=rgb(255,192,4) end
    if glaciar then frente=rgb(5,54,115) light=rgb(22,255,233) end
    contraluz(g,t,color,osc)
    local golpe=pulse(t,.331,.081)
    local pausa=win(t,0,.089,.195,.31)
    if pausa>.02 then
        flare(g,-Z*.72+Y*3.3,.51+pausa*1.33,2.8,pausa*.88)
        g:glow("Encender",-Z*.89+Y*3.35,pausa,6.72,color[5])
    end
    for i=1,n do
        local k=i*3.211
        local az=TAU*(i-.18*hash(i,13))/n+.067*sin(t*3.2+i)+.062*t*(osc and -1 or 1)
        local r,z=dir(az),side(az)
        local f,subida=instante(t,az)
        local size=.22+.78*f+.08*subida
        local radio=(2.13+.44*hash(i,28)+.16*sin(4.95*t+k))*size
        local mas=sin(t*(2.9+hash(i,76)*4.31)+k)
        local al,alto=escorzo(g,r,(9.83+1.87*hash(i,24)+.87*mas)*size)
        local anch=(5.48+1.22*hash(i,81)+.57*cos(t*4.33+i))*size
        local a=flanco(g,r)
        if a>.0 then radio+=ramp(a,.05,.80)*.36 end
        local p=r*radio-Y*(.175*size)+Y*2.7*(1-f)
        if noche then alto*=1.31 anch*=1.33
        elseif calor then alto*=1.11 anch*=1.12
        elseif glaciar then alto*=.826+.27*sin(t*2.9+k) anch*=.84 end
        local v=Y*alto+r*(.246+1.54*hash(i,41)+.343*mas)*size+z*sin(4.16*t+i)*.631+viento*(alto/10)
        if noche then v+=r*1.16
        elseif glaciar then v+=z*2.68-r*1.15
        elseif calor then v+=r*1.42+z*1.03 end
        local normal=r+z*(.46*sin(t*1.72+i))
        local op=f*al
        if lleno then
            brush(g,atlas,t*(24.7+6.41*hash(i,11))+hash(i,18)*32,p,v,anch,normal,frente,light,op*(osc and .856 or .87),osc and 1.32 or 1.31,i%2==0)
        else
            brizna(g,t,p+Y*.21,viento,r,alto*.761,anch*.161,op*.731,i,osc)
        end
    end
    if lleno then
        for i=1,(g.low and 3 or 6) do
            local az=i*2.39996-t*.163
            local r,z=dir(az),side(az)
            local f,v=instante(t+.024,i)
            local k=f*velo(g,r)
            local p=r*(1.48+.31*sin(t*4+i))+Y*(.37+.53*hash(i,13))
            local h=6.8+sin(6*t+i)*.75
            local rise=Y*h*f+r*(2.64+.56*sin(4.66*t+i))+viento*.82
            local a=osc and escoria or calor and rgb(247,105,21) or color[3]
            local b=noche and rgb(112,229,255) or osc and color[5] or calor and rgb(255,243,117) or color[4]
            brush(g,atlas,t*(24.71+hash(i,8)*9.3)+i*17,p,rise,4.26+1.06*hash(i,2),r+z*.73,a,b,k,osc and 1.38 or 1.6,i%2==1)
        end
    end
    local empeine=ramp(t,.167,.294)
    pie(g,t,color,1,osc)
    escamas(g,t,fine(g,25),O,3.92,9.75,.64,empeine,osc)
    if lleno then
        local c=noche and rgb(87,215,255) or calor and rgb(255,215,16) or color[5]
        -- Granos y escorias fuera del cono. Una parte queda delante de los
        -- costados del cuerpo. Cuatro filamentos rompen la zona central.
        for j=1,fine(g,16) do
            local k=t*(.73+.87*hash(j+9,511))+hash(j,2)
            local u=k%1
            local seed=math.floor(k)+j
            local a=(j*2.4+.19*t+.597*u)
            local r=dir(a)
            local w=(.741+.647*hash(j,seed))*sin(pi*u)
            local pos=r*(2.84+hash(j,seed)*1.69)+Y*(.87+u*(5.6+5.3*hash(seed,47)))+viento*u
            local al=empeine*win(u,.0,.217,.714,.974)*(.35+.65*velo(g,r))
            if j%4==0 then g.fx3:gota("destello",j/4,pos,w*1.58,w*1.85,t*17,c,nieve,al*.89,2.09)
            else g.fx3:gota("Brasa",0,pos,w,w*1.4,14*sin(t*1.87+j),c,nieve,al*.911,2.141) end
        end
    end
    g:glow("Caja",Y*3.63+Z,empeine*(osc and .25 or .27),9.31,color[3])
    return golpe*.39
end
function E.azul(g,t) return incendio(g,t,false) end
function E.negra(g,t) return incendio(g,t,true) end
function E.chorro(g,t)
    local c=tonos(g)
    local alerta=pulse(t,.29,.075)
    local n=g.low and 5 or 9
    local viento=inercia(g)
    for i=1,n do
        local az=(i+.08*sin(i*1.43))*TAU/n-.71*t
        local r,z=dir(az),side(az)
        local f,k=instante(t+.03,az)
        local a=(t*(.73+.42*hash(i,3))+hash(i,2))%1
        local size=sin(a*pi)
        local al,h=escorzo(g,r,(6.53+4.91*hash(i,4)+size*1.35)*(.24+.76*f))
        local p=r*(1.82+.76*hash(i,5))+Y*(.28-.35*f+.31*a)
        local d=Y*h+r*(.71+.88*sin(3.91*t+i))+z*(1.34*size)+viento
        local w=(2.08+1.84*hash(i,7))*f*(.37+.72*size)
        local v=al*f*win(a,0,.127,.76,1)
        if disponibles(g,"Chorro") then
            brush(g,"Chorro",t*(34+8*hash(i,10))+25*i,p,d,w,r+z*.72,c[3],nieve,v,1.93,i%2==0)
        else
            brizna(g,t,p,viento,r,h*.748,w*.169,v*.84,i*3,false)
        end
        local b=p+d*.24
        g:curve("Luz",b,b+d*.2-r*.73,b+d*.3+z*.17,b+d*.4,.062*size,.0,.92*v)
    end
    return alerta*.41
end
local function ascuas(g,t,p,q)
    local c=tonos(g)
    local f=ramp(t,.111,.252)
    local oscuro=(g.puesta and g.puesta[6] and g.puesta[6].active)
    for i,pt in {p,q} do
        local signo=(i==1 and 1 or -1)
        local r=X*signo
        local u=pt+r*.19
        local d=Y*1.89+r*.46+Z*.36
        local wind=inercia(g)
        local rd=u+d*.48
        local a=signo*1.18+t*3.33
        local n=dir(a)
        local at=u+n*.39
        if disponibles(g,"Chorro") then
            brush(g,oscuro and "Ceniza" or "Chorro",t*33+i*21,at-Y*.53,d+wind*.27,1.35,-Z,oscuro and c[6] or c[3],oscuro and c[7] or nieve,f*.92,1.56,signo>0)
            brush(g,"Chorro",t*39+i*26,at-Y*.39,d*.59+r*.24,.81,r,c[5],nieve,f,1.97,false)
        end
        g:curve("Filo",at+Z*.17,at+n*.42,at+Y*.68+r*.4,rd,.141,.002,f*.84)
        g:curve("Nucleo",at+Z*.17,at+n*.34,at+Y*.48+r*.4,rd,.049,.002,f*.89)
        g:glow(i,at,.14*f,2.54,c[5])
        escamas(g,t+i*.51,fine(g,6),at,.48,1.76,.25,f,oscuro)
    end
    escamas(g,t,fine(g,26),O,4.11,11.13,.32,f,oscuro)
    return 0
end
local function hilosRayo(g,t)
    local c=tonos(g)
    local n=g.low and 3 or 6
    for i=1,n do
        local b=(t*(1.1+.72*hash(i,9))+hash(i,19))%1
        local a=hash(i,6)*TAU+i*2.3999+t*.44
        local r,z=dir(a),side(a)
        local f=velo(g,r)*win(b,.0,.09,.37,.77)*ramp(t,.23,.333)
        local e=r*(2.52+.34*sin(i+8*t))+Y*(1.1+b*2.45)
        local p=e+r*.6-z*(1.41+b*1.86)+Y*(4.13+2.32*hash(i,4))
        local q=e+r*2.01+z*1.89-Y*(1.08+b*2.45)
        bolt(g,p,e,.59,.135,i*116+math.floor(t*13),f,6,true)
        bolt(g,e,q,.42,.098,i*323+math.floor(t*13),f,5,false)
    end
    g:glow("Tesla",Y*3,.21*ramp(t,.12,.311),12,c[7])
    return 0
end
-- Entrada que dura 1,47 s. Toma los mismos pinceles de corona, estrella
-- y astillas del banco de golpes. Ninguna pantalla de color tapa el modelo.
function E.invocar(g,t,p,q)
    local c=tonos(g)
    local f=win(t,0,.101,.174,.209)
    local b=g.fx3
    local foco=Y*3.17-Z*.82
    local tajo=ramp(t,.168,.318)
    local calor=win(t,.151,.218,.289,.508)
    local ancla=win(t,.167,.259,.437,.792)
    local caida=1-ramp(t,.31,1.38)
    local eye=g.vista or -Z
    if f>.009 then
        local codo=Y*2.904-Z*.745
        local d=.41+sin(f*pi)*1.71
        flare(g,codo,.285+f*.73,d,f)
        for i=1,fine(g,10) do
            local az=i*2.4
            local salto=dir(az)+Y*(hash(i,2)*1.51-.61)
            local v=salto*(3.1*(1-ramp(t,.0,.177))+.2)
            g:line("Luz",codo+v,codo+v*1.58,.032,.003,f)
            if b then b:gota("Brasa",i,codo+v,.78,.74,11*i,c[3],nieve,f,1.851) end
        end
    end
    if calor>.011 then
        local d=.19+tajo*3.11
        star(g,foco,d,.26,calor,.43+t*2.97,"Luz")
        g:glow("Inicio",Y*3.2,1.74*calor,15,c[4])
        if b and b:hay("Sol") then
            local k=math.floor(t*18)
            local center=Y*3.04-eye*1.31
            local w=1.35+9.64*tajo
            b:gota("Sol",k,center,w*1.539,w*1.106,113*t,c[3],nieve,calor,2.23,false,1.24)
            b:gota("Vela",1,center,w*1.25,w,0,c[2],nieve,.84*calor,1.74)
            b:gota("Lucero",1,Y*3.06+eye*.83,w*1.48,w*.43,71*t-15,c[3],nieve,calor*.703,2.327)
            local d=C(center)*R(0,3.8*t,t*6.18)
            b:malla("estrella_roj_"..(k%2+1),d,V(1.12,.72,.81)*(.143+.85*tajo),c[3],calor*.93)
            b:malla("estrella_bla_"..(k%2+1),d,V(1.32,1.86,1.18)*(.3+tajo*.69),nieve,calor)
        end
    end
    if ancla>.013 then
        local u=ramp(t,.165,.699)
        local l=1-(1-u)^2
        local nivel=(.717+.345*tajo)*(1-.562*u)
        local ancho=.25+1.016*l
        if b then
            local cf=C(Y*.014)*R(0,1.96*t,0)
            local k=t<.364 and 1 or 2
            local sc=V(ancho,nivel,ancho)
            b:malla("corona_roj_"..k,cf,sc,c[7],ancla*.862)
            b:malla("corona_bla_"..k,cf,sc,nieve,ancla*.849)
            b:malla("astillas_roj_1",cf,V(.981*l,nivel,.981*l),c[5],ancla)
            local h=13.91*ancho
            
            suelo(g,"grieta",0,Y*.061,h*.793,h*.801,-.4,c[6],c[4],ancla*.931,1.76)
        end
        local m=Y*.131
        for j=1,fine(g,12) do
            local n=j*2.4+t*.441
            local r=dir(n)
            local s=side(n)
            local z=m+r*(4.51+.42*sin(j*4.36))*ancho
            local alto=(1.64+hash(j,2)*3.86)*nivel
            local q=z+r*(.66+.88*hash(j,7))+Y*alto
            local d=(.938+.084*cos(t*11.32+j))*(1.15-.86*u)
            if b and b:hay("Hoguera") then
                b:gota("Hoguera",15.99*u,z+Y*.76,d*4.23,d*2.981,t*76+j*11,c[1],c[3],ancla*.87,1.36,j%2==1)
                b:gota("Aguja",1,q,d*.73,alto*.71,-29*sin(n),c[3],nieve,ancla,2.386)
            else
                g:curve("Manto",z,z+s*.18+Y*alto*.412,q-r*.23,q,d*.57,.01,ancla*.89)
                g:line("Luz",z,q,d*.231,.001,ancla)
            end
        end
    end
    local post=caida*ramp(t,.21,.436)
    if post>.01 then
        local u=ramp(t,.204,1.391)
        for i=1,fine(g,25) do
            local a=i*2.399
            local ag=dir(a)
            local dist=(.31+.69*math.sin(u*1.54))*(3.49+1.64*hash(i,4))
            local h=(1.72+6.53*hash(i,29))*math.sin((.34+.64*hash(i,7))*u*3.14)
            local pos=ag*dist+Y*(h+.074)+inercia(g)*(u*.85)
            local alpha=post*(.32+.68*velo(g,ag))*(1-ramp(u,.39+.379*hash(i,58),1))
            if b and b:hay("Brasa") then
                local w=.39+hash(i,12)*.84
                b:gota(i%4==0 and "Lucero" or "Brasa",i,pos,w,w,32*cos(i+t),c[2],nieve,alpha,2.2)
            else g:line("Filo",pos,pos-ag*.216-Y*.19,.04,.003,alpha) end
        end
    end
    return .99*calor+.18*ancla
end
-- Tinta viva a la escala de los hombros. Los puntos están en studs del actor.
-- Las motas sueltas consultan dónde estaba cuando se desprendieron, no la cámara.
local function pasado(g,edad,miembro)
    if not g.pasos or edad<=0 then return O end
    local k=miembro or 0
    local r=g.series and g.series[k] or g.pasos
    local now=g.ultimos and g.ultimos[k] or g.pasos[1]
    local u=g.subpaso or 0
    local t=cl(edad-u,0,11)
    local i=math.floor(t)+1
    local q=edad<u and now:Lerp(r[1],edad/u) or r[i]:Lerp(r[min(12,i+1)],t%1)
    local d=g.pivot:VectorToObjectSpace(q-now)
    local top=miembro and 6.6 or 7.9
    if d.Magnitude>top then return d.Unit*top end
    return d/g.scale
end
local function aCuerpo(g,p,q)
    local body=g.actor or {}
    local altura=body[1] or (Y*3)
    local cuello=body[2] or Y*4.53
    local ladoA=body[3] or p+Y*.99
    local ladoB=body[4] or q+Y*.99
    local der=body[5] or V(.56,.98,-.12)
    local izq=body[6] or V(-.57,.98,.07)
    local f=g.scale
    return {altura/f,cuello/f,ladoA/f,ladoB/f,der/f,izq/f,p,q}
end
local function siembra(g,pt,i,j)
    local k=(i-1)%8+1
    local p=pt[k]
    local ang=hash(29*i+3,j)*TAU
    if k>=3 then ang=(hash(i+21,j)-.5)*3.99+(k%2==0 and pi or 0) end
    local r=dir(ang)
    local ancho=(k==1 and .94 or k==2 and .63 or k<7 and .53 or .35)
    local at=p+r*(ancho+.13*hash(i,j+4))+Y*((hash(i+61,j+17)-.5)*(k==1 and 1.85 or k==2 and .66 or k<7 and 1.58 or .47))
    return at,r,ang,k
end
local function tic(t,i,dt,seed)
    local T=dt*(.78+hash(i+128,seed)*.31)
    local h=t/T+hash(i,seed+8)
    local n=math.floor(h)
    return h-n,seed+53*n
end
local function fisga(g,t,target,vec,raio,opacity,k,tono)
    if opacity<.022 or raio<.002 then return end
    local a=target
    local ref=vec:Cross(abs(vec.Unit.Y)<.85 and Y or X).Unit
    local az=vec.Unit:Cross(ref)
    local n=g.low and 4 or 6
    local seed=k*177+math.floor(t*16)
    for i=1,n do
        local s=i/n
        local b=target+vec*s+(ref*(hash(i,seed)-.47)*.59+az*(hash(i,seed+3)-.51)*.67)*sin(s*pi)
        local v=(b-a)*.08
        local w=raio*(1-.51*s)*(.62+hash(i,k)*.63)
        if not g.low then g:line("Halo",a-v,b+v,w*5.41,w*3.51,opacity) end
        g:line("Filo",a-v,b+v,w*1.62,w*1.13,opacity)
        g:line(tono or "Carbon",a-v*.84,b+v*.98,w*.92,w*.62,opacity)
        a=b
    end
end
local function gotas(g,t,pt,f,c)
    local b=g.fx3
    for i=1,(g.low and 5 or 11) do
        local a,k=tic(t,i,.74,33)
        local em,r,az,id=siembra(g,pt,i,k)
        local pos=em+(Y*(.61+1.17*hash(k,i))+r*(.67+hash(i,k)))*a+pasado(g,a*10)*a*.67
        local rad=sin(a*pi)*(.082+.16*hash(k+3,i))
        local op=f*win(a,.0,.28,.71,1)
        if id==2 then pos+=Y*.56 end
        if b and b:hay("halo") then b:gota("halo",0,pos,rad*3.44,rad*3.44,0,c[1],c[4],op*.82,1.3) end
        g:solid(C(pos),V(rad,rad*1.14,rad),i%3==1 and c[2] or escoria,op,true,true)
    end
end
-- Reduce sólo la porción capaz de invadir la cara o el pecho.
local function reserva(g,pos,cara,torso,r)
    local v=g.vista or -Z
    local dir=pos-cara
    local alto=dir:Dot(v)
    local off=dir-v*alto
    local zona=1-ramp(off.Magnitude,.61+r*.18,.97+r*.43)
    local tapar=zona*ramp(alto,-.53,.15)
    local delta=pos-torso
    local d=delta:Dot(v)
    local centro=1-ramp((delta-v*d).Magnitude,.46+r*.23,1.06+r*.39)
    return (1-.99*tapar)*(1-.74*centro*ramp(d,.26,1.17))
end
local intenso={rgb(9,36,184),rgb(17,124,255),rgb(6,102,255),rgb(161,235,255),rgb(15,194,255),rgb(1,6,28),rgb(7,52,197)}
-- La capa cercana gira junto con el pecho. No escribe sobre el personaje.
local function rescoldo(g,t,b,pt,f,c)
    if not b or not b:hay("Hoguera") then return end
    local low=g.low
    local dark=c[6]
    local eje=g.ejes or {}
    local medidas=g.tallas or {}
    local visor=g.vista or -Z
    for _,k in {1,5,6,3,4} do
        local sr=eje[k] or C()
        local m=medidas[k] or V(k==1 and 2 or 1,2,1)
        local normal=sr.ZVector
        local spin=sin(t*5+k)
        local front=normal:Dot(visor)>=0 and 1 or -1
        local peso=math.abs(normal:Dot(visor))
        local body=k==1
        local al=f*(k==1 and .79 or k>4 and .78 or .28)
        local rows=body and 3 or (low and 1 or 2)
        if not low or k<3 or k>4 then
            for j=1,rows do
                local a=(.867*t+.62*k+j/rows)%1
                local l=win(a,0,.22,.64,.976)
                local pos=pt[k]+sr.YVector*(m.Y*(.36*a-.23))
                if body then pos+=sr.XVector*(.361*sin(k+j*4.7+t*2.74)) end
                local q=C(pos+normal*(m.Z*.5+.032)*front)*sr
                local d=body and 2.68 or 1.886
                b:cel(j%2==0 and (b:hay("Fosforo") and "Fosforo" or "Corazon") or "Mancha",a*12.77,
                    q*R(0,0,spin*.52),d,d*1.38,c[6],c[2],al*l,1.43,j%2==0)
                if peso<.64 and j==1 then
                    local borde=sr.XVector*(sr.XVector:Dot(visor)>=0 and 1 or -1)
                    local q2=C(pos+borde*(m.X*.5+.023))*sr*R(0,pi*.5,0)
                    b:cel("Mancha",a*9.9,q2,1.47,2.82,c[1],c[2],al*(1-ramp(peso,.13,.64)),1.31)
                end
            end
        end
    end
    -- Cinco chispas de núcleo blanco, casi incrustadas en la tinta negra.
    for i=1,(low and 3 or 7) do
        local a,k=tic(t,i,.553,83)
        local j=i<3 and 2 or i%2+3
        if i>5 then j=i-1 end
        local az=j==2 and (i==1 and 2.25 or .71) or (i%2==0 and -.34 or pi+.44)
        local r=dir(az+sin(k+i)*.71)
        local u=pt[j]+r*(j==2 and .86 or .51)+Y*(j==2 and .31 or .112)
        u+=Y*.968*a+pasado(g,a*8,j)*.42+r*.22*a
        local d=(.84+.33*hash(k,i))*(1+.47*a)
        local op=f*win(a,0,.18,.52,1.)*reserva(g,u,pt[2],pt[1],d)
        local ang=39*sin(i+a*5)
        b:gota("Soplo",a*10,u,d*1.6,d*1.78,ang,dark,c[1],op,1.28,i%2==1)
        b:gota("Vela",0,u+(visor*.082),d,d,0,c[2],nieve,op,1.85)
    end
    local velocidad=g.v and g.v.Magnitude or 0
    if velocidad<2.8 then return end
    local fraccion=ramp(velocidad,2.8,11.8)
    for i=1,(low and 5 or 15) do
        local a,k=tic(t,i,.473,235)
        local j=3+i%4
        local pos=pt[j]+pasado(g,a*11,j)*(.7+.3*a)+Y*(a*1.26-.27)
        local az=hash(k+1,i)*TAU+a*.56
        pos+=dir(az)*(.26+.48*a)
        local d=(1.65+1.67*hash(i,k+13))*(1-.4*a)
        local al=f*fraccion*win(a,0,.084,.58,.99)
        b:gota(i%2==0 and "Hoguera" or "Mancha",a*15.25,pos,d*1.13,d,56*sin(i+t*2.32),dark,c[3],al,1.3,i%2==1)
        if not low and i%3==0 then
            b:gota("Vela",0,pos,d*.69,d*.69,0,c[1],c[4],al*.78,1.41)
        end
    end
end
-- La silueta más negra viaja bajo los destellos. Un filamento nace por
-- encima del omóplato y queda asociado al mismo lado hasta que se consume.
local function tizones(g,t,pt,f,c)
    if not disponibles(g,"Betun") then return end
    local b=g.fx3
    local low=g.low
    local ojos=g.vista or -Z
    local sombra=g.tono==1 and rgb(0,4,43) or c[6]
    local medio=g.tono==1 and rgb(12,69,247) or c[7]
    local celeste=g.tono==1 and rgb(107,232,255) or c[4]
    local torso,head=pt[1],pt[2]
    local desl=ramp(g.v and g.v.Magnitude or 0,2,12)
    for i=1,low and 6 or 13 do
        local z,j=tic(t,i,.73,691)
        local par=(i%2==0 and 1 or -1)
        local medioAlto=i<5
        local k=i<3 and 2 or i<7 and (i%2==0 and 3 or 4)
            or i<9 and (i%2==0 and 5 or 6) or i<12 and (i%2==0 and 7 or 8) or 1
        local az=(par==1 and 0 or pi)+.765*sin(i*2.14+t*2.89)+.48*(z-.49)
        local r=dir(az)
        local h=(k==2 and .19 or k==1 and -.14 or medioAlto and .58 or -.33)
        local e=(k==2 and .632 or k==1 and .89 or .463)
        local pos=pt[k]+Y*(h+(.64+.47*hash(i+14,j))*z)+r*(e+.124*sin(pi*z))
        pos+=pasado(g,z*9,k)*(.24+.42*desl)+Z*(k==2 and .22 or .09)
        local d=(1.73+.64*hash(i,j))*(k==2 and .856 or k>6 and .764 or 1)
        local a=win(z,0,.162,.719,.994)*f*reserva(g,pos,head,torso,d*.62)
        local rot=sin(i*3.13+t*2.4)*23+par*28
        local id=z*15.2+hash(i,j)*8
        b:gota("Betun",id,pos,d*1.45,d*1.376,rot,sombra,medio,a,1.23,par==1,1.38)
        -- Frente interior con menos tinta, la otra parte es la orilla negra.
        local pos2=pos+ojos*.068+Y*.029
        b:gota(i%3==1 and "Ribete" or "Opalo",id+.18,pos2,d*.776,d*.785,rot,c[1],celeste,a*.978,1.65,par==1,1.32)
        if not low and i<=5 then
            b:gota("Vela",1,pos2+ojos*.057,d*1.13,d*1.27,rot,c[1],celeste,a*.38,1.78)
        end
    end
end
local function azulTinta(g,t,p,q)
    local c=g.tono==1 and intenso or tonos(g)
    local f=ramp(t,.114,.29)
    local pt=aCuerpo(g,p,q)
    local low=g.low
    local n=disponibles(g,"Betun") and (low and 9 or 20) or (low and 15 or 33)
    local b=g.fx3
    if disponibles(g,"Soplo") then
        tizones(g,t,pt,f,c)
        rescoldo(g,t,b,pt,f,c)
        for i=1,n do
            local a,k=tic(t,i,.596,33)
            local root,r,az,id=siembra(g,pt,i,k)
            local al=win(a,.0,.163,.68,1.)*f
            local cerca=flanco(g,r)
            local encubre=ramp(cerca,.00,.97)
            local pos=root+Y*(.061+a*(.64+.47*hash(i,k+2)))+r*(.054+.334*a)+side(az)*sin(a*6.2+i)*.18+pasado(g,a*6,id)*.44
            local tam=(1.29+.96*hash(i,k+4))*(.802+.252*sin(a*pi))
            if id==2 then pos+=Y*.26 tam*=.86 elseif id>=7 then tam*=.8 end
            if id==1 and cerca<.17 then pos+=Y*.34 end
            -- Costura azul muy oscura y calor discontinuo, sin ocultar el rostro.
            local op=al*(1-encubre*(id==2 and .91 or .62))*reserva(g,pos,pt[2],pt[1],tam)
            local corona=i%6==0
            local plumero=(i%2==0 and "Soplo" or "Hoguera")
            local ang=(hash(i,k+6)-.5)*56+sin(a*5+i)*17
            local alto=tam*(.91+.24*hash(i,k))
            if id==2 and cerca>.27 and pos.Y<pt[2].Y+.61 then op*=.14 end
            b:gota(plumero,a*15.99,pos,tam,alto,ang,corona and escoria or c[6],corona and c[1] or c[2],op,1.13,i%3==0)
            if not low and (i%3==0 or id==2) and a<.82 then
                local at=pos+Y*.043
                b:gota("Hoguera",a*16+1,at,tam*.72,alto*.76,ang*.84,c[3],nieve,op*win(a,0,.11,.39,.75),1.68,i%3==0)
            end
        end
        for i=1,(low and 6 or 11) do
            local a,k=tic(t,i,.638,153)
            local root,r,az,id=siembra(g,pt,i,k)
            local al=win(a,0,.186,.73,1)*f
            local close=ramp(flanco(g,r),.25,.89)
            local pos=root+Y*(a*.94-.2)+r*(a*.19-.187)+side(az)*sin(a*4.3+i)*.21+pasado(g,7*a,id)*.23
            local d=(1.71+1.03*hash(i,k))*(.816+.37*sin(a*pi))
            if id==2 then pos+=Y*.19 d*=.61 end
            b:gota(i%3==0 and "Corazon" or "Mancha",a*15.93,pos,d,d*1.24,cos(a*4+i)*52,c[3],c[2],al*(.57-close*.37)*reserva(g,pos,pt[2],pt[1],d),1.32,i%3==0)
        end
        for i=1,(low and 4 or 10) do
            local a,j=tic(t,i,.423,7)
            local id=(i-1)%6+1
            local r=dir(2.4*i+1.78*t)
            local pos=pt[id]+r*(.73+.17*a)+Y*(.39+.61*a)+pasado(g,6*a,id)*.18
            if id==2 then pos+=Y*.17 end
            local d=1.41+.68*hash(j,i)
            local op=win(a,0,.128,.64,.93)*f*reserva(g,pos,pt[2],pt[1],d)
            b:gota("Soplo",a*11.98,pos,d,d*1.19,23*sin(i+t*4),c[2],c[4],op*.89,1.53,i%2==0)
        end
        if disponibles(g,"Vela") then
            for i=1,low and 3 or 6 do
                local pos=pt[i]+Y*.18
                local r=3.21+.59*cos(t*5.31+i)
                if i==2 then pos+=Y*.46 r*=.67 end
                b:gota("Vela",0,pos,r,r*1.23,0,c[1],c[3],f*.59,1.59)
            end
        end
    else
        for i=1,fine(g,21) do
            local a,k=tic(t,i,.627,43)
            local p,r,az,id=siembra(g,pt,i,k)
            local s=f*win(a,0,.19,.62,1)*(.36+.64*velo(g,r))
            if id==2 then p+=Y*.5 end
            brizna(g,t,p+Y*(.6*a-.22),inercia(g)*.16,r,1.28,.62,s,i,true)
            g:line("Luz",p,p+Y*.6+r*.31,.312,.025,s)
        end
    end
    gotas(g,t,pt,f,c)
    for i=1,(low and 3 or 7) do
        local a,k=tic(t,i,.49,32)
        local root,r,az,id=siembra(g,pt,i+1,k)
        if id==2 then root+=Y*.66 end
        local op=f*win(a,0,.125,.682,.978)
        local v=Y*(hash(27,k+i)*1.67-.46)+side(az)*(1.25+.99*hash(k,i))
        local o=root+r*.23+Y*(.97*a-.27)
        local from=ramp(a,.61,1)
        local to=ramp(a,.0,.31)
        local seg=v*(to-from)
        if seg.Magnitude>.061 then
            fisga(g,t,o+v*from,seg,.083,op,i,i%3==0 and "Luz" or nil)
        end
    end
    g:glow("Sobre el brazo",pt[1],.31*f,6,c[3])
    g:glow("Piso",Y*.11,.34*f,6.86,c[7])
    suelo(g,"halo",0,Y*.056,6.29,6.29,t*.48,c[1],c[3],.69*f,1.37)
    return pulse(t,.259,.09)*.13
end
function E.cuerpo(g,t,p,q)
    if (g.grupo or 1)==1 then return azulTinta(g,t,p,q) end
    return ascuas(g,t,p,q)
end

-- Disipación eléctrica. Los prismas se sueldan a la raíz de la emisión.
-- El punto de cada rayo y el contacto de piso tienen tiempos distintos.
local function intensidad(g)
    return (g.grupo or 1)>4 and .65 or 1
end
local function chispas(g,t,col,trayectoria,N,R,H,T,F)
    local b=g.fx3
    local activo=disponibles(g,"Lucero")
    local v=inercia(g)
    local n=g.low and math.ceil(N*.49) or N
    for i=1,n do
        local a,j=tic(t,i,T,12)
        local az=hash(i,j+4)*TAU+a*trayectoria
        local r=dir(az)
        local tam=(.382+.943*hash(i+8,j)^2.3)*(.92+.21*sin(t*8.81+i))
        local altura=(.61+.52*hash(i+6,j))*(.35+.97*a)
        local h=H*altura
        local rad=R*((.48+.49*hash(i,j))+sin(a*pi)*.25)
        local pos=r*rad+Y*h+v*a*.74
        local alpha=F*win(a,0,.167,.51,.94)
        if flanco(g,r)>.61 and h>2.8 and h<5.5 then alpha*=.32 end
        local tito=sin(pi*a)
        if activo then
            local z=tam*tito
            local h0=i%4==1 and "Lucero" or "Brasa"
            if i%6==0 then h0="Aguja" end
            if h0=="Aguja" then
                local at=pos+Y*(tam*.53)
                b:gota(h0,i,at,z*.59,z*1.7,-12+23*sin(t+i*6),col[3],nieve,alpha,2.28)
            else
                if h0=="Lucero" then z*=2.31 end
                b:gota(h0,i,pos,z,z,11*t+13*i,col[3],nieve,alpha,2.12)
                if i%4==1 and not g.low then
                    b:gota("Vela",0,pos,z*1.4,z*1.4,0,col[3],col[4],alpha*.63,1.84)
                end
            end
        else
            g:line("Hilo",pos,pos+Y*(.13+tam*.36),.074*tito,.001,alpha)
        end
    end
end
-- Se combinan el trazador, el canal conductor y el retorno (la curva
-- gruesa). Cambia el ancho del dibujo dentro del rayo, no sólo su alfa.
local function tinte(g,i,t)
    if g.look==16 then
        local ciclo={2,4,6,1,3,5}
        local ang=(t*.94+i*1.718+1.7*cos(t*.396))%6
        local u=math.floor(ang)
        local a,b=colores[ciclo[u+1]],colores[ciclo[(u+1)%6+1]]
        local f=ramp(ang-u,.16,.91)
        local x={}
        for j=1,7 do x[j]=a[j]:Lerp(b[j],f) end
        return x
    end
    return tonos(g)
end
local function nervios(g,t,k)
    if not disponibles(g,"Canal") or k<.009 then return end
    local b=g.fx3
    local sol=g.tono==4
    local azul=g.tono==3
    local giro=g.look==16
    local veloz=giro and .41 or sol and .574 or azul and .534 or .682
    local n=g.low and 4 or (sol and 7 or 8)
    local viento=inercia(g)
    local ojo=g.vista or -Z
    local hueco=Y*4.56
    for i=1,n do
        local c=tinte(g,i,t)
        local u,id=tic(t,i,veloz,42)
        local angle=(i*2.4+hash(id,i)*.821)+(azul and -.64 or .27)*t
        local r,ax=dir(angle),side(angle)
        local abra=.15+.85*velo(g,r)
        local anchura=(2.52+(.26+hash(id,i+1))*1.04)*(.8+.242*sin(pi*u))
        local height=4.1+3.31*hash(id+7,i)
        local at=Y*(1+hash(i,id)*1.12)+r*(2.62+.33*sin(t*3+i))
        local d=Y*height+ax*(3.35*(hash(i,id+12)-.5))+viento
        if sol then
            d=Y*(height*.59)+ax*1.69+r*(1.04+1.04*u)+viento*.46
            at=Y*(.23+.82*sin(u*pi))+r*(1.9+.45*u)
            anchura*=1.08
        elseif azul then
            at=Y*(1.33+.717*sin(t*2+i))+r*(2.3+.61*u)-ax*1.7
            d=Y*(2.37+hash(i+7,id)*1.49)+ax*3.66-r*.73+viento
        elseif i%3==1 then
            at=Y*(1.11+1.36*(1-u))+r*3.27
            d=Y*(height*.857)-r*2.31+ax*.76+viento
            anchura*=1.19
        end
        if giro then
            d+=Y*1.09*sin(t*4+i)
            at+=ax*(.912*sin(t*2+i))
        end
        local pos=at+d*.49
        local pct=k*win(u,.0,.108,.736,.991)*abra*reserva(g,pos,hueco,Y*2.93,anchura*.78)
        local frame=math.min(7,math.floor(7.997*u))
        local ww=anchura*(1+.27*sin(pi*u))
        local hh=d.Magnitude
        local ang=math.deg(math.atan2(d:Dot(lado(Y,ojo)),d.Y))
        if i%2==1 or g.low then
            -- La mitad se dirige por el punto de fuga y la mitad se cruza
            -- en el espacio real: no se pierde la forma al girar la cámara.
            b:gota("Canal",frame,pos,ww*1.33,hh*1.25,ang,c[7],nieve,pct,1.92,i%2==1,1.37)
        else
            brush(g,"Canal",frame,at,d,ww*1.133,r+ax*.22,c[3],nieve,pct,2.11,i%3==1,1.25)
        end
        b:gota("Vela",0,pos,ww*1.78,hh*1.37,ang,c[7],c[3],pct*.56,1.72,false,.59)
        if not g.low and i%2==0 then
            local ch=at+d*.126
            b:gota("rayo",i+u*6,ch,ww*.611,hh*.71,ang-37,c[3],c[4],pct*.73,1.64,i%3==2)
        end
    end
    -- Sólo dos o tres líderes coronan la silueta. Los arcos persistentes
    -- se apoyan en el piso y los de salida abandonan el cuerpo.
    for j=1,(g.low and 1 or 3) do
        local c=tinte(g,j+4,t)
        local u,id=tic(t,j,veloz*1.34,801)
        local op=k*win(u,.046,.15,.64,.994)
        local A=dir(j*2.04+u*.28+.243*t)
        local h=sol and 4.76 or (azul and 4.29 or 7.05)
        local pos=Y*(h+.719*sin(t*3.5+j))+A*1.99
        if g.look==16 or j==1 then pos=Y*(6.87+.65*cos(t*3.84))-ojo*1.41+A*.36 end
        local a=1-ramp(A:Dot(ojo),.08,.62)
        op*=j==1 and 1 or a
        local ancho=3.64+1.34*sin(u*pi)
        local ang=azul and (j%2==1 and 42 or -41) or 13*cos(t*.8+j*35)
        b:gota("Canal",u*7.6,pos,ancho,ancho*(azul and 1.05 or 1.284),ang,c[3],c[4],op,2.21,j%2==1,1.21)
        b:gota("Vela",1,pos,5.19,6.11,0,c[1],c[3],op*.724,1.56)
    end
end
local function rel(g,t,p,q)
    local b=g.fx3
    local c=tonos(g)
    local apar=ramp(t,.139,.291)
    local lu=intensidad(g)*apar
    local tmax=pulse(t,.272,.081)
    local n=g.low and 5 or 8
    local negro=g.puesta and g.puesta[6] and g.puesta[6].active
    if not negro then nervios(g,t,lu) end
    local inclina=inercia(g)
    if disponibles(g,"Chispa") then
        -- Hay arcos de plasma en ambas manos. La punta circular tiene hilo propio.
        for i=1,n do
            local c=tinte(g,i,t)
            local a,j=tic(t,i,g.tono==3 and .518 or .741,7)
            local az=i*TAU/n+sin(i+t*3.1)*.38-t*.38
            local hacia,ax=dir(az),side(az)
            local up=Y*(.66+hash(j+3,i)*1.35)
            local radio=2.35+.51*sin(a*pi)+.37*hash(i,j)
            local gap=flanco(g,hacia)
            local atras=1-ramp(gap,-.092,.77)
            local amp=lu*win(a,0,.136,.58,.94)
            local altura=apar*(4.29+2.22*hash(j,i)+1.52*tmax)*(1-.66*(1-atras))
            local o=hacia*(radio+.12)+up+Y*(a-.44)
            local v=Y*altura-hacia*(.35+1.68*hash(i+8,j))+ax*(.74*sin(i*1.3+4.16*t)+.73)+inclina
            local frame=math.floor(a*3.06)+i
            local op=amp*(.13+.87*atras)
            local d=(2.55+2.04*hash(i,j+73))*(.66+.36*sin(pi*a))
            if negro then op*=.73 d*=.59 end
            brush(g,"Chispa",frame,o,v,d,hacia+ax*.41,c[7],nieve,op,2.1,i%2==1)
            local brote=o+v*.55
            b:gota("Vela",0,brote,d*1.59,altura*1.31,-6*sin(i),c[7],c[4],op*.54*reserva(g,brote,Y*4.56,Y*2.92,d),1.56)
            if not g.low or i%2==0 then
                local m=altura/6
                local axis=v.Magnitude>.021 and v.Unit or Y
                local rot=mat(brote,lado(axis,hacia),axis)
                b:malla("rayom_"..(frame%4+1),rot*R(0,0,sin(3.67*t+i)*.85),V(d*.257,m*.54,d*.26),i%3==0 and c[3] or c[4],op*.65)
            end
            if i%3==2 then
                b:gota("Lucero",i,o,d*.47,d*.91,t*64,c[4],nieve,op,2.12)
            end
        end
        local rara=win((t+.4)%1.81,.06,.177,.64,.91)
        for i,mano in {p,q} do
            local x=(i==1 and 1 or -1)
            local u=mano+X*(x*.14)
            local up=Y*(.74+rara*.62)+X*x*.78+Z*.56
            b:gota("Vela",0,u,2.6,2.6,0,c[3],nieve,lu*.56,1.92)
            if not g.low then
                b:gota("Lucero",i,u,.94,1.36,t*89,c[5],nieve,lu*.78,2.31)
                fisga(g,t,u,up,.053,lu*.89,i,"Nucleo")
            end
        end
    end
    if not disponibles(g,"Chispa") then
        -- Dos filamentos anclados dan continuidad incluso en el valle
        -- entre descargas: nunca se ocultan los dos por el lado del visor.
        for j,mano in {p,q} do
            local s=j==1 and 1 or -1
            local ch=mano+X*(s*.27)
            local v=X*(s*(.72+.19*sin(4*t+j)))+Y*(.946+.43*cos(7*t+j))+Z*.43
            fisga(g,t,ch,v,.089,lu*(.71+.24*sin(t*7.8+j*2.3)),j*24,"Nucleo")
        end
        if not g.vista or not g.capa then hilosRayo(g,t) end
    else
        for i=1,(g.low and 2 or 4) do
            local j=(t*1.42+i*.776)%1
            local theta=TAU*(i*.278+.14*sin(j*2.9+t*.54))
            local radial=dir(theta)
            local paralelo=side(theta)
            local top=Y*(6.22+1.53*sin(i+j*2.336))+radial*1.11+inclina
            local low=Y*(.14+.4*sin(j*pi))+radial*(3.46+.63*cos(i+j*3))+paralelo*(2*j-1)
            local torso=Y*(2.96+.62*sin(i+t*6.5))+radial*3.26+paralelo*.48
            local a=lu*win(j,0,.09,.635,.94)*(.22+.78*velo(g,radial))
            fisga(g,t,low,torso-low,.075,a,i,"Luz")
            fisga(g,t,torso,top-torso,.078,a,i+32,"Nucleo")
            if not g.low then
                b:gota("Chispa",i+math.floor(j*4),torso,3.95,5.97,math.deg(-.53*sin(theta)),c[3],nieve,a*.94,1.85,i%2==1)
                b:gota("Vela",1,top,4.6,4.66,t*30,c[3],c[4],a*.65,1.32)
                b:gota("Lucero",i,torso,2.12,1.64,21+i,c[3],nieve,a,2.01)
            end
        end
        g:glow("Tesla",Y*3.21,.22*lu,12,c[7])
    end
    return tmax*.24
end
-- El movimiento de las hojas se mide sobre órbitas abiertas en espacio de personaje.
-- Cada corte tiene un frente, un máximo de carga, un vientre y un borde que se rompe.
-- La velocidad del extremo y la del material ya desprendido son distintas.
local function rueda(g,t,ext,orden,total,k)
    local pen=g.pluma
    local low=g.low
    local look=g.look
    local c=tinte(g,orden*2.9,t)
    local rayo=look==10
    local rosa=look==14
    local fuego=look==4
    local sol=look==13
    local volt=look==1
    local prism=look==16
    local dirSign=(rayo and -1 or 1)*(orden==3 and -1 or 1)
    if rosa then dirSign=orden==1 and 1 or -1 end
    local piso=orden==1
    local rapido=(rayo and 1.23 or rosa and .79 or fuego and .934 or 1.04)
    local dur=(piso and .689 or orden==2 and .778 or .927)/rapido
    local f=(t/dur+orden*.57)
    local q=f%1
    local seed=math.floor(f)
    local lateral=(orden==2 and 1 or -1)
    local giro=(piso and 5.43 or 4.876)*rapido
    local abre=win(q,0,.135,.718,1)
    local carga=sin(q*pi)^.62
    local veloz=sm((q-.036)/.589)
    local theta=(orden*2.311+dirSign*(t*giro+1.74*(seed+veloz))) +.27*sin(t*2.48+orden)
    local corte=(piso and 2.57 or (volt and 1.21 or prism and 1.62 or 1.48)+.73*hash(902+orden,seed))*dirSign
    corte*=.61+.53*carga
    local anchura=(piso and .63 or (rosa and .51 or .68))*(.67+.42*abre)*ext
    local dist=(piso and 4.159 or 3.59)+.315*sin(t*2.49+orden)+.317*(piso and sin(q*pi) or q)
    if rayo then dist+=piso and .48 or -.17 end
    if rosa then dist*=.904 end
    local rad=dist*ext
    local h0=piso and .36 or 1.096+(orden==3 and .4 or 0)
    local alto=piso and .102 or (fuego and 1.62 or rosa and 3.6 or rayo and 2.17 or 2.74)
    local h=h0+alto*(.24+.881*(orden==3 and 1-q or q))
    local pendiente=piso and .061 or (rosa and .91 or fuego and .279 or volt and .61 or rayo and .788 or prism and .652 or .478)*lateral
    local caida=piso and .047 or .288+.074*cos(t*2.39)
    local elipse=piso and .872 or .849
    local viento=inercia(g)*(.248+.36*(piso and .03 or q))
    local lift=Y*(piso and .213 or .279)
    local function asentado(u)
        local phi=theta-corte*u
        local normal=dir(phi)
        local circ=side(phi)
        local s=hash(2*orden+7,seed)
        local d=rad*(1+.192*u+.064*sin(4.92*u+orden+2.91*t))
        local z=sin(phi)
        local x=cos(phi)
        local res=V(x,0,z*elipse)
        local bim=sin((u*.94+.107)*pi)^2
        local turno=sin(orden*1.748+t*5.29)
        local extra=(piso and .154 or .499)*bim*turno
        local altoLocal=h+extra+pendiente*d*.79*sin(phi+orden*.75)+caida*sin(u*4.4+orden+.8*t)-u*alto*.279
        local elev=math.max(piso and .169 or .217,altoLocal)
        local centro=res*d+Y*elev+viento*(.36+u*.76)
        local ds=rad*(.192+.315*cos(4.92*u+orden+2.91*t))
        local vertical=-pendiente*corte*d*.79*cos(phi+orden*.75)+caida*4.4*cos(u*4.4+orden+.8*t)-alto*.279
        if elev>altoLocal then vertical*=.16 end
        vertical+=(piso and .154 or .499)*.94*pi*sin(2*(u*.94+.107)*pi)*turno
        local der=V(z*corte,0,-x*corte*elipse)*d+res*ds+Y*vertical+viento*.76
        local axis=(normal*(piso and .96 or .528)+Y*(piso and .24 or .848)+circ*(.08+.33*s)).Unit
        return centro,der,axis,normal
    end
    local head,_,n,r=asentado(0)
    local actividad=k*(piso and (.68+.316*abre) or abre)
    if actividad<.023 then return end
    local devant=math.max(0,flanco(g,r))
    local peak=actividad*(piso and 1 or (1-.45*devant))
    local function strip(ini,fin,w0,w1,a,b,tono,op,forma,plano,quiebre)
        if op<.035 or pen.n>=pen.max then return end
        local P,U,A,nd=asentado(ini)
        local Q,V,B,nf=asentado(fin)
        local tangente=(fin-ini)/3
        local off=anchura
        local lateral=A*(a*off)
        local final=B*(b*off)
        local p=P+lateral
        local m=Q+final
        local rot=quiebre or 0
        local vista=(piso or h<1.66) and 1 or 1-.649*ramp(flanco(g,(nd+nf)*.5),.135,.674)
        local ancho=anchura
        local plana=plano and (A+B)*.5 or nil
        pen:trazo(p,p+U*tangente+A*rot,m-V*tangente-B*.22*rot,m,ancho*w0,ancho*w1,tono,op*vista,forma,fin-ini>.51 and 13 or 8,plana)
    end
    -- Una zona sin quemar separa la luz del filo exterior. La punta se cierra de los dos lados.
    local b=.246+.074*sin(t*7.73+orden)
    local j=.625+.061*cos(7*t+orden)
    strip(-.017,b,.006,1.36,.02,0,c[6],actividad*.956,1,false,.093)
    strip(b,1.024,1.36,.002,0,.16,c[6],actividad*.86,1,false)
    strip(0,b,.008,1.12,0,.023,c[7],actividad,2,false,.106)
    strip(b,1.023,1.129,.001,.023,.16,c[7],actividad,2,false)
    strip(.006,b,.001,.784,.026,.173,c[2],actividad,3,false,.091)
    strip(b,.89,.79,.003,.173,.16,c[2],actividad,3,false)
    strip(.001,b,.002,.357,.008,.335,nieve,actividad,5,false,.05)
    strip(b,j,.369,.002,.335,.306,c[4],actividad,5,false)
    strip(-.035,.837,1.33,.072,.113,.047,c[3],actividad*.92,6,false)
    -- Diente invertido en el frente y parte quebrada al final. De canto se sigue viendo un filo.
    strip(.12,.29,.002,.43,.196,-.279,c[3],actividad,3,true,.109)
    strip(.272,.424,.42,.001,-.231,-.83,c[2],actividad,3,true)
    strip(.257,.642,.12,.001,-.26,-.91,c[4],actividad,4,false)
    strip(.403,.788,.12,.001,.591,.39,c[4],actividad*.88,9,false)
    if not low then
        strip(-.057,.263,.008,.271,-.05,-.89,c[3],actividad*.97,3,true,.11)
        strip(.25,.78,.201,.001,-.885,-.49,c[3],actividad*.92,8,true,.118)
        strip(.209,.869,.114,.008,.69,.524,c[2],actividad,3,false,.17)
        strip(.41,1.21,.265,.001,.48,.019,c[3],actividad*.94,9,false)
        strip(.359,1.04,.264,.01,-.308,-.024,c[6],actividad*.89,8,true)
        strip(.51,.86,.166,.002,.093,.147,c[6],actividad*.76,8,true,.026)
        strip(.49,1.045,.077,.001,-.264,.214,c[4],actividad,9,false)
        strip(.039,.56,.74,.001,.63,.98,c[3],actividad*.74,6,false)
    end
    if not low then
        strip(-.021,.992,3.65,1.349,.19,.23,c[3],actividad*.959,13,false,.166)
        strip(.176,1.074,3.61,2.61,-.19,.21,c[2],actividad*.84,16,false,-.283)
    end
    -- La punta deja un desgarro que abandona la órbita. El borde puede saltar y volver a caer.
    local nrot=piso and (low and 1 or 3) or (low and 1 or 2)
    for ii=1,nrot do
        local centro=.156+.197*ii+.074*cos(t*4.15+ii)
        local p,d,ax,n=asentado(centro)
        local lado=ii%2==1 and 1 or -1
        local v=d.Unit
        local lev=Y*(piso and .85 or lado*.753)+n*(.73+ii*.139)
        local K=actividad*win((q+.471*ii)%1,0,.178,.526,1)
        local l=(.67+.56*sin(t*3.71+ii)^2)*(piso and 1.211 or .964)
        local cur=prism and tinte(g,orden*2.9+.31*ii,t) or c
        local ancho=(.72-.088*ii)*anchura
        local a=p-ax*.283-v*.139
        local b=p+v*(.391*l)+lev*(.512*l)
        local m=p+v*(1.02*l)+lev*(.22*l)
        local tip=p+v*(l*1.793)+lev*(.671+.961*abre)
        if volt then tip+=Y*.261+v*.436 b+=n*.152 end
        if sol then b+=Y*.473 m+=Y*.834 end
        pen:hoja(a,b,m,tip,ancho*1.236,.43,cur[6],K,1)
        pen:hoja(a,b+n*.103,m+Y*.138,tip,ancho,.43,cur[7],K,2)
        pen:hoja(a,b+n*.158,m+Y*.198,tip,ancho*.368,.41,cur[4],K,4)
        if not low and ii<3 then
            pen:trazo(a+lev*.29,b+lev*.51,m+lev*.23,tip+lev*.331,ancho*.323,.001,cur[2],K,8,9)
            pen:trazo(a,b,m,tip,ancho*3.47,ancho*1.04,cur[7],K,13,9)
        end
    end
    local tact=.25+.153*sin(t*7)
    local knot,ud,N,D=asentado(tact)
    local v=ud.Unit
    local lado=(piso and Y or N)
    local p=knot+N*.137
    if not low or piso then
        pen:brillo(p,v,lado,(.236+.553*abre)*ext,.136*ext,c,peak,.72)
        g:sello("foco",p,3.41,1.89,0,c[3],peak*.77,1.86)
    end
    -- Los fragmentos se separan tangencialmente, frenan y caen. No siguen girando como la punta.
    local qty=(low and 2 or piso and 9 or 6)
    for i=1,qty do
        local a,iid=tic(t,i,.376+.117*hash(orden,i),441+orden)
        local desde=.275+.68*a+.07*hash(iid,i+orden)
        local o,s,u,d=asentado(desde)
        local v=s.Unit
        local r=hash(i+45,iid+orden)
        local sig=(i%2==0 and 1 or -1)
        local al=actividad*win(a,0,.19,.51,1)
        local tam=.087+.177*hash(orden+65*i,iid)
        local esc=(.41+1.4*r)*a
        local at=o+u*sig*(tam*2.66+.86*esc)+d*.45*esc+Y*(a*(1.21+r)-a*a*1.686)
        if at.Y<.08 then at+=Y*(.08-at.Y) end
        local dst=v*(.39+r*1.06)*(1-a*.558)+u*sig*(.1+.176*r)
        pen:trazo(at,at+dst*.27+u*.08,at+dst*.73+u*.087,at+dst,tam*(1-a),.001,i%3==0 and c[4] or c[3],al, i%4==0 and 8 or 3,5)
        if not low and i%3==0 then
            pen:tajo(at-u*.04,at+dst*.493,tam*.5,.001,nieve,al,4)
        end
    end
end

function E.remolino(g,t)
    local c=tonos(g)
    local f=ramp(t,.132,.276)*intensidad(g)
    if f<.018 then return 0 end
    local inicio=pulse(t,.326,.089)
    local radio=ramp(t,.111,.355)*(1+.12*inicio)
    local n=g.low and 2 or 3
    for i=1,n do rueda(g,t,radio,i,n,f) end
    -- Las texturas sólo se usan en el rebote contra el piso.
    suelo(g,"Vela",0,Y*.041,12.89,12.8,.13,c[1],c[4],f*.63,1.49)
    g:glow("Anillo",Y*.34,.384*f,12.72,c[3])
    chispas(g,t,c,1.21,15,4.2,3.89,.93,f*.81)
    return inicio*.28
end

function E.ruptura(g,t,p,q)
    local c=tonos(g)
    local power=win(t,.112,.241,.386,.684)
    local inicial=pulse(t,.254,.063)
    local a=((t-(g.look==4 and .922 or g.look==10 and 1.735 or 1.37))/(g.look==4 and 2.48 or g.look==10 and 1.81 or 2.09))%1
    local segunda=win(a,.0,.039,.087,.228)*ramp(t,.97,1.16)
    local f=max(power,segunda*.42)
    local nivel=ramp(t,.17,.329)
    local r=disponibles(g,"Sol")
    local fx=g.fx3
    local i=math.floor(t*13)
    local alza=win(t,.18,.269,.523,1.091)
    local d=9.56*min(1,nivel+.18+.12*inicial)
    if r then
        for h=1,3 do
            local az=(h-1)*pi/3+sin(t*.43)*.21
            local rr=dir(az)
            local v=rr:Dot(g.vista or -Z)
            local o=Y*3.19+rr*(v>0 and -1.67 or 1.67)
            local k=f*.86
            if h==1 then k=max(k,.121*nivel) end
            brush(g,"Sol",i+h*3,o-Y*d*.5,Y*d,d*1.12,rr,c[3],nieve,k,2.49)
        end
        if alza>.024 then
            local val=1-.73*(t-.21)
            local plano=C(Y*.017)*R(0,t*2,0)
            local sc=V(.89*val,.56*val,.89*val)
            fx:malla("corona_roj_1",plano,sc,c[3],alza*.79)
            fx:malla("corona_bla_1",plano,sc,nieve,alza*.96)
            fx:malla("astillas_roj_1",plano*R(0,(t-.1)*3,0),V(.43,.54,.43),c[3],alza*.5*(1-ramp(t,.37,.48)))
        end
        local alto=Y*(6.74+.57*sin(t*4.89))+Z*.71
        local tt=(.38+.61*sin(t*4.83)^2)*nivel
        if g.look==16 then tt*=.58 end
        if g.look==14 then tt*=.62 end
        fx:gota("Lucero",1,alto,3.87*tt,7.2*tt,0,c[5],nieve,tt,2.39)
        fx:gota("Aguja",0,alto,2*tt,8.67*tt,0,c[7],nieve,tt,2.47)
        fx:gota("Vela",0,alto,5.2,5.2,0,c[3],c[4],tt*.63,2.12)
    end
    if f>.024 then
        star(g,Y*3.17+Z*1.35,4.45*f,.38,f,.18+t*2.4,"Luz")
        teeth(g,t,Y*3.22+Z*1.02,4.6,21,"Filo",.21,1.16,f)
    end
    g:glow("estallido",Y*3.26+Z*.91,f*.77,15,c[4])
    chispas(g,t,c,-.57,19,3.86,7.25,.94,nivel*.94)
    return inicial*.86
end

-- Firmas cortas. El motivo de la cabeza, el del puño y la atmósfera
-- despegan a tiempos propios. Las distancias se expresan desde cada miembro.
local aguamarina={rgb(0,95,127),rgb(7,242,239),rgb(7,225,208),rgb(193,255,254),rgb(23,255,230),rgb(0,18,29),rgb(10,67,76)}
local violeta={rgb(52,5,148),rgb(127,63,236),rgb(150,75,255),rgb(229,198,255),rgb(190,130,255),rgb(16,0,44),rgb(87,21,174)}
local function peca(g,b,t,at,i,a,d,c)
    -- Acento irregular, visible incluso en la versión a trazos.
    local giro=hash(i,11)*pi+sin(2.4*t+i)*.43
    local v=(Y*cos(giro)+X*sin(giro))*d*.53
    if a<.041 then return end
    g:line("Luz",at-v*.63,at+v*.66,d*.096,.01,a)
    if b then
        b:gota("Lucero",i%3,at,d*1.13,d,16*cos(t*.68+i),c[3],nieve,a,2.21,false,1.6)
    else
        local orto=(Y*(-sin(giro))+X*cos(giro))*d*.31
        g:line("Filo",at-orto,at+orto,d*.096,.01,a)
    end
end
local function semilla(g,b,pt,k,at,d,rot,c,a,t,i,isHeart)
    -- Una semilla no rota como un disco. Al girar se perfila y vuelve a abrir.
    local fac=.74+.26*cos(t*3.9+i*4.55)
    local col=isHeart and rgb(255,5,38) or c[3]
    local center=isHeart and rgb(255,112,175) or c[4]
    if a<.015 then return end
    if b and b:hay("Flor") then
        b:gota("Vela",0,at,2.19*d,2.27*d,0,c[1],c[3],a*.48,1.61,false,.45)
        b:gota(isHeart and "Latido" or "Flor",k,at,d*fac,d,rot,col,center,a,1.79,false,1.32)
    else
        -- Cuatro curvas cúbicas o cinco pétalos. Se mantienen los dos lóbulos.
        local an=rot*pi/180
        local v=g.vista or -Z
        local right=lado(Y,v)
        local up=v:Cross(right).Unit
        if up:Dot(Y)<0 then up=-up end
        local h=(right*cos(an)-up*sin(an))*d*fac
        local y=(right*sin(an)+up*cos(an))*d
        if isHeart then
            for _,s in {-1,1} do
                local apex=at+y*.104
                local p=at+h*.283*s+y*.092
                g:curve("Filo",apex,apex+h*.067*s+y*.237,p+y*.24,p,.104*d,.125*d,a)
                g:curve("Filo",p,p-y*.142,at-y*.23+h*.14*s,at-y*.32,.125*d,.016,a)
            end
        else
            for j=1,5 do
                local z=j*TAU/5
                local f=h*cos(z)+y*sin(z)
                g:line("Filo",at+f*.31,at,.161*d,.046*d,a)
            end
            g:line("Luz",at-y*.069,at+y*.069,d*.19,d*.11,a)
        end
    end
end
local function jardin(g,t,pt,love,f,c)
    local b=g.fx3
    local veloz=t*TAU*.94
    local latido=pulse(t%1.034,.19,.065)+.72*pulse(t%1.034,.39,.103)
    local prob=love and (.63+.37*latido) or .8+.12*sin(t*4.63)
    local head=pt[2]
    local ro=g.cabeza or C()
    local dx,dy,dz=ro.XVector,ro.YVector,ro.ZVector
    if love then
        local pos=head-dz*((g.frente or .555)+.094)+dy*.017
        for s=-1,1,2 do
            local at=pos+dx*(s*.257)
            local w=(.568+.23*latido)
            if b then
                b:gota("Vela",0,at,w*2.29,w*1.8,0,c[1],c[3],prob*f,.93)
                b:gota("Brasa",0,at-dz*.02,w,w*.81,0,c[1],rgb(255,153,108),prob*f,1.87)
            end
            g:line("Filo",at-dx*w*.47,at+dx*w*.53,.047,.012,f*prob)
            g:curve("Luz",at,at+dx*s*.14,at+dx*s*.54+dy*.12,at+dx*s*(.64+latido*.32)+dy*.053,.031,.001,f*prob)
        end
        g:glow("Pulso",pos-Z*.17,.64*f*prob,3.82,c[3])
    else
        local N=g.low and 7 or 11
        local al=head+dy*(.547+.045*sin(t*3.27))
        for i=1,N do
            local az=TAU*(i/N)+.164*sin(t*.95)+t*.275
            local x=al+ro:VectorToWorldSpace(dir(az))*(.75+.045*cos(az*4))+dy*(sin(az*3+t*2.8)*.054+sin(az)*.067)
            local d=(.69+.29*hash(i,91))*(.96+.12*sin(veloz*.64+az*3))
            semilla(g,b,pt,i%4,x,d,az*73+16.85*t,c,f,t,i,false)
            if i%3==0 then
                peca(g,b,t,x+Y*.125+dir(az)*.164,i+16,f*win((t*.83+i*.71)%1,.05,.2,.38,.85),.76,c)
            end
        end
        g:glow("Flor",al+Y*.27,.78*f*prob,4.71,c[3])
    end
    local n=love and 14 or 16
    if (g.grupo or 1)>1 then n=math.ceil(n*.73) end
    for i=1,fine(g,n) do
        local u,k=tic(t,i,love and 1.88 or 2.09,765)
        local a=f*win(u,.011,.157,.731,1)
        local seed=hash(i,k+17)
        local theta=TAU*(hash(i,k+31))+(1.04*u+.17*sin(5.72*u+17.3*i))*(love and 1 or -1)
        local rad=(i%4==3 and 1.22 or 1.91)+.74*(hash(i,k)-.47)
        local altura=(i%3)*1.65+(love and -.21 or 1.06)
        local pos=dir(theta)*(rad+.27*sin(5.52*u+i))+Y*(altura+(love and u or (1-u))*(2.91+seed))
        pos+=pasado(g,10*u)*u*.85
        local d=(.43+.91*seed^1.56)*(.82+.17*sin(u*pi))*(love and 1+.32*latido or 1)
        local al=a*reserva(g,pos,head,pt[1],d)
        semilla(g,b,pt,i%4,pos,d,(love and 23 or 176)*sin(4*u+i),c,al,t,i,love)
        if i%2==0 then peca(g,b,t,pos+X*d*.3+Y*.22,k,al*win(u,.29,.42,.5,.7),d*.91,c) end
    end
    for i=1,fine(g,9) do
        local u,k=tic(t,i,.862,354)
        local z=hash(k,i)*TAU+u*.44
        local at=Y*(.24+u*1.47+hash(k+13,i)*3.53)+dir(z)*(1.12+1.37*hash(i,k))+pasado(g,7*u)*u*.77
        local d=.244+hash(i,k+4)*.38
        peca(g,b,t,at,i,f*sin(u*pi)^3,d,c)
    end
    for j=1,2 do
        local at=pt[j+6] or pt[j+2]
        if b then b:gota("Vela",0,at,1.78,1.95,0,c[1],c[2],f*prob*.4,1.67,false,.52) end
    end
    g:glow("Cenit",pt[1]-Y*.41,.29*prob*f,6,c[3])
    suelo(g,"Vela",0,Y*.039,5.4,5.4,.46*t,c[1],c[2],.37*f,1.25)
end


local function astas(g,t,pt,f,c)
    -- Púas de tinta: base opaca, recorte luminoso en un solo lado y punta
    -- bifurcada a distinta altura. Dos planos por hoja a 84 grados.
    local b=g.fx3
    local osc=rgb(1,4,15)
    local viento=inercia(g)
    local cian=g.tono==6
    local eje=g.cabeza or C()
    local sutil=g.tono==5
    local tint=cian and aguamarina or c
    for j=1,3 do
        local s=j==1 and -1 or j==3 and 1 or 0
        local k=j*9
        local a=sin(5.9*t+k)*.073
        local d=s==0 and 1.286 or 1.61
        if sutil then d*=.73 end
        local o=pt[2]+eje:VectorToWorldSpace(X*(s*.594)+Y*.31+Z*.12)
        local r=X*s*(.251+.102*cos(t*2.89+k))+Z*(.21+.068*sin(6*t+k))
        local u=eje:VectorToWorldSpace(r+Y*(d+a))+viento*.136
        local m=o+u*.52-X*(s*.112)
        local l=o+u
        local function punta(kind,w,off,al)
            g:curve(kind,o+off,m+off-X*.055*s,m+off,l,w,w*.01,f*al)
            g:curve(kind,o+off+Z*.07,o+u*.26+off+Z*.09,m+off+X*s*.21,l+X*s*.14-Y*.15,w*.68,.012,f*al*.87)
        end
        punta("Carbon",.439,O,1)
        punta("Tinta",.13,-Z*.114-X*(.078*s),.94)
        punta("Luz",.047,-Z*.178-X*(.097*s),.91)
        if b and b:hay("Ceniza") then
            local tick=t*21+k
            local p=o-u*.177
            local h=u*1.32
            local norm=dir(pi*.5+.39*s)
            brush(g,"Ceniza",tick,p,h,.91,norm,osc,tint[6],f*.91,1.,j==2)
            brush(g,"Ceniza",tick+11,p+Z*.02,h*.97,.867,side(pi*.5+.39*s),osc,tint[7],f,1.12,j==1)
            brush(g,"Chorro",tick+5,p-Z*.199,h*.84,.92,norm,tint[1],tint[2],f*.92,1.75,j==3)
            b:gota("Vela",0,o+Y*.136,1.28,1.44,0,tint[1],tint[3],f*.79,1.38,false,.88)
            b:gota("Hoguera",12*t+k,l-Y*.126,1.3,1.24,16*s,osc,tint[7],f*.84,.89)
        end
    end
    local low=g.low
    local carga=(g.grupo or 1)>2
    -- Cada muñeca conserva el punto caliente, aun en el valle entre dos llamas.
    if b and b:hay("Fosforo") and not carga then
        for j=1,2 do
            local s=j==1 and 1 or -1
            local mano=pt[j+6]
            local k=low and 2 or 4
            for i=1,k do
                local a=(t*1.652+(i-.55)/k+j*.278)%1
                local ang=t*4.87+i*2.39+j*11
                local r=dir(ang)
                local giro=(31+13*cos(i*2.09+t*3))*s+sin(ang*2.015)*11
                local d=2.15+.67*sin(pi*a)
                local pos=mano+X*s*.129+r*(.433+a*.27)+Y*(a*1.11-.293)
                pos+=pasado(g,a*6,6+j)*.414
                local pct=win(a,0,.166,.59,.98)*f
                local z=(a*14+5.71*j+3.29*i)
                b:gota("Betun",z,pos,d*.953,d*1.32,giro,osc,tint[7],pct,1.13,i%2==0)
                b:gota("Fosforo",z+.3,pos+(g.vista or -Z)*.061,d*.715,d*.911,giro,tint[1],tint[4],pct,1.83,i%2==0,1.39)
                if i==1 or i==4 then
                    local empuje=Y*(2.13+.63*cos(t*2+j))+.38*X*s+r*.456
                    brush(g,"Chorro",z,mano-Y*.369,empuje,1.48,r,tint[7],tint[2],.8*f,1.56,j==2,1.53)
                end
            end
        end
    end
    local total=(low and 16 or carga and 28 or 39)
    for i=1,total do
        local a,k=tic(t,i,.648,81)
        local id=i%6
        local head=(id==0)
        local boot=(id==5 or id==4)
        local j=head and 2 or boot and 5+i%2 or 7+math.floor(i*1.5)%2
        local punto=pt[j]+Y*(head and .38 or boot and -.37 or .06)
        local z=TAU*hash(i,k)+a*(head and 1.61 or 1.21)
        local r=dir(z)
        local n=Y+r*.19
        local at=punto+r*((head and .548 or .348)+.34*a)
        at+=Y*((head and -.01 or -.31)+a*(1+.91*hash(i,k+9)))+pasado(g,8*a,j)*.56
        local al=win(a,0,.142,.63,1.)*f
        local d=(1.13+1.57*hash(i,k+3))*(head and .622 or boot and .706 or .858)
        local shade=i%3~=0 and a>.52
        local h=d*(.98+.28*sin(i+a*4.7))
        al*=reserva(g,at,pt[2],pt[1],d*.622)
        if b and b:hay("Soplo") then
            local ang=sin(i*45+a*5.3)*23
            b:gota(shade and "Hoguera" or "Soplo",a*15.94,at,d,h,ang,
                shade and osc or tint[3],shade and tint[7] or tint[4],al,shade and 1.14 or 1.68,i%3==1)
            if i%2==0 and not shade and not low then
                b:gota("Hoguera",a*13,at-Y*.13,d*.61,h*.63,ang,tint[2],tint[4],al,1.71,i%4==0)
            end
            if i%5==3 then
                local a0=at-Y*.59
                brush(g,"Chorro",a*19+2,a0,n*(h*.86)+viento*.19,d*.61,r,tint[3],tint[4],al,1.71,i%3==2)
            end
        elseif i%2==1 then
            brizna(g,t,at-Y*.54,viento*.16,r*.27,.99,.464,al,i,shade)
        end
    end
    for ix=1,2 do
        local at=pt[6+ix]
        local s=ix==1 and 1 or -1
        g:glow("Puño"..ix,at+X*s*.213,.752*f,4.3,tint[2])
        if b then
            b:gota("Vela",0,at,3.3,3.6,0,tint[1],tint[2],f*.719,1.65)
            b:gota("Brasa",0,at+X*s*.44,1.32,1.36,0,tint[3],tint[4],f*.61,1.43)
        end
    end
    for i=1,fine(g,14) do
        local u,k=tic(t,i,.627,187)
        local theta=TAU*hash(i,k+15)
        local r=dir(theta)
        local at=(i%3==0 and pt[2]+Y*.497 or pt[7+i%2])+r*(.49+u*.93)+Y*(u*(1.73+hash(k,i))-.22)+pasado(g,9*u)*u*.48
        local d=(.146+.21*hash(k,i+5))*sin(u*pi)
        local op=f*win(u,0,.18,.72,1)
        if i%4~=1 then
            if b then b:gota("Punto",0,at,d*1.87,d*1.53,68*cos(t*4.1+i),osc,tint[6],op,1.06,false,.29) end
            g:solid(C(at),V(d*.72,d,d*.72),osc,op,true,true)
        else peca(g,b,t,at,i,op,d*2,tint) end
    end
    g:glow("Cráneo",pt[2]+Y*.55,.53*f,4.72,tint[3])
    suelo(g,"Vela",0,Y*.04,6.2,6.2,.33*t,tint[1],tint[2],.62*f,1.28)
end
function E.signo(g,t,p,q)
    local pal=g.tono or g.set:GetAttribute("Indice") or 1
    local c=tonos(g)
    local f=ramp(t,.062,.266)*intensidad(g)
    local pt=aCuerpo(g,p,q)
    if pal==1 or pal==2 then jardin(g,t,pt,pal==2,f,c)
    else astas(g,t,pt,f,c) end
    return pulse(t,.227,.08)*.13
end


-- La sombra no es una llama morada. Los jirones se estiran hacia afuera,
-- caen y se disuelven, con una fracción adherida a los hombros.
function E.niebla(g,t,p,q)
    local c=g.tono==5 and violeta or tonos(g)
    local f=ramp(t,.031,.373)*intensidad(g)
    local pt=aCuerpo(g,p,q)
    local b=g.fx3
    local sola=(g.grupo or 1)==1
    local baja=g.low
    local n=baja and 17 or sola and 35 or 34
    local cool=rgb(2,0,14)
    local brisa=inercia(g)
    if sola and b and b:hay("Mancha") then
        -- Vapor bajo los hombros y un contraluz morado que respira por detrás.
        local view=g.vista or -Z
        for i=1,(baja and 6 or 14) do
            local a=(t*(.83+.137*sin(i))+i*.3857)%1
            local az=i*2.39+.893*sin(t*.856+i)+a*.37
            local r=dir(az)
            local j=i%4==1 and 2 or 1
            local h=Y*(a*(j==2 and 1.28 or 2.91)-(j==2 and .39 or 1.363))
            local d=(j==2 and 2.16 or 2.88)+.39*sin(t*3.64+i)
            local at=pt[j]+r*(j==2 and .685 or 1.105)+h+pasado(g,7*a,j)*.49
            local k=win(a,0,.17,.592,.994)*f*reserva(g,at,pt[2],pt[1],d*.69)
            local ang=sin(t*3.61+i)*31
            b:gota("Mancha",14.9*a,at,d,d*1.36,ang,c[6],c[2],k*.906,1.46,i%2==1,1.04)
            if b:hay("Ribete") and i%2==1 then
                b:gota("Ribete",12*a+i,at+view*.032,d*.646,d*.747,ang,c[1],c[3],k*.584,1.67)
            end
        end
        for j=1,2 do
            local pos=pt[j]-view*.78
            b:gota("Vela",0,pos,5.27,5.73,0,c[3],c[2],f*.79,1.91,false,.75)
        end
    end
    for i=1,n do
        local a,k=tic(t,i,.972,151)
        local root,r,z,id=siembra(g,pt,i,k)
        local osc=i%5==0 or i%5==2
        local d=(1.57+1.217*hash(i,k+8))
        if id==2 then root+=Y*.24 d*=.741 end
        local dv=(sola and .32 or .47)*hash(i,k+12)
        local at=root+r*((sola and -.302 or -.144)+a*(dv+.16))+Y*((.43+dv)*(a*.89+sin(a*pi)*.39)-.177)
        at+=side(z)*sin(5.68*a+i)*((sola and .171 or .24)+dv*.58)+pasado(g,10*a,id)*(.231+.35*a)
        if id>=5 and id<=6 then at+=Y*(.35+.21*sin(t*5+i))*.3 d*=.84 end
        local al=win(a,.0,.203,.657,1)*f*reserva(g,at,pt[2],pt[1],d*.73)
        if id==2 and flanco(g,r)>.22 then al*=.28 end
        if b and b:hay("Mancha") then
            local ang=88*sin(i*1.56+a*2.47)+51*cos(z+t)
            local col=osc and cool or c[1]
            local hid=osc and c[6] or c[3]
            local tipo=(i%3==0 and "Soplo" or osc and "Hoguera" or "Mancha")
            b:gota(tipo,15.93*a,at,d,d*(1.11+a*.347),ang,col,hid,al*(osc and .71 or .54),osc and 1.18 or 1.52,i%2==0,osc and .76 or 1)
            if i%3==1 and not baja then
                b:gota("Vela",1,at,d*1.26,d*1.33,ang,c[7],c[3],al*.48,1.58,false,.79)
            end
        elseif i%2==1 then
            brizna(g,t,at-Y*.72,brisa*.29,r*.17,1.49,.83,al*.82,i,osc)
        end
    end
    for i=1,fine(g,13) do
        local a,k=tic(t,i,.872,1503)
        local root,r,z,id=siembra(g,pt,i,k)
        local at=root+Y*(.56*a+.062)+r*(.41+a*1.16)+side(z)*sin(a*3.9+i)*.28+pasado(g,10*a)*a*.61
        if id==2 then at+=Y*.68 end
        local al=f*win(a,.006,.19,.61,1.)*reserva(g,at,pt[2],pt[1],.5)
        local d=(.077+.133*hash(i+3,k))*sin(pi*a)
        if i%3==2 then
            peca(g,b,t,at,i,al,d*2.17,c)
        else
            if b then
                b:gota("Vela",0,at,d*4.13,d*4.1,0,c[7],c[2],al,1.61)
                b:gota("Punto",0,at,d*1.74,d*1.97,62*sin(a*1.7+i),cool,c[6],al,1.07,false,.18)
            end
            g:solid(C(at),V(d,d*1.16,d),cool,al,true,true)
        end
    end
    if b then
        for i=1,6 do
            local at=pt[i]+(i==2 and Y*.53 or O)
            local d=(i==2 and 2.89 or i==1 and 4.61 or 3.41)
            b:gota("Vela",0,at,d,d*1.33,0,c[1],c[3],f*.82,1.78,false,.87)
        end
    end
    for i=1,fine(g,6) do
        local a,k=tic(t,i,1.135,851)
        local z=hash(i,k)*TAU+a*.73
        local v=dir(z)
        local at=v*(a*1.03+.32)+Y*.043+pasado(g,a*11)*.73
        local d=.53+2.89*a
        local al=f*win(a,.0,.21,.53,1)
        suelo(g,"Mancha",a*15.8,at,d,d*1.44,z,c[1],c[3],al*.87,1.64)
    end
    g:glow("Nube",pt[1]+X*.84,.39*f,5.74,c[3])
    g:glow("Vaho",Y*.27,.49*f,7.29,c[2])
    suelo(g,"Vela",0,Y*.031,7.55,7.55,t*.17,c[1],c[3],.82*f,1.63)
    return pulse(t,.31,.125)*.23
end
E.capas={E.azul,E.chorro,rel,E.remolino,E.signo,E.negra,E.cuerpo,E.niebla,E.ruptura}

-- Versión de las nueve pistas para experiencias sin permisos de edición.
-- No hay imágenes dinámicas ni mallas en este camino. Conserva la profundidad:
-- los trazos usan puntos del marco 3D y la luz se intercala con la figura.

-- El canal se carga en varios fotogramas, descarga en ramales y se queda incandescente.
-- Al moverse la espalda arrastra el extremo superior. El punto de contacto no tiembla.
local function temporal(g,t,f,c,med)
    local ink=g.pluma
    local at=g.vista or -Z
    local right=lado(Y,at)
    local at2=right:Cross(Y)
    local paso=inercia(g)
    local rubi,solar,azul,prisma=g.look==1 or g.look==5,g.look==4,g.look==10,g.look==16
    local bajo=azul or solar
    local rencor=g.look==5
    local n=g.low and 3 or med and 3 or 6
    local H=azul and 4.19 or solar and 5.16 or rencor and 6.81 or 7.18
    for i=1,n do
        local signo=i%2==1 and -1 or 1
        local ciclo=prisma and .56 or azul and .467 or .691
        local a,j=tic(t,i,ciclo,477)
        local k=i==1 and 1 or i==2 and 2 or i+9
        local ang=(i-1)*2.36+t*.51+.48*sin(i+t*3.3)
        local r=i<=2 and (right*signo-at2*.17).Unit or dir(ang)
        local normal=lado(Y,r)
        local movimiento=.671+.343*hash(i,j)
        local fuerza=(.47+.82*sin(a*pi))*movimiento
        local am=i<=2 and .58+.41*sin(a*pi) or win(a,.0,.152,.632,.98)*(.093+.87*velo(g,r))
        local col=prisma and tinte(g,i*1.372,t) or c
        local beta=med and .57 or 1
        local al=am*f*beta
        if al<.039 then continue end
        local len=(H+1.32*sin(i*2.27+t*3.9)+hash(i,6)*.56)*(i<3 and 1 or .91+.169*sin(a*pi))
        local base=r*(2.54+.399*sin(t*7+i*3)) +Y*(.13+.69*a)+normal*(.64*sin(ang*3))
        local tope=Y*len+r*(2.02+.72*cos(3*t+i)) + paso + normal*(.82+.66*cos(i))
        if i<=2 then
            base=r*(2.3+.371*cos(t*4+i))+Y*.32
            tope=Y*len+right*signo*(1.41+.694*sin(i*2.41+t*4.3))-at2*1.4+paso
        end
        if azul then
            tope=r*1.94+normal*2.85+paso*.72+Y*len-at2*.88
            base-=normal*1.43
        elseif solar then tope+=r*(1.32+.75*a) end
        local viento=right*(.35*sin(t*5+i))
        local anterior=base
        local cs=g.low and 5 or i<=2 and 8 or 6
        local ale=math.floor((t+hash(i)*.283)*(azul and 13 or 10))
        local d=tope-base
        local fd=.61+.44*sin(a*pi)
        local gap=(rencor and .68 or 1)
        if not med then
            local o=base+d*.42+r*.61
            -- Trasluz compacto para que el blanco del canal se pueda leer incluso sin bloom.
            g:sello("foco",o,4.11,5.94,0,col[7],al*.82,2.83)
            g:sello("polvo",o,2.01,5.18,15*cos(t*2.2+i),col[3],al*.84,1.81)
            local sp=base+r*.287
            local cp=base+d*.29+r*(1.56+.29*sin(t*7+i))
            local bp=tope-d*.28-r*.9+viento
            ink:hoja(sp,cp,bp,tope,.93*fd,.421,col[6],al*.82,1)
            ink:hoja(sp,cp,bp,tope,.695*fd,.389,col[7],al*.94,7)
            ink:hoja(sp,cp,bp,tope,1.93*fd,.357,col[3],al*.94,6)
        end
        local intensidad=med and .811 or .968
        if i<=2 then
            local fg=base+d*.169-r*.426
            local p1=base+d*.359+r*(.784+.27*sin(7*t))
            local p2=base+d*.627-r*.918
            local fin=tope+normal*.53
            ink:trazo(fg,p1,p2,fin,2.74,1.013,col[3],al*.954,13,12)
            ink:trazo(fg,p1+normal*.09,p2,fin+Y*.52,2.11,2.153,col[2],al,16,13)
            if not g.low then
                local j=1.457*(.77+.23*sin(t*3+i))
                ink:hoja(fg,p1+r*1.372,p2+r*.481,fin+Y*.416,j*.391,.297,col[7],al,8)
                ink:trazo(fg,p1+r*1.488,p2+r*.476,fin+Y*.687,.192,.004,col[4],al,9,13)
            end
        end
        for l=1,cs do
            local u=l/cs
            local v=u
            if l<cs then
                v+=((l%2==0 and -.116 or .187)+.415*(hash(ale+l,4*i)-.5))/cs
            end
            local art=sin(pi*v)
            local zig=l%2==0 and 1 or -1
            if hash(i+l*67,ale//2)<.21 then zig=-zig end
            local offset=right*(zig*(.191+.814*hash(191*l+i,ale+i*17))+.287*sin(i+t*4+v*6.35))+normal*(.468*sin(i+13*v))
            if l%3==2 and l~=cs then offset-=Y*.371 end
            if azul then offset+=Y*(.813*sin(l*3.32+i)) end
            local p=base+d*v+(offset+r*.65+viento)*art
            local diferencia=p-anterior
            local a0=anterior-diferencia*.085
            local a1=p+diferencia*.075
            local w=gap*(.284+.35*hash(i*11+l,ale))*(.314+.756*art)*fd*(i>2 and .71 or 1)*intensidad
            local tipo=l%2==1
            local e=tipo and .5 or 1.21
            local s=tipo and 1.3 or .39
            if l==1 then e=.091 end
            if l==cs then s=.016 end
            if not med and (i<=2 or l%2==0) then
                ink:tajo(a0,a1,w*e*2.91,w*s*2.43,col[3],al*.96,6)
            end
            ink:tajo(a0,a1,w*e*1.28,w*s*1.33,col[7],al,2)
            ink:tajo(a0,a1,w*e*.73,w*s*.694,col[2],al,3)
            if i<=2 or l%3~=0 then
                ink:tajo(a0,a1,w*e*.303,w*s*.29,nieve,al,5)
            end
            if not g.low and l%3==2 and i<4 then
                local q=p+offset*(1.372+.743*hash(i*17,l))+Y*(.109+.412*hash(i,l))
                local back=q-offset*.343+Y*.361
                local tip=q+offset*.716+Y*(.51+.761*hash(i,ale))
                ink:tajo(p,q,w*.59,.035,col[7],al,3)
                ink:tajo(p,q,w*.18,.005,col[4],al,4)
                ink:tajo(q,back,.113,.082,col[2],al,3)
                ink:tajo(back,tip,.133,.001,col[3],al,3)
                ink:tajo(back,tip,.041,.001,col[4],al,4)
            end
            if not med and l==3 and i<3 then
                g:sello("estrella",p,1.45,1.76,t*19,col[4],al*.84,2.12)
                ink:brillo(p,right,Y,.644*fuerza,.105,col,al*.944,1.55)
            end
            anterior=p
        end
        if not med then
            g:sello("estrella",tope,1.065,1.317,t*24+i*18,col[4],al*.79,2.45)
            g:sello("polvo",base+Y*.42,3.36,1.92,t*26,col[7],al*.81,1.98)
            g:sello("foco",base,4.12,2.28,t*36,col[3],al*.86,1.76)
        end
    end
    if not med then g:glow("Canal",Y*3.36+Z*1.7,.22*f,9,c[7]) end
end

local function vida(g,t,f,c,pt,m)
    local low=g.low
    local detalle=m==5
    local invisible=detalle and (g.tono==1 or g.tono==2)
    local nieveM=detalle and g.tono==6
    local ojos=g.vista or -Z
    local cont=g.capa==7
    local tachon=rgb(3,0,21)
    if invisible then
        local cara=pt[2]
        if g.tono==1 then
            g:sello("foco",cara+Y*.52,4.22,1.94,0,c[2],f,3.62)
            for j=1,7 do
                local r=dir(t*.91+j*.897)
                g:sello("estrella",cara+r*.693+Y*(.596+.093*sin(j+t*4)),.452,.683,j*29+t*32,c[2],f*.881,2.65)
            end
        else
            local cf=g.cabeza or C()
            local punto=cara+cf:VectorToWorldSpace(V(0,.046,-.562))
            for j=-1,1,2 do
                local at=punto+cf:VectorToWorldSpace(X*(.312*j))
                g:sello("foco",at,1.623,1.36,0,c[7],f,4.03)
                g:sello("estrella",at,.47,.46,19,c[3],f,3.02)
            end
        end
        return
    end
    local tinta=cont and g.tono==1 and intenso or m==8 and g.tono==5 and violeta or nieveM and aguamarina or c
    if detalle or cont then
        -- Lenguas finas, útiles también en gráficos bajos, donde el halo desaparece.
        for j=1,2 do
            local pos=pt[6+j]
            local s=j==1 and 1 or -1
            for i=1,low and 3 or 5 do
                local a=(t*(1.21+.37*hash(i,47))+i*.607+j*.311)%1
                local z=t*2.74+i*1.61+2*j
                local r,ax=dir(z),side(z)
                local k=f*win(a,0,.218,.692,1)
                local p0=pos+r*.43+Y*(.38*a-.497)
                local mid=p0+Y*.63+ax*(.217*sin(t*6+i))+r*.13
                local top=mid+Y*(.41+.638*hash(i,j))+X*s*(.42+.23*cos(t*4+i))+ax*.17+inercia(g)*.45
                local w=.36+.317*sin(pi*a)
                g:curve("Carbon",p0,mid+ax*.89,mid-ax*.5,top,w,.002,k)
                g:curve("Filo",p0+ojos*.028,mid+ax*.893,mid-ax*.42,top,w*.644,.002,k)
                g:curve("Nucleo",p0+ojos*.093,mid+ax*.817,mid-ax*.49,top,w*.259,.001,k)
                if i<4 then
                    g:sello("estrella",p0+ojos*.07,.641,1.072,7*cos(t*7+j),tinta[2],k,2.85)
                end
            end
        end
    end
    for i=1,low and 6 or (g.grupo or 1)>=3 and 11 or 16 do
        local u,id=tic(t,i,detalle and .714 or .938,521)
        local j=detalle and (i%3==0 and 2 or i%2+7) or (i-1)%8+1
        local r=dir(hash(i,id)*TAU+u*1.36)
        local d=(detalle and 1.672 or m==7 and 2.018 or 2.432)+sin(u*pi)*.655
        local al=win(u,0,.215,.763,1)*f
        local at=pt[j]+r*(.48+.44*u)+Y*((j==2 and .27 or -.57)+u*1.652)+pasado(g,u*9,j)*.58
        if j==2 and flanco(g,r)>.31 then al*=.22 end
        al*=reserva(g,at,pt[2],pt[1],d*.57)
        local z=cos(u*4+i)*50
        g:sello("polvo",at,d,d*1.43,z,tachon,al,1.26)
        g:sello("polvo",at+ojos*.054,d*.833,d*.941,z,tinta[3],al*(detalle and .682 or .897),2.19)
        if i%4==1 then
            g:sello("estrella",at+ojos*.1,d*.38,d*.473,z,tinta[2],al*.863,2.12)
        end
    end
end
local function resina(g,t,f,c,m)
    local bosque=m==6
    local lanceta=m==2
    local n=g.low and 4 or (g.grupo or 1)>=3 and 6 or 10
    local incluido=g.grupo and g.grupo>=3
    local alto=g.look==12
    local v=inercia(g)
    for i=1,n do
        local a,id=tic(t,i,.923,436)
        local az=i*TAU/n+t*.28+.17*sin(i+a*6.32)
        local r,ax=dir(az),side(az)
        local altura=(lanceta and 12.71 or 9.738)+1.87*hash(id,i)
        local al=win(a,0,.21,.7,1)*f
        local frot=flanco(g,r)
        local apertura=ramp(frot,-.32,.72)
        local h=(1-.81*apertura)*altura*(alto and 1.13 or 1)
        local d=(2.26+1.63*sin(pi*a))*(lanceta and .744 or 1)
        local at=r*(1.44+1.48*sin(a*pi)) +Y*(.56+h*(a*.48+.124))+v*a*.86
        local pct=al*(1-.62*apertura)
        local ang=(11.3*sin(a*4.6+t+i)+15.7*cos(az+t))
        g:sello("polvo",at,d,d*1.81,ang,bosque and escoria or c[1],pct,bosque and 1.13 or 1.73)
        g:sello("polvo",at+(g.vista or -Z)*.049,d*.813,d*1.31,ang*.84,bosque and c[6] or c[3],pct*.921,2.56)
        g:sello("foco",at,d*1.66,d*2.61,ang,c[7],pct*.9,3.64)
        if al>.31 and not g.low then
            local p=r*2.022 +Y*.366
            local top=p+Y*h*(.58+.423*a)+r*.728+v+ax*(.22+.79*cos(t*5+i))
            local mid=(p+top)*.5+r*.918
            local A=mid-ax*1.53-Y*2
            local B=mid+ax*1.06+Y*1.61
            g:curve("Velo",p,A,B,top,3.92,1.81,pct*.67)
            g:curve("Hilo",p,A,B,top,.195,.003,pct)
        end
    end
    if not incluido then
        g:glow("Lumbre",Y*1.98,.527*f,14,c[3])
    end
end
local consumo={"Pleamar","Chorro","Canal","Barrido","Soplo","Ceniza","Hoguera","Mancha","Sol"}
function E.refuerzo(g,t,p,q)
    local i=g.capa
    if disponibles(g,consumo[i]) then return end
    local f=ramp(t,.121,.309)*intensidad(g)
    if f<.018 then return end
    local c=tonos(g)
    if i==3 then
        temporal(g,t,f,c)
    elseif i==4 then
        return
    elseif i==1 or i==6 or i==2 then
        resina(g,t,f,c,i)
    elseif i==7 or i==5 or i==8 then
        vida(g,t,f,c,aCuerpo(g,p,q),i)
    elseif i==9 then
        local vista=g.vista or -Z
        local k=.52+.47*cos(6*t)^2
        local at=Y*(6.43+.687*sin(t*4.1))-vista*1.54
        g:sello("foco",at,7.42,7.76,0,c[3],k*f,4.12)
        g:sello("estrella",at,2.68*k,5.83*k,10*sin(t*8),c[3],.981*f,3.11)
        g:sello("estrella",at,1.1*k,3.39*k,0,nieve,.93*f,3.68)
        for j=1,fine(g,14) do
            local u,n=tic(t,j,.86,126)
            local a=win(u,0,.241,.63,1)*f
            local r=dir(j*2.39+t*.41)
            local w=.34+.748*hash(j,n)
            local pos=r*(2.6+2*hash(j+11,n))+Y*((.76+6.732*u)*(.39+.61*velo(g,r)))
            g:sello("estrella",pos,w,w*1.361,j*21+t*46,c[4],a,3.42)
            g:sello("foco",pos,w*2.991,w*2.923,0,c[3],a,2.86)
        end
    end
end
-- Cada familia conserva su silueta, dirección de flujo y paleta aun sin la API de imágenes.
-- Se reservan los recursos para la primera capa activa. Los acentos no se multiplican al mezclar.
local cenit=rgb(201,255,255)
local granate=rgb(255,13,68)
local marino=rgb(6,6,27)
local jade=rgb(4,255,196)
local function tonoVivo(g,i,t)
    if g.look==16 then return tinte(g,i,t) end
    return tonos(g)
end

-- Se corta la circunferencia del piso con pinceladas que huyen de los puntos de contacto.
local function retrazo(g,t,c,f,alto)
    local P=g.pluma
    local enHD=disponibles(g,"Chispa")
    local cam=g.vista or -Z
    local Viento=inercia(g)
    local cuenta=g.low and 6 or enHD and 9 or 13
    local aro=(g.look==10 and 3.48 or g.look==4 and 3.04 or 2.78)
    local prisma=g.look==16
    local fr=g.look==11
    local decal=(g.look==10 and -1 or 1)
    local h=alto*(.63+.264*cos(t*3.3)^2)
    for i=1,cuenta do
        if P.n+1>=P.max then break end
        local a,j=tic(t,i,.742+.216*hash(i,11),51)
        local fuerza=f*win(a,0,.14,.69,1)
        local fase=(i*2.4+6.81*hash(i,j)+.29*a)*decal
        local r,v=dir(fase),side(fase)*decal
        local op=(1-.4*max(0,r:Dot(cam)))*fuerza
        local radio=.96+sin(pi*a)*.836+.921*hash(i,j-4)
        local vol=hash(38+i,j)
        local cc=prisma and tinte(g,i,t) or c
        local bajo=r*radio+Y*(.071+hash(j+67,i)*.167)+Viento*a*.36
        local quiebre=bajo+r*(.87+vol*1.841)+v*(1.616-vol*.712)
        local final=bajo+v*(2.52+vol)+r*(.54+vol*1.39)+Y*(.48+.94*vol)*h+Viento*.2
        local nudo=bajo+v*(.441+vol)+Y*(.764+1.179*vol)*h*.89
        local w=(.471+.624*vol)*(.61+.59*sin(pi*a))
        if g.look==13 then w*=.79 end
        local extra=op*(enHD and .625 or .993)
        local blanco=fr and rgb(255,232,120) or cc[4]
        if i%3==1 then
            P:hoja(bajo-v*.18,nudo+Y*.29,quiebre,final,w*1.37,.33,cc[6],extra*.84,1)
        end
        P:hoja(bajo,nudo,quiebre+Y*.24,final,w,.32,cc[7],extra,2)
        P:hoja(bajo+Y*.04,nudo+Y*.19,quiebre+Y*.51,final+Y*.083,w*.48,.367,cc[2],extra,3)
        P:trazo(bajo+v*.45,nudo+Y*.13,quiebre+Y*.57,final,w*.27,.003,blanco,extra*.946,9,10)
        if not g.low and i%3~=0 then
            local f2=bajo+r*(2.25+1.74*vol)+v*.821+Y*(.461*vol)
            P:trazo(bajo+r*.228,bajo+r*2,nudo+r*1.6,f2,w*.28,.001,cc[3],extra,8,9)
            P:trazo(bajo,nudo+Y*.731,quiebre-Y*.24,final+v*.319,w*.092,.006,blanco,extra,4,9)
            P:trazo(bajo,nudo,quiebre,final,w*1.97,.031,cc[7],extra*.84,6,8)
        end
        if i<6 and not enHD then
            g:sello("foco",bajo,4.27,2.17,0,cc[3],op*.953,2.11)
            g:sello("polvo",nudo,2.74,1.83,-23*t+i,cc[7],op*.98,2.241)
        end
        -- Las astillas se desprenden, permanecen un instante atrás y se apagan en el aire.
        if i%2==1 then
            local A=final+r*(1.25*a)+Y*(.39+2.01*a-1.893*a*a)
            local ep=Y*(.15+.48*vol)+r*(.18+vol*.62)
            P:tajo(A-ep*.19,A,.002,w*.158,cc[3],op,3)
            P:tajo(A,A+ep,w*.158,.002,cc[4],op,4)
        end
    end
end
local function curvaDeFuego(g,t,c,f,m)
    local pl=g.pluma
    local osc=m==6
    local alto=m==2
    local umbral=g.look==12
    local solar=g.look==13
    local ola=g.look==3
    local frio=g.look==15
    local rojo=g.look==11 or g.look==5
    local hd=disponibles(g,osc and "Ceniza" or alto and "Chorro" or "Pleamar")
    local cam=g.vista or -Z
    local der=lado(Y,cam)
    local lag=inercia(g)
    local n=g.low and 5 or hd and 7 or 12
    local obscuro=umbral and rgb(0,2,16) or rojo and rgb(44,0,15) or frio and rgb(1,18,42) or marino
    local cama=osc and obscuro or c[6]
    local color=umbral and (osc and rgb(18,25,101) or rgb(0,116,246)) or frio and rgb(2,157,163) or c[7]
    local fil=umbral and (osc and rgb(0,121,255) or rgb(35,199,255)) or frio and jade or c[2]
    local punta=umbral and cenit or rojo and rgb(255,183,72) or c[4]
    for i=1,n do
        local u,id=tic(t,i,alto and .874 or osc and 1.168 or 1.047,193+m*4)
        local x=hash(i+42,id)
        local s=i%2==0 and 1 or -1
        local fase=i*2.399+m*1.2+u*.39+x*.23+t*.261
        local z=i<3 and (der*s-cam*(alto and .38 or .17)).Unit or dir(fase)
        local rot=Y:Cross(z)
        local front=ramp(flanco(g,z),.04,.71)
        local a=f*(i<3 and .62+.381*sin(u*pi) or win(u,0,.171,.79,1))*(1-.79*front)
        if (i>3 and a<.064) or pl.n>pl.max-5 then continue end
        local variation=sin(3.423*t+3.9*i)
        local rad=1.322+.918*x+.296*variation+(osc and .583 or 0)
        local h=(alto and 10.73 or solar and 7.96 or frio and 8.89 or 8.19)
        h*=1-.74*front
        if i>=3 then h*=.476+.552*hash(i+55,id) end
        h*=1+.083*sin(t*4.12+i*2.3)+.163*(u-.39)
        local k=cos(t*6.25+i*2.27)
        local cost=osc and .86 or .64
        local emerge=i<3 and .17 or .08+u*u*h*.363
        local p=z*rad+Y*emerge-rot*.52
        local cp=z*(rad+1.84+variation*.56)+Y*(h*.263+emerge*.75)+rot*(k*cost)
        local base=z*(rad+.63+.452*k)+Y*(h*.615+emerge*.27)+rot*.44+lag*.369
        local fin=z*(alto and (.27+1.817*x) or rad+.835*k-.254)+Y*h+rot*(1.397*variation)+lag
        local w=(1.113+.516*x)*(1-.52*front)*(.66+.436*sin(u*pi))
        if alto then w*=.72 end
        if i<3 and osc then w*=1.251 end
        local plano=z*.91+rot*.177
        local op=a*(hd and .672 or .96)
        local crema=osc and fil or punta
        -- Corte convexo grande con un borde cóncavo más corto. Las dos mitades comparten tangente.
        pl:hoja(p,cp,base-z*.63,fin,w*1.33,.27,cama,op,1)
        pl:hoja(p+rot*.06,cp+z*.174,base+z*.46,fin,w*.892,.312,osc and color:Lerp(cama,.39) or color,op,2)
        pl:hoja(p+z*.25,cp+z*.573,base+z*.39,fin+Y*.16,w*.404,.301,fil,op,3)
        local ext=fin+rot*.226+Y*(.48+.801*hash(i,4))
        pl:trazo(p+z*.144,cp+z*.766,base+z*.489,ext,w*.218,.002,crema,op*.936,4,13)
        -- Hendidura de sombra hacia el centro, seguida por una lengua que se separa.
        local brazo=p:Lerp(cp,.82)
        local giro=rot*(.46*variation)
        local sierra=base+z*(.83+.443*k)+giro
        pl:trazo(brazo,base+rot*.31-z*.551,base+Y*.51,sierra+Y*.783,w*.609,.003,cama,op*.86,1,10)
        pl:trazo(brazo,sierra-Y*.77,sierra-rot*.719-z*.37,sierra+Y*1.343,w*.438,.002,fil,op*.967,3,10,plano)
        if not g.low then
            pl:trazo(brazo,sierra-Y*.582,sierra-rot*.211,sierra+Y*1.516,w*.086,.004,punta,op,9,12)
            local obs=osc and .92 or .62
            pl:trazo(p+z*.45,cp+z*1.07,base+z*.71,fin+Y*.589,w*.524,.001,fil,op*.779,8,14)
            pl:trazo(p,cp+rot*.476,base-rot*.82,fin,w*.62,.003,obscuro,op*obs,7,12)
            if i%2==0 then pl:hoja(p,cp,base,fin,w*2.74,.403,color,op*.921,6) end
        end
        if not hd and i<6 then
            g:sello("foco",brazo,4.19,6.18,-7*variation,color,op*.918,2.342)
            g:sello("polvo",brazo,w*1.96,w*3.412,34*k,fil,op*.742,1.715)
        end
    end
end

-- Trazos ligados al rig. El perfil sale de la muñeca y vuelve sobre el dorso,
-- con áreas sin relleno en el nudillo, el codo y el hueco junto a la mejilla.
local function extremidad(g,t,pt,f,c,m)
    local P=g.pluma
    local sombra=m==8
    local espectro=m==5
    local torso=m==7
    local tinta=(espectro and g.tono==6) and aguamarina or (sombra and g.tono==5) and violeta or (torso and g.tono==1) and intenso or c
    local activo=disponibles(g,"Hoguera")
    local Viento=inercia(g)
    local ojo=g.vista or -Z
    local der=lado(Y,ojo)
    local dark=espectro and rgb(1,6,14) or sombra and rgb(10,1,31) or rgb(2,5,17)
    local punto=espectro and tinta[4] or tinta[5]
    local intensidad=f*(activo and .842 or 1)
    local vigor=espectro and 1.27 or sombra and 1.39 or 1.044
    if (g.grupo or 1)>1 then vigor*=.84 end
    -- Dos gestos independientes, el arco delantero y la línea que vuelve por detrás del puño.
    for j=1,2 do
        local mano=pt[6+j]
        local s=(j==1 and 1 or -1)
        local lado=(mano-pt[1]):Dot(der)>=0 and der or -der
        local debil=ramp(math.abs((mano-pt[1]):Dot(der)),.24,1.2)
        local scale=vigor*(.79+.25*debil)
        local k=intensidad*reserva(g,mano,pt[2],pt[1],.96)
        local eco=g.low
        local n=(eco and 2 or sombra and 3 or 4)
        local giro=g.ejes and g.ejes[j+2] or C()
        local arriba=giro.YVector
        local lag=pasado(g,4,j+6)*.46
        local ly=Y:Lerp(arriba,.337)
        local pin=mano+ly*.273
        -- Un par de astas que giran en sentido opuesto a las volutas.
        for i=1,n do
            local ciclo,id=tic(t,i+7*j,sombra and 1.26 or .852,779)
            local al=k*(i==1 and 1 or win(ciclo,0,.185,.672,1))
            local r=hash(i,id+j)
            local phi=i*2.364+j+sin(t*2.216+i)*.652+t*(sombra and -1.91 or 2.62)
            local rayo,lat=dir(phi),side(phi)
            local z=.56+.24*sin(t*4.31+i*.26+j*.634)
            local a=pin+rayo*(.266+.473*ciclo)*scale-ly*(.346+.321*r)*scale
            local b=pin+(rayo*(.812+.58*r)+lat*.56+ly*.26)*scale+lag*.28
            local x=pin+(rayo*(.56+.15*r)-lat*(.82+.237*z)+ly*(.74+.574*z)+lado*.37)*scale+lag*.74
            local d=pin+(rayo*(.421+.23*r)+lat*(.21+.777*r)+ly*(1.142+z*.984)+lado*.657)*scale+lag+Viento*.43
            if i==1 then
                a=pin+ojo*.27-ly*.568-lado*.13
                b=pin+ojo*.81+lado*1.86*scale-ly*.276
                x=pin+ojo*.43+lado*(.25+.76*z)+ly*.741+lag*.65
                d=pin+lado*(1.36+.34*sin(t*5+j*.9))*scale+ly*(1.13+.87*z)+Viento*.49+lag
            end
            if sombra then
                local bascula=.55*cos(t*2.57+i*4.137+.341*j)
                a=pin+ly*(.36+.437*r)-rayo*.611+ojo*.138
                b=pin+lado*(1.21+bascula)+ly*(.676+.773*z)+ojo*.631
                x=pin+lado*(1.431+.651*sin(phi))+rayo*1.149-ly*(.343+z)+lag*.713
                d=pin+lado*(.62+1.011*r)+lat*(.92+z)+ly*(.967*bascula-.491)+Viento*.861+lag
                if i==1 then
                    b+=lado*.87 x+=lado*.22-ly*.75
                    d=pin+lado*(.361+bascula)+ly*(.29+z)-ojo*.693+Viento*.731
                end
            elseif espectro then
                local torcido=.76*cos(3.14*t+i+j*.309)
                d+=ly*(.267+r*.614)+lado*.139
                x-=lado*.752
                if i==1 then
                    a+=ly*.613 b+=ly*.281+lado*.479
                    x=pin+lado*(.372+.316*torcido)+ly*(1.35+z)+ojo*.627
                    d=pin+lado*(1.26+torcido*.433)+ly*(2.716+.43*torcido)+lag*.59+Viento*.61
                end
            elseif torso then
                b+=ly*.336
                x+=ly*.179+lado*(.385+.56*r)
                d+=lado*.235+lag*.14+ly*.523
                if i==1 then
                    x+=lado*.59-ly*.452
                    d+=ly*.237-lado*1.152
                end
            end
            local w=(.51+.424*r)*(.74+.46*sin(pi*ciclo))*scale
            local distancia=.085*ojo
            if i<=2 and not eco then
                P:trazo(a,b,x,d,3.18*w,2.46*w,tinta[3],al*.934,13,9)
                P:trazo(a-lado*.391,b+ly*.401,x-lado*.25,d+ly*.78,w*2.21,w*3.651,tinta[2],al*.785,16,9)
            end
            P:hoja(a,b,x,d,w*1.264,.283,dark,al,1)
            P:hoja(a+distancia,b+distancia,x+distancia+lado*.11,d,w*.87,.327,tinta[7],al,2)
            local B=b+rayo*.232+distancia*1.31
            local X=x+lado*.172+distancia*1.37
            P:hoja(a+distancia,B,X,d,w*.449,.34,tinta[3],al,3)
            P:trazo(a+distancia*2,B+lado*.135,X+lado*.117,d,w*.193,.003,punto,al,4,11)
            if not eco and i<=3 and not sombra then
                local p0=a:Lerp(b,.64)
                local u=x+rayo*.31
                local tip=x+lado*.65+ly*.67
                P:trazo(p0,p0+ly*.733+lat*.49,u+lat*.23,tip,w*.312,.003,dark,al,1,9)
                P:trazo(p0+distancia,p0+ly*.974+lat*.68,u+lat*.37,tip,w*.176,.003,tinta[2],al*.923,9,9)
                P:trazo(a+distancia,B+lado*.124,X+lado*.189,d+ly*.16,.126*w,.001,cenit,al,9,12)
                P:hoja(a,b,x,d,w*1.932,.412,tinta[3],al*.829,6)
            end
        end
        -- Gradiente de luz local y filamentos alargados según la velocidad observada.
        local al=k*(.73+.25*cos(t*4.926+j*2.56))
        local centro=pin+ojo*.87+lado*.224
        local carga=win((t*.941+j*.573)%1,0,.18,.526,.98)
        if not eco then
            local vol=centro+ly*(sombra and -.286 or .23)
            local hacia=lado*(sombra and 1.34 or espectro and .824 or .62)
            local t0=vol-hacia*.67-ly*.012
            local t1=vol-ly*(.796+.25*sin(4*t+j)) + hacia*.941
            local t2=vol+ly*.81+hacia*1.96
            local t3=vol+ly*(sombra and .23 or 1.19)+hacia*.13-ojo*.222
            local W=.463+.274*carga
            P:hoja(t0,t1,t2,t3,W*.93,.417,dark,al,1)
            P:hoja(t0+ojo*.119,t1+ojo*.131,t2+ojo*.11,t3,W*.712,.449,tinta[3],al,3)
            P:trazo(t0+ojo*.138,t1+ojo*.24,t2+ojo*.21,t3,.188,.001,tinta[4],al,9,12)
            if sombra then
                local e0=pin+ojo*.28+Y*.381
                local e3=pin-lado*.25+Y*(.856+carga*1.715)+Viento*.761
                P:trazo(e0,pin+lado*2.34,pin+Y*1.861+lado*.33,e3,2.91,2.36,tinta[3],al*.917,13,13)
                g:sello("polvo",pin+lado*.92,3.261,2.616,97*t*s,tinta[3],al*.785,1.42)
            elseif torso then
                local start=vol+ly*.52-hacia*.49
                local fin=vol+ly*(.84+1.924*carga)+hacia*2.763
                local nudo=start+ly*.927+hacia*.51
                local tope=nudo-lado*.46+ly*.165
                P:tajo(start,nudo,.232,.061,tinta[2],al,3)
                P:tajo(nudo,tope,.223,.054,tinta[3],al,3)
                P:tajo(tope,fin,.13,.001,cenit,al*carga,4)
                g:sello("estrella",vol,1.749,1.92,47*s*t,tinta[2],.81*al,2.313)
            else
                local motivo=vol+ly*(1.612+.86*carga)+lado*1.231
                g:sello("polvo",motivo,1.931,2.286,-38*t,tinta[7],al*.72,2.04)
                g:sello("foco",motivo,2.21,2.96,0,tinta[3],al*.871,2.04)
            end
        end
        local h=(.44+.26*sin(t*5.66+j*.82)^2)
        P:brillo(centro,lado,ly,h*scale,.152*scale,tinta,al*.91,1.39)
        if not g.low then
            local hm=centro+ly*.997+lado*.476
            P:tajo(hm,hm+lado*(.475+.162*cos(t*6+j))+ly*.88,.094,.001,tinta[3],al,8)
        end
        if not activo then
            g:sello("foco",centro,3.84,3.2,0,tinta[3],k*.72,2.06)
            g:sello("polvo",pin+ojo*.28,1.99*scale,2.042*scale,90*s*t,tinta[3],k*.63,1.64)
        end
    end
    -- Capa detrás de los hombros. Los ojos quedan en espacio negativo.
    if sombra or torso then
        local N=g.low and 4 or 9
        for i=1,N do
            if P.n>=P.max-3 then break end
            local u,j=tic(t,i,1.216,161)
            local al=intensidad*win(u,.021,.21,.741,.988)
            local lado=der*((i%2==0) and 1 or -1)
            local s=hash(i,j)
            local d=i%3==2 and pt[5+i%2] or pt[1]
            local v=.62+.38*sin(u*pi)
            local cola=pasado(g,10*u)*.986
            local o=d-ojo*.604+lado*(.54+.21*cos(t*3.1+i))+Y*(1.34*u-.995)
            local a=o+lado*(1.86+s*.51)*v+Y*.27+cola*.31
            local b=o+lado*(v*.36+.58*cos(i+t*3.14))+Y*(1.21+1.08*s)+cola*.72
            local tip=o+lado*(.44+v*1.052)+Y*(1.46+s*1.62)+cola
            local w=(sombra and 1.34 or .87)*v
            if sombra then
                a+=lado*.44
                b+=lado*.67-Y*.52
                tip-=lado*.64
            end
            P:hoja(o,a,b,tip,w*1.27,.345,dark,al,1)
            P:hoja(o,a+lado*.29,b+lado*.21,tip,w*.747,.358,tinta[7],al,7)
            P:trazo(o,a+lado*.76,b+lado*.65,tip,w*.4,.01,tinta[3],al,9,11)
            P:trazo(a,b+ojo*.38,tip+lado*.57,tip+Y*.241,w*.115,.002,punto,al*.83,8,8)
            if i<4 then
                P:hoja(o,a,b,tip,w*2.13,.418,tinta[1],al*.81,6)
            end
        end
    end
    if espectro then
        local cf=g.cabeza or C()
        for side=-1,1,2 do
            local lateral=cf.XVector*side
            local cuerno=pt[2]+lateral*.41+cf.YVector*.29
            local a=cuerno+lateral*.57+cf.YVector*.28
            local b=cuerno+lateral*(.2+.16*sin(5.64*t))+cf.YVector*.88
            local fin=cuerno+lateral*.694+cf.YVector*(1.39+.22*sin(5.28*t+side)) +Viento*.335
            P:hoja(cuerno,a,b,fin,.456,.313,dark,intensidad,1)
            P:hoja(cuerno,a+lateral*.26,b+lateral*.22,fin,.236,.379,tinta[2],intensidad,3)
            P:trazo(cuerno+lateral*.18,a+lateral*.23,b+lateral*.17,fin,.113,.001,tinta[4],intensidad,5,9)
            local pt0=pt[2]+cf:VectorToWorldSpace(V(.277*side,.018,-.586))
            P:tajo(pt0-lateral*.16,pt0+lateral*.18+Y*.042,.094,.02,tinta[4],intensidad,5)
        end
    end
end

-- Recuerdos y floración. La señal se propaga desde el pecho hasta las manos.
local function jardinVivo(g,t,pt,f,c,amor)
    local p=g.pluma
    local cam=g.vista or -Z
    local recta=lado(Y,cam)
    local up=cam:Cross(recta)
    if up:Dot(Y)<0 then up=-up end
    local giro=t*1.14
    local pulso=pulse(t%1.034,.19,.065)+.72*pulse(t%1.034,.39,.103)
    local cc=amor and {granate,rgb(255,57,112),granate,rgb(255,186,214),nieve,rgb(71,0,41),rgb(255,5,58)} or c
    for j=-1,1,2 do
        local k=pt[1]-cam*.53-Y*.38
        local origen=pt[j==1 and 7 or 8]+cam*.36
        local n=recta*j
        local l=sin(t*4.31+j*2.97)
        local circ=origen+n*(.396+.158*l)
        local salida=origen-n*.69+Y*(1.641+.554*l)
        local b=circ+n*.86+Y*.23
        local d=circ+n*.81+Y*1.32
        local peso=amor and .61+.39*pulso or .84
        p:hoja(origen-n*.38,b,d,salida,.243,.41,cc[7],peso*f,3)
        p:trazo(origen-n*.36,b+n*.11,d+n*.14,salida,.113,.001,cc[4],peso*f,4,9)
        p:trazo(origen-n*.36,b,d,salida,.879,.93,cc[3],peso*f,13,9)
        g:sello("foco",circ,2.433,2.21,0,cc[3],f*peso,1.94)
        g:sello("estrella",circ,.686,.945,l*31,cc[4],f*peso,2.18)
        if not g.low then
            for a=1,3 do
                local e0,wave=tic(t,a+j*3,.773+.14*a,803)
                local al=f*win(e0,0,.14,.641,1)
                local loc=origen+n*(.42+.981*e0)+Y*(.561+.16*a+1.71*e0)+cam*(.91*sin(a*2.43+e0*pi))
                local curv=n*(.157+.139*hash(wave,a))
                p:hoja(loc,loc+curv,loc+curv*1.46+Y*.241,loc+Y*.449,.213,.46,cc[2],al,3)
                p:tajo(loc,loc+Y*.31,.091,.001,cc[4],al,4)
            end
        end
        local lateral=recta*j
        local al=f*(amor and (.48+.49*pulso) or .74)
        local fase=sin(t*3+j)
        local h=amor and 1.55+pulso*.98 or 2.18
        local b=k+lateral*(1.24+.16*fase)+Y*h
        local a=k+lateral*2.38-Y*.52
        local d=k+lateral*(1.589+.44*fase)+Y*(h+.94)
        if amor then
            k-=Y*.46
            a+=lateral*1.72+Y*1.72
            b+=Y*2.52+lateral*.801
            d=pt[1]-cam*.72+Y*(1.784+.56*pulso)
        end
        p:hoja(k,a,b,d,.31,.467,cc[6],al*.92,1)
        p:hoja(k,a+lateral*.11,b+lateral*.18,d,.161,.469,cc[3],al,3)
        p:trazo(k,a+lateral*.217,b+lateral*.23,d,.122,.002,cc[4],al,9,12)
        p:hoja(k,a,b,d,.842,.42,cc[7],al,6)
        local mano=pt[j==-1 and 7 or 8]
        p:brillo(mano+cam*.33,recta,up,.465+.253*pulso,.132,cc,al,.85)
        g:sello("foco",mano,2.57,2.76,0,cc[3],al*.936,2.436)
    end
    local n=g.low and 6 or 12
    for i=1,n do
        local u,id=tic(t,i,amor and 1.12 or 1.916,292)
        local r=dir(2.47*i+giro+u*.55)
        local rad=(i%3==1 and 1.43 or 2.02)+u*.88
        local pt0=Y*(amor and 1.53+4.64*u or 6.31-5.226*u)+r*rad+pasado(g,u*9)*.83
        local z=win(u,0,.156,.629,1)
        local k=f*z*reserva(g,pt0,pt[2],pt[1],.561)
        if k<.04 then continue end
        local rot=sin(t*2.434+i*2.025)
        local axis=(recta*cos(rot)+up*sin(rot))*.868
        local side=(up*cos(rot)-recta*sin(rot))*.925
        if amor then
            local al=(.51+.64*hash(id,i))*(1+.19*pulso)
            for s=-1,1,2 do
                local pt1=pt0+side*.136*al
                local pt2=pt0-side*.25*al
                local l=axis*s*al
                p:hoja(pt1,pt1+l*.455+side*.314*al,pt2+l*.298+side*.14*al,pt2,.287*al,.31,cc[3],k,2)
                p:trazo(pt1,pt1+l*.456+side*.31*al,pt2+l*.348+side*.21*al,pt2,.09*al,.005,cc[4],k*.97,4,9)
            end
        else
            local L=.44+.582*hash(id,i)
            local a=side*L
            local b=axis*L
            p:hoja(pt0-a*.339,pt0+b*.196,pt0+a*.256+b*.321,pt0+a*.643,.31*L,.52,cc[3],k,2)
            p:trazo(pt0-a*.31,pt0+b*.294,pt0+a*.281+b*.4,pt0+a*.64,.096,.001,cenit,k*.941,4,8)
            p:trazo(pt0-a*.31,pt0-b*.42,pt0+a*.114-b*.33,pt0-b*.414+a*.317,.16,.001,cc[2],k*.914,3,8)
        end
        if not g.low and i%2==0 then
            p:brillo(pt0+axis*.27,axis,side,.237,.062,cc,k,.882)
        end
        g:sello("foco",pt0,1.97,1.97,0,cc[7],k*.71,2.16)
    end
end

-- Sobre el pigmento sólido se desprende material irregular. No se necesita importar ninguna silueta.
-- El núcleo de luz se mantiene desplazado hacia atrás y no invade la mirada del avatar.
function E.trama(g,t)
    local m=g.capa
    if disponibles(g,consumo[m]) or m==4 or m==8 or m==5 or m==7 then return end
    local c=tonos(g)
    local f=ramp(t,.14,.388)*intensidad(g)
    if f<.041 then return end
    local ojo=g.vista or -Z
    local der=lado(Y,ojo)
    local retro=inercia(g)
    local dx=g.look
    local plasma=m==3
    local golpe=m==9
    local oscuro=m==6
    local columna=m==2
    local rojo=g.tono==2
    local H=columna and (dx==12 and 12.46 or 9.11) or oscuro and 8.41 or plasma and (dx==10 and 4.71 or 7.62) or golpe and 3.197 or 7.617
    local qty=g.low and 2 or plasma and 6 or golpe and 3 or 4
    for i=1,qty do
        local v,id=tic(t,i,plasma and .636 or columna and 1.372 or .859,127+m*17)
        local s=i%2==1 and -1 or 1
        local color=dx==16 and tinte(g,i*.54,t) or c
        local r=hash(id+19,i)
        local g1=win(v,0,.14,.73,1)
        local alpha=(.527+.394*r)*f*g1
        local fc=1+(rojo and .11 or .26)
        local ancho=(1.96+1.37*r)*(.86+g1*.226)
        local h=(.144+.86*v)*H
        local distancia=(2.947-.887*v)+(plasma and .211 or .073)*sin(t*4.66+i*2.4)
        if columna then distancia*=.727 end
        local offset=golpe and -.164 or 1.117+hash(i,9)*.813
        local r0=der*s
        local p=Y*h+r0*distancia-ojo*offset+retro*v
        local n=r0*((.36+.437*r)*cos(2.71*t+i+v*2.381))
        local a=p+n*.48
        local b=p-n*.52-Y*.284+ojo*.124
        local c0=oscuro and color[6] or color[7]
        local c1=oscuro and color[3] or color[2]
        local lumin=oscuro and 1.821 or golpe and 2.15 or 2.91
        local ang=s*(7.783+16.24*v+9.71*sin(i+t*3.49))
        local largo=columna and 2.362 or golpe and .874 or 1.583
        g:sello("foco",a,ancho*2.43,ancho*largo*1.761,ang,color[3],alpha*.891,1.972)
        g:sello("polvo",a,ancho*1.38,ancho*largo,ang,c0,alpha*fc,lumin)
        g:sello("polvo",b,ancho*.981,ancho*1.173,ang-47,c1,alpha*.905,lumin)
        if not g.low and (i<4 or plasma) then
            local n0=a+r0*.193+Y*(.28+.55*v)+ojo*.58
            local W=ancho*(.511+.187*r)
            g:sello("polvo",n0,W,W*1.44,-ang,oscuro and color[2] or color[4],alpha*(oscuro and .63 or .787),lumin*.942)
            if i%2==1 then g:sello("ascua",p,ancho*2.11,ancho*2.243,ang,color[4],alpha*.91,2.373) end
        end
    end
    if plasma or columna then
        local pulso=.54+.461*sin(4.619*t)^2
        local d=Y*(H*(.76+.061*sin(t*6)))+retro*.618-ojo*2.14
        g:sello("foco",d,6.391,5.13,13,c[3],f*.81,2.638)
        g:sello("polvo",d,4.349,5.82,-9,c[2],f*pulso,2.497)
        g:sello("ascua",d,5.551,6.187,7,c[4],f,2.143)
    end
end

-- El remate de cada silueta cuenta qué energía está acumulando el personaje.
local function insignia(g,t,f,c,m)
    local look=g.look
    local sombra=(look==12 and m==6)
    local norte=(look==15 and m==1)
    local fragua=(look==11 and m==1)
    local ola=(look==3 and m==1)
    local rencor=(look==5 and m==6)
    local astro=(look==13 and m==6)
    if not (sombra or norte or fragua or ola or rencor or astro) then return end
    local cam=g.vista or -Z
    local der=lado(Y,cam)
    local atraso=inercia(g)
    local asc=1-ramp(abs(cam.Y),.566,.978)
    local P=g.pluma
    local claro=sombra and cenit or fragua and rgb(255,248,173) or astro and rgb(255,195,54) or c[4]
    local amarillo=astro and rgb(255,141,9) or fragua and rgb(255,198,34) or norte and rgb(51,251,224) or sombra and rgb(3,169,255) or c[2]
    local dark=(sombra or rencor) and rgb(1,3,16) or astro and rgb(51,3,22) or c[6]
    local frente=(sombra or ola) and rgb(3,104,255) or c[7]
    local op=f*(disponibles(g,m==1 and "Pleamar" or "Ceniza") and .819 or .978)
    local altura=(sombra and 12.44 or norte and 8.43 or astro and 7.74 or rencor and 7.91 or 9.025)
    local cc={dark,amarillo,frente,claro,amarillo,dark,frente}
    if astro then
        local p=Y*(7.63+.26*sin(t*5.32))+atraso*.691-cam*1.46
        local pulso=.612+.39*sin(t*4.86)^2
        local a=f*asc
        local eje=cam:Cross(der)
        local r=1.186+.186*pulso
        g:sello("foco",p,9.36,8.95,0,amarillo,a*.81,2.48)
        g:sello("polvo",p,5.618,5.31,t*8,frente,a,1.71)
        -- Núcleo opaco y corona solar con protuberancias en vez de un círculo uniforme.
        g:solid(C(p),V(1,1,1)*r*1.747,escoria,a,true,true)
        for i=1,(g.low and 5 or 9) do
            local ang=i*2.399+t*.417
            local v=der*cos(ang)+eje*sin(ang)
            local n=eje*cos(ang)-der*sin(ang)
            local a0=p+v*r*.852
            local z=p+n*.71*r+v*r*.625
            local q=p+v*(1.326+.4*sin(t*5+i))+n*.651
            local b=a0+n*(.19+.26*hash(i,3))+v*.184
            P:trazo(a0,b,q,z,.194,.081,amarillo,a,3,8)
            P:trazo(a0,b+v*.089,q,z,.089,.003,claro,a,4,8)
            P:tajo(a0,a0+v*(.318+hash(i,8)*1.36)*pulso,.143,.001,amarillo,a,9)
        end
        return
    end
    for j=-1,1,2 do
        local e=sin(t*3.92+2.37*j)
        local k=cos(t*5.417+j)
        local v=der*j
        local H=altura*(.814+.081*e+.076*j)
        local a=v*(1.328+.22*e)+Y*.113+cam*.68
        local b=v*(3.371+.452*k)+Y*1.84+cam*1.73
        local q=v*(2.526+.881*e)+Y*H*.547-cam*.735+atraso*.339
        local tip=v*(1.64+.646*e)+Y*H-cam*1.62+atraso*.914
        local ancho=1.483
        if sombra then
            ancho=1.987
            a+=cam*.822 b+=cam*.574+v*1.256
            q+=v*(.29+k*.484)+Y*(.167*H)
            tip+=Y*2.13+v*(1.15+1.294*k)
        elseif rencor then
            a+=cam*.38
            b+=v*.883
            q+=v*.72+Y*.41
            tip+=v*2.787+Y*1.18
        elseif norte then
            ancho=1.41
            b+=v*.661+Y*.78
            q+=v*1.709+Y*2.61
            tip-=v*(1.46+.74*k)
        elseif ola then
            b+=v*1.889
            q+=v*1.893+Y*2.449
            tip-=v*(.784+.336*k)+Y*(2.657-.613*j)
        else
            ancho=1.784
            q+=v*(.692+.61*k)+Y*1.274
            tip+=v*.88
        end
        local w=ancho*(.814+.18*cos(t*5.11+j*1.381)^2)
        local l=.314+.061*k
        local rate=op*(.76+.2*asc)
        P:hoja(a,b,q,tip,w*1.491,l,dark,rate,1)
        P:hoja(a+cam*.123,b+v*.212+cam*.231,q+cam*.761,tip,w*1.119,l,frente,rate,2)
        P:hoja(a+cam*.211,b+v*.686+cam*.31,q+v*.739+cam*.721,tip,w*.707,l,amarillo,rate,3)
        P:hoja(a+cam*.205,b+v*.797+cam*.336,q+v*.939+cam*.841,tip,w*.239,l,claro,rate,4)
        P:trazo(a,b+v*.781,q+v*1.178,tip+Y*.947,w*.307,.002,claro,rate,8,12)
        P:trazo(a,b,q,tip,w*3.145,w*2.368,frente,rate*.875,13,13)
        P:trazo(a,b,q,tip,w*3.97,w*2.98,amarillo,rate,16,12)
        local cres=a:Lerp(b,.69)
        local quilla=b:Lerp(q,.392)
        local y0=cres+cam*.481+Y*.35
        local y1=quilla-v*.842+cam*.542
        local y2=quilla+v*.69+Y*.96+cam*.88
        local y3=quilla+v*(1.027+.618*k)+Y*(1.339+.758*e)+cam*.719
        if ola or norte then y3-=v*.79 y2+=v*1.289 end
        if rencor then y3+=Y*1.83-v*.614 y2+=v*1.265 end
        P:hoja(y0,y1,y2,y3,w*.729,.391,dark,op,1)
        P:hoja(y0,y1+v*.21,y2+v*.321,y3,w*.536,.368,amarillo,op,3)
        P:trazo(y0,y1+v*.36,y2+v*.376,y3,w*.168,.002,claro,op,4,11)
        if not g.low then
            P:trazo(y0,b+v*1.138+cam*.24,quilla+v*.55+cam*.92,y3+v*.821,w*.276,.003,amarillo,rate,9,12)
            P:trazo(y0,b+v*1.416+cam*.56,quilla+v*.657+cam*.861,y3+v*1.295,.107,.004,claro,rate,4,12)
            P:trazo(a,b+v*.36,q+v*.314,tip+Y*.54,.341,.001,frente,rate,8,12)
            g:sello("estrella",y3,.851,1.931,-6*j,claro,rate*.919,2.31)
            g:sello("foco",quilla,4.361,3.186,0,frente,rate*.722,2.26)
        end
        if fragua or sombra then
            local o=Y*(altura*(.521+.143*e))+v*(1.83+.244*k)-cam*.821
            P:brillo(o,der,Y,.346,.119,cc,op,4.63)
            P:tajo(o-Y*(2.1+.43*e),o+Y*(4.627+1.139*k)+v*.421,.149,.003,amarillo,op,9)
        end
    end
end

function E.fulgor(g,t,p,q)
    local m=g.capa
    local f=ramp(t,.136,.317)*intensidad(g)
    if f<.025 then return end
    local c=tonos(g)
    if m==1 or m==2 or m==6 then
        insignia(g,t,f,c,m)
        curvaDeFuego(g,t,c,f,m)
        if m==1 and (g.grupo or 1)<3 then retrazo(g,t,c,f,.83) end
    elseif m==5 and (g.tono==1 or g.tono==2) then
        jardinVivo(g,t,aCuerpo(g,p,q),f,c,g.tono==2)
    elseif m==7 or m==8 or m==5 then
        extremidad(g,t,aCuerpo(g,p,q),f,c,m)
    elseif m==3 then
        if disponibles(g,"Canal") then temporal(g,t,f,c,true) end
    elseif m==9 then
        retrazo(g,t,c,f,1.236)
    elseif m==4 and not (g.puesta and g.puesta[9] and g.puesta[9].active) then
        retrazo(g,t,c,f*.82,.761)
    end
end

-- Detalle de las cuatro técnicas rápidas. Olas sin planos girando y sin texturas ajenas.
local function filoDeLuz(g,t,k,c)
    local P=g.pluma
    local dt=t-(k==1 and .327 or .707)
    if dt<=0 or dt>.612 then return end
    local lado=k==1 and -1 or 1
    local e=1-(1-u(dt/.278))^2.417
    local f=win(dt,0,.083,.16,.578)
    local v=V(.859,-lado*.56,-lado*.104).Unit*lado
    local n=V(.477*lado,.864,.074).Unit
    local corte=V(.05,2.81,-3.96)+Y*(k*.17)
    local a=corte-v*(5.11-.97*e)+n*1.18+Z*1.61
    local b=corte-v*2.071-n*1.782-Z*1.93
    local m=corte+v*(3.11*e)-n*.264-Z*1.98
    local q=corte+v*(6.887*e-1.11)+n*(1.21*e)+Z*(2.84*e)
    local w=f*(k==1 and 1.237 or 1.592)
    P:garra(a,b,m,q,w,c,f,n,.626)
    P:trazo(a,b,m,q,w*1.32,w*2.958,c[3],f,13,12)
    for i=1,(g.low and 3 or 7) do
        local s=i%2==0 and 1 or -1
        local h=n*s
        local off=.33+i*.154
        local x=a+h*off-v*hash(i,k)+Z*hash(i,7)
        local y=m+h*off
        local r=q+h*(off+.38)+v*(.23+.94*hash(k,i))
        local j=b+h*(off+.46)
        local l=w*(.082+hash(i,16)*.164)
        P:trazo(x,j,y,r,l,.001,c[7],f,8,13)
        if i<=4 then
            P:hoja(x,j+n*.27,y+n*.071,r,l*.64,.61,i%2==0 and nieve or c[4],f,4)
        end
        local p=corte+v*(.38+e*(1+i*.743))+h*(.57+dt*2.54)+Z*(.211*i)
        P:tajo(p,p+v*(.531+hash(i,k))+.26*h,l,.002,c[3],f,3)
    end
    P:brillo(q-v*.513,n,v,1.32*f,.193*f,c,f,.61)
    g:sello("foco",q,7.11,4.72,0,c[3],f*.824,2.13)
    g:sello("ascua",corte-v*2,11,5,lado*29,c[2],f,2.02)
end
local function coronaViva(g,at,t,c,id)
    if t<0 or t>.93 then return end
    local P=g.pluma
    local invoca=id==1
    local tierra=id==4
    local trueno=id==3
    local n=fine(g,tierra and 11 or trueno and 8 or 9)
    for i=1,n do
        local a=t-hash(id,i)*.094
        if a<.003 then continue end
        local f=win(a,0,.082,.131,.567+.161*hash(i,id))
        if f<.035 then continue end
        local e=1-(1-u(a/.481))^2.67
        local m=1-(1-u(a/.287))^2.411
        local beta=i*2.399+hash(i,id)*.291
        local r=dir(beta)
        local v=side(beta)
        local x=hash(i,7)
        local k=invoca and 1-.81*ramp(flanco(g,r),.28,.918) or 1
        local R=invoca and 3.06+x*2.43 or tierra and 5.93+x*3.04 or 3.65+x*3.22
        local H=invoca and 5.23+x*4.021 or tierra and 1.41+3.181*x or 2.17+x*2.62
        if invoca then H*=k k=.47+.53*k end
        local op=f*k
        local w=(.61+.646*hash(i+39,2))*op
        local f0=at+r*(invoca and 1.55 or .632)+Y*.078
        local b=at+r*(.86+e*R*.55)+Y*(H*.087)+v*(.032+x*.81)
        local q=at+r*(.46+e*R*.824)+Y*(H*.521*m)+v*(invoca and 1.78 or -.194+x)
        local tip=at+r*(R*e+.263)+Y*(m*H)+v*(invoca and e*2.517 or e*.89)
        local col=i%3==2 and c[2] or c[3]
        if i<=3 or not g.low and i<=5 then
            P:garra(f0,b,q,tip,w,c,op,Y,.394)
        else
            P:hoja(f0,b,q,tip,w,.37,c[6],op,1)
            P:hoja(f0,b+Y*.103,q+Y*.166,tip,w*.763,.34,col,op,3)
            P:trazo(f0,b+Y*.341,q+Y*.32,tip,w*.342,.002,c[4],op,9,11)
        end
        P:trazo(f0,b,q,tip,w*3.12,w*2.91,col,op*.93,13,12)
        local pos=at+r*R*e+Y*(.63+.42*e)
        if i<=7 then
            g:sello("polvo",pos,4.36,2.174,36*i+23*t,col,op*.916,2.31)
            g:sello("ascua",pos+Y*.81,3.51,4.28,11*i,c[2],op*.92,2.47)
            if i%2==0 then g:sello("estrella",tip,1.74,2.12,42*i,c[4],op*.762,2.39) end
        end
        if not g.low then
            P:trazo(f0+r*.337,b+v*.59,q+v*.641,tip+(tip-q)*.41,w*.324,.001,col,op,8,10)
            P:trazo(pos-v*.539,pos+Y*.36,pos+r*.69,pos+v*1.41+r*1.13,.163*w,.002,nieve,op,4,8)
        end
    end
end
local function gravedad(g,t,c)
    local P=g.pluma
    local f=win(t,.258,.98,1.549,1.792)
    local d=t-1.81
    local at=V(0,3.17,-.49)+Y*((3.75+sin(t*2.97)*.15)*win(t,.21,1.19,1.55,1.81))
    if f>.013 then
        local R=2.13*win(t,.14,.92,1.54,1.797)*(1+.095*sin(t*7.83))
        local giro=t*1.3+ramp(t,1.435,1.841)*4.1
        for j=1,fine(g,13) do
            local dur=.57+.46*hash(j,22)
            local u,n=tic(t,j,dur,513)
            local e=win(u,0,.186,.695,1)*f
            local a=giro+j*2.39+u*1.76
            local v=X*cos(a)+Y*sin(a)
            local m=Y*cos(a)-X*sin(a)
            local prof=Z*(hash(n,j)*1.83-.74)
            local centro=at+v*(R*.958)+prof
            local b=centro+v*(.489+1.47*u)-m*(.341+2.12*u)
            local q=centro+v*(1.11+1.058*u)+m*(.826+sin(j)*.21)
            local tip=at+v*(R*.891)+m*(1.35+.877*u)+prof
            local w=(.416+.628*hash(j,n))*e
            P:hoja(centro,b,q,tip,w,.368,c[6],e,1)
            P:hoja(centro,b+v*.136,q,tip,w*.676,.341,c[3],e,3)
            P:trazo(centro,b+v*.193,q+v*.081,tip,w*.193,.004,c[4],e,9,12)
            P:trazo(centro,b,q,tip,w*2.89,w*2.21,c[3],e,13,11)
        end
    end
    if d<.015 or d>1.03 then return end
    local atom=at-Z*.84
    local f=win(d,.014,.088,.174,.746)
    local u=1-(1-u(d/.71))^3.83
    for i=1,fine(g,9) do
        local a=i*2.401
        local eje=dir(a)
        local v=side(a)*.56+Y*.845
        local p=atom+eje*(.872+u*1.624)+v*.67
        local b=atom+eje*u*(6.611+hash(i,9)*2.97)+v*(.973+hash(i,18))
        local q=atom+v*(3.02+hash(i,1)*5.33)*u+eje*(u*5.78)
        local punta=atom+v*(5.697*u)+eje*(.98-u*1.34)
        local w=(.76+.573*hash(i,8))*f
        if i<5 then P:garra(p,b,q,punta,w,c,f,v,.421)
        else P:hoja(p,b,q,punta,w*.62,.38,c[3],f,8) end
        P:trazo(p,b,q,punta,w*2.57,.924*w,c[3],f,13,10)
        g:sello("polvo",q-eje*2,3.971,2.531,19*i+t*64,c[3],f*.862,2.29)
    end
end
function E.carga(g,id,t,p,q)
    local c=tonos(g)
    if id==1 then coronaViva(g,Y*.07,t-.213,c,id)
    elseif id==2 then
        filoDeLuz(g,t,1,c) filoDeLuz(g,t,2,c)
    elseif id==3 then
        local f=win(t,.103,.462,.672,.785)
        if f>.043 then
            local o=p+Y*.65
            g:sello("ascua",o,5.82,5.7,t*21,c[3],f*.89,2.39)
            g:sello("polvo",o,5.64,4.14,27*t,c[3],f*.86,1.71)
            g.pluma:brillo(o,X,Y,2.22*f,.284,c,f,1.36)
        end
        local k=win(t,.674,.783,.922,1.336)
        if k>.013 then
            local ink=g.pluma
            local seed=math.floor(t*16)
            local center=V(.12,.09,-3.06)
            for i=g.low and 0 or -1,g.low and 0 or 1 do
                local from=V(-.82+i*1.11,14.7,-2.28)
                local fin=center+X*(i*3.28)
                local a=from
                local principal=i==0
                for j=1,10 do
                    local v=(j+(j==10 and 0 or (-.18+.49*hash(seed+3*j,i))))*.1
                    local w=(principal and .63 or .278)*(.71+.56*hash(seed+j,i))*(1-v*.464)*k
                    local signo=(j%2==0 and 1 or -1)*(hash(j,seed//2+i)<.23 and -1 or 1)
                    local ext=X*(signo*(.29+.973*hash(j+i*13,seed))+.57*sin(v*pi*3.561+i))+Z*(hash(seed,j)-.5)
                    if j%3==0 then ext+=Y*.581 end
                    local b=from:Lerp(fin,v)+ext*sin(v*pi)
                    ink:tajo(a,b,w*2.487,w*2.913,c[6],k*.71,1)
                    ink:tajo(a,b,w*1.57,w*.905,c[7],k,2)
                    ink:tajo(a,b,w*.725,w*.439,c[2],k,3)
                    ink:tajo(a,b,w*.25,.021*w,nieve,k,5)
                    if principal and j%2==0 then
                        ink:trazo(a,a+ext*.379,b-ext*.33,b,w*6.31,w*4.36,c[3],k,13,9)
                        g:sello("foco",a,3.428,3.29,90,c[3],k*.887,2.45)
                    end
                    a=b
                end
                g:sello("polvo",fin+Y*.611,6.74,3.97,45*i,c[3],k,2.04)
                if not g.low then g:sello("ascua",fin+Y*1.357,4.74,7.13,35*i,c[2],k,2.08) end
            end
        end
        coronaViva(g,V(.12,.09,-3.06),t-.756,c,id)
    elseif id==4 then
        local e=win(t,.201,.513,.64,.731)
        if e>.03 then
            g:sello("polvo",p,4.613,3.26,11*t,c[3],e*.9,2.71)
            for j=1,6 do
                local a=j*2.4+t*3
                local v=dir(a)
                local r=side(a)
                local l=p+v*(2.34+cos(a*.61))+Y*1.45
                g.pluma:hoja(l,p-r*2.09,p+Y*1.083,p,.33*e,.72,c[3],e,8)
            end
        end
        coronaViva(g,V(.32,.105,-1.75),t-.717,c,id)
    elseif id==5 then gravedad(g,t,c) end
end

return E

