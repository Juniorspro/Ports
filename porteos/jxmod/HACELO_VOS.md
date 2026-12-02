# Hacelo vos: todo lo que hace Claude en JXMod, paso a paso

## 0. El marco: uso personal

**Todo lo de este repo es para uso personal: para vos y para jugar con amigos, gratis.**

- No se vende, no se cobra, no lleva publicidad ni compras adentro.
- En ese marco podés usar contenido comercial para probar y mejorar: modelos, sonidos y mapas de juegos (GMod, HL2,
  la Workshop), servicios de IA pagos (Higgsfield, Rezona/Meshy) y fuentes o música de terceros.
- Lo extraído de otros juegos va **fuera del repo** o en `ripped/` (está en `.gitignore`), y cada cosa se anota en
  `CREDITOS.md` con `rip: <origen>`.
- Si algún día querés venderlo o subirlo a una tienda, eso es otra cosa: antes hay que reemplazar lo que no tenga
  licencia comercial. Mientras sea personal, esta guía vale tal cual.

Lo único que no se negocia, sea personal o no: **las claves nunca van al repo** (sección 7).

---

## 1. Qué hay en el repo

| Carpeta | Qué es |
|---|---|
| `motor/jxmotor/` | El motor gráfico en Rust: `gl2.rs` (OpenGL 2), `gpu.rs` (OpenGL 3), `vk.rs` (Vulkan, sólo compu), `wg.rs` (wgpu) |
| `motor/juego/` | Física, vehículos, personajes (crate `jxjuego`) |
| `motor/nativo/` | La app de Android en Rust (crate `jxmod-nativo`): menús, HUD, lobby, teles, ajustes |
| `motor/nativo/examples/` | Programas de prueba que sacan fotos sin celular (`escenas_foto`, `vistas_foto`, `rendimiento`...) |
| `motor/nativo/activos/` | Texturas, modelos y sonidos que van adentro de la APK |
| `apk/` | El armado de la APK (`armar_nativo.py`) |
| `herramientas/` | Scripts: texturas, modelos, simplificador, cliente de Rezona, atlas de letras, etc. |
| `tienda/` | El servidor (Cloudflare Worker): se publica solo al hacer push |
| `CREDITOS.md` | De dónde sale cada cosa |

La rama de trabajo es `claude/ports-continuation-dm754a`. La app se actualiza leyendo `web/nativo.json` de esa rama.

---

## 2. Compilar y probar en la compu (sin celular)

```bash
cd porteos/jxmod/motor
# compilar el programa de fotos
CARGO_NET_OFFLINE=true cargo build --offline --release -p jxmod-nativo --example escenas_foto

# sacar fotos del lobby (24 vistas) a una carpeta, 1280x720
JXM_WWW=<carpeta del paquete del juego> JXM_CALIDAD=4 JXM_ESCENAS=lobby \
  target/release/examples/escenas_foto /tmp/fotos 1280 720
```

Variables útiles del programa de fotos:

| Variable | Para qué |
|---|---|
| `JXM_MOTOR=gl2` / `vk` | Probar con OpenGL 2 o Vulkan (sin nada: OpenGL 3) |
| `JXM_CALIDAD=0..5` | Calidad (4 Ultra, 5 Definitivo) |
| `JXM_ESCENAS=lobby` | Las vistas del lobby; también `lobby_juego`, `lobby_refl` (cuenta si el reflejo se apaga al girar), `lobby_cine` (video en el cine) |
| `JXM_SOLO=v10_plaza,v23_autitos` | Sólo esas vistas |
| `JXM_TELE_PRUEBA=1` | Una imagen de prueba en las teles y el cine (azul arriba, rojo abajo, franja blanca a la izquierda) |
| `JXM_FOV=90` | Campo de visión |

Las vistas se definen en `motor/nativo/examples/escenas/def.rs`: nombre, desde dónde y hacia dónde mira.

Pruebas automáticas:

```bash
cargo test --offline --release -p jxmod-nativo --lib lobby -- --nocapture   # triángulos del lobby (límite 1.200.000)
cargo test --offline --release -p jxmod-nativo --lib                       # todas
```

---

## 3. Armar la APK

```bash
cd porteos/jxmod/motor
CARGO_NET_OFFLINE=true bash armar_nativo.sh          # compila libjxmod.so para arm64 y armv7 (~5 min)
cd ../apk
python3 armar_nativo.py /home/user/Ports/jxmod/JXModLobby.apk \
  --www <carpeta del paquete> --gmod nada --paquete /tmp/pk \
  --version-name "0.99.2 Lobby" --lobby               # --lobby: la APK con el lobby (por link, no se publica)
```

- Sin `--lobby` arma la APK pública `jxmod/JXModNativo.apk` y escribe `web/nativo.json` (la que se actualiza sola en
  los celulares).
- El número de versión sale solo de la fecha (`--version-code` para forzarlo).
- **La APK tiene que pesar menos de 100 MB** (límite de GitHub). Si se pasa: comprimir texturas (`webp` calidad 72),
  compactar modelos (`herramientas/compactar_modelos.py`).
- Para subirla: `git add -f jxmod/JXModLobby.apk` (las APK están ignoradas por defecto).
- Link directo para bajarla: `https://raw.githubusercontent.com/Juniorspro/Ports/claude/ports-continuation-dm754a/jxmod/JXModLobby.apk`

La firma está fuera del repo; `armar_nativo.py` la busca sola. Sin la firma, la APK no se puede instalar encima de la
que ya tenés.

---

## 4. Hacer contenido (texturas, modelos, sonidos)

