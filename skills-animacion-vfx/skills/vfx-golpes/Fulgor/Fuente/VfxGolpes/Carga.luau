--!native
--!optimize 2
-- Cargador local de Fulgor. El formato de pincel y las dos curvas pertenecen
-- a vfx-golpes. Cada pincel se descomprime por separado, sin módulos de datos.
local M={nivel=2}
local AS=game:GetService("AssetService")
local Z
local V=Vector3.new
local u8,u16,rf,w32=buffer.readu8,buffer.readu16,buffer.readf32,buffer.writeu32
local vivos={}
local vivosAuras={}
local marca=os.clock()
local function respira()
    if os.clock()-marca>.004 then task.wait() marca=os.clock() end
end
local function datos(obj)
    Z=Z or game:GetService("EncodingService")
    local texto=table.create(#obj:GetChildren())
    for _,trozo in obj:GetChildren() do texto[tonumber(trozo.Name)]=trozo.Value end
    local paquete=Z:Base64Decode(buffer.fromstring(table.concat(texto)))
    local raw=Z:DecompressBuffer(paquete,Enum.CompressionAlgorithm.Zstd)
    assert(buffer.len(raw)==obj:GetAttribute("Bytes"),"Paquete incompleto")
    return raw
end
local function curva(X,Y)
    local t={}
    local j=1
    for i=0,255 do
        while j<#X-1 and i>X[j+1] do j+=1 end
        t[i]=math.round(Y[j]+(Y[j+1]-Y[j])*(i-X[j])/(X[j+1]-X[j]))
    end
    return t
end
local GR=curva({0,15,30,45,60,75,90,105,120,135,150,255},{140,157,175,189,203,215,226,237,247,252,255,255})
local NU=curva({0,135,150,165,180,195,210,225,240,248,251,253,254,255},{0,0,6,19,36,60,85,114,164,200,208,217,226,245})
for a=0,255 do GR[a]=a*16777216+GR[a]*65793 NU[a]=16777215+NU[a]*16777216 end
local function fijar(obj,auras)
    local original=Content.fromObject(obj)
    local ok,result,contenido=pcall(function() return AS:CreateDataModelContentAsync(original) end)
    if ok then marca=os.clock() end
    if ok and contenido and result==Enum.CreateContentResult.Success then
        obj:Destroy()
        return contenido
    end
    table.insert(auras and vivosAuras or vivos,obj)
    return original
end
local function imagen(p,w,auras)
    local dim=Vector2.new(w,w)
    local img=assert(AS:CreateEditableImage({Size=dim}),"Sin memoria para las láminas")
    img:WritePixelsBuffer(Vector2.zero,dim,p)
    return fijar(img,auras)
end
local function lamina(obj,div)
    local b=datos(obj)
    assert(buffer.len(b)==1048576)
    local w=1024//div
    local c,n=buffer.create(w*w*4),buffer.create(w*w*4)
    for y=0,w-1 do
        if div==1 then
            for i=y*w,(y+1)*w-1 do
                local a=u8(b,i)
                w32(c,i*4,GR[a]) w32(n,i*4,NU[a])
            end
        else
            for x=0,w-1 do
                local i=y*2048+x*2
                local a=(u8(b,i)+u8(b,i+1)+u8(b,i+1024)+u8(b,i+1025)+2)//4
                local o=(y*w+x)*4
                w32(c,o,GR[a]) w32(n,o,NU[a])
            end
        end
        if y%16==15 then respira() end
    end
    return {c=imagen(c,w),n=imagen(n,w)}
end
local function pincel(obj)
    local b=datos(obj)
    local ln=u8(b,2)
    assert(u16(b,0)==1 and buffer.readstring(b,3,ln)==obj.Name)
    local o=3+ln
    local nv,nf=u16(b,o),u16(b,o+2)
    o+=4
    local lo,hi=V(rf(b,o),rf(b,o+4),rf(b,o+8)),V(rf(b,o+12),rf(b,o+16),rf(b,o+20))
    local op=o+24
    local d=hi-lo
    local ot,oc=op+nv*6,op+nv*7
    assert(buffer.len(b)==oc+nf*6)
    local e=assert(AS:CreateEditableMesh(),"Presupuesto de mallas agotado")
    local I,K,T=table.create(nv),table.create(nv),{}
    local N=e:AddNormal(Vector3.yAxis)
    local normales={N,N,N}
    local x,y,z=0,0,0
    for i=0,nv-1 do
        x=(x+u8(b,op+i)+u8(b,op+nv+i)*256)%65536
        y=(y+u8(b,op+nv*2+i)+u8(b,op+nv*3+i)*256)%65536
        z=(z+u8(b,op+nv*4+i)+u8(b,op+nv*5+i)*256)%65536
        I[i+1]=e:AddVertex(V(x/4095-.5,y/4095-.5,z/4095-.5)*d)
        local t=u8(b,ot+i)
        if not T[t] then
            local g=.45+.55*t/255
            T[t]=e:AddColor(Color3.new(g,g,g),1)
        end
        K[i+1]=T[t]
        if i%220==219 then respira() end
    end
    local a=0
    local q=table.create(3)
    for i=0,nf*3-1 do
        a=(a+u8(b,oc+i)+u8(b,oc+nf*3+i)*256)%65536
        q[i%3+1]=a+1
        if i%3==2 then
            local f=e:AddTriangle(I[q[1]],I[q[2]],I[q[3]])
            e:SetFaceNormals(f,normales)
            e:SetFaceColors(f,{K[q[1]],K[q[2]],K[q[3]]})
        end
        if i%660==659 then respira() end
    end
    local p=AS:CreateMeshPartAsync(fijar(e),{CollisionFidelity=Enum.CollisionFidelity.Box, RenderFidelity=Enum.RenderFidelity.Precise})
    marca=os.clock()
    p:SetAttribute("c",(lo+hi)*.5)
    p.Name=obj.Name
    pcall(function() p.DoubleSided=true end)
    p.Anchored=true
    p.CanCollide=false
    p.CanQuery=false
    p.CanTouch=false
    p.CastShadow=false
    return p
end
-- Una hoja es válida sólo cuando se cargaron tanto la tinta como el brillo.
-- Si el creador vinculó PNG, la carga es asíncrona y el dibujo nativo continúa visible.
local function leer(folder,k)
    local s=tostring(folder:GetAttribute(k) or "")
    local id=s:match("^([1-9]%d*)$") or s:match("^rbxassetid://([1-9]%d*)$")
    if id then return "rbxassetid://"..id end
    return nil
end
function M.cargadas(map,nombres)
    local urls,par,resultado={},{},{}
    for _,nombre in nombres do
        local folder=map:FindFirstChild(nombre)
        if folder then
            local x=leer(folder,"TintaId")
            local y=leer(folder,"BrilloId")
            if not (x and y and x~=y) then continue end
            par[nombre]={x,y}
            table.insert(urls,x) table.insert(urls,y)
        end
    end
    if #urls==0 then return resultado,0,0 end
    local marcas={}
    local termina=false
    task.spawn(function()
        local ok,err=pcall(function()
            game:GetService("ContentProvider"):PreloadAsync(urls,function(uri,estado)
                if estado==Enum.AssetFetchStatus.Success then
                    local id=uri:match("rbxassetid://(%d+)") or uri:match("[?&]id=(%d+)")
                    if id then marcas["rbxassetid://"..id]=true end
                    marcas[uri]=true
                end
            end)
        end)
        if not ok then warn("[Fulgor 4] PNG · "..tostring(err)) end
        termina=true
    end)
    local reloj=time()
    repeat if termina or not map.Parent then break end task.wait() until time()-reloj>8
    local ok=0
    for nombre,pares in par do
        local x,y=pares[1],pares[2]
        if marcas[x] and marcas[y] then
            resultado[nombre]={c=Content.fromUri(x),n=Content.fromUri(y),div=1,publicada=true}
            ok+=1
        else
            warn("[Fulgor 4] Revisá los permisos y los dos ID de imagen de "..nombre)
        end
    end
    return resultado,ok,#urls/2
end
function M.motivo(err)
    local str=string.lower(tostring(err))
    if str:find("memory",1,true) or str:find("memoria",1,true) or str:find("budget",1,true) then return "memoria" end
    if str:find("allow",1,true) or str:find("permission",1,true) or str:find("unauthor",1,true)
        or str:find("security",1,true) or str:find("not enabled",1,true) or str:find("disabled",1,true)
        or str:find("permis",1,true) or str:find("no access",1,true) then return "permiso" end
    return "api"
end

function M.arma(E,lib,notify)
    local aviso=notify or function()end
    E.nivel=0
    local atlas=lib:GetAttribute("SoloAuras") and {"uno","dos"} or {"uno","dos","golpes"}
    if not E.HOJ[atlas[#atlas]] then
        local banco=lib:WaitForChild("Laminas",6)
        if not banco then aviso("trazos",0,3,"Faltan las láminas") return false end
        local ok,externas,n=pcall(M.cargadas,banco,atlas)
        if ok and n==#atlas then
            E.div=1
            for nombre,d in externas do E.HOJ[nombre]=d end
            E.vinculado=true
        elseif lib:GetAttribute("SoloPNG") then
            aviso("trazos",0,3,"Esperando PNG de los golpes")
            return false
        end
    end
    if not E.HOJ[atlas[#atlas]] then
        for div=1,1 do
            local hechas={}
            local listo,err=pcall(function()
                for i,n in atlas do
                    hechas[n]=lamina(lib.Laminas[n],div)
                    aviso("laminas",i,#atlas)
                    respira()
                end
            end)
            if listo then
                E.div=div
                for n,d in hechas do E.HOJ[n]=d end
                break
            end
            for _,x in vivos do x:Destroy() end
            table.clear(vivos)
            aviso("trazos",0,3,tostring(err)) return false
        end
    end
    aviso("tinta",#atlas,#atlas)
    if E.vinculado or lib:GetAttribute("SoloPNG") then
        aviso("parcial",#atlas,#atlas)
        return true
    end
    if M.nivel<1 then return true end
    local todo=lib.Pinceles:GetChildren()
    table.sort(todo,function(a,b) return a.Name<b.Name end)
    for i,obj in todo do
        if not E.PLA[obj.Name] then
            local ok,p=pcall(pincel,obj)
            if not ok then
                aviso("parcial",i-1,#todo,tostring(p))
                return true
            end
            E.PLA[obj.Name]=p
        end
        aviso("pinceles",i,#todo)
        respira()
    end
    E.nivel=M.nivel
    aviso("listo",#todo,#todo)
    return true
end
M.bruto=datos
function M.imagen(p,w)return imagen(p,w,true) end
function M.liberar()
    for _,x in vivosAuras do x:Destroy() end
    table.clear(vivosAuras)
    for _,x in vivos do x:Destroy() end
    table.clear(vivos)
end
function M.limite() return #vivosAuras end
function M.reponer(idx)
    for i=#vivosAuras,idx+1,-1 do vivosAuras[i]:Destroy() vivosAuras[i]=nil end
end
return M
