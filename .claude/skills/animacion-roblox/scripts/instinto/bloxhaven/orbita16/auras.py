# auras en capas 3D para los cuatro poderes: o16/src (Órbita 15) -> o16/juego
import re
S='/tmp/claude-0/s/948791003206/scratchpad/o16/'; R='ReplicatedStorage__Movimiento__'
def lee(n): return open(S+'src/'+R+n+'.luau').read()
def pone(n,s): open(S+'juego/'+R+n+'.luau','w').write(s)
def r(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:90]); return s.replace(a,b)
pone('Volumen',open(S+'Volumen.luau').read()); pone('Auras',open(S+'Auras.luau').read())
# --- Goku UI
s=lee('Instinto__Aura'); a=s.index('function M.aura(q, cam, t, o)')
s=s[:a]+'''-- el aura en capas que rodean el cuerpo (Movimiento/Auras): nada es un dibujo grande atrás
local Ca = require(game:GetService("ReplicatedStorage"):WaitForChild("Movimiento"):WaitForChild("Auras"))
local function filo(q, cam, o, a, b, c, e) local d = (q.cf[1].Position - cam.Position).Magnitude if d < 1.7 then M.contorno(q.o or q, cam, nil) return end if o.g ~= false then M.contorno(q.o or q, cam, (o.g or clamp(a + b * d, c, e)) * min(1, (o.k or 1) * 1.2)) end return true end
function M.aura(q, cam, t, o) o = o or {} if filo(q, cam, o, .050, .0022, .06, .13) then Ca.goku(F, q, cam, t, o) end end
function M.furia(q, cam, t, o) o = o or {} o.furia = true if filo(q, cam, o, .050, .0022, .06, .13) then Ca.goku(F, q, cam, t, o) end end
return M
'''
pone('Instinto__Aura',s)
# --- Gojo
s=lee('Gojo__Aura'); a=s.index('function M.aura(q, cam, t, o)')
s=s[:a]+'''-- el aura en capas que rodean el cuerpo (Movimiento/Auras): nada es un dibujo grande atrás
local Ca = require(game:GetService("ReplicatedStorage"):WaitForChild("Movimiento"):WaitForChild("Auras"))
function M.aura(q, cam, t, o)
	o = o or {} local d = (q.cf[1].Position - cam.Position).Magnitude if d < 1.7 then M.contorno(q.o or q, cam, nil) return end
	if o.g ~= false then M.contorno(q.o or q, cam, (o.g or clamp(.045 + .002 * d, .055, .12)) * min(1, (o.k or 1) * 1.2)) end
	Ca.gojo(F, q, cam, t, o)
end
return M
'''
pone('Gojo__Aura',s)
# --- el modo: cada jugador con su clave, alto según esté despierto o no
for n in ('Instinto__Motor','Gojo__Motor'):
    s=lee(n)
    s=r(s,'k = (if base then .66 else .95) * (fz or 1), vel','k = (if base then .84 else 1) * (fz or 1), alto = if base then .62 else 1, clave = tostring(u), vel')
    pone(n,s)
# --- Asgore: en el modo usa las capas; la cinemática sigue con su fuego
s=lee('PoderOculto__Motor')
s=r(s,'    if cine and propio then return end\n    local cam=W.CurrentCamera\n','    if cine and propio then return end\n    local cam=W.CurrentCamera\n')
a=s.index("    O.cf=CFrame.identity",s.index("    q.modo=q.modo or {base=V(),escala=.5,fuerza=1}")); b=a
s=s[:a]+'''    -- su fuego de siempre queda igual; alrededor se le suman las capas (piso, ronda de llamas, tinta, descargas): las dibuja Pelea con sus golpes
    local ch=if propio then yo.Character else (game:GetService("Players"):GetPlayerByUserId(u) or {}).Character
    local ps=q.ps if not ps or ps.ch~=ch or not (ps[2] and ps[2].Parent) then ps=nil if ch then ps={ch=ch} for i,n in {"Torso","Head","Right Arm","Left Arm","Right Leg","Left Leg"} do ps[i]=ch:FindFirstChild(n) if not ps[i] then ps=nil break end end end q.ps=ps end
    if ps then
        local cf={} for i=1,6 do cf[i]=ps[i].CFrame end
        local d=(cf[1].Position-cam.CFrame.Position).Magnitude local n=if propio then 56 elseif d>70 then 10 else 22 if liviano() then n=n//2 end
        local ra=ch:FindFirstChild("HumanoidRootPart")
        M.COLA[u]={q={cf=cf,o={p=ps}},t=q.brasa/60,o={piso=pies.Y,k=fz or 1,n=n,clave=tostring(u),vel=ra and ra.AssemblyLinearVelocity or nil,lejos=d}}
    end
'''+s[b:]
s=r(s,'local VIVOS={} M.VIVOS=VIVOS','''local VIVOS={} M.VIVOS=VIVOS
M.COLA={} -- las auras de este cuadro: las dibuja Pelea junto con sus golpes, con el mismo pincel
function M.capas(F,cam) local Ca=M.Ca if not Ca then Ca=require(RS:WaitForChild("Movimiento"):WaitForChild("Auras")) M.Ca=Ca end for u,c in M.COLA do if c.o.lejos>1.7 then Ca.asgore(F,c.q,cam,c.t,c.o) end M.COLA[u]=nil end end''')
pone('PoderOculto__Motor',s)
s=lee('PoderOculto__Pelea'); s=r(s,'    local ca=cam.CFrame\n    Fx.ini()\n','    local ca=cam.CFrame\n    Fx.ini() if Mo and Mo.capas then Mo.capas(Fx,ca) end\n'); pone('PoderOculto__Pelea',s)
# dibujos del piso que le faltaban al pincel del tridente
ids=lee('Gojo__Ids'); L=[]
for k in ('halo','grieta','vetas','radial','gotas'):
    m=re.search(r'^\s*'+k+r' *= *(\d+)',ids,re.M); L.append(f'\t{k} = {m.group(1)},')
