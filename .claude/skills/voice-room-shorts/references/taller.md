# Taller: piezas y comandos

`S` = carpeta de trabajo (fuentes, caras, cartas, `sala/html`, `aud`, `r3d`). Los scripts están en `videos/voice_room/`.

## Montaje 2D (`2d/`)

`motor.js` dibuja por capas: 3D → sala real → deformación → textos. Cada escena:

```js
E.push({ id: 'A1', a: 0, b: 3,                       // pulsos
  tres: (x, p, i) => ({ dir: 'K1', n: i }),          // cuadros 3D de S/r3d/K1 (x = segundos, p = 0 a 1, i = cuadro)
  sala: (x, p) => ({ juego: 'darts', … }),           // interfaz real, con su estado
  deforma: x => [{ tipo: 'pez', x: 540, y: 900, r: 600, k: .5 }],
  filtro: x => CAOS.quemada(.6), flash: [1, .5],
  arma(esc) { … }, dibuja(x, p, i) { … } });
```

- `CAOS.palabras` / `mueve`: textos con entrada, salida, giro y tope de ancho.
- `CAOS.goma(esc, cara, x, y, d)` + `MUECA.boca|ojos|alien|chupa|vuelta|larga|cae(cara, k)`: caras deformables.
- `CAOS.deforma`: `pez`, `remolino`, `ola`, `derrite`, `ancho`, `estira`, `glitch`.
- `CAOS.cascada` + `salen`: ventanas de error. `cocinado`: cartel de derrota. `espacio` + `maquina`: expulsado.
- `CAOS.flecha`, `circulo`, `quemada`, `gris`, `cierre`.

Estado de cada juego (los nombres de campos están en `sala/mando.js`): `pool`, `cards`, `draw`, `darts`, `tiles`,
`marbles`. `lupa: [x, y, zoom, giro]` mueve la cámara sobre la interfaz.

```bash
python3 -I sala/prepara.py demos/ mando/                              # copias manejables de las demos de la sala
cd 2d; node render.mjs 4 $S nada.mp4 mezcla.wav 4 --solo-cuadros 0 630   # cuadros (retoma si se corta)
bash arma.sh $S/cuadros_v4 $S/aud/mezcla_v4.wav salida.mp4               # codifica; avisa si falta un cuadro
```

## 3D (`3d/`)

```bash
python locos.py $S K1 --hoja 3                                        # hoja de control de un plano
python locos.py $S K1 --ini 0 --fin 39 --hilos 1 --esc 1.0 --muestras 4   # render por tramos, en paralelo
python blend.py $S locos K1 K1.blend; python junta.py todo.blend K1.blend='K1 he needed one gold'
python modelos.py $S modelos/                                         # .glb sueltos
```

Con 4 núcleos: 1,6 s por cuadro a 540×960, 4 muestras y limpieza de ruido. Los planos lentos se renderizan cada dos o
tres cuadros («on twos») y se repiten en el montaje: combina con el estilo.

## Mezcla (`audio/`)

```bash
python audio/v4.py $S mezcla_v4.wav                       # PISTAS=carpeta/v4 delante: guarda voces, música y efectos aparte
```

`comun.py`: `Mezcla(dur)` con `pon` (música o efectos), `habla` (nivela y agacha la música), `rapido` (acelera sin
cambiar el tono), `meme(nombre, desde, hasta)` y `cierra` (−14 LUFS). Trucos: música saturada con `tanh` en los planos
quemados, filtrada como radio vieja en los recuerdos, y frenada de a poco para la madrugada.
