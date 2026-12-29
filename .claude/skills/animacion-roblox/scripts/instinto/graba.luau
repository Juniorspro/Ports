-- lune run ui3/graba.luau salida escena desde hasta(cuadros, sin incluir) fps base : reloj fijo + marca de cuadro para la cámara de afuera
local fs,rb,pr=require("@lune/fs"),require("@lune/roblox"),require("@lune/process")
local g=rb.deserializePlace(fs.readFile("ui3/i.rbxl")) local c=g:GetService("StarterPlayer").StarterPlayerScripts.Instinto local a=pr.args local s=c.Source
local function cam(x,y) local i,j=s:find(x,1,true) if not i then error("falta "..x) end s=s:sub(1,i-1)..y..s:sub(j+1) end
cam('local giro, mis = 0, nil',[[
local GM_=Instance.new("ScreenGui") GM_.Name="Marca" GM_.IgnoreGuiInset=true GM_.DisplayOrder=99999 GM_.ResetOnSpawn=false GM_.Parent=pg
local BM_={} for i=0,12 do local f=Instance.new("Frame") f.BorderSizePixel=0 f.Size=UDim2.fromOffset(12,10) f.Position=UDim2.new(0,i*12,1,-10) f.BackgroundColor3=Color3.new() f.ZIndex=99 f.Parent=GM_ BM_[i]=f end
local function marca(n) BM_[0].BackgroundColor3=Color3.new(1,0,0) for i=1,12 do BM_[i].BackgroundColor3=bit32.btest(n,bit32.lshift(1,i-1)) and Color3.new(1,1,1) or Color3.new() end end
local CU,HA,FPS,BASE=]]..a[3]..","..a[4]..","..a[5]..","..a[6]..[[ local vez,calent,fin,tc=0,true,false,nil local DE=CU local dob=false local COR={} for _,q in {1.77,2.93,6.6,8.93,14,16.38,19.45,20.5,21.66,32.04,34.88,38,39.5,41.62,52.15,.48,2.65,5.42,7,7.5,8.38,8.51,9.64,12.3,13.77,14.88,15.27,15.63,16.35,17.9,20.86,21.45,22.34,24.58,25.5,26.38,27,27.38} do COR[math.ceil(q*FPS-.001)-1]=true COR[math.ceil(q*FPS-.001)]=true end
local function reloj()
	if calent then tc=tc or os.clock() vez+=1 if os.clock()-tc>12 and vez>16 then calent=false vez=0 warn("CINE LISTO") tc=os.clock() end return (DE+(vez//2*37)%math.max(1,HA-DE))/FPS end
	if tc and os.clock()-tc<2.5 then return DE/FPS end
	vez+=1 if vez<3 then return DE/FPS end
	if dob then dob=false marca(BASE+CU) return CU/FPS end
	if vez>3 then CU+=1 end if CU>=HA then CU=HA-1 if not fin then fin=true warn("CINE FIN") end return CU/FPS end
	if COR[CU] then dob=true else marca(BASE+CU) end
	return CU/FPS
end
local giro, mis = 0, nil]])
cam('local q = ahora()','local q = reloj() bS.Visible = false giro = q * .035 + (if esc == "despertar" then math.max(0, q - 2.93) * .125 else 1.2) for i = 1, 4 do S.cielo[i].CFrame = CF(0, -30, 0) * CFrame.Angles(0, giro, 0) * S.cielo[i]:GetAttribute("rel") end franja[1].Size = U2(1, .0966) franja[2].Size = U2(1, .0797)')
cam('if q >= E.FIN[esc] and','if false and')
cam('		Son.paso(q)','		S.cam.FieldOfView = math.deg(2 * math.atan(math.tan(math.rad(S.cam.FieldOfView) / 2) * 1180 / 1080))')
cam('	Son.escena(n)','') cam('	Son.iniciar(script)','') cam('Son.calla()','')
cam('script:SetAttribute("Listo", true)','script:SetAttribute("Listo", true) task.wait(1) despierto = true lanza("'..a[2]..'") warn("UI esc", esc)')
c.Source=s fs.writeFile(a[1],rb.serializePlace(g)) print("ok")
