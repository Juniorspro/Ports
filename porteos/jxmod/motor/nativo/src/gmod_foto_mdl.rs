//! La foto de un modelo de GMod para los menús (como los spawnicons): el modelo en su pose de enlace, de tres cuartos y un
//! poco de arriba, con su textura y una luz de costado, dibujado acá por CPU (ortogonal, al doble y achicado: bordes
//! suaves) sobre fondo transparente. Sirve para los personajes, muñecos, props, NPC y entidades que no traen ícono.
use super::*;

/// una textura chica de un material (w, h, rgba) para la foto
type TexFoto = Option<(usize, usize, Vec<u8>)>;

impl Juego {
    fn gm_foto_tex(&self, tex: &str, carpetas: &[String]) -> TexFoto {
        let v = self.gm_vmt(tex, carpetas);
        let base = v.as_ref().and_then(|v| v.base.clone()).unwrap_or_else(|| tex.to_string());
        let b = base.to_lowercase().replace('\\', "/"); let b = b.trim_start_matches('/').trim_start_matches("materials/").trim_end_matches(".vtf").to_string();
        let cand: Vec<String> = std::iter::once(b.clone()).chain(carpetas.iter().map(|c| format!("{}/{}", c.trim_end_matches('/').trim_start_matches("materials/"), b.rsplit('/').next().unwrap_or(&b)))).collect();
        for c in cand {
            let Some(d) = self.gm_archivo(&format!("materials/{c}.vtf")) else { continue };
            let Ok(t) = jxgmod::formatos::vtf(&d, 64) else { continue };
            return Some((t.w, t.h, jxgmod::formatos::vtf_rgba(&t)));
        }
        None
    }
    /// la foto (RGBA de `lado` × `lado`, filas de arriba para abajo) de un modelo; None si no se puede leer
    pub(crate) fn gm_foto_mdl(&self, ruta: &str, lado: usize) -> Option<Vec<u8>> {
        let md = self.gmod.gm.as_ref()?.modelo(ruta)?; let mdl = &md.m; let v = mdl.v.as_ref()?;
        // (de cada cuerpo, su primera variante: sin repetir las piezas de los bodygroups)
        let mallas: Vec<&jxgmod::formatos::MallaGeo> = mdl.mallas.iter().filter(|m| m.modelo == 0 && !m.tris.is_empty()).collect();
        if mallas.is_empty() || v.pos.is_empty() { return None; }
        let texs: Vec<TexFoto> = mdl.texturas.iter().take(32).map(|t| self.gm_foto_tex(t, &mdl.carpetas)).collect();
        // (la cámara: de tres cuartos —Source: x adelante, y izquierda, z arriba— y un poco de arriba)
        let (yaw, pit) = (35f32.to_radians(), 22f32.to_radians());
        let d = [yaw.cos() * pit.cos(), yaw.sin() * pit.cos(), pit.sin()];
        let der = [-yaw.sin(), yaw.cos(), 0.0]; let arr = [-yaw.cos() * pit.sin(), -yaw.sin() * pit.sin(), pit.cos()];
        let pt = |a: [f32; 3], b: [f32; 3]| a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        let usados: Vec<usize> = mallas.iter().flat_map(|m| m.tris.iter().map(|&i| i as usize)).filter(|&i| i < v.pos.len()).collect();
        let (mut x0, mut x1, mut y0, mut y1) = (f32::MAX, f32::MIN, f32::MAX, f32::MIN);
        for &i in &usados { let p = v.pos[i]; let (sx, sy) = (pt(p, der), pt(p, arr)); x0 = x0.min(sx); x1 = x1.max(sx); y0 = y0.min(sy); y1 = y1.max(sy); }
        if !(x1 > x0 && y1 > y0) { return None; }
        let s = lado * 2; let k = s as f32 * 0.88 / (x1 - x0).max(y1 - y0); let (cx, cy) = ((x0 + x1) / 2.0, (y0 + y1) / 2.0);
        let a_px = |p: [f32; 3]| [(pt(p, der) - cx) * k + s as f32 / 2.0, s as f32 / 2.0 - (pt(p, arr) - cy) * k, pt(p, d)];
        let luz = { let l = [d[0] * 0.6 + der[0] * -0.5, d[1] * 0.6 + der[1] * -0.5, 0.75]; let n = pt(l, l).sqrt(); [l[0] / n, l[1] / n, l[2] / n] };
        let mut col = vec![0f32; s * s * 4]; let mut z = vec![f32::MIN; s * s];
        for m in &mallas {
            let tx = usize::try_from(m.mat).ok().and_then(|i| texs.get(i)).and_then(|t| t.as_ref());
            for t in m.tris.chunks_exact(3) {
                let ids = [t[0] as usize, t[1] as usize, t[2] as usize]; if ids.iter().any(|&i| i >= v.pos.len()) { continue; }
                let p = ids.map(|i| a_px(v.pos[i]));
                let area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]); if area.abs() < 1e-6 { continue; }
                let (bx0, bx1) = (p.iter().map(|q| q[0]).fold(f32::MAX, f32::min).floor().max(0.0) as usize, (p.iter().map(|q| q[0]).fold(f32::MIN, f32::max).ceil() as usize).min(s));
                let (by0, by1) = (p.iter().map(|q| q[1]).fold(f32::MAX, f32::min).floor().max(0.0) as usize, (p.iter().map(|q| q[1]).fold(f32::MIN, f32::max).ceil() as usize).min(s));
                for yy in by0..by1 { for xx in bx0..bx1 {
                    let (px, py) = (xx as f32 + 0.5, yy as f32 + 0.5);
                    let w0 = ((p[1][0] - px) * (p[2][1] - py) - (p[2][0] - px) * (p[1][1] - py)) / area;
                    let w1 = ((p[2][0] - px) * (p[0][1] - py) - (p[0][0] - px) * (p[2][1] - py)) / area; let w2 = 1.0 - w0 - w1;
                    if w0 < 0.0 || w1 < 0.0 || w2 < 0.0 { continue; }
                    let zz = w0 * p[0][2] + w1 * p[1][2] + w2 * p[2][2]; let i = yy * s + xx; if zz <= z[i] { continue; }
                    let mut c = [0.72f32, 0.72, 0.74, 1.0];
                    if let Some((tw, th, px)) = tx { if let Some(uv) = ids.iter().map(|&i| v.uv.get(i)).collect::<Option<Vec<_>>>() {
                        let (u, vv) = (w0 * uv[0][0] + w1 * uv[1][0] + w2 * uv[2][0], w0 * uv[0][1] + w1 * uv[1][1] + w2 * uv[2][1]);
                        let (tu, tv) = (((u.fract() + 1.0).fract() * *tw as f32) as usize % tw, ((vv.fract() + 1.0).fract() * *th as f32) as usize % th);
                        let o = (tv * tw + tu) * 4; c = [px[o] as f32 / 255.0, px[o + 1] as f32 / 255.0, px[o + 2] as f32 / 255.0, px[o + 3] as f32 / 255.0];
                    } }
                    if c[3] < 0.35 { continue; }
                    let n = match ids.iter().map(|&i| v.nor.get(i)).collect::<Option<Vec<_>>>() { Some(nn) => { let n = [0, 1, 2].map(|c| w0 * nn[0][c] + w1 * nn[1][c] + w2 * nn[2][c]); let l = pt(n, n).sqrt().max(1e-6); n.map(|x| x / l) } None => d };
                    let dif = pt(n, luz).max(0.0); let bri = 0.42 + 0.78 * dif + 0.12 * pt(n, d).max(0.0);
                    z[i] = zz; col[i * 4] = (c[0] * bri).min(1.0); col[i * 4 + 1] = (c[1] * bri).min(1.0); col[i * 4 + 2] = (c[2] * bri).min(1.0); col[i * 4 + 3] = 1.0;
                } }
            }
        }
        // (al tamaño pedido: cada píxel, el promedio de 2 × 2)
        let mut o = vec![0u8; lado * lado * 4];
        for y in 0..lado { for x in 0..lado {
            let mut a = [0f32; 4];
            for (dx, dy) in [(0, 0), (1, 0), (0, 1), (1, 1)] { let i = ((y * 2 + dy) * s + x * 2 + dx) * 4; let al = col[i + 3]; for c in 0..3 { a[c] += col[i + c] * al; } a[3] += al; }
            let i = (y * lado + x) * 4; if a[3] > 0.0 { for c in 0..3 { o[i + c] = (a[c] / a[3] * 255.0) as u8; } o[i + 3] = (a[3] / 4.0 * 255.0) as u8; }
        } }
        if o.chunks_exact(4).all(|p| p[3] == 0) { return None; }
        Some(o)
    }
    /// el modelo que pone el Lua de una entidad (el primer "models/….mdl" de sus archivos que exista)
    pub(crate) fn gm_mdl_de_ent(&self, c: &str) -> Option<String> {
        let gm = self.gmod.gm.as_ref()?; let mut primero: Option<String> = None;
        for r in [format!("lua/entities/{c}.lua"), format!("lua/entities/{c}/shared.lua"), format!("lua/entities/{c}/init.lua"), format!("lua/entities/{c}/cl_init.lua")] {
            let Some(b) = gm.archivo(&r) else { continue }; let s = String::from_utf8_lossy(&b).to_lowercase().replace('\\', "/");
            let mut i = 0;
            while let Some(j) = s[i..].find(".mdl") {
                let fin = i + j + 4; i = fin;
                let Some(ini) = s[..fin].rfind(|ch| ch == '"' || ch == '\'') else { continue }; let m = &s[ini + 1..fin];
                if !m.starts_with("models/") || m.contains(' ') { continue; }
                if gm.archivo(m).is_some() { return Some(m.to_string()); } if primero.is_none() { primero = Some(m.to_string()); }
            }
        }
        primero
    }
}
