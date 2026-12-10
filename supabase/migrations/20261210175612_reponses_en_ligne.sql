-- Étape 3.4 : réponses validées par la base, points, révélation et classement provisoire.
--
-- Anti-triche : la bonne réponse reste dans la base. Le téléphone envoie son choix ; la base dit
-- juste ou faux et calcule les points. La réponse (titre, artiste, numéro Deezer pour la pochette)
-- et les réponses des autres ne sont données qu'à la révélation, une fois l'écoute finie.
--
-- Temps de réponse : celui du téléphone (depuis le vrai démarrage du son) est retenu, mais jamais
-- plus de 1 s plus rapide que celui mesuré par le serveur (depuis l'heure de départ de la manche).
-- Une réponse est acceptée jusqu'à 1,5 s après la fin de l'écoute (temps de trajet sur le réseau),
-- à condition que son temps tienne dans la durée d'écoute.
--
-- Valeurs recopiées de packages/shared (toute modification se fait aux deux endroits) :
--   POINTS (titre 500 + 500 × part restante, artiste 250 + 250 × part restante, arrondis),
--   PARTIE_EN_LIGNE.avanceMaxTelephoneMs = 1000, PARTIE_EN_LIGNE.delaiReseauMs = 1500,
--   `normaliser` (sans espaces autour, sans majuscules), `creerManche` (choix d'artiste).

-- ---------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------

-- Les 4 choix d'artiste, envoyés au joueur une fois qu'il a répondu au titre.
alter table public.room_rounds
  add column choix_artistes text[] check (choix_artistes is null or cardinality(choix_artistes) = 4);

create table public.room_answers (
  room_id uuid not null,
  numero smallint not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  titre_choix text not null,
  titre_juste boolean not null,
  temps_titre_ms integer not null check (temps_titre_ms between 0 and 30000),
  points_titre smallint not null,
  artiste_choix text,
  artiste_juste boolean,
  temps_artiste_ms integer check (temps_artiste_ms between 0 and 30000),
  points_artiste smallint not null default 0,
  repondu_le timestamptz not null default now(),
  primary key (room_id, numero, user_id),
  foreign key (room_id, numero) references public.room_rounds (room_id, numero) on delete cascade,
  constraint points_titre check (
    case when titre_juste then points_titre between 500 and 1000 else points_titre = 0 end
  ),
  constraint points_artiste check (
    case when artiste_juste then points_artiste between 250 and 500 else points_artiste = 0 end
  ),
  constraint artiste_complet check ((artiste_choix is null) = (artiste_juste is null)
    and (artiste_choix is null) = (temps_artiste_ms is null)),
  constraint artiste_apres_titre check (temps_artiste_ms is null or temps_artiste_ms >= temps_titre_ms)
);

-- Illisible directement (les réponses des autres trahiraient la bonne) : RLS sans politique.
alter table public.room_answers enable row level security;
revoke all on table public.room_answers from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Lancement : on prépare aussi les choix d'artiste
-- ---------------------------------------------------------------------------------------------

create or replace function public.demarrer_salon(p_room uuid)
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
    select m.deezer_id, m.titre, m.artiste
    from public.morceaux_du_theme(v_salon.theme) m
    order by random()
    limit v_salon.nombre_manches
  loop
    v_numero := v_numero + 1;
    insert into public.room_rounds (
      room_id, numero, deezer_id, choix_titres, choix_artistes, debut_le, fin_ecoute_le
    )
    values (
      p_room,
      v_numero,
      v_morceau.deezer_id,
      -- Le bon titre + 3 autres titres (différents) du même thème, le tout mélangé.
      (
        select array_agg(c.valeur order by random())
        from (
          select v_morceau.titre as valeur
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
      -- Pareil pour l'artiste.
      (
        select array_agg(c.valeur order by random())
        from (
          select v_morceau.artiste as valeur
          union all
          (
            select a.artiste
            from (
              select distinct on (lower(trim(m.artiste))) m.artiste
              from public.morceaux_du_theme(v_salon.theme) m
              where lower(trim(m.artiste)) <> lower(trim(v_morceau.artiste))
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

-- ---------------------------------------------------------------------------------------------
-- Fonctions internes
-- ---------------------------------------------------------------------------------------------

-- Temps de réponse retenu (voir en tête), ou null si l'écoute est finie (trop tard).
create function public.temps_reponse_retenu(p_manche public.room_rounds, p_temps_telephone_ms integer)
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_maintenant timestamptz := clock_timestamp();
  v_duree_ms integer := floor(extract(epoch from p_manche.fin_ecoute_le - p_manche.debut_le) * 1000);
  v_serveur_ms integer := floor(extract(epoch from v_maintenant - p_manche.debut_le) * 1000);
  v_temps integer;
begin
  if v_maintenant < p_manche.debut_le then
    raise exception 'trop_tot';
  end if;
  if v_maintenant > p_manche.fin_ecoute_le + interval '1500 milliseconds' then
    return null;
  end if;
  v_temps := greatest(0, least(v_serveur_ms, greatest(coalesce(p_temps_telephone_ms, v_serveur_ms), v_serveur_ms - 1000)));
  if v_temps >= v_duree_ms then
    return null;
  end if;
  return v_temps;
end;
$$;

-- Points d'une bonne réponse : base + bonus × part du temps restant, arrondis (comme points.ts).
create function public.points_rapidite(p_base integer, p_bonus integer, p_temps_ms integer, p_duree_ms integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select round(p_base + p_bonus * least(1, greatest(0, (p_duree_ms - p_temps_ms)::numeric / p_duree_ms)))::integer;
$$;

-- ---------------------------------------------------------------------------------------------
-- Fonctions appelées par les téléphones
-- ---------------------------------------------------------------------------------------------

-- Réponse au titre. Renvoie { juste, points, temps_ms, choix_artistes }.
-- Une seule réponse par manche : la redemander renvoie la même chose (double appui, réseau).
create function public.repondre_titre(p_room uuid, p_numero integer, p_choix text, p_temps_ms integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_manche public.room_rounds;
  v_reponse public.room_answers;
  v_titre text;
  v_duree_ms integer;
  v_temps integer;
  v_juste boolean;
begin
  if not public.est_membre_salon(p_room) then
    raise exception 'salon_introuvable';
  end if;
  select * into v_manche from public.room_rounds where room_id = p_room and numero = p_numero;
  if not found then
    raise exception 'manche_introuvable';
  end if;

  select * into v_reponse from public.room_answers
  where room_id = p_room and numero = p_numero and user_id = v_user;
  if not found then
    if p_choix is null or not (p_choix = any (v_manche.choix_titres)) then
      raise exception 'choix_invalide';
    end if;
    v_temps := public.temps_reponse_retenu(v_manche, p_temps_ms);
    if v_temps is null then
      raise exception 'trop_tard';
    end if;
    v_duree_ms := floor(extract(epoch from v_manche.fin_ecoute_le - v_manche.debut_le) * 1000);
    select titre into v_titre from public.tracks where deezer_id = v_manche.deezer_id;
    v_juste := lower(trim(p_choix)) = lower(trim(v_titre));

    insert into public.room_answers (room_id, numero, user_id, titre_choix, titre_juste, temps_titre_ms, points_titre)
    values (
      p_room, p_numero, v_user, p_choix, v_juste, v_temps,
      case when v_juste then public.points_rapidite(500, 500, v_temps, v_duree_ms) else 0 end
    )
    on conflict do nothing
    returning * into v_reponse;

    if v_reponse is null then -- réponse arrivée en même temps par un autre chemin
      select * into v_reponse from public.room_answers
      where room_id = p_room and numero = p_numero and user_id = v_user;
    end if;
  end if;

  return jsonb_build_object(
    'juste', v_reponse.titre_juste,
    'points', v_reponse.points_titre,
    'temps_ms', v_reponse.temps_titre_ms,
    'choix_artistes', to_jsonb(v_manche.choix_artistes)
  );
end;
$$;

-- Réponse à l'artiste, après celle au titre (juste ou fausse). Renvoie { juste, points, temps_ms }.
create function public.repondre_artiste(p_room uuid, p_numero integer, p_choix text, p_temps_ms integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_manche public.room_rounds;
  v_reponse public.room_answers;
  v_artiste text;
  v_duree_ms integer;
  v_temps integer;
  v_juste boolean;
begin
  if not public.est_membre_salon(p_room) then
    raise exception 'salon_introuvable';
  end if;
  select * into v_manche from public.room_rounds where room_id = p_room and numero = p_numero;
  if not found then
    raise exception 'manche_introuvable';
  end if;

  select * into v_reponse from public.room_answers
  where room_id = p_room and numero = p_numero and user_id = v_user
  for update;
  if not found then
    raise exception 'titre_d_abord';
  end if;

  if v_reponse.artiste_choix is null then
    if p_choix is null or not (p_choix = any (v_manche.choix_artistes)) then
      raise exception 'choix_invalide';
    end if;
    v_temps := public.temps_reponse_retenu(v_manche, p_temps_ms);
    if v_temps is null then
      raise exception 'trop_tard';
    end if;
    v_temps := greatest(v_temps, v_reponse.temps_titre_ms);
    v_duree_ms := floor(extract(epoch from v_manche.fin_ecoute_le - v_manche.debut_le) * 1000);
    select artiste into v_artiste from public.tracks where deezer_id = v_manche.deezer_id;
    v_juste := lower(trim(p_choix)) = lower(trim(v_artiste));

    update public.room_answers
    set artiste_choix = p_choix,
        artiste_juste = v_juste,
        temps_artiste_ms = v_temps,
        points_artiste = case when v_juste then public.points_rapidite(250, 250, v_temps, v_duree_ms) else 0 end
    where room_id = p_room and numero = p_numero and user_id = v_user
    returning * into v_reponse;
  end if;

  return jsonb_build_object(
    'juste', v_reponse.artiste_juste,
    'points', v_reponse.points_artiste,
    'temps_ms', v_reponse.temps_artiste_ms
  );
end;
$$;

-- Révélation d'une manche (seulement une fois l'écoute finie) : la réponse, ma réponse, et le
-- classement provisoire (score cumulé jusqu'à cette manche) de tous les joueurs du salon.
create function public.revelation_manche(p_room uuid, p_numero integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_manche public.room_rounds;
  v_morceau public.tracks;
begin
  if not public.est_membre_salon(p_room) then
    raise exception 'salon_introuvable';
  end if;
  select * into v_manche from public.room_rounds where room_id = p_room and numero = p_numero;
  if not found then
    raise exception 'manche_introuvable';
  end if;
  if clock_timestamp() < v_manche.fin_ecoute_le then
    raise exception 'trop_tot';
  end if;
  select * into v_morceau from public.tracks where deezer_id = v_manche.deezer_id;

  return jsonb_build_object(
    'numero', p_numero,
    'deezer_id', v_morceau.deezer_id,
    'titre', v_morceau.titre,
    'artiste', v_morceau.artiste,
    'annee', v_morceau.annee,
    'ma_reponse', (
      select jsonb_build_object(
        'titre_choix', a.titre_choix, 'titre_juste', a.titre_juste,
        'temps_titre_ms', a.temps_titre_ms, 'points_titre', a.points_titre,
        'artiste_choix', a.artiste_choix, 'artiste_juste', a.artiste_juste,
        'temps_artiste_ms', a.temps_artiste_ms, 'points_artiste', a.points_artiste
      )
      from public.room_answers a
      where a.room_id = p_room and a.numero = p_numero and a.user_id = v_user
    ),
    'classement', (
      select coalesce(jsonb_agg(c order by c.score desc, c.points_manche desc, c.pseudo), '[]'::jsonb)
      from (
        select
          p.user_id,
          p.pseudo,
          p.avatar,
          coalesce(sum(a.points_titre + a.points_artiste), 0)::integer as score,
          coalesce(sum(a.points_titre + a.points_artiste) filter (where a.numero = p_numero), 0)::integer
            as points_manche
        from public.room_players p
        left join public.room_answers a
          on a.room_id = p.room_id and a.user_id = p.user_id and a.numero <= p_numero
        where p.room_id = p_room
        group by p.user_id, p.pseudo, p.avatar
      ) c
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Qui peut appeler quoi
-- ---------------------------------------------------------------------------------------------

revoke execute on function
  public.temps_reponse_retenu(public.room_rounds, integer),
  public.points_rapidite(integer, integer, integer, integer),
  public.repondre_titre(uuid, integer, text, integer),
  public.repondre_artiste(uuid, integer, text, integer),
  public.revelation_manche(uuid, integer)
from public, anon, authenticated;

grant execute on function
  public.repondre_titre(uuid, integer, text, integer),
  public.repondre_artiste(uuid, integer, text, integer),
  public.revelation_manche(uuid, integer)
to authenticated;
