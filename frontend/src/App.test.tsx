import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { getMe } from './api/auth';
import { getUsers } from './api/users';
import type { MeDto, UsersCollection } from './api/types';
import { AuthContext, type AuthContextValue } from './auth/context';

vi.mock('./api/auth', () => ({ login: vi.fn(), register: vi.fn(), getMe: vi.fn(), updateMe: vi.fn() }));
vi.mock('./api/users', () => ({ getUsers: vi.fn(), patchUser: vi.fn(), deleteUser: vi.fn() }));

const getMeMock = vi.mocked(getMe);
const getUsersMock = vi.mocked(getUsers);

const ME: MeDto = {
  email: 'user1@example.com',
  firstName: 'Jean',
  lastName: 'Dupont',
  roles: ['ROLE_USER'],
  uuid: 'uuid-1',
  isActive: true,
};

const USERS: UsersCollection = { '@context': '/api/contexts/User', '@id': '/api/users', '@type': 'Collection', totalItems: 0, member: [] };

function renderApp(path: string, auth: Partial<AuthContextValue> = {}) {
  const value: AuthContextValue = {
    token: null,
    email: null,
    roles: [],
    isAuthenticated: false,
    login: vi.fn(),
    logout: vi.fn(),
    ...auth,
  };
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

const LOGGED_IN: Partial<AuthContextValue> = { token: 'jwt', email: 'user1@example.com', roles: ['ROLE_USER'], isAuthenticated: true };
const ADMIN: Partial<AuthContextValue> = { token: 'jwt', email: 'admin@example.com', roles: ['ROLE_ADMIN'], isAuthenticated: true };

describe('App · routage et guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getMeMock.mockResolvedValue(ME);
    getUsersMock.mockResolvedValue(USERS);
  });

  it('envoie un visiteur anonyme de / vers l’écran de connexion', () => {
    renderApp('/');

    expect(screen.getByText('Connexion à votre espace')).toBeInTheDocument();
  });

  it('envoie un utilisateur connecté de / vers son profil', async () => {
    renderApp('/', LOGGED_IN);

    expect(await screen.findByText('Mon profil')).toBeInTheDocument();
  });

  it('protège /admin/users derrière l’authentification', () => {
    renderApp('/admin/users');

    expect(screen.getByText('Connexion à votre espace')).toBeInTheDocument();
  });

  it('renvoie un utilisateur sans le rôle admin vers son profil', async () => {
    renderApp('/admin/users', LOGGED_IN);

    expect(await screen.findByText('Mon profil')).toBeInTheDocument();
    expect(screen.queryByText('Liste des comptes')).not.toBeInTheDocument();
  });

  it('ouvre la gestion des utilisateurs pour un administrateur, dans le layout', async () => {
    renderApp('/admin/users', ADMIN);

    expect(await screen.findByText('Liste des comptes')).toBeInTheDocument();
    expect(screen.getByTitle('Utilisateurs')).toBeInTheDocument();
  });

  it('affiche la page 404 sur une route inconnue', () => {
    renderApp('/route-inconnue', LOGGED_IN);

    expect(screen.getByText('Page introuvable')).toBeInTheDocument();
    expect(screen.getByText("La page demandée n'existe pas.")).toBeInTheDocument();
  });
});
