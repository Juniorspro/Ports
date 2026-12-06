package com.jxmod.nativo;

import android.app.Activity;
import android.app.Presentation;
import android.content.Context;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.SurfaceTexture;
import android.view.Surface;
import android.graphics.Matrix;
import android.os.Build;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebViewClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.PopupWindow;
import java.io.ByteArrayInputStream;
import java.util.HashMap;

/**
 * La radio y la tele de la nativa (entidades.js y pantalla.js de la web). La radio: una emisora por internet (de Radio
 * Browser, por la tienda) con el reproductor de Android; Rust le pone el volumen de cada oído en cada cuadro —el lado, la
 * distancia y las paredes, como el sonido espacial—. La tele: el reproductor oficial de YouTube (el de la API de iframes)
 * en una ventanita sin tocar encima del juego, que Rust lleva a donde se ve la pantalla de la tele; su volumen sigue a la
 * distancia. Todo por número (el de la entidad o el del objeto).
 */
public class Medios {
    private static final HashMap<Integer, MediaPlayer> radios = new HashMap<Integer, MediaPlayer>();
    /** (Grabar) si suena algo de YouTube o la radio */
    static boolean suenaAlgo() { return !radios.isEmpty() || !webs.isEmpty(); }
    private static final HashMap<Integer, String> estado = new HashMap<Integer, String>();
    private static final HashMap<Integer, PopupWindow> teles = new HashMap<Integer, PopupWindow>();
    private static final HashMap<Integer, WebView> webs = new HashMap<Integer, WebView>();
    // (la tele dentro del mundo: la pantalla virtual de cada una —su salida es la textura— y la ventana del WebView en ella)
    private static final HashMap<Integer, VirtualDisplay> vds = new HashMap<Integer, VirtualDisplay>();
    private static final HashMap<Integer, Presentation> pres = new HashMap<Integer, Presentation>();
    private static final HashMap<Integer, String> testado = new HashMap<Integer, String>();
    /** el video de cada tele (para volver a ponerlo al volver a la app) y las que se cerraron al irse */
    private static final HashMap<Integer, String> vids = new HashMap<Integer, String>(), dormidas = new HashMap<Integer, String>();
    /** el último volumen de cada tele: se vuelve a poner cuando carga la página */
    private static final HashMap<Integer, Integer> vols = new HashMap<Integer, Integer>();

    // —— la radio ——
    /** suena la emisora `url` en la radio `id` (si ya sonaba otra, la cambia) */
    public static synchronized void radioPoner(int id, String url) {
        radioParar(id);
        try {
            final int k = id; MediaPlayer m = new MediaPlayer();
            m.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            m.setDataSource(url); m.setVolume(0f, 0f);
            m.setOnPreparedListener(new MediaPlayer.OnPreparedListener() { @Override public void onPrepared(MediaPlayer mp) { synchronized (Medios.class) { if (radios.get(k) == mp) { mp.start(); estado.put(k, "sonando"); } } } });
            m.setOnErrorListener(new MediaPlayer.OnErrorListener() { @Override public boolean onError(MediaPlayer mp, int a, int b) { synchronized (Medios.class) { if (radios.get(k) == mp) estado.put(k, "error"); } return true; } });
            radios.put(id, m); estado.put(id, "cargando"); m.prepareAsync();
        } catch (Throwable t) { estado.put(id, "error"); }
    }
    /** el volumen de cada oído (0..1) */
    public static synchronized void radioVol(int id, float l, float r) { MediaPlayer m = radios.get(id); if (m != null) try { m.setVolume(Math.max(0f, Math.min(1f, l)), Math.max(0f, Math.min(1f, r))); } catch (Throwable t) { } }
    public static synchronized void radioParar(int id) { MediaPlayer m = radios.remove(id); estado.remove(id); if (m != null) try { m.release(); } catch (Throwable t) { } }
    /** la app se fue a segundo plano: pausar las radios y las teles (al volver, siguen) */
    public static synchronized void pausar() {
        for (MediaPlayer m : radios.values()) try { if (m.isPlaying()) m.pause(); } catch (Throwable t) { }
        // (las teles se cierran del todo —pausar el reproductor no alcanzaba: seguía sonando con la app en el fondo— y al
        // volver se ponen de nuevo)
        dormidas.clear(); dormidas.putAll(vids);
        for (Integer id : new java.util.ArrayList<Integer>(teles.keySet())) teleCerrar(id);
    }
    public static synchronized void volver(final Activity a) {
        for (java.util.Map.Entry<Integer, MediaPlayer> e : radios.entrySet()) try { if ("sonando".equals(estado.get(e.getKey()))) e.getValue().start(); } catch (Throwable t) { }
        for (java.util.Map.Entry<Integer, String> e : dormidas.entrySet()) telePoner(a, e.getKey(), e.getValue());
        dormidas.clear();
    }
    /** «cargando», «sonando», «error» o "" */
    public static synchronized String radioEstado(int id) { String s = estado.get(id); return s == null ? "" : s; }

