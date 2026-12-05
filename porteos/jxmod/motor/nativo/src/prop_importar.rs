//! Tus props importados (propimportar.js), hijo de comun.rs: un modelo .glb / .gltf / .obj (con su .mtl y sus texturas, o
//! el .zip tal cual lo baja Sketchfab) como un prop más. En Props → Importados → «Importar prop»: el selector de archivos
//! de Android (Archivo.java; en la compu, el último que haya en la carpeta «importar» de los datos); se lee con el lector
//! de los accesorios (accesorio.rs) en otro hilo, y en la ventana se elige el nombre y el tamaño (el suyo si es razonable
//! —de 5 cm a 20 m—; si no, 1 m) mirando la vista previa. Queda como un prop más: cae, choca con el casco convexo de su
//! malla, pesa según su tamaño (la caja por 180 kg/m³, entre 1 y 800 kg; flota como la madera), se agarra con la Physics
//! Gun, se congela, se borra y se guarda con el mapa. Se guarda en datos/props, en el formato de los personajes importados
//! de la web con un solo hueso «Prop» (el id es la huella del paquete: el mismo modelo, el mismo id en todos lados), y en
//! la sala los demás lo bajan del que lo puso, de a pedazos, como los accesorios.
use super::*;
use super::personajes::accesorio::{self, Leido, MatI};
use serde_json::{json, Value};
use std::sync::{Arc, Mutex};

/// más que eso no se acepta (un mueble de Sketchfab bien hecho anda por 2 a 80 mil)
pub const PRI_TRIS: usize = 300_000;
/// la categoría de Props donde están (ui.js: spawnSubs, «Importados»)
pub const CAT_PRI: &str = "Importados";
/// los ids en el motor: la vista previa de la ventana y, de a 2000, cada prop armado
const ID_PRI: i64 = -6_500_000;
pub const TEX_PRI_VISTA: i64 = ID_PRI;
/// el lado de la vista previa (el ícono del menú es la mitad: ICO)
pub const VISTA: u32 = 192;

pub struct MetaP { pub id: String, pub n: String, pub tam: f32, pub tris: usize, pub fecha: u64 }
/// lo que termina en otro hilo: lo leído (con la vista previa), lo guardado (meta, paquete e ícono) o qué falló
enum Hecho { Leido(Leido, Vec<u8>), Guardado(MetaP, Vec<u8>, Vec<u8>), Error(String) }
/// la ventana de importar (priAbrir)
pub struct VentanaPri {
    pub leido: Option<Leido>, pub vista: Option<Vec<u8>>, pub nombre: String, pub tam: f32, pub tris: usize,
    /// lo que dice abajo (o arriba, mientras lee), si es un error, si está leyendo o guardando
    pub estado: String, pub mal: bool, pub ocupado: bool, pub guardando: bool, pub vista_subida: bool,
    /// dónde quedó cada cosa al dibujarla: la ventana, cerrar, el nombre, la barra del tamaño, Cancelar y Guardar
    pub cajas: [[f32; 4]; 6],
}
#[derive(Default)]
pub struct Pri {
    pub lista: Vec<MetaP>, packs: HashMap<String, Vec<u8>>, icos: HashMap<String, Option<Vec<u8>>>, sig: i64,
    pub ven: Option<VentanaPri>, trabajo: Option<Arc<Mutex<Option<Hecho>>>>,
    /// esperando lo que se elige en el selector de Android (para un prop o, `para_acc`, para un accesorio)
    pub eligiendo: bool, para_acc: bool,
    /// (o para un personaje: pj_importar.rs)
    pub para_pj: bool,
    /// borrar uno: el primer toque en su cruz pide el segundo (cuál y hasta cuándo)
    pub borrar: Option<(String, f32)>,
    /// la red (como los accesorios): los que pedí (cuándo y cuántas veces), los pedazos que llegan, lo que mando, y los
    /// objetos de otros que esperan su paquete (clave, nombre, dónde, giro, de quién, desde cuándo)
    pidiendo: HashMap<String, (f32, u32)>, partes: HashMap<String, (usize, Vec<Option<String>>, f32)>, enviando: Vec<(String, Vec<String>, usize, f32)>,
    esperan: Vec<(String, String, [f64; 3], [f64; 4], String, f32)>, pub t: f32,
}

