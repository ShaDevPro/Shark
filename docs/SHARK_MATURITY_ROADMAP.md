# Shark — parcours vers un IDE de production

## Objectif

Faire évoluer Shark, en local et par tranches livrables, jusqu’à ce qu’il puisse créer depuis zéro des produits fonctionnels comparables en ambition à PitchSlide (SaaS web) et Halio (Android natif). Les dépôts de référence servent à comprendre le niveau visé; ils ne sont pas modifiés ni importés dans Shark.

La parité ne se déduit pas de la taille du code ou d’une belle maquette. Elle se mesure par des parcours utilisateur qui fonctionnent, des données cohérentes, des builds reproductibles et des vérifications automatisées. Un grand produit se construit sur plusieurs itérations avec revue du plan et des décisions.

## Références observées

- PitchSlide (`D:\Android projects\PitchSlide`) est une application SaaS Next.js/React/TypeScript. Son parcours principal va du prompt ou d’un document source au plan, puis à la génération, à l’édition et à l’export PPTX. Il comprend l’authentification, la persistance PostgreSQL/Prisma, des crédits et offres, des thèmes natifs, le partage, et plusieurs studios. L’historique montre que la fidélité des documents est une exigence centrale : texte, tableaux et images doivent garder leur ordre et leur contexte; fidélité stricte et synthèse IA restent deux traitements distincts; un changement de thème ne doit ni corrompre le contenu ni afficher un faux succès; l’export doit correspondre à l’éditeur.
- Halio (`D:\Android projects\Halio\Halio_Fonctionnel\halio`) est une application Android native Kotlin/Java, organisée en fonctionnalités et comptant environ 386 fichiers principaux selon l’arbre inspecté. Son cœur est un assistant local-first : historique de conversations, réponses en flux, mémoire locale, pièces jointes de documents et d’images, recherche/RAG, voix, génération d’images, réglages, thème clair/sombre et français/anglais/arabe avec RTL. La clé de fournisseur est conservée chiffrée sur l’appareil; le README courant indique qu’il n’y a pas de backend Halio.
- Halio comprend aussi un parcours spécialisé « Médecin de poche ». Sa documentation exige un moteur déterministe pour l’urgence et les contre-indications, des signaux d’alerte prioritaires, un profil santé à états explicites, aucune affirmation de diagnostic ni posologie, et une validation médicale du contenu. Shark ne doit pas générer de telles promesses à partir du seul prompt d’un modèle.
- L’historique PitchSlide documente des échecs concrets malgré des compilations réussies : images rattachées au mauvais texte, tableaux dont les en-têtes perdaient leur sens, thèmes génériques appliqués à tort, crédits vérifiés trop tard et états de succès affichés alors que l’enregistrement avait échoué. Ces cas deviennent des critères de contrôle dans Shark : vérifier le résultat réel et ses relations, pas seulement la présence des fichiers ou la réussite du compilateur.
- Ces références restent en lecture seule. Elles servent à définir et vérifier les deux démonstrateurs; leurs sources, secrets, données, marques et contenus ne sont pas importés dans Shark.

## Étapes et critères de sortie

Les parcours Web et Android sont deux axes de même priorité. Les jalons communs et les démonstrateurs avancent par tranches appariées; aucune plateforme ne bloque ou ne remplace l’autre. Le chantier de l’émulateur reste indépendant.

### 0. Plan de travail durable — socle en cours

- Shark peut enregistrer une vision, des utilisateurs, les plateformes, l’architecture, les décisions, les jalons, des tâches et leurs critères d’acceptation.
- Le plan est conservé avec le projet, relu dans les prochaines demandes, et consultable dans un onglet dédié.
- Une tâche terminée doit mentionner une preuve de vérification ou un accord explicite de l’utilisateur.
- Critère de sortie : redémarrer le serveur et rouvrir un projet conserve son plan et son historique de progression.

### 1. Espace de travail et récupération fiables

