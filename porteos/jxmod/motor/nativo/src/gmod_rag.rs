//! Muñecos de trapo de cualquier modelo de GMod (gmod_rag.js: el prop_ragdoll de verdad, no sólo los humanos). Los modelos
//! con esqueleto humano de Valve ya caen como muñeco del juego (gmod_spawn.rs: gs_rag_modelo); los demás —animales,
//! criaturas, robots, personajes con su propio esqueleto— se ponían como un prop duro. Ahora, como en GMod: si el .phy trae
//! dos o más sólidos (uno por hueso), cada sólido es un cuerpo con su casco convexo, unidos con las restricciones del .phy
//! («ragdollconstraint»: hasta cuánto dobla y gira cada unión) o, si no trae, por la jerarquía de huesos. Cada cuadro los
//! huesos salen de los cuerpos y el modelo se dibuja con su piel; los huesos sin sólido siguen a su padre. Se agarra con la
//! Physics Gun y la Gravity Gun (son cuerpos del juego), los tiros y las explosiones lo empujan y se borra con la Tool Gun
//! (Remove) o con Borrar todo.
use super::*;
use jxgmod::formatos as gmf;
use jxjuego::fisica::{self as fz, Cuerpo, Forma, OpCuerpo, OpUnion};
use std::collections::HashMap;
use jxmotor::escena::ItemDin;

const GS: f32 = 0.0254;
/// los grupos de choque de los muñecos (sus piezas no chocan entre sí)
const GRUPO0: u32 = 3_000_000;

struct CuerpoRag { id: u32, k: usize, off: M4 }
/// un muñeco de un modelo cualquiera
pub struct RagGm { pub ruta: String, cuerpos: Vec<CuerpoRag>, por_hueso: HashMap<usize, usize>, l: Vec<M4>, raiz: usize, r0: M4, padres: Vec<i32> }
impl RagGm { pub fn tiene(&self, cuerpo: u32) -> bool { self.cuerpos.iter().any(|c| c.id == cuerpo) } }

