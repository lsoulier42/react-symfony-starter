import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from './context';
import { RequireAuth, RequireRole } from './guards';

/** Rend l'état transmis par la redirection de RequireAuth lisible à l'écran. */
function LoginProbe() {
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? 'nulle part';

  return <p>page de connexion (depuis {from})</p>;
}

/** Monte les guards derrière un contexte d'auth fabriqué (aucun réseau, aucun JWT). */
function renderGuards(value: Partial<AuthContextValue>, path: string) {
  const context: AuthContextValue = {
    token: null,
    email: null,
    roles: [],
    isAuthenticated: false,
    login: vi.fn(),
    logout: vi.fn(),
    ...value,
  };

  return render(
    <AuthContext.Provider value={context}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginProbe />} />
          <Route path="/profile" element={<p>page profil</p>} />
          <Route
            path="/prive"
            element={
              <RequireAuth>
                <p>contenu privé</p>
              </RequireAuth>
            }
          />
          <Route
            path="/admin/users"
            element={
              <RequireRole role="ROLE_ADMIN">
                <p>contenu admin</p>
              </RequireRole>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('RequireAuth', () => {
  it('affiche le contenu quand le visiteur est authentifié', () => {
    renderGuards({ token: 'jwt', isAuthenticated: true, roles: ['ROLE_USER'] }, '/prive');

    expect(screen.getByText('contenu privé')).toBeInTheDocument();
  });

  it('redirige vers /login en conservant la page demandée', () => {
    renderGuards({ isAuthenticated: false }, '/prive');

    expect(screen.getByText('page de connexion (depuis /prive)')).toBeInTheDocument();
    expect(screen.queryByText('contenu privé')).not.toBeInTheDocument();
  });
});

describe('RequireRole', () => {
  it('affiche le contenu quand le rôle demandé est présent', () => {
    renderGuards({ token: 'jwt', isAuthenticated: true, roles: ['ROLE_USER', 'ROLE_ADMIN'] }, '/admin/users');

    expect(screen.getByText('contenu admin')).toBeInTheDocument();
  });

  it('renvoie un utilisateur sans le rôle vers /profile', () => {
    renderGuards({ token: 'jwt', isAuthenticated: true, roles: ['ROLE_USER'] }, '/admin/users');

    expect(screen.getByText('page profil')).toBeInTheDocument();
    expect(screen.queryByText('contenu admin')).not.toBeInTheDocument();
  });

  it('renvoie un visiteur anonyme vers /profile (aucun rôle)', () => {
    renderGuards({ isAuthenticated: false }, '/admin/users');

    expect(screen.getByText('page profil')).toBeInTheDocument();
  });
});
