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
    IrAfuera, Encuentrate, Narra, Agarrar, Leer, Girar, RevisaMesa, SigueBuscando, DorsoCuadro, VeALaPuerta, Abrir, Pistola, Mano,
    // (el capítulo 4)
    Moldear, Soltar, Congelar, Lanzar, GirarObj, Brincar, Crear, Borrar, Continuar, Taller, Menu, Capitulo4, Cap4Titulo,
    ObjAgarraCubo, ObjBoton, ObjTubo, ObjFulgores0, ObjFulgores1, ObjFulgores2, ObjFulgores3, ObjCruza, ObjSube, ObjLibera, ObjConstruye, ObjEscapa,
    FinCap4, Continuara, Tiempo, Creados, Caidas, Recuerdo1, Recuerdo2, Recuerdo3, Kg, ModoTaller, BorrarTodo, Descongelar,
    // (el capítulo 5)
    Unir, Cap5Titulo, FinCap5, ObjColores0, ObjColores1, ObjColores2, ObjColores3, ObjRio, ObjCasa, ObjSol, Recuerdo4, Recuerdo5, Recuerdo6,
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
        T::Agarrar => ["AGARRAR", "TAKE", "PEGAR"],
        T::Leer => ["LEER", "READ", "LER"],
        T::Girar => ["ARRASTRA PARA GIRAR", "DRAG TO ROTATE", "ARRASTE PARA GIRAR"],
        T::RevisaMesa => ["Revisa la mesa", "Check the table", "Olhe a mesa"],
        T::SigueBuscando => ["Sigue buscando", "Keep searching", "Continue procurando"],
        T::VeALaPuerta => ["Ve a la puerta", "Go to the door", "Vá até a porta"],
        T::Abrir => ["ABRIR", "OPEN", "ABRIR"],
        T::Pistola => ["PISTOLA", "PISTOL", "PISTOLA"],
        T::Mano => ["MANO", "HAND", "MÃO"],
        T::DorsoCuadro => ["\"Para mí, por si me olvido.\"", "\"For me, in case I forget.\"", "\"Para mim, caso eu esqueça.\""],
        T::Moldear => ["MOLDEAR", "SHAPE", "MOLDAR"],
        T::Soltar => ["SOLTAR", "DROP", "SOLTAR"],
        T::Congelar => ["CONGELAR", "FREEZE", "CONGELAR"],
        T::Lanzar => ["LANZAR", "THROW", "LANÇAR"],
        T::GirarObj => ["GIRAR", "ROTATE", "GIRAR"],
        T::Brincar => ["SALTAR", "JUMP", "PULAR"],
        T::Crear => ["CREAR", "CREATE", "CRIAR"],
        T::Borrar => ["BORRAR", "DELETE", "APAGAR"],
        T::Continuar => ["CONTINUAR", "CONTINUE", "CONTINUAR"],
        T::Taller => ["TALLER", "SANDBOX", "OFICINA"],
        T::Menu => ["MENÚ", "MENU", "MENU"],
        T::Capitulo4 => ["CAPÍTULO 4", "CHAPTER 4", "CAPÍTULO 4"],
        T::Cap4Titulo => ["Fulgores", "Glimmers", "Fulgores"],
        T::ObjAgarraCubo => ["Agarra el cubo", "Grab the cube", "Pegue o cubo"],
        T::ObjBoton => ["Pon el cubo en el botón", "Put the cube on the button", "Ponha o cubo no botão"],
        T::ObjTubo => ["Entra al tubo", "Get in the tube", "Entre no tubo"],
        T::ObjFulgores0 => ["Encuentra los fulgores (0/3)", "Find the glimmers (0/3)", "Encontre os fulgores (0/3)"],
        T::ObjFulgores1 => ["Encuentra los fulgores (1/3)", "Find the glimmers (1/3)", "Encontre os fulgores (1/3)"],
        T::ObjFulgores2 => ["Encuentra los fulgores (2/3)", "Find the glimmers (2/3)", "Encontre os fulgores (2/3)"],
        T::ObjFulgores3 => ["Fulgores (3/3)", "Glimmers (3/3)", "Fulgores (3/3)"],
        T::ObjCruza => ["Cruza el pozo", "Cross the pit", "Atravesse o poço"],
        T::ObjSube => ["Sube a la salida", "Reach the exit", "Suba até a saída"],
        T::ObjLibera => ["Libera a Dippy", "Free Dippy", "Liberte o Dippy"],
        T::ObjConstruye => ["Construye un camino al balcón", "Build a way up to the balcony", "Construa um caminho até a sacada"],
        T::ObjEscapa => ["¡Escapa!", "Run!", "Fuja!"],
        T::FinCap4 => ["FIN DEL CAPÍTULO 4", "END OF CHAPTER 4", "FIM DO CAPÍTULO 4"],
        T::Continuara => ["Continuará…", "To be continued…", "Continua…"],
        T::Tiempo => ["TIEMPO", "TIME", "TEMPO"],
        T::Creados => ["OBJETOS CREADOS", "OBJECTS CREATED", "OBJETOS CRIADOS"],
        T::Caidas => ["CAÍDAS", "FALLS", "QUEDAS"],
        T::Recuerdo1 => ["El laboratorio", "The lab", "O laboratório"],
        T::Recuerdo2 => ["La cocina", "The kitchen", "A cozinha"],
        T::Recuerdo3 => ["El mensaje", "The message", "A mensagem"],
        T::Kg => ["KG", "KG", "KG"],
        T::ModoTaller => ["Taller: crea, congela y lanza lo que quieras", "Sandbox: create, freeze and throw anything", "Oficina: crie, congele e lance o que quiser"],
        T::BorrarTodo => ["BORRAR TODO", "CLEAR ALL", "APAGAR TUDO"],
        T::Descongelar => ["DESCONGELAR TODO", "UNFREEZE ALL", "DESCONGELAR TUDO"],
        T::Unir => ["UNIR", "WELD", "UNIR"],
        T::Cap5Titulo => ["El dibujo", "The drawing", "O desenho"],
        T::FinCap5 => ["FIN DEL CAPÍTULO 5", "END OF CHAPTER 5", "FIM DO CAPÍTULO 5"],
        T::ObjColores0 => ["Devuelve los colores (0/3)", "Bring the colors back (0/3)", "Devolva as cores (0/3)"],
        T::ObjColores1 => ["Devuelve los colores (1/3)", "Bring the colors back (1/3)", "Devolva as cores (1/3)"],
        T::ObjColores2 => ["Devuelve los colores (2/3)", "Bring the colors back (2/3)", "Devolva as cores (2/3)"],
        T::ObjColores3 => ["Colores (3/3)", "Colors (3/3)", "Cores (3/3)"],
        T::ObjRio => ["Cruza el río", "Cross the river", "Atravesse o rio"],
        T::ObjCasa => ["Entra a la casa", "Get into the house", "Entre na casa"],
        T::ObjSol => ["Llega al sol", "Reach the sun", "Chegue ao sol"],
        T::Recuerdo4 => ["La playa", "The beach", "A praia"],
        T::Recuerdo5 => ["La discusión", "The argument", "A discussão"],
        T::Recuerdo6 => ["La visita", "The visit", "A visita"],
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

