#!/usr/bin/env python3
"""nube.py : todo lo que se sube a Roblox por Open Cloud, desde una sola herramienta. Sólo usa la biblioteca estándar.

  python3 nube.py imagenes CARPETA --creador ID [--ids ids.json] [--si]   sube los PNG/JPG y anota nombre → id (lo ya anotado no se vuelve a subir)
  python3 nube.py malla ARCHIVO.fbx --creador ID [--si]                   .fbx / .glb / .rbxm como modelo
  python3 nube.py audio ARCHIVO.ogg --creador ID [--si]                   .mp3 .ogg .wav .flac (queda en moderación)
  python3 nube.py lugar ARCHIVO.rbxl --universo U --lugar P [--publicar] [--si]    guarda una versión; con --publicar la ven los jugadores
  python3 nube.py luau ARCHIVO.luau --universo U --lugar P [--si]         corre un script en un servidor de la nube y muestra lo que devuelve
  python3 nube.py estado ID                                               ¿pasó la moderación?

Sin --si sólo cuenta lo que haría: no abre la clave ni se conecta. --grupo hace que --creador sea un grupo.
LA CLAVE nunca se escribe en el código ni se pasa por la línea de comandos. Se lee de la variable ROBLOX_CLAVE o del archivo ~/.roblox/clave (chmod 600).
Permisos que pide cada orden (create.roblox.com → Credentials → API Keys): imagenes, malla y audio: Assets, leer y escribir · lugar: universe-places, escribir · luau: luau-execution-sessions, escribir."""
import argparse,json,os,sys,time,uuid,urllib.request,urllib.error,mimetypes
B='https://apis.roblox.com/'
def clave():
    k=os.environ.get('ROBLOX_CLAVE') or (open(os.path.expanduser('~/.roblox/clave')).read() if os.path.exists(os.path.expanduser('~/.roblox/clave')) else '')
    k=k.strip()
    if not k: sys.exit('Falta la clave: poné la variable ROBLOX_CLAVE o el archivo ~/.roblox/clave')
    return k
def pide(met,ruta,datos=None,tipo=None,vueltas=6):
    for i in range(vueltas):
        q=urllib.request.Request(ruta if ruta.startswith('http') else B+ruta,data=datos,method=met,headers={'x-api-key':clave(),**({'Content-Type':tipo} if tipo else {})})
        try:
            with urllib.request.urlopen(q,timeout=120) as r: t=r.read(); return json.loads(t) if t else {}
        except urllib.error.HTTPError as e:
            m=e.read().decode('utf8','replace')[:300]
            if e.code in(429,500,502,503,504) and i+1<vueltas: time.sleep(4*2**i); continue # muchos pedidos juntos: esperar cada vez más
            sys.exit(f'Roblox contestó {e.code}: {m}')
        except urllib.error.URLError as e:
            if i+1<vueltas: time.sleep(4*2**i); continue
            sys.exit(f'sin conexión: {e.reason}')
TI={'.png':('Image','image/png'),'.jpg':('Image','image/jpeg'),'.jpeg':('Image','image/jpeg'),'.fbx':('Model','model/fbx'),'.glb':('Model','model/gltf-binary'),'.rbxm':('Model','model/x-rbxm'),'.mp3':('Audio','audio/mpeg'),'.ogg':('Audio','audio/ogg'),'.wav':('Audio','audio/wav'),'.flac':('Audio','audio/flac')}
def sube(f,creador,grupo,desc='VFX'):
    x=os.path.splitext(f)[1].lower(); at,mi=TI[x]; b=uuid.uuid4().hex
    J={'assetType':at,'displayName':os.path.basename(f)[:-len(x)][:50],'description':desc,'creationContext':{'creator':{('groupId' if grupo else 'userId'):str(creador)}}}
    d=(f'--{b}\r\nContent-Disposition: form-data; name="request"\r\nContent-Type: application/json\r\n\r\n{json.dumps(J)}\r\n--{b}\r\nContent-Disposition: form-data; name="fileContent"; filename="a{x}"\r\nContent-Type: {mi}\r\n\r\n').encode()+open(f,'rb').read()+f'\r\n--{b}--\r\n'.encode()
    r=pide('POST','assets/v1/assets',d,f'multipart/form-data; boundary={b}')
    for i in range(40): # la subida es una tarea: hay que preguntar hasta que termine
        if r.get('done'): break
        time.sleep(1+i*.2); r=pide('GET','assets/v1/'+r['path'])
    if not r.get('done') or 'response' not in r: sys.exit(f'{f}: {r}')
    return int(r['response']['assetId']),(r['response'].get('moderationResult') or {}).get('moderationState','?')
