<?php

declare(strict_types=1);

namespace SchedulingTest\Data;

use PHPUnit\Framework\TestCase;
use Scheduling\Service\KosovoHolidays;
use Scheduling\Service\SlotCalendar;

final class KosovoHolidaysTest extends TestCase
{
    public function testEasterDatesAreCalculated(): void
    {
        self::assertSame('2025-04-20', KosovoHolidays::catholicEaster(2025)->format('Y-m-d'));
        self::assertSame('2026-04-05', KosovoHolidays::catholicEaster(2026)->format('Y-m-d'));
        self::assertSame('2027-03-28', KosovoHolidays::catholicEaster(2027)->format('Y-m-d'));
        self::assertSame('2025-04-20', KosovoHolidays::orthodoxEaster(2025)->format('Y-m-d'));
        self::assertSame('2026-04-12', KosovoHolidays::orthodoxEaster(2026)->format('Y-m-d'));
        self::assertSame('2027-05-02', KosovoHolidays::orthodoxEaster(2027)->format('Y-m-d'));
    }

    public function testHolidays2027WithWeekendShift(): void
    {
        $dates = array_column((new KosovoHolidays())->forYear(2027), 'date');
        self::assertContains('2027-01-01', $dates);
        self::assertContains('2027-01-04', $dates);
        self::assertContains('2027-02-17', $dates);
        self::assertContains('2027-12-27', $dates);
    }

    public function testScheduleSkipsExcludedDays(): void
    {
        $slots = (new SlotCalendar())->assign(3, '2027-01-04', ['09:00'], true, ['2027-01-04', '2027-01-07']);
        self::assertSame(['2027-01-05', '2027-01-06', '2027-01-08'], array_column($slots, 'date'));
    }
}
