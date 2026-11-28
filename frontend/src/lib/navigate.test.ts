import { afterEach, describe, expect, it } from 'vitest';
import { navigateTo } from './navigate';

describe('navigateTo', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('délègue la redirection à window.location', () => {
    // jsdom n'implémente que la navigation intra-document : une URL à ancre permet
    // d'observer le vrai appel à location.assign (sans erreur « not implemented »).
    navigateTo('/#apres-login');

    expect(window.location.hash).toBe('#apres-login');
  });
});
