//! Efectos de pantalla (reutilizable en cualquier juego sobre jxmotor/gl2): la escena 3D se dibuja a BAJA resolución
//! (240 líneas, como la PS1) en un búfer propio y se agranda a la pantalla con píxeles nítidos, con el look de los videos
//! dreamcore/VHS: colores de 15 bits con tramado, el color corrido de costado (VHS), alguna línea que salta, colores
//! lavados con tinte, grano y viñeta. El HUD va después, a resolución completa. Además dibuja muchos menos píxeles: en
//! un celular viejo es lo que más FPS da.
use crate::juego::Juego;
use glow::HasContext;
use jxmotor::gl2::Motor;

pub const LINEAS: i32 = 240;

const VS: &str = "attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";
const FS: &str = r#"
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 uv; uniform sampler2D src; uniform vec2 res; uniform float t; uniform float fuerza;
float azar(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float b2(vec2 p){ return mod(2.0 * p.x + 3.0 * p.y, 4.0); }
void main(){
  vec2 px = floor(uv * res);
  // VHS: de vez en cuando una franja de líneas se corre de costado
  float fila = floor(px.y / 3.0);
  float salto = azar(vec2(fila, floor(t * 12.0))) > 0.985 ? (azar(vec2(fila, t)) - 0.5) * 6.0 : 0.0;
  vec2 c = (px + vec2(salto, 0.0) + 0.5) / res;
  vec2 o = vec2(1.3 / res.x, 0.0);
  vec3 col = vec3(texture2D(src, c + o).r, texture2D(src, c).g, texture2D(src, c - o).b);   // el color corrido
  vec3 base = texture2D(src, uv).rgb;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, 0.58);                  // lavado
  col = (col - 0.5) * 1.08 + 0.5;
  col *= vec3(1.02, 0.97, 1.04);                  // tinte lavanda
  // tramado ordenado 4x4 y 5 bits por canal (PS1)
  vec2 m2 = mod(px, 2.0), m4 = mod(floor(px / 2.0), 2.0);
  float d = (4.0 * b2(m2) + b2(m4) + 0.5) / 16.0 - 0.5;
  col = floor(clamp(col, 0.0, 1.0) * 31.0 + 0.5 + d) / 31.0;
  col += (azar(px + fract(t) * 97.0) - 0.5) * 0.045;   // grano
  vec2 q = uv - 0.5; col *= 1.0 - dot(q, q) * 0.85;     // viñeta
  gl_FragColor = vec4(mix(base, col, fuerza), 1.0);
}
"#;

pub struct Filtro {
    fb: glow::Framebuffer, tex: glow::Texture, z: glow::Renderbuffer, prog: glow::Program, vb: glow::Buffer,
    u_res: Option<glow::UniformLocation>, u_t: Option<glow::UniformLocation>, u_f: Option<glow::UniformLocation>,
    pub w: i32, pub h: i32, pub activo: bool,
}

