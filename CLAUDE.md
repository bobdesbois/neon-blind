# Néon Blind — instructions pour Claude Code

Application mobile de **blind test musical** (iOS + Android) avec écran TV, multijoueur en ligne et classements.
Le cahier des charges complet est dans **`docs/specs.md`** : lis-le avant toute nouvelle fonctionnalité.
La maquette de référence du style néon est **`docs/design/maquette-neon.png`**.

## Le porteur du projet
- Thomas, plutôt **novice** en développement. Explique en français, simplement, ce que tu fais et pourquoi.
- Avant une commande qui installe, supprime ou publie quelque chose, dis ce qu'elle fait.
- Poste de travail : **Nobara (Linux)** + VS Code. Pas de Mac : iOS se teste avec **Expo Go**, la compilation iOS passe par **EAS Build** (cloud).
- Avance **par petites étapes jouables** (voir la feuille de route dans `docs/specs.md`). À la fin de chaque étape : comment la tester sur le téléphone.

## Stack (décidée, ne pas changer sans demander)
- **Monorepo npm workspaces**, tout en **TypeScript strict**.
  - `apps/mobile` — Expo (React Native), Expo Router, Reanimated, react-native-skia pour les effets néon, `react-native-google-cast`.
  - `apps/tv` — page TV : Web Receiver Google Cast (Vite + React), hébergée gratuitement sur GitHub Pages.
  - `apps/join` — mini-page statique des liens d'invitation (GitHub Pages).
  - `packages/shared` — types, règles du jeu, calcul des points, format des messages temps réel. **Toute règle de jeu vit ici**, jamais dupliquée.
  - `supabase/` — migrations SQL, fonctions Postgres (RPC), politiques RLS, Edge Functions.
- **Supabase** (plan gratuit) : Auth, base Postgres, Realtime (Broadcast + Presence), Edge Functions, pg_cron. **Pas d'autre serveur.** Projet **en ligne dédié** à Néon Blind (pas de Supabase local, pas de Docker) : c'est une vraie base, ne jamais lancer de commande qui efface les données sans l'accord de Thomas.
- **Audio** : extraits 30 s de l'**API Deezer** uniquement. **Clip** : YouTube, affiché seulement à la révélation.

## Règles impératives
1. **Zéro frais** : aucun service payant, aucun nom de domaine. Seuls frais acceptés plus tard : publication sur les stores et inscription Google Cast (5 $ une fois).
2. **Pas de Spotify** : sa politique développeur interdit les jeux et quiz.
3. **YouTube** : ne jamais masquer, recouvrir ou réduire le lecteur (taille min. 200×200 px). Pendant l'écoute, l'audio vient de Deezer ; le clip YouTube n'apparaît qu'à la révélation, en entier.
4. **Deezer** : ne pas stocker les fichiers MP3. Les URL d'extrait expirent : toujours les récupérer à la volée via l'ID Deezer (proxy en Edge Function si besoin de CORS).
5. **Anti-triche** : la bonne réponse n'est jamais envoyée aux téléphones avant la révélation. Les réponses et les points sont validés côté base (fonctions Postgres, horloge serveur).
6. **Secrets** : clés dans `.env` (jamais commité ; modèle dans `apps/mobile/.env.example`). Seule la clé publique de Supabase (`sb_publishable_…`, ex-`anon`) va dans l'app ; la clé secrète (`sb_secret_…`, ex-`service_role`) et le mot de passe de la base restent hors du projet.
7. Textes de l'interface **en français**, centralisés pour permettre une traduction plus tard.
8. Respecter le style néon de la maquette (voir `docs/specs.md` §9).

