# Tipografía y color de vanguardia

## Prohibido por defecto (la firma del «AI slop»)

- **Fuentes:** Inter, Roboto, Poppins, Montserrat u Open Sans como letra de **título**. Para texto chico de interfaz
  pueden ir; para el protagonista, no.
- **Colores:** el degradé violeta-azul (índigo `#6366F1` → violeta `#8B5CF6`), el fondo negro con brillo neón sin
  motivo, el vidrio esmerilado en todas las cajas y el «todo azul saturado con brillo blanco arriba».
- **Composición:** todo centrado, todo del mismo peso, emojis como íconos, tres estilos en un mismo cuadro.
- Antes de diseñar, escribir qué fuente, paleta y composición saldrían primero, y **descartarlas**.

## Fuentes (todas gratis; ver la licencia si el proyecto es comercial, como Stickerazo → `LICENCIAS.md`)

| Rol | Fuente | Por qué / truco |
|---|---|---|
| Título cinético | **Archivo** (variable: `wdth` 62–125, `wght` 100–900) | Animar el ancho con un resorte: la letra «respira». Es el motor de la plantilla. |
| Título cinético | **Bricolage Grotesque** (variable: `opsz`, `wdth`, `wght`) | Grotesca con carácter, rara a tamaño grande. |
| Título cinético | **Roboto Flex** (muchos ejes) | Para jugar con ancho, peso y grado a la vez (no confundir con Roboto). |
| Título condensado, de cartel | **Anton**, **Bebas Neue**, **Big Shoulders Display** | Explicadores tipo Vox y carteles de golpe. |
| Display con personalidad | **Unbounded**, **Syne**, **Space Grotesk** (con moderación) | Lo moderno-tecnológico. |
| Display de Fontshare | **Clash Display**, **Cabinet Grotesk**, **Satoshi**, **General Sans** | Licencia ITF Free Font: gratis también para uso comercial. |
| Serif editorial | **Instrument Serif** (itálica), **Fraunces** (ejes `SOFT` y `WONK`), **DM Serif Display**, **Libre Caslon** | La itálica serif contra una grotesca pesada es el contraste de moda. |
| Mono (etiquetas, contadores, código de tiempo) | **JetBrains Mono**, **IBM Plex Mono**, **Geist Mono**, **Space Mono** | Siempre chica, en mayúsculas o con espaciado +4 %. |
| Mano / marcador | **Permanent Marker**, **Caveat Brush**, **Rock Salt**, **Gochi Hand** (las de `ESTILO_PINTADO.md`) | Pizarra, garabatos y el intro que cambia de letra a cada golpe. |
| Máquina de escribir | **Special Elite** | Documentos y expedientes (Vox, analog horror). |
| Infantil | **Lilita One** + **Nunito** (las de JBuddys) | Caramelo, chicos. |

**Reglas de uso**

- **Dos familias** como mucho más una mono. Contraste por **tamaño** (el título 4–8 veces el cuerpo), no por cantidad.
- Títulos con interletrado negativo (−1 a −3 %) e interlineado de 0,85–0,95. La mono, con espaciado positivo.
- Una palabra del título en el color de acento o en itálica serif.
- En 1080 px de ancho: títulos de 84 px o más; nada debajo de 30 px.
- En video, siempre cargar la fuente y esperar `document.fonts.ready` antes de capturar (si no, el primer cuadro sale con
  otra letra).
- Fuentes variables: animar `font-variation-settings` (ancho, peso, `SOFT`), es el sello de la tipografía cinética
  actual.

## Paletas con nombre (fondo / tinta / acento / extra)

La regla: **60 % fondo, 30 % tinta, 10 % acento.** Un solo color que grita por cuadro.

| Nombre | Hex | Para qué |
|---|---|---|
| **Klein** (la de la plantilla) | `#F4F1EA` / `#111114` / `#1F3BFF` / `#FF5A1F` · lima `#D7FF3A` | Showreels, títulos, marca personal |
| **Crema y fuego** (createmotion) | `#F3EFE6` / `#14161F` / `#F2600F` | Loops minimalistas, kinetic type |
| **Vox** | `#EFEBE3` / `#1D1C20` / `#EDBD2E` | Mapas, explicadores con documentos |
| **Órbita** | `#080D23` / `#FFF4DD` / `#FF654F` / `#6685FF` | Espacio, ciencia, discursos |
| **Campo** | `#102820` / `#F4E9D5` / `#F2B544` | Naturaleza, frases, discursos |
| **Ácido** | `#0B0B0B` / `#F5F5F0` / `#D7FF3A` | Tecnología, música electrónica, deportes |
| **Risografía** | papel `#F7F3E8` / rosa flúor `#FF48B0` / azul riso `#0078BF` / amarillo `#FFE800` | Capas en multiplicar, posters, zines |
| **Chicle** | `#1B1B3A` / `#FF4FA3` / `#FFE14D` / `#3DDBD9` | Juegos, chicos, pop |
| **Noche neón** | `#0D0221` / `#FF2A6D` / `#05D9E8` / `#D1F7FF` | Synthwave, cyber (sólo si el tema lo pide) |
| **Terracota** | `#E9E2D6` / `#C4512D` / `#2F3E46` / `#E8B04B` | Cálido, editorial, comida, viajes |
| **Dibujo plano** (explicador 9:16) | `#D3DFEC` `#B4C7E6` `#6790CB` / `#24364F` / `#F4B740` `#EE7B5B` `#58B7A8` `#9A86D6` | Personajes planos, explicadores |
| **Pintado** (`ESTILO_PINTADO.md`) | sombras violeta, luces cálidas, luz de borde rosada | 3D estilo hecho a mano |

**Reglas de color**

- Sombras **de color** (corridas a violeta o azul), nunca negras. Fondos casi blancos o casi negros, nunca `#FFF` ni
  `#000` puros.
- Contraste del texto de al menos 4,5:1. Sobre el 3D, siempre con tarjeta o sombra.
- El acento marca la **acción** o el dato clave, no adorna. Si todo es acento, nada lo es.
- Cambiar de paleta entre escenas sólo con motivo (de día a noche, de problema a solución).
- Bloom con umbral alto (0,95 o más). Si no, brillan los blancos de los ojos.

## Motion graphics de vanguardia: el repertorio

- **Tipografía cinética:** letras que suben por una máscara con escalonado de 40–70 ms; un ancho variable que se abre
  con un resorte; palabras que cambian de fuente a cada golpe; texto que sigue una curva.
- **Morph de una forma:** una sola forma que se vuelve todo (círculo → cuadrado → onda → ícono), con una sola curva.
- **Máscaras y barridos** en vez de fundidos. Un fundido es el último recurso.
- **Interfaz de video:** código de tiempo, barra de progreso, etiquetas mono, numeración 01/02/03, retícula visible.
- **Trama de semitono y grano:** retratos de puntos, risografía, ruido de película (sutil).
- **Partículas con intención:** pocas y que cuentan algo (polen, chispas del golpe), con ciclo de vida.
- **3D estilizado:** cel shading con sombras de color, contorno de tinta, Kuwahara (`ESTILO_PINTADO.md`), modelos por
  código (`MODELADO_PROCEDURAL.md`), escenas en three.js.
- **Cuadros de impacto:** 1–3 cuadros en dos tonos o invertidos en el golpe, líneas de velocidad, smear.
- **Toma única con cámara que recorre** y cierra en loop (`TOMA_UNICA.md`).
