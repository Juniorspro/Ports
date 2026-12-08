//! Los ataques de los 21 JBuddys para la pelea por turnos (jbpelea.rs): por fase (bebé/clásica/la última), dos livianos, uno
//! fuerte y la ulti. Cada uno: el nombre, el verbo del efecto (cómo se ve: un golpe con dash, un proyectil, un rayo, un corte,
//! una lluvia, una onda por el piso, un escudo, una invocación, un vórtice, una explosión, curarse, un grito, un portal o un
//! dominio que se adueña de la arena), los dos colores y el objeto que se ve (la pelota de Messi, el escudo de Steven, la TNT
//! de Steve...). Todo en clave de dibujo animado: los golpes sacan estrellitas, nadie sangra.

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Verbo { Golpe, Proyectil, Rayo, Corte, Lluvia, Onda, Escudo, Invocar, Vortice, Explosion, Curar, Grito, Portal, Dominio }

/// los objetos hechos con código que se ven en los ataques (jbpelea::prop_geo)
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Prop { Nada, Balon, Billete, Escudo, Estrella, Corazon, Nota, Tnt, Pepino, Llave, Dona, Galleta, Nube, Bate, Espada, Leon, Golem,
    Monstruo, Meeseeks, Cubo, Pastel, Trofeo, Auto, Oso, Mono, Pico, Flecha, Meteoro }
pub const N_PROPS: usize = 28;
impl Prop { pub fn i(self) -> usize { self as usize } }

