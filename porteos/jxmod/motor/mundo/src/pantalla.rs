//! Efectos de pantalla (reutilizable en cualquier juego sobre jxmotor/gl2), igualados con los videos dreamcore de
//! referencia (herramientas/comparar_look.py mide saturación, curva de luz, tinte, nitidez, arrastre y grano):
//!  1. la escena a BAJA resolución (240 líneas) en un búfer propio;
//!  2. a baja resolución: la luz que se ARRASTRA hacia la derecha detrás de los bordes, el color con menos definición que
//!     la luz (VHS), líneas que tiemblan y franjas que saltan, y la ESTELA del cuadro anterior (el "desgarro" al moverse);
//!  3. a pantalla completa: agrandado con píxel suave, la gradación medida (negros hondos, altas luces apagadas, frío y
//!     desaturado), bandas de 6 bits, grano y viñeta mínimos.
//! El HUD va después, nítido. Dibujar el 3D con pocos píxeles es además lo que más FPS da en un celular viejo.
//! El estilo PS1 es otro camino: la escena a 240 líneas con los vértices pegados a esa grilla y la textura afín (en el
//! motor: `Motor::ps1`), las texturas con píxeles duros, y una sola pasada: agrandado sin suavizar y 15 bits de color
//! con el tramado 4x4 de la consola. Sin gradación: los colores Frutiger quedan como son.
use crate::juego::{Estilo, Juego};
use glow::HasContext;
use jxmotor::gl2::Motor;

pub const LINEAS: i32 = 270;
pub const LINEAS_PS1: i32 = 240;
pub const LINEAS_SUENO: i32 = 400;

const VS: &str = "attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";
const CABEZA: &str = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n\
varying vec2 uv; uniform vec2 res; uniform float t;\n\
float azar(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n\
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }\n";
/// pasada 2 (baja resolución): arrastre, color corrido, temblor de líneas y estela
const FS_VHS: &str = "uniform sampler2D src; uniform sampler2D prev; uniform float estela;\n\
void main(){\n\
  vec2 px = floor(uv * res);\n\
  float tiembla = (azar(vec2(floor(px.y / 2.0), floor(t * 24.0))) - 0.5) * 0.9;\n\
  float salto = azar(vec2(floor(px.y / 5.0), floor(t * 6.0))) > 0.975 ? (azar(vec2(px.y, t)) - 0.5) * 10.0 : 0.0;\n\
  vec2 c = (px + vec2(tiembla + salto, 0.0) + 0.5) / res; vec2 dx = vec2(1.0 / res.x, 0.0);\n\
  vec3 s0 = texture2D(src, c).rgb, s1 = texture2D(src, c - dx).rgb, s2 = texture2D(src, c - 2.0 * dx).rgb, s3 = texture2D(src, c - 3.0 * dx).rgb, s4 = texture2D(src, c - 4.0 * dx).rgb;\n\
  vec3 rastro = s1 * 0.36 + s2 * 0.27 + s3 * 0.21 + s4 * 0.16;\n\
  float borde = smoothstep(0.08, 0.22, luma(rastro) - luma(s0));                // sólo un borde claro contra oscuro\n\
  vec3 col = mix(s0, rastro * 0.94, borde * 0.55);                       // la luz se arrastra a la derecha\n\
  vec3 prom = (s0 + s1 + s2 + s3) * 0.25;                                 // el color con menos definición que la luz\n\
  col = vec3(luma(col)) + (prom - vec3(luma(prom)));\n\
  vec3 p = texture2D(prev, uv).rgb;\n\
  gl_FragColor = vec4(mix(col, p, estela), 1.0);                          // la estela del cuadro anterior\n\
}\n";
/// pasada 3 (pantalla): píxel suave, gradación, bandas, grano, viñeta
const FS_FINAL: &str = "uniform sampler2D src; uniform float fuerza; uniform sampler2D crudo;\n\
void main(){\n\
  vec2 p = uv * res; vec2 f = fract(p) - 0.5;\n\
  vec2 q = (floor(p) + 0.5 + clamp(f * 6.0, -0.5, 0.5)) / res;           // píxel suave: bloques con el borde difuminado\n\
  vec3 col = texture2D(src, q).rgb;\n\
  float l = luma(col);\n\
  col = mix(vec3(l), col, 0.6);                                           // desaturado\n\
  col *= vec3(0.95, 0.975, 1.08);                                         // frío\n\
  col = max(col - 0.10, 0.0) * 1.2;                                      // negros hondos\n\
  col = col / (1.0 + col * 0.6) * 1.22;                                   // altas luces apagadas\n\
  col = floor(clamp(col, 0.0, 1.0) * 63.0 + 0.5) / 63.0;                   // bandas de 6 bits\n\
  col += (azar(floor(uv * res * 2.0) + fract(t) * 91.0) - 0.5) * 0.012;  // grano mínimo\n\
  vec2 v = uv - 0.5; col *= 1.0 - dot(v, v) * 0.55;                        // viñeta\n\
  gl_FragColor = vec4(mix(texture2D(crudo, uv).rgb, col, fuerza), 1.0);\n\
}\n";

