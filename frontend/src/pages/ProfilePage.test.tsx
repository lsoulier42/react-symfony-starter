import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getMe, updateMe } from '../api/auth';
import type { MeDto } from '../api/types';
import { ProfilePage } from './ProfilePage';

vi.mock('../api/auth', () => ({ getMe: vi.fn(), updateMe: vi.fn() }));

const getMeMock = vi.mocked(getMe);
const updateMeMock = vi.mocked(updateMe);

function makeMe(overrides: Partial<MeDto> = {}): MeDto {
  return {
    email: 'user1@example.com',
    firstName: 'Jean',
    lastName: 'Dupont',
    roles: ['ROLE_USER'],
    uuid: 'uuid-42',
    isActive: true,
    ...overrides,
  };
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

function renderProfilePage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

  return render(
    <QueryClientProvider client={queryClient}>
      <ProfilePage />
    </QueryClientProvider>,
  );
}

/** Charge le profil puis attend que le formulaire soit hydraté. */
async function renderWithProfile(me: MeDto = makeMe()) {
  getMeMock.mockResolvedValue(me);
  renderProfilePage();
  await screen.findByText('Mon profil');
  return me;
}

function submitProfile() {
  fireEvent.click(screen.getByRole('button', { name: /Enregistrer/ }));
}

describe('ProfilePage · chargement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche un indicateur pendant la lecture du profil', () => {
    getMeMock.mockReturnValue(new Promise<MeDto>(() => undefined));

    renderProfilePage();

    expect(screen.getByText('Chargement de votre profil…')).toBeInTheDocument();
  });

  it('affiche les informations du compte et pré-remplit le formulaire', async () => {
    await renderWithProfile(makeMe({ roles: ['ROLE_USER', 'ROLE_ADMIN'] }));

    expect(screen.getByText('user1@example.com')).toBeInTheDocument();
    expect(screen.getByText('uuid-42')).toBeInTheDocument();
    expect(screen.getByText('ROLE_ADMIN')).toBeInTheDocument();
    expect(screen.getByText('Actif')).toBeInTheDocument();

    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue('user1@example.com');
    expect(screen.getByLabelText('Prénom')).toHaveValue('Jean');
    expect(screen.getByLabelText('Nom')).toHaveValue('Dupont');
    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveValue('');
  });

  it('signale un compte désactivé et les champs vides', async () => {
    await renderWithProfile(makeMe({ isActive: false, firstName: null, lastName: null }));

    expect(screen.getByText('Désactivé')).toBeInTheDocument();
    expect(screen.getByLabelText('Prénom')).toHaveValue('');
    expect(screen.getByLabelText('Nom')).toHaveValue('');
  });

  it('affiche un état d’erreur quand le profil ne peut pas être chargé', async () => {
    getMeMock.mockRejectedValue(new Error('boom'));

    renderProfilePage();

    expect(await screen.findByText('Impossible de charger votre profil.')).toBeInTheDocument();
  });
});

describe('ProfilePage · mise à jour', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('envoie un PATCH avec les champs modifiés et confirme la réussite', async () => {
    await renderWithProfile();
    updateMeMock.mockResolvedValue(makeMe({ email: 'nouveau@example.com', firstName: 'Jeanne', lastName: null }));

    fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: 'nouveau@example.com' } });
    fireEvent.change(screen.getByLabelText('Prénom'), { target: { value: 'Jeanne' } });
    fireEvent.change(screen.getByLabelText('Nom'), { target: { value: '  ' } });
    submitProfile();

    // TanStack Query passe un contexte de mutation en second argument.
    await waitFor(() =>
      expect(updateMeMock).toHaveBeenCalledWith(
        {
          email: 'nouveau@example.com',
          firstName: 'Jeanne',
          lastName: null,
          plainPassword: undefined,
        },
        expect.anything(),
      ),
    );
    expect(await screen.findByText('Profil mis à jour avec succès.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nom')).toHaveValue('');
  });

  it('désactive le bouton pendant la requête', async () => {
    await renderWithProfile();
    updateMeMock.mockReturnValue(new Promise<MeDto>(() => undefined));

    submitProfile();

    await waitFor(() => expect(screen.getByRole('button', { name: /Enregistrer/ })).toBeDisabled());
  });

  it('affiche le message de l’API quand le PATCH échoue', async () => {
    await renderWithProfile();
    updateMeMock.mockRejectedValue(apiError(422, { message: 'Cette adresse e-mail est déjà utilisée.' }));

    fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: 'pris@example.com' } });
    submitProfile();

    expect(await screen.findByRole('alert')).toHaveTextContent('Cette adresse e-mail est déjà utilisée.');
  });
});

describe('ProfilePage · changement de mot de passe', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('refuse un mot de passe de moins de 8 caractères sans appeler l’API', async () => {
    await renderWithProfile();

    fireEvent.change(screen.getByLabelText('Nouveau mot de passe'), { target: { value: 'court' } });
    fireEvent.change(screen.getByLabelText('Confirmer'), { target: { value: 'court' } });
    submitProfile();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le nouveau mot de passe doit contenir au moins 8 caractères.',
    );
    expect(updateMeMock).not.toHaveBeenCalled();
  });

  it('refuse une confirmation différente sans appeler l’API', async () => {
    await renderWithProfile();

    fireEvent.change(screen.getByLabelText('Nouveau mot de passe'), { target: { value: 'motdepasse' } });
    fireEvent.change(screen.getByLabelText('Confirmer'), { target: { value: 'autrechose' } });
    submitProfile();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La confirmation du nouveau mot de passe ne correspond pas.',
    );
    expect(updateMeMock).not.toHaveBeenCalled();
  });

  it('envoie le nouveau mot de passe puis vide les champs', async () => {
    await renderWithProfile();
    updateMeMock.mockResolvedValue(makeMe());

    fireEvent.change(screen.getByLabelText('Nouveau mot de passe'), { target: { value: 'motdepasse' } });
    fireEvent.change(screen.getByLabelText('Confirmer'), { target: { value: 'motdepasse' } });
    submitProfile();

    await waitFor(() =>
      expect(updateMeMock).toHaveBeenCalledWith(
        expect.objectContaining({ plainPassword: 'motdepasse' }),
        expect.anything(),
      ),
    );
    await waitFor(() => expect(screen.getByLabelText('Nouveau mot de passe')).toHaveValue(''));
    expect(screen.getByLabelText('Confirmer')).toHaveValue('');
  });
});
