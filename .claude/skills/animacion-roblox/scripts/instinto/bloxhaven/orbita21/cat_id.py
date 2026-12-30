"""cat_id.py id… : baja el modelo público de cada artículo y muestra malla, textura, escala y punto de agarre"""
import sys,re,urllib.request as u,os,gzip
for a in sys.argv[1:]:
    p=f'o21/cat/{a}.rbxm'
    try:
        if not os.path.exists(p): open(p,'wb').write(u.urlopen(u.Request(f'https://assetdelivery.roblox.com/v1/asset/?id={a}',headers={'User-Agent':'Roblox/WinInet'}),timeout=25).read())
        b=open(p,'rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
        print(a,len(b),b[:9],[x.decode('latin1')[:90] for x in re.findall(rb'(?:rbxassetid://|asset/?\?id=)\d+',b)][:6])
    except Exception as e: print(a,'ERR',str(e)[:80])
