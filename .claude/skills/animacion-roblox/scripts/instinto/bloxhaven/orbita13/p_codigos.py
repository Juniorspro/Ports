"""Zona de CÓDIGOS: pantalla en el menú de Lucky + el servidor valida y reparte. El código está en o13/no_subir/codigo.txt y sólo entra al armar el .rbxl"""
J='o13/juego/'
def cam(s,a,b,n=1): assert s.count(a)==n,(s.count(a),a[:90]); return s.replace(a,b)
q=lambda x:'"'+x.replace('\\','\\\\').replace('"','\\"')+'"'
cod=open('o13/no_subir/codigo.txt').read().strip()
open('o13/nuevo/ServerScriptService__Codigos.luau','w').write('-- CÓDIGOS del juego. Este guión vive sólo en el servidor: ningún celular lo recibe. Para sumar otro, agregá una línea; "todos" da todos los personajes que haya\nreturn {\n\t['+q(cod)+'] = "todos",\n}\n')
# ───── servidor
f=J+'ServerScriptService__Personajes.luau'; s=open(f).read()
s=cam(s,'function M.armar(ev, H, Oc)\n','''-- ───── CÓDIGOS: se comparan acá. Mayúsculas y minúsculas valen igual (el teclado del celular las cambia solo)
local COD, fal = {}, {}; local FAL, CAST = 6, 60 -- después de 6 errores seguidos hay que esperar un minuto: así nadie lo adivina probando
local function plano(x) return string.lower((string.gsub(x, "^%s*(.-)%s*$", "%1"))) end
function M.codigos(t) table.clear(COD); for k, v in t do COD[plano(k)] = v end end
function M.completa(a, p) -- pone en la mochila los que faltan sin pisar ninguno: primero los lugares vacíos (el 1 al final, que ahí cae lo de las tiradas) y si no hay, uno repetido
	local hay, dio = {}, {}; if a.usa > 0 and a.bol[a.usa] ~= "" then hay[a.bol[a.usa]] = a.usa end; for i = 1, El.LUG do local v = a.bol[i]; if v ~= "" and not hay[v] then hay[v] = i end end
	local ord = {}; for i = 2, El.LUG do table.insert(ord, i) end; table.insert(ord, 1)
	for _, q in El.L do if not hay[q.id] then local va; for _, i in ord do if a.bol[i] == "" and abierto(p, i) then va = i; break end end; if not va then for _, i in ord do if abierto(p, i) and hay[a.bol[i]] ~= i then va = i; break end end end
		if va then a.bol[va] = q.id; hay[q.id] = va; table.insert(dio, q.id) end end; a.per[q.id] = a.per[q.id] or 1 end; return dio
end
function M.armar(ev, H, Oc)
''')
s=cam(s,'	function H.desp(p, q)','''	task.spawn(function() local ok, t = pcall(function() return require(game:GetService("ServerScriptService"):WaitForChild("Codigos", 20)) end); if ok and type(t) == "table" then M.codigos(t) end end)
	function H.cod(p, q) -- canjear un código
		local t = os.clock(); local w = fal[p] or { n = 0, t = -9 }; fal[p] = w; if t - w.t < .7 then return end; w.t = t; if type(q.c) ~= "string" or #q.c > 60 then return end
		if w.h and t < w.h then return Ev:FireClient(p, { t = "cod", por = "espera", s = math.ceil(w.h - t) }) end; local a = dato(p); if not a then return no(p, "carga") end
		local k = COD[plano(q.c)]; if not k then w.n += 1; if w.n >= FAL then w.n = 0; w.h = t + CAST; return Ev:FireClient(p, { t = "cod", por = "espera", s = CAST }) end; return Ev:FireClient(p, { t = "cod", por = "no" }) end
		w.n = 0; local dio = k == "todos" and M.completa(a, p) or {}; marca(p); cuenta(p, a, { t = "cod", dio = dio })
	end
	function H.desp(p, q)''')
