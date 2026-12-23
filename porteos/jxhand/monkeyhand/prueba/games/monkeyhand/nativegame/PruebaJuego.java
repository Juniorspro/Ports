package games.monkeyhand.nativegame;

import java.io.FileOutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import java.nio.file.Files;
import java.nio.file.Paths;

/** Las manos de un clip adentro del juego: el HandMotion de la APK (la vieja o la nueva), 60 pasos por segundo. */
public class PruebaJuego {
    static final HandMotion.WorldQuery NADA = new HandMotion.WorldQuery() {
        public int collide(double x, double y, double z, double r, HandMotion.Hits h) { return 0; }
        public boolean isIce(int t) { return false; }
        public boolean raycast(double a, double b, double c, double d, double e, double f, double g, HandMotion.RayHit h) { return false; }
    };

    /** uso: mediapipe|jx demora_ms entrada.bin salida.bin [entrada salida …] */
    public static void main(String[] a) throws Exception {
        boolean jx = a[0].equals("jx"); double demora = Double.parseDouble(a[1]);
        for (int c = 2; c + 1 < a.length; c += 2) {
            FloatBuffer f = ByteBuffer.wrap(Files.readAllBytes(Paths.get(a[c]))).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer();
            int largo = jx ? 297 : 254, n = f.capacity() / largo, sig = 0;
            HandMotion m = new HandMotion(NADA); m.setProjection(1080, 1440, 100);
            double cero = 1e6;
            try (FileOutputStream o = new FileOutputStream(a[c + 1])) {
                for (int i = 0; i < n * 2; i++) {
                    double t = (i + 0.4) / 60 * 1000; int k = -1;
                    while (sig < n && sig / 30.0 * 1000 + demora <= t) k = sig++;
                    m.recordPose(cero + t, 0, 0, 0, 1);
                    if (k >= 0) {
                        float[] x = new float[largo]; f.position(k * largo); f.get(x); double foto = cero + k / 30.0 * 1000;
                        if (jx) {
                            int q = (int) x[0]; int[] id = new int[q]; float[][] im = new float[q][63], le = new float[q][21];
                            for (int h = 0; h < q; h++) { int b = 1 + h * 148; id[h] = (int) x[b]; System.arraycopy(x, b + 1, im[h], 0, 63); System.arraycopy(x, b + 127, le[h], 0, 21); }
                            nuevo(m, im, id, le, foto, cero + t);
                        } else {
                            int q = (x[0] > 0 ? 1 : 0) + (x[127] > 0 ? 1 : 0); float[][] im = new float[q][63], mu = new float[q][63];
                            for (int h = 0; h < q; h++) { System.arraycopy(x, h * 127 + 1, im[h], 0, 63); System.arraycopy(x, h * 127 + 64, mu[h], 0, 63); }
                            m.accept(im, mu, 240, 320, foto, cero + t);
                        }
                    }
                    m.step(1 / 60.0, cero + t);
                    ByteBuffer s = ByteBuffer.allocate(4 * (1 + 2 * 64)).order(ByteOrder.LITTLE_ENDIAN); s.putFloat((float) t);
                    for (int h = 0; h < 2; h++) { s.putFloat(m.hands[h].active ? 1 : 0); for (int j = 0; j < 21; j++) { HandMotion.Vec v = m.hands[h].offset[j]; s.putFloat((float) v.x); s.putFloat((float) v.y); s.putFloat((float) v.z); } }
                    o.write(s.array());
                }
            }
        }
    }

    private static void nuevo(HandMotion m, float[][] im, int[] id, float[][] le, double foto, double t) throws Exception {
        // (por reflexión: con la APK vieja esta clase no está)
        Class<?> r = Class.forName("games.monkeyhand.nativegame.RastreoJX");
        for (String p : new String[]{"PANTALLA", "TOPE", "SUAVE"}) if (System.getProperty(p) != null) { java.lang.reflect.Field c = r.getDeclaredField(p); c.setAccessible(true); c.setDouble(null, Double.parseDouble(System.getProperty(p))); }
        java.lang.reflect.Method q = r.getDeclaredMethod("aceptar", HandMotion.class, float[][].class, int[].class, float[][].class, int.class, int.class, double.class, double.class);
        q.setAccessible(true); q.invoke(null, m, im, id, le, 480, 640, foto, t);
    }
}
