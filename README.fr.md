<div align="center">
  <img src="shark-logo.png" width="88" alt="Logo Shark">
  <h1>Shark</h1>
  <p><strong>Un app builder IA local pour le Web et Android.</strong></p>
  <p>Décrivez le produit souhaité. Shark le transforme en un vrai projet que vous pouvez inspecter, modifier, prévisualiser, compiler et exporter.</p>
  <p>
    <a href="README.md">English</a>
    ·
    <a href="CONTRIBUTING.md">Contribuer</a>
    ·
    <a href="docs/SHARK_MATURITY_ROADMAP.md">Feuille de route</a>
  </p>
  <p>
    <img alt="Licence Apache 2.0" src="https://img.shields.io/badge/licence-Apache--2.0-2f6f9f?style=flat-square">
    <img alt="Statut : développement précoce" src="https://img.shields.io/badge/statut-développement%20actif-d9822b?style=flat-square">
    <img alt="Node.js 20.19 ou 22.12+" src="https://img.shields.io/badge/Node.js-20.19%20%7C%2022.12%2B-339933?logo=node.js&logoColor=white&style=flat-square">
  </p>
</div>

> **Statut du projet : développement précoce.** Shark évolue rapidement. Les parcours Web et Android sont utilisables en développement local, mais l’aperçu, le code généré et les compilations mobiles doivent encore être vérifiés avant une mise en production. La compilation iOS n’est pas disponible.

## Ce que fait Shark

Shark est un atelier local-first qui réunit un agent IA, une vraie arborescence de projet, une vue du code, des aperçus, des outils de compilation et l’export des sources. Le projet généré reste visible et modifiable tout au long du travail.

- **Créer des applications Web :** générer et modifier des projets multi-fichiers, parcourir l’arborescence, prévisualiser l’application, sélectionner un élément pour demander une modification ciblée et exporter toutes les sources en ZIP.
- **Créer des applications Android natives :** générer une structure Kotlin et Jetpack Compose, compiler un APK debug, l’installer sur l’émulateur Android local et interagir avec l’application.
- **Créer des backends Web :** générer un backend Node.js et Express séparé avec routes, exemples de configuration et préparation de base de données si le besoin le demande. Le code backend généré est une source ; l’aperçu Web de Shark ne l’exécute ni ne le déploie.
- **Choisir son fournisseur IA :** configurer le fournisseur dans les réglages locaux de Shark, sans fournisseur imposé ni clé préconfigurée.
- **Travailler dans sa langue :** l’interface de Shark prend en charge le français, l’anglais et l’arabe, y compris l’écriture de droite à gauche.

## Capacités actuelles

| Domaine | Disponible aujourd’hui | État |
| --- | --- | --- |
| Projets Web | Génération et modifications multi-fichiers, aperçu, sélection interactive, historique des versions, ZIP complet des sources | Expérimental |
| Android natif | Sources Kotlin et Compose, projet Gradle, APK debug, commandes locales d’émulateur et journaux | Expérimental ; configuration Windows requise |
| Web vers Android | Export Capacitor et compilation APK locale | Expérimental |
| Fournisseurs IA | OpenAI, Anthropic, Gemini, xAI, NVIDIA NIM, OpenRouter, Groq, Mistral, DeepSeek, Together AI, Fireworks, Cerebras, SambaNova, Perplexity, DeepInfra, Hugging Face, Ollama, LM Studio et endpoints OpenAI compatibles personnalisés | Serveur local |
| iOS / IPA | Une demande iOS reçoit une réponse traduite « Bientôt disponible » | Indisponible |
| Publication d’applications hébergées | Shark peut publier les sources du projet dans un dépôt GitHub ; il ne fournit pas l’hébergement de production des applications générées | Partiel |

Une compilation réussie ne garantit pas qu’une application soit prête à être publiée. Vérifiez les sources générées, testez les parcours utilisateur et utilisez vos propres identifiants de production et clés de signature dans votre processus de livraison.

## Démarrage rapide

### Windows 11

1. Installez Node.js **22.12 ou une version plus récente**.
2. Depuis la racine du dépôt, lancez **demarrer-serveurs.bat**.
3. Shark installe les dépendances manquantes, démarre l’application locale et ouvre **http://localhost:3001**.

Une fenêtre de console séparée affiche les journaux du serveur Shark. Gardez-la ouverte pendant l’utilisation. Lancez **arreter-serveurs.bat** pour arrêter les services locaux.

### macOS ou Linux

Installez une version prise en charge de Node.js : **20.19.x** ou **22.12+**. Puis lancez :

    cd server
    cp env.example .env
    npm ci
    npm run dev

Ouvrez **http://localhost:3001**. Le serveur local fournit l’interface et l’API.

Au premier démarrage, ouvrez les **Réglages locaux** dans Shark et choisissez un fournisseur IA. Ajoutez sa clé API ; Shark détecte les modèles disponibles. Ollama et LM Studio fonctionnent sans clé hébergée si leur serveur local est démarré.

