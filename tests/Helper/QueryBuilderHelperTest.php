<?php

namespace App\Tests\Helper;

use App\Entity\User;
use App\Helper\QueryBuilderHelper;
use App\Tests\AbstractApiTestCase;
use App\Tests\Factory\UserFactory;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Query\Expr\Join;
use Doctrine\ORM\Query\Parameter;
use Doctrine\ORM\QueryBuilder;

final class QueryBuilderHelperTest extends AbstractApiTestCase
{
    private function createUserQueryBuilder(): QueryBuilder
    {
        $entityManager = self::getContainer()->get(EntityManagerInterface::class);
        \assert($entityManager instanceof EntityManagerInterface);

        return $entityManager
            ->createQueryBuilder()
            ->select('u')
            ->from(User::class, 'u');
    }

    public function testAddFieldLikeBuildsAnOrOfThreeLikePatterns(): void
    {
        $queryBuilder = QueryBuilderHelper::addFieldLike($this->createUserQueryBuilder(), 'u', 'email', 'jean');
        $dql = $queryBuilder->getDQL();

        self::assertStringContainsString("u.email LIKE '%jean%'", $dql);
        self::assertStringContainsString("u.email LIKE 'jean%'", $dql);
        self::assertStringContainsString("u.email LIKE '%jean'", $dql);
        self::assertStringContainsString(' OR ', $dql);
        self::assertStringContainsString('WHERE ', $dql);
    }

    public function testAddFieldAndWhereBindsAParameter(): void
    {
        $queryBuilder = QueryBuilderHelper::addFieldAndWhere(
            $this->createUserQueryBuilder(),
            'u',
            'email',
            'jean@example.com',
        );

        $parameter = $queryBuilder->getParameter('email');

        self::assertStringContainsString('u.email = :email', $queryBuilder->getDQL());
        self::assertInstanceOf(Parameter::class, $parameter);
        self::assertSame('jean@example.com', $parameter->getValue());
    }

    public function testAddTableJoinAddsALeftJoinByDefault(): void
    {
        $queryBuilder = QueryBuilderHelper::addTableJoin($this->createUserQueryBuilder(), 'u', 'roles', 'r');

        self::assertStringContainsString('LEFT JOIN u.roles r', $queryBuilder->getDQL());
        self::assertContains('r', $queryBuilder->getAllAliases());
    }

    public function testAddTableJoinAddsAnInnerJoinWhenAsked(): void
    {
        $queryBuilder = QueryBuilderHelper::addTableJoin(
            $this->createUserQueryBuilder(),
            'u',
            'roles',
            'r',
            Join::INNER_JOIN,
        );

        self::assertStringContainsString('INNER JOIN u.roles r', $queryBuilder->getDQL());
    }

    public function testAddTableJoinIsIdempotentForTheSameAlias(): void
    {
        $queryBuilder = $this->createUserQueryBuilder();

        QueryBuilderHelper::addTableJoin($queryBuilder, 'u', 'roles', 'r');
        QueryBuilderHelper::addTableJoin($queryBuilder, 'u', 'roles', 'r');

        self::assertSame(1, substr_count($queryBuilder->getDQL(), 'LEFT JOIN u.roles r'));
    }

    public function testAddPeriodWhereBindsBothBounds(): void
    {
        $queryBuilder = QueryBuilderHelper::addPeriodWhere(
            $this->createUserQueryBuilder(),
            '2026-01-01',
            '2026-12-31',
            'u',
            'createdAt',
        );

        $startDate = $queryBuilder->getParameter('startDate');
        $endDate = $queryBuilder->getParameter('endDate');

        self::assertStringContainsString('u.createdAt BETWEEN :startDate AND :endDate', $queryBuilder->getDQL());
        self::assertInstanceOf(Parameter::class, $startDate);
        self::assertInstanceOf(Parameter::class, $endDate);
        self::assertSame('2026-01-01', $startDate->getValue());
        self::assertSame('2026-12-31', $endDate->getValue());
    }

    public function testAddRandomElementsOrdersByRandom(): void
    {
        $queryBuilder = QueryBuilderHelper::addRandomElements($this->createUserQueryBuilder(), 'u', 5);

        self::assertStringContainsString('RANDOM() as HIDDEN rand', $queryBuilder->getDQL());
        self::assertSame(5, $queryBuilder->getMaxResults());
    }

    public function testAddRandomElementsWithoutLimitKeepsEveryRow(): void
    {
        $queryBuilder = QueryBuilderHelper::addRandomElements($this->createUserQueryBuilder(), 'u', 0);

        self::assertNull($queryBuilder->getMaxResults());
        self::assertStringContainsString('ORDER BY rand', $queryBuilder->getDQL());
    }

    public function testGetCollectionFromQueryBuilderReturnsTheResultAsCollection(): void
    {
        UserFactory::createOne(['email' => 'jean@example.com']);

        $collection = QueryBuilderHelper::getCollectionFromQueryBuilder($this->createUserQueryBuilder());

        self::assertInstanceOf(ArrayCollection::class, $collection);
        self::assertCount(1, $collection);
        self::assertInstanceOf(User::class, $collection->first());
    }
}
