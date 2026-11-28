<?php

namespace App\Tests\Helper;

use App\Helper\SluggerHelper;
use PHPUnit\Framework\TestCase;

final class SluggerHelperTest extends TestCase
{
    public function testSlugifiesAndLowercases(): void
    {
        self::assertSame('mon-super-article', SluggerHelper::slugify('Mon Super Article'));
    }

    public function testRemovesAccents(): void
    {
        self::assertSame('ete-deja-vu', SluggerHelper::slugify('Été déjà vu'));
    }

    public function testAcceptsACustomSeparator(): void
    {
        self::assertSame('mon_super_article', SluggerHelper::slugify('Mon Super Article', '_'));
    }
}