## Configuration des fournisseurs IA

Le serveur local possède des adaptateurs pour les fournisseurs listés plus haut. Anthropic, Google Gemini et xAI utilisent leurs API dédiées ; les services compatibles utilisent le protocole OpenAI Chat Completions. Pour un fournisseur absent de la liste, choisissez **OpenAI compatible (custom)** et indiquez son endpoint.

Les fournisseurs et clés API sont enregistrés sur le serveur local Shark dans **server/data/local-ai-settings.json**. Aucun fournisseur ni aucune clé ne sont activés par défaut. La clé enregistrée n’est pas transmise au navigateur.

La configuration par variables d’environnement est facultative. Définissez **SHARK_USE_ENV_AI_CONFIG=true** dans **server/.env**, puis renseignez **AI_PROVIDER** et **AI_API_KEY** ; **AI_BASE_URL** et **MODELS** sont facultatifs. N’ajoutez pas **server/.env** ni les données locales dans Git.

Le package de déploiement séparé **backend/** a sa propre configuration et ses propres variables. Il ne prend pas encore en charge autant de fournisseurs que le serveur local.

## Développement Android

Le parcours Android natif est distinct de l’aperçu Web. Shark génère un projet Gradle Kotlin et Compose, compile un APK debug et peut l’installer sur son émulateur local.

Sous Windows, **Réglages locaux → Intégrer les outils Android** peut préparer un JDK et un SDK Android gérés dans **server/data/toolchain**. La base de compilation native actuelle utilise JDK 17, Android SDK Platform 37 et Build Tools 37.0.0. Acceptez les licences Android quand Shark le demande. La première préparation peut télécharger plusieurs gigaoctets. L’émulateur nécessite aussi la virtualisation Windows, dont Windows Hypervisor Platform.

Les APK debug servent au développement et à l’installation locale ; ils ne sont pas destinés au Play Store. Shark ne gère pas de clé de signature de production. Le pipeline iOS / IPA n’est pas encore disponible.

Consultez le [guide Android natif](docs/ANDROID-NATIF.md) et les [notes sur l’émulateur Android](docs/ANDROID-EMULATOR.md).

## Architecture

- **server/public/** — interface et atelier dans le navigateur.
- **server/src/** — API Express locale, stockage des projets, génération, compilation et aperçu.
- **server/src/providers/** — registre de fournisseurs IA, découverte des modèles et adaptateurs de protocole.
- **server/src/engine/** — planification, édition des fichiers, validation, aperçus et outils de compilation.
- **server/src/emulator/** — intégration locale Android et ADB.
- **backend/** — cible de déploiement séparée avec Express et PostgreSQL.

La [feuille de route de maturité](docs/SHARK_MATURITY_ROADMAP.md) décrit la vision produit. L’[audit du projet de référence](docs/AUDIT-BUILDER-MAIN.md) détaille les apprentissages et les limites observées.

## Confidentialité et utilisation responsable

- Les prompts, le contexte du projet et les pièces jointes prises en charge sont transmis au fournisseur IA choisi. Vérifiez ses règles de confidentialité, de conservation et de facturation.
- Les identifiants du fournisseur et les projets locaux sont enregistrés sous **server/data/**. N’exposez pas un serveur de développement sur Internet et ne publiez pas ces données.
- Ne commitez jamais de clés API, jetons GitHub, clés de signature, fichiers de compilation Android ou données de projets clients.
- Relisez le code et les dépendances générés avant de les utiliser avec de vrais comptes, paiements ou données de production.

## Contribuer

Les contributions sont les bienvenues. Les domaines utiles incluent la fiabilité de l’aperçu Web, les adaptateurs de fournisseurs, la compilation et l’émulateur Android, l’accessibilité, l’i18n, les tests, les modèles et la documentation.

Consultez le guide [CONTRIBUTING.md](CONTRIBUTING.md). Pour un changement important, ouvrez ou discutez d’abord une issue afin de valider l’approche avant l’implémentation. Shark est en évolution active : les signalements précis et les pull requests ciblées sont particulièrement utiles.

## Licence

Shark est distribué sous **Apache License 2.0**. Cette licence autorise l’utilisation, la modification, la redistribution et l’usage commercial sous réserve de ses conditions. Ce n’est pas une licence non commerciale. Consultez [LICENSE](LICENSE).

Les modèles adaptés, ressources intégrées, polices et dépendances conservent leurs droits d’auteur et licences propres. Consultez les notices livrées avec chaque composant, dont les [notices des modèles](server/src/templates/reference/THIRD_PARTY_NOTICES.md).

## Remerciements

Les modèles de sites incluent des adaptations de [Puter AI Builder](https://github.com/HeyPuter/builder). Leur licence Apache 2.0 et leurs notices tierces sont incluses avec les modèles. L’architecture de Shark et ses parcours Android natifs sont développés séparément.

---

Copyright © 2026 SHA dev.
