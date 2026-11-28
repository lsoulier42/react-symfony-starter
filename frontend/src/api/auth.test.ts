import { describe, expect, it, vi } from 'vitest';
import { getMe, login, register, updateMe } from './auth';
import { apiClient } from './client';
import type { MeDto } from './types';

const ME: MeDto = {
  email: 'user1@example.com',
  firstName: 'Jean',
  lastName: 'Dupont',
  roles: ['ROLE_USER'],
  uuid: 'uuid-1',
  isActive: true,
};

describe('api/auth', () => {
  it('poste les identifiants sur /login et renvoie le token', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { token: 'jwt' } } as never);

    await expect(login('user1@example.com', 'secret')).resolves.toEqual({ token: 'jwt' });
    expect(post).toHaveBeenCalledWith('/login', { email: 'user1@example.com', password: 'secret' });
  });

  it('poste l’inscription sur /register', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: ME } as never);

    await expect(register({ email: 'user1@example.com', plainPassword: 'motdepasse' })).resolves.toEqual(ME);
    expect(post).toHaveBeenCalledWith('/register', { email: 'user1@example.com', plainPassword: 'motdepasse' });
  });

  it('lit le profil courant sur /me', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: ME } as never);

    await expect(getMe()).resolves.toEqual(ME);
    expect(get).toHaveBeenCalledWith('/me');
  });

  it('met à jour le profil courant par PATCH /me', async () => {
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({ data: ME } as never);
    const input = { email: 'user1@example.com', firstName: null, lastName: 'Dupont', plainPassword: 'motdepasse' };

    await expect(updateMe(input)).resolves.toEqual(ME);
    expect(patch).toHaveBeenCalledWith('/me', input);
  });

  it('propage l’erreur de l’API', async () => {
    const error = new Error('401');
    vi.spyOn(apiClient, 'get').mockRejectedValue(error);

    await expect(getMe()).rejects.toThrow('401');
  });
});
