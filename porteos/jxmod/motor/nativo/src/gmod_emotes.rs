//! Los emotes de los addons de animaciones de GMod (ActMod y los packs del Workshop; gmod_personal.js jxpEmo*), nativos:
//! de los addons instalados se buscan los .mdl de animaciones (sin malla, o con anim/taunt/dance/emote/act en el nombre),
//! se leen sus secuencias (de a pocos por cuadro: un pack grande no traba) y cada una, al usarla, se pasa al esqueleto del
//! Hero cuadro a cuadro —como gmod_pm.rs pero al revés: manda el esqueleto de Valve y el Hero copia el giro de cada hueso
//! (Hero = (Valve ahora · Valve en reposo⁻¹) · alineación⁻¹ · Hero en reposo), con todo el esqueleto girado para que la
//! línea de la cadera quede como la del Hero—. Queda como un clip de captura más en la sección Workshop del panel. Si el
//! addon trae un sonido con el nombre de la secuencia, suena mientras dura.
use super::gmod_pm::{m4quat, punta_de, pv, qconj, qmul, qnorm, qrot, rot_entre, rot_src, vb_mix, HeroD};
use super::*;
use jxgmod::formatos as gmf;
use jxjuego::personaje::Captura;
use std::collections::HashSet;

type V = [f32; 3];
type Q = [f32; 4];
/// ActMod en la Workshop (el pack de emotes que se ofrece bajar)
pub const ACTMOD_WS: &str = "2538387266";

/// un emote de un pack: su id («w:ruta#secuencia»), el nombre que se muestra, el del pack y el sonido (si tiene)
#[derive(Clone, Debug)]
pub struct EmoGm { pub id: String, pub n: String, pub pack: String, pub son: Option<String> }
#[derive(Default)]
pub struct GmEmo {
    pub items: Vec<EmoGm>,
    /// los addons ya revisados (por id) y los .mdl que faltan leer (addon, ruta, sonidos del addon)
    vistos: HashSet<String>, cola: Vec<(String, String, Rc<Vec<String>>)>,
    /// el sonido que suena con el emote propio (la ruta) y para qué emote
    pub sonando: Option<(String, String)>,
}

/// las secuencias que no son emotes (las de moverse, apuntar, las capas…: JXP_EMO_FUERA)
fn fuera(n: &str) -> bool {
    let l = n.to_lowercase();
    const PRE: [&str; 18] = ["idle", "walk", "run", "cwalk", "crouch", "jump", "swim", "sit", "aimlayer", "reload", "range_", "attack", "flinch", "death", "ragdoll", "reference", "menu_", "zombie_"];
    PRE.iter().any(|p| l.starts_with(p)) || l.ends_with("_layer") || l.ends_with("_original") || l.ends_with("_base") || l.split('_').any(|t| matches!(t, "pose" | "lookat" | "aim" | "delta"))
}
/// el nombre que se muestra: sin los prefijos de los packs (wos_, am_, f_, act_, emote_…), con espacios y mayúscula
pub fn nombre_lindo(s: &str) -> String {
    let mut n = s;
    loop { let l = n.to_lowercase(); let mut corto = false; for p in ["wos_", "am4_", "am_", "f_", "fn_", "act_", "emote_", "taunt_", "anim_"] { if l.starts_with(p) && n.len() > p.len() { n = &n[p.len()..]; corto = true; break; } } if !corto { break; } }
    let t = n.replace('_', " ").trim().to_string(); let t = if t.is_empty() { s.to_string() } else { t };
    let mut c = t.chars(); match c.next() { Some(f) => f.to_uppercase().collect::<String>() + c.as_str(), None => t }
}
/// los .mdl de un addon que son de animaciones (jxpEmoModelos)
pub fn modelos_de_animacion(rutas: &[String]) -> Vec<String> {
    let hay: HashSet<&str> = rutas.iter().map(|s| s.as_str()).collect();
    rutas.iter().filter(|r| r.starts_with("models/") && r.ends_with(".mdl") && {
        let base = &r[..r.len() - 4]; let l = r.to_lowercase();
        !hay.contains(format!("{base}.vvd").as_str()) || ["anim", "taunt", "dance", "emote", "gesture", "wos", "actmod"].iter().any(|k| l.contains(k))
    }).cloned().collect()
}
/// el sonido del addon que va con una secuencia: el que se llama igual (sin carpeta ni extensión)
fn sonido_de(seq: &str, sonidos: &[String]) -> Option<String> {
    let s = seq.to_lowercase(); let s2 = nombre_lindo(seq).to_lowercase().replace(' ', "_");
    sonidos.iter().find(|r| { let st = r.rsplit('/').next().unwrap_or(r); let st = st.rsplit_once('.').map(|x| x.0).unwrap_or(st).to_lowercase(); st == s || st == s2 }).cloned()
}

