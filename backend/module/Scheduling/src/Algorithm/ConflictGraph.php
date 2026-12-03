<?php

declare(strict_types=1);

namespace Scheduling\Algorithm;

use InvalidArgumentException;

final class ConflictGraph
{
    private array $adjacency = [];

    public static function fromEnrollments(iterable $enrollments): self
    {
        $graph = new self();
        $coursesByStudent = [];

        foreach ($enrollments as $row) {
            $student = (string) $row['student'];
            $course  = (string) $row['course'];
            $graph->addNode($course);
            $coursesByStudent[$student][$course] = true;
        }

        foreach ($coursesByStudent as $courses) {
            $list  = array_keys($courses);
            $count = count($list);
            for ($i = 0; $i < $count; $i++) {
                for ($j = $i + 1; $j < $count; $j++) {
                    $graph->addEdge((string) $list[$i], (string) $list[$j]);
                }
            }
        }

        return $graph;
    }

    public function addNode(string $node): void
    {
        if (! isset($this->adjacency[$node])) {
            $this->adjacency[$node] = [];
        }
    }

    public function addEdge(string $a, string $b, int $weight = 1): void
    {
        if ($a === $b) {
            throw new InvalidArgumentException('Një lëndë nuk mund të jetë në konflikt me vetveten.');
        }
        $this->addNode($a);
        $this->addNode($b);
        $this->adjacency[$a][$b] = ($this->adjacency[$a][$b] ?? 0) + $weight;
        $this->adjacency[$b][$a] = ($this->adjacency[$b][$a] ?? 0) + $weight;
    }

    public function nodes(): array
    {
        return array_map('strval', array_keys($this->adjacency));
    }

    public function neighbors(string $node): array
    {
        return $this->adjacency[$node] ?? [];
    }

    public function degree(string $node): int
    {
        return count($this->adjacency[$node] ?? []);
    }

    public function nodeCount(): int
    {
        return count($this->adjacency);
    }

    public function edgeCount(): int
    {
        $sum = 0;
        foreach ($this->adjacency as $neighbors) {
            $sum += count($neighbors);
        }
        return intdiv($sum, 2);
    }

    public function maxDegree(): int
    {
        $max = 0;
        foreach ($this->adjacency as $neighbors) {
            $max = max($max, count($neighbors));
        }
        return $max;
    }

    public function density(): float
    {
        $n = $this->nodeCount();
        return $n < 2 ? 0.0 : (2 * $this->edgeCount()) / ($n * ($n - 1));
    }

    public function edges(): array
    {
        $edges = [];
        foreach ($this->adjacency as $a => $neighbors) {
            foreach ($neighbors as $b => $weight) {
                $a = (string) $a;
                $b = (string) $b;
                if (strcmp($a, $b) < 0) {
                    $edges[] = ['source' => $a, 'target' => $b, 'weight' => $weight];
                }
            }
        }
        return $edges;
    }
}
