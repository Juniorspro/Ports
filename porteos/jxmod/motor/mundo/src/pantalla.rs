//! La imagen del juego: un solo estilo, lo mejor del PS1 y del «Sueño» (Lucid Blocks) con colores Frutiger:
//!  1. la escena a 272 líneas (un poco menos pixelada que las 240 de la consola) con los vértices pegados a esa grilla (el
//!     temblor del PS1) pero SIN la textura afín (las texturas no nadan); la mano se dibuja ahí mismo (toma el filtro);
//!  2. a esa resolución, el brillo difuso (lo claro desparramado en dos anillos de muestras);
//!  3. a pantalla completa: píxeles nítidos (sin suavizar), el brillo, más saturación con un tono Frutiger (cielos
//!     cian, verdes vivos), 15 bits con un tramado suave, viñeta y grano mínimos, y el desenfoque al abrir los ojos.
//! Con resolución dinámica: si el cuadro tarda (celulares viejos) baja las líneas hasta el 60%.
use crate::juego::Juego;
use glow::HasContext;
use jxmotor::gl2::Motor;

pub const LINEAS: i32 = 272;

const VS: &str = "attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";
const CABEZA: &str = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n\
varying vec2 uv; uniform vec2 res; uniform float t;\n\
float azar(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n\
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }\n";
/// el brillo (a baja resolución): lo claro desparramado en dos anillos de muestras
const FS_BRILLO: &str = "uniform sampler2D src;\n\
void main(){\n\
  vec2 px = 1.0 / res; vec3 b = vec3(0.0);\n\
  for (int i = 0; i < 10; i++) { float a = float(i) * 0.6283; vec2 o = vec2(cos(a), sin(a));\n\
    b += max(texture2D(src, uv + o * px * 2.5).rgb - 0.72, 0.0) + max(texture2D(src, uv + o * px * 6.0).rgb - 0.72, 0.0) * 0.8; }\n\
  gl_FragColor = vec4(b * 0.1, 1.0);\n\
}\n";
/// la pantalla: píxeles nítidos + brillo + saturación Frutiger + 15 bits tramados + viñeta, grano y desenfoque
const FS_FINAL: &str = "uniform sampler2D src; uniform sampler2D brillo; uniform float borroso; uniform float glitch; uniform float apagado;\n\
float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }\n\
void main(){\n\
  vec2 u2 = uv;\n\
  if (glitch > 0.001) {\n\
    float fr = floor(t * 14.0), banda = floor(uv.y * 30.0), g2 = glitch * glitch;\n\
    u2.x += (azar(vec2(banda, fr)) - 0.5) * 0.16 * g2 * step(1.0 - 0.7 * glitch, azar(vec2(banda * 3.1, fr + 7.0)));\n\
    u2.x += sin(uv.y * 40.0 + t * 25.0) * 0.003 * glitch;\n\
    u2.y += (azar(vec2(fr, 1.0)) - 0.5) * 0.04 * g2 * step(0.85, azar(vec2(fr, 5.0)));\n\
  }\n\
  if (apagado > 0.001) {\n\
    float a1 = clamp(apagado / 0.6, 0.0, 1.0), a2 = clamp((apagado - 0.6) / 0.4, 0.0, 1.0);\n\
    u2 = (u2 - 0.5) / vec2(mix(1.0, 0.002, a2), mix(1.0, 0.004, a1 * a1)) + 0.5;\n\
  }\n\
  float fuera = (u2.x < 0.0 || u2.x > 1.0 || u2.y < 0.0 || u2.y > 1.0) ? 1.0 : 0.0;\n\
  vec2 p = floor(u2 * res); vec2 q = (p + 0.5) / res;\n\
  vec3 c = texture2D(src, q).rgb;\n\
  if (glitch > 0.001) { float ca = 0.008 * glitch; c.r = texture2D(src, q + vec2(ca, 0.0)).r; c.b = texture2D(src, q - vec2(ca * 0.7, 0.0)).b; }\n\
  if (borroso > 0.01) { vec2 d = borroso * 6.0 / res; vec3 s = c;\n\
    for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; s += texture2D(src, uv + vec2(cos(a), sin(a)) * d).rgb + texture2D(src, uv + vec2(cos(a), sin(a)) * d * 2.0).rgb; }\n\
    c = mix(c, s / 17.0, clamp(borroso * 1.5, 0.0, 1.0)); }\n\
  c += texture2D(brillo, uv).rgb * 0.5;\n\
  float l = luma(c); c = mix(vec3(l), c, 1.16);\n\
  c *= mix(vec3(0.98, 1.0, 1.04), vec3(1.02, 1.01, 0.98), clamp(l * 1.2, 0.0, 1.0));\n\
  c = c * 0.95 + 0.02;\n\
  float d = bayer2(p * 0.5) * 0.25 + bayer2(p);\n\
  c = floor(clamp(c, 0.0, 1.0) * 31.0 + d * 0.85 + 0.075) / 31.0;\n\
  vec2 v = uv - 0.5; c *= 1.0 - dot(v, v) * 0.4;\n\
  c += (azar(p + fract(t) * 91.0) - 0.5) * 0.012;\n\
  if (glitch > 0.001) {\n\
    c = mix(c, vec3(azar(floor(uv * res) + fract(t) * 73.0)), glitch * glitch * 0.4);\n\
    c *= 1.0 - 0.3 * glitch * step(0.5, fract(gl_FragCoord.y * 0.25));\n\
    c = mix(c, c.gbr, 0.35 * glitch * step(0.9, azar(vec2(floor(uv.y * 12.0), floor(t * 8.0)))));\n\
  }\n\
  if (apagado > 0.001) { c = mix(c, vec3(1.0), clamp(apagado * 1.6, 0.0, 0.85)); c *= 1.0 - smoothstep(0.85, 1.0, apagado); }\n\
  c *= 1.0 - fuera;\n\
  gl_FragColor = vec4(c, 1.0);\n\
}\n";