s=lee('PoderOculto__Golpe__Ids'); s=r(s,'return {\n','return {\n'+'\n'.join(L)+'\n'); pone('PoderOculto__Golpe__Ids',s)
# --- GOLPES (referencia 228550): largo = haz que se deshace en hebras y estrellas; corto = medias lunas que giran; choque = conos blancos y negros
PAL={'Instinto__Impacto':('{ P(28, 70, 255), P(110, 190, 255), P(232, 246, 255) }','script.Parent.Parent'),'Gojo__Impacto':('{ P(74, 40, 255), P(150, 110, 255), P(236, 226, 255) }','script.Parent.Parent'),'PoderOculto__Golpe__Impacto':('{ P(196, 16, 22), P(255, 96, 40), P(255, 232, 178) }','script.Parent.Parent.Parent')}
def golpes(s,pal,ruta):
    m=re.search(r'^local BL, HI, CE, AZ, VI, TI = [^\n]*\n',s,re.M); s=s[:m.end()]+'local Au = require('+ruta+':WaitForChild("Auras"))\nlocal PAL = '+pal+'\n'+s[m.end():]
    s=r(s,"	-- resplandor: ancho y corto, no tapa la forma\n","""	-- el trazo en 3D: los fuertes cruzan largo de lado a lado, los livianos giran cortitos alrededor del contacto
	Au.pone(F) local f3 = g.fz * clamp(lejos / 11, .45, 1)
	if fuerte then F.largo(p, d, u, f3 * (if gran then 1.4 else 1.1), PAL, z, cam) if u < .14 then F.choque(p, d, u, f3 * (if gran then 1.1 else .8), PAL, z, cam) end if gran then F.corto(p, d, u - .02, f3 * 1.1, PAL, z + 3, if z % 2 < 1 then 1 else -1) end
	else F.corto(p, (d:Cross(Y) + d * .35 + V(.01, .2, 0)).Unit, u, f3 * .95, PAL, z, if z % 2 < 1 then 1 else -1) F.largo(p, d, u, f3 * .62, PAL, z + 1, cam) end
	-- resplandor: ancho y corto, no tapa la forma
""")
    # lo pintado queda como relleno de atrás: el cuerpo del golpe son los trazos
    s=r(s,'d, cam, 0, 1.15) end\n','d, cam, .30, 1.15) end\n')
    return s
