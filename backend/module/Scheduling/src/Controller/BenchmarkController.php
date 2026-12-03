<?php

declare(strict_types=1);

namespace Scheduling\Controller;

use Scheduling\Service\BenchmarkRunner;

final class BenchmarkController extends AbstractApiController
{
    private const MAX_SCENARIOS = 12;

    public function runAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        if ($this->method() !== 'POST') {
            return $this->json(['defaults' => BenchmarkRunner::DEFAULT_SCENARIOS]);
        }

        $body      = $this->jsonBody();
        $scenarios = [];
        foreach (array_slice(is_array($body['scenarios'] ?? null) ? $body['scenarios'] : [], 0, self::MAX_SCENARIOS) as $s) {
            if (! is_array($s)) {
                continue;
            }
            $scenarios[] = [
                'courses'  => $this->clamp($s['courses'] ?? null, 2, 400, 40),
                'students' => $this->clamp($s['students'] ?? null, 1, 20000, 500),
            ];
        }
        if ($scenarios === []) {
            $scenarios = BenchmarkRunner::DEFAULT_SCENARIOS;
        }
        $repeats = $this->clamp($body['repeats'] ?? null, 1, 10, 5);

        set_time_limit(120);
        $start = hrtime(true);
        $rows  = (new BenchmarkRunner())->run($scenarios, $repeats);

        return $this->json([
            'rows'      => $rows,
            'repeats'   => $repeats,
            'totalMs'   => round((hrtime(true) - $start) / 1e6, 1),
            'phpVersion' => PHP_VERSION,
        ]);
    }
}
