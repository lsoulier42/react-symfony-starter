import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TOKEN_KEY } from '../api/client';
import { AuthProvider } from './AuthContext';
import { useAuth } from './useAuth';

/**
 * JWT factice : `parseJwt` ne lit que le segment du milieu, dont le payload est
 * {"email":"admin@example.com","roles":["ROLE_USER","ROLE_ADMIN"],"exp":1893456000}.
 */
const ADMIN_TOKEN =
  'header.eyJlbWFpbCI6ImFkbWluQGV4YW1wbGUuY29tIiwicm9sZXMiOlsiUk9MRV9VU0VSIiwiUk9MRV9BRE1JTiJdLCJleHAiOjE4OTM0NTYwMDB9.signature';

/** Affiche l'état d'auth et permet de déclencher login/logout. */
function AuthProbe() {
  const { email, roles, isAuthenticated, login, logout } = useAuth();

  return (
    <>
      <p>{`authentifié : ${isAuthenticated ? 'oui' : 'non'}`}</p>
      <p>{`email : ${email ?? 'aucun'}`}</p>
      <p>{`rôles : ${roles.length > 0 ? roles.join(',') : 'aucun'}`}</p>
      <button type="button" onClick={() => login(ADMIN_TOKEN)}>
        se connecter
      </button>
      <button type="button" onClick={logout}>
        se déconnecter
      </button>
    </>
  );
}

function renderProvider() {
  return render(
    <AuthProvider>
      <AuthProbe />
    </AuthProvider>,
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('ne considère personne comme authentifié sans token', () => {
    renderProvider();

    expect(screen.getByText('authentifié : non')).toBeInTheDocument();
    expect(screen.getByText('email : aucun')).toBeInTheDocument();
    expect(screen.getByText('rôles : aucun')).toBeInTheDocument();
  });

  it('restaure le token stocké et décode email + rôles au montage', () => {
    localStorage.setItem(TOKEN_KEY, ADMIN_TOKEN);

    renderProvider();

    expect(screen.getByText('authentifié : oui')).toBeInTheDocument();
    expect(screen.getByText('email : admin@example.com')).toBeInTheDocument();
    expect(screen.getByText('rôles : ROLE_USER,ROLE_ADMIN')).toBeInTheDocument();
  });

  it('stocke le token et met à jour le contexte au login', () => {
    renderProvider();

    fireEvent.click(screen.getByRole('button', { name: 'se connecter' }));

    expect(localStorage.getItem(TOKEN_KEY)).toBe(ADMIN_TOKEN);
    expect(screen.getByText('authentifié : oui')).toBeInTheDocument();
    expect(screen.getByText('rôles : ROLE_USER,ROLE_ADMIN')).toBeInTheDocument();
  });

  it('purge le token et réinitialise le contexte au logout', () => {
    localStorage.setItem(TOKEN_KEY, ADMIN_TOKEN);
    renderProvider();

    fireEvent.click(screen.getByRole('button', { name: 'se déconnecter' }));

    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(screen.getByText('authentifié : non')).toBeInTheDocument();
    expect(screen.getByText('email : aucun')).toBeInTheDocument();
    expect(screen.getByText('rôles : aucun')).toBeInTheDocument();
  });

  it('expose un token illisible sans email ni rôle', () => {
    localStorage.setItem(TOKEN_KEY, 'pas-un-jwt');

    renderProvider();

    expect(screen.getByText('email : aucun')).toBeInTheDocument();
    expect(screen.getByText('rôles : aucun')).toBeInTheDocument();
  });
});

describe('useAuth', () => {
  it('refuse un usage hors AuthProvider', () => {
    // React journalise l'erreur de rendu : on la tait pour garder la sortie lisible.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<AuthProbe />)).toThrow('useAuth doit être utilisé dans un AuthProvider.');

    consoleError.mockRestore();
  });
});
