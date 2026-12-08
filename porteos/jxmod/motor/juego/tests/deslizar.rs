//! El deslizamiento como en los shooters: con el botón de agacharse corriendo, saltar sin demora, volver a deslizarse al
//! tocar el piso (encadenado, sin acelerar sin fin), con la mira, y cuerpo a tierra de costado o de espalda.
use jxjuego::jugador::{Entrada, Jugador};
use jxjuego::mundo::Mundo;

const DT: f32 = 1.0 / 120.0;
fn cuadro(a: [f64; 3], b: [f64; 3], c: [f64; 3], d: [f64; 3]) -> Vec<f32> { [a, b, c, a, c, d].iter().flat_map(|p| p.iter().map(|x| *x as f32)).collect() }
fn piso() -> Mundo { let l = 400.0; Mundo::nuevo(cuadro([-l, 0.0, -l], [-l, 0.0, l], [l, 0.0, l], [l, 0.0, -l]), vec![], 1.0) }
fn hv(j: &Jugador) -> f32 { (j.vel[0] * j.vel[0] + j.vel[2] * j.vel[2]).sqrt() }
fn correr() -> Entrada { Entrada { y: 1.0, correr: true, ..Default::default() } }

fn parado(m: &Mundo) -> Jugador { let mut j = Jugador::nuevo(); j.aparecer(m, [0.0, 1.0, 0.0], Some(0.0)); for _ in 0..120 { j.paso(m, DT, &Entrada::default()); } j }

#[test]
fn deslizar_con_agacharse_y_encadenar() {
    let m = piso(); let mut j = parado(&m);
    for _ in 0..120 { j.paso(&m, DT, &correr()); }
    let h0 = hv(&j); assert!(j.suelo);
    // agacharse corriendo: se desliza en ese mismo paso
    let mut e = correr(); e.agachar = true; j.paso(&m, DT, &e);
    println!("corriendo {h0:.2} m/s → agachado: desliz {:.2} s a {:.2} m/s", j.desliz, hv(&j)); assert!(j.desliz > 0.0, "no se deslizó con agacharse");
    for _ in 0..20 { j.paso(&m, DT, &e); }
    let mut max = hv(&j); let mut esperas = vec![]; let mut encadenados = 0;
    for vuelta in 0..6 {
        // saltar deslizándose: sube en el mismo paso
        let mut s = e; s.saltar = true; j.paso(&m, DT, &s);
        assert!(j.vel[1] > 1.0, "vuelta {vuelta}: el salto no salió al instante (vy {:.2})", j.vel[1]);
        // en el aire, con agacharse apretado (soltando saltar): al tocar el piso, se desliza solo
        let mut n = 0; while !j.suelo && n < 400 { j.paso(&m, DT, &e); n += 1; max = max.max(hv(&j)); }
        let mut k = 0; while j.desliz <= 0.0 && k < 60 { j.paso(&m, DT, &e); k += 1; }
        esperas.push(k); if j.desliz > 0.0 { encadenados += 1; }
        for _ in 0..10 { j.paso(&m, DT, &e); max = max.max(hv(&j)); }
    }
    println!("encadenados {encadenados}/6 · pasos entre aterrizar y deslizar {esperas:?} · velocidad máxima {max:.2} m/s");
    assert_eq!(encadenados, 6); assert!(esperas.iter().all(|&k| k <= 1)); assert!(max <= 13.2, "se acelera sin fin: {max}");
}

#[test]
fn deslizar_con_la_mira() {
    let m = piso(); let mut j = parado(&m);
    for _ in 0..120 { j.paso(&m, DT, &correr()); }
    let mut e = correr(); e.agachar = true; j.paso(&m, DT, &e); assert!(j.desliz > 0.0);
    // apuntando (camina más lento) y se suelta y vuelve a apretar agacharse cuando termina: se desliza otra vez
    let mut a = Entrada { y: 1.0, apunta: true, agachar: true, ..Default::default() };
    let mut n = 0; while j.desliz > 0.0 && n < 400 { j.paso(&m, DT, &a); n += 1; }
    a.agachar = false; j.paso(&m, DT, &a); let h = hv(&j); a.agachar = true; j.paso(&m, DT, &a);
    println!("con la mira: terminó a {h:.2} m/s → agacharse otra vez: desliz {:.2} s", j.desliz); assert!(j.desliz > 0.0, "con la mira no se volvió a deslizar");
}

#[test]
fn cuerpo_a_tierra_de_cada_lado() {
    let m = piso();
    for (nom, x, y, lado) in [("adelante", 0.0f32, 1.0f32, 0u8), ("atrás", 0.0, -1.0, 1), ("izquierda", -1.0, 0.0, 2), ("derecha", 1.0, 0.0, 3)] {
        let mut j = parado(&m); let mov = Entrada { x, y, correr: true, ..Default::default() };
        for _ in 0..90 { j.paso(&m, DT, &mov); }
        let mut t = mov; t.tumbado = true; for _ in 0..120 { j.paso(&m, DT, &t); }
        println!("cuerpo a tierra yendo {nom}: lado {} (tumb_k {:.2})", j.tumb_lado, j.tumb_k);
        assert_eq!(j.tumb_lado, lado, "yendo {nom}"); assert!(j.tumbado);
    }
}
