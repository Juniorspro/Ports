//! El inicio nuevo del nativo (Aero): la idea del menú de GMod —el logo arriba a la izquierda y la lista de opciones en letras
//! blancas grandes, por grupos— con el vidrio de aero.rs: la fila apretada de vidrio, los paneles de la derecha (las novedades
//! y el evento) y la barra de tareas de vidrio negro abajo (el orbe, los botones y el área de avisos con tu nombre, Discord,
//! TikTok y la versión con la fecha, donde va el reloj)
use jxjuego::idiomas::tr;
use super::*;
use super::aero::{self, blanco, negro, Aero, BLANCO};
use super::inicio_juego::{prog, Nivel, Pieza, CL_TXT};
use crate::pincel::{Cara, Col, Pincel};
use std::sync::OnceLock;

/// los grupos de la lista (como los del menú de GMod: jugar, lo demás, las opciones y salir)
const GRUPO: [usize; 7] = [0, 0, 1, 1, 1, 2, 3];
/// los íconos de cada opción (en el menú navideño van en una burbuja a la izquierda)
const ICO: [&str; 7] = ["jugar", "mundo", "gente", "mods", "persona", "ajustes", "salir"];

/// la nota más nueva de las Novedades del nativo (novedades.json: versión, fecha y texto), leída una vez
fn ultima_nota() -> &'static (String, String, String) {
    static N: OnceLock<(String, String, String)> = OnceLock::new();
    N.get_or_init(|| super::paneles_juego::novedades().into_iter().next().map(|n| (n.v, n.f, n.es)).unwrap_or_default())
}

