package games.monkeyhand.nativegame;

import games.monkeyhand.mobile.NativeHandTracker;

/**
 * De las manos de JX Hand a las del juego. Reemplaza lo que hacía HandMotion con cada cuadro (filtrar punto por punto,
 * sacar la distancia del tamaño de la palma y adelantar siempre lo mismo):
 * - la distancia de cada punto viene del motor, medida con la mano entera;
 * - cada mano conserva su lugar por su número, no por cuál quedó más cerca (cruzarlas no las cambia);
 * - el adelanto cuenta lo que de verdad tardó ese cuadro y tiene en cuenta que la mano frena.
 * La física del juego (alcance, fuerza, saltos, choques) no se toca.
 */
final class RastreoJX {
    /** cuánto se estira el brazo en el juego; y lo que hay que sumarle a la distancia del motor para que quede como antes */
    private static final double ALCANCE = 2.2 * 1.1;
    /**
     * Segundos: lo que se suma por la pantalla (tarda el doble, pero adelantar todo eso se pasa de largo cuando la mano
     * frena), lo más que se adelanta en total, y en cuánto se reparte la corrección de cada foto nueva para que no se note el
     * salto. Elegidos midiendo con prueba/.
     */
    static double PANTALLA = 0.014, TOPE = 0.15, SUAVE = 0.022;
    /** una corrección grande (reaparece una mano tapada, o una foto confundida) se hace a esta velocidad, no de un salto (m/s) */
    static double VUELVE = 6;
    private static final int[] PALMA = {0, 5, 9, 13, 17};

    private final Mano[] manos = {new Mano(), new Mano()};
    private final int[] cual = new int[2];

    static void aceptar(HandMotion h, NativeHandTracker.Frame f, double ahora) {
        aceptar(h, f.image, f.ids, f.lejos, f.width, f.height, f.mitadNs > 0 ? f.mitadNs * 1e-6 : ahora - 60, ahora);
    }

    static void aceptar(HandMotion h, float[][] imagen, int[] ids, float[][] lejos, int ancho, int alto, double foto, double ahora) {
        if (h.rastreo == null) h.rastreo = new RastreoJX();
        h.rastreo.cuadro(h, imagen, ids, lejos, ancho, alto, Math.min(ahora, Math.max(ahora - 250, foto)), ahora);
    }

    private void cuadro(HandMotion h, float[][] imagen, int[] ids, float[][] lejos, int ancho, int alto, double foto, double ahora) {
        // la imagen llena la pantalla (lo que sobra queda afuera), como siempre
        double esc = Math.max(h.viewW / ancho, h.viewH / alto), ox = (ancho - h.viewW / esc) / 2, oy = (alto - h.viewH / esc) / 2;
        repartir(h, imagen, ids, esc, ancho, ox, alto, oy);
        HandMotion.Q giro = h.selectPose(foto);
        for (int s = 0; s < 2; s++) {
            HandMotion.Hand g = h.hands[s]; Mano m = manos[s]; int k = cual[s];
            if (k < 0) {
                // (si la tapó la otra mano, sigue ahí atrás: se la espera más)
                if (g.active && ++g.missed > (cual[1 - s] >= 0 && pegadas(h) ? 15 : 6)) g.setActive(false);
                continue;
            }
            if (!g.active) { g.setActive(true); m.lista = m.puesta = false; }
            float[] p = imagen[k], z = lejos[k];
            double palma = 0;
            for (int i : PALMA) palma += z[i] / PALMA.length;
            g.depth = Math.min(3.5, Math.max(0.3, palma * ALCANCE));
            for (int i = 0; i < 21; i++) {
                double r = z[i] / palma, x = (p[i * 3] * ancho - ox) * esc, y = (p[i * 3 + 1] * alto - oy) * esc;
                g.screenX[i] = x; g.screenY[i] = y; g.trackedZ[i] = (r - 1) / 0.975;
                HandMotion.Vec b = g.base[i].set((x / h.viewW * 2 - 1) * h.th * h.aspect, (1 - y / h.viewH * 2) * h.th, -1);
                b.scale(1 / b.length()); giro.rotate(b); b.scale(Math.max(0.15, g.depth * r));
            }
            m.medir(g, foto * 1e-3, ahora * 1e-3);
            g.missed = 0; g.capturedSec = foto * 1e-3; g.arrivedSec = ahora * 1e-3;
        }
    }

    /** ¿las dos manos están una encima de la otra en la pantalla? */
    private static boolean pegadas(HandMotion h) {
        HandMotion.Hand a = h.hands[0], b = h.hands[1];
        double lado = Math.max(Math.hypot(a.screenX[9] - a.screenX[0], a.screenY[9] - a.screenY[0]), Math.hypot(b.screenX[9] - b.screenX[0], b.screenY[9] - b.screenY[0]));
        return Math.hypot(a.screenX[9] - b.screenX[9], a.screenY[9] - b.screenY[9]) < 1.5 * lado;
    }