s=cam(s,'des[p] = nil; SL[p] = nil','des[p] = nil; fal[p] = nil; SL[p] = nil')
open(f,'w').write(s)
# ───── idioma: sin elegir nada en ajustes, estos tres quedaban en español. Ahora siguen al idioma del celular como el resto
f=J+'ReplicatedStorage__Movimiento__JuegoOculto.luau'; x=open(f).read(); open(f,'w').write(cam(x,'[D.X.JuegoMenu and D.X.JuegoMenu.len or 1]','[D.X.JuegoMenu and D.X.JuegoMenu.len or D.Tx.cual()]'))
x=open('o13/base_portada.luau').read(); open(J+'ReplicatedStorage__Movimiento__JuegoPortada.luau','w').write(cam(x,'local idi = D.X.JuegoMenu and D.X.JuegoMenu.len or 1;','local idi = D.X.JuegoMenu and D.X.JuegoMenu.len or D.Tx.cual();'))
# ───── menú
f=J+'ReplicatedStorage__Movimiento__JuegoTienda.luau'; s=open(f).read()
s=cam(s,'return q and q.len or 1 end; function M.nom','return q and q.len or D.Tx.cual() end; function M.nom')
s=cam(s,'lu_moc = {','lu_cod = { "Códigos", "Codes", "Códigos" }, lu_COD = { "CÓDIGOS", "CODES", "CÓDIGOS" }, lu_cph = { "Escribí tu código", "Enter your code", "Digite seu código" }, lu_can = { "Canjear", "Redeem", "Resgatar" }, lu_cay = { "Los códigos dan poderes. Van directo a tu mochila", "Codes give you powers. They go straight to your backpack", "Os códigos dão poderes. Vão direto para a mochila" }, lu_cok = { "¡Código canjeado! Ya están en tu mochila", "Code redeemed! They are in your backpack", "Código resgatado! Já estão na sua mochila" }, lu_cya = { "Ya tenés todos los poderes de este código", "You already have every power from this code", "Você já tem todos os poderes deste código" }, lu_cno = { "Ese código no existe. Revisalo y probá de nuevo", "That code does not exist. Check it and try again", "Esse código não existe. Confira e tente de novo" }, lu_ces = { "Demasiados intentos. Esperá %d segundos", "Too many tries. Wait %d seconds", "Muitas tentativas. Espere %d segundos" }, lu_cva = { "Primero escribí un código", "Type a code first", "Primeiro digite um código" }, lu_moc = {')
s=cam(s,'vi.v2.Visible = k == "bol"; pinta(); local o = k == "bol" and vi.v2e or vi.v1e;','vi.v2.Visible = k == "bol"; vi.v3.Visible = k == "cod"; vi.bcod.Visible = k ~= "cod"; if k == "cod" then vi.cdi("lu_cay", Es.CRE) else vi.ctb:ReleaseFocus() end; pinta(); local o = k == "bol" and vi.v2e or k == "cod" and vi.v3e or vi.v1e;')
s=cam(s,'	for i, k in vi.lug do local q = en(i);','	for _, k in vi.car do local h = M.per[k.q.id] ~= nil; k.p.Visible = not h; k.i.ImageColor3 = h and BL or C3(4, 6, 16); k.n.Text = h and M.nom(k.q) or ""; k.pl.filo.ImageTransparency = h and .05 or .6 end\n	for i, k in vi.lug do local q = en(i);')
s=cam(s,'a_.ImageTransparency = .1 + .9 * u end else pasoE(','''a_.ImageTransparency = .1 + .9 * u end elseif vista == "cod" then -- las tarjetas de los que acaban de llegar prenden una por una
		for i, k in vi.car do local u = k.on and clamp((t - k.on) / .9, 0, 1) or 1; k.lz.ImageTransparency = .25 + .75 * u; k.e.Scale = 1 + .16 * (1 - u) ^ 2 * (k.on and t >= k.on and 1 or 0); if k.on and t >= k.on and not k.so then k.so = true; D.So.evento(i == #vi.car and "ti_sale3" or "ti_sale2") end end
	else pasoE(''')
