<?php

namespace App\Tests\Api;

use App\Entity\User;
use App\Tests\AbstractApiTestCase;
use App\Tests\Factory\UserFactory;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class LoginTest extends AbstractApiTestCase
{
    /**
     * @param list<string> $roles
     */
    private function createUser(
        string $email = 'user@example.com',
        bool $active = true,
        array $roles = ['ROLE_USER'],
    ): void {
        $hasher = self::getContainer()->get(UserPasswordHasherInterface::class);
        UserFactory::createOne([
            'email' => $email,
            'password' => $hasher->hashPassword(new User(), 'secret'),
            'roles' => $roles,
            'isActive' => $active,
        ]);
    }

    public function testLoginReturnsToken(): void
    {
        $this->createUser();

        $response = static::createClient()->request('POST', '/api/login', [
            'json' => ['email' => 'user@example.com', 'password' => 'secret'],
        ]);

        $this->assertResponseStatusCodeSame(200);
        $this->assertArrayHasKey('token', $response->toArray());
    }

    public function testLoginWithBadCredentialsReturns401(): void
    {
        $this->createUser();

        static::createClient()->request('POST', '/api/login', [
            'json' => ['email' => 'user@example.com', 'password' => 'wrong'],
        ]);

        $this->assertResponseStatusCodeSame(401);
    }

    public function testLoginOfDisabledUserReturns401(): void
    {
        $this->createUser(active: false);

        static::createClient()->request('POST', '/api/login', [
            'json' => ['email' => 'user@example.com', 'password' => 'secret'],
        ]);

        $this->assertResponseStatusCodeSame(401);
    }

    public function testTooManyFailedLoginsReturns429(): void
    {
        $this->createUser();

        $client = static::createClient();

        // login_throttling (config/packages/security.yaml) : 5 tentatives par email + IP
        // et par minute. Les échecs consomment la fenêtre, d'où les 401 successifs.
        for ($attempt = 0; $attempt < 5; ++$attempt) {
            $client->request('POST', '/api/login', [
                'json' => ['email' => 'user@example.com', 'password' => 'wrong'],
            ]);

            $this->assertResponseStatusCodeSame(401);
        }

        // Fenêtre épuisée : même le bon mot de passe est refusé avec un 429 explicite.
        $client->request('POST', '/api/login', [
            'json' => ['email' => 'user@example.com', 'password' => 'secret'],
        ]);

        $this->assertResponseStatusCodeSame(429);
        $this->assertResponseHeaderSame('Retry-After', '60');
        $this->assertJsonContains(['code' => 429]);
    }

    public function testLoginWithoutCredentialsReturns401(): void
    {
        static::createClient()->request('POST', '/api/login', [
            'json' => ['email' => '', 'password' => ''],
        ]);

        $this->assertResponseStatusCodeSame(401);
    }
}