impl Juego {
    /// el inicio: dibuja y devuelve lo que se toca (lo último va encima)
    pub(super) fn aero_home(&self, p: &mut Pincel, w: f32, h: f32) -> Vec<([f32; 4], Pieza)> {
        let u = aero::unidad(w, h); let ini = &self.ini; let ins = ini.ins;
        let t = ini.reloj - ini.entrada; let anim = ini.nivel != Nivel::Quieto;
        let ent = |d: f32, dur: f32| if anim { let k = prog(t, d, dur); 1.0 - (1.0 - k).powi(3) } else { 1.0 };
        let apr = |pz: Pieza| ini.apretado == Some(pz);
        let mut z: Vec<([f32; 4], Pieza)> = vec![];
        let x0 = ins[0] + 30.0 * u; let y_top = ins[2] + 16.0 * u;
        let tb = 34.0 * u; let y_tb = h - ins[3] - tb;

        // —— el logo ——
        let alto_logo = if aero::dibujo::activo() { 60.0 * u } else { 54.0 * u };
        if let Some((id, lw, lh)) = self.ini_foto("logo") {
            let k = ent(0.0, 0.5); let an = alto_logo * lw / lh;
            p.con_alfa(k, |p| { p.nube(x0 + an * 0.1, y_top + alto_logo * 0.3, an * 0.8, alto_logo * 0.4, 26.0 * u, negro(0.3), true);
                let flota = if aero::dibujo::activo() { (aero::dibujo::reloj() * 1.3).sin() * 1.5 * u } else { 0.0 };
                p.foto(id, x0 - 2.0 * u, y_top - (1.0 - k) * 8.0 * u + flota, an, alto_logo, BLANCO);
                // (con el navideño: la ramita de acebo abajo a la izquierda del logo)
                if aero::dibujo::activo() { let yl = y_top - (1.0 - k) * 8.0 * u + (aero::dibujo::reloj() * 1.3).sin() * 1.5 * u;
                    for (j, (fx, fy)) in [(0.18f32, 0.2f32), (0.62, 0.12), (0.9, 0.55)].iter().enumerate() { let a = ((aero::dibujo::reloj() * 1.7 + j as f32 * 2.1).sin() * 0.5 + 0.5).powi(3); aero::dibujo::chispa(p, x0 + an * fx, yl + alto_logo * fy, 7.0 * u, a * 0.95); } if !aero::dibujo::mono(p, x0 - 12.0 * u, yl + alto_logo * 0.5, alto_logo * 0.55) { aero::dibujo::acebo(p, x0 + an * 0.06, yl + alto_logo * 0.84, alto_logo * 0.32, u, -0.4); } } });
        }

        // —— la lista ——
        let mut y_lista = y_top + alto_logo + 14.0 * u;
        // (con el lobby —la APK que lo trae—: «Empezar partida nueva» pasa a ser «Jugar», grande, dorado y animado)
        if self.lob.on {
            let k = ent(0.05, 0.5); let rl = aero::dibujo::reloj(); let pulso = 1.0 + (rl * 2.6).sin() * 0.025;
            // (el botón en pixel art —herramientas/boton_jugar_pixel.py—: 12 cuadros a 10 por segundo, latiendo; apretado se
            // achica y se oscurece. Sin la pieza todavía subida, el dorado de antes)
            // (del mismo ancho que la columna de abajo —burbuja, cápsula y acebo, como en lista_gmod—)
            let pw = { let tam = 18.5 * u; let an = (1..CL_TXT.len()).map(|i| p.at.ancho(Cara::S4, tam, 0.0, CL_TXT[i])).fold(0.0f32, f32::max); let bh = 30.0 * u; let ra = bh * 0.5 + 1.0 * u; an + 34.0 * u + bh * 0.9 + ra * 2.0 + 5.0 * u };
            let ph = pw * 26.0 / 180.0; let ap = apr(Pieza::Jugar); let ka = if ap { 0.94 } else { pulso };
            let rp = [x0 - 14.0 * u - (pw * ka - pw) / 2.0, y_lista - (ph * ka - ph) / 2.0 + (1.0 - k) * 14.0 * u, pw * ka, ph * ka];
            let mut pixel = false;
            p.con_alfa(k, |p| {
                p.nube(rp[0] + rp[2] * 0.5, rp[1] + rp[3] * 0.6, rp[2] * 1.05, rp[3] * 1.0, 30.0 * u, [0.35, 0.85, 1.0, 0.18 + 0.1 * (rl * 2.6).sin().abs()], true);
                pixel = aero::dibujo::jugar_pixel(p, rp, (rl * 10.0) as usize, if ap { [0.78, 0.84, 0.92, 1.0] } else { [1.0; 4] });
            });
            if pixel { z.push((rp, Pieza::Jugar)); y_lista += ph + 14.0 * u; } else {
            let (bw, bh) = (250.0 * u * pulso, 62.0 * u * pulso); let r = [x0 - (bw - 250.0 * u) / 2.0, y_lista - (bh - 62.0 * u) / 2.0 + (1.0 - k) * 14.0 * u, bw, bh];
            p.con_alfa(k, |p| {
                p.nube(r[0] + bw * 0.5, r[1] + bh * 0.55, bw * 1.1, bh * 1.2, 30.0 * u, [1.0, 0.85, 0.35, 0.22 + 0.12 * (rl * 2.6).sin().abs()], true);
                aero::dibujo::bulto(p, r, [bh * 0.5; 4], u, &aero::dibujo::ORO, apr(Pieza::Jugar));
                // (la nieve arriba del botón: una franja blanca con gotas)
                p.caja(r[0] + bh * 0.3, r[1] - 1.5 * u, bw - bh * 0.6, 7.0 * u, 3.5 * u, [1.0, 1.0, 1.0, 0.95]);
                for j in 0..7 { let fx = r[0] + bh * 0.4 + j as f32 * (bw - bh * 0.8) / 6.0; p.disco(fx, r[1] + 5.5 * u + (j % 3) as f32 * 1.6 * u, (2.4 + (j % 2) as f32 * 1.2) * u, [1.0, 1.0, 1.0, 0.95]); }
                aero::dibujo::destello(p, r, 0.0, 3.2);
                let tam = 30.0 * u; let txt = tr("Jugar"); let an = p.at.ancho(Cara::S7, tam, 0.0, txt);
                p.icono("jugar", r[0] + bw / 2.0 - an / 2.0 - 30.0 * u, r[1] + (bh - 24.0 * u) / 2.0, 24.0 * u, 2.4, aero::hex(0x7a3d00));
                p.texto_sombra(Cara::S7, tam, r[0] + bw / 2.0 - an / 2.0 + 6.0 * u, r[1] + bh * 0.68, aero::hex(0x5a2a00), txt, 0.0);
                aero::dibujo::acebo(p, r[0] + bw - 14.0 * u, r[1] + 6.0 * u, 1.0, u, 0.4);
                for (j, (fx, fy)) in [(0.12f32, 0.15f32), (0.55, 0.05), (0.9, 0.8), (0.3, 0.95)].iter().enumerate() {
                    let a = ((rl * 1.9 + j as f32 * 1.7).sin() * 0.5 + 0.5).powi(3); aero::dibujo::chispa(p, r[0] + bw * fx, r[1] + bh * fy, 7.0 * u, a); }
            });
            z.push((r, Pieza::Jugar)); y_lista += 62.0 * u + 16.0 * u; }
        }
        // (con el lobby, la primera —«Empezar partida nueva»— queda como «Un jugador», abajo de Jugar: elegís el mapa y jugás solo)
        let ops: Vec<Op> = (0..CL_TXT.len()).map(|i| Op { txt: if i == 0 && self.lob.on { "Un jugador" } else { CL_TXT[i] }, grupo: GRUPO[i], col: BLANCO, apretada: apr(Pieza::Op(i)), ico: if i == 0 && self.lob.on { "mapa" } else { ICO[i] } }).collect();
        let (rs, ancho_lista) = lista_gmod(p, u, x0, y_lista, y_tb - 8.0 * u - y_lista, &ops, &ent);
        for (i, r) in rs.into_iter().enumerate() { z.push((r, Pieza::Op(i))); }

        let nav = aero::dibujo::activo(); let tc = |a: f32| if nav { aero::hexa(0x0d2b5c, a) } else { blanco(a) }; let enl = if nav { aero::hex(0x0a64c8) } else { aero::hex(0x9fd6ff) };
        // —— los paneles de la derecha: las novedades y el evento ——
        let gw = 206.0 * u; let gx = w - ins[1] - 16.0 * u - gw;
        if gx > x0 + ancho_lista + 40.0 * u {
            let mut gy = y_top; let k = ent(0.3, 0.45); let dx = (1.0 - k) * 30.0 * u;
            // (la actualización de la app, si hay: arriba de todo —Actualizar.java la baja y la instala encima—)
            if let Some(a) = ini.act.clone() {
                let gh = 46.0 * u; let r = [gx + dx, gy, gw, gh];
                p.con_alfa(k, |p| {
                    aero::tarjeta(p, r, u, apr(Pieza::Actualizar));
                    let (tit, sub, f) = match &a { super::inicio_juego::Act::Nueva { version, mb } => (format!("{} {version}", tr("Actualización")), format!("{} · {mb:.0} MB", tr("Tocá para actualizar")), None),
                        super::inicio_juego::Act::Bajando { f } => (tr("Bajando la actualización…").to_string(), format!("{:.0} %", f * 100.0), Some(*f)),
                        super::inicio_juego::Act::Error(e) => (tr("No se pudo actualizar").to_string(), e.clone(), None) };
                    if nav { aero::dibujo::burbuja(p, r[0] + 22.0 * u, gy + gh / 2.0, 15.0 * u); } p.icono("bajar", r[0] + 11.0 * u, gy + (gh - 22.0 * u) / 2.0, 22.0 * u, 2.2, aero::hex(0x6fdc6f));
                    p.texto_sombra(Cara::S7, 12.5 * u, r[0] + 42.0 * u, gy + 20.0 * u, tc(1.0), &tit, if nav { 0.0 } else { u });
                    p.texto_max(Cara::S4, 11.0 * u, r[0] + 42.0 * u, gy + 35.0 * u, tc(0.85), 0.0, &sub, gw - 52.0 * u);
                    if let Some(f) = f { let (bx, bw) = (r[0] + 42.0 * u, gw - 54.0 * u); p.rect(bx, gy + 39.0 * u, bw, 2.5 * u, negro(0.45)); p.rect(bx, gy + 39.0 * u, bw * f.clamp(0.0, 1.0), 2.5 * u, aero::hex(0x3ccb45)); }
                });
                z.push((r, Pieza::Actualizar)); gy += gh + 10.0 * u;
            }
            let (v, f, es) = ultima_nota();
            if !es.is_empty() {
                let tl = 11.5 * u; let lh = 14.5 * u; let ancho_t = gw - 22.0 * u;
                let todas = p.at.renglones(Cara::S4, tl, 0.0, es, ancho_t);
                let max_l = (((y_tb - 70.0 * u - gy - 34.0 * u - 18.0 * u) / lh).floor() as usize).clamp(2, 7);
                let mut ls: Vec<String> = todas.iter().take(max_l).cloned().collect();
                if todas.len() > max_l { if let Some(l) = ls.last_mut() { while !l.is_empty() && p.at.ancho(Cara::S4, tl, 0.0, &format!("{l}…")) > ancho_t { l.pop(); } l.push('…'); } }
                let gh = 30.0 * u + ls.len() as f32 * lh + 22.0 * u; let r = [gx + dx, gy, gw, gh];
                p.con_alfa(k, |p| {
                    aero::tarjeta(p, r, u, apr(Pieza::Novedades));
                    if nav { aero::dibujo::burbuja(p, r[0] + 17.0 * u, gy + 15.0 * u, 11.0 * u); } p.icono("estrella", r[0] + 10.0 * u, gy + 8.0 * u, 14.0 * u, 2.2, aero::hex(0xffd84d));
                    p.texto_sombra(Cara::S7, 12.5 * u, r[0] + 30.0 * u, gy + 19.5 * u, tc(1.0), "Novedades", if nav { 0.0 } else { u });
                    p.texto_d(Cara::S4, 11.0 * u, r[0] + gw - 10.0 * u, gy + 19.5 * u, tc(0.72), 0.0, &format!("v{v}"));
                    p.rect(r[0] + 10.0 * u, gy + 27.0 * u, gw - 20.0 * u, (0.75 * u).max(1.0), tc(0.22));
                    for (i, l) in ls.iter().enumerate() { p.texto(Cara::S4, tl, r[0] + 11.0 * u, gy + 42.0 * u + i as f32 * lh, tc(0.92), 0.0, l); }
                    let fecha = { let q: Vec<&str> = f.split('-').collect(); if q.len() == 3 { format!("{}/{}", q[2], q[1]) } else { f.clone() } };
                    p.texto(Cara::S4, 10.5 * u, r[0] + 11.0 * u, gy + gh - 9.0 * u, tc(0.6), 0.0, &fecha);
                    p.icono("adelante", r[0] + gw - 21.0 * u, gy + gh - 19.5 * u, 12.0 * u, 2.6, enl);
                    p.texto_d(Cara::S4, 11.0 * u, r[0] + gw - 23.0 * u, gy + gh - 9.0 * u, enl, 0.0, "Ver todo");
                });
                z.push((r, Pieza::Novedades)); gy += gh + 10.0 * u;
            }
        }

        // —— la barra de tareas ——
        aero::barra_tareas(p, [0.0, y_tb, w, h - y_tb], u);
        // (los pixel amigos, parados arriba de la barra)
        aero::dibujo::amigos(p, y_tb + 1.0 * u, ins[0] + 50.0 * u, w - ins[2] - 20.0 * u, 33.0 * u);
        let (ocx, ocy, ora) = (ins[0] + 25.0 * u, y_tb + tb / 2.0 - 1.5 * u, 17.0 * u);
        // (el orbe: las novedades)
        aero::orbe(p, ocx, ocy, ora, u, apr(Pieza::Novedades));
        z.push(([ocx - ora - 6.0 * u, y_tb, ora * 2.0 + 12.0 * u, tb], Pieza::Novedades));
        // (el área de avisos de la derecha: tu nombre, Discord, TikTok y la versión con la fecha)
        let g = (0.75 * u).max(1.0); let tn = 11.5 * u;
        let nombre = self.en_red.red.nombre.clone(); let nombre = if nombre.trim().is_empty() { "Tu nombre".to_string() } else { nombre };
        let nw = 14.0 * u + 6.0 * u + p.at.ancho(Cara::S4, tn, 0.0, &nombre).min(110.0 * u) + 16.0 * u;
        let (v, _, _) = ultima_nota(); let ver = format!("v{}", if v.is_empty() { ini.version.as_str() } else { v.as_str() });
        let rw = p.at.ancho(Cara::S4, tn, 0.0, &ver).max(p.at.ancho(Cara::S4, 10.5 * u, 0.0, &ini.armado)) + 20.0 * u;
        let area_w = nw + 2.0 * 28.0 * u + rw + 8.0 * u; let ax = w - ins[1] - area_w;
        p.rect(ax, y_tb + 2.0 * g, area_w + ins[1], tb - 2.0 * g, negro(0.22)); p.rect(ax, y_tb + 2.0 * g, g, tb - 2.0 * g, negro(0.5)); p.rect(ax + g, y_tb + 2.0 * g, g, tb - 2.0 * g, blanco(0.16));
        let mut cx = ax + 4.0 * u; let bh = 26.0 * u; let by = y_tb + (tb - bh) / 2.0 + 0.5 * u;
        let rn = [cx, by, nw, bh]; if apr(Pieza::Nombre) { aero::boton_vidrio(p, rn, u, true, false); }
        p.icono("persona", cx + 8.0 * u, by + (bh - 14.0 * u) / 2.0, 14.0 * u, 2.2, BLANCO);
        p.texto_max(Cara::S4, tn, cx + 28.0 * u, p.at.base_centrada(Cara::S4, tn, bh, by, bh), BLANCO, 0.0, &nombre, 110.0 * u);
        z.push((rn, Pieza::Nombre)); cx += nw;
        for (pz, ico) in [(Pieza::Discord, "discord"), (Pieza::TikTok, "tiktok")] {
            let r = [cx, by, 28.0 * u, bh]; if apr(pz) { aero::boton_vidrio(p, r, u, true, false); }
            p.icono(ico, cx + 6.0 * u, by + (bh - 16.0 * u) / 2.0, 16.0 * u, 2.2, BLANCO); z.push((r, pz)); cx += 28.0 * u;
        }
        let rx = cx + 4.0 * u + rw / 2.0;
        p.texto_c(Cara::S4, tn, rx, y_tb + tb * 0.45, BLANCO, 0.0, &ver);
        p.texto_c(Cara::S4, 10.5 * u, rx, y_tb + tb * 0.83, blanco(0.78), 0.0, &ini.armado);
        // (lo que suena: la música del menú, con el crédito de su autor —CC BY 4.0—)
        if let Some(t) = &self.musica.sonando { let s = format!("{t} · Kevin MacLeod (CC BY 4.0)"); let yb = y_tb - 8.0 * u;
            p.icono("musica", 12.0 * u, yb - 10.5 * u, 12.0 * u, 2.0, blanco(0.9)); jxjuego::idiomas::crudo(|| p.texto_sombra(Cara::S4, 11.0 * u, 28.0 * u, yb, blanco(0.9), &s, 1.0 * u)); }
        // (los botones)
        let bt: [(Pieza, &'static str, &str); 4] = [(Pieza::Contenido, "ico_gmod", "Contenido de GMod"), (Pieza::Avisos, "campana", "Avisos"), (Pieza::Bugs, "bicho", "Bugs y sugerencias"), (Pieza::Idioma, "mundo", "Idioma")];
        let datos: Vec<(&'static str, &str, bool)> = bt.iter().map(|b| (b.1, b.2, apr(b.0))).collect();
        let rs = botones_barra(p, u, ocx + ora + 12.0 * u, ax - 8.0 * u, by, bh, &datos);
        for (r, (pz, _, _)) in rs.into_iter().zip(bt.iter()) {
            if *pz == Pieza::Contenido { if let Some(f) = self.cont_progreso() { let (px0, pw) = (r[0] + 4.0 * u, r[2] - 8.0 * u);
                p.rect(px0, r[1] + r[3] - 4.0 * u, pw, 2.0 * u, negro(0.5)); p.rect(px0, r[1] + r[3] - 4.0 * u, pw * f.clamp(0.0, 1.0), 2.0 * u, aero::hex(0x3ccb45)); } }
            z.push((r, *pz));
        }
        z
    }
}

/// una opción de la lista del menú
pub struct Op<'s> { pub txt: &'s str, pub grupo: usize, pub col: Col, pub apretada: bool, pub ico: &'static str }

/// la lista del menú (como la de GMod): por grupos, cada opción en un recuadro de vidrio líquido, entrando desde la izquierda;
/// la apretada se hunde y brilla más; si no entra en `alto`, más apretada. Devuelve lo que se toca de cada una y el ancho del texto más
/// largo
pub fn lista_gmod(p: &mut Pincel, u: f32, x0: f32, y0: f32, alto: f32, ops: &[Op], ent: &dyn Fn(f32, f32) -> f32) -> (Vec<[f32; 4]>, f32) {
    let grupos = ops.windows(2).filter(|w| w[0].grupo != w[1].grupo).count();
    let nav = aero::dibujo::activo();
    let (mut fila, mut hueco, mut tam) = if nav { (35.0 * u, 3.0 * u, 18.5 * u) } else { (29.0 * u, 8.0 * u, 16.5 * u) };
    let total = ops.len() as f32 * fila + grupos as f32 * hueco;
    if total > alto { let k = (alto / total).max(0.7); fila *= k; hueco *= k; tam *= k.max(0.86); }
    // (todas del mismo ancho: una columna de recuadros de vidrio líquido)
    let ancho = ops.iter().map(|o| p.at.ancho(Cara::S4, tam, 0.0, o.txt)).fold(0.0f32, f32::max);
    let (bw, bh) = (ancho + 34.0 * u, fila - 5.0 * u);
    // (el navideño: la burbuja del ícono a la izquierda, montada sobre la cápsula, y lugar para el acebo de la punta)
    let ra = if nav { bh * 0.5 + 1.0 * u } else { 0.0 }; let extra = if nav { ra * 2.0 + 5.0 * u + bh * 0.9 } else { 0.0 };
    let mut y = y0; let mut v = vec![];
    for (i, o) in ops.iter().enumerate() {
        if i > 0 && o.grupo != ops[i - 1].grupo { y += hueco; }
        let k = ent(0.12 + i as f32 * 0.045, 0.35); let dx = (1.0 - k) * -26.0 * u;
        if nav {
            let xb = x0 - 14.0 * u + dx; let r = [xb + ra * 2.0 + 5.0 * u, y, bw + bh * 0.9, bh]; let s = if o.apretada { 0.97 } else { 1.0 };
            p.con_alfa(k, |p| p.con(crate::pincel::escalar_en(s, s, r[0] + r[2] / 2.0, y + bh / 2.0), |p| {
                aero::dibujo::opcion(p, r, u, o.apretada, i == 0);
                // (el brillo que recorre las cápsulas, una tras otra; y la burbuja de la principal que late)
                aero::dibujo::destello(p, [r[0], r[1], r[2] - bh * 0.9, r[3]], -(i as f32) * 0.18, 6.0);
                let late = if i == 0 { 1.0 + 0.045 * (aero::dibujo::reloj() * 3.2).sin() } else { 1.0 };
                if !o.ico.is_empty() { aero::dibujo::burbuja_ico(p, xb + ra, y + bh / 2.0, ra * late, u, o.ico, o.apretada); }
                let base = p.at.base_centrada(Cara::S4, tam, bh, y, bh);
                aero::dibujo::texto_suave(p, Cara::S4, tam, r[0] + bh * 0.42, base, o.col, o.txt);
            }));
            v.push([x0 - 14.0 * u, y - 2.0 * u, bw + extra, fila]); y += fila; continue;
        }
        let r = [x0 - 14.0 * u + dx, y, bw, bh]; let s = if o.apretada { 0.96 } else { 1.0 };
        p.con_alfa(k, |p| p.con(crate::pincel::escalar_en(s, s, r[0] + bw / 2.0, y + bh / 2.0), |p| {
            aero::vidrio_liquido(p, r, u, o.apretada);
            let base = p.at.base_centrada(Cara::S4, tam, bh, y, bh);
            p.texto_sombra(Cara::S4, tam, x0 + dx, base, o.col, o.txt, 1.2 * u);
        }));
        v.push([x0 - 14.0 * u, y - 2.0 * u, bw, fila]); y += fila;
    }
    (v, bw - 34.0 * u + extra)
}

/// los botones de vidrio de la barra de tareas, de x0 a x1 (con el texto si entran; si no, sólo el ícono): (ícono, texto,
/// apretado). Devuelve dónde quedó cada uno
pub fn botones_barra(p: &mut Pincel, u: f32, x0: f32, x1: f32, by: f32, bh: f32, bt: &[(&'static str, &str, bool)]) -> Vec<[f32; 4]> {
    let tbt = 12.0 * u;
    let anchos: Vec<f32> = bt.iter().map(|b| 16.0 * u + 7.0 * u + p.at.ancho(Cara::S4, tbt, 0.0, b.1) + 20.0 * u).collect();
    let solo_ico = anchos.iter().sum::<f32>() + 4.0 * u * bt.len().saturating_sub(1) as f32 > x1 - x0;
    let mut bx = x0; let mut v = vec![];
    for (i, (ico, txt, a)) in bt.iter().enumerate() {
        let bw = if solo_ico { 36.0 * u } else { anchos[i] }; let r = [bx, by, bw, bh];
        aero::boton_vidrio(p, r, u, *a, false);
        let ix = if solo_ico { bx + (bw - 16.0 * u) / 2.0 } else { bx + 10.0 * u };
        p.icono(ico, ix, by + (bh - 16.0 * u) / 2.0, 16.0 * u, 2.2, BLANCO);
        if !solo_ico { p.texto_sombra(Cara::S4, tbt, bx + 33.0 * u, p.at.base_centrada(Cara::S4, tbt, bh, by, bh), BLANCO, txt, u); }
        v.push(r); bx += bw + 4.0 * u;
    }
    v
}
