-- Étape 3.2 : salons en ligne et salle d'attente (cahier des charges §4.3 et §5).
--
-- Principe : la base est l'arbitre. Les téléphones ne modifient jamais les tables directement,
-- ils appellent des fonctions (rejoindre, créer, quitter, lancer) qui vérifient tout.
-- Chaque changement d'un salon est signalé en direct à ses membres (Realtime, canal privé
-- « salon:<id> ») : les téléphones relisent alors l'état du salon.
--
-- Valeurs recopiées de packages/shared (toute modification se fait aux deux endroits) :
--   SALON.joueursMax = 10, SALON.joueursMin = 2, SALON.attenteS = 20, ALPHABET_CODE (4 caractères),
--   MIN_MORCEAUX_THEME = 10, MIN_ARTISTES_THEME = NOMBRE_CHOIX = 4,
--   DUREE_ECOUTE_S (5 à 30 par 5, défaut 15), NOMBRE_MANCHES (5/10/15/20, défaut 10).

-- ---------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  -- Code à partager (ex. « K7NX ») : sans I, O, 0 ni 1, qu'on confond facilement.
  code text not null check (code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$'),
  -- Salon privé (créé avec un code) ou public (partie rapide).
  prive boolean not null,
  theme text not null references public.catalogue_themes (id),
  duree_ecoute_s smallint not null check (duree_ecoute_s between 5 and 30 and duree_ecoute_s % 5 = 0),
  nombre_manches smallint not null check (nombre_manches in (5, 10, 15, 20)),
  -- Créateur : lui seul peut « Lancer maintenant » un salon privé. Remplacé s'il quitte le salon.
  createur uuid not null references auth.users (id) on delete cascade,
  statut text not null default 'attente' check (statut in ('attente', 'en_cours', 'terminee', 'abandonnee')),
  -- Salon public : départ automatique à cette heure (20 s après la dernière arrivée). Null sinon.
  depart_prevu_le timestamptz,
  cree_le timestamptz not null default now(),
  demarre_le timestamptz
);

-- Un code n'est utilisé que par un seul salon vivant à la fois.
create unique index rooms_code_vivant on public.rooms (code) where statut in ('attente', 'en_cours');
-- Recherche des salons publics en attente d'un thème (partie rapide).
create index rooms_parties_rapides on public.rooms (theme, cree_le) where statut = 'attente' and not prive;

create table public.room_players (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Copie du pseudo et de l'avatar à l'arrivée : les autres joueurs n'ont pas accès aux profils.
  pseudo text not null,
  avatar text not null,
  rejoint_le timestamptz not null default now(),
  primary key (room_id, user_id)
);

create index room_players_joueur on public.room_players (user_id);

-- ---------------------------------------------------------------------------------------------
-- Droits : lecture réservée aux membres du salon, aucune écriture directe
-- ---------------------------------------------------------------------------------------------

-- « Suis-je dans ce salon ? » (security definer : évite que la règle de lecture de room_players
-- se lise elle-même en boucle).
create function public.est_membre_salon(p_room uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.room_players
    where room_id = p_room and user_id = (select auth.uid())
  );
$$;

alter table public.rooms enable row level security;
alter table public.room_players enable row level security;

revoke all on table public.rooms, public.room_players from public, anon, authenticated;
grant select on table public.rooms, public.room_players to authenticated;

create policy "Lire les salons dont on est membre" on public.rooms
  for select to authenticated
  using (public.est_membre_salon(id));

create policy "Lire les joueurs de ses salons" on public.room_players
  for select to authenticated
  using (public.est_membre_salon(room_id));

-- ---------------------------------------------------------------------------------------------
-- Temps réel : canal privé « salon:<id> », réservé aux membres
-- ---------------------------------------------------------------------------------------------

-- Le canal est-il celui d'un salon dont on est membre ?
create function public.membre_du_canal(p_canal text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_canal ~ '^salon:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.est_membre_salon(substr(p_canal, 7)::uuid);
$$;

-- Recevoir les messages du canal : membres seulement.
create policy "Salon : recevoir les messages" on realtime.messages
  for select to authenticated
  using ((select public.membre_du_canal(realtime.topic())));

-- Envoyer : seulement sa présence (« je suis là »). Les annonces viennent de la base elle-même.
create policy "Salon : annoncer sa présence" on realtime.messages
  for insert to authenticated
  with check (extension = 'presence' and (select public.membre_du_canal(realtime.topic())));

-- Annonce « le salon a changé » à ses membres, à chaque arrivée, départ ou changement d'état.
create function public.annoncer_changement_salon()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room uuid;
begin
  if tg_table_name = 'rooms' then
    v_room := coalesce(new.id, old.id);
  else
    v_room := coalesce(new.room_id, old.room_id);
  end if;
  perform realtime.send(jsonb_build_object('salon', v_room), 'salon_modifie', 'salon:' || v_room, true);
  return null;
end;
$$;

create trigger rooms_annoncer
  after update on public.rooms
  for each row execute function public.annoncer_changement_salon();

create trigger room_players_annoncer
  after insert or delete on public.room_players
  for each row execute function public.annoncer_changement_salon();

-- ---------------------------------------------------------------------------------------------
-- Fonctions internes
-- ---------------------------------------------------------------------------------------------

-- Même règle que `themeJouable` (packages/shared/src/catalogue.ts) : assez de morceaux,
-- d'artistes différents et de titres différents.
create function public.theme_jouable(p_theme text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) >= 10
    and count(distinct lower(trim(artiste))) >= 4
    and count(distinct lower(trim(titre))) >= 4
  from public.morceaux_du_theme(p_theme);
$$;

-- Un code de salon libre, tiré au hasard.
create function public.code_salon_libre()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
begin
  loop
    v_code := '';
    for i in 1..4 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::integer, 1);
    end loop;
    exit when not exists (
      select 1 from public.rooms where code = v_code and statut in ('attente', 'en_cours')
    );
  end loop;
  return v_code;
