import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createNativeAndroidStarterFiles, validateNativeAndroidFiles } from './engine/native-android.js';
import { applyProjectBranding } from './engine/branding.js';

const catalogRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), 'templates', 'android-native');
const records = [
  {
    slug: 'tableau-de-taches', thumbnail: 'thumbnail.svg',
    name: 'Tableau de tâches', nameEn: 'Task board', nameAr: 'لوحة المهام',
    description: 'Une app de tâches native avec suivi de progression, catégories et état réactif.',
    descriptionEn: 'A native task app with progress tracking, categories, and reactive state.',
    descriptionAr: 'تطبيق مهام أصلي مع متابعة التقدم والفئات وحالة تفاعلية.',
  },
  {
    slug: 'budget-personnel', thumbnail: 'thumbnail.svg',
    name: 'Budget personnel', nameEn: 'Personal budget', nameAr: 'الميزانية الشخصية',
    description: 'Un tableau de bord financier natif avec dépenses, revenus et budget mensuel.',
    descriptionEn: 'A native finance dashboard with expenses, income, and a monthly budget.',
    descriptionAr: 'لوحة مالية أصلية تعرض المصروفات والدخل والميزانية الشهرية.',
  },
  {
    slug: 'boutique-mobile', thumbnail: 'thumbnail.svg',
    name: 'Boutique mobile', nameEn: 'Mobile shop', nameAr: 'متجر الهاتف',
    description: 'Un catalogue Android avec fiches produits, prix et panier interactif.',
    descriptionEn: 'An Android catalog with product cards, prices, and an interactive cart.',
    descriptionAr: 'كتالوج Android مع بطاقات المنتجات والأسعار وسلة تفاعلية.',
  },
];

const validSlug = (value) => records.some((record) => record.slug === value);

export async function listNativeAndroidTemplates() {
  return records.map(({ slug, name, nameEn, nameAr, description, descriptionEn, descriptionAr }) => ({
    slug, name, nameEn, nameAr, description, descriptionEn, descriptionAr,
  }));
}

export async function getNativeAndroidTemplateThumbnail(slug) {
  if (!validSlug(slug)) return null;
  const data = await fs.readFile(path.join(catalogRoot, slug, 'thumbnail.svg')).catch(() => null);
  return data ? { data, contentType: 'image/svg+xml' } : null;
}

export async function getNativeAndroidTemplate(slug, projectId, locale = 'fr') {
  if (!validSlug(slug)) return null;
  const metadata = records.find((record) => record.slug === slug);
  const files = await createNativeAndroidStarterFiles(projectId);
  const packageName = files['app/build.gradle.kts']?.match(/namespace\s*=\s*["']([^"']+)["']/)?.[1];
  if (!packageName) throw new Error('The Android starter is missing its package namespace.');
  const packagePath = packageName.replaceAll('.', '/');
  delete files[`app/src/main/java/${packagePath}/data/model/HomeContent.kt`];

  const sourceRoot = path.join(catalogRoot, slug, 'files');
  async function visit(directory, relative = '') {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      if (entry.name === '.DS_Store' || entry.isSymbolicLink()) continue;
      const filePath = relative ? `${relative}/${entry.name}` : entry.name;
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(absolute, filePath);
        continue;
      }
      const data = await fs.readFile(absolute, 'utf8');
      const packagePrefix = 'app/src/main/java/com/shark/app/';
      const outputPath = filePath.startsWith(packagePrefix)
        ? `app/src/main/java/${packagePath}/${filePath.slice(packagePrefix.length)}`
        : filePath;
      files[outputPath] = data.replaceAll('com.shark.app', packageName);
    }
  }
  await visit(sourceRoot);
  const starterTestPath = `app/src/test/java/${packagePath}/data/repository/LocalAppRepositoryTest.kt`;
  delete files[starterTestPath];
  const repositoryMethod = {
    'tableau-de-taches': 'loadTasks',
    'budget-personnel': 'loadMovements',
    'boutique-mobile': 'loadProducts',
  }[slug];
  files[starterTestPath] = `package ${packageName}.data.repository\n\nimport kotlinx.coroutines.runBlocking\nimport org.junit.Assert.assertTrue\nimport org.junit.Test\n\nclass LocalAppRepositoryTest {\n    @Test\n    fun defaultRepositoryProvidesItems() = runBlocking {\n        assertTrue(LocalAppRepository().${repositoryMethod}().isNotEmpty())\n    }\n}\n`;

  const manifestPath = 'app/src/main/AndroidManifest.xml';
  files[manifestPath] = files[manifestPath].replace('android:label="Shark App"', 'android:label="@string/app_name"');
  const language = ['fr', 'en', 'ar'].includes(locale) ? locale : 'fr';
  const name = language === 'en' ? metadata.nameEn : language === 'ar' ? metadata.nameAr : metadata.name;
  const summary = language === 'en' ? metadata.descriptionEn : language === 'ar' ? metadata.descriptionAr : metadata.description;
  files['app/src/main/res/values-fr/strings.xml'] = files['app/src/main/res/values/strings.xml'];
  const branded = applyProjectBranding({ target: 'android-native', name, summary, messages: [] }, files, { force: true });
  Object.assign(files, branded.files);
  const readmeIntro = language === 'en'
    ? `# ${name}\n\nA native Android application built with Kotlin, Jetpack Compose, ViewModel, StateFlow, and a repository-backed local data layer. Open this folder in Android Studio and run the app configuration. On Windows, use gradlew.bat assembleDebug to build the debug APK.`
    : language === 'ar'
      ? `# ${name}\n\nتطبيق Android أصلي باستخدام Kotlin وJetpack Compose وViewModel وStateFlow وطبقة بيانات محلية عبر Repository. افتح هذا المجلد في Android Studio وشغّل إعداد التطبيق. على Windows استخدم gradlew.bat assembleDebug لإنشاء APK للتصحيح.`
      : `# ${name}\n\nApplication Android native avec Kotlin, Jetpack Compose, ViewModel, StateFlow et couche de données locale via un repository. Ouvrez ce dossier dans Android Studio et lancez la configuration de l’application. Sous Windows, exécutez gradlew.bat assembleDebug pour créer l’APK debug.`;
  const artifactNote = language === 'en'
    ? 'The APK is written to app/build/outputs/apk/debug/app-debug.apk.'
    : language === 'ar'
      ? 'يُحفظ ملف APK في app/build/outputs/apk/debug/app-debug.apk.'
      : 'L’APK est créé dans app/build/outputs/apk/debug/app-debug.apk.';
  const testNote = language === 'en'
    ? 'Run gradlew.bat testDebugUnitTest to execute the repository unit test.'
    : language === 'ar'
      ? 'شغّل gradlew.bat testDebugUnitTest لتنفيذ اختبار المستودع.'
      : 'Exécutez gradlew.bat testDebugUnitTest pour lancer le test du repository.';
  files['README.md'] = `${readmeIntro}\n\n${artifactNote}\n\n${testNote}\n`;

  const issues = validateNativeAndroidFiles(files, true);
  const totalBytes = Object.values(files).reduce((sum, value) => sum + Buffer.byteLength(value), 0);
  if (issues.length || Object.keys(files).length > 80 || totalBytes > 25 * 1024 * 1024) {
    throw new Error(issues[0] || 'The selected Android template exceeds the import limits.');
  }
  return { metadata, files, name };
}