s=cam(s,'function M.elige(i) sel = i;','''-- CÓDIGOS: el cuadro va bien arriba, porque el teclado del celular tapa la mitad de abajo
local function armaCod(p) local f = n("Frame", { Size = U2(1, 0, 1, 0), BackgroundTransparency = 1, Visible = false, ZIndex = 3 }, p); vi.v3 = f; vi.v3e = n("UIScale", {}, f); Es.foto(n("ImageLabel", { AnchorPoint = V2(1, .5), Position = OF(210, 50), Size = OF(62, 62), BackgroundTransparency = 1, ZIndex = 5 }, f), "i_regalo"); som(lbl(f, { Position = OF(222, 22), Size = OF(300, 56), TextSize = 46, TextXAlignment = Enum.TextXAlignment.Left, Text = Tx("lu_COD"), ZIndex = 5 }), 4)
	local c = n("Frame", { Position = OF(24, 106), Size = OF(412, 64), BackgroundColor3 = Es.NOC, BorderSizePixel = 0, ZIndex = 5 }, f); local pl = Es.viste(c, { t = "corte", tr = .06, cf = Es.NO3 }); local tb = n("TextBox", { Position = OF(20, 0), Size = U2(1, -40, 1, -2), BackgroundTransparency = 1, FontFace = Es.NE, TextSize = 25, TextColor3 = Es.CRE, PlaceholderText = Tx("lu_cph"), PlaceholderColor3 = Es.GRI, Text = "", TextXAlignment = Enum.TextXAlignment.Left, ClearTextOnFocus = false, ClipsDescendants = true, ZIndex = 6 }, c); vi.ctb = tb
	tb:GetPropertyChangedSignal("Text"):Connect(function() if #tb.Text > 60 then tb.Text = string.sub(tb.Text, 1, 60) end end); tb.Focused:Connect(function() pl.filo.ImageColor3 = Es.TUR; pl.filo.ImageTransparency = 0; pl.cara.ImageColor3 = Es.NO2; vi.cdi("lu_cay", Es.CRE) end); tb.FocusLost:Connect(function(en_) pl.filo.ImageColor3 = Es.NO3; pl.cara.ImageColor3 = Es.NOC; if en_ then M.canjea() end end)
	boton(f, { pos = OF(536, 138), tam = OF(184, 62), col = Es.AMA, tx = Tx("lu_can"), px = 25, t = "corte" }, function() M.canjea() end)
	vi.cdl = som(lbl(f, { Position = OF(30, 184), Size = OF(600, 26), FontFace = Es.NE, TextSize = 19, TextXAlignment = Enum.TextXAlignment.Left, Text = "", ZIndex = 6 }), 2); function vi.cdi(k, col, x) vi.cdl.Text = x and string.format(Tx(k), x) or Tx(k); vi.cdl.TextColor3 = col end; vi.cdi("lu_cay", Es.CRE)
	local N = #El.L; local pw = min(200, floor((612 - (N - 1) * 14) / N)); local al = min(300, floor(pw * 1.5)); local x0 = 330 - (N * pw + (N - 1) * 14) / 2; vi.car = {}
	for i, q in El.L do local h = n("Frame", { AnchorPoint = V2(.5, .5), Position = OF(x0 + (i - 1) * (pw + 14) + pw / 2, 250 + al / 2), Size = OF(pw, al), BackgroundColor3 = Es.NOC, BorderSizePixel = 0, ZIndex = 6 }, f); local e = n("UIScale", {}, h); local lz = Es.luz(h, "vaho", { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, .5, 0), Size = OF(pw * 2, al * 1.7), ImageColor3 = q.col, ImageTransparency = 1, ZIndex = -1 }); local p_ = Es.viste(h, { t = "corte", tr = .12, cf = rar(q).col })
		local im = Es.foto(n("ImageLabel", { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, .5, -16), Size = OF(pw * .98, pw * .98), BackgroundTransparency = 1, ZIndex = 3 }, h), "s_" .. q.id); local pr = som(lbl(h, { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, .5, -16), Size = OF(pw, 80), TextSize = 74, Text = "?", ZIndex = 4 }), 3.5); local nm = som(lbl(h, { AnchorPoint = V2(.5, 1), Position = U2(.5, 0, 1, -14), Size = U2(1, -12, 0, 30), TextSize = 25, TextColor3 = q.col:Lerp(BL, .45), Text = "", ZIndex = 4 }), 2.5); vi.car[i] = { q = q, h = h, e = e, lz = lz, i = im, p = pr, n = nm, pl = p_ } end
	boton(f, { pos = OF(222, 640), tam = OF(204, 54), col = Es.TUR, tx = Tx("lu_moc"), px = 21, ico = "i_mochila" }, function() M.ve("bol") end); boton(f, { pos = OF(438, 640), tam = OF(204, 54), col = Es.NO3, letra = Es.CRE, tx = "Lucky", px = 21, ico = "i_lucky" }, function() M.ve("tirar") end) end
function M.canjea() local x = string.gsub(vi.ctb.Text, "^%s*(.-)%s*$", "%1"); if x == "" then return vi.cdi("lu_cva", Es.AMA) end; if (vi.ctT or -9) + .8 > os.clock() then return end; vi.ctT = os.clock(); D.So.evento("ui_abre"); manda("cod", { c = x }) end
function M.canjeo(q) -- lo que contestó el servidor
	if q.por == "no" or q.por == "espera" then vi.sac = 9; D.So.evento("ti_nada"); return vi.cdi(q.por == "no" and "lu_cno" or "lu_ces", C3(255, 132, 120), q.s) end; toma(q); local dio = type(q.dio) == "table" and q.dio or {}; vi.ctb.Text = ""; vi.cdi(#dio > 0 and "lu_cok" or "lu_cya", #dio > 0 and Es.TUR or Es.AMA); if #dio == 0 then D.So.evento("ti_pone") end
	local j = 0; for _, k in vi.car do if table.find(dio, k.q.id) then k.on = t + j * .28; k.so = false; j += 1 end end; local a = en(sel); if not a then for i = 1, El.LUG do if en(i) then sel = i; break end end end; pinta() end
function M.elige(i) sel = i;''')
s=cam(s,'armaTirar(pan); armaBolsa(pan);','armaTirar(pan); armaBolsa(pan); armaCod(pan);')
s=cam(s,'	vi.fl = n("Frame",','	local bc = n("ImageButton", { AnchorPoint = V2(.5, .5), Position = OF(532, 48), Size = OF(56, 56), BackgroundTransparency = 1, AutoButtonColor = true, ZIndex = 12 }, pan); vi.bcod = bc; Es.foto(bc, "i_regalo"); bc.Activated:Connect(function() if fase == "quieta" then M.ve("cod") end end); som(lbl(bc, { AnchorPoint = V2(.5, 0), Position = U2(.5, 0, 1, 2), Size = OF(120, 20), FontFace = Es.NE, TextSize = 17, Text = Tx("lu_cod"), ZIndex = 12 }), 1.6)\n	vi.fl = n("Frame",')
s=cam(s,'		function H.rol(q) local e =','		function H.cod(q) if vi.v3 then M.canjeo(q) end end\n		function H.rol(q) local e =')
s=cam(s,'else if vi.fan then vi.fan:Destroy(); vi.fan = nil; vi.dr = nil end; tw(capa','else vi.ctb:ReleaseFocus(); if vi.fan then vi.fan:Destroy(); vi.fan = nil; vi.dr = nil end; tw(capa')
open(f,'w').write(s); print('codigos ok')
