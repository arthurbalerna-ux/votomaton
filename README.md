# Votomaton pour iPhone

[Télécharger les sources iOS](./Votomaton-iOS-Sources.zip?raw=true). Décompresser l’archive dans un dossier vide, puis ouvrir un terminal dans le dossier contenant `package.json`.

## Tester avec Expo Go

Avec Node.js 24 et Expo Go compatible SDK 58, connecter le Mac et l’iPhone au même Wi-Fi, puis exécuter :

~~~sh
npm ci --legacy-peer-deps
npx expo start --lan
~~~

Scanner le QR avec l’appareil photo de l’iPhone.

## Envoyer la bêta sur TestFlight

Depuis le même dossier, utiliser un compte Expo autorisé sur le projet `arthurbalernas-team/votomaton` et un compte Apple autorisé à signer et envoyer un build pour NGA. Après installation des dépendances :

~~~sh
npx eas-cli build --platform ios --profile production --auto-submit
~~~

Vérifier l’équipe Apple `NGAU42SNSX` et l’identifiant `com.nga.votomaton`. Après traitement du build dans [App Store Connect](https://appstoreconnect.apple.com/apps/6848859408/testflight/ios), l’ajouter au groupe de test et inviter les testeurs.
