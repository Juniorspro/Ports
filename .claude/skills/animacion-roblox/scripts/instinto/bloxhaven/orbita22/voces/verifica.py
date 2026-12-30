import sys,os,re,difflib,subprocess,numpy as np
from guion import *
from faster_whisper import WhisperModel
M=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=1,download_root=os.path.expanduser('~/.cache/whisper'))
N=lambda s: re.sub(r"[^\w' ]",' ',s.lower()).replace("'",'').split()
idi=sys.argv[1]; k=IDI.index(idi)
for p,L in ((f'1_despertar_{idi}',[d[3+k] for d in DIA]),(f'2_frases_{idi}',[x[k] for x in DICE]),(f'3_charla_{idi}',[x[k] for x in CHARLA])):
    s,_=M.transcribe(np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'final/{p}.ogg','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32),language=idi,beam_size=1,condition_on_previous_text=False); o=N(' '.join(x.text for x in s)); g=N(' '.join(L)); q=difflib.SequenceMatcher(None,g,o,autojunk=False)
    print(p,round(q.ratio(),3),[(' '.join(g[a:b]),' '.join(o[c:d])) for t,a,b,c,d in q.get_opcodes() if t!='equal'])
