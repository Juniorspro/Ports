--!optimize 2
-- Camara.luau · golpe, paredes, cortes y orden de las sacudidas. Una sola función escribe la cámara por cuadro.
--   Camara.golpe(fuerza, direccion)          fuerza .25 toque · .5 golpe · 1 remate. Empuja HACIA donde va el golpe y vuelve pasándose una vez
--   cam.CFrame, cam.FieldOfView = Camara.paso(base, fov, foco, dt, { ignora = {...} })
--   Camara.toma(tomas, t)                    lista de tomas { t0, t1, de = CFrame, a = CFrame, fov0, fov1, foco? }: cortes secos entre tomas, deriva adentro de cada una
local C = { golpes = {}, seguro = true }
local V = Vector3.new
function C.golpe(f: number, d: Vector3?) table.insert(C.golpes, { t = 0, f = f, d = (d and d.Magnitude > .01) and d.Unit or V(0, -1, 0), s = math.random() * 100 }) if #C.golpes > 4 then table.remove(C.golpes, 1) end end
function C.sacude(cf: CFrame, dt: number, tope: number?): (CFrame, number)
	local o, g, z = V(0, 0, 0), 0, 0
	for i = #C.golpes, 1, -1 do
		local q = C.golpes[i] q.t += dt local u = q.t / (.22 + .2 * q.f)
		if u >= 1 then table.remove(C.golpes, i) else
			local e = math.exp(-5 * u) * math.cos(u * 11) * q.f -- un envión y una vuelta, no un temblor
			o += q.d * e * .9 g += math.noise(q.s, q.t * 14) * (1 - u) ^ 2 * q.f * 2.2 z += (1 - u) ^ 3 * q.f * 5
		end
	end
	local m = tope or 1.2 if o.Magnitude > m then o = o.Unit * m end
	return CFrame.new(o) * cf * CFrame.Angles(0, 0, math.rad(g)), -z
end
-- la cámara no se mete en paredes: se acerca YA y se aleja despacio
local dist = 1
function C.libre(foco: Vector3, cf: CFrame, dt: number, ignora: { Instance }?): CFrame
	local p = RaycastParams.new() p.FilterType = Enum.RaycastFilterType.Exclude p.FilterDescendantsInstances = ignora or {} p.RespectCanCollide = true
	local v = cf.Position - foco if v.Magnitude < .1 then return cf end
	local r = workspace:Spherecast(foco, .35, v, p) local q = if r then math.max(.12, r.Distance / v.Magnitude) else 1
	dist = if q < dist then q else dist + (q - dist) * (1 - math.exp(-4 * dt))
	return cf.Rotation + foco + v * dist
end
function C.paso(base: CFrame, fov: number, foco: Vector3?, dt: number, o: any?): (CFrame, number)
	local c, z = C.sacude(base, dt) if foco then c = C.libre(foco, c, dt, o and o.ignora) end
	return c, fov + z
end
function C.toma(T, t: number): (CFrame?, number?, number?)
	for i, q in T do if t >= q.t0 and t < q.t1 then
		local u = (t - q.t0) / (q.t1 - q.t0) if q.suave ~= false then u = u * u * (3 - 2 * u) end
		local c = q.de:Lerp(q.a or q.de, u) if q.foco then c = CFrame.lookAt(c.Position, if type(q.foco) == "function" then q.foco(t) else q.foco) end
		return c, (q.fov0 or 60) + ((q.fov1 or q.fov0 or 60) - (q.fov0 or 60)) * u, i
	end end
	return nil, nil, nil
end
return C
