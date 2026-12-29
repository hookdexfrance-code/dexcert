# DexCert

Version 3.0. Portefeuille personnel de formations, badges, certificats et diplômes. Aucun serveur, aucune clé, aucun abonnement.

## Mise en ligne sur GitHub Pages
1. Crée un dépôt public nommé `dexcert`.
2. « Add file » puis « Upload files » : envoie tous les fichiers de ce dossier, sans sous-dossier, puis « Commit changes ».
3. « Settings », « Pages » : source « Deploy from a branch », branche `main`, dossier `/ (root)`, « Save ».
4. Attends une ou deux minutes, puis ouvre l'adresse affichée dans Chrome.
5. Menu de Chrome, « Ajouter à l'écran d'accueil », « Installer ».

Seul le code est public. Les formations et les documents restent dans le téléphone : n'envoie jamais ta sauvegarde JSON dans le dépôt.

## Mettre l'application à jour
Après toute modification d'un fichier, augmente `VERSION` au début de `service-worker.js`, sinon les téléphones gardent l'ancienne version.

Licences des ressources incluses : `LICENCES.txt`.

## Données
Base IndexedDB `dexcert`, version 1, inchangée depuis la version 1.0 : les champs ajoutés sont facultatifs. Les sauvegardes 1.0, 2.0 et 3.0 (formats 1, 2 et 3, chiffrées ou non) sont acceptées à l'importation.

## ChatGPT
Voir `CHATGPT.md` : format JSON d'échange, mode d'emploi et étude d'une connexion directe.
