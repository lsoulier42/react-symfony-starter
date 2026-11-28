import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteUser, getUsers, patchUser } from '../../api/users';
import type { UserDto, UsersCollection } from '../../api/types';
import { AuthContext, type AuthContextValue } from '../../auth/context';
import { UsersPage } from './UsersPage';

vi.mock('../../api/users', () => ({
  getUsers: vi.fn(),
  patchUser: vi.fn(),
  deleteUser: vi.fn(),
}));

const getUsersMock = vi.mocked(getUsers);
const patchUserMock = vi.mocked(patchUser);
const deleteUserMock = vi.mocked(deleteUser);

const ADMIN_EMAIL = 'admin@example.com';

function makeUser(overrides: Partial<UserDto> = {}): UserDto {
  return {
    '@id': '/api/users/1',
    '@type': 'User',
    id: 1,
    uuid: 'uuid-1',
    email: 'user1@example.com',
    firstName: 'Jean',
    lastName: 'Dupont',
    roles: ['ROLE_USER'],
    isActive: true,
    ...overrides,
  };
}

function collection(member: UserDto[], totalItems = member.length): UsersCollection {
  return { '@context': '/api/contexts/User', '@id': '/api/users', '@type': 'Collection', totalItems, member };
}

function apiError(status: number, data: unknown): AxiosError {
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    data,
    status,
    statusText: '',
    headers: {},
    config: { headers: {} },
  } as never);
}

function renderUsersPage(currentEmail = ADMIN_EMAIL) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const auth: AuthContextValue = {
    token: 'jwt',
    email: currentEmail,
    roles: ['ROLE_ADMIN'],
    isAuthenticated: true,
    login: vi.fn(),
    logout: vi.fn(),
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={auth}>
        <UsersPage />
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

/** Rend la liste puis renvoie les appels passés à getUsers. */
async function renderWithUsers(member: UserDto[], totalItems = member.length) {
  getUsersMock.mockResolvedValue(collection(member, totalItems));
  renderUsersPage();
  await screen.findByText('Liste des comptes');
  return getUsersMock;
}

describe('UsersPage · chargement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche les comptes, leurs rôles et leur statut', async () => {
    await renderWithUsers([
      makeUser({ id: 1, email: 'admin@example.com', firstName: 'Louise', roles: ['ROLE_ADMIN'] }),
      makeUser({ id: 2, email: 'user2@example.com', firstName: null, lastName: null, isActive: false }),
    ]);

    expect(screen.getByText('2 utilisateur(s)')).toBeInTheDocument();

    // row[0] = en-têtes de colonnes, row[1] / row[2] = les deux comptes
    const [, adminRow, userRow] = screen.getAllByRole('row');
    expect(within(adminRow).getByText('Louise Dupont')).toBeInTheDocument();
    expect(within(adminRow).getByText('admin@example.com')).toBeInTheDocument();
    expect(within(adminRow).getByText('Administrateur')).toBeInTheDocument();
    expect(within(adminRow).getByText('Actif')).toBeInTheDocument();
    expect(within(userRow).getByText('user2@example.com')).toBeInTheDocument();
    expect(within(userRow).getByText('Utilisateur')).toBeInTheDocument();
    expect(within(userRow).getByText('Désactivé')).toBeInTheDocument();
    expect(within(userRow).getByText('—')).toBeInTheDocument();
  });

  it('affiche un état vide quand aucun compte ne correspond', async () => {
    await renderWithUsers([]);

    expect(screen.getByText('Aucun utilisateur ne correspond à cette recherche.')).toBeInTheDocument();
  });

  it('affiche un état d’erreur quand le chargement échoue', async () => {
    getUsersMock.mockRejectedValue(new Error('boom'));

    renderUsersPage();

    expect(await screen.findByText('Impossible de charger les utilisateurs.')).toBeInTheDocument();
  });

  it('marque la ligne du compte connecté et désactive ses actions', async () => {
    await renderWithUsers([makeUser({ id: 1, email: ADMIN_EMAIL })]);

    expect(screen.getByText('(vous)')).toBeInTheDocument();
    expect(screen.getByTitle('Désactiver le compte')).toBeDisabled();
    expect(screen.getByTitle('Promouvoir administrateur')).toBeDisabled();
    expect(screen.getByTitle('Supprimer le compte')).toBeDisabled();
  });
});

