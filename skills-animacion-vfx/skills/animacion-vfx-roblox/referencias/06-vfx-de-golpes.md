# 06 · VFX de golpes, por capas

Un golpe es una pila de capas y **cada una tiene su reloj**. Un cartel con una estrella que crece y se apaga no es un efecto. Agrandarlo o iluminarlo tampoco lo arregla.

| Nace | Capa | Muere | Para qué está |
|---|---|---|---|
| 0 ms | Tinta con filo claro y núcleo blanco | 50–115 ms | contraste: el ojo registra el golpe |
| 0 ms | Masa de color, hacia donde va la fuerza, detrás del cuerpo | 380 ms | dirección |
| 15 ms | Aros de aire rotos, parados en el mundo | 340 ms (otros a los 80 y 150) | presión |
| 20 ms | Chispas largas con peso, desparejas | 0,5–0,9 s | energía suelta |
| 20 ms | Piso: rajaduras, aro bajo, polvo, cascotes (sólo cerca del suelo) | 1,3 s | peso |
| 30 ms | Descarga que cambia de dibujo cada 2 cuadros | 330 ms | tensión |
| 35 ms | Segunda masa, más chica y girada | 400 ms | volumen |
| 70 ms | Humo que se abre en anillo y se deshace de a bocanadas | 700 ms | final |

Está hecho en [`Impacto.luau`](../scripts/roblox/Impacto.luau): `Impacto.golpe(g, u, cam)`, donde `u` son los segundos desde el contacto. Las hojas las pinta [`golpes.py`](../scripts/atlas/golpes.py) en la paleta que quieras.

## Reglas
1. **Nada nace ni muere junto.** Nada se apaga parejo: se abre por huecos.
2. **Todo apunta a algún lado.** La masa y las agujas largas van hacia donde sale la fuerza, y queda un lado con menos información.
3. **El cuerpo se lee siempre.** Lo grande va detrás y adelante sólo hay cosas finas o muy cortas.
4. **El blanco es la cresta**, no la mancha entera. El color saturado y la sombra dan el volumen. Primero agrandá el área pintada; el Bloom, después.
5. **Cada golpe es distinto**: cambiá la semilla, el giro y qué capas entran. Los fuertes suman capas en vez de sólo crecer.
6. **La cámara encima achica el dibujo.** Con 6 studs de distancia el efecto va al 40–60 %.
7. Fuerza: .7 toque · 1 golpe · 1,35 remate. Si todos son remate, ninguno lo es.
8. Nace del puño o del pie **en el contacto**, no del centro del torso.

## Golpe corto y golpe largo
- **Corto** (gancho, codo): medias lunas dobles que giran alrededor de lo que pega y se cortan en pedacitos; aire por fuera. 0,34 s.
- **Largo** (recto, patada, arma): un haz que cruza el contacto de lado a lado, se deshace en hebras, queda una línea fina y termina en dos o tres destellos. 0,46 s.
- **Corte de arma**: curva con profundidad, vientre ancho y dos puntas. Que se vea de canto y por detrás.

## Cuadro de impacto en blanco y negro
Uno o dos cuadros, sólo en golpes clave: tinta mayormente negra, figura blanca y color que vuelve con inercia. Nunca una serie de destellos seguidos: molesta y puede hacer mal a personas fotosensibles.

## Cartel, plano o malla
| Usá | Para | Cuidado |
|---|---|---|
| `D.cartel` (BillboardGui) | chispas, núcleo corto, cosas de fondo | gira con la cámara: si es grande y dura, se nota |
| `D.plano` (SurfaceGui) | aros, tajos, llamas, grietas | de canto desaparece: cruzá dos o usá una malla |
| `D.cinta` (Beam) | filos, rayos, estelas, haces | sin textura se ve de bordes duros |
| `D.forma` (Part o MeshPart) | cascotes, ondas con volumen, tinta | el transparente sobre transparente cuesta caro |

`Dibujo.luau` es **dibujo inmediato**: en cada cuadro se pide lo que hace falta y lo que no se pidió se guarda. Nada nace durante la pelea y nada queda colgado si se corta.

Más: [efectos](../lecciones/14-efectos.md) · [arquitectura de un efecto](../lecciones/45-arquitectura-de-un-efecto.md) · [impacto en tinta](../lecciones/55-impacto-en-tinta.md) · [cuadros de impacto](../lecciones/15-luz-color-y-cuadros-de-impacto.md). Taller completo con 16 auras y 12 golpes: skill compañera `vfx-golpes`.
