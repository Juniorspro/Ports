package games.monkeyhand.mobile;

import android.content.Context;
import android.graphics.ImageFormat;
import android.graphics.Rect;
import android.hardware.camera2.CameraAccessException;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.CaptureResult;
import android.hardware.camera2.TotalCaptureResult;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.media.Image;
import android.media.ImageReader;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.os.Process;
import android.os.SystemClock;
import android.util.Range;
import android.util.Size;
import android.util.SizeF;
import com.jxapps.jxhand.Motor;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.util.Collections;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

/**
 * El rastreo de manos de MonkeyHand con el motor de JX Hand 3.0 en vez de MediaPipe. Para el juego se usa igual que antes
 * (mismos nombres, mismos avisos). Adentro: la cámara a 640×480 entrega cada cuadro directo al hilo del motor, sin pasarlo
 * antes a RGB ni copiarlo; si el motor está ocupado, el que sigue es siempre el más nuevo.
 *
 * Hilos: «MH Camera», los avisos de la cámara; «MH Landmarker», los cuadros y el motor (el único que lo toca); y el
 * principal, donde el juego recibe todo.
 */
public final class NativeHandTracker implements AutoCloseable {
    public interface Listener {
        void onFrame(Frame frame);
        void onStatus(String status);
    }

    /** lo que elige la persona en el menú del juego */
    public static final class TrackingConfig {
        public static final TrackingConfig DEFAULT = new TrackingConfig(2, true, false, false, false, false);
        public final int maxHands;
        public final boolean fastCamera, nightMode, frontCamera, torch, ultraWide;

        public TrackingConfig(int maxHands, boolean fastCamera, boolean nightMode, boolean frontCamera, boolean torch, boolean ultraWide) {
            if (maxHands != 1 && maxHands != 2) throw new IllegalArgumentException("maxHands must be 1 or 2");
            this.maxHands = maxHands; this.fastCamera = fastCamera; this.nightMode = nightMode; this.frontCamera = frontCamera;
            this.ultraWide = ultraWide && !frontCamera; this.torch = torch && !this.ultraWide;
        }
        private boolean igual(TrackingConfig o) {
            return maxHands == o.maxHands && fastCamera == o.fastCamera && nightMode == o.nightMode && frontCamera == o.frontCamera && torch == o.torch && ultraWide == o.ultraWide;
        }
    }

    /** las manos de un cuadro y de dónde salieron */
    public static final class Frame {
        public final long seq, captureNs, acquiredNs, preparedNs, inferStartNs, inferEndNs, offeredNs, framesRead, pendingReplaced;
        /** la mitad de la foto (cuándo estaba la mano donde se la ve); captureNs es cuando la cámara la empezó */
        public final long mitadNs;
        public final int width, height, aeLowerFps, aeUpperFps;
        /** por mano: 21 puntos en la imagen (0..1), en metros desde la muñeca, y la distancia de cada uno */
        public final float[][] image, world, lejos;
        /** el número de cada mano: no cambia mientras se la sigue, aunque se cruce con la otra o se tape un momento */
        public final int[] ids;
        public final double inferenceMs, copyMs, cameraFps;
        public final String delegate;
        public final TrackingConfig config;
        public final boolean frontCamera, torchActive, ultraWideAvailable, ultraWideActive, zoomRequestAccepted;
        public final float zoomRatio;

        private Frame(long seq, Run r, ManosJX m, TrackingConfig c, int w, int h, long foto, long mitad, long llego, long empezo, long termino) {
            this.seq = seq; width = w; height = h; captureNs = foto; mitadNs = mitad; acquiredNs = llego; preparedNs = empezo; inferStartNs = empezo; inferEndNs = termino;
            image = m.image; world = m.world; lejos = m.lejos; ids = m.ids; delegate = m.nombre();
            inferenceMs = (termino - empezo) * 1e-6; copyMs = (empezo - llego) * 1e-6; cameraFps = r.cps; framesRead = r.leidos; pendingReplaced = Math.max(0, r.sacadas - r.leidos);
            config = c; frontCamera = r.frente; torchActive = r.linterna; aeLowerFps = r.aeMin; aeUpperFps = r.aeMax;
            ultraWideAvailable = r.hayAngular; zoomRequestAccepted = r.zoomAceptado; zoomRatio = r.zoomTocado ? r.zoom : Float.NaN;
            ultraWideActive = ultraWideAvailable && Math.abs(zoomRatio - 0.5f) <= 0.001f;
            offeredNs = SystemClock.elapsedRealtimeNanos();
        }

