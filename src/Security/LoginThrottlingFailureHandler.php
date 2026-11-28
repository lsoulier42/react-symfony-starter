<?php

namespace App\Security;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Core\Exception\TooManyLoginAttemptsAuthenticationException;
use Symfony\Component\Security\Http\Authentication\AuthenticationFailureHandlerInterface;

/**
 * Distingue un blocage anti brute-force d'un simple refus d'identifiants.
 *
 * Symfony lève une TooManyLoginAttemptsAuthenticationException (code 0) que le
 * handler Lexik traduit en 401, comme un mauvais mot de passe. On délègue la
 * construction de la réponse à ce handler, puis on force un 429 avec Retry-After
 * pour que la SPA, les tests et la supervision puissent réagir différemment.
 */
final class LoginThrottlingFailureHandler implements AuthenticationFailureHandlerInterface
{
    public function __construct(
        private readonly AuthenticationFailureHandlerInterface $inner,
    ) {
    }

    public function onAuthenticationFailure(Request $request, AuthenticationException $exception): Response
    {
        $response = $this->inner->onAuthenticationFailure($request, $exception);

        if (!$exception instanceof TooManyLoginAttemptsAuthenticationException) {
            return $response;
        }

        $response->setStatusCode(Response::HTTP_TOO_MANY_REQUESTS);

        // Le corps JSON de Lexik répète le code HTTP : on l'aligne sur 429.
        if (
            $response instanceof JsonResponse
            && \is_array($payload = json_decode((string) $response->getContent(), true))
        ) {
            $payload['code'] = Response::HTTP_TOO_MANY_REQUESTS;
            $response->setData($payload);
        }

        // Le throttle expose le nombre de minutes restantes avant réouverture de la fenêtre.
        $minutes = $exception->getMessageData()['%minutes%'] ?? null;
        if (\is_int($minutes) && $minutes > 0) {
            $response->headers->set('Retry-After', (string) ($minutes * 60));
        }

        return $response;
    }
}