/// el párrafo de la nota de la mesa (los manuales de Dippy, en un idioma extraño: sólo esto se llega a leer)
pub const NOTA: [&str; 3] = [
    "Primera prueba. Lo siento, Tom, no sé por qué me disculpo: tú elegiste estar aquí. Pero ojalá estés bien. Tu esposa e hijos te extrañan. Aunque es irónico: aunque estés años aquí, para ellos sólo será un minuto. No te preocupes, esperemos que todo salga bien… Dippy FiTux",
    "First test. I'm sorry, Tom. I don't know why I'm apologizing: you chose to be here. But I hope you're okay. Your wife and kids miss you. It's ironic, though: even if you spend years in here, for them it will only be a minute. Don't worry, let's hope everything goes well… Dippy FiTux",
    "Primeiro teste. Desculpa, Tom, não sei por que estou me desculpando: você escolheu estar aqui. Mas espero que você esteja bem. Sua esposa e seus filhos sentem sua falta. É irônico: mesmo que você fique anos aqui, para eles será só um minuto. Não se preocupe, vamos torcer para que tudo dê certo… Dippy FiTux",
];

/// la segunda charla (después de leer la nota): quién habla (true: Dippy) y el texto; después viene la elección
pub const CHARLA2: [(bool, [&str; 3]); 5] = [
    (true, ["Datos descargándose… oh, vaya, así que había más cosas. ¿Qué rayos son fulgores? Hermano, no entiendo nada, y eso que soy una IA.",
            "Data downloading… oh, wow, so there was more stuff. What on earth are \"fulgores\"? Bro, I don't get any of it, and I'm an AI.",
            "Baixando dados… nossa, então tinha mais coisa. Que raios são fulgores? Mano, não entendo nada, e olha que eu sou uma IA."]),
    (false, ["¿De qué hablas? ¿Quién soy?", "What are you talking about? Who am I?", "Do que você está falando? Quem sou eu?"]),
    (true, ["Usuario625, Tom Gómez, 37 años, estadía: departamento Don Juárez, casado… mmm, eso no importa tanto… oh, wow, económicamente fascinante.",
            "User625, Tom Gómez, 37 years old, residence: Don Juárez apartment, married… hmm, that doesn't matter much… oh, wow, financially fascinating.",
            "Usuário625, Tom Gómez, 37 anos, estadia: apartamento Don Juárez, casado… hmm, isso não importa tanto… nossa, economicamente fascinante."]),
    (false, ["¿Qué dices? No entiendo nada.", "What are you saying? I don't understand anything.", "O que você está dizendo? Não entendo nada."]),
    (true, ["Eres una clase de científico rico en money, que se encuentra en un… punto, punto, punto. Y no hay nada más que decir: la base de datos no me deja descargar lo restante debido a un formato desconocido.",
            "You're some kind of scientist, rich in money, who is currently in a… dot, dot, dot. And there's nothing more to say: the database won't let me download the rest because of an unknown format.",
            "Você é um tipo de cientista rico em money, que se encontra em um… ponto, ponto, ponto. E não há mais nada a dizer: o banco de dados não me deixa baixar o resto por causa de um formato desconhecido."]),
];
/// la elección de Tom: [\"¿Qué haré?\", \"¿Qué haremos?\"] y lo que contesta Dippy (igual en las dos: cambia cómo lo dice)
pub const ELECCION: [[&str; 3]; 2] = [["¿Qué haré?", "What will I do?", "O que eu vou fazer?"], ["¿Qué haremos?", "What will we do?", "O que nós vamos fazer?"]];
pub const SEGUIR: [&str; 3] = ["Seguir buscando.", "Keep searching.", "Continuar procurando."];

