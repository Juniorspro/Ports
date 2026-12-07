//! Exporta personajes de JXMod a GLB para la web (el mundo abierto de la app JBuddys): las mallas con piel, el esqueleto
//! del skin y las animaciones del juego horneadas con jxjuego::personaje cuadro por cuadro (quieto, caminar, correr,
//! agachado, en el aire y algunos emotes), con los pies clavados y la suela en el piso, igual que en el juego.
//! Cada clip que se repite se corta donde la pose vuelve a la del principio. Las texturas van en PNG (después
//! jbuddys/mundo/herramientas: webp). Uso: glb CARPETA_SALIDA Skin1,Skin2,…  (JXM_WWW: la carpeta del paquete)
use jxjuego::paquete::Paquete;
use jxjuego::personaje::{Cargados, ClipEmote, Estado, Personaje};
use jxmotor::mat::{self as m4, M4};
use serde_json::{json, Value};
use std::path::Path;

const FPS: f32 = 24.0;

fn f16(h: u16) -> f32 {
    let s = if h & 0x8000 != 0 { -1.0 } else { 1.0 }; let e = ((h >> 10) & 31) as i32; let m = (h & 1023) as f32;
    if e == 0 { s * m * 2f32.powi(-24) } else if e == 31 { 0.0 } else { s * (1.0 + m / 1024.0) * 2f32.powi(e - 15) }
}
fn quat(m: &[[f32; 3]; 3]) -> [f32; 4] {
    // (columnas: m[c][f])
    let (m00, m11, m22) = (m[0][0], m[1][1], m[2][2]); let t = m00 + m11 + m22;
    let q = if t > 0.0 { let s = (t + 1.0).sqrt() * 2.0; [(m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, 0.25 * s] }
    else if m00 > m11 && m00 > m22 { let s = (1.0 + m00 - m11 - m22).sqrt() * 2.0; [0.25 * s, (m[1][0] + m[0][1]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s] }
    else if m11 > m22 { let s = (1.0 + m11 - m00 - m22).sqrt() * 2.0; [(m[1][0] + m[0][1]) / s, 0.25 * s, (m[2][1] + m[1][2]) / s, (m[2][0] - m[0][2]) / s] }
    else { let s = (1.0 + m22 - m00 - m11).sqrt() * 2.0; [(m[2][0] + m[0][2]) / s, (m[2][1] + m[1][2]) / s, 0.25 * s, (m[0][1] - m[1][0]) / s] };
    let l = (q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]).sqrt().max(1e-12); [q[0] / l, q[1] / l, q[2] / l, q[3] / l]
}
/// posición, giro y escala de una matriz
fn trs(m: &M4) -> ([f32; 3], [f32; 4], [f32; 3]) {
    let c = |k: usize| [m[k * 4], m[k * 4 + 1], m[k * 4 + 2]];
    let l = |v: [f32; 3]| (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt();
    let (a, b, cc) = (c(0), c(1), c(2)); let mut s = [l(a), l(b), l(cc)];
    if m4::punto(m4::cruz(a, b), cc) < 0.0 { s[0] = -s[0]; }
    let n = |v: [f32; 3], k: f32| if k.abs() > 1e-9 { [v[0] / k, v[1] / k, v[2] / k] } else { [0.0; 3] };
    let r = [n(a, s[0]), n(b, s[1]), n(cc, s[2])];
    ([m[12], m[13], m[14]], quat(&r), s)
}
fn locales(w: &[M4], pa: &[i32]) -> Vec<([f32; 3], [f32; 4], [f32; 3])> {
    w.iter().enumerate().map(|(i, m)| {
        let l = if pa[i] < 0 { *m } else { m4::mul(&m4::inv(&w[pa[i] as usize]), m) };
        let t = trs(&l); if t.0.iter().chain(t.1.iter()).chain(t.2.iter()).any(|x| !x.is_finite()) { ([0.0; 3], [0.0, 0.0, 0.0, 1.0], [1.0; 3]) } else { t }
    }).collect()
}

struct Bin { b: Vec<u8>, vistas: Vec<Value>, acc: Vec<Value> }
impl Bin {
    fn vista(&mut self, d: &[u8], destino: Option<u32>) -> usize {
        while self.b.len() % 4 != 0 { self.b.push(0); }
        let o = self.b.len(); self.b.extend_from_slice(d);
        let mut v = json!({"buffer": 0, "byteOffset": o, "byteLength": d.len()}); if let Some(t) = destino { v["target"] = json!(t); }
        self.vistas.push(v); self.vistas.len() - 1
    }
    fn acc(&mut self, v: usize, off: usize, tipo: u32, n: usize, forma: &str, norm: bool, mm: Option<(Vec<f32>, Vec<f32>)>) -> usize {
        let mut a = json!({"bufferView": v, "byteOffset": off, "componentType": tipo, "count": n, "type": forma});
        if norm { a["normalized"] = json!(true); }
        if let Some((mn, mx)) = mm { a["min"] = json!(mn); a["max"] = json!(mx); }
        self.acc.push(a); self.acc.len() - 1
    }
    fn floats(&mut self, d: &[f32], forma: &str, mm: bool, destino: Option<u32>) -> usize {
        let k = match forma { "SCALAR" => 1, "VEC2" => 2, "VEC3" => 3, "VEC4" => 4, _ => 16 };
        let by: Vec<u8> = d.iter().flat_map(|x| x.to_le_bytes()).collect(); let v = self.vista(&by, destino);
        let mmv = mm.then(|| { let mut mn = vec![f32::MAX; k]; let mut mx = vec![f32::MIN; k]; for (i, x) in d.iter().enumerate() { mn[i % k] = mn[i % k].min(*x); mx[i % k] = mx[i % k].max(*x); } (mn, mx) });
        self.acc(v, 0, 5126, d.len() / k, forma, false, mmv)
    }
}

fn png(w: u32, h: u32, rgba: &[u8]) -> Vec<u8> {
    let mut o = vec![]; { let mut e = png::Encoder::new(&mut o, w, h); e.set_color(png::ColorType::Rgba); e.set_depth(png::BitDepth::Eight);
        let mut wr = e.write_header().unwrap(); wr.write_image_data(rgba).unwrap(); } o
}

/// un clip: nombre, velocidad hacia adelante, agachado, en el suelo, emote, segundos de calentamiento, de grabación y
/// lo mínimo que dura una vuelta (0: no se repite: se graba tal cual)
struct ClipDef { n: &'static str, v: f32, ag: bool, suelo: bool, emo: Option<&'static str>, cal: f32, gr: f32, min: f32 }

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let sal = a.get(1).cloned().unwrap_or("/tmp/claude-0/jxm/glb".into()); std::fs::create_dir_all(&sal).unwrap();
    let skins: Vec<String> = a.get(2).cloned().unwrap_or("Hero".into()).split(',').map(|s| s.to_string()).collect();
    let www = std::env::var("JXM_WWW").unwrap_or("/tmp/claude-0/jxp_apk/activos/www".into());
    let mut paq = Paquete::abrir(Path::new(&www)).expect("paquete");
    let defs = [
        ClipDef { n: "quieto", v: 0.0, ag: false, suelo: true, emo: None, cal: 1.5, gr: 6.0, min: 1.5 },
        ClipDef { n: "caminar", v: 1.7, ag: false, suelo: true, emo: None, cal: 1.5, gr: 3.0, min: 0.5 },
        ClipDef { n: "correr", v: 5.2, ag: false, suelo: true, emo: None, cal: 1.5, gr: 2.5, min: 0.35 },
        ClipDef { n: "agachado", v: 0.0, ag: true, suelo: true, emo: None, cal: 1.2, gr: 4.0, min: 1.0 },
        ClipDef { n: "agachado_caminar", v: 1.4, ag: true, suelo: true, emo: None, cal: 1.5, gr: 3.0, min: 0.5 },
        ClipDef { n: "aire", v: 0.0, ag: false, suelo: false, emo: None, cal: 0.6, gr: 0.5, min: 0.0 },
        ClipDef { n: "hola", v: 0.0, ag: false, suelo: true, emo: Some("Hi"), cal: 0.0, gr: 0.0, min: 0.0 },
        ClipDef { n: "victoria", v: 0.0, ag: false, suelo: true, emo: Some("Victory"), cal: 0.0, gr: 0.0, min: 0.0 },
        ClipDef { n: "aplaudir", v: 0.0, ag: false, suelo: true, emo: Some("Clap"), cal: 0.0, gr: 0.0, min: 0.0 },
        ClipDef { n: "bailar", v: 0.0, ag: false, suelo: true, emo: Some("Techno"), cal: 0.0, gr: 6.0, min: 1.5 },
    ];
    for skin in &skins {
        let (pj0, esc) = match Personaje::cargar(&mut paq, skin, 0, 512, &mut Cargados::default()) { Ok(x) => x, Err(e) => { println!("{skin}: no se puede ({e})"); continue } };
        let (nombres, pa) = { let (n, p, _) = pj0.esqueleto(); (n.to_vec(), p.to_vec()) };
        let nn = nombres.len(); let dt = 1.0 / FPS;
        // ---- las animaciones (las matrices del mundo de cada cuadro) ----
        let mut clips: Vec<(&str, Vec<Vec<M4>>, bool)> = vec![];
        for d in &defs {
            let mut pj = pj0.clone(); let mut piso = [0.0f32; 3];
            let mut paso = |pj: &mut Personaje, e_suelo: bool, piso: &mut [f32; 3]| {
                let e = Estado { piso: *piso, vel: [0.0, 0.0, d.v], yaw: 0.0, mira: 0.0, en_suelo: e_suelo, agachado: d.ag, agua: None };
                pj.animar(dt, &e); piso[2] += d.v * dt; let (_, _, w) = pj.esqueleto(); w.to_vec()
            };
            let mut fr: Vec<Vec<M4>> = vec![];
            if let Some(en) = d.emo {
                let Some(c) = ClipEmote::de(&paq.d, en) else { println!("  (sin emote {en})"); continue };
                for _ in 0..12 { paso(&mut pj, true, &mut piso); }
                pj.emote(Some(&c)); let dur = c.dur(); let gr = if dur.is_finite() { dur } else { d.gr };
                let n = (gr * FPS).ceil() as usize; for _ in 0..=n { fr.push(paso(&mut pj, true, &mut piso)); }
            } else {
                for _ in 0..((if d.suelo { d.cal } else { 1.0 }) * FPS) as usize { paso(&mut pj, true, &mut piso); }
                if !d.suelo { for _ in 0..(d.cal * FPS) as usize { paso(&mut pj, false, &mut piso); } }
                let n = (d.gr * FPS) as usize; for _ in 0..=n { fr.push(paso(&mut pj, d.suelo, &mut piso)); }
            }
            let mut repite = false;
            if d.min > 0.0 && fr.len() > 4 {
                // (dónde vuelve a la pose del principio: el giro de cada nodo y la altura de la cadera)
                let l0 = locales(&fr[0], &pa); let k0 = (d.min * FPS) as usize; let (mut mejor, mut kb) = (f32::MAX, fr.len() - 1);
                for k in k0..fr.len() {
                    let lk = locales(&fr[k], &pa); let mut s = 0.0;
                    for i in 0..nn { let (q0, q1) = (l0[i].1, lk[i].1); s += 1.0 - (q0[0] * q1[0] + q0[1] * q1[1] + q0[2] * q1[2] + q0[3] * q1[3]).abs(); s += (l0[i].0[1] - lk[i].0[1]).abs() * 0.5; }
                    if s < mejor { mejor = s; kb = k; }
                }
                fr.truncate(kb + 1); repite = true; println!("  {}: vuelta de {:.2} s (dif {:.4})", d.n, kb as f32 / FPS, mejor);
            }
            clips.push((d.n, fr, repite));
        }
        // ---- el GLB ----
        let mut bin = Bin { b: vec![], vistas: vec![], acc: vec![] };
        let quieto0 = &clips[0].1[0]; let l0 = locales(quieto0, &pa);
        let mut nodos: Vec<Value> = (0..nn).map(|i| json!({"name": nombres[i], "translation": l0[i].0, "rotation": l0[i].1, "scale": l0[i].2})).collect();
        for i in 0..nn { let h: Vec<usize> = (0..nn).filter(|&k| pa[k] == i as i32).collect(); if !h.is_empty() { nodos[i]["children"] = json!(h); } }
        // las texturas
        let mut texs = vec![]; let mut imgs = vec![]; let mut tex_de = std::collections::HashMap::new();
        for t in &esc.c.texs {
            let n = (t.w * t.h * 4) as usize; let Some(px) = esc.datos.get(t.o..t.o + n) else { continue };
            let v = bin.vista(&png(t.w, t.h, px), None);
            imgs.push(json!({"bufferView": v, "mimeType": "image/png", "name": t.n})); texs.push(json!({"source": imgs.len() - 1, "sampler": 0}));
            tex_de.insert(t.id, texs.len() - 1);
        }
        let mut mats = vec![]; let mut mat_de = std::collections::HashMap::new();
        for m in &esc.c.mats {
            let mut pbr = json!({"baseColorFactor": m.c, "roughnessFactor": m.pbr[0].clamp(0.0, 1.0), "metallicFactor": m.pbr[1].clamp(0.0, 1.0)});
            if let Some(t) = tex_de.get(&m.t) { pbr["baseColorTexture"] = json!({"index": t}); }
            let mut o = json!({"pbrMetallicRoughness": pbr});
            if m.cut != 0 { o["alphaMode"] = json!("MASK"); o["alphaCutoff"] = json!(0.5); o["doubleSided"] = json!(true); } else if m.blend != 0 { o["alphaMode"] = json!("BLEND"); }
            if m.em.iter().any(|x| *x > 0.0) { o["emissiveFactor"] = json!(m.em.map(|x| x.min(1.0))); if let Some(t) = tex_de.get(&m.t) { o["emissiveTexture"] = json!({"index": t}); } }
            mats.push(o); mat_de.insert(m.id, mats.len() - 1);
        }
        // las mallas con piel
        let mut mallas = vec![]; let mut pieles = vec![]; let mut raices = vec![0usize];
        for (pi, (ni, mid, bo, bp, partes)) in pj0.pieles().into_iter().enumerate() {
            let Some(m) = esc.c.mallas.iter().find(|x| x.id == mid) else { continue }; let v = m.v as usize;
            let dv = &esc.datos[m.vo..m.vo + v * 14];
            let (mut pos, mut nor, mut uv) = (Vec::with_capacity(v * 3), Vec::with_capacity(v * 3), Vec::with_capacity(v * 2));
            for k in 0..v {
                let q = &dv[k * 14..k * 14 + 14]; let u = |j: usize| u16::from_le_bytes([q[j * 2], q[j * 2 + 1]]) as f32 / 65535.0;
                for j in 0..3 { pos.push(m.mn[j] + u(j) * m.sc[j]); }
                let nv = [q[6] as i8 as f32 / 127.0, q[7] as i8 as f32 / 127.0, q[8] as i8 as f32 / 127.0]; let l = m4::punto(nv, nv).sqrt().max(1e-6);
                nor.extend_from_slice(&[nv[0] / l, nv[1] / l, nv[2] / l]);
                uv.push(f16(u16::from_le_bytes([q[10], q[11]]))); uv.push(f16(u16::from_le_bytes([q[12], q[13]])));
            }
            let ap = bin.floats(&pos, "VEC3", true, Some(34962)); let an = bin.floats(&nor, "VEC3", false, Some(34962)); let au = bin.floats(&uv, "VEC2", false, Some(34962));
            let mut attrs = json!({"POSITION": ap, "NORMAL": an, "TEXCOORD_0": au});
            if m.so >= 0 {
                let sk = &esc.datos[m.so as usize..m.so as usize + v * 8];
                let j: Vec<u8> = (0..v).flat_map(|k| sk[k * 8..k * 8 + 4].to_vec()).collect(); let w: Vec<u8> = (0..v).flat_map(|k| sk[k * 8 + 4..k * 8 + 8].to_vec()).collect();
                let vj = bin.vista(&j, Some(34962)); let vw = bin.vista(&w, Some(34962));
                attrs["JOINTS_0"] = json!(bin.acc(vj, 0, 5121, v, "VEC4", false, None)); attrs["WEIGHTS_0"] = json!(bin.acc(vw, 0, 5121, v, "VEC4", true, None));
            }
            let isz = if m.i32 != 0 { 4 } else { 2 }; let vi = bin.vista(&esc.datos[m.io..m.io + m.ni as usize * isz], Some(34963));
            let prims: Vec<Value> = partes.iter().map(|&(s0, sn, mat)| { let ai = bin.acc(vi, s0 as usize * isz, if isz == 4 { 5125 } else { 5123 }, sn as usize, "SCALAR", false, None);
                let mut p = json!({"attributes": attrs, "indices": ai}); if let Some(mi) = mat_de.get(&mat) { p["material"] = json!(mi); } p }).collect();
            mallas.push(json!({"name": format!("{}_{}", skin, pi), "primitives": prims}));
            let nb = bo.len().min(56).max(1);
            let joints: Vec<usize> = (0..nb).map(|b| { let x = bo.get(b).copied().unwrap_or(-1); if x >= 0 { x as usize } else { ni } }).collect();
            let ibm: Vec<f32> = (0..nb).flat_map(|b| { let p = bp.get(b).copied().unwrap_or_else(m4::id); [p[0], p[4], p[8], p[12], p[1], p[5], p[9], p[13], p[2], p[6], p[10], p[14], p[3], p[7], p[11], p[15]] }).collect();
            let ai = bin.floats(&ibm, "MAT4", false, None);
            pieles.push(json!({"joints": joints, "inverseBindMatrices": ai, "skeleton": 0}));
            nodos.push(json!({"name": format!("malla_{pi}"), "mesh": mallas.len() - 1, "skin": pieles.len() - 1})); raices.push(nodos.len() - 1);
        }
        // las animaciones: el giro de cada nodo que se mueve y la posición/escala de los que cambian
        let mut anims = vec![];
        for (n, fr, _) in &clips {
            let ls: Vec<Vec<([f32; 3], [f32; 4], [f32; 3])>> = fr.iter().map(|w| locales(w, &pa)).collect();
            let tiempos: Vec<f32> = (0..fr.len()).map(|k| k as f32 / FPS).collect(); let at = bin.floats(&tiempos, "SCALAR", true, None);
            let (mut canales, mut samp) = (vec![], vec![]);
            for i in 0..nn {
                let mut q: Vec<[f32; 4]> = ls.iter().map(|l| l[i].1).collect();
                for k in 1..q.len() { let d = q[k][0] * q[k - 1][0] + q[k][1] * q[k - 1][1] + q[k][2] * q[k - 1][2] + q[k][3] * q[k - 1][3]; if d < 0.0 { q[k] = q[k].map(|x| -x); } }
                let varia = |f: &dyn Fn(usize) -> f32| -> bool { (0..ls.len()).any(|k| (f(k) - f(0)).abs() > 1e-4) };
                if (0..4).any(|c| varia(&|k| q[k][c])) {
                    let o = bin.floats(&q.concat(), "VEC4", false, None); samp.push(json!({"input": at, "output": o})); canales.push(json!({"sampler": samp.len() - 1, "target": {"node": i, "path": "rotation"}}));
                }
                if (0..3).any(|c| varia(&|k| ls[k][i].0[c])) {
                    let t: Vec<f32> = ls.iter().flat_map(|l| l[i].0).collect(); let o = bin.floats(&t, "VEC3", false, None);
                    samp.push(json!({"input": at, "output": o})); canales.push(json!({"sampler": samp.len() - 1, "target": {"node": i, "path": "translation"}}));
                }
                if (0..3).any(|c| varia(&|k| ls[k][i].2[c])) {
                    let t: Vec<f32> = ls.iter().flat_map(|l| l[i].2).collect(); let o = bin.floats(&t, "VEC3", false, None);
                    samp.push(json!({"input": at, "output": o})); canales.push(json!({"sampler": samp.len() - 1, "target": {"node": i, "path": "scale"}}));
                }
            }
            anims.push(json!({"name": n, "channels": canales, "samplers": samp}));
        }
        while bin.b.len() % 4 != 0 { bin.b.push(0); }
        let mut g = json!({"asset": {"version": "2.0", "generator": "JXMod glb.rs"}, "scene": 0, "scenes": [{"nodes": raices}], "nodes": nodos, "meshes": mallas, "skins": pieles,
            "materials": mats, "textures": texs, "images": imgs, "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}],
            "animations": anims, "accessors": bin.acc, "bufferViews": bin.vistas, "buffers": [{"byteLength": bin.b.len()}],
            "extras": {"tam": pj0.tam, "ojo": pj0.ojo, "vel": {"caminar": 1.7, "correr": 5.2, "agachado_caminar": 1.4}}});
        if g["textures"].as_array().map_or(true, |x| x.is_empty()) { for k in ["textures", "images", "samplers"] { g.as_object_mut().unwrap().remove(k); } }
        let mut js = serde_json::to_vec(&g).unwrap(); while js.len() % 4 != 0 { js.push(b' '); }
        let mut o = vec![]; o.extend_from_slice(b"glTF"); o.extend_from_slice(&2u32.to_le_bytes()); o.extend_from_slice(&((12 + 8 + js.len() + 8 + bin.b.len()) as u32).to_le_bytes());
        o.extend_from_slice(&(js.len() as u32).to_le_bytes()); o.extend_from_slice(b"JSON"); o.extend_from_slice(&js);
        o.extend_from_slice(&(bin.b.len() as u32).to_le_bytes()); o.extend_from_slice(b"BIN\0"); o.extend_from_slice(&bin.b);
        std::fs::write(format!("{sal}/{skin}.glb"), &o).unwrap();
        println!("{skin}: {} nodos, {} pieles, {} texturas, {} KB (tam {:.2})", nn, pieles.len(), imgs.len(), o.len() / 1024, pj0.tam);
    }
}