/// el estilo PS1 (pantalla): píxeles duros y 15 bits con el tramado 4x4 de la consola (umbral de Bayer, sin tablas)
const FS_PS1: &str = "uniform sampler2D src;\n\
float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }\n\
void main(){\n\
  vec2 p = floor(uv * res);\n\
  vec3 col = texture2D(src, (p + 0.5) / res).rgb;\n\
  float d = bayer2(p * 0.5) * 0.25 + bayer2(p);\n\
  col = floor(clamp(col, 0.0, 1.0) * 31.0 + d) / 31.0;\n\
  gl_FragColor = vec4(col, 1.0);\n\
}\n";

/// el estilo Sueño (como Lucid Blocks: niebla, colores apagados y un brillo difuso), en dos pasadas baratas:
/// 1) a baja resolución, el brillo: lo claro desparramado en dos anillos de muestras
const FS_SUENO1: &str = "uniform sampler2D src;\n\
void main(){\n\
  vec2 px = 1.0 / res; vec3 b = vec3(0.0);\n\
  for (int i = 0; i < 10; i++) { float a = float(i) * 0.6283; vec2 o = vec2(cos(a), sin(a));\n\
    b += max(texture2D(src, uv + o * px * 2.5).rgb - 0.72, 0.0) + max(texture2D(src, uv + o * px * 6.0).rgb - 0.72, 0.0) * 0.8; }\n\
  gl_FragColor = vec4(b * 0.1, 1.0);\n\
}\n";
/// 2) a pantalla completa: la escena agrandada suave + el brillo, menos saturada, apenas rosa-violeta, negros levantados,
/// viñeta y grano finos
const FS_SUENO2: &str = "uniform sampler2D src; uniform sampler2D brillo;\n\
void main(){\n\
  vec3 c = texture2D(src, uv).rgb + texture2D(brillo, uv).rgb * 0.55;\n\
  float l = luma(c); c = mix(vec3(l), c, 0.66);\n\
  c *= mix(vec3(1.05, 0.95, 1.08), vec3(0.97, 1.01, 1.03), clamp(l * 1.3, 0.0, 1.0));\n\
  c = c * 0.9 + 0.035;\n\
  vec2 v = uv - 0.5; c *= 1.0 - dot(v, v) * 0.55;\n\
  c += (azar(floor(uv * res * 1.5) + fract(t) * 91.0) - 0.5) * 0.018;\n\
  gl_FragColor = vec4(c, 1.0);\n\
}\n";

