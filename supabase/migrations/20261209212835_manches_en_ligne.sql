-- Étape 3.3 : les manches synchronisées d'une partie en ligne.
--
-- Au lancement d'un salon, la base tire les morceaux, prépare les 4 choix de titre de chaque
-- manche et fixe d'un coup l'heure de départ de chaque manche sur SON horloge :
--   départ de la manche n = lancement + 5 s + (n − 1) × (durée d'écoute + 8 s de révélation).
-- Tous les téléphones suivent ce même horaire.
--
-- Anti-triche : la table des manches est illisible par les téléphones (elle contient le numéro
-- Deezer, qui donne la réponse). Ils reçoivent l'horaire, et les choix d'une manche 10 s avant
-- son départ seulement. L'extrait audio passe par l'Edge Function « extrait » (clé secrète),
-- qui seule peut appeler `deezer_id_pour_extrait`.
--
-- Valeurs recopiées de packages/shared (toute modification se fait aux deux endroits) :
--   PARTIE_EN_LIGNE.preparationS = 5, PARTIE_EN_LIGNE.prechargementS = 10, DUREE_REVELATION_S = 8,
--   NOMBRE_CHOIX = 4 ; choix tirés comme `creerManche` (titres différents du même thème).

create table public.room_rounds (
  room_id uuid not null references public.rooms (id) on delete cascade,
  numero smallint not null check (numero between 1 and 20),
  deezer_id bigint not null references public.tracks (deezer_id),
  -- Les 4 choix de titre, mélangés (dont le bon).
  choix_titres text[] not null check (cardinality(choix_titres) = 4),
  debut_le timestamptz not null,
  fin_ecoute_le timestamptz not null check (fin_ecoute_le > debut_le),
  primary key (room_id, numero)
);

-- Illisible par les téléphones : RLS sans aucune politique, aucun droit.
alter table public.room_rounds enable row level security;
revoke all on table public.room_rounds from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Lancement : tirage des manches et horaire
-- ---------------------------------------------------------------------------------------------

create function public.demarrer_salon(p_room uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_salon public.rooms;
  v_premiere timestamptz := now() + interval '5 seconds';
  v_pas interval;
  v_morceau record;
  v_numero integer := 0;
begin
  select * into v_salon from public.rooms where id = p_room for update;
  if not found or v_salon.statut <> 'attente' then
    return;
  end if;
  v_pas := make_interval(secs => v_salon.duree_ecoute_s + 8);

  for v_morceau in
    select m.deezer_id, m.titre
    from public.morceaux_du_theme(v_salon.theme) m
    order by random()
    limit v_salon.nombre_manches
  loop
    v_numero := v_numero + 1;
    insert into public.room_rounds (room_id, numero, deezer_id, choix_titres, debut_le, fin_ecoute_le)
    values (
      p_room,
      v_numero,
      v_morceau.deezer_id,
      -- Le bon titre + 3 autres titres (différents) du même thème, le tout mélangé.
      (
        select array_agg(c.titre order by random())
        from (
          select v_morceau.titre as titre
          union all
          (
            select a.titre
            from (
              select distinct on (lower(trim(m.titre))) m.titre
              from public.morceaux_du_theme(v_salon.theme) m
              where lower(trim(m.titre)) <> lower(trim(v_morceau.titre))
            ) a
            order by random()
            limit 3
          )
        ) c
      ),
      v_premiere + (v_numero - 1) * v_pas,
      v_premiere + (v_numero - 1) * v_pas + make_interval(secs => v_salon.duree_ecoute_s)
    );
  end loop;

  update public.rooms
  set statut = 'en_cours', demarre_le = now(), depart_prevu_le = null
  where id = p_room;
end;
$$;

-- Les deux endroits qui démarrent une partie passent désormais par demarrer_salon.

create or replace function public.entrer_dans_salon(p_room uuid)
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
    perform public.demarrer_salon(p_room);
  else
    update public.rooms
    set depart_prevu_le = now() + interval '20 seconds'
    where id = p_room and not prive;
  end if;
end;
$$;

create or replace function public.lancer_salon(p_room uuid)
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
    return v_salon.statut in ('en_cours', 'terminee');
  end if;

  select count(*) into v_nombre from public.room_players where room_id = p_room;

  if v_nombre >= 10
    or (not v_salon.prive and v_nombre >= 2 and now() >= v_salon.depart_prevu_le)
    or (v_salon.prive and v_user = v_salon.createur and v_nombre >= 2)
  then
    perform public.demarrer_salon(p_room);
    return true;
  end if;

  return false;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Ce que les téléphones peuvent lire et demander
-- ---------------------------------------------------------------------------------------------

-- Heure du serveur, au plus juste (pour régler l'horloge du téléphone).
create function public.heure_serveur()
returns timestamptz
language sql
volatile
set search_path = ''
as $$
  select clock_timestamp();
$$;

-- Horaire de toutes les manches ; les 4 choix d'une manche seulement 10 s avant son départ.
create function public.manches_salon(p_room uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_maintenant timestamptz := clock_timestamp();
begin
  if not public.est_membre_salon(p_room) then
    raise exception 'salon_introuvable';
  end if;

  return jsonb_build_object(
    'maintenant', v_maintenant,
    'manches', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'numero', r.numero,
          'debut_le', r.debut_le,
          'fin_ecoute_le', r.fin_ecoute_le,
          'choix_titres', case
            when v_maintenant >= r.debut_le - interval '10 seconds' then to_jsonb(r.choix_titres)
          end
        )
        order by r.numero
      )
      from public.room_rounds r
      where r.room_id = p_room
    ), '[]'::jsonb)
  );
