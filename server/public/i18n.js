const messages = {
  en: {
    'Shark — Créez des apps et des sites web avec l\'IA': 'Shark — Build apps and websites with AI',
    'Décrivez votre idée. Shark construit votre app ou votre site et vous laisse le faire évoluer.': 'Describe your idea. Shark builds your app or website and helps you keep improving it.',
    'Langue de l’interface': 'Interface language', 'Langue': 'Language', 'Serveur': 'Server',
    'Configuration locale': 'Local setup', 'Fermer la configuration': 'Close setup', 'Configurer l’IA': 'Configure AI',
    'Connectez un fournisseur IA. Les clés restent sur ce PC et ne sont jamais ajoutées aux projets ni aux ZIP.': 'Connect an AI provider. Keys stay on this PC and are never added to projects or ZIPs.',
    'Node.js, Java, SDK, stockage et réseau': 'Node.js, Java, SDK, storage, and network',
    'Vérifications locales': 'Local checks', 'Fournisseur IA': 'AI provider', 'Clé API': 'API key', 'Adresse de l’API': 'API address',
    'Fournisseurs principaux': 'Popular providers', 'Autres fournisseurs': 'More providers', 'Serveurs locaux': 'Local servers', 'Endpoint personnalisé': 'Custom endpoint',
    'Ollama (local)': 'Ollama (local)', 'LM Studio (local)': 'LM Studio (local)', 'OpenAI compatible (custom)': 'OpenAI compatible (custom)', 'Clé API facultative': 'Optional API key',
    'Adresse préconfigurée pour le fournisseur ; modifiable pour un proxy ou un serveur local.': 'The provider default address; change it to use a proxy or a local server.', 'Ajoutez l’adresse du fournisseur personnalisé.': 'Enter the custom provider address.',
    'Aucune clé requise': 'No API key required', 'Laissez vide pour conserver la clé déjà enregistrée.': 'Leave this blank to keep the saved key.',
    'Ce fournisseur fonctionne sans clé API.': 'This provider works without an API key.', 'Une clé API est requise pour la première configuration.': 'An API key is required for the first setup.',
    'Shark vérifie la connexion et détecte les modèles avant d’enregistrer les paramètres sur ce PC. Votre fournisseur peut appliquer ses propres coûts et limites.': 'Shark checks the connection and finds available models before saving settings on this PC. Provider pricing and limits may apply.',
    'Plus tard': 'Later', 'Vérifier et enregistrer': 'Verify and save', 'Configuration IA enregistrée sur ce PC.': 'AI settings saved on this PC.',
    'Détection des modèles disponibles…': 'Finding available models…', 'Modèles détectés et configuration enregistrée sur ce PC.': 'Models found and settings saved on this PC.',
    'Aucun modèle détecté — configurez un fournisseur IA.': 'No models found — configure an AI provider.',
    'Configurez un fournisseur IA pour choisir un modèle.': 'Configure an AI provider to choose a model.',
    'Connexion au fournisseur IA vérifiée.': 'AI provider connection verified.', 'Vérification de la clé…': 'Checking key…',
    'Serveur local': 'Local server', 'Prêt': 'Ready', 'Indisponible': 'Unavailable', 'SDK Android': 'Android SDK', 'Stockage des projets': 'Project storage', 'SDK détecté': 'SDK detected', 'SDK introuvable': 'SDK not found',
    'Plateforme prête': 'Android platform ready', 'Plateforme manquante': 'Android platform missing', 'Outils de build prêts': 'Build tools ready', 'Outils de build manquants': 'Build tools missing',
    'Espace accessible': 'Storage available', 'Espace inaccessible': 'Storage unavailable', 'Java détecté': 'Java detected', 'Java introuvable': 'Java not found',
    'Connexion réseau': 'Network connection', 'Connexion détectée': 'Connection detected', 'Hors ligne': 'Offline', 'Fournisseur joignable': 'AI provider reachable', 'Fournisseur inaccessible': 'AI provider unreachable',
    'Outils Android locaux': 'Local Android tools', 'Intégrez Java et le SDK Android aux données locales de Shark pour compiler les APK sur ce PC. Aucun émulateur n’est installé.': 'Add Java and the Android SDK to Shark’s local data to build APKs on this PC. The web emulator can be installed from a native Android project preview.',
    'J’accepte les conditions des composants Android si Shark doit télécharger ou installer les paquets manquants.': 'I accept the Android component terms if Shark needs to download or install missing packages.',
    'Progression de l’intégration des outils Android': 'Android tools setup progress', 'Vérification des outils locaux…': 'Checking local tools…',
    'Intégrer à Shark': 'Add to Shark', 'Installer dans Shark': 'Install in Shark', 'Outils déjà intégrés': 'Tools already integrated',
    'Émulateur arrêté': 'Emulator stopped', 'Émulateur prêt': 'Emulator ready', 'Démarrage en cours': 'Starting', 'Démarrer l’émulateur': 'Start emulator',
    'L’installation démarrera dès que le téléphone Android sera prêt.': 'Installation will start as soon as the Android phone is ready.',
    'Attente du démarrage du téléphone Android…': 'Waiting for the Android phone to finish starting…',
    'Le téléphone Android est arrêté.': 'The Android phone is stopped.',
    'Le démarrage Android a dépassé le délai autorisé.': 'Android startup exceeded the time limit.',
    'Le projet Android a changé pendant l’attente.': 'The Android project changed while waiting.',
    'Le démarrage Android a échoué.': 'Android startup failed.',
    'Compiler et installer l’APK': 'Build and install APK', 'Sélectionner un élément': 'Select an element', 'Actualiser': 'Refresh',
    'J’accepte les licences Android requises pour télécharger l’émulateur et son image système. Le téléchargement peut dépasser 1 Go.': 'I accept the Android licenses required to download the emulator and its system image. The download may exceed 1 GB.',
    'Émulateur Android local': 'Local Android emulator', 'Démarrez un téléphone Android réel dans Shark, installez l’APK puis naviguez avec la souris.': 'Start a real Android phone in Shark, install the APK, then navigate with your mouse.',
    'Écran de l’émulateur Android': 'Android emulator screen', 'Chargement de l’écran…': 'Loading screen…', 'Retour': 'Back', 'Accueil': 'Home', 'Applications récentes': 'Recent apps',
    'Vérification des composants Android…': 'Checking Android components…', 'Android SDK et Platform Tools sont requis sur ce PC.': 'Android SDK and Platform Tools are required on this PC.',
    'Les composants sont prêts. Démarrez le téléphone Android.': 'The components are ready. Start the Android phone.', 'Android 36 nécessite le téléchargement des composants de l’émulateur.': 'Android 36 requires downloading the emulator components.',
    'Préparation du téléphone Android local…': 'Preparing the local Android phone…', 'Vérification des outils Android…': 'Checking Android tools…',
    'Compilation de l’APK et installation sur le téléphone…': 'Building the APK and installing it on the phone…', 'Compilation de l’APK du projet…': 'Building the project APK…',
    'Installation de l’application sur le téléphone…': 'Installing the app on the phone…', 'Vérification des licences Android…': 'Checking Android licenses…',
    'Téléchargement de l’image Android 36 et des outils…': 'Downloading the Android 36 image and tools…', 'Installation des composants Android…': 'Installing Android components…',
    'Création du téléphone virtuel Shark…': 'Creating the Shark virtual phone…', 'Composants Android prêts.': 'Android components are ready.',
    'Démarrage du téléphone Android…': 'Starting the Android phone…', 'Téléphone Android prêt.': 'Android phone is ready.', 'Terminé.': 'Done.', 'Échec': 'Failed',
    'Mise au format du téléphone Android…': 'Configuring the Android display…', 'Format d’écran Android': 'Android display format',
    'Préparation de l’instantané Android propre…': 'Preparing a clean Android snapshot…', 'Réinitialisation du téléphone virtuel pour le nouveau projet…': 'Resetting the virtual phone for the new project…',
    'Téléphone': 'Phone', 'Tablette': 'Tablet', 'TV': 'TV', 'Basculer l’orientation': 'Rotate orientation', 'Portrait': 'Portrait', 'Paysage': 'Landscape', 'Taille du téléphone': 'Device size',
    'Démarrer': 'Start', 'Installer l’APK': 'Install APK', 'Actualiser l’écran': 'Refresh screen', 'Arrêter l’émulateur': 'Stop emulator',
    'Commandes du téléphone Android': 'Android device controls', 'Android TV : écran 16:9 simulé; le lanceur Android TV dédié n’est pas encore intégré.': 'Android TV: 16:9 display simulation; the dedicated Android TV launcher is not integrated yet.',
    'Format d’écran Android non pris en charge.': 'This Android display format is not supported.',
    'L’instantané Android propre n’a pas pu être enregistré.': 'The clean Android snapshot could not be saved.', 'Le téléphone Android n’a pas repris son instantané propre à temps.': 'The Android phone did not restore its clean snapshot in time.',
    'Démarrez l’émulateur Android avant de changer son format d’écran.': 'Start the Android emulator before changing its display format.',
    'Orientation Android non prise en charge.': 'This Android orientation is not supported.',
    'Le téléphone Android est prêt. Installez l’APK pour commencer à le tester.': 'The Android phone is ready. Install the APK to start testing it.',
    'Le téléphone Android est déjà démarré.': 'The Android phone is already running.', 'APK installé et lancé sur le téléphone Android.': 'APK installed and launched on the Android phone.',
    'Un autre projet utilise le téléphone virtuel. Démarrer ici réinitialisera le téléphone et basculera vers ce projet.': 'Another project is using the virtual phone. Starting here resets the phone and switches to this project.',
    'Un autre projet prépare son téléphone virtuel. Réessayez dans un instant.': 'Another project is preparing its virtual phone. Try again in a moment.',
    'Un autre projet est en cours de démarrage sur l’émulateur Android. Réessayez dans un instant.': 'Another project is starting on the Android emulator. Try again in a moment.',
    'Un autre compte utilise actuellement l’émulateur Android. Arrêtez-le depuis le projet qui l’a démarré.': 'Another account is using the Android emulator. Stop it from the project that started it.',
    'L’émulateur Android est arrêté.': 'The Android emulator is stopped.', 'Cliquez sur un composant de l’application pour le transmettre à Shark.': 'Click an app component to share it with Shark.',
    'Élément Android sélectionné. Décrivez le changement souhaité dans le chat.': 'Android element selected. Describe the change you want in the chat.',
    'Élément Android sélectionné. Décrivez maintenant la modification à apporter dans le chat.': 'Android element selected. Now describe the change you want in the chat.',
    'SDK Android avec émulateur et adb introuvable sur ce PC.': 'Android SDK with emulator and adb could not be found on this PC.',
    'Installez d’abord Android Studio ou ajoutez Android SDK et Platform Tools à ce PC.': 'Install Android Studio or add Android SDK and Platform Tools to this PC first.',
    'Les outils de ligne de commande Android (sdkmanager et avdmanager) sont requis pour préparer l’émulateur.': 'Android command-line tools (sdkmanager and avdmanager) are required to prepare the emulator.',
    'Acceptez les licences Android avant de télécharger les composants de l’émulateur.': 'Accept the Android licenses before downloading emulator components.',
    'L’émulateur local de Shark est actuellement pris en charge sous Windows 11.': 'Shark’s local emulator is currently supported on Windows 11.',
    'Cet émulateur appartient à un autre projet.': 'This emulator belongs to another project.', 'Cet émulateur appartient à un autre compte.': 'This emulator belongs to another account.',
    'L’image Android 36 ne s’est pas installée correctement.': 'The Android 36 image did not install correctly.',
    'Tous les ports réservés aux émulateurs Android sont occupés. Fermez un émulateur Android puis réessayez.': 'All Android emulator ports are in use. Close an emulator and try again.',
    'Démarrez l’émulateur Android avant de charger son écran.': 'Start the Android emulator before loading its screen.',
    'Démarrez le téléphone Android avant d’installer le projet.': 'Start the Android phone before installing the project.',
    'Identifiant Android introuvable dans app/build.gradle.kts.': 'Android application ID could not be found in app/build.gradle.kts.',
    'Démarrez l’émulateur Android avant de sélectionner un élément.': 'Start the Android emulator before selecting an element.',
    'Aucun élément accessible trouvé à cet endroit. Essayez de cliquer au centre d’un bouton ou d’un texte.': 'No accessible element was found there. Try clicking the center of a button or text.',
    'Une commande Android a dépassé le délai autorisé. Consultez les journaux du serveur.': 'An Android command timed out. Check the server logs.',
    'Une commande Android a échoué. Consultez les journaux du serveur pour le détail.': 'An Android command failed. Check the server logs for details.',
    'L’émulateur Android s’est fermé. Vérifiez que Windows Hypervisor Platform est activé.': 'The Android emulator closed. Check that Windows Hypervisor Platform is enabled.',
    'L’émulateur Android s’est arrêté. Consultez les journaux du serveur pour connaître la cause.': 'The Android emulator stopped. Check the server logs for the cause.',
    'Le téléphone Android n’a pas terminé son démarrage après 8 minutes. Consultez les journaux du serveur pour identifier la cause avant de réessayer.': 'The Android phone did not finish starting after 8 minutes. Check the server logs to identify the cause before trying again.',
    'Android met plus de temps que prévu à démarrer…': 'Android is taking longer than expected to start…',
    'Erreur de l’émulateur Android.': 'Android emulator error.',
    'Coordonnée tactile invalide.': 'Invalid touch coordinate.', 'Touche Android non autorisée.': 'Android key is not allowed.', 'Action tactile Android non prise en charge.': 'Android touch action is not supported.',
    'Java et le SDK Android sont intégrés aux données locales de Shark.': 'Java and the Android SDK are stored in Shark’s local data.',
    'Java et SDK détectés sur ce PC. Intégrez-les pour les conserver avec Shark.': 'Java and the SDK were found on this PC. Add them to keep them with Shark.',
    'Java ou certains composants Android manquent. Shark peut les préparer ici.': 'Java or some Android components are missing. Shark can set them up here.',
    'Confirmez les conditions des composants Android avant de continuer.': 'Accept the Android component terms before continuing.',
    'Impossible de vérifier les outils Android.': 'Could not check the Android tools.', 'Impossible d’intégrer les outils Android.': 'Could not add the Android tools.',
    'Java et SDK Android prêts dans le dossier local de Shark.': 'Java and the Android SDK are ready in Shark’s local folder.',
    'Démarrage de l’intégration des outils…': 'Starting Android tools setup…', 'Vérification des outils Android disponibles…': 'Checking available Android tools…',
    'Intégration de Java dans les outils locaux de Shark…': 'Adding Java to Shark’s local tools…', 'Téléchargement vérifié de Java…': 'Downloading verified Java…',
    'Décompression de Java vérifié…': 'Unpacking verified Java…', 'Intégration de la plateforme Android dans Shark…': 'Adding the Android platform to Shark…',
    'Intégration des outils de compilation Android…': 'Adding Android build tools…', 'Intégration des outils de plateforme…': 'Adding Android platform tools…',
    'Préparation de sdkmanager…': 'Preparing sdkmanager…', 'Intégration des outils SDK Android dans Shark…': 'Adding Android SDK tools to Shark…',
    'Téléchargement vérifié des outils Android…': 'Downloading verified Android tools…', 'Décompression des outils Android vérifiés…': 'Unpacking verified Android tools…',
    'Installation des composants Android nécessaires (sans émulateur)…': 'Installing required Android components (no emulator)…',
    'Java et SDK Android intégrés dans les données locales de Shark.': 'Java and the Android SDK are now in Shark’s local data.',
    'L’intégration des outils a échoué.': 'Android tools setup failed.',
    'L’installation des composants Android demande l’acceptation de leurs conditions.': 'Installing Android components requires accepting their terms.',
    'La vérification d’un téléchargement Android a échoué. Aucun paquet non vérifié n’a été installé.': 'An Android download could not be verified. No unverified package was installed.',
    'La préparation de Java a échoué.': 'Java could not be prepared.', 'La préparation du SDK Android a échoué.': 'The Android SDK could not be prepared.',
    'L’intégration automatique est disponible sous Windows 11.': 'Automatic setup is available on Windows 11.',
    'La clé API a été refusée par le fournisseur. Vérifiez-la puis réessayez.': 'The provider rejected the API key. Check it and try again.',
    'Configuration locale indisponible.': 'Local setup is unavailable.', 'Choisissez un fournisseur IA pris en charge.': 'Choose a supported AI provider.',
    'Une clé API est requise pour ce fournisseur.': 'This provider requires an API key.', 'Aucun modèle de conversation compatible n’a été trouvé.': 'No compatible chat models were found.',
    'Fournisseur IA non pris en charge.': 'This AI provider is not supported.', 'Limite de requêtes atteinte chez le fournisseur. Réessayez plus tard.': 'The provider rate limit was reached. Try again later.', 'Le fournisseur IA est temporairement indisponible.': 'The AI provider is temporarily unavailable.',
    'Le délai de connexion au fournisseur est dépassé.': 'The provider connection timed out.', 'Adresse du fournisseur invalide.': 'The provider address is invalid.',
    'Utilisez une adresse HTTP ou HTTPS sans identifiants ni paramètres.': 'Use an HTTP or HTTPS address without credentials or query parameters.',
    'La clé API semble invalide.': 'The API key does not look valid.', 'Impossible de joindre le fournisseur IA. Vérifiez la connexion Internet puis réessayez.': 'Could not reach the AI provider. Check your internet connection and try again.',
    'La clé ou le fournisseur IA a refusé la connexion (HTTP {status}).': 'The key or AI provider rejected the connection (HTTP {status}).',
    'Impossible d’enregistrer la configuration locale.': 'Could not save local settings.',
    'Votre espace de création': 'Your creative workspace', 'Que voulez-vous créer ?': 'What would you like to build?',
    'transforme votre idée en une première version complète. Décrivez le résultat souhaité, puis faites évoluer votre projet à votre rythme.': 'turns your idea into a complete first version. Describe the result you want, then improve your project at your own pace.',
    'Décrivez l’app ou le site que vous imaginez…': 'Describe the app or website you have in mind…',
    'Décrivez le projet à créer': 'Describe the project to build', 'Choisir un modèle d’IA': 'Choose an AI model', 'Créer': 'Build', 'Créer le projet': 'Build project', 'Envoyer': 'Send',
    'Ajouter une pièce jointe': 'Add an attachment', 'Joindre un fichier': 'Attach a file', 'Joindre une photo': 'Attach a photo', 'Supprimer la pièce jointe': 'Remove attachment',
    'Coller un texte long': 'Paste long text', 'Collez ici votre prompt, vos notes ou votre journal de bug. Shark l’ajoutera au message comme fichier texte.': 'Paste your prompt, notes, or bug log here. Shark will add it to the message as a text file.',
    'Texte à joindre': 'Text to attach', 'Collez le texte ici…': 'Paste text here…', 'Ajouter la pièce jointe': 'Add attachment',
    'Crée l’application ou le site décrits dans le texte joint et respecte ses exigences.': 'Build the app or website described in the attached text and follow its requirements.',
    'Applique au projet les changements décrits dans le texte joint.': 'Apply the changes described in the attached text to this project.',
    'Réalise la demande décrite dans le texte joint.': 'Carry out the request described in the attached text.',
    'Texte long ajouté en pièce jointe .txt.': 'Long text added as a .txt attachment.', 'Collez d’abord le texte à joindre.': 'Paste the text to attach first.',
    'Fichier trop volumineux. La limite est de 2,7 Mo au total.': 'File is too large. The total limit is 2.7 MB.', 'Vous pouvez joindre jusqu’à 5 fichiers.': 'You can attach up to 5 files.',
    'Analyse les fichiers joints et indique ce qu’ils contiennent.': 'Analyze the attached files and summarize their contents.',
    'Démarrer le chat vocal mains libres': 'Start hands-free voice chat', 'Arrêter le chat vocal': 'Stop voice chat',
    'Le chat vocal n’est pas disponible dans ce navigateur.': 'Voice chat is not available in this browser.',
    'Autorisez le micro dans votre navigateur pour utiliser le chat vocal.': 'Allow microphone access in your browser to use voice chat.',
    'Le chat vocal a rencontré une erreur.': 'Voice chat encountered an error.', 'Le chat vocal nécessite une connexion sécurisée.': 'Voice chat requires a secure connection.',
    'Le service vocal est bloqué par le navigateur ou l’appareil.': 'Voice recognition is blocked by the browser or device.',
    'Aucun microphone actif n’a été détecté. Branchez un microphone et vérifiez les autorisations du navigateur.': 'No active microphone was detected. Connect a microphone and check your browser permissions.',
    'Le service de reconnaissance vocale du navigateur est indisponible. Vérifiez votre connexion ou réessayez plus tard.': 'The browser’s speech recognition service is unavailable. Check your connection or try again later.',
    'Cette langue n’est pas prise en charge par le service vocal de ce navigateur.': 'This language is not supported by this browser’s speech service.',
    'Le navigateur n’a pas pu reconnaître la commande vocale. Relancez le chat ou essayez un autre navigateur.': 'The browser could not recognize voice input. Restart voice chat or try another browser.',
    'Le navigateur n’a pas pu démarrer l’écoute. Vérifiez les réglages du microphone, puis réessayez.': 'The browser could not start listening. Check your microphone settings and try again.',
    'Projets': 'Projects', 'Nouveau': 'New', 'Rechercher un projet…': 'Search projects…', 'Retour à l’accueil principal': 'Back to the main page',
    'Parcourir les modèles': 'Browse templates', 'Modèles de départ': 'Starter templates', 'Des projets complets à personnaliser avec Shark.': 'Complete projects you can customize with Shark.',
    'Fermer les modèles': 'Close templates', 'Rechercher un modèle…': 'Search templates…', 'modèles disponibles': 'templates available',
    'Aucun modèle ne correspond à cette recherche.': 'No templates match this search.', 'Site web': 'Website', 'Application web': 'Web app', 'Utiliser ce modèle': 'Use this template',
    'Type de modèle': 'Template type', 'Modèles Web': 'Web templates', 'Modèles APK Android': 'Android APK templates', 'Applications iOS': 'iOS apps', 'Bientôt': 'Coming soon',
    'Les modèles iOS arrivent bientôt.': 'iOS app templates are coming soon.',
    'Chargement des modèles Android…': 'Loading Android templates…', 'Impossible de charger les modèles Android': 'Could not load Android templates',
    'Chargement des modèles…': 'Loading templates…', 'Impossible de charger les modèles': 'Could not load templates',
    'Publier sur GitHub': 'Publish to GitHub', 'Envoyez les fichiers du projet dans un dépôt existant. Le jeton sert uniquement à cette publication et n’est pas enregistré par Shark.': 'Send the project files to an existing repository. The token is used only for this publish and is not stored by Shark.',
    'Propriétaire': 'Owner', 'Dépôt': 'Repository', 'Branche': 'Branch', 'vide = branche par défaut': 'blank = default branch', 'Jeton d’accès personnel': 'Personal access token',
    'Utilisez un jeton finement limité avec l’autorisation Contents: Read and write sur le dépôt choisi.': 'Use a fine-grained token with Contents: Read and write permission on the selected repository.',
    'Créer un jeton GitHub': 'Create a GitHub token', 'Publier le projet': 'Publish project', 'Publier le projet sur GitHub': 'Publish project to GitHub',
    'Publication en cours…': 'Publishing…', 'Projet publié': 'Project published', 'Voir le commit': 'View commit', 'Publication GitHub impossible': 'GitHub publish failed',
    'Générez votre app avant de la publier sur GitHub.': 'Build your app before publishing it to GitHub.', 'Fermer': 'Close',
    'Fermer le panneau des projets': 'Close projects panel', 'Ouvrir les projets': 'Open projects',
    'Connectez-vous pour retrouver vos projets.': 'Sign in to access your projects.',
    'Aucun projet pour le moment.': 'No projects yet.',
    'Modèle ajusté pour analyser les images.': 'Switched to a model that can analyze images.',
    'Le modèle choisi n’est plus disponible. Shark utilise {model}.': 'The selected model is no longer available. Shark is using {model}.',
    'Outils prêts': 'Tools ready', 'Non vérifié': 'Unverified',
    'Ce modèle est répertorié comme compatible avec les outils de Shark pour les projets Web et Android.': 'This model is listed as compatible with Shark tools for Web and Android projects.',
    'Le fournisseur ne publie pas les capacités d’outils de ce modèle. La génération Web ou Android peut échouer.': 'The provider does not publish this model’s tool capabilities. Web or Android generation may fail.',
    'Lecture du fichier impossible.': 'Could not read this file.', 'Le modèle disponible ne peut pas analyser les photos.': 'The available model cannot analyze photos.',
    'Pièce jointe invalide ou trop volumineuse.': 'This attachment is invalid or too large.', 'La taille totale des pièces jointes dépasse 2,7 Mo.': 'Attachments exceed the 2.7 MB total size limit.',
    'Ce fichier compressé est trop volumineux pour être analysé.': 'This compressed file is too large to analyze.',
    'Vérification et correction automatique…': 'Checking and fixing the build…',
    'La vérification automatique a détecté des erreurs persistantes. Réessayez avec une demande plus ciblée.': 'The automatic check found issues it could not fix. Try a more focused request.',
    'La génération n’a pas produit de fichiers complets. Réessayez.': 'The build did not produce complete files. Please try again.',
    'Envoyer le message': 'Send message', 'Un prompt suffit : Shark complète les détails manquants.': 'One prompt is enough. Shark fills in the missing details.',
    'Gestionnaire de tâches': 'Task manager', 'Site de restaurant': 'Restaurant website', 'Calculatrice de prêt': 'Loan calculator', 'Jeu du serpent': 'Snake game', 'Portfolio': 'Portfolio',
    'Vos projets': 'Your projects', 'Rechercher…': 'Search…', 'Aucun projet ne correspond à cette recherche.': 'No projects match this search.',
    'Shark vous répond': 'Shark replies', 'Se connecter': 'Sign in', 'Se déconnecter': 'Sign out', 'Mon compte': 'My account',
    'Connexion': 'Sign in', 'Retrouvez vos projets.': 'Access your projects.', 'Créer un compte': 'Create an account',
    'Créez un compte pour conserver vos projets.': 'Create an account to save your projects.', 'Créer mon compte': 'Create my account',
    'Déjà un compte ?': 'Already have an account?', 'Pas encore de compte ?': 'No account yet?', 'Nom': 'Name', 'E-mail': 'Email', 'Mot de passe': 'Password',
    'Vérifiez votre adresse e-mail': 'Verify your email address', 'Un lien de confirmation est nécessaire pour activer votre compte.': 'A confirmation link is required to activate your account.',
    'Ouvrir le lien de vérification local': 'Open local verification link', 'Renvoyer le lien': 'Resend link', 'Retour à la connexion': 'Back to sign in',
    'Confirmer votre adresse': 'Confirm your address', 'Cliquez pour activer votre compte Shark.': 'Click to activate your Shark account.', 'Vérifier mon adresse e-mail': 'Verify my email address',
    'Partager l\'app': 'Share app', 'Lien public': 'Public link', 'Toute personne avec le lien peut utiliser l\'app.': 'Anyone with the link can use the app.', 'Copier': 'Copy',
    'Connexion au serveur': 'Connect to server', 'Indiquez l\'adresse de votre backend déployé sur Vercel.': 'Enter the address of your backend deployed on Vercel.',
    'Tester et enregistrer': 'Test and save', 'Astuce : renseignez l\'adresse dans le fichier': 'Tip: add the address to the file', 'pour que vos visiteurs n\'aient rien à saisir.': 'so visitors do not need to enter it.',
    'Changer de mot de passe': 'Change password', 'Mot de passe actuel': 'Current password', 'Nouveau mot de passe (8 caractères min.)': 'New password (at least 8 characters)',
    'Mettre à jour': 'Update', 'Supprimer le compte': 'Delete account', 'Tous vos projets seront définitivement supprimés.': 'All your projects will be permanently deleted.',
    'Confirmez avec votre mot de passe': 'Confirm with your password', 'Supprimer définitivement': 'Delete permanently', 'Enregistrer': 'Save',
    'Chat': 'Chat', 'Aperçu': 'Preview', 'Dupliquer': 'Duplicate', 'Partager': 'Share', 'Demandez une modification…': 'Ask for a change…', 'Supprimer': 'Delete', 'Ouvrir': 'Open',
    'Modifications non enregistrées': 'Unsaved changes', 'Afficher les différences': 'Show changes', 'Aucune différence': 'No changes',
    'Modifications enregistrées': 'Changes saved', 'Impossible d’enregistrer les modifications': 'Could not save changes', 'Impossible d’enregistrer le nom du projet.': 'Could not save the project name.', 'Éditeur de code': 'Code editor',
    'Le code du fichier sélectionné s’affichera ici.': 'The selected file’s code will appear here.',
    'Sélectionner un élément dans l’aperçu': 'Select an element in the preview', 'Cliquez sur un élément dans l’aperçu': 'Click an element in the preview', 'Sélectionner': 'Select',
    'L’aperçu Web doit être prêt pour sélectionner un élément.': 'The Web preview must be ready before selecting an element.',
    'Corriger avec Shark': 'Fix with Shark', 'Erreur détectée dans l’app': 'App error detected', 'Limite de corrections atteinte': 'Fix limit reached',
    'Aperçu local indisponible': 'Local preview unavailable', 'Impossible de préparer l’aperçu local isolé.': 'Could not prepare the isolated local preview.',
    'Préparation de l’aperçu': 'Preparing preview', 'Ouverture de l’application': 'Opening the app', 'Vérification de l’application': 'Checking the app',
    'Avertissements détectés': 'Warnings detected', 'Avertissements dans l’application': 'Warnings in the app',
    'L’aperçu ne confirme pas son chargement.': 'The preview did not confirm that it loaded.',
    'Shark corrige automatiquement l’aperçu…': 'Shark is automatically fixing the preview…',
    'L’aperçu est resté vide après le chargement.': 'The preview remained blank after loading.',
    'Aperçu Web prêt': 'Web preview is ready', 'Le projet Web ne produit pas encore d’aperçu compilé.': 'The Web project has not produced a compiled preview yet.',
    'Élément sélectionné. Décrivez le changement souhaité dans le chat.': 'Element selected. Describe the change you want in chat.', 'Contexte de l’élément sélectionné :': 'Selected element context:',
    'Démarrer la dictée': 'Start dictation', 'Arrêter la dictée et transcrire': 'Stop and transcribe', 'La dictée par serveur n’est pas configurée.': 'Server dictation is not configured.',
    'La dictée audio nécessite un microphone pris en charge et une connexion sécurisée.': 'Audio dictation requires a supported microphone and a secure connection.',
    'Autorisez le microphone pour utiliser la dictée.': 'Allow microphone access to use dictation.', 'Ce navigateur ne peut pas enregistrer ce format audio.': 'This browser cannot record this audio format.',
    'L’enregistrement dépasse la limite de 12 Mo.': 'The recording exceeds the 12 MB limit.', 'Transcription en cours…': 'Transcribing…',
    'Transcription prête. Relisez le texte avant de l’envoyer.': 'Transcription ready. Review the text before sending.', 'Transcription impossible': 'Transcription failed',
    'Impossible de démarrer l’enregistrement audio.': 'Could not start audio recording.', 'Enregistrement en cours. Appuyez de nouveau pour transcrire.': 'Recording. Press again to transcribe.',
    'Durée maximale atteinte.': 'Maximum recording time reached.',
    'Arrêter': 'Stop', 'Code': 'Code', 'Plan': 'Plan', 'Journaux de commande': 'Command logs', 'Plan du projet': 'Project plan', 'Aucun plan enregistré. Pour un produit important, demandez à Shark de le construire par étapes et de conserver son avancement ici.': 'No plan has been saved yet. For a substantial product, ask Shark to build it in stages and keep its progress here.', 'Mis à jour': 'Updated', 'Utilisateurs visés': 'Target users', 'Plateformes': 'Platforms', 'Architecture prévue': 'Planned architecture', 'Décisions': 'Decisions', 'Étapes de réalisation': 'Delivery stages', 'tâches terminées': 'tasks completed', 'Preuve': 'Evidence', 'Questions ouvertes': 'Open questions', 'À faire': 'Planned', 'En cours': 'In progress', 'Bloqué': 'Blocked', 'Terminé': 'Completed', 'Backend': 'Backend', 'Versions': 'Versions', 'Ordinateur': 'Desktop', 'Tablette': 'Tablet', 'Mobile': 'Mobile',
    'Recharger': 'Reload', 'Copier le code': 'Copy code', 'Télécharger': 'Download', 'Télécharger tous les fichiers en ZIP': 'Download all files as ZIP',
    'Type de projet': 'Project type', 'App web': 'Web app', 'Android natif': 'Native Android', 'Android natif détecté automatiquement.': 'Native Android detected automatically.', 'Projet Android natif créé pour préserver le projet Web.': 'A separate native Android project was created to preserve your web project.',
    'Kotlin · Jetpack Compose': 'Kotlin · Jetpack Compose', 'Application Android native': 'Native Android app', 'Votre app Android': 'Your Android app', 'Sources Kotlin/Android': 'Kotlin/Android sources',
    'React · Vite': 'React · Vite',
    'L’interface Compose se visualise sur un émulateur ou un appareil Android. Compilez l’APK debug pour l’installer et vérifier le rendu natif.': 'The Compose UI runs on an Android emulator or device. Build the debug APK to install it and check the native experience.',
    'Interface Compose': 'Compose UI', 'Composables Material 3': 'Material 3 composables', 'État séparé': 'State separated', 'ViewModel et StateFlow': 'ViewModel and StateFlow',
    'Données isolées': 'Data layer', 'Couche repository': 'Repository layer',
    '{count} fichiers dans le projet Kotlin/Gradle. Les sources restent modifiables dans l’onglet Code.': '{count} files in the Kotlin/Gradle project. Edit the source in the Code tab.',
    'ZIP Web': 'Web ZIP', 'Projet Android': 'Android project', 'Télécharger les sources Android en ZIP': 'Download Android source as ZIP', 'Projet Android téléchargé': 'Android project downloaded',
    'Compiler un APK debug Kotlin installable': 'Build an installable Kotlin debug APK', 'APK debug': 'Debug APK', 'APK debug prêt à installer': 'Debug APK ready to install',
    'Le partage des applications Android natives n’est pas encore disponible.': 'Sharing native Android apps is not available yet.',
    'APK debug indisponible : {requirements}.': 'Debug APK unavailable: {requirements}.', 'Java et Android SDK sont prêts pour compiler l’APK debug.': 'Java and the Android SDK are ready to build the debug APK.',
    'Configuration requise': 'Required setup', 'Java 17': 'Java 17', 'Android SDK Platform 37': 'Android SDK Platform 37', 'Android SDK Build Tools': 'Android SDK Build Tools', 'Android SDK Build Tools 36.0.0 ou plus récent': 'Android SDK Build Tools 36.0.0 or newer',
    'Préparation de Gradle…': 'Preparing Gradle…', 'Installation de Gradle vérifié…': 'Installing verified Gradle…', 'Compilation Android debug…': 'Building Android debug APK…',
    'Télécharger le projet web en ZIP': 'Download the web project as ZIP',
    'Compiler un APK Android non signé': 'Build an unsigned Android APK', 'Compiler un paquet IPA iOS non signé': 'Build an unsigned iOS IPA',
    'La compilation APK nécessite un serveur Windows avec Node.js 22, Java et le SDK Android. Aucun worker distant n’est requis en local.': 'APK builds require a Windows server with Node.js 22, Java, and the Android SDK. Local builds need no remote worker.',
    'IPA — bientôt disponible': 'IPA — coming soon',
    'La création d’applications iOS est en cours de programmation.': 'iOS app creation is currently in development.',
    'Merci pour votre demande ! La création d’applications iOS est en cours de programmation. Je ne peux pas encore générer cette version, mais vous pouvez continuer à créer votre app web dans Shark.': 'Thanks for your request! iOS app creation is currently in development. I can’t generate that version yet, but you can continue building your web app in Shark.',
    'Ouvrir dans un nouvel onglet': 'Open in a new tab', 'Fichiers': 'Files', 'fichier': 'file', 'fichiers': 'files', 'Votre app apparaîtra ici': 'Your app will appear here',
    'Afficher l’arborescence des fichiers': 'Show project files', 'Masquer l’arborescence des fichiers': 'Hide project files', 'Fermer l’arborescence': 'Close file tree',
    'Fichier binaire — aperçu disponible dans l’app': 'Binary file — preview available in the app',
    'Aucun fichier dans ce projet.': 'No files in this project.',
    'Attendez la fin de la génération avant de télécharger le projet.': 'Wait for generation to finish before downloading the project.',
    'Enregistrez ou annulez les modifications avant le téléchargement.': 'Save or discard your changes before downloading.',
    'Enregistrez ou annulez les modifications avant de continuer.': 'Save or discard your changes before continuing.',
    'Décrivez ce que vous voulez construire dans le chat.': 'Describe what you want to build in the chat.', 'Construction…': 'Building…',
    'Que voulez-vous construire ?': 'What would you like to build?', 'Activité de Shark': 'Shark activity', 'Décrivez votre app ou votre site, puis demandez des modifications.': 'Describe your app or website, then ask for changes.',
    'Restaurer': 'Restore', 'Les versions apparaîtront ici après votre première génération.': 'Versions will appear here after your first build.',
    'Serveur connecté et prêt.': 'Server connected and ready.', 'Serveur connecté, mais la génération IA n’est pas configurée.': 'Server connected, but AI generation is not configured.',
    'Vérification du serveur…': 'Checking server…', 'Vérification en cours…': 'Verifying…', 'Adresse e-mail confirmée. Vous pouvez vous connecter.': 'Email address confirmed. You can sign in.',
    'Profil mis à jour': 'Profile updated', 'Mot de passe mis à jour': 'Password updated', 'Compte supprimé': 'Account deleted', 'Projet supprimé': 'Project deleted',
    'Lien copié': 'Link copied', 'Copie impossible': 'Could not copy', 'Version restaurée': 'Version restored', 'Rien à copier': 'Nothing to copy',
    'ZIP mobile': 'Mobile ZIP', 'Télécharger le projet mobile': 'Download mobile project', 'Projet mobile téléchargé': 'Mobile project downloaded',
    'Télécharger l’APK': 'Download APK', 'Compiler un APK de test': 'Build a test APK', 'Compilation…': 'Building…', 'APK de test téléchargé': 'Test APK downloaded', 'Compilation Android impossible': 'Android build failed',
    'Compilation en file d’attente…': 'Build queued…', 'Préparation des fichiers…': 'Preparing project files…', 'Installation des dépendances Android…': 'Installing Android dependencies…', 'Installation initiale des dépendances Android…': 'Installing Android dependencies for the first time…', 'Réutilisation des dépendances locales…': 'Reusing local dependencies…', 'Configuration du projet Android…': 'Configuring Android project…', 'Synchronisation de l’application…': 'Syncing the app…', 'Compilation Gradle de l’APK…': 'Building APK with Gradle…', 'APK prêt au téléchargement': 'APK ready to download', 'IPA prêt au téléchargement': 'IPA ready to download', 'Compilation distante en cours…': 'Remote build in progress…', 'Échec de la compilation': 'Build failed',
    'Avancement indicatif de la compilation': 'Estimated build progress',
    'APK non signé téléchargé': 'Unsigned APK downloaded', 'IPA non signé téléchargé': 'Unsigned IPA downloaded', 'Compilation iOS impossible': 'iOS build failed',
    'Code copié': 'Code copied', 'Rien à télécharger': 'Nothing to download', 'Aucun fichier à télécharger': 'No files to download', 'Projet ZIP téléchargé': 'Project ZIP downloaded',
    'Rien à ouvrir': 'Nothing to open', 'Aucun code pour le moment': 'No code yet', 'Fichier indisponible': 'File unavailable',
    'à l\'instant': 'just now', 'Supprimer ce projet ?': 'Delete this project?', 'Supprimer votre compte et tous vos projets ? Cette action est définitive.': 'Delete your account and all your projects? This cannot be undone.',
    'Cette suppression est irréversible. Le projet et ses fichiers seront supprimés de votre historique et du serveur Shark.': 'This deletion is permanent. The project and its files will be removed from your history and the Shark server.',
    'Supprimer le projet': 'Delete project', 'Annuler': 'Cancel', 'Impossible de supprimer le projet': 'Could not delete project', 'Sans titre': 'Untitled',
    'Impossible de créer le projet': 'Could not create project', 'Projet introuvable': 'Project not found', 'Ouvre un projet pour continuer cette conversation.': 'Open a project to continue this conversation.',
    'Générez votre app avant de la partager.': 'Build your app before sharing it.', 'Aucun projet': 'No projects', 'lignes': 'lines',
    'Mode développement : utilisez le lien local pour confirmer {email}.': 'Development mode: use the local link to confirm {email}.',
    'Nous avons envoyé un lien à {email}. Ouvrez-le pour confirmer votre adresse.': 'We sent a link to {email}. Open it to confirm your address.',
    'Mode développement : voici un nouveau lien local pour {email}.': 'Development mode: here is a new local link for {email}.',
    'Si un compte non confirmé existe pour {email}, un nouveau lien a été envoyé.': 'If an unconfirmed account exists for {email}, a new link has been sent.',
    'Le message est trop long (4000 caractères max).': 'The message is too long (4000 characters max).',
    'Le message est trop long (8000 caractères max).': 'The message is too long (8000 characters max).',
    'La génération conversationnelle n’est pas configurée sur le serveur.': 'Conversation is not configured on the server.',
    'Les inscriptions sont fermées sur cette instance.': 'Sign-ups are closed on this instance.',
    'Le mot de passe doit contenir au moins 8 caractères.': 'The password must contain at least 8 characters.',
    'Un compte existe déjà avec cette adresse.': 'An account already exists with this address.',
    'Lien de vérification invalide ou expiré.': 'Verification link is invalid or expired.',
    'Le nouveau mot de passe doit contenir au moins 8 caractères.': 'The new password must contain at least 8 characters.',
    'Erreur pendant la génération.': 'An error occurred while building.', 'Impossible de répondre pour le moment.': 'Unable to reply right now.',
    'Une app de gestion de tâches style Kanban avec colonnes À faire, En cours, Terminé, glisser-déposer et filtres.': 'A Kanban-style task manager with To do, In progress, and Done columns, drag and drop, and filters.',
    'Un site vitrine élégant pour un bistrot parisien : accueil, menu, horaires, galerie et formulaire de réservation.': 'An elegant website for a Paris bistro: home, menu, opening hours, gallery, and booking form.',
    'Une calculatrice de prêt immobilier avec mensualités, tableau d\'amortissement et graphique.': 'A mortgage calculator with monthly payments, an amortization schedule, and a chart.',
    'Un jeu Snake moderne avec score, meilleur score, niveaux de vitesse et contrôles tactiles.': 'A modern Snake game with score, high score, speed levels, and touch controls.',
    'Un portfolio minimaliste pour une designer : projets en grille, à propos, contact.': 'A minimalist designer portfolio with a project grid, about section, and contact page.',
  },
  ar: {
    'Shark — Créez des apps et des sites web avec l\'IA': 'Shark — أنشئ التطبيقات والمواقع بالذكاء الاصطناعي',
    'Décrivez votre idée. Shark construit votre app ou votre site et vous laisse le faire évoluer.': 'صِف فكرتك. ينشئ Shark تطبيقك أو موقعك ويساعدك على تطويره.',
    'Langue de l’interface': 'لغة الواجهة', 'Langue': 'اللغة', 'Serveur': 'الخادم',
    'Configuration locale': 'الإعداد المحلي', 'Fermer la configuration': 'إغلاق الإعدادات', 'Configurer l’IA': 'إعداد الذكاء الاصطناعي',
    'Connectez un fournisseur IA. Les clés restent sur ce PC et ne sont jamais ajoutées aux projets ni aux ZIP.': 'اتصل بمزوّد للذكاء الاصطناعي. تبقى المفاتيح على هذا الكمبيوتر ولا تُضاف إلى المشاريع أو ملفات ZIP.',
    'Node.js, Java, SDK, stockage et réseau': 'Node.js وJava وSDK والتخزين والشبكة',
    'Vérifications locales': 'فحوصات الجهاز', 'Fournisseur IA': 'مزوّد الذكاء الاصطناعي', 'Clé API': 'مفتاح API', 'Adresse de l’API': 'عنوان API',
    'Fournisseurs principaux': 'المزوّدون الرئيسيون', 'Autres fournisseurs': 'مزوّدون آخرون', 'Serveurs locaux': 'خوادم محلية', 'Endpoint personnalisé': 'نقطة نهاية مخصصة',
    'Ollama (local)': 'Ollama (محلي)', 'LM Studio (local)': 'LM Studio (محلي)', 'OpenAI compatible (custom)': 'متوافق مع OpenAI (مخصص)', 'Clé API facultative': 'مفتاح API اختياري',
    'Adresse préconfigurée pour le fournisseur ; modifiable pour un proxy ou un serveur local.': 'العنوان الافتراضي للمزوّد؛ يمكنك تغييره لاستخدام وسيط أو خادم محلي.', 'Ajoutez l’adresse du fournisseur personnalisé.': 'أدخل عنوان المزوّد المخصص.',
    'Aucune clé requise': 'لا حاجة إلى مفتاح API', 'Laissez vide pour conserver la clé déjà enregistrée.': 'اترك الحقل فارغاً للاحتفاظ بالمفتاح المحفوظ.',
    'Ce fournisseur fonctionne sans clé API.': 'يعمل هذا المزوّد بدون مفتاح API.', 'Une clé API est requise pour la première configuration.': 'يلزم مفتاح API عند الإعداد لأول مرة.',
    'Shark vérifie la connexion et détecte les modèles avant d’enregistrer les paramètres sur ce PC. Votre fournisseur peut appliquer ses propres coûts et limites.': 'يتحقق Shark من الاتصال ويكتشف النماذج قبل حفظ الإعدادات على هذا الكمبيوتر. قد يفرض المزوّد تكاليف وحدوداً خاصة به.',
    'Plus tard': 'لاحقاً', 'Vérifier et enregistrer': 'تحقق واحفظ', 'Configuration IA enregistrée sur ce PC.': 'تم حفظ إعداد الذكاء الاصطناعي على هذا الكمبيوتر.',
    'Détection des modèles disponibles…': 'جارٍ البحث عن النماذج المتاحة…', 'Modèles détectés et configuration enregistrée sur ce PC.': 'تم العثور على النماذج وحفظ الإعدادات على هذا الكمبيوتر.',
    'Aucun modèle détecté — configurez un fournisseur IA.': 'لم يتم العثور على نماذج — أعد إعداد مزوّد الذكاء الاصطناعي.',
    'Configurez un fournisseur IA pour choisir un modèle.': 'أعد إعداد مزوّد الذكاء الاصطناعي لاختيار نموذج.',
    'Connexion au fournisseur IA vérifiée.': 'تم التحقق من الاتصال بمزوّد الذكاء الاصطناعي.', 'Vérification de la clé…': 'جارٍ التحقق من المفتاح…',
    'Serveur local': 'الخادم المحلي', 'Prêt': 'جاهز', 'Indisponible': 'غير متاح', 'SDK Android': 'Android SDK', 'Stockage des projets': 'تخزين المشاريع', 'SDK détecté': 'تم العثور على SDK', 'SDK introuvable': 'لم يتم العثور على SDK',
    'Plateforme prête': 'منصة Android جاهزة', 'Plateforme manquante': 'منصة Android غير موجودة', 'Outils de build prêts': 'أدوات البناء جاهزة', 'Outils de build manquants': 'أدوات البناء غير موجودة',
    'Espace accessible': 'التخزين متاح', 'Espace inaccessible': 'التخزين غير متاح', 'Java détecté': 'تم العثور على Java', 'Java introuvable': 'لم يتم العثور على Java',
    'Connexion réseau': 'اتصال الشبكة', 'Connexion détectée': 'تم اكتشاف الاتصال', 'Hors ligne': 'غير متصل', 'Fournisseur joignable': 'مزوّد الذكاء الاصطناعي متاح', 'Fournisseur inaccessible': 'مزوّد الذكاء الاصطناعي غير متاح',
    'Outils Android locaux': 'أدوات Android المحلية', 'Intégrez Java et le SDK Android aux données locales de Shark pour compiler les APK sur ce PC. Aucun émulateur n’est installé.': 'أضف Java وAndroid SDK إلى بيانات Shark المحلية لإنشاء ملفات APK على هذا الكمبيوتر. يمكن تثبيت المحاكي الويب من معاينة مشروع Android الأصلي.',
    'J’accepte les conditions des composants Android si Shark doit télécharger ou installer les paquets manquants.': 'أوافق على شروط مكونات Android إذا احتاج Shark إلى تنزيل الحزم الناقصة أو تثبيتها.',
    'Progression de l’intégration des outils Android': 'تقدّم إعداد أدوات Android', 'Vérification des outils locaux…': 'جارٍ التحقق من الأدوات المحلية…',
    'Intégrer à Shark': 'إضافة إلى Shark', 'Installer dans Shark': 'التثبيت داخل Shark', 'Outils déjà intégrés': 'الأدوات مدمجة بالفعل',
    'Émulateur arrêté': 'المحاكي متوقف', 'Émulateur prêt': 'المحاكي جاهز', 'Démarrage en cours': 'جارٍ التشغيل', 'Démarrer l’émulateur': 'تشغيل المحاكي',
    'L’installation démarrera dès que le téléphone Android sera prêt.': 'سيبدأ التثبيت فور جاهزية هاتف Android.',
    'Attente du démarrage du téléphone Android…': 'بانتظار اكتمال تشغيل هاتف Android…',
    'Le téléphone Android est arrêté.': 'هاتف Android متوقف.',
    'Le démarrage Android a dépassé le délai autorisé.': 'تجاوز تشغيل Android المهلة المحددة.',
    'Le projet Android a changé pendant l’attente.': 'تغير مشروع Android أثناء الانتظار.',
    'Le démarrage Android a échoué.': 'فشل تشغيل Android.',
    'Compiler et installer l’APK': 'إنشاء APK وتثبيته', 'Sélectionner un élément': 'تحديد عنصر', 'Actualiser': 'تحديث',
    'J’accepte les licences Android requises pour télécharger l’émulateur et son image système. Le téléchargement peut dépasser 1 Go.': 'أوافق على تراخيص Android المطلوبة لتنزيل المحاكي وصورة النظام. قد يتجاوز التنزيل 1 غيغابايت.',
    'Émulateur Android local': 'محاكي Android محلي', 'Démarrez un téléphone Android réel dans Shark, installez l’APK puis naviguez avec la souris.': 'شغّل هاتف Android حقيقيًا داخل Shark، وثبّت APK، ثم تنقّل باستخدام الفأرة.',
    'Écran de l’émulateur Android': 'شاشة محاكي Android', 'Chargement de l’écran…': 'جارٍ تحميل الشاشة…', 'Retour': 'رجوع', 'Accueil': 'الرئيسية', 'Applications récentes': 'التطبيقات الأخيرة',
    'Vérification des composants Android…': 'جارٍ التحقق من مكونات Android…', 'Android SDK et Platform Tools sont requis sur ce PC.': 'يلزم وجود Android SDK وPlatform Tools على هذا الكمبيوتر.',
    'Les composants sont prêts. Démarrez le téléphone Android.': 'المكونات جاهزة. شغّل هاتف Android.', 'Android 36 nécessite le téléchargement des composants de l’émulateur.': 'يتطلب Android 36 تنزيل مكونات المحاكي.',
    'Préparation du téléphone Android local…': 'جارٍ إعداد هاتف Android المحلي…', 'Vérification des outils Android…': 'جارٍ التحقق من أدوات Android…',
    'Compilation de l’APK et installation sur le téléphone…': 'جارٍ إنشاء APK وتثبيته على الهاتف…', 'Compilation de l’APK du projet…': 'جارٍ إنشاء APK للمشروع…',
    'Installation de l’application sur le téléphone…': 'جارٍ تثبيت التطبيق على الهاتف…', 'Vérification des licences Android…': 'جارٍ التحقق من تراخيص Android…',
    'Téléchargement de l’image Android 36 et des outils…': 'جارٍ تنزيل صورة Android 36 والأدوات…', 'Installation des composants Android…': 'جارٍ تثبيت مكونات Android…',
    'Création du téléphone virtuel Shark…': 'جارٍ إنشاء هاتف Shark افتراضي…', 'Composants Android prêts.': 'مكونات Android جاهزة.',
    'Démarrage du téléphone Android…': 'جارٍ تشغيل هاتف Android…', 'Téléphone Android prêt.': 'هاتف Android جاهز.', 'Terminé.': 'اكتمل.', 'Échec': 'فشل',
    'Mise au format du téléphone Android…': 'جارٍ ضبط شاشة Android…', 'Format d’écran Android': 'تنسيق شاشة Android',
    'Préparation de l’instantané Android propre…': 'جارٍ إعداد لقطة Android نظيفة…', 'Réinitialisation du téléphone virtuel pour le nouveau projet…': 'جارٍ إعادة ضبط الهاتف الافتراضي للمشروع الجديد…',
    'Téléphone': 'هاتف', 'Tablette': 'جهاز لوحي', 'TV': 'تلفاز', 'Basculer l’orientation': 'تغيير اتجاه الشاشة', 'Portrait': 'عمودي', 'Paysage': 'أفقي', 'Taille du téléphone': 'حجم الجهاز',
    'Démarrer': 'بدء', 'Installer l’APK': 'تثبيت APK', 'Actualiser l’écran': 'تحديث الشاشة', 'Arrêter l’émulateur': 'إيقاف المحاكي',
    'Commandes du téléphone Android': 'عناصر التحكم بجهاز Android', 'Android TV : écran 16:9 simulé; le lanceur Android TV dédié n’est pas encore intégré.': 'محاكاة شاشة Android TV بنسبة 16:9؛ مشغّل Android TV المخصص غير مدمج بعد.',
    'Format d’écran Android non pris en charge.': 'تنسيق شاشة Android هذا غير مدعوم.',
    'L’instantané Android propre n’a pas pu être enregistré.': 'تعذر حفظ لقطة Android النظيفة.', 'Le téléphone Android n’a pas repris son instantané propre à temps.': 'لم يستعد هاتف Android اللقطة النظيفة في الوقت المحدد.',
    'Démarrez l’émulateur Android avant de changer son format d’écran.': 'شغّل محاكي Android قبل تغيير تنسيق الشاشة.',
    'Orientation Android non prise en charge.': 'اتجاه Android هذا غير مدعوم.',
    'Le téléphone Android est prêt. Installez l’APK pour commencer à le tester.': 'هاتف Android جاهز. ثبّت APK لبدء اختباره.',
    'Le téléphone Android est déjà démarré.': 'هاتف Android يعمل بالفعل.', 'APK installé et lancé sur le téléphone Android.': 'تم تثبيت APK وتشغيله على هاتف Android.',
    'Un autre projet utilise le téléphone virtuel. Démarrer ici réinitialisera le téléphone et basculera vers ce projet.': 'يستخدم مشروع آخر الهاتف الافتراضي. سيؤدي التشغيل هنا إلى إعادة ضبط الهاتف والتبديل إلى هذا المشروع.',
    'Un autre projet prépare son téléphone virtuel. Réessayez dans un instant.': 'يجري مشروع آخر إعداد هاتفه الافتراضي. حاول مجددًا بعد قليل.',
    'Un autre projet est en cours de démarrage sur l’émulateur Android. Réessayez dans un instant.': 'يجري تشغيل محاكي Android لمشروع آخر. حاول مجددًا بعد قليل.',
    'Un autre compte utilise actuellement l’émulateur Android. Arrêtez-le depuis le projet qui l’a démarré.': 'يستخدم حساب آخر محاكي Android حاليًا. أوقفه من المشروع الذي بدأ تشغيله.',
    'L’émulateur Android est arrêté.': 'محاكي Android متوقف.', 'Cliquez sur un composant de l’application pour le transmettre à Shark.': 'انقر على أحد مكونات التطبيق لإرساله إلى Shark.',
    'Élément Android sélectionné. Décrivez le changement souhaité dans le chat.': 'تم تحديد عنصر Android. صِف التغيير المطلوب في المحادثة.',
    'Élément Android sélectionné. Décrivez maintenant la modification à apporter dans le chat.': 'تم تحديد عنصر Android. صِف الآن التعديل المطلوب في المحادثة.',
    'SDK Android avec émulateur et adb introuvable sur ce PC.': 'لم يتم العثور على Android SDK مع المحاكي وadb على هذا الكمبيوتر.',
    'Installez d’abord Android Studio ou ajoutez Android SDK et Platform Tools à ce PC.': 'ثبّت Android Studio أو أضف Android SDK وPlatform Tools إلى هذا الكمبيوتر أولاً.',
    'Les outils de ligne de commande Android (sdkmanager et avdmanager) sont requis pour préparer l’émulateur.': 'يلزم توفر أدوات سطر أوامر Android (sdkmanager وavdmanager) لإعداد المحاكي.',
    'Acceptez les licences Android avant de télécharger les composants de l’émulateur.': 'وافق على تراخيص Android قبل تنزيل مكونات المحاكي.',
    'L’émulateur local de Shark est actuellement pris en charge sous Windows 11.': 'محاكي Shark المحلي مدعوم حاليًا على Windows 11.',
    'Cet émulateur appartient à un autre projet.': 'هذا المحاكي تابع لمشروع آخر.', 'Cet émulateur appartient à un autre compte.': 'هذا المحاكي تابع لحساب آخر.',
    'L’image Android 36 ne s’est pas installée correctement.': 'لم يتم تثبيت صورة Android 36 بشكل صحيح.',
    'Tous les ports réservés aux émulateurs Android sont occupés. Fermez un émulateur Android puis réessayez.': 'جميع المنافذ المخصصة لمحاكيات Android مشغولة. أغلق محاكيًا ثم حاول مجددًا.',
    'Démarrez l’émulateur Android avant de charger son écran.': 'شغّل محاكي Android قبل تحميل شاشته.',
    'Démarrez le téléphone Android avant d’installer le projet.': 'شغّل هاتف Android قبل تثبيت المشروع.',
    'Identifiant Android introuvable dans app/build.gradle.kts.': 'تعذر العثور على معرّف تطبيق Android في app/build.gradle.kts.',
    'Démarrez l’émulateur Android avant de sélectionner un élément.': 'شغّل محاكي Android قبل تحديد عنصر.',
    'Aucun élément accessible trouvé à cet endroit. Essayez de cliquer au centre d’un bouton ou d’un texte.': 'لم يتم العثور على عنصر قابل للوصول هنا. جرّب النقر في وسط زر أو نص.',
    'Une commande Android a dépassé le délai autorisé. Consultez les journaux du serveur.': 'انتهت مهلة أحد أوامر Android. راجع سجلات الخادم.',
    'Une commande Android a échoué. Consultez les journaux du serveur pour le détail.': 'فشل أحد أوامر Android. راجع سجلات الخادم للتفاصيل.',
    'L’émulateur Android s’est fermé. Vérifiez que Windows Hypervisor Platform est activé.': 'أُغلق محاكي Android. تحقق من تفعيل Windows Hypervisor Platform.',
    'L’émulateur Android s’est arrêté. Consultez les journaux du serveur pour connaître la cause.': 'توقف محاكي Android. راجع سجلات الخادم لمعرفة السبب.',
    'Le téléphone Android n’a pas terminé son démarrage après 8 minutes. Consultez les journaux du serveur pour identifier la cause avant de réessayer.': 'لم يكتمل تشغيل هاتف Android بعد 8 دقائق. راجع سجلات الخادم لتحديد السبب قبل إعادة المحاولة.',
    'Android met plus de temps que prévu à démarrer…': 'يستغرق Android وقتًا أطول من المتوقع لبدء التشغيل…',
    'Erreur de l’émulateur Android.': 'خطأ في محاكي Android.',
    'Coordonnée tactile invalide.': 'إحداثيات اللمس غير صالحة.', 'Touche Android non autorisée.': 'مفتاح Android غير مسموح به.', 'Action tactile Android non prise en charge.': 'إجراء اللمس في Android غير مدعوم.',
    'Java et le SDK Android sont intégrés aux données locales de Shark.': 'تم حفظ Java وAndroid SDK ضمن بيانات Shark المحلية.',
    'Java et SDK détectés sur ce PC. Intégrez-les pour les conserver avec Shark.': 'تم العثور على Java وSDK على هذا الكمبيوتر. أضفهما للاحتفاظ بهما مع Shark.',
    'Java ou certains composants Android manquent. Shark peut les préparer ici.': 'Java أو بعض مكونات Android غير موجودة. يمكن لـ Shark إعدادها هنا.',
    'Confirmez les conditions des composants Android avant de continuer.': 'وافق على شروط مكونات Android قبل المتابعة.',
    'Impossible de vérifier les outils Android.': 'تعذر التحقق من أدوات Android.', 'Impossible d’intégrer les outils Android.': 'تعذرت إضافة أدوات Android.',
    'Java et SDK Android prêts dans le dossier local de Shark.': 'أصبح Java وAndroid SDK جاهزين في مجلد Shark المحلي.',
    'Démarrage de l’intégration des outils…': 'جارٍ بدء إعداد الأدوات…', 'Vérification des outils Android disponibles…': 'جارٍ التحقق من أدوات Android المتاحة…',
    'Intégration de Java dans les outils locaux de Shark…': 'جارٍ إضافة Java إلى أدوات Shark المحلية…', 'Téléchargement vérifié de Java…': 'جارٍ تنزيل Java والتحقق منه…',
    'Décompression de Java vérifié…': 'جارٍ فك ضغط Java الذي تم التحقق منه…', 'Intégration de la plateforme Android dans Shark…': 'جارٍ إضافة منصة Android إلى Shark…',
    'Intégration des outils de compilation Android…': 'جارٍ إضافة أدوات إنشاء Android…', 'Intégration des outils de plateforme…': 'جارٍ إضافة أدوات المنصة…',
    'Préparation de sdkmanager…': 'جارٍ تجهيز sdkmanager…', 'Intégration des outils SDK Android dans Shark…': 'جارٍ إضافة أدوات Android SDK إلى Shark…',
    'Téléchargement vérifié des outils Android…': 'جارٍ تنزيل أدوات Android والتحقق منها…', 'Décompression des outils Android vérifiés…': 'جارٍ فك ضغط أدوات Android التي تم التحقق منها…',
    'Installation des composants Android nécessaires (sans émulateur)…': 'جارٍ تثبيت مكونات Android اللازمة (من دون محاكي)…',
    'Java et SDK Android intégrés dans les données locales de Shark.': 'تمت إضافة Java وAndroid SDK إلى بيانات Shark المحلية.',
    'L’intégration des outils a échoué.': 'فشل إعداد أدوات Android.',
    'L’installation des composants Android demande l’acceptation de leurs conditions.': 'يتطلب تثبيت مكونات Android الموافقة على شروطها.',
    'La vérification d’un téléchargement Android a échoué. Aucun paquet non vérifié n’a été installé.': 'تعذر التحقق من أحد ملفات Android. لم يتم تثبيت أي حزمة غير متحقق منها.',
    'La préparation de Java a échoué.': 'تعذر إعداد Java.', 'La préparation du SDK Android a échoué.': 'تعذر إعداد Android SDK.',
    'L’intégration automatique est disponible sous Windows 11.': 'الإعداد التلقائي متاح على Windows 11.',
    'La clé API a été refusée par le fournisseur. Vérifiez-la puis réessayez.': 'رفض المزوّد مفتاح API. تحقق منه ثم حاول مجدداً.',
    'Configuration locale indisponible.': 'الإعداد المحلي غير متاح.', 'Choisissez un fournisseur IA pris en charge.': 'اختر مزوّد ذكاء اصطناعي مدعوماً.',
    'Une clé API est requise pour ce fournisseur.': 'يتطلب هذا المزوّد مفتاح API.', 'Aucun modèle de conversation compatible n’a été trouvé.': 'لم يتم العثور على نماذج محادثة متوافقة.',
    'Fournisseur IA non pris en charge.': 'مزوّد الذكاء الاصطناعي هذا غير مدعوم.', 'Limite de requêtes atteinte chez le fournisseur. Réessayez plus tard.': 'تم بلوغ حد الطلبات لدى المزوّد. حاول مجدداً لاحقاً.', 'Le fournisseur IA est temporairement indisponible.': 'مزوّد الذكاء الاصطناعي غير متاح مؤقتاً.',
    'Le délai de connexion au fournisseur est dépassé.': 'انتهت مهلة الاتصال بالمزوّد.', 'Adresse du fournisseur invalide.': 'عنوان المزوّد غير صالح.',
    'Utilisez une adresse HTTP ou HTTPS sans identifiants ni paramètres.': 'استخدم عنوان HTTP أو HTTPS من دون بيانات اعتماد أو معاملات.',
    'La clé API semble invalide.': 'يبدو مفتاح API غير صالح.', 'Impossible de joindre le fournisseur IA. Vérifiez la connexion Internet puis réessayez.': 'تعذر الاتصال بمزوّد الذكاء الاصطناعي. تحقق من الإنترنت وحاول مجدداً.',
    'La clé ou le fournisseur IA a refusé la connexion (HTTP {status}).': 'رفض المفتاح أو المزوّد الاتصال (HTTP {status}).',
    'Impossible d’enregistrer la configuration locale.': 'تعذر حفظ الإعداد المحلي.',
    'Votre espace de création': 'مساحة الإنشاء الخاصة بك', 'Que voulez-vous créer ?': 'ما الذي تريد إنشاءه؟',
    'transforme votre idée en une première version complète. Décrivez le résultat souhaité, puis faites évoluer votre projet à votre rythme.': 'يحوّل فكرتك إلى نسخة أولى متكاملة. صِف النتيجة المطلوبة ثم طوّر مشروعك بالوتيرة التي تناسبك.',
    'Décrivez l’app ou le site que vous imaginez…': 'صِف التطبيق أو الموقع الذي تتخيله…',
    'Décrivez le projet à créer': 'صِف المشروع المطلوب إنشاؤه', 'Choisir un modèle d’IA': 'اختر نموذج ذكاء اصطناعي', 'Créer': 'إنشاء', 'Créer le projet': 'إنشاء المشروع', 'Envoyer': 'إرسال',
    'Ajouter une pièce jointe': 'إضافة مرفق', 'Joindre un fichier': 'إرفاق ملف', 'Joindre une photo': 'إرفاق صورة', 'Supprimer la pièce jointe': 'إزالة المرفق',
    'Coller un texte long': 'إرفاق نص طويل', 'Collez ici votre prompt, vos notes ou votre journal de bug. Shark l’ajoutera au message comme fichier texte.': 'الصق هنا التعليمات أو الملاحظات أو سجل الأخطاء. سيُرفقها Shark بالرسالة كملف نصي.',
    'Texte à joindre': 'النص المراد إرفاقه', 'Collez le texte ici…': 'الصق النص هنا…', 'Ajouter la pièce jointe': 'إضافة المرفق',
    'Crée l’application ou le site décrits dans le texte joint et respecte ses exigences.': 'أنشئ التطبيق أو الموقع الموصوف في النص المرفق والتزم بمتطلباته.',
    'Applique au projet les changements décrits dans le texte joint.': 'طبّق على المشروع التغييرات الموضحة في النص المرفق.',
    'Réalise la demande décrite dans le texte joint.': 'نفّذ الطلب الموضح في النص المرفق.',
    'Texte long ajouté en pièce jointe .txt.': 'تمت إضافة النص الطويل كمرفق ‎.txt.', 'Collez d’abord le texte à joindre.': 'الصق أولاً النص المراد إرفاقه.',
    'Fichier trop volumineux. La limite est de 2,7 Mo au total.': 'الملف كبير جداً. الحد الإجمالي 2.7 ميغابايت.', 'Vous pouvez joindre jusqu’à 5 fichiers.': 'يمكنك إرفاق 5 ملفات كحد أقصى.',
    'Analyse les fichiers joints et indique ce qu’ils contiennent.': 'حلّل الملفات المرفقة ولخّص محتواها.',
    'Démarrer le chat vocal mains libres': 'بدء المحادثة الصوتية دون استخدام اليدين', 'Arrêter le chat vocal': 'إيقاف المحادثة الصوتية',
    'Le chat vocal n’est pas disponible dans ce navigateur.': 'المحادثة الصوتية غير متاحة في هذا المتصفح.',
    'Autorisez le micro dans votre navigateur pour utiliser le chat vocal.': 'اسمح للمتصفح باستخدام الميكروفون لتفعيل المحادثة الصوتية.',
    'Le chat vocal a rencontré une erreur.': 'حدث خطأ في المحادثة الصوتية.', 'Le chat vocal nécessite une connexion sécurisée.': 'تتطلب المحادثة الصوتية اتصالاً آمناً.',
    'Le service vocal est bloqué par le navigateur ou l’appareil.': 'تم حظر خدمة التعرف على الصوت من المتصفح أو الجهاز.',
    'Aucun microphone actif n’a été détecté. Branchez un microphone et vérifiez les autorisations du navigateur.': 'لم يتم العثور على ميكروفون نشط. صِل ميكروفوناً وتحقق من أذونات المتصفح.',
    'Le service de reconnaissance vocale du navigateur est indisponible. Vérifiez votre connexion ou réessayez plus tard.': 'خدمة التعرف على الصوت في المتصفح غير متاحة. تحقق من اتصالك أو حاول لاحقاً.',
    'Cette langue n’est pas prise en charge par le service vocal de ce navigateur.': 'خدمة الصوت في هذا المتصفح لا تدعم هذه اللغة.',
    'Le navigateur n’a pas pu reconnaître la commande vocale. Relancez le chat ou essayez un autre navigateur.': 'تعذر على المتصفح التعرف على الإدخال الصوتي. أعد تشغيل المحادثة أو جرّب متصفحاً آخر.',
    'Le navigateur n’a pas pu démarrer l’écoute. Vérifiez les réglages du microphone, puis réessayez.': 'تعذر على المتصفح بدء الاستماع. تحقق من إعدادات الميكروفون ثم حاول مجدداً.',
    'Projets': 'المشاريع', 'Nouveau': 'جديد', 'Rechercher un projet…': 'البحث عن مشروع…', 'Retour à l’accueil principal': 'العودة إلى الصفحة الرئيسية',
    'Parcourir les modèles': 'تصفح القوالب', 'Modèles de départ': 'قوالب للبدء', 'Des projets complets à personnaliser avec Shark.': 'مشاريع متكاملة يمكنك تخصيصها باستخدام Shark.',
    'Fermer les modèles': 'إغلاق القوالب', 'Rechercher un modèle…': 'ابحث عن قالب…', 'modèles disponibles': 'قوالب متاحة',
    'Aucun modèle ne correspond à cette recherche.': 'لا توجد قوالب تطابق هذا البحث.', 'Site web': 'موقع ويب', 'Application web': 'تطبيق ويب', 'Utiliser ce modèle': 'استخدم هذا القالب',
    'Type de modèle': 'نوع القالب', 'Modèles Web': 'قوالب الويب', 'Modèles APK Android': 'قوالب APK لنظام Android', 'Applications iOS': 'تطبيقات iOS', 'Bientôt': 'قريباً',
    'Les modèles iOS arrivent bientôt.': 'قوالب تطبيقات iOS قادمة قريباً.',
    'Chargement des modèles Android…': 'جارٍ تحميل قوالب Android…', 'Impossible de charger les modèles Android': 'تعذر تحميل قوالب Android',
    'Chargement des modèles…': 'جارٍ تحميل القوالب…', 'Impossible de charger les modèles': 'تعذر تحميل القوالب',
    'Publier sur GitHub': 'النشر على GitHub', 'Envoyez les fichiers du projet dans un dépôt existant. Le jeton sert uniquement à cette publication et n’est pas enregistré par Shark.': 'أرسل ملفات المشروع إلى مستودع موجود. يُستخدم الرمز لهذه العملية فقط ولا يحفظه Shark.',
    'Propriétaire': 'المالك', 'Dépôt': 'المستودع', 'Branche': 'الفرع', 'vide = branche par défaut': 'اتركه فارغاً لاستخدام الفرع الافتراضي', 'Jeton d’accès personnel': 'رمز وصول شخصي',
    'Utilisez un jeton finement limité avec l’autorisation Contents: Read and write sur le dépôt choisi.': 'استخدم رمزاً محدوداً بصلاحية Contents: Read and write للمستودع المحدد.',
    'Créer un jeton GitHub': 'إنشاء رمز GitHub', 'Publier le projet': 'نشر المشروع', 'Publier le projet sur GitHub': 'نشر المشروع على GitHub',
    'Publication en cours…': 'جارٍ النشر…', 'Projet publié': 'تم نشر المشروع', 'Voir le commit': 'عرض التعديل', 'Publication GitHub impossible': 'تعذر النشر على GitHub',
    'Générez votre app avant de la publier sur GitHub.': 'أنشئ تطبيقك قبل نشره على GitHub.', 'Fermer': 'إغلاق',
    'Fermer le panneau des projets': 'إغلاق لوحة المشاريع', 'Ouvrir les projets': 'فتح المشاريع',
    'Connectez-vous pour retrouver vos projets.': 'سجّل الدخول للوصول إلى مشاريعك.',
    'Aucun projet pour le moment.': 'لا توجد مشاريع بعد.',
    'Modèle ajusté pour analyser les images.': 'تم التبديل إلى نموذج قادر على تحليل الصور.',
    'Le modèle choisi n’est plus disponible. Shark utilise {model}.': 'لم يعد النموذج المحدد متاحًا. يستخدم Shark النموذج {model}.',
    'Outils prêts': 'الأدوات جاهزة', 'Non vérifié': 'غير مؤكّد',
    'Ce modèle est répertorié comme compatible avec les outils de Shark pour les projets Web et Android.': 'هذا النموذج متوافق مع أدوات Shark لمشاريع الويب وAndroid.',
    'Le fournisseur ne publie pas les capacités d’outils de ce modèle. La génération Web ou Android peut échouer.': 'لا يعلن المزوّد عن قدرات الأدوات لهذا النموذج. قد يفشل إنشاء مشروع ويب أو Android.',
    'Lecture du fichier impossible.': 'تعذرت قراءة هذا الملف.', 'Le modèle disponible ne peut pas analyser les photos.': 'النموذج المتاح لا يستطيع تحليل الصور.',
    'Pièce jointe invalide ou trop volumineuse.': 'هذا المرفق غير صالح أو كبير جداً.', 'La taille totale des pièces jointes dépasse 2,7 Mo.': 'تتجاوز المرفقات الحد الإجمالي البالغ 2.7 ميغابايت.',
    'Ce fichier compressé est trop volumineux pour être analysé.': 'هذا الملف المضغوط كبير جداً لتحليله.',
    'Vérification et correction automatique…': 'جارٍ التحقق والإصلاح التلقائي…',
    'La vérification automatique a détecté des erreurs persistantes. Réessayez avec une demande plus ciblée.': 'اكتشف الفحص التلقائي أخطاء تعذّر إصلاحها. جرّب وصفاً أكثر تحديداً.',
    'La génération n’a pas produit de fichiers complets. Réessayez.': 'لم ينتج الإنشاء ملفات مكتملة. حاول مرة أخرى.',
    'Envoyer le message': 'إرسال الرسالة', 'Un prompt suffit : Shark complète les détails manquants.': 'يكفي وصف واحد؛ يتولى Shark استكمال التفاصيل الناقصة.',
    'Gestionnaire de tâches': 'مدير مهام', 'Site de restaurant': 'موقع مطعم', 'Calculatrice de prêt': 'حاسبة قرض', 'Jeu du serpent': 'لعبة الثعبان', 'Portfolio': 'معرض أعمال',
    'Vos projets': 'مشاريعك', 'Rechercher…': 'بحث…', 'Aucun projet ne correspond à cette recherche.': 'لا توجد مشاريع تطابق هذا البحث.',
    'Shark vous répond': 'يردّ Shark عليك', 'Se connecter': 'تسجيل الدخول', 'Se déconnecter': 'تسجيل الخروج', 'Mon compte': 'حسابي',
    'Connexion': 'تسجيل الدخول', 'Retrouvez vos projets.': 'اعثر على مشاريعك.', 'Créer un compte': 'إنشاء حساب',
    'Créez un compte pour conserver vos projets.': 'أنشئ حساباً للاحتفاظ بمشاريعك.', 'Créer mon compte': 'إنشاء حسابي',
    'Déjà un compte ?': 'لديك حساب بالفعل؟', 'Pas encore de compte ?': 'ليس لديك حساب بعد؟', 'Nom': 'الاسم', 'E-mail': 'البريد الإلكتروني', 'Mot de passe': 'كلمة المرور',
    'Vérifiez votre adresse e-mail': 'تحقق من بريدك الإلكتروني', 'Un lien de confirmation est nécessaire pour activer votre compte.': 'يلزم رابط تأكيد لتفعيل حسابك.',
    'Ouvrir le lien de vérification local': 'فتح رابط التحقق المحلي', 'Renvoyer le lien': 'إعادة إرسال الرابط', 'Retour à la connexion': 'العودة إلى تسجيل الدخول',
    'Confirmer votre adresse': 'تأكيد عنوانك', 'Cliquez pour activer votre compte Shark.': 'انقر لتفعيل حساب Shark الخاص بك.', 'Vérifier mon adresse e-mail': 'التحقق من بريدي الإلكتروني',
    'Partager l\'app': 'مشاركة التطبيق', 'Lien public': 'رابط عام', 'Toute personne avec le lien peut utiliser l\'app.': 'يمكن لأي شخص لديه الرابط استخدام التطبيق.', 'Copier': 'نسخ',
    'Connexion au serveur': 'الاتصال بالخادم', 'Indiquez l\'adresse de votre backend déployé sur Vercel.': 'أدخل عنوان الخادم المنشور على Vercel.',
    'Tester et enregistrer': 'اختبار وحفظ', 'Astuce : renseignez l\'adresse dans le fichier': 'تلميح: أضف العنوان إلى الملف', 'pour que vos visiteurs n\'aient rien à saisir.': 'حتى لا يحتاج الزوار إلى إدخاله.',
    'Changer de mot de passe': 'تغيير كلمة المرور', 'Mot de passe actuel': 'كلمة المرور الحالية', 'Nouveau mot de passe (8 caractères min.)': 'كلمة مرور جديدة (8 أحرف على الأقل)',
    'Mettre à jour': 'تحديث', 'Supprimer le compte': 'حذف الحساب', 'Tous vos projets seront définitivement supprimés.': 'سيتم حذف جميع مشاريعك نهائياً.',
    'Confirmez avec votre mot de passe': 'أكّد باستخدام كلمة المرور', 'Supprimer définitivement': 'حذف نهائياً', 'Enregistrer': 'حفظ',
    'Chat': 'محادثة', 'Aperçu': 'معاينة', 'Dupliquer': 'نسخ', 'Partager': 'مشاركة', 'Demandez une modification…': 'اطلب تعديلاً…', 'Supprimer': 'حذف', 'Ouvrir': 'فتح',
    'Modifications non enregistrées': 'تعديلات غير محفوظة', 'Afficher les différences': 'عرض التغييرات', 'Aucune différence': 'لا توجد تغييرات',
    'Modifications enregistrées': 'تم حفظ التغييرات', 'Impossible d’enregistrer le nom du projet.': 'تعذر حفظ اسم المشروع.', 'Impossible d’enregistrer les modifications': 'تعذر حفظ التغييرات', 'Éditeur de code': 'محرر الشيفرة',
    'Le code du fichier sélectionné s’affichera ici.': 'ستظهر شيفرة الملف المحدد هنا.',
    'Sélectionner un élément dans l’aperçu': 'حدد عنصراً في المعاينة', 'Cliquez sur un élément dans l’aperçu': 'انقر على عنصر في المعاينة', 'Sélectionner': 'تحديد',
    'L’aperçu Web doit être prêt pour sélectionner un élément.': 'يجب أن تكون معاينة الويب جاهزة لتحديد عنصر.',
    'Corriger avec Shark': 'إصلاح باستخدام Shark', 'Erreur détectée dans l’app': 'تم اكتشاف خطأ في التطبيق', 'Limite de corrections atteinte': 'تم بلوغ حد الإصلاحات',
    'Aperçu local indisponible': 'المعاينة المحلية غير متاحة', 'Impossible de préparer l’aperçu local isolé.': 'تعذر تجهيز المعاينة المحلية المعزولة.',
    'Préparation de l’aperçu': 'جارٍ تجهيز المعاينة', 'Ouverture de l’application': 'جارٍ فتح التطبيق', 'Vérification de l’application': 'جارٍ فحص التطبيق',
    'Avertissements détectés': 'تم رصد تحذيرات', 'Avertissements dans l’application': 'تحذيرات في التطبيق',
    'L’aperçu ne confirme pas son chargement.': 'لم تؤكد المعاينة اكتمال التحميل.',
    'Shark corrige automatiquement l’aperçu…': 'يعالج Shark المعاينة تلقائيًا…',
    'L’aperçu est resté vide après le chargement.': 'ظلت المعاينة فارغة بعد التحميل.',
    'Aperçu Web prêt': 'معاينة الويب جاهزة', 'Le projet Web ne produit pas encore d’aperçu compilé.': 'لم ينتج مشروع الويب معاينة مُجمّعة بعد.',
    'Élément sélectionné. Décrivez le changement souhaité dans le chat.': 'تم تحديد العنصر. صف التغيير المطلوب في المحادثة.', 'Contexte de l’élément sélectionné :': 'سياق العنصر المحدد:',
    'Démarrer la dictée': 'بدء الإملاء', 'Arrêter la dictée et transcrire': 'إيقاف الإملاء وتحويله إلى نص', 'La dictée par serveur n’est pas configurée.': 'الإملاء عبر الخادم غير مُعدّ.',
    'La dictée audio nécessite un microphone pris en charge et une connexion sécurisée.': 'يتطلب الإملاء الصوتي ميكروفوناً مدعوماً واتصالاً آمناً.',
    'Autorisez le microphone pour utiliser la dictée.': 'اسمح باستخدام الميكروفون للإملاء.', 'Ce navigateur ne peut pas enregistrer ce format audio.': 'لا يستطيع هذا المتصفح تسجيل هذا التنسيق الصوتي.',
    'L’enregistrement dépasse la limite de 12 Mo.': 'يتجاوز التسجيل الحد البالغ 12 ميغابايت.', 'Transcription en cours…': 'جارٍ تحويل الصوت إلى نص…',
    'Transcription prête. Relisez le texte avant de l’envoyer.': 'اكتمل التحويل. راجع النص قبل إرساله.', 'Transcription impossible': 'تعذر تحويل الصوت إلى نص',
    'Impossible de démarrer l’enregistrement audio.': 'تعذر بدء التسجيل الصوتي.', 'Enregistrement en cours. Appuyez de nouveau pour transcrire.': 'جارٍ التسجيل. اضغط مرة أخرى لتحويله إلى نص.',
    'Durée maximale atteinte.': 'تم بلوغ الحد الأقصى للمدة.',
    'Arrêter': 'إيقاف', 'Code': 'الرمز', 'Plan': 'الخطة', 'Journaux de commande': 'سجلات الأوامر', 'Plan du projet': 'خطة المشروع', 'Aucun plan enregistré. Pour un produit important, demandez à Shark de le construire par étapes et de conserver son avancement ici.': 'لم تُحفظ خطة بعد. اطلب من Shark تنفيذ المنتجات الكبيرة على مراحل وحفظ تقدمها هنا.', 'Mis à jour': 'تم التحديث', 'Utilisateurs visés': 'المستخدمون المستهدفون', 'Plateformes': 'المنصات', 'Architecture prévue': 'البنية المخططة', 'Décisions': 'القرارات', 'Étapes de réalisation': 'مراحل التنفيذ', 'tâches terminées': 'مهام مكتملة', 'Preuve': 'الدليل', 'Questions ouvertes': 'أسئلة مفتوحة', 'À faire': 'مخطط', 'En cours': 'قيد التنفيذ', 'Bloqué': 'متعثر', 'Terminé': 'مكتمل', 'Backend': 'الخادم', 'Versions': 'الإصدارات', 'Ordinateur': 'كمبيوتر', 'Tablette': 'جهاز لوحي', 'Mobile': 'هاتف',
    'Recharger': 'إعادة تحميل', 'Copier le code': 'نسخ الرمز', 'Télécharger': 'تنزيل', 'Télécharger tous les fichiers en ZIP': 'تنزيل كل الملفات بصيغة ZIP',
    'Type de projet': 'نوع المشروع', 'App web': 'تطبيق ويب', 'Android natif': 'Android أصلي', 'Android natif détecté automatiquement.': 'تم اكتشاف تطبيق Android الأصلي تلقائيًا.', 'Projet Android natif créé pour préserver le projet Web.': 'تم إنشاء مشروع Android أصلي منفصل للحفاظ على مشروع الويب.',
    'Kotlin · Jetpack Compose': 'Kotlin · Jetpack Compose', 'Application Android native': 'تطبيق Android أصلي', 'Votre app Android': 'تطبيق Android الخاص بك', 'Sources Kotlin/Android': 'مصادر Kotlin/Android',
    'React · Vite': 'React · Vite',
    'L’interface Compose se visualise sur un émulateur ou un appareil Android. Compilez l’APK debug pour l’installer et vérifier le rendu natif.': 'يمكن معاينة واجهة Compose على محاكي أو جهاز Android. أنشئ APK للاختبار وثبّته للتحقق من التطبيق الأصلي.',
    'Interface Compose': 'واجهة Compose', 'Composables Material 3': 'مكونات Material 3', 'État séparé': 'حالة منفصلة', 'ViewModel et StateFlow': 'ViewModel وStateFlow',
    'Données isolées': 'طبقة البيانات', 'Couche repository': 'طبقة المستودع',
    '{count} fichiers dans le projet Kotlin/Gradle. Les sources restent modifiables dans l’onglet Code.': '{count} ملفات في مشروع Kotlin/Gradle. يمكنك تعديل المصدر من تبويب الشيفرة.',
    'ZIP Web': 'ZIP الويب', 'Projet Android': 'مشروع Android', 'Télécharger les sources Android en ZIP': 'تنزيل مصدر Android بصيغة ZIP', 'Projet Android téléchargé': 'تم تنزيل مشروع Android',
    'Compiler un APK debug Kotlin installable': 'إنشاء APK تجريبي قابل للتثبيت باستخدام Kotlin', 'APK debug': 'APK تجريبي', 'APK debug prêt à installer': 'APK التجريبي جاهز للتثبيت',
    'Le partage des applications Android natives n’est pas encore disponible.': 'مشاركة تطبيقات Android الأصلية غير متاحة بعد.',
    'APK debug indisponible : {requirements}.': 'APK التجريبي غير متاح: {requirements}.', 'Java et Android SDK sont prêts pour compiler l’APK debug.': 'Java وAndroid SDK جاهزان لإنشاء APK التجريبي.',
    'Configuration requise': 'الإعداد المطلوب', 'Java 17': 'Java 17', 'Android SDK Platform 37': 'Android SDK Platform 37', 'Android SDK Build Tools': 'أدوات إنشاء Android SDK', 'Android SDK Build Tools 36.0.0 ou plus récent': 'أدوات إنشاء Android SDK 36.0.0 أو أحدث',
    'Préparation de Gradle…': 'جارٍ تجهيز Gradle…', 'Installation de Gradle vérifié…': 'جارٍ تثبيت Gradle بعد التحقق…', 'Compilation Android debug…': 'جارٍ إنشاء APK تجريبي لنظام Android…',
    'Télécharger le projet web en ZIP': 'تنزيل مشروع الويب بصيغة ZIP',
    'Compiler un APK Android non signé': 'إنشاء APK غير موقّع لنظام Android', 'Compiler un paquet IPA iOS non signé': 'إنشاء IPA غير موقّع لنظام iOS',
    'La compilation APK nécessite un serveur Windows avec Node.js 22, Java et le SDK Android. Aucun worker distant n’est requis en local.': 'يتطلب بناء APK خادم Windows مزوداً بـ Node.js 22 وJava وAndroid SDK. لا حاجة إلى عامل بناء بعيد عند التشغيل محلياً.',
    'IPA — bientôt disponible': 'IPA — قريبًا',
    'La création d’applications iOS est en cours de programmation.': 'إنشاء تطبيقات iOS قيد التطوير حاليًا.',
    'Merci pour votre demande ! La création d’applications iOS est en cours de programmation. Je ne peux pas encore générer cette version, mais vous pouvez continuer à créer votre app web dans Shark.': 'شكرًا لطلبك! إنشاء تطبيقات iOS قيد التطوير حاليًا. لا يمكنني إنشاء هذه النسخة بعد، لكن يمكنك متابعة إنشاء تطبيق الويب في Shark.',
    'Ouvrir dans un nouvel onglet': 'فتح في علامة تبويب جديدة', 'Fichiers': 'الملفات', 'fichier': 'ملف', 'fichiers': 'ملفات', 'Votre app apparaîtra ici': 'سيظهر تطبيقك هنا',
    'Afficher l’arborescence des fichiers': 'إظهار ملفات المشروع', 'Masquer l’arborescence des fichiers': 'إخفاء ملفات المشروع', 'Fermer l’arborescence': 'إغلاق شجرة الملفات',
    'Fichier binaire — aperçu disponible dans l’app': 'ملف ثنائي — المعاينة متاحة في التطبيق',
    'Aucun fichier dans ce projet.': 'لا توجد ملفات في هذا المشروع.',
    'Attendez la fin de la génération avant de télécharger le projet.': 'انتظر حتى يكتمل الإنشاء قبل تنزيل المشروع.',
    'Enregistrez ou annulez les modifications avant le téléchargement.': 'احفظ التعديلات أو ألغها قبل التنزيل.',
    'Enregistrez ou annulez les modifications avant de continuer.': 'احفظ التعديلات أو ألغها قبل المتابعة.',
    'Décrivez ce que vous voulez construire dans le chat.': 'صِف ما تريد إنشاءه في المحادثة.', 'Construction…': 'جارٍ الإنشاء…',
    'Que voulez-vous construire ?': 'ما الذي تريد إنشاءه؟', 'Activité de Shark': 'نشاط Shark', 'Décrivez votre app ou votre site, puis demandez des modifications.': 'صِف تطبيقك أو موقعك ثم اطلب التعديلات.',
    'Restaurer': 'استعادة', 'Les versions apparaîtront ici après votre première génération.': 'ستظهر الإصدارات هنا بعد أول عملية إنشاء.',
    'Serveur connecté et prêt.': 'الخادم متصل وجاهز.', 'Serveur connecté, mais la génération IA n’est pas configurée.': 'الخادم متصل، لكن إنشاء الذكاء الاصطناعي غير مُعدّ.',
    'Vérification du serveur…': 'جارٍ التحقق من الخادم…', 'Vérification en cours…': 'جارٍ التحقق…', 'Adresse e-mail confirmée. Vous pouvez vous connecter.': 'تم تأكيد البريد الإلكتروني. يمكنك تسجيل الدخول.',
    'Profil mis à jour': 'تم تحديث الملف الشخصي', 'Mot de passe mis à jour': 'تم تحديث كلمة المرور', 'Compte supprimé': 'تم حذف الحساب', 'Projet supprimé': 'تم حذف المشروع',
    'Lien copié': 'تم نسخ الرابط', 'Copie impossible': 'تعذر النسخ', 'Version restaurée': 'تمت استعادة الإصدار', 'Rien à copier': 'لا يوجد ما يمكن نسخه',
    'ZIP mobile': 'ملف تطبيق الهاتف', 'Télécharger le projet mobile': 'تنزيل مشروع تطبيق الهاتف', 'Projet mobile téléchargé': 'تم تنزيل مشروع تطبيق الهاتف',
    'Télécharger l’APK': 'تنزيل APK', 'Compiler un APK de test': 'إنشاء APK للاختبار', 'Compilation…': 'جارٍ البناء…', 'APK de test téléchargé': 'تم تنزيل APK الاختبار', 'Compilation Android impossible': 'تعذر إنشاء تطبيق Android',
    'Compilation en file d’attente…': 'البناء في قائمة الانتظار…', 'Préparation des fichiers…': 'جارٍ تجهيز ملفات المشروع…', 'Installation des dépendances Android…': 'جارٍ تثبيت متطلبات Android…', 'Installation initiale des dépendances Android…': 'جارٍ تثبيت متطلبات Android لأول مرة…', 'Réutilisation des dépendances locales…': 'جارٍ إعادة استخدام المتطلبات المحلية…', 'Configuration du projet Android…': 'جارٍ إعداد مشروع Android…', 'Synchronisation de l’application…': 'جارٍ مزامنة التطبيق…', 'Compilation Gradle de l’APK…': 'جارٍ إنشاء APK باستخدام Gradle…', 'APK prêt au téléchargement': 'APK جاهز للتنزيل', 'IPA prêt au téléchargement': 'IPA جاهز للتنزيل', 'Compilation distante en cours…': 'جارٍ البناء عن بُعد…', 'Échec de la compilation': 'فشل البناء',
    'Avancement indicatif de la compilation': 'التقدم التقديري للبناء',
    'APK non signé téléchargé': 'تم تنزيل APK غير الموقّع', 'IPA non signé téléchargé': 'تم تنزيل IPA غير الموقّع', 'Compilation iOS impossible': 'تعذر إنشاء تطبيق iOS',
    'Code copié': 'تم نسخ الرمز', 'Rien à télécharger': 'لا يوجد ما يمكن تنزيله', 'Aucun fichier à télécharger': 'لا توجد ملفات للتنزيل', 'Projet ZIP téléchargé': 'تم تنزيل ملف ZIP للمشروع',
    'Rien à ouvrir': 'لا يوجد ما يمكن فتحه', 'Aucun code pour le moment': 'لا يوجد رمز بعد', 'Fichier indisponible': 'الملف غير متاح',
    'à l\'instant': 'الآن', 'Supprimer ce projet ?': 'حذف هذا المشروع؟', 'Supprimer votre compte et tous vos projets ? Cette action est définitive.': 'حذف حسابك وجميع مشاريعك؟ لا يمكن التراجع عن هذا الإجراء.',
    'Cette suppression est irréversible. Le projet et ses fichiers seront supprimés de votre historique et du serveur Shark.': 'هذا الحذف نهائي. سيُحذف المشروع وملفاته من سجلك ومن خادم Shark.',
    'Supprimer le projet': 'حذف المشروع', 'Annuler': 'إلغاء', 'Impossible de supprimer le projet': 'تعذر حذف المشروع', 'Sans titre': 'بلا عنوان',
    'Impossible de créer le projet': 'تعذر إنشاء المشروع', 'Projet introuvable': 'المشروع غير موجود', 'Ouvre un projet pour continuer cette conversation.': 'افتح مشروعاً لمتابعة هذه المحادثة.',
    'Générez votre app avant de la partager.': 'أنشئ تطبيقك قبل مشاركته.', 'lignes': 'سطر',
    'Mode développement : utilisez le lien local pour confirmer {email}.': 'وضع التطوير: استخدم الرابط المحلي لتأكيد {email}.',
    'Nous avons envoyé un lien à {email}. Ouvrez-le pour confirmer votre adresse.': 'أرسلنا رابطاً إلى {email}. افتحه لتأكيد عنوانك.',
    'Mode développement : voici un nouveau lien local pour {email}.': 'وضع التطوير: هذا رابط محلي جديد لتأكيد {email}.',
    'Si un compte non confirmé existe pour {email}, un nouveau lien a été envoyé.': 'إذا كان هناك حساب غير مؤكد لهذا العنوان {email}، فقد أُرسل رابط جديد.',
    'Le message est trop long (4000 caractères max).': 'الرسالة طويلة جداً (الحد الأقصى 4000 حرف).',
    'Le message est trop long (8000 caractères max).': 'الرسالة طويلة جداً (الحد الأقصى 8000 حرف).',
    'La génération conversationnelle n’est pas configurée sur le serveur.': 'المحادثة غير مُعدّة على الخادم.',
    'Les inscriptions sont fermées sur cette instance.': 'التسجيل مغلق في هذا الخادم.',
    'Le mot de passe doit contenir au moins 8 caractères.': 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.',
    'Un compte existe déjà avec cette adresse.': 'يوجد حساب بالفعل بهذا العنوان.',
    'Lien de vérification invalide ou expiré.': 'رابط التحقق غير صالح أو منتهي الصلاحية.',
    'Le nouveau mot de passe doit contenir au moins 8 caractères.': 'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.',
    'Erreur pendant la génération.': 'حدث خطأ أثناء الإنشاء.', 'Impossible de répondre pour le moment.': 'تعذرت الإجابة الآن.',
    'Une app de gestion de tâches style Kanban avec colonnes À faire, En cours, Terminé, glisser-déposer et filtres.': 'تطبيق لإدارة المهام بأسلوب كانبان مع أعمدة: للإنجاز وقيد التنفيذ ومكتمل، وإمكانية السحب والإفلات والتصفية.',
    'Un site vitrine élégant pour un bistrot parisien : accueil, menu, horaires, galerie et formulaire de réservation.': 'موقع أنيق لمطعم صغير في باريس: الصفحة الرئيسية والقائمة وساعات العمل ومعرض الصور ونموذج الحجز.',
    'Une calculatrice de prêt immobilier avec mensualités, tableau d\'amortissement et graphique.': 'حاسبة قرض عقاري تعرض الأقساط الشهرية وجدول السداد ورسمًا بيانيًا.',
    'Un jeu Snake moderne avec score, meilleur score, niveaux de vitesse et contrôles tactiles.': 'لعبة ثعبان عصرية مع النقاط وأفضل نتيجة ومستويات سرعة وعناصر تحكم باللمس.',
    'Un portfolio minimaliste pour une designer : projets en grille, à propos, contact.': 'معرض أعمال بسيط لمصممة، مع شبكة للمشاريع وقسم تعريفي وصفحة للتواصل.',
  },
};

