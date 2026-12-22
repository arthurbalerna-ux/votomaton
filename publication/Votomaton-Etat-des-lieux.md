# Votomaton · État des lieux au 20 décembre 2026

**Version iPhone 1.0.0.** Le code passe les contrôles du projet et l’export Expo pour iOS. Le prochain jalon est l’installation du binaire signé sur un iPhone via TestFlight.

| Élément | Vérification |
|---|---|
| Application | Projet Expo Votomaton, identifiant iOS com.nga.votomaton. Le code regroupe le quiz, les cartes à partager, les défis et les clans. |
| Moteur de jeu | Le contrôle de distribution sur 100 000 tirages et les vérifications des données et des défis passent. |
| Backend et interface | 7 tests backend, 4 tests Jest et 2 instantanés passent. TypeScript et ESLint passent également. Les tests backend simulent les services. |
| Export | La commande npm run build:ios génère le bundle JavaScript iOS avec ses ressources. |
| GitHub | Destination demandée : YazzTTV/productif.io. L’import préparé ajoute les sources dans votomaton/. GitHub indique que le compte ouvert dans Brave ne peut pas envoyer de fichiers sur ce dépôt. |
| Distribution | La configuration EAS cible la fiche Apple 6848859408 et l’équipe NGAU42SNSX. Le statut du dernier build signé et de sa diffusion TestFlight reste à vérifier dans les consoles. |

## Avant publication

1. Déposer les sources sur une branche dédiée et vérifier le fonctionnement du projet depuis le sous-dossier votomaton.
2. Finaliser l’éditeur dans web/confidentialite.html, héberger la page puis vérifier EXPO_PUBLIC_PRIVACY_URL dans l’environnement EAS de production. Le script de build exige une URL HTTPS.
3. Vérifier le dernier build dans App Store Connect. Si nécessaire, construire et signer la version avec le profil production, puis la transmettre à TestFlight.
4. Sur iPhone, tester le refus de la caméra, le parcours des dix questions, le partage et l’arrivée dans un clan. Faire les captures sur le binaire testé et compléter la fiche avant soumission.

[Projet Expo](https://expo.dev/accounts/arthurbalernas-team/projects/votomaton) · [Fiche App Store Connect](https://appstoreconnect.apple.com/apps/6848859408/distribution)
