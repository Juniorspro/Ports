// Prueba sin pantalla: con dos dedos en botones de acción, ¿los dos mueven la cámara?
use jxjuego::paquete::Paquete;
use jxmod::comun::{pos_boton, Boton, Juego};
use std::path::Path;

fn main() {
    let www = std::env::var("JXM_WWW").unwrap_or("/tmp/claude-0/jxm/www_todo".into());
    let datos = std::env::temp_dir().join("jxm_toques"); let _ = std::fs::create_dir_all(datos.join("importar"));
    let mut j = Juego::nuevo(Paquete::abrir(Path::new(&www)), None, None, Some(datos));
    j.poner_mapa("FlatGrass");
    let (w, h) = (2400.0f32, 1080.0f32);
    let bs = [Boton::Disparo, Boton::Disparo2, Boton::Saltar, Boton::Agachar, Boton::Recargar, Boton::Usar];
    for &b in &bs { let (x, y) = pos_boton(w, h, b); println!("{b:?} en ({x:.0},{y:.0})"); }
    let mover = |j: &mut Juego, ids: &[(i32, f32, f32)], pasos: usize| -> f32 {
        let y0 = j.jug.yaw;
        for k in 1..=pasos { for &(id, x, y) in ids { j.dedo_mueve(id, x - 8.0 * k as f32, y, h); } }
        (j.jug.yaw - y0).to_degrees()
    };
    for (i, &a) in bs.iter().enumerate() { for &b in &bs[i + 1..] {
        let (ax, ay) = pos_boton(w, h, a); let (bx, by) = pos_boton(w, h, b);
        j.dedo_abajo(1, ax, ay, w, h); j.dedo_abajo(2, bx, by, w, h);
        let g1 = mover(&mut j, &[(1, ax, ay)], 10);
        let g2 = mover(&mut j, &[(2, bx, by)], 10);
        j.dedo_arriba_en(1, w, h); j.dedo_arriba_en(2, w, h);
        // (un dedo en un botón y el otro en la parte vacía de la derecha)
        j.dedo_abajo(1, ax, ay, w, h); j.dedo_abajo(3, w * 0.6, h * 0.4, w, h);
        let g3 = mover(&mut j, &[(3, w * 0.6, h * 0.4)], 10);
        j.dedo_arriba_en(1, w, h); j.dedo_arriba_en(3, w, h);
        println!("{a:?}+{b:?}: mueve el 1.º {g1:.1}°, el 2.º {g2:.1}°, vacío con {a:?} apretado {g3:.1}°");
    } }
}
