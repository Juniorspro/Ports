# Animación, VFX y gráficos para Roblox · todo en una página

**[Abrir la página web →](https://juniorspro.github.io/Ports/skills-animacion-vfx/)** Ahí se ven las 292 animaciones en 3D, se desarma un golpe capa por capa y se lee todo desde el celular.

![Golpes, aura, luz y polvo corriendo en el emulador](imagenes/demo.webp)

Una skill principal y siete de apoyo para hacer **peleas R6 con peso**, **efectos anime con capas** y **gráficos lindos que corren en un celular**. Trae guías cortas, 61 lecciones, 292 animaciones propias, 81 hojas dibujadas, módulos de Luau listos y los scripts que hacen todo eso.

| | |
|---|---|
| **¿Primera vez?** | [Instalá la skill](#instalar) y pedile: *«hacé un combo de tres golpes con remate y su efecto»* |
| **¿Querés mirar animaciones?** | [Biblioteca con 292, tira por tira](skills/animacion-vfx-roblox/animaciones/README.md) |
| **¿Algo se ve mal?** | [Síntoma → causa → arreglo](skills/animacion-vfx-roblox/referencias/18-probar-y-corregir.md) |
| **¿Vas a subir cosas a Roblox?** | [La clave, sin riesgo](#clave) |

**En esta página:** [Bajar](#bajar) · [Instalar](#instalar) · [Las diez reglas](#reglas) · [Animaciones](#animaciones) · [VFX](#vfx) · [Gráficos y Blender](#graficos) · [Guías](#guias) · [Lecciones](#lecciones) · [Herramientas](#herramientas) · [Módulos de Luau](#modulos) · [Clave de Roblox](#clave) · [Skills de apoyo](#apoyo) · [Qué se probó](#pruebas)

---

<a id="bajar"></a>
## Bajar

1. Copiá el [**prompt**](PROMPT.txt) y pegalo en la IA junto con el zip.
2. Bajá [**`Skill-Animacion-Roblox-GOTY-completa.zip`**](descargas/Skill-Animacion-Roblox-GOTY-completa.zip): un solo archivo con todo.

| Carpeta | Qué trae |
|---|---|
| `animacion-roblox` | **La principal.** 65 lecciones, las cuatro reglas, láminas, motor por dos puntos y las lecturas de las 96 referencias (texto y medidas, sin los videos) |
| `animacion-vfx-roblox` | Las 292 animaciones con su clip, 18 guías, 81 hojas de dibujos y las texturas de Blender |
| `vfx-golpes` | Fulgor HD: 16 auras, 12 golpes y 4 técnicas, con el lugar de estudio `.rbxl` |
| `vfx-roblox` | Biblioteca de 35 efectos en malla con su reproductor |
| `animacion-dedos` | Manos y dedos con falanges, y agarre de armas |
| `animador`, `perfeccionista`, `decorador`, `game-vfx`, `super-animations` | Apoyo |

**¿También los videos?** El estudio completo de las 96 referencias, con sus clips y escenas, está [aparte (1,48 GB)](https://animacion-roblox.holasoyjuniors365.workers.dev/animacion-roblox-orbita.zip).

<a id="instalar"></a>
## Instalar

**En un chat:** subí el zip y pegá el prompt. Si no te deja por el tamaño, descomprimilo y subí sólo la carpeta `animacion-roblox`.

**En Claude Code:**
```bash
mkdir -p ~/.claude/skills && cd ~/.claude/skills
unzip ~/Downloads/Skill-Animacion-Roblox-GOTY-completa.zip
```

**Para los scripts:** `pip install numpy scipy opencv-python` (y `bpy` sólo para Blender). Para los `.luau` fuera de Studio, [Lune](https://lune-org.github.io/docs).

**Sin Claude también sirve:** las guías se leen solas y los módulos de [`scripts/roblox/`](skills/animacion-vfx-roblox/scripts/roblox) se copian a `ReplicatedStorage`.

<a id="reglas"></a>
## Las diez reglas
Están completas en [`SKILL.md`](skills/animacion-vfx-roblox/SKILL.md). Las que más cambian el resultado:

1. **El bloque del brazo va del codo a la mano; el de la pierna, de la rodilla al pie.** Pensado así deja de parecer un muñeco de madera.
2. **La carga es lenta, la salida es rápida.** Si las dos duran lo mismo, no pega.
3. **El cuerpo nunca se frena entero a la vez.** Cuando la mano termina, la cadera todavía se mueve.
4. **La mano llega de verdad:** menos de 0,05 studs en el cuadro del contacto.
5. **El efecto sale para donde va el golpe**, y se apaga. El aura se queda.
6. **Un solo dueño del brillo.** Dos cosas que suben el Bloom dejan la pantalla blanca.

<a id="animaciones"></a>
## Animaciones

Todas nuestras, viejas y nuevas, con **guion editable, tira de cuadros y clip para Studio**. [Ver la biblioteca completa →](skills/animacion-vfx-roblox/animaciones/README.md)

| Grupo | Cuántas |
|---|---|
| [Esperas de diez estilos](skills/animacion-vfx-roblox/animaciones/README.md#esperas) | 10 |
| [Golpes de once estilos](skills/animacion-vfx-roblox/animaciones/README.md#golpes) | 120 |
| [Cuerpo de un juego: moverse, volar, manejar, gente, emotes](skills/animacion-vfx-roblox/animaciones/README.md#juego) | 112 |
| [Semiultis de a dos](skills/animacion-vfx-roblox/animaciones/README.md#semis) | 10 |
| [Ultis cinemáticas de a dos](skills/animacion-vfx-roblox/animaciones/README.md#ultis) | 10 |
| [Combos nuevos: veloz, boxeo, tranquilo y tridente](skills/animacion-vfx-roblox/animaciones/README.md#nuevos) | 30 |

**Un combo escrito con la skill** ([guion](skills/animacion-vfx-roblox/ejemplos/practica.py) · [salida](skills/animacion-vfx-roblox/ejemplos/salida)):

![Combo de práctica, cuadro por cuadro](imagenes/combo.webp)

<details><summary><b>Quien lo recibe, la guardia y la caminata</b></summary>

![Reacción](imagenes/recibe.webp)
![Guardia](imagenes/guardia.webp)
![Caminata](imagenes/camina.webp)
</details>

<details><summary><b>Las diez esperas</b></summary>

![Esperas](skills/animacion-vfx-roblox/animaciones/tiras/esperas.webp)
</details>

<details><summary><b>Combos nuevos: veloz, boxeo y tridente</b></summary>

![Veloz](skills/animacion-vfx-roblox/animaciones/tiras/veloz.webp)
![Boxeo](skills/animacion-vfx-roblox/animaciones/tiras/boxeo.webp)
![Tridente](skills/animacion-vfx-roblox/animaciones/tiras/tridente.webp)
</details>

<details><summary><b>Una ulti entera, toma por toma</b></summary>

![Ulti de lucha](skills/animacion-vfx-roblox/animaciones/tiras/ultis/LUCHA.webp)
</details>

<a id="vfx"></a>
## VFX

**Hojas de golpes** dibujadas con código, en azul, brasa y jade ([`golpes.py`](skills/animacion-vfx-roblox/scripts/atlas/golpes.py)):

![Hojas de golpes](imagenes/ver_golpes.webp)

**Hojas de fuego** para auras ([`llamas.py`](skills/animacion-vfx-roblox/scripts/atlas/llamas.py)):

![Hojas de fuego](imagenes/ver_llamas.webp)

**Fulgor HD**, la skill de golpes y auras ([abrir](skills/vfx-golpes/SKILL.md)):

![Auras](imagenes/auras.webp)

<details><summary><b>Los doce golpes y las técnicas de Fulgor</b></summary>

![Golpes](imagenes/golpes-fulgor.webp)
![Técnicas](imagenes/especiales.webp)
![Láminas del taller](imagenes/los-ocho.webp)
</details>

Un golpe, por dentro: **núcleo blanco** (1–2 cuadros) → **masa de color** que sale en la dirección de la fuerza → **borde de tinta** → **aire** → **rebote en el piso** → **residuo**. Cada capa con su propio reloj. [La guía completa](skills/animacion-vfx-roblox/referencias/06-vfx-de-golpes.md) · [auras](skills/animacion-vfx-roblox/referencias/07-auras-y-fuego.md) · [polvo y destrucción](skills/animacion-vfx-roblox/referencias/08-polvo-tinta-y-destruccion.md)

<a id="graficos"></a>
## Gráficos, modelado y Blender

![Cuatro cuadros hechos con el camino de Blender](imagenes/bl.webp)

De un guion de texto sale la escena, el video y la animación para Roblox: [guía de Blender](skills/animacion-vfx-roblox/referencias/16-blender.md). Luz, cielo y luz volumétrica: [guía de luz](skills/animacion-vfx-roblox/referencias/09-luz-y-graficos.md).

**Modelo orgánico liviano**, 2.500 triángulos y cerrado ([`suave.py`](skills/animacion-vfx-roblox/scripts/modelado/suave.py)):

![Perro de ejemplo](imagenes/perro.webp)

<a id="guias"></a>
## Las 18 guías
| N.º | Guía | Qué hay |
|---|---|---|
| 01 | [El cuerpo R6 y sus poses](skills/animacion-vfx-roblox/referencias/01-cuerpo-r6.md) | medidas, ejes, dos puntos por miembro, qué no se puede doblar |
| 02 | [Tiempo, peso y smears](skills/animacion-vfx-roblox/referencias/02-tiempo-peso-smears.md) | carga lenta, salida rápida, contrapeso, cuánto dura cada cosa, cuándo un smear ayuda |
| 03 | [Golpes, combos, reacciones y caídas](skills/animacion-vfx-roblox/referencias/03-golpes-y-combos.md) | un golpe por dentro, patadas, cadenas, reacciones, caídas y rebotes |
| 04 | [Esperas, caminata, carrera y saltos](skills/animacion-vfx-roblox/referencias/04-caminar-esperar-saltar.md) | esperas vivas, pisada sin patinar, carrera, salto y caída |
| 05 | [Cámara y cinemáticas](skills/animacion-vfx-roblox/referencias/05-camara-y-cinematica.md) | lentes, cortes, seguimiento, sacudón, tomas de ulti |
| 06 | [VFX de golpes, por capas](skills/animacion-vfx-roblox/referencias/06-vfx-de-golpes.md) | capas, dirección, contacto, cuadros de impacto, apagado |
| 07 | [Auras, fuego y energía](skills/animacion-vfx-roblox/referencias/07-auras-y-fuego.md) | el aura como ronda de fogones plantados, llama dibujada, tres paletas |
| 08 | [Polvo, humo, tinta y destrucción](skills/animacion-vfx-roblox/referencias/08-polvo-tinta-y-destruccion.md) | polvo con sombra, tinta, grietas, escombros con peso |
| 09 | [Luz, cielo y gráficos](skills/animacion-vfx-roblox/referencias/09-luz-y-graficos.md) | exposición, un solo dueño del brillo, luz volumétrica, cielo, niveles de gráficos |
| 10 | [Escenarios, objetos y modelado](skills/animacion-vfx-roblox/referencias/10-escenarios-y-modelado.md) | escenarios con intención, objetos que no parezcan hechos por IA, pocos polígonos |
| 11 | [Rendimiento y carga](skills/animacion-vfx-roblox/referencias/11-rendimiento-y-carga.md) | presupuesto, pool, texturas, precarga, celular |
| 12 | [Llevarlo a Roblox](skills/animacion-vfx-roblox/referencias/12-roblox-por-dentro.md) | de los clips al juego: módulos, R6, Motor6D, réplica |
| 13 | [Publicar: imágenes, sonidos, versiones y claves](skills/animacion-vfx-roblox/referencias/13-publicar-y-claves.md) | Open Cloud, claves seguras, moderación, versiones |
| 14 | [Sonido](skills/animacion-vfx-roblox/referencias/14-sonido.md) | capas de un golpe, mezcla, permisos |
| 15 | [Pantalla y celular](skills/animacion-vfx-roblox/referencias/15-pantalla-y-celular.md) | barras, bordes seguros, botones táctiles, legibilidad |
| 16 | [De un guion de texto a Blender (y a Roblox)](skills/animacion-vfx-roblox/referencias/16-blender.md) | guion en texto → escena → video → Roblox |
| 17 | [Estudiar un video sin copiarlo](skills/animacion-vfx-roblox/referencias/17-estudiar-referencias.md) | qué se puede tomar de un video y qué no |
| 18 | [Probar, y qué tocar cuando algo se ve mal](skills/animacion-vfx-roblox/referencias/18-probar-y-corregir.md) | síntoma → causa → arreglo |

<a id="lecciones"></a>
## Las 61 lecciones
Para ir a fondo en un solo tema. [Índice por tema](skills/animacion-vfx-roblox/lecciones/README.md). Faltan números a propósito: quedaron afuera las que hablaban de un juego puntual.

<details><summary><b>Ver todas</b></summary>

[01 El cuerpo R6 y las coordenadas](skills/animacion-vfx-roblox/lecciones/01-rig-r6-y-coordenadas.md) · [02 Los 12 principios, traducidos a R6](skills/animacion-vfx-roblox/lecciones/02-doce-principios-en-r6.md) · [03 Tiempo y espaciado, con números](skills/animacion-vfx-roblox/lecciones/03-tiempo-y-espaciado.md) · [04 Soltura: que no se sienta robótico](skills/animacion-vfx-roblox/lecciones/04-soltura.md) · [05 Los brazos de R6: antebrazos sueltos](skills/animacion-vfx-roblox/lecciones/05-los-brazos.md) · [06 Poses: silueta, línea de acción y peso](skills/animacion-vfx-roblox/lecciones/06-poses-silueta-y-linea-de-accion.md) · [07 Exageración y smears](skills/animacion-vfx-roblox/lecciones/07-exageracion-y-smears.md) · [08 Anatomía de un golpe](skills/animacion-vfx-roblox/lecciones/08-anatomia-de-un-golpe.md) · [09 Combos y coreografía de a dos](skills/animacion-vfx-roblox/lecciones/09-combos-y-coreografia.md) · [10 Lanzamientos, caídas y rebotes](skills/animacion-vfx-roblox/lecciones/10-lanzamientos-caidas-y-rebotes.md) · [11 Armas pesadas (y livianas)](skills/animacion-vfx-roblox/lecciones/11-armas-pesadas.md) · [12 Esperas, giros, caminata, carrera y saltos](skills/animacion-vfx-roblox/lecciones/12-idles-giros-caminata-y-saltos.md) · [13 Cámara](skills/animacion-vfx-roblox/lecciones/13-camara.md) · [14 Efectos: qué son y cómo se arman](skills/animacion-vfx-roblox/lecciones/14-efectos.md) · [15 Luz, color y cuadros de impacto](skills/animacion-vfx-roblox/lecciones/15-luz-color-y-cuadros-de-impacto.md) · [16 Animación de interfaz](skills/animacion-vfx-roblox/lecciones/16-interfaz.md) · [17 Sonido](skills/animacion-vfx-roblox/lecciones/17-sonido.md) · [18 Estudiar una animación cuadro por cuadro](skills/animacion-vfx-roblox/lecciones/18-estudiar-un-video.md) · [20 El motor: escribir una animación en texto](skills/animacion-vfx-roblox/lecciones/20-motor-de-poses.md) · [21 Catálogo de efectos por código (`vfx.py` y `fx_base.py`)](skills/animacion-vfx-roblox/lecciones/21-catalogo-de-efectos.md) · [22 Render y entrega](skills/animacion-vfx-roblox/lecciones/22-render-y-entrega.md) · [23 Paso a paso: de cero a una pelea terminada](skills/animacion-vfx-roblox/lecciones/23-de-cero-a-una-pelea.md) · [24 Llevarlo a Roblox Studio](skills/animacion-vfx-roblox/lecciones/24-pasarlo-a-roblox.md) · [26 Reglas que salieron de corregir trabajos de verdad](skills/animacion-vfx-roblox/lecciones/26-reglas-que-salieron-de-corregir.md) · [27 Errores que ya se cometieron, y cómo se arreglaron](skills/animacion-vfx-roblox/lecciones/27-errores-y-arreglos.md) · [28 Glosario](skills/animacion-vfx-roblox/lecciones/28-glosario.md) · [30 Del guion al juego: esperas, golpes, semiultis y ultis en vivo](skills/animacion-vfx-roblox/lecciones/30-del-guion-al-juego.md) · [31 Todo el cuerpo del juego: que ninguna animación quede vieja](skills/animacion-vfx-roblox/lecciones/31-todo-el-cuerpo-del-juego.md) · [32 Golpes de principiante y cómo se ve el progreso](skills/animacion-vfx-roblox/lecciones/32-golpes-de-principiante-y-progreso.md) · [33 Actuar fuera de la pelea: menú, vitrina, historieta y nacimiento](skills/animacion-vfx-roblox/lecciones/33-actuacion-fuera-de-la-pelea.md) · [34 Lo que se siente en la mano: movimiento, bordes, cámara y congelados](skills/animacion-vfx-roblox/lecciones/34-el-jugador-en-la-mano.md) · [35 Efectos en Roblox a toda calidad](skills/animacion-vfx-roblox/lecciones/35-efectos-a-toda-calidad.md) · [36 Sonido de verdad: nada sintetizado](skills/animacion-vfx-roblox/lecciones/36-sonido-de-verdad.md) · [37 Interfaz del juego e íconos](skills/animacion-vfx-roblox/lecciones/37-interfaz-e-iconos.md) · [38 Modelar objetos y escenarios en Blender sin que parezcan hechos por una máquina](skills/animacion-vfx-roblox/lecciones/38-modelar-objetos-que-no-parezcan-ia.md) · [39 Trampas de Roblox y Luau que ya costaron tiempo](skills/animacion-vfx-roblox/lecciones/39-trampas-de-roblox.md) · [40 Probar sin Studio, medir y decir la verdad](skills/animacion-vfx-roblox/lecciones/40-probar-sin-studio.md) · [41 Archivos de otros: estudiar sin copiar y sin contagiarse](skills/animacion-vfx-roblox/lecciones/41-archivos-de-otros.md) · [42 Sostener un proyecto largo sin perder calidad (ni gastar de más)](skills/animacion-vfx-roblox/lecciones/42-trabajar-en-grande.md) · [43 Hacer legible una secuencia frenética](skills/animacion-vfx-roblox/lecciones/43-ritmo-y-legibilidad.md) · [44 Cómo estudiar una referencia de principio a fin](skills/animacion-vfx-roblox/lecciones/44-estudio-de-una-referencia.md) · [45 Dibujar la vida entera de un efecto](skills/animacion-vfx-roblox/lecciones/45-arquitectura-de-un-efecto.md) · [46 El cuerpo cae y la imagen sube](skills/animacion-vfx-roblox/lecciones/46-camara-y-trayecto.md) · [48 Cómo dejar una corrección que otra persona pueda usar](skills/animacion-vfx-roblox/lecciones/48-revision-y-continuidad.md) · [49 Peso, altura y una rodilla a tierra](skills/animacion-vfx-roblox/lecciones/49-apoyo-y-altura.md) · [50 Antebrazo libre y giro completo](skills/animacion-vfx-roblox/lecciones/50-giro-y-antebrazo.md) · [51 Deformar la pieza que se mueve](skills/animacion-vfx-roblox/lecciones/51-smear-del-cuerpo.md) · [52 El ritmo sobrevive al cambio de pantalla](skills/animacion-vfx-roblox/lecciones/52-ritmo-y-muestreo.md) · [53 El aura viaja con el personaje](skills/animacion-vfx-roblox/lecciones/53-aura-con-volumen.md) · [54 Dibujar materia que nace y se separa](skills/animacion-vfx-roblox/lecciones/54-fuego-que-se-rompe.md) · [55 El golpe se entiende con la luz apagada](skills/animacion-vfx-roblox/lecciones/55-impacto-en-tinta.md) · [56 Cámara que recuerda el espacio](skills/animacion-vfx-roblox/lecciones/56-camara-recuerdos-y-escala.md) · [57 Un sonido empieza antes de que pegue](skills/animacion-vfx-roblox/lecciones/57-la-muestra-que-pega.md) · [58 Del dibujo a una superficie jugable](skills/animacion-vfx-roblox/lecciones/58-del-dibujo-al-atlas.md) · [59 Integrar una mejora sin perder el juego](skills/animacion-vfx-roblox/lecciones/59-integrar-sin-romper.md) · [60 De una referencia a una decisión de animación](skills/animacion-vfx-roblox/lecciones/60-una-decision-por-referencia.md) · [61 Peso continuo: que no haga «pum pum pum»](skills/animacion-vfx-roblox/lecciones/61-peso-continuo-en-el-motor.md) · [62 MEMORIA: cómo se anima bien un R6 (leer esto ANTES de tocar una pieza)](skills/animacion-vfx-roblox/lecciones/62-animar-r6-goty.md) · [63 Las piernas: canillas sueltas](skills/animacion-vfx-roblox/lecciones/63-las-piernas-canillas-sueltas.md) · [64 VFX de punta a punta](skills/animacion-vfx-roblox/lecciones/64-vfx-de-punta-a-punta.md) · [65 Suelto, pesado y rápido](skills/animacion-vfx-roblox/lecciones/65-suelto-pesado-y-rapido.md)
</details>

<a id="herramientas"></a>
## Herramientas
| Quiero | Archivo |
|---|---|
| Escribir una animación con dos puntos por miembro | [`puntos.py`](skills/animacion-vfx-roblox/scripts/actuacion/puntos.py) + [`horno.py`](skills/animacion-vfx-roblox/scripts/actuacion/horno.py): resuelve, mide, dibuja la tira y exporta |
| Recocinar la biblioteca vieja / los combos nuevos / el tridente | [`biblioteca.py`](skills/animacion-vfx-roblox/scripts/blender/biblioteca.py) · [`nuevas.py`](skills/animacion-vfx-roblox/scripts/actuacion/nuevas.py) · [`tridente.py`](skills/animacion-vfx-roblox/scripts/actuacion/tridente.py) |
| Pasar clips a `.rbxm` y juntarlos | [`empaqueta.luau`](skills/animacion-vfx-roblox/scripts/nube/empaqueta.luau) |
| Dibujar hojas con mis colores | [`golpes.py`](skills/animacion-vfx-roblox/scripts/atlas/golpes.py) · [`llamas.py`](skills/animacion-vfx-roblox/scripts/atlas/llamas.py) |
| Armar un lugar de práctica con todo junto | [`arma_demo.luau`](skills/animacion-vfx-roblox/ejemplos/arma_demo.luau) |
| Subir imágenes, sonidos o una versión | [`nube.py`](skills/animacion-vfx-roblox/scripts/nube/nube.py): sin `--si` sólo ensaya |
| Escena y video en Blender | [`escena.py`](skills/animacion-vfx-roblox/scripts/blender/escena.py) · [`rinde.py`](skills/animacion-vfx-roblox/scripts/blender/rinde.py) · [`a_roblox.py`](skills/animacion-vfx-roblox/scripts/blender/a_roblox.py) |
| Compilar todo, medir fluidez, revisar un archivo ajeno | [`compila.luau`](skills/animacion-vfx-roblox/scripts/prueba/compila.luau) · [`fluidez.py`](skills/animacion-vfx-roblox/scripts/prueba/fluidez.py) · [`revisa_rbx.py`](skills/animacion-vfx-roblox/scripts/prueba/revisa_rbx.py) |

<a id="modulos"></a>
## Módulos de Luau
Van en `ReplicatedStorage`. Sin dependencias raras.

| Módulo | Qué hace |
|---|---|
| [`Clip`](skills/animacion-vfx-roblox/scripts/roblox/Clip.luau) · [`R6`](skills/animacion-vfx-roblox/scripts/roblox/R6.luau) · [`Peso`](skills/animacion-vfx-roblox/scripts/roblox/Peso.luau) | Reproduce los clips con miembros estirados, arma el cuerpo y le suma inercia |
| [`Impacto`](skills/animacion-vfx-roblox/scripts/roblox/Impacto.luau) · [`Smear`](skills/animacion-vfx-roblox/scripts/roblox/Smear.luau) · [`Dibujo`](skills/animacion-vfx-roblox/scripts/roblox/Dibujo.luau) | Golpe por capas, estela del miembro y hojas animadas |
| [`Aura`](skills/animacion-vfx-roblox/scripts/roblox/Aura.luau) · [`Polvo`](skills/animacion-vfx-roblox/scripts/roblox/Polvo.luau) · [`Caida`](skills/animacion-vfx-roblox/scripts/roblox/Caida.luau) | Fuego alrededor del cuerpo, polvo con sombra, cuerpos y escombros |
| [`Luz`](skills/animacion-vfx-roblox/scripts/roblox/Luz.luau) · [`Volumetrica`](skills/animacion-vfx-roblox/scripts/roblox/Volumetrica.luau) · [`Camara`](skills/animacion-vfx-roblox/scripts/roblox/Camara.luau) | Iluminación por nivel de gráficos, haces con sombra, cámara y sacudón |
| [`Borde`](skills/animacion-vfx-roblox/scripts/roblox/Borde.luau) · [`Precarga`](skills/animacion-vfx-roblox/scripts/roblox/Precarga.luau) | Capas hasta el borde de la pantalla del celular y carga con reintentos |

<a id="clave"></a>
## La clave de Roblox (Open Cloud)

> **La clave no está acá y no tiene que estar.** Este repositorio es público: hay robots que leen GitHub buscando claves y en minutos la usan a tu nombre. Va en tu máquina, nunca en una página.

1. **create.roblox.com → Open Cloud → API Keys → Create.**
2. Sólo los permisos que vas a usar, y sólo sobre tu experiencia:

| Para | Permiso |
|---|---|
| Subir imágenes, mallas y sonidos | Assets: Read + Write |
| Publicar una versión del lugar | universe-places: Write |
| Correr Luau en la nube | luau-execution-sessions: Write |
| Productos y pases | developer-product y game-pass: Read + Write |

3. Guardala donde los scripts la buscan:
```bash
mkdir -p ~/.roblox && chmod 700 ~/.roblox
nano ~/.roblox/clave && chmod 600 ~/.roblox/clave     # o la variable ROBLOX_CLAVE
```
4. Desde la carpeta de la skill, probá sin tocar nada y recién después subí:
```bash
python3 scripts/nube/nube.py imagenes hojas/ --creador TU_ID --ids ids.json        # ensayo
python3 scripts/nube/nube.py imagenes hojas/ --creador TU_ID --ids ids.json --si   # de verdad
```
5. Con `ids.json` listo, armá el lugar de práctica: `lune run ejemplos/arma_demo.luau ejemplos/salida/Clips.luau ids.json demo.rbxl`

Si alguna vez se filtró: **borrala y hacé otra**. Borrar el commit no alcanza. [Guía completa](skills/animacion-vfx-roblox/referencias/13-publicar-y-claves.md)

<a id="apoyo"></a>
## Skills de apoyo
| Skill | Cuándo |
|---|---|
| [`vfx-golpes`](skills/vfx-golpes/SKILL.md) | Auras y golpes HD, taller de dibujo, por qué en Studio se ve y publicado no |
| [`vfx-roblox`](skills/vfx-roblox/SKILL.md) | Efectos en malla por cuadro, salto cargado, calcar un movimiento |
| [`animador`](skills/animador/SKILL.md) | Los doce principios para cualquier cosa que se mueva |
| [`perfeccionista`](skills/perfeccionista/SKILL.md) | Revisar antes de entregar: medir en vez de suponer |
| [`decorador`](skills/decorador/SKILL.md) | Lugares con recorrido, foco y detalle |
| [`game-vfx`](skills/game-vfx/SKILL.md) | Planificar un efecto con presupuesto y versión liviana |
| [`super-animations`](skills/super-animations/SKILL.md) | Motion graphics y video por código |

<a id="pruebas"></a>
## Qué se probó y qué no
| Probado | Resultado |
|---|---|
| Demo en un emulador de Roblox | golpes, aura, luz, polvo y tres paletas se ven bien (las fotos de arriba) |
| Los 292 guiones cocinados de nuevo | 312 clips (las de a dos llevan dos), 15.712 cuadros, todos con sus siete piezas |
| Luau y Python | compilan todos |
| Blender | escena, render y exportación de dos guiones |
| `nube.py` | sólo en modo ensayo |

**Sin probar:** Roblox publicado, celulares de verdad, subidas reales e importar los `.rbxm` con el Animation Editor abierto. Si algo falla ahí, empezá por [la guía 18](skills/animacion-vfx-roblox/referencias/18-probar-y-corregir.md).

## Qué no hay
Personajes, música, voces ni videos de otros. Tampoco el material de estudio: donde una lección nombra un código como `V012`, es un video ajeno que no se incluye. Las animaciones son originales y se pueden usar y cambiar.
