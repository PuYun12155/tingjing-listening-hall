#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-17-openjdk-arm64}"
export PATH="$JAVA_HOME/bin:$PATH"
ANDROID_JAR=/usr/lib/android-sdk/platforms/android-34/android.jar
AAPT2=/usr/lib/android-sdk/build-tools/debian/aapt2
ZIPALIGN=/usr/lib/android-sdk/build-tools/debian/zipalign
D8_JAR="$PWD/android-tools/d8.jar"
APKSIGNER_JAR="$PWD/android-tools/apksigner.jar"
KEYSTORE="$PWD/android/puyuny7.jks"
KS_PASS="${KS_PASS:?请通过环境变量 KS_PASS 提供签名口令}"
ALIAS='puyuny7'

rm -rf build/android
mkdir -p build/android/gen build/android/classes build/android/dex
"$AAPT2" compile --dir android/res -o build/android/res.zip
"$AAPT2" link -o build/android/app-unsigned.apk -I "$ANDROID_JAR" \
  --manifest android/AndroidManifest.xml -R build/android/res.zip \
  --java build/android/gen -A android/assets --auto-add-overlay

javac -source 8 -target 8 -Xlint:-options \
  -bootclasspath "$ANDROID_JAR" -classpath "$ANDROID_JAR" \
  -d build/android/classes \
  build/android/gen/com/tingjing/listeninglab/R.java \
  android/java/com/tingjing/listeninglab/MainActivity.java

java -cp "$D8_JAR" com.android.tools.r8.D8 --lib "$ANDROID_JAR" --min-api 29 \
  --output build/android/dex $(find build/android/classes -name '*.class' -print)

python3 - <<'PY'
import zipfile
apk = 'build/android/app-unsigned.apk'
with zipfile.ZipFile(apk, 'a', zipfile.ZIP_DEFLATED) as z:
    z.write('build/android/dex/classes.dex', 'classes.dex')
PY

"$ZIPALIGN" -f 4 build/android/app-unsigned.apk build/android/app-aligned.apk

if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -alias "$ALIAS" -keyalg RSA -keysize 2048 \
    -validity 10000 -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -dname 'CN=浦允y7, OU=Developer, O=浦允y7, L=Beijing, ST=Beijing, C=CN'
fi

java -jar "$APKSIGNER_JAR" sign \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
  --ks "$KEYSTORE" --ks-key-alias "$ALIAS" \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --out build/android/tingjing.apk build/android/app-aligned.apk

java -jar "$APKSIGNER_JAR" verify --verbose build/android/tingjing.apk
mkdir -p dist
cp build/android/tingjing.apk "dist/听境-听力考场模拟器.apk"
ls -lh "dist/听境-听力考场模拟器.apk"
