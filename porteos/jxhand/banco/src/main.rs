//! Banco de pruebas de JX Hand Engine (nativo): inspeccionar modelos, correr fotos (con el dibujo de lo que encontró) y
//! medir tiempos.
//!   jxhand-banco ver MODELO.tflite [todo]
//!   jxhand-banco foto CARPETA_MODELOS FOTO.png SALIDA.png
//!   jxhand-banco medir CARPETA_MODELOS FOTO.png [veces]
use image::{Rgba, RgbaImage};
use jxhand::mano::{self, Detector, Puntero, Roi, PUNTOS};
use std::{fs, time::Instant};
#[cfg(feature = "gl")]
mod egl;

const HUESOS: [(usize, usize); 21] = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 5), (5, 6), (6, 7), (7, 8), (5, 9), (9, 10), (10, 11), (11, 12), (9, 13), (13, 14), (14, 15), (15, 16), (13, 17), (17, 18), (18, 19), (19, 20), (0, 17)];

fn linea(im: &mut RgbaImage, a: (f32, f32), b: (f32, f32), c: Rgba<u8>, grosor: f32) {
    let n = ((b.0 - a.0).hypot(b.1 - a.1) as usize).max(1);
    for i in 0..=n { let t = i as f32 / n as f32; punto(im, (a.0 + (b.0 - a.0) * t, a.1 + (b.1 - a.1) * t), grosor, c); }
}
fn punto(im: &mut RgbaImage, p: (f32, f32), r: f32, c: Rgba<u8>) {
    let (w, h) = im.dimensions();
    for dy in -(r as i32)..=(r as i32) { for dx in -(r as i32)..=(r as i32) {
        if (dx * dx + dy * dy) as f32 > r * r { continue; }
        let (x, y) = (p.0 as i32 + dx, p.1 as i32 + dy);
        if x >= 0 && y >= 0 && (x as u32) < w && (y as u32) < h { im.put_pixel(x as u32, y as u32, c); }
    } }
}
fn cuadrado(im: &mut RgbaImage, r: &Roi, c: Rgba<u8>) {
    let (co, si) = (r.ang.cos(), r.ang.sin()); let l = r.lado / 2.0;
    let es: Vec<(f32, f32)> = [(-1.0, -1.0), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)].iter().map(|&(u, v): &(f32, f32)| (r.cx + (u * co - v * si) * l, r.cy + (u * si + v * co) * l)).collect();
    for i in 0..4 { linea(im, es[i], es[(i + 1) % 4], c, 1.5); }
    // la parte de arriba del cuadrado (hacia donde apuntan los dedos), más gruesa
    linea(im, es[0], es[1], c, 3.0);
}