/// el capítulo 4: quién habla (0 Tom, 1 Dippy, 2 la voz de un recuerdo, 3 un chico del recuerdo) y el texto. Las líneas de
/// Dippy las lee su voz de robot en el momento (robot_voz.rs); las demás son sólo texto
pub const C4: [(u8, [&str; 3]); 85] = [
    // 0..6 la Sala 03
    (1, ["¡Wow, hermano! Eso no es una pistola. Según mis .md es un Moldeador: agarra las cosas de este lugar y las acomoda.", "Whoa, bro! That's not a gun. According to my .md files it's a Shaper: it grabs the stuff in this place and moves it around.", "Uau, mano! Isso não é uma pistola. Segundo meus .md é um Moldador: ele pega as coisas deste lugar e arruma."]),
    (0, ["¿Un Moldeador? ¿Y por qué estaba acá… esperándome?", "A Shaper? And why was it here… waiting for me?", "Um Moldador? E por que ele estava aqui… me esperando?"]),
    (1, ["Ni idea. Mirá, cayó un cubo. Apuntale y tocá MOLDEAR.", "No idea. Look, a cube dropped. Aim at it and tap SHAPE.", "Sei lá. Olha, caiu um cubo. Mira nele e toque em MOLDAR."]),
    (1, ["¡Eso! Ahora moverlo es como pensar. ¿Ves ese botón en el piso? Ponele el cubo encima.", "That's it! Moving it is like thinking now. See that button on the floor? Put the cube on it.", "Isso! Agora mover é como pensar. Tá vendo aquele botão no chão? Coloca o cubo em cima."]),
    (1, ["¡Se abrió el tubo! Parece que alguien armó todo esto como… una prueba.", "The tube opened! Looks like someone built all this as… a test.", "O tubo abriu! Parece que alguém montou tudo isso como… um teste."]),
    (0, ["La nota decía «primera prueba».", "The note said \"first test\".", "O bilhete dizia \"primeiro teste\"."]),
    (1, ["Y que vos elegiste estar acá. Eso también decía. Entrá al tubo, yo voy atrás.", "And that you chose to be here. It said that too. Get in the tube, I'm right behind you.", "E que você escolheu estar aqui. Isso também dizia. Entra no tubo, eu vou atrás."]),
    // 7..9 el tubo
    (1, ["Datos descargándose… ¡ah! «Fulgor: fragmento de memoria del usuario. Intensidad alta.» ¡Los fulgores son recuerdos, Tom!", "Data downloading… ah! \"Glimmer: user memory fragment. High intensity.\" Glimmers are memories, Tom!", "Baixando dados… ah! \"Fulgor: fragmento de memória do usuário. Intensidade alta.\" Os fulgores são lembranças, Tom!"]),
    (0, ["¿Recuerdos míos?", "My memories?", "Lembranças minhas?"]),
    (1, ["Tuyos. Hay tres cerca. Si los juntamos, quizás sepas quién sos.", "Yours. There are three nearby. If we gather them, maybe you'll know who you are.", "Suas. Tem três por perto. Se a gente juntar, talvez você saiba quem é."]),
    // 10..16 la Sala 04
    (1, ["Un pozo. Y del otro lado, la salida. Y acá… tablas. Hermano, sé lo que estás pensando.", "A pit. And on the other side, the exit. And here… planks. Bro, I know what you're thinking.", "Um poço. E do outro lado, a saída. E aqui… tábuas. Mano, eu sei o que você está pensando."]),
    (1, ["Si soltás la tabla, se cae al vacío. Pero si la congelás, se queda quieta en el aire. Probá CONGELAR.", "If you drop the plank, it falls into the void. But if you freeze it, it stays still in the air. Try FREEZE.", "Se você soltar a tábua, ela cai no vazio. Mas se congelar, ela fica parada no ar. Tenta CONGELAR."]),
    (1, ["¡Flota! Ahora hacé un puente. Un paso a la vez.", "It floats! Now build a bridge. One step at a time.", "Flutua! Agora faz uma ponte. Um passo de cada vez."]),
    (1, ["Eso no cuenta. Otra vez.", "That doesn't count. Again.", "Essa não conta. De novo."]),
    (1, ["¿Estás bien? El vacío no duele, creo.", "Are you okay? The void doesn't hurt, I think.", "Tá tudo bem? O vazio não dói, eu acho."]),
    (1, ["Tranqui, acá no se muere nadie. Bueno, eso dicen mis .md.", "Relax, nobody dies here. Well, that's what my .md files say.", "Relaxa, aqui ninguém morre. Bom, é o que dizem meus .md."]),
    (1, ["¡Lo cruzaste! Sos un ingeniero de puentes flotantes. Eso no existe, pero sos el mejor.", "You crossed it! You're a floating-bridge engineer. That's not a thing, but you're the best.", "Você atravessou! Você é engenheiro de pontes flutuantes. Isso não existe, mas você é o melhor."]),
    // 17..18 el pasillo 1
    (0, ["Dippy… ¿qué hay afuera de estas ventanas?", "Dippy… what's outside these windows?", "Dippy… o que tem lá fora dessas janelas?"]),
    (1, ["Neuronas. Millones. Y se prenden cuando pasás cerca. Es como si el lugar te reconociera.", "Neurons. Millions of them. And they light up when you walk by. It's like the place recognizes you.", "Neurônios. Milhões. E eles acendem quando você passa perto. É como se o lugar te reconhecesse."]),
    // 19..22 la Sala 05
    (1, ["La salida está allá arriba. ¿Y si congelás cosas como escalones? Ahora podés SALTAR: si saltás contra un borde, trepás.", "The exit is way up there. What if you freeze stuff as steps? Now you can JUMP: jump against a ledge to climb it.", "A saída está lá em cima. E se você congelar coisas como degraus? Agora você pode PULAR: pule contra uma borda para escalar."]),
    (1, ["Ese maniquí no está muerto. Bueno, nunca estuvo vivo. Podés moverlo, si querés.", "That dummy isn't dead. Well, it was never alive. You can move it, if you want.", "Esse manequim não está morto. Bom, nunca esteve vivo. Você pode mexer nele, se quiser."]),
    (1, ["¡Lo revoleaste! Eso fue cruel. Hacelo de nuevo.", "You flung it! That was cruel. Do it again.", "Você arremessou ele! Isso foi cruel. Faz de novo."]),
    (1, ["¡Arriba! ¿Y eso que brilla? ¡Es un fulgor! Tocalo.", "You're up! And what's that glowing thing? It's a glimmer! Touch it.", "Lá em cima! E aquilo brilhando? É um fulgor! Toca nele."]),
    // 23..26 después del fulgor 1
    (1, ["¿Lo viste? ¡Yo también lo vi! Estaba en mis datos como un video.", "Did you see that? I saw it too! It was in my data, like a video.", "Você viu? Eu também vi! Estava nos meus dados como um vídeo."]),
    (0, ["Ese era yo… construyendo esto.", "That was me… building this.", "Aquele era eu… construindo isso."]),
    (1, ["Construiste tu propia cabeza, broski. Qué raro sos. Me caés bien.", "You built your own head, broski. You're so weird. I like you.", "Você construiu a sua própria cabeça, broski. Que esquisito você é. Gostei de você."]),
    (1, ["¿Sentís eso? Hay algo raro en el aire. Como si faltaran pedazos.", "Do you feel that? There's something strange in the air. Like pieces are missing.", "Sentiu isso? Tem algo estranho no ar. Como se faltassem pedaços."]),
    // 27..34 la Sala 06
    (1, ["¡Ooh, una caja de vidrio! ¿Qué será…?", "Ooh, a glass box! I wonder what…", "Ooh, uma caixa de vidro! O que será…?"]),
    (1, ["¡Tom! ¡Esto no estaba en mis .md!", "Tom! This wasn't in my .md files!", "Tom! Isso não estava nos meus .md!"]),
    (1, ["La balanza de ahí abre la jaula. Necesita peso. Mucho peso.", "That scale over there opens the cage. It needs weight. A lot of weight.", "A balança ali abre a jaula. Precisa de peso. Muito peso."]),
    (1, ["Arriba, en el estante, hay un cubo grande. Y ese botón en la pared… apuntale con el Moldeador.", "Up on the shelf there's a big cube. And that button on the wall… aim the Shaper at it.", "Lá em cima, na prateleira, tem um cubo grande. E aquele botão na parede… mira o Moldador nele."]),
    (1, ["No me dejes acá, me aburro rapidísimo.", "Don't leave me here, I get bored super fast.", "Não me deixa aqui, eu fico entediado rapidinho."]),
    (1, ["¡Casi! Falta un poco más.", "Almost! A little more.", "Quase! Falta só um pouco."]),
    (1, ["¡Libre! Te debo una. Bueno, te debo todo: me hicieron para vos.", "Free! I owe you one. Well, I owe you everything: I was made for you.", "Livre! Te devo uma. Bom, te devo tudo: me fizeram pra você."]),
    (1, ["Mirá, había un fulgor escondido en mi jaula.", "Look, there was a glimmer hidden in my cage.", "Olha, tinha um fulgor escondido na minha jaula."]),
    // 35..39 después del fulgor 2 y el pasillo 3
    (0, ["Mis hijos… dibujaron este lugar. Y a vos, Dippy.", "My kids… drew this place. And you, Dippy.", "Meus filhos… desenharam este lugar. E você, Dippy."]),
    (1, ["…¿Yo salgo en un dibujo? ¿Soy famoso?", "…I'm in a drawing? Am I famous?", "…Eu apareço num desenho? Eu sou famoso?"]),
    (1, ["Tom… entonces afuera te están esperando.", "Tom… then someone's waiting for you out there.", "Tom… então lá fora estão te esperando."]),
    (0, ["¿Qué es ese polvo negro?", "What's that black dust?", "Que pó preto é esse?"]),
    (1, ["No sé. Pero no me gusta. Vamos rápido.", "I don't know. But I don't like it. Let's hurry.", "Não sei. Mas não gosto. Vamos rápido."]),
    // 40..46 el Taller
    (1, ["¡Nueva función desbloqueada! El Moldeador ahora puede CREAR cosas que recordás.", "New feature unlocked! The Shaper can now CREATE things you remember.", "Nova função desbloqueada! O Moldador agora pode CRIAR coisas que você lembra."]),
    (1, ["La salida está en ese balcón. No hay escalera. Vas a tener que construirla vos.", "The exit is on that balcony. There are no stairs. You'll have to build them yourself.", "A saída está naquela sacada. Não tem escada. Você vai ter que construir."]),
    (1, ["Idea: tablas congeladas como escalones. O una rampa. O una torre de cubos. O la cama, ¿por qué no?", "Idea: frozen planks as steps. Or a ramp. Or a tower of cubes. Or the bed, why not?", "Ideia: tábuas congeladas como degraus. Ou uma rampa. Ou uma torre de cubos. Ou a cama, por que não?"]),
    (1, ["Esto ya parece un museo de cosas raras. Me encanta.", "This is starting to look like a museum of weird stuff. I love it.", "Isso já parece um museu de coisas estranhas. Adorei."]),
    (1, ["¿Otro maniquí? Les vas a hacer una fiesta.", "Another dummy? You're throwing them a party.", "Outro manequim? Vai dar uma festa pra eles."]),
    (1, ["¡Una pelota! Tirámela. No, mejor no, no tengo manos para atajar. Bueno, sí tengo.", "A ball! Throw it to me. No, wait, I don't have hands to catch. Well, actually I do.", "Uma bola! Joga pra mim. Não, melhor não, não tenho mãos pra pegar. Bom, tenho sim."]),
    (1, ["¡Llegaste! El último fulgor está ahí.", "You made it! The last glimmer is right there.", "Você chegou! O último fulgor está ali."]),
    // 47..49 la huida
    (1, ["¡Tom! ¡Lo negro se está comiendo todo! ¡CORRÉ!", "Tom! The black stuff is eating everything! RUN!", "Tom! O preto está comendo tudo! CORRE!"]),
    (1, ["¡Te alcanzó! Otra vez, ¡rápido!", "It caught you! Again, quick!", "Te pegou! De novo, rápido!"]),
    (1, ["¡Ahí! ¡La luz! ¡Saltá!", "There! The light! Jump!", "Ali! A luz! Pula!"]),
    // 50..53 las voces de los recuerdos
    (2, ["Si funciona, voy a poder entrar… y salir cuando quiera. Diez minutos afuera serán años adentro.", "If it works, I'll be able to go in… and come out whenever I want. Ten minutes outside will be years inside.", "Se funcionar, vou poder entrar… e sair quando quiser. Dez minutos lá fora serão anos aqui dentro."]),
    (3, ["Papá, mirá: un mundo celeste con una cama y un robot que te cuida.", "Dad, look: a sky-blue world with a bed and a robot that takes care of you.", "Pai, olha: um mundo azul-céu com uma cama e um robô que cuida de você."]),
    (2, ["Les prometí volver antes de la cena.", "I promised them I'd be back before dinner.", "Prometi a eles que voltaria antes do jantar."]),
    (2, ["Tom, si ves esto, algo salió mal. El Olvido no es un error: es la puerta de salida. No le tengas miedo… o sí. Todavía no lo sé.", "Tom, if you're seeing this, something went wrong. The Oblivion isn't a bug: it's the way out. Don't be afraid of it… or do. I don't know yet.", "Tom, se você está vendo isso, algo deu errado. O Esquecimento não é um erro: é a porta de saída. Não tenha medo dele… ou tenha. Ainda não sei."]),
    // 54..59 el capítulo 5: la llegada al dibujo
    (1, ["¡Auch! Esto es… ¿papel? Tom, estamos ADENTRO del dibujo de tus hijos.", "Ouch! Is this… paper? Tom, we're INSIDE your kids' drawing.", "Ai! Isso é… papel? Tom, a gente está DENTRO do desenho dos seus filhos."]),
    (0, ["Es el dibujo de la heladera. Pero está todo gris…", "It's the drawing from the fridge. But everything's gray…", "É o desenho da geladeira. Mas está tudo cinza…"]),
    (1, ["El Olvido le borró los colores. Si se olvida del todo, se olvida de ellos. Y vos también.", "The Oblivion erased its colors. If it fades completely, it forgets them. And so do you.", "O Esquecimento apagou as cores. Se ele sumir de vez, esquece deles. E você também."]),
    (0, ["Entonces hay que devolverle los colores.", "Then we have to bring the colors back.", "Então temos que devolver as cores."]),
    (1, ["¡Ahí! Un crayón azul, del otro lado del río. Y una cosa: acá no se puede congelar nada. El papel no tiene aire.", "There! A blue crayon, across the river. And one thing: you can't freeze anything here. Paper has no air.", "Ali! Um giz azul, do outro lado do rio. E uma coisa: aqui não dá pra congelar nada. Papel não tem ar."]),
    (1, ["Pero aprendí algo nuevo: UNIR. Apoyá una cosa contra otra —o contra el papel— y tocá UNIR: quedan pegadas.", "But I learned something new: WELD. Push one thing against another —or against the paper— and tap WELD: they stick together.", "Mas eu aprendi algo novo: UNIR. Encoste uma coisa na outra —ou no papel— e toque em UNIR: elas ficam grudadas."]),
    // 60..63 el río
    (1, ["El río es más ancho que una regla. ¿Y si pegás varias?", "The river is wider than one ruler. What if you stick a few together?", "O rio é mais largo que uma régua. E se você grudar várias?"]),
    (1, ["Agarrá una regla, acercala a otra hasta que se toquen, y UNIR. Después llevá todo junto.", "Grab a ruler, bring it against another until they touch, then WELD. Then carry the whole thing.", "Pegue uma régua, encoste em outra até se tocarem, e UNIR. Depois leve tudo junto."]),
    (1, ["¡Al agua no! Bueno, al crayón. Otra vez.", "Not into the water! Well, the crayon. Again.", "Na água não! Bom, no giz. De novo."]),
    (1, ["¡El azul!", "The blue one!", "O azul!"]),
    // 64..66 después de la playa
    (0, ["La playa… le enseñé a remontar un barrilete. Me había olvidado.", "The beach… I taught him to fly a kite. I had forgotten.", "A praia… eu ensinei ele a soltar pipa. Eu tinha esquecido."]),
    (1, ["Mirá el cielo, Tom. ¡Volvió el celeste!", "Look at the sky, Tom. The blue is back!", "Olha o céu, Tom. O azul voltou!"]),
    (1, ["El verde está en la casa. Pero la puerta… la dibujaron en el segundo piso.", "The green one is in the house. But the door… they drew it on the second floor.", "O verde está na casa. Mas a porta… desenharam no segundo andar."]),
    // 67..69 la casa
    (1, ["Típico de un chico de siete años. ¿Una torre de gomas, quizás? Unilas, que si no se caen.", "Classic seven-year-old. A tower of erasers, maybe? Weld them, or they'll fall.", "Típico de uma criança de sete anos. Uma torre de borrachas, talvez? Une elas, senão caem."]),
    (1, ["Pegá la primera goma al papel con UNIR y las otras arriba: una torre firme. Saltá contra el borde para trepar.", "Weld the first eraser to the paper, then the others on top: a solid tower. Jump against the edge to climb.", "Grude a primeira borracha no papel com UNIR e as outras em cima: uma torre firme. Pule contra a borda para escalar."]),
    (1, ["¡Verde!", "Green!", "Verde!"]),
    // 70..73 después de la discusión
    (0, ["Ella no quería que entrara. Le prometí que era la última prueba.", "She didn't want me to go in. I promised her it was the last test.", "Ela não queria que eu entrasse. Prometi que era o último teste."]),
    (1, ["Tom… ¿cuánto tiempo pasó afuera?", "Tom… how much time has passed out there?", "Tom… quanto tempo passou lá fora?"]),
    (0, ["No lo sé. Para mí fueron años.", "I don't know. For me, it's been years.", "Não sei. Pra mim foram anos."]),
    (1, ["El último color es el del sol. Arriba de la colina, cruzando el papel roto.", "The last color is the sun's. Up the hill, across the torn paper.", "A última cor é a do sol. Em cima da colina, atravessando o papel rasgado."]),
    // 74..77 el sol y la goma gigante
    (1, ["¿Ves esa goma gigante? Borra todo lo que hay sobre el agujero. Cuando pase, pegá una regla al borde y seguí uniendo reglas hasta la isla. ¡Rápido!", "See that giant eraser? It erases everything over the hole. When it passes, weld a ruler to the edge and keep welding rulers out to the island. Quick!", "Tá vendo aquela borracha gigante? Ela apaga tudo em cima do buraco. Quando ela passar, grude uma régua na borda e vá unindo réguas até a ilha. Rápido!"]),
    (1, ["¡Se lo borró todo! Tranqui, armalo de nuevo.", "It erased everything! Easy, build it again.", "Apagou tudo! Calma, monta de novo."]),
    (1, ["Cinco reglas, una pegada a la otra, llegan a la isla. Empezá justo cuando la goma se va.", "Five rulers, each welded to the last, reach the island. Start right as the eraser leaves.", "Cinco réguas, uma grudada na outra, chegam até a ilha. Comece logo que a borracha for embora."]),
    (1, ["¡El amarillo! ¡Tom, el sol!", "The yellow one! Tom, the sun!", "O amarelo! Tom, o sol!"]),
    // 78..81 el final
    (0, ["Están ahí. Al lado mío. Me están esperando…", "They're there. Right next to me. They're waiting for me…", "Eles estão lá. Do meu lado. Estão me esperando…"]),
    (1, ["El sol es una puerta, Tom. Del otro lado estás vos. El de verdad.", "The sun is a door, Tom. On the other side there's you. The real you.", "O sol é uma porta, Tom. Do outro lado está você. O de verdade."]),
    (0, ["¿Y vos, Dippy?", "And you, Dippy?", "E você, Dippy?"]),
    (1, ["Yo soy un dibujo de tus hijos. Siempre voy a estar donde ellos me dibujen.", "I'm a drawing by your kids. I'll always be wherever they draw me.", "Eu sou um desenho dos seus filhos. Sempre vou estar onde eles me desenharem."]),
    // 82..84 las voces de los recuerdos del capítulo 5
    (3, ["¡Papá, más alto! ¡Que el barrilete toque el sol!", "Higher, Dad! Let the kite touch the sun!", "Mais alto, pai! Que a pipa toque o sol!"]),
    (3, ["Siempre es la última prueba, Tom. Los chicos preguntan por vos.", "It's always the last test, Tom. The kids keep asking for you.", "É sempre o último teste, Tom. As crianças perguntam por você."]),
    (3, ["Tom, si nos escuchás… los chicos te trajeron el dibujo. Volvé con nosotros.", "Tom, if you can hear us… the kids brought you the drawing. Come back to us.", "Tom, se você está nos ouvindo… as crianças te trouxeram o desenho. Volta pra gente."]),
];
