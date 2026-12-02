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
    'Modifications non enregistrées': 'Unsaved changes', 'Afficher les différences': 'Show changes', 'Enregistrer': 'Save', 'Aucune différence': 'No changes',
    'Modifications enregistrées': 'Changes saved', 'Impossible d’enregistrer les modifications': 'Could not save changes', 'Impossible d’enregistrer le nom du projet.': 'Could not save the project name.', 'Éditeur de code': 'Code editor',
    'Le code du fichier sélectionné s’affichera ici.': 'The selected file’s code will appear here.',
    'Sélectionner un élément dans l’aperçu': 'Select an element in the preview', 'Cliquez sur un élément dans l’aperçu': 'Click an element in the preview', 'Sélectionner': 'Select',
    'Corriger avec Shark': 'Fix with Shark', 'Erreur détectée dans l’app': 'App error detected', 'Limite de corrections atteinte': 'Fix limit reached',
    'Élément sélectionné. Décrivez le changement souhaité dans le chat.': 'Element selected. Describe the change you want in chat.', 'Contexte de l’élément sélectionné :': 'Selected element context:',
    'Démarrer la dictée': 'Start dictation', 'Arrêter la dictée et transcrire': 'Stop and transcribe', 'La dictée par serveur n’est pas configurée.': 'Server dictation is not configured.',
    'La dictée audio nécessite un microphone pris en charge et une connexion sécurisée.': 'Audio dictation requires a supported microphone and a secure connection.',
    'Autorisez le microphone pour utiliser la dictée.': 'Allow microphone access to use dictation.', 'Ce navigateur ne peut pas enregistrer ce format audio.': 'This browser cannot record this audio format.',
    'L’enregistrement dépasse la limite de 12 Mo.': 'The recording exceeds the 12 MB limit.', 'Transcription en cours…': 'Transcribing…',
    'Transcription prête. Relisez le texte avant de l’envoyer.': 'Transcription ready. Review the text before sending.', 'Transcription impossible': 'Transcription failed',
    'Impossible de démarrer l’enregistrement audio.': 'Could not start audio recording.', 'Enregistrement en cours. Appuyez de nouveau pour transcrire.': 'Recording. Press again to transcribe.',
    'Durée maximale atteinte.': 'Maximum recording time reached.',
    'Arrêter': 'Stop', 'Code': 'Code', 'Versions': 'Versions', 'Ordinateur': 'Desktop', 'Tablette': 'Tablet', 'Mobile': 'Mobile',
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
    'Configuration requise': 'Required setup', 'Java 17 ou plus récent': 'Java 17 or newer', 'Android SDK Platform 37': 'Android SDK Platform 37', 'Android SDK Build Tools': 'Android SDK Build Tools', 'Android SDK Build Tools 37.0.0 ou plus récent': 'Android SDK Build Tools 37.0.0 or newer',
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
    'Que voulez-vous construire ?': 'What would you like to build?', 'Décrivez votre app ou votre site, puis demandez des modifications.': 'Describe your app or website, then ask for changes.',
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
    'Modifications non enregistrées': 'تعديلات غير محفوظة', 'Afficher les différences': 'عرض التغييرات', 'Enregistrer': 'حفظ', 'Aucune différence': 'لا توجد تغييرات',
    'Modifications enregistrées': 'تم حفظ التغييرات', 'Impossible d’enregistrer les modifications': 'تعذر حفظ التغييرات', 'Impossible d’enregistrer le nom du projet.': 'تعذر حفظ اسم المشروع.', 'Éditeur de code': 'محرر الشيفرة',
    'Le code du fichier sélectionné s’affichera ici.': 'ستظهر شيفرة الملف المحدد هنا.',
    'Sélectionner un élément dans l’aperçu': 'حدد عنصراً في المعاينة', 'Cliquez sur un élément dans l’aperçu': 'انقر على عنصر في المعاينة', 'Sélectionner': 'تحديد',
    'Corriger avec Shark': 'إصلاح باستخدام Shark', 'Erreur détectée dans l’app': 'تم اكتشاف خطأ في التطبيق', 'Limite de corrections atteinte': 'تم بلوغ حد الإصلاحات',
    'Élément sélectionné. Décrivez le changement souhaité dans le chat.': 'تم تحديد العنصر. صف التغيير المطلوب في المحادثة.', 'Contexte de l’élément sélectionné :': 'سياق العنصر المحدد:',
    'Démarrer la dictée': 'بدء الإملاء', 'Arrêter la dictée et transcrire': 'إيقاف الإملاء وتحويله إلى نص', 'La dictée par serveur n’est pas configurée.': 'الإملاء عبر الخادم غير مُعدّ.',
    'La dictée audio nécessite un microphone pris en charge et une connexion sécurisée.': 'يتطلب الإملاء الصوتي ميكروفوناً مدعوماً واتصالاً آمناً.',
    'Autorisez le microphone pour utiliser la dictée.': 'اسمح باستخدام الميكروفون للإملاء.', 'Ce navigateur ne peut pas enregistrer ce format audio.': 'لا يستطيع هذا المتصفح تسجيل هذا التنسيق الصوتي.',
    'L’enregistrement dépasse la limite de 12 Mo.': 'يتجاوز التسجيل الحد البالغ 12 ميغابايت.', 'Transcription en cours…': 'جارٍ تحويل الصوت إلى نص…',
    'Transcription prête. Relisez le texte avant de l’envoyer.': 'اكتمل التحويل. راجع النص قبل إرساله.', 'Transcription impossible': 'تعذر تحويل الصوت إلى نص',
    'Impossible de démarrer l’enregistrement audio.': 'تعذر بدء التسجيل الصوتي.', 'Enregistrement en cours. Appuyez de nouveau pour transcrire.': 'جارٍ التسجيل. اضغط مرة أخرى لتحويله إلى نص.',
    'Durée maximale atteinte.': 'تم بلوغ الحد الأقصى للمدة.',
    'Arrêter': 'إيقاف', 'Code': 'الرمز', 'Versions': 'الإصدارات', 'Ordinateur': 'كمبيوتر', 'Tablette': 'جهاز لوحي', 'Mobile': 'هاتف',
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
    'Configuration requise': 'الإعداد المطلوب', 'Java 17 ou plus récent': 'Java 17 أو أحدث', 'Android SDK Platform 37': 'Android SDK Platform 37', 'Android SDK Build Tools': 'أدوات إنشاء Android SDK', 'Android SDK Build Tools 37.0.0 ou plus récent': 'أدوات إنشاء Android SDK 37.0.0 أو أحدث',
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
    'Que voulez-vous construire ?': 'ما الذي تريد إنشاءه؟', 'Décrivez votre app ou votre site, puis demandez des modifications.': 'صِف تطبيقك أو موقعك ثم اطلب التعديلات.',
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

messages.en['Changements par fichier'] = 'File changes';
messages.en['Ajouté'] = 'Added';
messages.en['Modifié'] = 'Modified';
messages.en['Supprimé'] = 'Deleted';
messages.en['ligne'] = 'line';
messages.ar['Changements par fichier'] = 'التغييرات حسب الملف';
messages.ar['Ajouté'] = 'أُضيف';
messages.ar['Modifié'] = 'عُدّل';
messages.ar['Supprimé'] = 'حُذف';
messages.ar['ligne'] = 'سطر';
messages.ar['lignes'] = 'أسطر';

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

export const t = (value) => translateText(String(value), language);
export const getLanguage = () => language;
export const setLocale = setLanguage;
