<?php

declare(strict_types=1);

namespace Scheduling\Algorithm;

final class DSatur
{
    public const NAME = 'dsatur';

    public function solve(ConflictGraph $graph, bool $recordSteps = true): ColoringResult
    {
        $start = hrtime(true);

        $nodes = $graph->nodes();
        sort($nodes, SORT_STRING);

        $colors = [];
        $neighborColors = [];
        $uncoloredDegree = [];
        $uncolored = [];

        foreach ($nodes as $node) {
            $neighborColors[$node]  = [];
            $uncoloredDegree[$node] = $graph->degree($node);
            $uncolored[$node]       = true;
        }

        $steps = [];
        $index = 0;

        while ($uncolored !== []) {
            $best = null;
            foreach ($uncolored as $node => $_) {
                $node = (string) $node;
                if ($best === null || $this->isBetter($node, $best, $neighborColors, $uncoloredDegree)) {
                    $best = $node;
                }
            }

            $used  = $neighborColors[$best];
            $color = 0;
            while (isset($used[$color])) {
                $color++;
            }

            if ($recordSteps) {
                $steps[] = $this->describeStep($index, $best, $color, $graph, $uncolored, $neighborColors, $uncoloredDegree);
            }

            $colors[$best] = $color;
            unset($uncolored[$best]);
            foreach ($graph->neighbors($best) as $neighbor => $_) {
                $neighbor = (string) $neighbor;
                if (isset($uncolored[$neighbor])) {
                    $neighborColors[$neighbor][$color] = true;
                    $uncoloredDegree[$neighbor]--;
                }
            }
            $index++;
        }

        $timeMs = (hrtime(true) - $start) / 1e6;

        return new ColoringResult(self::NAME, $colors, $steps, $timeMs);
    }

    private function isBetter(string $a, string $b, array $neighborColors, array $uncoloredDegree): bool
    {
        $satA = count($neighborColors[$a]);
        $satB = count($neighborColors[$b]);
        if ($satA !== $satB) {
            return $satA > $satB;
        }
        if ($uncoloredDegree[$a] !== $uncoloredDegree[$b]) {
            return $uncoloredDegree[$a] > $uncoloredDegree[$b];
        }
        return strcmp($a, $b) < 0;
    }

    private function describeStep(
        int $index,
        string $node,
        int $color,
        ConflictGraph $graph,
        array $uncolored,
        array $neighborColors,
        array $uncoloredDegree,
    ): array {
        $saturation = count($neighborColors[$node]);
        $degree     = $uncoloredDegree[$node];

        $sameSaturation = [];
        $sameBoth       = [];
        foreach ($uncolored as $other => $_) {
            $other = (string) $other;
            if ($other === $node || count($neighborColors[$other]) !== $saturation) {
                continue;
            }
            $sameSaturation[] = $other;
            if ($uncoloredDegree[$other] === $degree) {
                $sameBoth[] = $other;
            }
        }
        sort($sameSaturation, SORT_STRING);
        sort($sameBoth, SORT_STRING);

        if ($sameSaturation === []) {
            $reason = 'saturation';
        } elseif ($sameBoth === []) {
            $reason = 'degree';
        } else {
            $reason = 'name';
        }

        $usedSlots = array_keys($neighborColors[$node]);
        sort($usedSlots);
        $slotLabel = static fn (int $c): string => 'T' . ($c + 1);

        if ($index === 0) {
            $text = sprintf(
                'Asnjë lëndë nuk ka ende termin, prandaj të gjitha kanë saturim 0. '
                . 'Zgjidhet lënda me më shumë konflikte: %s (%d lëndë fqinje).',
                $node,
                $degree,
            );
        } else {
            $text = $saturation === 0
                ? sprintf('%s ka saturim 0: asnjë lëndë fqinje nuk ka ende termin.', $node)
                : sprintf(
                    '%s ka saturimin më të madh (%d): lëndët fqinje përdorin terminet %s.',
                    $node,
                    $saturation,
                    implode(', ', array_map($slotLabel, $usedSlots)),
                );
            if ($reason === 'degree') {
                $text .= sprintf(
                    ' Ka barazim në saturim me %s, ndaj vendos shkalla: %s ka %d fqinjë pa termin.',
                    $this->shortList($sameSaturation),
                    $node,
                    $degree,
                );
            } elseif ($reason === 'name') {
                $text .= sprintf(
                    ' Ka barazim edhe në saturim edhe në shkallë me %s, ndaj zgjidhet sipas renditjes alfabetike.',
                    $this->shortList($sameBoth),
                );
            }
        }
        $text .= sprintf(' Termini më i vogël i lirë është %s.', $slotLabel($color));

        return [
            'index'          => $index,
            'node'           => $node,
            'color'          => $color,
            'saturation'     => $saturation,
            'degree'         => $graph->degree($node),
            'uncoloredDegree' => $degree,
            'neighborColors' => $usedSlots,
            'tiedWith'       => array_slice($sameSaturation, 0, 12),
            'reason'         => $reason,
            'explanation'    => $text,
        ];
    }

    private function shortList(array $items, int $max = 4): string
    {
        $shown = array_slice($items, 0, $max);
        $rest  = count($items) - count($shown);
        return implode(', ', $shown) . ($rest > 0 ? sprintf(' dhe %d të tjera', $rest) : '');
    }
}
