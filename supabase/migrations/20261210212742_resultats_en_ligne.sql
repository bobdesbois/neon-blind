-- Étape 3.5 : résultats d'une partie en ligne, podium et revanche.
--
-- 1. La révélation passe de 8 s à 5 s (décision du 10/12/2026) : horaire des manches et fin de partie.
-- 2. Classement : à égalité de points, le plus petit cumul des temps de réponse justes (titres et
--    artistes) passe devant (cahier des charges §3). Rang partagé en cas d'égalité parfaite.
-- 3. `resultats_salon` : classement final avec quelques chiffres par joueur, et le relevé de MES
--    manches (morceau + mes réponses), une fois la dernière écoute finie.
-- 4. Revanche : « Rejouer » crée un nouveau salon aux mêmes réglages (privé ou public) et le note
--    dans l'ancien ; les joueurs suivants qui appuient sur « Rejouer » le rejoignent.
--
-- Valeurs recopiées de packages/shared (toute modification se fait aux deux endroits) :
--   DUREE_REVELATION_S = 5, `classerJoueurs` (salon.ts), SALON.joueursMax = 10.

-- ---------------------------------------------------------------------------------------------
-- Revanche : lien de l'ancien salon vers le nouveau
-- ---------------------------------------------------------------------------------------------

alter table public.rooms
  add column revanche uuid references public.rooms (id) on delete set null,
  -- Qui l'a proposée (son pseudo est dans room_players de l'ancien salon).
  add column revanche_par uuid references auth.users (id) on delete set null;

-- ---------------------------------------------------------------------------------------------
-- 1. Révélation de 5 s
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
  -- Une manche = écoute + 5 s de révélation.
  v_pas := make_interval(secs => v_salon.duree_ecoute_s + 5);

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

create or replace function public.terminer_salon(p_room uuid)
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
    and now() >= (select max(fin_ecoute_le) from public.room_rounds where room_id = p_room) + interval '5 seconds'
  then
    update public.rooms set statut = 'terminee' where id = p_room;
    return true;
  end if;
  return v_salon.statut = 'terminee';
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 2. Classement (interne) : score cumulé jusqu'à la manche p_numero, égalités départagées
-- ---------------------------------------------------------------------------------------------

create function public.classement_salon(p_room uuid, p_numero integer)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(c) - 'ordre' order by c.ordre), '[]'::jsonb)
  from (
    select
      s.*,
      rank() over (order by s.score desc, s.temps_justes_ms)::integer as rang,
      row_number() over (order by s.score desc, s.temps_justes_ms, s.pseudo, s.user_id) as ordre
    from (
      select
        p.user_id,
        p.pseudo,
        p.avatar,
        coalesce(sum(a.points_titre + a.points_artiste), 0)::integer as score,
        coalesce(sum(a.points_titre + a.points_artiste) filter (where a.numero = p_numero), 0)::integer
          as points_manche,
        (count(*) filter (where a.titre_juste))::integer as titres_trouves,
        (count(*) filter (where a.artiste_juste))::integer as artistes_trouves,
        (coalesce(sum(a.temps_titre_ms) filter (where a.titre_juste), 0)
          + coalesce(sum(a.temps_artiste_ms) filter (where a.artiste_juste), 0))::integer as temps_justes_ms
      from public.room_players p
      left join public.room_answers a
        on a.room_id = p.room_id and a.user_id = p.user_id and a.numero <= p_numero
      where p.room_id = p_room
      group by p.user_id, p.pseudo, p.avatar
    ) s
  ) c;
$$;

-- La révélation utilise ce même classement.
create or replace function public.revelation_manche(p_room uuid, p_numero integer)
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
    'classement', public.classement_salon(p_room, p_numero)
  );
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Résultats de la partie (une fois la dernière écoute finie)
-- ---------------------------------------------------------------------------------------------

