//! Lo que el Lua de los addons dibuja en triángulos (render3d.rs del crate de GMod y sus partículas) en el motor: cada tanda
//! con la textura y el modo de su material (como gmrMat de la web: $additive suma, $translucent/$alpha mezcla, $alphatest
//! recorta, los sprites suman; sin textura, uno hecho acá según el nombre: brillos, rayos o blanco), en bloques EF_LUA. El
//! 2D sobre un plano (cam.Start3D2D) se pinta con el mismo pintor de la HUD (gm_pintar_2d) y cada vértice se lleva al plano.
use super::*;
use jxmotor::escena::{Escena, Cabecera, Tex, EF_LUA, LUA_CAB};

/// las texturas hechas acá (cuando el material no está): un brillo redondo, un rayo (borde suave a los costados) y un disco
const TEX_BRILLO_GM: i64 = -5_000_008; const TEX_RAYO_GM: i64 = -5_000_009; const TEX_DISCO_GM: i64 = -5_000_010;
/// (sin textura: la blanca del motor)
const TEX_BLANCA: i64 = -9_999_999;

/// cómo se dibuja un material: textura, modo (0 alfa, 1 suma, 2 recorte) y su color ($color, $alpha)
pub type MatTri = (i64, u8, [f32; 4]);

/// la textura hecha acá de un tipo (64 × 64 RGBA)
fn tex_proc(tipo: u8) -> Vec<u8> {
    let mut px = vec![0u8; 64 * 64 * 4];
    for y in 0..64 { for x in 0..64 {
        let (fx, fy) = ((x as f32 + 0.5) / 32.0 - 1.0, (y as f32 + 0.5) / 32.0 - 1.0);
        let a = match tipo {
            0 => { let d = (fx * fx + fy * fy).sqrt(); if d >= 1.0 { 0.0 } else if d < 0.3 { 1.0 - d / 0.3 * 0.4 } else { 0.6 * (1.0 - (d - 0.3) / 0.7) } }
            1 => (1.0 - fx.abs()).max(0.0),
            _ => { let d = (fx * fx + fy * fy).sqrt(); ((1.0 - d) * 32.0).clamp(0.0, 1.0) }
        };
        let i = (y * 64 + x) * 4; px[i] = 255; px[i + 1] = 255; px[i + 2] = 255; px[i + 3] = (a * 255.0) as u8;
    } }
    px
}
/// (el color de un halo, en 8 bits: la llave de su material)
fn halo_k(c: [f32; 4]) -> [u8; 3] { [0, 1, 2].map(|i| (c[i] * c[3].max(0.25)).clamp(0.0, 1.0).mul_add(255.0, 0.5) as u8) }
/// halo.Add: copias sumadas de las piezas del objeto, apenas más grandes alrededor de su centro (un brillo de su color en el borde)
pub(crate) fn halo_items(items: &mut Vec<jxmotor::escena::ItemDin>, desde: usize, mat: i64, c: [f32; 3]) {
    let n = items.len(); if n <= desde { return; }
    let r = items[desde..n].iter().map(|i| i.esf[3]).fold(0.05f32, f32::max);
    let k = 1.0 + (0.035 / r).clamp(0.012, 0.12);
    for i in desde..n {
        let mut it = items[i].clone(); it.mat = mat; it.fl |= jxmotor::escena::FL_SIN_SOMBRA;
        for col in 0..3 { for f in 0..3 { it.mm[col * 4 + f] *= k; } }
        for f in 0..3 { it.mm[12 + f] = it.mm[12 + f] * k + (1.0 - k) * c[f]; }
        it.esf[3] *= k; items.push(it);
    }
}
/// (el nombre dice qué es cuando el material no está en ningún lado: brillos, rayos o blanco)
fn por_nombre(k: &str) -> (i64, u8) {
    let hay = |l: &[&str]| l.iter().any(|w| k.contains(w));
    if hay(&["smoke", "dust", "cloud", "fog", "blood"]) { return (TEX_BRILLO_GM, 0); }
    if hay(&["laser", "beam", "tracer", "trail", "physbeam", "electric", "lightning", "bolt", "cable", "rope", "line", "tesla", "plasma", "energy"]) { return (TEX_RAYO_GM, 1); }
    if k.starts_with("sprite") || hay(&["glow", "flare", "light", "spark", "particle", "fire", "flame", "muzzle", "orb", "ball", "halo", "shine", "star", "core", "dot", "ring", "sun"]) { return (TEX_BRILLO_GM, 1); }
    (TEX_BLANCA, 0)
}

