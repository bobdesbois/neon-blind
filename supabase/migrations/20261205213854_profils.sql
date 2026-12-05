-- Étape 2.2 : profils des joueurs (cahier des charges §7).
-- Un profil par compte (invité compris), créé automatiquement avec un pseudo provisoire « Joueur 1234 ».
-- Chaque joueur ne peut lire et modifier QUE son propre profil (RLS).
-- Les règles (pseudo, avatars, pays/région) sont les mêmes que dans packages/shared/src/profil.ts et pays.ts.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  pseudo text not null,
  avatar text not null default 'musique',
  -- Code pays ISO 3166-1 (ex. FR) et région ISO 3166-2 (ex. FR-BRE) : facultatifs.
  pays text,
  region text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Pseudo : 2 à 20 caractères, lettres (accents compris), chiffres, espace et - _ . '
  -- sans espace au début, à la fin, ni deux espaces de suite.
  constraint pseudo_longueur check (char_length(pseudo) between 2 and 20),
  constraint pseudo_caracteres check (pseudo ~ '^[[:alpha:][:digit:] _.''-]+$'),
  constraint pseudo_espaces check (pseudo = btrim(pseudo) and pseudo !~ '  '),
  constraint avatar_connu check (
    avatar in ('musique', 'micro', 'casque', 'vinyle', 'etoile', 'eclair',
               'flamme', 'trophee', 'coeur', 'lune', 'manette', 'patte')
  ),
  constraint pays_format check (pays ~ '^[A-Z]{2}$'),
  constraint region_format check (region ~ '^[A-Z]{2}-[A-Z0-9]{1,3}$'),
  -- Une région n'existe qu'avec son pays.
  constraint region_du_pays check (region is null or (pays is not null and left(region, 2) = pays))
);

comment on table public.profiles is 'Profil de chaque joueur (pseudo, avatar, pays, région). Un par compte.';

-- Sécurité : RLS activée, chacun ne voit et ne modifie que son profil.
alter table public.profiles enable row level security;

create policy "Lire son profil" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "Modifier son profil" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Droits : pas de création ni de suppression depuis l'app (le profil est créé automatiquement,
-- et supprimé avec le compte) ; seules ces 4 colonnes sont modifiables.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (pseudo, avatar, pays, region) on public.profiles to authenticated;

-- Date de dernière modification tenue à jour automatiquement.
create function public.profiles_maj_date()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_maj_date
  before update on public.profiles
  for each row execute function public.profiles_maj_date();

-- Pseudo provisoire : « Joueur » + 4 chiffres au hasard.
create function public.pseudo_provisoire()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'Joueur ' || lpad((floor(random() * 10000))::int::text, 4, '0');
$$;

-- Chaque nouveau compte reçoit aussitôt son profil.
create function public.creer_profil_nouveau_compte()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, pseudo) values (new.id, public.pseudo_provisoire());
  return new;
end;
$$;

-- Fonctions internes : pas appelables depuis l'app.
revoke execute on function public.creer_profil_nouveau_compte() from public, anon, authenticated;
revoke execute on function public.pseudo_provisoire() from public, anon, authenticated;
revoke execute on function public.profiles_maj_date() from public, anon, authenticated;

create trigger creer_profil_nouveau_compte
  after insert on auth.users
  for each row execute function public.creer_profil_nouveau_compte();

-- Comptes déjà créés avant cette migration (ex. le compte invité de test) : on leur crée leur profil.
insert into public.profiles (id, pseudo)
select u.id, public.pseudo_provisoire()
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);
