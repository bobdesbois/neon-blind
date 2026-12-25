import '@fontsource/oxanium/600.css';
import '@fontsource/oxanium/800.css';
import './styles.css';

import { couleurs, lireInvitation, textes } from '@neon-blind/shared';

/**
 * Page d'invitation (cahier des charges §6), ouverte depuis le lien partagé :
 * https://bobdesbois.github.io/neon-blind/join/?code=K7NX
 * Elle affiche le code du salon, un bouton qui ouvre l'app sur ce salon (neonblind://join/K7NX)
 * et, à défaut, la marche à suivre pour taper le code soi-même.
 * Tout le texte est posé avec textContent : rien de ce qui vient de l'adresse n'est lu comme du HTML.
 */

const t = textes.pageInvitation;

// Couleurs du code commun transmises au CSS (--rose, --cyan…), comme sur la page TV.
for (const [nom, valeur] of Object.entries(couleurs)) {
  document.documentElement.style.setProperty(`--${nom}`, valeur);
}

/** Crée un élément avec sa classe et, au besoin, son texte. */
function element<K extends keyof HTMLElementTagNameMap>(
  balise: K,
  classe: string,
  texte?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(balise);
  el.className = classe;
  if (texte !== undefined) el.textContent = texte;
  return el;
}

/** Copie le code dans le presse-papiers ; le bouton confirme pendant 2 s. */
async function copier(code: string, bouton: HTMLButtonElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(code);
    bouton.textContent = t.copie;
    setTimeout(() => {
      bouton.textContent = t.copier;
    }, 2000);
  } catch {
    // Presse-papiers refusé (vieux navigateur…) : le code reste affiché en grand, on peut le recopier.
  }
}

function afficher(racine: HTMLElement): void {
  const parametres = new URLSearchParams(window.location.search);
  const invitation = lireInvitation(parametres.get('code'), parametres.get('dev'));

  racine.append(element('div', 'halo halo-violet'), element('div', 'halo halo-rose'));
  racine.append(element('h1', 'titre', textes.nomApp));

  if (!invitation) {
    racine.append(element('p', 'texte', t.lienInvalide));
    return;
  }

  racine.append(element('p', 'invite', t.invite));

  const carte = element('section', 'carte');
  carte.append(element('p', 'libelle', t.code));
  const code = element('p', 'code', invitation.code);
  code.setAttribute('aria-label', `${t.code} : ${[...invitation.code].join(' ')}`);
  carte.append(code);
  racine.append(carte);

  // Un vrai lien, touché par le joueur : les navigateurs n'ouvrent une app que sur un geste de sa part.
  // Sur Android, Chrome n'ouvre une app que par une adresse « intent://… » qui la nomme.
  const ouvrir = element('a', 'bouton bouton-principal', t.ouvrir);
  ouvrir.href = /android/i.test(navigator.userAgent) ? invitation.lienAndroid : invitation.lienApp;
  racine.append(ouvrir);
  if (invitation.serveurDev) racine.append(element('p', 'texte discret petit', t.modeDev(invitation.serveurDev)));

  const boutonCopier = element('button', 'bouton bouton-secondaire', t.copier);
  boutonCopier.type = 'button';
  boutonCopier.addEventListener('click', () => void copier(invitation.code, boutonCopier));
  racine.append(boutonCopier);

  racine.append(element('p', 'texte', t.sansOuverture), element('p', 'texte discret', t.pasEncoreApp));
}

const racine = document.getElementById('racine');
if (!racine) {
  throw new Error('Élément #racine introuvable dans index.html');
}
afficher(racine);
