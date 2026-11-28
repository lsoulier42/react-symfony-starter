<?php

namespace App\Tests\Trait;

use App\Entity\AbstractEntity;
use App\Trait\SlugTrait;

/**
 * Minimal subject for SlugTraitTest: the kit ships the trait so consumer
 * entities can opt into slugs, nothing in src/ uses it yet.
 */
final class SluggableEntity extends AbstractEntity
{
    use SlugTrait;

    public function __construct(private readonly string $slugSource)
    {
        parent::__construct();
    }

    public function getSlugSource(): string
    {
        return $this->slugSource;
    }
}