    /** a qué mano del juego va cada una de las de la cámara: la que ya tenía ese número; si es nueva, una libre */
    private void repartir(HandMotion h, float[][] imagen, int[] ids, double esc, int ancho, double ox, int alto, double oy) {
        int n = Math.min(2, imagen.length); boolean[] puesta = new boolean[2];
        for (int s = 0; s < 2; s++) {
            cual[s] = -1;
            for (int i = 0; i < n; i++) if (!puesta[i] && h.hands[s].active && manos[s].id == ids[i]) { cual[s] = i; puesta[i] = true; break; }
        }
        for (int i = 0; i < n; i++) {
            if (puesta[i]) continue;
            // cerca de donde se perdió una hace un instante es la misma mano: sigue, sin soltar lo que tenía agarrado
            int mejor = -1; double cerca = 0.2 * Math.max(h.viewW, h.viewH);
            for (int s = 0; s < 2; s++) {
                if (cual[s] >= 0 || !h.hands[s].active) continue;
                double d = Math.hypot((imagen[i][0] * ancho - ox) * esc - h.hands[s].screenX[0], (imagen[i][1] * alto - oy) * esc - h.hands[s].screenY[0]);
                if (d < cerca) { cerca = d; mejor = s; }
            }
            for (int s = 0; s < 2 && mejor < 0; s++) if (cual[s] < 0 && !h.hands[s].active) mejor = s;
            for (int s = 0; s < 2 && mejor < 0; s++) if (cual[s] < 0) { mejor = s; h.hands[s].setActive(false); }
            if (mejor < 0) continue;
            cual[mejor] = i; manos[mejor].id = ids[i]; manos[mejor].lista = false;
        }
    }

    /** dónde está cada punto ahora mismo (lo pide la física en cada paso, 60 veces por segundo) */
    static void adelantar(HandMotion h, HandMotion.Hand g, double ahora) {
        RastreoJX r = h.rastreo;
        if (r != null) r.manos[g == h.hands[0] ? 0 : 1].poner(g, ahora * 1e-3);
    }

    /**
     * Una mano en el espacio del juego (ya sin el giro de la cabeza), en tres partes que se filtran cada una con lo suyo:
     * hacia dónde está la palma (se ve con mucha precisión), cómo está cada punto respecto de ella, y a qué distancia (tiembla
     * mucho más).
     */
    private static final class Mano {
        int id = -1;
        /** los filtros ya empezaron; y el juego ya la está mostrando en algún lado */
        boolean lista, puesta;
        /** cuándo se sacó la última foto y cuándo llegó */
        private double foto, llego;
        private double ancha, abrePalma, abreLejos, suave = SUAVE;
        private final Curva palma = new Curva(3, 1100, 2e-6), dedos = new Curva(63, 1000, 1.5e-5), lejos = new Curva(1, 150, 1e-4);
        private final double[] p = new double[3], q = new double[63], z = new double[1], abre = new double[21], resto = new double[63], va = new double[63];

        void medir(HandMotion.Hand g, double cuando, double ahora) {
            boolean habia = puesta; if (habia) en(ahora, resto);
            z[0] = Math.log(g.depth); p[0] = p[1] = p[2] = 0;
            for (int i : PALMA) { p[0] += g.base[i].x / g.depth / 5; p[1] += g.base[i].y / g.depth / 5; p[2] += g.base[i].z / g.depth / 5; }
            for (int i = 0; i < 21; i++) { q[i * 3] = g.base[i].x / g.depth - p[0]; q[i * 3 + 1] = g.base[i].y / g.depth - p[1]; q[i * 3 + 2] = g.base[i].z / g.depth - p[2]; }
            // el tamaño con el que se la ve: las velocidades se cuentan en manos por segundo
            ancha = 2.2 * Math.max(1e-3, g.base[9].distance(g.base[0]) / g.depth);
            double dt = cuando - foto; boolean seguia = lista && dt <= 0.5;
            if (!seguia) { palma.empezar(p); dedos.empezar(q); lejos.empezar(z); lista = true; }
            else if (dt > 0) { palma.seguir(p, dt, ancha); dedos.seguir(q, dt, ancha); lejos.seguir(z, dt, 1); }
            // quieta no se adelanta nada: así adelantar no la hace temblar
            abrePalma = palma.cuanto(0, ancha, 0.06, 0.35); abreLejos = lejos.cuanto(0, 1, 0.2, 0.8);
            for (int i = 0; i < 21; i++) abre[i] = dedos.cuanto(i * 3, ancha, 0.05, 0.3);
            foto = cuando;
            // lo que cambió al llegar esta foto se corrige de a poco, no de golpe
            suave = SUAVE; puesta = true;
            if (habia) {
                limpio(ahora, va); double lejosDe = 0;
                for (int i = 0; i < 63; i++) { resto[i] -= va[i]; lejosDe += resto[i] * resto[i] / 21; }
                suave = Math.min(0.15, Math.max(SUAVE, Math.sqrt(lejosDe) / VUELVE));
            } else java.util.Arrays.fill(resto, 0);
            llego = ahora;
            double d = Math.exp(lejos.x[0]), vd = lejos.v[0] * abreLejos;
            for (int i = 0; i < 21; i++) g.velocity[i].set(rapidez(i, 0, d, vd), rapidez(i, 1, d, vd), rapidez(i, 2, d, vd));
        }

