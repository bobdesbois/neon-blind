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
- **Supabase** (plan gratuit) : Auth, base Postgres, Realtime (Broadcast + Presence), Edge Functions, pg_cron. **Pas d'autre serveur.**
- **Audio** : extraits 30 s de l'**API Deezer** uniquement. **Clip** : YouTube, affiché seulement à la révélation.

## Règles impératives
1. **Zéro frais** : aucun service payant, aucun nom de domaine. Seuls frais acceptés plus tard : publication sur les stores et inscription Google Cast (5 $ une fois).
2. **Pas de Spotify** : sa politique développeur interdit les jeux et quiz.
3. **YouTube** : ne jamais masquer, recouvrir ou réduire le lecteur (taille min. 200×200 px). Pendant l'écoute, l'audio vient de Deezer ; le clip YouTube n'apparaît qu'à la révélation, en entier.
4. **Deezer** : ne pas stocker les fichiers MP3. Les URL d'extrait expirent : toujours les récupérer à la volée via l'ID Deezer (proxy en Edge Function si besoin de CORS).
5. **Anti-triche** : la bonne réponse n'est jamais envoyée aux téléphones avant la révélation. Les réponses et les points sont validés côté base (fonctions Postgres, horloge serveur).
6. **Secrets** : clés dans `.env` (jamais commité). Seule la clé `anon` de Supabase va dans l'app ; la clé `service_role` reste côté serveur.
7. Textes de l'interface **en français**, centralisés pour permettre une traduction plus tard.
8. Respecter le style néon de la maquette (voir `docs/specs.md` §9).

## Commandes utiles (à compléter au fil du projet)
- `npm install` — installe tout le monorepo
- `npm run mobile` — lance l'app (scanner le QR code avec Expo Go)
- `npm run tv` — lance la page TV en local
- `npx supabase start` / `npx supabase db reset` — base locale (nécessite Docker ou Podman)