end;
$$;

-- Fin de partie : n'importe quel membre peut le demander, accepté une fois la dernière
-- révélation passée. Renvoie vrai si la partie est terminée.
create function public.terminer_salon(p_room uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_salon public.rooms;
begin
  select * into v_salon from public.rooms where id = p_room for update;
  if not found or not public.est_membre_salon(p_room) then
    raise exception 'salon_introuvable';
  end if;
  if v_salon.statut = 'en_cours'
    and now() >= (select max(fin_ecoute_le) from public.room_rounds where room_id = p_room) + interval '8 seconds'
  then
    update public.rooms set statut = 'terminee' where id = p_room;
    return true;
  end if;
  return v_salon.statut = 'terminee';
end;
$$;

-- Numéro Deezer d'une manche, pour l'Edge Function « extrait » SEULEMENT (clé secrète) :
-- le joueur doit être membre du salon, et la manche disponible (de 10 s avant son départ
-- jusqu'à la fin de l'écoute).
create function public.deezer_id_pour_extrait(p_user uuid, p_room uuid, p_numero integer)
returns bigint
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_manche public.room_rounds;
  v_maintenant timestamptz := clock_timestamp();
begin
  if not exists (select 1 from public.room_players where room_id = p_room and user_id = p_user) then
    raise exception 'salon_introuvable';
  end if;
  select * into v_manche from public.room_rounds where room_id = p_room and numero = p_numero;
  if not found then
    raise exception 'manche_introuvable';
  end if;
  if v_maintenant < v_manche.debut_le - interval '10 seconds' then
    raise exception 'trop_tot';
  end if;
  if v_maintenant > v_manche.fin_ecoute_le then
    raise exception 'trop_tard';
  end if;
  return v_manche.deezer_id;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Qui peut appeler quoi
-- ---------------------------------------------------------------------------------------------

revoke execute on function
  public.demarrer_salon(uuid),
  public.heure_serveur(),
  public.manches_salon(uuid),
  public.terminer_salon(uuid),
  public.deezer_id_pour_extrait(uuid, uuid, integer)
from public, anon, authenticated;

grant execute on function
  public.heure_serveur(),
  public.manches_salon(uuid),
  public.terminer_salon(uuid)
to authenticated;

-- Réservée à l'Edge Function (rôle service_role, clé secrète).
grant execute on function public.deezer_id_pour_extrait(uuid, uuid, integer) to service_role;
