import sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro('kokoro-v1.0.onnx', 'voices-v1.0.bin')
V = k.get_voices(); print([v for v in V if v[0] in 'ab'])
G, L, S = 'bm_george', 'am_michael', 'af_heart'
P = {
 # video 1: gala
 'a01': (G, .86, 'This envelope... holds the Game of the Year.'),
 'a02': (G, .95, 'But first.'),
 'a03': (G, 1.0, 'Yapper of the Year.'),
 'a04': (G, 1.0, 'Meme Lord.'),
 'a05': (G, 1.05, 'Hype Machine!'),
 'a06': (G, 1.05, 'Most Prompted Game.'),
 'a07': (G, 1.05, 'Most Remixed Game.'),
 'a08': (G, 1.05, 'Game of the Day Legend.'),
 'a09': (G, .95, 'The Oldest Alive Rezonian.'),
 'a10': (G, 1.05, 'The Commentator.'),
 'a11': (G, 1.05, 'The Explorer!'),
 'a12': (G, .95, 'Creator of the Year.'),
 'a13': (G, .82, 'And now... the Game of the Year is...'),
 'a14': (G, .95, 'Did he just... eat it?'),
 'a15': (G, .95, 'We printed another one.'),
 'a16': (G, .92, 'December thirtieth. Live.'),
 # video 2: fans
 'b01': (L, 1.05, 'How many of these do you know?'),
 'b02': (L, .95, 'Every single one was made by one of you.'),
 'b03': (L, .98, 'Rezona Awards. December thirtieth. Live.'),
 # video 3: una linea
 'c01': (S, .88, "It's late. Nobody is watching."),
 'c02': (S, .88, 'You type one line.'),
 'c03': (S, .86, 'And something wakes up.'),
 'c04': (S, .92, 'It breaks. You fix it. It breaks again.'),
 'c05': (S, .88, 'Then a stranger... presses play.'),
 'c06': (S, .9, 'And another. And another.'),
 'c07': (S, .86, 'This year, you made whole worlds.'),
 'c08': (S, .84, 'So on December thirtieth... the lights are for you.'),
}
solo = sys.argv[1:]
for n, (v, r, t) in P.items():
    if solo and n not in solo: continue
    a, sr = k.create(t, voice=v, speed=r, lang='en-gb' if v[0] == 'b' else 'en-us')
    i = np.where(np.abs(a) > .012)[0]; a = a[max(0, i[0] - 600): i[-1] + 2400]
    sf.write(n + '.wav', a, sr); print(n, round(len(a) / sr, 2), t)
