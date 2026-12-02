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
  const name = path.split('/').at(-1)?.toLowerCase();
  if (!path || path.startsWith('/') || path.split('/').some((part) => !part || part === '.' || part === '..')
    || name === '.env' || (name?.startsWith('.env.') && name !== '.env.example')) {
    throw new Error('Chemin de fichier invalide dans le projet.');
  }
  return path;
}

function pwaFiles(files, options = {}) {
  const entries = Object.entries(files || {}).map(([name, content]) => [normalizePath(name), content]);
  if (options.includePwa === false) return entries;
  if (!files?.['index.html']) return entries;
  const names = new Set(entries.map(([name]) => name));
  const appName = String(options.appName || 'Shark app').trim().slice(0, 60) || 'Shark app';
  const safeSlug = appName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app';
  let html = String(files['index.html']);
  if (!names.has('manifest.webmanifest') && !names.has('manifest.json')) {
    const icons = [];
    for (const size of ['192', '512']) {
      const image = options.brandIcons?.[size];
      if (!(image instanceof Uint8Array) || !image.length) continue;
      const path = `icons/icon-${size}.png`;
      if (!names.has(path)) entries.push([path, image]);
      names.add(path);
      icons.push({ src: path, sizes: `${size}x${size}`, type: 'image/png', purpose: size === '512' ? 'any maskable' : 'any' });
    }
    entries.push(['manifest.webmanifest', JSON.stringify({
      id: './', name: appName, short_name: appName.slice(0, 16), description: appName,
      start_url: './', scope: './', display: 'standalone', background_color: '#ffffff', theme_color: '#18181b',
      icons,
    }, null, 2)]);
    names.add('manifest.webmanifest');
    if (!/<link\b[^>]*rel=["']manifest["']/i.test(html)) html = html.replace(/<head\b[^>]*>/i, (head) => `${head}\n<link rel="manifest" href="manifest.webmanifest">`);
  }
  if (!names.has('service-worker.js')) {
    const assets = [...names].filter((name) => !name.endsWith('.map') && !name.startsWith('.') && !/^backend\//i.test(name)).map((name) => `./${name}`);
    const prefix = `shark-${safeSlug}-`;
    const worker = `const PREFIX=${JSON.stringify(prefix)};\nconst CACHE=PREFIX+'v1';\nconst FILES=${JSON.stringify([...new Set(['./', ...assets])])};\nconst PATHS=new Set(FILES.map(file=>new URL(file,self.location).pathname));\nself.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));\nself.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));\nself.addEventListener('fetch',event=>{if(event.request.method!=='GET')return;const url=new URL(event.request.url);if(url.origin!==self.location.origin||!PATHS.has(url.pathname))return;event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}return response;})));});\n`;
    entries.push(['service-worker.js', worker]);
    if (!/<script\b[^>]*src=["'](?:\.\/)?service-worker\.js["']/i.test(html)) {
      const registration = `<script>if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}));</script>`;
      html = /<\/body\s*>/i.test(html) ? html.replace(/<\/body\s*>/i, `${registration}\n</body>`) : `${html}\n${registration}`;
    }
  }
  const index = entries.findIndex(([name]) => name === 'index.html');
  entries[index] = ['index.html', html];
  const copy = options.locale === 'en'
    ? '# Shark PWA\n\nThis web ZIP includes a web app manifest and an offline service worker. Serve it over HTTPS or localhost to install it. External services and assets still need an internet connection.\n'
    : options.locale === 'ar'
      ? '# تطبيق Shark للويب\n\nيتضمن ملف الويب بيان تطبيق وعامل خدمة للعمل دون اتصال. استضفه عبر HTTPS أو localhost لتثبيته. تظل الخدمات والموارد الخارجية بحاجة إلى اتصال بالإنترنت.\n'
      : '# PWA Shark\n\nCe ZIP Web inclut un manifeste d’application et un service worker hors ligne. Servez-le en HTTPS ou sur localhost pour l’installer. Les services et ressources externes nécessitent toujours Internet.\n';
  entries.push(['PWA-INFO.md', copy]);
  return entries;
}

export function createProjectZip(files, options = {}) {
  const entries = pwaFiles(files, options);
  if (!entries.length) throw new Error('Le projet ne contient aucun fichier.');
  if (entries.length > 500) throw new Error('Le projet contient trop de fichiers pour être exporté.');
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
    const encoded = typeof content === 'string' ? content.match(/^data:[^,]*;base64,([\s\S]*)$/i)?.[1] : null;
    const data = content instanceof Uint8Array ? content : encoded != null
      ? Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0))
      : encoder.encode(String(content));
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

function mobileReadme(appName, locale, hasBackend = false) {
  const name = safeMarkdown(appName);
  const copies = {
    fr: `# ${name}\n\nCe ZIP contient votre projet web emballé dans une application mobile Capacitor. L’icône de votre application se trouve dans resources/icon.png.\n\n## Android\n\n1. Installez Node.js 22 ou plus récent, Java 21 ou plus récent et le SDK Android via Android Studio.\n2. Sur Windows, lancez build-android.bat. Il prépare le projet Android, applique l’icône de votre application et compile un APK release non signé.\n3. Récupérez l’APK dans dist/app-release-unsigned.apk.\n\nCet APK non signé sert de livrable de test et doit être signé avant distribution publique.\n\n## iOS\n\nLa compilation iOS nécessite macOS et Xcode. Sur un Mac, lancez sh build-ios.sh, puis ouvrez le projet dans Xcode et définissez son icône depuis resources/icon.png. Pour produire une IPA distribuable, configurez la signature et le profil de provisioning dans Xcode.\n\n## Mettre à jour l’app\n\nRemplacez les fichiers sous www/, puis lancez npx cap sync avant de recompiler la plateforme native.\n`,
    en: `# ${name}\n\nThis ZIP contains your web project packaged as a Capacitor mobile app. Your app icon is in resources/icon.png.\n\n## Android\n\n1. Install Node.js 22 or newer, Java 21 or newer, and the Android SDK through Android Studio.\n2. On Windows, run build-android.bat. It prepares the Android project, applies your app icon, and builds an unsigned release APK.\n3. Find the APK at dist/app-release-unsigned.apk.\n\nThis unsigned APK is a test deliverable and must be signed before public distribution.\n\n## iOS\n\nBuilding iOS apps requires macOS and Xcode. On a Mac, run sh build-ios.sh, then open the project in Xcode and set its icon from resources/icon.png. To create a distributable IPA, configure signing and a provisioning profile in Xcode.\n\n## Update the app\n\nReplace files under www/, then run npx cap sync before rebuilding the platform.\n`,
    ar: `# ${name}\n\nيحتوي ملف ZIP هذا على مشروع الويب داخل تطبيق هاتف باستخدام Capacitor. ستجد أيقونة تطبيقك في resources/icon.png.\n\n## Android\n\n1. ثبّت Node.js 22 أو أحدث وJava 21 أو أحدث وحزمة Android SDK عبر Android Studio.\n2. على Windows شغّل build-android.bat. يجهز السكربت مشروع Android ويطبق أيقونة التطبيق ثم يبني APK إصدار غير موقّع.\n3. ستجد ملف APK في dist/app-release-unsigned.apk.\n\nملف APK غير موقّع للتجربة ويجب توقيعه قبل التوزيع العام.\n\n## iOS\n\nيتطلب بناء تطبيقات iOS نظام macOS وXcode. على جهاز Mac شغّل sh build-ios.sh ثم افتح المشروع في Xcode وحدد أيقونته من resources/icon.png. لإنشاء IPA قابل للتوزيع، أعد إعداد التوقيع وملف provisioning في Xcode.\n\n## تحديث التطبيق\n\nاستبدل الملفات داخل www/ ثم شغّل npx cap sync قبل إعادة بناء المنصة.\n`,
  };
  const readme = copies[locale] || copies.fr;
  if (!hasBackend) return readme;
  const backendNote = {
    fr: 'Ce ZIP contient aussi les sources de votre backend Node.js dans backend/. Le backend reste un service séparé et n’est pas intégré à l’APK. Déployez-le sur une URL HTTPS, renseignez cette URL dans www/api/config.js, puis reconstruisez l’application mobile.',
    en: 'This ZIP also includes your Node.js backend source in backend/. The backend remains a separate service and is not bundled into the APK. Deploy it to an HTTPS URL, set that URL in www/api/config.js, then rebuild the mobile app.',
    ar: 'يتضمن هذا الملف أيضًا مصادر خادم Node.js داخل backend/. يظل الخادم خدمة مستقلة ولا يُضمّن في APK. انشره على عنوان HTTPS، ثم أضف العنوان في www/api/config.js وأعد بناء تطبيق الهاتف.',
  }[locale] || 'Ce ZIP contient aussi les sources de votre backend Node.js dans backend/. Le backend reste un service séparé et n’est pas intégré à l’APK. Déployez-le sur une URL HTTPS, renseignez cette URL dans www/api/config.js, puis reconstruisez l’application mobile.';
  return readme.replace('\n## Android\n', `\n${backendNote}\n\n## Android\n`);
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

echo Building the unsigned Android release APK...
pushd android
call gradlew.bat assembleRelease
set "SHARK_BUILD_RESULT=%ERRORLEVEL%"
popd
if not "%SHARK_BUILD_RESULT%"=="0" exit /b %SHARK_BUILD_RESULT%

if not exist "dist" mkdir "dist"
if exist "android\app\build\outputs\apk\release\app-release-unsigned.apk" (
  copy /y "android\app\build\outputs\apk\release\app-release-unsigned.apk" "dist\app-release-unsigned.apk" >nul
) else (
  echo The unsigned Android release APK was not produced.
  exit /b 1
)
if errorlevel 1 exit /b 1
echo.
echo Unsigned APK ready: %CD%\dist\app-release-unsigned.apk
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
  const hasBackend = normalized.some(([path]) => /^backend\//i.test(path));
  const project = Object.fromEntries(normalized.map(([path, content]) => [
    /^backend\//i.test(path) ? path : path.startsWith('www/') ? path : `www/${path}`,
    content,
  ]));
  const generatedIcon = normalized.find(([path]) => path === 'icons/icon-512.png' || path === 'public/icons/icon-512.png')?.[1];
  const encodedIcon = typeof generatedIcon === 'string' ? generatedIcon.match(/^data:image\/png;base64,([\s\S]+)$/i)?.[1] : null;
  const iconBytes = generatedIcon instanceof Uint8Array ? generatedIcon
    : encodedIcon ? Uint8Array.from(atob(encodedIcon), (char) => char.charCodeAt(0)) : brandIcon;
  if (iconBytes instanceof Uint8Array && iconBytes.length) project['resources/icon.png'] = iconBytes;
  project['package.json'] = JSON.stringify({
    name: slug,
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
  project['README-MOBILE.md'] = mobileReadme(appName, locale, hasBackend);
  return createProjectZip(project);
}