messages.en['Échec'] = 'Failed';
messages.ar['Échec'] = 'فشل';
messages.en['En attente'] = 'Waiting';
messages.ar['En attente'] = 'قيد الانتظار';
messages.en['Connexion interrompue'] = 'Connection interrupted';
messages.ar['Connexion interrompue'] = 'انقطع الاتصال';
messages.en['Arrêté'] = 'Stopped';
messages.ar['Arrêté'] = 'متوقف';
messages.en['Préparation de la demande'] = 'Preparing your request';
messages.ar['Préparation de la demande'] = 'جارٍ تجهيز طلبك';
messages.en['Le modèle prépare la réponse'] = 'The model is preparing its response';
messages.ar['Le modèle prépare la réponse'] = 'النموذج يجهز الرد';
messages.en['Le modèle rédige sa réponse'] = 'The model is writing its response';
messages.ar['Le modèle rédige sa réponse'] = 'النموذج يكتب الرد';
messages.en['Enregistrement des fichiers'] = 'Saving project files';
messages.ar['Enregistrement des fichiers'] = 'جارٍ حفظ ملفات المشروع';
messages.en['Actualisation de l’aperçu'] = 'Refreshing the preview';
messages.ar['Actualisation de l’aperçu'] = 'جارٍ تحديث المعاينة';
messages.en['Lancer'] = 'Start';
messages.ar['Lancer'] = 'ابدأ';
messages.en['Démarrer ou recompiler l’aperçu'] = 'Start or rebuild the preview';
messages.ar['Démarrer ou recompiler l’aperçu'] = 'ابدأ المعاينة أو أعد إنشاءها';
messages.en['Compilation de l’aperçu Web…'] = 'Building the web preview…';
messages.ar['Compilation de l’aperçu Web…'] = 'جارٍ إنشاء معاينة الويب…';
messages.en['Impossible de démarrer l’aperçu.'] = 'Could not start the preview.';
messages.ar['Impossible de démarrer l’aperçu.'] = 'تعذر بدء المعاينة.';
messages.en['Corriger'] = 'Fix';
messages.ar['Corriger'] = 'إصلاح';
messages.en['Demander à Shark de diagnostiquer et corriger l’aperçu'] = 'Ask Shark to diagnose and fix the preview';
messages.ar['Demander à Shark de diagnostiquer et corriger l’aperçu'] = 'اطلب من Shark تشخيص المعاينة وإصلاحها';
messages.en['Échec de l’aperçu'] = 'Preview failed';
messages.ar['Échec de l’aperçu'] = 'فشلت المعاينة';
messages.en['Aucune nouvelle étape depuis {seconds} s, mais Shark reste connecté.'] = 'No new step for {seconds}s, but Shark is still connected.';
messages.ar['Aucune nouvelle étape depuis {seconds} s, mais Shark reste connecté.'] = 'لا توجد خطوة جديدة منذ {seconds} ثانية، لكن Shark ما زال متصلاً.';
messages.en['Aucune réponse récente du serveur. La génération semble interrompue; arrêtez puis relancez.'] = 'The server has not responded recently. Generation may have stopped; stop it and try again.';
messages.ar['Aucune réponse récente du serveur. La génération semble interrompue; arrêtez puis relancez.'] = 'لم يستجب الخادم مؤخراً. قد يكون الإنشاء قد توقف؛ أوقفه ثم أعد المحاولة.';
messages.en['Aucun fichier du projet n’a été modifié. Demande à Shark d’appliquer la correction depuis le bouton de l’aperçu.'] = 'No project files were changed. Ask Shark to apply the fix from the preview button.';
messages.ar['Aucun fichier du projet n’a été modifié. Demande à Shark d’appliquer la correction depuis le bouton de l’aperçu.'] = 'لم يتم تعديل ملفات المشروع. اطلب من Shark تطبيق الإصلاح من زر المعاينة.';
messages.en['Le flux de génération s’est terminé avant sa confirmation.'] = 'The generation stream ended before confirming completion.';
messages.ar['Le flux de génération s’est terminé avant sa confirmation.'] = 'انتهى تدفق الإنشاء قبل تأكيد اكتماله.';
messages.en['Java et le SDK Android compilent les APK sur ce PC. L’émulateur et son image Android s’installent une fois puis sont partagés entre tous les projets locaux.'] = 'Java and the Android SDK build APKs on this PC. The emulator and its Android image are installed once and shared by all local projects.';
messages.ar['Java et le SDK Android compilent les APK sur ce PC. L’émulateur et son image Android s’installent une fois puis sont partagés entre tous les projets locaux.'] = 'يُستخدم Java وAndroid SDK لبناء ملفات APK على هذا الكمبيوتر. يُثبّت المحاكي وصورة Android مرة واحدة ويُشارَك بهما بين جميع المشاريع المحلية.';
messages.en['Changements par fichier'] = 'File changes';
messages.en['Réparation de package-lock.json'] = 'Repairing package-lock.json';
messages.en['Nouvelle installation reproductible avec package-lock.json'] = 'Reinstalling from the repaired package-lock.json';
messages.en['ligne'] = 'line';
messages.en['Ajouté'] = 'Added';
messages.en['Modifié'] = 'Modified';
messages.en['Supprimé'] = 'Deleted';
messages.en['Aucun changement de fichier'] = 'No file changes';
messages.en['Liste limitée aux 200 premiers fichiers.'] = 'Showing the first 200 changed files.';
messages.ar['Changements par fichier'] = 'التغييرات حسب الملف';
messages.ar['Réparation de package-lock.json'] = 'إصلاح package-lock.json';
messages.ar['Nouvelle installation reproductible avec package-lock.json'] = 'إعادة التثبيت باستخدام package-lock.json المُصلح';
messages.ar['ligne'] = 'سطر';
messages.ar['lignes'] = 'أسطر';
messages.ar['Ajouté'] = 'أُضيف';
messages.ar['Modifié'] = 'عُدّل';
messages.ar['Supprimé'] = 'حُذف';
messages.ar['Aucun changement de fichier'] = 'لا توجد تغييرات في الملفات';
messages.ar['Liste limitée aux 200 premiers fichiers.'] = 'يتم عرض أول 200 ملف تم تغييره.';
messages.en['Ouvrir la fenêtre de test'] = 'Open test window';
messages.ar['Ouvrir la fenêtre de test'] = 'افتح نافذة الاختبار';
messages.en['Laboratoire Android'] = 'Android workspace';
messages.ar['Laboratoire Android'] = 'مساحة عمل Android';
messages.en['Ouvre l’émulateur dans une fenêtre redimensionnable pour tester le téléphone, la tablette et Android TV. Garde ici les informations et les actions du projet.'] = 'Open the emulator in a resizable window to test phone, tablet, and Android TV layouts. Keep project information and build actions here.';
messages.ar['Ouvre l’émulateur dans une fenêtre redimensionnable pour tester le téléphone, la tablette et Android TV. Garde ici les informations et les actions du projet.'] = 'افتح المحاكي في نافذة قابلة لتغيير الحجم لاختبار الهاتف واللوحي وAndroid TV. تبقى معلومات المشروع وإجراءات البناء هنا.';
messages.en['Fichiers du projet'] = 'Project files';
messages.ar['Fichiers du projet'] = 'ملفات المشروع';
messages.en['Sources Kotlin et configuration Gradle'] = 'Kotlin sources and Gradle configuration';
messages.ar['Sources Kotlin et configuration Gradle'] = 'مصادر Kotlin وإعداد Gradle';
messages.en['Environnement de build'] = 'Build environment';
messages.ar['Environnement de build'] = 'بيئة البناء';
messages.en['Java et SDK Android locaux'] = 'Local Java and Android SDK';
messages.ar['Java et SDK Android locaux'] = 'Java وAndroid SDK المحليان';
messages.en['Appareil virtuel'] = 'Virtual device';
messages.ar['Appareil virtuel'] = 'الجهاز الافتراضي';
messages.en['État synchronisé avec la fenêtre de test'] = 'Status synced with the test window';
messages.ar['État synchronisé avec la fenêtre de test'] = 'الحالة متزامنة مع نافذة الاختبار';
messages.en['Identifiant Android'] = 'Android application ID';
messages.ar['Identifiant Android'] = 'معرّف تطبيق Android';
messages.en['Package déclaré par le projet'] = 'Package declared by the project';
messages.ar['Package déclaré par le projet'] = 'الحزمة المعلنة في المشروع';
messages.en['Formats de test'] = 'Test profiles';
messages.ar['Formats de test'] = 'أنماط الاختبار';
messages.en['Téléphone · portrait et paysage'] = 'Phone · portrait and landscape';
messages.ar['Téléphone · portrait et paysage'] = 'هاتف · عمودي وأفقي';
messages.en['Tablette · portrait et paysage'] = 'Tablet · portrait and landscape';
messages.ar['Tablette · portrait et paysage'] = 'لوحي · عمودي وأفقي';
messages.en['Android TV · 16:9'] = 'Android TV · 16:9';
messages.ar['Android TV · 16:9'] = 'Android TV · 16:9';
messages.en['Parcours de test'] = 'Testing workflow';
messages.ar['Parcours de test'] = 'خطوات الاختبار';
messages.en['Démarrer le téléphone dans la fenêtre d’émulation.'] = 'Start the device in the emulator window.';
messages.ar['Démarrer le téléphone dans la fenêtre d’émulation.'] = 'شغّل الجهاز في نافذة المحاكي.';
messages.en['Compiler et installer l’APK debug depuis Shark.'] = 'Build and install the debug APK from Shark.';
messages.ar['Compiler et installer l’APK debug depuis Shark.'] = 'أنشئ ملف APK التجريبي وثبّته من Shark.';
messages.en['Naviguer dans l’application avec la souris et les commandes Android.'] = 'Navigate the app with your mouse and Android controls.';
messages.ar['Naviguer dans l’application avec la souris et les commandes Android.'] = 'تنقّل في التطبيق باستخدام الفأرة وأزرار Android.';
messages.en['La fenêtre de test a été bloquée par le navigateur. Autorisez les fenêtres contextuelles pour Shark.'] = 'The browser blocked the test window. Allow pop-ups for Shark.';
messages.ar['La fenêtre de test a été bloquée par le navigateur. Autorisez les fenêtres contextuelles pour Shark.'] = 'حظر المتصفح نافذة الاختبار. اسمح بالنوافذ المنبثقة لموقع Shark.';
messages.en['Émulateur Android'] = 'Android emulator';
messages.ar['Émulateur Android'] = 'محاكي Android';
messages.en['Non renseigné'] = 'Not set';
messages.ar['Non renseigné'] = 'غير محدد';
messages.en['Vérification…'] = 'Checking…';
messages.ar['Vérification…'] = 'جارٍ التحقق…';
messages.en['Zoom de l’écran Android'] = 'Android screen zoom';
messages.ar['Zoom de l’écran Android'] = 'تكبير شاشة Android';