#[derive(Clone, Copy, Debug)]
pub struct Mov { pub n: &'static str, pub v: Verbo, pub c: u32, pub c2: u32, pub p: Prop }
impl Mov {
    pub fn col(&self) -> [f32; 3] { hex(self.c) }
    pub fn col2(&self) -> [f32; 3] { hex(self.c2) }
}
pub fn hex(c: u32) -> [f32; 3] { [((c >> 16) & 255) as f32 / 255.0, ((c >> 8) & 255) as f32 / 255.0, (c & 255) as f32 / 255.0] }

macro_rules! m { ($n:expr, $v:ident, $c:expr, $c2:expr, $p:ident) => { Mov { n: $n, v: Verbo::$v, c: $c, c2: $c2, p: Prop::$p } }; }

/// el daño base de cada lugar (dos livianos, el fuerte y la ulti); sube un 10 % por fase
pub fn dano_base(i: usize, fase: usize) -> f32 { [10.0f32, 11.0, 18.0, 34.0][i.min(3)] * (1.0 + 0.1 * fase.min(2) as f32) }

/// los 4 ataques de un JBuddy en una fase (0, 1, 2)
pub fn movs(id: &str, fase: usize) -> [Mov; 4] {
    let f = fase.min(2);
    match (id, f) {
        // —— Morty (Rick y Morty): bebé, el de siempre y Morty Malvado ——
        ("morty", 0) => [m!("Llanto sónico", Grito, 0x9fd8ff, 0xffffff, Nada), m!("Sonajero volador", Proyectil, 0xffd34d, 0xff7ac6, Estrella),
            m!("Berrinche", Onda, 0xffe08a, 0xff6b6b, Nada), m!("Morty Jr. gigante", Invocar, 0x88ff66, 0xff4fd8, Monstruo)],
        ("morty", 1) => [m!("¡Ay, Dios!", Grito, 0xffe680, 0xffffff, Nada), m!("Pistola de rayos", Rayo, 0x7dff6a, 0xe8ffe0, Nada),
            m!("Mr. Meeseeks: ¡mírame!", Invocar, 0x5cc8ff, 0xffffff, Meeseeks), m!("Furia de Morty", Golpe, 0xff3b3b, 0xffd23f, Nada)],
        ("morty", _) => [m!("Parche analítico", Rayo, 0x1aa0ff, 0xffffff, Nada), m!("Orden de la Ciudadela", Lluvia, 0x9b59ff, 0xe0d0ff, Cubo),
            m!("Control mental", Vortice, 0x6a00ff, 0x00e5ff, Nada), m!("Más allá de la Curva Finita", Dominio, 0xffd54a, 0x1a1a2e, Nada)],
        // —— Rick ——
        ("rick", 0) => [m!("Eructo", Grito, 0x9bff7a, 0xe0ffd0, Nada), m!("Pistola de portales", Portal, 0x39ff14, 0xb6ff00, Nada),
            m!("Rayo de partículas", Rayo, 0x00f0ff, 0xffffff, Nada), m!("¡Soy Pickle Rick!", Invocar, 0x5fbf3a, 0xffe14d, Pepino)],
        ("rick", 1) => [m!("Semilla mega", Proyectil, 0x7cff6b, 0xffffff, Nada), m!("Granada de plasma", Explosion, 0x3dfcff, 0xffffff, Nada),
            m!("Caja de Meeseeks", Invocar, 0x5cc8ff, 0xffffff, Meeseeks), m!("Tormenta de portales", Dominio, 0x39ff14, 0xffffff, Nada)],
        ("rick", _) => [m!("Cañón de neutrinos", Rayo, 0xff2d55, 0xffd0d8, Nada), m!("Robot pasa-manteca", Proyectil, 0xc8c8d0, 0xffd23f, Cubo),
            m!("Bomba de neutrinos", Explosion, 0xffe600, 0xffffff, Nada), m!("Destructor de dimensiones", Dominio, 0x00ffaa, 0x0a0a0a, Nada)],
        // —— Steven (Steven Universe): el escudo y la burbuja de Rosa, León, Connie y la espada, Stevonnie, el poder rosa ——
        ("steven", 0) => [m!("Escudo de Rosa", Proyectil, 0xff7eb3, 0xffe0ee, Escudo), m!("Burbuja", Escudo, 0xffa6d2, 0xffffff, Nada),
            m!("Rugido de León", Grito, 0xff6fa9, 0xffd6e8, Nada), m!("¡Stevonnie! Espada de Rosa", Corte, 0xff8fc8, 0xfff1a8, Espada)],
        ("steven", 1) => [m!("Escudo giratorio", Proyectil, 0xff5c9e, 0xffd1e3, Escudo), m!("Lluvia de Galleta Gato", Lluvia, 0xff9ad5, 0x6fd3ff, Galleta),
            m!("Connie y la espada", Corte, 0xffd1e8, 0xff4f9a, Espada), m!("León: carga rosa", Invocar, 0xff69b4, 0xfff0f7, Leon)],
        ("steven", _) => [m!("Onda de Diamante Rosa", Onda, 0xff2e93, 0xffd0e6, Nada), m!("Lágrimas sanadoras", Curar, 0xff8fd0, 0xffffff, Nada),
            m!("Burbuja gigante", Escudo, 0xff5cae, 0xffffff, Nada), m!("Grito de Diamante", Dominio, 0xff1f8e, 0xffffff, Nada)],
        // —— Hello Kitty ——
        ("hello_kitty", 0) => [m!("Moño volador", Proyectil, 0xff3b5c, 0xffffff, Mono), m!("Abrazo esponjoso", Golpe, 0xffc0d0, 0xffffff, Nada),
            m!("Tarta de manzana", Lluvia, 0xffb36b, 0xff4d4d, Pastel), m!("Fiesta con los amigos de Sanrio", Dominio, 0xff4f7b, 0xffd6e3, Corazon)],
        ("hello_kitty", 1) => [m!("Lluvia de corazones", Lluvia, 0xff2e63, 0xffd0dc, Corazon), m!("Guiño mágico", Rayo, 0xff8fb1, 0xffffff, Nada),
            m!("Moño explosivo", Explosion, 0xff3b5c, 0xffe0e8, Mono), m!("Rayo de la amistad", Rayo, 0xff2e63, 0xffffff, Corazon)],
        ("hello_kitty", _) => [m!("Pluma de ángel", Proyectil, 0xfffbe0, 0xffe7a0, Estrella), m!("Halo dorado", Curar, 0xffe066, 0xffffff, Nada),
            m!("Alas celestiales", Vortice, 0xffffff, 0xffe7a0, Nada), m!("Cielo de Kitty", Dominio, 0xfff3b0, 0xff8fb1, Estrella)],
        // —— Cinnamoroll: vuela con las orejas, nubes, rollos de canela, el Café Cinnamon, los Cinnamoangels ——
        ("cinnamoroll", 0) => [m!("Estornudo de nube", Grito, 0xbfe9ff, 0xffffff, Nada), m!("Vuelo de orejas", Golpe, 0x9fd8ff, 0xffffff, Nada),
            m!("Rollo de canela", Proyectil, 0xd99a5b, 0xfff0d0, Dona), m!("Tormenta de nubes", Vortice, 0xd8f3ff, 0x7fd3ff, Nube)],
        ("cinnamoroll", 1) => [m!("Nubes rebotonas", Lluvia, 0xe8f7ff, 0x7fd3ff, Nube), m!("Café Cinnamon", Curar, 0xc8875a, 0xfff0d0, Nada),
            m!("Torbellino de orejas", Vortice, 0x8fd8ff, 0xffffff, Nada), m!("Cielo de Cinnamoroll", Dominio, 0x7fd3ff, 0xffffff, Nube)],
        ("cinnamoroll", _) => [m!("Bufanda remolino", Corte, 0x6ec1ff, 0xffffff, Nada), m!("Lluvia de rollos", Lluvia, 0xd9945b, 0xfff0d0, Dona),
            m!("Rayo esponjoso", Rayo, 0xbfe9ff, 0xffffff, Nada), m!("Los Cinnamoangels", Invocar, 0xa6e1ff, 0xffffff, Nube)],
        // —— Marshmello: el bajo, los parlantes, el drop, el concierto ——
        ("marshmello", 0) => [m!("Golpe de bajo", Grito, 0x00d8ff, 0xffffff, Nota), m!("Ecualizador", Onda, 0x00fff0, 0xff3df2, Nada),
            m!("Bass drop", Explosion, 0xff2fd6, 0x00e5ff, Nada), m!("Concierto en el cielo", Dominio, 0x00e5ff, 0xff3df2, Nota)],
        ("marshmello", 1) => [m!("Malvavisco tostado", Proyectil, 0xff9a3c, 0xffe0b0, Nada), m!("Llamarada", Rayo, 0xff6a00, 0xffe14d, Nada),
            m!("Pared de parlantes", Onda, 0xff2f2f, 0xffb36b, Nada), m!("Drop en llamas", Explosion, 0xff6a00, 0xffe14d, Nota)],
        ("marshmello", _) => [m!("Shuriken de notas", Proyectil, 0x00ffd5, 0xffffff, Estrella), m!("Corte ninja", Corte, 0x7cfffb, 0x111111, Nada),
            m!("Clones de humo", Golpe, 0xb0b0b0, 0x00ffd5, Nada), m!("Ninja del ritmo", Corte, 0x00ffd5, 0x111111, Nota)],
        // —— My Melody: la capucha, el pastel de almendras, Mariland y su rival Kuromi ——
        ("my_melody", 0) => [m!("Capucha giratoria", Golpe, 0xff4a6e, 0xffffff, Nada), m!("Pastel de almendras", Proyectil, 0xffd59a, 0xff8fb8, Pastel),
            m!("Canción de Mamá", Curar, 0xffb3c7, 0xffffff, Nota), m!("Llega Kuromi", Invocar, 0x6b2fa0, 0xff6fcf, Monstruo)],
        ("my_melody", 1) => [m!("Lluvia de corazones rosas", Lluvia, 0xff8fb8, 0xffffff, Corazon), m!("Remolino de pétalos", Vortice, 0xffb6d5, 0xffffff, Nada),
            m!("Rayo Melody", Rayo, 0xff6fa5, 0xffffff, Nada), m!("Mariland", Dominio, 0xffc2dc, 0xffffff, Corazon)],
        ("my_melody", _) => [m!("Moño estelar", Proyectil, 0xff4f8b, 0xffffff, Mono), m!("Baile de Melody", Onda, 0xff86b5, 0xffffff, Nota),
            m!("Abrazo de conejita", Golpe, 0xffc2dc, 0xff4f8b, Nada), m!("Dúo con Kuromi", Explosion, 0xff4f8b, 0x6b2fa0, Corazon)],
        // —— Messi: la gambeta, el tiro libre con rosca, el gol al Getafe, el Mundial 2022, Miami ——
        ("messi", 0) => [m!("Gambeta", Golpe, 0xa50044, 0x004d98, Balon), m!("Tiro con rosca", Proyectil, 0x004d98, 0xedbb00, Balon),
            m!("Pase de la muerte", Proyectil, 0xa50044, 0xffffff, Balon), m!("El gol al Getafe", Golpe, 0xa50044, 0x004d98, Balon)],
        ("messi", 1) => [m!("Tiro libre", Proyectil, 0x75aadb, 0xffffff, Balon), m!("¿Qué mirás, bobo?", Grito, 0x75aadb, 0xffffff, Nada),
            m!("Caño", Golpe, 0x75aadb, 0xffd700, Balon), m!("Campeón del Mundo", Dominio, 0x75aadb, 0xffd700, Trofeo)],
        ("messi", _) => [m!("Volea rosa", Proyectil, 0xf7b5cd, 0x231f20, Balon), m!("Tiro libre de Miami", Proyectil, 0xf7b5cd, 0xffffff, Balon),
            m!("Gambeta flamenca", Golpe, 0xf7b5cd, 0x231f20, Balon), m!("Ocho Balones de Oro", Lluvia, 0xffd700, 0xf7b5cd, Balon)],
        // —— MrBeast: la plata, los desafíos, Feastables, el Squid Game de verdad, Beast Games ——
        ("mrbeast", 0) => [m!("Lluvia de billetes", Lluvia, 0x43d94a, 0xffffff, Billete), m!("¡Suscribite!", Grito, 0xff2d2d, 0xffffff, Nada),
            m!("Billete de $10.000", Proyectil, 0x43d94a, 0xffd700, Billete), m!("El último en salir gana", Dominio, 0x2ad1ff, 0x43d94a, Billete)],
        ("mrbeast", 1) => [m!("Chocolate Feastables", Proyectil, 0x7b3f00, 0x2ad1ff, Cubo), m!("Ataque de la jungla", Vortice, 0x3fae49, 0xd0ffb0, Nada),
            m!("Cofre del tesoro", Explosion, 0xffd23f, 0xffffff, Billete), m!("Squid Game de verdad", Dominio, 0xff2d7a, 0x0bd3a3, Nada)],
        ("mrbeast", _) => [m!("Beast Games", Onda, 0x2ad1ff, 0xffffff, Nada), m!("Lluvia de Feastables", Lluvia, 0x2ad1ff, 0x7b3f00, Cubo),
            m!("Auto de regalo", Proyectil, 0xff3b3b, 0xffffff, Auto), m!("Un millón para vos", Lluvia, 0x43d94a, 0xffd700, Billete)],
        // —— Mr. Bean: Teddy, el Mini verde, el pavo en la cabeza, la pintura con petardo ——
        ("mr_bean", 0) => [m!("Teddy al ataque", Proyectil, 0x8b5a2b, 0xffffff, Oso), m!("Mueca", Grito, 0xffe0a0, 0xffffff, Nada),
            m!("Truco de magia fallido", Explosion, 0xffffff, 0xb388ff, Nada), m!("El Mini verde", Invocar, 0x6abf4b, 0xffffff, Auto)],
        ("mr_bean", 1) => [m!("Pavo en la cabeza", Golpe, 0xd99a5b, 0xffffff, Nada), m!("Sándwich gigante", Proyectil, 0xffd59a, 0x7bc043, Galleta),
            m!("Mini a toda velocidad", Golpe, 0x6abf4b, 0xffffff, Auto), m!("El sillón en el techo del Mini", Invocar, 0x6abf4b, 0x3a6fd8, Auto)],
        ("mr_bean", _) => [m!("Teddy gigante", Invocar, 0x8b5a2b, 0xffffff, Oso), m!("Pintura a explosión", Explosion, 0xff5c5c, 0x5cb8ff, Nada),
            m!("Siesta en la iglesia", Curar, 0xfff3c4, 0xffffff, Nada), m!("Hágalo usted mismo", Dominio, 0xff5c5c, 0xffd84d, Nada)],
        // —— Tung Tung Tung Sahur: el bate, el tambor de la madrugada ——
        ("tung_tung_sahur", 0) => [m!("Tung Tung", Golpe, 0xc89b6d, 0xffffff, Bate), m!("Bate giratorio", Corte, 0xa0703c, 0xffe0b0, Bate),
            m!("¡Sahur!", Grito, 0xffcf6b, 0xffffff, Nada), m!("Tung Tung Tung Sahur", Golpe, 0xc89b6d, 0xff3b3b, Bate)],
        ("tung_tung_sahur", 1) => [m!("Bate de Roblox", Proyectil, 0xc89b6d, 0xffffff, Bate), m!("Tambor de Sahur", Onda, 0xffb347, 0xffffff, Nada),
            m!("Salto de tronco", Golpe, 0xa0703c, 0xffb347, Bate), m!("Brainrot supremo", Dominio, 0xffb347, 0x9b59ff, Bate)],
        ("tung_tung_sahur", _) => [m!("Bate dorado", Corte, 0xffd700, 0xffffff, Bate), m!("Lluvia de troncos", Lluvia, 0xd4a017, 0xffffff, Bate),
            m!("Tung dorado", Explosion, 0xffd700, 0xffffff, Nada), m!("Sahur dorado", Rayo, 0xffd700, 0xffffff, Bate)],
        // —— Keys: el llavero ——
        ("keys", 0) => [m!("Tintineo", Grito, 0xffd54a, 0xffffff, Nada), m!("Llave lanzada", Proyectil, 0xffd54a, 0xffffff, Llave),
            m!("Abrir la cerradura", Portal, 0xffe082, 0xffffff, Llave), m!("La llave maestra", Dominio, 0xffd54a, 0x2b1b00, Llave)],
        ("keys", 1) => [m!("Llavero giratorio", Vortice, 0xc0c8d0, 0xffffff, Llave), m!("Lluvia de llaves", Lluvia, 0xd0d8e0, 0xffffff, Llave),
            m!("Cerrojo de acero", Escudo, 0x9aa5b1, 0xffffff, Nada), m!("Mil cerraduras", Portal, 0xc0c8d0, 0x5cc8ff, Llave)],
        ("keys", _) => [m!("Llave gigante", Golpe, 0xffd54a, 0xffffff, Llave), m!("Pisotón de llave", Onda, 0xffc107, 0xffffff, Nada),
            m!("Giro de cerradura", Vortice, 0xffd54a, 0xffe7a0, Llave), m!("Abrir Júpiter", Dominio, 0xffa040, 0xffd54a, Llave)],
        // —— Pusheen: galletas, donas, siestas y Pusheenicornio ——
        ("pusheen", 0) => [m!("Galletita", Proyectil, 0xb08968, 0xffffff, Galleta), m!("Siesta", Curar, 0xcfd8ff, 0xffffff, Nada),
            m!("Rodada gatuna", Golpe, 0x9e9e9e, 0xffffff, Nada), m!("Lluvia de donas", Lluvia, 0xff8fb8, 0xb08968, Dona)],
        ("pusheen", 1) => [m!("Arcoíris", Rayo, 0xff6b6b, 0x6bc6ff, Nada), m!("Cuerno brillante", Proyectil, 0xffe680, 0xffffff, Estrella),
            m!("Polvo de estrellas", Vortice, 0xd7a6ff, 0xffffff, Estrella), m!("Pusheenicornio", Dominio, 0xff9ad5, 0x9ad5ff, Estrella)],
        ("pusheen", _) => [m!("Cometa arcoíris", Proyectil, 0xff6bd6, 0x6bfff1, Estrella), m!("Galaxia de donas", Lluvia, 0x9b59ff, 0xff8fb8, Dona),
            m!("Rayo prismático", Rayo, 0xffffff, 0x9b59ff, Nada), m!("Súper Pusheenicornio", Rayo, 0xff6bd6, 0x6bfff1, Estrella)],
        // —— Gato OIIA: el gato que gira ——
        ("gato_oiia", 0) => [m!("Mirada fija", Rayo, 0xffffff, 0xffe9a8, Nada), m!("Maullido", Grito, 0xffe9a8, 0xffffff, Nada),
            m!("Zarpazo", Corte, 0xffb070, 0xffffff, Nada), m!("O I I A I O I I A I", Vortice, 0xff4fd8, 0x4ff3ff, Nada)],
        ("gato_oiia", 1) => [m!("Giro OIIA", Golpe, 0xff4fd8, 0xffffff, Nada), m!("Tornado gatuno", Vortice, 0x4ff3ff, 0xffffff, Nada),
            m!("Bola de pelo", Proyectil, 0xd9b38c, 0xffffff, Nada), m!("Giro infinito", Dominio, 0xff4fd8, 0xffff4f, Nada)],
        ("gato_oiia", _) => [m!("Giro 3D", Onda, 0xff00c8, 0xffffff, Nada), m!("Lluvia de gatitos", Lluvia, 0xffe9a8, 0xff4fd8, Estrella),
            m!("Maullido sónico", Grito, 0x00fff2, 0xffffff, Nada), m!("OIIA supremo", Vortice, 0xff00c8, 0x00fff2, Nada)],
        // —— Steve (Minecraft): el puño, el pico, la TNT, la flecha, el gólem de hierro, la perla de Ender, la espada de diamante ——
        ("steve_minecraft", 0) => [m!("Piña de Steve", Golpe, 0x8b5a2b, 0xffffff, Nada), m!("Pico de madera", Proyectil, 0x9c6b30, 0xffffff, Pico),
            m!("TNT", Explosion, 0xff3b30, 0xffffff, Tnt), m!("Lluvia de TNT", Lluvia, 0xff3b30, 0xffffff, Tnt)],
        ("steve_minecraft", 1) => [m!("Flecha", Proyectil, 0xd0d0d0, 0xffffff, Flecha), m!("Escudo de madera", Escudo, 0x8b5a2b, 0xffffff, Nada),
            m!("Gólem de hierro", Invocar, 0xd0d0d0, 0xff5252, Golem), m!("¡Creeper! ¡Bum!", Explosion, 0x4caf50, 0xffffff, Cubo)],
        ("steve_minecraft", _) => [m!("Espada de diamante", Corte, 0x4ff3e0, 0xffffff, Espada), m!("Perla de Ender", Portal, 0x2ecc71, 0x8e44ad, Nada),
            m!("Hacha de diamante", Golpe, 0x4ff3e0, 0xffffff, Pico), m!("Encantamiento Filo V", Corte, 0x4ff3e0, 0xb388ff, Espada)],
        // —— No Signal: la tele sin señal ——
        ("no_signal", 0) => [m!("Estática", Grito, 0xcfcfcf, 0xffffff, Nada), m!("Barras de color", Rayo, 0xffffff, 0xff00ff, Nada),
            m!("Zumbido de los Backrooms", Onda, 0xe6d36a, 0xffffff, Nada), m!("Nivel 0", Dominio, 0xe6d36a, 0x3a3a1a, Nada)],
        ("no_signal", 1) => [m!("Error 404", Proyectil, 0xff3b3b, 0xffffff, Cubo), m!("Pantalla azul", Explosion, 0x1e5bff, 0xffffff, Nada),
            m!("Lag", Vortice, 0x1e5bff, 0xff3b3b, Cubo), m!("Desconectado (error 277)", Dominio, 0x1e5bff, 0xffffff, Nada)],
        ("no_signal", _) => [m!("Lágrima pixelada", Proyectil, 0x5cc8ff, 0xffffff, Cubo), m!("Sin señal", Onda, 0xcfcfcf, 0x5cc8ff, Nada),
            m!("Apagón", Explosion, 0x3a3a60, 0xffffff, Nada), m!("Canal perdido", Rayo, 0xffffff, 0xff00ff, Nada)],
        // —— la tripulación del Jupiter Incident 2011: mochilas propulsoras, meteoros, el módulo y Júpiter ——
        ("astronauta_pelado", 0) => [m!("Mochila propulsora", Golpe, 0x6ec6ff, 0xffffff, Nada), m!("Linterna del casco", Rayo, 0xfff59d, 0xffffff, Nada),
            m!("Gravedad cero", Vortice, 0xb39ddb, 0xffffff, Nada), m!("Aterrizaje forzoso", Lluvia, 0xff8a3d, 0xffd54a, Meteoro)],
        ("astronauta_pelado", 1) => [m!("Bengala", Proyectil, 0xff5252, 0xffe0b0, Nada), m!("Llamado a la base", Grito, 0x80deea, 0xffffff, Nada),
            m!("Escudo de la nave", Escudo, 0x80deea, 0xffffff, Nada), m!("El módulo de 2011", Invocar, 0xc0c0c0, 0xff6f00, Cubo)],
        ("astronauta_pelado", _) => [m!("Lluvia de meteoros", Lluvia, 0xff8a3d, 0xffd54a, Meteoro), m!("Cometa", Proyectil, 0x80deea, 0xffffff, Meteoro),
            m!("Onda lunar", Onda, 0xb0bec5, 0xffffff, Nada), m!("Órbita de Júpiter", Dominio, 0xffa040, 0x2b1b5a, Meteoro)],
        ("astronauta_serio", 0) => [m!("Traición", Corte, 0x7e57c2, 0xffffff, Nada), m!("Sombra", Golpe, 0x311b92, 0xb388ff, Nada),
            m!("Las llaves robadas", Proyectil, 0xffd54a, 0xffffff, Llave), m!("Dominio en Júpiter", Dominio, 0xc62828, 0xff8a65, Nada)],
        ("astronauta_serio", 1) => [m!("Engaño", Portal, 0x7e57c2, 0xffffff, Nada), m!("Ojo de Júpiter", Rayo, 0xff7043, 0xffd0b0, Nada),
            m!("Abandono", Onda, 0x4a148c, 0xb388ff, Nada), m!("Se fue solo", Vortice, 0xc62828, 0x311b92, Nada)],
        ("astronauta_serio", _) => [m!("Llaves del módulo", Lluvia, 0xffd54a, 0xffffff, Llave), m!("Mancha Roja", Explosion, 0xc62828, 0xff8a65, Nada),
            m!("Tormenta de Júpiter", Vortice, 0xff6f00, 0xffd0b0, Nada), m!("Dominio en Júpiter: expansión", Dominio, 0xff6f00, 0x4a148c, Meteoro)],
        ("astronauta_colorado", 0) => [m!("Cabezazo de casco", Golpe, 0xff7043, 0xffffff, Nada), m!("Grito de Joe", Grito, 0xffab91, 0xffffff, Nada),
            m!("Tanque de oxígeno", Explosion, 0x80deea, 0xffffff, Nada), m!("Joe al rescate", Invocar, 0xff7043, 0x80deea, Cubo)],
        ("astronauta_colorado", 1) => [m!("Llave inglesa espacial", Proyectil, 0xb0bec5, 0xffffff, Pico), m!("Chispazo", Rayo, 0xffee58, 0xffffff, Nada),
            m!("Patada lunar", Onda, 0xff7043, 0xffffff, Nada), m!("Despegue", Explosion, 0xff6f00, 0xffe14d, Meteoro)],
        ("astronauta_colorado", _) => [m!("Meteorito de bolsillo", Proyectil, 0xff8a3d, 0xffffff, Meteoro), m!("Botiquín", Curar, 0x81c784, 0xffffff, Nada),
            m!("Ola de polvo lunar", Onda, 0xbcaaa4, 0xffffff, Nada), m!("Lluvia de estrellas fugaces", Lluvia, 0xffee58, 0x80deea, Estrella)],
        ("astronauta_lentes", 0) => [m!("Lentes láser", Rayo, 0x40c4ff, 0xffffff, Nada), m!("Noticias de último momento", Grito, 0xff5252, 0xffffff, Nada),
            m!("Martillo del ban", Golpe, 0xff5252, 0xffffff, Pico), m!("Ejército de Kreek", Lluvia, 0x40c4ff, 0xffffff, Cubo)],
        ("astronauta_lentes", 1) => [m!("Lluvia de Robux", Lluvia, 0x7cb342, 0xffffff, Billete), m!("Bloque de Roblox", Proyectil, 0xff5252, 0xffffff, Cubo),
            m!("Escudo de moderador", Escudo, 0x40c4ff, 0xffffff, Nada), m!("Actualización forzada", Dominio, 0x40c4ff, 0xff5252, Cubo)],
        ("astronauta_lentes", _) => [m!("Destello de lentes", Explosion, 0xffffff, 0x40c4ff, Nada), m!("Teleport de Roblox", Portal, 0x40c4ff, 0xffffff, Nada),
            m!("Obby mortal", Onda, 0xff5252, 0xffffff, Cubo), m!("Kreek: modo leyenda", Rayo, 0x40c4ff, 0xffd700, Nada)],
        ("astronauta_sonriente", 0) => [m!("Ladrido", Grito, 0xffeb3b, 0xffffff, Nada), m!("Voltereta", Golpe, 0x00e5ff, 0xffffff, Nada),
            m!("¡SIUUU!", Onda, 0xffeb3b, 0xff3d00, Nada), m!("Modo Speed", Golpe, 0x00e5ff, 0xffeb3b, Nada)],
        ("astronauta_sonriente", 1) => [m!("Chilena", Proyectil, 0xffffff, 0xff3d00, Balon), m!("Rugido", Grito, 0xff3d00, 0xffeb3b, Nada),
            m!("Carrera relámpago", Corte, 0x00e5ff, 0xffffff, Nada), m!("SIUUU galáctico", Dominio, 0xffeb3b, 0xff3d00, Balon)],
        ("astronauta_sonriente", _) => [m!("Ladrido sónico", Grito, 0x00e5ff, 0xffffff, Nada), m!("Penal", Proyectil, 0xffffff, 0x00e5ff, Balon),
            m!("Backflip explosivo", Explosion, 0xffeb3b, 0xff3d00, Nada), m!("Velocidad de la luz", Rayo, 0x00e5ff, 0xffffff, Nada)],
        // (por las dudas: uno que no está en la lista)
        _ => [m!("Golpe", Golpe, 0xffffff, 0x88ccff, Nada), m!("Bola de energía", Proyectil, 0x88ccff, 0xffffff, Nada),
            m!("Onda", Onda, 0x88ccff, 0xffffff, Nada), m!("Súper rayo", Rayo, 0xffd700, 0xffffff, Nada)],
    }
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn los_21_tienen_sus_12() {
        for (id, ..) in crate::comun::jbuddy::CATALOGO.iter() {
            for f in 0..3 { let m = movs(id, f); assert!(m.iter().all(|x| !x.n.is_empty())); assert_ne!(m[0].n, "Golpe", "{id} sin ataques"); }
        }
    }
}
