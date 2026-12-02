# Cible Android native

## Choisir le bon type de projet

Dans le formulaire de création, choisissez **Android natif** pour générer une vraie application Kotlin. Ce parcours est indépendant du mode **App web** et n’utilise ni HTML, ni WebView, ni Capacitor.

Chaque projet reçoit un identifiant de package unique, un manifeste, les fichiers Gradle Kotlin DSL et un socle Compose Material 3. L’arborescence de départ suit ces responsabilités :

- `MainActivity` démarre l’interface Compose.
- Les écrans et composants Compose vivent sous `feature/`.
- Un `ViewModel` expose l’état avec `StateFlow`; les actions de l’écran passent par lui.
- Les données passent par une interface de repository et une implémentation locale.
- `AppContainer` relie les dépendances sans imposer un framework d’injection.

La génération ajoute des use cases quand la logique métier le justifie et Room quand le besoin demande une persistance locale. Elle doit conserver les fichiers de build et le package du projet lors des modifications ciblées.

## Aperçu et export

Compose ne s’affiche pas dans l’aperçu web Shark. Le panneau explique cette limite et permet de vérifier les sources dans l’onglet **Code**. Le ZIP **Projet Android** contient le Gradle Wrapper, le manifeste, le README et les sources Kotlin. Il peut être ouvert dans Android Studio ou compilé avec les scripts `gradlew` inclus.

## Compiler l’APK debug en local

Le bouton **APK debug** crée un espace temporaire, recopie les sources, puis lance `assembleDebug`. Il nécessite :

- JDK 17;
- Android SDK Platform 37;
- Android SDK Build Tools 37.0.0 ou plus récent;
- une connexion réseau lors du premier téléchargement de Gradle et des dépendances Android.

Le socle Android natif est aligné sur AGP 9.6.0 : Gradle 9.8.2, JDK 17, Android Platform 37 et Build Tools 37.0.0. Le plugin Compose est fixé à 2.4.10. Ces versions correspondent aux exigences officielles Android; le build utilise aussi le Gradle Wrapper déclaré dans le projet.

Le JAR du Wrapper Gradle 9.8.2 et ses checksums officiels sont intégrés aux sources de Shark; créer un projet natif ne requiert donc aucun téléchargement Gradle. Le JAR et les checksums sont copiés dans `server/data/build-tools` et le JAR licencié est inclus dans le ZIP source. Shark conserve la distribution Gradle binaire vérifiée dans ce cache après son premier téléchargement. Les dépendances Android du projet (AGP, Compose et bibliothèques Maven) peuvent aussi nécessiter un accès réseau lors de leur premier téléchargement. **Configuration locale** peut intégrer le JDK 17 et les composants Android requis sous `server/data/toolchain`; les deux compilateurs cherchent d’abord ces outils gérés, puis les installations standard Windows. L’intégration n’installe pas d’émulateur.

L’APK porte le suffixe `-debug.apk`. Gradle le signe automatiquement avec la clé debug Android afin qu’il puisse être installé sur un appareil ou un émulateur pour les essais. Cette clé n’est pas une clé de publication : la distribution doit être compilée et signée avec une clé release privée, qui ne doit jamais être placée dans le projet Shark.

La génération et les vérifications de structure ont lieu dans Shark. Pour valider le rendu et le comportement natifs, installez l’APK sur un émulateur ou un appareil Android. L’éditeur ne prétend pas simuler un appareil.

## Références Android

- [Jetpack Compose](https://developer.android.com/compose)
- [Recommandations d’architecture Android](https://developer.android.com/topic/architecture/recommendations)
- [Compilation depuis la ligne de commande](https://developer.android.com/build/building-cmdline)
- [Versions Android Gradle Plugin et Gradle compatibles](https://developer.android.com/build/releases/about-agp)
- [Compose BOM](https://developer.android.com/develop/ui/compose/bom)