fn cargar(carpeta: &str) -> (Detector, Puntero) {
    let d = Detector::nuevo(&fs::read(format!("{}/hand_detector.tflite", carpeta)).unwrap()).unwrap();
    let p = Puntero::nuevo(&fs::read(format!("{}/hand_landmarks_detector.tflite", carpeta)).unwrap()).unwrap();
    (d, p)
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if let Some(n) = std::env::var("JXH_HILOS").ok().and_then(|v| v.parse().ok()) { jxhand::hilos::configurar(n); }
    if std::env::var("JXH_F16").map(|v| v == "0").unwrap_or(false) { jxhand::red::USAR_F16.store(false, std::sync::atomic::Ordering::Relaxed); }
    if std::env::var("JXH_8BITS").map(|v| v == "0").unwrap_or(false) { jxhand::red::USAR_8.store(false, std::sync::atomic::Ordering::Relaxed); }
    match a.get(1).map(|s| s.as_str()) {
        Some("ver") => {
            let m = jxhand::tflite::leer(&fs::read(&a[2]).unwrap()).unwrap();
            let mut cuenta = std::collections::BTreeMap::new();
            for o in &m.operadores { *cuenta.entry(format!("{:?}", o.op).split(|c| c == ' ' || c == '{').next().unwrap().to_string()).or_insert(0) += 1; }
            println!("tensores {} · operadores {} · {:?}", m.tensores.len(), m.operadores.len(), cuenta);
            for &i in &m.entradas { println!("entrada {} {:?} {:?}", m.tensores[i].nombre, m.tensores[i].forma, m.tensores[i].tipo); }
            for &i in &m.salidas { println!("salida {} {:?} {:?}", m.tensores[i].nombre, m.tensores[i].forma, m.tensores[i].tipo); }
            if a.get(3).map(|s| s == "todo").unwrap_or(false) {
                for (k, o) in m.operadores.iter().enumerate() {
                    let f = |v: &Vec<i32>| v.iter().map(|&i| if i < 0 { "-".into() } else { format!("{}{:?}", i, m.tensores[i as usize].forma) }).collect::<Vec<_>>().join(" ");
                    println!("{:3} {:?} | {} -> {}", k, o.op, f(&o.entradas), f(&o.salidas));
                }
            }
        }
        Some("foto") => {
            let (mut det, mut pun) = cargar(&a[2]);
            let mut im = image::open(&a[3]).unwrap().to_rgba8(); let (w, h) = im.dimensions();
            let rgba = im.as_raw().clone();
            let t0 = Instant::now();
            let palmas = det.detectar(&rgba, w as usize, h as usize);
            let t1 = t0.elapsed();
            println!("{}: {} palma(s) en {:.1} ms (mejor puntaje {:.3})", a[3], palmas.len(), t1.as_secs_f64() * 1e3, det.mejor);
            for (k, p) in palmas.iter().enumerate() {
                let roi = mano::roi_de_palma(p);
                let t2 = Instant::now(); let r = pun.puntos(&rgba, w as usize, h as usize, &roi); let t3 = t2.elapsed();
                let roi2 = mano::roi_de_puntos(&r.img);
                let r2 = pun.puntos(&rgba, w as usize, h as usize, &roi2);
                println!("  mano {}: palma {:.2} · presencia {:.3} → {:.3} (2ª pasada) · derecha {:.2} · {:.1} ms · lado {:.0} px, giro {:.0}°",
                    k, p.puntaje, r.presencia, r2.presencia, r2.derecha, t3.as_secs_f64() * 1e3, roi2.lado, roi2.ang.to_degrees());
                cuadrado(&mut im, &roi, Rgba([255, 200, 0, 255]));
                cuadrado(&mut im, &roi2, Rgba([0, 200, 255, 255]));
                for &(i, j) in &HUESOS { linea(&mut im, (r2.img[i].x, r2.img[i].y), (r2.img[j].x, r2.img[j].y), Rgba([255, 255, 255, 255]), 2.0); }
                for i in 0..PUNTOS { punto(&mut im, (r2.img[i].x, r2.img[i].y), 4.0, if i == 0 { Rgba([255, 60, 60, 255]) } else if i % 4 == 0 { Rgba([255, 62, 138, 255]) } else { Rgba([122, 60, 255, 255]) }); }
                // el largo de la mano en metros (muñeca → punta del medio, por los huesos): para ver que el 3D tiene sentido
                let d = |i: usize, j: usize| { let (p, q) = (r2.mundo[i], r2.mundo[j]); ((p.x - q.x).powi(2) + (p.y - q.y).powi(2) + (p.z - q.z).powi(2)).sqrt() };
                println!("     3D: muñeca→nudillo medio {:.1} cm, dedo medio {:.1} cm", d(0, 9) * 100.0, (d(9, 10) + d(10, 11) + d(11, 12)) * 100.0);
                let wv: [jxhand::esqueleto::V3; 21] = std::array::from_fn(|i| jxhand::esqueleto::V3::de(&r2.mundo[i]));
                let mr = jxhand::esqueleto::marco_palma(&wv, r2.derecha > 0.5);
                let wl: [jxhand::esqueleto::V3; 21] = std::array::from_fn(|i| wv[i].menos(wv[0]));
                let mr = jxhand::esqueleto::Marco { o: jxhand::esqueleto::V3::default(), ..mr };
                let an = jxhand::esqueleto::angulos(&wl, &mr); let ci = jxhand::esqueleto::cierre(&an);
                let nn = jxhand::esqueleto::normal_palma(&mr);
                // la palma mira a la cámara si su normal apunta hacia ella (z negativa: z crece alejándose)
                println!("     x en la imagen: muñeca {:.0}, punta del pulgar {:.0}, punta del índice {:.0}, punta del meñique {:.0} · z punta del pulgar {:.3}, del meñique {:.3}", r2.img[0].x, r2.img[4].x, r2.img[8].x, r2.img[20].x, r2.mundo[4].z, r2.mundo[20].z);
                println!("     normal de la palma (x, y, z): ({:.2}, {:.2}, {:.2}) → {}", nn.x, nn.y, nn.z, if nn.z < 0.0 { "la palma mira a la cámara" } else { "el dorso mira a la cámara" });
                let g = |x: f32| x.to_degrees().round() as i32;
                println!("     ángulos (base, abre, medio, punta)°: {:?} · cierre {:?}", an.iter().map(|a| (g(a.flex), g(a.abre), g(a.medio), g(a.punta))).collect::<Vec<_>>(), ci.iter().map(|c| (c * 100.0).round() as i32).collect::<Vec<_>>());
            }
            im.save(&a[4]).unwrap();
        }
        Some("medir") => {
            let (mut det, mut pun) = cargar(&a[2]);
            let im = image::open(&a[3]).unwrap().to_rgba8(); let (w, h) = im.dimensions(); let rgba = im.as_raw().clone();
            let veces: usize = a.get(4).and_then(|s| s.parse().ok()).unwrap_or(20);
            let palmas = det.detectar(&rgba, w as usize, h as usize);
            let roi = palmas.first().map(mano::roi_de_palma).unwrap_or(Roi { cx: w as f32 / 2.0, cy: h as f32 / 2.0, lado: 300.0, ang: 0.0 });
            let t0 = Instant::now(); for _ in 0..veces { det.detectar(&rgba, w as usize, h as usize); } let td = t0.elapsed().as_secs_f64() * 1e3 / veces as f64;
            pun.puntos(&rgba, w as usize, h as usize, &roi); pun.ms_recorte = 0.0; pun.ms_red = 0.0;
            let t0 = Instant::now(); for _ in 0..veces { pun.puntos(&rgba, w as usize, h as usize, &roi); } let tp = t0.elapsed().as_secs_f64() * 1e3 / veces as f64;
            println!("detector {:.2} ms · puntos {:.2} ms (recorte {:.3} · red {:.2}) (promedio de {}) · f16 {} · dot {} · i8mm {}", td, tp, pun.ms_recorte / veces as f32, pun.ms_red / veces as f32, veces,
                jxhand::red::hay_f16(), jxhand::red::hay_dot(), jxhand::red::i8mm_en_uso());
        }
        Some("tam") => {
            // tam MODELOS FOTO...: el modelo liviano de los puntos con el recorte más chico (192, 160, 144, 128) contra el
            // mismo a 224, sobre el mismo cuadrado de la mano; y, de referencia, el liviano a 224 contra el completo
            let (mut det, mut com) = cargar(&a[2]);
            let lite = fs::read(format!("{}/hand_landmark_lite.tflite", a[2])).unwrap();
            let mut l224 = Puntero::nuevo(&lite).unwrap();
            let tams = [192usize, 160, 144, 128];
            let mut pt: Vec<(Puntero, Puntero)> = tams.iter().map(|&t| (Puntero::nuevo_tam(&lite, t, 224.0).unwrap(), Puntero::nuevo_tam(&lite, t, t as f32).unwrap())).collect();
            let err = |a: &mano::Puntos, b: &mano::Puntos, palma: f32| -> f32 { (0..PUNTOS).map(|i| (a.img[i].x - b.img[i].x).hypot(a.img[i].y - b.img[i].y)).sum::<f32>() / PUNTOS as f32 / palma * 100.0 };
            let mut suma = vec![(0f32, 0f32, 0f32); tams.len()]; let (mut ref_lc, mut n) = (0f32, 0usize);
            for foto in &a[3..] {
                let Ok(im) = image::open(foto) else { continue; }; let im = im.to_rgba8(); let (w, h) = (im.width() as usize, im.height() as usize); let b = im.as_raw();
                let ps = det.detectar(b, w, h); let Some(pa) = ps.first() else { continue; };
                if det.mejor < 0.6 { continue; }
                let mut r = com.puntos(b, w, h, &mano::roi_de_palma(pa));
                for _ in 0..2 { r = com.puntos(b, w, h, &mano::roi_de_puntos(&r.img)); }
                if r.presencia < 0.8 { continue; }
                let roi = r.roi; let palma = (r.img[0].x - r.img[9].x).hypot(r.img[0].y - r.img[9].y);
                let rl = l224.puntos(b, w, h, &roi); let e_ref = err(&rl, &r, palma);
                let mut linea = format!("{:40} pres {:.3} · liviano/completo {:5.2} %", foto.rsplit('/').next().unwrap().chars().take(40).collect::<String>(), rl.presencia, e_ref);
                for (k, (pa224, pat)) in pt.iter_mut().enumerate() {
                    let (x, y) = (pa224.puntos(b, w, h, &roi), pat.puntos(b, w, h, &roi));
                    let (ea, eb) = (err(&x, &rl, palma), err(&y, &rl, palma));
                    linea += &format!(" · {} [÷224 {:5.2} ÷t {:5.2} pres {:.3}]", tams[k], ea, eb, y.presencia);
                    suma[k].0 += ea; suma[k].1 += eb; suma[k].2 += y.presencia;
                }
                println!("{}", linea); ref_lc += e_ref; n += 1;
            }
            if n > 0 {
                println!("== {} fotos · liviano a 224 contra el completo: {:.2} % de la palma", n, ref_lc / n as f32);
                for (k, t) in tams.iter().enumerate() { println!("   {}: contra el liviano a 224: ÷224 {:.2} % · ÷{} {:.2} % · presencia media {:.3}", t, suma[k].0 / n as f32, t, suma[k].1 / n as f32, suma[k].2 / n as f32); }
                // y lo que tarda cada uno (un hilo)
                let img = vec![0.5f32; 224 * 224 * 3]; let _ = img;
                for t in [224usize, 192, 160, 144, 128] {
                    let mut red = jxhand::red::Red::cargar_tam(&lite, Some((t, t))).unwrap(); for v in red.entrada(0).iter_mut() { *v = 0.5; } red.correr();
                    let t0 = std::time::Instant::now(); for _ in 0..20 { red.correr(); } println!("   {} × {}: {:.2} ms", t, t, t0.elapsed().as_secs_f64() * 1e3 / 20.0);
                }
            }
        }
        Some("int8") => {
            // int8 MODELOS FOTO...: cuánto se mueven los puntos del modelo liviano con los pesos y las salidas de cada
            // capa redondeados a 8 bits (escalas calibradas con las mismas fotos, con el cuadrado un poco movido)
            let (mut det, mut com) = cargar(&a[2]);
            let lite = fs::read(format!("{}/hand_landmark_lite.tflite", a[2])).unwrap();
            let mut l32 = Puntero::nuevo(&lite).unwrap(); let mut l8 = Puntero::nuevo(&lite).unwrap();
            l8.red_mut().pesos_a_8bits();
            let err = |a: &mano::Puntos, b: &mano::Puntos, palma: f32| -> (f32, f32) { let d: Vec<f32> = (0..PUNTOS).map(|i| (a.img[i].x - b.img[i].x).hypot(a.img[i].y - b.img[i].y) / palma * 100.0).collect(); (d.iter().sum::<f32>() / PUNTOS as f32, d.iter().cloned().fold(0.0, f32::max)) };
            let mut casos = Vec::new();
            for foto in &a[3..] {
                let Ok(im) = image::open(foto) else { continue; }; let im = im.to_rgba8(); let (w, h) = (im.width() as usize, im.height() as usize); let b = im.as_raw().clone();
                let ps = det.detectar(&b, w, h); let Some(pa) = ps.first() else { continue; }; if det.mejor < 0.6 { continue; }
                let mut r = com.puntos(&b, w, h, &mano::roi_de_palma(pa)); for _ in 0..2 { r = com.puntos(&b, w, h, &mano::roi_de_puntos(&r.img)); }
                if r.presencia < 0.8 { continue; }
                let palma = (r.img[0].x - r.img[9].x).hypot(r.img[0].y - r.img[9].y);
                // (el cuadrado tal cual y movido: girado, más grande o más chico, corrido)
                for (k, (da, de, dx)) in [(0.0, 1.0, 0.0), (0.25, 1.0, 0.0), (-0.3, 1.1, 0.05), (0.1, 0.9, -0.05), (-0.15, 1.2, 0.03), (0.4, 0.95, 0.0)].iter().enumerate() {
                    let mut roi = r.roi; roi.ang += da; roi.lado *= de; roi.cx += dx * roi.lado;
                    casos.push((foto.rsplit('/').next().unwrap().to_string(), k, b.clone(), w, h, roi, palma));
                }
            }
            // (antes: sólo las 1×1 en 8 bits, con la escala de cada cuadro)
            {
                let mut q = Puntero::nuevo(&lite).unwrap(); q.red_mut().pesos_a_8bits_de(true); q.red_mut().sim8_1x1 = true;
                let (mut sm, mut mx, mut dp) = (0f32, 0f32, 0f32); let mut peores = Vec::new();
                for c in &casos { let (x, y) = (l32.puntos(&c.2, c.3, c.4, &c.5), q.puntos(&c.2, c.3, c.4, &c.5)); let (m, mm) = err(&x, &y, c.6); sm += m; mx = mx.max(mm); dp = dp.max((x.presencia - y.presencia).abs()); peores.push((m, c.0.clone(), c.1)); }
                peores.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
                println!("== sólo las 1×1 en 8 bits (escala de cada cuadro): {} casos · {:.2} % de la palma en promedio, el peor punto {:.2} % · presencia ±{:.3} · peores casos {:?}", casos.len(), sm / casos.len() as f32, mx, dp, &peores[..3.min(peores.len())]);
            }
            // calibrar: el máximo de cada tensor con los pesos ya en 8 bits
            let nt = l8.red_mut().tensores(); l8.red_mut().rangos = Some(vec![0.0; nt]); l8.red_mut().minimos = Some(vec![f32::INFINITY; nt]);
            for c in &casos { l8.puntos(&c.2, c.3, c.4, &c.5); }
            let rangos = l8.red_mut().rangos.take().unwrap(); let minimos = l8.red_mut().minimos.take().unwrap();
            let escala = |t: usize| -> f32 { if minimos[t] >= 0.0 { -rangos[t] / 255.0 } else { rangos[t] / 127.0 } };
            let elegibles: Vec<usize> = (0..nt).filter(|&t| l8.red_mut().es_de_8bits(t)).collect();
            // la sensibilidad: de a un tensor en 8 bits (los demás en float), cuánto se mueven los puntos
            let mut sens = Vec::new();
            for &t in &elegibles {
                let mut esc = vec![0f32; nt]; esc[t] = escala(t); l8.red_mut().simular8 = Some(esc);
                let mut sm = 0f32; for c in casos.iter().step_by(2) { let (x, y) = (l32.puntos(&c.2, c.3, c.4, &c.5), l8.puntos(&c.2, c.3, c.4, &c.5)); sm += err(&x, &y, c.6).0; }
                sens.push((t, sm / casos.len().div_ceil(2) as f32));
            }
            sens.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
            println!("   los más delicados (tensor, forma, % de la palma, mín/máx): {:?}", sens.iter().take(10).map(|&(t, e)| (t, format!("{:?}", l8.red_mut().forma(t)), (e * 100.0).round() / 100.0, (minimos[t] * 10.0).round() / 10.0, (rangos[t] * 10.0).round() / 10.0)).collect::<Vec<_>>());
            // y con los N más delicados en float
            for nf in [0usize, 3, 6, 10, 15] {
                let flot: Vec<usize> = sens.iter().take(nf).map(|x| x.0).collect();
                let esc: Vec<f32> = (0..nt).map(|t| if elegibles.contains(&t) && !flot.contains(&t) { escala(t) } else { 0.0 }).collect();
                l8.red_mut().simular8 = Some(esc);
                let (mut sm, mut mx, mut dp) = (0f32, 0f32, 0f32);
                for c in &casos {
                    let (x, y) = (l32.puntos(&c.2, c.3, c.4, &c.5), l8.puntos(&c.2, c.3, c.4, &c.5));
                    let (m, mm) = err(&x, &y, c.6); sm += m; mx = mx.max(mm); dp = dp.max((x.presencia - y.presencia).abs());
                    if nf == 0 && c.1 == 0 { println!("   {:30} medio {:.2} % · peor punto {:.2} % · presencia {:.3} / {:.3}", c.0.chars().take(30).collect::<String>(), m, mm, x.presencia, y.presencia); }
                }
                println!("== 8 bits ({} en float de {}): {} casos · puntos a {:.2} % de la palma en promedio, el peor {:.2} % · presencia ±{:.3}", nf, elegibles.len(), casos.len(), sm / casos.len() as f32, mx, dp);
            }
        }
        Some("dettam") => {
            // dettam MODELOS FOTO...: el detector de palmas mirando la imagen a 192 (el de MediaPipe), 160, 128 y 96, con
            // cada foto puesta en un cuadro de cámara de 480 × 640 a 3 tamaños: si encuentra la mano y si de ahí sale el
            // mismo seguimiento (los puntos después de 2 pasadas) que con 192
            let dm = fs::read(format!("{}/hand_detector.tflite", a[2])).unwrap();
            let tams = [192usize, 160, 128, 96];
            let mut dets: Vec<Detector> = tams.iter().map(|&t| Detector::nuevo_tam(&dm, t).unwrap()).collect();
            let (_, mut com) = cargar(&a[2]);
            let (mut hall, mut err_s, mut n, mut ms) = (vec![0usize; tams.len()], vec![0f32; tams.len()], 0usize, vec![0f64; tams.len()]);
            for foto in &a[3..] {
                let Ok(im) = image::open(foto) else { continue; }; let im = im.to_rgba8();
                for &esc in &[1.0f32, 0.6, 0.4] {
                    let (fw, fh) = (480u32, 640u32);
                    let k = (fw as f32 / im.width() as f32).min(fh as f32 / im.height() as f32) * esc;
                    let (nw, nh) = (((im.width() as f32 * k) as u32).max(1), ((im.height() as f32 * k) as u32).max(1));
                    let chica = image::imageops::resize(&im, nw, nh, image::imageops::FilterType::Triangle);
                    let mut cuadro = RgbaImage::from_pixel(fw, fh, Rgba([90, 90, 95, 255]));
                    image::imageops::overlay(&mut cuadro, &chica, ((fw - nw) / 2) as i64, ((fh - nh) / 3) as i64);
                    let b = cuadro.as_raw(); let (w, h) = (fw as usize, fh as usize);
                    // (el de 192 hace de referencia: si no encuentra, el caso no cuenta)
                    let mut refe: Option<mano::Puntos> = None; let mut linea = format!("{:28} ×{:.1}:", foto.rsplit('/').next().unwrap().chars().take(28).collect::<String>(), esc);
                    for (i, d) in dets.iter_mut().enumerate() {
                        let t0 = Instant::now(); let ps = d.detectar(b, w, h); ms[i] += t0.elapsed().as_secs_f64() * 1e3;
                        let Some(pa) = ps.first() else { linea += &format!(" {} no ({:.2})", tams[i], d.mejor); if i == 0 { break; } continue; };
                        let mut r = com.puntos(b, w, h, &mano::roi_de_palma(pa)); for _ in 0..2 { r = com.puntos(b, w, h, &mano::roi_de_puntos(&r.img)); }
                        if i == 0 { if r.presencia < 0.8 { linea += " (192: la mano no pasa)"; break; } refe = Some(r.clone()); n += 1; hall[0] += 1; linea += &format!(" 192 sí ({:.2})", d.mejor); continue; }
                        let rf = refe.as_ref().unwrap(); let palma = (rf.img[0].x - rf.img[9].x).hypot(rf.img[0].y - rf.img[9].y);
                        let e = (0..PUNTOS).map(|q| (r.img[q].x - rf.img[q].x).hypot(r.img[q].y - rf.img[q].y)).sum::<f32>() / PUNTOS as f32 / palma * 100.0;
                        if r.presencia >= 0.8 && e < 5.0 { hall[i] += 1; err_s[i] += e; }
                        linea += &format!(" {} {} ({:.2}, {:.1} %)", tams[i], if r.presencia >= 0.8 && e < 5.0 { "sí" } else { "NO" }, d.mejor, e);
                    }
                    println!("{}", linea);
                }
            }
            for (i, t) in tams.iter().enumerate() { println!("== {}: encuentra {}/{} · puntos tras 2 pasadas a {:.2} % de la palma de los de 192 · {:.2} ms por imagen", t, hall[i], n, if hall[i] > 0 { err_s[i] / hall[i] as f32 } else { 0.0 }, ms[i] / (n.max(1) as f64)); }
        }
        Some("subnormales") => {
            // subnormales MODELOS FOTO...: en la red de los puntos (completa), cuántos valores quedan subnormales
            let (mut det, mut pun) = cargar(&a[2]);
            for foto in &a[3..] {
                let im = image::open(foto).unwrap().to_rgba8(); let (w, h) = (im.width() as usize, im.height() as usize); let b = im.as_raw();
                let roi = det.detectar(b, w, h).first().map(mano::roi_de_palma).unwrap_or(Roi { cx: w as f32 / 2.0, cy: h as f32 / 2.0, lado: w.min(h) as f32, ang: 0.0 });
                pun.puntos(b, w, h, &roi);
                let (s32, s16, n) = pun.red_mut().subnormales();
                println!("{}: subnormales float32 {} · en float16 serían {} ({:.3} %) · de {}", foto.rsplit('/').next().unwrap(), s32, s16, s16 as f64 / n as f64 * 100.0, n);
            }
        }
        Some("salidas") => {
            if std::env::var_os("JXH_DW_LENTO").is_some() { jxhand::red::DW_RAPIDO.store(false, std::sync::atomic::Ordering::Relaxed); }
            // salidas MODELOS FOTO...: las palmas y los puntos (completo y liviano) con todos los decimales, para comparar
            // dos armados o dos formas de correr (p. ej. con JXH_SIN_FUNDIR=1)
            let (mut det, mut com) = cargar(&a[2]);
            let mut lite = Puntero::nuevo(&fs::read(format!("{}/hand_landmark_lite.tflite", a[2])).unwrap()).unwrap();
            for foto in &a[3..] {
                let Ok(im) = image::open(foto) else { continue; }; let im = im.to_rgba8(); let (w, h) = (im.width() as usize, im.height() as usize); let b = im.as_raw();
                let ps = det.detectar(b, w, h); print!("{} mejor {:.6}", foto.rsplit('/').next().unwrap(), det.mejor);
                if let Some(pa) = ps.first() {
                    print!(" caja {:?}", pa.caja);
                    let roi = mano::roi_de_palma(pa); let r = com.puntos(b, w, h, &roi); let l = lite.puntos(b, w, h, &roi);
                    print!(" completo {:.6} {:?} liviano {:.6} {:?}", r.presencia, r.img.iter().map(|p| (p.x * 1000.0).round() / 1000.0).collect::<Vec<_>>(), l.presencia, l.img.iter().map(|p| (p.y * 1000.0).round() / 1000.0).collect::<Vec<_>>());
                }
                println!();
            }
        }
        Some("hilosdin") => {
            // hilosdin MODELOS FOTO: los puntos con 4, 3, 2, 1, 2, 4 hilos cambiando en el medio (como el que elige solo)
            let (mut det, mut pun) = cargar(&a[2]);
            let im = image::open(&a[3]).unwrap().to_rgba8(); let (w, h) = (im.width() as usize, im.height() as usize); let b = im.as_raw();
            let ps = det.detectar(b, w, h); let roi = mano::roi_de_palma(&ps[0]);
            for n in [4usize, 3, 2, 1, 2, 3, 4] {
                jxhand::hilos::configurar(n); for _ in 0..3 { pun.puntos(b, w, h, &roi); }
                let t0 = Instant::now(); for _ in 0..20 { pun.puntos(b, w, h, &roi); } println!("{} hilos: {:.2} ms", n, t0.elapsed().as_secs_f64() * 1e3 / 20.0);
            }
        }
        Some("ocho") => {
            // ocho MODELOS FOTO...: el modelo liviano con las 1×1 en 8 bits contra sin (en la PC hace falta JXH_8BITS_PC=1),
            // sobre el mismo cuadrado de la mano (el del completo después de 2 pasadas), con el cuadrado un poco movido; y
            // cuánto tarda la red de cada forma
            let (mut det, mut com) = cargar(&a[2]);
            let mut lite = Puntero::nuevo(&fs::read(format!("{}/hand_landmark_lite.tflite", a[2])).unwrap()).unwrap();
            let (mut sm, mut mx, mut n, mut dp) = (0f32, 0f32, 0usize, 0f32); let mut lineas = Vec::new();
            for foto in &a[3..] {
                let Ok(im) = image::open(foto) else { continue; }; let im = im.to_rgba8(); let (w, h) = (im.width() as usize, im.height() as usize); let b = im.as_raw();
                let ps = det.detectar(b, w, h); let Some(pa) = ps.first() else { continue; }; if det.mejor < 0.6 { continue; }
                let mut r = com.puntos(b, w, h, &mano::roi_de_palma(pa)); for _ in 0..2 { r = com.puntos(b, w, h, &mano::roi_de_puntos(&r.img)); }
                if r.presencia < 0.8 { continue; }
                let palma = (r.img[0].x - r.img[9].x).hypot(r.img[0].y - r.img[9].y);
                for (da, de) in [(0.0f32, 1.0f32), (0.25, 1.0), (-0.3, 1.1), (0.1, 0.9)] {
                    let mut roi = r.roi; roi.ang += da; roi.lado *= de;
                    jxhand::red::USAR_8.store(false, std::sync::atomic::Ordering::Relaxed); let x = lite.puntos(b, w, h, &roi);
                    jxhand::red::USAR_8.store(true, std::sync::atomic::Ordering::Relaxed); let y = lite.puntos(b, w, h, &roi);
                    let d: Vec<f32> = (0..PUNTOS).map(|i| (x.img[i].x - y.img[i].x).hypot(x.img[i].y - y.img[i].y) / palma * 100.0).collect();
                    let m = d.iter().sum::<f32>() / PUNTOS as f32; sm += m; mx = mx.max(d.iter().cloned().fold(0.0, f32::max)); n += 1; dp = dp.max((x.presencia - y.presencia).abs());
                    if da == 0.0 { lineas.push(format!("   {:28} {:.2} % · presencia {:.4} / {:.4}", foto.rsplit('/').next().unwrap().chars().take(28).collect::<String>(), m, x.presencia, y.presencia)); }
                    if std::env::var("JXH_PUNTOS").is_ok() && da == 0.0 { println!("{:?}", y.img.iter().map(|p| (p.x, p.y)).collect::<Vec<_>>()); }
                }
            }
            for l in &lineas { println!("{}", l); }
            println!("== 1×1 en 8 bits contra sin: {} casos · {:.2} % de la palma en promedio, el peor punto {:.2} % · presencia ±{:.4} · en uso: {}", n, sm / n.max(1) as f32, mx, dp, jxhand::red::ocho_en_uso());
            let lm = fs::read(format!("{}/hand_landmark_lite.tflite", a[2])).unwrap();
            let mut red = jxhand::red::Red::cargar(&lm).unwrap(); red.con_ocho = true; for v in red.entrada(0).iter_mut() { *v = 0.5; }
            for u in [false, true] { jxhand::red::USAR_8.store(u, std::sync::atomic::Ordering::Relaxed); red.correr(); let t0 = Instant::now(); for _ in 0..10 { red.correr(); } println!("   red {}: {:.2} ms", if u { "con 8 bits" } else { "sin" }, t0.elapsed().as_secs_f64() * 1e3 / 10.0); }
        }
        Some("capas") => {
            let t: Option<usize> = a.get(3).and_then(|x| x.parse().ok());
            let red = jxhand::red::Red::cargar_tam(&fs::read(&a[2]).unwrap(), t.map(|t| (t, t))).unwrap();
            for (i, l) in red.describir().iter().enumerate() { println!("{:3} {}", i, l); }
        }
        Some("perfil") => {
            for m in ["hand_detector", "hand_landmarks_detector", "hand_landmark_lite"] {
                let mut red = jxhand::red::Red::cargar(&fs::read(format!("{}/{}.tflite", a[2], m)).unwrap()).unwrap();
                for v in red.entrada(0).iter_mut() { *v = 0.5; }
                red.correr();
                let mut acum: std::collections::BTreeMap<String, (f64, usize)> = Default::default();
                for _ in 0..10 { for (k, d, n) in red.correr_midiendo() { let e = acum.entry(k).or_insert((0.0, n)); e.0 += d / 10.0; } }
                let mut v: Vec<_> = acum.into_iter().collect(); v.sort_by(|a, b| b.1 .0.partial_cmp(&a.1 .0).unwrap());
                let tot: f64 = v.iter().map(|x| x.1 .0).sum();
                let (capas, g, otras) = red.cuentas();
                let (c16, s16) = red.cuentas16();
                println!("   (float16: {} capas, {} tensores con copia en float16) · las que convierten su entrada: {:?}", c16, s16, red.sin_sombra());
                println!("== {} · {:.1} ms · 1×1: {:.0} M operaciones · resto: {:.0} M · capas 1×1 (n, entrada, salida): {:?}", m, tot, g / 1e6, otras / 1e6, &capas[..capas.len().min(8)]);
                for (k, (d, n)) in v.iter().take(12) { println!("   {:22} {:6.2} ms  {:4.1}%  ({} capas)", k, d, d / tot * 100.0, n); }
            }
        }
        Some("verdad") => {
            // la red contra un conjunto con la verdad en 3D (HanCo, sólo para medir; no va en el repo): guarda lo que da la
            // red en cada cuadro para probar después el ajuste y los filtros sin volver a correrla.
            // uso: verdad MODELOS LISTA.tsv SALIDA.bin PARTE DE_CUANTAS [cuadros por secuencia]
            let (_, mut comp) = cargar(&a[2]);
            let mut liv = Puntero::nuevo(&fs::read(format!("{}/hand_landmark_lite.tflite", a[2])).unwrap()).unwrap();
            let (parte, de): (usize, usize) = (a[5].parse().unwrap(), a[6].parse().unwrap());
            let tope: usize = a.get(7).and_then(|v| v.parse().ok()).unwrap_or(40);
            let mut sal: Vec<u8> = Vec::new(); let mut n = 0;
            let num = |v: f32, s: &mut Vec<u8>| s.extend_from_slice(&v.to_le_bytes());
            let mut cuenta = std::collections::BTreeMap::<String, usize>::new(); let mut orden: Vec<String> = Vec::new();
            for (li, l) in fs::read_to_string(&a[3]).unwrap().lines().enumerate() {
                let c: Vec<&str> = l.split('\t').collect();
                if !orden.iter().any(|x| x == c[1]) { orden.push(c[1].to_string()); }
                let k = cuenta.entry(c[1].to_string()).or_insert(0); *k += 1;
                if *k > tope || orden.iter().position(|x| x == c[1]).unwrap() % de != parte { continue; }
                let nums = |t: &str| t.split(' ').map(|x| x.parse::<f32>().unwrap()).collect::<Vec<f32>>();
                let (kk, q) = (nums(c[5]), nums(c[6]));
                let im = image::open(c[0]).unwrap().to_rgba8(); let (w, h) = (im.width() as usize, im.height() as usize);
                let gt: [mano::P3; 21] = std::array::from_fn(|i| mano::P3 { x: kk[0] * q[i * 3] / q[i * 3 + 2] + kk[2], y: kk[1] * q[i * 3 + 1] / q[i * 3 + 2] + kk[3], z: 0.0 });
                let r0 = mano::roi_de_puntos(&gt);
                num(li as f32, &mut sal); num(c[1][..4].parse::<f32>().unwrap() * 10.0 + c[1][7..].parse::<f32>().unwrap(), &mut sal); num(c[2].parse().unwrap(), &mut sal); num(c[3].parse().unwrap(), &mut sal);
                for v in &kk { num(*v, &mut sal); } for v in &q { num(*v, &mut sal); }
                let guarda = |r: &mano::Puntos, s: &mut Vec<u8>| { num(r.presencia, s); num(r.derecha, s); for v in [r.roi.cx, r.roi.cy, r.roi.lado, r.roi.ang] { num(v, s); } for p in r.img.iter().chain(r.mundo.iter()) { num(p.x, s); num(p.y, s); num(p.z, s); } };
                let u = comp.puntos(im.as_raw(), w, h, &r0); let r1 = mano::roi_de_puntos(&u.img);
                let b = comp.puntos(im.as_raw(), w, h, &r1); guarda(&b, &mut sal);
                let l2 = liv.puntos(im.as_raw(), w, h, &r1); guarda(&l2, &mut sal);
                // otra mirada: el mismo cuadrado girado y un poco más grande / más chico
                let g1 = Roi { ang: r1.ang + 0.2, lado: r1.lado * 1.08, ..r1 }; let g2 = Roi { ang: r1.ang - 0.2, lado: r1.lado * 0.93, ..r1 };
                guarda(&comp.puntos(im.as_raw(), w, h, &g1), &mut sal); guarda(&comp.puntos(im.as_raw(), w, h, &g2), &mut sal);
                guarda(&liv.puntos(im.as_raw(), w, h, &g1), &mut sal);
                n += 1;
            }
            fs::write(&a[4], &sal).unwrap(); println!("{} cuadros", n);
        }
        Some("ajuste") => {
            // el ajuste en el espacio (ajuste.rs) sobre lo que guardó «verdad»: uso: ajuste RED.bin SALIDA.bin [0 completo | 1 liviano] [vueltas]
            let d: Vec<f32> = fs::read(&a[2]).unwrap().chunks_exact(4).map(|x| f32::from_le_bytes(x.try_into().unwrap())).collect();
            let cual: usize = a.get(4).and_then(|v| v.parse().ok()).unwrap_or(0); let vueltas: usize = a.get(5).and_then(|v| v.parse().ok()).unwrap_or(6);
            const R: usize = 6 + 126; const F: usize = 71 + 5 * R; let mut sal: Vec<u8> = Vec::new(); let mut n = 0; let mut seg = 0f64;
            for f in d.chunks_exact(F) {
                let l = jxhand::ajuste::Lente { fx: f[4], fy: f[5], cx: f[6], cy: f[7] }; let r = &f[71 + cual * R..71 + (cual + 1) * R];
                let roi = Roi { cx: r[2], cy: r[3], lado: r[4], ang: r[5] };
                let p3 = |o: usize| -> [mano::P3; 21] { std::array::from_fn(|i| mano::P3 { x: r[o + i * 3], y: r[o + i * 3 + 1], z: r[o + i * 3 + 2] }) };
                let t0 = Instant::now(); let x = jxhand::ajuste::ajustar(&p3(6), &p3(69), &roi, &l, &jxhand::ajuste::PROMEDIO, None, vueltas); seg += t0.elapsed().as_secs_f64(); n += 1;
                for v in x.p { for q in [v.x, v.y, v.z] { sal.extend_from_slice(&q.to_le_bytes()); } } sal.extend_from_slice(&x.error.to_le_bytes());
            }
            fs::write(&a[3], &sal).unwrap(); println!("{} cuadros · {:.3} ms por mano", n, seg * 1e3 / n as f64);
        }
        Some("seguir") => {
            // el motor entero sobre un video guardado (RGBA crudo): uso: seguir MODELOS VIDEO.raw ANCHO ALTO CPS SALIDA.bin [liviano]
            let (w, h): (usize, usize) = (a[4].parse().unwrap(), a[5].parse().unwrap()); let cps: f64 = a[6].parse().unwrap();
            let puntos = if a.get(8).map(|s| s == "liviano").unwrap_or(false) { "hand_landmark_lite" } else { "hand_landmarks_detector" };
            let mut motor = jxhand::Motor::nuevo(&fs::read(format!("{}/hand_detector.tflite", a[2])).unwrap(), &fs::read(format!("{}/{}.tflite", a[2], puntos)).unwrap()).unwrap();
            motor.cfg.prediccion_ms = std::env::var("JXH_PRED").ok().and_then(|v| v.parse().ok()).unwrap_or(0.0);
            if let Some(v) = std::env::var("JXH_FOV").ok().and_then(|v| v.parse().ok()) { motor.cfg.fov_grados = v; }
            let mut fin = std::io::BufReader::new(fs::File::open(&a[3]).unwrap()); let mut img = vec![0u8; w * h * 4]; let mut sal: Vec<u8> = Vec::new(); let mut k = 0;
            while std::io::Read::read_exact(&mut fin, &mut img).is_ok() {
                let t0 = Instant::now(); let manos = motor.procesar(&img, w, h, k as f64 * 1000.0 / cps, false); let ms = t0.elapsed().as_secs_f32() * 1e3;
                for q in 0..2 { let mut v = vec![0f32; 144]; v[0] = k as f32; v[1] = ms; v[2] = motor.inferencias as f32; v[3] = motor.corrio_detector as u8 as f32;
                    if let Some(m) = manos.get(q) { v[4] = 1.0; v[5] = m.id as f32; v[6] = m.derecha as u8 as f32; v[7] = m.presencia; v[8..11].copy_from_slice(&m.posicion); v[11..15].copy_from_slice(&m.rotacion); v[15] = m.gesto as u8 as f32; v[16] = m.roi.lado;
                        for i in 0..21 { v[18 + i * 3..21 + i * 3].copy_from_slice(&m.img[i]); v[81 + i * 3..84 + i * 3].copy_from_slice(&m.mundo[i]); } }
                    for x in v { sal.extend_from_slice(&x.to_le_bytes()); } }
                k += 1; std::thread::sleep(std::time::Duration::from_millis(std::env::var("JXH_PAUSA").ok().and_then(|v| v.parse().ok()).unwrap_or(0)));
            }
            fs::write(&a[7], &sal).unwrap();
        }
        Some("video") => {
            // un «video» hecho moviendo la foto: quieta con ruido (temblor) y después en movimiento (retraso), a 30 cps
            let mut motor = jxhand::Motor::nuevo(&fs::read(format!("{}/hand_detector.tflite", a[2])).unwrap(), &fs::read(format!("{}/hand_landmarks_detector.tflite", a[2])).unwrap()).unwrap();
            // (JXH_AUTO=1: los hilos elegidos midiendo, como en el celular; al final dice qué midió y qué eligió)
            if std::env::var("JXH_AUTO").is_ok() { motor.auto.activo = true; motor.auto.tope = std::env::var("JXH_TOPE").ok().and_then(|v| v.parse().ok()).unwrap_or(4); motor.auto.base = std::env::var("JXH_BASE").ok().and_then(|v| v.parse().ok()).unwrap_or(0); motor.auto.ocho_medir = jxhand::red::ocho_posible(); motor.auto.dw_medir = jxhand::red::hay_f16() || std::env::var_os("JXH_DW_MEDIR").is_some(); }
            let base = image::open(&a[3]).unwrap().to_rgba8(); let (w, h) = (base.width() as usize, base.height() as usize); let b = base.as_raw();
            let (mut det, mut pun) = cargar(&a[2]);
            let mut sem = 7u64; let mut azar = move || { sem = sem.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407); ((sem >> 33) as f32 / (1u64 << 31) as f32) - 0.5 };
            // el cuadro k: la foto girada/corrida/escalada alrededor del centro, con ruido de sensor
            // la transformación en el tiempo (segundos): quieta 2 s y después se mueve
            // (JXH_VEL: cuántas veces más rápido se mueve; 1 = el movimiento de siempre)
            let vel: f32 = std::env::var("JXH_VEL").ok().and_then(|v| v.parse().ok()).unwrap_or(1.0);
            let trans = |tt: f32| -> [f32; 4] { let mov = (tt - 2.0).clamp(0.0, 4.0) * vel;
                [0.35 * (mov * 1.6).sin(), 90.0 * (mov * 2.1).sin(), 50.0 * (mov * 1.3).sin(), 1.0 + 0.15 * (mov * 0.9).sin()] };
            let cuadro = |k: usize, ruido: &mut dyn FnMut() -> f32| -> (Vec<u8>, [f32; 4]) {
                let t4 = trans(k as f32 / 30.0); let (ang, dx, dy, esc) = (t4[0], t4[1], t4[2], t4[3]);
                let (c, s) = (ang.cos(), ang.sin()); let (cx, cy) = (w as f32 / 2.0, h as f32 / 2.0);
                let mut o = vec![0u8; w * h * 4];
                for y in 0..h { for x in 0..w {
                    // de la salida a la foto: inversa de (escalar, girar, correr)
                    let (ux, uy) = ((x as f32 - cx - dx) / esc, (y as f32 - cy - dy) / esc);
                    let (sx, sy) = (c * ux + s * uy + cx, -s * ux + c * uy + cy);
                    let (ix, iy) = (sx.round() as isize, sy.round() as isize);
                    let i = (y * w + x) * 4;
                    if ix >= 0 && iy >= 0 && (ix as usize) < w && (iy as usize) < h { let j = (iy as usize * w + ix as usize) * 4; for q in 0..3 { o[i + q] = (b[j + q] as f32 + ruido() * 14.0).clamp(0.0, 255.0) as u8; } }
                    o[i + 3] = 255;
                } }
                (o, [ang, dx, dy, esc])
            };
            // los puntos de verdad: los de la foto quieta (pasada doble), movidos con la misma transformación
            let p0 = det.detectar(b, w, h); let r0 = pun.puntos(b, w, h, &mano::roi_de_palma(&p0[0])); let r0 = pun.puntos(b, w, h, &mano::roi_de_puntos(&r0.img));
            let verdad = |t: [f32; 4], i: usize| { let (c, s) = (t[0].cos(), t[0].sin()); let (cx, cy) = (w as f32 / 2.0, h as f32 / 2.0); let (x, y) = (r0.img[i].x - cx, r0.img[i].y - cy);
                ((c * x - s * y) * t[3] + cx + t[1], (s * x + c * y) * t[3] + cy + t[2]) };
            let (mut quieta_crudo, mut quieta_filt, mut n_q) = (0f64, 0f64, 0usize);
            let (mut mov_crudo, mut mov_filt, mut mov_pred, mut n_m) = (0f64, 0f64, 0f64, 0usize);
            let mut ids = std::collections::BTreeSet::new(); let (mut detecciones, mut perdidas) = (0, 0);
            let mut largos: Vec<Vec<f32>> = vec![vec![]; 20]; let mut largos_crudos: Vec<Vec<f32>> = vec![vec![]; 20];
            let mut previo: Option<[(f32, f32); 21]> = None; let mut previo_c: Option<[(f32, f32); 21]> = None; let mut temblor_c = 0f64; let mut gestos = std::collections::BTreeMap::new();
            let mut tiempos: Vec<f64> = Vec::new();
            for k in 0..180 {
                let (img, tr) = cuadro(k, &mut azar);
                let t_ms = k as f64 * 1000.0 / 30.0;
                // salida sin filtro ni predicción (para comparar) y con todo
                if k == 0 { let ev = |n: &str, d: f32| std::env::var(n).ok().and_then(|v| v.parse().ok()).unwrap_or(d);
                    motor.cfg.prediccion_ms = ev("JXH_PRED", motor.cfg.prediccion_ms); motor.cfg.img_beta = ev("JXH_BETA", motor.cfg.img_beta); motor.cfg.img_min_corte = ev("JXH_MINC", motor.cfg.img_min_corte); motor.cfg.img_d_corte = ev("JXH_DC", motor.cfg.img_d_corte); }
                let tq = Instant::now();
                let manos = motor.procesar(&img, w, h, t_ms, false);
                tiempos.push(tq.elapsed().as_secs_f64() * 1e3);
                if motor.corrio_detector { detecciones += 1; }
                if manos.is_empty() { perdidas += 1; previo = None; continue; }
                let m = &manos[0]; ids.insert(m.id);
                *gestos.entry(format!("{:?}", m.gesto)).or_insert(0) += 1;
                let crudo = pun.puntos(&img, w, h, &m.roi);
                // la salida se compara con dónde está la mano cuando se va a ver: la hora del cuadro + lo que se adelantó
                let tr_fut = trans(k as f32 / 30.0 + motor.cfg.prediccion_ms / 1000.0);
                let mut e_c = 0f64; let mut e_f = 0f64; let mut e_cf = 0f64;
                for i in 0..21 { let (vx, vy) = verdad(tr, i); let (fx, fy) = verdad(tr_fut, i); e_c += ((crudo.img[i].x - vx).hypot(crudo.img[i].y - vy)) as f64; e_f += ((m.img[i][0] * w as f32 - fx).hypot(m.img[i][1] * h as f32 - fy)) as f64; e_cf += ((crudo.img[i].x - fx).hypot(crudo.img[i].y - fy)) as f64; }
                let lado = m.roi.lado as f64;
                if k >= 15 && k < 60 {
                    // temblor: cuánto se mueve cada punto de un cuadro al siguiente estando quieta (en % de la mano)
                    if let Some(pr) = previo { let mut jc = 0f64; for i in 0..21 { jc += ((m.img[i][0] * w as f32 - pr[i].0).hypot(m.img[i][1] * h as f32 - pr[i].1)) as f64; } quieta_filt += jc / 21.0 / lado * 100.0; }
                    if let Some(pr) = previo_c { let mut jc = 0f64; for i in 0..21 { jc += ((crudo.img[i].x - pr[i].0).hypot(crudo.img[i].y - pr[i].1)) as f64; } temblor_c += jc / 21.0 / lado * 100.0; }
                    quieta_crudo += e_c / 21.0 / lado * 100.0; n_q += 1;
                }
                if k >= 75 { mov_crudo += e_c / 21.0 / lado * 100.0; mov_filt += e_f / 21.0 / lado * 100.0; mov_pred += e_cf / 21.0 / lado * 100.0; n_m += 1; }
                previo = Some(std::array::from_fn(|i| (m.img[i][0] * w as f32, m.img[i][1] * h as f32))); previo_c = Some(std::array::from_fn(|i| (crudo.img[i].x, crudo.img[i].y)));
                if m.calibrada { for (j, &(pa, hi)) in jxhand::esqueleto::HUESOS.iter().enumerate() {
                    let d = |p: [f32; 3], q: [f32; 3]| ((p[0] - q[0]).powi(2) + (p[1] - q[1]).powi(2) + (p[2] - q[2]).powi(2)).sqrt();
                    largos[j].push(d(m.mundo[pa], m.mundo[hi])); largos_crudos[j].push(d([crudo.mundo[pa].x, crudo.mundo[pa].y, crudo.mundo[pa].z], [crudo.mundo[hi].x, crudo.mundo[hi].y, crudo.mundo[hi].z]));
                } }
            }
            let cv = |v: &Vec<Vec<f32>>| { let mut t = 0f64; for l in v { let n = l.len().max(1) as f64; let me = l.iter().map(|&x| x as f64).sum::<f64>() / n; let sd = (l.iter().map(|&x| (x as f64 - me).powi(2)).sum::<f64>() / n).sqrt(); t += sd / me.max(1e-9) * 100.0; } t / v.len() as f64 };
            println!("pistas (ids) {:?} · cuadros sin mano {} · el detector corrió {} veces en 180 cuadros", ids, perdidas, detecciones);
            println!("quieta: error del modelo solo {:.2}% de la mano · temblor por cuadro: modelo solo {:.3}%, JX {:.3}%", quieta_crudo / n_q as f64, temblor_c / (n_q - 1).max(1) as f64, quieta_filt / (n_q - 1).max(1) as f64);
            println!("en movimiento: error del modelo solo {:.2}% (sin retraso) · con {:.0} ms de retraso: modelo solo {:.2}%, JX (filtrado y adelantado) {:.2}%", mov_crudo / n_m as f64, motor.cfg.prediccion_ms, mov_pred / n_m as f64, mov_filt / n_m as f64);
            println!("largo de los huesos (variación): modelo solo {:.1}% · esqueleto {:.2}%", cv(&largos_crudos), cv(&largos));
            println!("gestos: {:?}", gestos);
            let mut ts = tiempos[10..].to_vec(); ts.sort_by(|a, b| a.partial_cmp(b).unwrap());
            let med = ts[ts.len() / 2];
            // (los últimos 60 cuadros: ya elegidos los hilos y lo demás)
            let mut ul = tiempos[tiempos.len().saturating_sub(60)..].to_vec(); ul.sort_by(|a, b| a.partial_cmp(b).unwrap());
            println!("últimos 60 cuadros: mediana {:.1} ms · 90 % {:.1} ms", ul[ul.len() / 2], ul[ul.len() * 9 / 10]);
            println!("tiempo por cuadro: mediana {:.1} ms · 95 % {:.1} ms · el peor {:.1} ms · cuadros de más de 1,5× la mediana: {}", med, ts[ts.len() * 95 / 100], ts[ts.len() - 1], ts.iter().filter(|&&x| x > med * 1.5).count());
            if motor.auto.activo { println!("hilos elegidos midiendo: {} ({})", motor.auto.elegido, motor.auto.texto()); }
        }
        Some("noche") => {
            // ¿ve de noche? Cada foto se oscurece como la saca una cámara de celular con poca luz (ruido de fotones y de
            // lectura, la ganancia de la cámara al tope) y se compara con lo que encontró en la foto buena:
            //   detecta = el detector encuentra la palma · sigue = con el cuadrado del cuadro anterior, la presencia pasa
            //   0,5 · error = distancia media de los 21 puntos a los de la foto buena, en % del largo de la palma
            // uso: noche MODELOS FOTO... (variable JXH_SEMILLAS: cuántos ruidos distintos por nivel, 6 por defecto)
            let (mut det, mut pun) = cargar(&a[2]);
            if std::env::var("JXH_PROM").map(|v| v == "0").unwrap_or(false) { mano::PROMEDIAR.store(false, std::sync::atomic::Ordering::Relaxed); }
            if let Some(v) = std::env::var("JXH_SUAV").ok().and_then(|v| v.parse().ok()) { det.luz.suavizar_desde = v; pun.luz.suavizar_desde = v; }
            if let Some(v) = std::env::var("JXH_MEDIO").ok().and_then(|v| v.parse().ok()) { det.luz.medio_objetivo = v; pun.luz.medio_objetivo = v; }
            let det_realce = std::env::var("JXH_DETREALCE").map(|v| v == "1").unwrap_or(false);
            let acum_on = !std::env::var("JXH_ACUM").map(|v| v == "0").unwrap_or(false);
            let semillas: u64 = std::env::var("JXH_SEMILLAS").ok().and_then(|v| v.parse().ok()).unwrap_or(6);
            let niveles: [(&str, f32); 6] = [("1/4", 0.25), ("1/16", 1.0 / 16.0), ("1/32", 1.0 / 32.0), ("1/64", 1.0 / 64.0), ("1/128", 1.0 / 128.0), ("1/256", 1.0 / 256.0)];
            // [nivel][con realce] → (veces, detecta, sigue, suma de error, n error, suma de presencia, suma del mejor puntaje, ganancia)
            let mut acc = vec![[(0u32, 0u32, 0u32, 0f64, 0u32, 0f64, 0f64, 0f64); 2]; niveles.len()];
            let mut usadas = 0;
            for caso in 0..(a.len() - 3) * 2 {
                let foto = &a[3 + caso / 2];
                let mut im = image::open(foto).unwrap().to_rgba8(); if caso % 2 == 1 { im = image::imageops::flip_horizontal(&im); }
                let (w, h) = (im.width() as usize, im.height() as usize); let b = im.as_raw();
                det.luz.activo = false; pun.luz.activo = false; det.acumular = false;
                let p0 = det.detectar(b, w, h);
                let Some(pa) = p0.first().cloned() else { println!("{}: sin mano en la foto buena, no cuenta", foto); continue; };
                // la referencia: el cuadrado ya asentado (6 pasadas en la foto buena), así el error mide sólo lo que hace
                // la oscuridad y no lo que el cuadrado se acomoda en las primeras pasadas
                let mut r1 = pun.puntos(b, w, h, &mano::roi_de_palma(&pa));
                for _ in 0..5 { r1 = pun.puntos(b, w, h, &mano::roi_de_puntos(&r1.img)); }
                let roi_ref = mano::roi_de_puntos(&r1.img);
                let rf = pun.puntos(b, w, h, &roi_ref);
                // contra qué se compara: las mismas 4 pasadas de seguimiento desde el mismo cuadrado, en la foto buena (así
                // la diferencia es sólo lo que hacen la oscuridad y el ruido)
                let rf = { let mut roi = roi_ref; let mut r = rf.clone(); for _ in 0..4 { r = pun.puntos(b, w, h, &roi); roi = mano::roi_de_puntos(&r.img); } r };
                if rf.presencia < 0.9 { println!("{}: presencia {:.2} en la foto buena, no cuenta", foto, rf.presencia); continue; }
                let palma = (rf.img[0].x - rf.img[9].x).hypot(rf.img[0].y - rf.img[9].y).max(1.0);
                usadas += 1;
                for (ni, &(_, k)) in niveles.iter().enumerate() {
                    for con in 0..2 {
                        det.acumular = con == 1 && acum_on; det.luz.activo = con == 1 && det_realce; pun.luz.activo = con == 1;
                        for sem in 0..semillas {
                            let o = oscurecer(b, k, sem * 7919 + ni as u64 * 104729 + usadas as u64);
                            let e = &mut acc[ni][con]; e.0 += 1;
                            // el detector mira 3 cuadros seguidos (cada uno con su ruido, como mientras se busca la mano)
                            // y cuenta lo que encuentra en el tercero
                            det.seguido = false;
                            for q in 0..2u64 { det.detectar(&oscurecer(b, k, sem * 7919 + q * 17 + ni as u64 * 104729 + usadas as u64 + 2_000_000), w, h); det.seguido = true; }
                            let ps = det.detectar(&o, w, h); e.6 += det.mejor as f64;
                            if ps.iter().any(|p| (p.caja[0] - pa.caja[0]).hypot(p.caja[1] - pa.caja[1]) < pa.caja[2].max(pa.caja[3]) * 0.5) { e.1 += 1; }
                            // seguir 4 cuadros (cada uno con su ruido) desde el cuadrado bueno, como en el video
                            let mut roi = roi_ref; let mut ok = true; let mut r = rf.clone();
                            for q in 0..4u64 {
                                let oq = if q == 0 { o.clone() } else { oscurecer(b, k, sem * 7919 + q * 31 + ni as u64 * 104729 + usadas as u64 + 1_000_000) };
                                r = pun.puntos(&oq, w, h, &roi);
                                if r.presencia < 0.5 { ok = false; break; }
                                roi = mano::roi_de_puntos(&r.img);
                            }
                            e.5 += r.presencia as f64; e.7 += pun.realce.ganancia as f64;
                            if ok {
                                e.2 += 1;
                                let er: f32 = (0..PUNTOS).map(|i| (r.img[i].x - rf.img[i].x).hypot(r.img[i].y - rf.img[i].y)).sum::<f32>() / PUNTOS as f32;
                                e.3 += (er / palma * 100.0) as f64; e.4 += 1;
                            }
                        }
                    }
                }
            }
            println!("{} casos (fotos y sus espejos) · {} ruidos por nivel · luz = cuánta llega comparada con un cuarto bien iluminado (la cámara sube la ganancia hasta ×16)", usadas, semillas);
            println!("{:>6} | {:^38} | {:^38}", "luz", "sin realce", "con realce JX");
            println!("{:>6} | {:>7} {:>6} {:>7} {:>6} {:>8} | {:>7} {:>6} {:>7} {:>6} {:>8}", "", "detecta", "sigue", "error", "pres", "mejor", "detecta", "sigue", "error", "pres", "mejor");
            for (ni, &(nom, _)) in niveles.iter().enumerate() {
                let c = |e: &(u32, u32, u32, f64, u32, f64, f64, f64)| (e.1 as f64 / e.0 as f64 * 100.0, e.2 as f64 / e.0 as f64 * 100.0, if e.4 > 0 { e.3 / e.4 as f64 } else { f64::NAN }, e.5 / e.0 as f64, e.6 / e.0 as f64, e.7 / e.0 as f64);
                let (s, j) = (c(&acc[ni][0]), c(&acc[ni][1]));
                println!("{:>6} | {:>6.0}% {:>5.0}% {:>6.1}% {:>6.2} {:>8.2} | {:>6.0}% {:>5.0}% {:>6.1}% {:>6.2} {:>8.2}  (ganancia {:.1}×)", nom, s.0, s.1, s.2, s.3, s.4, j.0, j.1, j.2, j.3, j.4, j.5);
            }
        }
        Some("noche_foto") => {
            // noche_foto MODELOS FOTO LUZ SALIDA.png: la foto oscurecida, lo que encuentra sin realce y lo que ve y
            // encuentra con el realce (lado a lado)
            let (mut det, mut pun) = cargar(&a[2]);
            let im = image::open(&a[3]).unwrap().to_rgba8(); let (w, h) = (im.width() as usize, im.height() as usize);
            let k: f32 = { let t = &a[4]; if let Some((x, y)) = t.split_once('/') { x.parse::<f32>().unwrap() / y.parse::<f32>().unwrap() } else { t.parse().unwrap() } };
            let o = oscurecer(im.as_raw(), k, 1);
            let mut lienzo = RgbaImage::new(w as u32 * 3, h as u32);
            let oscura = RgbaImage::from_raw(w as u32, h as u32, o.clone()).unwrap();
            image::imageops::overlay(&mut lienzo, &oscura, 0, 0);
            for con in 0..2 {
                // antes: el motor de ayer (detector bilineal, sin realce) · ahora: promedio en el detector y realce
                mano::PROMEDIAR.store(con == 1, std::sync::atomic::Ordering::Relaxed); pun.luz.activo = con == 1;
                // lo que se muestra: la foto oscura tal cual, o realzada con la misma curva (medida en la imagen entera)
                let mut vista = oscura.clone();
                if con == 1 {
                    let mut f: Vec<f32> = o.chunks_exact(4).flat_map(|p| [p[0] as f32 / 255.0, p[1] as f32 / 255.0, p[2] as f32 / 255.0]).collect();
                    let mut tmp = Vec::new();
                    let rv = jxhand::luz::realzar(&mut f, w, (0, 0, w, h), &pun.luz, &mut tmp);
                    for (px, q) in vista.pixels_mut().zip(f.chunks_exact(3)) { *px = Rgba([(q[0] * 255.0) as u8, (q[1] * 255.0) as u8, (q[2] * 255.0) as u8, 255]); }
                    println!("vista realzada: mediana {:.3} → ganancia {:.1}× (suavizado {})", rv.mediana, rv.ganancia, rv.suavizado);
                }
                let ps = det.detectar(&o, w, h);
                println!("{}: {} palma(s), mejor puntaje {:.2} · brillo medio {:.3}, blanco {:.3}", if con == 1 { "ahora" } else { "antes" }, ps.len(), det.mejor, det.realce.mediana, det.realce.blanco);
                if let Some(pa) = ps.first() {
                    let mut roi = mano::roi_de_palma(pa); let mut r = pun.puntos(&o, w, h, &roi);
                    for _ in 0..2 { roi = mano::roi_de_puntos(&r.img); r = pun.puntos(&o, w, h, &roi); }
                    println!("   presencia {:.3} · realce del recorte: ganancia {:.1}×, suavizado {}", r.presencia, pun.realce.ganancia, pun.realce.suavizado);
                    if r.presencia >= 0.5 {
                        for &(i, j) in &HUESOS { linea(&mut vista, (r.img[i].x, r.img[i].y), (r.img[j].x, r.img[j].y), Rgba([255, 255, 255, 255]), 2.0); }
                        for i in 0..PUNTOS { punto(&mut vista, (r.img[i].x, r.img[i].y), 4.0, if i % 4 == 0 && i > 0 { Rgba([255, 62, 138, 255]) } else { Rgba([122, 60, 255, 255]) }); }
                    }
                }
                image::imageops::overlay(&mut lienzo, &vista, (w * (con + 1)) as i64, 0);
            }
            lienzo.save(&a[5]).unwrap();
        }
        #[cfg(feature = "gl")]
        Some("escena") => {
            // escena MODELOS FOTO ESTILO SALIDA.png [ancho alto]: el motor sigue la mano en la foto (unos cuadros) y la
            // dibuja con escena.rs (el mismo código del celular) en una pantalla de mentira
            let (vw, vh): (usize, usize) = (a.get(6).and_then(|x| x.parse().ok()).unwrap_or(1080), a.get(7).and_then(|x| x.parse().ok()).unwrap_or(2400));
            let mut motor = jxhand::Motor::nuevo(&fs::read(format!("{}/hand_detector.tflite", a[2])).unwrap(), &fs::read(format!("{}/hand_landmarks_detector.tflite", a[2])).unwrap()).unwrap();
            motor.cfg.prediccion_ms = 0.0;
            let im = image::open(&a[3]).unwrap().to_rgba8(); let (w, h) = (im.width() as usize, im.height() as usize);
            let mut manos = Vec::new();
            for k in 0..6 { manos = motor.procesar(im.as_raw(), w, h, k as f64 * 33.3, false); }
            // (se dibuja al doble y se achica: el suavizado de bordes que en el celular hace el multimuestreo)
            let (vw, vh) = (vw * 2, vh * 2);
            egl::contexto(vw as i32, vh as i32).unwrap();
            let mut esc = jxhand::escena::Escena::nueva().unwrap();
            let md: Vec<jxhand::escena::ManoDibujo> = manos.iter().map(|m| jxhand::escena::ManoDibujo { pts: std::array::from_fn(|i| [m.img[i][0] * w as f32, m.img[i][1] * h as f32, m.img[i][2] * w as f32]) }).collect();
            let estilo: i32 = a[4].parse().unwrap();
            for _ in 0..5 { esc.dibujar(im.as_raw(), w, h, &md, estilo, 1.0, vw, vh, 0.0); }
            let t0 = Instant::now(); esc.dibujar(im.as_raw(), w, h, &md, estilo, 1.0, vw, vh, 0.0); let px = egl::leer(vw as i32, vh as i32);
            println!("{} mano(s) · malla de {} vértices y {} triángulos · dibujo (Mesa por software) {:.1} ms", manos.len(), esc.malla.vertices(), esc.malla.i.len() / 3, t0.elapsed().as_secs_f64() * 1e3);
            let im2 = image::RgbaImage::from_raw(vw as u32, vh as u32, px).unwrap();
            image::imageops::resize(&im2, vw as u32 / 2, vh as u32 / 2, image::imageops::FilterType::Triangle).save(&a[5]).unwrap();
        }
        Some("f16") => {
            // f16 MODELOS FOTO...: los mismos puntos con las cuentas en float16 y en float32 (sólo en ARM con FEAT_FP16)
            println!("¿float16 en este procesador? {}", jxhand::red::hay_f16());
            let (mut det, mut pun) = cargar(&a[2]);
            let (mut suma, mut maxi, mut n, mut dpres, mut dpal) = (0f64, 0f32, 0, 0f32, 0f32);
            for foto in &a[3..] {
                let im = image::open(foto).unwrap().to_rgba8(); let (w, h) = (im.width() as usize, im.height() as usize); let b = im.as_raw();
                let mut res = Vec::new();
                for f in [false, true] {
                    jxhand::red::USAR_F16.store(f, std::sync::atomic::Ordering::Relaxed);
                    let ps = det.detectar(b, w, h); let mejor = det.mejor;
                    let Some(pa) = ps.first() else { res.push(None); continue; };
                    let r = pun.puntos(b, w, h, &mano::roi_de_palma(pa));
                    let r = pun.puntos(b, w, h, &mano::roi_de_puntos(&r.img));
                    res.push(Some((mejor, r)));
                }
                if let (Some((m32, r32)), Some((m16, r16))) = (&res[0], &res[1]) {
                    let palma = (r32.img[0].x - r32.img[9].x).hypot(r32.img[0].y - r32.img[9].y);
                    let mut e = 0f32; let mut em = 0f32;
                    for i in 0..PUNTOS { let d = (r32.img[i].x - r16.img[i].x).hypot(r32.img[i].y - r16.img[i].y) / palma * 100.0; e += d; em = em.max(d); }
                    println!("{}: puntos a {:.3} % de la palma en promedio (máximo {:.3} %) · presencia {:.4} / {:.4} · palma {:.4} / {:.4}", foto.rsplit('/').next().unwrap(), e / PUNTOS as f32, em, r32.presencia, r16.presencia, m32, m16);
                    suma += (e / PUNTOS as f32) as f64; maxi = maxi.max(em); n += 1; dpres = dpres.max((r32.presencia - r16.presencia).abs()); dpal = dpal.max((m32 - m16).abs());
                } else { println!("{}: sin mano", foto); }
            }
            if n > 0 { println!("== float16 contra float32: {:.3} % de la palma en promedio, máximo {:.3} % · presencia ±{:.4} · puntaje de la palma ±{:.4}", suma / n as f64, maxi, dpres, dpal); }
        }
        _ => eprintln!("uso: jxhand-banco ver MODELO [todo] | foto MODELOS FOTO SALIDA | medir MODELOS FOTO [veces] | perfil MODELOS | video MODELOS FOTO | noche MODELOS FOTO... | noche_foto MODELOS FOTO LUZ SALIDA"),
    }
}