/// el tamaño en la barra va en escala logarítmica (5 cm a 20 m)
pub fn tam_de(f: f32) -> f32 { 0.05 * 400f32.powf(f.clamp(0.0, 1.0)) }
pub fn barra_de(t: f32) -> f32 { ((t.max(0.05) / 0.05).ln() / 400f32.ln()).clamp(0.0, 1.0) }
/// priMetros: 35 cm, 1,25 m, 12,5 m
pub fn metros(t: f32) -> String {
    if t < 1.0 { format!("{} cm", (t * 100.0).round()) } else if t < 10.0 { format!("{:.2} m", t).replace('.', ",") } else { format!("{:.1} m", t).replace('.', ",") }
}
fn id_ok(g: &str) -> bool { (6..=40).contains(&g.len()) && g.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_') }
/// 12345 → «12.345»
pub fn miles(n: usize) -> String { let s = n.to_string(); let b = s.as_bytes(); let mut o = String::new(); for (i, c) in b.iter().enumerate() { if i > 0 && (b.len() - i) % 3 == 0 { o.push('.'); } o.push(*c as char); } o }

/// priRetrato: tres cuartos de frente y un poco desde arriba, dibujado por software (con sus texturas, la luz desde arriba a
/// la izquierda y el z-buffer) sobre transparente: `lado` × `lado` en RGBA
pub fn retrato(c: &accesorio::Crudo, lado: u32) -> Vec<u8> {
    let s = lado as usize; let n = c.pos.len() / 3; let mut px = vec![0u8; s * s * 4]; if n == 0 { return px; }
    let (a, b) = (0.6f32, 0.38f32); let (ca, sa, cb, sb) = (a.cos(), a.sin(), b.cos(), b.sin());
    let rot = |x: f32, y: f32, z: f32| -> [f32; 3] { let x1 = ca * x + sa * z; let z1 = -sa * x + ca * z; [x1, cb * y - sb * z1, sb * y + cb * z1] };
    let mut q = vec![[0f32; 3]; n]; let (mut x0, mut x1, mut y0, mut y1) = (f32::INFINITY, f32::NEG_INFINITY, f32::INFINITY, f32::NEG_INFINITY);
    for (i, qi) in q.iter_mut().enumerate() { let r = rot(c.pos[i * 3], c.pos[i * 3 + 1], c.pos[i * 3 + 2]); x0 = x0.min(r[0]); x1 = x1.max(r[0]); y0 = y0.min(r[1]); y1 = y1.max(r[1]); *qi = r; }
    let w = (x1 - x0).max(y1 - y0).max(1e-6); let (cx, cy) = ((x0 + x1) / 2.0, (y0 + y1) / 2.0); let k = s as f32 * 0.88 / w; let h = s as f32 / 2.0;
    let sp: Vec<[f32; 3]> = q.iter().map(|r| [(r[0] - cx) * k + h, h - (r[1] - cy) * k, r[2]]).collect();
    let con_n = c.nor.len() == n * 3; let con_uv = c.uv.len() == n * 2;
    let nr: Vec<[f32; 3]> = if con_n { (0..n).map(|i| rot(c.nor[i * 3], c.nor[i * 3 + 1], c.nor[i * 3 + 2])).collect() } else { vec![] };
    let luz = { let l = [-0.35f32, 0.72, 0.6]; let m = (l[0] * l[0] + l[1] * l[1] + l[2] * l[2]).sqrt(); [l[0] / m, l[1] / m, l[2] / m] };
    let mut zb = vec![f32::NEG_INFINITY; s * s];
    let gris = MatI { c: [0.8, 0.8, 0.8, 1.0], img: -1, alfa: "op".into(), dos: false };
    for g in &c.grupos {
        let mt = c.mats.get(g.0).unwrap_or(&gris);
        let img = if mt.img >= 0 && con_uv { c.imgs.get(mt.img as usize).and_then(|x| x.as_ref()) } else { None };
        let corta = mt.alfa != "op";
        for t in g.1.chunks_exact(3) {
            let (ia, ib, ic) = (t[0] as usize, t[1] as usize, t[2] as usize); if ia >= n || ib >= n || ic >= n { continue; }
            let (pa, pb, pc) = (sp[ia], sp[ib], sp[ic]);
            let area = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]); if area.abs() < 1e-9 { continue; }
            // (la normal de la cara, para los que no traen normales)
            let fc = { let (u, v) = ([q[ib][0] - q[ia][0], q[ib][1] - q[ia][1], q[ib][2] - q[ia][2]], [q[ic][0] - q[ia][0], q[ic][1] - q[ia][1], q[ic][2] - q[ia][2]]);
                let c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; let m = (c[0] * c[0] + c[1] * c[1] + c[2] * c[2]).sqrt().max(1e-12); [c[0] / m, c[1] / m, c[2] / m] };
            let bx0 = pa[0].min(pb[0]).min(pc[0]).floor().max(0.0) as i32; let bx1 = pa[0].max(pb[0]).max(pc[0]).ceil().min(s as f32 - 1.0) as i32;
            let by0 = pa[1].min(pb[1]).min(pc[1]).floor().max(0.0) as i32; let by1 = pa[1].max(pb[1]).max(pc[1]).ceil().min(s as f32 - 1.0) as i32;
            for py in by0..=by1 { for qx in bx0..=bx1 {
                let (fx, fy) = (qx as f32 + 0.5, py as f32 + 0.5);
                let w0 = ((pb[0] - fx) * (pc[1] - fy) - (pb[1] - fy) * (pc[0] - fx)) / area;
                let w1 = ((pc[0] - fx) * (pa[1] - fy) - (pc[1] - fy) * (pa[0] - fx)) / area;
                let w2 = 1.0 - w0 - w1;
                if w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4 { continue; }
                let z = w0 * pa[2] + w1 * pb[2] + w2 * pc[2]; let o = py as usize * s + qx as usize; if z <= zb[o] { continue; }
                let mut col = mt.c;
                if let Some((tw, th, tp)) = img {
                    let u = w0 * c.uv[ia * 2] + w1 * c.uv[ib * 2] + w2 * c.uv[ic * 2]; let v = w0 * c.uv[ia * 2 + 1] + w1 * c.uv[ib * 2 + 1] + w2 * c.uv[ic * 2 + 1];
                    let (tx, ty) = (((u.rem_euclid(1.0) * *tw as f32) as u32).min(tw - 1), ((v.rem_euclid(1.0) * *th as f32) as u32).min(th - 1));
                    let j = ((ty * tw + tx) * 4) as usize; if let Some(t4) = tp.get(j..j + 4) { for e in 0..4 { col[e] *= t4[e] as f32 / 255.0; } }
                }
                if corta && col[3] < 0.5 { continue; }
                let mut nn = if con_n { let m = [w0 * nr[ia][0] + w1 * nr[ib][0] + w2 * nr[ic][0], w0 * nr[ia][1] + w1 * nr[ib][1] + w2 * nr[ic][1], w0 * nr[ia][2] + w1 * nr[ib][2] + w2 * nr[ic][2]];
                    let l = (m[0] * m[0] + m[1] * m[1] + m[2] * m[2]).sqrt(); if l > 1e-6 { [m[0] / l, m[1] / l, m[2] / l] } else { fc } } else { fc };
                // (las dos caras con luz: la que se ve mira a la cámara)
                if nn[2] < 0.0 { nn = [-nn[0], -nn[1], -nn[2]]; }
                let f = 0.42 + 0.62 * (nn[0] * luz[0] + nn[1] * luz[1] + nn[2] * luz[2]).max(0.0);
                zb[o] = z; for e in 0..3 { px[o * 4 + e] = (col[e] * f * 255.0).clamp(0.0, 255.0) as u8; } px[o * 4 + 3] = 255;
            } }
        }
    }
    px
}
/// a la mitad (2 × 2 → 1, con el alfa premultiplicado): el ícono del menú sale de la vista previa
pub fn mitad(px: &[u8], lado: u32) -> Vec<u8> {
    let (s, m) = (lado as usize, (lado / 2) as usize); let mut o = vec![0u8; m * m * 4];
    if px.len() < s * s * 4 { return o; }
    for y in 0..m { for x in 0..m {
        let mut acc = [0u32; 4];
        for (dx, dy) in [(0, 0), (1, 0), (0, 1), (1, 1)] { let j = ((y * 2 + dy) * s + x * 2 + dx) * 4; let a = px[j + 3] as u32; for e in 0..3 { acc[e] += px[j + e] as u32 * a; } acc[3] += a; }
        let k = (y * m + x) * 4; if acc[3] > 0 { for e in 0..3 { o[k + e] = (acc[e] / acc[3]) as u8; } o[k + 3] = (acc[3] / 4) as u8; }
    } }
    o
}