def main():
    p=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('orden',choices=['imagenes','malla','audio','lugar','luau','estado']); p.add_argument('que'); p.add_argument('--creador'); p.add_argument('--grupo',action='store_true'); p.add_argument('--universo'); p.add_argument('--lugar'); p.add_argument('--ids',default='ids.json'); p.add_argument('--publicar',action='store_true'); p.add_argument('--si',action='store_true'); a=p.parse_args()
    if a.orden in('imagenes','malla','audio') and not a.creador: p.error('falta --creador')
    if a.orden in('lugar','luau') and not(a.universo and a.lugar): p.error('faltan --universo y --lugar')
    if a.orden=='estado': print(json.dumps(pide('GET',f'assets/v1/assets/{a.que}').get('moderationResult'),ensure_ascii=False)); return
    if a.orden=='imagenes':
        I=json.load(open(a.ids)) if os.path.exists(a.ids) else {}
        L=[f for f in sorted(os.listdir(a.que)) if f.lower().endswith(('.png','.jpg')) and '_ver' not in f and os.path.splitext(f)[0] not in I]
        pesa=[f for f in L if os.path.getsize(os.path.join(a.que,f))>19e6]
        if pesa: sys.exit(f'pasan de 20 MB: {pesa}')
        print(f'{len(L)} imágenes para subir ({len(I)} ya estaban en {a.ids})')
        if not a.si: print('Ensayo: agregá --si para subir de verdad'); return
        for f in L:
            i,m=sube(os.path.join(a.que,f),a.creador,a.grupo); I[os.path.splitext(f)[0]]=i; json.dump(I,open(a.ids,'w'),indent=1,sort_keys=True); print(f,i,m,flush=True) # se anota de a una: si se corta, sigue donde quedó
        return
    if not os.path.exists(a.que): sys.exit('no existe '+a.que)
    if not a.si: print(f'Ensayo: {a.orden} {a.que} ({os.path.getsize(a.que)/1e6:.1f} MB)'+(' PUBLICANDO para todos' if a.publicar else '')+'. Agregá --si para hacerlo'); return
    if a.orden in('malla','audio'): print(*sube(a.que,a.creador,a.grupo)); return
    if a.orden=='lugar': print('versión',pide('POST',f'universes/v1/{a.universo}/places/{a.lugar}/versions?versionType='+('Published' if a.publicar else 'Saved'),open(a.que,'rb').read(),'application/octet-stream').get('versionNumber')); return
    t=pide('POST',f'cloud/v2/universes/{a.universo}/places/{a.lugar}/luau-execution-session-tasks',json.dumps({'script':open(a.que).read(),'timeout':'300s'}).encode(),'application/json')['path']
    for _ in range(170):
        r=pide('GET','cloud/v2/'+t)
        if r.get('state') in('COMPLETE','FAILED','CANCELLED'): break
        time.sleep(2)
    print(r.get('state'),json.dumps(r.get('output') or r.get('error'),ensure_ascii=False)[:4000])
    for x in pide('GET','cloud/v2/'+t+'/logs').get('luauExecutionSessionTaskLogs',[]): print('\n'.join(x.get('messages',[])[-40:]))
if __name__=='__main__': main()