/// la foto como la saca un celular con poca luz: `luz` = cuánta llega comparada con un cuarto bien iluminado. Con buena
/// luz un píxel blanco junta ~4000 electrones; con menos, el ruido de fotones (raíz de la señal) y el de lectura (2,5 e⁻)
/// pesan más. La cámara sube la ganancia hasta ×16: más oscuro que 1/16 la foto sale más oscura además de ruidosa.
fn oscurecer(src: &[u8], luz: f32, semilla: u64) -> Vec<u8> {
    let lin: Vec<f32> = (0..256).map(|i| { let v = i as f32 / 255.0; if v <= 0.04045 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) } }).collect();
    let srgb = |l: f32| -> u8 { let l = l.clamp(0.0, 1.0); let v = if l <= 0.0031308 { l * 12.92 } else { 1.055 * l.powf(1.0 / 2.4) - 0.055 }; (v * 255.0 + 0.5) as u8 };
    let e_blanco = 4000.0 * luz; let salida = (16.0 * luz).min(1.0); let lectura = 2.5f32;
    let mut s = semilla.wrapping_mul(0x9E3779B97F4A7C15) | 1;
    let mut u = move || { s ^= s << 13; s ^= s >> 7; s ^= s << 17; ((s >> 11) as f64 / (1u64 << 53) as f64) as f32 };
    let mut gauss = move || { let (a, b) = (u().max(1e-7), u()); (-2.0 * a.ln()).sqrt() * (2.0 * std::f32::consts::PI * b).cos() };
    let mut o = vec![0u8; src.len()];
    for (d, p) in o.chunks_exact_mut(4).zip(src.chunks_exact(4)) {
        for c in 0..3 {
            let e = lin[p[c] as usize] * e_blanco;
            let v = e + gauss() * (e + lectura * lectura).sqrt();
            d[c] = srgb(v / e_blanco * salida);
        }
        d[3] = 255;
    }
    o
}
