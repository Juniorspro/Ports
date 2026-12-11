//! Prueba de la voz de Dippy (robot_voz.rs): lee las líneas de Dippy en los tres idiomas y las guarda en WAV (16 bits),
//! con sus fonemas, para escucharlas y medir si se entienden.
//! uso: cargo run --release -p jx-mundo --example robot -- <carpeta>
use mundo::textos::{Idioma, CHARLA};
fn main() {
    let out = std::env::args().nth(1).unwrap_or("/tmp/robot".into()); std::fs::create_dir_all(&out).unwrap();
    let dippy = [1usize, 3, 5, 7, 9, 11, 13, 15, 17];
    for idi in Idioma::TODOS {
        for &l in &dippy {
            let txt = CHARLA[l][idi as usize]; let t0 = std::time::Instant::now();
            let mu = mundo::robot_voz::leer(txt, idi); let ms = t0.elapsed().as_secs_f32() * 1000.0;
            let pcm: Vec<i16> = mu.iter().map(|&c| { let m = (c as f32 - 128.0) / 127.0; (m.signum() * (256f32.powf(m.abs()) - 1.0) / 255.0 * 32000.0) as i16 }).collect();
            let hz = mundo::robot_voz::HZ; let len = (pcm.len() * 2) as u32; let mut b = vec![];
            b.extend_from_slice(b"RIFF"); b.extend_from_slice(&(36 + len).to_le_bytes()); b.extend_from_slice(b"WAVEfmt "); b.extend_from_slice(&16u32.to_le_bytes());
            b.extend_from_slice(&1u16.to_le_bytes()); b.extend_from_slice(&1u16.to_le_bytes()); b.extend_from_slice(&hz.to_le_bytes()); b.extend_from_slice(&(hz * 2).to_le_bytes());
            b.extend_from_slice(&2u16.to_le_bytes()); b.extend_from_slice(&16u16.to_le_bytes()); b.extend_from_slice(b"data"); b.extend_from_slice(&len.to_le_bytes());
            for x in &pcm { b.extend_from_slice(&x.to_le_bytes()); }
            std::fs::write(format!("{out}/{}_{l:02}.wav", idi.clave()), b).unwrap();
            println!("{} {l:02} {:.1} s en {ms:.1} ms | {}", idi.clave(), pcm.len() as f32 / hz as f32, mundo::robot_voz::fonemas(txt, idi));
        }
    }
}
