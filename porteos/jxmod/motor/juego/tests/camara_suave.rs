//! La cámara no avanza a saltos: el jugador se mueve en pasos fijos de 1/120 s y los cuadros caen donde caen (60, 90 Hz,
//! con variaciones como en el celular). Los ojos se dibujan entre el paso anterior y el último (`pos_vista`).
use jxjuego::jugador::{Entrada, Jugador};
use jxjuego::mundo::Mundo;

const PASO: f32 = 1.0 / 120.0;
fn cuadro(a: [f64; 3], b: [f64; 3], c: [f64; 3], d: [f64; 3]) -> Vec<f32> { [a, b, c, a, c, d].iter().flat_map(|p| p.iter().map(|x| *x as f32)).collect() }
fn piso() -> Mundo { let l = 400.0; Mundo::nuevo(cuadro([-l, 0.0, -l], [-l, 0.0, l], [l, 0.0, l], [l, 0.0, -l]), vec![], 1.0) }

/// cuánto se aparta (en mm) la cámara de una recta en el tiempo, caminando derecho a velocidad pareja: lo que se ve temblar
fn temblor(hz: f32, var: f32, interpolar: bool) -> f32 {
    let m = piso(); let mut j = Jugador::nuevo(); j.aparecer(&m, [0.0, 1.0, 0.0], Some(0.0));
    let e = Entrada { y: 1.0, correr: true, ..Default::default() };
    let (mut acum, mut t, mut semilla) = (0.0f32, 0.0f32, 7u32); let mut pts = vec![];
    for i in 0..900 {
        semilla = semilla.wrapping_mul(1664525).wrapping_add(1013904223); let r = (semilla >> 8) as f32 / (1u32 << 24) as f32;
        let dt = (1.0 / hz) * (1.0 + var * (r * 2.0 - 1.0)); t += dt;
        acum += dt; while acum >= PASO { j.pos_ant = j.pos; j.paso(&m, PASO, &e); acum -= PASO; }
        j.interp = if interpolar { acum / PASO } else { 1.0 };
        let p = j.pos_vista(); let x = (p[0] * p[0] + p[2] * p[2]).sqrt();
        if i > 300 { pts.push((t, x)); }
    }
    let n = pts.len() as f32; let (mt, mx) = (pts.iter().map(|p| p.0).sum::<f32>() / n, pts.iter().map(|p| p.1).sum::<f32>() / n);
    let b = pts.iter().map(|p| (p.0 - mt) * (p.1 - mx)).sum::<f32>() / pts.iter().map(|p| (p.0 - mt).powi(2)).sum::<f32>();
    pts.iter().map(|p| (p.1 - (mx + b * (p.0 - mt))).abs()).fold(0.0, f32::max) * 1000.0
}

#[test]
fn camara_sin_saltos() {
    for (hz, var) in [(60.0, 0.0), (60.0, 0.25), (90.0, 0.0), (90.0, 0.25), (144.0, 0.2), (45.0, 0.3)] {
        let (antes, ahora) = (temblor(hz, var, false), temblor(hz, var, true));
        println!("{hz} Hz ±{:.0} %: salto máx. antes {antes:.1} mm, ahora {ahora:.2} mm", var * 100.0);
        assert!(ahora < 2.5 && ahora < antes.max(1.0), "{hz} Hz: la cámara todavía salta {ahora:.2} mm");
    }
}
