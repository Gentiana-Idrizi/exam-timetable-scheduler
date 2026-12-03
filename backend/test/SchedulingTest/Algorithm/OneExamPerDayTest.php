<?php

declare(strict_types=1);

namespace SchedulingTest\Algorithm;

use PHPUnit\Framework\TestCase;
use Scheduling\Algorithm\DSatur;
use Scheduling\Data\DataGenerator;
use Scheduling\Service\SolverService;

final class OneExamPerDayTest extends TestCase
{
    public function testNoStudentHasTwoExamsOnTheSameDay(): void
    {
        $data   = (new DataGenerator())->generate(48, 1000, 4, 3, 5);
        $graph  = SolverService::buildGraph($data['courses'], $data['enrollments']);
        $solver = new SolverService();
        $byCode = array_column($solver->nodes($data['courses'], $data['enrollments'], $graph), null, 'code');
        $days   = (new DSatur())->solve($graph, false);

        $plan = $solver->daySchedule($days, $byCode, '2027-02-01', ['09:00', '12:00', '15:00'], true, ['2027-02-17']);

        $dateOfSlot = array_column($plan['calendar'], 'date', 'slot');
        $examsPerStudentDay = [];
        foreach ($data['enrollments'] as $e) {
            $date = $dateOfSlot[$plan['result']->colors[$e['course']]];
            $key  = $e['student'] . '|' . $date;
            $examsPerStudentDay[$key] = ($examsPerStudentDay[$key] ?? 0) + 1;
        }

        self::assertSame(1, max($examsPerStudentDay));
        self::assertCount($days->slotCount(), array_unique($dateOfSlot));
        self::assertCount(48, $plan['result']->colors);
        self::assertNotContains('2027-02-17', $dateOfSlot);
        self::assertGreaterThan($days->slotCount(), count($plan['calendar']));
    }
}
