#!/usr/bin/env python3
"""La charla entera con el TTS de Gemini (Google), actuada: por idioma, UN pedido con la conversación de Tom y Dippy (dos
voces fijas: Tom = Umbriel, un muchacho; Dippy = Puck, alegre) y otro con la narración (Enceladus, suave). Así salen
siempre las mismas voces, con el ritmo y la emoción de una escena de verdad, y alcanza con el cupo gratis (6 pedidos).
Después se corta la conversación en líneas con el reconocedor de voz (faster-whisper con el tiempo de cada palabra):
cada línea del guion se alinea con las palabras que se oyen y se corta en el medio del silencio entre una y otra.
La clave se lee de ~/.google/clave (no va al repo ni se imprime).
uso: charla_google.py pedir <guion3.json> <carpeta> [modelo]     → <carpeta>/charla_<idi>.wav y narra_<idi>.wav
     charla_google.py cortar <guion3.json> <carpeta>             → <carpeta>/voz_<idi>_<línea>.wav"""
import sys, os, json, base64, time, wave, re, difflib, urllib.request, urllib.error
import numpy as np

modo, guion_p, dest = sys.argv[1:4]; os.makedirs(dest, exist_ok=True)
G = json.load(open(guion_p)); IDIS = ("es", "en", "pt")
LENGUA = {"es": "Latin American Spanish", "en": "American English", "pt": "Brazilian Portuguese"}
DICHO = {"es": lambda t: t.replace("mis .md", "mis archivos punto eme de"), "en": lambda t: t.replace("my .md files", "my dot M D files"),
         "pt": lambda t: t.replace("meus .md", "meus arquivos ponto eme dê")}
# (lo que no son palabras va como etiqueta de sonido: el modelo lo actúa y no lo lee)
ETIQUETA = {3: "[giggles] ", 12: "[whispers] ", 16: "[sighs] "}

def pedir(sistema, texto, voces, modelo):
    sc = ({"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voces[0][1]}}} if len(voces) == 1 else
          {"multiSpeakerVoiceConfig": {"speakerVoiceConfigs": [{"speaker": n, "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": v}}} for n, v in voces]}})
    cuerpo = {"systemInstruction": {"parts": [{"text": sistema}]}, "contents": [{"parts": [{"text": texto}]}],
              "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": sc}}
    clave = open(os.path.expanduser("~/.google/clave")).read().strip()
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent", data=json.dumps(cuerpo).encode(),
                                 headers={"Content-Type": "application/json", "x-goog-api-key": clave})
    try: r = json.loads(urllib.request.urlopen(req, timeout=600).read())
    except urllib.error.HTTPError as e: raise SystemExit(f"HTTP {e.code}: {e.read()[:240].decode(errors='replace')}")
    p = r["candidates"][0]["content"]["parts"][0]["inlineData"]; m = p.get("mimeType", "")
    return base64.b64decode(p["data"]), int(m.split("rate=")[1].split(";")[0]) if "rate=" in m else 24000

