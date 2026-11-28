import { AxiosError } from 'axios';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { register } from '../api/auth';
import type { MeDto } from '../api/types';
import { RegisterPage } from './RegisterPage';

vi.mock('../api/auth', () => ({ register: vi.fn() }));

const registerMock = vi.mocked(register);

function makeMe(): MeDto {
  return {
    email: 'nouveau@example.com',
    firstName: null,
    lastName: null,
    roles: ['ROLE_USER'],
    uuid: 'uuid-new',
    isActive: true,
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

/** Rend l'état transmis par la redirection vers /login lisible à l'écran. */
function LoginProbe() {
  const location = useLocation();
  const registered = (location.state as { registered?: boolean } | null)?.registered;

  return <p>{`page login — inscrit : ${registered ? 'oui' : 'non'}`}</p>;
}

function renderRegisterPage() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

function fillForm(
  values: { email?: string; firstName?: string; lastName?: string; password?: string; confirmPassword?: string } = {},
) {
  const {
    email = 'nouveau@example.com',
    firstName = 'Jeanne',
    lastName = 'Martin',
    password = 'motdepasse',
    confirmPassword = password,
  } = values;

  fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Prénom'), { target: { value: firstName } });
  fireEvent.change(screen.getByLabelText('Nom'), { target: { value: lastName } });
  fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: password } });
  fireEvent.change(screen.getByLabelText('Confirmer le mot de passe'), { target: { value: confirmPassword } });
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: /S'inscrire/ }));
}

describe('RegisterPage · validation locale', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('refuse un mot de passe de moins de 8 caractères', () => {
    renderRegisterPage();

    fillForm({ password: 'court', confirmPassword: 'court' });
    submit();

    expect(screen.getByRole('alert')).toHaveTextContent('Le mot de passe doit contenir au moins 8 caractères.');
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('refuse une confirmation différente', () => {
    renderRegisterPage();

    fillForm({ password: 'motdepasse', confirmPassword: 'autrechose' });
    submit();

    expect(screen.getByRole('alert')).toHaveTextContent('La confirmation du mot de passe ne correspond pas.');
    expect(registerMock).not.toHaveBeenCalled();
  });
});

describe('RegisterPage · succès', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('enregistre le compte puis redirige vers /login avec le drapeau registered', async () => {
    registerMock.mockResolvedValue(makeMe());
    renderRegisterPage();

    fillForm();
    submit();

    await waitFor(() =>
      expect(registerMock).toHaveBeenCalledWith({
        email: 'nouveau@example.com',
        plainPassword: 'motdepasse',
        firstName: 'Jeanne',
        lastName: 'Martin',
      }),
    );
    expect(await screen.findByText('page login — inscrit : oui')).toBeInTheDocument();
  });

  it('omet les noms laissés vides', async () => {
    registerMock.mockResolvedValue(makeMe());
    renderRegisterPage();

    fillForm({ firstName: '   ', lastName: '' });
    submit();

    await waitFor(() =>
      expect(registerMock).toHaveBeenCalledWith(
        expect.objectContaining({ firstName: undefined, lastName: undefined }),
      ),
    );
  });

  it('désactive le bouton pendant la requête', async () => {
    registerMock.mockReturnValue(new Promise<MeDto>(() => undefined));
    renderRegisterPage();

    fillForm();
    submit();

    await waitFor(() => expect(screen.getByRole('button', { name: /S'inscrire/ })).toBeDisabled());
  });
});

describe('RegisterPage · erreurs de l’API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('affiche chaque violation 422 sous le bon champ', async () => {
    registerMock.mockRejectedValue(
      apiError(422, {
        message: 'La validation a échoué.',
        violations: [
          { propertyPath: 'email', message: 'Cette adresse e-mail est déjà utilisée.' },
          { propertyPath: 'plainPassword', message: 'Le mot de passe est trop simple.' },
        ],
      }),
    );
    renderRegisterPage();

    fillForm();
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent('La validation a échoué.');

    const emailField = screen.getByLabelText('Adresse e-mail').closest('div');
    const passwordField = screen.getByLabelText('Mot de passe').closest('div');
    expect(within(emailField as HTMLElement).getByText('Cette adresse e-mail est déjà utilisée.')).toBeInTheDocument();
    expect(within(passwordField as HTMLElement).getByText('Le mot de passe est trop simple.')).toBeInTheDocument();
    // En cas d'échec on reste sur l'écran d'inscription.
    expect(screen.getByText('Créer un compte')).toBeInTheDocument();
  });

  it('affiche seulement le message global sans violations', async () => {
    registerMock.mockRejectedValue(apiError(500, { code: 500, message: 'Une erreur interne est survenue.' }));
    renderRegisterPage();

    fillForm();
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur interne est survenue.');
    expect(screen.queryByText('Cette adresse e-mail est déjà utilisée.')).not.toBeInTheDocument();
  });
});
