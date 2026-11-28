<?php

namespace App\Tests\Trait;

use PHPUnit\Framework\TestCase;

final class SlugTraitTest extends TestCase
{
    public function testGeneratesTheSlugFromTheSourceWhenMissing(): void
    {
        $entity = new SluggableEntity('Mon Super Article');

        self::assertNull($entity->getSlug());

        $entity->ensureSlug();

        self::assertSame('mon-super-article', $entity->getSlug());
    }

    public function testKeepsAnExistingSlug(): void
    {
        $entity = new SluggableEntity('Mon Super Article');
        $entity->setSlug('slug-fixe');

        $entity->ensureSlug();

        self::assertSame('slug-fixe', $entity->getSlug());
    }

    public function testRegeneratesAnEmptySlug(): void
    {
        $entity = new SluggableEntity('Été déjà vu');
        $entity->setSlug('');

        $entity->ensureSlug();

        self::assertSame('ete-deja-vu', $entity->getSlug());
    }

    public function testSetSlugIsFluent(): void
    {
        $entity = new SluggableEntity('peu importe');

        self::assertSame($entity, $entity->setSlug('a-slug'));
    }
}
