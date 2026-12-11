//! La voz de Dippy: un TTS de robot de los de siempre que lee el texto EN EL MOMENTO (nada grabado), hecho acá, sin
//! bibliotecas: el texto pasa a fonemas (reglas del español y del portugués, que se escriben casi como se dicen, y un
//! diccionario para el inglés) y los fonemas a sonido por síntesis de formantes, como los sintetizadores clásicos: un
//! zumbido de pulsos (la «garganta» del robot, con el tono casi parejo) que pasa por tres resonadores (la boca: cada
//! vocal y cada consonante con sus formantes), ruido filtrado para las s, f, j…, silencios y estallidos para p, t, k.
//! Las transiciones entre sonidos se suavizan (si no, no se entiende) y las preguntas suben al final.
//! Sale μ-law a 22050 Hz para la mezcla (audio.rs). Un renglón de diálogo tarda unos milisegundos.
use crate::textos::Idioma;

pub const HZ: u32 = 22050;
const CUADRO: usize = 110;          // 5 ms por cuadro de parámetros

/// un fonema: (formantes F1 F2 F3, voz 0..1, ruido 0..1, centro del ruido, duración en ms)
#[derive(Clone, Copy)]
struct Fon { f: [f32; 3], voz: f32, ruido: f32, fr: f32, ms: f32, oclusiva: bool }
const fn v(f1: f32, f2: f32, f3: f32) -> Fon { Fon { f: [f1, f2, f3], voz: 1.0, ruido: 0.0, fr: 0.0, ms: 105.0, oclusiva: false } }
const fn c(f1: f32, f2: f32, f3: f32, voz: f32, ruido: f32, fr: f32, ms: f32, oclusiva: bool) -> Fon { Fon { f: [f1, f2, f3], voz, ruido, fr, ms, oclusiva } }

/// la tabla de fonemas (símbolos de una letra; ver `a_fonemas`)
fn fonema(s: char) -> Option<Fon> {
    Some(match s {
        'a' => v(750.0, 1200.0, 2500.0), 'e' => v(500.0, 1850.0, 2550.0), 'i' => v(290.0, 2250.0, 3000.0),
        'o' => v(520.0, 880.0, 2450.0), 'u' => v(320.0, 820.0, 2300.0), 'E' => v(620.0, 1750.0, 2500.0),
        'O' => v(600.0, 950.0, 2450.0), '@' => v(520.0, 1450.0, 2500.0), 'I' => v(400.0, 1950.0, 2600.0),
        'U' => v(440.0, 1050.0, 2300.0), '&' => v(680.0, 1700.0, 2450.0), 'V' => v(640.0, 1200.0, 2450.0),
        '3' => v(480.0, 1350.0, 1700.0),
        'm' => c(280.0, 1100.0, 2500.0, 0.55, 0.0, 0.0, 70.0, false), 'n' => c(280.0, 1600.0, 2600.0, 0.55, 0.0, 0.0, 65.0, false),
        'N' => c(280.0, 2000.0, 2700.0, 0.55, 0.0, 0.0, 75.0, false), 'G' => c(280.0, 2300.0, 2750.0, 0.5, 0.0, 0.0, 70.0, false),
        'l' => c(380.0, 1250.0, 2650.0, 0.75, 0.0, 0.0, 60.0, false), 'L' => c(320.0, 2000.0, 2800.0, 0.7, 0.0, 0.0, 70.0, false),
        'r' => c(420.0, 1350.0, 1800.0, 0.6, 0.0, 0.0, 30.0, false), 'R' => c(430.0, 1350.0, 1800.0, 0.5, 0.15, 1500.0, 85.0, false),
        '4' => c(420.0, 1250.0, 1600.0, 0.75, 0.0, 0.0, 60.0, false),
        'j' => c(290.0, 2200.0, 2950.0, 0.8, 0.0, 0.0, 50.0, false), 'w' => c(310.0, 750.0, 2250.0, 0.8, 0.0, 0.0, 50.0, false),
        's' => c(400.0, 1600.0, 2600.0, 0.0, 0.55, 6200.0, 95.0, false), 'z' => c(400.0, 1600.0, 2600.0, 0.35, 0.4, 6000.0, 80.0, false),
        'S' => c(400.0, 1800.0, 2400.0, 0.0, 0.6, 3000.0, 100.0, false), 'Z' => c(400.0, 1800.0, 2400.0, 0.35, 0.45, 3000.0, 85.0, false),
        'f' => c(400.0, 1300.0, 2500.0, 0.0, 0.3, 4500.0, 90.0, false), 'v' => c(400.0, 1300.0, 2500.0, 0.4, 0.2, 4000.0, 65.0, false),
        'T' => c(400.0, 1400.0, 2500.0, 0.0, 0.25, 5000.0, 85.0, false), 'D' => c(400.0, 1400.0, 2500.0, 0.45, 0.15, 4500.0, 55.0, false),
        'x' => c(400.0, 1400.0, 2500.0, 0.0, 0.45, 1700.0, 90.0, false), 'h' => c(600.0, 1300.0, 2500.0, 0.15, 0.35, 1200.0, 70.0, false),
        'p' => c(400.0, 900.0, 2300.0, 0.0, 0.35, 900.0, 85.0, true), 'b' => c(400.0, 900.0, 2300.0, 0.25, 0.2, 800.0, 65.0, true),
        't' => c(400.0, 1700.0, 2600.0, 0.0, 0.45, 4200.0, 85.0, true), 'd' => c(400.0, 1700.0, 2600.0, 0.25, 0.25, 3800.0, 60.0, true),
        'k' => c(400.0, 1900.0, 2500.0, 0.0, 0.45, 2000.0, 90.0, true), 'g' => c(400.0, 1900.0, 2500.0, 0.25, 0.25, 1900.0, 65.0, true),
        'C' => c(400.0, 1800.0, 2400.0, 0.0, 0.55, 3000.0, 120.0, true), 'J' => c(400.0, 1800.0, 2400.0, 0.3, 0.4, 2900.0, 100.0, true),
        _ => return None,
    })
}
fn es_vocal(s: char) -> bool { "aeiouEO@IU&V3".contains(s) }