end;
$$;

-- Retire un joueur d'un salon en attente. Salon vide : abandonné. Créateur parti : le plus
-- ancien des joueurs restants le remplace.
create function public.retirer_du_salon(p_room uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_salon public.rooms;
  v_suivant uuid;
begin
  select * into v_salon from public.rooms where id = p_room for update;
  if not found or v_salon.statut <> 'attente' then
    return;
  end if;

  delete from public.room_players where room_id = p_room and user_id = p_user;

  select user_id into v_suivant
  from public.room_players
  where room_id = p_room
  order by rejoint_le, user_id
  limit 1;

  if v_suivant is null then
    update public.rooms set statut = 'abandonnee', depart_prevu_le = null where id = p_room;
  elsif v_salon.createur = p_user then
    update public.rooms set createur = v_suivant where id = p_room;
  end if;
end;
$$;

-- Quitte toutes les salles d'attente du joueur (sauf une) : on n'attend que dans un salon à la fois.
create function public.quitter_autres_salons(p_user uuid, p_sauf uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room uuid;
begin
  for v_room in
    select p.room_id
    from public.room_players p
    join public.rooms r on r.id = p.room_id
    where p.user_id = p_user and r.statut = 'attente' and p.room_id is distinct from p_sauf
  loop
    perform public.retirer_du_salon(v_room, p_user);
  end loop;
end;
$$;

-- Fait entrer le joueur connecté dans un salon (déjà verrouillé par l'appelant) et applique
-- les conséquences : délai remis à zéro (salon public), départ immédiat à 10 joueurs.
create function public.entrer_dans_salon(p_room uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_profil public.profiles;
  v_nombre integer;
begin
  select * into v_profil from public.profiles where id = v_user;
  if not found then
    raise exception 'profil_introuvable';
  end if;

  perform public.quitter_autres_salons(v_user, p_room);

  insert into public.room_players (room_id, user_id, pseudo, avatar)
  values (p_room, v_user, v_profil.pseudo, v_profil.avatar)
  on conflict do nothing;

  select count(*) into v_nombre from public.room_players where room_id = p_room;

  if v_nombre >= 10 then
    update public.rooms
    set statut = 'en_cours', demarre_le = now(), depart_prevu_le = null
    where id = p_room;
  else
    update public.rooms
    set depart_prevu_le = now() + interval '20 seconds'
    where id = p_room and not prive;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Fonctions appelées par les téléphones
-- ---------------------------------------------------------------------------------------------

-- Partie rapide : rejoint le plus ancien salon public en attente du thème, non plein ;
-- en crée un s'il n'y en a aucun. Deux joueurs qui appuient en même temps tombent dans le même
-- salon : les parties rapides d'un même thème passent une par une (verrou par thème).
create function public.rejoindre_partie_rapide(p_theme text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_room uuid;
begin
  if v_user is null then
    raise exception 'non_connecte';
  end if;
  if not public.theme_jouable(p_theme) then
    raise exception 'theme_injouable';
  end if;

  perform pg_advisory_xact_lock(hashtext('partie-rapide:' || p_theme));

  -- Déjà dans un salon public de ce thème (double appui) : on y reste.
  select r.id into v_room
  from public.rooms r
  join public.room_players p on p.room_id = r.id and p.user_id = v_user
  where r.statut = 'attente' and not r.prive and r.theme = p_theme;
  if found then
    return v_room;
  end if;

  select r.id into v_room
  from public.rooms r
  where r.statut = 'attente' and not r.prive and r.theme = p_theme
    and (select count(*) from public.room_players p where p.room_id = r.id) < 10
  order by r.cree_le
  limit 1
  for update;

  if v_room is null then
    insert into public.rooms (code, prive, theme, duree_ecoute_s, nombre_manches, createur)
    values (public.code_salon_libre(), false, p_theme, 15, 10, v_user)
    returning id into v_room;
  end if;

  perform public.entrer_dans_salon(v_room);
  return v_room;
end;
$$;

-- Salon privé : le créateur en est automatiquement joueur. Pas de départ automatique au bout
-- de 20 s (le temps que les amis entrent le code) : c'est le créateur qui lance, ou 10 joueurs.
create function public.creer_salon_prive(p_theme text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_room uuid;
begin
  if v_user is null then
    raise exception 'non_connecte';
  end if;
  if not public.theme_jouable(p_theme) then
    raise exception 'theme_injouable';
  end if;

  insert into public.rooms (code, prive, theme, duree_ecoute_s, nombre_manches, createur)
  values (public.code_salon_libre(), true, p_theme, 15, 10, v_user)
  returning id into v_room;

  perform public.entrer_dans_salon(v_room);
  return v_room;
end;
$$;

-- Rejoindre un salon (privé ou public) avec son code.
create function public.rejoindre_salon(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_salon public.rooms;
begin
  if v_user is null then
    raise exception 'non_connecte';
  end if;

  select * into v_salon
  from public.rooms
  where code = upper(trim(p_code)) and statut in ('attente', 'en_cours')
  for update;

  if not found then
    raise exception 'salon_introuvable';
  end if;
  if exists (select 1 from public.room_players where room_id = v_salon.id and user_id = v_user) then
    return v_salon.id;
  end if;
  if v_salon.statut <> 'attente' then
    raise exception 'salon_demarre';
  end if;
  if (select count(*) from public.room_players where room_id = v_salon.id) >= 10 then
    raise exception 'salon_complet';
  end if;

  perform public.entrer_dans_salon(v_salon.id);
  return v_salon.id;
end;
$$;

-- Quitter la salle d'attente.
create function public.quitter_salon(p_room uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null then
    perform public.retirer_du_salon(p_room, (select auth.uid()));
  end if;
end;
$$;

-- « On démarre ? » : n'importe quel membre peut le demander ; la base n'accepte que si c'est
-- l'heure, et une seule fois. Renvoie vrai si la partie est (ou était déjà) démarrée.
--   - 10 joueurs : départ ;
--   - salon public : délai de 20 s écoulé et au moins 2 joueurs ;
--   - salon privé : demande du créateur et au moins 2 joueurs.
create function public.lancer_salon(p_room uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_salon public.rooms;
  v_nombre integer;
begin
  select * into v_salon from public.rooms where id = p_room for update;
  if not found or not public.est_membre_salon(p_room) then
    raise exception 'salon_introuvable';
  end if;
  if v_salon.statut <> 'attente' then
    return v_salon.statut = 'en_cours';
  end if;

  select count(*) into v_nombre from public.room_players where room_id = p_room;

  if v_nombre >= 10
    or (not v_salon.prive and v_nombre >= 2 and now() >= v_salon.depart_prevu_le)
    or (v_salon.prive and v_user = v_salon.createur and v_nombre >= 2)
  then
    update public.rooms
    set statut = 'en_cours', demarre_le = now(), depart_prevu_le = null
    where id = p_room;
    return true;
  end if;

  return false;
end;
$$;

-- État complet d'un salon pour l'écran d'attente, avec l'heure du serveur (pour caler le
-- compte à rebours du téléphone). Null si on n'est pas (ou plus) membre du salon.
create function public.etat_salon(p_room uuid)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id,
    'code', r.code,
    'prive', r.prive,
    'theme', r.theme,
    'duree_ecoute_s', r.duree_ecoute_s,
    'nombre_manches', r.nombre_manches,
    'createur', r.createur,
    'statut', r.statut,
    'depart_prevu_le', r.depart_prevu_le,
    'demarre_le', r.demarre_le,
    'maintenant', now(),
    'joueurs', coalesce((
      select jsonb_agg(
        jsonb_build_object('user_id', p.user_id, 'pseudo', p.pseudo, 'avatar', p.avatar)
        order by p.rejoint_le, p.user_id
      )
      from public.room_players p
      where p.room_id = r.id
    ), '[]'::jsonb)
  )
  from public.rooms r
  where r.id = p_room;
$$;

-- ---------------------------------------------------------------------------------------------
-- Qui peut appeler quoi
-- ---------------------------------------------------------------------------------------------

revoke execute on function
  public.est_membre_salon(uuid),
  public.membre_du_canal(text),
  public.annoncer_changement_salon(),
  public.theme_jouable(text),
  public.code_salon_libre(),
  public.retirer_du_salon(uuid, uuid),
  public.quitter_autres_salons(uuid, uuid),
  public.entrer_dans_salon(uuid),
  public.rejoindre_partie_rapide(text),
  public.creer_salon_prive(text),
  public.rejoindre_salon(text),
  public.quitter_salon(uuid),
  public.lancer_salon(uuid),
  public.etat_salon(uuid)
from public, anon, authenticated;

-- Utilisées par les règles de lecture (RLS) : il faut pouvoir les exécuter.
grant execute on function public.est_membre_salon(uuid), public.membre_du_canal(text) to authenticated;

-- Les actions du joueur.
grant execute on function
  public.rejoindre_partie_rapide(text),
  public.creer_salon_prive(text),
  public.rejoindre_salon(text),
  public.quitter_salon(uuid),
  public.lancer_salon(uuid),
  public.etat_salon(uuid)
to authenticated;
