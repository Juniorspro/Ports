# Animar una sola imagen

De una foto quieta a 3,4 s de edit con pelo que ondea, brazos que avanzan, tres escenarios y todas las transiciones.
Los comandos se corren dentro de `imagenes/taller/`. El ejemplo es Goku de chico: `goku/goku_nene.jpg`, con el
recorte en `taller/rec/goku_nene.png` y los lazos en `taller/lazos/goku_nene.json`.

## 1. Elegir la imagen

Sirve si cumple esto:

- 1000 px o más en el lado largo. Con menos, la línea se ve borrosa en primer plano.
- Una sola figura, con el pelo entero. Si la foto corta el pelo, no se arregla después.
- Líneas negras claras. El dibujo de anime funciona mejor que un render 3D.
- Algo que venga hacia la cámara: un puño, una mano abierta, un dedo. Es lo que da profundidad.
- Mejor con fondo transparente (PNG) o liso.

## 2. Sacar el fondo

```
python3 recorta.py foto.png mi_goku
```

Elige solo el método. Si se equivoca, agregá `alfa`, `liso` o `red` al final. Con `liso` podés sumar la tolerancia
(`liso 10`): bajala si se come ropa blanca, subila si queda un halo.

`red` sirve para cualquier fondo y necesita un modelo de 176 MB, una sola vez:

```
curl -L -o mod/anime.onnx https://huggingface.co/skytnt/anime-seg/resolve/main/isnetis.onnx
```

## 3. Dibujar los lazos

```
python3 grilla.py mi_goku grilla.jpg
```

Sale el recorte con una grilla en porcentajes. Con eso se escribe `lazos/mi_goku.json`: una lista de puntos por parte,
de atrás hacia adelante. Lo que no está en ningún lazo queda como `cuerpo`.

```json
{
 "capas": [
  {"nombre": "brazo_izq", "lazo": [[22,34],[28,34],[33,38],[40,46],[39,54],[25,53]], "pivote": [39,50]},
  {"nombre": "pelo",      "lazo": [[48,-2],[66,3],[86,28],[65,41],[52,26],[35,40],[17,27]], "pivote": [48,28]},
  {"nombre": "mano_der",  "lazo": [[56,47],[69,36],[88,44],[84,60],[57,56]], "pivote": [60,45]}
 ]
}
```

Reglas que evitan casi todos los problemas:

- **Hacia afuera, pasate; hacia adentro, seguí la línea.** Contra el fondo no importa pasarse, porque el recorte limita.
  Si el lazo se queda corto, la punta del pelo queda pegada al cuerpo y no se mueve.
- Contra la cara o la ropa, seguí la línea negra. El programa después ajusta el borde solo, unos pocos píxeles.
- **El pivote es la articulación**: hombro para el brazo, coronilla para el pelo, muñeca o codo para la mano.
- Cuatro o cinco capas alcanzan: pelo, brazo de adelante, brazo de atrás, y cinta o cola si hay.
- El nombre decide el movimiento: `pelo`, `cinta` y `cola` ondean; `mano` y `puno` vienen a la cámara; `brazo_izq` y
  `brazo_der` giran; `..._atras` y `cola` se dibujan detrás del cuerpo.

Volvé a correr `grilla.py`: ahora dibuja los lazos encima y se ve si alguno está corrido.

## 4. Separar en capas y vectores

```
python3 manga.py mi_goku
python3 vercapas.py capas.jpg 560 1 mi_goku
```

Quedan en `capas/mi_goku/` un PNG por parte y `completo.svg`, con las curvas de verdad. Mirá `capas.jpg`:

| Se ve | Arreglo |
|---|---|
| Puntas de pelo en la capa `cuerpo` | Agrandar el lazo del pelo hacia afuera |
| Un pedazo de ropa pegado a la mano | Achicar el lazo de la mano por adentro |
| Una sombra negra con forma de brazo en el cuerpo | `"tapa": 0.035` en el JSON (por defecto es 0.11) |
| La ropa quedó blanca, como piel | `"ropa": [[x,y],...]` con un lazo alrededor de la ropa |
| La ropa quedó con manchas | `"tela": 1` |
| La piel quedó con ruido | `"liso": 1` (con 2 o más se borran líneas de la cara) |
| Papel blanco entre el brazo y el cuerpo | `"hueco": [[x,y],...]` alrededor de ese agujero |

## 5. Verlo en movimiento

```
node render.mjs 'una.html?f=mi_goku' hoja.jpg --hoja .4,.9,1.2,1.75,2.2,2.75,3.25 --k .4
```

Opciones que se agregan a la dirección con `&`: `texto=GOKU`, `luz=verde` (oro, verde, rojo, cian, viol, blanco, naran),
`alto=2.4`, `y=-.2`, `x=.1`. Para el movimiento fino, en el JSON:

```json
"mueve": { "mano_der": {"r": [8,0], "s": [0.74,1.05], "z": 0.45, "o": 1.4} }
```

`r` son los grados al empezar y al terminar, `s` el tamaño, `z` cuánto viene hacia la cámara y `o` el temblor. Un brazo
que gira más de 16° muestra el corte del hombro.

## 6. Sacar el MP4

```
bash render.sh 'una.html?f=mi_goku' mi_goku.mp4 musica.wav
```

Sale en 720 × 900 a 60 fps. Se puede cortar y volver a correr: sigue donde quedó. Si cambiaste algo, borrá la carpeta
`cuadros_mi_goku` antes, porque los cuadros que ya existen no se rehacen.

# Hacer un edit largo

El de Goku está en `m/guion.js` y se saca con `bash render.sh goku.html goku.mp4 ../../referencias/musica_limpia.mp3`.

- `D`: una línea por figura con tamaño, posición y movimiento de cada capa.
- `CORTES`: el segundo en que empieza cada toma.
- `TOMAS`: una línea por toma. Escenario (`pasto`, `ciudad`, `nubes`, `chorro`), figuras y cámara. La figura del plano
  anterior va chica atrás: une los planos sin que nadie lo note.
- `cuadro(t)`: todas las curvas de los efectos. `u` es el tiempo desde el corte y `d` lo que falta para el próximo.

Los escenarios están en `m/escenas.js` y los efectos en `m/motor.js`. Las nubes salen de fotos con `nubes.py`.
