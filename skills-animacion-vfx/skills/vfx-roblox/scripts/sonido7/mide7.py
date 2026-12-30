import json,subprocess,numpy as np,concurrent.futures as cf,os,sys
o=json.load(open(sys.argv[1])); MD=json.load(open('med7.json')); N={a[0]:a[1] for v in o.values() for a in v}
def m(i):
    f=f'lib/{i}.ogg'
    try: x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-t','40','-ac','1','-ar','22050','-f','f32le','-'],capture_output=True).stdout,'<f4')
    except Exception: return i,None
    if len(x)<400: return i,None
    h=441; e=np.sqrt(np.convolve(x**2,np.ones(h)/h,'same'))[::110]; pk=e.max(); on=np.argmax(e>.25*pk)*110/22050; tp=e.argmax()*110/22050; fin=(len(e)-1-np.argmax(e[::-1]>.05*pk))*110/22050
    S=np.abs(np.fft.rfft(x[:22050*6]*np.hanning(min(len(x),22050*6))))**2; f_=np.fft.rfftfreq(min(len(x),22050*6),1/22050); c=(S*f_).sum()/max(S.sum(),1e-9); g=S[f_<160].sum()/max(S.sum(),1e-9); b=S[f_>3000].sum()/max(S.sum(),1e-9)
    n=int(np.sum((e[1:]>.5*pk)&(e[:-1]<=.5*pk)))
    return i,[round(len(x)/22050,2),round(float(on),3),round(float(tp),2),round(float(fin),2),round(float(20*np.log10(max(pk,1e-5))),1),int(c),round(float(g),2),round(float(b),2),n]
F=[i for i in N if str(i) not in MD]
with cf.ThreadPoolExecutor(3) as ex: MD.update({str(k):v for k,v in ex.map(m,F)})
json.dump(MD,open('med7.json','w')); R={i:MD.get(str(i)) for i in N}
for k,v in o.items():
    print('##',k)
    for a in v:
        r=R[a[0]]
        if r: print(a[0],a[1][:46].ljust(46),*r)