describe('UsersPage · filtres et pagination', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('recherche par email en revenant à la première page', async () => {
    getUsersMock.mockResolvedValue(collection([makeUser()], 25));
    renderUsersPage();
    await screen.findByText('Liste des comptes');

    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    await screen.findByText('Page 2 sur 3');

    fireEvent.change(screen.getByPlaceholderText('Rechercher par e-mail…'), { target: { value: '  ali  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Rechercher' }));

    await waitFor(() =>
      expect(getUsersMock).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, email: 'ali' })),
    );
    expect(await screen.findByText('Page 1 sur 3')).toBeInTheDocument();
  });

  it('traduit les filtres de statut en paramètre isActive', async () => {
    await renderWithUsers([makeUser()]);

    fireEvent.click(screen.getByRole('button', { name: 'Actifs' }));
    await waitFor(() =>
      expect(getUsersMock).toHaveBeenLastCalledWith(expect.objectContaining({ isActive: true, page: 1 })),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Désactivés' }));
    await waitFor(() =>
      expect(getUsersMock).toHaveBeenLastCalledWith(expect.objectContaining({ isActive: false })),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Tous' }));
    await waitFor(() =>
      expect(getUsersMock).toHaveBeenLastCalledWith(expect.objectContaining({ isActive: undefined })),
    );
  });

  it('navigue entre les pages et borne les boutons', async () => {
    getUsersMock.mockResolvedValue(collection([makeUser()], 25));
    renderUsersPage();
    await screen.findByText('Page 1 sur 3');

    expect(screen.getByRole('button', { name: 'Précédent' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    await screen.findByText('Page 2 sur 3');
    expect(getUsersMock).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    expect(screen.getByRole('button', { name: 'Précédent' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    await screen.findByText('Page 3 sur 3');
    expect(screen.getByRole('button', { name: 'Suivant' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Précédent' }));
    await screen.findByText('Page 2 sur 3');
    expect(getUsersMock).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
  });
});

describe('UsersPage · mutations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('désactive un compte puis rafraîchit la liste', async () => {
    patchUserMock.mockResolvedValue(makeUser({ isActive: false }));
    await renderWithUsers([makeUser({ id: 7, isActive: true })]);
    expect(getUsersMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTitle('Désactiver le compte'));

    await waitFor(() => expect(patchUserMock).toHaveBeenCalledWith(7, { isActive: false }));
    await waitFor(() => expect(getUsersMock).toHaveBeenCalledTimes(2));
  });

  it('promeut un utilisateur en administrateur', async () => {
    patchUserMock.mockResolvedValue(makeUser({ id: 3, roles: ['ROLE_ADMIN'] }));
    await renderWithUsers([makeUser({ id: 3, roles: ['ROLE_USER'] })]);

    fireEvent.click(screen.getByTitle('Promouvoir administrateur'));

    await waitFor(() => expect(patchUserMock).toHaveBeenCalledWith(3, { roles: ['ROLE_ADMIN'] }));
  });

  it('retire le rôle administrateur', async () => {
    patchUserMock.mockResolvedValue(makeUser({ id: 4, roles: ['ROLE_USER'] }));
    await renderWithUsers([makeUser({ id: 4, roles: ['ROLE_ADMIN'] })]);

    fireEvent.click(screen.getByTitle('Retirer le rôle administrateur'));

    await waitFor(() => expect(patchUserMock).toHaveBeenCalledWith(4, { roles: ['ROLE_USER'] }));
  });

  it('rafraîchit la liste au clic sur Actualiser', async () => {
    await renderWithUsers([makeUser()]);
    expect(getUsersMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTitle('Actualiser'));

    await waitFor(() => expect(getUsersMock).toHaveBeenCalledTimes(2));
  });

  it('supprime un compte après confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    deleteUserMock.mockResolvedValue(undefined);
    await renderWithUsers([makeUser({ id: 9, email: 'a-supprimer@example.com' })]);

    fireEvent.click(screen.getByTitle('Supprimer le compte'));

    expect(confirm).toHaveBeenCalledWith('Supprimer définitivement le compte a-supprimer@example.com ?');
    await waitFor(() => expect(deleteUserMock).toHaveBeenCalledWith(9));
    await waitFor(() => expect(getUsersMock).toHaveBeenCalledTimes(2));
  });

  it('ne supprime rien si la confirmation est annulée', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    await renderWithUsers([makeUser({ id: 9 })]);

    fireEvent.click(screen.getByTitle('Supprimer le compte'));

    expect(deleteUserMock).not.toHaveBeenCalled();
  });

  it('affiche le message d’erreur quand la suppression échoue', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    deleteUserMock.mockRejectedValue(apiError(403, { code: 403, message: 'Ce compte ne peut pas être supprimé.' }));
    await renderWithUsers([makeUser({ id: 9 })]);

    fireEvent.click(screen.getByTitle('Supprimer le compte'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Ce compte ne peut pas être supprimé.');
  });

  it('affiche le message d’erreur renvoyé par l’API quand une mutation échoue', async () => {
    patchUserMock.mockRejectedValue(apiError(400, { code: 400, message: 'Impossible de désactiver ce compte.' }));
    await renderWithUsers([makeUser({ id: 5 })]);

    fireEvent.click(screen.getByTitle('Désactiver le compte'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de désactiver ce compte.');
  });
});