// ---------------- la cuenta: de los huesos de Valve a los del Hero ----------------
fn sub(a: V, b: V) -> V { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn norm(a: V) -> V { let l = (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]).sqrt(); if l > 1e-9 { [a[0] / l, a[1] / l, a[2] / l] } else { a } }
fn cruz(a: V, b: V) -> V { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
/// el giro de una base (x hacia el costado, y arriba): de las tres columnas
fn base_q(lado: V, arriba: V) -> Q {
    let x = norm(lado); let z = norm(cruz(x, arriba)); let y = cruz(z, x);
    m4quat(&[x[0], x[1], x[2], 0.0, y[0], y[1], y[2], 0.0, z[0], z[1], z[2], 0.0, 0.0, 0.0, 0.0, 1.0])
}
/// las posiciones y giros en el mundo (ejes del juego, metros) de todos los huesos de un .mdl para una pose local
fn mundo_vb(m: &gmf::Mdl, p: &[[f32; 3]], q: &[[f32; 4]]) -> (Vec<V>, Vec<Q>) {
    let nb = m.huesos.len(); let (mut wp, mut wq) = (vec![[0.0f32; 3]; nb], vec![[0.0f32, 0.0, 0.0, 1.0]; nb]);
    for i in 0..nb {
        let (lp, lr) = (pv(p[i]), rot_src(q[i])); let pa = m.huesos[i].pa;
        if pa >= 0 && (pa as usize) < i { let k = pa as usize; wq[i] = qnorm(qmul(wq[k], lr)); let r = qrot(wq[k], lp); wp[i] = [wp[k][0] + r[0], wp[k][1] + r[1], wp[k][2] + r[2]]; } else { wq[i] = qnorm(lr); wp[i] = lp; }
    }
    (wp, wq)
}
/// el clip de una secuencia de un .mdl de animaciones, en el esqueleto del Hero (`pa`: los padres de los nodos del Hero)
pub fn clip_de(id: &str, n: &str, m: &gmf::Mdl, seq: &gmf::Secuencia, hd: &HeroD, pa: &[i32]) -> Option<Captura> {
    let an = m.anims.get(seq.anim.max(0) as usize)?; let nf_src = an.nf.max(1) as usize; let fps_src = if an.fps > 1.0 { an.fps } else { 30.0 };
    // (a lo sumo 30 cuadros por segundo y 20 s)
    let paso = ((fps_src / 30.0).ceil() as usize).max(1); let nf = nf_src.div_ceil(paso).min(600).max(2); let fps = fps_src / paso as f32;
    // los huesos de Valve que tiene el Hero, por su nombre de Mixamo
    let mix: Vec<Option<String>> = m.huesos.iter().map(|h| h.n.to_lowercase().strip_prefix("valvebiped.bip01_").and_then(vb_mix)).collect();
    let mut por_mix: HashMap<String, usize> = HashMap::new(); for (i, x) in mix.iter().enumerate() { if let Some(x) = x { por_mix.entry(x.clone()).or_insert(i); } }
    let hh = |nm: &str| hd.por_nom.get(nm).copied();
    let (vh, hh_) = (por_mix.get("Hips").copied()?, hh("Hips")?);
    // el reposo de Valve
    let (rp_v, rq_v) = mundo_vb(m, &m.huesos.iter().map(|h| h.pos).collect::<Vec<_>>(), &m.huesos.iter().map(|h| h.q).collect::<Vec<_>>());
    // el giro de todo el esqueleto: la línea de la cadera y lo de arriba como las del Hero
    let g = { let (lv, rv, cv) = (por_mix.get("LeftUpLeg")?, por_mix.get("RightUpLeg")?, por_mix.get("Head").or(por_mix.get("Neck"))?); let (lh, rh, ch) = (hh("LeftUpLeg")?, hh("RightUpLeg")?, hh("Head").or(hh("Neck"))?);
        let qv = base_q(sub(rp_v[*rv], rp_v[*lv]), sub(rp_v[*cv], rp_v[vh])); let qh = base_q(sub(hd.rp[rh], hd.rp[lh]), sub(hd.rp[ch], hd.rp[hh_])); qnorm(qmul(qh, qconj(qv))) };
    // por cada hueso del Hero que tiene par: el de Valve y la alineación (la dirección del hueso de Valve a la del Hero, en reposo)
    let mut pares: Vec<(usize, usize, Q)> = vec![];
    for (nm, &b) in &por_mix {
        let Some(h) = hh(nm) else { continue };
        let a = punta_de(nm).and_then(|pn| Some((por_mix.get(&pn)?, hh(&pn)?))).map(|(cb, ch)| {
            let dv = qrot(g, sub(rp_v[*cb], rp_v[b])); let dh = sub(hd.rp[ch], hd.rp[h]); rot_entre(norm(dv), norm(dh)) }).unwrap_or([0.0, 0.0, 0.0, 1.0]);
        pares.push((h, b, a));
    }
    pares.sort_by_key(|x| x.0);
    let nh = hd.rw.len(); if pa.len() != nh { return None; }
    // el orden de los nodos del Hero: los padres antes que los hijos
    let mut orden: Vec<usize> = vec![]; let mut hecho = vec![false; nh];
    while orden.len() < nh { let antes = orden.len(); for i in 0..nh { if !hecho[i] && (pa[i] < 0 || pa[i] as usize >= nh || hecho[pa[i] as usize]) { hecho[i] = true; orden.push(i); } } if orden.len() == antes { return None; } }
    let lrest: Vec<Q> = (0..nh).map(|i| if pa[i] >= 0 && (pa[i] as usize) < nh { qnorm(qmul(qconj(hd.rw[pa[i] as usize]), hd.rw[i])) } else { hd.rw[i] }).collect();
    // la escala de la cadera: el alto de la del Hero sobre el de la de Valve
    let k_alto = { let (a, b) = (hd.rp[hh_][1], rp_v[vh][1]); if a > 0.2 && b > 0.2 { a / b } else { 1.0 } };
    let pah = pa[hh_]; let (q_pa, esc_pa) = if pah >= 0 && (pah as usize) < nh { (hd.rw[pah as usize], hd.esc[pah as usize]) } else { ([0.0, 0.0, 0.0, 1.0], 1.0) };
    let nombres: Vec<String> = pares.iter().map(|x| { let n = &hd.nombres[x.0]; n.rsplit(':').next().unwrap_or(n).to_string() }).collect();
    let mut r: Vec<i16> = Vec::with_capacity(nf * pares.len() * 4); let mut hcad: Vec<i16> = Vec::with_capacity(nf * 3);
    let a16 = |x: f32| (x.clamp(-1.0, 1.0) * 32767.0).round() as i16;
    for f in 0..nf {
        let ps = gmf::pose(m, seq.anim.max(0) as usize, ((f * paso) as i32).min(nf_src as i32 - 1));
        if ps.p.len() != m.huesos.len() { return None; }
        let (wp, wq) = mundo_vb(m, &ps.p, &ps.q);
        // los giros en el mundo de los nodos del Hero
        let mut hw: Vec<Q> = vec![[0.0, 0.0, 0.0, 1.0]; nh]; let mut con = vec![false; nh];
        for &(h, b, a) in &pares {
            let (vn, vr) = (qmul(g, wq[b]), qmul(g, rq_v[b]));
            let d = qmul(qmul(vn, qconj(vr)), qconj(a)); hw[h] = qnorm(qmul(d, hd.rw[h])); con[h] = true;
        }
        for &i in &orden { if con[i] { continue; } hw[i] = if pa[i] >= 0 && (pa[i] as usize) < nh { qnorm(qmul(hw[pa[i] as usize], lrest[i])) } else { lrest[i] }; }
        // (JXM_DBG_EMO: cuánto se aparta, en grados, la dirección de cada hueso del Hero de la del de Valve —girado—)
        if f == 0 && std::env::var_os("JXM_DBG_EMO").is_some() {
            let mut peor = (0.0f32, String::new()); let mut suma = 0.0; let mut n = 0;
            for (nm, &b) in &por_mix { let Some(h) = hh(nm) else { continue }; let Some((cb, ch)) = punta_de(nm).and_then(|pn| Some((*por_mix.get(&pn)?, hh(&pn)?))) else { continue };
                let dh = norm(qrot(hw[h], qrot(qconj(hd.rw[h]), sub(hd.rp[ch], hd.rp[h])))); let dv = norm(qrot(g, sub(wp[cb], wp[b])));
                let ang = (dh[0] * dv[0] + dh[1] * dv[1] + dh[2] * dv[2]).clamp(-1.0, 1.0).acos().to_degrees(); suma += ang; n += 1; if ang > peor.0 { peor = (ang, nm.clone()); } }
            let fh = qrot(hw[hh_], qrot(qconj(hd.rw[hh_]), [0.0, 0.0, 1.0]));
            eprintln!("emote {id}: {n} huesos, promedio {:.2}°, peor {:.2}° ({}) · el frente de la cadera del Hero {:?}", suma / n.max(1) as f32, peor.0, peor.1, fh);
        }
        for &(h, _, _) in &pares {
            let l = if pa[h] >= 0 && (pa[h] as usize) < nh { qnorm(qmul(qconj(hw[pa[h] as usize]), hw[h])) } else { hw[h] };
            let l = if l[3] < 0.0 { [-l[0], -l[1], -l[2], -l[3]] } else { l };
            r.extend(l.iter().map(|&x| a16(x)));
        }
        // la cadera: lo que se movió desde el reposo, girado y a escala, en los ejes del padre (mm; a lo sumo ±32 m)
        let dv = qrot(g, sub(wp[vh], rp_v[vh])); let dl = qrot(qconj(q_pa), [dv[0] * k_alto, dv[1] * k_alto, dv[2] * k_alto]);
        for e in 0..3 { hcad.push((dl[e] / esc_pa.max(1e-6) * 1000.0).clamp(-32000.0, 32000.0) as i16); }
    }
    // (una pose quieta —menos de 12 cuadros— se sostiene: en bucle)
    let v = serde_json::json!({ "n": n, "b": nombres, "r": r, "h": hcad, "fps": fps, "nf": nf, "loop": seq.lp || nf_src < 12 });
    Captura::de_json(id, n, &v)
}

impl Juego {
    /// cada cuadro (con el panel de emotes abierto): mirar si hay addons nuevos y leer dos .mdl de la cola
    pub(crate) fn gme_paso(&mut self) {
        let Some(gm) = self.gmod.gm.as_ref() else { return };
        let n = gm.cantidad_addons();
        for i in 0..n {
            let Some(id) = gm.id_addon(i) else { continue }; if self.gmod.emo.vistos.contains(&id) { continue; }
            self.gmod.emo.vistos.insert(id.clone());
            let rutas = gm.archivos_addon(i); let mods = modelos_de_animacion(&rutas); if mods.is_empty() { continue; }
            let sonidos: Rc<Vec<String>> = Rc::new(rutas.into_iter().filter(|r| r.starts_with("sound/") && (r.ends_with(".mp3") || r.ends_with(".wav") || r.ends_with(".ogg"))).collect());
            let pack = self.gmod.addons.iter().find(|a| a.idx == Some(i)).map(|a| a.nombre.clone()).unwrap_or_else(|| id.clone());
            for r in mods.into_iter().take(60) { self.gmod.emo.cola.push((pack.clone(), r, sonidos.clone())); }
        }
        for _ in 0..2 {
            let Some((pack, ruta, sonidos)) = self.gmod.emo.cola.pop() else { break };
            let Some(b) = self.gmod.gm.as_ref().and_then(|g| g.archivo(&ruta)) else { continue };
            let Ok(m) = gmf::mdl(b, None, None) else { continue };
            if !m.huesos.iter().any(|h| h.n.eq_ignore_ascii_case("valvebiped.bip01_pelvis")) { continue; }
            for s in &m.secuencias {
                let Some(a) = m.anims.get(s.anim.max(0) as usize) else { continue }; if a.nf < 12 || fuera(&s.n) { continue; }
                let id = format!("w:{ruta}#{}", s.n); if self.gmod.emo.items.iter().any(|x| x.id == id) { continue; }
                self.gmod.emo.items.push(EmoGm { id, n: nombre_lindo(&s.n), pack: pack.clone(), son: sonido_de(&s.n, &sonidos) });
            }
            self.pjs.emo.ico = None;
        }
    }
    /// el clip de un emote de pack («w:ruta#secuencia»), armado para el Hero de ahora
    pub(crate) fn gme_clip(&mut self, id: &str) -> Option<Captura> {
        let (ruta, sq) = id.strip_prefix("w:")?.split_once('#')?;
        let b = self.gmod.gm.as_ref()?.archivo(ruta)?; let m = gmf::mdl(b, None, None).ok()?;
        let seq = m.secuencias.iter().find(|s| s.n == sq)?;
        let pj = self.pj.as_ref()?; let hd = HeroD::de(pj); let (_, pa, _) = pj.esqueleto();
        let n = self.gmod.emo.items.iter().find(|x| x.id == id).map(|x| x.n.clone()).unwrap_or_else(|| nombre_lindo(sq));
        clip_de(id, &n, &m, seq, &hd, pa)
    }
    /// bajar ActMod de una (sin el buscador): sus detalles a la tienda y a bajar —se monta solo al terminar—
    pub(crate) fn gme_bajar_actmod(&mut self) {
        if self.gmod.tienda.iter().any(|t| t.id == ACTMOD_WS && t.estado != "Bajar") { self.avisar("ActMod ya se está bajando".into()); return; }
        let Some(h) = self.gmod_http_bin() else { self.avisar("Para bajar ActMod hace falta internet (la conexión de la app)".into()); return };
        let tx = self.gmod.tx.clone(); self.avisar("Pidiendo ActMod a la Workshop (527 MB)…".into());
        std::thread::spawn(move || { let r = h(&format!("{}gmod/detalles?ids={}", TIENDA_URL, ACTMOD_WS)).and_then(|(c, b)| if c == 200 { Ok(b) } else { Err(format!("HTTP {c}")) }); let _ = tx.send(("actmod".into(), r)); });
    }
    /// cómo va la bajada de ActMod (para el cartel de la sección vacía)
    pub(crate) fn gme_estado_actmod(&self) -> Option<String> { self.gmod.tienda.iter().find(|t| t.id == ACTMOD_WS).map(|t| t.estado.clone()).filter(|e| e != "Bajar") }
    /// el sonido del emote propio: arranca con el emote de un pack que tiene sonido y se corta al terminar
    pub(crate) fn gme_sonido(&mut self) {
        let quiere = self.emote.as_ref().filter(|e| e.starts_with("w:")).and_then(|e| self.gmod.emo.items.iter().find(|x| &x.id == e).and_then(|x| x.son.clone().map(|s| (e.clone(), s))));
        if quiere == self.gmod.emo.sonando { return; }
        if let Some((_, s)) = self.gmod.emo.sonando.take() { self.gmod.bucles.remove(&format!("gme|{s}")); }
        if let Some((e, s)) = quiere { let clave = self.gm_snd_registrar(&s); self.gmod.bucles.insert(format!("gme|{s}"), super::BucleGm { clave, e: None, vol: 0.9, tono: 1.0, ini: 0.0, ca: 0, fade: None }); self.gmod.emo.sonando = Some((e, s)); }
    }
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn nombres_y_filtros() {
        assert_eq!(nombre_lindo("wos_fortnite_take_the_l"), "Fortnite take the l");
        assert_eq!(nombre_lindo("am4_emote_floss"), "Floss");
        assert!(fuera("idle_all_01") && fuera("walk_knife") && fuera("aimlayer_ar2") && fuera("dance_layer") && !fuera("floss") && !fuera("default_dance"));
        let r: Vec<String> = ["models/actmod/anims.mdl", "models/player/kleiner.mdl", "models/player/kleiner.vvd", "models/wos/dances_a.mdl", "models/props/caja.mdl", "models/props/caja.vvd"].iter().map(|s| s.to_string()).collect();
        assert_eq!(modelos_de_animacion(&r), vec!["models/actmod/anims.mdl".to_string(), "models/wos/dances_a.mdl".to_string()]);
        let s: Vec<String> = ["sound/actmod/floss.mp3", "sound/otra/cosa.wav"].iter().map(|x| x.to_string()).collect();
        assert_eq!(sonido_de("floss", &s), Some("sound/actmod/floss.mp3".to_string())); assert_eq!(sonido_de("dab", &s), None);
    }
}
