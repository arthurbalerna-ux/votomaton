# Votomaton pour iPhone

Application Expo / React Native, identifiant `com.nga.votomaton`. Les sources sont à la racine de ce dépôt. L’archive `Votomaton-iOS-Sources.zip` reste disponible pour un import hors Git.

## Tester avec Expo Go

Avec Node.js 24 et Expo Go compatible SDK 58, connecter le Mac et l’iPhone au même Wi-Fi, puis :

```sh
npm ci --legacy-peer-deps
npx expo start --lan
```

Scanner le QR avec l’appareil photo de l’iPhone.

## Contrôles

```sh
npm run check
npx expo export --platform ios
```

## Envoyer la bêta sur TestFlight

Compte Expo `arthurbalernas-team/votomaton`, équipe Apple `NGAU42SNSX`, fiche [App Store Connect](https://appstoreconnect.apple.com/apps/6848859408/testflight/ios) :

```sh
npx eas-cli build --platform ios --profile production --auto-submit
```

Produit IAP à créer : `votomaton.roast.sansfiltre` (1,99 €). Détail dans `docs/VIRALITE.md`.
