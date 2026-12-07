//! Los carteles del juego: los avisos (lo que se eligió, lo que se bajó, los errores, los regalos…), el de la zona del lobby,
//! los de los mods y los del JBuddy. Las piezas (activos/carteles) se hicieron con Rezona AI en el estilo que pidió el dueño
//! —un marco brillante con su ícono grande a la izquierda (campana, ¡!, regalo, lista, tilde, peligro, corona, estrella,
//! globito, mapa, pieza de rompecabezas y patita), el panel oscuro para el texto y el destello a la derecha— y se estiran por
//! el medio para que entre lo que dicen. Cada aviso elige el suyo por lo que dice. Aparecen con un «pop» (crecen pasándose
//! un poco y vuelven) y se van subiendo y apagándose. Mientras la pieza no está subida se dibuja el aviso de siempre.
use jxjuego::texto::Letras;
use std::cell::RefCell;

/// (nombre, PNG, ancho/alto, [x0, x1, y0, y1]: el panel del texto, en fracciones de la pieza)
pub const CARTELES: [(&str, &[u8], f32, [f32; 4]); 12] = [
    ("info", include_bytes!("../activos/carteles/info.webp"), 2.882, [0.239, 0.931, 0.300, 0.774]),
    ("alerta", include_bytes!("../activos/carteles/alerta.webp"), 2.798, [0.232, 0.916, 0.251, 0.765]),
    ("regalo", include_bytes!("../activos/carteles/regalo.webp"), 2.736, [0.269, 0.922, 0.251, 0.718]),
    ("mision", include_bytes!("../activos/carteles/mision.webp"), 2.421, [0.329, 0.923, 0.231, 0.771]),
    ("exito", include_bytes!("../activos/carteles/exito.webp"), 3.210, [0.266, 0.950, 0.255, 0.757]),
    ("error", include_bytes!("../activos/carteles/error.webp"), 2.825, [0.239, 0.933, 0.270, 0.770]),
    ("logro", include_bytes!("../activos/carteles/logro.webp"), 3.864, [0.238, 0.946, 0.212, 0.769]),
    ("nuevo", include_bytes!("../activos/carteles/nuevo.webp"), 2.943, [0.260, 0.948, 0.261, 0.782]),
    ("chat", include_bytes!("../activos/carteles/chat.webp"), 2.731, [0.220, 0.924, 0.304, 0.792]),
    ("zona", include_bytes!("../activos/carteles/zona.webp"), 2.680, [0.306, 0.938, 0.259, 0.741]),
    ("mod", include_bytes!("../activos/carteles/mod.webp"), 2.972, [0.289, 0.943, 0.227, 0.787]),
    ("jbuddy", include_bytes!("../activos/carteles/jbuddy.webp"), 3.304, [0.258, 0.938, 0.227, 0.820]),
];