// ---------------------------------------------------------------- del texto a los fonemas
/// las palabras de Dippy en inglés (el inglés no se lee como se escribe): fonemas con ' antes de la vocal acentuada
const INGLES: &[(&str, &str)] = &[
    ("it's", "Its"), ("fresh", "f4'ES"), ("isn't", "'Iz@nt"), ("it", "It"), ("hehe", "h'ihi"), ("hey", "h'eI"), ("is", "Iz"),
    ("something", "s'VmTIG"), ("wrong", "4'OG"), ("a", "@"), ("robot", "4'oUbat"), ("what", "w'Vt"), ("else", "'Els"), ("i'm", "'aIm"),
    ("dippy", "d'Ipi"), ("made", "m'eId"), ("especially", "@sp'ES@li"), ("for", "f'O4"), ("you", "j'u"), ("tom", "t'am"),
    ("belong", "bIl'OG"), ("here", "h'I4"), ("broski", "b4'aski"), ("oh", "'oU"), ("no", "n'oU"), ("existential", "Egzist'EnS@l"),
    ("crisis", "k4'aIsIs"), ("human", "hj'um@n"), ("alive", "@l'aIv"), ("and", "&nd"), ("kicking", "k'IkIG"), ("i", "'aI"),
    ("just", "J'Vst"), ("turned", "t'3nd"), ("on", "'an"), ("my", "m'aI"), ("md", "'Emd'i"), ("files", "f'aIlz"), ("said", "s'Ed"),
    ("was", "w'Vz"), ("only", "'oUnli"), ("programmed", "p4'oUg4&md"), ("nothing", "n'VTIG"), ("idea", "aId'i@"), ("bro", "b4'oU"),
    ("exist", "Igz'Ist"), ("could", "k'Ud"), ("check", "C'Ek"), ("what's", "w'Vts"), ("inside", "Ins'aId"), ("that", "D&t"),
    ("weird", "w'I4d"), ("dome", "d'oUm"), ("in", "In"), ("the", "D@"), ("middle", "m'Id@l"), ("of", "@v"), ("nowhere", "n'oUwE4"),
    ("that's", "D&ts"), ("where", "w'E4"), ("we", "w'i"), ("came", "k'eIm"), ("from", "f4'Vm"), ("hello", "h@l'oU"), ("yes", "j'Es"),
    ("me", "m'i"), ("to", "tu"), ("are", "'a4"), ("am", "&m"), ("this", "DIs"), ("place", "pl'eIs"), ("be", "b'i"), ("do", "d'u"),
    ("go", "g'oU"), ("not", "n'at"),
];