/// una matriz de Source (3×4 por filas, pulgadas) → el juego (4×4 por columnas, metros)
fn a_m4(s: &[f32; 12]) -> M4 { const P: [usize; 3] = [1, 2, 0]; let mut m = m4::id(); for r in 0..3 { for c in 0..3 { m[c * 4 + r] = s[P[r] * 4 + P[c]]; } m[12 + r] = s[P[r] * 4 + 3] * GS; } m }
/// lo contrario
fn de_m4(m: &M4) -> [f32; 12] { const P: [usize; 3] = [1, 2, 0]; let mut s = [0.0; 12]; for r in 0..3 { for c in 0..3 { s[P[r] * 4 + P[c]] = m[c * 4 + r]; } s[P[r] * 4 + 3] = m[12 + r] / GS; } s }
/// el giro (cuaternión x, y, z, w) y la escala de una matriz
fn giro_de(m: &M4) -> ([f64; 4], f32) {
    let sc = (m[0] * m[0] + m[1] * m[1] + m[2] * m[2]).sqrt().max(1e-6);
    let (a, b, c) = ([m[0] / sc, m[1] / sc, m[2] / sc], [m[4] / sc, m[5] / sc, m[6] / sc], [m[8] / sc, m[9] / sc, m[10] / sc]);
    let (m00, m11, m22) = (a[0] as f64, b[1] as f64, c[2] as f64); let tr = m00 + m11 + m22;
    let q = if tr > 0.0 { let s = (tr + 1.0).sqrt() * 2.0; [(b[2] - c[1]) as f64 / s, (c[0] - a[2]) as f64 / s, (a[1] - b[0]) as f64 / s, 0.25 * s] }
        else if m00 > m11 && m00 > m22 { let s = (1.0 + m00 - m11 - m22).sqrt() * 2.0; [0.25 * s, (b[0] + a[1]) as f64 / s, (c[0] + a[2]) as f64 / s, (b[2] - c[1]) as f64 / s] }
        else if m11 > m22 { let s = (1.0 + m11 - m00 - m22).sqrt() * 2.0; [(b[0] + a[1]) as f64 / s, 0.25 * s, (c[1] + b[2]) as f64 / s, (c[0] - a[2]) as f64 / s] }
        else { let s = (1.0 + m22 - m00 - m11).sqrt() * 2.0; [(c[0] + a[2]) as f64 / s, (c[1] + b[2]) as f64 / s, 0.25 * s, (a[1] - b[0]) as f64 / s] };
    (fz::qnorm(q), sc)
}
fn trs64(p: [f64; 3], q: [f64; 4]) -> M4 { mapa::trs([p[0] as f32, p[1] as f32, p[2] as f32], [q[0] as f32, q[1] as f32, q[2] as f32, q[3] as f32], [1.0; 3]) }
/// el texto de un .phy (sus bloques de claves): los bytes como latin-1
fn texto_phy(b: &[u8]) -> String { b.iter().map(|&c| c as char).collect() }
/// lo que sigue a una clave entre comillas en un bloque
fn kv(bl: &str, k: &str) -> Option<f64> { let i = bl.find(&format!("\"{k}\""))? + k.len() + 2; let r = &bl[i..]; let a = r.find('"')?; let b = r[a + 1..].find('"')?; r[a + 1..a + 1 + b].trim().parse().ok() }
/// los bloques `nombre { … }` del texto
fn bloques<'a>(t: &'a str, nombre: &str) -> Vec<&'a str> {
    let tl = t.to_lowercase(); let mut v = vec![]; let mut i = 0;
    while let Some(k) = tl[i..].find(nombre) {
        let a = i + k + nombre.len(); let r = tl[a..].trim_start(); if !r.starts_with('{') { i = a; continue; }
        let ini = tl.len() - r.len(); let fin = tl[ini..].find('}').map(|x| ini + x).unwrap_or(tl.len()); v.push(&t[ini..fin]); i = fin.max(a);
    }
    v
}
/// las restricciones (padre, hijo, xmin…zmax en grados) y las masas de cada sólido
pub fn restricciones(t: &str) -> Vec<(usize, usize, [f64; 6])> {
    bloques(t, "ragdollconstraint").into_iter().map(|b| (kv(b, "parent").unwrap_or(0.0) as usize, kv(b, "child").unwrap_or(0.0) as usize,
        ["xmin", "xmax", "ymin", "ymax", "zmin", "zmax"].map(|k| kv(b, k).unwrap_or(0.0)))).collect()
}
fn masas(t: &str) -> HashMap<usize, f64> { bloques(t, "solid").into_iter().filter_map(|b| Some((kv(b, "index")? as usize, kv(b, "mass").unwrap_or(0.0)))).collect() }
/// cuántos sólidos trae un .phy (su cabecera)
pub fn solidos(b: &[u8]) -> i32 { if b.len() >= 12 { i32::from_le_bytes([b[8], b[9], b[10], b[11]]) } else { 0 } }

