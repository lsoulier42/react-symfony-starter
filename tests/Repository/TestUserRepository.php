<?php

namespace App\Tests\Repository;

use App\Entity\User;
use App\Repository\AbstractRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * Exposes the base repository as-is (no override) so AbstractRepository's own
 * findOneByUuid() can be exercised: UserRepository overrides it.
 *
 * @extends AbstractRepository<User>
 */
final class TestUserRepository extends AbstractRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, User::class);
    }
}
