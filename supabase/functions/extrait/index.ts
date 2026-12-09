/**
 * Edge Function « extrait » (étape 3.3) : donne l'adresse de l'extrait audio d'une manche en
 * ligne, sans jamais révéler le morceau.
 *
 * Demande : POST { salon: "<id>", manche: 3 }, avec la session du joueur (Authorization: Bearer …).
 * Réponse : { url: "https://…mp3?…" } (adresse temporaire de Deezer, qui ne contient pas le numéro
 * du morceau), ou { erreur: "trop_tot" | "salon_introuvable" | … }.
 *
 * 1. vérifie la session du joueur ;
 * 2. demande à la base le numéro Deezer de la manche (`deezer_id_pour_extrait` : membre du salon,
 *    et au bon moment) — fonction réservée à la clé secrète, que seule cette fonction possède ;
 * 3. demande l'extrait à Deezer et ne renvoie que son adresse (ni titre, ni pochette, ni numéro).
 *
 * La clé secrète est fournie par Supabase à la fonction (variables d'environnement) : elle n'est
 * jamais dans le projet ni sur les téléphones. Mise en ligne :
 *   npx supabase functions deploy extrait --use-api --no-verify-jwt
 * (« --no-verify-jwt » : la session est vérifiée ici même, à l'étape 1.)
 */

import { createClient } from 'npm:@supabase/supabase-js@2';

const ENTETES = {
  'Content-Type': 'application/json',
  // Pour la page TV (navigateur) plus tard.
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function reponse(statut: number, corps: Record<string, unknown>): Response {
  return new Response(JSON.stringify(corps), { status: statut, headers: ENTETES });
}

/** Clé secrète du projet : nouvelle forme (SUPABASE_SECRET_KEYS) ou ancienne (service_role). */
function cleSecrete(): string {
  const nouvelles = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (nouvelles) {
    try {
      const cles = JSON.parse(nouvelles) as Record<string, string>;
      const cle = cles['default'] ?? Object.values(cles)[0];
      if (cle) return cle;
    } catch {
      // On essaie l'ancienne forme.
    }
  }
  const ancienne = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!ancienne) throw new Error('Clé secrète introuvable');
  return ancienne;
}

const base = createClient(Deno.env.get('SUPABASE_URL')!, cleSecrete(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

Deno.serve(async (requete) => {
  if (requete.method === 'OPTIONS') return new Response('ok', { headers: ENTETES });
  if (requete.method !== 'POST') return reponse(405, { erreur: 'methode' });

  // 1. Qui demande ?
  const jeton = requete.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!jeton) return reponse(401, { erreur: 'non_connecte' });
  const { data: session, error: erreurSession } = await base.auth.getUser(jeton);
  if (erreurSession || !session.user) return reponse(401, { erreur: 'non_connecte' });

  let salon: unknown;
  let manche: unknown;
  try {
    ({ salon, manche } = (await requete.json()) as { salon?: unknown; manche?: unknown });
  } catch {
    return reponse(400, { erreur: 'demande_invalide' });
  }
  if (typeof salon !== 'string' || !Number.isInteger(manche)) return reponse(400, { erreur: 'demande_invalide' });

  // 2. Quel morceau ? (la base vérifie : membre du salon, et au bon moment)
  const { data: deezerId, error: erreurBase } = await base.rpc('deezer_id_pour_extrait', {
    p_user: session.user.id,
    p_room: salon,
    p_numero: manche,
  });
  if (erreurBase || typeof deezerId !== 'number') {
    return reponse(403, { erreur: erreurBase?.message ?? 'refuse' });
  }

  // 3. L'extrait, chez Deezer (adresse temporaire : jamais stockée).
  try {
    const deezer = await fetch(`https://api.deezer.com/track/${deezerId}`, { signal: AbortSignal.timeout(8000) });
    const morceau = (await deezer.json()) as { readable?: boolean; preview?: string };
    if (!deezer.ok || !morceau.readable || !morceau.preview) return reponse(502, { erreur: 'extrait_indisponible' });
    return reponse(200, { url: morceau.preview });
  } catch {
    return reponse(502, { erreur: 'deezer_injoignable' });
  }
});
