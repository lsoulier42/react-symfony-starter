<?php

namespace App\Tests\Trait;

use App\Trait\SoftDeleteTrait;

/**
 * Minimal subject for SoftDeleteTraitTest: the kit ships the trait so consumer
 * entities can opt into soft deletion, nothing in src/ uses it yet.
 */
final class SoftDeletable
{
    use SoftDeleteTrait;
}