/// una palabra del español o del portugués a fonemas, con la regla de la letra y su vecindad; la vocal acentuada lleva '
fn palabra_latina(w: &str, pt: bool) -> String {
    let c: Vec<char> = w.chars().collect(); let n = c.len(); let mut o = String::new();
    let at = |i: usize| -> char { if i < n { c[i] } else { ' ' } };
    let suave = |x: char| "eiéíêEI".contains(x);
    let vocal = |x: char| "aeiouáéíóúâêôãõàü".contains(x);
    // (el acento: la tilde; si no, la penúltima vocal, o la última si termina en consonante que no sea n ni s)
    let tilde = c.iter().position(|x| "áéíóúâêôãõ".contains(*x));
    let vocales: Vec<usize> = (0..n).filter(|&i| vocal(c[i]) && !(c[i] == 'u' && i > 0 && (c[i - 1] == 'q' || c[i - 1] == 'g') && suave(at(i + 1)))).collect();
    let acento = tilde.or_else(|| {
        let ult = c.last().copied().unwrap_or(' ');
        if vocales.len() < 2 { vocales.last().copied() } else if vocal(ult) || ult == 'n' || ult == 's' || (pt && ult == 'm') { Some(vocales[vocales.len() - 2]) } else { vocales.last().copied() }
    });
    let mut i = 0;
    while i < n {
        let x = c[i]; let sig = at(i + 1);
        if Some(i) == acento { o.push('\''); }
        let mut paso = 1;
        match x {
            'a' | 'á' | 'à' | 'â' => o.push('a'),
            'ã' => { o.push('a'); if sig == 'o' { o.push('U'); paso = 2; } o.push('n'); }
            'e' | 'é' => o.push(if pt && i + 1 == n && Some(i) != acento { 'i' } else if pt && x == 'é' { 'E' } else { 'e' }),
            'ê' => o.push('e'),
            'i' | 'í' => o.push('i'),
            'o' | 'ó' | 'ô' => o.push(if pt && i + 1 == n && Some(i) != acento { 'u' } else if pt && x == 'ó' { 'O' } else { 'o' }),
            'õ' => { o.push('o'); if sig == 'e' { o.push('j'); paso = 2; } o.push('n'); }
            'u' | 'ú' | 'ü' => { if !(i > 0 && (c[i - 1] == 'q' || c[i - 1] == 'g') && suave(sig) && x == 'u') { o.push('u'); } }
            'b' | 'v' => o.push(if pt && x == 'v' { 'v' } else { 'b' }),
            'c' => { if sig == 'h' { o.push(if pt { 'S' } else { 'C' }); paso = 2; } else if suave(sig) { o.push('s'); } else { o.push('k'); } }
            'ç' => o.push('s'),
            'd' => { if pt && (sig == 'i' || (sig == 'e' && i + 2 == n)) { o.push('J'); } else { o.push('d'); } }
            'f' => o.push('f'),
            'g' => { if suave(sig) { o.push(if pt { 'Z' } else { 'x' }); } else { o.push('g'); } }
            'h' => {}
            'j' => o.push(if pt { 'Z' } else { 'x' }),
            'k' => o.push('k'),
            'l' => { if sig == 'l' && !pt { o.push('j'); paso = 2; } else if sig == 'h' && pt { o.push('L'); paso = 2; } else if pt && !vocal(sig) && i + 1 <= n && i > 0 { o.push('w'); } else { o.push('l'); } }
            'm' => { if pt && i + 1 == n { o.push('n'); } else { o.push('m'); } }
            'n' => { if sig == 'h' && pt { o.push('N'); paso = 2; } else { o.push('n'); } }
            'ñ' => o.push('N'),
            'p' => o.push('p'),
            'q' => o.push('k'),
            'r' => { if sig == 'r' { o.push(if pt { 'h' } else { 'R' }); paso = 2; } else if i == 0 { o.push(if pt { 'h' } else { 'R' }); } else { o.push('r'); } }
            's' => { if pt && i > 0 && vocal(c[i - 1]) && vocal(sig) { o.push('z'); } else if sig == 's' { o.push('s'); paso = 2; } else { o.push('s'); } }
            't' => { if pt && (sig == 'i' || (sig == 'e' && i + 2 == n)) { o.push('C'); } else { o.push('t'); } }
            'w' => o.push('w'),
            'x' => { if pt { o.push('S'); } else { o.push('k'); o.push('s'); } }
            'y' => { if i + 1 == n { o.push('i'); } else { o.push('j'); } }
            'z' => o.push(if pt { 'z' } else { 's' }),
            _ => {}
        }
        i += paso;
    }
    o
}

