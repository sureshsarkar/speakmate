#!/usr/bin/env bash
# Smoke test run inside an Android emulator by CI: install, launch, verify the app loads.
set -u
APK="${1:?apk path}"
PKG=com.speakmate.app
OUT=test-results
mkdir -p "$OUT"
fail() {
  echo "FAIL: $*" | tee -a "$OUT/result.txt"
  adb logcat -d > "$OUT/logcat.txt" 2>/dev/null
  adb exec-out screencap -p > "$OUT/failure.png" 2>/dev/null
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml "$OUT/ui.xml" >/dev/null 2>&1
  DETAIL=$( { echo "RESULT:"; cat "$OUT/result.txt"; echo "UI TEXT:"; grep -oE 'text="[^"]+"' "$OUT/ui.xml" 2>/dev/null | head -15; echo "LOGCAT:"; grep -E "FATAL|com.speakmate|Capacitor|Caused by|Exception|ERR_|net::" "$OUT/logcat.txt" | grep -vE "uiautomator|nativeloader" | tail -30; } | tr '\n' '|' | cut -c1-3500)
  echo "::error title=Android emulator test failed::$DETAIL"
  exit 1
}
ok() { echo "PASS: $*" | tee -a "$OUT/result.txt"; }

adb wait-for-device
adb install -r "$APK" || fail "APK did not install"
ok "APK installed"

# Declared permissions: microphone yes, camera never
PERMS=$(adb shell dumpsys package "$PKG")
echo "$PERMS" | grep -q "android.permission.RECORD_AUDIO" || fail "RECORD_AUDIO not declared"
echo "$PERMS" | grep -q "android.permission.CAMERA" && fail "CAMERA must not be declared (audio-only app)"
ok "microphone declared, camera not requested"

adb shell pm grant "$PKG" android.permission.RECORD_AUDIO || fail "could not grant microphone"
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity" | tee "$OUT/start.txt" || fail "app did not launch"

# Free hosting may be asleep: give the site up to ~2 minutes to load in the WebView
LOADED=0
for i in $(seq 1 24); do
  sleep 5
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  adb pull /sdcard/ui.xml "$OUT/ui.xml" >/dev/null 2>&1
  if grep -qiE "Sign in|Welcome back|Start Speaking|Speak English|Create free account" "$OUT/ui.xml" 2>/dev/null; then LOADED=1; break; fi
  adb shell pidof "$PKG" >/dev/null || fail "app process died while loading"
done
adb exec-out screencap -p > "$OUT/screenshot.png"
adb logcat -d > "$OUT/logcat.txt"

grep -q "FATAL EXCEPTION" "$OUT/logcat.txt" && fail "app crashed (FATAL EXCEPTION)"
ok "no crash"
adb shell pidof "$PKG" >/dev/null || fail "app is not running"
ok "app process running"
[ "$LOADED" = 1 ] || fail "website did not render inside the app within 2 minutes"
ok "SpeakMate website rendered inside the Android app"

# Kill + relaunch to check it survives a cold start
adb shell am force-stop "$PKG"
adb shell am start -n "$PKG/.MainActivity" || fail "relaunch failed"
sleep 15
adb shell pidof "$PKG" >/dev/null || fail "app not running after relaunch"
ok "relaunch works"
echo "ALL ANDROID CHECKS PASSED"
