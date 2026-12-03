<?php

declare(strict_types=1);

namespace SchedulingTest\Algorithm;

use Scheduling\Algorithm\ConflictGraph;

final class GraphFixtures
{
    public static function cycle(int $n): ConflictGraph
    {
        $g = new ConflictGraph();
        for ($i = 0; $i < $n; $i++) {
            $g->addEdge('C' . $i, 'C' . (($i + 1) % $n));
        }
        return $g;
    }

    public static function complete(int $n): ConflictGraph
    {
        $g = new ConflictGraph();
        for ($i = 0; $i < $n; $i++) {
            for ($j = $i + 1; $j < $n; $j++) {
                $g->addEdge('K' . $i, 'K' . $j);
            }
        }
        return $g;
    }

    public static function crown(int $n): ConflictGraph
    {
        $g = new ConflictGraph();
        for ($i = 1; $i <= $n; $i++) {
            $g->addNode('a' . $i);
            $g->addNode('b' . $i);
        }
        for ($i = 1; $i <= $n; $i++) {
            for ($j = 1; $j <= $n; $j++) {
                if ($i !== $j) {
                    $g->addEdge('a' . $i, 'b' . $j);
                }
            }
        }
        return $g;
    }
}