impl Juego {
    /// gmrgPuede: ¿se puede hacer muñeco? (un .phy con 2 o más sólidos que nombran huesos del modelo)
    pub fn gr_puede(&self, ruta: &str) -> bool {
        let Some(gm) = self.gmod.gm.as_ref() else { return false };
        let Some(b) = gm.archivo(&format!("{}.phy", &ruta[..ruta.len().saturating_sub(4)])) else { return false };
        if solidos(&b) < 2 { return false; }
        let Some(md) = gm.modelo(ruta) else { return false }; let ph = gmf::phy(&b);
        ph.hueso.iter().enumerate().filter(|(s, h)| h.as_ref().map_or(false, |n| md.m.huesos.iter().any(|x| x.n.to_lowercase() == *n)) && ph.solidos.get(*s).map_or(false, |p| !p.is_empty())).count() >= 2
    }
    /// gmrgModelo: uno desde el menú, adelante donde apunta la mira, mirando al jugador; cae y queda tirado
    pub(crate) fn gr_poner(&mut self, m: &mut Motor3d, ruta: &str) -> bool {
        let Some(mp) = self.mapa.as_ref() else { return false }; let (ojos, fw) = (self.ojos_ult, self.mira());
        let p = match self.fis.rayo(&mp.mundo, [ojos[0] as f64, ojos[1] as f64, ojos[2] as f64], [fw[0] as f64, fw[1] as f64, fw[2] as f64], 30.0, &[]) {
            Some(h) => [ojos[0] + fw[0] * (h.t as f32 - 0.3).max(0.5), ojos[1] + fw[1] * (h.t as f32 - 0.3).max(0.5), ojos[2] + fw[2] * (h.t as f32 - 0.3).max(0.5)],
            None => { let l = (fw[0] * fw[0] + fw[2] * fw[2]).sqrt().max(1e-6); [self.jug.pos[0] + fw[0] / l * 2.5, self.jug.pos[1] - self.jug.medio, self.jug.pos[2] + fw[2] / l * 2.5] }
        };
        let yaw = (self.jug.pos[0] - p[0]).atan2(self.jug.pos[2] - p[2]);
        let q = fz::qeje([0.0, 1.0, 0.0], yaw as f64);
        // (un poco arriba del piso: cae y se acomoda)
        let ok = self.gr_armar(m, ruta, [p[0], p[1] + 0.35, p[2]], [q[0] as f32, q[1] as f32, q[2] as f32, q[3] as f32]);
        if !ok { self.avisar(format!("No se pudo hacer muñeco con {}", ruta.rsplit('/').next().unwrap_or(ruta))); }
        ok
    }
    /// gmrgArmar: los cuerpos en la pose de reposo del modelo, en `pos` con el giro `q`
    pub(crate) fn gr_armar(&mut self, m: &mut Motor3d, ruta: &str, pos: [f32; 3], q: [f32; 4]) -> bool {
        // (la malla con piel: se arma ahora, que hay motor)
        if self.gm_piel_pub(m, ruta).map_or(true, |md| md.piel.is_none()) { return false; }
        let Some(gm) = self.gmod.gm.as_ref() else { return false };
        let Some(b) = gm.archivo(&format!("{}.phy", &ruta[..ruta.len().saturating_sub(4)])) else { return false };
        let Some(md) = gm.modelo(ruta) else { return false };
        let ph = gmf::phy(&b); let texto = texto_phy(&b);
        let w = jxgmod::modelos::pose_w(&md, 0, 0.0); let nb = w.len().min(md.m.huesos.len()); if nb == 0 { return false; }
        let base0 = mapa::trs(pos, q, [1.0; 3]);
        let b0: Vec<M4> = (0..nb).map(|i| m4::mul(&base0, &a_m4(&w[i]))).collect();
        let padres: Vec<i32> = md.m.huesos.iter().take(nb).map(|h| h.pa).collect();
        let nombres: Vec<String> = md.m.huesos.iter().take(nb).map(|h| h.n.to_lowercase()).collect();
        // (el peso: el del .phy, pero con un total de al menos 45 kg y 2 kg por pieza: con piezas de 1 kg las uniones las
        // sacudían sin parar)
        let ms = masas(&texto); let tot: f64 = ms.values().sum(); let k_masa = if tot > 0.0 && tot < 45.0 { 45.0 / tot } else { 1.0 };
        self.gmod.rag_sig += 1; let grupo = GRUPO0 + self.gmod.rag_sig;
        let mut cuerpos: Vec<Option<usize>> = vec![None; ph.solidos.len()]; let mut lista: Vec<CuerpoRag> = vec![]; let mut por_hueso: HashMap<usize, usize> = HashMap::new();
        for (s, piezas) in ph.solidos.iter().enumerate() {
            let Some(k) = ph.hueso.get(s).cloned().flatten().and_then(|n| nombres.iter().position(|x| *x == n)) else { continue };
            if piezas.is_empty() || por_hueso.contains_key(&k) { continue; }
            let bw = b0[k]; let (qb, sc) = giro_de(&bw); let o = [bw[12] as f64, bw[13] as f64, bw[14] as f64];
            // (los puntos del sólido están en el espacio de su hueso, en pulgadas y con los ejes de Source)
            let mut pts: Vec<[f64; 3]> = vec![];
            for f in piezas { for &[x, y, z] in f { if (x + y + z).is_finite() && x.abs() + y.abs() + z.abs() < 6000.0 { pts.push([(y * GS * sc) as f64, (z * GS * sc) as f64, (x * GS * sc) as f64]); } } }
            if pts.len() < 4 { continue; }
            let paso = (pts.len() / 600).max(1); let pts: Vec<[f64; 3]> = pts.into_iter().step_by(paso).collect();
            let (casco, c, _) = jxjuego::forma::casco_de_puntos(&pts, false);
            let masa = (ms.get(&s).copied().unwrap_or(4.0).max(0.1) * k_masa).clamp(2.0, 400.0);
            let mut cu = Cuerpo::nuevo(Arc::new(Forma::Casco(casco)), masa, OpCuerpo { fric: 0.9, rest: 0.02, damp: 0.15, ang_damp: 0.92, grupo });
            let cr = fz::rot(qb, c); cu.pos = [o[0] + cr[0], o[1] + cr[1], o[2] + cr[2]]; cu.q = qb; cu.prev_pos = cu.pos; cu.prev_q = cu.q;
            cu.no_cruza = true; cu.vel = [0.0, -0.5, 0.0];
            // (inercia mínima, la de una bola de 8 cm con su peso: las puntas finas —dedos, colas— casi no tienen y cualquier
            // corrección de la unión las hacía girar sin parar)
            let i_max = 1.0 / (0.4 * masa * 0.08 * 0.08); for e in 0..3 { cu.inv_i[e] = cu.inv_i[e].min(i_max); }
            let (cp, cq) = (cu.pos, cu.q); let id = self.fis.agregar(cu);
            let off = m4::mul(&m4::inv(&trs64(cp, cq)), &bw);
            cuerpos[s] = Some(lista.len()); por_hueso.insert(k, lista.len()); lista.push(CuerpoRag { id, k, off });
        }
        if lista.len() < 2 { for c in &lista { self.fis.quitar(c.id); } return false; }
        // las uniones: las del .phy; las que falten, con el antepasado más cercano que tenga cuerpo
        let mut hijos: std::collections::HashSet<usize> = Default::default();
        let unir = |fis: &mut fz::Fisica, a: usize, bi: usize, lim: Option<[f64; 6]>, hijos: &mut std::collections::HashSet<usize>| {
            if a == bi { return; } let (ca, cb) = (&lista[a], &lista[bi]);
            let (wb, wa) = (b0[cb.k], b0[ca.k]); let pt = [wb[12] as f64, wb[13] as f64, wb[14] as f64];
            let mut ax = [pt[0] - wa[12] as f64, pt[1] - wa[13] as f64, pt[2] - wa[14] as f64]; if (ax[0] * ax[0] + ax[1] * ax[1] + ax[2] * ax[2]).sqrt() < 1e-4 { ax = [0.0, 1.0, 0.0]; }
            let g = |x: f64| x.abs().to_radians();
            // (las de pocos grados —o trabadas— se abren un poco: la referencia de los límites acá es la pose en que se armó, y
            // una unión casi rígida entre piezas livianas vibra)
            let (swing, twist) = match lim { Some(l) => ((g(l[2]).max(g(l[3])).max(g(l[4])).max(g(l[5]))).clamp(0.35, 1.6), (g(l[0]).max(g(l[1]))).clamp(0.25, 1.2)), None => (0.7, 0.4) };
            fis.unir(ca.id, cb.id, pt, ax, OpUnion { swing, twist, ..Default::default() }); hijos.insert(bi);
        };
        for (pa, hi, lim) in restricciones(&texto) { if let (Some(Some(a)), Some(Some(bi))) = (cuerpos.get(pa), cuerpos.get(hi)) { unir(&mut self.fis, *a, *bi, Some(lim), &mut hijos); } }
        for i in 0..lista.len() {
            if hijos.contains(&i) { continue; }
            let mut p = padres[lista[i].k]; while p >= 0 && !por_hueso.contains_key(&(p as usize)) { p = padres[p as usize]; }
            if p >= 0 { let a = por_hueso[&(p as usize)]; unir(&mut self.fis, a, i, None, &mut hijos); }
        }
        // los huesos sin cuerpo: su giro relativo al padre en esta pose (siguen al padre); la raíz del modelo, relativa al primer cuerpo
        let l: Vec<M4> = (0..nb).map(|i| { let p = padres[i]; m4::mul(&m4::inv(if p >= 0 && (p as usize) < nb { &b0[p as usize] } else { &base0 }), &b0[i]) }).collect();
        let r0 = m4::mul(&m4::inv(&b0[lista[0].k]), &base0);
        self.gmod.rags.push(RagGm { ruta: ruta.to_string(), cuerpos: lista, por_hueso, l, raiz: 0, r0, padres });
        true
    }
    /// gmrgPaso: los que perdieron sus cuerpos (cayeron afuera del mapa, se borraron) se sueltan enteros
    pub(crate) fn gr_paso(&mut self) {
        let fis = &mut self.fis; let mut quitar = vec![];
        for (i, r) in self.gmod.rags.iter().enumerate() { if r.cuerpos.iter().any(|c| fis.cuerpo(c.id).map_or(true, |b| b.muerto)) { quitar.push(i); } }
        for i in quitar.into_iter().rev() { let r = self.gmod.rags.remove(i); for c in r.cuerpos { self.fis.quitar(c.id); } }
    }
    /// borrar el muñeco que tiene ese cuerpo (la Tool Gun: Remove); true si había uno
    pub(crate) fn gr_quitar_de(&mut self, cuerpo: u32) -> bool {
        let Some(i) = self.gmod.rags.iter().position(|r| r.tiene(cuerpo)) else { return false };
        let r = self.gmod.rags.remove(i); for c in r.cuerpos { self.fis.quitar(c.id); } true
    }
    /// (para las pruebas) el último muñeco: cuántas piezas, su tamaño (la caja de los centros, m), la velocidad más alta de una
    /// pieza (m/s, también la de giro por su radio) y lo más bajo de sus piezas
    pub fn gr_info(&self) -> Option<(usize, f32, f32, f32)> {
        let r = self.gmod.rags.last()?; let (mut lo, mut hi, mut v, mut piso) = ([f32::MAX; 3], [f32::MIN; 3], 0.0f32, f32::MAX);
        for c in &r.cuerpos { let b = self.fis.cuerpo(c.id)?; for e in 0..3 { lo[e] = lo[e].min(b.pos[e] as f32); hi[e] = hi[e].max(b.pos[e] as f32); }
            let lv = (b.vel[0] * b.vel[0] + b.vel[1] * b.vel[1] + b.vel[2] * b.vel[2]).sqrt() as f32; let la = (b.ang[0] * b.ang[0] + b.ang[1] * b.ang[1] + b.ang[2] * b.ang[2]).sqrt() as f32 * b.r as f32;
            v = v.max(lv).max(la); let a = b.aabb(); piso = piso.min(a[1] as f32); }
        Some((r.cuerpos.len(), ((hi[0] - lo[0]).powi(2) + (hi[1] - lo[1]).powi(2) + (hi[2] - lo[2]).powi(2)).sqrt(), v, piso))
    }
    /// (para las pruebas) el centro del último muñeco
    pub fn gr_centro(&self) -> Option<[f32; 3]> { let r = self.gmod.rags.last()?; let b = self.fis.cuerpo(r.cuerpos[r.raiz].id)?; Some([b.pos[0] as f32, b.pos[1] as f32, b.pos[2] as f32]) }
    /// borrar todos (Borrar todo, cambiar de mapa)
    pub(crate) fn gr_quitar_todos(&mut self) { for r in std::mem::take(&mut self.gmod.rags) { for c in r.cuerpos { self.fis.quitar(c.id); } } }
    /// gmrgHuesos: los huesos de cada muñeco salen de sus cuerpos (entre los dos últimos pasos de la física), y la malla con piel
    pub(crate) fn gr_items(&self, items: &mut Vec<ItemDin>) {
        let t = (self.acum_fis / PASO_FIS).clamp(0.0, 1.0) as f64;
        for r in &self.gmod.rags {
            let Some(Some(md)) = self.gmod.mods.modelos.get(&r.ruta) else { continue }; if md.piel.is_none() { continue; }
            let Some(mdl) = self.gmod.gm.as_ref().and_then(|g| g.modelo(&r.ruta)) else { continue };
            let cuerpo = |c: &CuerpoRag| -> Option<M4> {
                let b = self.fis.cuerpo(c.id)?;
                let p = [b.prev_pos[0] + (b.pos[0] - b.prev_pos[0]) * t, b.prev_pos[1] + (b.pos[1] - b.prev_pos[1]) * t, b.prev_pos[2] + (b.pos[2] - b.prev_pos[2]) * t];
                let (q0, mut q1) = (b.prev_q, b.q); if q0[0] * q1[0] + q0[1] * q1[1] + q0[2] * q1[2] + q0[3] * q1[3] < 0.0 { q1 = [-q1[0], -q1[1], -q1[2], -q1[3]]; }
                let q = fz::qnorm([q0[0] + (q1[0] - q0[0]) * t, q0[1] + (q1[1] - q0[1]) * t, q0[2] + (q1[2] - q0[2]) * t, q0[3] + (q1[3] - q0[3]) * t]);
                Some(m4::mul(&trs64(p, q), &c.off))
            };
            let Some(braiz) = cuerpo(&r.cuerpos[r.raiz]) else { continue };
            let base = m4::mul(&braiz, &r.r0); let ib = m4::inv(&base);
            let nb = r.l.len(); let mut w: Vec<M4> = Vec::with_capacity(nb);
            for i in 0..nb {
                let m = match r.por_hueso.get(&i).and_then(|&c| cuerpo(&r.cuerpos[c])) { Some(m) => m, None => { let p = r.padres[i]; m4::mul(if p >= 0 && (p as usize) < i { &w[p as usize] } else { &base }, &r.l[i]) } };
                w.push(m);
            }
            // (las matrices de piel en el espacio del modelo de Source: W·p2b)
            let pieles: Vec<[f32; 12]> = (0..nb).map(|i| gmf::mul34(&de_m4(&m4::mul(&ib, &w[i])), &mdl.m.huesos[i].p2b)).collect();
            Self::gm_items_modelo_pub(md, &base, &pieles, items);
        }
    }
}

