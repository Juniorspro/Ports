# Fulgor 4.1 HD

Abrí Fulgor41-HD.rbxl en RuStudio o Roblox Studio y usá Play. Empieza en Voltaje. Esta escena se ejecuta como una prueba aislada. Sus controles y cámaras son locales.

1. **Auras**. Usá las flechas para elegir una de las 16 siluetas. Tocá una capa para cambiar su estado o Solo para aislarla. El nombre de la combinación abre la biblioteca. Llama se controla por separado.
2. **HD**. Tocá HD o Código y verificá los siete pares de imágenes a resolución completa. Bloom cambia la luz. La edición 4.1 tiene una sola calidad de pintura. Si la carga falla, el aviso señala la causa que se pudo detectar.
3. **Golpes**. Abrí el laboratorio. Elegí uno de los doce ataques. El botón HD consulta el estado. Si está cargando, esperá a que termine. Usá Impacto para marcar el acento, Pausa y +1 f para estudiar la trayectoria. Mi aura combina el efecto que armaste con el ataque.
4. **Cámara**. Girá arrastrando por el espacio libre. Probá Girar y Correr. Ocultar despeja los controles. Volvé a verlos con Menú. Para salir del laboratorio usá Auras.
5. **Técnicas**. Invocar repite la entrada. Tajo, Trueno, Estallido y Eclipse tienen su propia animación.

## Para publicar

La experiencia debe permitir Mesh / Image APIs para crear sus imágenes dinámicamente. Los ajustes de seguridad los controla el propietario. Leé el [diagnóstico de carga HD](../referencias/07-publicar.md). Si preferís cargar las imágenes a tu cuenta, en Publicar está la plantilla Fulgor41-HD-PNG.rbxl, el vinculador y los 20 PNG originales. Con los PNG se usan los dibujos a 1024 y las curvas 3D. El relieve de los 39 pinceles de malla dinámica pertenece al lugar principal.

## Para estudiar el código

El proyecto RBXL es la fuente de los objetos y las plantillas. Fuente contiene los scripts legibles extraídos del lugar. FulgorPlay corresponde a StarterPlayerScripts y VfxGolpes a ReplicatedStorage.

- Efectos y Tinta construyen el movimiento curvo y el trazo del aura.
- Motor sincroniza la posición, los ejes y la historia de movimiento.
- Pelea controla las poses de los dos R6. Laboratorio controla el reloj y la cámara.
- Marea y Carga preparan los atlas. Sesion administra las emisiones. Trazos resuelve los gestos de ataque.

El lugar de prueba no debe importarse encima de un juego completo. Antes de integrar un efecto, guardá una copia y trasladá sólo los módulos, datos y objetos que correspondan. La ejecución del daño es responsabilidad del juego.

Las láminas de Capturas corresponden a Play local de RuStudio. La lectura del permiso, el fallo de memoria y el vínculo de PNG se probaron también con escenarios controlados. Para probar un solo gancho en otra escena, seguí [la integración paso a paso](../referencias/08-continuidad.md). La edición incluye destellos rápidos. Se puede estudiar por imágenes sin reproducir el movimiento.
