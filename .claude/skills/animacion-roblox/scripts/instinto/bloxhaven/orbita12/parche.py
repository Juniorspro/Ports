# parches de la Órbita 12 sobre o12/base → o12/juego (los de los toques los hace toques.py)
import os,shutil
def lee(f): return open('o12/base/'+f+'.luau').read()
def sale(f,s): open('o12/juego/'+f+'.luau','w').write(s)
def cam(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:90]); return s.replace(a,b)
M='ReplicatedStorage__Movimiento__'
# ───── servidor: guardado
f='ServerScriptService__Servidor'; s=lee(f)
s=cam(s,'dato[p] = type(d) == "table" and lim(d) or {}; dato[p].ver','dato[p] = type(d) == "table" and lim(d) or {}; do local Pe = require(game:GetService("ServerScriptService"):WaitForChild("Personajes")); Pe.limpia(d, dato[p]) end; dato[p].ver')
s=cam(s,'_G.BloxProg = { dato = dato,','_G.BloxProg = { marca = function(p) sucio[p] = true end, dato = dato,')
s=cam(s,'		if not DE[info.ProductId] then busca() end;','		local Pe = _G.BloxPer; local rs = Pe and Pe.recibo(info); if rs then return rs end; if not DE[info.ProductId] then busca() end;')
sale(f,s)
f='ServerScriptService__Red'; s=lee(f)
s=cam(s,'WaitForChild("Oculto", 20); if m then local ok, er = pcall(function() require(m).armar(Ev, H, { raiz','WaitForChild("Oculto", 20); if m then local ok, er = pcall(function() local Pe = require(script.Parent:WaitForChild("Personajes")); Pe.armar(Ev, H, require(m)); require(m).armar(Ev, H, { raiz')
sale(f,s)
f='ServerScriptService__Oculto'; s=lee(f)
s=cam(s,'-- PODER BASE: el que salió en la ruleta.','-- PODER BASE: el del personaje que lleva puesto (lo pone Personajes; sin personaje no hay poder oculto).')
s=cam(s,'M.pone = pone\n','''M.pone = pone
function M.despierta(p, q) -- desde la mochila: sin barra y sin rival. Mismo modo y misma cinemática
	local d = de(p); if not d.base then return "nada" end; if d.act and not d.act.base then return "ya" end; if not U.vivo(p) or p:GetAttribute("ko") or O.quieto(p) or _G.BloxArena and _G.BloxArena.en(p) and _G.BloxArena.sinOculto then return "no" end
	local h = U.raiz(p); local pos, y = U.vec(q.p), U.num(q.y, -100, 100); if not h or not pos or not y or (pos - h).Magnitude > 60 then return "no" end; num += 1; local pod = d.base; local cine = CINE[pod]; local t0 = W:GetServerTimeNow() + .3
	local a = { id = num, b = "errantes", pod = pod, t0 = t0, ini = t0 + cine, fin = t0 + cine + B.dura, pausa = 0, o = { pos.X, pos.Y, pos.Z, y } }; d.act = a; d.cine = a.ini; todos(aviso(p, a))
	task.spawn(function() while d.act == a do local w = a.fin - W:GetServerTimeNow(); if w <= 0 then return fin(p, a.id, "tiempo") end; task.wait(math.min(w + .02, 2)) end end); return true
end
function M.ocupado(p) local d = dat[p]; return d ~= nil and d.act ~= nil and not d.act.base end
function M.base(p, k) local d = de(p); k = PODERES[k] and k or nil; if d.base == k then return end; if d.act and d.act.base then local v = d.act; d.act = nil; todos({ t = "ocuf", u = p.UserId, id = v.id, por = "cambia" }) end; d.base = k; d.c = 0; muestra(p, d); p:SetAttribute("poder", k or ""); if k then pone(p) end end
''')
s=cam(s,'local d = de(p); if nivel(p) < B.nivel then return "nivel" end;','local d = de(p); if not d.base then return "nada" end; if nivel(p) < B.nivel then return "nivel" end;')
s=cam(s,'or nivel(p) < B.nivel then return end; local d = de(p);','or nivel(p) < B.nivel then return end; local d = de(p); if not d.base then return end;')
i=s.index('	function h.ocub(p, q)'); j=s.index('\n',i); s=s[:i]+'	-- el poder ya no lo pide el celular: lo pone el servidor según el personaje'+s[j:]
sale(f,s)
# ───── progreso: sin personaje se pelea como principiante; con personaje, el poder entero desde el nivel 1
f=M+'JuegoProg'; s=lee(f)
s=cam(s,'M.tier = q < Rg[1] and 0 or q < Rg[2] and 1 or q < Rg[3] and 2 or q < Rg[4] and 3 or 4;','local tn = q < Rg[1] and 0 or q < Rg[2] and 1 or q < Rg[3] and 2 or q < Rg[4] and 3 or 4; M.tn = tn; M.tier = M.per and max(tn, 2) or 0;')
s=cam(s,'La.agre = ({ 3.4, 2.8, 2.4, 2.0, 1.7 })[M.tier + 1]; La.lento = ({ .68, .58, .50, .43, .38 })[M.tier + 1]; La.juntos = M.tier < 1 and 1 or M.tier < 3 and 2 or 3','La.agre = ({ 3.4, 2.8, 2.4, 2.0, 1.7 })[tn + 1]; La.lento = ({ .68, .58, .50, .43, .38 })[tn + 1]; La.juntos = tn < 1 and 1 or tn < 3 and 2 or 3')
s=cam(s,'s.sinCarga = M.nivel < Ba.ABRE.super or nil;','s.sinCarga = (not M.per or M.nivel < Ba.ABRE.super) or nil;')
s=cam(s,'s.sinCarga = (not M.per','s.sinPod = not M.per or nil; s.sinCarga = (not M.per')
s=cam(s,'if q.creador then M.creador = true end end;','if q.creador then M.creador = true end; M.llegoPer = q end;')
sale(f,s)
# ───── poder elemental y ulti: sólo con personaje
f=M+'JuegoPoder'; s=lee(f)
s=cam(s,'local Pr = D.Prog; if Pr.ko or G then return end; local Ab','local Pr = D.Prog; if Pr.ko or G then return end; if not Pr.per then local Ti = D.X.JuegoTienda; if Ti and Ti.falta then Ti.falta() end; return end; local Ab')
sale(f,s)
f=M+'Ulti'; s=lee(f)
s=cam(s,'	if M.on then return end; local p = s.p + V(0, 6.5, 0);','	if M.on then return end; local Pg = D.X and D.X.JuegoProg; if Pg and not Pg.per then local Ti = D.X.JuegoTienda; if Ti and Ti.falta then Ti.falta() end; return end; local p = s.p + V(0, 6.5, 0);')
sale(f,s)
# ───── poder oculto en el celular: lo da el personaje. Sin él no hay barra
f=M+'JuegoOculto'; s=lee(f)
s=cam(s,'{ "Tridente  ·  lluvia de tridentes", "Trident  ·  trident rain", "Tridente  ·  chuva de tridentes" }','{ "Asgore  ·  lluvia de tridentes", "Asgore  ·  trident rain", "Asgore  ·  chuva de tridentes" }')
s=cam(s,'{ "Instinto  ·  paso de luz", "Instinct  ·  light step", "Instinto  ·  passo de luz" }','{ "Goku UI  ·  paso de luz", "Goku UI  ·  light step", "Goku UI  ·  passo de luz" }')
s=cam(s,'function M.toma() if mio() then M.pideCorazon() else M.sinRuleta() end; return true end','function M.toma() if not M.tiene() then return false end; if mio() then M.pideCorazon() else M.sinRuleta() end; return true end -- false: la ulti es la del estilo')
s=cam(s,'local function libre() return false end','local function libre() return false end; function M.tiene() local k = yo:GetAttribute("poder"); return type(k) == "string" and MO[k] ~= nil end')
s=cam(s,'	if c or k or D.Hud.enCine or pidiendo then return end; if mio()','	if c or k or D.Hud.enCine or pidiendo or not M.tiene() then return end; if mio()')
s=cam(s,'and not D.Hud.enCine and not (D.X.JuegoMenu and D.X.JuegoMenu.abierto); if H.g.Enabled','and not D.Hud.enCine and M.tiene() and not (D.X.JuegoMenu and D.X.JuegoMenu.abierto) and not (D.X.JuegoTienda and D.X.JuegoTienda.abierto); if H.g.Enabled')
s=cam(s,'return MO[M.quiero] and M.quiero or "tridente" end','local k = yo:GetAttribute("poder"); return MO[k] and k or "tridente" end')
i=s.index('function M.pone(k) M.quiero'); j=s.index('\n',i); s=s[:i]+'function M.pone() end'+s[j:]
i=s.index('local function insiste(dt)'); j=s.index('\n',i); s=s[:i].rstrip('\n')+s[j:]
s=cam(s,'buscaCarga(dt); insiste(dt);','buscaCarga(dt);')
s=cam(s,'function M.pideCorazon()',"""function M.despiertaDe(k, i) -- desde la mochila: sin barra y sin rival. Espera a que esté cargado y se lo pide al servidor
	if c or M.pidio then return end; local Mo = MO[k]; if not Mo then return end; M.pidio = true
	task.spawn(function() local ok, er = pcall(function()
		local t0 = os.clock(); Mo.precargaSonido(); while not Mo.listo() do if not Mo.preparando() then Mo.prepara() end; if not M.espera or os.clock() - M.espera > 4 then D.avisa(T("oc_prep"), "o_rayo"); M.espera = os.clock() end; if os.clock() - t0 > 40 then return end; task.wait(.2) end; M.espera = nil
		local s = D.s(); if not s or c or D.ulti() or D.Hud.enCine then return end; if not SUELO[s.est] or s.enauto then return D.avisa(T("oc_pie"), "candado") end; local P = s.p; local y, _, alto, P2 = Mo.elige(P, V(-math.sin(s.yaw), 0, -math.cos(s.yaw)), { "despertar" }); if alto < 1 then return D.avisa(T("oc_techo"), "candado") end
		s = D.s(); if not s or (s.p - P).Magnitude > 9 then P = s and s.p or P else P = P2 or P end; local Rd = D.X.JuegoRed; if Rd and Rd.oculto then Rd.oculto("desp", { s = i, p = P, y = y }) end end); if not ok then warn("PODER despierta " .. tostring(er)) end; task.wait(.6); M.pidio = nil end)
end
function M.pideCorazon()""")
s=cam(s,'if M.modo() then return mp()','if M.modo() and M.tiene() then return mp()') if 'if M.modo() then return mp()' in s else s
sale(f,s)
# ───── vuelo y escudo: son poderes, hacen falta los de un personaje
f=M+'JuegoEscudo'; s=lee(f)
s=cam(s,'function M.puede(s, cb, e) local Pr = D.Prog; return M.rt <= 0','function M.puede(s, cb, e) local Pr = D.Prog; return Pr.per ~= nil and M.rt <= 0')
sale(f,s)
f=M+'Cuerpo'; s=lee(f)
s=cam(s,'not s.noVuela and','not s.noVuela and not s.sinPod and',2)
sale(f,s)
f=M+'JuegoMini'; s=lee(f)
s=cam(s,'ui.e = n("UIScale", {}, c)','ui.e = n("UIScale", {}, c); M.caja = c; M.alto = TAM + 34')
sale(f,s)
f=M+'JuegoMenu'; s=lee(f)
s=cam(s,'Name = "Aviso", ResetOnSpawn = false, IgnoreGuiInset = true, DisplayOrder = 40','Name = "Aviso", ResetOnSpawn = false, IgnoreGuiInset = true, DisplayOrder = 76')
s=cam(s,'function M.avisa(m, ico) if not av then return end;','function M.avisa(m, ico) if not av then return end; local Oc = D.X.JuegoOculto; if Oc and Oc.cine and Oc.cine() then return end;') # los avisos se leen también con la tienda abierta
sale(f,s)
# ───── cliente
f='StarterPlayer__StarterPlayerScripts__Cliente'; s=lee(f)
s=cam(s,'"JuegoCorreo", "JuegoRed", "JuegoCarga" } do local m','"JuegoCorreo", "JuegoTienda", "JuegoRed", "JuegoCarga" } do local m')
s=cam(s,'"JuegoMenu", "JuegoCorreo", "JuegoRuleta", "JuegoInicio" } do if X[x] then arma','"JuegoMenu", "JuegoCorreo", "JuegoTienda", "JuegoInicio" } do if X[x] then arma')
s=cam(s,'c1 or q.c3, (k1 ~= nil or Pr.nivel >= Pr.Eco.B.ABRE.poder)','c1 or q.c3, Pr.per ~= nil and (k1 ~= nil or Pr.nivel >= Pr.Eco.B.ABRE.poder)')
s=cam(s,'Hud.ver("ulti", (Pr.nivel','Hud.ver("ulti", Pr.per ~= nil and (Pr.nivel')
s=cam(s,'Hud.ver("escudo", not Hud.enauto)','Hud.ver("escudo", Pr.per ~= nil and not Hud.enauto)')
s=cam(s,'usa("JuegoCorreo", "paso", rdt);','usa("JuegoCorreo", "paso", rdt); usa("paso", rdt); usa("JuegoTienda", "paso", rdt);')
s=cam(s,'for _, x in { "JuegoInicio", "JuegoOculto", "JuegoTrapo", "JuegoAutos"','for _, x in { "JuegoInicio", "JuegoOculto", "JuegoTrapo", "JuegoAutos"')
s=cam(s,'if X[x] and X[x].camara and usa(x, "camara", dt, cam, a.O) then cq = true; break end end end','if X[x] and X[x].camara and usa(x, "camara", dt, cam, a.O) then cq = true; break end end; if cq then usa("JuegoTienda", "corre", dt, cam) end end')
s=cam(s,'for _, x in { "JuegoInicio", "JuegoOculto", "JuegoSupremos", "JuegoTrapo"','for _, x in { "JuegoInicio", "JuegoOculto", "JuegoTienda", "JuegoSupremos", "JuegoTrapo"')
s=cam(s,'"JuegoSupremos", "JuegoCorreo", "JuegoRed" } do if X[x] and not','"JuegoSupremos", "JuegoCorreo", "JuegoTienda", "JuegoRed" } do if X[x] and not')
s=cam(s,'"JuegoPortada", "JuegoRuleta", ','"JuegoPortada", ')
sale(f,s)
print('listo')