impl Juego {
    fn pri_dir(&self) -> Option<std::path::PathBuf> { self.datos.as_ref().map(|d| d.join("props")) }
    /// al arrancar: los guardados (priCargarLista)
    pub(crate) fn pri_iniciar(&mut self) {
        let Some(d) = self.pri_dir() else { return };
        let v: Value = serde_json::from_str(&std::fs::read_to_string(d.join("lista.json")).unwrap_or_default()).unwrap_or(Value::Null);
        self.pri.lista = v.as_array().map(|a| a.iter().filter_map(|x| { let id = x["id"].as_str().filter(|g| id_ok(g))?;
            Some(MetaP { id: id.into(), n: x["n"].as_str().unwrap_or("Prop").chars().take(24).collect(), tam: x["tam"].as_f64().unwrap_or(1.0) as f32, tris: x["tris"].as_u64().unwrap_or(0) as usize, fecha: x["fecha"].as_u64().unwrap_or(0) }) }).collect()).unwrap_or_default();
        self.pri.lista.retain(|m| d.join(format!("{}.pk", m.id)).exists());
        self.pri.lista.sort_by_key(|m| m.fecha);
        self.pri_catalogo();
    }
    fn pri_guardar_lista(&self) {
        let Some(d) = self.pri_dir() else { return }; let _ = std::fs::create_dir_all(&d);
        let v: Vec<Value> = self.pri.lista.iter().map(|m| json!({ "id": m.id, "n": m.n, "tam": m.tam, "tris": m.tris, "fecha": m.fecha })).collect();
        let _ = std::fs::write(d.join("lista.json"), Value::from(v).to_string());
    }
    /// la categoría Importados de Props: «Importar prop» y los guardados, con sus nombres (después de Agua, como en la web
    /// va después de Opciones y Mods)
    pub(crate) fn pri_catalogo(&mut self) {
        let its: Vec<String> = std::iter::once("pri+".to_string()).chain(self.pri.lista.iter().map(|m| format!("pri:{}", m.id))).collect();
        self.jg.nombres.insert("pri+".into(), "Importar prop".into());
        for m in &self.pri.lista { self.jg.nombres.insert(format!("pri:{}", m.id), m.n.clone()); }
        // (siempre justo después de las de JXMod —Opciones, Agua, Mundo, Munición—: se ve sin bajar la columna)
        if let Some(i) = self.catalogo.iter().position(|c| c.0 == CAT_PRI) { self.catalogo.remove(i); }
        let k = self.catalogo.iter().enumerate().filter(|(_, c)| ["Opciones", "Agua", "Mundo", "Munición"].contains(&c.0.as_str())).map(|(i, _)| i + 1).max().unwrap_or(0).min(self.catalogo.len());
        self.catalogo.insert(k, (CAT_PRI.into(), its));
        if let Some(mm) = self.menu.as_mut() { mm.atlas_de = None; }
    }
    fn pri_paquete(&mut self, id: &str) -> Option<Vec<u8>> {
        if let Some(b) = self.pri.packs.get(id) { return Some(b.clone()); }
        let b = std::fs::read(self.pri_dir()?.join(format!("{id}.pk"))).ok()?; self.pri.packs.insert(id.into(), b.clone()); Some(b)
    }
    /// su ícono del menú (ICO × ICO en RGBA, guardado al importarlo)
    pub(crate) fn pri_icono(&mut self, id: &str) -> Option<Vec<u8>> {
        if let Some(x) = self.pri.icos.get(id) { return x.clone(); }
        let ico = self.pri_dir().and_then(|d| std::fs::read(d.join(format!("{id}.ico"))).ok()).filter(|b| b.len() == (ICO * ICO * 4) as usize);
        self.pri.icos.insert(id.into(), ico.clone()); ico
    }
    /// el nombre que se ve (el elegido al importarlo; uno de otro, su id)
    pub fn pri_nombre(&self, it: &str) -> Option<String> { let id = it.strip_prefix("pri:")?; Some(self.pri.lista.iter().find(|m| m.id == id).map(|m| m.n.clone()).unwrap_or_else(|| id.to_string())) }

