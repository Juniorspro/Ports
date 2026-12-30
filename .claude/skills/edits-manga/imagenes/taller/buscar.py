# python3 buscar.py salida.json "goku png render" "goku side profile manga"
# busca imágenes en DuckDuckGo y guarda dirección, página, título y tamaño de cada una. Revisar los derechos antes de publicar.
import sys,re,json,urllib.request,urllib.parse,http.cookiejar,time
UA={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36','Accept-Language':'en-US,en;q=0.9'}
op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def g(u,h={}): return op.open(urllib.request.Request(u,headers={**UA,**h}),timeout=20).read().decode('utf8','ignore')
out=[];s=set()
for q in sys.argv[2:]:
    try:
        h=g('https://duckduckgo.com/?iax=images&ia=images&q='+urllib.parse.quote_plus(q));v=re.search(r'vqd=["\']?([\d-]+)',h)[1]
        j=json.loads(g('https://duckduckgo.com/i.js?l=us-en&o=json&p=1&f=,,,,,&vqd='+v+'&q='+urllib.parse.quote_plus(q),{'Referer':'https://duckduckgo.com/','X-Requested-With':'XMLHttpRequest'}))
        n=0
        for r in j['results']:
            if r['image'] not in s:s.add(r['image']);n+=1;out.append(dict(u=r['image'],t=r['thumbnail'],n=r['title'],p=r['url'],w=r['width'],h=r['height'],q=q))
        print(q,n)
    except Exception as e:print(q,'ERR',e)
json.dump(out,open(sys.argv[1],'w'))
