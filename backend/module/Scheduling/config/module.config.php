<?php

declare(strict_types=1);

namespace Scheduling;

use Laminas\Router\Http\Literal;
use Laminas\Router\Http\Segment;
use PDO;

$literal = static fn (string $route, string $controller, string $action): array => [
    'type'    => Literal::class,
    'options' => ['route' => $route, 'defaults' => ['controller' => $controller, 'action' => $action]],
];
$segment = static fn (string $route, string $controller, string $action): array => [
    'type'    => Segment::class,
    'options' => [
        'route'       => $route,
        'constraints' => ['id' => '[0-9]+'],
        'defaults'    => ['controller' => $controller, 'action' => $action],
    ],
];

return [
    'router' => [
        'routes' => [
            'api-health'        => $literal('/api/health', Controller\HealthController::class, 'index'),

            'api-auth-register' => $literal('/api/auth/register', Controller\AuthController::class, 'register'),
            'api-auth-login'    => $literal('/api/auth/login', Controller\AuthController::class, 'login'),
            'api-auth-me'       => $literal('/api/auth/me', Controller\AuthController::class, 'me'),
            'api-auth-profile'  => $literal('/api/auth/profile', Controller\AuthController::class, 'profile'),

            'api-data-summary'  => $literal('/api/data/summary', Controller\DataController::class, 'summary'),
            'api-data-import'   => $literal('/api/data/import', Controller\DataController::class, 'import'),
            'api-data-generate' => $literal('/api/data/generate', Controller\DataController::class, 'generate'),
            'api-data-graph'    => $literal('/api/data/graph', Controller\DataController::class, 'graph'),
            'api-data-batch'    => $segment('/api/data/batches/:id', Controller\DataController::class, 'batch'),
            'api-data-all'      => $literal('/api/data/all', Controller\DataController::class, 'reset'),

            'api-schedules'           => $literal('/api/schedules', Controller\ScheduleController::class, 'collection'),
            'api-schedules-published' => $literal('/api/schedules/published', Controller\ScheduleController::class, 'published'),
            'api-schedules-holidays'  => $literal('/api/schedules/holidays', Controller\ScheduleController::class, 'holidays'),
            'api-schedules-drafts'    => $literal('/api/schedules/drafts', Controller\ScheduleController::class, 'drafts'),
            'api-schedule'            => $segment('/api/schedules/:id', Controller\ScheduleController::class, 'item'),
            'api-schedule-publish'    => $segment('/api/schedules/:id/publish', Controller\ScheduleController::class, 'publish'),
            'api-schedule-unpublish'  => $segment('/api/schedules/:id/unpublish', Controller\ScheduleController::class, 'unpublish'),

            'api-benchmark'     => $literal('/api/benchmark', Controller\BenchmarkController::class, 'run'),
            'api-demo-solve'    => $literal('/api/demo/solve', Controller\DemoController::class, 'solve'),
        ],
    ],
    'controllers' => [
        'factories' => [
            Controller\HealthController::class    => Controller\ApiControllerFactory::class,
            Controller\AuthController::class      => Controller\ApiControllerFactory::class,
            Controller\DataController::class      => Controller\ApiControllerFactory::class,
            Controller\ScheduleController::class  => Controller\ApiControllerFactory::class,
            Controller\BenchmarkController::class => Controller\ApiControllerFactory::class,
            Controller\DemoController::class      => Controller\ApiControllerFactory::class,
        ],
    ],
    'service_manager' => [
        'factories' => [
            PDO::class => Db\PdoFactory::class,
        ],
    ],
    'view_manager' => [
        'display_not_found_reason' => false,
        'display_exceptions'       => false,
        'strategies'               => ['ViewJsonStrategy'],
    ],
];
