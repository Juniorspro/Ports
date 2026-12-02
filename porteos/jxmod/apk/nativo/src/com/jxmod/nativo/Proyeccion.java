package com.jxmod.nativo;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.IBinder;

/**
 * El servicio de primer plano de la captura del sonido mientras se graba (Android 14 exige uno de tipo mediaProjection para
 * tomar la proyección): con el permiso que dio el usuario toma la proyección y se la pasa a Grabar, que captura lo que suena
 * en la app (YouTube, la radio). Se para al terminar de grabar.
 */
public class Proyeccion extends Service {
    private static int res; private static Intent datos;
    static void empezar(Activity a, int r, Intent d) {
        res = r; datos = d; Intent i = new Intent(a, Proyeccion.class);
        try { if (Build.VERSION.SDK_INT >= 26) a.startForegroundService(i); else a.startService(i); } catch (Throwable t) { }
    }
    static void parar(Context c) { try { c.stopService(new Intent(c, Proyeccion.class)); } catch (Throwable t) { } }
    @Override public int onStartCommand(Intent in, int flags, int id) {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) { nm.createNotificationChannel(new NotificationChannel("grabar", "Grabación", NotificationManager.IMPORTANCE_LOW)); b = new Notification.Builder(this, "grabar"); } else b = new Notification.Builder(this);
            Notification n = b.setContentTitle("JXMod está grabando la partida").setSmallIcon(android.R.drawable.presence_video_online).build();
            if (Build.VERSION.SDK_INT >= 29) startForeground(73, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION); else startForeground(73, n);
            MediaProjectionManager m = (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
            MediaProjection p = m.getMediaProjection(res, datos); datos = null;
            if (p != null) Grabar.conProyeccion(p); else stopSelf();
        } catch (Throwable t) { stopSelf(); }
        return START_NOT_STICKY;
    }
    @Override public IBinder onBind(Intent i) { return null; }
}
