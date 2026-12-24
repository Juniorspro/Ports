---
name: thumbnails-roblox
description: Hace thumbnails e íconos de Roblox con IA de imágenes a partir de buenos prompts, al nivel de un artista de GFX. Peleas anime con escorzo, GFX 3D con pelo y tela de verdad, siluetas contra la luna, autos con explosiones, mascotas e íconos que se leen chicos. Trae cinco videos de speedart estudiados paso a paso, plantilla de prompt por secciones, diccionario de frases, prompts probados con su resultado y costo, cómo corregir sin romper, y scripts para pedir, revisar y exportar. Usar siempre que pidan una thumbnail, miniatura, portada, GFX, ícono, banner o key art de Roblox o de un video de YouTube de Roblox; cuando pasen un speedart para aprender; cuando digan que una imagen quedó fea, plana o distinta a la referencia; o cuando pidan prompts para imágenes, aunque no nombren esta skill.
---

# Thumbnails e íconos de Roblox con IA

El trabajo es **escribir el encargo y elegir con ojo**, no dibujar por código. La imagen la hace un modelo de imágenes; esta skill dice
qué pedirle, cómo mirar lo que devuelve y cómo corregirlo.

## Reglas que mandan
1. **Nada de dibujar con código.** Se probó: modelos, pelo y ropa hechos por programa quedan de plástico aunque se les pongan
   filtros. El código sirve para pedir, revisar en chico, recortar y exportar.
2. **La vara es la referencia.** Antes de mostrar una imagen, ponerla al lado de la referencia. Si pierde en pelo, tela, cara o
   encuadre, se corrige o se dice en qué pierde. Nunca se la presenta como «hermosa» para ver si pasa.
3. **Nombrar el modelo siempre** (`gpt-image-2`). El que viene por defecto puede estar caído (lección 4).
4. **Una imagen primero.** Cuando el dueño la aprueba o el servicio responde bien, recién ahí el lote.
5. **Decir el costo** antes de un lote y el gasto real después.
6. **Se copia la técnica, no la obra.** Personajes propios; nada de «al estilo de» con el nombre de un artista vivo; los cuadros de
   otros no se suben a la IA; no se altera la cara de una persona real.

## Qué leer según lo que pidan
| Piden | Leer |
|---|---|
| Algo para un juego propio (lo más común) | `lecciones/08`, después `lecciones/01` |
| Una thumbnail cualquiera | `lecciones/01` y la ficha del estilo más parecido |
| «Que se parezca a esta referencia» | `lecciones/05` y `lecciones/02` |
| Corregir una imagen que ya existe | `lecciones/02` |
| Palabras para una cámara, una luz, una cara | `lecciones/03` |
| Un ícono | `lecciones/06` |
| Título o texto adentro | `lecciones/07` |
| Cuánto cuesta, por qué no sale, qué modelo | `lecciones/04` |
| **Que parezca Roblox de verdad, no IA** | `fichas/06-roblox-de-verdad.md` |
| Pelea oscura pintada, tela gastada, manos de cubo | `fichas/07-pintado-nocturno.md` |
| Prompts listos | `prompts/00-plantilla.md`, `prompts/01-probados.md` (para «como los artistas de TikTok», empezar por **J**) |

| Estilo | Ficha |
|---|---|
| Render repintado, un solo color, ojos que brillan | `fichas/01` |
| Silueta chica contra luna gigante, con título | `fichas/02` |
| GFX 3D para YouTube, puño a cámara, arena blanca | `fichas/03` |
| Dibujo a mano, auto, explosión, caras graciosas | `fichas/04` |
| Pelea anime, escorzo extremo, dos poderes | `fichas/05` |

## Pasos
1. **Una frase**, sacada del juego (la ficha de la lección 8): qué pasa y qué se siente. «Un chico escapa de un coloso y casi nos pega con el puño.» Si no entra en una frase,
   son dos thumbnails.
2. **Elegir una ficha** y copiar de ahí las frases de encuadre y de técnica.
3. **Escribir el prompt** por secciones (`Scene / Subject / Important details / Use case / Constraints`), en inglés, sin elogios.
4. **Pedir una** y mirarla: `python scripts/revisa.py hoja hoja.jpg imagen.png`.
5. **Contestar las siete preguntas** de la lección 2. Encuadre mal: se regenera. Detalle mal: se edita con `Change / Preserve`.
6. **Dos versiones** del prompt bueno y elegir.
7. **Exportar**: `python scripts/revisa.py exporta elegida.png final.jpg 1920x1080`.
8. **Guardar el prompt** que anduvo en `prompts/`, con lo que costó y qué falló antes.

## Cómo pedir la imagen
- **Con el conector de Rezona:** `submit_image_generation` → `check_generation_tasks` → `fetch_generated_asset`.
- **Sin el conector:** `npm i rezona@0.3.0`, `npx rezona login`, y `scripts/rezona.mjs`:

```
node scripts/rezona.mjs trabajo saldo
node scripts/rezona.mjs trabajo sube                  # una vez: crea el proyecto y publica trabajo/dist (referencias propias)
node scripts/rezona.mjs trabajo llena lote.json 60    # pide respetando la fila y baja lo que sale
node scripts/rezona.mjs trabajo mira 60
```
- **Con otro modelo de imágenes:** los prompts sirven igual; cambia sólo cómo se mandan.

## Medidas
| Pieza | Medida | Peso |
|---|---|---|
| Thumbnail de Roblox | 1920×1080 | menos de 3 MB |
| Ícono de Roblox | 512×512 o más, cuadrado; se ve a 150 y menos | |
| Miniatura de YouTube | 1280×720 o más, 16:9 | hasta 2 MB desde el celular |

Roblox deja tener varias thumbnails activas y elige según la persona: conviene subir de dos a cinco **distintas en idea**, no la misma
con otro color.

## Antes de entregar
- ¿Se entiende a 168 píxeles, en grises y borrosa?
- ¿Cuerpos de bloques, manos sin dedos, brazos bien contados?
- ¿Las caras miran adonde deben? ¿Ojos parejos?
- ¿Sin letras inventadas, logos ni marcas?
- ¿Puesta al lado de la referencia, aguanta?
- ¿Se dijo qué se gastó y qué no quedó perfecto?

## Fuentes
- Roblox: [thumbnails](https://create.roblox.com/docs/production/publishing/thumbnails),
  [íconos](https://create.roblox.com/docs/production/publishing/experience-icons),
  [personalización](https://create.roblox.com/docs/cloud/reference/features/thumbnail-personalization)
- YouTube: [miniaturas](https://support.google.com/youtube/answer/72431?hl=en)
- Prompts: [guía de OpenAI](https://developers.openai.com/cookbook/examples/multimodal/image-gen-models-prompting-guide.md),
  [guía de fal para gpt-image-2](https://fal.ai/learn/tools/prompting-gpt-image-2),
  [guía de Google](https://developers.googleblog.com/en/how-to-prompt-gemini-2-5-flash-image-generation-for-the-best-results/)
