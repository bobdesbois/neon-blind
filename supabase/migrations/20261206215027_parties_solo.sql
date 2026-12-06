-- Étape 2.3 : enregistrement des parties Solo (pour « Mes stats », cahier des charges §4.1 et §7).
-- Les parties Solo ne comptent JAMAIS dans les classements.
--
-- Le téléphone n'écrit pas directement dans ces tables : il appelle la fonction enregistrer_partie_solo,
-- qui recalcule le score et les totaux, et refuse les manches impossibles.
-- Barème repris de packages/shared/src/regles.ts (POINTS, DUREE_ECOUTE_S, NOMBRE_MANCHES) :
-- titre juste 500 à 1000 points, artiste juste 250 à 500, écoute de 5 à 30 s, 1 à 20 manches.

create table public.solo_games (
  -- Identifiant créé par le téléphone : une partie renvoyée deux fois n'est enregistrée qu'une fois.
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  theme text not null,
  duree_ecoute_s smallint not null,
  nombre_manches smallint not null,
  -- Totaux calculés par la base à partir des manches.
  score integer not null,
  titres_trouves smallint not null,
  artistes_trouves smallint not null,
  -- Temps moyen des titres justes (null si aucun).
  temps_moyen_titre_ms integer,
  -- Fin de la partie (heure du téléphone) et arrivée dans la base (heure du serveur).
  jouee_le timestamptz not null,
  recue_le timestamptz not null default now(),

  constraint theme_connu check (
    theme ~ '^(tous-styles|films|dessins-animes|decennie-(19|20)[0-9]0|style-[a-z]+(-[a-z]+)*)$'
  ),
  constraint duree_ecoute check (duree_ecoute_s between 5 and 30),
  constraint nombre_manches check (nombre_manches between 1 and 20),
  constraint score_positif check (score >= 0),
  constraint totaux check (
    titres_trouves between 0 and nombre_manches and artistes_trouves between 0 and nombre_manches
  ),
  constraint temps_moyen check (temps_moyen_titre_ms between 0 and duree_ecoute_s * 1000)
);

comment on table public.solo_games is 'Parties Solo terminées (stats personnelles, jamais les classements).';

create index solo_games_joueur_date on public.solo_games (user_id, jouee_le desc);

create table public.solo_rounds (
  game_id uuid not null references public.solo_games (id) on delete cascade,
  numero smallint not null,
  deezer_id bigint not null,
  -- null : pas de réponse (temps écoulé).
  titre_juste boolean,
  temps_titre_ms integer,
  points_titre smallint not null,
  artiste_juste boolean,
  temps_artiste_ms integer,
  points_artiste smallint not null,

  primary key (game_id, numero),
  constraint numero check (numero between 1 and 20),
  constraint deezer_id check (deezer_id > 0),
  -- Un temps si et seulement si une réponse.
  constraint temps_titre check ((titre_juste is null) = (temps_titre_ms is null)),
  constraint temps_artiste check ((artiste_juste is null) = (temps_artiste_ms is null)),
  constraint temps_bornes check (temps_titre_ms between 0 and 30000 and temps_artiste_ms between 0 and 30000),
  -- L'artiste ne se demande qu'après une réponse au titre, donc plus tard.
  constraint artiste_apres_titre check (
    artiste_juste is null or (titre_juste is not null and temps_artiste_ms >= temps_titre_ms)
  ),
  -- Points : 0 si faux ou sans réponse ; sinon dans les bornes du barème.
  constraint points_titre check (
    case when titre_juste then points_titre between 500 and 1000 else points_titre = 0 end
  ),
  constraint points_artiste check (
    case when artiste_juste then points_artiste between 250 and 500 else points_artiste = 0 end
  )
);

comment on table public.solo_rounds is 'Détail des manches des parties Solo.';

-- Sécurité : chacun ne lit que ses parties ; aucune écriture directe depuis l'app.
alter table public.solo_games enable row level security;
alter table public.solo_rounds enable row level security;

