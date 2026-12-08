package com.jxmod.nativo;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.BitmapFactory;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Un video (o una foto) del celular para Bugs y sugerencias: se elige con el selector de Android, se copia a la app y se sube
 * a la tienda de a partes de 1,5 MB (panel/media, como la web). Rust pregunta cómo va con estado():
 * «eligiendo», «listo|nombre|tamaño|mime», «grande», «subiendo|%», «subido|id|ancho|alto|segundos», «error|por qué» o "".
 */
public class Archivo {
    private static final int PEDIDO = 4242, PARTE = 1572864, MAX = 24 * 1048576;
    /** un modelo 3D (Tus props importados y los accesorios): hasta 120 MB entre todos los archivos elegidos */
    private static final int PEDIDO_MODELO = 4243; private static final long MAX_MODELO = 120L * 1048576;
    private static String estadoModelo = "", dirModelo = "";
    /** un addon de GMod (.gma o .zip, varios a la vez): hasta 3 GB entre todos */
    private static final int PEDIDO_ADDON = 4244; private static final long MAX_ADDON = 3L * 1073741824L;
    private static String estadoAddon = "", dirAddon = "";
    private static String estado = "", mime = "", nombre = "";
    private static File copia;
    private static int ancho, alto; private static double dur;

    public static synchronized String estado() { return estado; }
    /** «Tu logo» → Acceso directo (milogo.js): un ícono en la pantalla de inicio con tu logo que abre el juego (Android 8 o más
     * nuevo pregunta dónde ponerlo; Android 7 lo pone solo) */
    @SuppressWarnings("deprecation")
    public static boolean atajo(Activity a, String png, String nombre) {
        try {
            android.graphics.Bitmap b = BitmapFactory.decodeFile(png); if (b == null) return false;
            Intent abrir = a.getPackageManager().getLaunchIntentForPackage(a.getPackageName()); if (abrir == null) return false;
            abrir.setAction(Intent.ACTION_MAIN);
            if (android.os.Build.VERSION.SDK_INT >= 26) {
                android.content.pm.ShortcutManager sm = a.getSystemService(android.content.pm.ShortcutManager.class);
                if (sm == null || !sm.isRequestPinShortcutSupported()) return false;
                android.content.pm.ShortcutInfo si = new android.content.pm.ShortcutInfo.Builder(a, "jx_logo_" + (System.currentTimeMillis() / 1000)).setShortLabel(nombre)
                    .setIcon(android.graphics.drawable.Icon.createWithBitmap(b)).setIntent(abrir).build();
                return sm.requestPinShortcut(si, null);
            }
            Intent i = new Intent("com.android.launcher.action.INSTALL_SHORTCUT");
            i.putExtra(Intent.EXTRA_SHORTCUT_INTENT, abrir); i.putExtra(Intent.EXTRA_SHORTCUT_NAME, nombre); i.putExtra(Intent.EXTRA_SHORTCUT_ICON, b);
            a.sendBroadcast(i); return true;
        } catch (Throwable t) { return false; }
    }
    /** «Tu logo» (milogo.js): la foto elegida pasada a PNG de hasta 512 px en `dst` (Rust sólo lee PNG y WebP) */
    public static boolean png(String dst) {
        File f; synchronized (Archivo.class) { f = copia; }
        if (f == null) return false;
        try {
            BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeFile(f.getAbsolutePath(), o);
            int s = 1; while (Math.max(o.outWidth, o.outHeight) / (s * 2) >= 512) s *= 2;
            BitmapFactory.Options o2 = new BitmapFactory.Options(); o2.inSampleSize = s; android.graphics.Bitmap b = BitmapFactory.decodeFile(f.getAbsolutePath(), o2);
            if (b == null) return false;
            float k = Math.min(1f, 512f / Math.max(b.getWidth(), b.getHeight()));
            if (k < 1f) b = android.graphics.Bitmap.createScaledBitmap(b, Math.max(1, Math.round(b.getWidth() * k)), Math.max(1, Math.round(b.getHeight() * k)), true);
            OutputStream out = new FileOutputStream(dst); try { b.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, out); } finally { out.close(); }
            return true;
        } catch (Throwable t) { return false; }
    }
    private static synchronized void poner(String s) { estado = s; }
    public static synchronized void olvidar() { estado = ""; if (copia != null) copia.delete(); copia = null; }

    /** abre el selector de Android (videos y fotos) */
    public static void elegir(final Activity a) {
        poner("eligiendo");
        a.runOnUiThread(new Runnable() { @Override public void run() {
            try {
                Intent i = new Intent(Intent.ACTION_GET_CONTENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType("*/*");
                i.putExtra(Intent.EXTRA_MIME_TYPES, new String[] { "video/*", "image/*" });
                a.startActivityForResult(Intent.createChooser(i, "Elegí un video"), PEDIDO);
            } catch (Throwable t) { poner("error|no se pudo abrir el selector"); }
        } });
    }

    public static synchronized String modeloEstado() { return estadoModelo; }
    private static synchronized void ponerModelo(String s) { estadoModelo = s; }
    /** el selector de Android para un modelo (.glb, .gltf, .obj, .vrm o el .zip de Sketchfab; para un .gltf o un .obj, también
     * sus texturas y su .bin o .mtl: se pueden elegir varios); se copian en `dir` y Rust pregunta con modeloEstado():
     * «eligiendo», «modelo|ruta del principal», «error|por qué» o "" (se canceló) */
    public static void elegirModelo(final Activity a, final String dir) {
        synchronized (Archivo.class) { dirModelo = dir; estadoModelo = "eligiendo"; }
        a.runOnUiThread(new Runnable() { @Override public void run() {
            try {
                Intent i = new Intent(Intent.ACTION_GET_CONTENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType("*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                a.startActivityForResult(Intent.createChooser(i, "Elegí el modelo (.glb, .gltf, .obj o .zip)"), PEDIDO_MODELO);
            } catch (Throwable t) { ponerModelo("error|no se pudo abrir el selector"); }
        } });
    }
    private static String nombreDe(Activity a, Uri u) {
        String n = null;
        try { Cursor c = a.getContentResolver().query(u, null, null, null, null);
            if (c != null) { try { if (c.moveToFirst()) { int k = c.getColumnIndex(OpenableColumns.DISPLAY_NAME); if (k >= 0) n = c.getString(k); } } finally { c.close(); } } } catch (Throwable t) { }
        if (n == null) { n = u.getLastPathSegment(); if (n == null) n = "modelo"; int b = n.lastIndexOf('/'); if (b >= 0) n = n.substring(b + 1); }
        n = n.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim(); return n.isEmpty() ? "modelo" : n;
    }
    /** lo elegido para un modelo: se copia todo a la carpeta (vaciada antes) en otro hilo y se avisa cuál es el principal */
    private static void llegoModelo(final Activity a, int res, Intent data) {
        final java.util.ArrayList<Uri> us = new java.util.ArrayList<Uri>();
        if (res == Activity.RESULT_OK && data != null) {
            android.content.ClipData cd = data.getClipData();
            if (cd != null) { for (int k = 0; k < cd.getItemCount(); k++) { Uri x = cd.getItemAt(k).getUri(); if (x != null) us.add(x); } }
            else if (data.getData() != null) us.add(data.getData());
        }
        if (us.isEmpty()) { ponerModelo(""); return; }
        final String dir; synchronized (Archivo.class) { dir = dirModelo; estadoModelo = "copiando"; }
        new Thread(new Runnable() { @Override public void run() {
            try {
                File d = new File(dir); d.mkdirs(); File[] viejos = d.listFiles(); if (viejos != null) for (File f : viejos) if (f.isFile()) f.delete();
                long total = 0; String prin = null; int rango = 9;
                for (Uri u : us) {
                    String n = nombreDe(a, u); File f = new File(d, n);
                    InputStream in = a.getContentResolver().openInputStream(u); if (in == null) continue;
                    OutputStream out = new FileOutputStream(f);
                    try { byte[] b = new byte[65536]; int r; while ((r = in.read(b)) > 0) { total += r; if (total > MAX_MODELO) break; out.write(b, 0, r); } } finally { in.close(); out.close(); }
                    if (total > MAX_MODELO) { ponerModelo("error|pesa demasiado (más de 120 MB)"); return; }
                    String l = n.toLowerCase(); int k = l.endsWith(".glb") || l.endsWith(".gltf") || l.endsWith(".vrm") ? 0 : l.endsWith(".obj") ? 1 : l.endsWith(".zip") ? 2 : 9;
                    if (k < rango) { rango = k; prin = f.getAbsolutePath(); }
                }
                if (prin == null) { ponerModelo("error|elegí un .glb, .gltf, .obj o el .zip de Sketchfab"); return; }
                ponerModelo("modelo|" + prin);
            } catch (Throwable t) { ponerModelo("error|no se pudo leer el archivo"); }
        } }).start();
    }

    public static synchronized String addonEstado() { return estadoAddon; }
    private static synchronized void ponerAddon(String s) { estadoAddon = s; }
    /** el selector de Android para addons de GMod (.gma o el .zip de una carpeta de addon; se pueden elegir varios): se copian en
     * `dir` (vaciada antes) y Rust pregunta con addonEstado(): «eligiendo», «copiando|MB», «addon|ruta1\nruta2…», «error|por qué»
     * o "" (se canceló) */
    public static void elegirAddon(final Activity a, final String dir) {
        synchronized (Archivo.class) { dirAddon = dir; estadoAddon = "eligiendo"; }
        a.runOnUiThread(new Runnable() { @Override public void run() {
            try {
                Intent i = new Intent(Intent.ACTION_GET_CONTENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType("*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                a.startActivityForResult(Intent.createChooser(i, "Elegí el addon (.gma o .zip)"), PEDIDO_ADDON);
            } catch (Throwable t) { ponerAddon("error|no se pudo abrir el selector"); }
        } });
    }
    private static void llegoAddon(final Activity a, int res, Intent data) {
        final java.util.ArrayList<Uri> us = new java.util.ArrayList<Uri>();
        if (res == Activity.RESULT_OK && data != null) {
            android.content.ClipData cd = data.getClipData();
            if (cd != null) { for (int k = 0; k < cd.getItemCount(); k++) { Uri x = cd.getItemAt(k).getUri(); if (x != null) us.add(x); } }
            else if (data.getData() != null) us.add(data.getData());
        }
        if (us.isEmpty()) { ponerAddon(""); return; }
        final String dir; synchronized (Archivo.class) { dir = dirAddon; estadoAddon = "copiando|0"; }
        new Thread(new Runnable() { @Override public void run() {
            try {
                File d = new File(dir); d.mkdirs(); File[] viejos = d.listFiles(); if (viejos != null) for (File f : viejos) if (f.isFile()) f.delete();
                long total = 0; StringBuilder hechos = new StringBuilder();
                for (Uri u : us) {
                    String n = nombreDe(a, u); String l = n.toLowerCase();
                    if (!l.endsWith(".gma") && !l.endsWith(".zip") && !l.endsWith(".bin")) continue;
                    File f = new File(d, n);
                    InputStream in = a.getContentResolver().openInputStream(u); if (in == null) continue;
                    OutputStream out = new FileOutputStream(f);
                    try { byte[] b = new byte[262144]; int r; long ult = 0; while ((r = in.read(b)) > 0) { total += r; if (total > MAX_ADDON) break; out.write(b, 0, r); if (total - ult > 4194304) { ult = total; ponerAddon("copiando|" + (total / 1048576)); } } } finally { in.close(); out.close(); }
                    if (total > MAX_ADDON) { f.delete(); ponerAddon("error|pesa demasiado (más de 3 GB)"); return; }
                    if (hechos.length() > 0) hechos.append('\n'); hechos.append(f.getAbsolutePath());
                }
                if (hechos.length() == 0) { ponerAddon("error|elegí un .gma o un .zip de un addon"); return; }
                ponerAddon("addon|" + hechos);
            } catch (Throwable t) { ponerAddon("error|no se pudo leer el archivo"); }
        } }).start();
    }
    /** lo que eligió (Juego.onActivityResult): se copia en otro hilo */
    public static void llego(final Activity a, int pedido, int res, Intent data) {
        if (pedido == PEDIDO_MODELO) { llegoModelo(a, res, data); return; }
        if (pedido == PEDIDO_ADDON) { llegoAddon(a, res, data); return; }
        if (pedido != PEDIDO) return;
        final Uri u = (res == Activity.RESULT_OK && data != null) ? data.getData() : null;
        if (u == null) { poner(""); return; }
        new Thread(new Runnable() { @Override public void run() {
            try {
                String n = "archivo"; long tam = -1;
                Cursor c = a.getContentResolver().query(u, null, null, null, null);
                if (c != null) { try { if (c.moveToFirst()) { int k = c.getColumnIndex(OpenableColumns.DISPLAY_NAME); if (k >= 0) n = c.getString(k); int s = c.getColumnIndex(OpenableColumns.SIZE); if (s >= 0 && !c.isNull(s)) tam = c.getLong(s); } } finally { c.close(); } }
                String m = a.getContentResolver().getType(u); if (m == null) m = n.toLowerCase().endsWith(".mp4") ? "video/mp4" : "application/octet-stream";
                if (m.equals("video/3gpp") || m.equals("video/x-matroska")) m = "video/mp4";
                if (!m.matches("image/(jpeg|png|webp|gif)|video/(mp4|webm|quicktime)")) { poner("error|ese archivo no va (video MP4/WEBM o foto)"); return; }
                if (tam > MAX) { poner("grande"); return; }
                File f = new File(a.getCacheDir(), "bug_media"); long total = 0;
                InputStream in = a.getContentResolver().openInputStream(u); OutputStream out = new FileOutputStream(f);
                try { byte[] b = new byte[65536]; int r; while ((r = in.read(b)) > 0) { total += r; if (total > MAX) break; out.write(b, 0, r); } } finally { in.close(); out.close(); }
                if (total > MAX) { f.delete(); poner("grande"); return; }
                int w = 0, h = 0; double d = 0;
                if (m.startsWith("video/")) {
                    MediaMetadataRetriever r = new MediaMetadataRetriever();
                    try { r.setDataSource(f.getAbsolutePath()); w = num(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)); h = num(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)); d = num(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)) / 1000.0; } catch (Throwable t) { } finally { try { r.release(); } catch (Throwable t) { } }
                } else { BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeFile(f.getAbsolutePath(), o); w = o.outWidth; h = o.outHeight; }
                synchronized (Archivo.class) { copia = f; mime = m; nombre = n.replace('|', ' '); ancho = w; alto = h; dur = d; estado = "listo|" + nombre + "|" + total + "|" + m; }
            } catch (Throwable t) { poner("error|no se pudo leer el archivo"); }
        } }).start();
    }
    private static int num(String s) { try { return Integer.parseInt(s.trim()); } catch (Throwable t) { return 0; } }

    /** lo sube a `base` (…/panel/): de a partes, como la web */
    public static void subir(final String base) {
        final File f; final String m;
        synchronized (Archivo.class) { f = copia; m = mime; }
        if (f == null || !f.exists()) { poner("error|elegí el video de nuevo"); return; }
        poner("subiendo|0");
        new Thread(new Runnable() { @Override public void run() {
            try {
                long tam = f.length(); int partes = (int) Math.max(1, (tam + PARTE - 1) / PARTE); String id = "";
                FileInputStream in = new FileInputStream(f);
                try {
                    byte[] b = new byte[PARTE];
                    for (int i = 0; i < partes; i++) {
                        int n = 0, r; while (n < PARTE && (r = in.read(b, n, PARTE - n)) > 0) n += r;
                        String u = base + "media?parte=" + i + "&partes=" + partes + "&mime=" + URLEncoder.encode(m, "UTF-8") + "&tam=" + tam + (id.isEmpty() ? "" : "&id=" + id);
                        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout(15000); c.setReadTimeout(60000);
                        c.setRequestMethod("POST"); c.setDoOutput(true); c.setRequestProperty("Content-Type", "application/octet-stream"); c.setFixedLengthStreamingMode(n);
                        OutputStream o = c.getOutputStream(); o.write(b, 0, n); o.close();
                        int cod = c.getResponseCode(); InputStream ri = cod >= 400 ? c.getErrorStream() : c.getInputStream();
                        StringBuilder sb = new StringBuilder(); if (ri != null) { byte[] x = new byte[4096]; int k; while ((k = ri.read(x)) > 0) sb.append(new String(x, 0, k, "UTF-8")); ri.close(); }
                        Matcher mi = Pattern.compile("\"id\"\\s*:\\s*\"([a-z0-9]{12})\"").matcher(sb);
                        if (cod != 200 || !mi.find()) { Matcher me = Pattern.compile("\"error\"\\s*:\\s*\"([^\"]*)\"").matcher(sb); poner("error|" + (me.find() ? me.group(1) : "no se pudo subir (" + cod + ")")); return; }
                        id = mi.group(1); poner("subiendo|" + Math.round(100.0 * (i + 1) / partes));
                    }
                } finally { in.close(); }
                synchronized (Archivo.class) { estado = "subido|" + id + "|" + ancho + "|" + alto + "|" + dur; }
            } catch (Throwable t) { poner("error|se cortó la conexión"); }
        } }).start();
    }
}
