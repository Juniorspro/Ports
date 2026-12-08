package com.jxmod.nativo;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioPlaybackCaptureConfiguration;
import android.media.AudioRecord;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.content.ContentValues;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.view.Surface;
import java.io.File;
import java.nio.ByteBuffer;
import java.util.ArrayList;

/**
 * Grabar la partida (grabar.js de la web) en el nativo: el video en H.264 desde una Surface del codificador —Rust copia ahí
 * cada cuadro de la pantalla con EGL, sin leerlo a la CPU: casi no cuesta— y el sonido del juego en AAC —Rust le pasa lo que
 * mezcló—, juntos en un MP4. Desde Android 10 va a la Galería (Movies/JXMod); antes, a la carpeta de la app
 * (Android/data/com.jxmod.nativo/files/Movies). Lo que sale de los codificadores lo escribe un hilo aparte.
 */
public class Grabar {
    private static MediaCodec video, audio;
    private static MediaMuxer mux;
    private static Surface sup;
    private static int tv = -1, ta = -1;
    private static boolean empezado;
    private static Thread hilo;
    private static volatile boolean seguir;
    private static Uri uri;
    private static ParcelFileDescriptor pfd;
    private static Activity act;
    private static String nombre, error;
    private static long muestras;
    private static int rate;
    private static final Object lock = new Object();
    /** lo que salió antes de que el muxer tuviera las dos pistas (se escribe al empezar) */
    private static final ArrayList<Object[]> pendientes = new ArrayList<Object[]>();

