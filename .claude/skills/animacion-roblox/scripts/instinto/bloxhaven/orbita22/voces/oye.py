import sys,os,json,re,difflib,wave,numpy as np
from guion import *
from faster_whisper import WhisperModel
M=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2,download_root=os.path.expanduser('~/.cache/whisper'))
N=lambda s: re.sub(r"[^\w' ]",' ',s.lower()).replace("'",'').split()
def lee(p):
    w=wave.open(p); hz=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768; return x,hz
idi=sys.argv[1]; k=IDI.index(idi)
for clave,L in (('escena',[d[3+k] for d in DIA]),('frases',[x[k] for x in DICE]),('charla',[x[k] for x in CHARLA])):
    x,hz=lee(f'crudo/{clave}_{idi}.wav'); n=int(len(x)*16000/hz); y=np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x).astype(np.float32)
    segs,_=M.transcribe(y,language=idi,word_timestamps=True,beam_size=2,condition_on_previous_text=False)
    W=[(a,w.start,w.end) for s in segs for w in s.words for a in N(w.word)]
    G=[(a,i) for i,l in enumerate(L) for a in N(l)]
    sm=difflib.SequenceMatcher(None,[g[0] for g in G],[w[0] for w in W],autojunk=False)
    par={}
    for a,b,c in sm.get_matching_blocks():
        for j in range(c): par.setdefault(G[a+j][1],[]).append(b+j)
    print(f'== {clave}_{idi} {len(x)/hz:.1f}s parecido {sm.ratio():.3f}')
    dif=[(' '.join(g[0] for g in G[a:b]),' '.join(w[0] for w in W[c:d])) for t,a,b,c,d in sm.get_opcodes() if t!='equal']; print('   dif:',dif[:14])
    print('   tramos:',[(i,round(W[min(par[i])][1],2),round(W[max(par[i])][2],2)) if i in par else (i,None) for i in range(len(L))])
    json.dump([(W[min(par[i])][1],W[max(par[i])][2]) if i in par else None for i in range(len(L))],open(f'crudo/{clave}_{idi}.json','w'))