        private double rapidez(int i, int k, double d, double vd) {
            return d * (palma.v[k] * abrePalma + dedos.v[i * 3 + k] * abre[i] + (palma.x[k] + dedos.x[i * 3 + k]) * vd);
        }

        /** los 21 puntos en ese instante, sin repartir la última corrección */
        private void limpio(double ahora, double[] o) {
            double s = Math.min(TOPE, Math.max(0, ahora - foto) + PANTALLA), d = Math.exp(lejos.en(0, s, abreLejos));
            for (int i = 0; i < 63; i++) o[i] = d * (palma.en(i % 3, s, abrePalma) + dedos.en(i, s, abre[i / 3]));
        }

        private void en(double ahora, double[] o) {
            double k = Math.exp(-Math.max(0, ahora - llego) / suave);
            limpio(ahora, va);
            for (int i = 0; i < 63; i++) o[i] = va[i] + resto[i] * k;
        }

        void poner(HandMotion.Hand g, double ahora) {
            if (!lista) return;
            en(ahora, q);
            for (int i = 0; i < 21; i++) g.offset[i].set(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]);
        }
    }

    /**
     * Un Kalman con posición, velocidad y aceleración (que se apaga sola en 0,3 s: nadie acelera para siempre), el mismo del
     * motor (filtro.rs). Con velocidad constante el adelanto se pasa de largo cada vez que la mano frena o dobla.
     */
    static final class Curva {
        private static final double T = 0.3;
        private final double q, r;
        private double[][] c;
        final double[] x, v, a;

        /** `q`: cuánto puede cambiar la aceleración; `r`: el ruido de lo medido (las dos, en manos) */
        Curva(int n, double q, double r) { this.q = q; this.r = r; x = new double[n]; v = new double[n]; a = new double[n]; }

        void empezar(double[] z) {
            c = new double[][]{{r, 0, 0}, {0, 25, 0}, {0, 0, 900}};
            for (int i = 0; i < x.length; i++) { x[i] = z[i]; v[i] = 0; a[i] = 0; }
        }

        void seguir(double[] z, double dt, double mano) {
            double e = Math.exp(-dt / T), b = T * T * (dt / T - 1 + e), w = T * (1 - e), d2 = dt * dt / 2, d3 = dt * dt * dt / 3;
            double vel = 0, salto = 0;
            for (int i = 0; i < x.length; i++) { vel += v[i] * v[i]; double s = z[i] - x[i] - v[i] * dt - a[i] * b; salto += s * s; }
            double n = Math.max(1, x.length / 3.0); vel = Math.sqrt(vel / n) / mano; salto = Math.sqrt(salto / n) / mano;
            // una mano lenta cambia de a poco: creyéndole menos a cada medida tiembla menos; si salta, se abre enseguida
            double k = Math.min(1, Math.max(0.01, Math.max(sq(vel / 1.6), sq(salto / (6 * Math.sqrt(c[0][0] + r))))));
            double[][] f = {{1, dt, b}, {0, 1, w}, {0, 0, e}}, m = por(por(f, c), new double[][]{{1, 0, 0}, {dt, 1, 0}, {b, w, e}});
            double[][] qs = {{sq(sq(dt)) * dt / 20, sq(sq(dt)) / 8, d3 / 2}, {sq(sq(dt)) / 8, d3, d2}, {d3 / 2, d2, dt}};
            for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) m[i][j] += q * k * qs[i][j];
            double s = m[0][0] + r, g0 = m[0][0] / s, g1 = m[1][0] / s, g2 = m[2][0] / s; double[] g = {g0, g1, g2};
            for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) c[i][j] = m[i][j] - g[i] * m[0][j];
            for (int i = 0; i < x.length; i++) {
                double y = x[i] + v[i] * dt + a[i] * b, u = z[i] - y; v[i] += a[i] * w + g1 * u; a[i] = a[i] * e + g2 * u; x[i] = y + g0 * u;
            }
        }

        /** de 0 (quieta) a 1 (moviéndose), según la rapidez de las coordenadas que empiezan en `o` (en manos por segundo) */
        double cuanto(int o, double mano, double desde, double hasta) {
            double s = 0;
            for (int i = o; i < Math.min(o + 3, v.length); i++) s += v[i] * v[i];
            double k = Math.min(1, Math.max(0, (Math.sqrt(s) / mano - desde) / (hasta - desde)));
            return k * k * (3 - 2 * k);
        }

        double en(int i, double s, double k) { return x[i] + (v[i] * s + a[i] * T * T * (s / T - 1 + Math.exp(-s / T))) * k; }

        private static double sq(double x) { return x * x; }
        private static double[][] por(double[][] a, double[][] b) {
            double[][] o = new double[3][3];
            for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) for (int k = 0; k < 3; k++) o[i][j] += a[i][k] * b[k][j];
            return o;
        }
    }
}