- Historique de changements par fichier (ajout, modification, suppression), comparaison de versions et retour arrière vérifié avant et après chaque tranche. Les fichiers source et le diff ligne par ligne restent à afficher pour approfondir une comparaison.
- Arborescence, recherche plein texte, recherche de symboles, lecture ciblée et modifications minimales sur de gros projets.
- Protection des secrets, des fichiers générés, des dépendances et des données locales.
- Critère de sortie : une modification limitée ne réécrit pas les parties sans rapport et peut être annulée sans perte.

### 2. Environnement d’exécution de vrai IDE

- Terminal de projet avec commandes, sortie en direct, code retour, annulation, délais, limites de ressources et conservation des journaux.
- Gestion explicite des dépendances : manifests et lockfiles, compatibilité de versions, cache local, reprise après échec réseau et mode hors ligne quand les artefacts existent.
- Services locaux isolés et reproductibles pour les projets qui demandent une base ou un backend.
- Premier runner Web npm ajouté : installation depuis package-lock, scripts build/test/lint/typecheck et scripts nommés, sortie capturée et temps limité. Vérification locale réussie avec `npm ci` puis `npm run build` dans un projet jetable; l’aperçu `dist/index.html` est bien récupéré. Une configuration npm Windows en double a été corrigée. Le runner reste un espace temporaire, pas encore un terminal général ni une isolation OS.
- Runner Android Gradle étendu aux tests JVM (`testDebugUnitTest`) et aux tests instrumentés (`connectedDebugAndroidTest`), avec détection d’un appareil via adb, rapports JUnit lus et journaux remontés à l’agent. Vérification locale réussie sur le starter : 1 test JVM exécuté, 0 échec, avec JDK 17 géré et SDK 37. Les tests instrumentés attendent un appareil ou émulateur; Shark n’en démarre pas encore.
- Critère de sortie : Shark peut installer ou réutiliser les dépendances d’un projet, lancer ses scripts et rapporter fidèlement le résultat.

### 3. Langages, frameworks et outils de qualité

- Web : JavaScript/TypeScript, React/Vite et Next.js, lint, vérification de types, tests unitaires et exécution serveur.
- Android : Kotlin natif, Compose ou vues existantes, Gradle, tests JVM et instrumentation, installation/inspection sur émulateur ou appareil quand disponible. Les tâches de tests JVM et instrumentés sont maintenant proposées à l’agent, mais attendent un cycle local réussi pour être considérées comme validées.
- Recherche technique sur la documentation officielle et les dépôts publics, avec versions et licences contrôlées.
- Critère de sortie : les projets sont compilés avec leurs outils réels; les contrôles détectent les erreurs avant la livraison.

### 4. Boucle autonome de réalisation et de debug

- Planifier une petite tranche verticale, inspecter le code utile, modifier, lancer les contrôles, lire les journaux et réparer la cause racine.
- Réexécuter les contrôles après réparation et ne pas annoncer une réussite sans résultat réel.
- Fixer des budgets de tentatives, préserver les changements précédents et demander l’accord nécessaire avant une intégration qui engage des services externes payants ou des données réelles.
- Critère de sortie : des échecs reproductibles sont diagnostiqués et corrigés automatiquement jusqu’à réussite ou jusqu’à un blocage expliqué avec les preuves disponibles.

#### Contrat de fiabilité Web

