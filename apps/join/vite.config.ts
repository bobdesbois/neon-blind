import { defineConfig } from 'vite';

// Fichiers du code commun pris directement (et non via « @neon-blind/shared ») : Vite sait alors
// les lire en chargeant sa configuration.
import { fr as textes } from '../../packages/shared/src/textes/fr.ts';
import { couleurs } from '../../packages/shared/src/theme.ts';

/**
 * Remplace les repères %TITRE%, %APERCU% et %FOND% de index.html par les textes et couleurs communs.
 * L'aperçu du lien dans WhatsApp ou Messenger est lu dans le HTML lui-même (sans JavaScript) :
 * il doit donc y être écrit dès la fabrication de la page.
 */
const textesDansLeHtml = {
  name: 'textes-dans-le-html',
  transformIndexHtml(html: string) {
    return html
      .replaceAll('%TITRE%', textes.pageInvitation.titreOnglet)
      .replaceAll('%APERCU%', textes.pageInvitation.apercu)
      .replaceAll('%FOND%', couleurs.fond);
  },
};

export default defineConfig({
  plugins: [textesDansLeHtml],
  // Chemins relatifs : la page vit dans le sous-dossier /neon-blind/join/ de GitHub Pages.
  base: './',
});
