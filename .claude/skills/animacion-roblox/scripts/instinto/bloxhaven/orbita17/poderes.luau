-- SEGUNDA PANTALLA: los poderes. Baja el telón un instante, la barra vuelve a empezar y a la derecha aparece el emblema de cada poder, que se va llenando de su color.
-- L: { { id, n = nombre, col } }. Devuelve avisa(i, u), con u de 0 a 1.
function M.poderes(ti, L_)
	if not z or not caja then return function() end end
	local NOC = C3(6, 9, 30); local ve = n("Frame", { Size = U2(1, 0, 1, 0), BackgroundColor3 = NOC, BackgroundTransparency = 1, BorderSizePixel = 0, ZIndex = 40 }, z)
	Es.tw(ve, .28, { BackgroundTransparency = 0 }); task.wait(.32)
	txt.Text = Es.MAY(ti); x0, meta = 0, 0; por.Text = "0%"; sub.Text = ""; sub.Visible = false
	-- con el título largo, lo que se está haciendo pasa al renglón de arriba
	local de = n("TextLabel", { Position = OF(0, -24), Size = OF(660, 22), BackgroundTransparency = 1, FontFace = Es.CU, TextSize = 16, TextColor3 = C3(206, 208, 236), Text = "", TextXAlignment = Enum.TextXAlignment.Left, TextTruncate = Enum.TextTruncate.AtEnd, ZIndex = 6 }, caja); sub = de; alza = 20
	local AN, SEP = 96, 12; local N = #L_; local fila = n("Frame", { Name = "Poderes", AnchorPoint = V2(1, 1), Position = U2(1, -40, 1, -46), Size = OF(N * AN + (N - 1) * SEP, 138), BackgroundTransparency = 1, ZIndex = 5 }, z)
	local V = {}
	for i, q in L_ do
		local c = n("Frame", { AnchorPoint = V2(.5, .5), Position = OF((i - 1) * (AN + SEP) + AN / 2, 69), Size = OF(AN, 138), BackgroundColor3 = NOC, BackgroundTransparency = .28, BorderSizePixel = 0, ZIndex = 6 }, fila); n("UICorner", { CornerRadius = UDim.new(0, 8) }, c); local e = n("UIScale", {}, c)
		local ha = Es.luz(c, "luz", { AnchorPoint = V2(.5, .5), Position = OF(AN / 2, 52), Size = OF(150, 150), ImageColor3 = q.col, ImageTransparency = 1, ZIndex = 6 })
		local function dib(padre, y, col, tr) local o = n("ImageLabel", { Position = OF(12, y), Size = OF(72, 72), BackgroundTransparency = 1, ScaleType = Enum.ScaleType.Fit, ImageColor3 = col, ImageTransparency = tr, ZIndex = 7 }, padre); Es.foto(o, "e_" .. q.id); return o end
		dib(c, 14, C3(40, 48, 92), .1) -- la silueta apagada
		local re = n("Frame", { AnchorPoint = V2(0, 1), Position = OF(0, 86), Size = OF(AN, 0), BackgroundTransparency = 1, ClipsDescendants = true, ZIndex = 8 }, c); local lu = dib(re, -72, C3(255, 255, 255), 0); lu.AnchorPoint = V2(0, 1); lu.Position = U2(0, 12, 1, 0); lu.ZIndex = 8
		n("TextLabel", { Position = OF(2, 92), Size = OF(AN - 4, 20), BackgroundTransparency = 1, FontFace = Es.NE, TextSize = 15, TextColor3 = C3(255, 255, 255), Text = q.n, TextScaled = false, ZIndex = 8 }, c)
		local pi = n("Frame", { Position = OF(12, 120), Size = OF(72, 5), BackgroundColor3 = C3(40, 48, 92), BorderSizePixel = 0, ZIndex = 7 }, c); local ll = n("Frame", { Size = U2(0, 0, 1, 0), BackgroundColor3 = q.col, BorderSizePixel = 0, ZIndex = 8 }, pi)
		V[i] = { c = c, e = e, ha = ha, re = re, ll = ll, u = 0, m = 0 }
	end
	vivo[#vivo + 1] = RS.RenderStepped:Connect(function(dt)
		dt = math.min(dt, .1); for _, v in V do
			if v.u < v.m then v.u = math.min(v.u + dt * math.max(.18, (v.m - v.u) * 3), v.m) end; v.re.Size = OF(AN, 72 * v.u); v.ll.Size = U2(v.u, 0, 1, 0)
			if v.u >= 1 and not v.t then v.t = os.clock() end; local q = v.t and math.min((os.clock() - v.t) / .5, 1) or 0; v.e.Scale = 1 + .07 * math.sin(q * math.pi); v.ha.ImageTransparency = v.t and .5 - .35 * math.sin(q * math.pi) or 1
		end
	end)
	Es.tw(ve, .4, { BackgroundTransparency = 1 }); task.delay(.5, function() ve:Destroy() end)
	return function(i, u) local v = V[i]; if v then v.m = math.max(v.m, math.clamp(u, 0, 1)) end end
end
