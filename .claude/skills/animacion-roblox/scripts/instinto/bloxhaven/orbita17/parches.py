# Parches de la Órbita 17 sobre los guiones de la 16: carga recortada + segunda pantalla (poderes)
import re,os,sys
T='o17/todo/'; O='o17/juego/'
RS='ReplicatedStorage__Movimiento__'
def lee(n): 
    return open(T+n+'.luau').read()
def pon(n,s): open(O+n+'.luau','w').write(s)
def cam(s,a,b,n=1):
    assert s.count(a)>=1,(a[:90],s.count(a)); assert n==0 or s.count(a)==n,(a[:90],s.count(a)); return s.replace(a,b)
# --- cada poder dice qué dibujos y qué sonidos usa
for k in ('Gojo','Ippo','Instinto'):
    n=RS+k+'__Motor'; s=lee(n)
    filtro='if not USA[n] and not USA[string.gsub(n, "_?%d$", "")] then continue end ' if k!='Instinto' else ''
    s=cam(s,'function M.prepara()\n','function M.imagenes() local r = {} for n, id in require(script.Parent:WaitForChild("Ids")) do '+filtro+'r[#r + 1] = id end return r end -- lo que hay que tener bajado antes de despertar\nfunction M.sonidos() local r = {} for _, id in SON do if type(id) == "number" and id > 0 then r[#r + 1] = id end end return r end\nfunction M.prepara()\n')
    pon(n,s)
n=RS+'PoderOculto__Motor'; s=lee(n)
s=cam(s,'function M.prepara()\n','''-- lo que hay que tener bajado antes de despertar: las láminas (RecImg, claves po:), los dibujos de los golpes y las dos pistas
function M.imagenes()
    local r={} for _,id in require(script.Parent:WaitForChild("Golpe"):WaitForChild("Ids")) do r[#r+1]=id end
    local Rec=require(game:GetService("ReplicatedFirst"):WaitForChild("Rec"))
    for _,n in {"Rayas","Nervio","Aguja","Sello","Falla","Picos0","Estela0","Rizo0","Filo0","Corona0","Corona1","Corona2","Rayado","Alma","Brillo","Resplandor","Onda","Hoguera","Tajo0","Tajo1","Polvo0","Cometa0"} do local c=Rec.uno("po:"..n) if c then r[#r+1]=c.Uri end end
    return r
end
function M.sonidos() return {M.AUDIO,M.AUDIO2} end
function M.prepara()
'''); pon(n,s)
n=RS+'JuegoOculto'; s=lee(n)
s=cam(s,'M.MO = MO; M.PE = PE','M.MO = MO; M.PE = PE; M.AURA_ = AURA\nfunction M.armaYa() M.arme = M.arme or {}; for n, m in MO do if not M.arme[n] and m.listo() then M.arme[n] = true; PE[n].armar(D, m); PE[n].empieza() end end end -- la pelea de cada poder, apenas su escena está lista')
s=cam(s,'M.arme = M.arme or {}; for n, m in MO do if not M.arme[n] and m.listo() then M.arme[n] = true; PE[n].armar(D, m); PE[n].empieza() end end\n\t-- la cinem','M.armaYa()\n\t-- la cinem'); pon(n,s)
# --- la portada: segunda pantalla
n='ReplicatedFirst__Portada'; s=lee(n)
s=cam(s,'"El personaje más raro sale 1 vez cada 1.000.000 de tiradas.", "The rarest character shows up once every 1,000,000 rolls.", "O personagem mais raro aparece 1 vez a cada 1.000.000 de rolagens."','"El personaje más raro sale 1 vez cada 10 cuatrillones de tiradas.", "The rarest character shows up once every 10 septillion rolls.", "O personagem mais raro aparece 1 vez a cada 10 septilhões de rolagens."')
s=cam(s,'function M.salida(t, f, desplaza)','function M.salida(t, f, desplaza, arriba)')
s=cam(s,'Position = U2(1, -34 - (desplaza or 0), 1, -34)','Position = U2(1, -34 - (desplaza or 0), 1, -34 - (arriba or 0))')
s=cam(s,'local abierta = false; local fin','local abierta = false; local fin; local alza = 0')
s=cam(s,'local cx, cy = BX + 158, A - 46 - 172 - 112','local cx, cy = BX + 158, A - 46 - 172 - 112 - alza')
s=cam(s,'function M.quita() for',open('o17/fuente/poderes.luau').read()+'function M.quita() for'); pon(n,s)
# --- el cliente
n='StarterPlayer__StarterPlayerScripts__Cliente'; s=lee(n)
s=cam(s,'"JuegoRed", "JuegoCarga" }','"JuegoRed", "JuegoCarga", "JuegoCargaPoder" }')
s=cam(s,'X.JuegoCarga.antes(Rec) end end','X.JuegoCarga.antes(Rec) end end; if X.JuegoCargaPoder and not (Auto and not Auto.inicio) then X.JuegoCargaPoder.baja() end')
s=cam(s,'puntos = { inicio, JI and JI.lugar or inicio }, mods = MODS,','puntos = { inicio, JI and JI.lugar or inicio }, mods = MODS, alPaso = X.JuegoCargaPoder and X.JuegoCargaPoder.prepara,')
s=cam(s,' if completo ~= true then return end\n',''' if completo ~= true then return end
 -- segunda pantalla: despertares, ultis, golpes y auras, completos antes de jugar
 if Po and X.JuegoCargaPoder then
  local bien, er = xpcall(X.JuegoCargaPoder.corre, debug.traceback, { Po = Po, Tx = Tx })
  if not bien then warn("MOV ERROR pantalla de poderes " .. tostring(er)) end
 end
'''); pon(n,s)
# --- los efectos: sólo las familias que se ven; las otras 33 las reemplazaron los dibujos (AuraFx) y se arman recién si alguien las pide
n=RS+'Fx'; s=lee(n)
s=cam(s,' local falta, inicial, resto = {}, {}, {}\n',''' local falta, inicial, resto = {}, {}, {}; local duermen = {}
''')
s=cam(s,'''  local q = FX_INICIAL[D.n[h.e][1]] and inicial or resto
  q[#q+1] = h
''','''  local nom = D.n[h.e][1]
  if D.id and not VIVAS[nom] then local g = duermen[nom]; if not g then g = {}; duermen[nom] = g end; g[#g+1] = h; continue end
  local q = FX_INICIAL[nom] and inicial or resto
  q[#q+1] = h
''')
s=cam(s,' M.total = #cola; M.inicialTotal = #inicial\n',' M.total = #inicial + #resto; M.inicialTotal = #inicial\n')
s=cam(s,' function M.continua()\n',' function M.despierta(nom) local g = duermen[nom]; if not g then return end; duermen[nom] = nil; M.total += #g; fase(g, false, 2) end\n function M.continua()\n')
s=cam(s,'function M.cargar(R, carpeta, aviso)','local VIVAS = { rajas = true, erizo = true, estrella = true, destello = true, nova = true, charco = true, esquirla = true, luz = true, pua = true, tinta = true } -- las mallas que se ven en los cuadros de impacto\nfunction M.cargar(R, carpeta, aviso)')
s=cam(s,'if not M.listo[n] then return nil end; o = o or {}; local ti = M.tier; local esP = false','if not M.listo[n] then if M.despierta then M.despierta(n) end; return nil end; o = o or {}; local ti = M.tier; local esP = false')
pon(n,s)
# --- la carga: listas recortadas
import json
J=open('o16/src/'+RS+'JuegoCarga.luau').read()
usa={}
for l in open('o17/mapa_usa.tsv'):
    p=l.rstrip('\n').split('\t'); usa[p[0]]=(p[1],p[2] if len(p)>2 else '')