    /** empieza: la Surface donde van los cuadros (null si no se pudo: el motivo en error()) */
    public static synchronized Surface empezar(Activity a, int w, int h, int fps, int rateAudio) {
        soltar(); act = a; rate = rateAudio; muestras = 0; tv = -1; ta = -1; empezado = false; error = null; pendientes.clear(); synchronized (anillo) { esc = 0; lee = 0; }
        try {
            MediaFormat fv = MediaFormat.createVideoFormat("video/avc", w, h);
            fv.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
            fv.setInteger(MediaFormat.KEY_BIT_RATE, Math.max(2500000, Math.min(16000000, w * h * 8)));
            fv.setInteger(MediaFormat.KEY_FRAME_RATE, fps);
            fv.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1);
            video = MediaCodec.createEncoderByType("video/avc");
            video.configure(fv, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
            sup = video.createInputSurface();
            video.start();
            MediaFormat fa = MediaFormat.createAudioFormat("audio/mp4a-latm", rate, 2);
            fa.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC);
            fa.setInteger(MediaFormat.KEY_BIT_RATE, 160000);
            fa.setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 65536);
            audio = MediaCodec.createEncoderByType("audio/mp4a-latm");
            audio.configure(fa, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
            audio.start();
            nombre = "JXMod_" + new java.text.SimpleDateFormat("yyyyMMdd_HHmmss", java.util.Locale.US).format(new java.util.Date()) + ".mp4";
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.Video.Media.DISPLAY_NAME, nombre);
                cv.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
                cv.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/JXMod");
                cv.put(MediaStore.Video.Media.IS_PENDING, 1);
                uri = a.getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, cv);
                pfd = a.getContentResolver().openFileDescriptor(uri, "w");
                mux = new MediaMuxer(pfd.getFileDescriptor(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
                nombre = "Galería → Movies/JXMod/" + nombre;
            } else {
                File d = a.getExternalFilesDir(Environment.DIRECTORY_MOVIES); if (d == null) d = a.getFilesDir(); d.mkdirs();
                File f = new File(d, nombre); mux = new MediaMuxer(f.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4); nombre = f.getAbsolutePath();
            }
            seguir = true;
            hilo = new Thread(new Runnable() { @Override public void run() { while (seguir) { drenar(video, true, false); drenar(audio, false, false); try { Thread.sleep(4); } catch (InterruptedException e) { return; } } } }, "jxmod-grabar");
            hilo.start();
            // (si suena YouTube o la radio, también su sonido: Android pide permiso para capturar lo que suena en la app)
            if (Medios.suenaAlgo()) pedirSonido(a);
            return sup;
        } catch (Throwable t) { error = String.valueOf(t); soltar(); return null; }
    }

    /** el sonido del juego: muestras estéreo intercaladas (16 bits) */
    public static void audio(short[] pcm, int n) {
        MediaCodec c = audio; if (c == null || n <= 0) return;
        try {
            int ofs = 0;
            while (ofs < n) {
                int i = c.dequeueInputBuffer(2000); if (i < 0) return;
                ByteBuffer b = c.getInputBuffer(i); b.clear();
                int k = Math.min(n - ofs, b.remaining() / 2);
                synchronized (anillo) { for (int j = 0; j < k; j++) { int v = pcm[ofs + j]; if (lee != esc) { v += anillo[lee]; lee = (lee + 1) % anillo.length; } b.putShort((short) Math.max(-32768, Math.min(32767, v))); } }
                long us = muestras * 1000000L / Math.max(1, rate);
                c.queueInputBuffer(i, 0, k * 2, us, 0);
                muestras += k / 2; ofs += k;
            }
        } catch (Throwable t) { }
    }

    /** lo que salió de un codificador, al muxer (o a la espera si todavía no tiene las dos pistas) */
    private static void drenar(MediaCodec c, boolean esVideo, boolean fin) {
        if (c == null) return;
        MediaCodec.BufferInfo bi = new MediaCodec.BufferInfo();
        for (int vueltas = 0; vueltas < (fin ? 400 : 64); vueltas++) {
            int i;
            try { i = c.dequeueOutputBuffer(bi, fin ? 10000 : 0); } catch (Throwable t) { return; }
            if (i == MediaCodec.INFO_TRY_AGAIN_LATER) { if (fin) continue; return; }
            if (i == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                synchronized (lock) {
                    if (esVideo) tv = mux.addTrack(c.getOutputFormat()); else ta = mux.addTrack(c.getOutputFormat());
                    if (tv >= 0 && ta >= 0 && !empezado) {
                        mux.start(); empezado = true;
                        for (Object[] p : pendientes) mux.writeSampleData((Boolean) p[0] ? tv : ta, (ByteBuffer) p[1], (MediaCodec.BufferInfo) p[2]);
                        pendientes.clear();
                    }
                }
                continue;
            }
            if (i < 0) continue;
            ByteBuffer b = c.getOutputBuffer(i);
            if ((bi.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) != 0) bi.size = 0;
            if (bi.size > 0 && b != null) {
                b.position(bi.offset); b.limit(bi.offset + bi.size);
                synchronized (lock) {
                    if (empezado) mux.writeSampleData(esVideo ? tv : ta, b, bi);
                    else if (pendientes.size() < 600) {
                        ByteBuffer copia = ByteBuffer.allocate(bi.size); copia.put(b); copia.flip();
                        MediaCodec.BufferInfo b2 = new MediaCodec.BufferInfo(); b2.set(0, bi.size, bi.presentationTimeUs, bi.flags);
                        pendientes.add(new Object[] { esVideo, copia, b2 });
                    }
                }
            }
            c.releaseOutputBuffer(i, false);
            if ((bi.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) return;
        }
    }

    /** termina y guarda: dónde quedó (o el error, empezando con «!») */
    public static synchronized String terminar() {
        seguir = false; pararCaptura();
        try { if (hilo != null) hilo.join(1500); } catch (InterruptedException e) { }
        String r;
        try {
            if (video != null) video.signalEndOfInputStream();
            if (audio != null) { int i = audio.dequeueInputBuffer(10000); if (i >= 0) audio.queueInputBuffer(i, 0, 0, muestras * 1000000L / Math.max(1, rate), MediaCodec.BUFFER_FLAG_END_OF_STREAM); }
            drenar(video, true, true); drenar(audio, false, true);
            if (empezado) { mux.stop(); r = nombre; } else r = "!no llegó ningún cuadro";
        } catch (Throwable t) { r = "!" + t; }
        if (uri != null && act != null) {
            try {
                if (r.startsWith("!")) act.getContentResolver().delete(uri, null, null);
                else { ContentValues cv = new ContentValues(); cv.put(MediaStore.Video.Media.IS_PENDING, 0); act.getContentResolver().update(uri, cv, null, null); }
            } catch (Throwable t) { }
        }
        soltar();
        return r;
    }

    /** el motivo de lo último que salió mal */
    public static String error() { return error == null ? "" : error; }

    private static void soltar() {
        seguir = false;
        try { if (video != null) { video.stop(); video.release(); } } catch (Throwable t) { }
        try { if (audio != null) { audio.stop(); audio.release(); } } catch (Throwable t) { }
        try { if (mux != null) mux.release(); } catch (Throwable t) { }
        try { if (sup != null) sup.release(); } catch (Throwable t) { }
        try { if (pfd != null) pfd.close(); } catch (Throwable t) { }
        video = null; audio = null; mux = null; sup = null; pfd = null; uri = null; hilo = null;
    }

    // ---------------- el sonido de YouTube y de la radio en el video ----------------
    // (suenan por el WebView y el reproductor de Android, no por la mezcla del juego —que sale como «juego» para no
    // capturarse dos veces—: desde Android 10, con el permiso de captura, se toma lo que suena en la app como «medios» y se suma)
    static final int PEDIDO_PROY = 7342;
    private static MediaProjection proy; private static AudioRecord cap; private static Thread hiloCap;
    private static final short[] anillo = new short[48000 * 2 * 2]; private static int esc = 0, lee = 0;
    static void pedirSonido(Activity a) {
        if (Build.VERSION.SDK_INT < 29 || proy != null) return;
        try {
            if (a.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED) a.requestPermissions(new String[] { android.Manifest.permission.RECORD_AUDIO }, 7343);
            MediaProjectionManager m = (MediaProjectionManager) a.getSystemService(Context.MEDIA_PROJECTION_SERVICE); a.startActivityForResult(m.createScreenCaptureIntent(), PEDIDO_PROY);
        } catch (Throwable t) { }
    }
    /** (Juego.onActivityResult) el permiso de captura: el servicio de primer plano toma la proyección (Android 14 lo exige) */
    static void llego(Activity a, int pedido, int res, Intent data) { if (pedido == PEDIDO_PROY && res == Activity.RESULT_OK && data != null && audio != null) Proyeccion.empezar(a, res, data); }
    static synchronized void conProyeccion(MediaProjection p) {
        proy = p; if (Build.VERSION.SDK_INT < 29 || audio == null) return;
        try {
            AudioPlaybackCaptureConfiguration c = new AudioPlaybackCaptureConfiguration.Builder(p).addMatchingUsage(AudioAttributes.USAGE_MEDIA).addMatchingUsage(AudioAttributes.USAGE_UNKNOWN).build();
            AudioFormat f = new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(rate).setChannelMask(AudioFormat.CHANNEL_IN_STEREO).build();
            int min = Math.max(AudioRecord.getMinBufferSize(rate, AudioFormat.CHANNEL_IN_STEREO, AudioFormat.ENCODING_PCM_16BIT), rate);
            final AudioRecord r = new AudioRecord.Builder().setAudioFormat(f).setBufferSizeInBytes(min * 2).setAudioPlaybackCaptureConfig(c).build();
            r.startRecording(); cap = r;
            hiloCap = new Thread(new Runnable() { @Override public void run() {
                short[] t = new short[2048];
                while (cap == r) { int n = r.read(t, 0, t.length); if (n <= 0) { try { Thread.sleep(5); } catch (InterruptedException e) { return; } continue; }
                    synchronized (anillo) { for (int i = 0; i < n; i++) { anillo[esc] = t[i]; esc = (esc + 1) % anillo.length; if (esc == lee) lee = (lee + 2) % anillo.length; } } }
            } });
            hiloCap.start();
        } catch (Throwable t) { pararCaptura(); }
    }
    private static synchronized void pararCaptura() {
        AudioRecord r = cap; cap = null; if (r != null) try { r.stop(); r.release(); } catch (Throwable t) { }
        MediaProjection p = proy; proy = null; if (p != null) try { p.stop(); } catch (Throwable t) { }
        if (act != null) Proyeccion.parar(act);
    }
}

