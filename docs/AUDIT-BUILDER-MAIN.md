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

## État observable de Shark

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

## Sources locales consultées

- Référence : `builder-main/README.md`, `src/js/prompt.js`, `voice-input.js`, `templates.js`, `versions.js`, `app-tests.js`, `pwa.js`, `code-editor.js`, `src/tools/apps_and_sites/update_preview.js`, `publish.js`, et les guides sur les fonctionnalités et les apps mobiles.
- Shark : `README.md`, `app.js`, `zip.js`, `server/src/engine/validation.js`, et `server/src/routes/public.js`.