impl Juego {
    /// (una vez) las texturas hechas acá
    fn gm_tex_proc(&mut self, m: &mut Motor3d) {
        if self.gmod.mods.procs { return; }
        self.gmod.mods.procs = true;
        for (id, t) in [(TEX_BRILLO_GM, 0u8), (TEX_RAYO_GM, 1), (TEX_DISCO_GM, 2)] {
            let tex = Tex { id, n: format!("gm:proc{t}"), w: 64, h: 64, a: 1, o: 0 };
            let cab = Cabecera { mapa: String::new(), w: 0, h: 0, cam: None, luz: None, mallas: vec![], mats: vec![], texs: vec![tex], lms: vec![], items: vec![], agua: None, cielo: None };
            let _ = unsafe { m.cargar(&Escena { c: cab, datos: tex_proc(t) }) };
        }
    }
    /// el material de una tanda (gmrMat): None si no se dibuja (los de pantalla, los de refracción, $nodraw)
    fn gm_mat_tri(&mut self, m: &mut Motor3d, nombre: &str) -> Option<MatTri> {
        let (nombre, suma) = match nombre.strip_suffix("#suma") { Some(n) => (n, true), None => (nombre, false) };
        // (un render target —o un material que lo muestra—: su textura, dibujada por el motor)
        if let Some(rt) = jxgmod::rt::de_material(nombre) { let id = self.gm_rt_id(&rt); return Some((id, if suma { 1 } else { 0 }, [1.0; 4])); }
        let k = nombre.to_lowercase().replace('\\', "/"); let k = k.trim_start_matches('/').trim_start_matches("materials/").to_string();
        let fz = |r: MatTri| -> Option<MatTri> { Some(if suma { (r.0, 1, r.2) } else { r }) };
        match k.as_str() { "__color" => return fz((TEX_BLANCA, 0, [1.0; 4])), "__disco" => return fz((TEX_DISCO_GM, 0, [1.0; 4])), _ => {} }
        if k.starts_with("pp/") || k.contains("screenspace") || k.contains("_rt_") || ["combine_binocoverlay", "tp_eyefx", "invuln_overlay"].iter().any(|x| k.contains(x)) { return None; }
        if ["refract", "dudv", "strider_pinch", "heatwave", "heathaze", "shockwave_warp"].iter().any(|x| k.contains(x)) { return None; }
        if k.ends_with(".png") || k.ends_with(".jpg") {
            let t = self.gm_textura(m, &format!("materials/{k}")).or_else(|| self.gm_textura(m, &k));
            return match t { Some((t, ..)) => fz((t, 0, [1.0; 4])), None => fz((TEX_BLANCA, 0, [1.0; 4])) };
        }
        let kb = k.trim_end_matches(".vmt").trim_end_matches(".vtf").to_string();
        let v = self.gm_vmt(&kb, &[]);
        if let Some(v) = &v { if v.nodraw || v.shader.to_lowercase().contains("refract") { return None; } }
        let base = v.as_ref().and_then(|v| v.base.clone()).unwrap_or_else(|| kb.clone());
        let tex = self.gm_textura(m, &base).or_else(|| if base != kb { self.gm_textura(m, &kb) } else { None });
        let modo_vmt = |v: &jxgmod::formatos::Vmt, def: u8| -> u8 {
            if v.suma { 1 } else if v.trans || v.alfa < 0.99 { 0 } else if v.corte { 2 } else if v.shader.to_lowercase().starts_with("sprite") { 1 } else if v.vcolor { 0 } else { def }
        };
        let col = v.as_ref().map(|v| { let c = v.color.unwrap_or([1.0; 3]); [c[0], c[1], c[2], v.alfa] }).unwrap_or([1.0; 4]);
        match tex {
            Some((t, ..)) => { let modo = match &v { Some(v) => modo_vmt(v, 2), None => if k.starts_with("sprite") { 1 } else { 0 } }; fz((t, modo, col)) }
            None => { let (t, md) = por_nombre(&kb); let modo = v.as_ref().map(|v| modo_vmt(v, md)).unwrap_or(md); fz((t, modo, col)) }
        }
    }
    /// (antes del cuadro) los materiales de las tandas que faltan y los de los halos
    pub(crate) fn gm_mats_tri(&mut self, m: &mut Motor3d) {
        let cols: Vec<[u8; 3]> = self.gmod.mods.dib.halos.iter().map(|h| halo_k(h.1)).filter(|k| !self.gmod.mods.mats_halo.contains_key(k)).collect();
        for k in cols {
            if self.gmod.mods.mats_halo.len() >= 64 || self.gmod.mods.mats_halo.contains_key(&k) { continue; }
            let id = self.gm_id_pub(); let c = [k[0] as f32 / 255.0 * 0.55, k[1] as f32 / 255.0 * 0.55, k[2] as f32 / 255.0 * 0.55, 1.0];
            let mat = jxmotor::escena::Mat { ti: [0.0; 12], pbr: [0.9, 0.0, 0.04], fol: 0, id, t2: -1, terr: None, c, st: [1.0, 1.0, 0.0, 0.0], t: -1, blend: 0, cut: 0, unlit: 1, add: 1, agua: 0, em: [0.0; 3] };
            let cab = Cabecera { mapa: String::new(), w: 0, h: 0, cam: None, luz: None, mallas: vec![], mats: vec![mat], texs: vec![], lms: vec![], items: vec![], agua: None, cielo: None };
            if unsafe { m.cargar(&Escena { c: cab, datos: vec![] }) }.is_ok() { self.gmod.mods.mats_halo.insert(k, id); }
        }
        if self.gmod.mods.dib.tris.is_empty() { return; }
        self.gm_tex_proc(m);
        let nombres: Vec<String> = self.gmod.mods.dib.tris.iter().map(|t| t.mat.clone()).filter(|k| !self.gmod.mods.mats_tri.contains_key(k)).collect();
        for k in nombres { if self.gmod.mods.mats_tri.len() >= 600 { break; } if self.gmod.mods.mats_tri.contains_key(&k) { continue; } let x = self.gm_mat_tri(m, &k); self.gmod.mods.mats_tri.insert(k, x); }
    }
    /// halo.Add: el material del color con que se resalta este objeto (si lo resaltaron en este cuadro)
    pub(crate) fn gm_halo_de(&self, o: &Obj) -> Option<i64> {
        let d = &self.gmod.mods.dib; if d.halos.is_empty() { return None; }
        GM_OBJ.with(|x| { let x = x.borrow(); d.halos.iter().find(|h| x.get(&h.0) == Some(&o.id)).and_then(|h| self.gmod.mods.mats_halo.get(&halo_k(h.1)).copied()) })
    }
    /// la textura de un render target (una por nombre)
    pub(crate) fn gm_rt_id(&mut self, n: &str) -> i64 {
        if let Some(&id) = self.gmod.mods.rt_ids.get(n) { return id; }
        let id = self.gm_id_pub(); self.gmod.mods.rt_ids.insert(n.to_string(), id); id
    }
    /// los render targets de los addons (gmod/rt.rs): de las vistas pedidas, una por cuadro (por turno) a su textura, a
    /// lo sumo de 512 px; `fov_cam`: el de la cámara (grados, vertical), para las que no dicen el suyo
    pub(crate) fn gm_vistas_rt(&mut self, m: &mut Motor3d, fov_cam: f32, lejos: f32) {
        let v = jxgmod::rt::vistas();
        self.gmod.mods.pip = v.iter().find_map(|x| x.rect);
        if v.is_empty() { m.poner_vista_rt(None); return; }
        let i = self.gmod.mods.rt_turno % v.len(); self.gmod.mods.rt_turno = self.gmod.mods.rt_turno.wrapping_add(1); let x = v[i].clone();
        let (w, h) = match &x.rt {
            Some(n) => jxgmod::rt::lista().into_iter().find(|r| &r.0 == n).map(|r| (r.1 as f32, r.2 as f32)).unwrap_or((512.0, 512.0)),
            None => { let r = x.rect.unwrap_or([0.0, 0.0, 256.0, 256.0]); (r[2] as f32 * self.gmod.escala, r[3] as f32 * self.gmod.escala) }
        };
        let k = (512.0 / w.max(h).max(1.0)).min(1.0); let (w, h) = ((w * k).max(16.0) as i32, (h * k).max(16.0) as i32);
        let id = self.gm_rt_id(x.rt.as_deref().unwrap_or("__pip"));
        // (el fov de GMod es el horizontal de una pantalla 4:3: el vertical sale de ahí)
        let fovy = if x.fov > 1.0 { 2.0 * (((x.fov as f32).to_radians() / 2.0).tan() * 0.75).atan() } else { fov_cam.to_radians() };
        let p = crate::comun::persp(fovy, w as f32 / h as f32, 0.05, lejos.max(50.0));
        let o = [x.pos.x as f32, x.pos.y as f32, x.pos.z as f32];
        let vista = jxmotor::mat::mirar(o, [o[0] + x.fwd.x as f32, o[1] + x.fwd.y as f32, o[2] + x.fwd.z as f32], [x.arriba.x as f32, x.arriba.y as f32, x.arriba.z as f32]);
        m.poner_vista_rt(Some(jxmotor::escena::VistaRt { vp: jxmotor::mat::mul(&p, &vista), tex: id, w, h }));
    }
    /// ¿la textura es de un render target? (su origen está abajo: se da vuelta la v)
    pub(crate) fn gm_es_rt(&self, tex: i64) -> bool { self.gmod.mods.rt_ids.values().any(|&i| i == tex) }
    /// los bloques EF_LUA del cuadro: las tandas del Lua y el 2D de sus planos
    pub(crate) fn gmod_bloques(&self, l: Option<&Letras>, ef: &mut Vec<(u32, Vec<f32>)>, cam: [f32; 3]) {
        let d = &self.gmod.mods.dib;
        for t in &d.tris {
            let Some(Some((tex, modo, c))) = self.gmod.mods.mats_tri.get(&t.mat) else { continue };
            if t.v.len() < 3 { continue; }
            let mut b = Vec::with_capacity(LUA_CAB + t.v.len() * 9);
            b.extend_from_slice(&[*tex as f32, *modo as f32, if t.sin_z { 1.0 } else { 0.0 }, 0.0]);
            let rt = self.gm_es_rt(*tex);
            for v in &t.v { b.extend_from_slice(&[v[0], v[1], v[2], v[3] * c[0], v[4] * c[1], v[5] * c[2], v[6] * c[3], v[7], if rt { 1.0 - v[8] } else { v[8] }]); }
            ef.push((EF_LUA, b));
        }
        let Some(l) = l else { return };
        for pl in &d.planos {
            // (como en GMod, el 2D sobre un plano se ve sólo de frente: del lado de su arriba, y × x)
            let n = pl.ey.cross(pl.ex); let c = V3 { x: cam[0] as f64, y: cam[1] as f64, z: cam[2] as f64 };
            if c.sub(pl.o).dot(n) < 0.0 { continue; }
            let (mut u, mut extra) = (vec![], vec![]);
            self.gm_pintar_2d(l, &pl.cmds, 1.0, &mut u, &mut extra);
            let al = |x: f32, y: f32| { let p = pl.o.add(pl.ex.scale(x as f64)).add(pl.ey.scale(y as f64)); [p.x as f32, p.y as f32, p.z as f32] };
            for (tex, v) in std::iter::once((jxmotor::gpu::TEX_LETRAS, u)).chain(extra) {
                if v.len() < 24 { continue; }
                let mut b = Vec::with_capacity(LUA_CAB + v.len() / 8 * 9);
                b.extend_from_slice(&[tex as f32, 0.0, if pl.sin_z { 1.0 } else { 0.0 }, 0.0]);
                for q in v.chunks_exact(8) { let p = al(q[0], q[1]); b.extend_from_slice(&[p[0], p[1], p[2], q[4], q[5], q[6], q[7], q[2], q[3]]); }
                ef.push((EF_LUA, b));
            }
        }
    }
}