create policy "Lire ses parties solo" on public.solo_games
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Lire les manches de ses parties solo" on public.solo_rounds
  for select to authenticated
  using (exists (
    select 1 from public.solo_games g where g.id = game_id and g.user_id = (select auth.uid())
  ));

revoke all on public.solo_games from anon, authenticated;
revoke all on public.solo_rounds from anon, authenticated;
grant select on public.solo_games to authenticated;
grant select on public.solo_rounds to authenticated;

-- Enregistre une partie Solo terminée, envoyée par le téléphone (format : packages/shared/src/enregistrement.ts).
-- Renvoyer la même partie (même id) ne fait rien : l'envoi peut être retenté sans risque de doublon.
create function public.enregistrer_partie_solo(partie jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_joueur uuid := auth.uid();
  v_id uuid := (partie ->> 'id')::uuid;
  v_duree smallint := (partie ->> 'duree_ecoute_s')::smallint;
  v_jouee_le timestamptz := (partie ->> 'jouee_le')::timestamptz;
  v_nombre integer := jsonb_array_length(partie -> 'manches');
begin
  if v_joueur is null then
    raise exception 'Pas connecté' using errcode = '28000';
  end if;
  if v_nombre < 1 or v_nombre > 20 then
    raise exception 'Nombre de manches impossible : %', v_nombre using errcode = '22023';
  end if;
  -- Heure de fin plausible : pas dans le futur, et pas plus vieille que 30 jours (envoi différé).
  if v_jouee_le > now() + interval '5 minutes' or v_jouee_le < now() - interval '30 days' then
    raise exception 'Date de partie impossible' using errcode = '22023';
  end if;

  -- Déjà enregistrée (envoi retenté) : rien à faire.
  if exists (select 1 from public.solo_games where id = v_id) then
    return;
  end if;

  -- La partie d'abord (totaux provisoires), puis ses manches (contrôlées une à une par la table)...
  insert into public.solo_games (
    id, user_id, theme, duree_ecoute_s, nombre_manches, score, titres_trouves, artistes_trouves, jouee_le
  ) values (v_id, v_joueur, partie ->> 'theme', v_duree, v_nombre, 0, 0, 0, v_jouee_le);

  insert into public.solo_rounds (
    game_id, numero, deezer_id,
    titre_juste, temps_titre_ms, points_titre,
    artiste_juste, temps_artiste_ms, points_artiste
  )
  select
    v_id, m.numero, m.deezer_id,
    m.titre_juste, m.temps_titre_ms, m.points_titre,
    m.artiste_juste, m.temps_artiste_ms, m.points_artiste
  from jsonb_to_recordset(partie -> 'manches') as m (
    numero smallint, deezer_id bigint,
    titre_juste boolean, temps_titre_ms integer, points_titre smallint,
    artiste_juste boolean, temps_artiste_ms integer, points_artiste smallint
  );

  -- Les manches doivent être numérotées 1, 2, 3… sans trou, et les temps tenir dans la durée d'écoute.
  if (select max(numero) from public.solo_rounds where game_id = v_id) <> v_nombre then
    raise exception 'Manches mal numérotées' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.solo_rounds
    where game_id = v_id
      and (temps_titre_ms > v_duree * 1000 or temps_artiste_ms > v_duree * 1000)
  ) then
    raise exception 'Temps de réponse plus long que la durée d''écoute' using errcode = '22023';
  end if;

  -- ... puis les totaux, calculés par la base (jamais repris du téléphone).
  update public.solo_games g set
    score = t.score,
    titres_trouves = t.titres,
    artistes_trouves = t.artistes,
    temps_moyen_titre_ms = t.temps_moyen
  from (
    select
      sum(points_titre + points_artiste)::integer as score,
      count(*) filter (where titre_juste)::smallint as titres,
      count(*) filter (where artiste_juste)::smallint as artistes,
      round(avg(temps_titre_ms) filter (where titre_juste))::integer as temps_moyen
    from public.solo_rounds
    where game_id = v_id
  ) t
  where g.id = v_id;
end;
$$;

revoke execute on function public.enregistrer_partie_solo(jsonb) from public, anon;
grant execute on function public.enregistrer_partie_solo(jsonb) to authenticated;