fuera=set(open('o17/fuera_nombre.txt').read().split()) if os.path.exists('o17/fuera_nombre.txt') else set()
def bloque(n):
    i=J.index('local %s = {'%n); j=J.index('\n}',i); return i,j+2,re.findall(r'\d{8,16}',J[i:j])
img=set(open('o17/img_usa.txt').read().split()); fx=set(open('o17/fx_usa.txt').read().split())
quita=[]
for nom,ok in (('MAP',lambda x:x in usa and usa[x][1]!='reflejo' and x not in fuera),('FX',lambda x:x in fx),('IMG',lambda x:x in img)):
    i,j,L=bloque(nom); Q=[x for x in L if ok(x)]; print(nom,len(L),'→',len(Q))
    J=J[:i]+'local %s = {\n'%nom+''.join('  '+', '.join(Q[k:k+12])+',\n' for k in range(0,len(Q),12))+'}'+J[j:]
J=cam(J,'-- IDs publicados que ya pertenecían al juego. Manifiesto extraído de campos\n-- id/ide originales de Mapa/FxD y RecImg; no contiene nuevos recursos externos.','-- Sólo lo que el juego de hoy usa: las mallas puestas en el plano de la ciudad, los efectos que se tocan y las láminas que se piden.\n-- (Antes estaba todo lo de las islas, la playa, las ultis viejas y las auras de los trece poderes: 9.654 recursos.) Lo que no esté acá igual baja solo cuando se pide.')
J=cam(J,'No escanear 9.690 al entrar.','')
J=cam(J,' -- Completar el catálogo no depende de que flota/FX finalicen o la UI conteste.\n',''' -- Primero lo de los despertares y las ultis (JuegoCargaPoder); el resto de la ciudad espera a que termine.
 local Cp = script.Parent:FindFirstChild("JuegoCargaPoder"); Cp = Cp and require(Cp); local tp = os.clock()
 while Cp and Cp.va and not Cp.fin and not a.cancel and os.clock() - tp < 60 do task.wait(.2) end
 -- Completar el catálogo no depende de que flota/FX finalicen o la UI conteste.
''')
J=cam(J,'  local now = os.clock()\n  if suma ~= ultimo','  if q.alPaso and q.mods.lista and q.mods.f == q.mods.n then pcall(q.alPaso) end -- mientras baja la ciudad se van armando las escenas de los poderes\n  local now = os.clock()\n  if suma ~= ultimo')
J=cam(J,'add(INICIAL, "img", esenciales)','add(INICIAL, "img", esenciales); M.INICIAL_ = INICIAL')
J=cam(J,'if E.assets.lista and not E.assets.running and E.assets.f<E.assets.n then nota','if not q.alPaso and E.assets.lista and not E.assets.running and E.assets.f<E.assets.n then nota') # lo que falte de los menús lo termina la segunda pantalla
J=cam(J,'cg_mapa = { "Ciudad y geometría de entrada", "City and entry geometry", "Cidade e geometria inicial" }','cg_mapa = { "Ciudad", "City", "Cidade" }')
J=cam(J,'cg_red = { "Preparando interfaz inicial", "Preparing entry interface", "Preparando interface inicial" }','cg_red = { "Menús", "Menus", "Menus" }')
pon(RS+'JuegoCarga',J)
open('o17/nuevo/'+RS+'JuegoCargaPoder.luau','w').write(open('o17/fuente/JuegoCargaPoder.luau').read())