        public double ageMsAt(long ns) { return captureNs <= 0 || ns < captureNs ? Double.NaN : (ns - captureNs) * 1e-6; }
    }

    /** una vez que se prende la cámara, hasta que se apaga o cambia de cámara */
    private static final class Run {
        final AtomicBoolean avisado = new AtomicBoolean();
        volatile TrackingConfig config;
        volatile boolean cancelado;
        CameraDevice camara; CameraCaptureSession sesion; ImageReader lector; CaptureRequest.Builder pedido;
        CameraCharacteristics datos; Size tamano;
        boolean frente, flash, hayAngular, relojReal, zoomTocado;
        int giroSensor;
        float foco;
        // lo que la cámara contestó del último cuadro (lo escribe el hilo de la cámara)
        volatile boolean linterna, zoomAceptado; volatile int aeMin, aeMax;
        volatile float zoom = 1;
        volatile long mediaFoto, sacadas; volatile double cps;
        long previa;
        // (sólo el hilo del motor)
        long leidos; int ultimoGiro = -1; boolean ultimoAngular;
    }

    private final Context app;
    private final Listener listener;
    private final CameraManager manager;
    private final Handler ui, hCamara, hMotor;
    private final HandlerThread tCamara, tMotor;
    private final AtomicReference<Object[]> ultimo = new AtomicReference<>();
    private final AtomicBoolean enviado = new AtomicBoolean();
    private volatile Run actual;
    private volatile int pantalla;
    private TrackingConfig config = TrackingConfig.DEFAULT;
    private boolean cerrado;
    private long epoca;
    /** el motor y cuántos cuadros dio (sólo el hilo del motor) */
    private ManosJX manos;
    private long cuenta;

    public NativeHandTracker(Context context, Listener listener) {
        app = context.getApplicationContext(); this.listener = listener;
        manager = (CameraManager) app.getSystemService(Context.CAMERA_SERVICE);
        // (asíncrono: que un cambio en el menú no haga esperar a las manos hasta el próximo refresco)
        ui = Build.VERSION.SDK_INT >= 28 ? Handler.createAsync(Looper.getMainLooper()) : new Handler(Looper.getMainLooper());
        tCamara = new HandlerThread("MH Camera"); tCamara.start(); hCamara = new Handler(tCamara.getLooper());
        tMotor = new HandlerThread("MH Landmarker", Process.THREAD_PRIORITY_URGENT_DISPLAY); tMotor.start(); hMotor = new Handler(tMotor.getLooper());
    }

    /** cómo está girado el teléfono (Surface.ROTATION_*) */
    public void setDisplayRotation(int rotacion) { pantalla = rotacion >= 1 && rotacion <= 3 ? rotacion * 90 : 0; }

    public void setConfig(TrackingConfig c) {
        if (c == null) throw new NullPointerException("Tracking options");
        TrackingConfig antes = config; Run r = actual;
        if (antes.igual(c)) return;
        config = c;
        if (cerrado || r == null) return;
        if (antes.maxHands != c.maxHands || antes.frontCamera != c.frontCamera) {
            // otra cámara: se abre de nuevo (el motor queda: cargarlo otra vez tarda)
            actual = null; ultimo.set(null); soltar(r); start();
            return;
        }
        r.config = c;
        hCamara.post(() -> {
            if (!vivo(r) || r.sesion == null || r.pedido == null) return;
            try { pedir(r); } catch (CameraAccessException | RuntimeException e) { fallo(r); }
        });
    }

    public void start() {
        if (cerrado || actual != null) return;
        if (app.checkSelfPermission(android.Manifest.permission.CAMERA) != android.content.pm.PackageManager.PERMISSION_GRANTED) { listener.onStatus("denied"); return; }
        Run r = new Run(); r.config = config; epoca++; actual = r;
        listener.onStatus("starting");
        hMotor.post(() -> {
            if (!vivo(r)) return;
            try {
                if (manos == null) {
                    if (!Motor.cargar(null)) throw new IllegalStateException(Motor.errorCarga());
                    manos = new ManosJX(modelo("hand_detector"), modelo("hand_landmarks_detector"), modelo("hand_landmark_lite"));
                }
                manos.maximo(r.config.maxHands); manos.reiniciar();
                hCamara.post(() -> abrir(r));
            } catch (IOException | LinkageError | RuntimeException e) { fallo(r); }
        });
    }

