-- Étape 3.1 : le catalogue de morceaux dans la base, pour le multijoueur en ligne.
-- En ligne, c'est la base qui tire les morceaux d'une partie : les téléphones ne doivent JAMAIS
-- pouvoir lire ce catalogue (sinon on y trouverait les bonnes réponses). Donc :
--   RLS activée, aucune politique, aucun droit pour les comptes du jeu.
-- Seules les fonctions de la base (security definer, étapes suivantes) s'en servent.
-- Les données sont envoyées par `npm run catalogue:base` (migration générée depuis packages/shared).

-- Liste des thèmes connus (recopiée depuis THEMES de packages/shared par le script, jamais à la main).
create table public.catalogue_themes (
  id text primary key
);

alter table public.catalogue_themes enable row level security;
revoke all on table public.catalogue_themes from public, anon, authenticated;

-- Un morceau : même forme que `Morceau` de packages/shared/src/catalogue.ts. Pas d'audio :
-- l'extrait est redemandé à Deezer au moment de jouer (son adresse expire).
create table public.tracks (
  deezer_id bigint primary key check (deezer_id > 0),
  titre text not null check (length(trim(titre)) > 0),
  artiste text not null check (length(trim(artiste)) > 0),
  -- Année de sortie originale (null si inconnue) : sert aux thèmes décennies.
  annee smallint check (annee between 1900 and 2100),
  -- Thèmes attribués à la main (« films », « style-rock »…). « tous-styles » et décennies sont déduits.
  themes text[] not null default '{}',
  -- Clip YouTube montré à la révélation (plus tard).
  youtube_id text,
  -- Un morceau retiré du catalogue est désactivé, pas effacé (des parties passées peuvent y renvoyer).
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tracks enable row level security;
revoke all on table public.tracks from public, anon, authenticated;

create function public.tracks_maj_date()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.tracks_maj_date() from public, anon, authenticated;

create trigger tracks_maj_date
  before update on public.tracks
  for each row execute function public.tracks_maj_date();

-- Même règle que `appartientAuTheme` (packages/shared/src/catalogue.ts) :
--   « tous-styles » → tous les morceaux ;
--   « decennie-1980 » → année de 1980 à 1989, si cette décennie est un thème connu ;
--   sinon → le thème fait partie des thèmes attribués au morceau.
create function public.appartient_au_theme(p_annee smallint, p_themes text[], p_theme text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select case
    when p_theme = 'tous-styles' then true
    when p_theme like 'decennie-%' then
      p_annee is not null
      and p_theme = 'decennie-' || (p_annee / 10 * 10)
      and exists (select 1 from public.catalogue_themes t where t.id = p_theme)
    else p_theme = any (p_themes)
  end;
$$;

-- Les morceaux actifs d'un thème (équivalent de `morceauxDuTheme`).
create function public.morceaux_du_theme(p_theme text)
returns setof public.tracks
language sql
stable
set search_path = ''
as $$
  select m.*
  from public.tracks m
  where m.actif and public.appartient_au_theme(m.annee, m.themes, p_theme);
$$;

-- Fonctions internes : les téléphones ne peuvent pas les appeler.
revoke execute on function public.appartient_au_theme(smallint, text[], text) from public, anon, authenticated;
revoke execute on function public.morceaux_du_theme(text) from public, anon, authenticated;