struct Destino { fb: glow::Framebuffer, tex: glow::Texture }
struct Prog { p: glow::Program, u: std::collections::HashMap<&'static str, Option<glow::UniformLocation>> }

pub struct Filtro {
    escena: Destino, z: glow::Renderbuffer, hist: [Destino; 2], cur: usize, vb: glow::Buffer,
    vhs: Prog, fin: Prog, ps1: Prog, sueno: [Prog; 2], pub w: i32, pub h: i32, pub activo: bool, cuadros: u32,
    /// cómo quedaron las texturas del mapa (duras para PS1)
    px: Option<bool>,
    /// la resolución dinámica: qué parte de las líneas se dibuja (baja si el cuadro tarda, sube si sobra tiempo)
    pub escala: f32, ajuste: f32,
}

unsafe fn programa(gl: &glow::Context, fs: &str, us: &[&'static str]) -> Result<Prog, String> {
    let sh = |t, src: &str| -> Result<glow::Shader, String> {
        let s = gl.create_shader(t)?; gl.shader_source(s, src); gl.compile_shader(s);
        if !gl.get_shader_compile_status(s) { return Err(gl.get_shader_info_log(s)); } Ok(s)
    };
    let p = gl.create_program()?; let (v, f) = (sh(glow::VERTEX_SHADER, VS)?, sh(glow::FRAGMENT_SHADER, &format!("{CABEZA}{fs}"))?);
    gl.attach_shader(p, v); gl.attach_shader(p, f); gl.bind_attrib_location(p, 0, "p"); gl.link_program(p);
    if !gl.get_program_link_status(p) { return Err(gl.get_program_info_log(p)); }
    Ok(Prog { p, u: us.iter().map(|n| (*n, gl.get_uniform_location(p, n))).collect() })
}
unsafe fn destino(gl: &glow::Context) -> Result<Destino, String> { Ok(Destino { fb: gl.create_framebuffer()?, tex: gl.create_texture()? }) }
unsafe fn textura(gl: &glow::Context, d: &Destino, w: i32, h: i32, filtro: u32) {
    gl.bind_texture(glow::TEXTURE_2D, Some(d.tex));
    gl.tex_image_2d(glow::TEXTURE_2D, 0, glow::RGBA as i32, w, h, 0, glow::RGBA, glow::UNSIGNED_BYTE, glow::PixelUnpackData::Slice(None));
    for (k, v) in [(glow::TEXTURE_MIN_FILTER, filtro), (glow::TEXTURE_MAG_FILTER, filtro), (glow::TEXTURE_WRAP_S, glow::CLAMP_TO_EDGE), (glow::TEXTURE_WRAP_T, glow::CLAMP_TO_EDGE)] {
        gl.tex_parameter_i32(glow::TEXTURE_2D, k, v as i32);
    }
    gl.bind_framebuffer(glow::FRAMEBUFFER, Some(d.fb));
    gl.framebuffer_texture_2d(glow::FRAMEBUFFER, glow::COLOR_ATTACHMENT0, glow::TEXTURE_2D, Some(d.tex), 0);
}

impl Filtro {
    pub unsafe fn nuevo(gl: &glow::Context) -> Result<Filtro, String> {
        let vhs = programa(gl, FS_VHS, &["src", "prev", "res", "t", "estela"])?;
        let fin = programa(gl, FS_FINAL, &["src", "crudo", "res", "t", "fuerza"])?;
        let ps1 = programa(gl, FS_PS1, &["src", "res"])?;
        let sueno = [programa(gl, FS_SUENO1, &["src", "res"])?, programa(gl, FS_SUENO2, &["src", "brillo", "res", "t"])?];
        let vb = gl.create_buffer()?; gl.bind_buffer(glow::ARRAY_BUFFER, Some(vb));
        let q: [f32; 12] = [-1.0, -1.0, 1.0, -1.0, 1.0, 1.0, -1.0, -1.0, 1.0, 1.0, -1.0, 1.0];
        gl.buffer_data_u8_slice(glow::ARRAY_BUFFER, std::slice::from_raw_parts(q.as_ptr() as *const u8, 48), glow::STATIC_DRAW);
        Ok(Filtro { escena: destino(gl)?, z: gl.create_renderbuffer()?, hist: [destino(gl)?, destino(gl)?], cur: 0, vb, vhs, fin, ps1, sueno, w: 0, h: 0, activo: true, cuadros: 0, px: None, escala: 1.0, ajuste: 0.0 })
    }
    /// el tamaño del búfer chico para una pantalla de sw x sh (`lineas` de alto, mismo aspecto); lo rehace si cambió
    pub unsafe fn preparar(&mut self, gl: &glow::Context, sw: i32, sh: i32, lineas: i32) -> (i32, i32) {
        let h = ((lineas as f32 * self.escala) as i32).min(sh).max(120); let w = ((sw as f32 / sh.max(1) as f32) * h as f32).round() as i32;
        if (w, h) != (self.w, self.h) {
            textura(gl, &self.escena, w, h, glow::NEAREST);
            gl.bind_renderbuffer(glow::RENDERBUFFER, Some(self.z)); gl.renderbuffer_storage(glow::RENDERBUFFER, glow::DEPTH_COMPONENT16, w, h);
            gl.bind_framebuffer(glow::FRAMEBUFFER, Some(self.escena.fb));
            gl.framebuffer_renderbuffer(glow::FRAMEBUFFER, glow::DEPTH_ATTACHMENT, glow::RENDERBUFFER, Some(self.z));
            for d in &self.hist { textura(gl, d, w, h, glow::LINEAR); gl.clear_color(0.0, 0.0, 0.0, 1.0); gl.clear(glow::COLOR_BUFFER_BIT); }
            self.w = w; self.h = h; self.cuadros = 0;
        }
        (w, h)
    }
    unsafe fn cuadrado(&self, gl: &glow::Context) {
        gl.bind_buffer(glow::ARRAY_BUFFER, Some(self.vb)); gl.enable_vertex_attrib_array(0); gl.vertex_attrib_pointer_f32(0, 2, glow::FLOAT, false, 8, 0);
        gl.draw_arrays(glow::TRIANGLES, 0, 6); gl.disable_vertex_attrib_array(0);
    }
    /// pasadas 2 y 3: del búfer de la escena a la pantalla con el look de los videos
    pub unsafe fn aplicar(&mut self, gl: &glow::Context, salida: Option<glow::Framebuffer>, sw: i32, sh: i32, t: f32) {
        gl.disable(glow::DEPTH_TEST); gl.disable(glow::BLEND); gl.disable(glow::CULL_FACE); gl.depth_mask(false);
        let (a, b) = (self.cur, 1 - self.cur);
        // 2) baja resolución
        gl.bind_framebuffer(glow::FRAMEBUFFER, Some(self.hist[a].fb)); gl.viewport(0, 0, self.w, self.h);
        let u = &self.vhs.u; gl.use_program(Some(self.vhs.p));
        gl.active_texture(glow::TEXTURE1); gl.bind_texture(glow::TEXTURE_2D, Some(self.hist[b].tex));
        gl.active_texture(glow::TEXTURE0); gl.bind_texture(glow::TEXTURE_2D, Some(self.escena.tex));
        gl.uniform_1_i32(u["src"].as_ref(), 0); gl.uniform_1_i32(u["prev"].as_ref(), 1);
        gl.uniform_2_f32(u["res"].as_ref(), self.w as f32, self.h as f32); gl.uniform_1_f32(u["t"].as_ref(), t % 1000.0);
        gl.uniform_1_f32(u["estela"].as_ref(), if self.cuadros < 2 || !self.activo { 0.0 } else { 0.3 });
        self.cuadrado(gl);
        // 3) pantalla
        gl.bind_framebuffer(glow::FRAMEBUFFER, salida); gl.viewport(0, 0, sw, sh);
        let u = &self.fin.u; gl.use_program(Some(self.fin.p));
        gl.active_texture(glow::TEXTURE1); gl.bind_texture(glow::TEXTURE_2D, Some(self.escena.tex));
        gl.active_texture(glow::TEXTURE0); gl.bind_texture(glow::TEXTURE_2D, Some(self.hist[a].tex));
        gl.uniform_1_i32(u["src"].as_ref(), 0); gl.uniform_1_i32(u["crudo"].as_ref(), 1);
        gl.uniform_2_f32(u["res"].as_ref(), self.w as f32, self.h as f32); gl.uniform_1_f32(u["t"].as_ref(), t % 1000.0);
        gl.uniform_1_f32(u["fuerza"].as_ref(), if self.activo { 1.0 } else { 0.0 });
        self.cuadrado(gl);
        gl.active_texture(glow::TEXTURE0); gl.depth_mask(true); gl.enable(glow::DEPTH_TEST);
        self.cur = b; self.cuadros += 1;
    }

    /// el estilo Sueño: el brillo a baja resolución y después la escena agrandada suave con la gradación
    pub unsafe fn aplicar_sueno(&mut self, gl: &glow::Context, salida: Option<glow::Framebuffer>, sw: i32, sh: i32, t: f32) {
        gl.disable(glow::DEPTH_TEST); gl.disable(glow::BLEND); gl.disable(glow::CULL_FACE); gl.depth_mask(false);
        gl.bind_texture(glow::TEXTURE_2D, Some(self.escena.tex));
        for k in [glow::TEXTURE_MIN_FILTER, glow::TEXTURE_MAG_FILTER] { gl.tex_parameter_i32(glow::TEXTURE_2D, k, glow::LINEAR as i32); }
        gl.bind_framebuffer(glow::FRAMEBUFFER, Some(self.hist[0].fb)); gl.viewport(0, 0, self.w, self.h);
        let u = &self.sueno[0].u; gl.use_program(Some(self.sueno[0].p));
        gl.active_texture(glow::TEXTURE0); gl.bind_texture(glow::TEXTURE_2D, Some(self.escena.tex));
        gl.uniform_1_i32(u["src"].as_ref(), 0); gl.uniform_2_f32(u["res"].as_ref(), self.w as f32, self.h as f32);
        self.cuadrado(gl);
        gl.bind_framebuffer(glow::FRAMEBUFFER, salida); gl.viewport(0, 0, sw, sh);
        let u = &self.sueno[1].u; gl.use_program(Some(self.sueno[1].p));
        gl.active_texture(glow::TEXTURE1); gl.bind_texture(glow::TEXTURE_2D, Some(self.hist[0].tex));
        gl.active_texture(glow::TEXTURE0); gl.bind_texture(glow::TEXTURE_2D, Some(self.escena.tex));
        gl.uniform_1_i32(u["src"].as_ref(), 0); gl.uniform_1_i32(u["brillo"].as_ref(), 1);
        gl.uniform_2_f32(u["res"].as_ref(), self.w as f32, self.h as f32); gl.uniform_1_f32(u["t"].as_ref(), t % 1000.0);
        self.cuadrado(gl);
        gl.bind_texture(glow::TEXTURE_2D, Some(self.escena.tex));
        for k in [glow::TEXTURE_MIN_FILTER, glow::TEXTURE_MAG_FILTER] { gl.tex_parameter_i32(glow::TEXTURE_2D, k, glow::NEAREST as i32); }
        gl.depth_mask(true); gl.enable(glow::DEPTH_TEST);
    }

    /// el estilo PS1: del búfer de 240 líneas a la pantalla, sin suavizar y en 15 bits con tramado
    pub unsafe fn aplicar_ps1(&mut self, gl: &glow::Context, salida: Option<glow::Framebuffer>, sw: i32, sh: i32) {
        gl.disable(glow::DEPTH_TEST); gl.disable(glow::BLEND); gl.disable(glow::CULL_FACE); gl.depth_mask(false);
        gl.bind_framebuffer(glow::FRAMEBUFFER, salida); gl.viewport(0, 0, sw, sh);
        let u = &self.ps1.u; gl.use_program(Some(self.ps1.p));
        gl.active_texture(glow::TEXTURE0); gl.bind_texture(glow::TEXTURE_2D, Some(self.escena.tex));
        gl.uniform_1_i32(u["src"].as_ref(), 0); gl.uniform_2_f32(u["res"].as_ref(), self.w as f32, self.h as f32);
        self.cuadrado(gl);
        gl.depth_mask(true); gl.enable(glow::DEPTH_TEST);
    }
}

/// un cuadro entero según el estilo del juego: PS1 (240 líneas con temblor y textura afín, 15 bits), HD (directo) o VHS
/// (270 líneas y el filtro de los videos); el HUD siempre a resolución completa
pub unsafe fn dibujar_todo(m: &mut Motor, f: &mut Filtro, j: &Juego, salida: Option<glow::Framebuffer>, sw: i32, sh: i32, con_hud: bool) {
    let (wf, hf) = (sw as f32, sh as f32);
    for (mm, d) in j.vivas() { let _ = m.malla_rehacer(&mm, &d); }
    // (resolución dinámica: cada 1 s mira lo que tardan los cuadros —medido con glFinish— y baja o sube un 10%)
    if j.t - f.ajuste > 1.0 && j.med.ms > 0.0 {
        f.ajuste = j.t;
        if j.med.ms > 20.0 && f.escala > 0.6 { f.escala = (f.escala - 0.1).max(0.6); } else if j.med.ms < 11.0 && f.escala < 1.0 { f.escala = (f.escala + 0.1).min(1.0); }
    }
    let ps1 = j.estilo == Estilo::Ps1;
    if f.px != Some(ps1) { m.texturas_pixel(ps1); f.px = Some(ps1); }
    match j.estilo {
        Estilo::Hd => { m.ps1 = [0.0; 4]; m.poner_cuadro(j.cuadro(wf, hf)); m.dibujar(salida, sw, sh); let (t, v) = j.mano(wf, hf); if !v.is_empty() { m.ui(salida, sw, sh, t, &v); } }
        Estilo::Sueno => {
            let (w, h) = f.preparar(&m.gl, sw, sh, LINEAS_SUENO);
            m.ps1 = [0.0; 4];
            m.poner_cuadro(j.cuadro(w as f32, h as f32)); m.dibujar(Some(f.escena.fb), w, h);
            { let (t, v) = j.mano(w as f32, h as f32); if !v.is_empty() { m.ui(Some(f.escena.fb), w, h, t, &v); } }
            f.aplicar_sueno(&m.gl, salida, sw, sh, j.t);
        }
        Estilo::Ps1 => {
            let (w, h) = f.preparar(&m.gl, sw, sh, LINEAS_PS1);
            m.ps1 = [1.0, w as f32 * 0.5, h as f32 * 0.5, 60.0];
            m.poner_cuadro(j.cuadro(w as f32, h as f32)); m.dibujar(Some(f.escena.fb), w, h);
            { let (t, v) = j.mano(w as f32, h as f32); if !v.is_empty() { m.ui(Some(f.escena.fb), w, h, t, &v); } }
            f.aplicar_ps1(&m.gl, salida, sw, sh);
        }
        Estilo::Vhs => {
            let (w, h) = f.preparar(&m.gl, sw, sh, LINEAS);
            m.ps1 = [0.0; 4]; f.activo = true;
            m.poner_cuadro(j.cuadro(w as f32, h as f32)); m.dibujar(Some(f.escena.fb), w, h);
            { let (t, v) = j.mano(w as f32, h as f32); if !v.is_empty() { m.ui(Some(f.escena.fb), w, h, t, &v); } }
            f.aplicar(&m.gl, salida, sw, sh, j.t);
        }
    }
    if con_hud { for (t, v) in j.hud(wf, hf) { m.ui(salida, sw, sh, t, &v); } }
}
