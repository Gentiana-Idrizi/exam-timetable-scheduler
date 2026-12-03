<?php

declare(strict_types=1);

namespace Scheduling\Service;

use Scheduling\Algorithm\ColoringResult;
use Scheduling\Algorithm\ConflictGraph;
use Scheduling\Algorithm\DSatur;
use Scheduling\Algorithm\Greedy;
use Scheduling\Algorithm\ScheduleValidator;

final class SolverService
{
    public const ALGORITHMS = ['dsatur', 'greedy', 'welsh-powell'];

    public function __construct(private readonly SlotCalendar $calendar = new SlotCalendar())
    {
    }

    public static function buildGraph(array $courses, array $enrollments): ConflictGraph
    {
        $graph = ConflictGraph::fromEnrollments($enrollments);
        foreach ($courses as $course) {
            $graph->addNode($course['code']);
        }
        return $graph;
    }

    public static function algorithm(string $name): DSatur|Greedy
    {
        return match ($name) {
            'greedy'       => new Greedy(Greedy::ORDER_INPUT),
            'welsh-powell' => new Greedy(Greedy::ORDER_LARGEST_FIRST),
            default        => new DSatur(),
        };
    }

    public function solveForDisplay(
        array $courses,
        array $enrollments,
        string $startDate,
        array $times,
        bool $skipWeekends = true,
        bool $withSteps = true,
    ): array {
        $graph = self::buildGraph($courses, $enrollments);

        $dsatur       = new DSatur();
        $dsaturTimed  = $dsatur->solve($graph, false);
        $dsaturResult = $withSteps ? $dsatur->solve($graph, true)->withTime($dsaturTimed->timeMs) : $dsaturTimed;
        $greedy       = (new Greedy(Greedy::ORDER_INPUT))->solve($graph);
        $welshPowell  = (new Greedy(Greedy::ORDER_LARGEST_FIRST))->solve($graph);

        $nodes = $this->nodes($courses, $enrollments, $graph);
        $byCode = array_column($nodes, null, 'code');

        return [
            'stats'     => $this->stats($graph, $enrollments, count($courses)),
            'graph'     => ['nodes' => $nodes, 'edges' => $graph->edges()],
            'results'   => [
                'dsatur'      => $this->resultToArray($graph, $dsaturResult, $withSteps),
                'greedy'      => $this->resultToArray($graph, $greedy, false),
                'welshPowell' => $this->resultToArray($graph, $welshPowell, false),
            ],
            'timetable' => $this->timetable($dsaturResult, $byCode, $startDate, $times, $skipWeekends),
        ];
    }

    public function timetable(
        ColoringResult $result,
        array $coursesByCode,
        string $startDate,
        array $times,
        bool $skipWeekends = true,
        array $excludedDates = [],
    ): array {
        $calendar  = $this->calendar->assign($result->slotCount(), $startDate, $times, $skipWeekends, $excludedDates);
        $timetable = [];
        foreach ($result->coursesBySlot() as $slot => $codes) {
            $timetable[] = $calendar[$slot] + [
                'courses' => array_map(static fn (string $code): array => $coursesByCode[$code], $codes),
            ];
        }
        return $timetable;
    }

    public function nodes(array $courses, array $enrollments, ConflictGraph $graph): array
    {
        $students = [];
        foreach ($enrollments as $row) {
            $students[$row['course']] = ($students[$row['course']] ?? 0) + 1;
        }
        return array_map(static fn (array $c): array => [
            'code'     => $c['code'],
            'name'     => $c['name'],
            'program'  => $c['program'],
            'year'     => $c['year'],
            'students' => $students[$c['code']] ?? 0,
            'degree'   => $graph->degree($c['code']),
        ], $courses);
    }

    public function stats(ConflictGraph $graph, array $enrollments, int $courseCount): array
    {
        $students = [];
        foreach ($enrollments as $row) {
            $students[$row['student']] = true;
        }
        return [
            'students'    => count($students),
            'courses'     => $courseCount,
            'enrollments' => count($enrollments),
            'edges'       => $graph->edgeCount(),
            'density'     => round($graph->density(), 4),
            'maxDegree'   => $graph->maxDegree(),
        ];
    }

    public function resultToArray(ConflictGraph $graph, ColoringResult $result, bool $withSteps): array
    {
        $conflicts = (new ScheduleValidator())->conflicts($graph, $result->colors);
        return $result->toArray($withSteps) + [
            'valid'     => $conflicts === [],
            'conflicts' => count($conflicts),
        ];
    }

    public function daySchedule(
        ColoringResult $dayColoring,
        array $coursesByCode,
        string $startDate,
        array $times,
        bool $skipWeekends = true,
        array $excludedDates = [],
    ): array {
        $days     = $this->calendar->assign($dayColoring->slotCount(), $startDate, [$times[0]], $skipWeekends, $excludedDates);
        $colors   = [];
        $calendar = [];
        $slot     = 0;
        $size     = fn (string $code): int => (int) ($coursesByCode[$code]['students'] ?? 0);

        foreach ($dayColoring->coursesBySlot() as $day => $codes) {
            usort($codes, fn (string $a, string $b): int => ($size($b) <=> $size($a)) ?: strcmp($a, $b));
            $load   = array_fill(0, count($times), 0);
            $byTime = [];
            foreach ($codes as $code) {
                $t = (int) array_search(min($load), $load, true);
                $load[$t]    += $size($code);
                $byTime[$t][] = $code;
            }
            ksort($byTime);
            foreach ($byTime as $t => $list) {
                $calendar[] = ['slot' => $slot, 'date' => $days[$day]['date'], 'time' => $times[$t]];
                foreach ($list as $code) {
                    $colors[$code] = $slot;
                }
                $slot++;
            }
        }

        return [
            'result'   => new ColoringResult($dayColoring->algorithm, $colors, [], $dayColoring->timeMs),
            'calendar' => $calendar,
        ];
    }
}
