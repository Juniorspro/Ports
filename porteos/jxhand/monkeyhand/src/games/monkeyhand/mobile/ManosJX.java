package games.monkeyhand.mobile;

import com.jxapps.jxhand.Motor;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;

/**
 * El motor de JX Hand (Rust) dicho como lo entiende MonkeyHand. Sin nada de Android, así se prueba también en la PC.
 * Lo usa un solo hilo (el de las manos).
 */
final class ManosJX implements AutoCloseable {
    /** lo que el juego da por el ancho que ve la cámara a 1 metro (sobre el lado corto): su distancia es para esa cámara */
    static final float ANCHO_JUEGO = 0.975f;
    /** el foco si el celular no lo dice: una lente normal, la que supone el juego */
    static final float FOCO_COMUN = 0.77f;
    /** milisegundos por mano desde los que se pasa al modelo liviano */
    static double LENTO = 5;
    private static final int[] PALMA = {0, 5, 9, 13, 17};

    private long motor;
    private final ByteBuffer salida = ByteBuffer.allocateDirect(4 * (Motor.CABECERA + 2 * Motor.POR_MANO)).order(ByteOrder.nativeOrder());
    private final FloatBuffer lee = salida.asFloatBuffer();
    private final float[] d = new float[Motor.CABECERA + 2 * Motor.POR_MANO];
    private float focoPuesto = -1;
    private int cuenta;
    private double media;
    private boolean liviano;
    /** se suma al número de cada mano: al cambiar de modelo el motor vuelve a contar desde 1, y esas ya son otras */
    private int desde;

    /** lo del último cuadro: puntos en la imagen (0..1), en metros, a qué distancia está cada uno, y el número de cada mano */
    float[][] image, world, lejos;
    int[] ids;

    ManosJX(ByteBuffer detector, ByteBuffer completo, ByteBuffer liviano) {
        motor = Motor.crear(detector, completo, liviano);
        if (motor == 0) throw new IllegalStateException(Motor.error());
        // el juego necesita núcleos para dibujar y para la física; y adelanta él, con el giro de la cabeza descontado
        Motor.config(motor, Motor.HILOS_MENOS, 1);
        Motor.config(motor, Motor.PREDICCION_MS, 0);
        Motor.config(motor, Motor.POCA_LUZ, 1);
    }

    void maximo(int manos) { Motor.config(motor, Motor.MAX_MANOS, manos); }
    /** otra cámara u otra orientación: las manos de antes ya no valen */
    void reiniciar() { Motor.config(motor, Motor.REINICIAR, 1); }
    String nombre() { return liviano ? "JX Hand 3.0 liviano" : "JX Hand 3.0 completo"; }

    /**
     * Un cuadro de la cámara, tal cual llegó. `foco`: distancia focal sobre el lado largo (0: no se sabe). `espejo`: la
     * cámara de adelante (los puntos salen ya dados vuelta). Devuelve si se pudo leer.
     */
    boolean procesar(ByteBuffer y, ByteBuffer u, ByteBuffer v, int ancho, int alto, int filaY, int filaUV, int pasoUV, int giro, boolean espejo, long tNs, float foco) {
        if (foco <= 0) foco = FOCO_COMUN;
        if (foco != focoPuesto) { focoPuesto = foco; Motor.config(motor, Motor.FOCO, foco); }
        int n = Motor.procesar(motor, y, u, v, ancho, alto, filaY, filaUV, pasoUV, giro, espejo, tNs, salida, null, false);
        if (n < 0) return false;
        lee.position(0); lee.get(d, 0, Motor.CABECERA + n * Motor.POR_MANO);
        image = new float[n][63]; world = new float[n][63]; lejos = new float[n][21]; ids = new int[n];
        float corto = foco * Math.max(ancho, alto) / Math.min(ancho, alto) * ANCHO_JUEGO;
        for (int h = 0; h < n; h++) {
            int o = Motor.CABECERA + h * Motor.POR_MANO;
            ids[h] = desde + (int) d[o];
            System.arraycopy(d, o + 14, image[h], 0, 63); System.arraycopy(d, o + 77, world[h], 0, 63);
            // (los puntos en metros salen de la muñeca; la posición es la del centro de la palma)
            float palma = 0;
            for (int i : PALMA) palma += world[h][i * 3 + 2] / PALMA.length;
            for (int i = 0; i < 21; i++) lejos[h][i] = (d[o + 6] + world[h][i * 3 + 2] - palma) / corto;
        }
        elegirModelo(n);
        return true;
    }

    /** si el modelo completo tarda más de 5 ms por mano en este celular, pasa al liviano (una vez): casi igual de preciso */
    private void elegirModelo(int n) {
        if (liviano || n == 0 || d[1] > 0.5f) return;
        double ms = d[3] / n;
        media = cuenta == 0 ? ms : media * 0.92 + ms * 0.08;
        if (++cuenta > 45 && media > LENTO) pasarALiviano();
    }

    void pasarALiviano() { liviano = true; desde += 100_000; Motor.config(motor, Motor.LIVIANO, 1); }

    @Override public void close() { long m = motor; motor = 0; if (m != 0) Motor.soltar(m); }
}