thread_local! {
    static SUBIDOS: RefCell<Vec<(&'static str, i64)>> = const { RefCell::new(vec![]) };
    static COLA: RefCell<Vec<(i64, Vec<f32>)>> = const { RefCell::new(vec![]) };
}
pub fn bytes(n: &str) -> Option<&'static [u8]> { CARTELES.iter().find(|c| c.0 == n).map(|c| c.1) }
/// (el juego, cada cuadro) las piezas ya subidas: (nombre, textura)
pub fn poner_subidos(v: Vec<(&'static str, i64)>) { SUBIDOS.with(|s| *s.borrow_mut() = v); }
pub fn tex(n: &str) -> Option<i64> { SUBIDOS.with(|s| s.borrow().iter().find(|p| p.0 == n).map(|p| p.1)) }
/// (al final del HUD) lo dibujado en este cuadro: la pieza de cada cartel y su texto encima, en orden
pub fn tandas() -> Vec<(i64, Vec<f32>)> { COLA.with(|c| std::mem::take(&mut *c.borrow_mut())) }

/// qué cartel le toca a un aviso por lo que dice
pub fn tipo_de(t: &str) -> &'static str {
    let s = t.to_lowercase();
    let hay = |l: &[&str]| l.iter().any(|w| s.contains(w));
    if hay(&["error", "no se pudo", "falló", "fallo", "sin conexión", "roto", "rota", "no existe", "no anda", "no hay lugar", "no se encontr", "salió mal", "sin espacio", "perdiste", "moriste"]) { "error" }
    else if hay(&["regalo", "premio", "te trajo"]) { "regalo" }
    else if hay(&["jbuddy", "mascota", "batalla"]) { "jbuddy" }
    else if hay(&["misión", "mision", "tarea"]) { "mision" }
    else if hay(&["ganó", "ganaste", "ganador", "récord", "ranking", "trofeo", "subiste", "campeón", "campeon", "nivel ", "+oro", " oro"]) { "logro" }
    else if hay(&["novedad", "actualiz", "versión nueva", "nueva versión", "¡nuevo", "¡nueva"]) { "nuevo" }
    else if s.starts_with("mod") || hay(&["mods", " mod ", " mod:", "addon", "workshop", "lua", "swep", "nextbot"]) { "mod" }
    else if hay(&["mensaje", "chat", "escribió", "dice:", "te habló"]) { "chat" }
    else if hay(&["listo", "guardad", "cargad", "instalad", "bajad", "activad", "conectad", "copiad", "entraste", "te uniste", "se unió", "desbloque", "comprad", "ya está", "✓"]) { "exito" }
    else if hay(&["cuidado", "atención", "no podés", "tenés que", "primero", "esperá", "lleno", "llena", "¡"]) { "alerta" }
    else { "info" }
}

/// un rectángulo (x, y, w, h) con la franja [u0, u1] de la pieza
fn quad(q: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, u0: f32, u1: f32, c: [f32; 4]) {
    if w <= 0.01 { return; }
    let ps = [(x, y, u0, 0.0), (x + w, y, u1, 0.0), (x + w, y + h, u1, 1.0), (x, y + h, u0, 1.0)];
    for i in [0, 1, 2, 0, 2, 3] { let (a, b, cu, cv) = ps[i]; q.extend_from_slice(&[a, b, cu, cv, c[0], c[1], c[2], c[3]]); }
}
/// el texto blanco con el borde de tinta y la sombra corrida (como los títulos del lobby), centrado en cx
fn con_borde(l: &Letras, u: &mut Vec<f32>, cx: f32, y: f32, tam: f32, col: [f32; 4], s: &str) {
    let x = cx - l.ancho(tam, s) / 2.0; let o = (tam * 0.07).max(1.0); let osc = [0.02, 0.03, 0.1, col[3]];
    l.texto(u, x + o * 0.6, y + o * 2.0, tam, [0.0, 0.0, 0.05, 0.5 * col[3]], s);
    for (dx, dy) in [(-1.0f32, 0.0f32), (1.0, 0.0), (0.0, -1.0), (0.0, 1.0), (-0.7, -0.7), (0.7, -0.7), (-0.7, 0.7), (0.7, 0.7)] { l.texto(u, x + dx * o, y + dy * o, tam, osc, s); }
    l.texto(u, x, y, tam, col, s);
}

/// la escala del «pop» al aparecer (t: segundos desde que apareció): crece de 0.6 pasándose a 1.08 y vuelve a 1
pub fn pop(t: f32) -> f32 {
    if t >= 0.42 { return 1.0; }
    let k = (t / 0.42).clamp(0.0, 1.0); let c = 1.70158 * 1.3;
    0.6 + 0.4 * (1.0 + (c + 1.0) * (k - 1.0).powi(3) + c * (k - 1.0).powi(2))
}

/// cómo se ve un aviso de `dura` segundos a los `t`: (opacidad, escala, cuánto se corrió para arriba en altos de cartel)
pub fn vida(t: f32, dura: f32) -> (f32, f32, f32) {
    let a = (t / 0.12).min(1.0) * ((dura - t) / 0.35).clamp(0.0, 1.0);
    let sube = if t > dura - 0.35 { (t - (dura - 0.35)) / 0.35 * 0.35 } else { 0.0 };
    (a, pop(t), sube)
}

/// el cartel `n` con sus renglones ((texto, alto en fracción del panel, color)), centrado en `cx` con el medio en `cy` y alto
/// `h` (por `esc`, que lo agranda desde el medio), sin pasarse de `ancho_max`; `a` es la opacidad. Queda en la cola de este
/// cuadro. Devuelve false si la pieza todavía no se subió (el que llama dibuja lo de antes)
pub fn dibujar(l: &Letras, n: &str, cx: f32, cy: f32, h: f32, ancho_max: f32, lineas: &[(&str, f32, [f32; 4])], a: f32, esc: f32) -> bool {
    // (minimalista, como una notificación: una tarjeta oscura chica, esquinas apenas redondeadas, una franja fina del color
    // del tipo a la izquierda y el texto parejo, sin contorno; nada de arte, ni íconos grandes, ni rebote exagerado)
    if a <= 0.01 { return true; }
    let h = h * 0.5 * (0.96 + 0.04 * esc.min(1.1)); let pad = h * 0.34; let barra = (h * 0.06).max(2.0); let r = (h * 0.1).clamp(2.0, 6.0);
    let max_txt = (ancho_max * 0.8 - pad * 2.0 - barra).max(h);
    let tams: Vec<f32> = lineas.iter().enumerate().map(|(i, (s, k, _))| { let mut tm = h * (k * 0.95).clamp(0.3, 0.62) * if i == 0 { 1.0 } else { 0.9 }; while tm > 4.0 && l.ancho(tm, s) > max_txt { tm *= 0.93; } tm }).collect();
    let txt_w = lineas.iter().zip(&tams).map(|((s, ..), tm)| l.ancho(*tm, s)).fold(0.0f32, f32::max);
    let alto_txt: f32 = tams.iter().map(|t| t * 1.2).sum::<f32>() - tams.last().map(|t| t * 0.2).unwrap_or(0.0);
    let ico = (hh_de(alto_txt, pad) * 0.5).min(h * 0.62); let hueco = ico + pad * 0.7;
    let (w, hh) = (txt_w + pad * 2.0 + barra + hueco, alto_txt + pad * 1.3); let (x, y) = (cx - w / 2.0, cy - hh / 2.0);
    let ac = acento(n); let mut u = vec![];
    // (skill «disenador-ui»: el marco de vidrio Frutiger Aero del kit, con la franja del color adentro del bisel)
    use crate::comun::adornos::kit; let _ = r;
    kit::panel(l, &mut u, [x, y, w, hh], a); let bz = (hh.min(w) * 0.03).clamp(4.0, 12.0);
    l.caja(&mut u, x + bz + 3.0, y + bz + 3.0, barra, hh - bz * 2.0 - 6.0, barra * 0.5, [ac[0], ac[1], ac[2], a]);
    let mut ty = y + (hh - alto_txt) / 2.0; let tx = x + barra + pad + hueco;
    // (el ícono del tipo, del color de la franja: va después del fondo, si no lo tapa)
    let mut ico_q: Vec<f32> = vec![];
    if let Some(uv) = crate::comun::hud_web::uv(icono(n)) { let (ix, iy) = (x + barra + pad * 0.9, y + (hh - ico) / 2.0); let c = [ac[0], ac[1], ac[2], a]; let mut q = vec![];
        let ps = [(ix, iy, uv[0], uv[1]), (ix + ico, iy, uv[2], uv[1]), (ix + ico, iy + ico, uv[2], uv[3]), (ix, iy + ico, uv[0], uv[3])];
        for i in [0, 1, 2, 0, 2, 3] { let (px, py, pu, pv) = ps[i]; q.extend_from_slice(&[px, py, pu, pv, c[0], c[1], c[2], c[3]]); }
        ico_q = q; }
    for (i, ((s, _, col), tm)) in lineas.iter().zip(&tams).enumerate() {
        let c = if i == 0 { [1.0, 1.0, 1.0, a] } else { kit::c(kit::TXT2, col[3] * a) }; kit::texto(l, &mut u, tx, ty, *tm, c, s); ty += tm * 1.2; }
    // (skill «disenador-ui»: cada tipo de aviso con su detalle propio, chico y plano)
    {   use crate::comun::inventos as iv; let t = kit::reloj(); let (x1, y1) = (x + w, y + hh); let k = hh * 0.22;
        match n {
            "regalo" => { let (bx, by) = (x1 - k * 1.4, y + 2.0); let c = kit::c(kit::ROSA, a); l.tri(&mut u, [(bx, by), (bx - k, by - k * 0.8), (bx - k, by + k * 0.8)], [c; 3]); l.tri(&mut u, [(bx, by), (bx + k, by - k * 0.8), (bx + k, by + k * 0.8)], [c; 3]); l.disco(&mut u, bx, by, k * 0.32, [1.0, 1.0, 1.0, a]); }
            "logro" | "exito" => { let (sx, sy) = (x1 - k * 1.6, y + hh / 2.0); iv::estrella(l, &mut u, sx, sy, 8, k * 1.1, k * 0.55, t * 0.8, kit::c(if n == "logro" { kit::ORO } else { kit::VERDE }, 0.35 * a)); iv::estrella(l, &mut u, sx, sy, 5, k * 0.6, k * 0.25, 0.0, kit::c(if n == "logro" { kit::ORO } else { kit::VERDE }, a)); }
            "alerta" => { let n2 = ((w - 8.0) / (k * 0.9)) as i32; for i in 0..n2 { let xx = x + 4.0 + i as f32 * k * 0.9; if i % 2 == 0 { l.tri(&mut u, [(xx, y1 - 3.0), (xx + k * 0.45, y1 - 3.0 - k * 0.4), (xx + k * 0.9, y1 - 3.0)], [kit::c(kit::ORO, 0.8 * a); 3]); } } }
            "chat" => { let c = kit::c(kit::VIDRIO, 0.62 * a); l.tri(&mut u, [(x + k * 1.2, y1 - 1.0), (x + k * 2.4, y1 - 1.0), (x + k * 0.9, y1 + k * 0.9)], [c; 3]); }
            "nuevo" => { let s = "NUEVO"; let th = k * 0.9; let pw = l.ancho(th, s) + th; let d0 = u.len(); l.caja(&mut u, x - pw * 0.25, y - th * 0.6, pw, th * 1.3, th * 0.4, kit::c(kit::AGUA, a)); l.texto(&mut u, x - pw * 0.25 + th * 0.5, y - th * 0.45, th, [0.03, 0.08, 0.15, a], s); kit::girar(&mut u, d0, x, y, -0.18, 1.0); }
            "jbuddy" => { iv::corazon(l, &mut u, x1 - k * 1.5, y + hh / 2.0, k * 0.55 * (1.0 + 0.1 * (t * 6.0).sin().max(0.0)), kit::c(kit::ROSA, a)); }
            "mod" => { iv::estrella(l, &mut u, x1 - k * 1.5, y + hh / 2.0, 8, k * 0.7, k * 0.5, t * 0.5, kit::c(kit::VIOLETA, a)); l.disco(&mut u, x1 - k * 1.5, y + hh / 2.0, k * 0.28, kit::c(kit::VIDRIO, a)); }
            "mision" => { let (bx, by) = (x1 - k * 2.0, y + hh / 2.0 - k * 0.5); l.caja(&mut u, bx - 1.0, by - 1.0, k + 2.0, k + 2.0, 3.0, kit::c([0.7, 0.6, 1.0], a)); l.caja(&mut u, bx, by, k, k, 2.5, kit::c(kit::VIDRIO, a)); }
            "error" => { let sacude = ((esc - 1.0).max(0.0) * 60.0).min(6.0) * (t * 70.0).sin(); for v in u.chunks_mut(8) { v[0] += sacude; } }
            _ => {}
        }
    }
    COLA.with(|cl| cl.borrow_mut().push((jxmotor::gpu::TEX_LETRAS, u)));
    if !ico_q.is_empty() { COLA.with(|cl| cl.borrow_mut().push((crate::comun::hud_web::TEX_HUD, ico_q))); }
    true
}
fn hh_de(alto_txt: f32, pad: f32) -> f32 { alto_txt + pad * 1.3 }
/// el ícono de cada tipo de aviso (del atlas del HUD)
fn icono(n: &str) -> &'static str {
    match n { "error" => "av_error", "alerta" => "av_alerta", "exito" => "av_ok", "logro" | "jbuddy" | "nuevo" => "av_estrella", "regalo" => "av_regalo", "chat" => "av_chat", "zona" => "av_lugar", _ => "av_info" }
}
/// el color de la franja de cada tipo de aviso
fn acento(n: &str) -> [f32; 3] {
    match n { "error" => [0.94, 0.33, 0.33], "alerta" => [0.98, 0.72, 0.24], "exito" => [0.35, 0.82, 0.48], "logro" => [0.98, 0.8, 0.3], "regalo" => [0.95, 0.45, 0.62],
        "jbuddy" => [0.96, 0.5, 0.78], "mision" => [0.62, 0.5, 0.98], "nuevo" => [0.3, 0.8, 0.95], "chat" => [0.55, 0.72, 0.98], "zona" => [0.32, 0.82, 0.78], "mod" => [0.7, 0.55, 0.95], _ => [0.4, 0.66, 0.98] }
}

/// un aviso común (lo que se manda con `avisar`): su cartel según lo que dice, en uno o dos renglones, centrado en `cx` a la
/// altura `cy`; `t`: segundos desde que apareció, `dura`: cuánto se ve
pub fn aviso(l: &Letras, txt: &str, cx: f32, cy: f32, h: f32, ancho_max: f32, t: f32, dura: f32) -> bool {
    let (a, esc, sube) = vida(t, dura); let n = tipo_de(txt); let bl = [1.0, 1.0, 1.0, 1.0];
    // (largo: en dos renglones, cortado en el espacio más cerca del medio)
    let max1 = ancho_max * 0.62; let ref_t = h * 0.5 * 0.42;
    if l.ancho(ref_t, txt) > max1 && txt.contains(' ') {
        let m = txt.len() / 2; let cortes: Vec<usize> = txt.char_indices().filter(|(_, c)| *c == ' ').map(|(i, _)| i).collect();
        let k = *cortes.iter().min_by_key(|i| (**i as i64 - m as i64).abs()).unwrap_or(&m);
        let (a1, a2) = (txt[..k].trim(), txt[k..].trim());
        return dibujar(l, n, cx, cy - sube * h, h * 1.12, ancho_max, &[(a1, 0.39, bl), (a2, 0.39, bl)], a, esc);
    }
    dibujar(l, n, cx, cy - sube * h, h, ancho_max, &[(txt, 0.56, bl)], a, esc)
}

/// el mismo aviso en el menú (con el pincel del menú y sus letras): false si la pieza todavía no está
pub fn aviso_pincel(p: &mut crate::pincel::Pincel, txt: &str, cx: f32, cy: f32, h: f32, ancho_max: f32, t: f32, dura: f32) -> bool {
    use crate::pincel::Cara;
    let n = tipo_de(txt); let Some(tx) = tex(n) else { return false };
    let Some(&(_, _, asp, pp)) = CARTELES.iter().find(|c| c.0 == n) else { return false };
    let (a, esc, sube) = vida(t, dura); if a <= 0.01 { return true; }
    let h = h * esc; let nat = asp * h; let (izq, der) = (pp[0] * nat, (1.0 - pp[1]) * nat); let alto_p = (pp[3] - pp[2]) * h;
    let max_txt = (ancho_max * esc - izq - der - h * 0.3).max(h);
    let mut tam = alto_p * 0.42; let mut rs = p.at.renglones(Cara::S7, tam, 0.0, txt, max_txt);
    if rs.len() > 1 { tam = alto_p * 0.33; rs = p.at.renglones(Cara::S7, tam, 0.0, txt, max_txt); }
    while rs.len() > 2 && tam > 6.0 { tam *= 0.9; rs = p.at.renglones(Cara::S7, tam, 0.0, txt, max_txt); }
    let txt_w = rs.iter().map(|r| p.at.ancho(Cara::S7, tam, 0.0, r)).fold(0.0f32, f32::max);
    let pw = (txt_w + h * 0.36).max((pp[1] - pp[0]) * nat * 0.5); let w = izq + pw + der; let x = cx - w / 2.0; let y = cy - sube * h - h / 2.0;
    let (ul, ur) = (pp[0] + 0.04, pp[1] - 0.15); let (wl, wr) = (ul * nat, (1.0 - ur) * nat); let wm = (w - wl - wr).max(0.0);
    let c = [1.0, 1.0, 1.0, a];
    for (x0, ww, u0, u1) in [(x, wl, 0.0, ul), (x + wl, wm, ul, ur), (x + wl + wm, wr, ur, 1.0)] {
        if ww > 0.01 { p.quad(tx, [[x0, y], [x0 + ww, y], [x0 + ww, y + h], [x0, y + h]], [[u0, 0.0], [u1, 0.0], [u1, 1.0], [u0, 1.0]], [c; 4]); }
    }
    let lh = tam * 1.22; let tcx = x + izq + pw / 2.0; let tcy = y + (pp[2] + pp[3]) / 2.0 * h; let y0 = tcy - lh * rs.len() as f32 / 2.0;
    for (i, r) in rs.iter().enumerate() {
        let base = p.at.base_centrada(Cara::S7, tam, lh, y0 + i as f32 * lh, lh); let o = (tam * 0.07).max(1.0);
        for (dx, dy) in [(-1.0f32, 0.0f32), (1.0, 0.0), (0.0, -1.0), (0.0, 1.0), (-0.7, -0.7), (0.7, -0.7), (-0.7, 0.7), (0.7, 0.7), (0.5, 1.8)] { p.texto_c(Cara::S7, tam, tcx + dx * o, base + dy * o, [0.02, 0.03, 0.1, a], 0.0, r); }
        p.texto_c(Cara::S7, tam, tcx, base, [1.0, 1.0, 1.0, a], 0.0, r);
    }
    true
}