struct Destino { fb: glow::Framebuffer, tex: glow::Texture }
struct Prog { p: glow::Program, u: std::collections::HashMap<&'static str, Option<glow::UniformLocation>> }

pub struct Filtro {
    escena: Destino, z: glow::Renderbuffer, brillo: Destino, vb: glow::Buffer,
    p_brillo: Prog, p_final: Prog, pub w: i32, pub h: i32,
    /// cómo quedaron las texturas del mapa (con píxeles duros)
    px: bool,
    /// la resolución dinámica: qué parte de las líneas se dibuja (baja si el cuadro tarda, sube si sobra tiempo)
    pub escala: f32, ajuste: f32,
    /// cuántos segundos seguidos fue muy lento (o muy rápido) y si había sombras al empezar
    lento: u32, rapido: u32, sombras_al_empezar: bool,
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
        let p_brillo = programa(gl, FS_BRILLO, &["src", "res"])?;
        let p_final = programa(gl, FS_FINAL, &["src", "brillo", "res", "t", "borroso", "glitch", "apagado"])?;
        let vb = gl.create_buffer()?; gl.bind_buffer(glow::ARRAY_BUFFER, Some(vb));
        let q: [f32; 12] = [-1.0, -1.0, 1.0, -1.0, 1.0, 1.0, -1.0, -1.0, 1.0, 1.0, -1.0, 1.0];
        gl.buffer_data_u8_slice(glow::ARRAY_BUFFER, std::slice::from_raw_parts(q.as_ptr() as *const u8, 48), glow::STATIC_DRAW);
        Ok(Filtro { escena: destino(gl)?, z: gl.create_renderbuffer()?, brillo: destino(gl)?, vb, p_brillo, p_final, w: 0, h: 0, px: false, escala: 1.0, ajuste: 0.0, lento: 0, rapido: 0, sombras_al_empezar: true })
    }
    /// el tamaño del búfer chico para una pantalla de sw x sh (las líneas por la escala dinámica, mismo aspecto)
    pub unsafe fn preparar(&mut self, gl: &glow::Context, sw: i32, sh: i32) -> (i32, i32) {
        let h = ((LINEAS as f32 * self.escala) as i32).min(sh).max(120); let w = ((sw as f32 / sh.max(1) as f32) * h as f32).round() as i32;
        if (w, h) != (self.w, self.h) {
            textura(gl, &self.escena, w, h, glow::NEAREST);
            gl.bind_renderbuffer(glow::RENDERBUFFER, Some(self.z)); gl.renderbuffer_storage(glow::RENDERBUFFER, glow::DEPTH_COMPONENT16, w, h);
            gl.bind_framebuffer(glow::FRAMEBUFFER, Some(self.escena.fb));
            gl.framebuffer_renderbuffer(glow::FRAMEBUFFER, glow::DEPTH_ATTACHMENT, glow::RENDERBUFFER, Some(self.z));
            textura(gl, &self.brillo, w, h, glow::LINEAR);
            self.w = w; self.h = h;
        }
        (w, h)
    }
    unsafe fn cuadrado(&self, gl: &glow::Context) {
        gl.bind_buffer(glow::ARRAY_BUFFER, Some(self.vb)); gl.enable_vertex_attrib_array(0); gl.vertex_attrib_pointer_f32(0, 2, glow::FLOAT, false, 8, 0);
        gl.draw_arrays(glow::TRIANGLES, 0, 6); gl.disable_vertex_attrib_array(0);
    }
    /// el brillo a baja resolución y después la pantalla
    pub unsafe fn aplicar(&mut self, gl: &glow::Context, salida: Option<glow::Framebuffer>, sw: i32, sh: i32, t: f32, borroso: f32, dist: (f32, f32)) {
        gl.disable(glow::DEPTH_TEST); gl.disable(glow::BLEND); gl.disable(glow::CULL_FACE); gl.depth_mask(false);
        gl.bind_framebuffer(glow::FRAMEBUFFER, Some(self.brillo.fb)); gl.viewport(0, 0, self.w, self.h);
        let u = &self.p_brillo.u; gl.use_program(Some(self.p_brillo.p));
        gl.active_texture(glow::TEXTURE0); gl.bind_texture(glow::TEXTURE_2D, Some(self.escena.tex));
        gl.uniform_1_i32(u["src"].as_ref(), 0); gl.uniform_2_f32(u["res"].as_ref(), self.w as f32, self.h as f32);
        self.cuadrado(gl);
        gl.bind_framebuffer(glow::FRAMEBUFFER, salida); gl.viewport(0, 0, sw, sh);
        let u = &self.p_final.u; gl.use_program(Some(self.p_final.p));
        gl.active_texture(glow::TEXTURE1); gl.bind_texture(glow::TEXTURE_2D, Some(self.brillo.tex));
        gl.active_texture(glow::TEXTURE0); gl.bind_texture(glow::TEXTURE_2D, Some(self.escena.tex));
        gl.uniform_1_i32(u["src"].as_ref(), 0); gl.uniform_1_i32(u["brillo"].as_ref(), 1);
        gl.uniform_2_f32(u["res"].as_ref(), self.w as f32, self.h as f32); gl.uniform_1_f32(u["t"].as_ref(), t % 1000.0);
        gl.uniform_1_f32(u["borroso"].as_ref(), borroso); gl.uniform_1_f32(u["glitch"].as_ref(), dist.0); gl.uniform_1_f32(u["apagado"].as_ref(), dist.1);
        self.cuadrado(gl);
        gl.active_texture(glow::TEXTURE0); gl.depth_mask(true); gl.enable(glow::DEPTH_TEST);
    }
}

