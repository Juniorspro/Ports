# aspecto nuevo: el del logo (noche azul, marfil, llamas turquesa, placas con cortes en punta y canto gris azulado)
import json,re
exec(open('o12/parche.py').read().split("M='ReplicatedStorage__Movimiento__'")[0]); M='ReplicatedStorage__Movimiento__'
def lee2(f):
    p='o12/juego/'+f+'.luau'; return open(p).read() if os.path.exists(p) else lee(f)
I={k:v[0] for a in ('o12/dib/ids.json','o12/sil/ids.json') for k,v in json.load(open(a)).items() if k[:2] not in ('e_','s_') or k[2:] in ('tridente','instinto')}
# ───── ESTILO
f='ReplicatedFirst__Estilo'; s=lee(f)
s=cam(s,s.split('\n')[0],'-- ESTILO: un solo lugar para el aspecto de todo el juego. Sale del logo: noche azul, letras marfil inclinadas, llamas turquesa, placas con cortes en punta que tienen un canto gris azulado abajo, como si fueran las letras del título')
s=cam(s,'C3(12, 10, 24), C3(22, 18, 40), C3(36, 30, 62), C3(54, 46, 90), C3(122, 112, 164), C3(247, 243, 252), C3(178, 170, 204)','C3(4, 11, 32), C3(11, 24, 56), C3(20, 39, 82), C3(36, 62, 118), C3(96, 130, 172), C3(251, 248, 239), C3(172, 192, 220)')
s=cam(s,'C3(158, 240, 226), C3(96, 176, 190), C3(255, 138, 176), C3(176, 150, 255), C3(255, 222, 158), C3(255, 178, 132), C3(255, 104, 122), C3(132, 184, 255), C3(140, 232, 176)','C3(28, 236, 200), C3(18, 158, 162), C3(255, 104, 146), C3(134, 126, 255), C3(255, 210, 96), C3(255, 158, 88), C3(255, 82, 98), C3(92, 178, 255), C3(116, 232, 146)')
s=cam(s,'ColorSequenceKeypoint.new(0, M.TUR), ColorSequenceKeypoint.new(.5, M.VIO), ColorSequenceKeypoint.new(1, M.MAG) }) -- la aurora: firma del juego (línea de carga, JUGAR, barras)','ColorSequenceKeypoint.new(0, M.TUR), ColorSequenceKeypoint.new(.55, C3(74, 206, 255)), ColorSequenceKeypoint.new(1, M.VIO) }) -- la llama: del turquesa al violeta')
s=cam(s,'M.TI = Font.new(FA, Enum.FontWeight.Bold); M.NE = Font.new(FA, Enum.FontWeight.Bold);','M.TI = Font.new(FA, Enum.FontWeight.Heavy, Enum.FontStyle.Italic); M.NE = Font.new(FA, Enum.FontWeight.Bold); -- los títulos van firmes e inclinados, como el logo\n	')
ids=', '.join(f'{k} = {v}' for k,v in sorted(I.items()))
s=cam(s,'-- hoja de juego:','-- dibujos propios (los pintó JXStudios): íconos i_, emblemas de personajes e_, palabras w_, placas p_, ilustraciones de la carga c_ y fondos f_\nM.IM = { '+ids+' }\nfunction M.foto(o, k) local id = M.IM[k]; if id then o.ImageContent = Content.fromUri("rbxassetid://" .. id) end; return o end\nfunction M.uris(pre) local r = {}; for k, id in M.IM do if string.sub(k, 1, #pre) == pre then r[#r + 1] = Content.fromUri("rbxassetid://" .. id) end end; return r end\n-- hoja de juego:')
i=s.index('	local osc = luma(o.BackgroundColor3) < .3;'); j=s.index('	o.BackgroundTransparency = 1; o.BorderSizePixel = 0; if q.t == "corte"')
s=s[:i]+'''	local osc = luma(o.BackgroundColor3) < .3; local MED = Rect.new(62, 62, 66, 66); if q.sombra or t == "corte" then L.sombra = capa("vaho", 34 * e + 6, M.TIN, .42, Rect.new(94, 94, 98, 98), e); L.sombra.Position += OF(0, 6) end
	local tr = q.tr or (osc and .1 or 0); L.canto = capa("p_canto", 0, osc and M.NO3 or o.BackgroundColor3:Lerp(C3(52, 84, 124), .72), tr > .3 and 1 or 0, MED, e); L.canto.Size = U2(1, 0, 1, 18 * e) -- el canto: lo que le da cuerpo, igual que a las letras del logo
	L.cara = capa("p_placa", 0, o.BackgroundColor3, tr, MED, e); n("UIGradient", { Rotation = 90, Color = ColorSequence.new(BLA, osc and C3(196, 206, 232) or C3(226, 232, 244)) }, L.cara); local vivo = q.cf and q.cf ~= M.TIN; L.filo = capa("p_filo", 0, vivo and q.cf or osc and C3(150, 186, 226) or BLA, q.tf or (vivo and .1 or osc and .45 or .2), MED, e)
'''+s[j:]
s=cam(s,'local function luma(c)','local BLA = Color3.new(1, 1, 1); local function luma(c)')
s=cam(s,'task.spawn(function() local c = M.lam(k); if c and x.Parent then x.ImageContent = c end end); return x end\n','if M.IM[k] then M.foto(x, k) else task.spawn(function() local c = M.lam(k); if c and x.Parent then x.ImageContent = c end end) end; return x end\n')
s=cam(s,'CornerRadius = UDim.new(0, 60 * e)','CornerRadius = UDim.new(0, 14 * e)')
sale(f,s)
# ───── ÍCONOS: los nuevos traen su color
f=M+'Iconos'; s=lee(f)
nue={'n_emote':'i_emote','n_menu':'i_menu','n_vista':'i_ojo','n_donar':'i_corazon','n_regalo':'i_regalo','n_skin':'i_skin','n_ajustes':'i_ajustes','n_tienda':'i_tienda'}
s=cam(s,'o_instinto = "rbxassetid://112663895955020" }','o_instinto = "rbxassetid://112663895955020", '+', '.join(f'{k} = "rbxassetid://{I[v]}"' for k,v in nue.items())+' }')
sale(f,s)
# ───── PANELES
f=M+'JuegoDeco'; s=lee(f)
s=cam(s,'n("UICorner", { CornerRadius = UDim.new(0, 17) }, fo)','n("UICorner", { CornerRadius = UDim.new(0, 12) }, fo)')
i=s.index('if q.cierra then local x ='); j=s.index('\n',i); print('cierra:',s[i:j][-520:])
sale(f,s)
# ───── HUD: accesos con los íconos nuevos sobre placas
f=M+'Hud'; s=lee(f)
i=s.index('local function chip(k, i) local b = n('); j=s.index('\n',i)
s=s[:i]+'''local function chip(k, i) local b = n("TextButton", { Position = OF(14 + (i - 1) * 50, 122), Size = OF(44, 42), BackgroundColor3 = Es.NOC, BorderSizePixel = 0, AutoButtonColor = false, Text = "", ZIndex = 2 }, M.fila); local pl = Es.viste(b, { t = "chapa", tr = .16 }); local ic = Ic.nuevo("n_" .. k, b, .74, Color3.new(1, 1, 1), 3); ic.Position = U2(.5, 0, .5, -1); local e = n("UIScale", {}, b); b.MouseButton1Down:Connect(function() tw(e, .08, { Scale = .9 }) end); local function su() tw(e, .2, { Scale = 1 }) end; b.MouseButton1Up:Connect(su); b.MouseLeave:Connect(su); return b, function(on, al) tw(pl.cara, .15, { ImageColor3 = on and Es.TUR or Es.NOC }); tw(ic, .15, { ImageTransparency = al or 0 }) end end'''+s[j:]
s=cam(s,'bd.Name = "donar"; bd.Icono.ImageColor3 = Es.MAG;','bd.Name = "donar";')
s=cam(s,'local br = chip("donar", 5); br.Name = "regalo"; br.Icono:Destroy(); br.Visible = false;','local br = chip("regalo", 5); br.Name = "regalo"; br.Visible = false;')
sale(f,s)
f=M+'JuegoCorreo'; s=lee(f)
s=cam(s,'Es.dib(bo, "regalo", { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, .5, 0), Size = OF(21, 21), ImageColor3 = Es.MAG, ZIndex = 4 });','')
sale(f,s)
# ───── INICIO: JUGAR va derecho a la ciudad; los poderes se consiguen en la tienda
f=M+'JuegoInicio'; s=lee(f)
s=cam(s,'Ajustes = true, Regalos = true }','Ajustes = true, Regalos = true, Tienda = true }')
i=s.index('	if k == "ajustes" or k == "regalos" then local m'); j=s.index('\n',i)
s=s[:i]+'	if k == "ajustes" or k == "regalos" or k == "tienda" then local m = X(k == "ajustes" and "JuegoMenu" or k == "tienda" and "JuegoTienda" or "JuegoCorreo"); if m and m.abre then m.abre(true, k == "ajustes" and "opciones" or nil) end; return end -- paneles: se abren encima del menú'+s[j:]
i=s.index('	M.donde = nil; local R = X("JuegoRuleta")'); j=s.index('\n',i)
s=s[:i]+'	M.donde = nil; M.sale(); task.delay(2.5, function() local Ti = X("JuegoTienda"); if Ti and D.Prog and D.Prog.per == nil then Ti.falta() end end)'+s[j:]
s=s.replace('JUGAR lleva a la plaza y arranca la ruleta del poder; la skin','JUGAR lleva a la plaza, a mano limpia: los poderes salen de la tienda; la skin').replace('(para cambiar la skin o tirar la ruleta de nuevo)','(para cambiar la skin)')
sale(f,s)
# ───── PORTADA
f=M+'JuegoPortada'; s=lee(f)
s=cam(s,'mp_perso = { "Skin", "Skin", "Skin" },','mp_perso = { "Skin", "Skin", "Skin" }, mp_tienda = { "Lucky", "Lucky", "Lucky" },')
s=cam(s,'{ "Tocá y despertá tu poder", "Tap and awaken your power", "Toque e desperte seu poder" }','{ "Entrá a la ciudad y peleá", "Jump into the city and fight", "Entre na cidade e lute" }')
s=cam(s,'local CH = { { "perso", "capa", "VIO" }, { "regalos", "regalo", "MAG" }, { "ajustes", "ajustes", "TUR" } } -- los tres botones','local CH = { { "tienda", "i_lucky", "TUR" }, { "perso", "i_skin", "CEL" }, { "regalos", "i_regalo", "AMA" }, { "ajustes", "i_ajustes", "CAN" } } -- los cuatro botones')
i=s.index('	-- JUGAR: una sola pieza grande'); j=s.index('	-- quién sos: una línea al pie')
s=s[:i]+'''	-- JUGAR: la palabra dibujada como el logo, con sus llamas; late, y cada tanto le pasa un destello por encima
	local idi = D.X.JuegoMenu and D.X.JuegoMenu.len or 1; local jl = Es.luz(z, "vaho", { AnchorPoint = V2(.5, .5), Position = OF(X0 + 178, 396), Size = OF(700, 330), ImageColor3 = Es.TUR, ImageTransparency = 1, ZIndex = 3 }); local c2 = bloque(.75, X0 - 34, 280, 440, 226); local j = n("Frame", { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, .5, 0), Size = OF(400, 208), BackgroundTransparency = 1 }, c2); local jw = n("ImageLabel", { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, .5, 0), Size = U2(1, 0, 1, 0), BackgroundTransparency = 1, ScaleType = Enum.ScaleType.Fit, ZIndex = 4 }, j); Es.foto(jw, idi == 2 and "w_en" or idi == 3 and "w_pt" or "w_es")
	local jb2 = n("ImageLabel", { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, .5, 0), Size = U2(1, 0, 1, 0), BackgroundTransparency = 1, ScaleType = Enum.ScaleType.Fit, ImageColor3 = BL, ZIndex = 5 }, j); Es.foto(jb2, idi == 2 and "w_en" or idi == 3 and "w_pt" or "w_es"); local ga = n("UIGradient", { Rotation = 18, Color = ColorSequence.new(BL), Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(.42, 1), NumberSequenceKeypoint.new(.5, .1), NumberSequenceKeypoint.new(.58, 1), NumberSequenceKeypoint.new(1, 1) }) }, jb2); local bri = jb2; local jb = n("TextButton", { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, .55, 0), Size = U2(.96, 0, .72, 0), BackgroundTransparency = 1, Text = "", ZIndex = 9 }, j); tocable(jb, j); jb.Activated:Connect(function() va("jugar") end)
	local c3 = bloque(.95, X0 - 4, 500, 400, 26); n("UIStroke", { Color = Es.TIN, Thickness = 1.5, Transparency = .4 }, n("TextLabel", { Size = U2(1, 0, 1, 0), BackgroundTransparency = 1, FontFace = Es.CU, TextSize = 17, TextColor3 = Es.CRE, TextXAlignment = Enum.TextXAlignment.Left, Text = T("mp_sub") }, c3))
	for i, q in CH do local c = bloque(.95 + i * .09, X0 - 10 + (i - 1) * 114, 534, 112, 112); local h = n("Frame", { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, .5, -3), Size = OF(102, 98), BackgroundColor3 = Es.NOC, BorderSizePixel = 0 }, c); Es.viste(h, { t = "corte", tr = .06, cf = i == 1 and Es.TUR or nil }); Es.luz(h, "vaho", { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, 0, 40), Size = OF(104, 92), ImageColor3 = Es[q[3]], ImageTransparency = .6, ZIndex = 2 }); local ic = n("ImageLabel", { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, 0, 38), Size = OF(62, 62), BackgroundTransparency = 1, ZIndex = 4 }, h); Es.foto(ic, q[2])
		n("TextLabel", { Position = U2(0, 0, 1, -29), Size = U2(1, 0, 0, 20), BackgroundTransparency = 1, FontFace = Es.TI, TextSize = 15, TextColor3 = Es.CRE, Text = T("mp_" .. q[1]), ZIndex = 4 }, h); local b = n("TextButton", { Size = U2(1, 0, 1, 0), BackgroundTransparency = 1, Text = "", ZIndex = 9 }, h); tocable(b, h); b.Activated:Connect(function() va(q[1]) end)
		if q[1] == "regalos" then local pu = n("TextLabel", { AnchorPoint = V2(.5, .5), Position = U2(1, -12, 0, 12), Size = OF(24, 24), BackgroundColor3 = Es.MAG, BorderSizePixel = 0, FontFace = Es.TI, TextSize = 14, TextColor3 = Es.TIN, Text = "", Visible = false, ZIndex = 6 }, h); n("UICorner", { CornerRadius = UDim.new(1, 0) }, pu); M.punto = pu end end
'''+s[j:]
s=cam(s,'ga.Offset = V2(.12 * sin(t * .6), 0); local ci = (t % 5.5) / 1.1; bri.Position = U2(-.3 + 1.6 * min(ci, 1), 0, .5, 0)','local ci = (t % 4.6) / .9; ga.Offset = V2(-.8 + 1.6 * min(ci, 1), 0); local la = 1 + .014 * sin(t * 2.6); jw.Size = U2(la, 0, la, 0); bri.Size = jw.Size; jw.Rotation = .8 * sin(t * 1.3); bri.Rotation = jw.Rotation; jl.Size = OF(700 + 40 * sin(t * 2.6), 330 + 20 * sin(t * 2.6))')
s=cam(s,'Cr and Cr.abierto) and 1 or 0','Cr and Cr.abierto or D.X.JuegoTienda and D.X.JuegoTienda.abierto) and 1 or 0')
s=cam(s,'bloque(.45, X0 - 14, 66, 440, 214);','bloque(.45, X0 - 14, 88, 400, 194);'); s=cam(s,'Position = OF(X0 + 206, 176), Size = OF(620, 330), ImageColor3 = Es.VIO','Position = OF(X0 + 186, 185), Size = OF(620, 330), ImageColor3 = Es.TU2'); s=cam(s,'bloque(1.35, X0, 640, 620, 34)','bloque(1.35, X0, 654, 620, 34)')
sale(f,s)
# ───── CARGA: ilustraciones del juego que se van pasando, el logo y una barra entera y plana
f='ReplicatedFirst__Portada'; s=lee(f)
s=cam(s,'{ "Cuando tocás JUGAR, un poder oculto te elige a vos.", "When you press PLAY, a hidden power chooses you.", "Quando você toca em JOGAR, um poder oculto escolhe você." }','{ "Se empieza a mano limpia. En LUCKY POWER tirás para conseguir un poder oculto, con sus golpes y su ulti.", "You start bare-handed. Roll in LUCKY POWER to get a hidden power with its own moves and ultimate.", "Você começa de mãos limpas. No LUCKY POWER, role para ganhar um poder oculto com golpes e ulti próprios." },\n	{ "Un toque es un golpe. Si parás un segundo y medio, el combo vuelve a empezar.", "One tap is one hit. Stop for a second and a half and the combo starts over.", "Um toque é um golpe. Se parar um segundo e meio, o combo recomeça." }')
s=cam(s,'{ "El puño usa el arma de tu poder. La patada usa las piernas. Mezclalos.", "Punch uses your power\'s weapon. Kick uses your legs. Mix them.", "O soco usa a arma do seu poder. O chute usa as pernas. Misture." }','{ "El personaje más raro sale 1 vez cada 1.000.000 de tiradas.", "The rarest character shows up once every 1,000,000 rolls.", "O personagem mais raro aparece 1 vez a cada 1.000.000 de rolagens." }')
sale(f,s)
print('listo 2')