- Un build Vite réussi ne vaut pas validation de l’application : Shark ouvre l’HTML construit dans un navigateur Chromium installé (Chrome ou Edge) et vérifie qu’un contenu visible est réellement rendu, sans exception JavaScript.
- L’aperçu utilisateur est servi sur une adresse loopback IP propre au projet, en réutilisant le port Shark déjà ouvert; son origine reste distincte sans sous-domaine DNS ni port éphémère. Il ne passe plus par un `srcdoc` d’origine opaque qui empêchait les modules React de se monter. Chaque chargement possède un jeton et les messages tardifs d’un ancien rendu sont rejetés.
- Les commandes et vérifications sont réutilisées pour une empreinte de sources inchangée. Une réparation doit toucher une source avant un nouveau contrôle; aucune commande identique n’est relancée pour maquiller une absence de progrès.
- Les erreurs de code, de dépendances et d’infrastructure navigateur sont distinguées. Un navigateur indisponible ne déclenche pas de réécritures de l’application ni d’accusation portée contre le fournisseur IA.
- La réparation automatique dispose maintenant de dix étapes au maximum. Elle s’arrête plus tôt si l’agent ne change aucune source ou si deux corrections successives reproduisent exactement les mêmes erreurs; le dernier état des fichiers reste conservé et le motif d’arrêt est journalisé.
- Vérification locale du projet `Écrits` : build Vite réussi, aperçu réel rendu dans Chrome (racine React montée, texte visible, aucune erreur navigateur) et accès direct au port d’aperçu refusé sans origine Shark. Les parcours fonctionnels propres à chaque application restent à tester.

### 4a. Transparence du travail de l’agent

- Pendant la génération, afficher un fil d’activité concis : exploration, lecture/modification de fichiers, contrôle, commande Web ou Android, correction et résultat.
- Conserver les dernières étapes avec le message final pour rendre visible ce qui a effectivement été fait après la fin du flux.
- N’exposer que les actions, leur état et les journaux consultables à la demande; ne pas afficher le raisonnement interne ni déclarer une commande réussie sans résultat.
- Traduire l’interface de cette activité en français, anglais et arabe.
- Critère de sortie : pendant une demande et après sa fin, l’utilisateur peut distinguer les étapes effectuées, en cours, réussies et échouées, sans lire une sortie brute en continu.
- État : fil d’activité conservé dans les messages, états des contrôles automatiques visibles et consignes de compte rendu Markdown concis ajoutées en FR/EN/AR. Une revue visuelle du flux en navigateur reste à faire.

### 5. Qualité d’usage

- Validation des parcours réels, de l’accessibilité, des écrans étroits, du responsive, des thèmes clair/sombre et des traductions FR/EN/AR et RTL.
- Captures d’écran navigateur et Android pour contrôler les défauts visuels, avec revue des cas vides, chargement et erreur.
- Critère de sortie : les critères UI définis dans la tâche passent sur les tailles et langues ciblées.

## Démonstrateurs de maturité

Les deux démonstrateurs ont la même priorité. Les livrer en petites tranches appariées : une capacité commune (planification, fichiers, récupération, commandes et visibilité) est vérifiée sur les deux avant d’élargir l’un des produits. Le parcours Web ne doit jamais attendre la fin de l’Android, ni l’inverse.

### Web — produit SaaS inspiré de PitchSlide

Le démonstrateur doit être créé à partir d’un prompt dans Shark et livré comme un vrai projet multi-fichiers. Son parcours de présentation complet doit couvrir :

- un compte local, des préférences et des données persistées;
- un prompt qui produit un plan éditable, puis une présentation structurée;
- un éditeur de diapositives avec autosauvegarde, historique et modifications ciblées;
- un import de document où le mode fidèle préserve les éléments source et le mode synthèse est séparé, traçable et n’invente pas de faits;
- plusieurs thèmes réellement distincts dans l’éditeur comme dans le PPTX exporté; changer de thème ne relance pas une génération coûteuse sans l’indiquer;
- des états de chargement, d’erreur, de limite et d’enregistrement qui reflètent la réponse effective du backend;
- une interface FR/EN/AR avec RTL, un build reproductible et un ZIP qui contient le projet exécutable.

L’authentification distante, les paiements et les crédits payants ne sont déclarés terminés que si le backend, la persistance et les vérifications de paiement sont effectivement reliés. Les paiements sont d’abord testés en environnement sandbox. Le benchmark initial porte sur le flux complet de présentation; les autres studios peuvent être ajoutés en tranches ultérieures, sans être confondus avec le premier livrable.

### Android — application native inspirée de Halio

Le démonstrateur doit être une vraie application Kotlin/Jetpack Compose, compilée en APK debug depuis Shark, et non une WebView ou un paquet Capacitor. Son parcours assistant complet doit couvrir :

