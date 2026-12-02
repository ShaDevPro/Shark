const normalize = (text) => String(text || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[\u064b-\u065f\u0670]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .toLocaleLowerCase('fr')
  .replace(/\s+/g, ' ')
  .trim();

const product = /\b(apps?|applications?|sites?|website|web app|pages?|interfaces?|outils?|jeux?|portfolios?|calculatrices?|dashboards?|tableaux de bord|backends?|back[\s-]?end|apis?|servers?|services?)\b/;
const arabicProduct = /(?:تطبيق|موقع|صفحة|واجهة|أداة|لعبة|محفظة أعمال|حاسبة|لوحة تحكم|منصة|خادم|خدمات)/;
const greeting = /^(bonjour|salut|coucou|bonsoir|hello|hi|hey|yo|مرحبا|مرحباً|اهلا|اهلاً|السلام عليكم)(?:\s+shark)?$/;
const questionLead = /^(comment|pourquoi|qu'est-ce|qu'est ce|c'est quoi|que fait|quel|quelle|quels|quelles|est-ce que|est ce que|peux-tu|peux tu|tu peux|can you|what|how|why|who|explique|explique-moi|parle-moi|dis-moi)\b/;
const questionLeadArabic = /^(?:كيف|لماذا|ما|ماذا|هل|من|اشرح|ما هو|ما هي)/;
const directBuild = /^(?:cre(?:e|er)(?:-moi)?|constru(?:is|ire)(?:-moi)?|developpe(?:r|-moi)?|genere(?:r)?|concois|concevoir|fabrique(?:r)?|realise(?:r)?|fais-moi|(?:build|create|make|design|develop|generate)(?:\s+me)?)\b/;
const directBuildArabic = /^(?:انشئ|انشي|اصنع|ابن|ابني|طور|صمم|قم بانشاء|اعمل لي)/;
const politeBuild = /^(?:(?:peux-tu|peux tu|tu peux|could you|can you)(?:\s+me)?|est-ce que tu peux|est ce que tu peux)\s+(?:creer|construire|developper|generer|faire|concevoir|build|create|make|design|develop|generate)\b/;
const politeBuildArabic = /^(?:هل يمكنك|ممكن|تقدر|هل تستطيع)(?:\s+ان)?\s+(?:تنشئ|انشئ|تبني|تصمم|تطور|تعمل)/;
const editAction = /^(?:ajoute|ajouter|ajoutons|modifie|modifier|change|changer|remplace|remplacer|supprime|supprimer|enleve|enlever|corrige|corriger|ameliore|ameliorer|optimise|optimiser|rends|rendre|utilise|utiliser|ajuste|ajuster|mets|mettre|add|change|update|remove|delete|fix|improve|replace|use|make)\b/;
const editActionArabic = /^(?:اضف|عدل|غير|استبدل|احذف|حسن|اصلح|اجعل|استخدم)/;
const politeEdit = /^(?:(?:peux-tu|peux tu|tu peux|could you|can you)(?:\s+me)?|est-ce que tu peux|est ce que tu peux)\s+(?:ajouter|modifier|changer|remplacer|supprimer|enlever|corriger|ameliorer|optimiser|revoir|reviser|refaire|add|change|update|remove|fix|improve|review|revise|redo|rework|replace|make)\b/;
const projectAccessCheck = /\b(?:acces|access|accede|acceder|accessible|see|voir|vois|inspect|inspecte|inspecter|verifie|verifier|check|verify|read|lis|lire|examine|examiner|explore|explorer)\b.{0,90}\b(?:projet|project|fichier|fichiers|file|files|code|source|application|app)\b|\b(?:as-tu|as tu|tu as|t['’]as|do you have|can you|peux-tu|peux tu|est-ce que tu peux|est ce que tu peux)\b.{0,80}\b(?:acces|access|accede|acceder|accessible|see|voir)\b.{0,50}\b(?:projet|project|fichier|fichiers|file|files|code|source|application|app)\b|(?:هل|تستطيع|يمكنك).{0,35}(?:الوصول|رؤية|فحص|قراءة).{0,35}(?:المشروع|ملفات|الكود|التطبيق)/u;
const wantsProject = /^(?:je veux|je souhaite|j'aimerais|je voudrais|i want)\s+(?:(?:que tu\s+)?(?:creer|construire|developper|generer|concevoir|faire)\s+)?(?:un|une|mon|ma|mes|des|a|an|the|app|application|site|website|page|interface|outil|jeu|portfolio|calculatrice|dashboard)\b/;
const wantsProjectArabic = /^(?:اريد|ارغب|اتمنى)(?:\s+(?:ان|في|لي))?(?:\s+(?:انشئ|انشاء|ابني|بناء|اصمم|تصميم|اطور|تطوير))?\s*(?:لي\s*)?(?:تطبيق|موقع|صفحة|واجهة|اداة|لعبة|منصة)/;
const productStart = /^(?:a|an|the|un|une|mon|ma|mes|des|le|la|l')?\s*(?:apps?|applications?|sites?|website|web app|pages?|interfaces?|outils?|jeux?|portfolios?|calculatrices?|dashboards?|tableaux de bord|backends?|back[\s-]?end|apis?|servers?|services?)\b/;
const productStartArabic = /^(?:تطبيق|موقع|صفحة|واجهة|أداة|لعبة|محفظة أعمال|حاسبة|لوحة تحكم|منصة|خادم|خدمات)/;

/** Routes project creation or an action on the selected project away from general chat. */
export function isProjectPrompt(text, { existingProject = false } = {}) {
  const prompt = normalize(text).replace(/^(bonjour|salut|coucou|bonsoir|hello|hi|hey|yo|bonjour shark|salut shark|مرحبا|مرحباً|السلام عليكم)[\s,!.:-]*/i, '').trim();
  if (!prompt) return false;
  if (existingProject) {
    if (projectAccessCheck.test(prompt)) return true;
    if (editAction.test(prompt) || politeEdit.test(prompt) || editActionArabic.test(prompt)) return true;
    const refersToProject = /\b(?:apk|android|apps?|applications?|sites?|website|web app|project|projet|interface|ui|ux|ecrans?|pages?|boutons?|fonctionnalites?|features?|screens?|buttons?|layout|design|code|gradle|kotlin|compose)\b|(?:تطبيق|موقع|مشروع|واجهة|شاشة|وظيفة|ميزات|اندرويد|أندرويد)/u.test(prompt);
    const refersToCurrentItem = /\b(?:this|that|it|these|those|everything|all of this|all this|ceci|cela|ca|tout ca|tout cela|l['’]ensemble|mon|ma|mes|notre|cette|cet|ces)\b|(?:هذا|هذه|ذلك|كل هذا|كل ذلك)/u.test(prompt);
    const projectAction = /\b(?:add|change|update|modify|remove|delete|fix|improve|review|revise|redo|rework|rewrite|refactor|complete|finish|implement|build|compile|create|optimize|replace|ajouter|modifier|changer|supprimer|corriger|ameliorer|revoir|reviser|refaire|reprendre|reformuler|refactoriser|terminer|completer|implementer|construire|compiler|creer|optimiser|remplacer)\w*\b|(?:اضف|عدل|غير|حسن|اصلح|راجع|حذف|اكمل|ابن|انشئ|طور)/u.test(prompt);
    const dissatisfaction = /(?:not what.{0,35}(?:expected|wanted)|not as (?:expected|intended)|doesn['’]?t meet|falls? short|far from|not (?:professional|premium|polished|good enough)|loin d['’]?etre|pas assez|pas ce que.{0,35}(?:attend|voulais|esperais)|ne\s+(?:correspond|convient|fonctionne|marche)\s+pas|decu|decevant|insatisfait|moche|amateur|n['’]?est pas.{0,30}(?:pro|premium|correct|complet|fini)|غير\s+(?:احترافي|مكتمل|جيد)|لا\s+يعمل|لا\s+يلبي|بعيد\s+عن|مخيب)/u.test(prompt);
    if ((refersToProject || refersToCurrentItem) && (projectAction || dissatisfaction)) {
      const generalQuestion = (questionLead.test(prompt) || questionLeadArabic.test(prompt)) && !politeEdit.test(prompt) && !directBuild.test(prompt) && !directBuildArabic.test(prompt);
      if (!generalQuestion) return true;
    }
  }
  if (!product.test(prompt) && !arabicProduct.test(prompt)) return false;

  const hasDetailedBuild = /\b(avec|pour|qui|permet|incluant|comprenant|inclus|featuring|with|for)\b/.test(prompt)
    || /(?:مع|الذي|التي|يسمح|يتضمن|يحتوي)/.test(prompt) || prompt.length > 48;
  const isPoliteBuild = (politeBuild.test(prompt) || politeBuildArabic.test(prompt))
    && (hasDetailedBuild || product.test(prompt) || arabicProduct.test(prompt));
  if ((questionLead.test(prompt) || questionLeadArabic.test(prompt)) && !isPoliteBuild && !politeEdit.test(prompt) && !directBuild.test(prompt) && !directBuildArabic.test(prompt)) return false;
  if (/\b(comment|pourquoi|comprendre|expliquer|savoir)\b/.test(prompt) && !isPoliteBuild && !directBuild.test(prompt)) return false;
  if (/[?؟]$/.test(prompt) && !directBuild.test(prompt) && !directBuildArabic.test(prompt) && !isPoliteBuild && !wantsProject.test(prompt) && !wantsProjectArabic.test(prompt)) return false;
  if (directBuild.test(prompt) || directBuildArabic.test(prompt) || isPoliteBuild || wantsProject.test(prompt) || wantsProjectArabic.test(prompt)) return true;
  return productStart.test(prompt) || productStartArabic.test(prompt);
}

/** Routes explicit APK build requests on an open native Android project to the IDE agent. */
export function isAndroidBuildPrompt(text) {
  const prompt = normalize(text);
  const mentionsAndroid = /\b(?:apk|android|android app|application android)\b|(?:اندرويد|أندرويد|تطبيق)/u.test(prompt);
  const asksToBuild = /\b(?:build|compile|compil\w*|assemble|generate|creer|construire|produire|telecharger|download|exporter)\b|(?:انش|ابن|كون|حمل|تجميع|جمع)/u.test(prompt);
  return mentionsAndroid && asksToBuild;
}

/** Distinguishes a native mobile app request from a responsive mobile website. */
export function isMobileProjectPrompt(text) {
  const prompt = normalize(text);
  const explicitMobileApp = /(?:\b(?:app|application|application native|native app|mobile app|mobile application|iphone app|ipad app|android app|ios app)\b.{0,32}\b(?:mobile|native|android|ios|iphone|ipad|apk|ipa)\b|\b(?:mobile|native|android|ios|iphone|ipad|apk|ipa)\b.{0,32}\b(?:app|application)\b|\b(?:apk|ipa|pwa)\b)/;
  if (explicitMobileApp.test(prompt)) return true;
  if (/(?:تطبيق|برنامج).{0,28}(?:هاتف|موبايل|جوال|اندرويد|ايفون|ios|apk|ipa)|(?:هاتف|موبايل|جوال|اندرويد|ايفون|ios|apk|ipa).{0,28}(?:تطبيق|برنامج)/.test(prompt)) return true;
  return false;
}

/** Short no-cost replies for visitors who have not signed in yet. */
export function localConversationReply(text) {
  const prompt = normalize(text).replace(/[.!?…]+$/g, '').trim();
  if (greeting.test(prompt)) {
    if (/[\u0600-\u06ff]/.test(prompt)) return 'مرحباً! أنا Shark. صِف التطبيق أو الموقع الذي تريد إنشاءه وسأجهّز لك نسخة أولى متكاملة.';
    return /^(hello|hi|hey|yo)/.test(prompt)
      ? 'Hello! I’m Shark. Describe the app or website you have in mind and I’ll build a complete first version.'
      : 'Bonjour ! Je suis Shark. Décris l’app ou le site que tu veux créer, et je prépare une première version complète.';
  }
  if (/^(merci|merci beaucoup|thanks|thank you|شكرا|شكراً|شكرا جزيلا)$/.test(prompt)) {
    if (/^(thanks|thank you)$/.test(prompt)) return 'You’re welcome. Describe your next project whenever you’re ready.';
    if (/[\u0600-\u06ff]/.test(prompt)) return 'على الرحب والسعة. صِف مشروعك التالي متى أردت.';
    return 'Avec plaisir. Quand tu veux, décris simplement ton prochain projet.';
  }
  if (/(ماذا يمكنك ان تفعل|ماذا تستطيع|مساعدة|ساعدني)/.test(prompt)) return 'أحوّل وصفك إلى موقع أو تطبيق ويب متكامل. يمكنك بعد ذلك تحسينه في المحادثة وتنزيل ملفات المشروع بصيغة ZIP.';
  if (/^(what can you do|help)$/.test(prompt)) return 'I turn your description into a complete website or web app. Then you can refine it in chat and download the source as a ZIP.';
  if (/^(que peux-tu faire|que peux tu faire|tu fais quoi|aide|help|what can you do)$/.test(prompt)) {
    return 'Je transforme une description en site ou en application web complète. Ensuite, tu peux l’affiner dans le chat et télécharger le code source en ZIP.';
  }
  return '';
}