const supported = new Set(['fr', 'en', 'ar']);
const normalize = (value) => {
  const language = String(value || '').toLowerCase().split(/[-_]/)[0];
  return supported.has(language) ? language : 'fr';
};
const browserLanguage = () => {
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const candidate of candidates) {
    const language = normalize(candidate);
    if (/^(fr|en|ar)(?:[-_]|$)/i.test(String(candidate || ''))) return language;
  }
  return 'fr';
};
let language = (() => {
  try {
    const saved = localStorage.getItem('shark_language');
    return saved && supported.has(saved) ? saved : browserLanguage();
  } catch { return browserLanguage(); }
})();

const emailTemplates = Object.keys(messages.en).filter((key) => key.includes('{email}'));
function translateText(source, target) {
  if (target === 'fr') return source;
  const table = messages[target];
  if (!table) return source;
  if (table[source]) return table[source];
  for (const template of emailTemplates) {
    const [before, after] = template.split('{email}');
    if (source.startsWith(before) && source.endsWith(after)) {
      const email = source.slice(before.length, source.length - after.length || undefined);
      return table[template].replace('{email}', email);
    }
  }
  return source;
}
function inProtectedContent(node) {
  const parent = node.parentElement;
  return parent?.closest('[data-no-translate],script,style,code,pre,svg,iframe,#fileList,#codeView,#selectedFileName,#projectName,#accountEmail,#shareLink');
}
function translateNode(node, target, sourceLanguage = language) {
  if (!node.nodeValue?.trim() || inProtectedContent(node)) return;
  const expected = translateText(node.__sharkOriginalText || node.nodeValue, sourceLanguage);
  if (node.__sharkOriginalText === undefined || (node.nodeValue !== expected && node.nodeValue !== node.__sharkOriginalText)) {
    node.__sharkOriginalText = node.nodeValue;
  }
  const original = node.__sharkOriginalText;
  const lead = original.match(/^\s*/)?.[0] || '';
  const tail = original.match(/\s*$/)?.[0] || '';
  const content = original.slice(lead.length, original.length - tail.length || undefined);
  const translated = `${lead}${translateText(content, target)}${tail}`;
  if (node.nodeValue !== translated) node.nodeValue = translated;
}
const translatableAttributes = ['placeholder', 'title', 'aria-label'];
function translateAttribute(element, attribute, target, sourceLanguage = language) {
  const rawKey = `__sharkOriginal_${attribute}`;
  const current = element.getAttribute(attribute);
  if (current === null || element.closest('[data-no-translate],#fileList,#projectName,#accountEmail,#shareLink')) return;
  const expected = translateText(element[rawKey] || current, sourceLanguage);
  if (element[rawKey] === undefined || (current !== expected && current !== element[rawKey])) element[rawKey] = current;
  const translated = translateText(element[rawKey], target);
  if (current !== translated) element.setAttribute(attribute, translated);
}
function translateTree(root, target, sourceLanguage = language) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) translateNode(node, target, sourceLanguage);
  if (root.nodeType === Node.ELEMENT_NODE) {
    for (const attribute of translatableAttributes) translateAttribute(root, attribute, target, sourceLanguage);
  }
  root.querySelectorAll?.('*').forEach((element) => {
    for (const attribute of translatableAttributes) translateAttribute(element, attribute, target, sourceLanguage);
  });
}
function setLanguage(next, persist = false) {
  const target = normalize(next);
  const previous = language;
  translateTree(document.documentElement, target, previous);
  language = target;
  document.documentElement.lang = target;
  document.documentElement.dir = target === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('.language-select').forEach((select) => { select.value = target; });
  if (persist) {
    try { localStorage.setItem('shark_language', target); } catch {}
  }
  window.dispatchEvent(new CustomEvent('shark:language-change', { detail: { language: target } }));
}

