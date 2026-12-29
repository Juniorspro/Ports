# un toque = un golpe: en los dos poderes y en la pelea común
import re
D='o12/juego/ReplicatedStorage__Movimiento__'
def cam(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:70]); return s.replace(a,b)
COMUN='''----------------------------------------------------------------- un toque, un golpe
-- Cada toque da permiso para UN golpe (g.tope). Después el cuerpo sigue el envión y espera el próximo toque en esa pose.
-- g.sig recuerda dónde quedó: si el próximo toque llega antes de M.ESPERA sigue el combo; si no, vuelve al primer golpe.
M.ESPERA=1.5
local function sigueEn(base) local q=g.sig if q and q.b==base and os.clock()-q.t<M.ESPERA then return q.n,q.h end return base+1,1 end
local function recuerda() if not g.n then return end local b=if g.n>3 then 3 else 0 local I=C[g.n].imp
    if g.h<=#I then g.sig={b=b,n=g.n,h=g.h,t=os.clock()} else g.sig={b=b,n=b+(g.n-b)%3+1,h=1,t=os.clock()} end end
local function tras(I) local a=I[g.tope].f local z=I[g.tope+1] return if z then min(a+11,a+(z.f-a)*.5) else a end -- hasta dónde llega el envión de este golpe
local function apunta(c,s,e,cerca) -- elige rival y rumbo otra vez en cada toque
    g.obj=M.blanco(c,s,e,cerca(s.p,50),if s.est=="vuela" then 38 elseif g.n and g.n>3 then 27 else 23) c.obj=g.obj
    if g.obj then local h=V(g.obj.p.X-s.p.X,0,g.obj.p.Z-s.p.Z) if h.Magnitude>.3 then g.dir=h.Unit end elseif e.mov.Magnitude>.3 then g.dir=e.mov.Unit end
end
'''
# ---- tridente
f=D+'PoderOculto__Pelea.luau'; s=open(f).read()
s=cam(s,'local function corta() g.n=nil g.obj=nil g.esp=nil end\n',COMUN+'local function corta() g.n=nil g.obj=nil g.esp=nil g.quieto=nil end\n')
i=s.index('    local base=if k=="P" then 3 else 0\n'); j=s.index('    local aire=VOL[s.est]\n',i)
s=s[:i]+'    local n,h1=sigueEn(if k=="P" then 3 else 0)\n'+s[j:]
s=cam(s,'elseif base==3 then 27 else 23)\n    c.obj=g.obj\n    local dir','elseif n>3 then 27 else 23)\n    c.obj=g.obj\n    local dir')
s=cam(s,'g.esp=nil g.n=n g.t=0 g.h=1 g.dir=dir','g.esp=nil g.n=n g.h=h1 g.tope=h1 g.quieto=nil do local I=C[n].imp g.t=if h1>1 then max(I[h1-1].f+4,I[h1].f-15) else max(0,I[1].f-19) end g.dir=dir')
s=cam(s,'g.n=2 g.t=46 g.h=3 g.dir=dir','g.n=2 g.t=46 g.h=3 g.tope=3 g.sig=nil g.quieto=nil g.dir=dir')
i=s.index('    g.t+=dt*60*M.VEL\n',s.index('function M.paso(c,s,e,dt,cerca)')); j=s.index('    -- el cuerpo llega justo a la distancia',i)
s=s[:i]+'''    local t0=g.t g.t+=dt*60*M.VEL
    while g.h<=g.tope and I[g.h] and g.t>=I[g.h].f do local h=I[g.h] g.h+=1 pega(c,s,nil,h,cerca,g.h>#I) end
    local fin=I[#I].f local mueve=e.mov.Magnitude>.4 or e.salta or e.rueda
    if g.h>g.tope and g.tope<#I then -- ya pegó: termina el envión y espera el próximo toque
        local top=tras(I) local a=I[g.tope].f if g.t>top then g.t=top end
        if c.cola and g.t>=min(top,a+6) then
            local base=if c.cola=="P" then 3 else 0
            if (g.n>3)==(base==3) then c.cola=nil g.tope+=1 g.quieto=nil g.dio=false apunta(c,s,e,cerca) D.So.evento("c_aire",.7,.92+.05*g.tope)
            else recuerda() local k=c.cola c.cola=nil arranca(c,s,e,cerca,k) q=C[g.n] I=q.imp fin=I[#I].f t0=g.t end
        else
            g.quieto=(g.quieto or 0)+dt
            if g.quieto>(if aire then .2 else .42) or mueve and g.t>=a+6 then recuerda() corta() return nil end
        end
    elseif g.h>#I and c.cola and g.t>=fin+13 then
        recuerda() local k=c.cola c.cola=nil arranca(c,s,e,cerca,k) q=C[g.n] I=q.imp fin=I[#I].f t0=g.t
    elseif g.t>=q.n-1 or g.t>fin+15 and mueve then recuerda() corta() return nil end
'''+s[j:]
s=cam(s,'local h=I[g.h] local L=g.obj local av,vy=nil,nil','local h=if g.h<=g.tope then I[g.h] else nil local L=g.obj local av,vy=nil,nil')
s=cam(s,'local v=(avance(q,g.t+1)-avance(q,g.t-1))*30*M.VEL\n','local v=clamp((avance(q,g.t)-avance(q,min(t0,g.t)))/max(dt,1/240),-40,60)\n')
open(f,'w').write(s)
# ---- instinto
f=D+'Instinto__Pelea.luau'; s=open(f).read()
s=cam(s,'local function corta() g.n = nil g.obj = nil end\n',COMUN.replace('    ','\t')+'local function corta() g.n = nil g.obj = nil g.quieto = nil end\n')
i=s.index('	local base = if k == "P" then 3 else 0\n'); j=s.index('	g.obj = M.blanco(',i)
s=s[:i]+'	local n, h1 = sigueEn(if k == "P" then 3 else 0)\n'+s[j:]
s=cam(s,'elseif base == 3 then 27 else 23)','elseif n > 3 then 27 else 23)')
s=cam(s,'g.n = n g.t = 0 g.h = 1 g.dir = dir','g.n = n g.h = h1 g.tope = h1 g.quieto = nil do local I = C[n].imp g.t = if h1 > 1 then max(I[h1 - 1].f + 4, I[h1].f - 15) else max(0, I[1].f - 19) end g.dir = dir')
i=s.index('	g.t += dt * 60 * M.VEL\n',s.index('function M.paso(c, s, e, dt, cerca)')); j=s.index('	local h = I[g.h] local L = g.obj local av, vy = nil, nil',i)
s=s[:i]+'''	local t0 = g.t g.t += dt * 60 * M.VEL
	while g.h <= g.tope and I[g.h] and g.t >= I[g.h].f do local h = I[g.h] g.h += 1 pega(c, s, h, cerca, g.h > #I) end
	local fin = I[#I].f local mueve = e.mov.Magnitude > .4 or e.salta or e.rueda
	if g.h > g.tope and g.tope < #I then -- ya pegó: termina el envión y espera el próximo toque
		local top = tras(I) local a = I[g.tope].f if g.t > top then g.t = top end
		if c.cola and g.t >= min(top, a + 6) then
			local base = if c.cola == "P" then 3 else 0
			if (g.n > 3) == (base == 3) then c.cola = nil g.tope += 1 g.quieto = nil g.dio = false apunta(c, s, e, cerca) D.So.evento("c_aire", .7, 1.02 + .05 * g.tope)
			else recuerda() local k = c.cola c.cola = nil arranca(c, s, e, cerca, k) q = C[g.n] I = q.imp fin = I[#I].f t0 = g.t end
		else
			g.quieto = (g.quieto or 0) + dt
			if g.quieto > (if aire then .2 else .42) or mueve and g.t >= a + 6 then recuerda() corta() return nil end
		end
	elseif g.h > #I and c.cola and g.t >= fin + 12 then recuerda() local k = c.cola c.cola = nil arranca(c, s, e, cerca, k, true) q = C[g.n] I = q.imp fin = I[#I].f t0 = g.t
	elseif g.t >= q.n - 1 or g.t > fin + 14 and mueve then recuerda() corta() return nil end
'''+s[j:]
s=cam(s,'	local h = I[g.h] local L = g.obj local av, vy = nil, nil','	local h = if g.h <= g.tope then I[g.h] else nil local L = g.obj local av, vy = nil, nil')
s=cam(s,'local v = (avance(q, g.t + 1) - avance(q, g.t - 1)) * 30 * M.VEL\n','local v = clamp((avance(q, g.t) - avance(q, min(t0, g.t))) / max(dt, 1 / 240), -40, 60)\n')
s=cam(s,'if f >= h.f - 5 and f < h.f + 2 and','if (g.raf or i <= (g.tope or 9)) and f >= h.f - 5 and f < h.f + 2 and')
open(f,'w').write(s)
# ---- puños comunes: el combo recuerda dónde quedó 1,5 s
f=D+'Combos.luau'; s=open(f).read()
s=cam(s,'if s.est ~= "rodada" and s.est ~= "heroe" then c.ruta = ""; lanza(','if s.est ~= "rodada" and s.est ~= "heroe" then c.ruta = c.rr and os.clock() - c.rt < 1.5 and c.rr or ""; c.rr = nil; lanza(')
s=cam(s,'then c.g = nil; c.ruta = ""; c.obj = nil; return nil end','then c.rr = not g.fin and g.ruta or nil; c.rt = os.clock(); c.g = nil; c.ruta = ""; c.obj = nil; return nil end')
open(f,'w').write(s)