#[cfg(test)]
mod pruebas {
    #[test]
    fn texturas_hechas_y_nombres() {
        let b = super::tex_proc(0); assert_eq!(b.len(), 64 * 64 * 4);
        assert!(b[(32 * 64 + 32) * 4 + 3] > 200 && b[3] == 0, "brillo: lleno en el medio, nada en la esquina");
        let r = super::tex_proc(1); assert!(r[(32 * 64 + 32) * 4 + 3] > 240 && r[(32 * 64) * 4 + 3] < 10, "rayo: borde suave a los costados");
        assert_eq!(super::por_nombre("effects/laser1"), (super::TEX_RAYO_GM, 1));
        assert_eq!(super::por_nombre("particle/smokesprites_0001"), (super::TEX_BRILLO_GM, 0));
        assert_eq!(super::por_nombre("models/debug/x"), (super::TEX_BLANCA, 0));
    }
    #[test]
    fn halo_alrededor_del_centro() {
        let mut mm = jxmotor::mat::id(); mm[12] = 2.0; mm[13] = 1.0;
        let mut v = vec![jxmotor::escena::ItemDin { m: 1, s0: 0, sn: 3, mat: 7, mm, esf: [2.0, 1.0, 0.0, 0.5], fl: 0, h: vec![] }];
        super::halo_items(&mut v, 0, 99, [2.0, 1.0, 0.0]);
        assert_eq!(v.len(), 2); let h = &v[1];
        assert_eq!(h.mat, 99); assert!((h.mm[0] - 1.07).abs() < 1e-4, "{}", h.mm[0]);
        assert!((h.mm[12] - 2.0).abs() < 1e-5 && (h.mm[13] - 1.0).abs() < 1e-5, "el centro no se mueve");
        assert_eq!(super::halo_k([1.0, 0.0, 0.0, 1.0]), [255, 0, 0]);
    }
}