setLanguage(language);
document.addEventListener('change', (event) => {
  if (event.target.matches('.language-select')) setLanguage(event.target.value, true);
});
const observer = new MutationObserver((records) => {
  for (const record of records) {
    if (record.type === 'characterData') translateNode(record.target, language);
    for (const node of record.addedNodes || []) {
      if (node.nodeType === Node.TEXT_NODE) translateNode(node, language);
      else if (node.nodeType === Node.ELEMENT_NODE) translateTree(node, language);
    }
    if (record.type === 'attributes' && translatableAttributes.includes(record.attributeName)) {
      translateAttribute(record.target, record.attributeName, language);
    }
  }
});
observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: translatableAttributes });
window.addEventListener('languagechange', () => {
  try { if (!localStorage.getItem('shark_language')) setLanguage(browserLanguage()); }
  catch { setLanguage(browserLanguage()); }
});

Object.assign(messages.en, {
  'Journal de compilation et d’installation APK': 'APK build and install log',
  'Journal APK': 'APK log', 'Compilation et installation': 'Build and install', 'Démarrage de l’émulateur': 'Starting the emulator', 'Opération Android': 'Android operation',
  'Nettoyage Gradle': 'Gradle clean', 'Synchronisation Gradle': 'Gradle sync', 'À jour': 'Live', 'Indisponible': 'Unavailable', 'Copié': 'Copied', 'Copie impossible': 'Could not copy',
  'Tag Android invalide': 'Invalid Android tag', 'Tous les tags': 'All tags', 'Tag': 'Tag', 'Filtrer par tag': 'Filter by tag', 'Filtrer par tag Android': 'Filter by Android tag',
  'Journaux Android Logcat': 'Android Logcat', 'Journaux de l’appareil en direct': 'Live device logs', 'Actualiser Logcat': 'Refresh Logcat', 'Copier les lignes Logcat': 'Copy Logcat lines',
  'Logcat Android': 'Android Logcat',
  'Sortie de compilation et d’installation': 'Build and install output', 'Lignes Logcat de l’émulateur': 'Emulator Logcat lines',
  'Les sorties Gradle et ADB apparaîtront ici pendant la compilation et l’installation.': 'Gradle and ADB output will appear here during build and installation.',
  'Les journaux Android apparaîtront ici quand l’émulateur sera prêt.': 'Android logs will appear here when the emulator is ready.',
  'Aucune ligne Logcat pour ce filtre.': 'No Logcat lines match this filter.', 'Démarrez l’émulateur pour charger Logcat.': 'Start the emulator to load Logcat.',
  'Utilisez uniquement des lettres, chiffres, points, tirets ou soulignés.': 'Use only letters, numbers, periods, hyphens, or underscores.', 'Impossible de charger Logcat.': 'Could not load Logcat.',
  'Nettoyer les sorties Gradle': 'Clean Gradle outputs', 'Synchroniser le projet Gradle': 'Sync the Gradle project', 'Reconstruire et réinstaller l’APK': 'Rebuild and reinstall the APK',
  'Nettoyer': 'Clean', 'Synchroniser': 'Sync', 'Reconstruire': 'Rebuild', 'Nettoyage Gradle en cours…': 'Cleaning Gradle outputs…', 'Synchronisation Gradle en cours…': 'Syncing the Gradle project…',
  'Reconstruction et installation de l’APK…': 'Rebuilding and installing the APK…', 'Nettoyage des fichiers de compilation Android…': 'Cleaning Android build files…',
  'Synchronisation du projet Gradle Android…': 'Syncing the Android Gradle project…', 'Nettoyage Android terminé.': 'Android clean completed.', 'Synchronisation Gradle terminée.': 'Gradle sync completed.',
  'APK reconstruit, installé et lancé sur le téléphone Android.': 'APK rebuilt, installed, and launched on the Android device.', 'L’opération Gradle a échoué.': 'The Gradle operation failed.',
  'Opération en cours': 'Operation in progress',
});
Object.assign(messages.ar, {
  'Journal de compilation et d’installation APK': 'سجل بناء APK وتثبيته',
  'Journal APK': 'سجل APK', 'Compilation et installation': 'البناء والتثبيت', 'Démarrage de l’émulateur': 'بدء المحاكي', 'Opération Android': 'عملية Android',
  'Nettoyage Gradle': 'تنظيف Gradle', 'Synchronisation Gradle': 'مزامنة Gradle', 'À jour': 'مباشر', 'Indisponible': 'غير متاح', 'Copié': 'تم النسخ', 'Copie impossible': 'تعذر النسخ',
  'Tag Android invalide': 'علامة Android غير صالحة', 'Tous les tags': 'كل العلامات', 'Tag': 'علامة', 'Filtrer par tag': 'تصفية حسب العلامة', 'Filtrer par tag Android': 'تصفية حسب علامة Android',
  'Journaux Android Logcat': 'سجلات Android Logcat', 'Journaux de l’appareil en direct': 'سجلات الجهاز المباشرة', 'Actualiser Logcat': 'تحديث Logcat', 'Copier les lignes Logcat': 'نسخ أسطر Logcat',
  'Logcat Android': 'سجل Android Logcat',
  'Sortie de compilation et d’installation': 'مخرجات البناء والتثبيت', 'Lignes Logcat de l’émulateur': 'أسطر Logcat للمحاكي',
  'Les sorties Gradle et ADB apparaîtront ici pendant la compilation et l’installation.': 'ستظهر مخرجات Gradle وADB هنا أثناء البناء والتثبيت.',
  'Les journaux Android apparaîtront ici quand l’émulateur sera prêt.': 'ستظهر سجلات Android هنا عندما يصبح المحاكي جاهزاً.',
  'Aucune ligne Logcat pour ce filtre.': 'لا توجد أسطر Logcat تطابق عامل التصفية.', 'Démarrez l’émulateur pour charger Logcat.': 'ابدأ المحاكي لتحميل Logcat.',
  'Utilisez uniquement des lettres, chiffres, points, tirets ou soulignés.': 'استخدم الحروف والأرقام والنقاط والشرطات والشرطة السفلية فقط.', 'Impossible de charger Logcat.': 'تعذر تحميل Logcat.',
  'Nettoyer les sorties Gradle': 'تنظيف مخرجات Gradle', 'Synchroniser le projet Gradle': 'مزامنة مشروع Gradle', 'Reconstruire et réinstaller l’APK': 'إعادة بناء APK وتثبيته',
  'Nettoyer': 'تنظيف', 'Synchroniser': 'مزامنة', 'Reconstruire': 'إعادة البناء', 'Nettoyage Gradle en cours…': 'جارٍ تنظيف Gradle…', 'Synchronisation Gradle en cours…': 'جارٍ مزامنة Gradle…',
  'Reconstruction et installation de l’APK…': 'جارٍ إعادة بناء APK وتثبيته…', 'Nettoyage des fichiers de compilation Android…': 'جارٍ تنظيف ملفات بناء Android…',
  'Synchronisation du projet Gradle Android…': 'جارٍ مزامنة مشروع Android Gradle…', 'Nettoyage Android terminé.': 'اكتمل تنظيف Android.', 'Synchronisation Gradle terminée.': 'اكتملت مزامنة Gradle.',
  'APK reconstruit, installé et lancé sur le téléphone Android.': 'أُعيد بناء APK وتثبيته وتشغيله على جهاز Android.', 'L’opération Gradle a échoué.': 'فشلت عملية Gradle.',
  'Opération en cours': 'العملية قيد التنفيذ',
});
setLanguage(language);

export const t = (value) => translateText(String(value), language);
export const getLanguage = () => language;
export const setLocale = setLanguage;