create function public.resultats_salon(p_room uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_fin timestamptz;
begin
  if not public.est_membre_salon(p_room) then
    raise exception 'salon_introuvable';
  end if;
  select max(fin_ecoute_le) into v_fin from public.room_rounds where room_id = p_room;
  if v_fin is null or clock_timestamp() < v_fin then
    raise exception 'trop_tot';
  end if;

  return jsonb_build_object(
    'classement', public.classement_salon(p_room, 20),
    'manches', (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'numero', r.numero,
          'deezer_id', t.deezer_id,
          'titre', t.titre,
          'artiste', t.artiste,
          'annee', t.annee,
          'titre_choix', a.titre_choix, 'titre_juste', a.titre_juste,
          'temps_titre_ms', a.temps_titre_ms, 'points_titre', a.points_titre,
          'artiste_choix', a.artiste_choix, 'artiste_juste', a.artiste_juste,
          'temps_artiste_ms', a.temps_artiste_ms, 'points_artiste', a.points_artiste
        )
        order by r.numero
      ), '[]'::jsonb)
      from public.room_rounds r
      join public.tracks t on t.deezer_id = r.deezer_id
      left join public.room_answers a on a.room_id = r.room_id and a.numero = r.numero and a.user_id = v_user
      where r.room_id = p_room
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4. Revanche
-- ---------------------------------------------------------------------------------------------

-- « Rejouer » après une partie : rejoint la revanche déjà proposée (si elle attend encore des
-- joueurs et n'est pas pleine), sinon en crée une, aux mêmes réglages, dont on devient le créateur.
-- Renvoie l'identifiant du salon de la revanche.
create function public.rejouer_salon(p_room uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_salon public.rooms;
  v_revanche public.rooms;
  v_room uuid;
begin
  if v_user is null then
    raise exception 'non_connecte';
  end if;
  if not public.est_membre_salon(p_room) then
    raise exception 'salon_introuvable';
  end if;
  -- Fin de partie pas encore enregistrée (personne n'a encore appelé terminer_salon) : on le fait.
  perform public.terminer_salon(p_room);

  -- Verrou sur l'ancien salon : deux « Rejouer » simultanés passent l'un après l'autre.
  select * into v_salon from public.rooms where id = p_room for update;
  if v_salon.statut <> 'terminee' then
    raise exception 'partie_pas_finie';
  end if;

  if v_salon.revanche is not null then
    select * into v_revanche from public.rooms where id = v_salon.revanche for update;
    if found then
      -- Déjà dedans (double appui) : on y retourne.
      if exists (select 1 from public.room_players where room_id = v_revanche.id and user_id = v_user) then
        return v_revanche.id;
      end if;
      if v_revanche.statut = 'attente'
        and (select count(*) from public.room_players where room_id = v_revanche.id) < 10
      then
        perform public.entrer_dans_salon(v_revanche.id);
        return v_revanche.id;
      end if;
    end if;
  end if;

  -- Pas de revanche ouverte : on en crée une (elle remplace l'ancienne, partie sans nous ou pleine).
  if not public.theme_jouable(v_salon.theme) then
    raise exception 'theme_injouable';
  end if;
  insert into public.rooms (code, prive, theme, duree_ecoute_s, nombre_manches, createur)
  values (
    public.code_salon_libre(), v_salon.prive, v_salon.theme, v_salon.duree_ecoute_s, v_salon.nombre_manches, v_user
  )
  returning id into v_room;

  perform public.entrer_dans_salon(v_room);
  update public.rooms set revanche = v_room, revanche_par = v_user where id = p_room;
  return v_room;
end;
$$;

-- L'état du salon dit aussi si une revanche a été proposée, et par qui.
create or replace function public.etat_salon(p_room uuid)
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
    'revanche', r.revanche,
    'revanche_par', r.revanche_par,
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
  public.classement_salon(uuid, integer),
  public.resultats_salon(uuid),
  public.rejouer_salon(uuid)
from public, anon, authenticated;

grant execute on function
  public.resultats_salon(uuid),
  public.rejouer_salon(uuid)
to authenticated;
