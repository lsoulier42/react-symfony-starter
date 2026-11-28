import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { navigateTo } from '../lib/navigate';
import { TOKEN_KEY, apiClient, extractApiError } from './client';

// jsdom refuse de remplacer `window.location` : on espionne la redirection elle-même.
vi.mock('../lib/navigate', () => ({ navigateTo: vi.fn() }));

/**
 * Remplace l'adapter axios par un stub : aucun appel réseau, et on récupère les
 * requêtes telles que les intercepteurs les ont préparées.
 */
function stubAdapter(status: number, data: unknown = {}) {
  const calls: InternalAxiosRequestConfig[] = [];

  apiClient.defaults.adapter = async (config) => {
    calls.push(config);

    const response = { data, status, statusText: '', headers: {}, config } as AxiosResponse;

    if (status >= 400) {
      throw new AxiosError(`Request failed with status code ${status}`, 'ERR_BAD_RESPONSE', config, undefined, response);
    }

    return response;
  };

  return calls;
}

describe('apiClient · intercepteur de requête', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('ajoute le header Bearer quand un token est stocké', async () => {
    localStorage.setItem(TOKEN_KEY, 'jwt-123');
    const calls = stubAdapter(200);

    await apiClient.get('/me');

    expect(calls[0]?.headers.Authorization).toBe('Bearer jwt-123');
  });

  it("n'ajoute aucun header d'authentification sans token", async () => {
    const calls = stubAdapter(200);

    await apiClient.get('/me');

    expect(calls[0]?.headers.Authorization).toBeUndefined();
  });

  it("cible l'API sous /api", () => {
    expect(apiClient.defaults.baseURL).toBe('/api');
  });
});

describe('apiClient · intercepteur de réponse', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(navigateTo).mockClear();
    window.history.replaceState(null, '', '/profile');
  });

  it('supprime le token et renvoie vers /login sur 401', async () => {
    localStorage.setItem(TOKEN_KEY, 'jwt-expire');
    stubAdapter(401, { code: 401, message: 'Expired JWT Token' });

    await expect(apiClient.get('/me')).rejects.toBeInstanceOf(AxiosError);

    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(navigateTo).toHaveBeenCalledWith('/login');
  });

  it('conserve le token sur une erreur qui n’est pas un 401', async () => {
    localStorage.setItem(TOKEN_KEY, 'jwt-123');
    stubAdapter(500);

    await expect(apiClient.get('/me')).rejects.toBeInstanceOf(AxiosError);

    expect(localStorage.getItem(TOKEN_KEY)).toBe('jwt-123');
    expect(navigateTo).not.toHaveBeenCalled();
  });

  it('ne redirige pas quand on est déjà sur /login (pas de boucle)', async () => {
    localStorage.setItem(TOKEN_KEY, 'jwt-expire');
    stubAdapter(401);
    window.history.replaceState(null, '', '/login');

    await expect(apiClient.post('/login', {})).rejects.toBeInstanceOf(AxiosError);

    expect(localStorage.getItem(TOKEN_KEY)).toBe('jwt-expire');
    expect(navigateTo).not.toHaveBeenCalled();
  });
});

describe('extractApiError', () => {
  it('reprend le message renvoyé par l’API', () => {
    const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
      data: { code: 401, message: 'Identifiants invalides ou compte désactivé.' },
      status: 401,
      statusText: '',
      headers: {},
      config: {} as InternalAxiosRequestConfig,
    } as AxiosResponse);

    expect(extractApiError(error)).toEqual({ message: 'Identifiants invalides ou compte désactivé.', violations: undefined });
  });

  it('expose les violations de validation', () => {
    const violations = [{ propertyPath: 'email', message: 'Cette adresse e-mail est déjà utilisée.' }];
    const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
      data: { violations },
      status: 422,
      statusText: '',
      headers: {},
      config: {} as InternalAxiosRequestConfig,
    } as AxiosResponse);

    expect(extractApiError(error).violations).toEqual(violations);
  });

  it('retombe sur un message générique pour une erreur inconnue', () => {
    expect(extractApiError(new Error('boom')).message).toBe('Une erreur est survenue.');
  });
});
