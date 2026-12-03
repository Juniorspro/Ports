//! Las escenas de escenas_foto.rs: mapa, cámara, hora y lo que se pone en cada una.
use jxmod::comun::Juego;
use jxmod::motor::Motor3d;

pub type Paso<'a> = &'a mut dyn FnMut(&mut Juego, &mut Motor3d, usize);
pub type Foto<'a> = &'a mut dyn FnMut(&mut Motor3d, &str);

/// carga el mapa (hasta 20 s de cuadros) y deja la interfaz apagada
pub fn mapa(j: &mut Juego, m: &mut Motor3d, nombre: &str, paso: Paso) -> bool {
    if !j.poner_mapa(nombre) { println!("no hay mapa {nombre}"); return false; }
    for _ in 0..1200 { paso(j, m, 1); if j.mapa.as_ref().map(|mp| mp.nombre == nombre).unwrap_or(false) { break; } }
    j.aj.sin_ui = true; j.aj.fps = false; j.aj.ciclo = false; j.pjs.prueba_sin_hud = true;
    paso(j, m, 4);
    j.mapa.as_ref().map(|mp| mp.nombre == nombre).unwrap_or(false)
}
/// la cámara puesta (la de la herramienta de cámara): en `o` mirando hacia `d`
pub fn camara(j: &mut Juego, o: [f32; 3], d: [f32; 3]) { let l = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt().max(1e-6); j.jg.camaras = vec![(o, [d[0] / l, d[1] / l, d[2] / l])]; j.jg.cam_sel = Some(0); }
pub fn sin_camara(j: &mut Juego) { j.jg.cam_sel = None; j.jg.camaras.clear(); }

