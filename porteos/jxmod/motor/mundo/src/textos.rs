//! Los textos del juego en los tres idiomas (español, inglés y portugués): el menú, los ajustes, las ayudas, los
//! objetivos y la charla con Dippy (las voces de cada línea: activos/sonidos/voz_<idioma>_<línea>.u8).
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Idioma { Es = 0, En = 1, Pt = 2 }
impl Idioma {
    pub const TODOS: [Idioma; 3] = [Idioma::Es, Idioma::En, Idioma::Pt];
    pub fn sigla(self) -> &'static str { ["ES", "EN", "PT"][self as usize] }
    pub fn clave(self) -> &'static str { ["es", "en", "pt"][self as usize] }
    pub fn de(s: &str) -> Idioma { match s { "en" => Idioma::En, "pt" => Idioma::Pt, _ => Idioma::Es } }
}

/// las palabras del juego: [español, inglés, portugués]
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum T {
    Jugar, Ajustes, Salir, Idioma, Volumen, Voces, Efectos, Sensibilidad, Volver, Objetivo, Mover, Mirar, Respirar, Saltar, Seguir,
    IrAfuera, Encuentrate, Narra,
}
pub fn t(i: Idioma, k: T) -> &'static str {
    let v: [&str; 3] = match k {
        T::Jugar => ["JUGAR", "PLAY", "JOGAR"],
        T::Ajustes => ["AJUSTES", "SETTINGS", "AJUSTES"],
        T::Salir => ["SALIR", "QUIT", "SAIR"],
        T::Idioma => ["IDIOMA", "LANGUAGE", "IDIOMA"],
        T::Volumen => ["VOLUMEN", "VOLUME", "VOLUME"],
        T::Voces => ["VOCES", "VOICES", "VOZES"],
        T::Efectos => ["EFECTOS", "EFFECTS", "EFEITOS"],
        T::Sensibilidad => ["SENSIBILIDAD", "SENSITIVITY", "SENSIBILIDADE"],
        T::Volver => ["VOLVER", "BACK", "VOLTAR"],
        T::Objetivo => ["OBJETIVO", "OBJECTIVE", "OBJETIVO"],
        T::Mover => ["MOVER", "MOVE", "MOVER"],
        T::Mirar => ["ARRASTRA PARA MIRAR", "DRAG TO LOOK", "ARRASTE PARA OLHAR"],
        T::Respirar => ["RESPIRAR", "BREATHE", "RESPIRAR"],
        T::Saltar => ["TOCA PARA SALTAR", "TAP TO SKIP", "TOQUE PARA PULAR"],
        T::Seguir => ["TOCA PARA SEGUIR", "TAP TO CONTINUE", "TOQUE PARA CONTINUAR"],
        T::IrAfuera => ["Ir afuera", "Go outside", "Ir lá fora"],
        T::Encuentrate => ["Encuéntrate", "Find yourself", "Encontre-se"],
        T::Narra => ["", "", ""],
    };
    v[i as usize]
}

/// la charla, línea por línea: [español, inglés, portugués] (la línea 4 es la caída: sin texto)
pub const CHARLA: [[&str; 3]; 18] = [
    ["Vuelves a respirar. Qué rico se siente… parece un sueño.", "You breathe again. It feels so good… it's like a dream.", "Você volta a respirar. Que gostoso… parece um sonho."],
    ["¿Está fresco, cierto?", "It's fresh, isn't it?", "Está fresquinho, né?"],
    ["Sí, por supuesto… espera.", "Yeah, of course… wait.", "Sim, claro… espera."],
    ["Jeje.", "Hehe.", "Hehe."],
    ["", "", ""],
    ["Oye, ¿te sucede algo?", "Hey, is something wrong?", "Ei, aconteceu alguma coisa?"],
    ["¿Qué eres?", "What are you?", "O que é você?"],
    ["Pues un robot, ¿qué más? Soy Dippy, un robot hecho especialmente para ti, Tom.", "A robot, what else? I'm Dippy, a robot made especially for you, Tom.", "Um robô, ué, o que mais? Eu sou o Dippy, um robô feito especialmente pra você, Tom."],
    ["¿Para mí? ¿Por qué? Ahora que lo pienso… ¿qué es este lugar? ¿Cómo llegué yo aquí…?", "For me? Why? Now that I think about it… what is this place? How did I get here…?", "Pra mim? Por quê? Pensando bem… que lugar é este? Como eu vim parar aqui…?"],
    ["Aquí perteneces, broski.", "You belong here, broski.", "Você pertence aqui, broski."],
    ["¿Qué? ¡No! Yo… yo pertenezco… mmm… ¿dónde pertenezco? ¿Quién soy?", "What? No! I… I belong… hmm… where do I belong? Who am I?", "O quê? Não! Eu… eu pertenço… hmm… onde eu pertenço? Quem sou eu?"],
    ["Ay no, crisis existencial.", "Oh no, existential crisis.", "Ai não, crise existencial."],
    ["¿Qué soy…? Dippy…", "What am I…? Dippy…", "O que eu sou…? Dippy…"],
    ["Pues un humano, vivito y coleando.", "A human, alive and kicking.", "Um humano, vivinho da silva."],
    ["¿Tú sabes cómo llegué aquí?", "Do you know how I got here?", "Você sabe como eu cheguei aqui?"],
    ["No, me acabo de prender y en mis .md decía que… solamente me programaron para ti y nada más.", "No, I just turned on, and my .md files said… I was only programmed for you, nothing else.", "Não, acabei de ligar e nos meus .md dizia que… só me programaram pra você e mais nada."],
    ["¿Y qué hacemos?", "So what do we do?", "E o que a gente faz?"],
    ["Ni idea, hermano, yo solamente existo. Puedes fijarte qué hay ahí adentro de ese domo extraño en medio de la nada: de ahí aparecimos, jeje.", "No idea, bro, I just exist. You could check what's inside that weird dome in the middle of nowhere: that's where we came from, hehe.", "Sei lá, mano, eu só existo. Você pode ver o que tem dentro daquele domo estranho no meio do nada: foi de lá que a gente apareceu, hehe."],
];
