package com.jxmod.nativo;

import android.app.Activity;
import android.content.Context;
import android.media.AudioAttributes;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import java.util.Locale;

/**
 * La voz de los JBuddys (jbuddy.rs): el TextToSpeech del celular, en español y con el tono y la velocidad de cada uno (más
 * agudo los tiernos y chiquitos). Se inicia solo la primera vez que alguien habla (en otro hilo, sin frenar el juego), cada
 * frase corta la anterior, sale por el canal de juego con el volumen que manda Rust, y se suelta al cerrar la app.
 * decir() devuelve 1 si la frase quedó en cola y 0 si no se puede (todavía iniciando, sin motor de voz, sin español o con
 * errores): ahí Rust hace su balbuceo propio. La voz es la genérica del sistema: sólo cambian el tono y la velocidad.
 */
public class Hablar {
    private static TextToSpeech tts;
    /** 0: sin iniciar · 1: iniciando · 2: lista · -1: no anda (sin motor, sin español o con errores) */
    private static volatile int estado;
    private static volatile int errores;
    private static HandlerThread hilo;
    private static Handler h;

    private static synchronized Handler hilo() {
        if (h == null) { hilo = new HandlerThread("jb-voz"); hilo.start(); h = new Handler(hilo.getLooper()); }
        return h;
    }

    private static void iniciar(final Activity a) {
        synchronized (Hablar.class) { if (estado != 0) return; estado = 1; }
        final Context c = a.getApplicationContext();
        a.runOnUiThread(new Runnable() { @Override public void run() {
            try {
                tts = new TextToSpeech(c, new TextToSpeech.OnInitListener() { @Override public void onInit(int st) {
                    final TextToSpeech t = tts;
                    if (st != TextToSpeech.SUCCESS || t == null) { estado = -1; return; }
                    try {
                        // (español rioplatense si el motor lo tiene; si no, cualquier español)
                        Locale[] cand = { new Locale("es", "AR"), new Locale("es", "419"), new Locale("es", "US"), new Locale("es", "ES"), new Locale("es") };
                        boolean ok = false;
                        for (Locale l : cand) { int r = t.setLanguage(l); if (r >= TextToSpeech.LANG_AVAILABLE) { ok = true; break; } }
                        if (!ok) { estado = -1; return; }
                        t.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                        t.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                            @Override public void onStart(String id) { }
                            @Override public void onDone(String id) { errores = 0; }
                            @Override public void onError(String id) { falla(); }
                            @Override public void onError(String id, int code) { falla(); }
                        });
                        estado = 2;
                    } catch (Throwable e) { estado = -1; }
                } });
            } catch (Throwable e) { estado = -1; }
        } });
    }

    private static void falla() { if (++errores >= 2) estado = -1; }

    /** 1: quedó en cola (cortando lo anterior) · 0: no se puede ahora (Rust balbucea) */
    public static int decir(Activity a, final String texto, final float tono, final float vel, final float vol) {
        if (texto == null || texto.length() == 0 || vol <= 0f) return 1;
        int e = estado;
        if (e == 0) { iniciar(a); return 0; }
        if (e != 2) return 0;
        hilo().post(new Runnable() { @Override public void run() {
            TextToSpeech t = tts; if (t == null || estado != 2) return;
            try {
                t.setPitch(Math.max(0.5f, Math.min(2f, tono)));
                t.setSpeechRate(Math.max(0.5f, Math.min(2f, vel)));
                Bundle p = new Bundle(); p.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, Math.max(0f, Math.min(1f, vol)));
                if (t.speak(texto, TextToSpeech.QUEUE_FLUSH, p, "jb" + System.nanoTime()) != TextToSpeech.SUCCESS) falla();
            } catch (Throwable x) { falla(); }
        } });
        return 1;
    }

    /** corta lo que esté diciendo (la voz apagada, la app en segundo plano) */
    public static void parar() {
        if (estado != 2) return;
        hilo().post(new Runnable() { @Override public void run() { try { TextToSpeech t = tts; if (t != null) t.stop(); } catch (Throwable x) { } } });
    }

    /** al cerrar la app: suelta el motor de voz y el hilo */
    public static synchronized void soltar() {
        try { if (tts != null) { tts.stop(); tts.shutdown(); } } catch (Throwable x) { }
        tts = null; estado = 0; errores = 0;
        if (hilo != null) { hilo.quitSafely(); hilo = null; h = null; }
    }
}