/// un cuadro entero: las mallas que cambian, la escena a baja resolución (con la mano adentro), el filtro y el HUD nítido
pub unsafe fn dibujar_todo(m: &mut Motor, f: &mut Filtro, j: &Juego, salida: Option<glow::Framebuffer>, sw: i32, sh: i32, con_hud: bool) {
    let (wf, hf) = (sw as f32, sh as f32);
    for (mm, d) in j.vivas() { let _ = m.malla_rehacer(&mm, &d); }
    if !f.px { m.texturas_pixel(true); f.px = true; f.sombras_al_empezar = m.op.sombras; }
    // (resolución dinámica: cada 1 s mira lo que tardan los cuadros —medido con glFinish— y baja o sube un 10%)
    if j.t - f.ajuste > 1.0 && j.med.ms > 0.0 {
        f.ajuste = j.t;
        if j.med.ms > 20.0 && f.escala > 0.6 { f.escala = (f.escala - 0.1).max(0.6); } else if j.med.ms < 11.0 && f.escala < 1.0 { f.escala = (f.escala + 0.1).min(1.0); }
        // (si aun con la imagen al mínimo no llega, sin sombras —lo más caro— y las vuelve a prender cuando sobra tiempo)
        if f.escala <= 0.6 && j.med.ms > 26.0 { f.lento += 1; if f.lento >= 3 && m.op.sombras { m.op.sombras = false; f.lento = 0; } } else { f.lento = 0; }
        if !m.op.sombras && f.escala >= 1.0 && j.med.ms < 9.0 { f.rapido += 1; if f.rapido >= 5 { m.op.sombras = f.sombras_al_empezar; f.rapido = 0; } } else { f.rapido = 0; }
    }
    let (w, h) = f.preparar(&m.gl, sw, sh);
    // (el temblor del PS1: los vértices pegados a la grilla de 320 líneas; sin textura afín —el último 0—)
    m.ps1 = [1.0, w as f32 * 0.5, h as f32 * 0.5, 0.0];
    m.poner_cuadro(j.cuadro(w as f32, h as f32)); m.dibujar(Some(f.escena.fb), w, h);
    { let (t, v) = j.mano(w as f32, h as f32); if !v.is_empty() { m.ui(Some(f.escena.fb), w, h, t, &v); } }
    f.aplicar(&m.gl, salida, sw, sh, j.t, j.borroso(), j.distorsion());
    if con_hud { for (t, v) in j.hud(wf, hf) { if !v.is_empty() { m.ui(salida, sw, sh, t, &v); } } }
}