    public void stop() {
        Run r = actual; actual = null; ultimo.set(null); epoca++;
        if (r == null) return;
        soltar(r); hMotor.post(this::soltarMotor);
        listener.onStatus("stopped");
    }

    @Override public void close() {
        if (cerrado) return;
        cerrado = true; stop();
        // (en orden: la cámara se cierra en su hilo y recién después el del motor cierra el lector)
        hCamara.post(() -> { tMotor.quitSafely(); tCamara.quitSafely(); });
    }

    private boolean vivo(Run r) { return !r.cancelado && actual == r; }

    private void soltarMotor() { ManosJX m = manos; manos = null; if (m != null) m.close(); }

    private void soltar(Run r) { r.cancelado = true; hCamara.post(() -> cerrarCamara(r)); }

    private void cerrarCamara(Run r) {
        if (r.sesion != null) { r.sesion.close(); r.sesion = null; }
        if (r.camara != null) { r.camara.close(); r.camara = null; }
        // (en el hilo del motor: así no se cierra mientras lee un cuadro suyo)
        ImageReader l = r.lector; r.lector = null;
        if (l != null) hMotor.post(l::close);
    }

    private void fallo(Run r) {
        ui.post(() -> {
            if (!vivo(r)) return;
            actual = null; ultimo.set(null); long e = ++epoca;
            soltar(r); hMotor.post(this::soltarMotor);
            hCamara.post(() -> ui.post(() -> { if (!cerrado && actual == null && epoca == e) listener.onStatus("unavailable"); }));
        });
    }

    private ByteBuffer modelo(String nombre) throws IOException {
        try (InputStream f = app.getAssets().open("modelos/" + nombre + ".tflite")) {
            ByteArrayOutputStream o = new ByteArrayOutputStream(1 << 20); byte[] b = new byte[1 << 16];
            for (int n; (n = f.read(b)) > 0; ) o.write(b, 0, n);
            ByteBuffer d = ByteBuffer.allocateDirect(o.size()); d.put(o.toByteArray()); d.rewind(); return d;
        }
    }

    // ---- la cámara ----

    private static final class Eleccion { String id; CameraCharacteristics datos; Size tamano; int lado; }

