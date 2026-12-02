# Audit de `builder-main` pour la feuille de route Shark

## Résumé

`builder-main` est le code d’AI Builder de Puter. Le projet s’appuie sur les services Puter.js pour l’IA, les comptes, le stockage, les bases de données, les workers et l’hébergement. C’est une plateforme web complète, mais **pas un générateur d’APK/IPA natifs** : ses propres guides décrivent des sites et apps web adaptés au mobile, installables en PWA. Son guide des fonctionnalités précise qu’il n’y a pas de build natif iOS ou Android.

Shark poursuit un objectif différent : export web en ZIP, empaquetage Capacitor, compilation Android non signée et IPA annoncée « bientôt disponible ». Les deux projets ne sont donc pas interchangeables. Les éléments intéressants de `builder-main` sont ses garde-fous et ses parcours d’édition/publication autour du générateur.

## Ce que la référence fait particulièrement bien

- **Modifications ciblées** : des outils dédiés lisent et modifient les fichiers existants, au lieu de reconstruire tout le projet à chaque changement.
- **Aperçu avec édition directe** : l’utilisateur peut choisir un élément visuel dans l’aperçu et demander une modification précise; le runtime de l’aperçu relie l’élément au projet.
- **Contrôle fonctionnel** : certaines apps disposent de tests cachés; les tests tournent pendant l’actualisation de l’aperçu et leurs échecs alimentent la correction.
- **Historique robuste** : snapshots, restauration, protection contre les conflits d’écriture, retour arrière et nettoyage des anciennes versions.
- **Démarrage depuis un vrai produit** : catalogue de modèles multi-fichiers copiés dans un nouveau projet, avec nettoyage si la copie ou le déploiement échoue.
- **Mise en ligne intégrée** : aperçu publié, gestion de l’état de publication et déploiement contrôlé, plutôt qu’un simple lien de partage Shark.
- **PWA et mobile web** : manifestes, icônes, service worker, installation et vérification responsive.
- **Saisie vocale contrôlée** : enregistrement via `MediaRecorder`, aperçu de la transcription, annulation et saisie dans le chat. La transcription dépend du service Puter et n’est pas une compilation mobile.
- **Maturité d’ingénierie** : nombreux contrôles ciblés pour les restaurations, publications, courses asynchrones, fichiers et états de l’interface.

## État initial observé avant les chantiers

Shark a déjà la génération multi-fichiers, le chat de modification, la prévisualisation bureau/tablette/mobile, l’historique de versions, le ZIP web, le ZIP Capacitor et une compilation Android via un worker. Le backend local enregistre les projets dans des fichiers JSON; le backend de déploiement utilise PostgreSQL. La création iOS est encore indiquée comme en cours et l’IPA reste indisponible.

La vérification actuelle contrôle surtout la complétude HTML, les références locales, l’équilibre CSS et la syntaxe JavaScript/JSON (`server/src/engine/validation.js`). Le panneau Code affiche un fichier, mais ne constitue pas encore un éditeur intégré. Les raccourcis de la page d’accueil sont des exemples de prompts, pas des projets modèles clonables. La fonction de partage expose un aperçu sous Shark; il manque un parcours distinct pour publier le code du projet vers un hébergement de production.

## Manques prioritaires pour une version premium

### P0 — Livraison fiable

1. **Compilation Android sans configuration manuelle** : l’utilisateur ne devrait pas avoir à déployer un worker ni à renseigner son URL. Ajouter un service de build géré ou un assistant de configuration Windows qui vérifie la disponibilité, affiche l’état et explique clairement quand le téléchargement est prêt.
2. **Contrôle de l’app réellement lancée** : compléter les vérifications statiques par des essais des parcours principaux dans l’aperçu, la remontée des erreurs runtime et une boucle de correction bornée.
3. **Prévisualisation équivalente à l’export** : garantir que les fichiers CSS/JS/images référencés fonctionnent à la fois dans l’aperçu partagé et dans le ZIP exporté.

### P1 — Boucle de création

4. **Édition visuelle au clic** : sélectionner un élément de l’aperçu et envoyer son contexte au chat.
5. **Vrai éditeur de fichiers** : permettre de corriger un fichier, sauvegarder, voir le diff et revenir à une version précédente.
6. **Modèles complets** : catalogue de projets testés, aperçu illustré, copie indépendante et parcours de personnalisation.
7. **Publication web** : hébergement public, URL stable, état de publication, mise à jour atomique et procédure de retrait.

