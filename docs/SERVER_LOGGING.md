# Journaux du serveur Shark

Shark écrit les journaux du serveur et du worker Android au même endroit : `server/data/logs/server.log`. Le fichier contient une ligne JSON par événement. Il roule automatiquement vers `server.log.1` quand il atteint 8 Mo; l’ancien fichier de secours est remplacé au prochain roulement.

Les événements couvrent les requêtes API, l’ouverture et l’enregistrement des projets, les étapes de génération, les outils utilisés par l’agent, les commandes npm et Gradle, les téléchargements et les erreurs. Les prompts, réponses du modèle, fichiers et sorties brutes des commandes ne sont pas écrits. Les journaux gardent les étapes, durées, codes de sortie, tailles de sortie et diagnostics courts. Les formes courantes de clés, jetons et chemins personnels sont masquées.

La suppression d’un projet retire son fichier source, ses versions et les fichiers temporaires associés, puis retire son entrée de l’index. Elle interrompt les générations et compilations, attend le nettoyage des espaces temporaires, vide les APK gardés en mémoire et retire les événements portant l’identifiant du projet des deux fichiers de journal actifs. Les écritures tardives sont refusées. Au démarrage, le serveur retire également les entrées d’index dont le fichier projet manque.

Le dossier de données est ignoré par Git. Les journaux restent donc locaux à cette installation.
