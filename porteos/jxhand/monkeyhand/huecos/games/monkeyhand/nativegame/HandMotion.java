package games.monkeyhand.nativegame;

/** Sólo para compilar: los nombres del HandMotion de la APK que usa RastreoJX (armar.py los abre en la clase de verdad). */
public final class HandMotion {
    public static final class Vec { public double x, y, z; public native Vec set(double x, double y, double z); public native Vec scale(double k); public native double length(); public native double distance(Vec v); }
    static final class Q { native void rotate(Vec v); }
    public static final class Hand {
        public boolean active; public int missed; public double depth, capturedSec, arrivedSec;
        public final double[] screenX = null, screenY = null, trackedZ = null; public final Vec[] base = null, velocity = null, offset = null;
        native void setActive(boolean si);
    }
    public final Hand[] hands = null;
    double viewW, viewH, aspect, th;
    RastreoJX rastreo;
    native Q selectPose(double ms);
}
