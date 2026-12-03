<?php

declare(strict_types=1);

namespace Scheduling\Service;

use DateTimeImmutable;
use InvalidArgumentException;

final class SlotCalendar
{
    private array $excluded = [];

    private const WEEKDAYS = [
        1 => 'E hënë', 2 => 'E martë', 3 => 'E mërkurë', 4 => 'E enjte',
        5 => 'E premte', 6 => 'E shtunë', 7 => 'E diel',
    ];

    public function assign(
        int $slotCount,
        string $startDate,
        array $times = ['09:00', '12:00', '15:00'],
        bool $skipWeekends = true,
        array $excludedDates = [],
    ): array {
        $this->excluded = array_fill_keys($excludedDates, true);
        if ($times === []) {
            throw new InvalidArgumentException('Duhet të paktën një orar në ditë.');
        }
        $date = DateTimeImmutable::createFromFormat('!Y-m-d', $startDate);
        if ($date === false) {
            throw new InvalidArgumentException('Data e fillimit duhet të jetë në formatin VVVV-MM-DD.');
        }

        $date   = $this->skipWeekend($date, $skipWeekends);
        $result = [];
        $timeIndex = 0;

        for ($slot = 0; $slot < $slotCount; $slot++) {
            if ($timeIndex === count($times)) {
                $timeIndex = 0;
                $date      = $this->skipWeekend($date->modify('+1 day'), $skipWeekends);
            }
            $result[] = [
                'slot'    => $slot,
                'label'   => 'T' . ($slot + 1),
                'date'    => $date->format('Y-m-d'),
                'weekday' => self::WEEKDAYS[(int) $date->format('N')],
                'time'    => $times[$timeIndex],
            ];
            $timeIndex++;
        }

        return $result;
    }

    public static function weekdayName(string $date): string
    {
        $d = DateTimeImmutable::createFromFormat('!Y-m-d', substr($date, 0, 10));
        return $d === false ? '' : self::WEEKDAYS[(int) $d->format('N')];
    }

    public static function nextMonday(?DateTimeImmutable $from = null): string
    {
        $from ??= new DateTimeImmutable('today');
        return ($from->format('N') === '1' ? $from : $from->modify('next monday'))->format('Y-m-d');
    }

    private function skipWeekend(DateTimeImmutable $date, bool $skip): DateTimeImmutable
    {
        for ($guard = 0; $guard < 3660; $guard++) {
            $weekend  = $skip && (int) $date->format('N') >= 6;
            $excluded = isset($this->excluded[$date->format('Y-m-d')]);
            if (! $weekend && ! $excluded) {
                return $date;
            }
            $date = $date->modify('+1 day');
        }
        throw new InvalidArgumentException('Nuk u gjet asnjë ditë e lirë për provime.');
    }
}
