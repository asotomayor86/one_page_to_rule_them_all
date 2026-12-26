#!/usr/bin/env bash
# Compila la app de Fire TV / Android TV sin Gradle: solo las herramientas del SDK.
# Uso: ANDROID_HOME=... ./compilar.sh [versión]   →   salida/gamehub-tv.apk
set -euo pipefail
cd "$(dirname "$0")"
VERSION="${1:-1}"
HERRAMIENTAS="$(ls -d "$ANDROID_HOME"/build-tools/[0-9]* | grep -v -- '-rc' | sort -V | tail -1)"
PLATAFORMA="$ANDROID_HOME/platforms/android-34/android.jar"
rm -rf salida && mkdir -p salida/clases salida/dex

"$HERRAMIENTAS/aapt2" compile --dir res -o salida/res.zip
"$HERRAMIENTAS/aapt2" link -I "$PLATAFORMA" --manifest AndroidManifest.xml \
  --min-sdk-version 22 --target-sdk-version 30 \
  --version-code "$VERSION" --version-name "1.$VERSION" \
  -o salida/base.apk salida/res.zip
javac -Xlint:-options -source 8 -target 8 -bootclasspath "$PLATAFORMA" \
  -d salida/clases $(find java -name '*.java')
"$HERRAMIENTAS/d8" --release --min-api 22 --lib "$PLATAFORMA" --output salida/dex \
  $(find salida/clases -name '*.class')
(cd salida/dex && zip -q ../base.apk classes.dex)
"$HERRAMIENTAS/zipalign" -f 4 salida/base.apk salida/alineada.apk

# Clave nueva en cada compilación (el repo es público y no guarda claves): para
# poner una versión nueva hay que desinstalar antes la anterior.
CLAVE="$(openssl rand -hex 16)"
keytool -genkeypair -keystore salida/clave.jks -storepass "$CLAVE" -keypass "$CLAVE" \
  -alias gamehub -keyalg RSA -keysize 2048 -validity 10950 -dname "CN=GameHub" 2>/dev/null
"$HERRAMIENTAS/apksigner" sign --ks salida/clave.jks --ks-pass "pass:$CLAVE" \
  --out salida/gamehub-tv.apk salida/alineada.apk
"$HERRAMIENTAS/apksigner" verify --verbose salida/gamehub-tv.apk | sed -n '1,5p'
rm -f salida/clave.jks
"$HERRAMIENTAS/aapt2" dump badging salida/gamehub-tv.apk | sed -n '1,8p'
