--!optimize 2
-- Sonidos. Si hay un ID en «AudioDespertar» o «AudioUlti» manda esa pista; si no, suena con la biblioteca pública de Roblox.
local M={}
M.s={
 flauta={1846567168,0.78,0.247},
 silbato={9117265660,0.1,0.166},
 rafaga={9114158497,0.02,1.905},
 rugido={9114428740,0.2,0.929},
 cano={9116763728,0,1.671},
 cano2={9116764385,0,1.264},
 mano={9117969687,0.006,0.926},
 hondo={9125484367,0.008,0.717},
 sub={1837830050,0,0.753},
 latido={1839090417,0.3,0.624},
 pecho={9113523399,0.066,0.506},
 aire1={9126229280,0.107,0.65},
 aire2={9126229409,0.141,0.645},
 aire3={9126229927,0.225,0.6},
 cuerpo1={9113524237,0.015,1.051},
 cuerpo2={9113523681,0.056,0.821},
 cuerpo3={9113524447,0.143,0.821},
 bolsa={9117969420,0.021,1.045},
 filo1={9119747138,0.043,0.382},
 filo2={9113224751,0.065,0.335},
 roca={9118617342,0.04,0.638},
 roca2={9125869505,0,1.041},
 tierra={9118688006,0,1.309},
 caida={9113469292,0.271,0.743},
 golpetazo={9125402735,0,0.919},
 desenvaina={9119747270,0.144,0.611},
 bip={9117060548,0.05,1.812},
 cadena1={9113763639,0.074,0.446},
 cadena2={9113760085,0,0.709},
 cadena3={9113760225,0.023,0.811},
 grillo={9116460113,0.002,0.653},
 fuego1={9117986652,0.235,0.391},
 fuego2={9117985933,0.276,0.634},
 fuego3={9117987278,0.342,0.57},
 rama={9113581977,0.231,1.251},
 vidrio={9114031948,0.451,0.772},
 madera={9120801590,0,0.732},
}
-- segundo, sonido, volumen, velocidad al empezar y al terminar, segundos (0 = entero)
M.despertar={
 {0.77,"latido",1,1,1,0},
 {1.3,"pecho",1,0.8,0.8,0},
 {1.8,"hondo",0.8,0.6,0.6,2.2},
 {2.08,"filo2",0.9,1.5,1.4,0.6},
 {2.24,"hondo",0.7,1.1,2,0.7},
 {2.9,"rugido",1.3,0.8,0.6,4},
 {2.93,"cano",1.4,0.55,0.5,2.5},
 {2.95,"golpetazo",1.4,0.6,0.55,2.4},
 {2.95,"rafaga",1.2,0.7,0.5,3.6},
 {3.1,"roca2",1.1,0.6,0.55,3},
 {3.6,"fuego2",1.3,0.6,0.55,3.2},
 {4.4,"hondo",1.2,0.55,0.5,2.4},
 {4.75,"golpetazo",1.3,0.5,0.45,1.9},
 {4.78,"rafaga",1.1,0.7,0.55,1.8},
 {5.2,"rafaga",0.8,0.6,0.5,1.8},
 {6.6,"rafaga",1.1,0.9,0.7,2.4},
 {7.3,"roca",1.3,0.8,0.7,1.2},
 {8.0,"aire2",1.2,0.7,0.6,1},
 {8.93,"flauta",0.35,0.7,0.5,2},
 {9.2,"hondo",0.6,0.45,0.45,4},
 {11.2,"roca",0.5,0.6,0.6,1.4},
 {12.2,"roca",0.6,0.55,0.5,1.6},
 {12.9,"cuerpo2",0.5,0.5,0.5,1},
 {14.0,"rafaga",1.2,0.95,0.7,2.4},
 {14.6,"aire1",1,0.7,0.6,1.2},
 {15.5,"rugido",0.6,0.7,0.6,1.2},
 {16.4,"hondo",0.9,0.5,0.5,3},
 {16.9,"pecho",0.9,0.7,0.7,0},
 {17.9,"pecho",0.9,0.72,0.72,0},
 {18.9,"pecho",1,0.75,0.75,0},
 {19.5,"rafaga",0.8,0.8,0.7,2.2},
 {21.7,"hondo",0.5,0.42,0.42,5},
 {22.4,"latido",1,0.8,0.8,0},
 {24.45,"bip",0.12,2.6,2.2,0.4},
 {24.45,"filo2",0.5,1.7,1.5,0.8},
 {25.5,"latido",0.9,0.8,0.8,0},
 {28.2,"latido",0.9,0.82,0.82,0},
 {30.4,"latido",1,0.86,0.86,0},
 {31.0,"filo2",0.6,1.9,1.6,0.8},
 {32.1,"rafaga",0.4,0.5,0.45,2.6},
 {32.4,"tierra",1.4,0.8,0.8,0},
 {33.0,"tierra",1.4,0.78,0.78,0},
 {33.6,"tierra",1.4,0.8,0.8,0},
 {34.2,"tierra",1.4,0.76,0.76,0},
 {34.9,"fuego2",1.1,0.7,1.1,3},
 {34.9,"rugido",1.1,0.7,0.95,3},
 {35.2,"silbato",0.6,0.4,0.8,2.6},
 {38.0,"rafaga",0.4,0.6,0.5,1.4},
 {39.5,"cano",1.2,0.7,0.6,2},
 {39.5,"fuego1",1.3,0.8,0.7,2.6},
 {39.5,"golpetazo",1.2,0.75,0.7,2},
 {40.2,"fuego3",1,0.6,0.6,3},
 {42.2,"hondo",0.5,0.5,0.5,4},
 {45.0,"aire3",0.4,0.6,0.6,1.4},
 {49.7,"aire2",0.4,0.5,0.45,1.6},
 {50.0,"cuerpo2",0.4,0.6,0.6,0.8},
 {52.2,"filo1",0.6,1.3,1.1,1.2},
 {52.2,"hondo",0.9,0.6,0.55,2.4},
 {52.35,"bip",0.14,2.8,2.4,0.4},
}
M.ulti={
 {0,"fuego1",1.2,0.8,0.7,1.4},
 {0.5,"hondo",0.7,0.5,0.5,2.2},
 {0.6,"filo2",0.5,1.6,1.4,0.8},
 {3.7,"tierra",2,0.8,0.8,0},
 {3.72,"hondo",0.5,0.9,0.8,0.8},
 {5.1,"tierra",2,0.76,0.76,0},
 {5.12,"hondo",0.5,0.9,0.8,0.8},
 {5.45,"fuego2",1.1,0.7,1.2,1.6},
 {6.6,"flauta",0.5,1,3,0.45},
 {7.0,"cano",1,1,0.8,0.8},
 {7.02,"aire1",1.5,1.4,1,0.6},
 {7.55,"aire2",1.2,0.9,0.7,1},
 {8.38,"filo1",0.8,1.3,1.3,0.4},
 {8.5,"rafaga",1.1,1.1,0.8,1.2},
 {9.65,"hondo",0.5,0.5,0.5,1.4},
 {11.1,"aire1",1.5,1.2,0.9,0.6},
 {11.25,"aire2",1.4,1.1,0.8,0.7},
 {11.5,"aire3",1.3,1,0.8,0.7},
 {11.85,"aire1",1.1,0.8,0.7,0.7},
 {12.32,"rafaga",1,1.2,0.8,1},
 {12.62,"caida",1.2,0.9,0.9,0},
 {12.63,"tierra",2,0.8,0.8,0},
 {13.8,"pecho",1,0.7,0.7,0},
 {14.5,"golpetazo",0.9,1,1,1},
 {14.52,"rugido",0.9,1.1,1,0.8},
 {14.9,"silbato",0.7,0.8,1.6,0.4},
 {15.27,"cano",0.8,1.4,1.4,0.4},
 {15.63,"aire1",1.3,1.2,1,0.5},
 {16.38,"aire2",1.8,1.4,1,0.5},
 {16.4,"cano2",1,1.1,0.9,0.8},
 {16.42,"rafaga",1.2,1.3,0.9,1},
 {17.9,"cuerpo2",0.5,0.7,0.7,0.7},
 {18.6,"aire3",0.7,0.6,0.6,1},
 {19.1,"fuego3",1,0.7,1.4,1.3},
 {20.28,"aire1",1.8,1.3,1.1,0.5},
 {20.44,"cuerpo3",1.4,0.8,0.8,0},
 {20.45,"cano",1.4,0.8,0.7,1},
 {20.45,"golpetazo",1.4,0.9,0.8,1.4},
 {20.9,"silbato",0.5,1.4,1.4,0.5},
 {21.45,"cano",1.8,0.55,0.45,2.4},
 {21.45,"golpetazo",1.7,0.6,0.5,2.4},
 {21.47,"roca2",1.4,0.6,0.5,2.6},
 {21.5,"rugido",1.2,0.8,0.6,2},
 {22.35,"rafaga",1.1,1.1,0.8,0.8},
 {23.03,"caida",1.4,0.8,0.8,0},
 {23.05,"roca",1.1,0.8,0.8,1},
 {23.4,"aire2",1,0.7,0.6,1},
 {24.7,"pecho",0.8,0.8,0.8,0},
 {25.75,"aire3",0.6,0.9,1.4,0.7},
 {26.3,"aire1",1.5,1.4,1,0.5},
 {26.38,"cano",1.4,0.9,0.8,0.8},
 {26.38,"cuerpo3",1.6,0.75,0.75,0},
 {26.4,"golpetazo",1.4,1,0.9,1},
 {27.0,"golpetazo",1.8,0.6,0.5,2.4},
 {27.0,"hondo",1.6,0.7,0.6,2},
 {27.0,"roca2",1.6,0.65,0.55,2.8},
 {27.02,"tierra",2.4,0.6,0.6,0},
 {28.02,"tierra",2,0.85,0.85,0},
 {29.0,"cuerpo2",0.4,0.6,0.6,0.8},
 {30.5,"rafaga",0.35,0.45,0.4,3},
 {33.0,"pecho",0.9,0.72,0.72,0},
 {33.3,"bolsa",0.5,0.8,0.8,0},
 {34.6,"pecho",0.8,0.7,0.7,0},
 {36.4,"filo2",0.35,1.2,1,1},
 {36.6,"hondo",0.5,0.5,0.5,1.2},
}
local g,base,voces,vivos=nil,nil,{},{}
local pista,lista,i,hoy
local function hace(id,v) local s=Instance.new("Sound") s.SoundId="rbxassetid://"..id s.Volume=v s.Parent=g return s end
function M.iniciar(b)
	base=b g=Instance.new("Folder") g.Name="Instinto" g.Parent=game:GetService("SoundService")
	local L={}
	for n,k in M.s do voces[n]={i=0,hace(k[1],k[3]),hace(k[1],k[3])} L[#L+1]=voces[n][1] end
	M.pistas={}
	for n,a in {despertar="AudioDespertar",ulti="AudioUlti"} do local id=tostring(b:GetAttribute(a) or ""):match("%d+") if id and tonumber(id)>0 then M.pistas[n]=hace(id,1) L[#L+1]=M.pistas[n] end end
	task.spawn(function() pcall(function() game:GetService("ContentProvider"):PreloadAsync(L) end) end)
end
function M.calla() if pista then pista:Stop() pista=nil end for _,q in vivos do q[1]:Stop() end vivos={} lista=nil end
function M.escena(n) M.calla() if not g then return end pista=M.pistas[n] lista=M[n] i=1 hoy=n if pista then pista.TimePosition=0 pista:Play() end end
function M.paso(t)
	if pista and pista.IsPlaying and math.abs(pista.TimePosition-t)>.18 and t<pista.TimeLength-.3 then pista.TimePosition=t end
	-- con pista propia, la biblioteca sólo acompaña lo que quede después de que termine
	local muda=pista~=nil and (pista.TimeLength<=0 or t<pista.TimeLength-.2)
	while lista and lista[i] and lista[i][1]<=t do
		local q=lista[i] i+=1
		if t-q[1]<.3 and not muda then
			local v=voces[q[2]] v.i=v.i%2+1
			local s=v[v.i]
			s:Stop() s.Volume=math.min(3,M.s[q[2]][3]*q[3]) s.PlaybackSpeed=q[4] s.TimePosition=M.s[q[2]][2] s:Play()
			vivos[s]={s,t,q}
		end
	end
	for s,w in vivos do
		local q=w[3] local d=q[6]
		if d>0 then local u=(t-w[2])/d if u>=1 then s:Stop() vivos[s]=nil else s.PlaybackSpeed=q[4]+(q[5]-q[4])*u s.Volume=math.min(3,M.s[q[2]][3]*q[3])*math.clamp((1-u)/.25,0,1) end end
	end
end
return M
