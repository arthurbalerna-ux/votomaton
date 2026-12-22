# Animation de révélation du n°1 (≈ 2,5 s)

Objectif : un moment « machine à sous » partageable (screen-record) quand le résultat tombe. **Le gagnant est calculé AVANT** (`generateResultV3`) ; l'animation est purement cosmétique.

## Chronologie (ms, total 2 500)

| t (ms) | Action visuelle | Son | Haptique |
|---|---|---|---|
| 0 – 200 | Fond sombre + vignette, 3 colonnes de têtes floues apparaissent (rouleau vertical, 3 têtes visibles, 120 px). Titre « Le verdict… » | whoosh court | `Haptics.impactAsync(Light)` |
| 200 – 1 600 | **Slot machine** : un rouleau de 24 têtes (tirées sur un flux PRNG séparé, sans doublon consécutif, **le gagnant en position 24**) défile en `translateY` avec `withTiming(…, {duration:1400, easing: Easing.out(Easing.cubic)})` ; flou de mouvement simulé par 2 copies à 30 % d'opacité décalées ; la tête centrale grossit à ×1,15 quand elle passe | « tic » à chaque tête qui passe (max 12, espacés ≥ 60 ms) | `selectionAsync` à chaque « tic » |
| 1 600 – 1 750 | **Atterrissage** sur le gagnant : ressort (`withSpring`, damping 14, stiffness 180) | « ding » | `impactAsync(Heavy)` |
| 1 750 – 2 250 | **Zoom** : la tête du gagnant passe de ×1 à ×2,2 au centre (`withTiming 450`), les autres têtes se fondent/floutent, le fond flashe à la couleur du candidat, tampon **SATIRE** « claque » (rotation −8°, scale 1,6 → 1, 120 ms) | montée de tension | — |
| 1 750 – 2 500 | **Confettis** (burst depuis la tête, 60 particules, couleurs candidat + blanc) ; **pourcentage qui monte** de 0 à X % (`useSharedValue` + `withTiming 750`, texte animé via `useAnimatedProps` sur un `TextInput` non éditable, entiers) | crescendo puis « tada » à 2 300 | `notificationAsync(Success)` à 2 300 |
| 2 500 → | La carte se pose (spring), nom + tribu + barres des autres candidats glissent en cascade (50 ms de décalage) | — | — |

Seul le n°1 a cette animation. Les autres lignes apparaissent avec leur tête fixe (40 px, ronde) et un tampon SATIRE minuscule.

## Implémentation recommandée

- **React Native Reanimated 3/4** (déjà dans la stack) pour le rouleau, le zoom, le décompte. Tout sur le thread UI (`useSharedValue`, `useAnimatedStyle`, `withTiming`, `withSpring`, `withSequence`). Pas de `setState` pendant l'animation.
- **Confettis** : `react-native-confetti-cannon` (MIT) ou 60 particules Reanimated maison. **Lottie** (`lottie-react-native`) est optionnel : seulement pour un confetti pré-rendu si la licence du fichier est libre (CC0/MIT) et créditée ; ne pas importer de pack commercial.
- **Images** : préchargées à l'ouverture de l'écran de résultat (`expo-image` `Image.prefetch` sur les 25 têtes locales, déjà dans `assets/heads/` après `scripts/fetch-heads.sh`). Têtes en bundle, pas de réseau pendant l'animation. 4 entrées sans photo (Labib, Markovic, Durif, tribu générique) : mascotte emoji sur fond couleur.
- **Sons** : `expo-audio` (ou `expo-av`), 3 fichiers ≤ 40 Ko (`tick`, `ding`, `tada`), **CC0** (ex. kenney.nl) crédités dans l'écran Crédits. Respecter le mode silencieux iOS (`playsInSilentMode: false`). Bouton son ON/OFF persistant.
- **Haptique** : `expo-haptics`. Désactivée si « réduire les animations » ou réglage haptique OFF.
- **Accessibilité** : si `AccessibilityInfo.isReduceMotionEnabled` → pas de rouleau : fondu de 300 ms sur la tête du gagnant, pas de flash, pas de confettis, pourcentage affiché directement. Lecteur d'écran : annoncer « Résultat : <nom>, <X> pour cent, parodie » à la fin. Pas de flash > 3 par seconde (épilepsie).
- **Contrôle** : toucher l'écran = passer l'animation (état final immédiat). Bouton « Revoir l'animation » (gratuit) pour les screen-records.
- **Performance** : 60 fps sur iPhone 11 / Android milieu de gamme ; rouleau = 24 vues `Image` 120 px (pas de `FlatList`) ; `renderToHardwareTextureAndroid` sur le rouleau. Mesurer avec le profileur Reanimated.
- **Tests** : (1) test unitaire de la timeline (durée totale ≤ 2 600 ms avec Jest fake timers) ; (2) test que le dernier élément du rouleau == `result.winner` ; (3) snapshot de l'état final identique avec ou sans animation ; (4) test « reduce motion ».
- **Partage** : la carte de partage reprend l'état final (tête agrandie, tampon SATIRE, pourcentage). Option « enregistrer la vidéo » en V1.5 via `react-native-view-shot` + capture d'écran de l'écran natif (pas d'encodage serveur).

## Équité et honnêteté

Le rouleau mélange les têtes de tous les candidats (y compris les 3 mascottes) avec la **même** fréquence : aucune tête n'est « surreprésentée » dans le défilement. Le décor affiche en permanence « 100 % parodique ». L'animation ne suggère pas un tirage au sort : le texte final dit « Ton programme préféré selon tes réponses : … (parodie) ».
