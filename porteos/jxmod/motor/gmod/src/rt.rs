//! Los render targets de los addons (gmod_rt.js): GetRenderTarget registra uno (nombre y tamaño), PushRenderTarget y
//! SetRenderTarget lo ponen, y render.RenderView pide la escena desde una cámara a ese render target —o, sin uno puesto y
//! con x, y, w, h, a ese rectángulo de la pantalla: las miras—. El juego dibuja una vista por cuadro, y el material que lo
//! usa (por su nombre, por CreateMaterial con $basetexture o por SetTexture) muestra esa textura. Lo 2D que se dibuja
//! mientras hay uno puesto no va a la pantalla.
use crate::anfitrion::*;
use crate::mates::*;
use crate::nucleo::*;
use jxlua::{Estado, Valor};
use std::cell::RefCell;
use std::collections::HashMap;

fn ok1(o: &mut Vec<Valor>, v: Valor) -> Res { o.push(v); Ok(()) }

/// una vista pedida: al render target `rt` (o a la pantalla, en `rect`: x, y, w, h en píxeles del Lua), desde `pos` mirando
/// a `fwd` con `arriba` (en el juego) y `fov` en grados (0: el de la cámara)
#[derive(Clone, Debug)]
pub struct VistaPedida { pub rt: Option<String>, pub rect: Option<[f64; 4]>, pub pos: V3, pub fwd: V3, pub arriba: V3, pub fov: f64 }

#[derive(Default)]
struct Rts { tam: HashMap<String, (f64, f64)>, pila: Vec<String>, alias: HashMap<String, String>, vistas: Vec<VistaPedida> }
thread_local! { static RT: RefCell<Rts> = RefCell::new(Rts::default()); }

pub(crate) fn limpiar() { RT.with(|r| *r.borrow_mut() = Rts::default()); }
/// ¿hay un render target puesto? (lo que se dibuja no va a la pantalla)
pub(crate) fn puesto() -> bool { RT.with(|r| !r.borrow().pila.is_empty()) }
/// el render target que le pusieron a un material con SetTexture (o el material mismo si es uno)
pub fn de_material(n: &str) -> Option<String> {
    let k = n.to_lowercase().replace('\\', "/");
    RT.with(|r| { let r = r.borrow(); r.alias.get(&k).cloned().or_else(|| r.tam.contains_key(&k).then(|| k.clone())) })
}
/// las vistas pedidas desde el último pedido (y se vacían)
pub fn vistas() -> Vec<VistaPedida> { RT.with(|r| std::mem::take(&mut r.borrow_mut().vistas)) }
/// los render targets registrados: (nombre en minúsculas, ancho, alto)
pub fn lista() -> Vec<(String, f64, f64)> { RT.with(|r| r.borrow().tam.iter().map(|(k, v)| (k.clone(), v.0, v.1)).collect()) }

fn nombre(v: &Valor) -> Option<String> { let n = crate::modelos::mat_nombre(v); if n.is_empty() { None } else { Some(n.to_lowercase().replace('\\', "/")) } }

/// (cada tick) los pedidos HTTP que terminaron: a jx_http_llego(id, ok, código, cuerpo) del prelude
pub(crate) fn http_paso(e: &mut Estado) {
    let l = h(|h| h.http_listos()); if l.is_empty() { return; }
    let f = e.globales().borrow().get_str("jx_http_llego"); if !matches!(f, Valor::Func(_)) { return; }
    for (id, r) in l {
        let args = match r { Ok((c, b)) => vec![Valor::Num(id as f64), Valor::Bool(true), Valor::Num(c as f64), Valor::Cad(jxlua::Cadena::desde_vec(b))], Err(m) => vec![Valor::Num(id as f64), Valor::Bool(false), Valor::Num(0.0), cad(&m)] };
        crate::nucleo::llamar(e, &f, Lado::C, &args);
    }
}

