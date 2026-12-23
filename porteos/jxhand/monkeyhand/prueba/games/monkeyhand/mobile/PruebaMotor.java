package games.monkeyhand.mobile;

import com.jxapps.jxhand.Motor;
import java.io.DataOutputStream;
import java.io.FileOutputStream;
import java.io.RandomAccessFile;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.file.Files;
import java.nio.file.Paths;

/** Pasa clips (RGBA 480×640, 30 por segundo) por el motor como lo hace el juego: de los planos de la cámara a las manos. */
public class PruebaMotor {
    static ByteBuffer lee(String f) throws Exception { byte[] b = Files.readAllBytes(Paths.get(f)); ByteBuffer d = ByteBuffer.allocateDirect(b.length); d.put(b); d.rewind(); return d; }

    /** uso: libjxhand.so carpeta_modelos foco entrada.raw salida.bin [entrada salida …] */
    public static void main(String[] a) throws Exception {
        if (!Motor.cargar(a[0])) throw new Exception(Motor.errorCarga());
        int W = 480, H = 640, sw = 640, sh = 480; byte[] im = new byte[W * H * 4];
        ByteBuffer y = ByteBuffer.allocateDirect(sw * sh), u = ByteBuffer.allocateDirect(sw * sh / 2), v = ByteBuffer.allocateDirect(sw * sh / 2);
        ManosJX m = new ManosJX(lee(a[1] + "/hand_detector.tflite"), lee(a[1] + "/hand_landmarks_detector.tflite"), lee(a[1] + "/hand_landmark_lite.tflite"));
        // (la PC tarda más que un celular: que no elija sola el modelo)
        ManosJX.LENTO = 1e9;
        if (Boolean.getBoolean("liviano")) m.pasarALiviano();
        for (int c = 3; c + 1 < a.length; c += 2) {
            m.maximo(2); m.reiniciar();
            try (RandomAccessFile r = new RandomAccessFile(a[c], "r"); FileOutputStream o = new FileOutputStream(a[c + 1])) {
                int n = (int) (r.length() / im.length);
                for (int k = 0; k < n; k++) {
                    // (a ritmo de cámara: el motor busca manos nuevas en otro hilo, y corriendo todo de golpe llega tarde)
                    long toca = System.nanoTime() + (Boolean.getBoolean("ritmo") ? 33_333_333L : 0);
                    r.readFully(im);
                    // el sensor está girado 90°: el píxel derecho (ox, oy) sale del (oy, sh−1−ox) de la cámara
                    for (int oy = 0; oy < H; oy++) for (int ox = 0; ox < W; ox++) {
                        int q = (oy * W + ox) * 4, R = im[q] & 255, G = im[q + 1] & 255, B = im[q + 2] & 255, sx = oy, sy = sh - 1 - ox;
                        y.put(sy * sw + sx, (byte) Math.round(.299f * R + .587f * G + .114f * B));
                        if ((sx & 1) == 0 && (sy & 1) == 0) { int e = sy / 2 * sw + sx; u.put(e, (byte) Math.max(0, Math.min(255, Math.round(128 - .169f * R - .331f * G + .5f * B)))); v.put(e, (byte) Math.max(0, Math.min(255, Math.round(128 + .5f * R - .419f * G - .081f * B)))); }
                    }
                    if (!m.procesar(y, u, v, sw, sh, sw, sw, 2, 90, false, (k + 1) * 33_333_333L, Float.parseFloat(a[2]))) throw new Exception("cuadro");
                    ByteBuffer s = ByteBuffer.allocate(4 * (1 + 2 * 148)).order(ByteOrder.LITTLE_ENDIAN); s.putFloat(m.ids.length);
                    for (int h = 0; h < m.ids.length; h++) { s.position(4 * (1 + h * 148)); s.putFloat(m.ids[h]); for (float x : m.image[h]) s.putFloat(x); for (float x : m.world[h]) s.putFloat(x); for (float x : m.lejos[h]) s.putFloat(x); }
                    o.write(s.array());
                    for (long f; (f = toca - System.nanoTime()) > 0; ) Thread.sleep(f / 1_000_000, (int) (f % 1_000_000));
                }
            }
        }
        m.close();
    }
}
