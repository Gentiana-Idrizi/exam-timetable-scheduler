<?php

declare(strict_types=1);

namespace Scheduling\Data;

use Random\Engine\Mt19937;
use Random\Randomizer;

final class DataGenerator
{
    public const PROGRAMS = [
        'IKS' => 'Inxhinieri Kompjuterike dhe Softuerike',
        'EAR' => 'Elektronikë, Automatikë dhe Robotikë',
        'TEL' => 'Telekomunikacion',
        'SEE' => 'Sistemet Elektroenergjetike',
    ];

    private const COURSE_NAMES = [
        1 => [
            'Matematika 1', 'Matematika 2', 'Fizika 1', 'Fizika 2', 'Bazat e elektroteknikës',
            'Programimi në C++', 'Algjebra lineare', 'Gjuha angleze', 'Bazat e kompjuterikës',
            'Qarqet digjitale', 'Matematika diskrete', 'Grafika inxhinierike',
        ],
        2 => [
            'Algoritmet dhe strukturat e të dhënave', 'Bazat e të dhënave', 'Sinjalet dhe sistemet',
            'Qarqet elektrike', 'Elektronika', 'Programimi i orientuar në objekte', 'Probabiliteti dhe statistika',
            'Arkitektura e kompjuterëve', 'Matjet elektrike', 'Teoria e fushave elektromagnetike',
            'Metodat numerike', 'Sistemet operative', 'Teoria e sistemeve', 'Makinat elektrike 1',
            'Elektronika digjitale', 'Bazat e telekomunikacionit', 'Programimi në Java', 'Teoria e informacionit',
            'Bazat e automatikës', 'Mikroprocesorët', 'Rrjetat elektrike', 'Komunikimet digjitale',
            'Matematika 3', 'Elektronika analoge',
        ],
        3 => [
            'Inxhinieria softuerike', 'Rrjetat kompjuterike', 'Inteligjenca artificiale',
            'Siguria e informacionit', 'Programimi në ueb', 'Sistemet e shpërndara', 'Kompajlerët',
            'Automatika', 'Robotika', 'Sistemet e kontrollit', 'Mikrokontrollerët',
            'Komunikimet pa tel', 'Antenat dhe propagimi', 'Rrjetat telekomunikuese',
            'Sistemet e energjisë', 'Elektronika e fuqisë', 'Mbrojtja rele', 'Burimet e ripërtëritshme',
            'Përpunimi i sinjaleve digjitale', 'Mësimi makinerik',
        ],
    ];

    public function generate(int $courseCount, int $studentCount, int $programCount = 3, int $years = 3, int $seed = 42): array
    {
        $courseCount  = max(2, $courseCount);
        $studentCount = max(1, $studentCount);
        $programCount = max(1, min($programCount, count(self::PROGRAMS)));
        $years        = max(1, min($years, 3));

        $random   = new Randomizer(new Mt19937($seed));
        $programs = array_slice(array_keys(self::PROGRAMS), 0, $programCount);

        $groups = [];
        for ($year = 1; $year <= $years; $year++) {
            if ($year === 1) {
                $groups[] = ['program' => 'PER', 'year' => 1];
            } else {
                foreach ($programs as $program) {
                    $groups[] = ['program' => $program, 'year' => $year];
                }
            }
        }

        $courses       = [];
        $coursesByGroup = [];
        $nameIndex     = [1 => 0, 2 => 0, 3 => 0];
        $counter       = [];
        for ($i = 0; $i < $courseCount; $i++) {
            $group   = $groups[$i % count($groups)];
            $year    = $group['year'];
            $program = $group['program'];
            $pool    = self::COURSE_NAMES[$year];
            $name    = $pool[$nameIndex[$year]] ?? sprintf('Lëndë zgjedhore %d.%d', $year, $nameIndex[$year] - count($pool) + 1);
            $nameIndex[$year]++;

            $key            = $program . $year;
            $counter[$key]  = ($counter[$key] ?? 0) + 1;
            $code           = sprintf('%s-%d%02d', $program, $year, $counter[$key]);

            $courses[]              = ['code' => $code, 'name' => $name, 'program' => $program, 'year' => $year];
            $coursesByGroup[$key][] = $code;
        }

        $students    = [];
        $enrollments = [];
        $usedIds     = [];
        for ($s = 0; $s < $studentCount; $s++) {
            do {
                $id = sprintf('%02d07191%05d', $random->getInt(19, 25), $random->getInt(0, 99999));
            } while (isset($usedIds[$id]));
            $usedIds[$id] = true;

            $year    = $random->getInt(1, $years);
            $program = $programs[$random->getInt(0, count($programs) - 1)];
            $students[] = ['id' => $id, 'program' => $program, 'year' => $year];

            $own    = $coursesByGroup[$year === 1 ? 'PER1' : $program . $year] ?? [];
            $chosen = [];

            if ($own !== []) {
                $take = min(count($own), $random->getInt(3, 6));
                foreach ($this->pick($random, $own, $take) as $code) {
                    $chosen[$code] = true;
                }
            }

            if ($year > 1 && $random->getInt(1, 100) <= 12) {
                $previousYear = $random->getInt(1, $year - 1);
                $previous     = $coursesByGroup[$previousYear === 1 ? 'PER1' : $program . $previousYear] ?? [];
                foreach ($this->pick($random, $previous, min(count($previous), $random->getInt(1, 100) <= 75 ? 1 : 2)) as $code) {
                    $chosen[$code] = true;
                }
            }

            if ($year > 1 && count($programs) > 1 && $random->getInt(1, 100) <= 5) {
                $other  = $programs[$random->getInt(0, count($programs) - 1)];
                $extra  = $coursesByGroup[$other . $year] ?? [];
                foreach ($this->pick($random, $extra, min(count($extra), 1)) as $code) {
                    $chosen[$code] = true;
                }
            }

            foreach (array_keys($chosen) as $code) {
                $enrollments[] = ['student' => $id, 'course' => (string) $code];
            }
        }

        return ['courses' => $courses, 'students' => $students, 'enrollments' => $enrollments];
    }

    private function pick(Randomizer $random, array $items, int $count): array
    {
        if ($count <= 0 || $items === []) {
            return [];
        }
        $shuffled = $random->shuffleArray($items);
        return array_slice($shuffled, 0, $count);
    }
}
