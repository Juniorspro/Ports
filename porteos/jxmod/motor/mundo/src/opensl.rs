//! La salida del sonido en Android con OpenSL ES (libOpenSLES.so, Android 2.3 en adelante: también el Moto G1, que no
//! tiene AAudio), abierta en el momento: un reproductor de 16 bits mono a 22050 Hz con una cola de dos búferes que el
//! hilo de OpenSL rellena desde la mezcla (audio.rs).
use crate::audio::{Mezcla, HZ};
use std::ffi::c_void;
use std::sync::{Arc, Mutex};

type SLuint32 = u32; type SLresult = u32;
#[repr(C)] struct SLInterfaceID_ { _p: [u8; 16] }
type SLInterfaceID = *const SLInterfaceID_;
// (cada interfaz es un puntero a un puntero a su tabla de funciones)
type Itf<T> = *const *const T;
#[repr(C)] struct ObjectItf {
    realize: unsafe extern "C" fn(Itf<ObjectItf>, u32) -> SLresult, resume: *const c_void, get_state: *const c_void,
    get_interface: unsafe extern "C" fn(Itf<ObjectItf>, SLInterfaceID, *mut c_void) -> SLresult,
    register_callback: *const c_void, abort: *const c_void, destroy: unsafe extern "C" fn(Itf<ObjectItf>),
}
#[repr(C)] struct EngineItf {
    create_led: *const c_void, create_vibra: *const c_void,
    create_audio_player: unsafe extern "C" fn(Itf<EngineItf>, *mut Itf<ObjectItf>, *mut DataSource, *mut DataSink, u32, *const SLInterfaceID, *const u32) -> SLresult,
    create_audio_recorder: *const c_void, create_midi: *const c_void, create_listener: *const c_void, create_3d: *const c_void,
    create_output_mix: unsafe extern "C" fn(Itf<EngineItf>, *mut Itf<ObjectItf>, u32, *const SLInterfaceID, *const u32) -> SLresult,
}
#[repr(C)] struct PlayItf { set_play_state: unsafe extern "C" fn(Itf<PlayItf>, u32) -> SLresult }
#[repr(C)] struct BufferQueueItf {
    enqueue: unsafe extern "C" fn(Itf<BufferQueueItf>, *const c_void, u32) -> SLresult, clear: *const c_void, get_state: *const c_void,
    register_callback: unsafe extern "C" fn(Itf<BufferQueueItf>, unsafe extern "C" fn(Itf<BufferQueueItf>, *mut c_void), *mut c_void) -> SLresult,
}
#[repr(C)] struct LocBufferQueue { tipo: u32, n: u32 }
#[repr(C)] struct FormatPcm { tipo: u32, canales: u32, mhz: u32, bits: u32, contenedor: u32, mascara: u32, orden: u32 }
#[repr(C)] struct LocOutputMix { tipo: u32, mix: Itf<ObjectItf> }
#[repr(C)] struct DataSource { loc: *mut c_void, fmt: *mut c_void }
#[repr(C)] struct DataSink { loc: *mut c_void, fmt: *mut c_void }

const SL_DATALOCATOR_ANDROIDSIMPLEBUFFERQUEUE: u32 = 0x800007BD;
const SL_DATALOCATOR_OUTPUTMIX: u32 = 4;
const SL_DATAFORMAT_PCM: u32 = 2;
const SL_SPEAKER_FRONT_CENTER: u32 = 4;
const SL_BYTEORDER_LITTLEENDIAN: u32 = 2;
const SL_PLAYSTATE_PAUSED: u32 = 2;
const SL_PLAYSTATE_PLAYING: u32 = 3;
const CUADROS: usize = 1024;

struct Cola { bufs: [Vec<i16>; 2], k: usize, mezcla: Arc<Mutex<Mezcla>> }
unsafe extern "C" fn rellenar(bq: Itf<BufferQueueItf>, ctx: *mut c_void) {
    let c = &mut *(ctx as *mut Cola);
    let k = c.k; c.k ^= 1;
    if let Ok(mut m) = c.mezcla.lock() { m.llenar(&mut c.bufs[k]); } else { c.bufs[k].fill(0); }
    ((**bq).enqueue)(bq, c.bufs[k].as_ptr() as *const c_void, (CUADROS * 2) as u32);
}

