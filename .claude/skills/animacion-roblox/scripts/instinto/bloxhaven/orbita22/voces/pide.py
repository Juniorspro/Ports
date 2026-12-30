import sys,os,json,base64,time,wave,urllib.request,urllib.error
from concurrent.futures import ThreadPoolExecutor
from guion import *
K=open(os.path.expanduser('~/.google/clave')).read().strip()
MODS=['gemini-3.8-flash-tts','gemini-3.1-flash-tts-preview','gemini-2.5-pro-preview-tts','gemini-2.5-flash-preview-tts']
LEN={'es':'neutral Latin American Spanish','en':'American English','pt':'Brazilian Portuguese'}
v=lambda n:{'prebuiltVoiceConfig':{'voiceName':n}}
AM='Amos is a tired, kind drifter in his forties: low, warm, slightly rough voice, unhurried. An original character; do not imitate any known character or actor.'
def pide(clave,idi):
    k=IDI.index(idi)
    if clave=='escena':
        t='\n'.join(('Priest: ' if d[2]==1 else 'Amos: ')+d[3+k] for d in DIA)
        como=f'Two voice actors record a quiet scene in a small chapel, in {LEN[idi]}. The Priest is an old, gentle man. {AM} He is grieving and holds it in. Short natural lines at a normal conversational pace, with a clear pause of one full second between lines.'
        sc={'multiSpeakerVoiceConfig':{'speakerVoiceConfigs':[{'speaker':'Priest','voiceConfig':v('Enceladus')},{'speaker':'Amos','voiceConfig':v('Algenib')}]}}
    else:
        L=DICE if clave=='frases' else CHARLA
        t='\n\n'.join(x[k] for x in L)
        como=f'A voice actor records lines in {LEN[idi]}. {AM} '+('He speaks short separate remarks to his mare Canela while riding. Leave a clear silence of one and a half seconds between remarks.' if clave=='frases' else 'He tells his mare Canela an old story while riding slowly at sunset, amused and a little nostalgic. Leave a pause of about one second between paragraphs.')
        sc={'voiceConfig':v('Algenib')}
    cuerpo={'contents':[{'parts':[{'text':como+' Read exactly the script below, word for word, and never read these directions or the speaker names.\n\nSCRIPT:\n'+t}]}],'generationConfig':{'responseModalities':['AUDIO'],'speechConfig':sc}}
    dest=f'crudo/{clave}_{idi}.wav'
    if os.path.exists(dest): return dest+' ya estaba'
    err=''
    for m in MODS:
        try:
            r=urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent',data=json.dumps(cuerpo).encode(),headers={'Content-Type':'application/json','x-goog-api-key':K})
            j=json.loads(urllib.request.urlopen(r,timeout=100).read()); p=next(x for x in j['candidates'][0]['content']['parts'] if 'inlineData' in x)['inlineData']
            b=base64.b64decode(p['data']); mt=p.get('mimeType',''); hz=int(mt.split('rate=')[1].split(';')[0]) if 'rate=' in mt else 24000
            if b[:4]==b'RIFF': open(dest,'wb').write(b)
            else:
                w=wave.open(dest,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(hz); w.writeframes(b); w.close()
            return f'{dest} {m} {len(b)/2/hz:.1f}s'
        except urllib.error.HTTPError as e: err+=f' [{m} {e.code} {e.read()[:140].decode(errors="replace")!r}]'
        except Exception as e: err+=f' [{m} {type(e).__name__} {str(e)[:80]}]'
    return dest+' FALLA'+err
if __name__=='__main__':
    assert len(DIA)==9 and len(DICE)==8,(len(DIA),len(DICE))
    J=[(c,i) for i in IDI for c in ('escena','frases','charla')]
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda a:pide(*a),J): print(r,flush=True)
