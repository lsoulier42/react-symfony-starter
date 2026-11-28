<?php

namespace App\Tests\Security;

use App\Entity\User;
use App\Security\UserChecker;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Security\Core\Exception\DisabledException;
use Symfony\Component\Security\Core\User\InMemoryUser;

final class UserCheckerTest extends TestCase
{
    public function testInactiveAccountIsRejectedBeforeAuthentication(): void
    {
        $user = new User();
        $user->setEmail('inactive@example.com');
        $user->setIsActive(false);

        try {
            (new UserChecker())->checkPreAuth($user);
            self::fail('Un compte désactivé doit être refusé.');
        } catch (DisabledException $exception) {
            self::assertSame($user, $exception->getUser());
            self::assertSame('Account is disabled.', $exception->getMessage());
        }
    }

    public function testActiveAccountPassesTheCheck(): void
    {
        $this->expectNotToPerformAssertions();

        $user = new User();
        $user->setEmail('active@example.com');
        $user->setIsActive(true);

        (new UserChecker())->checkPreAuth($user);
    }

    public function testForeignUserImplementationIsIgnored(): void
    {
        $this->expectNotToPerformAssertions();

        $checker = new UserChecker();
        $foreignUser = new InMemoryUser('someone', 'password');

        $checker->checkPreAuth($foreignUser);
        $checker->checkPostAuth($foreignUser);
    }

    public function testPostAuthAcceptsAnAppUserEvenWhenInactive(): void
    {
        $this->expectNotToPerformAssertions();

        $user = new User();
        $user->setEmail('inactive@example.com');
        $user->setIsActive(false);

        (new UserChecker())->checkPostAuth($user);
    }
}
