<?php

declare(strict_types=1);

namespace Scheduling\Algorithm;

final class ColoringResult
{
    public function __construct(
        public readonly string $algorithm,
        public readonly array $colors,
        public readonly array $steps = [],
        public readonly float $timeMs = 0.0,
    ) {
    }

    public function slotCount(): int
    {
        return $this->colors === [] ? 0 : max($this->colors) + 1;
    }

    public function withTime(float $timeMs): self
    {
        return new self($this->algorithm, $this->colors, $this->steps, $timeMs);
    }

    public function coursesBySlot(): array
    {
        $bySlot = [];
        foreach ($this->colors as $course => $slot) {
            $bySlot[$slot][] = (string) $course;
        }
        ksort($bySlot);
        return $bySlot;
    }

    public function toArray(bool $includeSteps = true): array
    {
        $data = [
            'algorithm' => $this->algorithm,
            'slots'     => $this->slotCount(),
            'timeMs'    => round($this->timeMs, 4),
            'colors'    => (object) $this->colors,
        ];
        if ($includeSteps) {
            $data['steps'] = $this->steps;
        }
        return $data;
    }
}
