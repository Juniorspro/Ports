"""ed6.py : Órbita 22 sobre la 21. Voces de Amos y Canela (despertar, frases y charla) y luz linda sólo con los gráficos al máximo, sin rayos de sol."""
import sys,json,re
S='/tmp/claude-0/s/948791003206/scratchpad/'; sys.path[:0]=[S+'o21',S+'voces']
from vig import vigente
from guion import DIA,CHARLA,IDI
V=vigente(); P='ReplicatedStorage__Movimiento__'
T=json.load(open(S+'voces/final_tiempos.json'))
def lee(n): return open(V[P+n+'.luau']).read()
def cam(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:90]); return s.replace(a,b)
def pone(c,n,s): open(f'{S}o22/{c}/{P}{n}.luau','w').write(s)
# ── VOCES
ID={'despertar':(0,0,0),'frases':(0,0,0),'charla':(0,0,0)} # los ids van sólo en el juego
def parte(t,a,b): # un párrafo largo se lee en renglones cortos, cada uno con el tiempo que le toca
    q=[x for x in re.split(r'(?<=[.?!:,])\s+',t) if x]; r=[]
    for x in q:
        if r and len(r[-1])+len(x)<44: r[-1]+=' '+x
        else: r.append(x)
    n=sum(len(x)+4 for x in r); o=[]; c=a
    for x in r: d=(b-a)*(len(x)+4)/n; o.append((round(c,2),round(c+d,2),x)); c+=d
    return o
tt=lambda k:'{ '+', '.join('{ '+', '.join('{ %g, %g }'%tuple(x) for x in T[f'{k}_{i}'])+' }' for i in IDI)+' }'
ch=[]
for k,i in enumerate(IDI):
    L=[z for par,(a,b) in zip(CHARLA,T['charla_'+i]) for z in parte(par[k],a,b)]
    ch.append('\t\t{ '+', '.join('{ %g, %g, "%s" }'%(a,b,x.replace('"','\\"')) for a,b,x in L)+' },')
