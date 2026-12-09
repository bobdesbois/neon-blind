-- Étape 3.2 (suite) : le créateur d'un salon privé choisit la durée d'écoute et le nombre de manches.
-- Les parties rapides (salons publics) gardent les réglages par défaut (15 s, 10 manches), pour que
-- tous les joueurs d'un même thème se retrouvent ensemble.
-- Règles recopiées de packages/shared/src/regles.ts : DUREE_ECOUTE_S (5 à 30 par pas de 5),
-- NOMBRE_MANCHES (5, 10, 15 ou 20), et pas plus de manches que de morceaux dans le thème.

drop function public.creer_salon_prive(text);

create function public.creer_salon_prive(p_theme text, p_duree_ecoute_s integer, p_nombre_manches integer)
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
  if p_duree_ecoute_s is null or p_duree_ecoute_s not between 5 and 30 or p_duree_ecoute_s % 5 <> 0
    or p_nombre_manches is null or p_nombre_manches not in (5, 10, 15, 20)
    or p_nombre_manches > (select count(*) from public.morceaux_du_theme(p_theme))
  then
    raise exception 'reglages_invalides';
  end if;

  insert into public.rooms (code, prive, theme, duree_ecoute_s, nombre_manches, createur)
  values (public.code_salon_libre(), true, p_theme, p_duree_ecoute_s, p_nombre_manches, v_user)
  returning id into v_room;

  perform public.entrer_dans_salon(v_room);
  return v_room;
end;
$$;

revoke execute on function public.creer_salon_prive(text, integer, integer) from public, anon, authenticated;
grant execute on function public.creer_salon_prive(text, integer, integer) to authenticated;
