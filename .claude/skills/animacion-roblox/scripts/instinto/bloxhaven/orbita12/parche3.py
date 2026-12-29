exec(open('o12/parche2.py').read().split('I={k:v[0]')[0])
f='ReplicatedFirst__Portada'; s=lee2(f)
s=cam(s,s.split('\n')[0],'-- PORTADA: pantalla de carga. Ilustraciones del juego a pantalla entera que se acercan despacio y se van pasando, el logo y abajo a la izquierda una sola barra entera, lisa y plana, con el consejo del momento. Corre desde ReplicatedFirst, así aparece apenas se entra; el juego después la maneja con pon / cierra / permiso / fallo.')
i=s.index('	-- energía viva arriba del fondo pintado'); j=s.index('	local som = n("Frame", { AnchorPoint = V2(0, 1)')
s=s[:i]+'''	-- brasas turquesa que suben por delante de la ilustración
	local mo = {}; for i = 1, 34 do local q = az:NextNumber(); mo[i] = { f = Es.luz(H, "luz", { AnchorPoint = V2(.5, .5), Size = OF(5 + q * q * 18, 5 + q * q * 18), ImageColor3 = i % 4 == 0 and C3(170, 140, 255) or i % 3 == 0 and C3(236, 250, 255) or TUR, ImageTransparency = 1, ZIndex = 4 }), x = az:NextNumber(), y = az:NextNumber(), v = .03 + .07 * az:NextNumber(), k = .35 + .6 * az:NextNumber(), s = 2 + 4 * az:NextNumber(), a = az:NextNumber() * 6.3 } end
	local lat = n("Frame", { Size = U2(.62, 0, 1, 0), BackgroundColor3 = NOC, BorderSizePixel = 0, ZIndex = 3 }, H); n("UIGradient", { Transparency = seg({ 0, .28 }, { .5, .72 }, { 1, 1 }) }, lat)
'''+s[j:]
s=cam(s,'{ 0, 1 }, { .45, .55 }, { 1, .12 }','{ 0, 1 }, { .5, .5 }, { 1, .04 }')
s=cam(s,'Size = OF(690, 335) }, H); local tL, tF; local fm = {}','Size = OF(430, 208) }, H); local tL; local sl = {} -- sl: las ilustraciones que ya llegaron')
i=s.index('if Rec then Rec.trae({ Rec.uno("CargaArte:nebu0")'); j=s.index(' end)\n		if not ok then warn("CARGA sin dibujo',i)
s=s[:i]+'''for k = 1, 5 do local ua, ub = Content.fromUri("rbxassetid://" .. Es.IM["c_" .. k .. "a"]), Content.fromUri("rbxassetid://" .. Es.IM["c_" .. k .. "b"]); if Rec then task.spawn(Rec.trae, { ua, ub }, nil, true); if k == 1 then task.spawn(function() for _, pre in { "p_", "w_", "i_", "e_", "f_" } do Rec.trae(Es.uris(pre), nil, true) end end) end end; if not (g and g.Parent) then return end; local f = n("Frame", { AnchorPoint = V2(.5, .5), Position = U2(.5, 0, .5, 0), Size = U2(1, 0, 1, 0), BackgroundTransparency = 1, Visible = false, ZIndex = 1 }, fdo); local a = n("ImageLabel", { Size = U2(.5, 1, 1, 0), BackgroundTransparency = 1, ImageTransparency = 1, ImageContent = ua }, f); local b = n("ImageLabel", { Position = U2(.5, 0, 0, 0), Size = U2(.5, 0, 1, 0), BackgroundTransparency = 1, ImageTransparency = 1, ImageContent = ub }, f); sl[#sl + 1] = { f = f, a = a, b = b, v = 0, t = 0, dx = k % 2 == 0 and -1 or 1 } end'''+s[j:]
s=cam(s,'local t0, ic, tc = os.clock(), 0, -9;','local cual, tS = 1, 0; local t0, ic, tc = os.clock(), 0, -9;')
i=s.index('		dt = math.min(dt, .1); local t = os.clock() - t0; local ff'); j=s.index('		local u = (t % 2.6) / 2.6; ro.Rotation')
s=s[:i]+'''		dt = math.min(dt, .1); local t = os.clock() - t0; local ff = fin and sua((os.clock() - fin) / .55) or 0; local h = math.max(A, W / 1.777); fdo.Size = OF(h * 1.777, h); fdo.Position = OF(W / 2, A / 2 + (h - A) * .12)
		if #sl > 0 and sl[cual] and (sl[cual].a.IsLoaded and sl[cual].b.IsLoaded or t > 9) then tS += dt end; if tS > 5.2 then local k = cual % #sl + 1; if k ~= cual then cual = k; sl[k].t = 0; tS = 0 end end -- se pasa a la próxima sólo si ya llegó
		for i, q in sl do q.v = math.clamp(q.v + (i == cual and tS > 0 and 1 or -1) * dt / .9, 0, 1); local on = q.v > 0 or i == cual; q.f.Visible = on; if on then q.t += dt; local k = 1.05 + .11 * (1 - math.exp(-q.t / 9)) + .10 * ff; q.f.Size = U2(k, 0, k, 0); q.f.Position = U2(.5 + q.dx * .012 * (q.t / 6 - .5), 0, .5, 0); q.f.ZIndex = i == cual and 2 or 1; local tr = 1 - sua(q.v); q.a.ImageTransparency = tr; q.b.ImageTransparency = tr end end
		local cx, cy = BX + 158, A - 46 - 172 - 112
		for _, q in mo do q.y -= dt * q.v; q.x += dt * .012 * math.sin(t * .8 + q.a); if q.y < -.03 then q.y = 1.03; q.x = az:NextNumber() end; q.f.Position = OF(q.x * W, q.y * A); q.f.ImageTransparency = 1 - q.k * math.clamp(q.y * 3, 0, 1) * (.65 + .35 * math.sin(t * q.s + q.a)) * math.min(1, t) end
'''+s[j:]
s=cam(s,'logo.Size = OF(690 * s, 335 * s);','logo.Size = OF(430 * s, 208 * s);')
sale(f,s); print('listo 3')
