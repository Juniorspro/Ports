#!/usr/bin/env bash
# Arma el APK del mundo (hoy: Domo Aero) en un comando: compila libmundo.so (arm64 y armv7, OpenGL ES 2) y empaqueta un APK
# NativeActivity SIN Java (hasCode=false), alineado y firmado. Sirve de plantilla para cualquier juego nuevo sobre jxmotor:
# cambiar PAQUETE, ETIQUETA y el -p del crate.
# uso: mundo/armar_apk.sh [salida.apk]      (desde porteos/jxmod/motor)
set -euo pipefail
cd "$(dirname "$0")/.."
SALIDA="${1:-$PWD/mundo/DomoAero.apk}"
PAQUETE="com.jxmod.mundo"; ETIQUETA="${ETIQUETA:-Domo Aero}"; LIB="mundo"; CRATE="jx-mundo"
VERSION_NOMBRE="${VERSION_NOMBRE:-0.1 beta}"; VERSION_CODIGO="${VERSION_CODIGO:-1}"
SDK="${ANDROID_HOME:-/opt/android-sdk}"
NDK="${ANDROID_NDK:-$(ls -d "$SDK"/ndk/* | sort -V | tail -1)}"
BT="$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)"; JAR="$(ls -d "$SDK"/platforms/android-* | sort -V | tail -1)/android.jar"
TC="$NDK/toolchains/llvm/prebuilt/linux-x86_64/bin"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-/tmp/claude-0/jxm_target}"
export CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER="$TC/aarch64-linux-android21-clang" CC_aarch64_linux_android="$TC/aarch64-linux-android21-clang" AR_aarch64_linux_android="$TC/llvm-ar"
export CARGO_TARGET_ARMV7_LINUX_ANDROIDEABI_LINKER="$TC/armv7a-linux-androideabi21-clang" CC_armv7_linux_androideabi="$TC/armv7a-linux-androideabi21-clang" AR_armv7_linux_androideabi="$TC/llvm-ar"
T="$(mktemp -d)"; mkdir -p "$T/apk/lib/arm64-v8a" "$T/apk/lib/armeabi-v7a"
for par in "aarch64-linux-android arm64-v8a" "armv7-linux-androideabi armeabi-v7a"; do
  set -- $par
  echo "[apk] cargo ($1)"; cargo build --release -p "$CRATE" --lib --target "$1" 2>&1 | grep -E '^(error|warning: unused)' -A4 || true
  cp "$CARGO_TARGET_DIR/$1/release/lib$LIB.so" "$T/apk/lib/$2/"
done
cat > "$T/AndroidManifest.xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="$PAQUETE"
    android:versionCode="$VERSION_CODIGO" android:versionName="$VERSION_NOMBRE">
  <uses-sdk android:minSdkVersion="21" android:targetSdkVersion="35"/>
  <uses-feature android:glEsVersion="0x00020000" android:required="true"/>
  <application android:label="$ETIQUETA" android:hasCode="false" android:isGame="true" android:extractNativeLibs="true">
    <activity android:name="android.app.NativeActivity" android:exported="true" android:screenOrientation="sensorLandscape"
        android:configChanges="orientation|screenSize|screenLayout|keyboardHidden|uiMode"
        android:theme="@android:style/Theme.NoTitleBar.Fullscreen">
      <meta-data android:name="android.app.lib_name" android:value="$LIB"/>
      <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
    </activity>
  </application>
</manifest>
EOF
echo "[apk] empaquetar"
"$BT/aapt2" link -o "$T/base.apk" --manifest "$T/AndroidManifest.xml" -I "$JAR"
(cd "$T/apk" && zip -q -0 -r "$T/base.apk" lib)
"$BT/zipalign" -f -P 16 4 "$T/base.apk" "$T/alineado.apk"
KS="${MUNDO_FIRMA:-$HOME/.jxmod/mundo.jks}"
if [ ! -f "$KS" ]; then mkdir -p "$(dirname "$KS")"; keytool -genkeypair -keystore "$KS" -alias mundo -keyalg RSA -keysize 2048 -validity 10000 -storepass mundo123 -keypass mundo123 -dname "CN=Mundo Viejo" >/dev/null 2>&1; fi
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:mundo123 --ks-key-alias mundo --out "$SALIDA" "$T/alineado.apk"
"$BT/apksigner" verify "$SALIDA" && echo "[apk] listo: $SALIDA ($(du -h "$SALIDA" | cut -f1))"
rm -rf "$T"
