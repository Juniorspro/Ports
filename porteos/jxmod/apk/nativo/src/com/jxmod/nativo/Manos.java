package com.jxmod.nativo;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.graphics.ImageFormat;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CameraMetadata;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.media.Image;
import android.media.ImageReader;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.Range;
import android.util.Size;
import android.view.Surface;
import java.nio.ByteBuffer;
import java.util.Collections;

/**
 * Tus manos con la cámara en la nativa (manos_jx.js y ManosJX.java de la web): esta parte sólo abre la cámara (la de frente;
 * en el VR, la de atrás) con Camera2 a ~640×480 y deja el último cuadro (los planos Y, U y V) en búferes directos. El motor
 * de manos en Rust (JX Hand Engine, porteos/jxhand, adentro de libjxmod) lo toma con tomar(), lo procesa en su propio hilo
 * y lo suelta con soltar(); mientras lo tiene, los cuadros nuevos se saltean (no se copia de más). Se cierra cuando la app va
 * al fondo y se vuelve a abrir al volver (si estaba prendida).
 */
public class Manos {
    static final int PEDIR_CAMARA = 23;
    private static Activity act;
    private static HandlerThread hilo; private static Handler h;
    private static CameraDevice dev; private static CameraCaptureSession ses; private static ImageReader lector;
    private static volatile boolean quiere, trasera, adelante = true, ocupado, nuevo, pedido;
    private static volatile String estado = "apagado";
    private static int rotSensor = 270; private static boolean abiertaAtras;
    // el último cuadro: los planos y lo que hace falta para leerlos (ancho, alto, filas de Y y de UV, paso de UV, giro, de atrás)
    private static ByteBuffer by, bu, bv; private static final int[] info = new int[8]; private static long tNs;

    private static synchronized Handler hilo() {
        if (hilo == null) { hilo = new HandlerThread("jxmod-manos"); hilo.start(); h = new Handler(hilo.getLooper()); }
        return h;
    }
    private static boolean permiso(Activity a) { return Build.VERSION.SDK_INT < 23 || a.checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED; }

    /** prende la cámara (de atrás con `deAtras`); la primera vez pide el permiso. «ok», «permiso» o «sin cámara» */
    public static String prender(Activity a, boolean deAtras) {
        act = a;
        try { CameraManager cm = (CameraManager) a.getSystemService(Context.CAMERA_SERVICE); if (camara(cm, deAtras) == null) { estado = "sin cámara"; return estado; } } catch (Throwable t) { estado = "sin cámara"; return estado; }
        final boolean cambia = deAtras != trasera || dev == null;
        quiere = true; trasera = deAtras;
        if (!permiso(a)) {
            // (el cartel del permiso, una vez por cada vez que se prende; el juego vuelve a llamar hasta que se dé)
            estado = "permiso";
            if (!pedido) { pedido = true; a.runOnUiThread(new Runnable() { @Override public void run() { try { act.requestPermissions(new String[]{ Manifest.permission.CAMERA }, PEDIR_CAMARA); } catch (Throwable t) { estado = "sin permiso"; } } }); }
            return estado;
        }
        if (cambia) hilo().post(new Runnable() { @Override public void run() { cerrarCamara(); abrirCamara(); } });
        return "ok";
    }
    public static void apagar() { quiere = false; pedido = false; estado = "apagado"; if (h != null) h.post(new Runnable() { @Override public void run() { cerrarCamara(); } }); }
    public static String estado() { return estado; }
    public static void alPausar() { adelante = false; if (h != null) h.post(new Runnable() { @Override public void run() { cerrarCamara(); } }); }
    public static void alVolver() { adelante = true; if (quiere && act != null && permiso(act)) hilo().post(new Runnable() { @Override public void run() { abrirCamara(); } }); }

    /** el cuadro nuevo, si hay: queda tomado hasta soltar(). Devuelve {ancho, alto, fila Y, fila UV, paso UV, giro, de atrás,
     *  milisegundos} o null */
    public static synchronized int[] tomar() {
        if (!nuevo || by == null) return null;
        nuevo = false; ocupado = true;
        int[] r = info.clone(); r[7] = (int) ((tNs / 1000000L) & 0x7fffffffL); return r;
    }
    public static ByteBuffer y() { return by; }
    public static ByteBuffer u() { return bu; }
    public static ByteBuffer v() { return bv; }
    public static synchronized void soltar() { ocupado = false; }

    private static ByteBuffer copiar(ByteBuffer dst, ByteBuffer src) {
        int n = src.remaining();
        if (dst == null || dst.capacity() < n) dst = ByteBuffer.allocateDirect(n);
        dst.clear(); dst.put(src); dst.flip(); return dst;
    }
    private static void alLlegar(ImageReader r) {
        Image im;
        try { im = r.acquireLatestImage(); } catch (Throwable t) { return; }
        if (im == null) return;
        try {
            synchronized (Manos.class) {
                if (!ocupado) {
                    Image.Plane[] p = im.getPlanes();
                    by = copiar(by, p[0].getBuffer()); bu = copiar(bu, p[1].getBuffer()); bv = copiar(bv, p[2].getBuffer());
                    info[0] = im.getWidth(); info[1] = im.getHeight(); info[2] = p[0].getRowStride(); info[3] = p[1].getRowStride(); info[4] = p[1].getPixelStride();
                    info[5] = rotacion(); info[6] = abiertaAtras ? 1 : 0; tNs = im.getTimestamp(); nuevo = true;
                    if (!"viendo".equals(estado)) estado = "viendo";
                }
            }
        } catch (Throwable t) { estado = "error: " + t; } finally { im.close(); }
    }