for k,(pal,ruta) in PAL.items(): pone(k,golpes(lee(k),pal,ruta))
# --- segunda ulti de Goku: sin letras en pantalla, y el fuego gigante rodea al cuerpo en vez de ser una lámina
s=lee('Instinto__Escenas')
s=r(s,'local function palabra(img, fila, t, a, b, pos, cam, x, y, w) -- letra gigante','local function palabra() end -- sin letras en las cinemáticas\nlocal function palabra_(img, fila, t, a, b, pos, cam, x, y, w) -- letra gigante')
import re as _r
n0=s.count('F.pantalla("letra2"'); assert n0==2; s=s.replace('F.pantalla("letra2"','if false then F.pantalla("letra2"',2)
s=r(s,'h = w * vs.X / vs.Y / 4, x = .5, y = .86 })','h = w * vs.X / vs.Y / 4, x = .5, y = .86 }) end'); s=r(s,'h = w * vs.X / vs.Y / 4, x = .5, y = .80 })','h = w * vs.X / vs.Y / 4, x = .5, y = .80 }) end')
s=r(s,'hoguera(pos * V(0, 1, 0) + V(R.X, 0, R.Z), piso - .6, cam, t, 31 + 3 * ss(15.9, 16.8, t), k)','hoguera(pos * V(0, 1, 0) + V(R.X, 0, R.Z), piso - .6, cam, t, 31 + 3 * ss(15.9, 16.8, t), k * .55) Au.furia(o, cam, t, { noche = true, clave = "h", g = false, piso = piso, e = 1.7 + .2 * ss(15.9, 16.8, t), k = k })')
pone('Instinto__Escenas',s)
# --- Asgore: el tridente deja filos finos y curvos con aire entre medio, no una banda roja maciza (sólo en la pelea; la cinemática queda igual)
s=lee('PoderOculto__Smear')
s=r(s,'local function estirar(b,a,f,lapso,pasos,muestra)\n','''local HEBRAS={{0,1,.13,blanco,0},{.07,.95,.24,sol,.10},{.17,.84,.34,rojo,.22},{.31,.66,.26,rojo,.34},{.46,.80,.10,blanco,.30},{.60,.52,.20,rojo,.46},{.76,.40,.09,sol,.40},{.92,.30,.07,oscuro,.25}}
local function filos(b,lineas,fuerza,semilla)
    local n=#lineas-1
    local function pt(k,s) local q=lineas[clamp(k,1,n+1)] return q[1]:Lerp(q[2],s) end
    local function en(u,s) -- curva suave por los puntos: nada de codos
        local x=clamp(u,0,1)*n local i=min(n-1,floor(x)) local t=x-i
        local p0,p1,p2,p3=pt(i,s),pt(i+1,s),pt(i+2,s),pt(i+3,s)
        return ((p1*2)+(p2-p0)*t+(p0*2-p1*5+p2*4-p3)*(t*t)+(p1*3-p0-p2*3+p3)*(t*t*t))*.5
    end
    for j,h in HEBRAS do
        local largo=min(1,h[2]*fuerza*(.82+.36*perfil[(j*7+semilla*5)%18+1])) local antes=en(0,h[1])
        for i=1,11 do
            local u=i/11 local q=en(u*largo,min(1,h[1]+.10*u*(if j%2==0 then 1 else -.4))) local d=q-antes
            local normal=d:Cross(lineas[1][2]-lineas[1][1])
            if normal.Magnitude>.0015 then franja(b,antes,q,normal,h[3]*(1-u)^.7*(.55+.45*min(1,u*5))+.02,.05,h[4],true,min(.96,h[5]+(.94-h[5])*u^1.5)) end
            antes=q
        end
    end
end
local function estirar(b,a,f,lapso,pasos,muestra,pelea)
''')
s=r(s,'if #lineas>2 then abanico(b,lineas,o[4],o[5],clamp((o[1]-1.7)*.24+.4,.3,1),semilla+11,true) end','if #lineas>2 then local fu=clamp((o[1]-1.7)*.24+.4,.3,1) if pelea then filos(b,lineas,fu,semilla+11) else abanico(b,lineas,o[4],o[5],fu,semilla+11,true) end end')
s=r(s,'estirar(b,a,f,min(3.6,lapso),6,muestra) end','estirar(b,a,f,min(3.6,lapso),6,muestra,true) end')
pone('PoderOculto__Smear',s)

# --- la barra de «Despertar» se corre al costado de la tarjeta de vida
s=lee('JuegoProg'); assert 'M.tarjeta' not in s
i=s.rindex('return M'); s=s[:i]+'function M.tarjeta() return UI and UI.f end\n'+s[i:]; pone('JuegoProg',s)
s=lee('JuegoOculto')
s=r(s,'if yy ~= H.yy then H.yy = yy; H.f.Position = U2(.5, 0, 0, yy) end; local vs = H.g.AbsoluteSize.Y; local es = clamp((vs > 0 and vs or 720) / 720, .62, 1.35); if es ~= H.e_ then H.e_ = es; H.es.Scale = es end','local vs = H.g.AbsoluteSize.Y; local es = clamp((vs > 0 and vs or 720) / 720, .62, 1.35); if es ~= H.e_ then H.e_ = es; H.es.Scale = es end\n\tlocal tj = D.Prog and D.Prog.tarjeta and D.Prog.tarjeta(); local xx = floor(H.g.AbsoluteSize.X / 2); if tj then local der, me = tj.AbsolutePosition.X + tj.AbsoluteSize.X + 16, (AN / 2 + 4) * es; if der > xx - me then xx = floor(der + me) end end -- nunca encima de la tarjeta de vida\n\tif yy ~= H.yy or xx ~= H.xx then H.yy = yy; H.xx = xx; H.f.Position = U2(0, xx, 0, yy) end')
pone('JuegoOculto',s)
print('auras: listo')
