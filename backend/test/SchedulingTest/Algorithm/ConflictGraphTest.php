<?php

declare(strict_types=1);

namespace SchedulingTest\Algorithm;

use PHPUnit\Framework\TestCase;
use Scheduling\Algorithm\ConflictGraph;

final class ConflictGraphTest extends TestCase
{
    public function testConnectsCoursesWithSharedStudents(): void
    {
        $g = ConflictGraph::fromEnrollments([
            ['student' => 'S1', 'course' => 'MAT'],
            ['student' => 'S1', 'course' => 'FIZ'],
            ['student' => 'S2', 'course' => 'FIZ'],
            ['student' => 'S2', 'course' => 'PRG'],
            ['student' => 'S3', 'course' => 'MAT'],
            ['student' => 'S3', 'course' => 'FIZ'],
        ]);

        self::assertSame(3, $g->nodeCount());
        self::assertSame(2, $g->edgeCount());
        self::assertSame(2, $g->neighbors('MAT')['FIZ']);
        self::assertArrayNotHasKey('PRG', $g->neighbors('MAT'));
        self::assertSame(2, $g->degree('FIZ'));
    }

    public function testDuplicateRegistrationDoesNotIncreaseWeight(): void
    {
        $g = ConflictGraph::fromEnrollments([
            ['student' => 'S1', 'course' => 'A'],
            ['student' => 'S1', 'course' => 'A'],
            ['student' => 'S1', 'course' => 'B'],
        ]);
        self::assertSame(1, $g->neighbors('A')['B']);
    }

    public function testNumericCodesStayStrings(): void
    {
        $g = ConflictGraph::fromEnrollments([
            ['student' => 1, 'course' => '101'],
            ['student' => 1, 'course' => '102'],
        ]);
        self::assertSame(['101', '102'], $g->nodes());
    }
}