- navigation par fonctionnalités, états robustes, onboarding, réglages, thème clair/sombre et FR/EN/AR avec RTL;
- chat IA en flux, historique local modifiable et suppression fiable;
- gestion d’une clé choisie par l’utilisateur sans secret intégré au code ou à l’APK;
- pièces jointes, extraction de documents, réponses ancrées aux passages sources et recherche/RAG;
- voix et permissions demandées au moment utile, avec états d’erreur utilisables;
- tests des règles métier et du stockage. Ces contrôles établissent la capacité de Shark à créer l’app depuis zéro; les parcours instrumentés et la revue visuelle sont des validations supplémentaires de l’émulateur, indépendantes de cette capacité.

Un backend distant reste optionnel et doit être réellement raccordé quand il est choisi. Le mode local doit être honnête sur ses limites hors ligne. Le parcours médical spécialisé est un chantier distinct : pas de conseil diagnostique ou de médicament généré librement; les garde-fous déterministes, la source des données et la validation spécialisée sont des conditions préalables.

Le critère « depuis zéro » porte sur la capacité de Shark à planifier, créer, corriger, vérifier et livrer cette app depuis un prompt. Il se vérifie par les fichiers générés, les tests automatisés, le build APK et les parcours testables du projet; il ne dépend pas d’un émulateur intégré dans Shark.

### Porte de livraison commune aux deux exemples

Pour chacun des deux projets, Shark doit partir d’un prompt de référence conservé avec son plan, créer l’arborescence et le code, lancer les contrôles appropriés, corriger les erreurs dans un budget borné, puis remettre un artefact ouvrable. Pour PitchSlide, le ZIP doit se reconstruire et les tests Web doivent couvrir sauvegarde, import, édition, export et cohérence des données. Pour Halio, les tests unitaires Android doivent réussir et l’APK doit compiler avec le SDK local. Ces critères évaluent la création depuis zéro et ne requièrent aucun émulateur intégré à Shark. Une revue visuelle en émulateur peut améliorer la validation de l’interface, mais reste un chantier indépendant.

## Ordre d’exécution et statut des démonstrateurs

Le chantier est un parcours de plusieurs semaines, suivi par preuves et jalons, sans date de fin inventée. Les jalons Web et Android sont deux pistes de même priorité et avancent par tranches appariées; ils mesurent la capacité à produire les deux apps depuis zéro. L’émulateur n’en fait pas partie.

| Jalon | Travail et critère de sortie | État |
|---|---|---|
| 0 — Récupération sûre | Reprendre un projet, comparer les changements par fichier et restaurer une version sans perdre les modifications. Compléter les checkpoints locaux avant et après chaque tranche. | Partiel : comparaison des chemins et états de fichiers ajoutée; restauration testée sur projets Web et Android isolés; revue de diff ligne par ligne et parcours sur projets réels à faire |
| 1 — Builds et contrôles locaux, Web et Android à égalité | Valider le runner Web sur un projet reproductible et exécuter les tests unitaires Android; contrôler les rapports d’échec et les artefacts. Le build Gradle APK starter est déjà une preuve partielle du chemin Android. | Partiel : build Web fixture réussi; test Android 1/1 réussi; instrumentation sur appareil à faire |
| 2 — Démonstrateur Web/PitchSlide | Construire le flux plan → diapositives → édition et sauvegarde → thèmes → import fidèle ou synthèse distincte → export PPTX et ZIP. Sortie : parcours testé, données cohérentes entre éditeur et PPTX, projet ZIP reconstructible. | À faire, même priorité que le jalon Android |
| 3 — Démonstrateur Android/Halio | Construire en tranches une vraie app native : chat en flux, historique local, configuration sûre d’une clé, documents et réponses sourcées, puis voix, langues FR/EN/AR et RTL. Garder la partie médicale hors périmètre. Sortie : projet généré depuis un prompt, tests métier réussis et APK debug reproductible. | À faire, même priorité que le jalon Web |
| 4 — Porte de maturité | Rejouer les deux prompts depuis un état propre, prouver restauration, contrôles et livrables : ZIP PitchSlide reconstructible et APK Halio compilée; corriger les défauts trouvés. La sortie de ce jalon établit si Shark sait produire les deux apps depuis zéro. | À faire |

