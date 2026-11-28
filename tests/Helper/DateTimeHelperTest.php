<?php

namespace App\Tests\Helper;

use App\Helper\DateTimeHelper;
use PHPUnit\Framework\TestCase;

final class DateTimeHelperTest extends TestCase
{
    public function testFormatsTheFirstMonthOfTheYear(): void
    {
        self::assertSame(
            'Janvier 2026',
            DateTimeHelper::formatMonthYearFrench(new \DateTimeImmutable('2026-01-15 10:00:00')),
        );
    }

    public function testFormatsTheLastMonthOfTheYear(): void
    {
        self::assertSame(
            'Décembre 2026',
            DateTimeHelper::formatMonthYearFrench(new \DateTime('2026-12-31')),
        );
    }

    public function testCoversEveryMonthOfTheConstant(): void
    {
        self::assertCount(12, DateTimeHelper::FRENCH_MONTHS);

        foreach (DateTimeHelper::FRENCH_MONTHS as $offset => $monthName) {
            $date = new \DateTimeImmutable(sprintf('2026-%02d-01', $offset + 1));

            self::assertSame(
                sprintf('%s 2026', $monthName),
                DateTimeHelper::formatMonthYearFrench($date),
            );
        }
    }
}