    /** si hay internet (para la música del menú por YouTube) */
    public static boolean hayRed(Activity a) {
        try { android.net.ConnectivityManager cm = (android.net.ConnectivityManager) a.getSystemService(android.content.Context.CONNECTIVITY_SERVICE); android.net.NetworkInfo n = cm.getActiveNetworkInfo(); return n != null && n.isConnected(); } catch (Throwable t) { return false; }
    }
    // —— la tele ——
    private static final String ORIGEN = "https://rezobox-tienda.holasoyjuniors365.workers.dev";
    private static String html(String vid) {
        return "<!doctype html><html><head><meta name=viewport content='width=device-width,initial-scale=1'><meta name=referrer content='strict-origin-when-cross-origin'><style>html,body,#p{margin:0;width:100%;height:100%;background:#000;overflow:hidden}</style></head><body><div id=p></div>"
            + "<script src='https://www.youtube.com/iframe_api'></script><script>var pl,vv=100;function onYouTubeIframeAPIReady(){pl=new YT.Player('p',{width:'100%',height:'100%',videoId:'" + vid.split(",")[0]
            + "',playerVars:{" + (vid.contains(",") ? "playlist:'" + vid.substring(vid.indexOf(',') + 1) + "',loop:1," : "") + "origin:'" + ORIGEN + "',widget_referrer:'" + ORIGEN + "/',autoplay:1,controls:0,playsinline:1,rel:0,modestbranding:1,iv_load_policy:3,fs:0,disablekb:1},events:{onReady:function(e){e.target.setVolume(vv);e.target.playVideo();},onStateChange:function(e){if(e.data===-1||e.data===1||e.data===3||e.data===5)e.target.setVolume(vv);if(e.data===0&&!e.target.getPlaylist())e.target.playVideo();},onError:function(e){e.target.nextVideo();}}});}"
            + "function vol(v){vv=v;if(pl&&pl.setVolume)pl.setVolume(v);}</script></body></html>";
    }
    /** pone el video `vid` (11 letras) en la tele `id` (escondida hasta que Rust diga dónde) */
    public static void telePoner(final Activity a, final int id, final String vid) {
        if (vid == null || !vid.matches("[A-Za-z0-9_-]{11}(,[A-Za-z0-9_-]{11}){0,199}")) return;
        a.runOnUiThread(new Runnable() { @Override public void run() {
            teleCerrar(id);
            try {
                // (dentro del mundo sólo las que se ven —una tele, una pantalla de video—; las escondidas —Mi música, la radio de
                // YouTube, la música de los emotes— siguen como antes, sin textura)
                final boolean enTex = teleEnTextura() && (id & 0x40000000) == 0 && id < 0x7fff0000;
                final boolean atras = enTex && teleDetras();
                // (dentro del mundo: el WebView en una pantalla virtual cuya salida es la textura de la tele —Android compone ahí
                // todo, también el video, que en los Android nuevos va en otra capa y dibujado a mano en la textura quedaba negro—;
                // si no se puede, como antes: dibujado a mano)
                VirtualDisplay vd = null; Presentation pr = null;
                if (enTex && !atras) try {
                    Surface s0; if (porImagen) s0 = teleLector(id); else synchronized (Medios.class) { s0 = sups.get(id); }
                    DisplayManager dm = (DisplayManager) a.getSystemService(Context.DISPLAY_SERVICE);
                    vd = dm.createVirtualDisplay("jxtele" + id, TW, TH, 160, s0, 0); pr = new Presentation(a, vd.getDisplay());
                    // (como las vistas de Flutter en pantalla virtual: ventana de presentación privada y sin tomar el foco del juego)
                    pr.getWindow().setFlags(android.view.WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, android.view.WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
                    pr.getWindow().setType(android.view.WindowManager.LayoutParams.TYPE_PRIVATE_PRESENTATION);
                } catch (Throwable t) { if (vd != null) try { vd.release(); } catch (Throwable t2) { } vd = null; pr = null; }
                WebView w = pr != null ? new WebView(pr.getContext()) : enTex && !atras ? new TeleVista(a) : new WebView(a); w.setBackgroundColor(Color.BLACK);
                if (enTex && w instanceof TeleVista) { synchronized (Medios.class) { ((TeleVista) w).sup = porImagen ? lectorSup(id) : sups.get(id); } }
                WebSettings s = w.getSettings(); s.setJavaScriptEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setDomStorageEnabled(true);
                w.setWebChromeClient(new WebChromeClient());
                // (escondida fuera de la pantalla pero de 256 px: YouTube no reproduce en reproductores de menos de 200 px)
                // (desde una página nuestra de verdad: YouTube ya no deja ver insertados sin el origen —error 153—)
                // (la página del reproductor está en nuestro servidor —/api/tv—: con origen y referrer de verdad YouTube deja ver el
                // video; armada adentro de la app daba el error 153. «video@desde-hasta»: un tramo en bucle)
                // (como la web, que en el celu sí anda: una página nuestra servida desde la app en https://appassets.androidplatform.net
                // —el mismo origen que la APK web— con el reproductor de youtube-nocookie, su origen y el referrer
                // strict-origin-when-cross-origin; si YouTube igual da error de configuración —5, 152, 153—, la de nuestro
                // servidor —/api/tv—; y si el servidor falla, la de antes, armada acá)
                int seg = vid.indexOf('@'); String v1 = (seg > 0 ? vid.substring(0, seg) : vid);
                String q = seg > 0 ? v1 + "&a=" + vid.substring(seg + 1).replace("-", "&b=") : vid;
                String vv = v1.split(",")[0], lista = v1.contains(",") ? v1.substring(v1.indexOf(',') + 1) : "";
                String loc = "https://" + HOST + "/tv.html?v=" + vv + (lista.isEmpty() ? "" : "&l=" + lista)
                    + (seg > 0 ? "&a=" + vid.substring(seg + 1).replace("-", "&b=") : "") + (atras ? "&d=1" : "") + "&f=" + android.net.Uri.encode(ORIGEN + "/api/tv?v=" + q);
                final String v0 = vid;
                synchronized (Medios.class) { testado.put(id, "cargando"); }
                w.addJavascriptInterface(new Puente(id), "JX");
                w.setWebViewClient(new WebViewClient() {
                    boolean cayo = false;
                    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                        android.net.Uri u = req.getUrl();
                        if (u != null && HOST.equals(u.getHost()) && "/tv.html".equals(u.getPath())) {
                            try { return new WebResourceResponse("text/html", "utf-8", new ByteArrayInputStream(TV_HTML.getBytes("UTF-8"))); } catch (Throwable t) { }
                        }
                        return null;
                    }
                    @Override public void onPageFinished(WebView v, String url) { Integer vo = vols.get(id); if (vo != null) try { v.evaluateJavascript("try{vol(" + vo + ")}catch(e){}", null); } catch (Throwable t) { } }
                    @Override public void onReceivedHttpError(WebView v, WebResourceRequest req, WebResourceResponse res) {
                        if (!cayo && req.isForMainFrame() && res.getStatusCode() >= 400) { cayo = true; v.loadDataWithBaseURL(ORIGEN + "/", html(v0), "text/html", "utf-8", null); }
                    }
                });
                w.loadUrl(loc);
                // (desde Android 10 el reproductor tiene un tamaño fijo —16:9— y se deforma con una matriz hasta las 4 esquinas de la
                // pantalla en perspectiva: queda pegado a la tele aunque se mire de costado; antes, un rectángulo derecho)
                View cont = w;
                boolean fijo = Build.VERSION.SDK_INT >= 29;
                if (fijo) { FrameLayout f = new FrameLayout(a); f.addView(w, new FrameLayout.LayoutParams(TW, TH)); cont = f; }
                // (escondida: con el tamaño fijo, una ventanita de 1 píxel en la esquina —el reproductor sigue de 640×360 y la
                // ventana se ve, así el video no se frena—; sin él, afuera de la pantalla y de 256 px, como antes)
                // (dentro del mundo: la ventana de su tamaño, transparente y sin tocar, en la esquina —el WebView no se dibuja ahí—)
                if (atras) {
                    boolean ok = false; FrameLayout f = new FrameLayout(a); f.setBackgroundColor(Color.BLACK); String porque = "";
                    try {
                        f.addView(w, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                        android.view.WindowManager.LayoutParams lp = new android.view.WindowManager.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT,
                            android.view.WindowManager.LayoutParams.TYPE_APPLICATION_MEDIA, android.view.WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | android.view.WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | android.view.WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS | android.view.WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | android.view.WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED
                            | android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN, android.graphics.PixelFormat.OPAQUE);
                        lp.token = a.getWindow().getDecorView().getWindowToken(); lp.gravity = Gravity.TOP | Gravity.LEFT; lp.setTitle("jxtele");
                        if (Build.VERSION.SDK_INT >= 28) lp.layoutInDisplayCutoutMode = android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                        if (lp.token != null) { a.getWindowManager().addView(f, lp); ok = true; } else porque = "sin token";
                    } catch (Throwable t) { porque = t.getClass().getSimpleName(); }
                    if (ok) { detrasV.put(id, f); webs.put(id, w); vids.put(id, v0); return; }
                    // (si Android no deja agregar la ventana así: la misma, como ventanita emergente de tipo «media» —detrás de la del juego—)
                    if (Build.VERSION.SDK_INT >= 23) try {
                        ViewGroup g0 = (ViewGroup) f.getParent(); if (g0 != null) g0.removeView(f);
                        PopupWindow p = new PopupWindow(f, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT, false);
                        p.setTouchable(false); p.setFocusable(false); p.setClippingEnabled(false);
                        p.setWindowLayoutType(android.view.WindowManager.LayoutParams.TYPE_APPLICATION_MEDIA);
                        p.showAtLocation(a.getWindow().getDecorView(), Gravity.TOP | Gravity.LEFT, 0, 0);
                        detrasV.put(id, f); teles.put(id, p); webs.put(id, w); vids.put(id, v0); return;
                    } catch (Throwable t) { porque += " / " + t.getClass().getSimpleName(); }
                    try { w.destroy(); } catch (Throwable t) { } ventanaAlfa = false; synchronized (Medios.class) { testado.put(id, "error detras: " + porque); } return;
                }
                if (pr != null) {
                    boolean ok = false; try { pr.setContentView(w, new ViewGroup.LayoutParams(TW, TH)); pr.show(); ok = true; } catch (Throwable t) { }
                    if (ok) { vds.put(id, vd); pres.put(id, pr); webs.put(id, w); vids.put(id, v0); return; }
                    try { vd.release(); } catch (Throwable t) { } try { w.destroy(); } catch (Throwable t) { } lectorCerrar(id); return;
                }
                if (enTex) { FrameLayout f = new FrameLayout(a); f.addView(w, new FrameLayout.LayoutParams(TW, TH)); cont = f; }
                PopupWindow p = enTex ? new PopupWindow(cont, TW, TH, false) : new PopupWindow(cont, fijo ? 1 : 256, fijo ? 1 : 256, false); p.setTouchable(false); p.setFocusable(false); p.setClippingEnabled(false);
                View raiz = a.getWindow().getDecorView(); p.showAtLocation(raiz, Gravity.TOP | Gravity.LEFT, enTex || fijo ? 0 : -4000, enTex || fijo ? 0 : -4000);
                teles.put(id, p); webs.put(id, w); vids.put(id, v0);
            } catch (Throwable t) { }
        } });
    }
    private static final int TW = 640, TH = 360;
    // ---------------- la tele dentro del mundo por copia ----------------
    // La pantalla virtual (con el WebView y su video, compuestos por Android) dibuja en un ImageReader; cada cuadro se copia y
    // Rust lo sube como una textura común. Sin texturas externas de GL —que en algunos celulares quedaban blancas o grises—.
    public static volatile boolean porImagen = true;
    // ---------------- el video detrás del juego (como la web 3.9.14) ----------------
    // El reproductor va en una ventana detrás de la del juego (TYPE_APPLICATION_MEDIA, como el SurfaceView de antes) y dentro de su
    // página el iframe de YouTube se deforma con matrix3d hasta las 4 esquinas de la pantalla en perspectiva; el juego deja su
    // ventana transparente sólo donde la pantalla pasa la prueba de profundidad: lo que pasa por delante la tapa y el video es el
    // de verdad (compuesto por Android), sin copiar cuadros.
    public static volatile boolean ventanaAlfa = false;
    // (ya no se usa: el video detrás con el hueco llegaba tarde al girar; siempre dentro del mundo por copia)
    public static boolean teleDetras() { return false; }
    private static final HashMap<Integer, View> detrasV = new HashMap<Integer, View>();
    private static final HashMap<Integer, String> detrasU = new HashMap<Integer, String>();
    public static void telePorImagen(boolean on) { porImagen = on; }
    private static final HashMap<Integer, android.media.ImageReader> lectores = new HashMap<Integer, android.media.ImageReader>();
    private static final HashMap<Integer, byte[]> cuadros = new HashMap<Integer, byte[]>();
    private static final java.util.Set<Integer> cuadroNuevo = java.util.Collections.synchronizedSet(new java.util.HashSet<Integer>());
    private static android.os.HandlerThread hiloImg;
    private static synchronized Surface lectorSup(int id) { android.media.ImageReader r = lectores.get(id); return r == null ? null : r.getSurface(); }
    private static Surface teleLector(final int id) {
        synchronized (Medios.class) {
            android.media.ImageReader viejo = lectores.remove(id); if (viejo != null) try { viejo.close(); } catch (Throwable t) { }
            if (hiloImg == null) { hiloImg = new android.os.HandlerThread("jxtele"); hiloImg.start(); }
        }
        android.media.ImageReader r = android.media.ImageReader.newInstance(TW, TH, android.graphics.PixelFormat.RGBA_8888, 2);
        r.setOnImageAvailableListener(new android.media.ImageReader.OnImageAvailableListener() { @Override public void onImageAvailable(android.media.ImageReader rr) {
            android.media.Image im = null;
            try {
                im = rr.acquireLatestImage(); if (im == null) return;
                android.media.Image.Plane pl = im.getPlanes()[0]; java.nio.ByteBuffer b = pl.getBuffer(); int rs = pl.getRowStride(), fila = TW * 4;
                synchronized (cuadros) {
                    byte[] d = cuadros.get(id); if (d == null) { d = new byte[TW * TH * 4]; cuadros.put(id, d); }
                    if (rs == fila) { b.position(0); b.get(d, 0, TW * TH * 4); } else { for (int y = 0; y < TH; y++) { b.position(y * rs); b.get(d, y * fila, fila); } }
                }
                cuadroNuevo.add(id);
            } catch (Throwable t) { } finally { if (im != null) try { im.close(); } catch (Throwable t) { } }
        } }, new android.os.Handler(hiloImg.getLooper()));
        synchronized (Medios.class) { lectores.put(id, r); }
        return r.getSurface();
    }
    /** (hilo de GL) el último cuadro de la tele `id` (640×360 RGBA, de arriba abajo) si hay uno nuevo; si no, null */
    public static byte[] teleBytes(int id) {
        if (!cuadroNuevo.remove(id)) return null;
        synchronized (cuadros) { byte[] d = cuadros.get(id); return d == null ? null : d.clone(); }
    }
    private static void lectorCerrar(int id) {
        android.media.ImageReader r; synchronized (Medios.class) { r = lectores.remove(id); } cuadroNuevo.remove(id);
        synchronized (cuadros) { cuadros.remove(id); }
        if (r != null) try { r.close(); } catch (Throwable t) { }
    }
    // ---------------- la tele dentro del mundo (Android 8 o más nuevo) ----------------
    // El reproductor no va encima del juego (llegaba tarde al mover la cámara, sin perspectiva de verdad): el WebView se dibuja
    // en un SurfaceTexture —una textura de GL del juego— y Rust la pone en la pantalla de la tele, en el mundo 3D, como en la
    // web (allá con matrix3d): queda clavada, en perspectiva y tapada por lo que tenga delante. La ventana del WebView sigue
    // en la pantalla (si no, Chromium no lo dibuja) pero transparente y sin tocar: no se ve.
    private static final HashMap<Integer, SurfaceTexture> sts = new HashMap<Integer, SurfaceTexture>();
    private static final HashMap<Integer, Surface> sups = new HashMap<Integer, Surface>();
    private static final java.util.Set<Integer> nuevos = java.util.Collections.synchronizedSet(new java.util.HashSet<Integer>());
    public static boolean teleEnTextura() { return Build.VERSION.SDK_INT >= 26; }
    /** un WebView que en vez de dibujarse en la pantalla se dibuja en la superficie de la textura */
    static class TeleVista extends WebView {
        volatile Surface sup;
        TeleVista(Activity a) { super(a); }
        @Override public void draw(Canvas c) {
            Surface s = sup;
            if (s != null && s.isValid()) {
                try { Canvas h = s.lockHardwareCanvas(); try { h.drawColor(Color.BLACK); super.draw(h); } finally { s.unlockCanvasAndPost(h); } } catch (Throwable t) { }
            }
            postInvalidateOnAnimation();
        }
    }
    /** (hilo de GL) la textura `tex` de la tele `id`: su SurfaceTexture y la superficie donde se dibuja el WebView */
    public static synchronized boolean teleTextura(final Activity a, final int id, int tex) {
        try {
            SurfaceTexture viejo = sts.remove(id); Surface sv = sups.remove(id); if (viejo != null) viejo.release(); if (sv != null) sv.release();
            SurfaceTexture st = new SurfaceTexture(tex); st.setDefaultBufferSize(TW, TH);
            st.setOnFrameAvailableListener(new SurfaceTexture.OnFrameAvailableListener() { @Override public void onFrameAvailable(SurfaceTexture x) { nuevos.add(id); } });
            final Surface s = new Surface(st); sts.put(id, st); sups.put(id, s);
            a.runOnUiThread(new Runnable() { @Override public void run() { VirtualDisplay vd = vds.get(id); if (vd != null) { try { vd.setSurface(s); } catch (Throwable t) { } return; } WebView w = webs.get(id); if (w instanceof TeleVista) { ((TeleVista) w).sup = s; w.invalidate(); } } });
            return true;
        } catch (Throwable t) { return false; }
    }
    /** (hilo de GL, cada cuadro) trae el último cuadro del video a la textura; false si la textura ya no anda */
    public static boolean teleCuadro(int id) {
        SurfaceTexture st; synchronized (Medios.class) { st = sts.get(id); } if (st == null) return false;
        if (nuevos.remove(id)) { try { st.updateTexImage(); } catch (Throwable t) { return false; } }
        return true;
    }
    /** (hilo de GL) suelta la textura de la tele `id` */
    public static void teleTexSoltar(final Activity a, final int id) {
        final SurfaceTexture st; final Surface s; synchronized (Medios.class) { st = sts.remove(id); s = sups.remove(id); }
        if (st != null) try { st.release(); } catch (Throwable t) { }
        a.runOnUiThread(new Runnable() { @Override public void run() { VirtualDisplay vd = vds.get(id); if (vd != null) try { vd.setSurface(null); } catch (Throwable t) { } WebView w = webs.get(id); if (w instanceof TeleVista) ((TeleVista) w).sup = null; if (s != null) s.release(); } });
    }
    /** dónde se ve la pantalla de la tele (píxeles de la pantalla) y si se ve */
    public static void teleLugar(final Activity a, final int id, final int x, final int y, final int w, final int h, final boolean ve) {
        teleForma(a, id, x, y, w, h, ve, new float[] { 0, 0, w, 0, w, h, 0, h });
    }
    /** lo mismo con las 4 esquinas de la imagen (arriba a la izquierda, arriba a la derecha, abajo a la derecha, abajo a la
     * izquierda; relativas a x, y): el video en perspectiva */
    public static void teleForma(final Activity a, final int id, final int x, final int y, final int w, final int h, final boolean ve, final float[] q) {
        a.runOnUiThread(new Runnable() { @Override public void run() {
            View dv = detrasV.get(id);
            if (dv != null) {
                // (detrás: las esquinas, en píxeles de la ventana del reproductor, a la página —su matrix3d—; sin verse, la tapa negra)
                WebView v = webs.get(id); if (v == null) return;
                String js;
                if (ve && w > 8 && h > 8 && q != null && q.length == 8) {
                    int[] g = new int[2], m = new int[2]; try { a.getWindow().getDecorView().getLocationOnScreen(g); dv.getLocationOnScreen(m); } catch (Throwable t) { }
                    StringBuilder b = new StringBuilder("jxForma([");
                    for (int i = 0; i < 4; i++) { if (i > 0) b.append(','); b.append(Math.round((x + q[i * 2] + g[0] - m[0]) * 2f) / 2f).append(',').append(Math.round((y + q[i * 2 + 1] + g[1] - m[1]) * 2f) / 2f); }
                    js = b.append("])").toString();
                } else js = "jxForma(0)";
                if (js.equals(detrasU.get(id))) return; detrasU.put(id, js);
                try { v.evaluateJavascript("try{" + js + "}catch(e){}", null); } catch (Throwable t) { }
                return;
            }
            PopupWindow p = teles.get(id); if (p == null) return;
            if (webs.get(id) instanceof TeleVista) return;   // (dentro del mundo: la pone Rust)
            try {
                boolean fuera = x < -1000 || y < -1000;
                if (ve && !fuera && w > 8 && h > 8) {
                    WebView v = webs.get(id);
                    if (Build.VERSION.SDK_INT >= 29 && v != null && q != null && q.length == 8) {
                        // (el WebView no respeta la perspectiva de verdad —la tercera fila de la matriz—: el video se corría al
                        // mirarlo de costado. Va la mejor afín: centrada en las 4 esquinas, con los lados promediados)
                        float ax = ((q[2] - q[0]) + (q[4] - q[6])) / (2f * TW), ay = ((q[3] - q[1]) + (q[5] - q[7])) / (2f * TW);
                        float bx = ((q[6] - q[0]) + (q[4] - q[2])) / (2f * TH), by2 = ((q[7] - q[1]) + (q[5] - q[3])) / (2f * TH);
                        float cx = (q[0] + q[2] + q[4] + q[6]) / 4f, cy = (q[1] + q[3] + q[5] + q[7]) / 4f;
                        Matrix m = new Matrix(); m.setValues(new float[] { ax, bx, cx - ax * TW / 2f - bx * TH / 2f, ay, by2, cy - ay * TW / 2f - by2 * TH / 2f, 0, 0, 1 }); v.setAnimationMatrix(m);
                    }
                    p.update(x, y, w, h);
                } else if (Build.VERSION.SDK_INT >= 29) p.update(0, 0, 1, 1); else p.update(-4000, -4000, 256, 256);
            } catch (Throwable t) { }
        } });
    }
    /** lo último que contó el reproductor de la tele `id`: «cargando», «listo», «estado N» (1 reproduciendo, 3 cargando) o «error N» */
    public static synchronized String teleEstado(int id) { String s = testado.get(id); return s == null ? "" : s; }
    /** el puente de la página del reproductor (sólo deja contar cómo va) */
    static class Puente {
        final int id; Puente(int id) { this.id = id; }
        @JavascriptInterface public void estado(String s) { if (s != null && s.length() < 40) synchronized (Medios.class) { if (testado.containsKey(id)) testado.put(id, s); } }
    }
    static final String HOST = "appassets.androidplatform.net";
    /** la página del reproductor (como entidades.js de la web): youtube-nocookie con su API por mensajes */
    static final String TV_HTML = "<!doctype html><html><head><meta name=viewport content='width=device-width,initial-scale=1'>"
        + "<meta name=referrer content='strict-origin-when-cross-origin'><style>html,body{margin:0;width:100%;height:100%;background:#000;overflow:hidden}"
        + "iframe{border:0;width:100%;height:100%;display:block}</style></head><body><iframe id=f allow='autoplay; encrypted-media' referrerpolicy='strict-origin-when-cross-origin'></iframe><script>"
        + "var q=new URLSearchParams(location.search),v=q.get('v')||'',L=q.get('l')||'',A=q.get('a'),B=q.get('b'),F=q.get('f'),f=document.getElementById('f'),vv=100,cayo=false;"
        + "if(!/^[A-Za-z0-9_-]{11}$/.test(v))v='';"
        + "var s='https://www.youtube-nocookie.com/embed/'+v+'?autoplay=1&enablejsapi=1&playsinline=1&controls=0&rel=0&modestbranding=1&iv_load_policy=3&origin='+encodeURIComponent(location.origin);"
        + "if(L&&/^[A-Za-z0-9_,-]+$/.test(L))s+='&playlist='+L+'&loop=1';else if(A!=null&&/^[0-9]+$/.test(A))s+='&start='+A+(B&&/^[0-9]+$/.test(B)?'&end='+B:'');"
        + "var D=q.get('d')=='1',tp=null;if(D){f.style.cssText='position:fixed;left:0;top:0;width:960px;height:540px;border:0;transform-origin:0 0';"
        + "tp=document.createElement('div');tp.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;background:#000;z-index:9';document.body.appendChild(tp)}"
        // (como pantMatriz de la web: la homografía del rectángulo del iframe a las 4 esquinas —arriba izq., arriba der., abajo der.,
        // abajo izq.—, un 4 % más grande por lado: si el juego va un cuadro adelante, el borde del hueco no muestra negro)
        + "function jxForma(a){if(!D)return;if(!a){tp.style.display='block';return}var r=devicePixelRatio||1,x=[],y=[],i;for(i=0;i<4;i++){x[i]=a[i*2]/r;y[i]=a[i*2+1]/r}"
        + "var d1=x[1]-x[2],d2=x[3]-x[2],d3=x[0]-x[1]+x[2]-x[3],e1=y[1]-y[2],e2=y[3]-y[2],e3=y[0]-y[1]+y[2]-y[3],g=0,h=0;"
        + "if(Math.abs(d3)>1e-6||Math.abs(e3)>1e-6){var dt=d1*e2-d2*e1;if(Math.abs(dt)<1e-9)return;g=(d3*e2-d2*e3)/dt;h=(d1*e3-d3*e1)/dt}"
        + "var A=x[1]-x[0]+g*x[1],B=x[3]-x[0]+h*x[3],C=x[0],P=y[1]-y[0]+g*y[1],E=y[3]-y[0]+h*y[3],F0=y[0],m=0.04,s=1+2*m,k=1-(g+h)*m;"
        + "C=(C-(A+B)*m)/k;F0=(F0-(P+E)*m)/k;A*=s/k;B*=s/k;P*=s/k;E*=s/k;g*=s/k;h*=s/k;"
        + "f.style.transform='matrix3d('+[A/960,P/960,0,g/960,B/540,E/540,0,h/540,0,0,1,0,C,F0,0,1].join(',')+')';tp.style.display='none'}"
        + "f.src=s;function cmd(n,a){try{f.contentWindow.postMessage(JSON.stringify({event:'command',func:n,args:a||[]}),'*')}catch(e){}}"
        + "function est(x){try{JX.estado(String(x))}catch(e){}}"
        + "function vol(x){vv=x;cmd('setVolume',[x])}function jxPausa(){cmd('pauseVideo')}function jxSigue(){cmd('playVideo')}"
        + "function oir(){try{f.contentWindow.postMessage(JSON.stringify({event:'listening',id:'jx'}),'*')}catch(e){}}"
        + "f.onload=function(){oir();cmd('setVolume',[vv]);cmd('playVideo');est('listo')};var k=0,iv=setInterval(function(){oir();if(++k>20)clearInterval(iv)},500);"
        + "addEventListener('message',function(ev){if(!/youtube/.test(ev.origin))return;var d;try{d=typeof ev.data=='string'?JSON.parse(ev.data):ev.data}catch(e){return}if(!d)return;"
        + "if(d.event=='onReady'){cmd('setVolume',[vv]);cmd('playVideo');est('listo')}"
        + "else if(d.event=='onError'){var c=+d.info;est('error '+c);if(!cayo&&F&&(c==5||c==152||c==153||c==2||c==150||c==101)){cayo=true;location.replace(F)}}"
        + "else{var st=d.event=='onStateChange'?d.info:(d.info&&d.info.playerState!=null?d.info.playerState:null);if(st!=null){est('estado '+st);"
        + "if(st==-1||st==1||st==3||st==5)cmd('setVolume',[vv]);if(st==0&&A!=null&&!L){cmd('seekTo',[+A,true]);cmd('playVideo')}if(st==5||st==-1){cmd('playVideo')}}}});"
        + "</script></body></html>";
    /** el volumen (0..100) */
    public static void teleVol(final Activity a, final int id, final int v) {
        a.runOnUiThread(new Runnable() { @Override public void run() { vols.put(id, Math.max(0, Math.min(100, v))); WebView w = webs.get(id); if (w != null) try { w.evaluateJavascript("vol(" + Math.max(0, Math.min(100, v)) + ")", null); } catch (Throwable t) { } } });
    }
    public static void teleParar(final Activity a, final int id) { a.runOnUiThread(new Runnable() { @Override public void run() { vids.remove(id); dormidas.remove(id); teleCerrar(id); } }); }
    private static void teleCerrar(int id) {
        PopupWindow p = teles.remove(id); WebView w = webs.remove(id); synchronized (Medios.class) { testado.remove(id); }
        View dv = detrasV.remove(id); detrasU.remove(id);
        if (dv != null && p == null) try { ((android.view.WindowManager) dv.getContext().getSystemService(Context.WINDOW_SERVICE)).removeViewImmediate(dv); } catch (Throwable t) { }
        Presentation pr = pres.remove(id); VirtualDisplay vd = vds.remove(id);
        try { if (p != null) p.dismiss(); } catch (Throwable t) { }
        try { if (w != null) { w.loadUrl("about:blank"); ViewGroup g = (ViewGroup) w.getParent(); if (g != null) g.removeView(w); w.destroy(); } } catch (Throwable t) { }
        try { if (pr != null) pr.dismiss(); } catch (Throwable t) { }
        try { if (vd != null) vd.release(); } catch (Throwable t) { }
        lectorCerrar(id);
    }
}
