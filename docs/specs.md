# Néon Blind — cahier des charges

> Nom provisoire. Document de référence pour le développement. Les points marqués **[À valider]** sont des propositions par défaut, modifiables.

## 1. Concept
Blind test musical sur mobile. Un extrait est joué, le joueur trouve **le titre** parmi 4 choix, puis, s'il a été assez rapide, **l'artiste** parmi 4 nouveaux choix. À la fin du temps imparti, le clip du morceau apparaît avec le titre et l'artiste.

## 2. Thèmes
| Thème | Contenu |
|---|---|
| Tous styles | tous genres musicaux confondus |
| Films | bandes originales, chansons de films |
| Dessins animés | génériques et chansons de dessins animés |
| Décennies | 1970, 1980, 1990, 2000, 2010, 2020 (un thème par décennie) |
| Styles | un thème par style musical : Rock pour commencer, puis Punk, R&B, Rap… |

Les mauvais choix proposés viennent **du même thème** (et, pour les décennies et les styles, de la même décennie ou du même style) pour rester crédibles.

> Décision du 5/12/2026 : le thème « Jeux vidéo » est retiré (questions « Qui chante ? » sur des compositeurs, trop difficiles) et remplacé par « Styles ».

## 3. Déroulé d'une manche
1. **Écoute** (durée réglable, **15 s par défaut**, de 5 à 30 s, l'extrait Deezer durant 30 s). Le clip est **masqué** : on voit le chrono, une animation néon et les **4 choix de titre**.
2. Le joueur choisit un titre. **Une seule tentative.**
   - Réponse (juste ou fausse) **avant la fin du chrono** → **4 choix d'artiste** apparaissent aussitôt (une seule tentative).
   - Le titre raté rapporte 0 point, mais l'artiste peut encore rapporter ses points.

> Décision du 5/12/2026 : même après un mauvais titre, on demande l'artiste (avant, la manche s'arrêtait là).
3. **Révélation** (5 s, décidé le 10/12/2026) : clip YouTube affiché **en entier, non recouvert** (ou pochette d'album si pas de clip), titre, artiste, points gagnés, classement provisoire.
4. Manche suivante. **10 manches par défaut** [À valider : 5 / 10 / 15 / 20].

### Points [À valider]
- Titre correct : `500 + 500 × (temps restant / durée)`
- Artiste correct : `250 + 250 × (temps restant / durée)`
- Mauvaise réponse ou pas de réponse : 0
- **Vainqueur de la manche** : le titre juste le plus rapide. En cas d'égalité de points sur la partie, c'est le cumul des temps de réponse justes le plus faible qui départage.
- Le calcul est dans `packages/shared` et **refait côté base** pour les parties en ligne.

## 4. Modes de jeu
### 4.1 Solo
- Partie immédiate, sans salon. Audio sur le téléphone.
- Compte dans les **statistiques personnelles**, **pas dans les classements**.

### 4.2 Local avec TV
- L'hôte crée un **salon privé**, puis appuie sur le bouton **Cast** (Chromecast / Google TV) ou **AirPlay**.
- **Google Cast** : la TV charge la page `apps/tv` (Web Receiver personnalisé). Elle affiche la manche, le chrono, la révélation, le code du salon et un **QR code**. **L'extrait est joué par la TV.** Tous les téléphones, celui de l'hôte compris, servent de télécommandes.
- **AirPlay** : le téléphone de l'hôte envoie un « second écran » à la TV (vue TV dédiée, et non une recopie). Les autres téléphones rejoignent le salon normalement.
- **Solution de secours** (premiers tests) : simple recopie de l'écran.
- Aucune adresse à taper sur la TV : tout se lance depuis le téléphone.
- Ne compte pas dans les classements [À valider].

### 4.3 En ligne
- **Partie rapide (salon public)** : le joueur choisit un thème et appuie sur « Jouer ». Le système **rejoint d'abord un salon public en attente, non plein et du même thème**. Il n'en crée un que s'il n'y en a aucun.
- **Salon privé** : création d'un salon avec code (ex. `K7NX`), à partager avec des amis.
- Chaque téléphone joue l'extrait. **Compte dans les classements.**

## 5. Salon d'attente (Supabase)
- Le créateur est **automatiquement joueur** du salon.
- **Maximum 10 joueurs.**
- **Délai d'attente : 20 s, remis à zéro à chaque nouvel arrivant.** La partie démarre automatiquement quand le délai est écoulé ou dès que **10 joueurs** sont présents.
- Bouton **« Lancer maintenant »** pour le créateur d'un salon privé.
- Liste des joueurs en direct (Supabase Presence).
- Le téléphone du créateur surveille le délai et déclenche le départ. **Si le créateur se déconnecte, un autre joueur reprend ce rôle automatiquement.**
- Partie rapide seul à la fin du délai : on continue d'attendre (décidé le 7/12/2026), avec « Jouer en solo en attendant ».
- **Création/connexion sans doublons** : une seule fonction Postgres `join_or_create_quick_room(theme)` cherche et réserve une place de façon atomique (`SELECT … FOR UPDATE SKIP LOCKED`), sinon crée le salon. Deux joueurs qui cliquent en même temps se retrouvent dans le même salon.

### Synchronisation et équité
- Les extraits de la manche suivante sont **téléchargés à l'avance** sur chaque appareil.
- Le départ de la manche est diffusé avec une **heure de départ** sur l'horloge du serveur (chaque appareil calcule son décalage d'horloge à la connexion).
- Le temps de réponse est mesuré **à partir du démarrage réel de l'extrait sur l'appareil**, puis contrôlé côté base (cohérence avec l'heure serveur).
- Les téléphones ne reçoivent **jamais** la bonne réponse avant la révélation. La fonction `submit_answer` renvoie juste/faux et, si la réponse arrive à temps, les 4 choix d'artiste.

## 6. Invitations (sans nom de domaine)
- Bouton **« Inviter »** → menu de partage natif du téléphone (WhatsApp, SMS, Messenger, Discord…).
- Message : code du salon + lien gratuit hébergé sur **GitHub Pages** (`https://<pseudo>.github.io/neon-blind/join?code=K7NX`).
- La page `apps/join` essaie d'ouvrir l'app (`neonblind://join/K7NX`). Si l'app n'est pas installée, elle affiche le code et les liens vers les stores.
- **QR code** du salon affiché sur l'écran d'attente et sur la TV.
- Plus tard, avec un compte Apple Developer : ouverture directe via les liens universels iOS. Les App Links Android sont gratuits.

## 7. Profil et classements
- **Profil** : pseudo, avatar, **pays** (liste ISO 3166-1) et **région** (liste ISO 3166-2), choisis dans des listes et non tapés à la main. Aucune géolocalisation GPS.
- **Classements** : **hebdomadaire** et **mensuel**, aux niveaux **région / pays / monde**, filtrables par thème [À valider].
- **Seules les parties en ligne comptent.**
- **Remise à zéro en UTC** : lundi 00:00 UTC (hebdo), le 1er du mois 00:00 UTC (mensuel), via **pg_cron**. On garde l'historique des périodes passées.
- **Stats personnelles** (écran « Mes stats ») : parties, taux de réussite, temps moyen, réussite par thème, records, dernières parties.

## 8. Données et services
- **Catalogue** (table `tracks`) : `deezer_id`, titre, artiste, année, thèmes, `youtube_id` (facultatif), `active`. Rempli via un script d'import à partir de playlists Deezer par thème.
- **Audio** : URL d'extrait récupérée à la volée via l'API Deezer à partir de `deezer_id`. Pas de stockage de MP3. Proxy en Edge Function pour la page TV (pas de CORS sur l'API Deezer).
- **Tables principales** : `profiles`, `tracks`, `rooms`, `room_players`, `rounds`, `answers`, `scores_period` (+ vues de classement).
- **RLS activée partout.** Écritures sensibles (réponses, points, statut des salons) uniquement via des fonctions Postgres.

## 9. Style visuel (néon)
Référence : `docs/design/maquette-neon.png`.
- Fond très sombre violet-noir (≈ `#0B0614`), cartes `#150C24` avec bordure fine lumineuse.
- Couleurs néon : rose `#FF2BD6` (actions principales), violet `#A855F7`, cyan `#22D3EE` (chrono, progression), vert `#22E39A` (bonne réponse), rouge `#FF4D6D` (erreur).
- Effets : halos lumineux (ombres colorées), dégradés, chrono circulaire, onde audio animée, transitions vives.
- Typographie : sans-serif condensée en gras capitales pour les titres (ex. Oxanium ou Barlow Condensed, Google Fonts gratuites), sans-serif lisible pour le reste.
- Écrans : Accueil (choix du thème, Partie express, Solo / Local / En ligne), Réglages de partie, Manche (écoute + choix), Révélation, Salons en ligne, Salle d'attente, Résultats/podium, Mes stats, Classements, Profil, + écran TV 16:9.
- Navigation par onglets : Accueil / En ligne / Stats.

## 10. Contraintes et coûts
- **Gratuit** : Expo/EAS (plan gratuit), Supabase (plan gratuit), GitHub Pages, API Deezer.
- **Frais inévitables, plus tard seulement** : inscription Google Cast (5 $ une fois, nécessaire pour la page TV personnalisée), publication Google Play et Apple App Store.
- **Interdits** : Spotify (jeux et quiz interdits par sa politique développeur), masquage du lecteur YouTube, stockage des extraits audio.
- Avant toute publication commerciale : vérifier les conditions d'utilisation de Deezer et les droits musicaux.

## 11. Feuille de route
| Étape | Contenu | Test |
|---|---|---|
| 0 | Monorepo, Expo, page TV vide, thème néon de base | L'app s'ouvre dans Expo Go |
| 1 | **Solo** : catalogue de test (≈ 50 titres), manche complète, points, résultats | Jouer 10 manches sur le téléphone |
| 2 | Comptes Supabase, profil (pays/région), stats perso | Créer un profil, voir ses stats |
| 3 | **En ligne** : salons privés/publics, attente 20 s, synchro, anti-triche | 2 téléphones dans le même salon |
| 4 | Partage du code + page `join` sur GitHub Pages + QR code | Inviter via WhatsApp |
| 5 | **TV** : recopie d'écran, puis Web Receiver Cast, puis AirPlay second écran | Partie sur la TV avec 2 télécommandes |
| 6 | Classements hebdo/mensuels région/pays/monde + pg_cron | Remise à zéro simulée |
| 7 | Catalogue complet par thème (voir ci-dessous), finitions, publication | — |

### Avancement
- **Étape 0 — terminée.**

> Décision du 5/12/2026 : pas de Supabase en local. On utilise un **projet Supabase en ligne dédié** (plan gratuit), relié au dépôt par l'outil `npx supabase` ; la structure de la base reste versionnée dans `supabase/migrations/`. Un second projet séparé sera créé pour la publication.
- **Étape 1 — terminée le 5/12/2026.** Partie express et Solo avec réglages (durée d'écoute 5 à 30 s par pas de 5, 5 / 10 / 15 / 20 manches), chrono au vrai démarrage du son, révélation avec pochette d'album, écran Résultats. Catalogue de test : 71 morceaux.
  - Reste en suspens : clip YouTube à la révélation (reporté, pochette seule pour l'instant) ; années 2020 injouables (5 morceaux seulement) ; autres styles que Rock à ajouter ; valeurs [À valider] du barème et de la révélation.
- **Étape 2 — terminée le 6/12/2026.** Projet Supabase en ligne dédié ; compte **invité** (anonyme) créé automatiquement ; profil (pseudo, 12 avatars néon, pays ISO 3166-1 et région ISO 3166-2 en français) ; parties Solo enregistrées (file d'attente hors connexion, score recalculé par la base) ; écran « Mes stats » (réussite, temps moyen, par thème, records, dernières parties) ; derniers réglages Solo mémorisés. Tables : `profiles`, `solo_games`, `solo_rounds`.
  - Reste en suspens : sécuriser le compte invité (e-mail, connexion Apple/Google) pour ne pas le perdre en changeant de téléphone ; modération des pseudos ; protection anti-robots (CAPTCHA) sur la création de comptes avant la publication ; catalogue toujours dans l'app (table `tracks` à l'étape 3).
- **Étape 3 — terminée le 13/12/2026.** 3.1 (7/12/2026) : catalogue copié dans la base (tables `tracks` et `catalogue_themes`, illisibles par les téléphones), envoyé par `npm run catalogue:base`.
  - 3.2 (7/12/2026) : onglet « En ligne » (partie rapide, salon privé, rejoindre avec un code) et salle d'attente en direct (tables `rooms`, `room_players`). Décisions : chaque téléphone peut demander le départ, la base n'accepte que si c'est l'heure (pas de « téléphone du créateur » qui surveille) ; salon privé réglable par son créateur (durée d'écoute, nombre de manches) et sans départ automatique, lancé par lui ; partie rapide aux réglages par défaut (15 s, 10 manches) pour regrouper les joueurs ; bouton « En ligne » retiré des « Autres modes » de l'accueil (doublon de l'onglet) ; partie rapide seul : on continue d'attendre, avec « Jouer en solo en attendant » (qui, pour l'instant, quitte le salon).
  - 3.3 (9/12/2026) : manches synchronisées (horaire fixé par la base au lancement, horloge du téléphone réglée sur le serveur, extrait suivant chargé pendant la révélation) et Edge Function « extrait » (le téléphone ne connaît jamais le morceau). Choix du titre affichés ; vérification, points et révélation à la 3.4.
  - 3.4 (10/12/2026) : réponses vérifiées par la base (titre puis artiste, même barème qu'en Solo, temps du téléphone contrôlé par l'horloge du serveur), révélation (titre, artiste, pochette, points) et classement provisoire ; score en haut de l'écran.
  - 3.5 (10/12/2026) : révélation ramenée à 5 s (Solo et en ligne) ; résultats d'une partie en ligne (podium des 3 premiers, ma place, titres et artistes trouvés, classement complet au-delà de 3 joueurs, relevé de mes manches) ; égalités départagées par le cumul des temps de réponse justes ; « Rejouer » : revanche aux mêmes réglages, le premier qui appuie la crée (il en devient le créateur), les suivants la rejoignent.
  - 3.6 (10/12/2026) : joueurs fantômes retirés des salles d'attente (signe de vie toutes les 15 s, retrait après 60 s en public, 10 min en privé) ; ménage automatique chaque minute (pg_cron) ; partie quittée ou perdue en cours de route : points gardés et bouton « Reprendre » dans l'onglet En ligne ; points de l'artiste affichés après la réponse (bandeau « Artiste trouvé »), en Solo comme en ligne.
  - 3.7 (13/12/2026) : vérification finale. Droits relus (tables du catalogue, des manches et des réponses illisibles par les téléphones ; aucune écriture directe ; fonctions internes inaccessibles ; tables pg_cron hors de l'API). 39 essais de triche par l'API publique, tous refusés : bonne réponse jamais donnée avant la révélation, temps de réponse truqué ramené au temps du serveur, réponse inventée, en avance, en double ou trop tardive, extrait demandé en avance ou par un intrus. Partie complète à deux téléphones validée.
  - Reste en suspens : classements hebdo/mensuels (étape 6) ; stats des parties en ligne dans « Mes stats » ; modifier les réglages d'un salon privé pendant l'attente ; « Jouer en solo en attendant » sans quitter le salon ; invitation par lien et QR code (étape 4).
  - Ordre revu : 3.3 manches synchronisées **et** fonction « extrait » (elle a besoin des manches), 3.4 réponses validées par la base et révélation, 3.5 résultats à plusieurs, 3.6 robustesse (joueurs qui disparaissent, salons abandonnés), 3.7 vérification finale.

- **Étape 4 — en cours.** Décision du 14/12/2026 : le dépôt GitHub `neon-blind` passe en **public** (GitHub Pages gratuit l'exige ; historique vérifié : aucun secret), pages publiées par GitHub Actions.
  - 4.1 (14/12/2026) : bouton « Inviter » dans la salle d'attente (menu de partage du téléphone : code + lien) ; page d'invitation `https://bobdesbois.github.io/neon-blind/join/?code=K7NX` (code en grand, « Ouvrir Néon Blind », « Copier le code », marche à suivre si l'app ne s'ouvre pas) ; l'app s'ouvre directement dans le salon (`neonblind://join/K7NX`, adresse Expo Go pendant le développement). Pas d'ouverture automatique de l'app par la page : un appui sur le bouton (sinon erreur affichée sur iPhone quand l'app n'est pas installée). Sur Android, Chrome n'ouvre l'app que par une adresse `intent://` qui la nomme (à compléter avec l'identifiant Android de l'app à l'étape 5). Validé sur deux téléphones le 25/12/2026 (WhatsApp → page → Expo Go dans le salon).
  - À venir : 4.2 QR code du salon sur l'écran d'attente.

> À prévoir à l'étape 7 — **le catalogue en grand** (la base tient sans problème des dizaines de milliers de fiches : ~200 octets par morceau, pas d'audio) :
> - **Choisir les morceaux** : importer en masse depuis des listes Deezer (tops par décennie, playlists par style, musiques de films…), puis filtrer automatiquement (morceaux peu écoutés, doublons, versions live, reprises, karaoké, comme `npm run catalogue`). Un blind test n'est amusant qu'avec des titres connus : pas question de « tout prendre ».
> - **Envoyer seulement les changements** : au-delà d'environ 1 000 morceaux, `npm run catalogue:base` ne doit plus réécrire tout le catalogue à chaque migration, mais seulement les morceaux ajoutés, modifiés ou retirés.
> - **Solo branché sur la base** : au-delà de quelques milliers de morceaux, le Solo demande ses morceaux à la base au lieu de les embarquer dans l'app (permet aussi d'ajouter des morceaux sans republier l'app).
