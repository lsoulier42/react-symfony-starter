<?php

namespace App\Tests\Controller;

use App\Controller\MeController;
use App\Dto\MePayload;
use App\Repository\UserRepository;
use Doctrine\ORM\EntityManagerInterface;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class MeControllerTest extends TestCase
{
    /**
     * The firewall guarantees an authenticated user; the controller still guards
     * against a null #[CurrentUser], which can only be reached by calling it directly.
     */
    public function testUpdateWithoutAuthenticatedUserReturnsUnauthorized(): void
    {
        $controller = new MeController();

        $response = $controller->update(
            null,
            new MePayload(),
            $this->createStub(EntityManagerInterface::class),
            $this->createStub(UserPasswordHasherInterface::class),
            $this->createStub(UserRepository::class),
        );

        self::assertSame(Response::HTTP_UNAUTHORIZED, $response->getStatusCode());
    }
}
