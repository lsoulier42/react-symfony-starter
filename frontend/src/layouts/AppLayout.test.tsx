import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '../auth/context';
import { AppLayout } from './AppLayout';

function renderLayout(auth: Partial<AuthContextValue>, path = '/profile') {
  const value: AuthContextValue = {
    token: 'jwt',
    email: 'user1@example.com',
    roles: ['ROLE_USER'],
    isAuthenticated: true,
    login: vi.fn(),
    logout: vi.fn(),
    ...auth,
  };

  return {
    logout: value.logout,
    ...render(
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/profile" element={<p>contenu profil</p>} />
              <Route path="/admin/users" element={<p>contenu admin</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    ),
  };
}

describe('AppLayout', () => {
  it('affiche le menu d’un utilisateur simple et son email', () => {
    renderLayout({}, '/profile');

    expect(screen.getByTitle('Profil')).toBeInTheDocument();
    expect(screen.queryByTitle('Utilisateurs')).not.toBeInTheDocument();
    expect(screen.getByText('user1@example.com')).toBeInTheDocument();
    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
    expect(screen.getByText('contenu profil')).toBeInTheDocument();
  });

  it('ajoute l’entrée Utilisateurs et le badge Admin pour un administrateur', () => {
    renderLayout({ roles: ['ROLE_USER', 'ROLE_ADMIN'] }, '/profile');

    expect(screen.getByTitle('Utilisateurs')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
  });

  it('marque l’entrée correspondant à la page courante', () => {
    renderLayout({ roles: ['ROLE_USER', 'ROLE_ADMIN'] }, '/admin/users');

    expect(screen.getByTitle('Utilisateurs').className).toContain('text-primary');
    expect(screen.getByTitle('Profil').className).not.toContain('text-primary');
    expect(screen.getByText('contenu admin')).toBeInTheDocument();
  });

  it('déconnecte au clic sur le bouton de déconnexion', () => {
    const { logout } = renderLayout({}, '/profile');

    // Le bouton existe dans la barre latérale et dans la barre du haut.
    fireEvent.click(screen.getAllByTitle('Déconnexion')[0]);

    expect(logout).toHaveBeenCalledTimes(1);
  });
});
