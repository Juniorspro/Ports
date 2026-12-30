--!optimize 2
-- Caida.luau · lo que se quiebra tiene PESO. Un árbol o un poste vuelca sobre su base: tarda en arrancar, acelera solo, golpea, rebota apenas y queda.
--   local c = Caida.vuelca(modelo, baseCFrame, direccion, { alto = 18, empuje = .6 })   ·   c:paso(dt) → true mientras se mueve   ·   c.alTocar = function(punta) polvo end
--   Caida.arco(p0, p1, T, t, g)   posición de algo que se tira o se suelta en p0 y llega a p1 en T segundos
local C = {} C.__index = C
local V = Vector3.new
function C.vuelca(m: PVInstance, base: CFrame, d: Vector3, o: any?)
	o = o or {} local h = V(d.X, 0, d.Z) h = if h.Magnitude > .01 then h.Unit else V(0, 0, -1)
	return setmetatable({ m = m, base = base, rel = base:ToObjectSpace(m:GetPivot()), eje = V(0, 1, 0):Cross(h).Unit, d = h, a = .02, w = o.empuje or .5, H = o.alto or 14, tope = math.rad(o.tope or 88), n = 0, t = 0 }, C)
end
function C:paso(dt: number): boolean
	if self.fin then return false end self.t += dt
	-- un palo que vuelca sobre su base: α = 3g·sen(a) / 2H, con g = 196,2 / 2 para que se vea pesado sin ser lento
	self.w += 1.5 * 98 * math.sin(self.a) / self.H * dt self.a += self.w * dt
	if self.a >= self.tope then
		self.a = self.tope self.n += 1 if self.n == 1 and self.alTocar then self.alTocar(self.base.Position + self.d * self.H) end
		if self.n > 2 or self.w < .4 then self.fin = true else self.w *= -.16 end
	end
	local p = self.base.Position
	self.m:PivotTo((CFrame.new(p) * CFrame.fromAxisAngle(self.eje, self.a) * CFrame.new(-p)) * self.base * self.rel)
	return not self.fin
end
function C.arco(a: Vector3, b: Vector3, T: number, t: number, g: number?): Vector3
	g = g or 98 t = math.clamp(t, 0, T) local u = t / T local p = a:Lerp(b, u)
	return p + V(0, .5 * (g :: number) * t * (T - t), 0) -- sale y llega justo; el pico está en el medio
end
return C
