-- Étape 2.4 : « Mes stats » (cahier des charges §7) — résumé des parties Solo du joueur connecté.
-- Lecture seule ; « security invoker » : la fonction s'exécute avec les droits du joueur,
-- donc la RLS s'applique (il ne peut lire que ses propres parties).

create function public.mes_stats_solo()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with parties as (
    select * from public.solo_games where user_id = (select auth.uid())
  ),
  manches as (
    select
      r.*,
      p.theme,
      -- Rang de chaque manche dans tout l'historique (pour les séries d'affilée, d'une partie à l'autre).
      row_number() over (order by p.jouee_le, p.id, r.numero) as rang
    from public.solo_rounds r
    join parties p on p.id = r.game_id
  ),
  -- Séries de titres trouvés d'affilée : manches justes consécutives = même « groupe ».
  series as (
    select count(*) as longueur
    from (
      select rang - row_number() over (order by rang) as groupe
      from manches
      where titre_juste
    ) justes
    group by groupe
  )
  select jsonb_build_object(
    'parties', (select count(*) from parties),
    'manches', (select count(*) from manches),
    'titres_trouves', (select count(*) from manches where titre_juste),
    'artistes_trouves', (select count(*) from manches where artiste_juste),
    'temps_moyen_titre_ms', (select round(avg(temps_titre_ms))::integer from manches where titre_juste),
    'premiere_partie', (select min(jouee_le) from parties),
    'plus_longue_serie', coalesce((select max(longueur) from series), 0),
    'meilleur_score', (
      select jsonb_build_object('score', score, 'theme', theme, 'jouee_le', jouee_le)
      from parties
      order by score desc, jouee_le
      limit 1
    ),
    'par_theme', coalesce((
      select jsonb_agg(t order by t.manches desc, t.theme)
      from (
        select
          theme,
          count(distinct game_id) as parties,
          count(*) as manches,
          count(*) filter (where titre_juste) as titres_trouves
        from manches
        group by theme
      ) t
    ), '[]'::jsonb),
    'dernieres_parties', coalesce((
      select jsonb_agg(d order by d.jouee_le desc)
      from (
        select id, theme, score, titres_trouves, nombre_manches, jouee_le
        from parties
        order by jouee_le desc
        limit 10
      ) d
    ), '[]'::jsonb)
  );
$$;

revoke execute on function public.mes_stats_solo() from public, anon;
grant execute on function public.mes_stats_solo() to authenticated;
