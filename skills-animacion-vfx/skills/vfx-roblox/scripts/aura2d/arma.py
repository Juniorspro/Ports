"""arma un .rbxlx chico para probar el aura: python3 arma.py salida [gira|ref] (antes: humo.py, cintas.py y empaca.py)"""
import sys,base64,lz4.block; from rb import *
def modulo(nom,b):
    z=lz4.block.compress(b,mode='high_compression',compression=12,store_size=False); n=len(b); z+=b'\0'*((-len(z))%3); s=base64.b64encode(z).decode(); L=[s[i:i+199992] for i in range(0,len(s),199992)] # un script de Roblox no puede pasar de 200 mil letras
    return ''.join(ms('%s_%d'%(nom,i+1),'return "%s"'%q) for i,q in enumerate(L))+ms(nom,'local p = script.Parent; local d = {}; for i = 1, %d do d[i] = require(p:WaitForChild("%s_" .. i)) end; return { n = %d, d = d }'%(len(L),nom,n))
ES={'gira':('normal','local a = math.min(T, 4) / 4 * 6.283; local z = -math.max(0, T - 4.2) * 34; local q = math.clamp((T - 4) * 2, 0, 1); local d = 11.5 + q * 5; local b = a + q * 1.25; return { Vector3.new(math.sin(b) * d, 4.4, z - math.cos(b) * d), Vector3.new(0, 3.2, z + q * 2.5), 40 }','return CFrame.new(0, 3, -math.max(0, T - 4.2) * 34), math.clamp((T - 4) * 3, 0, 1)'),
    'ref':('fuego','return { Vector3.new(0, 3.5, -15), Vector3.new(0, 2.95, 0), 25.5 }','return CFrame.new(0, 3, 0)')}
e=ES.get(sys.argv[2]) if len(sys.argv)>2 else None; L=lambda f:open(f).read()
cli=L('cli.luau').replace('--AUTO--','{ clase = "%s", dt = 1 / 20, cada = 1.25, cam = function(T) %s end, pos = function(T) %s end }'%e if e else 'nil')
piso=parte('Piso',(0,-1,0),(400,2,400),(92,100,110))+parte('Pared',(40,12,60),(30,24,6),(206,196,180)); sp=it('SpawnLocation','SpawnLocation',[('bool','Anchored',True),('CF','CFrame',((0,.05,300 if e else 14),I3)),('Vector3','size',(12,.1,12)),('float','Transparency',1),('bool','CanCollide',False),('int','Duration',0)])
luz=it('Lighting','Lighting',[('token','Technology',3),('float','Brightness',2.6),('Color3','Ambient',(.6,.63,.7)),('Color3','OutdoorAmbient',(.7,.74,.82)),('string','TimeOfDay','14:05:10')],it('BloomEffect','Brillo',[('float','Intensity',.55),('float','Size',22),('float','Threshold',1.15)]))
rs=it('ReplicatedStorage','ReplicatedStorage',[],it('Folder','Ciudad',[],ms('Datos',L('Datos.luau')))+it('Folder','Prueba',[],ms('Aura',L('Aura.luau'))+ms('AuraD',L('AuraD.luau'))+''.join(modulo('AuraImg%d'%(i+1),open('hoja%d.bin'%(i+1),'rb').read()) for i in range(3))))
x=CAB+it('Workspace','Workspace',[('float','Gravity',196.2),('bool','StreamingEnabled',False)],piso+sp)+luz+rs+it('StarterPlayer','StarterPlayer',[('token','GameSettingsAvatar',0)],it('StarterPlayerScripts','StarterPlayerScripts',[],it('LocalScript','Cliente',[('src','x',cli)])))+'</roblox>'
open(sys.argv[1]+'.rbxlx','w').write(x); print(len(x)//1024,'KB')