#[cfg(test)]
mod pruebas {
    #[test]
    fn restricciones_del_phy() {
        let t = "solid {\n\"index\" \"0\"\n\"name\" \"pelvis\"\n\"mass\" \"10.5\"\n}\nragdollconstraint {\n\"parent\" \"0\"\n\"child\" \"1\"\n\"xmin\" \"-30\"\n\"xmax\" \"30\"\n\"ymin\" \"-12\"\n\"ymax\" \"45\"\n\"zmin\" \"0\"\n\"zmax\" \"0\"\n}";
        let r = super::restricciones(t); assert_eq!(r.len(), 1); assert_eq!((r[0].0, r[0].1), (0, 1)); assert_eq!(r[0].2, [-30.0, 30.0, -12.0, 45.0, 0.0, 0.0]);
        assert_eq!(super::masas(t).get(&0).copied(), Some(10.5));
    }
    #[test]
    fn ida_y_vuelta_de_matrices() {
        let s = [0.0, -1.0, 0.0, 10.0, 1.0, 0.0, 0.0, -4.0, 0.0, 0.0, 1.0, 30.0f32];
        let v = super::de_m4(&super::a_m4(&s)); for i in 0..12 { assert!((v[i] - s[i]).abs() < 1e-4, "{i}: {} vs {}", v[i], s[i]); }
        let (q, sc) = super::giro_de(&super::a_m4(&s)); assert!((sc - 1.0).abs() < 1e-5); let l = q.iter().map(|x| x * x).sum::<f64>(); assert!((l - 1.0).abs() < 1e-6);
    }
}