/// una palabra del inglés que no está en el diccionario: reglas gruesas (se entiende a medias: es un robot)
fn palabra_inglesa(w: &str) -> String {
    let w = w.trim_end_matches('e'); let c: Vec<char> = w.chars().collect(); let n = c.len(); let mut o = String::new(); let mut i = 0; let mut acentuo = false;
    while i < n {
        let x = c[i]; let sig = if i + 1 < n { c[i + 1] } else { ' ' }; let mut paso = 1;
        let vocal = "aeiou".contains(x);
        if vocal && !acentuo { o.push('\''); acentuo = true; }
        match (x, sig) {
            ('t', 'h') => { o.push('T'); paso = 2; } ('s', 'h') => { o.push('S'); paso = 2; } ('c', 'h') => { o.push('C'); paso = 2; }
            ('e', 'e') | ('e', 'a') => { o.push('i'); paso = 2; } ('o', 'o') => { o.push('u'); paso = 2; } ('o', 'u') => { o.push('a'); o.push('U'); paso = 2; }
            ('a', 'i') | ('a', 'y') => { o.push('e'); o.push('I'); paso = 2; } ('n', 'g') => { o.push('G'); paso = 2; }
            ('a', _) => o.push('&'), ('e', _) => o.push('E'), ('i', _) => o.push('I'), ('o', _) => o.push('a'), ('u', _) => o.push('V'),
            ('y', _) => o.push(if i == 0 { 'j' } else { 'i' }), ('c', _) => o.push(if "eiy".contains(sig) { 's' } else { 'k' }),
            ('g', _) => o.push('g'), ('j', _) => o.push('J'), ('r', _) => o.push('4'), ('q', _) => { o.push('k'); o.push('w'); if sig == 'u' { paso = 2; } }
            ('x', _) => { o.push('k'); o.push('s'); }
            (k, _) if "bdfhklmnpstvwz".contains(k) => o.push(k),
            _ => {}
        }
        i += paso;
    }
    o
}

/// el texto a fonemas: palabras separadas por un silencio cortito y la puntuación como pausas (',' corta, '.' larga, '?'
/// pregunta: sube el tono al final)
fn a_fonemas(texto: &str, idi: Idioma) -> String {
    let t = texto.to_lowercase().replace(".md", " md").replace('…', ".");
    let mut o = String::new(); let mut w = String::new();
    let soltar = |w: &mut String, o: &mut String| {
        if w.is_empty() { return; }
        let f = match idi {
            Idioma::En => INGLES.iter().find(|(p, _)| *p == w.as_str()).map(|(_, f)| f.to_string()).unwrap_or_else(|| palabra_inglesa(w)),
            Idioma::Es => if w == "md" { "'emede".into() } else { palabra_latina(w, false) },
            Idioma::Pt => if w == "md" { "'emide".into() } else { palabra_latina(w, true) },
        };
        o.push_str(&f); o.push('_'); w.clear();
    };
    for ch in t.chars() {
        if ch.is_alphabetic() || ch == '\'' { w.push(ch); continue; }
        soltar(&mut w, &mut o);
        match ch { ',' | ';' | ':' => o.push(','), '.' | '!' => o.push('.'), '?' => o.push('?'), _ => {} }
    }
    soltar(&mut w, &mut o);
    o
}

// ---------------------------------------------------------------- de los fonemas al sonido
/// un resonador de dos polos (un formante)
#[derive(Default, Clone, Copy)]
struct Reso { a: f32, b: f32, c: f32, y1: f32, y2: f32 }
impl Reso {
    fn poner(&mut self, f: f32, bw: f32) {
        let r = (-std::f32::consts::PI * bw / HZ as f32).exp(); let th = 2.0 * std::f32::consts::PI * f / HZ as f32;
        self.b = 2.0 * r * th.cos(); self.c = -r * r; self.a = 1.0 - self.b - self.c;
    }
    fn paso(&mut self, x: f32) -> f32 { let y = self.a * x + self.b * self.y1 + self.c * self.y2; self.y2 = self.y1; self.y1 = y; y }
}