pub fn correr(j: &mut Juego, m: &mut Motor3d, modo: &str, quiero: &dyn Fn(&str) -> bool, sal: &str, paso: Paso, foto: Foto) {
    match modo {
        "catalogo" => { for c in ["Vehicles", "NPCs", "Props", "Npcs", "Personajes"] { for (sub, it) in j.prueba_catalogo(c) { println!("{c}/{sub}: {:?}", it.iter().take(30).collect::<Vec<_>>()); } } }
        "explorar" => {
            for n in j.mapas.clone() {
                if !quiero(&n) { continue; }
                if !mapa(j, m, &n, paso) { continue; }
                let sp = j.mapa.as_ref().map(|mp| mp.spawns.clone()).unwrap_or_default();
                println!("{n}: spawns {:?}", sp.iter().take(4).collect::<Vec<_>>());
                let (p, yaw) = sp.first().map(|s| (s.0, s.1.unwrap_or(0.0))).unwrap_or(([0.0; 3], None.unwrap_or(0.0)));
                for (k, (dy, alto)) in [(0.0f32, 1.7f32), (std::f32::consts::PI, 1.7), (0.0, 12.0)].iter().enumerate() {
                    let a = yaw + dy; let d = [a.sin(), if *alto > 5.0 { -0.35 } else { -0.05 }, a.cos()];
                    camara(j, [p[0], p[1] + alto, p[2]], d); paso(j, m, 3); foto(m, &format!("{n}_{k}"));
                }
                sin_camara(j);
            }
        }
        "fondos" | "carga" => {
            let fondos = modo == "fondos";
            for e in ESCENAS.iter().filter(|e| e.fondo == fondos) {
                if !quiero(e.nom) { continue; }
                if !mapa(j, m, e.mapa, paso) { continue; }
                armar(j, m, e, paso);
                let (fps, l, fun) = (30usize, 6.0f32, 1.0f32);
                if fondos {
                    let dir = format!("{sal}/{}", e.nom); let _ = std::fs::create_dir_all(&dir);
                    std::fs::write(format!("{sal}/{}.json", e.nom), format!("{{\"arm\":{{\"fps\":{fps},\"L\":{l}}},\"fundido\":{fun}}}")).unwrap();
                    let n = if std::env::var("JXM_UNO").is_ok() { 1 } else { ((l + fun) * fps as f32).round() as usize };
                    for k in 0..n { let t = k as f32 / fps as f32; poner_cam(j, e, t / l); paso(j, m, 2); foto(m, &format!("{}/c{k:04}", e.nom)); }
                } else { poner_cam(j, e, 0.0); paso(j, m, 6); foto(m, e.nom); }
                sin_camara(j);
            }
        }
        "lobby" => {
            if !j.ir_al_lobby() { println!("no hay lobby"); return; }
            for _ in 0..1200 { paso(j, m, 1); if j.mapa.as_ref().map(|mp| mp.nombre == "LB_Navidad").unwrap_or(false) { break; } }
            j.aj.sin_ui = true; j.aj.fps = false; j.aj.ciclo = false; j.pjs.prueba_sin_hud = true; j.aj.hora = 15.5;
            let sp = j.mapa.as_ref().map(|mp| mp.spawns.clone()).unwrap_or_default(); println!("spawns {}", sp.len());
            if let Some((p, y)) = sp.first() { j.poner_ojos([p[0], p[1] + 0.72, p[2]], y.unwrap_or(0.0), 0.0); j.jug.noclip = false; }
            paso(j, m, 30);
            let vistas: [(&str, [f32; 3], [f32; 3]); 24] = [
                ("v1_spawn", [0.0, 2.2, 31.0], [0.0, 12.0, 0.0]), ("v2_alto", [60.0, 40.0, 60.0], [0.0, 8.0, 0.0]), ("v3_portal", [0.0, 3.0, 80.0], [0.0, 6.0, 112.0]),
                ("v4_aire", [150.0, 180.0, 150.0], [0.0, 0.0, 0.0]), ("v5_servers", [0.0, 25.0, 200.0], [0.0, 22.0, 240.0]), ("v6_deportes", [150.0, 30.0, 120.0], [190.0, 0.0, 60.0]),
                ("v7_social", [150.0, 40.0, -150.0], [170.0, 0.0, -250.0]), ("v8_pvp", [-100.0, 25.0, -110.0], [-130.0, 0.0, -170.0]), ("v9_trofeos", [-140.0, 3.0, 50.0], [-170.0, 3.0, 55.0]), ("v10_plaza", [18.0, 1.8, 18.0], [-10.0, 3.0, -10.0]),
                ("v11_logo", [29.8, 6.0, 40.9], [54.1, 8.0, 74.4]), ("v12_trineo", [9.0, 3.0, -22.0], [0.0, 1.5, -33.0]), ("v13_guardias", [0.0, 3.0, 90.0], [0.0, 4.0, 106.0]), ("v14_iglu", [52.0, 3.0, 42.0], [65.9, 1.0, 55.3]), ("v15_mercado", [8.0, 2.2, 30.0], [17.0, 1.5, 42.0]),
                ("v16_cine", [156.0, 3.0, -109.2], [167.8, 5.0, -125.4]), ("v17_pueblo", [170.0, 6.0, -95.0], [228.5, 2.0, -150.7]), ("v18_pasto", [122.0, 2.0, -269.9], [117.5, 1.0, -297.8]), ("v19_montanas", [0.0, 23.0, 232.0], [-60.0, 50.0, 420.0]),
                ("v20_cine_frente", [145.1, 2.5, -169.0], [162.8, 4.5, -156.1]), ("v21_cine_sala", [176.6, -1.2, -146.1], [207.3, -6.5, -123.8]), ("v22_paseo", [149.3, 3.0, -219.1], [107.2, 2.0, -249.7]), ("v23_autitos", [231.8, 7.0, -199.9], [245.9, 0.0, -219.4]), ("v24_escalera", [164.5, 2.0, -154.9], [175.8, -2.5, -146.7])];
            for (n, o, mira) in vistas { if !quiero(n) { continue; } camara(j, o, [mira[0] - o[0], mira[1] - o[1], mira[2] - o[2]]); paso(j, m, 4); foto(m, n); }
            sin_camara(j);
        }
        "pvp" => {
            // (las 5 arenas del PvP por equipos: una vista alta y una a la altura de los ojos desde una salida del equipo 0)
            use jxmod::comun::lobby_mapa::pvp;
            for (k, (nom, _)) in pvp::MAPAS.iter().enumerate() {
                if !quiero(&format!("pvp{}", k + 1)) { continue; }
                if !j.mapas.iter().any(|x| x == nom) { j.mapas.push(nom.to_string()); }
                j.pvp.e.mapa = k;   // (el duelo vuelve solo al mapa de la partida: se la pone en este)
                if !mapa(j, m, nom, paso) { println!("no cargó {nom}: {:?}", j.error); continue; }
                j.aj.hora = 15.5;
                let (ep, ey) = pvp::espectador(k); let sp = pvp::spawns(k);
                let alto = std::env::var("JXM_ALTO").ok().and_then(|v| v.parse::<f32>().ok()).unwrap_or(0.0);
                let _ = alto;
                camara(j, [ep[0] + 14.0, ep[1] - 12.0, ep[2] + 10.0], [-(14.0f32), -30.0, 62.0 + ey]); paso(j, m, 6); foto(m, &format!("pvp{}_alto", k + 1));
                camara(j, [-30.0, 36.0, 0.0], [1.0, -0.55, 0.0]); paso(j, m, 6); foto(m, &format!("pvp{}_lado", k + 1));
                let (p, y) = sp[0][1]; camara(j, [p[0], p[1] + 0.6, p[2]], [y.sin(), -0.04, y.cos()]); paso(j, m, 6); foto(m, &format!("pvp{}_suelo", k + 1));
                let (p, y) = sp[1][0]; camara(j, [p[0], p[1] + 0.6, p[2]], [y.sin(), -0.04, y.cos()]); paso(j, m, 6); foto(m, &format!("pvp{}_suelo2", k + 1));
                sin_camara(j);
            }
        }
        "lobby_refl" => {
            // (el reflejo del piso: en cada lugar, 16 rumbos un poco hacia abajo; cuenta en cuántos está y saca foto de los que no)
            if !j.ir_al_lobby() { println!("no hay lobby"); return; }
            for _ in 0..1200 { paso(j, m, 1); if j.mapa.as_ref().map(|mp| mp.nombre == "LB_Navidad").unwrap_or(false) { break; } }
            j.aj.sin_ui = true; j.aj.fps = false; j.aj.ciclo = false; j.pjs.prueba_sin_hud = true; j.aj.hora = 15.5; j.jug.noclip = true;
            let zm = jxmod::comun::lobby_mapa::zona_a_mundo;
            for (nom, q) in [("pista", zm(2, -22.0, 192.0, 1.8)), ("autitos", zm(2, -70.0, 316.0, 1.9)), ("plaza", [14.0, 1.9, 14.0]), ("cine", zm(2, -50.0, 222.0, 1.8))] {
                let mut si = 0; let mut no = vec![];
                for k in 0..16 { let yaw = k as f32 * std::f32::consts::TAU / 16.0; j.poner_ojos(q, yaw, -0.3); paso(j, m, 3);
                    if m.piso_refleja().is_some() { si += 1; } else { no.push(k); if no.len() <= 2 { foto(m, &format!("r_{nom}_{k}")); } } }
                println!("reflejo {nom} {:?}: {si}/16 · sin reflejo en {:?}", q, no);
            }
        }
        "lobby_cine" => {
            // (la pantalla del cine con un video: con JXM_TELE_PRUEBA la imagen de prueba —arriba azul, abajo rojo, franja blanca a la izquierda—)
            if !j.ir_al_lobby() { println!("no hay lobby"); return; }
            for _ in 0..1200 { paso(j, m, 1); if j.mapa.as_ref().map(|mp| mp.nombre == "LB_Navidad").unwrap_or(false) { break; } }
            j.aj.sin_ui = true; j.aj.fps = false; j.aj.ciclo = false; j.pjs.prueba_sin_hud = true; j.aj.hora = 15.5; j.jug.noclip = true;
            let id = jxmod::comun::paneles_juego::medios::PANT_BIT | jxmod::comun::lobby_juego::CINE_ID;
            j.med.teles.insert(id, ("prueba".into(), "prueba".into(), 0.8, -1));
            let zm = jxmod::comun::lobby_mapa::zona_a_mundo;
            for (n, o, mira) in [("c1_butacas", [176.6, -1.2, -146.1], [207.3, -6.5, -123.8]), ("c2_costado", zm(2, -70.0, 232.0, -6.0), zm(2, -95.0, 218.0, -5.5)), ("c3_primera", zm(2, -86.0, 214.0, -8.6), zm(2, -95.0, 222.0, -5.0))] {
                let d = [mira[0] - o[0], mira[1] - o[1], mira[2] - o[2]]; j.poner_ojos(o, d[0].atan2(d[2]), d[1].atan2((d[0] * d[0] + d[2] * d[2]).sqrt())); paso(j, m, 6);
                println!("{n}: teles {} · esquinas {:?}", j.med.teles.len(), j.med.esq_mundo.get(&id).map(|e| e.1)); foto(m, n); }
            sin_camara(j);
        }
        "lobby_juego" => {
            if !j.ir_al_lobby() { println!("no hay lobby"); return; }
            for _ in 0..1200 { paso(j, m, 1); if j.en_lobby() { break; } }
            j.aj.fps = false; j.aj.hora = 15.5; paso(j, m, 90);
            println!("llegó a {:?} mirando {:.2} · zona {:?}", j.jug.pos, j.jug.yaw, j.lob.zona); foto(m, "j1_llegada");
            // (a los atriles de los servers, mirando a los personajes que flotan)
            let a = jxmod::comun::lobby_mapa::atriles(); let p = a[1];
            j.poner_ojos([p[0], p[1] + 1.7, p[2] - 7.0], 0.0, -0.05); paso(j, m, 60); println!("servers: zona {:?} · usar {:?}", j.lob.zona, j.jg.usar_txt); foto(m, "j2_servers");
            j.poner_ojos([p[0] - 2.0, p[1] + 1.7, p[2] - 3.5], 0.3, -0.1); paso(j, m, 30); println!("cerca: usar {:?}", j.jg.usar_txt); foto(m, "j3_atril");
            let pv = jxmod::comun::lobby_mapa::zona_a_mundo(3, 0.0, 140.0, 1.7); j.poner_ojos(pv, 216f32.to_radians(), 0.0); paso(j, m, 60); println!("pvp: zona {:?} · arma {}", j.lob.zona, j.armas.def().n); foto(m, "j4_pvp");
            let tr = jxmod::comun::lobby_mapa::zona_a_mundo(4, 0.0, 140.0, 1.7); j.poner_ojos(tr, 288f32.to_radians(), 0.0); paso(j, m, 60); println!("trofeos: zona {:?}", j.lob.zona); foto(m, "j5_trofeos");
        }
        // (JBuddy: las mascotas al lado del jugador en el lobby, andando, con globo y con regalo; JXM_JB: la carpeta de los GLB)
        "jbuddy" => {
            if !j.ir_al_lobby() { println!("no hay lobby"); return; }
            for _ in 0..1200 { paso(j, m, 1); if j.en_lobby() { break; } }
            j.aj.fps = false; j.aj.hora = 15.5; paso(j, m, 90);
            let dir = std::env::var("JXM_JB").unwrap_or("/home/user/Ports/porteos/jbuddys/glb".into());
            for (id, arch) in [("morty", "morty_2_normal"), ("pusheen", "pusheen_1_clasica"), ("keys", "keys_1_dorada"), ("gato_oiia", "gato_oiia_2_girando"), ("steve_minecraft", "steve_minecraft_2_actual")] {
                if !quiero(id) { continue; }
                println!("== {id}");
                let t0 = std::time::Instant::now();
                j.jb_poner_local(std::path::Path::new(&format!("{dir}/{arch}.glb")), id);
                for _ in 0..3000 { paso(j, m, 1); if j.jb_puesta() { break; } }
                println!("lista en {:.1} s · {}", t0.elapsed().as_secs_f32(), j.jb_estado());
                let ver = |j: &mut Juego, d: f32, alt: f32| {
                    let (y, p) = (j.jug.yaw, j.jug.pos); let (f, l) = ([y.sin(), y.cos()], [y.cos(), -y.sin()]);
                    camara(j, [p[0] + f[0] * d + l[0] * 1.8, p[1] + alt, p[2] + f[1] * d + l[1] * 1.8], [-f[0] * d - l[0] * 1.8, -alt + 0.2, -f[1] * d - l[1] * 1.8]);
                };
                paso(j, m, 120); ver(j, 3.5, 1.2); paso(j, m, 2); println!("quieto: {} · piso {:?}", j.jb_estado(), j.jb_piso_medido()); foto(m, &format!("jb_{id}_quieto"));
                // (el jugador camina 3,5 m/s)
                for k in 0..300 {
                    let y = j.jug.yaw; j.jug.pos[0] += y.sin() * 3.5 / 60.0; j.jug.pos[2] += y.cos() * 3.5 / 60.0; j.jug.vel = [0.0; 3];
                    ver(j, 3.5, 1.2); paso(j, m, 1);
                    if k == 70 { println!("andando: {} · piso {:?}", j.jb_estado(), j.jb_piso_medido()); foto(m, &format!("jb_{id}_andando")); }
                    if k == 71 { foto(m, &format!("jb_{id}_andando2")); }
                    if k == 150 { j.jug.yaw += 1.6; }
                }
                paso(j, m, 90); ver(j, 3.0, 1.0); j.jb_decir("¡Vamos, te sigo! ¿Jugamos?"); paso(j, m, 20); foto(m, &format!("jb_{id}_globo"));
                j.jb_regalo_ya(); paso(j, m, 40); println!("regalo: {}", j.jb_estado()); foto(m, &format!("jb_{id}_regalo"));
                let p = j.jug.pos; let y = j.jug.yaw; j.jug.pos = [p[0] + y.sin() * 2.2, p[1], p[2] + y.cos() * 2.2]; paso(j, m, 6); println!("abierto: {}", j.jb_estado()); foto(m, &format!("jb_{id}_confeti"));
                // (lejos: lo teletransporta al lado)
                let p = j.jug.pos; j.jug.pos = [p[0] + 60.0, p[1], p[2]]; paso(j, m, 30); println!("tras 60 m: {}", j.jb_estado());
                j.jug.pos = p; paso(j, m, 30);
            }
        }
        _ => println!("modo {modo}: nada"),
    }
    let _ = sal;
}