    private static Eleccion elegir(CameraManager m, boolean frente) throws CameraAccessException {
        Eleccion mejor = null; int puntos = -1, quiero = frente ? CameraCharacteristics.LENS_FACING_FRONT : CameraCharacteristics.LENS_FACING_BACK;
        for (String id : m.getCameraIdList()) {
            CameraCharacteristics c = m.getCameraCharacteristics(id); StreamConfigurationMap mapa = c.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP); Integer lado = c.get(CameraCharacteristics.LENS_FACING);
            Size t = mapa == null ? null : tamano(mapa.getOutputSizes(ImageFormat.YUV_420_888));
            if (t == null || lado == null) continue;
            int p = lado == quiero ? 2 : lado == CameraCharacteristics.LENS_FACING_EXTERNAL ? 0 : 1;
            if (p > puntos) { puntos = p; mejor = new Eleccion(); mejor.id = id; mejor.datos = c; mejor.tamano = t; mejor.lado = lado; }
        }
        return mejor;
    }

    /** el más parecido a 640×480: el motor recorta la mano de ahí, y con 320×240 (lo de antes) una mano lejos eran 20 píxeles */
    private static Size tamano(Size[] ts) {
        Size mejor = null; double pm = Double.POSITIVE_INFINITY;
        if (ts != null) for (Size s : ts) {
            int w = s.getWidth(), h = s.getHeight();
            if (w < 160 || h < 120 || w > 1920 || h > 1080 || (w & 1) != 0 || (h & 1) != 0) continue;
            double p = Math.abs(Math.log(w * h / (640.0 * 480.0))) + 2 * Math.abs(Math.log((double) w / h / (4.0 / 3.0))) + (h < 360 ? 3 : 0);
            if (p < pm) { pm = p; mejor = s; }
        }
        return mejor;
    }

    /**
     * la distancia focal sobre el lado largo de la imagen, con los datos de fábrica (0: no se sabe). La imagen sale del centro
     * del sensor, recortada a su forma. Es la de JX Hand (Camara.focoDe).
     */
    private static float focoDe(CameraCharacteristics c, Size t) {
        try {
            float[] mm = c.get(CameraCharacteristics.LENS_INFO_AVAILABLE_FOCAL_LENGTHS), k = c.get(CameraCharacteristics.LENS_INTRINSIC_CALIBRATION);
            SizeF fis = c.get(CameraCharacteristics.SENSOR_INFO_PHYSICAL_SIZE); Size todos = c.get(CameraCharacteristics.SENSOR_INFO_PIXEL_ARRAY_SIZE); Rect act = c.get(CameraCharacteristics.SENSOR_INFO_ACTIVE_ARRAY_SIZE);
            if (mm == null || mm.length == 0 || fis == null || todos == null || act == null) return 0;
            double ancho = Math.min(act.width(), act.height() * (double) t.getWidth() / t.getHeight()), f = mm[0] / fis.getWidth() * todos.getWidth() / ancho;
            // la calibración medida, si es creíble (algunas marcas la llenan con cualquier cosa)
            if (k != null && k.length >= 1 && Math.abs(Math.log(k[0] / ancho / f)) < 0.12) f = k[0] / ancho;
            return f > 0.3 && f < 3 ? (float) f : 0;
        } catch (RuntimeException e) { return 0; }
    }

    public static boolean hasUltraWide(Context context) {
        try {
            CameraManager m = (CameraManager) context.getSystemService(Context.CAMERA_SERVICE); Eleccion e = m == null ? null : elegir(m, false);
            return e != null && hayMedio(e);
        } catch (CameraAccessException | RuntimeException e) { return false; }
    }

    /** si la cámara de atrás deja pedir 0,5× (varias lentes en una sola cámara, Android 11 en adelante) */
    private static boolean hayMedio(Eleccion e) {
        if (Build.VERSION.SDK_INT < 30 || e.lado != CameraCharacteristics.LENS_FACING_BACK) return false;
        int[] sabe = e.datos.get(CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES); boolean varias = false;
        if (sabe != null) for (int x : sabe) varias |= x == CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES_LOGICAL_MULTI_CAMERA;
        Range<Float> z = e.datos.get(CameraCharacteristics.CONTROL_ZOOM_RATIO_RANGE);
        return varias && z != null && z.getLower() > 0 && z.getLower() <= 0.5f && z.getUpper() >= 1;
    }

    private void abrir(Run r) {
        if (!vivo(r)) return;
        try {
            Eleccion e = manager == null ? null : elegir(manager, r.config.frontCamera);
            if (e == null) throw new IllegalStateException("No readable camera");
            r.datos = e.datos; r.tamano = e.tamano; r.frente = e.lado == CameraCharacteristics.LENS_FACING_FRONT; r.hayAngular = hayMedio(e); r.foco = focoDe(e.datos, e.tamano);
            r.flash = Boolean.TRUE.equals(e.datos.get(CameraCharacteristics.FLASH_INFO_AVAILABLE));
            Integer giro = e.datos.get(CameraCharacteristics.SENSOR_ORIENTATION), reloj = e.datos.get(CameraCharacteristics.SENSOR_INFO_TIMESTAMP_SOURCE);
            r.giroSensor = giro == null ? 0 : giro; r.relojReal = reloj != null && reloj == CameraCharacteristics.SENSOR_INFO_TIMESTAMP_SOURCE_REALTIME;
            r.lector = ImageReader.newInstance(e.tamano.getWidth(), e.tamano.getHeight(), ImageFormat.YUV_420_888, 3);
            r.lector.setOnImageAvailableListener(l -> cuadro(r, l), hMotor);
            manager.openCamera(e.id, new CameraDevice.StateCallback() {
                @Override public void onOpened(CameraDevice d) { if (vivo(r)) { r.camara = d; sesion(r); } else d.close(); }
                @Override public void onDisconnected(CameraDevice d) { d.close(); fallo(r); }
                @Override public void onError(CameraDevice d, int error) { d.close(); fallo(r); }
            }, hCamara);
        } catch (SecurityException | CameraAccessException | IllegalStateException | IllegalArgumentException e) { fallo(r); }
    }

    private void sesion(Run r) {
        try {
            CaptureRequest.Builder b = r.camara.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW);
            b.addTarget(r.lector.getSurface());
            int[] af = r.datos.get(CameraCharacteristics.CONTROL_AF_AVAILABLE_MODES);
            if (af != null) for (int m : af) if (m == CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_VIDEO) b.set(CaptureRequest.CONTROL_AF_MODE, m);
            // la estabilización por software guarda cuadros para suavizar: agrega retraso y mueve la imagen
            b.set(CaptureRequest.CONTROL_VIDEO_STABILIZATION_MODE, CaptureRequest.CONTROL_VIDEO_STABILIZATION_MODE_OFF);
            r.pedido = b;
            r.camara.createCaptureSession(Collections.singletonList(r.lector.getSurface()), new CameraCaptureSession.StateCallback() {
                @Override public void onConfigured(CameraCaptureSession s) {
                    if (!vivo(r)) { s.close(); return; }
                    r.sesion = s;
                    try { pedir(r); } catch (CameraAccessException | RuntimeException e) { fallo(r); }
                }
                @Override public void onConfigureFailed(CameraCaptureSession s) { s.close(); fallo(r); }
            }, hCamara);
        } catch (CameraAccessException | RuntimeException e) { fallo(r); }
    }

    /** lo que se le pide a la cámara; si no acepta todo junto, se afloja de a poco: 30 cuadros, sin 0,5×, y lo mínimo */
    private void pedir(Run r) throws CameraAccessException {
        TrackingConfig c = r.config; boolean angular = c.ultraWide && r.hayAngular, luz = c.torch && r.flash && !r.frente && !angular;
        Range<Integer> fps = cuadrosPorSegundo(r, c.fastCamera && !c.nightMode);
        if (mandar(r, fps, angular, luz)) return;
        if (angular && (mandar(r, cuadrosPorSegundo(r, false), true, false) || mandar(r, fps, false, false))) return;
        if (!mandar(r, null, false, false)) throw new IllegalArgumentException("Camera request");
    }

    private boolean mandar(Run r, Range<Integer> fps, boolean angular, boolean luz) throws CameraAccessException {
        CaptureRequest.Builder b = r.pedido;
        try {
            b.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, fps);
            if (r.flash) b.set(CaptureRequest.FLASH_MODE, luz ? CaptureRequest.FLASH_MODE_TORCH : CaptureRequest.FLASH_MODE_OFF);
            if (angular) r.zoomTocado = true;
            if (Build.VERSION.SDK_INT >= 30 && r.zoomTocado) b.set(CaptureRequest.CONTROL_ZOOM_RATIO, angular ? 0.5f : 1f);
            r.sesion.setRepeatingRequest(b.build(), respuestas(r), hCamara);
        } catch (IllegalArgumentException e) { return false; }
        r.linterna = luz; r.zoomAceptado = angular; r.aeMin = fps == null ? 0 : fps.getLower(); r.aeMax = fps == null ? 0 : fps.getUpper();
        return true;
    }

    /** hasta 60 (rápida) o 30; con el mismo tope, rápida prefiere el piso más alto y de noche el más bajo (más luz) */
    private static Range<Integer> cuadrosPorSegundo(Run r, boolean rapida) {
        StreamConfigurationMap mapa = r.datos.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP); Range<Integer>[] hay = r.datos.get(CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES);
        if (mapa == null || hay == null) return null;
        long minimo = mapa.getOutputMinFrameDuration(ImageFormat.YUV_420_888, r.tamano); int tope = rapida ? 60 : 30;
        if (minimo > 0) tope = Math.min(tope, (int) Math.round(1e9 / minimo));
        Range<Integer> m = null;
        for (Range<Integer> x : hay) {
            int a = x.getLower(), b = x.getUpper();
            if (a < 1 || b > tope) continue;
            if (m == null || b > m.getUpper() || (b == m.getUpper() && (r.config.nightMode ? a <= m.getLower() : a >= m.getLower()))) m = x;
        }
        return m;
    }

    /** lo que la cámara dice de cada foto: cuánto duró, con qué zoom salió y a qué ritmo van */
    private CameraCaptureSession.CaptureCallback respuestas(Run r) {
        return new CameraCaptureSession.CaptureCallback() {
            @Override public void onCaptureCompleted(CameraCaptureSession s, CaptureRequest p, TotalCaptureResult c) {
                Long t = c.get(CaptureResult.SENSOR_TIMESTAMP), abierta = c.get(CaptureResult.SENSOR_EXPOSURE_TIME), barrido = c.get(CaptureResult.SENSOR_ROLLING_SHUTTER_SKEW);
                r.mediaFoto = Math.min(40_000_000L, ((abierta == null ? 0 : abierta) + (barrido == null ? 0 : barrido)) / 2);
                if (Build.VERSION.SDK_INT >= 30 && r.zoomTocado) { Float z = c.get(CaptureResult.CONTROL_ZOOM_RATIO); if (z != null && z > 0) r.zoom = z; }
                r.sacadas++;
                if (t == null) return;
                if (r.previa > 0 && t > r.previa) { double x = 1e9 / (t - r.previa); r.cps = r.cps == 0 ? x : r.cps * 0.9 + x * 0.1; }
                r.previa = t;
            }
        };
    }

    // ---- los cuadros ----

    /** cuándo se sacó la foto, en el reloj del juego (elapsedRealtime); 0 si no se puede saber */
    private static long enReloj(Run r, long t, long ahora) {
        if (t <= 0) return 0;
        if (r.relojReal) return t <= ahora ? t : 0;
        // las cámaras que no dicen qué reloj usan, casi siempre usan el de System.nanoTime: vale si da una demora posible
        long e = t + ahora - System.nanoTime();
        return e <= ahora - 3_000_000L && e >= ahora - 250_000_000L ? e : 0;
    }

    private void cuadro(Run r, ImageReader lector) {
        if (!vivo(r) || manos == null) return;
        try (Image im = lector.acquireLatestImage()) {
            if (im == null) return;
            long llego = SystemClock.elapsedRealtimeNanos(); TrackingConfig c = r.config; r.leidos++;
            // (adelante, la imagen va espejada: el giro del teléfono suma en vez de restar)
            int vista = pantalla, giro = (r.giroSensor + (r.frente ? vista : -vista) + 360) % 360, w = im.getWidth(), h = im.getHeight();
            if (giro != r.ultimoGiro || c.ultraWide != r.ultimoAngular) { r.ultimoGiro = giro; r.ultimoAngular = c.ultraWide; manos.reiniciar(); }
            Image.Plane[] p = im.getPlanes(); long t = im.getTimestamp(), empezo = SystemClock.elapsedRealtimeNanos();
            if (!manos.procesar(p[0].getBuffer(), p[1].getBuffer(), p[2].getBuffer(), w, h, p[0].getRowStride(), p[1].getRowStride(), p[1].getPixelStride(), giro, r.frente, t, r.foco * r.zoom)) return;
            long termino = SystemClock.elapsedRealtimeNanos(), foto = enReloj(r, t, llego); boolean parado = giro % 180 != 0;
            if (!vivo(r) || pantalla != vista) return;
            Frame f = new Frame(++cuenta, r, manos, c, parado ? h : w, parado ? w : h, foto, foto == 0 ? 0 : Math.min(llego, foto + r.mediaFoto), llego, empezo, termino);
            ultimo.set(new Object[]{r, f, vista}); entregar();
        } catch (LinkageError | RuntimeException e) { if (vivo(r)) fallo(r); }
    }

    private void entregar() {
        if (enviado.compareAndSet(false, true)) ui.post(() -> {
            Object[] x = ultimo.getAndSet(null); enviado.set(false);
            if (x != null) {
                Run r = (Run) x[0]; Frame f = (Frame) x[1];
                if (vivo(r) && (Integer) x[2] == pantalla && f.config.ultraWide == r.config.ultraWide) {
                    if (r.avisado.compareAndSet(false, true)) listener.onStatus("ready");
                    if (vivo(r)) listener.onFrame(f);
                }
            }
            if (ultimo.get() != null) entregar();
        });
    }
}
