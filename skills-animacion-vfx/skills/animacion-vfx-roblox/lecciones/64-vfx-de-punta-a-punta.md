# 64 · VFX de punta a punta (todo en un solo lugar)

Ordena lo que estaba repartido en las lecciones 14, 15, 21, 35, 45, 51 y 53 a 55, y lo que dejó cada devolución. **Si algo de esas lecciones choca con esto, vale esto.** Ellas quedan para profundizar.

## 1. Qué es un efecto (y qué no)
- El efecto **explica** el golpe: dónde pegó, con cuánta fuerza y para dónde sale. No tapa una pose muerta. Primero la animación aprobada sin efectos, después los efectos.
- Un golpe es una **pila de capas y cada una tiene su reloj**. Una estrella que crece y se apaga no es un efecto; agrandarla o iluminarla no la arregla.
- Tres familias que no se mezclan: **cuerpo** (smear: el bloque se deforma), **trazo** (estela o tajo: dibujo que sigue el camino) y **contacto** (lo que nace del choque).

| | Es | Color | Dura | Dónde |
|---|---|---|---|---|
| Smear | el mismo bloque, deformado | el del bloque | 2–3 cuadros de 60 | en la descarga, nunca en el contacto |
| Estela, tajo | luz o tinta sobre el camino | el del poder | 0,12–0,46 s | en la punta, no en el brazo |
| Contacto | la pila de abajo | el del poder + tinta | 0,05–1,3 s | en el punto exacto del choque |

## 2. La pila de un golpe, con su reloj

![Cada capa sola y todas juntas](../ejemplos/laminas/capas-de-un-golpe.jpg)

`u` = segundos desde el contacto. Todo se calcula con `u`, así sirve igual en la pelea y en una escena que se adelanta o se frena.

| Nace | Capa | Muere | Para qué |
|---|---|---|---|
| 0 ms | **Tinta** con filo claro y **núcleo** blanco | 50–115 ms | contraste: el ojo registra el golpe |
| 0 ms | **Masa de color**, hacia donde va la fuerza, detrás del cuerpo | 380 ms | dirección |
| 15 ms | **Aire**: aros rotos parados en el mundo (otros a los 80 y 150) | 340 ms | presión |
| 20 ms | **Chispas** largas, con peso, desparejas | 0,5–0,9 s | energía suelta |
| 20 ms | **Piso**: rajaduras, aro bajo, polvo, cascotes (sólo cerca del suelo) | 1,3 s | peso |
| 30 ms | **Descarga** que cambia de dibujo cada 2 cuadros | 330 ms | tensión |
| 35 ms | **Segunda masa**, más chica y girada | 400 ms | volumen |
| 70 ms | **Humo** que se abre en anillo y se deshace por huecos | 700 ms | final |

Fuerza: **.7** toque · **1** golpe · **1,35** remate. Si todos son remate, ninguno lo es. Los fuertes **suman capas**, no sólo tamaño.

```lua
Dibujo.ini()
Impacto.golpe({ p = punto, d = haciaDondeSale, fz = 1.2, z = semilla, piso = alturaDelPiso, juego = "azul" }, u, cam.CFrame)
Dibujo.fin()
```

Módulos: `scripts/roblox/Impacto.luau`, `Polvo.luau`, `Aura.luau`, `Dibujo.luau`. Hojas: `scripts/atlas/golpes.py`.

## 3. Reglas que no se negocian
1. **Nada nace ni muere junto**, y nada se apaga parejo: se abre por huecos o se afina.
2. **Todo apunta.** La masa y las agujas largas van hacia donde sale la fuerza; queda un lado con menos información. Nada de coronas de triángulos parejos ni anillos completos repetidos.
3. **El cuerpo se lee siempre.** Lo grande va detrás; adelante, sólo cosas finas o de 1 o 2 cuadros. Cara, puño y contacto se tienen que ver.
4. **El blanco es la cresta.** El color saturado y la sombra dan el volumen. Primero agrandá el área pintada; el Bloom, al final.
5. **Copia oscura atrás** del destello claro: el mismo dibujo, 10 a 15 % más grande y un cuadro atrasado. Contra el cielo hace toda la diferencia.
6. **Nace del puño o del pie en el contacto**, no del centro del torso, y queda **en el mundo**: no sigue al cuerpo ni a la cámara.
7. **Cada golpe es distinto**: semilla, giro y qué capas entran.
8. **La cámara encima achica el dibujo.** A 6 studs de distancia va al 40–60 %. Tope: radio del 36 % de la distancia a la cámara.
9. Golpe común, 3 a 5 studs. Ulti, enorme y con la cámara lejos.

