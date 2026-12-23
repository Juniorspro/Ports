# Pone el motor de JX Hand 3.0 adentro de MonkeyHand (Native Preview v4), en lugar de MediaPipe.
# Uso: python3 -I monkeyhand/armar.py MonkeyHand.apk SALIDA.apk [--so libjxhand.so] [--dejar CARPETA]
#   MonkeyHand.apk: la original (no está en el repo). --so: el motor ya compilado (si no, lo compila). --dejar: guarda ahí
#   las clases armadas (para probarlas en la PC, ver prueba/).
# Qué hace: desarma el código del juego, saca NativeHandTracker, YuvRgb y todo MediaPipe, compila src/ en su lugar y cambia
#   cinco puntos del resto (abajo, en PARCHES): cada uno tiene que aparecer justo una vez, si no, para. El mapa, la
#   física, los sonidos y el dibujo quedan como estaban.
# Sale como app aparte (paquete …nativegame.jx): la original tiene otra firma, y así quedan las dos para comparar.
# Herramientas: las de app/armar_apk.py, y JXHAND_SMALI: una carpeta con los .jar de smali y baksmali 3.0.10 y lo que piden.
import argparse, glob, os, re, shutil, sys, tempfile, zipfile
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI); sys.path.insert(0, os.path.join(RAIZ, 'app'))
from armar_apk import correr, fallar, firma, herramientas, motor_android
MIN, TARGET, CODIGO, VERSION, PAQUETE, NOMBRE = 26, 35, 5, 'jx-hand-3.0', 'games.monkeyhand.nativegame.jx', 'MonkeyHand JX'
J, G = 'games/monkeyhand/nativegame/', 'Lgames/monkeyhand/nativegame/'
CANJE = 'Lcom/google/common/util/concurrent/ExecutionSequencer$2$$ExternalSyntheticBackportWithForwarding0;'

def smali(s): return ''.join(c if ord(c) < 128 else '\\u%04x' % ord(c) for c in s)

def bloque(t, desde, hasta, nuevo, que):
    """cambia lo que va de `desde` a `hasta` (los dos incluidos, una sola vez) por `nuevo`"""
    if t.count(desde) != 1: fallar(que, ': el comienzo aparece', t.count(desde), 'veces')
    a = t.index(desde); b = t.find(hasta, a)
    if b < 0: fallar(que, ': no está el final')
    return t[:a] + nuevo + t[b + len(hasta):]

