<?php

declare(strict_types=1);

namespace SchedulingTest\Algorithm;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Scheduling\Algorithm\ConflictGraph;
use Scheduling\Algorithm\DSatur;
use Scheduling\Algorithm\Greedy;
use Scheduling\Algorithm\ScheduleValidator;
use Scheduling\Data\DataGenerator;

final class ColoringAlgorithmsTest extends TestCase
{
    public static function knownGraphs(): array
    {
        return [
            'even cycle C6'   => [GraphFixtures::cycle(6), 2],
            'odd cycle C7'    => [GraphFixtures::cycle(7), 3],
            'complete K5'     => [GraphFixtures::complete(5), 5],
            'crown n=5'       => [GraphFixtures::crown(5), 2],
        ];
    }

    #[DataProvider('knownGraphs')]
    public function testDSaturFindsOptimalColoringOnKnownGraphs(ConflictGraph $graph, int $expected): void
    {
        $result = (new DSatur())->solve($graph);

        self::assertSame($expected, $result->slotCount());
        self::assertTrue((new ScheduleValidator())->isValid($graph, $result->colors));
        self::assertCount($graph->nodeCount(), $result->steps);
    }

    public function testGreedyWithBadOrderUsesMoreSlots(): void
    {
        $graph  = GraphFixtures::crown(5);
        $greedy = (new Greedy(Greedy::ORDER_INPUT))->solve($graph);
        $dsatur = (new DSatur())->solve($graph);

        self::assertSame(5, $greedy->slotCount());
        self::assertSame(2, $dsatur->slotCount());
        self::assertTrue((new ScheduleValidator())->isValid($graph, $greedy->colors));
    }

    public function testDSaturIsDeterministic(): void
    {
        $graph = GraphFixtures::cycle(9);
        self::assertSame((new DSatur())->solve($graph)->colors, (new DSatur())->solve($graph)->colors);
    }

    public function testFirstStepPicksCourseWithHighestDegree(): void
    {
        $graph = new ConflictGraph();
        $graph->addEdge('A', 'B');
        $graph->addEdge('A', 'C');
        $graph->addEdge('A', 'D');
        $graph->addEdge('B', 'C');

        $steps = (new DSatur())->solve($graph)->steps;
        self::assertSame('A', $steps[0]['node']);
        self::assertSame(0, $steps[0]['color']);
        self::assertNotEmpty($steps[0]['explanation']);
    }

    public function testGeneratedDataIsSolvedWithoutConflicts(): void
    {
        $data  = (new DataGenerator())->generate(40, 800, 3, 3, 7);
        $graph = ConflictGraph::fromEnrollments($data['enrollments']);
        $validator = new ScheduleValidator();

        foreach ([new DSatur(), new Greedy(Greedy::ORDER_INPUT), new Greedy(Greedy::ORDER_LARGEST_FIRST)] as $algorithm) {
            $result = $algorithm->solve($graph);
            self::assertSame([], $validator->conflicts($graph, $result->colors), $result->algorithm);
        }
    }

    public function testValidatorDetectsConflict(): void
    {
        $graph = GraphFixtures::cycle(4);
        $bad   = ['C0' => 0, 'C1' => 0, 'C2' => 1, 'C3' => 1];
        self::assertCount(2, (new ScheduleValidator())->conflicts($graph, $bad));
        self::assertFalse((new ScheduleValidator())->isValid($graph, $bad));
    }
}