pone('nuevo','Pistolero__Voces','''-- LAS VOCES: un audio por idioma (español, inglés, portugués) y en qué segundo empieza y termina cada frase.
return {
	id = {
'''+''.join('\t\t%s = { %d, %d, %d },\n'%((k,)+v) for k,v in ID.items())+'''	},
	despertar = '''+tt('despertar')+''',
	frases = '''+tt('frases')+''',
	charla = {
'''+'\n'.join(ch)+'''
	},
}
''')
s=lee('Pistolero__Motor')
s=cam(s,'local SON = require(script.Parent:WaitForChild("Sonidos"))','local SON = require(script.Parent:WaitForChild("Sonidos"))\nlocal VOZ = require(script.Parent:WaitForChild("Voces"))')
s=cam(s,'for _, x in id do r[#r + 1] = x end end end return r end','for _, x in id do r[#r + 1] = x end end end local l = clamp(D and (D.X.JuegoMenu and D.X.JuegoMenu.len or D.Tx.cual and D.Tx.cual()) or 1, 1, 3) for _, q in VOZ.id do r[#r + 1] = q[l] end return r end')
s=cam(s,'	e.s = s\n','''	e.s = s
	if VOZ.id[esc] then local v = Instance.new("Sound") v.Name = "Voz" v.SoundId = "rbxassetid://" .. VOZ.id[esc][clamp(S.idi, 0, 2) + 1] v.Volume = if x.miron then 1 else 1.5 v.RollOffMinDistance = 18 v.RollOffMaxDistance = 120 v.RollOffMode = Enum.RollOffMode.InverseTapered v.Parent = s.Parent e.v = v end
''')
s=cam(s,'	if e.s then e.s:Destroy() end\n','	if e.s then e.s:Destroy() end\n	if e.v then e.v:Destroy() end\n')
s=cam(s,'local function suena(e, t)\n','''local function habla(e, t) -- la voz va pegada al reloj de la escena; devuelve cuánto baja la música mientras alguien habla
	local s = e.v if not s or not s.IsLoaded then return 1 end
	if t >= 0 and t < s.TimeLength - .06 then
		if not s.IsPlaying and not e.vono then s:Play() s.TimePosition = t e.vono = os.clock() elseif s.IsPlaying and abs(s.TimePosition - t) > .18 and os.clock() - (e.vono or 0) > 1.2 then s.TimePosition = t e.vono = os.clock() end
	end
	local k = 0 for _, q in VOZ[e.esc][clamp(S.idi, 0, 2) + 1] do k = max(k, clamp((t - q[1] + .3) / .3, 0, 1) * clamp((q[2] + .45 - t) / .45, 0, 1)) end return 1 - .5 * k
end
local function suena(e, t)
	local baja = habla(e, t)
''')
s=cam(s,'clamp((E.FIN[e.esc] - t) / 1.5, 0, 1) end\n','clamp((E.FIN[e.esc] - t) / 1.5, 0, 1) * baja end\n')
pone('nuevo','Pistolero__Motor',s)
s=lee('Pistolero__Escenas')
s=cam(s,'en el idioma del jugador (hasta que tenga voz grabada)','en el idioma del jugador y con los tiempos de la voz')
s=cam(s,'local letra\n','local letra\nlocal VOZ = require(script.Parent:WaitForChild("Voces"))\n')
s=cam(s,'local q for _, z in DIA do if t >= z[1] and t < z[2] then q = z break end end','local q, a, b local l = clamp(S.idi or 1, 0, 2) for i, z in DIA do local v = VOZ.despertar[l + 1][i] if t >= v[1] - .1 and t < v[2] + .3 then q, a, b = z, v[1] - .1, v[2] + .3 end end')
s=cam(s,'q[4 + clamp(S.idi or 1, 0, 2)]','q[4 + l]'); s=cam(s,'min(ss(q[1], q[1] + .22, t), 1 - ss(q[2] - .25, q[2], t))','min(ss(a, a + .15, t), 1 - ss(b - .2, b, t))')
pone('nuevo','Pistolero__Escenas',s)
s=lee('Pistolero__Caballo')
s=cam(s,'(texto propio; si se graba la voz, su número va en Sonidos.dialogo)','un toque dice una frase; apretado, cuenta la historia entera')
s=cam(s,'local b = D.Hud.b and D.Hud.b.dice if b and not E.bd then M.habla() end E.bd = b','M.charla(dt)')
a=s.index('function M.globo(ch, i)'); b=s.index('function M.boton(si)')
g=s[a:b]
g=cam(g,'function M.globo(ch, i)','function M.globo(ch, i, txt, dura)'); g=cam(g,'local q = M.DICE[i] if not cab or not q','local q = txt or M.DICE[i] if not cab or not q')
g=cam(g,'t.Text = q[M.len()]','t.Text = txt or q[M.len()]'); g=cam(g,'task.delay(3.4, function()','task.delay(dura or 3.4, function()')
k=g.index('function M.habla()')
g=g[:k]+'''local VOZ = require(script.Parent:WaitForChild("Voces"))
local boca = {} -- un sonido por audio, que queda cargado
local function voz(k) local id = VOZ.id[k][M.len()] local s = boca[k] if s and s.Parent and s.SoundId == "rbxassetid://" .. id then return s end if s then s:Destroy() end s = Instance.new("Sound") s.Name = "Voz_" .. k s.SoundId = "rbxassetid://" .. id s.Volume = 1.4 s.Parent = game:GetService("SoundService") boca[k] = s return s end
local function dice(k, a) local s = voz(k) s:Stop() local n = (E.vn or 0) + 1 E.vn = n task.spawn(function() local t0 = os.clock() while not s.IsLoaded and os.clock() - t0 < 3 do task.wait() end if E.vn ~= n or not s.IsLoaded then return end s:Play() s.TimePosition = a + (os.clock() - t0) end) end
function M.calla() if not E.vn then return end E.vn = E.vn + 1 E.cha = nil E.fra = nil for _, s in boca do s:Stop() end local cab = yo.Character and yo.Character:FindFirstChild("Head") local g = cab and cab:FindFirstChild("DiceAmos") if g then g:Destroy() end end
function M.habla() if E.st ~= "anda" or (E.hab or 0) > os.clock() then return end E.lin = (E.lin or math.random(0, #M.DICE - 1)) % #M.DICE + 1 local q = VOZ.frases[M.len()][E.lin] local d = q[2] - q[1] E.hab = os.clock() + d + .3 E.dice = os.clock() + .7 E.fra = os.clock() + d + .06 M.globo(yo.Character, E.lin, nil, d + .4) dice("frases", q[1]) end
function M.cuenta() if E.st ~= "anda" then return end M.calla() E.hab = 0 E.cha = { t0 = os.clock(), i = 0 } dice("charla", 0) end
function M.charla(dt) -- toque corto: una frase (o corta la charla); apretado: la charla del camino
	local b = E.jk or D.Hud.b and D.Hud.b.dice
	if b then E.bt = (E.bt or 0) + dt if E.bt > .45 and not E.bl then E.bl = true if not E.cha then M.cuenta() end end elseif E.bt then if not E.bl then if E.cha then M.calla() else M.habla() end end E.bt = nil E.bl = nil end
	if E.fra and os.clock() > E.fra then E.fra = nil if boca.frases then boca.frases:Stop() end end -- las 8 frases viven en un solo audio: se corta al terminar la suya
	local c = E.cha if not c then return end local t = os.clock() - c.t0 local L = VOZ.charla[M.len()] local z = L[c.i + 1]
	if z and t >= z[1] then c.i += 1 M.globo(yo.Character, 1, z[3], z[2] - z[1] - .05) elseif not z and t > L[#L][2] + .5 then E.cha = nil end
end
'''
s=s[:a]+g+s[b:]
s=cam(s,'if not ya and i.KeyCode == Enum.KeyCode.J then M.habla() end end) end','if not ya and i.KeyCode == Enum.KeyCode.J then E.jk = true end end) game:GetService("UserInputService").InputEnded:Connect(function(i) if i.KeyCode == Enum.KeyCode.J then E.jk = nil end end) end')
s=cam(s,'E.boT = si end','E.boT = si if not si and (E.cha or E.fra) then M.calla() end end')
pone('nuevo','Pistolero__Caballo',s)
s=lee('Pistolero__Sonidos'); s=re.sub(r'\n\tdialogo = 0,[^\n]*','',s); pone('nuevo','Pistolero__Sonidos',s)
# ── LUZ LINDA
s=lee('JuegoCielo')
s=cam(s,'if Mu and Mu.base then Mu.base({ Ambient = q.a,','if M.linda then q = lindo(q, M.linda) end; if Mu and Mu.base then Mu.base({ Ambient = q.a,')
s=cam(s,'local function aplica(q) act = q;','''-- gráficos al máximo: el sol pega un poco más y más cálido, la sombra queda más honda y fresca, y el color gana cuerpo. Vale para la ciudad, los escenarios y las auras
local function lindo(q, k) local h = M.plato and .45 or 1; local r = table.clone(q); local function por(c, x, y, z) return C3(c.R * (1 + (x - 1) * k * h), c.G * (1 + (y - 1) * k * h), c.B * (1 + (z - 1) * k * h)) end; r.a = por(q.a, .74, .79, .90); r.o = por(q.o, .68, .74, .88); r.b = q.b * (1 + .34 * k * h); r.s = C3(min(1, q.s.R + .10 * k * h), min(1, q.s.G + .055 * k * h), q.s.B); r.sat = q.sat + .11 * k * h; r.con = q.con + .09 * k * h; r.tin = por(q.tin, 1, .99, .96); return r end
local function aplica(q) act = q;''')
pone('juego','JuegoCielo',s)
pone('nuevo','JuegoHaz','''-- LUZ LINDA: sólo con la barra de gráficos entera (10). Una raya menos y vuelve la luz de siempre. Sin rayos de sol ni haces: sólo mejor luz, sombra y color.
local M = { k = 0 }
local MAXI = 10
local Li = game:GetService("Lighting")
local D, Ce, br
local tn, niv, puesto = 0, 0, 0
local function nivel() if M.fija then return M.fija end local q = 0 pcall(function() q = UserSettings():GetService("UserGameSettings").SavedQualityLevel.Value end) return q end
function M.armar(d) D = d Ce = d.X.JuegoCielo end
function M.paso(dt)
	tn -= dt if tn <= 0 then tn = .5 niv = nivel() end
	local q = if niv >= MAXI then 1 else 0
	if M.k ~= q then M.k += math.clamp(q - M.k, -dt * 2, dt * 2) end -- entra y sale en medio segundo
	if puesto == M.k then return end puesto = M.k
	if not br then br = Instance.new("BloomEffect") br.Name = "BrilloLindo" br.Size = 20 br.Threshold = 1.7 br.Parent = Li end
	br.Intensity = .16 * M.k br.Enabled = M.k > 0
	if Ce and Ce.refresca then Ce.linda = if M.k > 0 then M.k else nil Ce.refresca() end
end
return M
''')
print('ed6 bien')
