-- Étape 3.6 : robustesse des salons.
--
-- 1. Joueurs fantômes : un téléphone fermé sans « Quitter » (app tuée, batterie vide) restait dans
--    la salle d'attente, et une partie rapide pouvait démarrer avec lui. Désormais, chaque téléphone
--    en attente donne signe de vie (`signaler_presence`, toutes les 15 s). Sans nouvelles depuis
--    60 s (salon public) ou 10 min (salon privé : le temps d'aller partager le code), le joueur est
--    retiré de la salle d'attente.
-- 2. Nettoyage automatique, chaque minute (pg_cron) : joueurs absents retirés, parties finies que
--    personne n'a clôturées marquées « terminée », départs ratés marqués « abandonnée ».
-- 3. Reprise : un joueur qui quitte (ou perd) une partie en cours reste dans le salon, garde ses
--    points, et peut la reprendre depuis l'onglet En ligne (`ma_partie_en_cours`).
--
-- Valeurs recopiées de packages/shared/src/salon.ts (toute modification se fait aux deux endroits) :
--   SALON.absenceMaxPubliqueS = 60, SALON.absenceMaxPriveeS = 600, DUREE_REVELATION_S = 5.

alter table public.room_players add column vu_le timestamptz not null default now();

-- ---------------------------------------------------------------------------------------------
-- Fonctions internes
-- ---------------------------------------------------------------------------------------------

-- Retire des salles d'attente (d'un thème, ou de toutes) les joueurs sans nouvelles.
create function public.retirer_absents(p_theme text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_absent record;
begin
  for v_absent in
    select p.room_id, p.user_id
    from public.room_players p
    join public.rooms r on r.id = p.room_id
    where r.statut = 'attente'
      and (p_theme is null or r.theme = p_theme)
      and p.vu_le < now() - case when r.prive then interval '600 seconds' else interval '60 seconds' end
  loop
    perform public.retirer_du_salon(v_absent.room_id, v_absent.user_id);
  end loop;
end;
$$;

-- Ménage de la minute (appelé par pg_cron).
create function public.nettoyer_salons()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.retirer_absents(null);

  -- Parties finies (dernière révélation passée) que personne n'a clôturées.
  update public.rooms r
  set statut = 'terminee'
  where r.statut = 'en_cours'
    and now() >= (select max(m.fin_ecoute_le) from public.room_rounds m where m.room_id = r.id) + interval '5 seconds';

  -- Partie « démarrée » sans aucune manche (ne devrait pas arriver) : abandonnée.
  update public.rooms r
  set statut = 'abandonnee'
  where r.statut = 'en_cours'
    and r.demarre_le < now() - interval '1 minute'
    and not exists (select 1 from public.room_rounds m where m.room_id = r.id);
end;
$$;

-- Entrée dans un salon : on y est vu « maintenant » (y compris en y revenant).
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
  on conflict (room_id, user_id) do update set vu_le = now();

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

-- Partie rapide : avant de choisir un salon, on retire les fantômes des salons de ce thème.
create or replace function public.rejoindre_partie_rapide(p_theme text)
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
  perform public.retirer_absents(p_theme);

  -- Déjà dans un salon public de ce thème (double appui) : on y reste.
  select r.id into v_room
  from public.rooms r
  join public.room_players p on p.room_id = r.id and p.user_id = v_user
  where r.statut = 'attente' and not r.prive and r.theme = p_theme;
  if found then
    update public.room_players set vu_le = now() where room_id = v_room and user_id = v_user;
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

-- ---------------------------------------------------------------------------------------------
-- Fonctions appelées par les téléphones
-- ---------------------------------------------------------------------------------------------

-- « Je suis toujours là » (salle d'attente). Renvoie faux si on n'est plus dans le salon.
create function public.signaler_presence(p_room uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.room_players set vu_le = now()
  where room_id = p_room and user_id = (select auth.uid());
  return found;
end;
$$;

-- Mon salon en cours (salle d'attente, ou partie pas encore finie), pour le reprendre. Null sinon.
create function public.ma_partie_en_cours()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', r.id, 'code', r.code, 'theme', r.theme, 'statut', r.statut)
  from public.rooms r
  join public.room_players p on p.room_id = r.id and p.user_id = (select auth.uid())
  where r.statut = 'attente'
    or (r.statut = 'en_cours'
      and now() < (select max(m.fin_ecoute_le) from public.room_rounds m where m.room_id = r.id) + interval '5 seconds')
  order by coalesce(r.demarre_le, r.cree_le) desc
  limit 1;
$$;

-- ---------------------------------------------------------------------------------------------
-- Qui peut appeler quoi
-- ---------------------------------------------------------------------------------------------

revoke execute on function
  public.retirer_absents(text),
  public.nettoyer_salons(),
  public.signaler_presence(uuid),
  public.ma_partie_en_cours()
from public, anon, authenticated;

grant execute on function
  public.signaler_presence(uuid),
  public.ma_partie_en_cours()
to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Ménage automatique chaque minute (pg_cron, inclus dans le plan gratuit)
-- ---------------------------------------------------------------------------------------------

create extension if not exists pg_cron;

select cron.schedule('nettoyer-salons', '* * * * *', 'select public.nettoyer_salons()');
