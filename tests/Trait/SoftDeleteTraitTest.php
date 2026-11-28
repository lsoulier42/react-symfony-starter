<?php

namespace App\Tests\Trait;

use PHPUnit\Framework\TestCase;

final class SoftDeleteTraitTest extends TestCase
{
    public function testIsNotDeletedByDefault(): void
    {
        $entity = new SoftDeletable();

        self::assertNull($entity->getDeletedAt());
        self::assertFalse($entity->isDeleted());
    }

    public function testSoftDeleteSetsATimestamp(): void
    {
        $entity = new SoftDeletable();

        self::assertSame($entity, $entity->softDelete());
        self::assertInstanceOf(\DateTimeImmutable::class, $entity->getDeletedAt());
        self::assertTrue($entity->isDeleted());
    }

    public function testSoftDeleteIsIdempotent(): void
    {
        $entity = new SoftDeletable();
        $entity->softDelete();
        $firstDeletion = $entity->getDeletedAt();

        $entity->softDelete();

        self::assertSame($firstDeletion, $entity->getDeletedAt());
    }

    public function testRestoreClearsTheTimestamp(): void
    {
        $entity = new SoftDeletable();
        $entity->softDelete();

        self::assertSame($entity, $entity->restore());
        self::assertNull($entity->getDeletedAt());
        self::assertFalse($entity->isDeleted());
    }
}