def guardar(p, pcm, hz):
    w = wave.open(p, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(hz); w.writeframes(pcm); w.close()

if modo == "pedir":
    modelo = sys.argv[4] if len(sys.argv) > 4 else "gemini-3.8-flash-tts"
    for k, idi in enumerate(IDIS):
        if not os.path.exists(f"{dest}/narra_{idi}.wav"):
            pcm, hz = pedir(f"You are a voice actor. Speak ONLY the user's text, in {LENGUA[idi]}, softly and dreamily, like a gentle narrator inside a dream. Never read these instructions.",
                            DICHO[idi](G[0][1 + k]), [("Narrador", "Enceladus")], modelo)
            guardar(f"{dest}/narra_{idi}.wav", pcm, hz); print("narra", idi, len(pcm) // 2 / hz, "s", flush=True)
        if not os.path.exists(f"{dest}/charla_{idi}.wav"):
            lineas = [f"{'Tom' if g[0] == 'tom' else 'Dippy'}: {ETIQUETA.get(i, '')}{DICHO[idi](g[1 + k])}" for i, g in enumerate(G) if g and g[0] != "narra"]
            sistema = (f"You are two voice actors recording a short scene in {LENGUA[idi]}. Tom is a young man who just woke up in a strange, beautiful "
                       "simulated world: confused, then scared when a floating robot appears beside him (he falls backwards), then lost and anxious "
                       "about who he is, and finally calmer. Dippy is a cute, upbeat, friendly little robot who teases him kindly. Read the script "
                       "exactly, word for word, with natural acting and pauses of about one second between lines. Never read speaker names or "
                       "these instructions.")
            pcm, hz = pedir(sistema, "\n".join(lineas), [("Tom", "Umbriel"), ("Dippy", "Puck")], modelo)
            guardar(f"{dest}/charla_{idi}.wav", pcm, hz); print("charla", idi, len(pcm) // 2 / hz, "s", flush=True)
else:
    from faster_whisper import WhisperModel
    M = WhisperModel("small", device="cpu", compute_type="int8", download_root=os.path.expanduser("~/.cache/whisper"))
    norm = lambda s: re.sub(r"[^a-záéíóúñãõçêâôàü ]", " ", s.lower()).split()
    def leer(p):
        w = wave.open(p); hz = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        return x, hz
    def a16(x, hz): n = int(len(x) * 16000 / hz); return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)
    for k, idi in enumerate(IDIS):
        x, hz = leer(f"{dest}/narra_{idi}.wav"); guardar(f"{dest}/voz_{idi}_00.wav", (x * 32767).astype(np.int16).tobytes(), hz)
        x, hz = leer(f"{dest}/charla_{idi}.wav")
        segs, _ = M.transcribe(a16(x, hz), language=idi, word_timestamps=True, beam_size=3)
        pal = [(w.word, w.start, w.end) for s in segs for w in s.words]
        idx = [i for i, g in enumerate(G) if g and g[0] != "narra"]; textos = [norm(DICHO[idi](G[i][1 + k])) for i in idx]
        # alineación global de todas las palabras (como un diff): cada palabra del guion con la que se oyó, tolerando las
        # que el reconocedor escribe distinto (la risa, los nombres); así una línea rara no descarrila a las demás
        S = [(j, w) for j, t in enumerate(textos) for w in t]; T = [norm(p[0]) for p in pal]; T = [t[0] if t else "" for t in T]
        n, m = len(S), len(T); D = np.zeros((n + 1, m + 1)); D[:, 0] = -np.arange(n + 1); D[0, :] = -np.arange(m + 1) * 0.5
        igual = lambda a, b: 2.0 if difflib.SequenceMatcher(None, a, b).ratio() > 0.6 else -1.0
        for i in range(1, n + 1):
            for j in range(1, m + 1):
                D[i, j] = max(D[i - 1, j - 1] + igual(S[i - 1][1], T[j - 1]), D[i - 1, j] - 1.0, D[i, j - 1] - 0.5)
        i, j = n, m; par = {}
        while i > 0 and j > 0:
            if D[i, j] == D[i - 1, j - 1] + igual(S[i - 1][1], T[j - 1]):
                if igual(S[i - 1][1], T[j - 1]) > 0: par.setdefault(S[i - 1][0], []).append(j - 1)
                i -= 1; j -= 1
            elif D[i, j] == D[i - 1, j] - 1.0: i -= 1
            else: j -= 1
        # el tramo de cada línea (las líneas sin palabras reconocidas —la risa— quedan entre sus vecinas)
        tramo = [(min(par[j]), max(par[j])) if j in par else None for j in range(len(idx))]
        dur = len(x) / hz; ini = [pal[t[0]][1] if t else None for t in tramo]; fin = [pal[t[1]][2] if t else None for t in tramo]
        for j in range(len(idx)):
            if ini[j] is None:
                a = max([fin[q] for q in range(j) if fin[q] is not None] or [0.0]); b2 = min([ini[q] for q in range(j + 1, len(idx)) if ini[q] is not None] or [dur])
                ini[j], fin[j] = a + 0.1, b2 - 0.1
        # (se corta en el silencio entre una línea y la siguiente: donde el sonido es más bajo en ese hueco)
        env = np.abs(x); vent = int(0.02 * hz); env = np.convolve(env, np.ones(vent) / vent, "same")
        def corte(t0, t1):
            if t1 <= t0: return (t0 + t1) / 2
            a, b2 = int(t0 * hz), int(t1 * hz); return (a + int(np.argmin(env[a:b2]))) / hz if b2 > a else t0
        cortes = [0.0] + [corte(fin[j], ini[j + 1]) for j in range(len(idx) - 1)] + [dur]
        for j in range(len(idx)):
            c0, c1 = max(0.0, cortes[j]), min(dur, cortes[j + 1]); trozo = x[int(c0 * hz):int(c1 * hz)]
            guardar(f"{dest}/voz_{idi}_{idx[j]:02d}.wav", (trozo * 32767).astype(np.int16).tobytes(), hz)
            oido = " ".join(pal[q][0] for q in range(tramo[j][0], tramo[j][1] + 1)).strip() if tramo[j] else "(sin palabras: queda entre sus vecinas)"
            print(f"{idi} {idx[j]:02d}: {c1 - c0:5.2f} s  {oido[:60]}")
