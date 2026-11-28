import { describe, expect, it, vi } from 'vitest';
import { apiClient } from './client';
import type { UserDto, UsersCollection } from './types';
import { deleteUser, getUsers, patchUser } from './users';

const USER: UserDto = {
  '@id': '/api/users/5',
  '@type': 'User',
  id: 5,
  uuid: 'uuid-5',
  email: 'user5@example.com',
  firstName: null,
  lastName: null,
  roles: ['ROLE_USER'],
  isActive: true,
};

const COLLECTION: UsersCollection = {
  '@context': '/api/contexts/User',
  '@id': '/api/users',
  '@type': 'Collection',
  totalItems: 1,
  member: [USER],
};

describe('api/users', () => {
  it('lit la collection /users sans filtre', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: COLLECTION } as never);

    await expect(getUsers()).resolves.toEqual(COLLECTION);
    expect(get).toHaveBeenCalledWith('/users', { params: {} });
  });

  it('transmet les filtres de pagination et de statut', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: COLLECTION } as never);

    await getUsers({ page: 2, itemsPerPage: 10, email: 'ali', isActive: false });

    expect(get).toHaveBeenCalledWith('/users', {
      params: { page: 2, itemsPerPage: 10, email: 'ali', isActive: false },
    });
  });

  it('patche un compte en merge-patch et renvoie le compte mis à jour', async () => {
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({ data: USER } as never);

    await expect(patchUser(5, { isActive: false })).resolves.toEqual(USER);
    expect(patch).toHaveBeenCalledWith('/users/5', { isActive: false }, {
      headers: { 'Content-Type': 'application/merge-patch+json' },
    });
  });

  it('supprime un compte', async () => {
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({ data: undefined } as never);

    await deleteUser(5);

    expect(del).toHaveBeenCalledWith('/users/5');
  });

  it('propage l’erreur d’une suppression interdite', async () => {
    vi.spyOn(apiClient, 'delete').mockRejectedValue(new Error('403'));

    await expect(deleteUser(5)).rejects.toThrow('403');
  });
});
