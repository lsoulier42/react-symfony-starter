<?php

namespace App\Tests\DataFixtures;

use App\DataFixtures\UserFixtures;
use App\Entity\User;
use Doctrine\Persistence\ObjectManager;
use PHPUnit\Framework\TestCase;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class UserFixturesTest extends TestCase
{
    public function testLoadPersistsAnAdminThreeUsersAndAnInactiveAccount(): void
    {
        $hasher = $this->createStub(UserPasswordHasherInterface::class);
        $hasher->method('hashPassword')->willReturn('hashed-password');

        $manager = $this->createMock(ObjectManager::class);
        $persisted = [];
        $manager
            ->expects(self::exactly(5))
            ->method('persist')
            ->willReturnCallback(static function (object $entity) use (&$persisted): void {
                $persisted[] = $entity;
            });
        $manager->expects(self::once())->method('flush');

        (new UserFixtures($hasher))->load($manager);

        /** @var list<User> $users */
        $users = array_values(array_filter($persisted, static fn (object $entity): bool => $entity instanceof User));

        self::assertSame([
            'admin@example.com',
            'user1@example.com',
            'user2@example.com',
            'user3@example.com',
            'inactive@example.com',
        ], array_map(static fn (User $user): string => (string) $user->getEmail(), $users));

        $admin = self::userWithEmail($users, 'admin@example.com');
        // getRoles() appends ROLE_USER to the stored roles.
        self::assertSame(['ROLE_ADMIN', 'ROLE_USER'], $admin->getRoles());
        self::assertSame('hashed-password', $admin->getPassword());
        self::assertSame('Admin', $admin->getFirstName());
        self::assertSame('Starter', $admin->getLastName());
        self::assertTrue($admin->isActive());

        self::assertFalse(self::userWithEmail($users, 'inactive@example.com')->isActive());
    }

    /**
     * @param list<User> $users
     */
    private static function userWithEmail(array $users, string $email): User
    {
        foreach ($users as $user) {
            if ($email === $user->getEmail()) {
                return $user;
            }
        }

        self::fail(sprintf('Aucun utilisateur persisté avec l’email %s.', $email));
    }
}
