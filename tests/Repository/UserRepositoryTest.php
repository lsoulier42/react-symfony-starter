<?php

namespace App\Tests\Repository;

use App\Entity\User;
use App\Repository\UserRepository;
use App\Tests\AbstractApiTestCase;
use App\Tests\Factory\UserFactory;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\Persistence\ManagerRegistry;

final class UserRepositoryTest extends AbstractApiTestCase
{
    private static function repository(): UserRepository
    {
        $repository = self::getContainer()->get(UserRepository::class);
        \assert($repository instanceof UserRepository);

        return $repository;
    }

    private static function entityManager(): EntityManagerInterface
    {
        $entityManager = self::getContainer()->get(EntityManagerInterface::class);
        \assert($entityManager instanceof EntityManagerInterface);

        return $entityManager;
    }

    private static function createUser(string $email): User
    {
        $user = new User();
        $user->setEmail($email);
        $user->setPassword('hashed-password');

        return $user;
    }

    public function testCreateOrUpdatePersistsAndFlushesANewEntity(): void
    {
        $user = self::createUser('repo-create@example.com');

        self::repository()->createOrUpdate($user);

        self::assertNotNull($user->getId());
        self::assertSame($user->getId(), self::repository()->findOneByEmail('repo-create@example.com')?->getId());
    }

    public function testCreateOrUpdateWithoutFlushLeavesTheEntityPending(): void
    {
        $user = self::createUser('repo-pending@example.com');

        self::repository()->createOrUpdate($user, false);

        // L'id vient d'une séquence, réservée dès persist() : on vérifie donc l'unité
        // de travail plutôt que l'id, qui n'est pas un indicateur de flush ici.
        self::assertContains($user, self::entityManager()->getUnitOfWork()->getScheduledEntityInsertions());
    }

    public function testCreateOrUpdateUpdatesAnExistingEntity(): void
    {
        $repository = self::repository();
        $user = self::createUser('repo-update@example.com');
        $repository->createOrUpdate($user);

        $user->setFirstName('Modifié');
        $repository->createOrUpdate($user);

        $entityManager = self::entityManager();
        $entityManager->clear();

        self::assertSame('Modifié', $repository->findOneByEmail('repo-update@example.com')?->getFirstName());
    }

    public function testRemoveDeletesAndFlushes(): void
    {
        $repository = self::repository();
        $user = self::createUser('repo-delete@example.com');
        $repository->createOrUpdate($user);

        $repository->remove($user);

        self::assertNull($repository->findOneByEmail('repo-delete@example.com'));
    }

    public function testRemoveWithoutFlushOnlySchedulesTheDeletion(): void
    {
        $repository = self::repository();
        $user = self::createUser('repo-delete-pending@example.com');
        $repository->createOrUpdate($user);

        $repository->remove($user, false);

        $entityManager = self::entityManager();
        self::assertContains($user, $entityManager->getUnitOfWork()->getScheduledEntityDeletions());

        $entityManager->flush();

        self::assertNull($repository->findOneByEmail('repo-delete-pending@example.com'));
    }

    public function testFindOneByUuidReturnsTheMatchingUser(): void
    {
        $user = UserFactory::createOne(['email' => 'repo-uuid@example.com']);

        $found = self::repository()->findOneByUuid((string) $user->getUuid());

        self::assertNotNull($found);
        self::assertSame('repo-uuid@example.com', $found->getEmail());
    }

    public function testFindOneByUuidReturnsNullForAnUnknownUuid(): void
    {
        self::assertNull(self::repository()->findOneByUuid('00000000-0000-4000-8000-000000000000'));
    }

    public function testBaseFindOneByUuidIsAlsoAvailableWithoutOverride(): void
    {
        $user = UserFactory::createOne(['email' => 'repo-base-uuid@example.com']);
        $registry = self::getContainer()->get(ManagerRegistry::class);
        \assert($registry instanceof ManagerRegistry);

        $found = (new TestUserRepository($registry))->findOneByUuid((string) $user->getUuid());

        self::assertNotNull($found);
        self::assertSame('repo-base-uuid@example.com', $found->getEmail());
    }
}
