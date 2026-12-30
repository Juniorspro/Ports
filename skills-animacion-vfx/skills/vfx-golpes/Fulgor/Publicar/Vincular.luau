-- FULGOR 4.1. Ejecutar en la barra de comandos del editor con Play detenido.
-- No publica ni descarga nada. Sólo vincula imágenes ya importadas en este lugar.
-- Si no usás objetos en el editor, podés pegar los ID DE IMAGEN entre comillas.
local ids={
    Arista_Tinta="",   Arista_Brillo="",
    Trueno_Tinta="",   Trueno_Brillo="",
    Vaho_Tinta="",     Vaho_Brillo="",
    Tizon_Tinta="",    Tizon_Brillo="",
    Pleamar_Tinta="",  Pleamar_Brillo="",
    Ceniza_Tinta="",   Ceniza_Brillo="",
    Chorro_Tinta="",   Chorro_Brillo="",
    uno_Tinta="",      uno_Brillo="",
    dos_Tinta="",      dos_Brillo="",
    golpes_Tinta="",   golpes_Brillo="",
}
local function vincular(banco,raices,datos,historial)
    assert(banco and banco:FindFirstChild("Tintas") and banco:FindFirstChild("Marea"),"Abrí Fulgor 4 HD o Fulgor 4 PNG. La versión Nativa funciona sin imágenes.")
    local tintas=banco.Tintas
    local atlas=banco:FindFirstChild("Biblioteca") and banco.Biblioteca:FindFirstChild("Laminas")
    local claves,lista,leidos={},{},{}
    for _,nombre in {"Arista","Trueno","Vaho","Tizon","Pleamar","Ceniza","Chorro","uno","dos","golpes"} do
        local externa=nombre=="uno" or nombre=="dos" or nombre=="golpes"
        local hoja=(externa and atlas and atlas:FindFirstChild(nombre)) or tintas:FindFirstChild(nombre)
        assert(hoja or externa,"Falta la hoja "..nombre)
        if not hoja then continue end
        for _,capa in {"Tinta","Brillo"} do
            local nombreImagen=nombre.."_"..capa
            local paso={hoja=hoja,atributo=capa.."Id",nombre=nombreImagen,grupo=externa and 2 or 1}
            paso.antes=hoja:GetAttribute(paso.atributo)
            claves[nombreImagen:lower():gsub("_","")]=paso
            table.insert(lista,paso)
        end
    end
    local function normal(s)
        local n=s:lower():gsub("%.png$",""):gsub("[ _%-]","")
        return claves[n]
    end
    local function sumar(k,ruta)
        if not k or ruta==nil or ruta=="" then return end
        local s=tostring(ruta):gsub("%s+","")
        local i=s:match("^([1-9]%d*)$") or s:match("^rbxassetid://([1-9]%d*)$")
            or s:match("^https?://www%.roblox%.com/asset/?%?id=([1-9]%d*)$")
            or s:match("^https?://assetdelivery%.roblox%.com/v1/asset/?%?id=([1-9]%d*)$")
        assert(i and #i<=20,"ID inválido para "..k.nombre..". Usá sólo el número de la imagen.")
        assert(not k.id or k.id==i,"Hay dos imágenes distintas con nombre "..k.nombre)
        assert(not leidos[i] or leidos[i]==k.nombre,"Se repite el mismo ID de imagen para "..k.nombre.." y "..tostring(leidos[i]))
        k.id=i
        leidos[i]=k.nombre
    end
    local function leer(x)
        local k=normal(x.Name)
        if not k then return end
        if x:IsA("Decal") or x:IsA("Texture") then sumar(k,x.Texture)
        elseif x:IsA("ImageLabel") or x:IsA("ImageButton") then sumar(k,x.Image)
        elseif x:IsA("StringValue") then sumar(k,x.Value) end
    end
    for _,x in raices do
        leer(x)
        for _,d in x:GetDescendants() do leer(d) end
    end
    for n,v in datos do sumar(normal(n),v) end
    local grupos={}
    for _,k in lista do if k.id then grupos[k.grupo]=true end end
    assert(grupos[1] or grupos[2],"Usá los nombres originales de los PNG. Seleccioná las imágenes o completá la tabla de ID.")
    local pendientes={}
    for _,p in lista do if grupos[p.grupo] then table.insert(pendientes,p) end end
    lista=pendientes
    local faltan={}
    for _,k in lista do
        if not k.id then sumar(k,k.antes) end
        if not k.id then table.insert(faltan,k.nombre) end
    end
    assert(#faltan==0,"Faltan imágenes. No se aplicaron cambios. "..table.concat(faltan,", "))
    local grabacion=nil
    if historial then pcall(function()grabacion=historial:TryBeginRecording("FulgorVincular","Vincular imágenes Fulgor") end) end
    local ok,err=pcall(function()
        for _,k in lista do k.hoja:SetAttribute(k.atributo,k.id) end
        for _,k in lista do assert(k.hoja:GetAttribute(k.atributo)==k.id,k.nombre) end
    end)
    if not ok then
        for _,k in lista do pcall(function() k.hoja:SetAttribute(k.atributo,k.antes) end) end
    end
    if grabacion then
        historial:FinishRecording(grabacion,ok and Enum.FinishRecordingOperation.Commit or Enum.FinishRecordingOperation.Cancel)
    end
    assert(ok,err)
    print("Fulgor · "..#lista.." imágenes vinculadas en "..banco:GetFullName()..". Guardá y probá en Play.")
    return #lista
end

-- EJECUTAR
assert(not game:GetService("RunService"):IsRunning(),"Detené Play antes de vincular.")
local rep=game:GetService("ReplicatedStorage")
local elegido=rep:FindFirstChild("VfxGolpes")
local raices={}
local seleccion={}
pcall(function() seleccion=game:GetService("Selection"):Get() end)
local especiales={}
for _,x in seleccion do
    local componente=x:FindFirstChild("Animar")
    local banco=(componente and componente:FindFirstChild("VfxGolpes")) or (x:FindFirstChild("Tintas") and x:FindFirstChild("Marea") and x)
    if banco then table.insert(especiales,banco) else table.insert(raices,x) end
end
assert(#especiales<2,"Seleccioná un solo banco a la vez.")
elegido=especiales[1] or elegido
for _,d in {workspace,rep} do
    local carpeta=d:FindFirstChild("FulgorPNG")
    if carpeta then table.insert(raices,carpeta) end
end
vincular(elegido,raices,ids,game:GetService("ChangeHistoryService"))