/// la salida abierta (se pausa y se reanuda con la ventana; se cierra al soltarla)
pub struct Salida { motor: Itf<ObjectItf>, mix: Itf<ObjectItf>, jugador: Itf<ObjectItf>, play: Itf<PlayItf>, _cola: Box<Cola>, _lib: libloading::Library }
unsafe impl Send for Salida {}
impl Salida {
    pub fn abrir(mezcla: Arc<Mutex<Mezcla>>) -> Result<Salida, String> {
        unsafe {
            let lib = libloading::Library::new("libOpenSLES.so").map_err(|e| format!("libOpenSLES: {e}"))?;
            let crear: libloading::Symbol<unsafe extern "C" fn(*mut Itf<ObjectItf>, u32, *const c_void, u32, *const SLInterfaceID, *const u32) -> SLresult> = lib.get(b"slCreateEngine\0").map_err(|e| e.to_string())?;
            let iid = |n: &[u8]| -> Result<SLInterfaceID, String> { let p: libloading::Symbol<*const SLInterfaceID> = lib.get(n).map_err(|e| e.to_string())?; Ok(**p) };
            let (i_motor, i_cola, i_play) = (iid(b"SL_IID_ENGINE\0")?, iid(b"SL_IID_ANDROIDSIMPLEBUFFERQUEUE\0")?, iid(b"SL_IID_PLAY\0")?);
            let ok = |r: SLresult, q: &str| if r == 0 { Ok(()) } else { Err(format!("{q}: {r}")) };
            let mut motor: Itf<ObjectItf> = std::ptr::null();
            ok(crear(&mut motor, 0, std::ptr::null(), 0, std::ptr::null(), std::ptr::null()), "slCreateEngine")?;
            ok(((**motor).realize)(motor, 0), "realize motor")?;
            let mut eng: Itf<EngineItf> = std::ptr::null();
            ok(((**motor).get_interface)(motor, i_motor, &mut eng as *mut _ as *mut c_void), "engine")?;
            let mut mix: Itf<ObjectItf> = std::ptr::null();
            ok(((**eng).create_output_mix)(eng, &mut mix, 0, std::ptr::null(), std::ptr::null()), "output mix")?;
            ok(((**mix).realize)(mix, 0), "realize mix")?;
            let mut loc = LocBufferQueue { tipo: SL_DATALOCATOR_ANDROIDSIMPLEBUFFERQUEUE, n: 2 };
            let mut fmt = FormatPcm { tipo: SL_DATAFORMAT_PCM, canales: 1, mhz: HZ * 1000, bits: 16, contenedor: 16, mascara: SL_SPEAKER_FRONT_CENTER, orden: SL_BYTEORDER_LITTLEENDIAN };
            let mut src = DataSource { loc: &mut loc as *mut _ as *mut c_void, fmt: &mut fmt as *mut _ as *mut c_void };
            let mut lmix = LocOutputMix { tipo: SL_DATALOCATOR_OUTPUTMIX, mix };
            let mut snk = DataSink { loc: &mut lmix as *mut _ as *mut c_void, fmt: std::ptr::null_mut() };
            let ids = [i_cola]; let req = [1u32];
            let mut jugador: Itf<ObjectItf> = std::ptr::null();
            ok(((**eng).create_audio_player)(eng, &mut jugador, &mut src, &mut snk, 1, ids.as_ptr(), req.as_ptr()), "audio player")?;
            ok(((**jugador).realize)(jugador, 0), "realize player")?;
            let mut play: Itf<PlayItf> = std::ptr::null();
            ok(((**jugador).get_interface)(jugador, i_play, &mut play as *mut _ as *mut c_void), "play")?;
            let mut bq: Itf<BufferQueueItf> = std::ptr::null();
            ok(((**jugador).get_interface)(jugador, i_cola, &mut bq as *mut _ as *mut c_void), "buffer queue")?;
            let mut cola = Box::new(Cola { bufs: [vec![0; CUADROS], vec![0; CUADROS]], k: 0, mezcla });
            let ctx = &mut *cola as *mut Cola as *mut c_void;
            ok(((**bq).register_callback)(bq, rellenar, ctx), "callback")?;
            ok(((**play).set_play_state)(play, SL_PLAYSTATE_PLAYING), "play state")?;
            rellenar(bq, ctx); rellenar(bq, ctx);
            Ok(Salida { motor, mix, jugador, play, _cola: cola, _lib: lib })
        }
    }
    pub fn pausar(&self, si: bool) { unsafe { ((**self.play).set_play_state)(self.play, if si { SL_PLAYSTATE_PAUSED } else { SL_PLAYSTATE_PLAYING }); } }
}
impl Drop for Salida {
    fn drop(&mut self) { unsafe { ((**self.jugador).destroy)(self.jugador); ((**self.mix).destroy)(self.mix); ((**self.motor).destroy)(self.motor); } }
}