    /// «Importar prop» (y el botón de importar un accesorio): el selector de archivos de Android; en la compu, el último que
    /// haya en la carpeta «importar» de los datos
    pub(crate) fn pri_elegir(&mut self, para_acc: bool) {
        let Some(d) = self.datos.clone() else { return };
        if let Some(app) = self.ini.pn.bf.app.as_ref() {
            let tmp = d.join("importando"); let _ = std::fs::create_dir_all(&tmp);
            app.elegir_modelo(&tmp.to_string_lossy()); self.pri.eligiendo = true; self.pri.para_acc = para_acc; return;
        }
        let dir = d.join("importar"); let mut v: Vec<(std::time::SystemTime, std::path::PathBuf)> = vec![];
        if let Ok(r) = std::fs::read_dir(&dir) { for e in r.flatten() { let n = e.file_name().to_string_lossy().to_lowercase();
            if [".glb", ".gltf", ".obj", ".zip", ".vrm"].iter().any(|x| n.ends_with(x)) { v.push((e.metadata().and_then(|m| m.modified()).unwrap_or(std::time::UNIX_EPOCH), e.path())); } } }
        v.sort();
        match v.pop() { Some((_, p)) => self.pri_llego(p, para_acc), None => self.avisar(format!("Dejá el .glb, .gltf, .obj o el .zip en {}", dir.display())) }
    }
    fn pri_llego(&mut self, ruta: std::path::PathBuf, para_acc: bool) {
        if std::mem::take(&mut self.pri.para_pj) { self.pji_importar(ruta); return; }
        if para_acc { let n = ruta.file_name().map(|x| x.to_string_lossy().to_string()).unwrap_or_default(); self.acc_importar_ruta(&n, &ruta); return; }
        self.pri_leer(ruta);
    }
    /// priAbrir: la ventana, y el archivo se lee (con su vista previa) en otro hilo
    pub fn pri_leer(&mut self, ruta: std::path::PathBuf) {
        self.pri.ven = Some(VentanaPri { leido: None, vista: None, nombre: String::new(), tam: 1.0, tris: 0, estado: "Leyendo…".into(), mal: false, ocupado: true, guardando: false, vista_subida: false, cajas: [[0.0; 4]; 6] });
        let r = Arc::new(Mutex::new(None)); self.pri.trabajo = Some(r.clone());
        std::thread::spawn(move || {
            let h = match accesorio::leer(&ruta, PRI_TRIS) { Ok(l) => { let v = retrato(&l.c, VISTA); Hecho::Leido(l, v) } Err(e) => Hecho::Error(e) };
            if let Ok(mut g) = r.lock() { *g = Some(h); }
        });
    }
    /// el tamaño, con la barra (de 0 a 1)
    pub fn pri_barra(&mut self, f: f32) { if let Some(v) = self.pri.ven.as_mut() { if v.leido.is_some() { v.tam = tam_de(f); } } }
    /// priEmpacar: centrado, llevado al tamaño elegido, empacado y guardado (en otro hilo)
    pub fn pri_guardar(&mut self) {
        let Some(d) = self.pri_dir() else { return };
        let Some(v) = self.pri.ven.as_mut() else { return }; if v.ocupado { return; }
        let Some(l) = v.leido.take() else { return };
        let nombre: String = if v.nombre.trim().is_empty() { l.c.nombre.clone() } else { v.nombre.trim().to_string() }; let tam = v.tam;
        let ico = v.vista.as_ref().map(|x| mitad(x, VISTA)).unwrap_or_default();
        v.ocupado = true; v.guardando = true; v.mal = false; v.estado = "Guardando…".into();
        let r = Arc::new(Mutex::new(None)); self.pri.trabajo = Some(r.clone());
        std::thread::spawn(move || {
            let tris = l.tris; let c = l.escalado(tam); let pack = accesorio::empacar(&c, tam, "Prop");
            let h = if pack.len() > accesorio::PJI_TOT { Hecho::Error("Pesa demasiado (más de 8 MB con las texturas): probá con uno más liviano".into()) } else {
                let id = accesorio::huella(&pack); let _ = std::fs::create_dir_all(&d);
                if std::fs::write(d.join(format!("{id}.pk")), &pack).is_err() { Hecho::Error("No se pudo guardar (¿falta lugar?)".into()) } else {
                    let _ = std::fs::write(d.join(format!("{id}.ico")), &ico);
                    Hecho::Guardado(MetaP { id, n: nombre.chars().filter(|c| !c.is_control()).take(24).collect(), tam, tris, fecha: accesorio::ahora_ms() }, pack, ico) } };
            if let Ok(mut g) = r.lock() { *g = Some(h); }
        });
    }
    /// cerrar la ventana (mientras guarda, no: quedaría el archivo sin la lista)
    pub(crate) fn pri_cerrar(&mut self) { if self.pri.ven.as_ref().map_or(false, |v| v.guardando) { return; } self.pri.ven = None; self.pri.trabajo = None; }
    /// la cruz de una tarjeta: el primer toque pregunta, el segundo (antes de 4 s) lo borra
    pub(crate) fn pri_cruz(&mut self, id: &str) {
        let t = self.pri.t; let n = self.pri_nombre(&format!("pri:{id}")).unwrap_or_default();
        if self.pri.borrar.as_ref().map_or(false, |(b, h)| b == id && t < *h) { self.pri.borrar = None; self.pri_borrar(id); self.avisar(format!("Borrado: «{n}»")); }
        else { self.pri.borrar = Some((id.to_string(), t + 4.0)); self.avisar(format!("Tocá la cruz otra vez para borrar «{n}»")); }
    }
    /// priBorrar: de la lista y del aparato (lo que ya está puesto sigue hasta que se vaya)
    pub(crate) fn pri_borrar(&mut self, id: &str) {
        self.pri.lista.retain(|m| m.id != id); self.pri.packs.remove(id); self.pri.icos.remove(id);
        if let Some(d) = self.pri_dir() { let _ = std::fs::remove_file(d.join(format!("{id}.pk"))); let _ = std::fs::remove_file(d.join(format!("{id}.ico"))); }
        self.pri_guardar_lista(); self.pri_catalogo();
    }

