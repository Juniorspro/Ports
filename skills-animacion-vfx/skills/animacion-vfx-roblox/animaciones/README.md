# Biblioteca de animaciones R6

Animaciones propias, viejas y nuevas, para usar de referencia o llevar a un juego. Cada una trae **el guion** (el texto que se edita), **la tira** (para mirarla de un vistazo) y **el clip** listo para Studio.

| Grupo | Cantidad | Guion | Tiras |
|---|---|---|---|
| [Esperas de diez estilos](#esperas) | 10 | [`poses_estilos.py`](../scripts/blender/poses_estilos.py) | [ver](tiras/esperas.webp) |
| [Golpes de once estilos](#golpes) | 120 | [`guiones/golpes/`](guiones/golpes) | una por estilo |
| [Cuerpo de un juego](#juego) (moverse, volar, manejar, gente, emotes) | 112 | [`guiones/juego/`](guiones/juego) | una por grupo |
| [Semiultis](#semis), de a dos | 10 | [`guiones/semis/`](guiones/semis) | una por estilo |
| [Ultis cinemáticas](#ultis), de a dos | 10 | [`guiones/ultis/`](guiones/ultis) | una por estilo |
| [Combos nuevos](#nuevos) (veloz, boxeo, tranquilo, tridente) | 30 | [`guiones/nuevas/`](guiones/nuevas) y [`guiones/tridente/`](guiones/tridente) | una por grupo |

## Meterlas en Studio
- **Todas juntas:** bajá [`clips/Todas.rbxm`](clips/Todas.rbxm) y en Studio *clic derecho → Insert from File*. Trae una carpeta por grupo.
- **Una sola:** el `.rbxm` de la tabla, igual. Es una `KeyframeSequence`: se abre desde el Animation Editor con un personaje **R6** elegido.
- **Con smears y miembros estirados:** el Animation Editor no guarda el estiramiento. Los combos nuevos traen además `Clips.luau`, que se reproduce con [`Clip.luau`](../scripts/roblox/Clip.luau).

## Cómo cambiarlas y volver a cocinarlas
```bash
python3 scripts/blender/biblioteca.py golpes:ka          # un estilo (necesita bpy)
python3 scripts/blender/biblioteca.py juego:heroe        # un archivo del grupo juego
python3 scripts/actuacion/nuevas.py boxeo                # combos nuevos (sólo numpy, scipy y opencv)
lune run animaciones/guiones/tridente/hornea.luau t.json && python3 scripts/actuacion/tridente.py t.json
lune run scripts/nube/empaqueta.luau animaciones/clips # pasa todo a .rbxm y rehace Todas.rbxm
```

## Las dos maneras de escribir
| | Vieja | Nueva |
|---|---|---|
| Unidad | 30 dibujos por segundo | 60 cuadros por segundo |
| Brazos y piernas | ángulos + dónde pisa el pie | dos puntos: codo → mano, rodilla → pie |
| Le sale mejor | poses fuertes, lectura de dibujo animado, ultis largas | contactos exactos, ráfagas, fluidez |
| Dónde se explica | las cabeceras de cada guion y [de cero a una pelea](../lecciones/23-de-cero-a-una-pelea.md) | [cuerpo R6](../referencias/01-cuerpo-r6.md) y `puntos.py` |

Si empezás algo hoy, usá la nueva. La vieja sirve para robar **poses, ideas y ritmo**.

<a id="esperas"></a>
## Esperas
**Mirá:** ninguna está quieta y ninguna respira igual. El estilo se reconoce por la silueta y por el gesto que interrumpe la respiración.

![Las diez esperas](tiras/esperas.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`CALLEJERO`](clips/esperas/CALLEJERO.rbxm) | 5.00 · da la vuelta | Pesado y tranquilo: afloja los hombros, se te viene un paso y amaga |
| [`BOXEO`](clips/esperas/BOXEO.rbxm) | 4.27 · da la vuelta | Rebota, esquiva para los dos lados y marca el doble jab |
| [`KARATE`](clips/esperas/KARATE.rbxm) | 5.00 · da la vuelta | Quieto como una piedra; junta, bloquea de golpe y gana medio paso |
| [`TAEKWONDO`](clips/esperas/TAEKWONDO.rbxm) | 4.20 · da la vuelta | De costado, a los saltitos: entra, arma la pierna dos veces y sale |
| [`CAPOEIRA`](clips/esperas/CAPOEIRA.rbxm) | 3.73 · da la vuelta | Ginga de verdad: un pie siempre va atrás, el brazo contrario cubre; a la cuarta se mete por abajo |
| [`MUAY THAI`](clips/esperas/MUAY%20THAI.rbxm) | 4.40 · da la vuelta | Alto, marca el compás con el pie de adelante, sube la rodilla y te mide con la mano larga |
| [`GRULLA`](clips/esperas/GRULLA.rbxm) | 5.20 · da la vuelta | Equilibrio perfecto en un pie; las alas suben, y cae con los dos brazos en un solo golpe |
| [`LUCHA`](clips/esperas/LUCHA.rbxm) | 4.67 · da la vuelta | Un ropero: busca el agarre, cambia de altura para tirarse a las piernas y manotea |
| [`TAMBALEO`](clips/esperas/TAMBALEO.rbxm) | 5.33 · da la vuelta | Parece que se cae, y de golpe está plantado en guardia |
| [`BESTIA`](clips/esperas/BESTIA.rbxm) | 5.00 · da la vuelta | De pie, encorvado sobre la presa: respira hondo, gira la cabeza de golpe y arma el zarpazo |

<a id="golpes"></a>
## Golpes
**Mirá:** el cuadro con `*` es el contacto. Contá cuántos cuadros hay antes (carga) y cuántos después (vuelta): ahí está el peso.

### Callejero
Pesado, sin técnica: la fuerza sale de tirarse encima. Guion: [`calle.txt`](guiones/golpes/calle.txt)

![Golpes de Callejero](tiras/golpes_calle.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`g_jab`](clips/golpes/g_jab.rbxm) | 0.50 | Recto de adelante, corto y seco: sale y vuelve por la misma línea |
| [`g_cruz`](clips/golpes/g_cruz.rbxm) | 0.60 | Derecha cruzada con el cuerpo entero |
| [`g_gancho`](clips/golpes/g_gancho.rbxm) | 0.67 | Gancho abierto de zurda |
| [`g_media`](clips/golpes/g_media.rbxm) | 0.63 | Circular a las costillas |
| [`g_rafaga`](clips/golpes/g_rafaga.rbxm) | 1.57 | Nueve manos sin aire y una última cargada |
| [`g_upper`](clips/golpes/g_upper.rbxm) | 1.03 | Cohete: se hunde y sale con el puño para el cielo |
| [`g_luna`](clips/golpes/g_luna.rbxm) | 1.17 | Patada de luna: mortal para atrás y el pie sube con él |
| [`g_martillo`](clips/golpes/g_martillo.rbxm) | 1.17 | Yunque: las dos manos juntas, de arriba al piso |
| [`g_palma`](clips/golpes/g_palma.rbxm) | 1.03 | Cañonazo: palma con las piernas clavadas |
| [`g_onda`](clips/golpes/g_onda.rbxm) | 1.37 | Onda: junta las manos en la cadera, tiembla y empuja con las dos |
| [`g_cometa`](clips/golpes/g_cometa.rbxm) | 1.03 | Puño volador a la carrera |
| [`ga_puno`](clips/golpes/ga_puno.rbxm) | 0.47 | En el aire: puño cruzado |
| [`ga_patada`](clips/golpes/ga_patada.rbxm) | 0.57 | En el aire: patada con la vuelta entera del cuerpo |
| [`ga_azote`](clips/golpes/ga_azote.rbxm) | 0.63 | En el aire: los dos brazos juntos, de arriba para abajo |
| [`ga_tijera`](clips/golpes/ga_tijera.rbxm) | 0.63 | En el aire: tijera, dos patadas seguidas |
| [`g_codo`](clips/golpes/g_codo.rbxm) | 0.60 | Codo horizontal: el antebrazo se cierra y la punta corta de afuera a adentro (el `mt2` de Muay thai, arrancando desde la guardia callejera) |
| [`g_reves`](clips/golpes/g_reves.rbxm) | 0.73 | Vuelta entera con el dorso del ala (el `gr3` de Grulla, arrancando desde la guardia callejera) |
| [`g_cuerpo`](clips/golpes/g_cuerpo.rbxm) | 0.53 | Derecha al cuerpo: se zambulle debajo de la guardia (el `bxk1` de Boxeo, arrancando desde la guardia callejera) |
| [`g_zarpa`](clips/golpes/g_zarpa.rbxm) | 0.60 | Zarpazo de arriba a abajo (el `be1` de Bestia, arrancando desde la guardia callejera) |
| [`g_baja`](clips/golpes/g_baja.rbxm) | 0.63 | Patada baja: la canilla corta el muslo, el brazo se va para atrás (el `mtk1` de Muay thai, arrancando desde la guardia callejera) |
| [`g_alta`](clips/golpes/g_alta.rbxm) | 0.70 | Circular alta de atrás, con toda la cadera (el `tkk3` de Taekwondo, arrancando desde la guardia callejera) |
| [`g_atras`](clips/golpes/g_atras.rbxm) | 0.77 | Patada hacia atrás: gira, mira por arriba del hombro y sale como una lanza (el `tk3` de Taekwondo, arrancando desde la guardia callejera) |
| [`g_rodilla`](clips/golpes/g_rodilla.rbxm) | 0.67 | Rodilla con agarre: tira la cabeza para abajo y sube la rodilla (el `mtk3` de Muay thai, arrancando desde la guardia callejera) |
| [`g_barrido`](clips/golpes/g_barrido.rbxm) | 0.90 | Barrida: se pliega hasta el piso y la pierna larga da la vuelta (el `grk3` de Grulla, arrancando desde la guardia callejera) |
| [`g_hacha`](clips/golpes/g_hacha.rbxm) | 0.83 | Hachazo: la pierna sube derecha hasta el cielo y cae (el `tkk1` de Taekwondo, arrancando desde la guardia callejera) |
| [`g_tornado`](clips/golpes/g_tornado.rbxm) | 1.30 | 540: sube girando, primera patada, sigue girando y remata con la otra (el `tkf1` de Taekwondo, arrancando desde la guardia callejera) |
| [`g_doblepata`](clips/golpes/g_doblepata.rbxm) | 1.23 | Patada voladora con los dos pies y cae de espaldas (el `luk3` de Lucha, arrancando desde la guardia callejera) |
| [`g_molino`](clips/golpes/g_molino.rbxm) | 1.43 | Helicóptero: gira parado de manos con las piernas recogidas en L (el `cpf2` de Capoeira, arrancando desde la guardia callejera) |
| [`g_talon`](clips/golpes/g_talon.rbxm) | 1.10 | Media luna: mortal de frente y los dos talones caen de arriba (el `cpf3` de Capoeira, arrancando desde la guardia callejera) |
| [`g_vuela`](clips/golpes/g_vuela.rbxm) | 1.10 | Flecha: vuela de canto con una pierna clavada adelante y la otra recogida (el `tkf3` de Taekwondo, arrancando desde la guardia callejera) |
| [`g_rueda`](clips/golpes/g_rueda.rbxm) | 0.97 | Rueda sin rodar: una mano al piso, el cuerpo se da vuelta y las dos piernas caen juntas (el `cpk3` de Capoeira, arrancando desde la guardia callejera) |

### Boxeo
Manos cortas, cadera y cabeza que nunca se quedan en el mismo lugar. Guion: [`bx.txt`](guiones/golpes/bx.txt)

![Golpes de Boxeo](tiras/golpes_bx.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`bx1`](clips/golpes/bx1.rbxm) | 0.47 | Jab de zurda: se achica, mete el hombro y vuelve por otro lado |
| [`bx2`](clips/golpes/bx2.rbxm) | 0.57 | Directo de derecha: gira toda la cadera y el talón de atrás |
| [`bx3`](clips/golpes/bx3.rbxm) | 0.60 | Gancho de zurda: se carga abajo, el codo sube y pivotea entero |
| [`bxk1`](clips/golpes/bxk1.rbxm) | 0.53 | Derecha al cuerpo: se zambulle debajo de la guardia |
| [`bxk2`](clips/golpes/bxk2.rbxm) | 0.67 | Gancho de abajo: la mano sale del piso y termina arriba de la cabeza |
| [`bxk3`](clips/golpes/bxk3.rbxm) | 0.73 | Voleado: la derecha va por atrás, pasa por arriba y cae como un martillo |
| [`bxf1`](clips/golpes/bxf1.rbxm) | 1.50 | Ametralladora: cinco cortas sin volver y, después de un silencio, la larga |
| [`bxf2`](clips/golpes/bxf2.rbxm) | 1.03 | Gancho estelar: salta adentro girando y pega con todo el cuerpo en el aire |
| [`bxf3`](clips/golpes/bxf3.rbxm) | 1.17 | A la luna: baja hasta el piso y sube con las piernas, el hombro y la mano |

### Karate
Líneas rectas, un golpe y se clava. Guion: [`ka.txt`](guiones/golpes/ka.txt)

![Golpes de Karate](tiras/golpes_ka.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`ka1`](clips/golpes/ka1.rbxm) | 0.53 | Puño avanzando: da el paso con la derecha |
| [`ka2`](clips/golpes/ka2.rbxm) | 0.60 | Puño invertido, abajo y profundo |
| [`ka3`](clips/golpes/ka3.rbxm) | 0.60 | Filo de mano: se cruza al hombro contrario y abre como una puerta |
| [`kak1`](clips/golpes/kak1.rbxm) | 0.63 | Patada de frente: rodilla al pecho, látigo y vuelta |
| [`kak2`](clips/golpes/kak2.rbxm) | 0.70 | Patada de costado: se pone de canto y empuja con el talón |
| [`kak3`](clips/golpes/kak3.rbxm) | 0.87 | Talón girando: da la espalda y el talón pasa como una guadaña |
| [`kaf1`](clips/golpes/kaf1.rbxm) | 1.37 | Mil puños: tres secos clavados y el último con todo el cuerpo |
| [`kaf2`](clips/golpes/kaf2.rbxm) | 1.17 | Patada dragón: una para subir y la otra en el aire |
| [`kaf3`](clips/golpes/kaf3.rbxm) | 1.17 | Rompepiedras: sube el puño, silencio, y lo baja hasta el suelo |

### Taekwondo
Todo piernas; la rodilla sube antes que el pie. Guion: [`tk.txt`](guiones/golpes/tk.txt)

![Golpes de Taekwondo](tiras/golpes_tk.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`tk1`](clips/golpes/tk1.rbxm) | 0.50 | Lateral con la de adelante, sin avisar |
| [`tk2`](clips/golpes/tk2.rbxm) | 0.60 | Circular con la de adelante, arriba |
| [`tk3`](clips/golpes/tk3.rbxm) | 0.77 | Patada hacia atrás: gira, mira por arriba del hombro y sale como una lanza |
| [`tkk1`](clips/golpes/tkk1.rbxm) | 0.83 | Hachazo: la pierna sube derecha hasta el cielo y cae |
| [`tkk2`](clips/golpes/tkk2.rbxm) | 0.83 | Doble circular sin bajar la pierna: a las costillas y a la cabeza |
| [`tkk3`](clips/golpes/tkk3.rbxm) | 0.70 | Circular alta de atrás, con toda la cadera |
| [`tkf1`](clips/golpes/tkf1.rbxm) | 1.30 | 540: sube girando, primera patada, sigue girando y remata con la otra |
| [`tkf2`](clips/golpes/tkf2.rbxm) | 1.30 | Mil talones: cuatro cortas con la misma pierna, la carga atrás y la clava |
| [`tkf3`](clips/golpes/tkf3.rbxm) | 1.10 | Flecha: vuela de canto con una pierna clavada adelante y la otra recogida |

### Capoeira
Nunca para: cada golpe sale de la vuelta anterior. Guion: [`cp.txt`](guiones/golpes/cp.txt)

![Golpes de Capoeira](tiras/golpes_cp.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`cp1`](clips/golpes/cp1.rbxm) | 0.57 | Galopante: cachetada larga que sale del balanceo |
| [`cp2`](clips/golpes/cp2.rbxm) | 0.60 | Codazo de costado con paso cruzado |
| [`cp3`](clips/golpes/cp3.rbxm) | 0.70 | Cabezazo: se agacha entre los brazos abiertos y sube con la frente |
| [`cpk1`](clips/golpes/cpk1.rbxm) | 0.67 | Media luna de frente: la pierna barre de afuera hacia adentro |
| [`cpk2`](clips/golpes/cpk2.rbxm) | 0.83 | Armada: gira de espaldas y la pierna sale recta como un aspa |
| [`cpk3`](clips/golpes/cpk3.rbxm) | 0.97 | Rueda sin rodar: una mano al piso, el cuerpo se da vuelta y las dos piernas caen juntas |
| [`cpf1`](clips/golpes/cpf1.rbxm) | 1.10 | Compás: las manos al piso, mira entre las piernas y el talón da la vuelta entera |
| [`cpf2`](clips/golpes/cpf2.rbxm) | 1.43 | Helicóptero: gira parado de manos con las piernas recogidas en L |
| [`cpf3`](clips/golpes/cpf3.rbxm) | 1.10 | Media luna: mortal de frente y los dos talones caen de arriba |

### Muay thai
Codos y rodillas, el cuerpo entero detrás. Guion: [`mt.txt`](guiones/golpes/mt.txt)

![Golpes de Muay thai](tiras/golpes_mt.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`mt1`](clips/golpes/mt1.rbxm) | 0.50 | Directo corto empujado por la cadera |
| [`mt2`](clips/golpes/mt2.rbxm) | 0.60 | Codo horizontal: el antebrazo se cierra y la punta corta de afuera a adentro |
| [`mt3`](clips/golpes/mt3.rbxm) | 0.80 | Codo girando: vuelta entera y el codo sale por atrás |
| [`mtk1`](clips/golpes/mtk1.rbxm) | 0.63 | Patada baja: la canilla corta el muslo, el brazo se va para atrás |
| [`mtk2`](clips/golpes/mtk2.rbxm) | 0.67 | Empujón de frente: rodilla arriba y la planta empuja |
| [`mtk3`](clips/golpes/mtk3.rbxm) | 0.67 | Rodilla con agarre: tira la cabeza para abajo y sube la rodilla |
| [`mtf1`](clips/golpes/mtf1.rbxm) | 1.03 | Rodilla voladora |
| [`mtf2`](clips/golpes/mtf2.rbxm) | 1.37 | Taladro: no suelta la nuca y mete rodilla, rodilla, rodilla… y la última lo levanta |
| [`mtf3`](clips/golpes/mtf3.rbxm) | 1.10 | Codo del tigre: salta y baja la punta del codo desde arriba |

### Grulla
Arcos largos y equilibrio en un pie. Guion: [`gr.txt`](guiones/golpes/gr.txt)

![Golpes de Grulla](tiras/golpes_gr.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`gr1`](clips/golpes/gr1.rbxm) | 0.53 | Pico: la mano sube y cae de punta |
| [`gr2`](clips/golpes/gr2.rbxm) | 0.60 | Ala que barre: el brazo entero, de atrás hacia adelante |
| [`gr3`](clips/golpes/gr3.rbxm) | 0.73 | Vuelta entera con el dorso del ala |
| [`grk1`](clips/golpes/grk1.rbxm) | 0.73 | La patada de la grulla: silencio con las alas arriba y sube de punta |
| [`grk2`](clips/golpes/grk2.rbxm) | 0.63 | Abanico: la pierna de adentro para afuera, el cuerpo echado atrás |
| [`grk3`](clips/golpes/grk3.rbxm) | 0.90 | Barrida: se pliega hasta el piso y la pierna larga da la vuelta |
| [`grf1`](clips/golpes/grf1.rbxm) | 1.17 | Vuelo de grulla |
| [`grf2`](clips/golpes/grf2.rbxm) | 1.30 | Mil plumas: trompo con las alas; sube girando |
| [`grf3`](clips/golpes/grf3.rbxm) | 1.30 | Pico de hierro: sube con las alas, se queda, y cae en picada |

### Lucha
Agarres y peso muerto. Guion: [`lu.txt`](guiones/golpes/lu.txt)

![Golpes de Lucha](tiras/golpes_lu.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`lu1`](clips/golpes/lu1.rbxm) | 0.67 | Cachetazo de oso: el brazo abierto de par en par |
| [`lu2`](clips/golpes/lu2.rbxm) | 0.67 | Hachazo de revés: cruza el brazo y lo abre de golpe |
| [`lu3`](clips/golpes/lu3.rbxm) | 0.77 | Cabezazo: lo agarra de los hombros, se echa atrás y baja la frente |
| [`luk1`](clips/golpes/luk1.rbxm) | 0.77 | La gran bota: tres pasos en uno y la suela a la cara |
| [`luk2`](clips/golpes/luk2.rbxm) | 0.77 | Carga de hombro: se hace chiquito y embiste |
| [`luk3`](clips/golpes/luk3.rbxm) | 1.23 | Patada voladora con los dos pies y cae de espaldas |
| [`luf1`](clips/golpes/luf1.rbxm) | 1.17 | Lazo: gira entero y pasa el brazo de largo |
| [`luf2`](clips/golpes/luf2.rbxm) | 1.57 | Plancha: se tira de arriba con todo el cuerpo acostado |
| [`luf3`](clips/golpes/luf3.rbxm) | 1.63 | Suplex: lo abraza, se arquea y lo revolea para atrás |

### Tambaleo
Parece un error hasta que pega. Guion: [`bo.txt`](guiones/golpes/bo.txt)

![Golpes de Tambaleo](tiras/golpes_bo.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`bo1`](clips/golpes/bo1.rbxm) | 0.77 | Se va para atrás, casi se cae, y la mano sale sola |
| [`bo2`](clips/golpes/bo2.rbxm) | 0.70 | Gancho cayéndose de costado |
| [`bo3`](clips/golpes/bo3.rbxm) | 0.77 | Los dos puños juntos, de abajo, con un salto torcido |
| [`bok1`](clips/golpes/bok1.rbxm) | 0.83 | Se cae de espaldas y la patada sube |
| [`bok2`](clips/golpes/bok2.rbxm) | 0.67 | Tropieza y la planta sale de frente |
| [`bok3`](clips/golpes/bok3.rbxm) | 1.10 | Se da vuelta entero y el talón cae como un borracho en la cama |
| [`bof1`](clips/golpes/bof1.rbxm) | 1.57 | Molinete: los brazos como aspas, pierde el equilibrio y el último lo tira con el cuerpo |
| [`bof2`](clips/golpes/bof2.rbxm) | 1.30 | «perdón»: se resbala y lo choca con la espalda |
| [`bof3`](clips/golpes/bof3.rbxm) | 1.30 | Qué mareo: trompo inclinado con los brazos y la pierna sueltos |

### Bestia
Zarpazos y saltos desde abajo. Guion: [`be.txt`](guiones/golpes/be.txt)

![Golpes de Bestia](tiras/golpes_be.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`be1`](clips/golpes/be1.rbxm) | 0.60 | Zarpazo de arriba a abajo |
| [`be2`](clips/golpes/be2.rbxm) | 0.60 | El otro zarpazo, de costado y desde abajo |
| [`be3`](clips/golpes/be3.rbxm) | 0.87 | Se abalanza con las dos garras |
| [`bek1`](clips/golpes/bek1.rbxm) | 0.87 | Embiste con la cabeza como un toro |
| [`bek2`](clips/golpes/bek2.rbxm) | 0.97 | Coz: las manos al piso y las dos patas salen para atrás |
| [`bek3`](clips/golpes/bek3.rbxm) | 0.97 | Barrida en cuatro patas |
| [`bef1`](clips/golpes/bef1.rbxm) | 1.57 | Desgarro: cinco zarpazos sin respirar y uno desde el cielo |
| [`bef2`](clips/golpes/bef2.rbxm) | 1.50 | Terremoto: se para en dos patas, ruge y clava los dos puños |
| [`bef3`](clips/golpes/bef3.rbxm) | 1.43 | Sierra: dos vueltas en el aire con las garras adelante y cae clavado |

### Principiante
Cómo pega alguien que no sabe: hombro duro, sin cadera. Sirve para el nivel 1 y para comparar. Guion: [`nv.txt`](guiones/golpes/nv.txt)

![Golpes de Principiante](tiras/golpes_nv.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`nv1`](clips/golpes/nv1.rbxm) | 0.87 | Trompada abierta: se tira para atrás y revolea el brazo entero |
| [`nv2`](clips/golpes/nv2.rbxm) | 0.90 | La otra mano, desde abajo del cinturón: gira tan fuerte que casi se cae |
| [`nv3`](clips/golpes/nv3.rbxm) | 1.10 | Mazazo a dos manos por arriba de la cabeza, con saltito |
| [`nvk1`](clips/golpes/nvk1.rbxm) | 0.97 | Patadón de puerta: junta la rodilla y empuja con la planta |
| [`nvk2`](clips/golpes/nvk2.rbxm) | 1.10 | Patada revoleada: pone todo, gira de más y sale trastabillando |
| [`nvf1`](clips/golpes/nvf1.rbxm) | 1.37 | Remate: agarra envión con todo el brazo en molinete y descarga |
| [`nvf2`](clips/golpes/nvf2.rbxm) | 1.23 | Remate: se tira entero de hombro |
| [`nvf3`](clips/golpes/nvf3.rbxm) | 1.37 | Remate de patada: salto con los dos pies adelante, cae sentado y se para |

<a id="juego"></a>
## Cuerpo de un juego

### Moverse
Caminar, correr, saltar, caer, trepar, barras, bordes y poderes. Guion: [`heroe.txt`](guiones/juego/heroe.txt)

![Moverse](tiras/juego_heroe.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`m_quieto`](clips/juego/m_quieto.rbxm) | 5.63 · da la vuelta | Parado, suelto: carga un lado, mira, acomoda el hombro y vuelve |
| [`m_agacha`](clips/juego/m_agacha.rbxm) | 3.23 · da la vuelta | Agazapado, listo: respira con la espalda y espía a los costados |
| [`m_gateo`](clips/juego/m_gateo.rbxm) | 0.97 · da la vuelta | Gateando por abajo de algo: el lomo hace una ola, la cabeza mira adelante |
| [`m_frena`](clips/juego/m_frena.rbxm) | 1.17 | Frena de golpe: se cruza, se clava, los brazos siguen de largo y vuelven |
| [`m_gira`](clips/juego/m_gira.rbxm) | 0.50 | Cambio de dirección patinando |
| [`m_salto_c`](clips/juego/m_salto_c.rbxm) | 1.03 | Salto corriendo: se estira en diagonal, junta todo, flota y abre para caer |
| [`m_salto_q`](clips/juego/m_salto_q.rbxm) | 1.03 | Salto parado: dispara para arriba, los brazos primero |
| [`m_salto_i`](clips/juego/m_salto_i.rbxm) | 0.97 | Salto con impulso: sale acostado como una flecha y se arma en el aire |
| [`m_caida`](clips/juego/m_caida.rbxm) | 0.83 · da la vuelta | Cayendo: el aire le levanta los brazos, las piernas buscan el piso |
| [`m_flip`](clips/juego/m_flip.rbxm) | 0.83 | Mortal: se hace una bolita, no del todo pareja, y se abre (el giro lo pone el juego) |
| [`m_aspa`](clips/juego/m_aspa.rbxm) | 0.83 | Vuelta de costado: estirado, las piernas hacen tijera |
| [`m_dash`](clips/juego/m_dash.rbxm) | 0.33 | Impulso en el aire: horizontal, brazos tirados para atrás |
| [`m_picada`](clips/juego/m_picada.rbxm) | 0.43 · da la vuelta | Clavada: una pierna es una lanza, todo lo demás queda atrás |
| [`m_heroe`](clips/juego/m_heroe.rbxm) | 0.90 | Cae en tres apoyos, aguanta con el peso encima y se para despacio |
| [`m_aterra`](clips/juego/m_aterra.rbxm) | 0.63 | Caída común: absorbe con todo el cuerpo, los brazos llegan tarde |
| [`m_aterra_f`](clips/juego/m_aterra_f.rbxm) | 1.03 | Caída fuerte: casi toca el piso con la mano, sacude la cabeza y sube |
| [`m_rodada`](clips/juego/m_rodada.rbxm) | 0.63 | Rodada por el hombro: mano, hombro, lomo y sale corriendo |
| [`m_desliza0`](clips/juego/m_desliza0.rbxm) | 0.33 | Se tira: la pierna sale antes que el cuerpo |
| [`m_desliza`](clips/juego/m_desliza.rbxm) | 0.90 · da la vuelta | Deslizándose: la mano de atrás roza el piso, el otro brazo hace contrapeso |
| [`m_sube`](clips/juego/m_sube.rbxm) | 0.50 · da la vuelta | Trepa la pared a los manotazos |
| [`m_borde`](clips/juego/m_borde.rbxm) | 3.23 · da la vuelta | Colgado del borde: el cuerpo pesa, las piernas bailan cada una por su lado |
| [`m_borde_a`](clips/juego/m_borde_a.rbxm) | 0.70 · da la vuelta | Agarrado, se corre de costado a los tirones |
| [`m_trepa`](clips/juego/m_trepa.rbxm) | 1.53 | Del borde al techo: tirón, panza, rodilla y arriba |
| [`m_valla`](clips/juego/m_valla.rbxm) | 0.70 | Pasa la baranda: una mano, las piernas van juntas por el costado |
| [`m_cuelga`](clips/juego/m_cuelga.rbxm) | 3.63 · da la vuelta | Colgado de la barra, quieto: se bambolea solo |
| [`m_balanceo`](clips/juego/m_balanceo.rbxm) | 1.10 · da la vuelta | Envión en la barra: patea adelante, se arquea atrás |
| [`m_mono`](clips/juego/m_mono.rbxm) | 0.70 | Pasa de una barra a la otra: suelta la derecha y se tira |
| [`m_nado`](clips/juego/m_nado.rbxm) | 1.10 · da la vuelta | Crol: el hombro sale primero, el brazo entra estirado |
| [`m_flota`](clips/juego/m_flota.rbxm) | 2.03 · da la vuelta | Flotando parado: los brazos reman abiertos y las piernas pedalean |
| [`m_bucea`](clips/juego/m_bucea.rbxm) | 1.30 · da la vuelta | Brazada de rana: junta, estira, desliza |
| [`m_recto`](clips/juego/m_recto.rbxm) | 0.50 · da la vuelta | Vuelta entera en la barra: todo el cuerpo es una línea que cimbra |
| [`m_estira`](clips/juego/m_estira.rbxm) | 0.37 | Se estira para llegar a la barra: un brazo llega antes |

### Marchas calculadas
Costado, atrás, agachado, por la pared: salen de una fórmula con zancada, rumbo y peso (`MAR` en `movidas.py`).

![Marchas calculadas](tiras/juego_marchas.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`m_costado`](clips/juego/m_costado.rbxm) | 0.83 · da la vuelta | Paso de costado |
| [`m_costado_c`](clips/juego/m_costado_c.rbxm) | 0.57 · da la vuelta | Carrera de costado |
| [`m_atras`](clips/juego/m_atras.rbxm) | 0.97 · da la vuelta | Caminar para atrás |
| [`m_atras_c`](clips/juego/m_atras_c.rbxm) | 0.60 · da la vuelta | Correr para atrás |
| [`m_agacha_c`](clips/juego/m_agacha_c.rbxm) | 0.83 · da la vuelta | Avanzar agachado |
| [`m_equil`](clips/juego/m_equil.rbxm) | 1.03 · da la vuelta | Equilibrio sobre una barra, brazos abiertos |
| [`l_camina`](clips/juego/l_camina.rbxm) | 0.77 · da la vuelta | Caminar cargando algo, espalda pesada |
| [`m_estrecho`](clips/juego/m_estrecho.rbxm) | 0.70 · da la vuelta | De costado y pegado a la pared |
| [`m_pared`](clips/juego/m_pared.rbxm) | 0.53 · da la vuelta | Correr por la pared |

### Volar
Cada pose está parada; el juego la inclina hacia donde va. Guion: [`vuelo.txt`](guiones/juego/vuelo.txt)

![Volar](tiras/juego_vuelo.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`v_sale`](clips/juego/v_sale.rbxm) | 0.70 | Segundo toque: se encoge en el aire, la energía lo levanta de los hombros y las piernas quedan colgando |
| [`v_flota`](clips/juego/v_flota.rbxm) | 5.03 · da la vuelta | Flotando: una pierna larga y la otra recogida, los brazos sueltos abajo; sube y baja respirando, y a mitad mira a un costado y se reacomoda |
| [`v_va`](clips/juego/v_va.rbxm) | 1.63 · da la vuelta | Vuelo tranquilo: pecho adelante, un puño busca y el otro brazo queda atrás; las piernas estelan |
| [`v_corre`](clips/juego/v_corre.rbxm) | 0.90 · da la vuelta | A fondo: una flecha. Los dos brazos pegados atrás, la cabeza corta el aire, el cuerpo vibra |
| [`v_frena`](clips/juego/v_frena.rbxm) | 0.77 | Frena en el aire: las piernas pasan de largo para adelante, los brazos se abren como freno y vuelve a flotar |
| [`v_posa`](clips/juego/v_posa.rbxm) | 1.03 | Roza el piso y se posa: baja una punta, la otra, dobla y se para con calma |

### Golpes volando
El cuerpo entero va detrás del golpe. Guion: [`golpes_vuelo.txt`](guiones/juego/golpes_vuelo.txt)

![Golpes volando](tiras/juego_golpes_vuelo.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`gv_puno`](clips/juego/gv_puno.rbxm) | 0.57 | Puñetazo de cometa: derecha adelante y el cuerpo estirado |
| [`gv_gancho`](clips/juego/gv_gancho.rbxm) | 0.63 | Gancho girando sobre sí mismo |
| [`gv_patada`](clips/juego/gv_patada.rbxm) | 0.63 | Patada lanza: acostado para atrás, una pierna adelante y la otra guardada |
| [`gv_talon`](clips/juego/gv_talon.rbxm) | 0.73 | Mortal para adelante y talón de arriba |
| [`gv_meteoro`](clips/juego/gv_meteoro.rbxm) | 0.83 | Se arquea con las dos manos atrás y baja el mazazo doblando todo el cuerpo |
| [`gv_rafaga`](clips/juego/gv_rafaga.rbxm) | 0.93 | Lluvia de puños acostado en el aire y el último con todo |
| [`gv_helice`](clips/juego/gv_helice.rbxm) | 0.87 | Hélice: tres vueltas con una pierna de aspa |

### Autos
Subir, manejar, bajar, salir despedido. Guion: [`autos.txt`](guiones/juego/autos.txt)

![Autos](tiras/juego_autos.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`x_maneja`](clips/juego/x_maneja.rbxm) | 4.03 | La muestrea el juego: 0 todo a un lado, 60 derecho, 120 al otro (abajo se achica a 31 poses) |
| [`x_pasajero`](clips/juego/x_pasajero.rbxm) | 3.03 · da la vuelta | Acompañante: apoyado en la puerta, mira por la ventanilla y golpetea la rodilla |
| [`x_aterra`](clips/juego/x_aterra.rbxm) | 0.43 · da la vuelta | El conductor muerto de miedo, tirado contra la otra puerta |
| [`x_alto`](clips/juego/x_alto.rbxm) | 1.17 | Le para el auto con la mano: planta el pie, la palma llega última y aguanta |
| [`x_manija`](clips/juego/x_manija.rbxm) | 1.03 | Se asoma a la ventanilla, apoya un brazo en el techo y busca la manija sin mirar |
| [`x_jala`](clips/juego/x_jala.rbxm) | 0.77 | Tironea la puerta con todo el cuerpo, no con el brazo |
| [`x_arranca`](clips/juego/x_arranca.rbxm) | 1.57 | Mete los dos brazos, lo saca de un tirón, gira entero y lo revolea |
| [`x_sube`](clips/juego/x_sube.rbxm) | 1.30 | Se sienta de espaldas, agacha la cabeza y mete las piernas mientras gira |
| [`x_entra`](clips/juego/x_entra.rbxm) | 1.30 | Sin chofer que sacar: pierna derecha adentro, se deja caer y mete la otra |
| [`x_cierra`](clips/juego/x_cierra.rbxm) | 1.03 | Portazo con la zurda, llave con la derecha, las dos al volante |
| [`x_baja`](clips/juego/x_baja.rbxm) | 1.03 | Sale de un empujón: pierna afuera, agacha la cabeza y se acomoda |
| [`x_abre`](clips/juego/x_abre.rbxm) | 0.47 | Subida rápida: manotea la puerta y la abre de un tirón |
| [`x_saca`](clips/juego/x_saca.rbxm) | 0.67 | Subida rápida: lo saca de la remera y lo tira para atrás sin mirar |
| [`x_mete`](clips/juego/x_mete.rbxm) | 0.47 | Subida rápida: se tira adentro de costado y cae sentado al volante |
| [`x_sale`](clips/juego/x_sale.rbxm) | 0.50 | Igual que bajar pero apurado |

### Gente
Ladrones, vecinos y gimnasio: manos exactas donde agarran. Guion: [`gente.txt`](guiones/juego/gente.txt)

![Gente](tiras/juego_gente.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`l_quieto`](clips/juego/l_quieto.rbxm) | 3.03 · da la vuelta | El que espera en la esquina: pierna floja, mira a los dos lados |
| [`l_cuenta`](clips/juego/l_cuenta.rbxm) | 2.57 · da la vuelta | Cuenta los billetes: la derecha pasa de a uno |
| [`l_guardia`](clips/juego/l_guardia.rbxm) | 0.77 · da la vuelta | Listo para pelear: rebota torcido, un puño adelante y el otro en la pera |
| [`l_susto`](clips/juego/l_susto.rbxm) | 0.73 | Te vio: salto para atrás con los brazos sueltos y recién después levanta la guardia |
| [`l_cara`](clips/juego/l_cara.rbxm) | 0.67 | Le dieron en la cara: la cabeza sale primero, el cuerpo la sigue |
| [`l_panza`](clips/juego/l_panza.rbxm) | 0.67 | Al estómago: se dobla sobre el golpe, los pies casi se despegan |
| [`l_lado`](clips/juego/l_lado.rbxm) | 0.67 | De costado: se pliega para un lado y trastabilla |
| [`l_vuela`](clips/juego/l_vuela.rbxm) | 0.63 · da la vuelta | En el aire, hecho un trapo: brazos y piernas van detrás del golpe |
| [`l_tirado`](clips/juego/l_tirado.rbxm) | 0.53 | Pega contra el piso, rebota un poquito y queda despatarrado |
| [`l_levanta`](clips/juego/l_levanta.rbxm) | 1.10 | Se levanta de verdad: rueda sobre un codo, rodilla, mano al muslo y arriba tambaleando |
| [`l_mareo`](clips/juego/l_mareo.rbxm) | 1.30 · da la vuelta | Mareado: el cuerpo hace un círculo y la cabeza va media vuelta atrás |
| [`x_susto`](clips/juego/x_susto.rbxm) | 0.40 · da la vuelta | Corre asustado en el lugar, manos en la cabeza |
| [`x_protesta`](clips/juego/x_protesta.rbxm) | 0.93 · da la vuelta | ¡pero qué hacés!: tira el brazo de abajo para arriba y se le va el cuerpo |
| [`x_sacado`](clips/juego/x_sacado.rbxm) | 0.77 | Lo arrancan del asiento: se agarra de lo que puede |
| [`x_tumbo`](clips/juego/x_tumbo.rbxm) | 1.37 | Trastabilla para atrás, cae sentado, rebota y se tapa |
| [`x_sentado`](clips/juego/x_sentado.rbxm) | 0.93 · da la vuelta | En el piso, con la mano adelante: ¡no me pegues! |
| [`x_para`](clips/juego/x_para.rbxm) | 0.97 | Del piso a parado, sin apuro |
| [`x_palanca`](clips/juego/x_palanca.rbxm) | 0.77 · da la vuelta | Hace fuerza con la barreta: carga con todo el lomo y afloja |
| [`x_martillo`](clips/juego/x_martillo.rbxm) | 0.93 · da la vuelta | Martillazo a dos manos: arma despacio, baja de golpe y rebota |
| [`x_carga`](clips/juego/x_carga.rbxm) | 0.70 · da la vuelta | Mete todo en el bolso: agarra acá, tira allá, no para |
| [`x_vigila`](clips/juego/x_vigila.rbxm) | 2.83 · da la vuelta | El campana: brazos cruzados flojos, barre la calle con la mirada |
| [`x_manos`](clips/juego/x_manos.rbxm) | 0.37 · da la vuelta | Manos arriba, le tiemblan |
| [`x_festeja`](clips/juego/x_festeja.rbxm) | 0.67 · da la vuelta | Festeja saltando, un brazo primero y el otro después |
| [`x_corre`](clips/juego/x_corre.rbxm) | 0.53 · da la vuelta | Se escapa con el bolso: va mirando para atrás, un brazo revolea |
| [`x_jefe`](clips/juego/x_jefe.rbxm) | 1.63 · da la vuelta | El jefe: hace sonar los nudillos y se acomoda el cuello |
| [`x_llega`](clips/juego/x_llega.rbxm) | 1.93 | El héroe cae del cielo delante de la banda: tres apoyos, se para y los mide |
| [`x_press`](clips/juego/x_press.rbxm) | 1.00 | Peso muerto a la nuca: junta aire, lo tira con las piernas, traba y lo baja aguantando |
| [`x_domi`](clips/juego/x_domi.rbxm) | 1.10 | Dominada: arranca con la espalda, patalea un poco y pasa la pera |
| [`x_medita`](clips/juego/x_medita.rbxm) | 4.03 · da la vuelta | Medita flotando: sube y baja con el aire, las manos dibujan un círculo chico |
| [`l_junta`](clips/juego/l_junta.rbxm) | 1.17 | Junta energía en el costado: se enrosca, las manos se cierran sobre la bola y el cuerpo tiembla para abajo |
| [`l_tira`](clips/juego/l_tira.rbxm) | 0.70 | La suelta: la cadera llega antes que las manos, estira los dos brazos y queda colgado del tiro |
| [`l_carga`](clips/juego/l_carga.rbxm) | 0.43 · da la vuelta | Embiste: el hombro izquierdo adelante, la cabeza metida y las piernas empujan largo |
| [`l_pisa`](clips/juego/l_pisa.rbxm) | 1.37 | Pisotón: se agacha, salta hecho un bollo, abre los brazos arriba y cae con los dos pies y un puño |

### Emotes
Una idea sola que se lee en la silueta. Guion: [`emotes.txt`](guiones/juego/emotes.txt)

![Emotes](tiras/juego_emotes.webp)

| Clip | Segundos | Qué hace |
|---|---|---|
| [`em_saluda`](clips/juego/em_saluda.rbxm) | 1.83 | Saludo grande: el brazo sale del costado, barre todo el cielo y el cuerpo va detrás |
| [`em_aplaude`](clips/juego/em_aplaude.rbxm) | 0.53 · da la vuelta | Aplauso de cancha: se abre entero, choca arriba de la cabeza y el golpe le hunde las rodillas |
| [`em_heroe`](clips/juego/em_heroe.rbxm) | 2.43 · da la vuelta | Puños en la cintura, pecho al sol, la vista lejos: respira ancho y la cabeza barre el horizonte |
| [`em_baila`](clips/juego/em_baila.rbxm) | 2.03 · da la vuelta | La cadera manda y los puños giran arriba; en la vuelta señala el piso y el cielo |
| [`em_salsa`](clips/juego/em_salsa.rbxm) | 2.83 · da la vuelta | Paso básico: adelante, junta, atrás, junta; los hombros van en contra de la cadera |
| [`em_robot`](clips/juego/em_robot.rbxm) | 4.57 · da la vuelta | Un tirón por golpe de la música y quieto: cada parte se mueve sola, con un temblor chiquito al frenar |
| [`em_rie`](clips/juego/em_rie.rbxm) | 2.13 · da la vuelta | Carcajada: se dobla agarrándose la panza, se va para atrás y se pega en la pierna |
| [`em_flexiones`](clips/juego/em_flexiones.rbxm) | 1.03 · da la vuelta | Flexiones: baja pesado, toca con el pecho y sube de un tirón con la cadera un poquito tarde |
| [`em_mortal`](clips/juego/em_mortal.rbxm) | 1.43 | Mortal para atrás en el lugar: se hunde, sale estirado, bolita, abre y clava con los brazos en cruz |
| [`em_siesta`](clips/juego/em_siesta.rbxm) | 3.23 · da la vuelta | Siesta: tirado panza arriba, manos en la nuca, una pierna cruzada que lleva el ritmo |

<a id="semis"></a>
## Semiultis
**Mirá:** una sola idea por secuencia, de a dos, y el último golpe es distinto a todos los anteriores. `_A` es el que pega y `_R` el que recibe.

### Bestia «Jauría»: cinco zarpazos sin respirar, se agazapa, ruge y entra girando como una sierra
[guion](guiones/semis/be.txt) · [guion entero](guiones/semis_enteros/be.txt) · clips [A](clips/semis/BESTIA_A.rbxm) y [R](clips/semis/BESTIA_R.rbxm)

<details><summary>Ver las tomas</summary>

![Bestia](tiras/semis/BESTIA.webp)

</details>

### Tambaleo «Sin querer»: molinete que casi lo tira a él, se resbala, y al buscar equilibrio lo choca con toda la espalda
[guion](guiones/semis/bo.txt) · [guion entero](guiones/semis_enteros/bo.txt) · clips [A](clips/semis/TAMBALEO_A.rbxm) y [R](clips/semis/TAMBALEO_R.rbxm)

<details><summary>Ver las tomas</summary>

![Tambaleo](tiras/semis/TAMBALEO.webp)

</details>

### Boxeo «El ocho»: se mece dibujando un ocho y cada gancho sale más pesado que el anterior; la última es una recta que lo parte
[guion](guiones/semis/bx.txt) · [guion entero](guiones/semis_enteros/bx.txt) · clips [A](clips/semis/BOXEO_A.rbxm) y [R](clips/semis/BOXEO_R.rbxm)

<details><summary>Ver las tomas</summary>

![Boxeo](tiras/semis/BOXEO.webp)

</details>

### Callejero «Esquina»: nueve manos sin aire, lo levanta de un gancho, salta con él y lo baja a dos puños
[guion](guiones/semis/calle.txt) · [guion entero](guiones/semis_enteros/calle.txt) · clips [A](clips/semis/CALLEJERO_A.rbxm) y [R](clips/semis/CALLEJERO_R.rbxm)

<details><summary>Ver las tomas</summary>

![Callejero](tiras/semis/CALLEJERO.webp)

</details>

### Capoeira «Helicóptero»: parado de manos lo levanta girando, y sale de la rueda con los dos talones desde arriba
[guion](guiones/semis/cp.txt) · [guion entero](guiones/semis_enteros/cp.txt) · clips [A](clips/semis/CAPOEIRA_A.rbxm) y [R](clips/semis/CAPOEIRA_R.rbxm)

<details><summary>Ver las tomas</summary>

![Capoeira](tiras/semis/CAPOEIRA.webp)

</details>

### Grulla «Mil plumas»: sube girando con las alas abiertas y cada vuelta corta; arriba se queda quieta un instante y cae en picada
[guion](guiones/semis/gr.txt) · [guion entero](guiones/semis_enteros/gr.txt) · clips [A](clips/semis/GRULLA_A.rbxm) y [R](clips/semis/GRULLA_R.rbxm)

<details><summary>Ver las tomas</summary>

![Grulla](tiras/semis/GRULLA.webp)

</details>

### Karate «Una sola»: dos bloqueos secos, silencio, un puño; el golpe llega y recién después explota
[guion](guiones/semis/ka.txt) · [guion entero](guiones/semis_enteros/ka.txt) · clips [A](clips/semis/KARATE_A.rbxm) y [R](clips/semis/KARATE_R.rbxm)

<details><summary>Ver las tomas</summary>

![Karate](tiras/semis/KARATE.webp)

</details>

### Lucha «Vuelta al mundo»: lo parte de un lazo, lo agarra de los pies y lo revolea dos vueltas y media antes de soltarlo
[guion](guiones/semis/lu.txt) · [guion entero](guiones/semis_enteros/lu.txt) · clips [A](clips/semis/LUCHA_A.rbxm) y [R](clips/semis/LUCHA_R.rbxm)

<details><summary>Ver las tomas</summary>

![Lucha](tiras/semis/LUCHA.webp)

</details>

### Muay thai «Nudo»: le cierra la nuca, tres rodillas que lo doblan, la cuarta lo despega y el codo lo entierra
[guion](guiones/semis/mt.txt) · [guion entero](guiones/semis_enteros/mt.txt) · clips [A](clips/semis/MUAY%20THAI_A.rbxm) y [R](clips/semis/MUAY%20THAI_R.rbxm)

<details><summary>Ver las tomas</summary>

![Muay thai](tiras/semis/MUAY%20THAI.webp)

</details>

### Taekwondo «Escalera»: cuatro patadas con la misma pierna que van subiendo, y una vuelta y media en el aire para cerrar
[guion](guiones/semis/tk.txt) · [guion entero](guiones/semis_enteros/tk.txt) · clips [A](clips/semis/TAEKWONDO_A.rbxm) y [R](clips/semis/TAEKWONDO_R.rbxm)

<details><summary>Ver las tomas</summary>

![Taekwondo](tiras/semis/TAEKWONDO.webp)

</details>

<a id="ultis"></a>
## Ultis cinemáticas
**Mirá:** cada una tiene su idea, su lugar y su plan de lentes, anotados en las tres primeras líneas del guion. `_A` es el que pega y `_R` el que recibe.

### Callejero «Ajuste de cuentas»: pelea sucia y cortita, cámara en mano pegada a los cuerpos, y una sola piña que se ve desde toda la ciudad
[guion](guiones/ultis/01-callejero.txt) · [sonido por cuadro](guiones/ultis/01-callejero.sonido.txt) · clips [A](clips/ultis/CALLEJERO_A.rbxm) y [R](clips/ultis/CALLEJERO_R.rbxm)

<details><summary>Ver las tomas</summary>

![Callejero](tiras/ultis/CALLEJERO.webp)

</details>

### Boxeo «Último round»: esquiva, ráfaga de once golpes con la cámara dando la vuelta, silencio, y un gancho de abajo que lo saca por el techo
[guion](guiones/ultis/02-boxeo.txt) · [sonido por cuadro](guiones/ultis/02-boxeo.sonido.txt) · clips [A](clips/ultis/BOXEO_A.rbxm) y [R](clips/ultis/BOXEO_R.rbxm)

<details><summary>Ver las tomas</summary>

![Boxeo](tiras/ultis/BOXEO.webp)

</details>

### Karate «Un solo golpe»: para todo con una sola mano, sin mover los pies; se queda quieto; y una piña derecha que parte el mar, las nubes y la montaña
[guion](guiones/ultis/03-karate.txt) · [sonido por cuadro](guiones/ultis/03-karate.sonido.txt) · clips [A](clips/ultis/KARATE_A.rbxm) y [R](clips/ultis/KARATE_R.rbxm)

<details><summary>Ver las tomas</summary>

![Karate](tiras/ultis/KARATE.webp)

</details>

### Taekwondo «Tornado»: todo para arriba. Doble patada sin bajar la pierna, giro, lo levanta, lo revienta girando en el aire y lo baja de un hachazo que hace un tornado del tamaño del edificio
[guion](guiones/ultis/04-taekwondo.txt) · [sonido por cuadro](guiones/ultis/04-taekwondo.sonido.txt) · clips [A](clips/ultis/TAEKWONDO_A.rbxm) y [R](clips/ultis/TAEKWONDO_R.rbxm)

<details><summary>Ver las tomas</summary>

![Taekwondo](tiras/ultis/TAEKWONDO.webp)

</details>

### Capoeira «Rueda»: nunca para. Ginga, esquiva por abajo, talón girando con la mano en la arena, barrida, trompo cabeza abajo y una patada que manda al rival rebotando por el mar
[guion](guiones/ultis/05-capoeira.txt) · [sonido por cuadro](guiones/ultis/05-capoeira.sonido.txt) · clips [A](clips/ultis/CAPOEIRA_A.rbxm) y [R](clips/ultis/CAPOEIRA_R.rbxm)

<details><summary>Ver las tomas</summary>

![Capoeira](tiras/ultis/CAPOEIRA.webp)

</details>

### Muay thai «Ocho puntos»: marca el compás, aguanta uno, y devuelve ocho: pie, puño, puño, canilla, codo, codo, rodilla, rodilla. Después el codo de arriba, con un guerrero dorado que copia todo
[guion](guiones/ultis/06-muaythai.txt) · [sonido por cuadro](guiones/ultis/06-muaythai.sonido.txt) · clips [A](clips/ultis/MUAY%20THAI_A.rbxm) y [R](clips/ultis/MUAY%20THAI_R.rbxm)

<details><summary>Ver las tomas</summary>

![Muay thai](tiras/ultis/MUAY%20THAI.webp)

</details>

### Grulla «Mil plumas»: no se apura nunca. En un pie, desvía tres golpes en una sola toma sin cortes, abre las alas y con una patada en el aire abre una flor gigante en el lago, de donde sale volando una grulla enorme
[guion](guiones/ultis/07-grulla.txt) · [sonido por cuadro](guiones/ultis/07-grulla.sonido.txt) · clips [A](clips/ultis/GRULLA_A.rbxm) y [R](clips/ultis/GRULLA_R.rbxm)

<details><summary>Ver las tomas</summary>

![Grulla](tiras/ultis/GRULLA.webp)

</details>

### Lucha «Terremoto»: camina y tiembla todo, no siente los golpes, lo levanta sobre la cabeza, salta hasta el espacio y lo clava girando. El cañón entero se acuesta y dos manos de piedra salen a sostener el ring
[guion](guiones/ultis/08-lucha.txt) · [sonido por cuadro](guiones/ultis/08-lucha.sonido.txt) · clips [A](clips/ultis/LUCHA_A.rbxm) y [R](clips/ultis/LUCHA_R.rbxm)

<details><summary>Ver las tomas</summary>

![Lucha](tiras/ultis/LUCHA.webp)

</details>

### Tambaleo «Ocho lunas»: parece que se cae todo el tiempo y cada caída es un golpe. De repente se queda quieto del todo, la cámara también, y con las dos palmas sale un dragón que recorre el pueblo entero
[guion](guiones/ultis/09-tambaleo.txt) · [sonido por cuadro](guiones/ultis/09-tambaleo.sonido.txt) · clips [A](clips/ultis/TAMBALEO_A.rbxm) y [R](clips/ultis/TAMBALEO_R.rbxm)

<details><summary>Ver las tomas</summary>

![Tambaleo](tiras/ultis/TAMBALEO.webp)

</details>

### Bestia «Cacería»: el rival está solo en el bosque y algo lo mira. Lo ataca tres veces sin que alcance a girar, lo saca del piso, lo revolea en el aire y suelta al lobo: el zarpazo corta el bosque entero y raja la luna
[guion](guiones/ultis/10-bestia.txt) · [sonido por cuadro](guiones/ultis/10-bestia.sonido.txt) · clips [A](clips/ultis/BESTIA_A.rbxm) y [R](clips/ultis/BESTIA_R.rbxm)

<details><summary>Ver las tomas</summary>

![Bestia](tiras/ultis/BESTIA.webp)

</details>

<a id="nuevos"></a>
## Combos nuevos
Escritos con dos puntos por miembro, a 60 cuadros por segundo. `b` son combos de brazos, `l` de piernas y `g` la guardia.

### Veloz
Liviano, casi no toca el piso; los de brazos rematan con una pierna. **Mirá** cómo el peso ya está en el pie que va a pivotar antes de que salga la patada.

[guion](guiones/nuevas/veloz.py) · [`Clips.luau`](clips/veloz/Clips.luau) · clips: [b1](clips/veloz/b1.rbxm) · [b2](clips/veloz/b2.rbxm) · [b3](clips/veloz/b3.rbxm) · [g](clips/veloz/g.rbxm) · [l1](clips/veloz/l1.rbxm) · [l2](clips/veloz/l2.rbxm) · [l3](clips/veloz/l3.rbxm)

![Veloz](tiras/veloz.webp)

### Boxeo
Todo sale del piso y de la cadera. **Mirá** el ocho que dibuja la cabeza en `b3` y `p`: entre golpe y golpe el cuerpo pasa por abajo.

[guion](guiones/nuevas/boxeo.py) · [`Clips.luau`](clips/boxeo/Clips.luau) · clips: [b1](clips/boxeo/b1.rbxm) · [b2](clips/boxeo/b2.rbxm) · [b3](clips/boxeo/b3.rbxm) · [g](clips/boxeo/g.rbxm) · [l1](clips/boxeo/l1.rbxm) · [l2](clips/boxeo/l2.rbxm) · [l3](clips/boxeo/l3.rbxm) · [p](clips/boxeo/p.rbxm)

![Boxeo](tiras/boxeo.webp)

### Tranquilo
Pelea sin apuro, una mano en el bolsillo. **Mirá** cuánto dura la pausa antes de cada golpe: la calma también es carga.

[guion](guiones/nuevas/tranquilo.py) · [`Clips.luau`](clips/tranquilo/Clips.luau) · clips: [b1](clips/tranquilo/b1.rbxm) · [b2](clips/tranquilo/b2.rbxm) · [b3](clips/tranquilo/b3.rbxm) · [g](clips/tranquilo/g.rbxm) · [l1](clips/tranquilo/l1.rbxm) · [l2](clips/tranquilo/l2.rbxm) · [l3](clips/tranquilo/l3.rbxm)

![Tranquilo](tiras/tranquilo.webp)

### Tridente
Arma larga y pesada. **Mirá** cómo el cuerpo la sigue: primero va la punta, después las manos y al final la cadera. El motor de este grupo es distinto: cada pieza persigue a la pose con un resorte y llega tarde a propósito.

[golpes](guiones/tridente/Golpes.luau) · [qué significa cada número](guiones/tridente/Claves.luau) · [motor de resortes](guiones/tridente/Pose.luau) · [`Clips.luau`](clips/tridente/Clips.luau) · [dónde va el arma](clips/tridente/Arma.json) (posición y giro medidos desde la mano derecha) · clips: [1_corte](clips/tridente/1_corte.rbxm) · [2_levantada](clips/tridente/2_levantada.rbxm) · [3_torbellino](clips/tridente/3_torbellino.rbxm) · [4_embestida](clips/tridente/4_embestida.rbxm) · [5_garrocha](clips/tridente/5_garrocha.rbxm) · [6_picada](clips/tridente/6_picada.rbxm) · [correr](clips/tridente/correr.rbxm) · [guardia](clips/tridente/guardia.rbxm)

![Tridente](tiras/tridente.webp)

## Qué comparar cuando estudies
1. **La misma patada en dos estilos** (`tkk1` y `mtk1`): qué parte del cuerpo arranca y cuánto se inclina el torso.
2. **Principiante contra callejero:** mismo recto, distinta cadera. Eso es todo lo que separa un golpe flojo de uno fuerte.
3. **Una espera a 0,25×:** buscá el momento en que todo se queda quieto a la vez. No tendría que haber ninguno.
4. **Semi y ulti del mismo estilo:** la ulti no es más larga, es otra idea.
