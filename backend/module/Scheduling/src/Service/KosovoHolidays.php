<?php

declare(strict_types=1);

namespace Scheduling\Service;

use DateTimeImmutable;

final class KosovoHolidays
{
    private const FIXED = [
        '01-01' => 'Viti i Ri',
        '01-02' => 'Viti i Ri (dita e dytë)',
        '01-07' => 'Krishtlindjet Ortodokse',
        '02-17' => 'Dita e Pavarësisë',
        '04-09' => 'Dita e Kushtetutës',
        '05-01' => 'Dita Ndërkombëtare e Punës',
        '05-09' => 'Dita e Evropës',
        '12-25' => 'Krishtlindjet Katolike',
    ];

    public function forYear(int $year): array
    {
        $list = [];
        foreach (self::FIXED as $monthDay => $name) {
            $list[] = ['date' => "$year-$monthDay", 'name' => $name];
        }

        $catholic  = self::catholicEaster($year);
        $orthodox  = self::orthodoxEaster($year);
        $list[] = ['date' => $catholic->modify('+1 day')->format('Y-m-d'), 'name' => 'Pashkët Katolike (e hëna)'];
        $list[] = ['date' => $orthodox->modify('+1 day')->format('Y-m-d'), 'name' => 'Pashkët Ortodokse (e hëna)'];

        $taken = array_column($list, 'date');
        foreach ($list as $holiday) {
            $date = new DateTimeImmutable($holiday['date']);
            if ((int) $date->format('N') < 6) {
                continue;
            }
            $observed = $date->modify('next monday');
            while (in_array($observed->format('Y-m-d'), $taken, true)) {
                $observed = $observed->modify('+1 day');
            }
            $taken[] = $observed->format('Y-m-d');
            $list[]  = ['date' => $observed->format('Y-m-d'), 'name' => $holiday['name'] . ' (pushim i zhvendosur)'];
        }

        usort($list, static fn (array $a, array $b): int => strcmp($a['date'], $b['date']));
        return $list;
    }

    public static function catholicEaster(int $year): DateTimeImmutable
    {
        $a = $year % 19;
        $b = intdiv($year, 100);
        $c = $year % 100;
        $d = intdiv($b, 4);
        $e = $b % 4;
        $f = intdiv($b + 8, 25);
        $g = intdiv($b - $f + 1, 3);
        $h = (19 * $a + $b - $d - $g + 15) % 30;
        $i = intdiv($c, 4);
        $k = $c % 4;
        $l = (32 + 2 * $e + 2 * $i - $h - $k) % 7;
        $m = intdiv($a + 11 * $h + 22 * $l, 451);
        $month = intdiv($h + $l - 7 * $m + 114, 31);
        $day   = (($h + $l - 7 * $m + 114) % 31) + 1;
        return new DateTimeImmutable(sprintf('%04d-%02d-%02d', $year, $month, $day));
    }

    public static function orthodoxEaster(int $year): DateTimeImmutable
    {
        $a = $year % 4;
        $b = $year % 7;
        $c = $year % 19;
        $d = (19 * $c + 15) % 30;
        $e = (2 * $a + 4 * $b - $d + 34) % 7;
        $month = intdiv($d + $e + 114, 31);
        $day   = (($d + $e + 114) % 31) + 1;
        return (new DateTimeImmutable(sprintf('%04d-%02d-%02d', $year, $month, $day)))->modify('+13 days');
    }
}
