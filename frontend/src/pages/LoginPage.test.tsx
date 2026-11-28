import { AxiosError } from 'axios';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { login } from '../api/auth';
import type { LoginResponse } from '../api/types';
import { AuthContext, type AuthContextValue } from '../auth/context';
import { LoginPage } from './LoginPage';

vi.mock('../api/auth', () => ({ login: vi.fn() }));

const loginMock = vi.mocked(login);

/** JWT factice dont le payload porte les rôles donnés (parseJwt ne lit que le segment 2). */
function jwtWithRoles(roles: string[]): string {
  const payload = btoa(JSON.stringify({ email: 'qui@example.com', roles, exp: 1_893_456_000 }));
  return `header.${payload}.signature`;
}

const ADMIN_TOKEN = jwtWithRoles(['ROLE_USER', 'ROLE_ADMIN']);
const USER_TOKEN = jwtWithRoles(['ROLE_USER']);

function apiError(status: number, data: unknown): AxiosError {
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    data,
    status,
    statusText: '',
    headers: {},
    config: { headers: {} },
  } as never);
}

function renderLoginPage(options: { state?: { from?: string; registered?: boolean }; storeToken?: (token: string) => void } = {}) {
  const storeToken = options.storeToken ?? vi.fn();
  const auth: AuthContextValue = {
    token: null,
    email: null,
    roles: [],
    isAuthenticated: false,
    login: storeToken,
    logout: vi.fn(),
  };

  const view = render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[{ pathname: '/login', state: options.state }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/profile" element={<p>page profil</p>} />
          <Route path="/admin/users" element={<p>page admin</p>} />
          <Route path="/register" element={<p>page inscription</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );

  return { ...view, storeToken };
}

function fillAndSubmit(email = 'admin@example.com', password = 'secret') {
  fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: /Se connecter/ }));
}

describe('LoginPage · soumission', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('envoie les identifiants saisis et stocke le token retourné', async () => {
    loginMock.mockResolvedValue({ token: USER_TOKEN });
    const { storeToken } = renderLoginPage();

    fillAndSubmit('user1@example.com', 'sesame');

    await waitFor(() => expect(loginMock).toHaveBeenCalledWith('user1@example.com', 'sesame'));
    await waitFor(() => expect(storeToken).toHaveBeenCalledWith(USER_TOKEN));
  });

  it('désactive le bouton pendant la requête', async () => {
    let resolveLogin!: (value: LoginResponse) => void;
    loginMock.mockReturnValue(
      new Promise<LoginResponse>((resolve) => {
        resolveLogin = resolve;
      }),
    );
    renderLoginPage();

    fillAndSubmit();

    await waitFor(() => expect(screen.getByRole('button', { name: /Se connecter/ })).toBeDisabled());

    await act(async () => {
      resolveLogin({ token: USER_TOKEN });
    });
  });

  it('affiche la bannière de confirmation après une inscription', () => {
    renderLoginPage({ state: { registered: true } });

    expect(screen.getByText('Compte créé avec succès. Connectez-vous pour continuer.')).toBeInTheDocument();
  });
});

describe('LoginPage · redirection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('envoie un administrateur sur /admin/users', async () => {
    loginMock.mockResolvedValue({ token: ADMIN_TOKEN });
    renderLoginPage();

    fillAndSubmit('admin@example.com', 'secret');

    expect(await screen.findByText('page admin')).toBeInTheDocument();
  });

  it('envoie un utilisateur simple sur /profile', async () => {
    loginMock.mockResolvedValue({ token: USER_TOKEN });
    renderLoginPage();

    fillAndSubmit('user1@example.com', 'secret');

    expect(await screen.findByText('page profil')).toBeInTheDocument();
  });

  it('privilégie la page demandée avant le login', async () => {
    loginMock.mockResolvedValue({ token: USER_TOKEN });
    renderLoginPage({ state: { from: '/admin/users' } });

    fillAndSubmit('user1@example.com', 'secret');

    expect(await screen.findByText('page admin')).toBeInTheDocument();
  });
});

describe('LoginPage · erreurs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche un message dédié sur 401 sans rester bloqué sur /login', async () => {
    loginMock.mockRejectedValue(apiError(401, { code: 401 }));
    const { storeToken } = renderLoginPage();

    fillAndSubmit('user1@example.com', 'mauvais');

    expect(await screen.findByRole('alert')).toHaveTextContent('Identifiants invalides ou compte désactivé.');
    expect(storeToken).not.toHaveBeenCalled();
    expect(screen.queryByText('page profil')).not.toBeInTheDocument();
  });

  it('affiche le message de l’API quand le login est throttlé (429)', async () => {
    loginMock.mockRejectedValue(
      apiError(429, {
        code: 429,
        message: 'Plusieurs tentatives de connexion ont échoué, veuillez réessayer dans 1 minute.',
      }),
    );
    renderLoginPage();

    fillAndSubmit('user1@example.com', 'mauvais');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Plusieurs tentatives de connexion ont échoué, veuillez réessayer dans 1 minute.',
    );
  });

  it('retombe sur un message générique pour une erreur inattendue', async () => {
    loginMock.mockRejectedValue(new Error('boom'));
    renderLoginPage();

    fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue.');
  });
});