### P2 — Fonctions de plateforme

8. **PWA** : manifeste, icônes, installation et contrôle de compatibilité mobile générés automatiquement quand le projet le permet.
9. **Intégrations** : connexion GitHub et outils externes avec autorisations explicites, journal d’activité et retrait d’accès.
10. **Saisie vocale résiliente** : conserver la conversation mains libres, mais ajouter une dictée vérifiable qui ne dépend pas uniquement du service SpeechRecognition du navigateur. Cela demande un fournisseur de transcription côté serveur et une politique claire de coût/confidentialité.

## Ordre de travail recommandé

1. Stabiliser le worker Android et supprimer les réglages manuels côté utilisateur.
2. Ajouter la vérification d’app et fiabiliser le preview/export multi-fichiers.
3. Livrer l’éditeur visuel/code et un premier catalogue de modèles.
4. Ajouter publication web, puis PWA et intégrations.
5. Évaluer un service de transcription contrôlé avant de remplacer ou compléter la reconnaissance vocale actuelle.

`builder-main` reste un projet de référence local et doit rester exclu du dépôt Git Shark. Cet audit décrit ses techniques et ses limites; il ne copie pas son code.

## État de réalisation des dix chantiers

| # | Chantier | État livré |
|---|---|---|
| P0.1 | Compilation Android sans URL de worker à saisir | **Partiel.** Le serveur local Windows peut compiler un APK Android non signé quand Node.js 22, Java et le SDK Android sont présents. Ils sont détectés dans l’environnement de développement actuel. Le backend Vercel reste dépendant d’un worker Android HTTPS configuré par l’opérateur. Aucun APK n’a été compilé pendant cette passe. |
| P0.2 | Contrôle de l’app lancée et correction | **Partiel, renforcé.** Les projets Vite sont contrôlés dans un vrai navigateur Chromium; l’aperçu Shark utilise une origine locale distincte, et ses erreurs ne sont plus confondues avec un build réussi. Jusqu’à dix corrections sont possibles, avec arrêt anticipé si aucune source ne change ou si le diagnostic stagne. Les parcours fonctionnels propres à chaque application ne sont pas encore automatisés. |
| P0.3 | Parité aperçu, partage et ZIP | **Livré.** Les CSS, scripts, images, médias, polices et ressources locales sont intégrés dans l’aperçu et le partage; le ZIP restaure les fichiers binaires et ajoute les ressources PWA quand le projet n’en fournit pas déjà. |
| P1.4 | Édition visuelle au clic | **Livré.** Le mode sélection envoie au chat le sélecteur, la balise et le texte de l’élément choisi dans l’aperçu. |
| P1.5 | Éditeur de fichiers | **Livré.** Édition manuelle, brouillon, diff, sauvegarde comme nouvelle version, conflit de version détecté et restauration via l’historique existant. |
| P1.6 | Modèles de projets | **Livré.** Dix sites statiques adaptés et deux applications de gestion sont fournis avec aperçu, textes FR/EN/AR et copie indépendante. Les dix modèles issus de Puter conservent leurs notices de licence; les applications sont des starters Shark. |
| P1.7 | Publication web hébergée | **À faire.** La publication GitHub crée un commit dans un dépôt initialisé, mais Shark ne fournit pas encore l’hébergement, une URL de production stable, le statut de déploiement ni le retrait d’un site publié. |
| P2.8 | PWA | **Livré.** Le ZIP peut inclure manifeste, icônes, service worker et informations d’installation, avec cache isolé par projet. |
| P2.9 | Intégration GitHub | **Partiel.** Publication via jeton finement limité fourni pour une opération, jamais enregistré par Shark. Il n’y a pas encore d’OAuth, d’historique d’activité GitHub ni de révocation depuis Shark; la révocation reste à faire dans GitHub. |
| P2.10 | Dictée vocale résiliente | **Partiel.** Transcription facultative côté serveur avec un service compatible configuré par l’opérateur; le texte est inséré dans le champ pour relecture et n’est pas envoyé automatiquement. La disponibilité et les règles de conservation dépendent du fournisseur configuré. |

