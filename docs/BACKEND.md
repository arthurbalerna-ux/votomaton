## Déploiement du 17 décembre 2026

Le projet rmzldesagbottoerjhwx est créé. Les quatre migrations ont été exécutées dans SQL Editor. Ne pas les rejouer sur ce projet. La fonction votomaton-api est déployée avec vérification JWT. La passerelle renvoie 401 sans jeton. Garder la Gazette désactivée.

Pour le client, renseigner EXPO_PUBLIC_SUPABASE_URL=https://rmzldesagbottoerjhwx.supabase.co et EXPO_PUBLIC_SUPABASE_ANON_KEY avec la clé publique anon uniquement. Ne jamais intégrer de clé serveur. Tester avec node --env-file=.env.local --experimental-strip-types scripts/test-clans.mjs sur une base sans joueurs avant ouverture. Ce test crée deux adhésions temporaires puis les retire.

# Backend Votomaton

Le jeu, le tirage et les liens de défi fonctionnent localement. Les appels serveur sont indépendants du jeu. Sans EXPO_PUBLIC_SUPABASE_URL, la Gazette reste fermée et les signalements restent locaux.

| Service | Données reçues | Traitement |
| --- | --- | --- |
| Statistiques facultatives | Nom d’action autorisé et accord | Incrément quotidien dans votomaton_usage_counts. |
| Gazette | Adresse, choix et version du consentement | E-mail de confirmation via Resend, jeton valable 24 h, désinscription. |
| Signalements | Motif parmi quatre valeurs | File privée dans reports. Revue par l’équipe via Supabase, puis mise à jour de resolved_at. |
| Annuaire des clans | Identifiant du clan et jeton aléatoire privé par inscription | Appliquer 20261215150000_clan_directory.sql puis redéployer votomaton-api. Le décompte inclut les pseudos inscrits. La sortie efface la ligne. |
| Ancien compteur des tribus | Identifiant de tribu et demande de lecture ou d’adhésion | Compteur atomique. Une adhésion par tribu sur l’appareil tant que ses données locales sont conservées. |

Le nombre d’adhésions est un total d’actions, pas un nombre de personnes vérifiées. La suppression des données locales efface l’historique d’adhésion sur l’appareil. Les totaux anonymes ne sont pas reliés aux appareils. Le service utilise une adresse réseau pseudonymisée par clé secrète pour limiter le débit. Les compteurs de débit n’enregistrent ni l’adresse brute ni le résultat. Les tables et les fonctions SQL sont réservées au rôle serveur.

## Activer en préproduction

1. Créer un projet Supabase UE dédié. Lier la CLI depuis votomaton, appliquer les migrations dans supabase/migrations, puis exécuter supabase/smoke.sql dans le SQL Editor. Le script annule toutes ses écritures.
2. Configurer un domaine HTTPS personnalisé pour les pages de confirmation et de désinscription. Supabase réécrit le HTML des requêtes GET sur le domaine standard. Définir VOTOMATON_MAIL_ORIGIN sur l’origine personnalisée, par exemple https://api.example.fr. Configurer RESEND_API_KEY et NEWSLETTER_FROM avec un expéditeur vérifié. Définir VOTOMATON_RATE_SECRET et VOTOMATON_UNSUBSCRIBE_SECRET avec deux valeurs aléatoires longues et distinctes. Garder tous ces secrets côté Edge.
3. Déployer la fonction votomaton-api. Configurer EXPO_PUBLIC_SUPABASE_URL côté Expo, puis redémarrer Metro. Tester d’abord avec une boîte interne autorisée. Vérifier le HTML dans un navigateur et confirmer que GET seul ne modifie aucun abonnement. Tester ensuite la confirmation, la désinscription, le rejet des requêtes trop fréquentes et les refus d’accès directs. Vérifier que le proxy ajoute l’adresse réelle en dernière position dans X-Forwarded-For. Une limite globale s’applique également par action.
4. Planifier supabase/maintenance.sql chaque jour. Définir le responsable de la revue des signalements et la durée de conservation des dossiers ouverts. Restreindre l’accès Supabase à l’équipe chargée de la revue.
5. Pour une future édition de la Gazette, n’exporter que les lignes confirmées. Générer chaque lien de désinscription à partir du SHA-256 hexadécimal de VOTOMATON_UNSUBSCRIBE_SECRET, suivi d’un saut de ligne et du champ unsubscribe_nonce. Privilégier un envoi serveur qui vérifie la présence de l’abonnement au moment de l’envoi. Conserver la clé pour que les liens existants restent valides.

La campagne hebdomadaire, et le tableau de bord de modération ne font pas partie de cette intégration. Les tests Node couvrent les routes HTTP avec des dépendances simulées. La migration, le fournisseur d’e-mail et les pages sur un domaine réel restent à valider en préproduction.

[Limites des fonctions Edge Supabase](https://supabase.com/docs/guides/functions/limits)
