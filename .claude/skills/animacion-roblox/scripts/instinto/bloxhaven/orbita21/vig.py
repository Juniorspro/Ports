# última versión de cada archivo del juego: todo + capas o16..o21
import glob,os
S='/tmp/claude-0/s/948791003206/scratchpad/'
def vigente():
    d={}
    for c in ['o18/todo','o16/juego','o16/nuevo','o17/juego','o17/nuevo','o18/juego','o19/juego','o20/juego','o21/juego','o21/nuevo']:
        for f in glob.glob(S+c+'/*.luau'): d[os.path.basename(f)]=f
    return d
