-- API de cliente. Una sesión por cliente. iniciar/auto devuelven la misma sesión.
-- Uso con el modelo en ReplicatedStorage
-- local s=require(game.ReplicatedStorage.VfxGolpes.Sesion).auto(2)
-- s:golpe("gancho", Color3.fromRGB(28,152,255), punto, Vector3.yAxis, 2, {y=0})
-- No decide daño, fuerzas, movimiento ni replicación.
local lib=script.Parent
local E=require(lib:WaitForChild("Energia"))
local R=require(lib:WaitForChild("EnergiaR"))(E)
local G=require(lib:WaitForChild("GolpesR"))(E)
local P=require(lib:WaitForChild("Pisoton"))(E,G)
local A=require(lib:WaitForChild("Arsenal"))(E,G)
local T=require(lib:WaitForChild("Trazos"))
local C=require(lib:WaitForChild("Carga"))
local S={}
S.__index=S
local actual
local nombres={"gancho","barrida","clavada","rafaga","taladro","corte","choque","bloqueo","pisoton","resaca","fauces","ruptura"}
local funcion={}
for _,nombre in nombres do funcion[nombre]=G[nombre] or P[nombre] or A[nombre] end
local function fijar(self,estado,n,total,detalle)
    self.estado=estado
    self.n=n or 0 self.total=total or 1 self.detalle=detalle
    if estado=="listo" then self.completo=true end
    if estado=="tinta" then self.laminas=true end
    if estado=="trazos" then self.sinRecursos=true end
    if estado=="parcial" then self.soloLaminas=true end
    E.nivel=self.completo and math.max(0,self.pedido) or 0
    if detalle then warn("[Fulgor] "..estado.."  "..tostring(detalle)) end
end
function S:calidad(n)
    self.pedido=2
    E.trazoEco=false
    E.nivel=self.completo and math.max(0,self.pedido) or 0
    if self.cargando or self.completo or self.sinRecursos or self.soloLaminas or self.pedido<0 then return end
    if self.laminas and self.pedido==0 then return end
    self.cargando=true
    task.defer(function()
        C.nivel=math.max(0,self.pedido)
        local ok,err=pcall(C.arma,E,lib:WaitForChild("Biblioteca",8),function(...) fijar(self,...) end)
        self.cargando=false
        if not ok then fijar(self,self.laminas and "parcial" or "trazos",0,1,err) end
        if self.laminas and self.pedido>0 and not self.completo and not self.soloLaminas then self:calidad(self.pedido) end
        E.nivel=self.completo and math.max(0,self.pedido) or 0
    end)
end
function S.iniciar(nivel)
    if actual then return actual end
    E.armar(lib:IsDescendantOf(workspace) and lib or workspace)
    E.nivel=0 E.sinImpacto=true
    actual=setmetatable({estado="inicio",T=T.new(E),orden=nombres,elementos=E,efectos=R,
        llamas={},laminas=false,completo=false,velocidad=1,sinRecursos=false,soloLaminas=false},S)
    lib.Destroying:Connect(function()
        if actual.autoConn then actual.autoConn:Disconnect() actual.autoConn=nil end
        if E.caja then E.caja:Destroy() end
        for _,p in E.PLA do p:Destroy() end
        table.clear(E.PLA)
        table.clear(E.HOJ)
    end)
    actual:calidad(nivel or 2)
    return actual
end
function S.auto(nivel)
    local s=S.iniciar(nivel)
    if not s.autoConn or not s.autoConn.Connected then
        s.autoConn=game:GetService("RunService").RenderStepped:Connect(function(dt) s:avanzar(dt*s.velocidad) end)
    end
    return s
end
function S:modo()
    if self.pedido<0 then return self.pedido end
    if not self.laminas then return -1 end
    return self.completo and self.pedido or 0
end
function S:info()
    if self.cargando then
        if self.estado=="pinceles" then return string.format("Volumen %02d/39",self.n) end
        return "HD · "..tostring(math.min(3,self.n or 0)).."/3"
    end
    if self.sinRecursos then return "HD bloqueado" end
    return self.completo and "HD 3D" or E.vinculado and "HD PNG" or "HD"
end
function S:golpe(id,color,p,d,k,o)
    if type(id)=="number" then id=nombres[id] end
    if not funcion[id] or typeof(p)~="Vector3" or typeof(d)~="Vector3" then return false end
    if d.Magnitude<.0001 then d=-Vector3.zAxis else d=d.Unit end
    k=math.clamp(math.floor(k or 2),1,3)
    o=o and table.clone(o) or {}
    if o.e then o.e=math.clamp(o.e,.16,2.2) end
    local c=E.paleta(color:ToHex(),color)
    if not self.laminas then return false end
    E.nivel=self.completo and 2 or 0
    funcion[id](c,p,d,k,o)
    local spec=table.clone(o) spec.hd=true
    self.T:dispara(id,E.PAL[c],p,d,G.ayudas.talla(p,k,o.e),k,spec)
    return true
end
function S:aura(color,estado,opciones)
    local c=E.paleta(color:ToHex(),color)
    if not self.laminas then return function()end end
    return R.aura(c,estado,opciones)
end
function S:limpiar()
    E.quita() E.paso(.069)
    self.T:limpia()
    for x in self.llamas do x.pin:Destroy() end
    table.clear(self.llamas)
    for _,q in E.caja:GetDescendants() do if q:IsA("ParticleEmitter") then q:Clear() end end
end
function S:tiempo(v)
    if self.ritmo==v then return end
    self.ritmo=v
    for _,q in E.caja:GetDescendants() do if q:IsA("ParticleEmitter") then q.TimeScale=v end end
end
function S:avanzar(dt)
    if dt<=0 then return end
    local paso=math.min(.1,dt)
    if E.vivos>0 or E.pend then
        local frame=paso>.03334 and 2 or 1
        for _=1,frame do E.paso(paso/frame) end
    end
    for x in self.llamas do x:paso(paso) end
    if self.T.fuego or #self.T.cambios>0 or (self.T.visibles or 0)~=0 then self.T:paso(paso) end
end
return S
