#!/usr/bin/env bash
# Prueba en un emulador ya arrancado: instala, abre, hace una captura y comprueba
# que la app sigue viva. Si se ha cerrado, enseña el motivo y falla.
cd "$(dirname "$0")"
APP=family.gamehub.tv
adb install salida/gamehub-tv.apk || exit 1
adb logcat -c
adb shell am start -W -n $APP/.PantallaActivity
for i in 1 2 3 4 5 6; do sleep 8; echo "a los $((i * 8)) s: $(adb shell pidof $APP || echo CERRADA)"; done
adb exec-out screencap -p > salida/captura.png
adb shell dumpsys webviewupdate | grep "Current WebView package"
adb shell dumpsys activity activities | grep -E "topResumed|ResumedActivity" | head -3
adb logcat -d > salida/registro.txt
echo "--- registro"
grep -iE "AndroidRuntime|FATAL|crash|lowmemorykiller|gamehub|chromium|am_kill|Process .*died" salida/registro.txt | tail -60 | cut -c1-260
adb shell pidof $APP > /dev/null
