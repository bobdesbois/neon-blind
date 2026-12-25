import { codeComplet, nettoyerCode } from './salon';

/**
 * Invitations dans un salon (cahier des charges §6), sans nom de domaine :
 *  - le message partagé contient un lien vers la page `apps/join`, hébergée sur GitHub Pages ;
 *  - cette page ouvre l'app sur l'adresse `neonblind://join/K7NX` (schéma déclaré dans app.json),
 *    qu'Expo Router conduit à l'écran `app/join/[code].tsx`.
 */
export const INVITATION = {
  /** Adresse de la page d'invitation (GitHub Pages du dépôt neon-blind). */
  page: 'https://bobdesbois.github.io/neon-blind/join/',
  /** Schéma d'adresse de l'app (`scheme` dans apps/mobile/app.json). */
  schemaApp: 'neonblind',
} as const;

/** Adresse qui ouvre l'app sur l'entrée dans un salon : `neonblind://join/K7NX`. */
export function lienApp(code: string): string {
  return `${INVITATION.schemaApp}://join/${code}`;
}

/**
 * Serveur de développement acceptable pour Expo Go : un PC du réseau local (« 192.168.1.172:8081 »,
 * 10.x.x.x, 172.16 à 31.x.x) ou un tunnel Expo (« …exp.direct »). Rien d'autre : un lien piégé ne
 * peut pas faire charger à Expo Go un projet venu d'ailleurs.
 */
function serveurExpoGoValable(serveur: string): boolean {
  const reseauLocal = /^(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}):\d{1,5}$/;
  const tunnelExpo = /^[a-z0-9-]+\.exp\.direct(:\d{1,5})?$/;
  return reseauLocal.test(serveur) || tunnelExpo.test(serveur);
}

/**
 * Serveur de développement tiré de l'adresse Expo Go du projet
 * (`exp://192.168.1.172:8081/--/join/K7NX` → `192.168.1.172:8081`), ou undefined.
 */
export function serveurExpoGo(adresseExpoGo: string): string | undefined {
  const serveur = /^exps?:\/\/([^/]+)\/--\//.exec(adresseExpoGo)?.[1];
  return serveur && serveurExpoGoValable(serveur) ? serveur : undefined;
}

/**
 * Lien à partager : `https://…/join/?code=K7NX`.
 * Pendant le développement seulement, on y ajoute le serveur du projet ouvert dans Expo Go
 * (`&dev=192.168.1.172:8081`) : Expo Go ne connaît pas l'adresse `neonblind://`.
 * Le lien ne contient que des caractères simples (pas de `%`) : WhatsApp & co le rendent cliquable.
 */
export function lienInvitation(code: string, serveurDev?: string): string {
  const base = `${INVITATION.page}?code=${code}`;
  return serveurDev ? `${base}&dev=${serveurDev}` : base;
}

/**
 * Ce que la page d'invitation tire de son adresse (`?code=…&dev=…`) : le code du salon et
 * l'adresse qui ouvre l'app, ou null si le lien est incomplet.
 */
export function lireInvitation(
  codeRecu: string | null,
  serveurDevRecu: string | null,
): { code: string; lienApp: string } | null {
  const code = nettoyerCode(codeRecu ?? '');
  if (!codeComplet(code)) return null;
  const lien =
    serveurDevRecu && serveurExpoGoValable(serveurDevRecu) ? `exp://${serveurDevRecu}/--/join/${code}` : lienApp(code);
  return { code, lienApp: lien };
}