pub(crate) fn instalar(e: &mut Estado) {
    let gl = e.globales(); let rd = lib(e, "render");
    // (lo que usa el prelude para http.Fetch/Post, HTTP y sound.PlayFile/PlayURL)
    def(&gl, "jx_http_pedir", |_, a, o| {
        let url = js_str(&ar(a, 0)); if !(url.starts_with("http://") || url.starts_with("https://")) { return Ok(()); }
        let post = match ar(a, 1) { Valor::Cad(c) => Some(c.texto().into_owned()), _ => None };
        let id = g(|g| { g.nid += 1; g.nid }) as u32;
        if h(|h| h.http_pedir(id, &url, post.as_deref())) { o.push(Valor::Num(id as f64)); } Ok(())
    });
    def(&gl, "jx_audio", |_, a, _| { let (id, r, on, v) = (num(&ar(a, 0), 0.0) as u32, js_str(&ar(a, 1)), t(&ar(a, 2)), num(&ar(a, 3), 1.0)); h(|h| h.canal_audio(id, &r, on, v.clamp(0.0, 4.0))); Ok(()) });
    def(&gl, "jx_audio_bytes", |_, a, _| { if let Valor::Cad(c) = ar(a, 1) { let r = js_str(&ar(a, 0)); h(|h| h.sonido_bytes(&r, c.bytes().to_vec())); } Ok(()) });
    for k in ["GetRenderTarget", "GetRenderTargetEx"] {
        def(&gl, k, |_, a, o| {
            let n = js_str(&ar(a, 0)).to_lowercase(); if n.is_empty() { return ok1(o, crate::resto::material("rt")); }
            let (w, h) = (num(&ar(a, 1), 512.0).clamp(16.0, 4096.0), num(&ar(a, 2), 512.0).clamp(16.0, 4096.0));
            RT.with(|r| { r.borrow_mut().tam.insert(n.clone(), (w, h)); });
            ok1(o, crate::resto::material(&n))
        });
    }
    def(&rd, "PushRenderTarget", |_, a, _| { if let Some(n) = nombre(&ar(a, 0)) { RT.with(|r| r.borrow_mut().pila.push(n)); } Ok(()) });
    def(&rd, "PopRenderTarget", |_, _, _| { RT.with(|r| { r.borrow_mut().pila.pop(); }); Ok(()) });
    def(&rd, "SetRenderTarget", |_, a, _| {
        let n = nombre(&ar(a, 0)).filter(|n| n != "rt" && de_material(n).is_some());
        RT.with(|r| { let mut r = r.borrow_mut(); r.pila.pop(); if let Some(n) = n { r.pila.push(n); } }); Ok(())
    });
    def(&rd, "GetRenderTarget", |_, _, o| { let n = RT.with(|r| r.borrow().pila.last().cloned()); ok1(o, n.map(|n| crate::resto::material(&n)).unwrap_or(Valor::Nil)) });
    def(&rd, "RenderView", |_, a, _| {
        let c = h(|h| h.cam().clone());
        let v = ar(a, 0); let campo = |k: &str| if let Valor::Tabla(t) = &v { tget(t, k) } else { Valor::Nil };
        let pos = vec_de(&campo("origin")).map(a_juego).unwrap_or(c.pos);
        let (fwd, arriba) = match ang_de(&campo("angles")) { Some(an) => { let m = ang_mat(an); (dg(m[0]), dg(m[2])) } None => (c.fwd, v3(0.0, 1.0, 0.0)) };
        let fov = num(&campo("fov"), 0.0);
        let rt = RT.with(|r| r.borrow().pila.last().cloned());
        let (x, y, w, hh) = (campo("x"), campo("y"), campo("w"), campo("h"));
        let rect = if rt.is_none() && !w.es_nil() && !hh.es_nil() { Some([num(&x, 0.0), num(&y, 0.0), num(&w, 0.0), num(&hh, 0.0)]) } else { None };
        // (sin render target y sin rectángulo es la vista de siempre: nada que hacer)
        if rt.is_none() && rect.is_none() { return Ok(()); }
        RT.with(|r| { let mut r = r.borrow_mut(); if r.vistas.len() < 8 { r.vistas.push(VistaPedida { rt, rect, pos, fwd, arriba, fov }); } });
        Ok(())
    });
    for k in ["RenderHUD", "CopyRenderTargetToTexture", "CopyTexture", "SetViewPort"] { def(&rd, k, nada); }
    // (IMaterial:SetTexture("$basetexture", rt): el material muestra el render target)
    let mt = crate::resto::mt_mat();
    if let Valor::Tabla(idx) = tget(&mt, "__index") {
        def(&idx, "SetTexture", |_, a, _| {
            let (m, k, t) = (nombre(&ar(a, 0)), js_str(&ar(a, 1)).to_lowercase(), nombre(&ar(a, 2)));
            if let (Some(m), Some(t)) = (m, t) { if k == "$basetexture" { if let Some(rt) = de_material(&t) { RT.with(|r| { r.borrow_mut().alias.insert(m, rt); }); } } }
            Ok(())
        });
    }
}
