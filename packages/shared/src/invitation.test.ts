import { describe, expect, it } from 'vitest';

import { INVITATION, lienApp, lienInvitation, lireInvitation, serveurExpoGo } from './invitation';

describe('invitations', () => {
  it('fabrique le lien de l’app et le lien à partager', () => {
    expect(lienApp('K7NX')).toBe('neonblind://join/K7NX');
    expect(lienInvitation('K7NX')).toBe(`${INVITATION.page}?code=K7NX`);
  });

  it('pendant le développement, le lien emporte le serveur Expo Go, sans caractère codé', () => {
    const serveur = serveurExpoGo('exp://192.168.1.172:8081/--/join/K7NX');
    expect(serveur).toBe('192.168.1.172:8081');
    const lien = lienInvitation('K7NX', serveur);
    expect(lien).toBe(`${INVITATION.page}?code=K7NX&dev=192.168.1.172:8081`);
    expect(lien).not.toContain('%');
    // La page relit « ?code=…&dev=… » et rouvre Expo Go sur ce salon.
    const parametres = Object.fromEntries((lien.split('?')[1] ?? '').split('&').map((p) => p.split('=')));
    expect(lireInvitation(parametres.code ?? null, parametres.dev ?? null)).toEqual({
      code: 'K7NX',
      lienApp: 'exp://192.168.1.172:8081/--/join/K7NX',
      lienAndroid: 'intent://192.168.1.172:8081/--/join/K7NX#Intent;scheme=exp;package=host.exp.exponent;end',
      serveurDev: '192.168.1.172:8081',
    });
  });

  it('trouve le serveur quelle que soit la forme donnée par Expo Go', () => {
    expect(serveurExpoGo('192.168.1.172:8081')).toBe('192.168.1.172:8081');
    expect(serveurExpoGo('exp://192.168.1.172:8081/--/')).toBe('192.168.1.172:8081');
    expect(serveurExpoGo('exp://10.0.0.5:8081')).toBe('10.0.0.5:8081');
  });

  it('accepte aussi le tunnel Expo', () => {
    expect(serveurExpoGo('exp://abc-anonymous-8081.exp.direct/--/join/K7NX')).toBe('abc-anonymous-8081.exp.direct');
    expect(lireInvitation('K7NX', 'abc-anonymous-8081.exp.direct')?.lienApp).toBe(
      'exps://abc-anonymous-8081.exp.direct/--/join/K7NX',
    );
  });

  it('remet au propre un code abîmé, refuse un code incomplet', () => {
    expect(lireInvitation(' k7nx ', null)).toEqual({
      code: 'K7NX',
      lienApp: 'neonblind://join/K7NX',
      lienAndroid: 'neonblind://join/K7NX',
      serveurDev: null,
    });
    expect(lireInvitation('K7N', null)).toBeNull();
    expect(lireInvitation(null, null)).toBeNull();
  });

  it('ignore un serveur « dev » qui ne serait pas un PC du réseau local ou un tunnel Expo', () => {
    const attendu = { code: 'K7NX', lienApp: 'neonblind://join/K7NX', lienAndroid: 'neonblind://join/K7NX', serveurDev: null };
    expect(lireInvitation('K7NX', 'site-pirate.example:8081')).toEqual(attendu);
    expect(lireInvitation('K7NX', '8.8.8.8:8081')).toEqual(attendu);
    expect(lireInvitation('K7NX', '192.168.1.172:8081/../autre')).toEqual(attendu);
    expect(lireInvitation('K7NX', 'javascript:alert(1)')).toEqual(attendu);
    expect(serveurExpoGo('neonblind://join/K7NX')).toBeUndefined();
    expect(serveurExpoGo('exp://8.8.8.8:8081/--/')).toBeUndefined();
  });
});
