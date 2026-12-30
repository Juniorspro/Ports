# 1. Dibujar en Blender
No hace falta abrir la ventana: `bpy` es Blender como librería de Python. Se escribe un `dibujos.py` (copiá `ejemplos/3-desde-cero/dibujos.py`) con dos listas:
```python
HOJA  = {'garra': (garra, [(0, 0, 256, 256), (256, 0, 256, 256)])}   # nombre: (función(k), lugar de cada cuadro en la hoja de 1024 x 1024)
MALLA = {'zarpa': zarpa}                                             # nombre: función(s), con s = 1 y 2 (dos dibujos que se alternan)
UNA   = ('astillas',)                                                # opcional: mallas de un solo dibujo
```

## ¿Lámina o malla?
| | Lámina (hilos) | Malla (trazos) |
|---|---|---|
| Se ve | luz: tajos, llamas, rayos, aros, grietas | pintura con volumen: remolinos, salpicaduras, conos |
| Desde el costado | desaparece si no mira a la cámara | siempre está |
| Un buen golpe | lleva las dos | |

## Lámina, paso a paso
1. `escena(ancho, alto)`: cuadro de -1 a 1 de ancho; el alto va de -alto/ancho a +alto/ancho.
2. Armar una lista `L` de hilos: `(puntos (n,2), medio ancho, fuerza)`. Unos 80 por cada filo; hasta 330 si están repartidos por todo el cuadro.
3. `hilos(L); I = rinde()` y devolver `borde(halo(I))`.

Lo que la hace linda:
- **Filo y cola:** `q = R.random() ** 1.8` es la distancia al filo (casi todos cerca). Fuerza `1.5 * exp(-(q / .09) ** 2) + .3 * azar`: el filo llega a blanco y la cola queda en color.
- **Ancho** de .002 a .009, multiplicado por `panza(u)` o `(1 - u**2) ** .7` para que muera en punta.
- **Largos y arranques al azar**, y 1 de cada 5 hilos sueltos por fuera.
- **Curva propia:** sumar `viento(P, semilla)` o un `np.sin` chico. Hilos rectos parecen un peine.
- Mirala en `SALIDA/hoja.jpg`. Si el filo es una mancha blanca maciza: menos hilos, fuerza 1 en vez de 1.5, o repartirlos más (`** 1.3` en vez de `** 1.8`).
- 2 a 4 cuadros con otra semilla (o corridos `k / n`) hacen que se mueva como dibujado a mano.
- Rayos y grietas: `quebrado(a, b, R)`.

## Malla, paso a paso
`trazo(dobla, semilla, caras, tono, ...)` hace una pincelada rota. `dobla(u, v)` dice cómo se curva: `u` de -1 a 1 es el ancho, `v` de 0 a 1 el largo, y devuelve puntos xyz en studs, con **el golpe yendo hacia +Y**.
```python
def f(u, v): a = 3 * v; r = 6 + u * .6; return np.stack([np.cos(a) * r, u * .5, np.sin(a) * r], -1)   # media vuelta de radio 6
trazo(f, semilla=7, caras=1500, tono=.5, punta=(.7, .06), surcos=.42)
```
- Devolver `dict(roj=..., bla=..., osc=...)`, cada uno `junta([...])`: **osc** sombra (tono .1), **roj** color (.4 a .6), **bla** centro (.97).
- `punta=(.7, .06)`: engorda despacio y termina de golpe, o sea cabeza cargada y cola deshecha.
- `surcos` .35 a .5 da masa; arriba de .6 parece rasguño. `roto` (.7 a .9) es cuánto se come el borde y `flecos` los pedacitos sueltos.
- `tono` puede ser un número o `lambda u, v, ruido: .4 + .2 * v` (más claro hacia la punta).
- `H` y `W` son la grilla: 420 x 52 para pinceladas grandes, 180 x 12 para finitas. `largo` (3 a 6) sube con el largo de la pincelada.
- 5 a 9 trazos anchos + 6 a 9 finitos (ancho .05 a .15) + 2 o 3 blancos adentro + 3 o 4 oscuros afuera.
- Tope de Roblox: 20.000 caras por malla (`hace.py` avisa). Apuntá a menos de 10.000.

Los dibujos de los ocho golpes están en `herramientas/golpes.py`: buscá el más parecido (`chorro`, `corte`, `rotura`, `escudo`, `onda`, `pique`, `polvo`, `filo`, `arco`, `helice`, `corona`, `astillas`) y partí de ahí.