    private static String camara(CameraManager cm, boolean deAtras) throws Exception {
        int quiero = deAtras ? CameraCharacteristics.LENS_FACING_BACK : CameraCharacteristics.LENS_FACING_FRONT;
        for (String id : cm.getCameraIdList()) { Integer l = cm.getCameraCharacteristics(id).get(CameraCharacteristics.LENS_FACING); if (l != null && l == quiero) return id; }
        return null;
    }
    private static void abrirCamara() {
        if (!quiere || !adelante || dev != null || lector != null || act == null) return;
        try {
            CameraManager cm = (CameraManager) act.getSystemService(Context.CAMERA_SERVICE);
            final boolean deAtras = trasera; String id = camara(cm, deAtras);
            if (id == null) { estado = "sin cámara"; return; }
            CameraCharacteristics ch = cm.getCameraCharacteristics(id);
            Integer so = ch.get(CameraCharacteristics.SENSOR_ORIENTATION); rotSensor = so == null ? (deAtras ? 90 : 270) : so; abiertaAtras = deAtras;
            StreamConfigurationMap mapa = ch.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
            Size t = tamano(mapa.getOutputSizes(ImageFormat.YUV_420_888));
            final Range<Integer> rango = rango(ch.get(CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES));
            lector = ImageReader.newInstance(t.getWidth(), t.getHeight(), ImageFormat.YUV_420_888, 2);
            lector.setOnImageAvailableListener(new ImageReader.OnImageAvailableListener() { @Override public void onImageAvailable(ImageReader r) { alLlegar(r); } }, h);
            estado = "abriendo";
            cm.openCamera(id, new CameraDevice.StateCallback() {
                @Override public void onOpened(CameraDevice d) {
                    if (!quiere || !adelante || lector == null) { d.close(); return; }
                    dev = d;
                    try {
                        d.createCaptureSession(Collections.singletonList(lector.getSurface()), new CameraCaptureSession.StateCallback() {
                            @Override public void onConfigured(CameraCaptureSession s) {
                                if (dev == null) { s.close(); return; }
                                ses = s;
                                try {
                                    CaptureRequest.Builder b = dev.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW);
                                    b.addTarget(lector.getSurface());
                                    b.set(CaptureRequest.CONTROL_MODE, CameraMetadata.CONTROL_MODE_AUTO);
                                    b.set(CaptureRequest.CONTROL_VIDEO_STABILIZATION_MODE, CameraMetadata.CONTROL_VIDEO_STABILIZATION_MODE_OFF);
                                    if (rango != null) b.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, rango);
                                    s.setRepeatingRequest(b.build(), null, h);
                                } catch (Throwable e) { estado = "error: " + e; }
                            }
                            @Override public void onConfigureFailed(CameraCaptureSession s) { estado = "error: la cámara no arrancó"; }
                        }, h);
                    } catch (Throwable e) { estado = "error: " + e; }
                }
                @Override public void onDisconnected(CameraDevice d) { d.close(); if (dev == d) dev = null; }
                @Override public void onError(CameraDevice d, int e) { d.close(); if (dev == d) dev = null; estado = "error: cámara " + e + " (¿otra app la usa?)"; }
            }, h);
        } catch (SecurityException e) { estado = "sin permiso"; } catch (Throwable e) { estado = "error: " + e; cerrarCamara(); }
    }
    private static void cerrarCamara() {
        try { if (ses != null) ses.close(); } catch (Throwable e) { }
        try { if (dev != null) dev.close(); } catch (Throwable e) { }
        try { if (lector != null) lector.close(); } catch (Throwable e) { }
        ses = null; dev = null; lector = null;
    }
    /** el tamaño más cercano a 640×480 (sobra para las manos y deja tiempo al juego) */
    private static Size tamano(Size[] ts) {
        Size mejor = ts[0]; double pm = 1e9;
        for (Size s : ts) {
            double p = Math.abs(Math.log((double) s.getWidth() * s.getHeight() / (640.0 * 480.0))) + 2 * Math.abs((double) s.getWidth() / s.getHeight() - 4.0 / 3.0) + (s.getHeight() < 360 ? 3 : 0);
            if (p < pm) { pm = p; mejor = s; }
        }
        return mejor;
    }
    /** hasta 30 cuadros por segundo, lo más parejo posible */
    private static Range<Integer> rango(Range<Integer>[] rs) {
        if (rs == null || rs.length == 0) return null;
        Range<Integer> m = null;
        for (Range<Integer> r : rs) { if (r.getUpper() > 30) continue; if (m == null || r.getUpper() > m.getUpper() || (r.getUpper().equals(m.getUpper()) && r.getLower() > m.getLower())) m = r; }
        return m;
    }
    /** cuánto girar el cuadro para que quede derecho con la pantalla (la de frente: sensor + pantalla; la de atrás: sensor − pantalla) */
    private static int rotacion() {
        int r = 0;
        try {
            switch (act.getWindowManager().getDefaultDisplay().getRotation()) { case Surface.ROTATION_90: r = 90; break; case Surface.ROTATION_180: r = 180; break; case Surface.ROTATION_270: r = 270; break; default: r = 0; }
        } catch (Throwable t) { }
        return abiertaAtras ? (rotSensor - r + 360) % 360 : (rotSensor + r) % 360;
    }
}
