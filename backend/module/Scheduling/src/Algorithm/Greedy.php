<?php

declare(strict_types=1);

namespace Scheduling\Algorithm;

use InvalidArgumentException;

final class Greedy
{
    public const ORDER_INPUT         = 'input';
    public const ORDER_LARGEST_FIRST = 'largest-first';

    public function __construct(private readonly string $order = self::ORDER_INPUT)
    {
        if (! in_array($order, [self::ORDER_INPUT, self::ORDER_LARGEST_FIRST], true)) {
            throw new InvalidArgumentException('Renditje e panjohur: ' . $order);
        }
    }

    public function name(): string
    {
        return $this->order === self::ORDER_INPUT ? 'greedy' : 'welsh-powell';
    }

    public function solve(ConflictGraph $graph, bool $recordSteps = false): ColoringResult
    {
        $start = hrtime(true);

        $order = $graph->nodes();
        if ($this->order === self::ORDER_LARGEST_FIRST) {
            usort($order, static fn (string $a, string $b): int =>
                ($graph->degree($b) <=> $graph->degree($a)) ?: strcmp($a, $b));
        }

        $colors = [];
        $steps  = [];
        foreach ($order as $index => $node) {
            $used = [];
            foreach ($graph->neighbors($node) as $neighbor => $_) {
                if (isset($colors[(string) $neighbor])) {
                    $used[$colors[(string) $neighbor]] = true;
                }
            }
            $color = 0;
            while (isset($used[$color])) {
                $color++;
            }
            $colors[$node] = $color;

            if ($recordSteps) {
                $usedSlots = array_keys($used);
                sort($usedSlots);
                $steps[] = [
                    'index'          => $index,
                    'node'           => $node,
                    'color'          => $color,
                    'degree'         => $graph->degree($node),
                    'neighborColors' => $usedSlots,
                    'explanation'    => sprintf(
                        'Lënda e radhës sipas renditjes është %s. Termini më i vogël i lirë është T%d.',
                        $node,
                        $color + 1,
                    ),
                ];
            }
        }

        $timeMs = (hrtime(true) - $start) / 1e6;

        return new ColoringResult($this->name(), $colors, $steps, $timeMs);
    }
}