Les jalons 2 et 3 sont deux produits distincts construits progressivement. La réussite d’un build de starter prouve le toolchain Android, pas la parité avec Halio. La présence de fichiers ou une belle prévisualisation ne prouve pas la parité avec PitchSlide.

## Chantier séparé : émulateur Android interactif dans Shark

Ce chantier améliore l’aperçu et la vérification visuelle des apps Android; il n’est ni une dépendance ni un critère de réussite des démonstrateurs depuis zéro. Il peut être planifié séparément sans repousser les builds APK ni la création web.

- Intégrer l’émulateur local et une image Android sans installer de composants inutiles.
- Afficher l’écran du téléphone dans l’interface web locale de Shark et transmettre les clics tactiles et les touches clavier.
- Installer, lancer, arrêter et relancer l’APK; présenter clairement les états d’erreur et capturer l’écran pour la revue visuelle.
- Tester ce parcours d’interaction comme une fonction distincte de Shark, sans le confondre avec les tests de génération des projets.

Statut : reporté, conformément à la demande de traiter le chantier de création d’apps séparément.

## Audit de reprise — 30 novembre 2026

Le stockage local contient un projet Android complet, `Interventions` (39 fichiers, une version). L’agent IDE reçoit bien ses sources et expose les outils de lecture, de recherche, de modification et de build. Un ancien élément d’index sans fichier source a été retiré.

Le contrôle d’Interventions s’arrête avant Gradle : ses ressources françaises ne contiennent pas cinq chaînes présentes dans la ressource de base, et aucun test JVM n’est fourni. Le projet n’a pas été modifié pendant ce contrôle. L’audit a aussi aligné Shark sur les exigences d’AGP 9.6.0 : Gradle 9.8.2, JDK 17, Android Platform 37 et Build Tools 37.0.0. Le chantier émulateur reste reporté.

## État de référence avant l’audit

Shark possède déjà une base locale de génération et d’édition de fichiers, de recherche Web/GitHub publique, de validation structurelle et de builds Web/Android. Le plan durable, un runner npm Web et un runner Gradle Android avec tests JVM/instrumentés sont ajoutés. Le build Web fixture et le test JVM Android du starter sont validés localement; la restauration de versions a aussi été exercée sur deux projets temporaires, Web et Android. Les chemins et états des fichiers changés apparaissent maintenant dans l’historique, mais pas encore le diff ligne par ligne. Le plan a été relu depuis un nouveau processus sur un espace de stockage temporaire. Le gestionnaire local Java/SDK est installé sous `server/data/toolchain` : JDK 17, Android Platform 37, Build Tools 36.0.0, platform-tools, cmdline-tools et licences locales. Un APK debug du starter natif a été compilé avec Gradle 9.6.0, AGP 9.5.3 et Compose/Kotlin 2.4.20; l’artefact de contrôle mesurait 11,7 Mo. Le téléchargement Gradle est vérifié par SHA-256 et utilise PowerShell en repli lorsque Node ne peut pas joindre la redirection GitHub. Le starter Android contient maintenant les ressources couleur et les icônes adaptatives requises. L’environnement n’offre toujours pas de terminal général, de services locaux pour backend, de tests de parcours via navigateur ni d’émulateur Android intégré; les versions restent des snapshots JSON plutôt que des checkpoints Git. Les autres critères restent à implémenter et vérifier.

## Référence pour le chantier émulateur

Au démarrage de ce chantier séparé, étudier `emuly-main` comme référence pour remplacer l’aperçu statique Android par un émulateur utilisable dans Shark. Réutiliser uniquement les mécanismes nécessaires à un usage local, inspecter leurs exigences de sécurité et d’exécution, puis réaliser la tranche d’émulateur interactive décrite plus haut.