### Con IA

- **Rezona Lab (Meshy)**: `herramientas/rezona.py`
  - `python3 herramientas/rezona.py saldo` — cuánto queda
  - `python3 herramientas/rezona.py lote PEDIDOS.json CARPETA` — un lote de texturas, modelos 3D o sonidos
    (como mucho 10 a la vez; si se corta, retoma con `tareas.json`)
  - La clave va en `~/.rezona/credentials.json` (nunca en el repo).
- **Higgsfield**: imágenes (conceptos, texturas, pintar encima de una captura), video y modelos 3D. Mirar el costo en
  créditos antes de generar.

### A mano / procedural

- Texturas que se repiten sin costura: `herramientas/lobby_texturas.py` (salen en `webp` de 512).
- Modelos GLB → formato del juego: `herramientas/lobby_modelos.py` (GLB → JXL1) y después
  `herramientas/compactar_modelos.py` (JXL1 → JXL2, la mitad de peso).
- Bajar polígonos: `herramientas/simplificar.py` (no rompe las costuras de la textura).
- **Regla del lobby**: lo que es estructura (casas, puestos, bancos, autitos, el cine) se arma con código en
  `motor/nativo/src/lobby_mapa.rs` (se ve mejor y pesa menos); sólo los adornos son modelos 3D.

Cada cosa nueva de afuera: una línea en `CREDITOS.md`.

---

## 5. Optimizar (cómo lo hace Claude)

1. **Medir antes de tocar**: cuadros por segundo, ms de CPU y de placa, triángulos, dibujos. El HUD del juego muestra
   `fps · cuadro ms · placa ms`.
2. **Comparar en igualdad**: misma vista, misma calidad, antes y después (el programa de fotos y `rendimiento`).
3. Lo que más rinde:
   - Lo lejano sin detalle (en el lobby, lo chico se dibuja sólo a menos de 170 m).
   - Juntar piezas del mismo material en un solo dibujo (el mapa va por trozos de 80 m).
   - Texturas `webp` y modelos compactados.
   - Resolución dinámica (Ajustes → Resolución: Automática).
   - JX Turbo (cuadros intermedios) sólo sincronizado con la pantalla.
4. **Después de optimizar, volver a sacar fotos**: que no se haya roto nada.

La skill `perfeccionista` (`.claude/skills/perfeccionista/SKILL.md`) es la regla: criterios con números, revisar todas
las variantes y ángulos, buscar el defecto uno mismo, informe honesto.

---

## 6. Crear una app desde cero (la receta que usamos)

**App nativa en Rust para Android** (como JXMod nativo):

1. Un crate con `crate-type = ["cdylib"]`, `android-activity` (NativeActivity) y `glow` (OpenGL ES).
2. El bucle: leer toques → actualizar → dibujar → `swap_buffers` (ver `motor/nativo/src/app.rs`).
3. Compilar con el NDK para `aarch64-linux-android` y `armv7-linux-androideabi` (copiar `armar_nativo.sh`).
4. Empaquetar con `aapt2` + `d8` + `zipalign` + `apksigner` (copiar `apk/armar_nativo.py`).
5. Firmar siempre con la misma clave (si cambia, hay que desinstalar para actualizar).

**App web + servidor** (como Stickerazo y la tienda):

1. Página estática + Cloudflare Worker (`tienda/worker.js`) + base D1.
2. El Worker se publica solo con cada push (Workers Builds).
3. Para Android: un WebView mínimo o una PWA.

**Con Claude**: pedile la idea entera de una vez (qué hace, para quién, cómo se ve), pedile capturas de cada avance y
que mida en vez de suponer. Si algo no anda en tu celu, mandá video: con el HUD prendido se ve qué motor y qué fps.

---

## 7. Claves y secretos (lo único fijo)

- **Nunca** subir: keystores (`.jks`), sus contraseñas, `*.pem`, tokens (Cloudflare, Discord, PayPal, Gemini, Rezona,
  Giphy), códigos de acceso de la web.
- Viven fuera del repo (en tu carpeta de usuario, por ejemplo `~/.jxmod/firma/`, `~/.rezona/`, `~/.cf/`).
- Antes de cada commit, revisar que no se cuele nada:

```bash
git diff --cached -a | grep -c "PRIVATE KEY"      # tiene que dar 0
git diff --cached -a | grep -c "rz_live_"         # 0 (y lo mismo con tus códigos y tokens)
```

---

## 8. Lo último que quedó hecho (para tus pruebas)

- **Reflejos que se cortaban** (OpenGL 2 y 3): el piso reflejaba sólo a ±8 cm de la altura donde estabas parado; con el
  terreno nuevo y pisos a distintas alturas se apagaba al moverte o girar. Ahora reflejan los pisos cercanos en altura
  (hasta 75 cm), cada vez más suave. Medido: 16 de 16 rumbos con reflejo en la pista, los autitos, la plaza y el cine.
- **Vibración**: con el Límite de fps en un número igual o más alto que la pantalla (o «Sin límite») los cuadros no se
  sincronizaban y JX Turbo mandaba uno real y uno intermedio pegados: la cámara avanzaba a saltos. Ahora en ese caso va
  sincronizado con la pantalla, y con un límite más bajo que la pantalla JX Turbo no se usa.
- **Videos en el cine**: la pantalla del cine ahora es una pantalla de video de verdad. En el cine, «Poner video» abre el
  buscador de YouTube y el video se ve en la pantalla gigante (como las teles del juego).

Para probar: entrar al lobby, ir al cine, bajar la escalera, tocar «Poner video».
