<?php

declare(strict_types=1);

namespace Scheduling\Db;

use PDO;
use Psr\Container\ContainerInterface;

final class PdoFactory
{
    public function __invoke(ContainerInterface $container): PDO
    {
        $config = $container->get('config');
        $db     = $config['db'] ?? [];

        return new PDO(
            $db['dsn'] ?? '',
            $db['username'] ?? null,
            $db['password'] ?? null,
            [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ],
        );
    }
}
