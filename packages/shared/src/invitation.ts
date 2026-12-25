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
  /** Identifiant Android d'Expo Go (utilisé pendant le développement). */
  paquetExpoGo: 'host.exp.exponent',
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
 * Serveur de développement tiré d'une adresse donnée par Expo Go, quelle que soit sa forme
 * (`192.168.1.172:8081`, `exp://192.168.1.172:8081/--/`, `exp://192.168.1.172:8081/--/join/K7NX`…),
 * ou undefined s'il n'y en a pas de valable.
 */
export function serveurExpoGo(adresse: string): string | undefined {
  const serveur = /^(?:[a-z][a-z0-9+.-]*:\/\/)?([^/?#]+)/i.exec(adresse.trim())?.[1];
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
 * Adresse « intent » de Chrome sur Android (`intent://…#Intent;scheme=exp;package=…;end`) : elle nomme
 * l'app à ouvrir, et c'est la forme que Chrome accepte le plus sûrement (une adresse `exp://` simple
 * n'y fait rien).
 */
function lienIntentAndroid(adresse: string, paquet: string): string {
  const [schema, reste] = adresse.split('://');
  return `intent://${reste}#Intent;scheme=${schema};package=${paquet};end`;
}

export type Invitation = {
  code: string;
  /** Adresse qui ouvre l'app (iPhone, et Android sans Chrome). */
  lienApp: string;
  /** Même adresse sous la forme que préfère Chrome sur Android. */
  lienAndroid: string;
  /** Serveur Expo Go visé pendant le développement (affiché sur la page), sinon null. */
  serveurDev: string | null;
};

/**
 * Ce que la page d'invitation tire de son adresse (`?code=…&dev=…`) : le code du salon et
 * les adresses qui ouvrent l'app, ou null si le lien est incomplet.
 */
export function lireInvitation(codeRecu: string | null, serveurDevRecu: string | null): Invitation | null {
  const code = nettoyerCode(codeRecu ?? '');
  if (!codeComplet(code)) return null;
  if (serveurDevRecu && serveurExpoGoValable(serveurDevRecu)) {
    // Le tunnel Expo passe par https : Expo Go l'ouvre avec « exps:// ».
    const schema = serveurDevRecu.includes('.exp.direct') ? 'exps' : 'exp';
    const lien = `${schema}://${serveurDevRecu}/--/join/${code}`;
    return { code, lienApp: lien, lienAndroid: lienIntentAndroid(lien, INVITATION.paquetExpoGo), serveurDev: serveurDevRecu };
  }
  // Vraie version de l'app : son identifiant Android sera fixé à la compilation (étape 5).
  return { code, lienApp: lienApp(code), lienAndroid: lienApp(code), serveurDev: null };
}