impl Filtro {
    pub unsafe fn nuevo(gl: &glow::Context) -> Result<Filtro, String> {
        let sh = |t, src: &str| -> Result<glow::Shader, String> {
            let s = gl.create_shader(t)?; gl.shader_source(s, src); gl.compile_shader(s);
            if !gl.get_shader_compile_status(s) { return Err(gl.get_shader_info_log(s)); } Ok(s)
        };
        let prog = gl.create_program()?; let (v, f) = (sh(glow::VERTEX_SHADER, VS)?, sh(glow::FRAGMENT_SHADER, FS)?);
        gl.attach_shader(prog, v); gl.attach_shader(prog, f); gl.bind_attrib_location(prog, 0, "p"); gl.link_program(prog);
        if !gl.get_program_link_status(prog) { return Err(gl.get_program_info_log(prog)); }
        let vb = gl.create_buffer()?; gl.bind_buffer(glow::ARRAY_BUFFER, Some(vb));
        let q: [f32; 12] = [-1.0, -1.0, 1.0, -1.0, 1.0, 1.0, -1.0, -1.0, 1.0, 1.0, -1.0, 1.0];
        gl.buffer_data_u8_slice(glow::ARRAY_BUFFER, std::slice::from_raw_parts(q.as_ptr() as *const u8, 48), glow::STATIC_DRAW);
        let (u_res, u_t, u_f) = (gl.get_uniform_location(prog, "res"), gl.get_uniform_location(prog, "t"), gl.get_uniform_location(prog, "fuerza"));
        Ok(Filtro { fb: gl.create_framebuffer()?, tex: gl.create_texture()?, z: gl.create_renderbuffer()?, prog, vb, u_res, u_t, u_f, w: 0, h: 0, activo: true })
    }
    /// el tamaño del búfer chico para una pantalla de sw x sh (240 líneas, mismo aspecto); lo rehace si cambió
    pub unsafe fn preparar(&mut self, gl: &glow::Context, sw: i32, sh: i32) -> (i32, i32) {
        let h = LINEAS.min(sh); let w = ((sw as f32 / sh.max(1) as f32) * h as f32).round() as i32;
        if (w, h) != (self.w, self.h) {
            gl.bind_texture(glow::TEXTURE_2D, Some(self.tex));
            gl.tex_image_2d(glow::TEXTURE_2D, 0, glow::RGBA as i32, w, h, 0, glow::RGBA, glow::UNSIGNED_BYTE, glow::PixelUnpackData::Slice(None));
            for (k, v) in [(glow::TEXTURE_MIN_FILTER, glow::NEAREST), (glow::TEXTURE_MAG_FILTER, glow::NEAREST), (glow::TEXTURE_WRAP_S, glow::CLAMP_TO_EDGE), (glow::TEXTURE_WRAP_T, glow::CLAMP_TO_EDGE)] {
                gl.tex_parameter_i32(glow::TEXTURE_2D, k, v as i32);
            }
            gl.bind_renderbuffer(glow::RENDERBUFFER, Some(self.z)); gl.renderbuffer_storage(glow::RENDERBUFFER, glow::DEPTH_COMPONENT16, w, h);
            gl.bind_framebuffer(glow::FRAMEBUFFER, Some(self.fb));
            gl.framebuffer_texture_2d(glow::FRAMEBUFFER, glow::COLOR_ATTACHMENT0, glow::TEXTURE_2D, Some(self.tex), 0);
            gl.framebuffer_renderbuffer(glow::FRAMEBUFFER, glow::DEPTH_ATTACHMENT, glow::RENDERBUFFER, Some(self.z));
            self.w = w; self.h = h;
        }
        (w, h)
    }
    /// el búfer chico agrandado a la pantalla con el look de los videos
    pub unsafe fn aplicar(&self, gl: &glow::Context, salida: Option<glow::Framebuffer>, sw: i32, sh: i32, t: f32) {
        gl.bind_framebuffer(glow::FRAMEBUFFER, salida); gl.viewport(0, 0, sw, sh);
        gl.disable(glow::DEPTH_TEST); gl.disable(glow::BLEND); gl.disable(glow::CULL_FACE); gl.depth_mask(false);
        gl.use_program(Some(self.prog));
        gl.active_texture(glow::TEXTURE0); gl.bind_texture(glow::TEXTURE_2D, Some(self.tex));
        gl.uniform_2_f32(self.u_res.as_ref(), self.w as f32, self.h as f32); gl.uniform_1_f32(self.u_t.as_ref(), t % 1000.0);
        gl.uniform_1_f32(self.u_f.as_ref(), if self.activo { 1.0 } else { 0.0 });
        gl.bind_buffer(glow::ARRAY_BUFFER, Some(self.vb)); gl.enable_vertex_attrib_array(0); gl.vertex_attrib_pointer_f32(0, 2, glow::FLOAT, false, 8, 0);
        gl.draw_arrays(glow::TRIANGLES, 0, 6);
        gl.disable_vertex_attrib_array(0); gl.depth_mask(true); gl.enable(glow::DEPTH_TEST);
    }
}

/// un cuadro entero: la escena (a baja resolución si el filtro está prendido), el filtro y el HUD a resolución completa
pub unsafe fn dibujar_todo(m: &mut Motor, f: &mut Filtro, j: &Juego, salida: Option<glow::Framebuffer>, sw: i32, sh: i32) {
    let (wf, hf) = (sw as f32, sh as f32);
    if f.activo {
        let (w, h) = f.preparar(&m.gl, sw, sh);
        m.poner_cuadro(j.cuadro(w as f32, h as f32));
        m.dibujar(Some(f.fb), w, h);
        f.aplicar(&m.gl, salida, sw, sh, j.t);
    } else {
        m.poner_cuadro(j.cuadro(wf, hf));
        m.dibujar(salida, sw, sh);
    }
    for (t, v) in j.hud(wf, hf) { m.ui(salida, sw, sh, t, &v); }
}