## 4. Golpe corto, golpe largo y corte
- **Corto** (gancho, codo): medias lunas dobles que giran alrededor de lo que pega y se cortan en pedacitos; aire por fuera. 0,34 s.
- **Largo** (recto, patada, arma): un haz que cruza el contacto de lado a lado, se deshace en hebras, queda una línea fina y termina en dos o tres destellos. 0,46 s. `Impacto.recto`.
- **Corte de arma**: curva con profundidad, vientre ancho y dos puntas. Se ve de canto y por detrás. `Impacto.tajo`.
- **Bloqueo**: poca masa, mucha chispa y el aro del lado del que ataca. La fuerza se frena, no atraviesa.
- **En el aire**: sin piso; en su lugar, un desgarro de presión.

## 5. Cuadro de impacto en blanco y negro
Un cuadro o dos, sólo en los 2 o 3 golpes que importan. Tinta mayormente negra, los dos cuerpos en silueta, fondo parejo sin piso. Sin smears, sin aura y sin copias en ese cuadro. El color vuelve con inercia. El segundo cuadro puede ser el inverso. **Nunca una serie de destellos:** no más de 2 por segundo y con opción de apagarlos (epilepsia fotosensible).

## 6. Aura y fuego
Lo que sale mal: un dibujo grande atrás del personaje que gira con la cámara. De costado es plano, de atrás tapa y al moverse parece una calcomanía.

![Tres familias de llama, ocho dibujos cada una](../ejemplos/laminas/llamas-de-aura.jpg)

1. **Anillo de fogatas** clavadas en el mundo: 12 a 16 llamas anchas a 1,7–1,9 studs del centro.
2. La altura depende de la cámara: atrás 1 · costados .87 · adelante .15 a .20. Rodea sin tapar la cara ni las manos.
3. Cada placa gira sólo sobre su eje vertical y se queda en su lugar.
4. Cada llama tiene reloj, vida y familia propios. Dos vecinas nunca muestran el mismo dibujo.
5. Ocho dibujos por llama: nace, crece, se corta y se va. La base se despega antes de apagarse.
6. **Reloj propio y constante.** No se frena con la pausa del golpe, no rebota y no respira con el cuerpo.
7. La alimentación sigue al cuerpo con un filtro corto; las puntas se atrasan; las brasas sueltas quedan en el mundo.
8. Colores: borde hondo, cuerpo saturado, corazón claro. El blanco es una hebra.
9. Para jugar, la mitad que en la cinemática.
10. **Identidad por movimiento, no por color:** hebras finas y altas = veloz · mechones anchos y bajos = pesado · anillos lentos = control · rayos por la ropa = tensión.

## 7. Polvo, humo, tinta y destrucción

| | Nace | Se mueve | Muere |
|---|---|---|---|
| Golpe seco | aro bajo en el contacto | corre por el piso y se frena | 0,5–1,1 s |
| Arrastre | donde pasó el pie | queda atrás | 0,6 s |
| Humo | después del golpe | sube y se abre | se deshace por huecos |

- El color del polvo sale **del suelo** (`raycast.Instance.Color`).
- Se rompe en trozos de su mismo color y material. El original desaparece **en el mismo cuadro** en que nacen los trozos, con su sombra y su choque.
- Lo que pierde el apoyo se cae. Las grietas se cortan en el borde del piso.
- Un palo que vuelca sobre su base tarda en arrancar y acelera solo (`Caida.luau`).

## 8. Con qué se dibuja en Roblox

| Usá | Para | Cuidado |
|---|---|---|
| `Dibujo.cartel` (BillboardGui) | chispas, núcleo corto, fondo | gira con la cámara: grande y largo se nota |
| `Dibujo.plano` (SurfaceGui) | aros, tajos, llamas, grietas | de canto desaparece: cruzá dos o usá malla |
| `Dibujo.cinta` (Beam) | filos, rayos, estelas, haces | sin textura queda de bordes duros |
| `Dibujo.forma` (Part, MeshPart) | cascotes, ondas con volumen, tinta | transparente sobre transparente cuesta caro |
| `ParticleEmitter` | brasas, polvo fino, lluvia | no sirve para la forma principal: no se controla cuadro a cuadro |
| `Highlight` | cuerpo de un color plano 1 cuadro | Roblox pone un tope de cuántos se ven a la vez: usalo poco |