    /// cada cuadro: lo elegido en el selector, lo que terminó en el otro hilo, la vista previa, los objetos de otros que
    /// esperaban su paquete y lo que se manda por la red
    pub(super) unsafe fn pri_cuadro(&mut self, m: &mut Motor3d, dt: f32) {
        self.pri.t += dt;
        if self.pri.eligiendo { if let Some(e) = self.ini.pn.bf.app.as_ref().map(|a| a.modelo_estado()) {
            let para_acc = self.pri.para_acc;
            if let Some(r) = e.strip_prefix("modelo|") { self.pri.eligiendo = false; self.pri_llego(r.into(), para_acc); }
            else if let Some(r) = e.strip_prefix("error|") { self.pri.eligiendo = false; let r = r.to_string(); if para_acc { self.pjs.acc.estado = r; } else { self.avisar(r); } }
            else if e.is_empty() { self.pri.eligiendo = false; self.pri.para_pj = false; if para_acc { self.pjs.acc.estado.clear(); } }
        } }
        let listo = self.pri.trabajo.as_ref().and_then(|r| r.lock().ok().and_then(|mut g| g.take()));
        if let Some(h) = listo { self.pri.trabajo = None; match h {
            Hecho::Leido(l, vista) => if let Some(v) = self.pri.ven.as_mut() {
                let lado = l.lado(); v.tam = if (0.05..=20.0).contains(&lado) { lado } else { 1.0 }; v.tris = l.tris;
                v.nombre = l.c.nombre.chars().take(24).collect(); v.vista = Some(vista); v.vista_subida = false; v.leido = Some(l); v.ocupado = false; v.estado.clear();
            },
            Hecho::Guardado(meta, pack, ico) => {
                let (n, id) = (meta.n.clone(), meta.id.clone()); self.pri.packs.insert(id.clone(), pack); self.pri.icos.insert(id.clone(), Some(ico).filter(|x| x.len() == (ICO * ICO * 4) as usize));
                self.pri.lista.retain(|x| x.id != id); self.pri.lista.push(meta); self.pri_guardar_lista(); self.pri_catalogo();
                self.pri.ven = None; self.avisar(format!("Listo: «{n}» está en Props → {CAT_PRI}"));
            }
            Hecho::Error(e) => if let Some(v) = self.pri.ven.as_mut() { v.estado = e; v.mal = true; v.ocupado = false; v.guardando = false; },
        } }
        if let Some(v) = self.pri.ven.as_mut() { if !v.vista_subida { if let Some(px) = &v.vista { v.vista_subida = true;
            let cab = Cabecera { mapa: String::new(), w: 0, h: 0, cam: None, luz: None, mallas: vec![], mats: vec![], texs: vec![Tex { id: TEX_PRI_VISTA, n: "pri_vista".into(), w: VISTA, h: VISTA, a: 1, o: 0 }], lms: vec![], items: vec![], agua: None, cielo: None };
            let _ = m.cargar(&Escena { c: cab, datos: px.clone() }); } } }
        // (los objetos de otros que esperaban su paquete: ya llegó, se ponen; si no, se vuelve a pedir; a los 3 minutos, nada)
        if !self.pri.esperan.is_empty() {
            let t = self.pri.t; let l = std::mem::take(&mut self.pri.esperan);
            for e in l {
                let id = e.1.trim_start_matches("pri:").to_string();
                if self.pri.packs.contains_key(&id) { self.red_obj_nuevo(m, e.0, &e.1, e.2, e.3); }
                else if t - e.5 < 180.0 { self.pri_pedir(&id, &e.4); self.pri.esperan.push(e); }
            }
        }
        let t = self.pri.t;
        if let Some(e) = self.pri.enviando.first_mut() { if t >= e.3 && self.en_red.en_sala() {
            let (x, n) = (e.2, e.1.len()); let d = e.1[x].clone(); let id = e.0.clone(); e.2 += 1; e.3 = t + 0.125;
            self.en_red.red.publicar("a", &json!({ "k": "prd", "g": id, "x": x, "n": n, "d": d }).to_string(), false);
            if x + 1 >= n { self.pri.enviando.remove(0); } } }
    }

