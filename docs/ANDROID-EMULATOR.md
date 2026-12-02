# Audit et feuille de route de l’émulateur Android Shark

## Audit de `emuly-main`

`emuly-main` fournit un vrai appareil Android, piloté depuis une page web. Son runner lance l’émulateur Android dans un environnement Linux avec KVM, démarre scrcpy sur l’appareil, transmet les images H.264 au navigateur et renvoie les gestes tactiles à Android. Le navigateur décode le flux vidéo avec WebCodecs. Les modules de référence sont `phone/runner/scrcpy.mjs`, `phone/runner/scrcpy-protocol.mjs`, `components/phone/phone-video-connection.ts` et `phone/runner/ui-tree.mjs`.

Cette architecture dépend des Codespaces GitHub et de l’accélération KVM Linux. Elle ne peut pas être reprise telle quelle dans Shark, qui tourne localement sous Windows 11. Les interactions navigateur, le transport vidéo et la lecture d’arbre UI servent de références. Shark utilise son propre SDK, son AVD local, son serveur Express et son authentification. `emuly-main` reste intact et est exclu du dépôt Shark par `.gitignore`.

## État initial de Shark

Shark savait compiler des APK Kotlin avec Java 17 et Android SDK. L’installation n’ajoutait cependant pas les composants `emulator`, l’image système et l’appareil virtuel AVD. L’aperçu Android n’affichait donc qu’une carte explicative : il n’exécutait pas l’application.

Le SDK local géré par Shark comprend déjà `adb`, `sdkmanager` et les outils de compilation. Le SDK Android personnel de Windows contient également `emulator.exe`, mais aucun image système ni AVD Shark prêt à démarrer. Shark privilégie son SDK géré pour installer les composants de l’émulateur, sans modifier l’installation Android Studio du compte Windows. La préparation télécharge une image Android, ce qui demande plusieurs gigaoctets libres et l’acceptation des licences Android.

## Première tranche ajoutée

- Modules backend isolés sous `server/src/emulator/` pour choisir le SDK, installer les composants Android, préparer l’AVD et piloter l’appareil.
- Routes locales authentifiées et limitées aux projets Android natifs dans `server/src/routes/emulator.js`.
- Lancement sans fenêtre native sur Windows, AVD isolé par projet, attente de la fin du démarrage Android, arrêt contrôlé et arrêt au moment de la fermeture du serveur.
- Compilation de l’APK debug du projet, installation sur l’AVD et ouverture de l’application.
- Capture PNG de l’écran réel d’Android et clics, glissements, Retour, Accueil et Applications récentes envoyés avec `adb`.
- Sélection d’un composant visible par ses bornes d’écran via `uiautomator`. Shark joint le texte, l’identifiant Android, la classe et les bornes sélectionnées à la prochaine demande Builder.
- Interface séparée dans `server/public/native-emulator.js`, états de progression, demande explicite d’acceptation des licences et libellés français/anglais/arabe dans `server/public/i18n.js`. Les messages d’état sont réaffichés dans la langue choisie si l’utilisateur change la langue pendant une session.
- Les opérations importantes écrivent des événements dans les journaux serveur.
- La suppression d’un projet Android annule ses compilations en cours et efface son AVD et ses APK temporaires. L’image système partagée reste dans le SDK Shark.

## Limites de cette tranche

L’écran est actualisé par captures PNG environ toutes les 1,4 seconde. C’est un vrai émulateur Android et les entrées naviguent dans l’application, mais la fluidité n’égale pas encore le flux vidéo H.264 de `emuly-main`. La sélection native transmet l’élément à Shark pour modifier le code source ; elle ne permet pas de modifier directement un composant avec une souris comme dans un outil de conception.

Le démarrage dépend de la virtualisation Windows Hypervisor Platform. Shark prépare un AVD Android 36 Google APIs x86_64 isolé par projet dans ses données locales. iOS, audio, presse-papiers, clavier complet, multi-touch et flux vidéo scrcpy ne sont pas dans cette première tranche.

## Feuille de route

1. **Valider sur Windows** : accepter les licences, télécharger l’image Android 36, créer l’AVD, démarrer, compiler puis installer un projet réel. Vérifier la capture et les gestes sur un appareil virtuel lancé sans fenêtre native.
2. **Fiabiliser l’exploitation** : arrêter les processus en cas de démarrage incomplet, détecter WHPX avant le boot, améliorer le retour d’erreur et vérifier la suppression des APK temporaires.
3. **Remplacer les captures par le flux scrcpy** : transmettre la vidéo H.264 à faible latence au navigateur, décoder avec WebCodecs, gérer les gestes et reconnexions sans appels de capture répétés.
4. **Améliorer la boucle d’édition** : surligner les bornes de l’élément Android sélectionné, ajouter le clavier et le collage, et renvoyer un contexte natif compact au Builder.
5. **Parcours de validation** : conserver les deux parcours au même niveau — aperçu/édition web et émulateur Android — puis couvrir les états arrêtés, préparation, boot, compilation, installation, panne et arrêt.

## Vérification actuelle

Les nouveaux modules JavaScript passent `node --check`. Aucune installation SDK n’a été lancée et le serveur Shark n’a pas été redémarré pendant la requête de génération en cours. L’intégration reste à valider en exécution lorsque le serveur pourra être redémarré sans interrompre cette génération.
