<?php

declare(strict_types=1);

namespace Scheduling\Controller;

use InvalidArgumentException;
use Scheduling\Data\DataGenerator;
use Scheduling\Service\SolverService;

final class DemoController extends AbstractApiController
{
    public function solveAction()
    {
        if ($deny = $this->denyUnless('admin')) {
            return $deny;
        }
        if ($this->method() !== 'POST') {
            return $this->error('Përdor metodën POST.', 405);
        }

        $settings = $this->config()['scheduling'] ?? [];
        $body     = $this->jsonBody();

        try {
            $startDate = $this->startDate($body['startDate'] ?? null);
        } catch (InvalidArgumentException $e) {
            return $this->error($e->getMessage(), 422);
        }

        $params = [
            'courses'   => $this->clamp($body['courses'] ?? null, 2, (int) ($settings['demo_max_courses'] ?? 80), 24),
            'students'  => $this->clamp($body['students'] ?? null, 1, (int) ($settings['demo_max_students'] ?? 5000), 300),
            'programs'  => $this->clamp($body['programs'] ?? null, 1, 4, 3),
            'years'     => $this->clamp($body['years'] ?? null, 1, 3, 3),
            'seed'      => $this->clamp($body['seed'] ?? null, 0, PHP_INT_MAX, 42),
            'startDate' => $startDate,
            'times'     => $this->times($body['times'] ?? null),
        ];

        $data = (new DataGenerator())->generate(
            $params['courses'], $params['students'], $params['programs'], $params['years'], $params['seed'],
        );

        $result = (new SolverService())->solveForDisplay(
            $data['courses'],
            $data['enrollments'],
            $params['startDate'],
            $params['times'],
            (bool) ($settings['skip_weekends'] ?? true),
        );

        return $this->json(['params' => $params] + $result);
    }
}