/// una escena: el mapa, la hora, la cámara (desde dónde, hacia dónde mira y cuánto se mece: vuelve al mismo lugar a los L
/// segundos, así el bucle empalma), el jugador y lo que se pone (objetos y NPC: nombre, lugar, giro)
pub struct Esc { pub nom: &'static str, pub fondo: bool, pub mapa: &'static str, pub hora: f32, pub cam: [f32; 3], pub mira: [f32; 3], pub mece: [f32; 2],
    pub jug: Option<([f32; 3], f32)>, pub cosas: &'static [(&'static str, [f32; 3], f32)] }
pub const ESCENAS: [Esc; 9] = [
    // (los fondos del menú: lo importante a la derecha —el menú tapa el tercio izquierdo—)
    Esc { nom: "1_ciudad", fondo: true, mapa: "RB_Ciudad", hora: 11.0, cam: [-1.5, 1.9, -9.5], mira: [6.0, 1.6, 2.0], mece: [0.6, 0.15],
        jug: Some(([2.5, 2.0, -4.0], 0.4)), cosas: &[("Sedan", [6.5, 1.0, 0.0], 1.9), ("police_car_v5", [10.0, 1.0, 5.0], 2.6), ("npc:Business", [4.0, 2.0, 2.0], 3.4), ("npc:Jean", [7.0, 2.0, -3.0], 4.0), ("npc:PilotFemale", [1.0, 2.0, 8.0], 2.8), ("npc:Swat", [9.0, 2.0, 10.0], 3.6)] },
    Esc { nom: "2_isla", fondo: true, mapa: "RB_Isla", hora: 16.5, cam: [0.0, 21.5, 59.0], mira: [7.0, 20.3, 70.0], mece: [0.7, 0.2],
        jug: Some(([3.0, 20.0, 64.0], 0.6)), cosas: &[("npc:Soldier", [6.0, 20.0, 68.0], 3.2), ("npc:Prisoner01", [9.0, 20.0, 72.0], 2.4), ("Inflatable_boat", [12.0, 20.0, 78.0], 1.2), ("npc:Engineer", [4.0, 20.0, 74.0], 3.8)] },
    Esc { nom: "3_colinas", fondo: true, mapa: "RB_Colinas", hora: 10.0, cam: [-1.0, 6.5, 0.5], mira: [5.0, 5.2, -9.0], mece: [0.6, 0.18],
        jug: Some(([2.0, 5.0, -4.0], 2.9)), cosas: &[("Moto", [5.0, 5.0, -6.0], 1.0), ("npc:Military", [7.0, 5.0, -10.0], 3.0), ("npc:SpecialForcesW", [3.5, 5.0, -11.0], 2.2)] },
    Esc { nom: "4_llanura", fondo: true, mapa: "RB_Llanura", hora: 16.5, cam: [-2.0, 2.0, -3.0], mira: [6.0, 1.5, 9.0], mece: [0.8, 0.15],
        jug: Some(([2.0, 1.6, 1.0], 0.2)), cosas: &[("AW119", [12.0, 1.6, 14.0], 2.4), ("npc:Butcher", [5.0, 1.6, 4.0], 3.6), ("npc:SpecialForcesM", [7.5, 1.6, 7.0], 3.1), ("npc:Jean", [3.0, 1.6, 9.0], 2.6)] },
    // (las fotos de la pantalla de carga: arriba van el título y el contador; lo importante, del medio para abajo)
    Esc { nom: "01_rb_llanura", fondo: false, mapa: "RB_Llanura", hora: 12.0, cam: [-4.5, 2.5, -4.5], mira: [2.0, 1.3, 4.5], mece: [0.0, 0.0],
        jug: Some(([0.0, 1.6, 0.0], 0.0)), cosas: &[("Sedan", [5.0, 1.6, 6.0], 2.2), ("npc:Engineer", [-3.0, 1.6, 4.0], 0.5), ("npc:Business", [2.5, 1.6, 9.0], 3.4)] },
    Esc { nom: "02_rb_colinas", fondo: false, mapa: "RB_Colinas", hora: 15.0, cam: [1.8, 6.7, 3.5], mira: [-0.5, 5.3, -6.5], mece: [0.0, 0.0],
        jug: Some(([0.0, 5.0, -2.0], 3.1)), cosas: &[("npc:Soldier", [-3.0, 5.0, -6.0], 2.6), ("npc:Jean", [3.0, 5.0, -8.0], 3.6)] },
    Esc { nom: "03_rb_luna", fondo: false, mapa: "RB_Luna", hora: 12.0, cam: [-2.5, 4.5, -5.5], mira: [2.0, 3.6, 6.0], mece: [0.0, 0.0],
        jug: Some(([0.0, 3.2, 0.0], 0.0)), cosas: &[("npc:PilotFemale", [-3.0, 3.2, 4.0], 0.8), ("npc:SpecialForcesM", [3.0, 3.2, 5.0], 3.6), ("Gyrocopter", [7.0, 3.2, 12.0], 2.0)] },
    Esc { nom: "04_rb_ciudad", fondo: false, mapa: "RB_Ciudad", hora: 12.0, cam: [-3.5, 2.7, -12.5], mira: [1.5, 2.3, -1.0], mece: [0.0, 0.0],
        jug: Some(([0.0, 2.0, -6.0], 0.0)), cosas: &[("Sedan", [4.0, 1.0, 0.0], 1.6), ("npc:Business", [-3.0, 2.0, -2.0], 0.4), ("npc:Swat", [2.0, 2.0, 4.0], 3.2)] },
    Esc { nom: "07_rb_isla", fondo: false, mapa: "RB_Isla", hora: 14.0, cam: [2.0, 21.7, 55.0], mira: [0.0, 20.7, 64.0], mece: [0.0, 0.0],
        jug: Some(([0.0, 20.0, 60.0], 0.0)), cosas: &[("npc:Prisoner01", [-3.0, 20.0, 64.0], 0.5), ("npc:Military", [3.0, 20.0, 66.0], 3.4)] },
];
/// pone al jugador, la hora y lo de la escena, y deja pasar 2 s para que todo se acomode
fn armar(j: &mut Juego, m: &mut Motor3d, e: &Esc, paso: Paso) {
    j.aj.hora = e.hora;
    if let Some((p, yaw)) = e.jug { j.poner_ojos([p[0], p[1] + 0.72, p[2]], yaw, 0.0); j.jug.noclip = false; }
    for (n, p, giro) in e.cosas {
        if n.starts_with("npc:") { let o = [p[0], p[1] + 2.0, p[2]]; let fw = [giro.sin() * 0.05, -1.0, giro.cos() * 0.05]; if let Err(x) = j.poner(m, n, o, fw) { println!("  {n}: {x}"); } }
        else if let Err(x) = j.crear_en(m, n, *p, *giro) { println!("  {n}: {x}"); }
    }
    paso(j, m, 120);
}
/// la cámara a la fracción `f` del bucle (0 a 1): se mece en una elipse chica y vuelve al principio
fn poner_cam(j: &mut Juego, e: &Esc, f: f32) {
    let a = f * std::f32::consts::TAU; let d = [e.mira[0] - e.cam[0], e.mira[1] - e.cam[1], e.mira[2] - e.cam[2]];
    let l = (d[0] * d[0] + d[2] * d[2]).sqrt().max(1e-3); let lado = [-d[2] / l, 0.0, d[0] / l];
    let (dx, dy) = (a.sin() * e.mece[0], (1.0 - a.cos()) * 0.5 * e.mece[1]);
    let o = [e.cam[0] + lado[0] * dx, e.cam[1] + dy, e.cam[2] + lado[2] * dx];
    camara(j, o, [e.mira[0] - o[0], e.mira[1] - o[1], e.mira[2] - o[2]]);
}
