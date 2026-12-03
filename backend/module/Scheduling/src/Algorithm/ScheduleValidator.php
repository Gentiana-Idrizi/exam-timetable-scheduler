<?php

declare(strict_types=1);

namespace Scheduling\Algorithm;

final class ScheduleValidator
{
    public function conflicts(ConflictGraph $graph, array $colors): array
    {
        $conflicts = [];
        foreach ($graph->edges() as $edge) {
            $a = $edge['source'];
            $b = $edge['target'];
            if (isset($colors[$a], $colors[$b]) && $colors[$a] === $colors[$b]) {
                $conflicts[] = ['a' => $a, 'b' => $b, 'slot' => $colors[$a], 'students' => $edge['weight']];
            }
        }
        return $conflicts;
    }

    public function unassigned(ConflictGraph $graph, array $colors): array
    {
        return array_values(array_filter(
            $graph->nodes(),
            static fn (string $node): bool => ! isset($colors[$node]),
        ));
    }

    public function isValid(ConflictGraph $graph, array $colors): bool
    {
        return $this->conflicts($graph, $colors) === [] && $this->unassigned($graph, $colors) === [];
    }
}