    /// priArmar: el prefab (sus partes en el motor) y su física (el casco convexo de la malla y el peso), una vez por partida
    pub(crate) unsafe fn pri_armar(&mut self, m: &mut Motor3d, nombre: &str) -> Result<(), String> {
        let id = nombre.strip_prefix("pri:").filter(|g| id_ok(g)).ok_or("no es un prop importado")?.to_string();
        let b = self.pri_paquete(&id).ok_or("todavía no llegó")?;
        let u = accesorio::desempacar(&b)?; let n = u.pos.len() / 3;
        let (mut mn, mut mx) = ([f32::INFINITY; 3], [f32::NEG_INFINITY; 3]); let mut ext = [0usize; 6];
        for i in 0..n { for k in 0..3 { let v = u.pos[i * 3 + k]; if v < mn[k] { mn[k] = v; ext[k * 2] = i; } if v > mx[k] { mx[k] = v; ext[k * 2 + 1] = i; } } }
        if !self.prefabs.contains_key(nombre) {
            self.pri.sig += 1; let base = ID_PRI - 2000 * self.pri.sig;
            let partes = accesorio::armar_escena(m, &u, base, "pri").ok_or("no se pudo armar")?;
            let c = [(mn[0] + mx[0]) / 2.0, (mn[1] + mx[1]) / 2.0, (mn[2] + mx[2]) / 2.0]; let r = ((mx[0] - mn[0]).powi(2) + (mx[1] - mn[1]).powi(2) + (mx[2] - mn[2]).powi(2)).sqrt() / 2.0;
            let pf = Prefab { nombre: nombre.into(), partes: partes.iter().map(|&(ml, s0, sn, mat)| objetos::Parte { m: ml, s0, sn, mat, local: m4::id(), esf: [c[0], c[1], c[2], r], nodo: 0 }).collect(), caja: [mn[0], mn[1], mn[2], mx[0], mx[1], mx[2]] };
            self.prefabs.insert(nombre.into(), pf);
        }
        if !self.cat_fis.as_ref().map_or(true, |c| c.tiene(nombre)) {
            // (el casco con los puntos de la malla: los de las puntas de la caja y una muestra —uno de 100 mil vértices no hace
            // falta entero—)
            let paso = (n / 1500).max(1); let pts: Vec<[f64; 3]> = (0..n).step_by(paso).chain(ext.iter().copied()).map(|i| [u.pos[i * 3] as f64, u.pos[i * 3 + 1] as f64, u.pos[i * 3 + 2] as f64]).collect();
            let (sh, c, _) = forma::casco_de_puntos(&pts, true);
            // (el peso: como un mueble de madera lleno a medias —la caja por 180 kg/m³—, entre 1 y 800 kg)
            let masa = (((mx[0] - mn[0]) * (mx[1] - mn[1]) * (mx[2] - mn[2])) as f64 * 180.0).clamp(1.0, 800.0);
            let pfz = forma::PrefabFisica { nombre: nombre.into(), clave: format!("{nombre}#pri"), forma: std::sync::Arc::new(jxjuego::fisica::Forma::Casco(sh)), c, eje_cap: None, cap_q: None, partes: 1,
                masa, fric: 0.6, rest: 0.12, tipo: "prop", sin_fisica: false, congelado: false, salta: false, snd: "wood".into(), dens: None };
            if let Some(cf) = self.cat_fis.as_mut() { cf.poner(nombre, pfz); }
        }
        Ok(())
    }
    /// (pruebas) la caja de su prefab y olvidarlo (como al cambiar de mapa)
    #[doc(hidden)] pub fn pri_prueba_caja(&self, nombre: &str) -> Option<[f32; 6]> { self.prefabs.get(nombre).map(|p| p.caja) }
    #[doc(hidden)] pub fn pri_prueba_olvidar(&mut self, nombre: &str) { self.prefabs.remove(nombre); }
    /// ¿falta su paquete? (uno de otro que todavía no llegó)
    pub(crate) fn pri_falta(&mut self, nombre: &str) -> bool {
        let Some(id) = nombre.strip_prefix("pri:").filter(|g| id_ok(g)) else { return false };
        !self.prefabs.contains_key(nombre) && self.pri_paquete(id).is_none()
    }
    /// uno que puso otro y no tengo: se lo pido y se pone cuando llega
    pub(crate) fn pri_esperar(&mut self, clave: String, nombre: String, pos: [f64; 3], q: [f64; 4], de: String) {
        if self.pri.esperan.iter().any(|e| e.0 == clave) { return; }
        let id = nombre.trim_start_matches("pri:").to_string(); self.pri_pedir(&id, &de);
        let t = self.pri.t; self.pri.esperan.push((clave, nombre, pos, q, de, t));
    }
    /// priPedir: al que lo puso (cada 12 s, hasta 6 veces)
    fn pri_pedir(&mut self, id: &str, de: &str) {
        let t = self.pri.t; let p = self.pri.pidiendo.entry(id.to_string()).or_insert((-1e9, 0)); if t - p.0 < 12.0 || p.1 >= 6 { return; }
        p.0 = t; p.1 += 1; if self.en_red.en_sala() { self.en_red.red.publicar("a", &json!({ "k": "prq", "g": id, "to": de.chars().take(20).collect::<String>() }).to_string(), false); }
    }
    /// priRed: me lo piden (si lo tengo, lo mando de a pedazos de 24 000 letras en base64) o llegan los pedazos de uno
    pub(crate) fn pri_red(&mut self, _de: &str, d: &Value) {
        let Some(g) = d["g"].as_str().filter(|g| id_ok(g)).map(String::from) else { return };
        let k = d["k"].as_str().unwrap_or("");
        if k == "prq" {
            let para = d["to"].as_str().unwrap_or(""); if !para.is_empty() && para != self.en_red.red.id { return; }
            if !(self.pri.lista.iter().any(|m| m.id == g) || self.pri.packs.contains_key(&g)) || self.pri.enviando.iter().any(|e| e.0 == g) { return; }
            let Some(b) = self.pri_paquete(&g) else { return }; if b.len() > accesorio::PJI_TOT { return; }
            let s = accesorio::b64(&b); let l: Vec<String> = s.as_bytes().chunks(24000).map(|c| String::from_utf8_lossy(c).into_owned()).collect();
            let t = self.pri.t; self.pri.enviando.push((g, l, 0, t)); return;
        }
        if k != "prd" || self.pri.packs.contains_key(&g) { return; }
        let (n, i) = (d["n"].as_i64().unwrap_or(0), d["x"].as_i64().unwrap_or(-1)); let Some(txt) = d["d"].as_str() else { return };
        if n < 1 || n > 460 || i < 0 || i >= n || txt.len() > 24000 { return; }
        let t = self.pri.t; let e = self.pri.partes.entry(g.clone()).or_insert((n as usize, vec![None; n as usize], t));
        if e.0 != n as usize || t - e.2 > 90.0 { *e = (n as usize, vec![None; n as usize], t); }
        if e.1[i as usize].is_none() { e.1[i as usize] = Some(txt.to_string()); }
        if e.1.iter().any(|x| x.is_none()) { return; }
        let todo: String = e.1.iter().flatten().cloned().collect(); self.pri.partes.remove(&g);
        let Some(b) = jxjuego::personaje::base64(&todo) else { return };
        if accesorio::huella(&b) != g { return; }   // (lo que llegó tiene que ser ese prop)
        // (mientras dure la partida: el que lo puso lo tiene guardado)
        self.pri.packs.insert(g, b);
    }
}
