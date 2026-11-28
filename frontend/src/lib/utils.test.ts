import { describe, expect, it } from 'vitest';
import { cn, formatDate, parseJwt, violationMessage } from './utils';

/** Encode un payload en base64 comme le fait Lexik (segment du milieu du JWT). */
function jwtWith(payload: unknown): string {
  return `header.${btoa(JSON.stringify(payload))}.signature`;
}

describe('cn', () => {
  it('joint les classes en ignorant les valeurs falsy', () => {
    expect(cn('a', false, null, undefined, 'b')).toBe('a b');
  });

  it('renvoie une chaîne vide sans classe', () => {
    expect(cn()).toBe('');
  });
});

describe('formatDate', () => {
  it('formate une date ISO en français', () => {
    expect(formatDate('2026-11-28T10:00:00Z')).toMatch(/28 novembre 2026/);
  });

  it('affiche un tiret quand la date est absente', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate(undefined)).toBe('—');
  });
});

describe('parseJwt', () => {
  it('décode email, rôles et expiration', () => {
    expect(parseJwt(jwtWith({ email: 'admin@example.com', roles: ['ROLE_ADMIN'], exp: 1_893_456_000 }))).toEqual({
      email: 'admin@example.com',
      roles: ['ROLE_ADMIN'],
      exp: 1_893_456_000,
    });
  });

  it('complète les champs manquants', () => {
    expect(parseJwt(jwtWith({}))).toEqual({ email: '', roles: [], exp: 0 });
  });

  it('renvoie null pour un token malformé', () => {
    expect(parseJwt('pas-un-jwt')).toBeNull();
    expect(parseJwt('header.pas-du-base64.signature')).toBeNull();
  });
});

describe('violationMessage', () => {
  const data = {
    violations: [
      { propertyPath: 'email', message: 'Cette adresse e-mail est déjà utilisée.' },
      { propertyPath: 'plainPassword', message: 'Le mot de passe est trop court.' },
    ],
  };

  it('extrait le message du champ demandé', () => {
    expect(violationMessage(data, 'plainPassword')).toBe('Le mot de passe est trop court.');
  });

  it('renvoie undefined sans violation correspondante', () => {
    expect(violationMessage(data, 'firstName')).toBeUndefined();
    expect(violationMessage(undefined, 'email')).toBeUndefined();
    expect(violationMessage({}, 'email')).toBeUndefined();
  });
});