def parches(d):
    def cambiar(f, *cs):
        p = os.path.join(d, f); t = re.sub(r'\n\s*\.line \d+|\n[ \t]*(?=\n)', '', open(p, encoding='utf-8').read())
        for desde, hasta, nuevo, que in cs: t = bloque(t, desde, hasta or desde, nuevo, que)
        open(p, 'w', encoding='utf-8').write(t)
    # 1) cada cuadro va a RastreoJX en vez de a los filtros y la cuenta de distancia de HandMotion
    F, H = 'Lgames/monkeyhand/mobile/NativeHandTracker$Frame;', G + 'HandMotion;'
    cambiar(J + 'HostController.smali',
        ('    iget-object v2, v13, %s->image:[[F' % F, '    invoke-virtual/range {v13 .. v21}, %s->accept([[F[[FIIDD)V' % H,
         '    move-object v6, v13\n    move-object v7, v14\n    move-wide/from16 v2, v22\n    invoke-static {v1, v6, v2, v3}, %sRastreoJX;->aceptar(%s%sD)V\n    move-object v1, v15' % (G, H, F), 'aplicar el cuadro'))
    p = os.path.join(d, J + 'HostController.smali'); t = open(p).read(); open(p, 'w').write(t.replace(CANJE, G + 'Canje;'))
    c = open(os.path.join(d, CANJE[1:-1] + '.smali')).read(); open(os.path.join(d, J + 'Canje.smali'), 'w').write(c.replace(CANJE, G + 'Canje;'))
    # 2) la física pregunta a RastreoJX dónde está la mano (el lazo de antes: base + velocidad × un tiempo fijo)
    n = '    const/4 v9, 0x0\n    :goto_26b'
    cambiar(J + 'HandMotion.smali',
        (n, None, '    move-object v7, v0\n    move-object v8, v5\n    move-wide/from16 v9, p3\n    invoke-static {v7, v8, v9, v10}, %sRastreoJX;->adelantar(%s%sHandMotion$Hand;D)V\n    const-wide/16 v7, 0x0\n    const/16 v9, 0x15\n    :goto_26b' % (G, H, G), 'adelantar'),
        # 3) lo que RastreoJX necesita ver de HandMotion
        *[('.field private %s:D' % x, None, '.field %s:D' % x, 'abrir ' + x) for x in ('viewW', 'viewH', 'aspect', 'th')],
        ('.field private safeOK:Z', None, '.field private safeOK:Z\n.field rastreo:%sRastreoJX;' % G, 'campo rastreo'),
        ('.method private selectPose(D)', None, '.method selectPose(D)', 'abrir selectPose'),
        ('invoke-direct {p0, v5, v6}, %s->selectPose(D)' % H, None, 'invoke-virtual {p0, v5, v6}, %s->selectPose(D)' % H, 'llamar a selectPose'))
    # 4) las métricas del juego aceptan cualquier motor (antes, sólo «gpu» o «cpu»)
    cambiar('games/monkeyhand/mobile/HandTrackingBenchmark.smali', ('    const-string v14, "gpu"', '    if-eqz v14, :cond_ae', '', 'métricas'))
    # 5) lo que dice el menú
    cambiar(J + 'NativeGameActivity.smali', (smali('"No se pudo inicializar Camera2/MediaPipe"'), None, smali('"No se pudo iniciar la cámara o el motor de manos"'), 'texto'))
    cambiar(J + 'NativeMenu.smali', *[(smali(a), None, smali(b), 'texto') for a, b in (
        ('"No usa los modelos alternativos, el realce por recorte, los cálculos de 8 bits/float16 ni el perfil por capa propios de JX Hand."',
         '"Las manos usan el motor de JX Hand 3.0: elige solo entre el modelo completo y el liviano según lo rápido que sea tu celular, aclara la mano con poca luz y sigue a cada una por su número aunque se crucen."'),
        ('"Compensación original de MonkeyHand."', '"Automático · lo que tarda tu cámara, medido en cada foto."'),
        ('"Adelantar desplaza solo el dibujo, no el agarre ni las colisiones. No acelera la cámara. Conservamos el detector y el estilo de manos de MonkeyHand."',
         '"Las manos ya se adelantan solas lo que tarda la cámara. Esto suma más, solo al dibujo: no al agarre ni a las colisiones. El estilo de manos es el de MonkeyHand."'))])

