<?php

declare(strict_types=1);

namespace Scheduling\Controller;

use Psr\Container\ContainerInterface;

final class ApiControllerFactory
{
    public function __invoke(ContainerInterface $container, string $requestedName): AbstractApiController
    {
        $controller = new $requestedName($container);
        return $controller;
    }
}
