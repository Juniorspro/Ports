-- Tres composiciones originales para las láminas y el volumen de vfx-golpes.
-- Los tres reciben la misma interfaz que GolpesR. No tocan el personaje.
return function(E,G)
    local M={LISTA={"resaca","fauces","ruptura"}}
    local H=G.ayudas
    local V,UP,A=Vector3.new,Vector3.new(0,1,0),CFrame.Angles
    local es,su,rad=E.sale,E.sua,math.rad
    local function espacio(d)
        if d.Magnitude<.001 then d=V(0,0,-1) else d=d.Unit end
        local r=d:Cross(UP)
        if r.Magnitude<.01 then r=V(1,0,0) else r=r.Unit end
        return d,r,r:Cross(d).Unit
    end
    local function inicia(c,p,d,k,o)
        local z=H.talla(p,k,o.e)
        o.impacto=k>2
        H.centro(c,p,z,.245+.024*k,o)
        if E.nivel>0 then H.puas(c,p,d,z*.86) end
        return z
    end
    -- La capa negra sobrevive al color, el filo blanco termina primero.
    local function pincel(c,nombre,vida,ret,f)
        if E.nivel<1 then return end
        for i,t in {"osc","roj","bla"} do
            if i==1 and E.nivel==1 then continue end
            if nombre=="estrella" and i==1 then t="neg" end
            local a=nombre.."_"..t.."_"
            E.malla({c=c,v={a.."1",a.."2"},T=vida*({1,.95,.73})[i],k=1,
                ret=ret,cf=CFrame.new(),esc=.01,fps=14,
                f=function(u,ts,x)
                    local width=({1.09,1,.66})[i]
                    local cf,s=f(ts/vida,u,width)
                    x.cf=cf
                    x.esc=s
                end})
        end
    end
    local function fin(c,p,d,r,z,k,o,cicatriz)
        local piso=o.y
        if piso~=nil then
            local m=V(p.X,piso,p.Z)
            local yaw=math.atan2(-d.X,-d.Z)
            E.plano({c=c,h=cicatriz and "rotura" or "rayas",cf=H.acostado(m,piso+.059,yaw),
                tam=7*z,T=cicatriz and 1.06 or .42,ret=.035,frio=true,b=1.5,k=1,fps=1,
                f=function(u,ts,x)
                    local t=(.5+.5*es(math.min(1,u*3)))*(1-su(.70,1,u)*.24)
                    x.tam={8*z*t,12*z*t}
                end,al=function(u)return .86*(1-su(.5,1,u)) end})
            H.polvo(c,m+UP*.43,d*.35+UP*.13,z,E.nivel>0 and 6 or 3,.72,piso)
        end
        H.chispas(c,p,d,6+4*k)
        if E.nivel>0 then
            H.rayos(c,.345,.058,function() return p+d*(.6+math.random()*3.1)*z+r*(math.random()-.5)*5*z+UP*(math.random()-.5)*4*z end,1.3*z,3.2*z)
        end
    end
    -- Rompiente ladeada. La masa sube desde el suelo y se vuelca por encima del rival.
    function M.resaca(c,p,d,k,o)
        k=k or 2 o=o or {}
        local dir,r,v=espacio(d)
        local ola=(dir*.64+v*.76-r*.13).Unit
        local z=inicia(c,p,ola,k,o)
        local pie=p-v*2.1*z-dir*.85*z
        pincel(c,"corona",.38,.012,function(t,u,w)
            local g=es(math.min(1,t*2.6))
            local f=.16+.84*g
            local a=.07+.93*(1-su(.48,1,u))
            local q=pie+(dir*3.5+v*1.3)*es(t,1.3)*z
            return E.hacia(q,ola,.52+t*1.04),V(.75*w,.94,.58*w)*(z*f*a)
        end)
        for i=1,(E.nivel==0 and 2 or 3) do
            local side=({-.2,1,-1})[i]
            local h=({9.3,5.9,4.2})[i]
            E.cartel({c=c,h=i==3 and "salpica" or "chorro",p=p,tam=1,frio=true,
                ret=.016*i,T=.443-.032*i,b=i==1 and 2.2 or 1.65,rot=0,k=i,fps=15,
                f=function(u,t,x)
                    local grow=es(u*1.8)
                    local late=su(.46,1,u)
                    x.p=pie+z*(v*(h*.47*grow-.69*late)+r*(side*2.43*grow)+dir*(.7+u*4.25))
                    x.rot=-(12+28*side)-30*u
                    x.tam={h*z*(.46-.33*late)*(.45+.55*grow),h*z*grow*(1-.87*late)}
                end,al=function(u) return 1-su(.75,1,u) end})
        end
        local base=H.contra(p,dir)
        H.aro(c,base,dir*2.7+v*1.25,2*z,12*z,.34,.032,"onda",1.44)
        fin(c,p,dir,r,z,k,o,false)
    end
    -- Dos medias lunas de distinto radio que cierran como mandíbulas.
    function M.fauces(c,p,d,k,o)
        k=k or 2 o=o or {}
        local dir,r,v=espacio(d)
        local z=inicia(c,p,dir,k,o)
        for i=1,2 do
            local sign=i==1 and 1 or -1
            local ret=i==1 and 0 or .046
            local q=p+v*(sign*1.1*z)-dir*.55*z
            local delta=dir*(i==1 and 3.7 or 2.4)-v*(sign*1.55)
            local cf=CFrame.fromMatrix(q,r,v,-dir)*A(sign*.33,.16,sign*.34)
            pincel(c,"arco",i==1 and .35 or .302,ret,function(t,u,w)
                local grow=es(t*2.67)
                local finito=1-.95*su(.33,1,u)
                local eje=(cf+delta*z*es(t,1.72))*A(.17*sign,sign*(.78-.94*t),.16*sign)
                return eje,V((.12+.61*grow)*(1-.24*u),.69*w*finito,(.19+.48*grow)*(1-.24*u))*(i==1 and z or z*.88)
            end)
            E.cartel({c=c,h=i==1 and "media1" or "media2",p=p,tam=4,ret=ret,T=.316,b=2.4,k=1,fps=16,frio=true,
                f=function(u,t,x)
                    x.p=q+delta*z*es(u,1.7)
                    x.rot=sign*(47-74*es(u,2))+(i==1 and 0 or 176)
                    x.tam={(2+8.7*es(u*2.1))*z*(1-.48*u),(1+5*es(u*3))*z*(1-.88*su(.4,1,u))}
                end,al=function(u) return 1-su(.63,1,u) end})
        end
        E.cartel({c=c,h="veta",p=p,tam={.95*z,14*z},T=.19,ret=.059,rot=68,b=3,frio=true,
            f=function(u,t,x) x.tam={(1-.98*u)*z,(4+12*es(u))*z} end})
        H.aro(c,H.contra(p,dir),dir*3,2*z,10*z,.264,.046,"aro",1.38)
        fin(c,p,dir,r,z,k,o,false)
    end
    -- Palma comprimida. La esfera se rompe y dos corrientes se abren hacia afuera.
    function M.ruptura(c,p,d,k,o)
        k=k or 2 o=o or {}
        local dir,r,v=espacio(d)
        local z=inicia(c,p,dir,k,o)
        pincel(c,"estrella",.218,0,function(t,u,w)
            local s=z*(.18+.72*es(t*3.7))*(1-.94*su(.28,1,u))
            return E.hacia(p+dir*.53*z*es(t),dir,.3+t*.52),V(s*w,s*.72,s*w)
        end)
        for i=1,2 do
            local side=i==1 and -1 or 1
            local axis=(dir+r*(side*.46)+v*(i==1 and .57 or .08)).Unit
            local ret=.048+.016*i
            local tam=i==1 and 1 or .72
            if E.nivel>1 or (E.nivel==1 and i==1) then
                pincel(c,"helice",.39,ret,function(t,u,w)
                    local f=es(t*1.97)
                    local g=(.05+.95*f)*(1-.93*su(.47,1,u))
                    return E.hacia(p+axis*(6.2*z*su(.19,1,t)),axis,side*(1.7+t*1.2)),V(.48*w*g,.44*f*(1-.65*su(.6,1,u)),.45*w*g)*z*tam
                end)
            end
            E.plano({c=c,h="corte",T=.344,ret=ret,cf=H.axial(p,axis),frio=true,tam=3,k=i,b=2.3,
                f=function(u,t,x)
                    local f=es(u*1.9)
                    x.cf=H.axial(p+axis*(z*(3.8*f+2.87*u)*tam),axis)
                    x.tam={(2+8.5*f)*z*tam,(.59+4.2*f)*(1-.95*su(.3,1,u))*z*tam}
                end})
        end
        E.cartel({c=c,h="escudo",p=p,tam=2,T=.233,ret=.05,frio=true,b=1.6,k=1,fps=15,
            f=function(u,t,x) x.p=p+dir*z*es(u) x.tam=z*(2+6*es(u))*(1-.7*su(.56,1,u)) end,al=function(u)return .76*(1-su(.48,1,u))end})
        H.aro(c,H.contra(p,dir),dir*1.37,3*z,15*z,.375,.04,"onda",1.74)
        fin(c,p,dir,r,z,k,o,true)
    end
    return M
end
