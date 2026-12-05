package com.jxmod.nativo;

import android.app.Activity;
import android.content.res.AssetFileDescriptor;
import android.graphics.SurfaceTexture;
import android.media.MediaPlayer;
import android.view.Surface;

/**
 * Los fondos en video del menú navideño (fondo_video.rs): un MediaPlayer en bucle y sin sonido que dibuja en un
 * SurfaceTexture sobre la textura externa del motor. Un solo video a la vez; Rust lo abre, trae cada cuadro desde el hilo de
 * GL (cuadro) y lo suelta. Con la app en segundo plano se pausa.
 */
public final class FondoVideo {
    private static SurfaceTexture st; private static Surface sup; private static MediaPlayer mp;
    private static volatile boolean nuevo, listo, preparado, pausado;
    private static final float[] mat = new float[16];

    /** (hilo de GL) reproduce `ruta` (de los assets) en bucle y sin sonido sobre la textura externa `tex` */
    public static synchronized boolean abrir(Activity a, int tex, String ruta) {
        cerrar();
        try {
            st = new SurfaceTexture(tex);
            st.setOnFrameAvailableListener(new SurfaceTexture.OnFrameAvailableListener() { @Override public void onFrameAvailable(SurfaceTexture x) { nuevo = true; } });
            sup = new Surface(st);
            mp = new MediaPlayer();
            AssetFileDescriptor fd = a.getAssets().openFd(ruta);
            mp.setDataSource(fd.getFileDescriptor(), fd.getStartOffset(), fd.getLength()); fd.close();
            mp.setSurface(sup); mp.setLooping(true); mp.setVolume(0f, 0f);
            final MediaPlayer este = mp;
            mp.setOnPreparedListener(new MediaPlayer.OnPreparedListener() { @Override public void onPrepared(MediaPlayer m) {
                synchronized (FondoVideo.class) { if (m != mp) return; preparado = true; if (!pausado) { try { m.start(); } catch (Throwable t) { } } } } });
            mp.setOnErrorListener(new MediaPlayer.OnErrorListener() { @Override public boolean onError(MediaPlayer m, int w, int e) { return true; } });
            mp.prepareAsync();
            return este != null;
        } catch (Throwable t) { cerrar(); return false; }
    }

    /** (hilo de GL, cada cuadro) trae el último cuadro a la textura: la matriz de la textura, o null si todavía no hay */
    public static float[] cuadro() {
        SurfaceTexture s; synchronized (FondoVideo.class) { s = st; } if (s == null) return null;
        if (nuevo) { nuevo = false; try { s.updateTexImage(); s.getTransformMatrix(mat); listo = true; } catch (Throwable t) { return null; } }
        return listo ? mat.clone() : null;
    }

    /** suelta el video */
    public static synchronized void cerrar() {
        if (mp != null) { try { mp.stop(); } catch (Throwable t) { } try { mp.release(); } catch (Throwable t) { } mp = null; }
        if (sup != null) { try { sup.release(); } catch (Throwable t) { } sup = null; }
        if (st != null) { try { st.release(); } catch (Throwable t) { } st = null; }
        nuevo = false; listo = false; preparado = false;
    }

    /** la app se fue a segundo plano (o volvió): el video se pausa (o sigue) */
    public static synchronized void pausar(boolean p) {
        pausado = p; if (mp == null || !preparado) return;
        try { if (p) mp.pause(); else mp.start(); } catch (Throwable t) { }
    }
}