def codigo(apk, tmp, h):
    """el classes.dex nuevo"""
    jars = os.path.join(os.environ.get('JXHAND_SMALI', '/tmp/claude-0/smali'), '*'); s = os.path.join(tmp, 'smali'); viejo = os.path.join(tmp, 'viejo.dex')
    with zipfile.ZipFile(apk) as z:
        if [n for n in z.namelist() if n.endswith('.dex')] != ['classes.dex']: fallar('se esperaba un solo classes.dex')
        open(viejo, 'wb').write(z.read('classes.dex'))
    correr(['java', '-cp', jars, 'com.android.tools.smali.baksmali.Main', 'd', viejo, '-o', s], 'baksmali')
    parches(s)
    m = os.path.join(s, 'games', 'monkeyhand', 'mobile')
    for f in glob.glob(os.path.join(m, 'NativeHandTracker*')) + glob.glob(os.path.join(m, 'YuvRgb*')): os.remove(f)
    juego = os.path.join(tmp, 'juego'); shutil.move(os.path.join(s, 'games'), os.path.join(juego, 'games'))
    # (que del resto —MediaPipe y lo suyo— no haga falta nada)
    for f in glob.glob(os.path.join(juego, '**', '*.smali'), recursive=True):
        x = re.search(r'L(com/google|androidx)/[^;]*;', open(f, encoding='utf-8').read())
        if x: fallar(os.path.basename(f), 'todavía usa', x.group(0))
    dex = os.path.join(tmp, 'juego.dex'); correr(['java', '-cp', jars, 'com.android.tools.smali.smali.Main', 'a', juego, '--api', MIN, '-o', dex], 'smali')
    cl = os.path.join(tmp, 'clases'); os.makedirs(cl); fu = [f for d in ('src', 'huecos', '../java') for f in glob.glob(os.path.join(AQUI, d, '**', '*.java'), recursive=True)]
    correr(['javac', '--release', '11', '-encoding', 'UTF-8', '-nowarn', '-cp', h['android'], '-d', cl] + fu, 'javac')
    for f in glob.glob(os.path.join(cl, J, 'HandMotion*')): os.remove(f)  # (los huecos: la clase de verdad está en juego.dex)
    sal = os.path.join(tmp, 'dex'); os.makedirs(sal)
    correr(['java', '-cp', h['d8'], 'com.android.tools.r8.D8', '--release', '--min-api', MIN, '--lib', h['android'], '--output', sal, dex] + glob.glob(os.path.join(cl, '**', '*.class'), recursive=True), 'd8')
    return os.path.join(sal, 'classes.dex')

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('apk'); ap.add_argument('salida'); ap.add_argument('--so'); ap.add_argument('--dejar'); a = ap.parse_args(); h = herramientas()
    with tempfile.TemporaryDirectory() as tmp:
        dex = codigo(a.apk, tmp, h)
        if a.dejar: os.makedirs(a.dejar, exist_ok=True); shutil.copy(dex, a.dejar)
        # el manifiesto, igual al de la original salvo el nombre, la versión y el paquete
        rz, base = os.path.join(tmp, 'res.zip'), os.path.join(tmp, 'base.apk')
        correr([h['aapt2'], 'compile', '--dir', os.path.join(AQUI, 'res'), '-o', rz], 'aapt2 compile')
        correr([h['aapt2'], 'link', '-o', base, '--manifest', os.path.join(AQUI, 'AndroidManifest.xml'), '--rename-manifest-package', PAQUETE, '-I', h['android'], '--min-sdk-version', MIN,
                '--target-sdk-version', TARGET, '--version-code', CODIGO, '--version-name', VERSION, rz], 'aapt2 link')
        crudo, alin, final = [os.path.join(tmp, x) for x in ('crudo.apk', 'alineado.apk', 'final.apk')]
        fuera = re.compile(r'META-INF/|AndroidManifest\.xml$|resources\.arsc$|res/|classes\.dex$|assets/vendor/|lib/')
        with zipfile.ZipFile(base) as zb, zipfile.ZipFile(a.apk) as zo, zipfile.ZipFile(crudo, 'w') as z:
            for zi in zb.infolist(): z.writestr(zi, zb.read(zi.filename))
            for zi in zo.infolist():
                if not fuera.match(zi.filename): z.writestr(zi.filename, zo.read(zi.filename), compress_type=zi.compress_type)
            z.write(dex, 'classes.dex', zipfile.ZIP_DEFLATED)
            for m in ('hand_detector', 'hand_landmarks_detector', 'hand_landmark_lite'): z.write(os.path.join(RAIZ, 'modelos', m + '.tflite'), 'assets/modelos/%s.tflite' % m, zipfile.ZIP_STORED)
            z.write(a.so or motor_android(), 'lib/arm64-v8a/libjxhand.so', zipfile.ZIP_STORED)
        correr([h['zipalign'], '-P', '16', '-f', '4', crudo, alin], 'zipalign', h['entorno'])
        ks, ent = firma()
        correr(['java', '-jar', h['apksigner'], 'sign', '--ks', ks, '--ks-key-alias', 'jxhand', '--ks-pass', 'env:JXH_PASS', '--key-pass', 'env:JXH_PASS', '--min-sdk-version', MIN, '--out', final, alin], 'apksigner sign', ent)
        if 'v2 scheme (APK Signature Scheme v2): true' not in correr(['java', '-jar', h['apksigner'], 'verify', '--verbose', '--min-sdk-version', MIN, final], 'apksigner verify'): fallar('la firma v2 no se verificó')
        b = correr([h['aapt2'], 'dump', 'badging', final], 'badging', h['entorno'])
        for x in ("package: name='%s' versionCode='%d'" % (PAQUETE, CODIGO), "application-label:'%s'" % NOMBRE, "name='android.permission.CAMERA'", "name='android.permission.VIBRATE'", "launchable-activity: name='games.monkeyhand.nativegame.NativeGameActivity'", "native-code: 'arm64-v8a'"):
            if x not in b: fallar('badging: falta', x, '\n' + b[:1500])
        shutil.copy(final, a.salida); print('%s · %.2f MB' % (a.salida, os.path.getsize(a.salida) / 1e6))

if __name__ == '__main__': main()