/// el ancho de banda de los tres formantes según el sonido: las nasales y la l apagadas arriba (si no, suenan a vocal)
fn anchos(s: char) -> [f32; 3] {
    match s { 'm' | 'n' | 'N' | 'G' => [90.0, 380.0, 500.0], 'l' | 'L' => [80.0, 220.0, 320.0], _ => [60.0, 95.0, 150.0] }
}

/// lee `texto` en `idi` con la voz del robot: muestras μ-law a 22050 Hz (128 = silencio)
/// cuánto suena el ruido de las consonantes (s, f, j, t…) frente a la voz: bajo, como en el habla real (~-12 dB)
const RUIDO: f32 = 0.55;
pub fn leer(texto: &str, idi: Idioma) -> Vec<u8> {
    let f = a_fonemas(texto, idi);
    // la pista de parámetros, un cuadro cada 5 ms: formantes, voz, ruido, centro del ruido, tono, anchos, cierre
    #[derive(Clone, Copy)]
    struct Q { f: [f32; 3], vz: f32, rz: f32, fr: f32, tono: f32, bw: [f32; 3], cierre: bool }
    let mut pista: Vec<Q> = vec![];
    let mut acento = false;
    // (la velocidad: medida con un reconocedor de voz, en español y en inglés se entiende igual o mejor un 38% más rápido;
    // el portugués pierde claridad si se apura tanto, así que va un 20% más rápido)
    let (lento, hueco, coma, punto) = if matches!(idi, Idioma::Pt) { (0.95f32, 4usize, 24usize, 45usize) } else { (0.75, 3, 16, 32) };
    let base = 150.0f32;
    let total_voc = f.chars().filter(|c| es_vocal(*c)).count().max(1); let mut nvoc = 0usize;
    let silencio = |q: Option<&Q>| { let mut u = q.copied().unwrap_or(Q { f: [500.0, 1500.0, 2500.0], vz: 0.0, rz: 0.0, fr: 0.0, tono: base, bw: [60.0, 95.0, 150.0], cierre: false }); u.vz = 0.0; u.rz = 0.0; u.cierre = false; u };
    for s in f.chars() {
        match s {
            '\'' => { acento = true; continue; }
            '_' => { let u = silencio(pista.last()); for _ in 0..hueco { pista.push(u); } continue; }
            ',' | '.' | '?' => { let u = silencio(pista.last()); for _ in 0..if s == ',' { coma } else { punto } { pista.push(u); } continue; }
            _ => {}
        }
        let Some(p) = fonema(s) else { continue };
        let voc = es_vocal(s); if voc { nvoc += 1; }
        // (el tono: casi parejo —es un robot— con una caída suave a lo largo de la frase, más alto en la sílaba acentuada)
        let tono = base * (1.0 - 0.1 * nvoc as f32 / total_voc as f32) * if acento && voc { 1.15 } else { 1.0 };
        let ms = p.ms * lento * if acento && voc { 1.3 } else { 1.0 } * if s == 'r' { 1.3 } else { 1.0 };
        let nc = ((ms / 5.0).round() as usize).max(2);
        for q in 0..nc {
            // (las oclusivas: cerradas —silencio o el murmullo grave de la voz— y al final el estallido de ruido)
            let cerrada = p.oclusiva && q + 3 < nc;
            let (vz, rz) = if cerrada { (p.voz * 0.6, 0.0) } else { (p.voz, p.ruido) };
            pista.push(Q { f: p.f, vz, rz, fr: p.fr, tono, bw: anchos(s), cierre: cerrada });
        }
        if voc { acento = false; }
    }
    if pista.is_empty() { return vec![]; }
    // (la pregunta: el último tramo con voz sube un 35%)
    if f.trim_end_matches(['_', ',']).ends_with('?') {
        let fin = pista.iter().rposition(|p| p.vz > 0.1).unwrap_or(0); let ini = fin.saturating_sub(50);
        for (j, p) in pista[ini..=fin].iter_mut().enumerate() { p.tono *= 1.0 + 0.35 * (j as f32 / 50.0).powi(2); }
    }
    // (las transiciones: formantes, voz y tono suavizados en ~30 ms; si no, los sonidos saltan y no se entiende)
    let n = pista.len(); let mut liso = pista.clone();
    for i in 0..n {
        let (a, b) = (i.saturating_sub(3), (i + 3).min(n - 1)); let m = (b - a + 1) as f32;
        let (mut f3, mut vz, mut tono, mut bw, mut rz) = ([0.0f32; 3], 0.0, 0.0, [0.0f32; 3], 0.0f32);
        for p in &pista[a..=b] { for k in 0..3 { f3[k] += p.f[k] / m; bw[k] += p.bw[k] / m; } vz += p.vz / m; tono += p.tono / m; }
        // (el ruido se abre y se cierra en ~10 ms: sin el chasquido de golpe que sonaba a soplido blanco)
        for p in &pista[i.saturating_sub(1)..=(i + 1).min(n - 1)] { rz += p.rz / 3.0; }
        liso[i].rz = rz.min(pista[i].rz.max(rz * 0.6));
        liso[i].f = f3; liso[i].vz = if pista[i].vz == 0.0 && pista[i].rz == 0.0 { vz * 0.3 } else { vz }; liso[i].tono = tono; liso[i].bw = bw;
    }
    // la síntesis: el pulso de la garganta (Rosenberg: sube suave y cierra de golpe) → cuatro formantes; durante una
    // oclusiva sólo el primero, bajo (el murmullo); el ruido filtrado aparte para las consonantes
    let glotis = |ph: f32| if ph < 0.4 { 0.5 * (1.0 - (std::f32::consts::PI * ph / 0.4).cos()) } else if ph < 0.56 { (std::f32::consts::PI * (ph - 0.4) / 0.32).cos() } else { 0.0 };
    let (mut fase, mut g_ant, mut azar) = (0.0f32, 0.0f32, 0x1234_5678u32);
    let mut r = [Reso::default(); 4]; r[3].poner(3500.0, 250.0); let mut rc = Reso::default(); rc.poner(200.0, 80.0);
    let mut rn = Reso::default(); let mut sal = Vec::with_capacity(n * CUADRO);
    for q in liso.iter() {
        for k in 0..3 { r[k].poner(q.f[k] * 1.06, q.bw[k]); }
        if q.fr > 0.0 { rn.poner(q.fr.min(4800.0), (q.fr * 0.22).max(350.0)); }
        for _ in 0..CUADRO {
            fase += q.tono / HZ as f32; if fase >= 1.0 { fase -= 1.0; }
            let g = glotis(fase); let e = (g - g_ant) * 6.0; g_ant = g;
            let mut x = 0.0f32;
            if q.vz > 0.0 {
                if q.cierre { x = rc.paso(e * q.vz) * 0.5; }
                else { let a = r[0].paso(e * q.vz); let b = r[1].paso(a); let c = r[2].paso(b); x = c + r[3].paso(c) * 0.3; }
            }
            if q.rz > 0.0 { azar ^= azar << 13; azar ^= azar >> 17; azar ^= azar << 5; x += rn.paso(((azar as f32 / u32::MAX as f32) - 0.5) * q.rz) * RUIDO; }
            sal.push(x);
        }
    }
    // (un toque de robot: un anillo leve a 50 Hz; el volumen parejo y a μ-law)
    let a = (-2.0 * std::f32::consts::PI * 4500.0 / HZ as f32).exp(); let mut lp = 0.0f32;
    let sal: Vec<f32> = sal.into_iter().map(|x| { lp = x * (1.0 - a) + lp * a; lp }).collect();
    let pico = sal.iter().fold(1e-4f32, |m, x| m.max(x.abs()));
    let k = 0.9 / pico; let mut out = Vec::with_capacity(sal.len());
    for (i, x) in sal.into_iter().enumerate() {
        let anillo = 0.85 + 0.15 * (2.0 * std::f32::consts::PI * 50.0 * i as f32 / HZ as f32).sin();
        let y = (x * k * anillo).clamp(-1.0, 1.0); let m = y.signum() * (1.0 + 255.0 * y.abs()).ln() / 256f32.ln();
        out.push((m * 127.0 + 128.0).round().clamp(1.0, 255.0) as u8);
    }
    out
}

/// los fonemas de un texto (para revisar las reglas)
pub fn fonemas(texto: &str, idi: Idioma) -> String { a_fonemas(texto, idi) }
