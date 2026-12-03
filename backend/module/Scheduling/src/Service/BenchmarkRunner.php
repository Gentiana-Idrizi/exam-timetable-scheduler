<?php

declare(strict_types=1);

namespace Scheduling\Service;

use Scheduling\Algorithm\ConflictGraph;
use Scheduling\Algorithm\DSatur;
use Scheduling\Algorithm\Greedy;
use Scheduling\Algorithm\ScheduleValidator;
use Scheduling\Data\DataGenerator;

final class BenchmarkRunner
{
    public const DEFAULT_SCENARIOS = [
        ['courses' => 20,  'students' => 200],
        ['courses' => 40,  'students' => 600],
        ['courses' => 60,  'students' => 1200],
        ['courses' => 80,  'students' => 2000],
        ['courses' => 120, 'students' => 4000],
        ['courses' => 160, 'students' => 6000],
        ['courses' => 200, 'students' => 8000],
    ];

    public function run(array $scenarios, int $repeats = 5, int $programs = 4, int $years = 3, int $timingRuns = 3): array
    {
        $generator = new DataGenerator();
        $validator = new ScheduleValidator();
        $algorithms = [
            'dsatur'      => static fn (): DSatur => new DSatur(),
            'greedy'      => static fn (): Greedy => new Greedy(Greedy::ORDER_INPUT),
            'welshPowell' => static fn (): Greedy => new Greedy(Greedy::ORDER_LARGEST_FIRST),
        ];

        $rows = [];
        foreach ($scenarios as $scenario) {
            $acc = [];
            $edges = $density = $enrollments = 0.0;

            for ($r = 1; $r <= $repeats; $r++) {
                $data  = $generator->generate($scenario['courses'], $scenario['students'], $programs, $years, $r);
                $graph = ConflictGraph::fromEnrollments($data['enrollments']);
                foreach ($data['courses'] as $course) {
                    $graph->addNode($course['code']);
                }
                $edges       += $graph->edgeCount();
                $density     += $graph->density();
                $enrollments += count($data['enrollments']);

                foreach ($algorithms as $key => $make) {
                    $best = null;
                    $result = null;
                    for ($t = 0; $t < $timingRuns; $t++) {
                        $result = $make()->solve($graph);
                        $best   = $best === null ? $result->timeMs : min($best, $result->timeMs);
                    }
                    $acc[$key]['slots'][] = $result->slotCount();
                    $acc[$key]['time'][]  = (float) $best;
                    $acc[$key]['valid'][] = $validator->isValid($graph, $result->colors);
                }
            }

            $row = [
                'courses'     => $scenario['courses'],
                'students'    => $scenario['students'],
                'enrollments' => (int) round($enrollments / $repeats),
                'edges'       => (int) round($edges / $repeats),
                'density'     => round($density / $repeats, 4),
                'repeats'     => $repeats,
            ];
            foreach ($acc as $key => $values) {
                $row[$key] = [
                    'avgSlots' => round(array_sum($values['slots']) / $repeats, 2),
                    'minSlots' => min($values['slots']),
                    'maxSlots' => max($values['slots']),
                    'avgTimeMs' => round(array_sum($values['time']) / $repeats, 4),
                    'allValid' => ! in_array(false, $values['valid'], true),
                ];
            }
            $row['dsaturBetterThanGreedy'] = count(array_filter(
                array_keys($acc['dsatur']['slots']),
                static fn (int $i): bool => $acc['dsatur']['slots'][$i] < $acc['greedy']['slots'][$i],
            ));
            $rows[] = $row;
        }

        return $rows;
    }
}