Le parcours de projets complète ces chantiers : panneau latéral avec recherche, création, sélection et suppression de l’historique, traduit en français, anglais et arabe. La suppression demande une confirmation irréversible, puis efface le projet dans le stockage local ou PostgreSQL après vérification du compte propriétaire.

L’IPA reste **Coming soon** dans l’interface traduite. Une demande de création iOS reçoit une réponse explicative dans la langue de l’utilisateur; aucune compilation IPA n’est exposée.

## Compléments demandés ensuite

- Le panneau de fichiers affiche une arborescence hiérarchique dans l’espace de travail, avec navigation vers l’éditeur et prise en charge des fichiers binaires en lecture seule.
- Le téléchargement web est un ZIP du projet sauvegardé complet. Un contrôle sur le contenu de l’archive confirme les fichiers front-end, les ressources binaires et les sources `backend/`; le ZIP mobile garde ces sources séparées de `www/` et le build APK les exclut de l’application.
- Les demandes full-stack ajoutent un backend Node.js/Express autonome sous `backend/`, sa configuration d’environnement d’exemple, ses routes, un README et une migration lorsque des données persistantes sont demandées. La validation impose la structure de service et accepte la syntaxe ES modules. Le backend doit être déployé séparément avant que le client puisse l’appeler.
- Dans l’environnement Windows actuel, Node.js 22.12, Java 21 et le SDK Android sont détectés; le backend local peut compiler directement un APK sans URL de worker. Un backend Vercel ne peut toujours pas atteindre une machine Windows privée sans worker accessible depuis le navigateur ou relais réseau public; aucune URL distante n’est inventée automatiquement.

## Sources locales consultées

- Référence : `builder-main/README.md`, `src/js/prompt.js`, `voice-input.js`, `templates.js`, `versions.js`, `app-tests.js`, `pwa.js`, `code-editor.js`, `src/tools/apps_and_sites/update_preview.js`, `publish.js`, et les guides sur les fonctionnalités et les apps mobiles.
- Shark : `README.md`, `app.js`, `zip.js`, `server/src/engine/validation.js`, et `server/src/routes/public.js`.

## Reprise des quatre optimisations — 29 novembre 2026

| Optimisation | État dans le dépôt | Limite restante |
|---|---|---|
| Premier démarrage | L’assistant s’ouvre si aucune clé IA n’est configurée. Il vérifie la clé avant enregistrement local, teste Node, Java, la présence du SDK et de ses plateformes/outils, l’écriture et l’espace disque, le serveur et l’accès réseau au fournisseur. | Le signal réseau sans clé correspond à la joignabilité du fournisseur sélectionné; le test de clé confirme ensuite l’accès authentifié. |
| Retouches ciblées | L’éditeur manuel garde brouillons, diff et versions. Les réponses IA peuvent modifier ou supprimer des fichiers isolés, et le serveur les fusionne au projet. Le prompt ne rend plus `index.html` obligatoire lors d’une modification. Les projets volumineux envoient les fichiers d’entrée, les dépendances HTML et les fichiers les plus pertinents. | En cas d’échec de validation, la réparation automatique peut encore recevoir l’ensemble du projet. Les tests fonctionnels des apps générées restent à construire. |
| Modèles d’apps | La galerie expose maintenant TaskFlow et un tableau de bord commerce interactif, en plus des dix sites web. Les deux apps ont des textes FR/EN/AR, des filtres et actions de démonstration; elles sont présentes dans les deux catalogues. | Les données du tableau de bord commerce sont fictives et en mémoire. Un backend reste à créer et déployer pour la production. |
| Build APK | Le cache local conserve les dépendances Capacitor et le verrouillage npm par version; les builds gardent un espace Android temporaire propre. L’API suit chaque compilation comme une tâche et affiche l’étape, un avancement indicatif par phase, le résultat et les erreurs de Gradle. | Le premier build nécessite Internet pour installer Capacitor et Gradle. Aucun APK n’a été compilé lors de cet audit statique. |

L’interface servie depuis `server/public/` a été resynchronisée avec les fichiers du frontend racine; auparavant, le serveur local ne montrait pas l’assistant de configuration ni la catégorie « application web ». Aucune suite de tests ni compilation APK n’a été exécutée pendant cette reprise.