## Commandes utiles (à compléter au fil du projet)
Toutes se lancent **à la racine** du projet.
- `npm install` — installe tout le monorepo (un seul `node_modules` à la racine)
- `npm run mobile` — lance l'app (scanner le QR code avec Expo Go ; si le téléphone ne se connecte pas : `npm run mobile -- --tunnel`)
- `npm run tv` — lance la page TV sur http://localhost:5173 (l'adresse « Network » marche depuis le téléphone ou la TV)
- `npm run join` — lance la page d'invitation (ajouter `?code=K7NX` à l'adresse « Network » affichée pour la voir sur le téléphone)
- `npm run typecheck` — vérifie TypeScript dans tous les projets
- `npm test` — lance les tests automatiques (Vitest) des règles du jeu (`packages/shared/src/*.test.ts`)
- `npm run catalogue` — réimporte le catalogue de test depuis l'API Deezer : lit la sélection `scripts/catalogue/selection-test.ts`, écrit `packages/shared/src/donnees/catalogue-test.json` (puis relancer `npm test`)
- `npm run catalogue:base` — écrit une **nouvelle migration** qui copie ce catalogue (et la liste des thèmes) dans la table `tracks` de la base ; l'envoyer ensuite avec `npx supabase db push --remote`. À refaire après chaque `npm run catalogue`
- `npm run pays` — refabrique la liste des pays et régions en français (`packages/shared/src/donnees/pays.json`) depuis les listes ISO installées avec Linux (paquet `iso-codes`)
- `npm run build --workspace=@neon-blind/tv` — construit la page TV pour la mise en ligne (`apps/tv/dist`)
- `npm run build --workspace=@neon-blind/join` — construit la page d'invitation (`apps/join/dist`) ; la mise en ligne, elle, se fait toute seule à chaque `git push` (GitHub Actions, voir étape 4)
- `cd apps/mobile && npx expo install <paquet>` — ajoute une bibliothèque à l'app, en version compatible Expo
- `cd apps/mobile && npx expo-doctor` — diagnostic de l'app Expo
- Supabase (outil relié au projet en ligne `neon-blind`, ref `sjvescjjebjxsnatpmuy` ; **sans `--remote`, les commandes visent une base locale qui n'existe pas**) :
  - `npx supabase migration new <nom>` — crée un fichier SQL vide dans `supabase/migrations/`
  - `npx supabase migration list --remote` — migrations déjà appliquées en ligne (lecture seule)
  - `npx supabase db push --remote --dry-run` puis `npx supabase db push --remote` — envoie les nouvelles migrations à la base en ligne (dire à Thomas ce qu'elles font avant)
  - `npx supabase db query --remote --read-only "select …"` — lire la base en ligne (lecture seule, sans risque) ; sans `--read-only`, l'outil exige `--yes` : demander à Thomas avant
  - `npx supabase gen types --remote > apps/mobile/src/supabase/types-base.ts` — régénère les types TypeScript de la base (à faire après chaque migration, puis remettre les 2 lignes d'en-tête du fichier)
  - Ne **jamais** lancer `npx supabase db reset --remote` (efface toute la base en ligne) sans l'accord explicite de Thomas.
- `git push` — sauvegarde les commits sur GitHub (dépôt https://github.com/bobdesbois/neon-blind, **public** depuis l'étape 4 car GitHub Pages gratuit l'exige : n'y mettre aucun secret)

## Repères techniques (étape 0)
- Versions : Node 22, Expo SDK 58 (React Native 0.88, React 19.3.0), Vite 8, TypeScript 6. **React doit avoir exactement la même version** dans `apps/mobile` et `apps/tv` (une seule copie dans `node_modules`).
- `packages/shared` est importé directement en TypeScript (`@neon-blind/shared`), sans étape de compilation. On y trouve : `couleurs`/`espacements`/`arrondis` (theme.ts), les thèmes musicaux, les règles par défaut (regles.ts) et `textes` (textes/fr.ts).
- App mobile : écrans dans `apps/mobile/app/` (Expo Router, onglets dans `(onglets)/`), briques néon dans `apps/mobile/src/composants/` (FondNeon, TitreNeon, CarteNeon, BoutonPrincipal/Secondaire, PastilleNeon, HaloNeon), icônes dans `src/icones.ts`, lueurs via `lueur()` de `src/neon.ts` (style `boxShadow`).
- **Expo Go ne contient pas `react-native-google-cast`** : l'installer seulement à l'étape 5, avec une version de développement compilée par EAS Build.
- `npm audit` signale 3 failles « modérées » (`minimatch`, via un outil d'Expo côté PC) : ne **pas** lancer `npm audit fix --force`, qui rétrograderait Expo.
- Avant de valider un changement visuel, faire vérifier Thomas sur son téléphone, puis commiter.
- TypeScript refuse les variables, imports et paramètres inutilisés (`noUnusedLocals`, `noUnusedParameters`).

## Repères techniques (étape 1 : Solo)
- **Règles d'une partie** : `packages/shared/src/partie.ts`, fonctions pures (état → nouvel état), heures fournies par l'appelant ; l'artiste est demandé après toute réponse au titre, juste ou fausse. Tests à côté (`*.test.ts`, alea à graine `creerAlea`).
- **Catalogue de test** : `CATALOGUE_TEST` (71 morceaux, `deezerId` + titre/artiste/année/thèmes, pas d'audio). Un thème n'est jouable qu'avec ≥ 10 morceaux et ≥ 4 artistes (`themeJouable`) ; les années 2020 ne le sont pas encore (5 morceaux).
- **Son** : `apps/mobile/src/audio/` — `deezer.ts` (une requête `/track/{id}` donne l'extrait ET la pochette), `useLecteurExtrait.ts` (expo-audio : charge, précharge la manche suivante, repère le vrai démarrage pour lancer le chrono ; un démarrage n'est accepté que si la position est < 3 s, pour ignorer l'état périmé de l'extrait précédent).
- **Chef d'orchestre Solo** : `src/partie/usePartieSolo.ts` (préparation → écoute → révélation `DUREE_REVELATION_S` = 5 s → manche suivante ; extrait indisponible remplacé ; 3 échecs d'affilée = partie stoppée « vérifie ta connexion »).
- **Écrans** : `app/partie.tsx` (jeu + Résultats, paramètres d'adresse `theme`, `manches`, `duree` lus via `src/partie/parametres.ts`), `app/reglages.tsx` (bouton Solo). Composants dans `src/composants/partie/` et `src/composants/resultats/`.
- **Skia 2.14** : un tracé se construit avec `Skia.PathBuilder.Make()…build()` (plus de `path.addArc` direct).
- **Images** : `expo-image` (cache + `Image.prefetch` pour les pochettes).
- **Boutons qui changent d'écran** : toujours passer par `useNavigationUnique()` (`src/navigation/`), sinon un double appui empile plusieurs fois le même écran.

## Repères techniques (étape 2 : comptes, profil, stats)
- **Compte** : `src/supabase/client.ts` (client typé `Database`, session dans AsyncStorage), `Compte.tsx` (`FournisseurCompte`/`useCompte`) : compte **invité anonyme** créé au premier lancement, repris ensuite ; jamais de nouveau compte si la lecture échoue (hors ligne) ; nouveau compte invité seulement après une vraie déconnexion (`SIGNED_OUT`).
- **Profil** : table `profiles` (créée automatiquement par trigger à chaque nouveau compte, pseudo provisoire « Joueur 1234 »), `Profil.tsx` (`FournisseurProfil`/`useProfil`), écran `app/profil.tsx`. Règles du pseudo et des 12 avatars dans `packages/shared/src/profil.ts`, pays/régions ISO en français dans `pays.ts` ; **la base refait les mêmes contrôles** (contraintes SQL) : toute modification de ces règles se fait aux deux endroits.
- **Parties Solo** : tables `solo_games`/`solo_rounds`, écriture **uniquement** via la fonction `enregistrer_partie_solo(partie jsonb)` (security definer, idempotente grâce à l'id créé par le téléphone avec expo-crypto, recalcule score et totaux, bornes du barème de `regles.ts`). Format envoyé : `versEnregistrementSolo` (shared). File d'attente hors connexion : `src/supabase/partiesSolo.ts` (envoi à la fin de partie, au démarrage et à chaque retour dans l'app). Jamais dans les classements.
- **Stats** : fonction `mes_stats_solo()` (security invoker, la RLS s'applique), lue par `src/supabase/stats.ts`, écran `app/(onglets)/stats.tsx` (rechargé à chaque ouverture de l'onglet).
- **Sécurité vérifiée** (6/12/2026) : RLS sur toutes les tables, visiteur non connecté refusé partout (testé via l'API publique), chaque joueur ne lit que ses données, aucun ajout/suppression direct. Les avertissements restants de `npx supabase db advisors --remote` sont attendus (accès des comptes anonymes à leurs propres données, fonction d'enregistrement appelable, protection des mots de passe non utilisée).
- **Derniers réglages Solo** retenus sur le téléphone (`src/partie/derniersReglages.ts`), ajustés par `ajusterDureeEcoute`/`ajusterNombreManches` (shared).

## Repères techniques (étape 3 : multijoueur en ligne)
- **Catalogue dans la base** : tables `tracks` (mêmes champs que `Morceau`, plus `actif` : un morceau retiré est désactivé, jamais effacé) et `catalogue_themes` (copie de `THEMES`). **Illisibles par les téléphones** (RLS sans politique, aucun droit pour `anon`/`authenticated`) : seules les fonctions de la base s'en servent. Données envoyées par `npm run catalogue:base` (`scripts/catalogue/vers-base.ts`), jamais écrites à la main.
- `appartient_au_theme(annee, themes, theme)` / `morceaux_du_theme(theme)` (SQL) refont la règle de `appartientAuTheme` (shared) : **toute modification se fait aux deux endroits**. Vérifié le 7/12/2026 : mêmes morceaux pour les 10 thèmes.
- `db query --read-only` ne peut pas appeler les fonctions internes (droits retirés) : pour les vérifier, recopier leur règle dans la requête.
- **Salons** (3.2) : tables `rooms` (code 4 caractères sans I/O/0/1, `prive`, thème, `statut` attente → en_cours, `depart_prevu_le`) et `room_players` (copie du pseudo/avatar à l'arrivée). Lecture réservée aux membres (`est_membre_salon`), **aucune écriture directe** : tout passe par `rejoindre_partie_rapide(theme)` (verrou par thème : deux appuis simultanés → même salon), `creer_salon_prive`, `rejoindre_salon(code)`, `quitter_salon`, `lancer_salon` (n'importe quel membre demande, la base accepte si c'est l'heure, une seule fois) et `etat_salon` (avec l'heure du serveur). Règles (`SALON`, `ALPHABET_CODE`, `departPossible`) dans `packages/shared/src/salon.ts`, **recopiées dans le SQL**.
- Salon public : réglages par défaut (15 s, 10 manches, pour regrouper les joueurs d'un thème), départ 20 s après la dernière arrivée, à 2 joueurs minimum. Salon privé : réglages choisis par le créateur sur l'écran Réglages (`/reglages?mode=prive`, vérifiés par `creer_salon_prive(theme, duree, manches)`), **pas de départ automatique**, le créateur lance (remplacé par le plus ancien joueur s'il part). 10 joueurs : départ immédiat.
- **Direct** : canal Realtime **privé** `salon:<id>` (RLS sur `realtime.messages` : membres seulement ; les téléphones ne peuvent y publier que leur présence). La base annonce `salon_modifie` (déclencheurs + `realtime.send`) ; l'app relit alors `etat_salon`. App : `src/supabase/salons.ts`, `src/salon/useSalon.ts`, écrans `app/(onglets)/en-ligne.tsx` et `app/salon.tsx` (quitter l'écran pendant l'attente = quitter le salon, via `beforeRemove`).
- **Manches en ligne** (3.3) : au lancement, `demarrer_salon` tire les morceaux et les 4 choix de titre dans `room_rounds` (illisible par les téléphones : contient `deezer_id`) et fixe l'horaire : manche n à lancement + 5 s + (n − 1) × (durée + 5 s de révélation ; 8 s avant la 3.5). Les téléphones lisent `manches_salon` (horaire ; choix seulement 10 s avant le départ), règlent leur horloge avec `heure_serveur` (`mesurerDecalage`, plusieurs mesures, la plus rapide gagne), et suivent l'horaire avec `phaseEnLigne` (shared, `PARTIE_EN_LIGNE`). Fin : `terminer_salon` (accepté après la dernière révélation). App : `src/partie/usePartieEnLigne.ts` (charge l'extrait suivant pendant la révélation, le lance à l'heure du serveur), `src/composants/partie/PartieEnLigne.tsx`, affiché par `app/salon.tsx` dès que le salon est `en_cours`.
- **Réponses en ligne** (3.4) : `repondre_titre` / `repondre_artiste` (idempotentes, une réponse par manche, artiste après le titre) comparent le choix au morceau dans la base et calculent les points (`points_rapidite`, même barème que `points.ts`). Temps retenu (`temps_reponse_retenu`) : celui du téléphone (depuis le vrai démarrage du son), mais jamais plus de 1 s plus rapide que celui du serveur ; réponse acceptée jusqu'à 1,5 s après la fin de l'écoute (`PARTIE_EN_LIGNE.avanceMaxTelephoneMs` / `delaiReseauMs`). Réponses dans `room_answers` (illisible). `revelation_manche` (après l'écoute seulement) donne titre, artiste, année, numéro Deezer (pochette) et le classement cumulé. App : `usePartieEnLigne` (réponses, révélations, score), `ClassementProvisoire`, `PanneauRevelation` commun au Solo et au jeu en ligne.
- **Résultats et revanche** (3.5) : `classement_salon` (interne, utilisé par `revelation_manche` et `resultats_salon`) classe par score puis par cumul des temps de réponse justes (`classerJoueurs`, shared, **recopié dans le SQL**), rang partagé en cas d'égalité parfaite. `resultats_salon` (après la dernière écoute) : classement final + relevé de MES manches. `rejouer_salon` : rejoint la revanche notée dans `rooms.revanche` (si elle attend et n'est pas pleine) ou en crée une aux mêmes réglages (`revanche_par` = celui qui l'a proposée, lu par `etat_salon`). App : `ResultatsEnLigne` + `Podium` (`src/composants/resultats/`), `LigneManche` commun au Solo et au jeu en ligne ; « Rejouer » géré par `app/salon.tsx` (`router.replace` vers le salon de la revanche).
- **Robustesse** (3.6) : en salle d'attente, chaque téléphone appelle `signaler_presence` toutes les 15 s (`useSalon`, `room_players.vu_le`) ; sans nouvelles depuis 60 s (public) ou 10 min (privé), `retirer_absents` le retire (au passage de `rejoindre_partie_rapide` pour le thème, et chaque minute par la tâche **pg_cron** `nettoyer-salons` → `nettoyer_salons()`, qui clôt aussi les parties finies jamais terminées). Quitter une partie en cours **ne retire pas** du salon (points gardés) : `ma_partie_en_cours` → carte « Reprendre » dans l'onglet En ligne. Constantes `SALON.signeDeVieS`/`absenceMaxPubliqueS`/`absenceMaxPriveeS` recopiées dans le SQL. Voir les passages de la tâche : `select * from cron.job_run_details order by start_time desc limit 5` (lecture seule).
- **Edge Function `extrait`** (`supabase/functions/extrait/index.ts`, Deno) : vérifie la session, appelle `deezer_id_pour_extrait` (réservée à `service_role`) puis Deezer, et ne renvoie que l'adresse de l'extrait. Mise en ligne : `npx supabase functions deploy extrait --use-api --no-verify-jwt` (l'outil exige `--yes` : demander à Thomas). `useLecteurExtrait` accepte une option `recuperer` (Solo : Deezer en direct ; en ligne : cette fonction).
- **Sécurité vérifiée** (13/12/2026, fin de l'étape 3) : 39 essais de triche par l'API publique, tous refusés (script refait à chaque besoin : comptes invités + appels `rpc`, `GET/PATCH/POST /rest/v1/<table>`, `POST /functions/v1/extrait`). Avertissements attendus de `npx supabase db advisors --remote` : fonctions security definer appelables par les joueurs (voulu : c'est par elles que tout passe), « accès anonyme » (les comptes invités sont des comptes anonymes ; tables pg_cron hors de l'API), protection des mots de passe non utilisée.
- Tester la base sans téléphone : petits scripts (Python `urllib` ou Node + `@supabase/supabase-js`) qui créent des comptes invités par l'API publique ; ils restent ensuite dans la base (à effacer depuis le tableau de bord, Authentication).

## Repères techniques (étape 4 : invitations)
- **Lien d'invitation** : `packages/shared/src/invitation.ts` — `lienInvitation(code)` → `https://bobdesbois.github.io/neon-blind/join/?code=K7NX`, `lienApp(code)` → `neonblind://join/K7NX` (schéma `scheme` de `app.json`), `lireInvitation` (lu par la page). Le lien ne contient que des caractères simples, sans `%` : un lien codé n'était pas cliquable dans WhatsApp.
- **Expo Go ne connaît pas `neonblind://`** : pendant le développement (`__DEV__`), le lien partagé emporte aussi le serveur du projet (`&dev=192.168.1.172:8081`, tiré de `Linking.createURL` par `serveurExpoGo`) et la page rouvre `exp://<serveur>/--/join/K7NX` ; il ne marche donc que sur le même Wi-Fi, `npm run mobile` lancé. La page n'accepte comme serveur qu'un PC du réseau local (192.168…, 10…, 172.16-31…) ou un tunnel Expo (`…exp.direct`). Une vraie version de l'app utilisera `neonblind://`.
- **App** : bouton « Inviter » dans la salle d'attente (`app/salon.tsx`, menu de partage `Share` de React Native) ; écran `app/join/[code].tsx` ouvert par le lien (attend la connexion du compte, `rejoindre_salon`, puis remplace l'écran par la salle d'attente). Aucune nouvelle fonction dans la base.
- **Page `apps/join`** : Vite + TypeScript sans React (page minuscule, ~12 Ko de JavaScript). Le texte est posé avec `textContent` (jamais de HTML venu de l'adresse). Titre et aperçu WhatsApp (`og:`) écrits dans le HTML à la fabrication (`vite.config.ts`, qui importe directement `textes/fr.ts` et `theme.ts` avec leur extension). Bouton « Ouvrir Néon Blind » = vrai lien touché par le joueur (les navigateurs refusent d'ouvrir une app sans geste ; pas d'ouverture automatique, qui afficherait une erreur sur iPhone quand l'app n'est pas installée). **Sur Android, Chrome ne fait rien avec un lien `exp://` simple** (constaté le 25/12/2026) : le bouton y utilise l'adresse `intent://…#Intent;scheme=…;package=…;end` (`lienAndroid`), qui nomme l'app ; pour la vraie app, il faudra y mettre son identifiant Android (`android.package`, étape 5). Pendant le développement, une petite ligne sous le bouton affiche le serveur Expo Go visé.
- **Mise en ligne** : `.github/workflows/pages.yml` (GitHub Actions) fabrique la page et la publie sur GitHub Pages à chaque `git push` qui la touche (réglage du dépôt : Settings → Pages → Source « GitHub Actions »). Chaque page dans son sous-dossier du site (`site/join`, plus tard `site/tv`).
- `packages/shared/package.json` déclare `"type": "module"` et `"sideEffects": false` (Vite n'embarque que ce que la page utilise) : garder le code commun **sans effet de bord** à l'import.
