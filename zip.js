const encoder = new TextEncoder();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function normalizePath(raw) {
  const path = String(raw || '').replace(/\\/g, '/');
  if (!path || path.startsWith('/') || path.split('/').some((part) => !part || part === '.' || part === '..')) {
    throw new Error('Chemin de fichier invalide dans le projet.');
  }
  return path;
}

export function createProjectZip(files) {
  const entries = Object.entries(files || {});
  if (!entries.length) throw new Error('Le projet ne contient aucun fichier.');
  if (entries.length > 80) throw new Error('Le projet contient trop de fichiers pour être exporté.');
  const localParts = [];
  const centralParts = [];
  let localOffset = 0;
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const dosDate = ((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const put16 = (view, offset, value) => view.setUint16(offset, value, true);
  const put32 = (view, offset, value) => view.setUint32(offset, value >>> 0, true);

  for (const [rawPath, content] of entries) {
    const path = normalizePath(rawPath);
    const name = encoder.encode(path);
    const data = content instanceof Uint8Array ? content : encoder.encode(String(content));
    if (name.length > 65535 || data.length > 0xffffffff) throw new Error(`Fichier trop volumineux : ${path}`);
    const checksum = crc32(data);

    const local = new Uint8Array(30);
    const lv = new DataView(local.buffer);
    put32(lv, 0, 0x04034b50); put16(lv, 4, 20); put16(lv, 6, 0x0800); put16(lv, 8, 0);
    put16(lv, 10, dosTime); put16(lv, 12, dosDate); put32(lv, 14, checksum);
    put32(lv, 18, data.length); put32(lv, 22, data.length); put16(lv, 26, name.length); put16(lv, 28, 0);
    localParts.push(local, name, data);

    const central = new Uint8Array(46);
    const cv = new DataView(central.buffer);
    put32(cv, 0, 0x02014b50); put16(cv, 4, 20); put16(cv, 6, 20); put16(cv, 8, 0x0800); put16(cv, 10, 0);
    put16(cv, 12, dosTime); put16(cv, 14, dosDate); put32(cv, 16, checksum);
    put32(cv, 20, data.length); put32(cv, 24, data.length); put16(cv, 28, name.length);
    put16(cv, 30, 0); put16(cv, 32, 0); put16(cv, 34, 0); put16(cv, 36, 0); put32(cv, 38, 0); put32(cv, 42, localOffset);
    centralParts.push(central, name);
    localOffset += local.length + name.length + data.length;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  put32(ev, 0, 0x06054b50); put16(ev, 4, 0); put16(ev, 6, 0);
  put16(ev, 8, entries.length); put16(ev, 10, entries.length);
  put32(ev, 12, centralSize); put32(ev, 16, localOffset); put16(ev, 20, 0);
  return new Blob([...localParts, ...centralParts, end], { type: 'application/zip' });
}

function mobileSlug(value) {
  const slug = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 24);
  if (!slug) return 'app';
  return /^\d/.test(slug) ? `app${slug}` : slug;
}

function safeMarkdown(value) {
  return String(value || 'Shark mobile app').replace(/[\r\n]+/g, ' ').replace(/[\\`*_{}\[\]()#+.!|>]/g, '\\$&');
}

function mobileReadme(appName, locale) {
  const name = safeMarkdown(appName);
  const copies = {
    fr: `# ${name}\n\nCe ZIP contient votre projet web emballé dans une application mobile Capacitor. L’icône Shark se trouve dans resources/icon.png.\n\n## Android\n\n1. Installez Node.js 22 ou plus récent, Java 21 ou plus récent et le SDK Android via Android Studio.\n2. Sur Windows, lancez le script build-android.bat. Il prépare le projet Android, applique l’icône Shark et compile un APK de test.\n3. Récupérez l’APK dans dist/app-debug.apk.\n\nCet APK sert aux tests. La publication sur Google Play nécessite une version de production signée.\n\n## iOS\n\nLa compilation iOS nécessite macOS et Xcode. Sur un Mac, lancez sh build-ios.sh, puis ouvrez le projet dans Xcode et définissez son icône depuis resources/icon.png. Pour produire une IPA distribuable, configurez la signature et le profil de provisioning dans Xcode.\n\n## Mettre à jour l’app\n\nRemplacez les fichiers sous www/, puis lancez npx cap sync avant de recompiler la plateforme native.\n`,
    en: `# ${name}\n\nThis ZIP contains your web project packaged as a Capacitor mobile app. The Shark app icon is in resources/icon.png.\n\n## Android\n\n1. Install Node.js 22 or newer, Java 21 or newer, and the Android SDK through Android Studio.\n2. On Windows, run build-android.bat. It prepares the Android project, applies the Shark icon, and builds a debug APK.\n3. Find the APK at dist/app-debug.apk.\n\nThis APK is for testing. Publishing on Google Play requires a signed release build.\n\n## iOS\n\nBuilding iOS apps requires macOS and Xcode. On a Mac, run sh build-ios.sh, then open the project in Xcode and set its icon from resources/icon.png. To create a distributable IPA, configure signing and a provisioning profile in Xcode.\n\n## Update the app\n\nReplace files under www/, then run npx cap sync before rebuilding the native platform.\n`,
    ar: `# ${name}\n\nيحتوي ملف ZIP هذا على مشروع الويب داخل تطبيق هاتف باستخدام Capacitor. ستجد أيقونة Shark في resources/icon.png.\n\n## Android\n\n1. ثبّت Node.js 22 أو أحدث وJava 21 أو أحدث وحزمة Android SDK عبر Android Studio.\n2. على Windows شغّل build-android.bat. يجهز السكربت مشروع Android ويطبق أيقونة Shark ثم يبني APK للاختبار.\n3. ستجد ملف APK في dist/app-debug.apk.\n\nملف APK مخصص للاختبار. يتطلب النشر على Google Play إنشاء نسخة إنتاج موقعة.\n\n## iOS\n\nيتطلب بناء تطبيقات iOS نظام macOS وXcode. على جهاز Mac شغّل sh build-ios.sh ثم افتح المشروع في Xcode وحدد أيقونته من resources/icon.png. لإنشاء ملف IPA قابل للتوزيع، أعد إعداد التوقيع وملف provisioning في Xcode.\n\n## تحديث التطبيق\n\nاستبدل الملفات داخل www/ ثم شغّل npx cap sync قبل إعادة بناء التطبيق الأصلي.\n`,
  };
  return copies[locale] || copies.fr;
}

const androidBuildScript = String.raw`@echo off
setlocal
cd /d "%~dp0"

where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js 22 or newer is required.
  exit /b 1
)
node -e "if (Number(process.versions.node.split('.')[0]) >= 22) process.exit(0); process.exit(1)" >nul 2>&1
if errorlevel 1 (
  echo Node.js 22 or newer is required.
  exit /b 1
)

if not defined ANDROID_HOME if defined ANDROID_SDK_ROOT set "ANDROID_HOME=%ANDROID_SDK_ROOT%"
if not defined ANDROID_HOME set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_SDK_ROOT set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
if not exist "%ANDROID_HOME%\platform-tools\adb.exe" (
  echo Android SDK was not found. Install it through Android Studio first.
  exit /b 1
)
where java.exe >nul 2>&1
if errorlevel 1 (
  echo Java 21 or newer is required.
  exit /b 1
)

echo Installing the mobile build dependencies...
call npm install --no-audit --no-fund
if errorlevel 1 exit /b 1

if not exist "android\gradlew.bat" (
  echo Creating the Android project...
  call npx cap add android
  if errorlevel 1 exit /b 1
)

call npx cap sync android
if errorlevel 1 exit /b 1

if exist "resources\icon.png" (
  for %%D in (mipmap-mdpi mipmap-hdpi mipmap-xhdpi mipmap-xxhdpi mipmap-xxxhdpi) do (
    if exist "android\app\src\main\res\%%D" (
      copy /y "resources\icon.png" "android\app\src\main\res\%%D\ic_launcher.png" >nul
      copy /y "resources\icon.png" "android\app\src\main\res\%%D\ic_launcher_round.png" >nul
      if exist "android\app\src\main\res\%%D\ic_launcher_foreground.png" copy /y "resources\icon.png" "android\app\src\main\res\%%D\ic_launcher_foreground.png" >nul
    )
  )
)

echo Building the Android debug APK...
pushd android
call gradlew.bat assembleDebug
set "SHARK_BUILD_RESULT=%ERRORLEVEL%"
popd
if not "%SHARK_BUILD_RESULT%"=="0" exit /b %SHARK_BUILD_RESULT%

if not exist "dist" mkdir "dist"
copy /y "android\app\build\outputs\apk\debug\app-debug.apk" "dist\app-debug.apk" >nul
if errorlevel 1 exit /b 1
echo.
echo APK ready: %CD%\dist\app-debug.apk
endlocal
`;

const iosBuildScript = `#!/bin/sh
set -eu
cd "$(dirname "$0")"
npm install
if [ ! -d ios ]; then npx cap add ios; fi
npx cap sync ios
npx cap open ios
`;

export function createMobileProjectZip(files, { appName = 'Shark app', locale = 'fr', brandIcon, appId } = {}) {
  const source = Object.entries(files || {});
  if (!source.length) throw new Error('Le projet ne contient aucun fichier.');
  const normalized = source.map(([path, content]) => [normalizePath(path), content]);
  if (!normalized.some(([path]) => path === 'index.html' || path.endsWith('/index.html'))) {
    throw new Error('Le projet mobile doit contenir un fichier index.html.');
  }

  const slug = mobileSlug(appName);
  const project = Object.fromEntries(normalized.map(([path, content]) => [path.startsWith('www/') ? path : `www/${path}`, content]));
  if (brandIcon instanceof Uint8Array && brandIcon.length) project['resources/icon.png'] = brandIcon;
  project['package.json'] = JSON.stringify({
    name: `shark-${slug}`,
    version: '1.0.0',
    private: true,
    description: `${appName} — mobile app built with Shark`,
    dependencies: {
      '@capacitor/android': '8.6.3',
      '@capacitor/core': '8.6.3',
      '@capacitor/ios': '8.6.3',
    },
    devDependencies: { '@capacitor/cli': '8.6.3' },
  }, null, 2);
  project['capacitor.config.json'] = JSON.stringify({
    appId: /^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/i.test(String(appId || '')) ? appId : `com.shark.${slug}`,
    appName: String(appName).slice(0, 60),
    webDir: 'www',
  }, null, 2);
  project['build-android.bat'] = androidBuildScript;
  project['build-ios.sh'] = iosBuildScript;
  project['README-MOBILE.md'] = mobileReadme(appName, locale);
  return createProjectZip(project);
}