`Dibujo.luau` es dibujo inmediato: cada cuadro se pide lo que hace falta y lo que no se pidió se guarda. Nada queda colgado si se corta el golpe.

## 9. Pintar las hojas
1. Tamaño **máximo en que se va a ver**. Una imagen de Roblox llega a 1024 × 1024; cuatro dibujos de 512 por hoja.
2. Cada cuadro **se dibuja de nuevo**: la cabeza del trazo corre, la cola la alcanza y la forma se abre. No es el mismo dibujo escalado.
3. El borde llega a transparente antes del límite, y los píxeles transparentes llevan el color del borde. Si no, halo gris.
4. Mirarlas sobre fondo **claro y oscuro** antes de subir. Los scripts dejan `*_ver.jpg` para eso.

```
python3 scripts/atlas/golpes.py --juego azul --sale hojas
python3 scripts/atlas/golpes.py --juego "rosa=#fff6fb,#ffd6ea,#ff9ac8,#ff3f92,#c02ad0,#5a0f66,#1a0820" --sale hojas
python3 scripts/atlas/llamas.py --juego brasa --sale hojas
```

## 10. Luz y Bloom
- **Un solo dueño de la iluminación** (`Luz.luau`). Dos scripts escribiendo Bloom o Brightness es la causa número uno de pantallas blancas.
- El color sale del dibujo, no del brillo. Techo de brillo en `Dibujo.brilloMax`.
- Probar siempre con los gráficos **al máximo**: ahí es donde quema.
- La luz del golpe dura 60 a 120 ms y toca el piso y al rival. Que no tiña la piel del héroe (alcance 8, fuerza 0,5).

## 11. Cámara y sonido son capas también
- Sacudida: **un envión hacia donde va el golpe y una vuelta**, no un temblor. `Camara.golpe(.25 | .5 | 1, dirección)`.
- Pausa de impacto en juego hasta 0,045 s. Cámara lenta, sólo en cinemáticas.
- El pico del sonido cae en el cuadro del contacto: compensá el aire del archivo (lección 57).

## 12. Presupuesto

| Nivel de gráficos | Trozos vivos | Duran | Aura |
|---|---|---|---|
| 1–3 | 25 | 3 s | 6–8 llamas, las de atrás |
| 4–7 | 60 | 5 s | 10–12 |
| 8–10 | 120 | 8 s | 12–16 |

Nada en cola: lo que no entra, no nace. Todo muere aunque se cancele el ataque. Son puntos de partida: se miden en el teléfono.

## 13. Diagnóstico

| Dicen | Pasa | Arreglo |
|---|---|---|
| «Simplón», «png» | una sola capa o todas con el mismo reloj | la pila de la sección 2 |
| «Cartoon» | mallas lisas o estrella pareja | hojas pintadas, dirección, tinta rota |
| «Pantalla blanca» | dos dueños de la luz o brillo en vez de color | un dueño, techo de brillo, bajar Bloom |
| «No se ve» | sin contraste con el fondo | copia oscura atrás, tinta 2 cuadros |
| «Tapa todo» | lo grande está adelante | mandarlo atrás, bajar al 40–60 % de cerca |
| «Sigue la cámara» | carteles donde iban planos | `plano` girando sólo en vertical |
| «El aura rebota / se frena» | usa el reloj de la animación | reloj propio constante |
| «Se ve cuadrado» | la imagen no llega a cero en el borde | margen transparente |
| «Anda en Studio y publicado no» | permiso o moderación de la imagen | `vfx-golpes/referencias/07-publicar.md` |
| «No pega» | nace antes o después del contacto, o lejos del puño | `u = 0` en el cuadro exacto y en el punto exacto |

## 14. Antes de dar por bueno un efecto
1. ¿Se entiende la dirección con el efecto en negro sólido?
2. ¿Se ven cara, puño y contacto? ¿De frente, de costado, de atrás y de arriba?
3. ¿Sobre fondo claro y sobre oscuro? ¿Con Bloom apagado?
4. ¿A velocidad normal, a la mitad y cuadro por cuadro?
5. ¿Tres veces seguidas y cancelado a la mitad? ¿No quedó nada prendido?
6. ¿Dos golpes seguidos se ven distintos?

**Compañeras que vienen con el paquete:** `vfx-golpes` (Fulgor HD: 16 auras, 12 golpes, taller de dibujo en Blender) y `vfx-roblox` (35 efectos por malla, climas, destrucción, cielos).
